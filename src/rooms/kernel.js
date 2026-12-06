/**
 * src/rooms/kernel.js — Hollowreach room kernel.
 *
 * One room = one module. One player = one lane. Rooms are shared code, lanes are private space.
 *
 * WHY THIS EXISTS
 *   The Bloxd dungeon files we studied (research/BLOXD_DUNGEON_CODEBLOCK_ANALYSIS.md) put room
 *   progress in a world-wide variable (currentPartD1R1) and therefore run exactly one party at a
 *   time. This kernel keeps their authoring model — one room, one block, per chapter — and moves
 *   the state to the player, so six people can be in six rooms at once without touching each
 *   other's game.
 *
 * THREE INVARIANTS
 *   1. no crosstalk   — a room module only ever sees ctx for one player. There is no global
 *                       "current room" anywhere in this file.
 *   2. no collision   — every (player, room) pair gets a disjoint world box: a lane is a private
 *                       copy of the whole chapter, spaced lane.width apart in +X.
 *   3. no orphan      — a lane is freed the moment its player leaves, and is reused by the next
 *                       player, so the world never accumulates abandoned state.
 *
 * HOST
 *   Everything touching Bloxd goes through `host`, so the same file runs in a world and in Node:
 *     host.setPosition(pid, [x,y,z])   host.getPosition(pid) -> [x,y,z]
 *     host.send(pid, text, colour?)    host.log(text)
 *     host.getDb(pid, key) -> string   host.setDb(pid, key, value)
 */
(function (root) {
  "use strict";

  var DEFAULTS = {
    lane: { origin: [0, 64, 0], width: 64, depth: 48, max: 8 },
    ticketKey: "hr_room_req",
    saveKey: "hr_room_save_v1"
  };

  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

  function createKernel(cfg) {
    cfg = cfg || {};
    var host = cfg.host || {};
    var lane = Object.assign({}, DEFAULTS.lane, cfg.lane || {});
    var ticketKey = cfg.ticketKey || DEFAULTS.ticketKey;
    var saveKey = cfg.saveKey || DEFAULTS.saveKey;
    var rooms = (cfg.rooms || []).slice();
    var byId = {};
    rooms.forEach(function (r, i) { r.index = i; byId[r.id] = r; });

    // a lane must be wider and deeper than the biggest room, or two players in the same room
    // would share space. Derive it from the room table instead of trusting a hand-written number.
    (function sizeLanes() {
      var w = 0, d = 0;
      rooms.forEach(function (r) {
        var b = r.bounds;
        if (!b) return;
        w = Math.max(w, b[1][0] - b[0][0]);
        d = Math.max(d, b[1][2] - b[0][2]);
      });
      if (w) lane.width = Math.max(Number(lane.width) || 0, w + 8);
      if (d) lane.depth = Math.max(Number(lane.depth) || 0, d + 8);
    })();

    var S = { players: {}, t: 0, events: [] };
    var pending = [];           // tickets dropped by room code blocks

    // ---- lanes -------------------------------------------------------------------------------
    function laneOwner(l) {
      for (var pid in S.players) if (S.players[pid].lane === l) return pid;
      return null;
    }
    function freeLane() {
      for (var l = 0; l < lane.max; l++) if (!laneOwner(l)) return l;
      return -1;
    }
    function anchor(roomIndex, laneIndex) {
      return [
        lane.origin[0] + laneIndex * lane.width,
        lane.origin[1],
        lane.origin[2] - roomIndex * lane.depth
      ];
    }
    function box(roomIndex, laneIndex) {
      var a = anchor(roomIndex, laneIndex), r = rooms[roomIndex];
      var b = (r && r.bounds) || [[0, 0, -16], [40, 24, 16]];
      return [
        [a[0] + b[0][0], a[1] + b[0][1], a[2] + b[0][2]],
        [a[0] + b[1][0], a[1] + b[1][1], a[2] + b[1][2]]
      ];
    }
    function overlaps(A, B) {
      return A[0][0] < B[1][0] && B[0][0] < A[1][0] &&
             A[0][1] < B[1][1] && B[0][1] < A[1][1] &&
             A[0][2] < B[1][2] && B[0][2] < A[1][2];
    }

    // ---- player lifecycle ----------------------------------------------------------------------
    function join(pid) {
      if (!pid) return null;
      if (S.players[pid]) return S.players[pid].lane;
      var l = freeLane();
      if (l < 0) { say(pid, "The world is full — " + lane.max + " runners at once.", "red"); return null; }
      S.players[pid] = {
        pid: pid, lane: l, room: null, at: null,
        state: {}, kills: 0, deaths: 0, done: false, t: 0,
        enteredAt: 0, history: []
      };
      say(pid, "Lane " + (l + 1) + " of " + lane.max + " assigned.");
      return l;
    }

    function leave(pid) {
      var p = S.players[pid];
      if (!p) return false;
      var r = p.room && byId[p.room];
      if (r && r.exit) guard(function () { r.exit(ctxOf(p)); }, "exit " + r.id);
      delete S.players[pid];
      event("leave", pid, { lane: p.lane });
      return true;
    }

    function ctxOf(p) {
      var r = p.room && byId[p.room];
      return {
        pid: p.pid,
        lane: p.lane,
        room: r ? r.id : null,
        index: r ? r.index : -1,
        chapter: r ? r.chapter : 0,
        at: p.at,
        t: p.t,
        state: p.state,           // this player's room state, nobody else's
        kills: p.kills,
        done: p.done,
        host: host,
        say: function (txt, col) { say(p.pid, txt, col); },
        kill: function (n) { p.kills += (n || 1); },
        advance: function (to) { return enter(p.pid, to || (r && r.next)); },
        leave: function () { return leave(p.pid); },
        finish: function (msg) {
          p.done = true;
          if (msg) say(p.pid, msg, "gold");
        }
      };
    }

    // ---- room transitions ----------------------------------------------------------------------
    function enter(pid, roomId) {
      var p = S.players[pid] || (join(pid) !== null && S.players[pid]);
      if (!p) return null;
      var r = byId[roomId];
      if (!r) { say(pid, "No such room: " + roomId, "red"); return null; }
      if (p.room && byId[p.room] && byId[p.room].exit) {
        guard(function () { byId[p.room].exit(ctxOf(p)); }, "exit " + p.room);
      }
      // a fresh chapter run resets that room's state; a re-entry into the same room keeps it
      if (p.room !== roomId) p.state = {};
      p.room = roomId;
      p.enteredAt = S.t;
      p.at = anchor(r.index, p.lane);
      if (host.setPosition) host.setPosition(pid, spawnAt(r, p.lane));
      p.history.push(roomId);
      event("enter", pid, { room: roomId, lane: p.lane });
      say(pid, r.name + (r.boss ? " · BOSS" : ""), r.boss ? "red" : "#b9cbc3");
      guard(function () { if (r.enter) r.enter(ctxOf(p)); }, "enter " + r.id);
      return { room: roomId, lane: p.lane, at: p.at };
    }

    function spawnAt(r, laneIndex) {
      var a = anchor(r.index, laneIndex), s = r.spawn || [4, 1, 0];
      return [a[0] + s[0], a[1] + s[1], a[2] + s[2]];
    }

    /** room verbs: a code block (or a test) asks the room to do something for one player */
    function action(pid, name, arg) {
      var p = S.players[pid], r = p && p.room && byId[p.room];
      if (!r || !r.actions || typeof r.actions[name] !== "function") return null;
      return guard(function () { return r.actions[name](ctxOf(p), arg); }, "action " + name);
    }

    /** the code-block path: a room block drops a ticket, the kernel picks it up on the next tick */
    function request(pid, roomId, extra) {
      if (!pid || !byId[roomId]) return false;
      pending.push({ pid: pid, room: roomId, at: S.t, extra: extra || null });
      if (host.setDb) guard(function () { host.setDb(pid, ticketKey, JSON.stringify({ room: roomId, at: S.t })); }, "ticket");
      return true;
    }

    function drainTickets() {
      while (pending.length) {
        var q = pending.shift();
        if (!S.players[q.pid] && join(q.pid) === null) continue;
        enter(q.pid, q.room);
        if (host.setDb) guard(function () { host.setDb(q.pid, ticketKey, ""); }, "ticket clear");
      }
      // tickets written by a real code block in Bloxd arrive through the DB, not through request()
      for (var pid in S.players) {
        if (!host.getDb) break;
        var raw = null;
        guard(function () { raw = host.getDb(pid, ticketKey); }, "ticket read");
        if (!raw) continue;
        var req = null;
        guard(function () { req = JSON.parse(String(raw)); }, "ticket parse");
        if (req && req.room && byId[req.room]) {
          guard(function () { host.setDb(pid, ticketKey, ""); }, "ticket clear");
          enter(pid, req.room);
        }
      }
    }

    // ---- tick ------------------------------------------------------------------------------------
    function tick(dt) {
      S.t += (dt === undefined ? 1 : dt);
      drainTickets();
      for (var pid in S.players) {
        var p = S.players[pid];
        p.t += 1;
        var r = p.room && byId[p.room];
        if (!r || !r.tick) continue;
        var c = ctxOf(p);
        guard(function () { r.tick(c); }, "tick " + r.id);
      }
      return S.t;
    }

    // ---- persistence -------------------------------------------------------------------------------
    function snapshot(pid) {
      var p = S.players[pid];
      if (!p) return null;
      return { lane: p.lane, room: p.room, kills: p.kills, deaths: p.deaths,
               done: p.done, state: clone(p.state), history: p.history.slice(-16) };
    }
    function save(pid) {
      var s = snapshot(pid);
      if (s && host.setDb) guard(function () { host.setDb(pid, saveKey, JSON.stringify(s)); }, "save");
      return s;
    }
    function restore(pid) {
      if (!host.getDb) return null;
      var raw = null;
      guard(function () { raw = host.getDb(pid, saveKey); }, "restore read");
      if (!raw) return null;
      var s = null;
      guard(function () { s = JSON.parse(String(raw)); }, "restore parse");
      if (!s || !s.room || !byId[s.room]) return null;
      S.players[pid] = S.players[pid] || { pid: pid, lane: -1, state: {}, kills: 0, deaths: 0, t: 0, history: [] };
      var p = S.players[pid];
      if (laneOwner(s.lane) && laneOwner(s.lane) !== pid) s.lane = freeLane();
      p.lane = s.lane; p.room = s.room; p.kills = s.kills || 0; p.deaths = s.deaths || 0;
      p.done = !!s.done; p.state = s.state || {}; p.history = s.history || [];
      p.at = anchor(byId[s.room].index, p.lane);
      if (host.setPosition) host.setPosition(pid, spawnAt(byId[s.room], p.lane));
      return s;
    }

    // ---- plumbing -----------------------------------------------------------------------------------
    function say(pid, txt, col) {
      if (host.send) guard(function () { host.send(pid, txt, col); }, "send");
      else if (root.console) root.console.log("[" + pid + "] " + txt);
    }
    function guard(fn, what) {
      try { return fn(); }
      catch (e) {
        event("error", null, { what: what, message: String(e && e.message || e) });
        if (host.log) host.log(what + ": " + e.message);
        return null;
      }
    }
    function event(kind, pid, data) { S.events.push({ kind: kind, pid: pid, at: S.t, data: data }); }

    return {
      // world
      rooms: rooms, byId: byId, lane: lane,
      // player
      join: join, leave: leave, enter: enter, request: request, tick: tick, action: action,
      snapshot: snapshot, save: save, restore: restore,
      // geometry
      anchor: anchor, box: box, spawnAt: spawnAt, overlaps: overlaps,
      // reading
      state: function () { return S; },
      players: function () { return Object.keys(S.players); },
      player: function (pid) { return S.players[pid] || null; },
      roomOf: function (pid) { var p = S.players[pid]; return p && p.room ? byId[p.room] : null; },
      events: function (k) { return k ? S.events.filter(function (e) { return e.kind === k; }) : S.events.slice(); },
      capacity: lane.max,
      used: function () { return Object.keys(S.players).length; }
    };
  }

  var mod = { createKernel: createKernel, DEFAULTS: DEFAULTS };
  if (typeof module !== "undefined" && module.exports) module.exports = mod;
  root.HRRooms = mod;
})(typeof globalThis !== "undefined" ? globalThis : this);
