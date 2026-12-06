/**
 * src/rooms/loader.js — load room code out of the world itself.
 *
 * v2. Corrected against a production implementation (github.com/delfineonx/code-loader, Apache-2.0),
 * which proves three things this file now relies on:
 *
 *   1. `eval` IS available in World Code. They alias it (`const G = eval`) and call it on a block's
 *      text. Aliasing makes it *indirect* eval: it runs in global scope and returns the completion
 *      value of the source — so a block's last expression is its exports.
 *   2. `api.getBlock(x,y,z)` returns the string "Unloaded" while a chunk is still streaming in.
 *      Reading block data then yields nothing. A loader must retry, not fail.
 *   3. Compiling is expensive. They execute at most `execution_budget_per_tick` sources per tick
 *      (default 8) because the lobby runtime is metered (QuickJS, interruptible). So: queue + pump,
 *      never "eval 100 blocks in one tick".
 *
 * Why we don't vendor theirs instead: theirs is a whole boot framework (handler accessors, join-queue
 * replay, globals snapshot/cleanup, interruption retry). Worth adopting wholesale if we go to 100
 * rooms — see CODE_LOADER_DECISION.md. This file is the 6 KB version we can drop into Campaign 35
 * today, with the same three mechanics and our own contract.
 *
 * BLOCK CONTRACT (both styles load):
 *   a) script style, proven in production — last expression is the room:
 *        var D = { id: "C1R3", ... };  HR.makeRoom(D);
 *   b) function style — a body ending in `return <room>;` (compiled via Function):
 *        var D = { id: "C1R3", ... };  return HR.makeRoom(D);
 *
 * REGISTRY BLOCK (JSON, may be wrapped in a comment or parens):
 *   {"version":1,"chapter":1,"modules":[{"id":"C1R1","pos":[6,66,0]}, ...]}
 */
(function (root) {
  "use strict";

  var INDIRECT_EVAL = (0, eval);   // the same trick: aliased eval runs in global scope

  function checksum(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h.toString(36) + "." + s.length.toString(36);
  }

  function create(cfg) {
    cfg = cfg || {};
    var api = cfg.api;
    var budget = cfg.budgetPerTick > 0 ? cfg.budgetPerTick : 8;
    var useEval = cfg.useEval !== false;

    // Module blocks are evaluated in GLOBAL scope (indirect eval), so the helpers they call must be
    // globals — that is the production contract, not an accident. Publish ours if the world has not.
    if (cfg.HR && !root.HR) root.HR = cfg.HR;
    if (cfg.api && !root.api) root.api = cfg.api;
    var MODULE_API = cfg.HR || root.HR;

    var cache = {};                // id -> { key, room, bytes, via }
    var byId = {};                 // id -> live room object (a broken block removes its room)
    var order = [];                // ids, in registry order
    var queue = [];                // [{id, pos}]
    var registry = null;
    var modulePos = {};            // id -> pos
    var stats = {
      reads: 0, compiles: 0, evals: 0, functions: 0, cacheHits: 0,
      unloadedWaits: 0, ticks: 0, errors: []
    };

    // ------------------------------------------------------------------ reading
    function rawData(pos) {
      if (typeof api.getBlockData !== "function") return { error: "api.getBlockData unavailable" };
      // chunk not streamed in yet — retry later, this is not a failure
      if (typeof api.getBlock === "function") {
        var name = null;
        try { name = api.getBlock(pos[0], pos[1], pos[2]); } catch (e) { name = null; }
        if (name === "Unloaded") { stats.unloadedWaits++; return { unloaded: true }; }
      }
      var d = null;
      try { d = api.getBlockData(pos[0], pos[1], pos[2]); }
      catch (e) { return { error: "getBlockData threw: " + (e && e.message) }; }
      stats.reads++;
      if (!d || !d.persisted || !d.persisted.shared) return { error: "no data at " + pos.join(",") };
      var t = d.persisted.shared.text;
      if (typeof t !== "string" || !t.length) return { error: "empty text at " + pos.join(",") };
      return { text: t };
    }

    function readRegistry(pos) {
      var r = rawData(pos);
      if (r.unloaded) return { unloaded: true };
      if (r.error) return { error: "registry: " + r.error };
      var index = null;
      try { index = JSON.parse(r.text); }
      catch (e) {
        var a = r.text.indexOf("{"), depth = 0, b = -1, ins = false, esc = false;
        for (var i = a; i >= 0 && i < r.text.length; i++) {
          var c = r.text[i];
          if (ins) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') ins = false; continue; }
          if (c === '"') ins = true;
          else if (c === "{") depth++;
          else if (c === "}") { depth--; if (depth === 0) { b = i; break; } }
        }
        if (b < 0) return { error: "registry is not JSON: " + (e && e.message) };
        try { index = JSON.parse(r.text.slice(a, b + 1)); }
        catch (e2) { return { error: "registry is not JSON: " + (e2 && e2.message) }; }
      }
      if (!index || !Array.isArray(index.modules)) return { error: "registry has no modules[]" };
      return { index: index };
    }

    // ------------------------------------------------------------------ compiling
    function validate(id, room, via) {
      if (!room || typeof room !== "object") return { error: id + " returned no room object" };
      if (!room.id) return { error: id + " returned an object with no id" };
      if (room.id !== id) return { error: id + " returned a room called " + room.id };
      if (typeof room.tick !== "function" && typeof room.enter !== "function")
        return { error: id + " has neither enter nor tick" };
      room.loadedFrom = via;
      return { room: room };
    }

    /**
     * eval first because it is the proven path; `new Function` as the fallback for blocks written in
     * function style. A SyntaxError from eval is a *parse* failure — nothing has executed — so the
     * fallback cannot double-run side effects.
     */
    function compile(id, src) {
      var via = null, room = null, firstError = null;
      if (useEval) {
        try { room = INDIRECT_EVAL(src); via = "eval"; }
        catch (e) {
          firstError = e;
          if (!(e && e.name === "SyntaxError")) {
            return { error: id + " threw on eval: " + (e && e.message) };
          }
        }
      }
      if (via === null) {
        var fn;
        try { fn = new Function("api", "HR", src); }
        catch (e2) {
          return { error: id + " will not compile (" + (e2 && e2.message) +
                          (firstError ? "; eval: " + firstError.message : "") + ")" };
        }
        try { room = fn(api, MODULE_API); via = "function"; }
        catch (e3) { return { error: id + " threw on load: " + (e3 && e3.message) }; }
      }
      var v = validate(id, room, via);
      if (v.error) return v;
      stats.compiles++;
      if (via === "eval") stats.evals++; else stats.functions++;
      return v;
    }

    function putRoom(id, room) { if (!byId[id]) order.push(id); byId[id] = room; }
    function dropRoom(id) {
      if (!byId[id]) return;
      delete byId[id];
      var i = order.indexOf(id);
      if (i >= 0) order.splice(i, 1);
    }
    function rooms() {
      var out = [];
      for (var i = 0; i < order.length; i++) out.push(byId[order[i]]);
      return out;
    }

    // ------------------------------------------------------------------ queue + pump
    /** read the registry and queue its modules; safe to call while chunks are still loading */
    function queueFromRegistry(pos) {
      var reg = readRegistry(pos || cfg.registryPos);
      if (reg.unloaded) return { unloaded: true, queued: 0 };
      if (reg.error) { stats.errors.push(reg.error); return { error: reg.error, queued: 0 }; }
      registry = reg.index;
      queue = [];
      modulePos = {};
      for (var i = 0; i < reg.index.modules.length; i++) {
        var m = reg.index.modules[i];
        if (!m || !m.id || !m.pos) { stats.errors.push("registry entry " + i + " malformed"); continue; }
        modulePos[m.id] = m.pos;
        queue.push({ id: m.id, pos: m.pos });
      }
      return { queued: queue.length, version: reg.index.version || 0, chapter: reg.index.chapter || 0 };
    }

    /**
     * Execute up to `n` queued modules (default: budgetPerTick). Mirrors the production loader's
     * execution_budget_per_tick. Returns { executed, remaining, unloaded }.
     */
    function pump(n) {
      var xbudget = n > 0 ? n : budget, executed = 0, unloaded = false;
      stats.ticks++;
      while (queue.length && executed < xbudget) {
        var item = queue[0];
        var r = rawData(item.pos);
        if (r.unloaded) { unloaded = true; break; }        // try again next tick, keep the order
        queue.shift();
        if (r.error) {
          dropRoom(item.id);                               // never run a stale room
          stats.errors.push(item.id + ": " + r.error);
          continue;
        }
        var key = checksum(r.text);
        var hit = cache[item.id];
        if (hit && hit.key === key) {
          stats.cacheHits++;                               // free: no eval, no budget
          putRoom(item.id, hit.room);
          continue;
        }
        var c = compile(item.id, r.text);
        if (c.error) { dropRoom(item.id); stats.errors.push(c.error); continue; }
        cache[item.id] = { key: key, room: c.room, bytes: r.text.length, via: c.room.loadedFrom };
        putRoom(item.id, c.room);
        executed++;
      }
      return { executed: executed, remaining: queue.length, unloaded: unloaded };
    }

    // ------------------------------------------------------------------ convenience
    function loadAll(pos) {
      var q = queueFromRegistry(pos);
      if (q.error || q.unloaded) return { rooms: [], failures: q.error ? [q.error] : [] };
      var guard = 0;
      while (queue.length && guard++ < 10000) pump();
      var failures = [];
      for (var id in modulePos) if (!byId[id]) failures.push(id);
      return {
        rooms: rooms(),
        failures: failures,
        version: registry ? registry.version || 0 : 0,
        chapter: registry ? registry.chapter || 0 : 0
      };
    }

    /** single module, no registry */
    function load(id, pos) {
      var r = rawData(pos);
      if (r.error) { stats.errors.push(r.error); return null; }
      var key = checksum(r.text), hit = cache[id];
      if (hit && hit.key === key) { stats.cacheHits++; return hit.room; }
      var c = compile(id, r.text);
      if (c.error) { stats.errors.push(c.error); return null; }
      cache[id] = { key: key, room: c.room, bytes: r.text.length, via: c.room.loadedFrom };
      putRoom(id, c.room);
      return c.room;
    }

    return {
      // lifecycle
      queue: queueFromRegistry,
      pump: pump,
      loadAll: loadAll,
      load: load,
      readRegistry: readRegistry,
      // state
      rooms: rooms,
      pending: function () { return queue.length; },
      busy: function () { return queue.length > 0; },
      // diagnostics
      stats: function () {
        var bytes = 0, n = 0;
        for (var k in cache) { bytes += cache[k].bytes; n++; }
        return {
          modules: n, sourceBytes: bytes,
          reads: stats.reads, compiles: stats.compiles, evals: stats.evals,
          functions: stats.functions, cacheHits: stats.cacheHits,
          unloadedWaits: stats.unloadedWaits, ticks: stats.ticks,
          errors: stats.errors.slice()
        };
      },
      cached: function (id) { return cache[id] ? cache[id].room : null; },
      invalidate: function (id) { delete cache[id]; },
      clear: function () { cache = {}; byId = {}; order = []; queue = []; }
    };
  }

  var mod = { create: create, checksum: checksum };
  if (typeof module !== "undefined" && module.exports) module.exports = mod;
  root.HRLoader = mod;
})(typeof globalThis !== "undefined" ? globalThis : this);
