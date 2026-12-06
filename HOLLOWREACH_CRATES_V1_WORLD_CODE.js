/* ============================================================================
 * HOLLOWREACH CRATES — v1 WORLD CODE (generated, do not hand-edit)
 * Generator: tools/build_crates_v1.py
 * Design source: uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md
 *
 * FOUR SEPARATE CODE BLOCKS follow, one per crate quality. Each is fully
 * standalone and can be pasted on its own. Each only ever delivers loot by
 * writing it into its own physical chest — nothing goes to the inventory.
 *
 * In-world setup: /crate frayed build → /crate frayed units 10 → right-click
 * the chest. Same for even / fine / flawless.
 * ========================================================================== */
var TC_PROBE = (typeof TC_PROBE === "object" && TC_PROBE) ? TC_PROBE : {};

/* ============================================================================
 * HOLLOWREACH CRATE — CODE BLOCK 1 OF 4: FRAYED CRATE
 * ----------------------------------------------------------------------------
 * Standalone. This block owns ONE crate quality end to end: its weights, its
 * 36-slot roller, its physical chest, its open handler and its commands.
 * Drop it alone into a world and the FRAYED crate works by itself.
 *
 * Contract (fixed by design, do not "improve" without asking):
 *   - 10 matching crate units are consumed per opening. No extra opening fee.
 *   - 36 independent slots are rolled; empty slots are possible and normal.
 *   - Rewards are WRITTEN INTO THE PHYSICAL CHEST via
 *     api.setStandardChestItemSlot. Nothing is ever handed to the player's
 *     inventory by this code. The player opens the chest and takes what is in
 *     it — that is the only delivery path.
 *   - Totems roll per CRAFTED CHEST at 0.5% (at-least-one), converted to a
 *     per-slot chance so 36 slots do not multiply the odds.
 *
 * Weights are the draft values in uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md.
 * Commands:  /crate Frayed build | units [n] | stats | where | slots | help
 * ========================================================================== */
(function () {
  "use strict";

  var BUILD = "hollowreach_crates_v1";
  var QUALITY = "Frayed";
  var BLOCK = 1;
  var SLOTS = 36;
  var UNITS_PER_OPEN = 10;
  var DB_RIG = "hollowreach_crate_rig_v1";   // { "Frayed":[x,y,z], ... } every block reads this
  var DB_TALLY = "hollowreach_crate_tally_v1_" + QUALITY;

  /* Chest tier split (agreed): Frayed / Even / Fine use a plain "Chest",
     Flawless uses an "Iron Chest". CSS can only see the chest TYPE, never the
     roll result, so this is the only way to give a quality its own look.
     Iron chests are the passkey-capable type; /crate flawless unlock resets a
     stale lock (see the command help below). */
  var USE_CHEST_VARIANTS = true;

  /* ---------------------------------------------------------------- config */
  var CFG = {
    quality: QUALITY,
    unitPrice: 40,
    unitBase: "Bone",
    unitDisplay: "FRAYED CRATE",
    chestBlock: "Chest",          // only used when USE_CHEST_VARIANTS is true
    totemChestChance: 0.005,
    coinStack: [6, 14],
    threadStack: [1, 2],
    weights: {"coins": 28, "thread": 14, "armour": 12, "needle": 0.05, "attribute": 0.1, "crate": 0.75, "firstStitch": 0.0, "lastStitch": 0.0, "empty": 45.1},
    swordBases: [["Starter", 75], ["Stone", 22], ["Diamond", 2.8], ["Magmasteel", 0.2]],
    armourBases: [["Iron", 90], ["Diamond", 9.9], ["Magmasteel", 0.1]],
    crateReturns: [["Even", 1]]
  };

  /* ------------------------------------------------------- item name table */
  var SWORD_ITEM = {"Starter": "Wood Sword", "Stone": "Stone Sword", "Diamond": "Diamond Sword", "Magmasteel": "Moonstone Sword"};
  var ARMOUR_ITEM = {"Iron": "Iron", "Diamond": "Diamond", "Magmasteel": "Moonstone"};
  var ARMOUR_PIECES = ["Helmet", "Chestplate", "Leggings", "Boots", "Gauntlets"];
  var ATTRIBUTES = ["Lined", "Vented", "Lightened", "Reinforced", "Grained", "Biased"];
  var UNIT_ITEM = { Frayed: ["Bone", "FRAYED CRATE"], Even: ["Fur", "EVEN CRATE"],
                    Fine: ["Diamond Fragment", "FINE CRATE"], Flawless: ["Gold Fragment", "FLAWLESS CRATE"] };

  /* ------------------------------------------------------------- diagnostics */
  var warnOnce = {}, warnCount = 0;
  function log(s) {
    if (warnCount > 40) return;
    var k = String(s);
    if (warnOnce[k]) return;
    warnOnce[k] = 1; warnCount++;
    try { api.log("HR " + QUALITY + " crate: " + k); } catch (e) {}
  }
  function tc(fn, label, fallback) {
    try { return fn(); } catch (e) { log(label + " · " + ((e && e.message) || e)); return fallback; }
  }
  function say(playerId, msg) {
    tc(function () { api.sendMessage(playerId, msg, { color: "yellow" }); }, "say", null);
  }
  function now() { return tc(function () { return api.now(); }, "now", 0) || 0; }

  /* ------------------------------------------------------------------- rng */
  function pick(entries) {                      // entries: [[value, weight], ...]
    var total = 0, i;
    for (i = 0; i < entries.length; i++) total += entries[i][1];
    var r = Math.random() * total;
    for (i = 0; i < entries.length; i++) { r -= entries[i][1]; if (r < 0) return entries[i][0]; }
    return entries[entries.length - 1][0];
  }
  function randi(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function perSlotTotem() {                     // whole-chest chance -> per-slot chance
    return 1 - Math.pow(1 - CFG.totemChestChance, 1 / SLOTS);
  }

  /* -------------------------------------------------------------- the roller */
  var W = CFG.weights;
  var POOL = [
    ["coins",        W.coins],
    ["thread",       W.thread],
    ["armour",       W.armour],
    ["needle",       W.needle],
    ["attribute",    W.attribute],
    ["crate",        W.crate],
    ["firstStitch",  W.firstStitch],
    ["lastStitch",   W.lastStitch],
    ["empty",        W.empty]
  ];

  function rollSlot() {
    // Totem is rolled first, per slot, at the converted rate. Everything else
    // is selected from the conditional-on-no-totem pool above.
    if (Math.random() < perSlotTotem()) {
      return { kind: "totem", item: "Knight Heart", amount: 1,
               display: "DEATHWARD TOTEM",
               desc: "One use · prevents one death" };
    }
    var kind = pick(POOL);
    if (kind === "coins") {
      var c = randi(CFG.coinStack[0], CFG.coinStack[1]);
      return { kind: kind, item: "Gold Coin", amount: c,
               display: "HOLLOWREACH COIN", desc: "Coin payout · " + c };
    }
    if (kind === "thread") {
      var t = randi(CFG.threadStack[0], CFG.threadStack[1]);
      return { kind: kind, item: "Cotton", amount: t,
               display: "THREAD", desc: "Weaving thread · " + t };
    }
    if (kind === "armour") {
      var ab = pick(CFG.armourBases);
      var piece = ARMOUR_PIECES[Math.floor(Math.random() * ARMOUR_PIECES.length)];
      return { kind: kind, item: ARMOUR_ITEM[ab] + " " + piece, amount: null,
               display: "BLANK " + String(ab).toUpperCase() + " " + String(piece).toUpperCase() + " · UNWOVEN",
               desc: "Blank armour from a " + QUALITY + " crate · " + ab + " base" };
    }
    if (kind === "needle") {
      var sb = pick(CFG.swordBases);
      return { kind: kind, item: SWORD_ITEM[sb], amount: null,
               display: "NEEDLE · T0 · " + String(sb).toUpperCase() + " · UNWOVEN",
               desc: "Base (T0) Needle · " + sb + " base" };
    }
    if (kind === "attribute") {
      var an = ATTRIBUTES[Math.floor(Math.random() * ATTRIBUTES.length)];
      return { kind: kind, item: "Book", amount: 1,
               display: "ATTRIBUTE · " + String(an).toUpperCase() + " · " + String(QUALITY).toUpperCase(),
               desc: (an + " · " + QUALITY + " quality attribute item") };
    }
    if (kind === "crate") {
      var cq = pick(CFG.crateReturns);
      var ui = UNIT_ITEM[cq];
      return { kind: kind, item: ui[0], amount: 1,
               display: ui[1], desc: "10 matching units open one " + cq + " chest" };
    }
    if (kind === "firstStitch") {
      return { kind: kind, item: "Gold Bar", amount: 1,
               display: "FIRST STITCH · CATALYST",
               desc: "Adds one attribute slot beyond the gear's normal count · max 1 per item" };
    }
    if (kind === "lastStitch") {
      return { kind: kind, item: "Diamond", amount: 1,
               display: "LAST STITCH · CATALYST",
               desc: "Raises one attribute application by one quality step · cap Flawless" };
    }
    return null;                                // empty slot
  }

  /* ----------------------------------------------------------------- chest io */
  function rigRead() {
    var raw = tc(function () { return api.getLobbyDbValue(DB_RIG); }, "rigread", "");
    if (typeof raw !== "string" || !raw) return {};
    var o = tc(function () { return JSON.parse(raw); }, "rigparse", null);
    return (o && typeof o === "object") ? o : {};
  }
  function rigWrite(map) {
    tc(function () { api.setLobbyDbValue(DB_RIG, JSON.stringify(map)); }, "rigwrite", null);
  }
  function chestPos() {
    var p = rigRead()[QUALITY];
    if (!p || typeof p[0] !== "number") return null;
    return [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])];
  }
  /* Bloxd chests are not guaranteed to expose all 36 slots (a single Chest
     block and a double chest differ). Probe once, then fill only the slots the
     chest actually has, so loot can never be silently lost. */
  var slotCap = null;
  function chestCapacity(pos, playerId) {
    if (slotCap !== null) return slotCap;
    var cap = 0;
    for (var i = 0; i < 54; i++) {
      var ok = tc(function (ii) { return function () { return api.setStandardChestItemSlot(pos, ii, "Air", null, playerId); }; }(i), "probe" + i, false);
      if (ok === false) break;
      cap = i + 1;
    }
    slotCap = Math.min(cap || SLOTS, SLOTS);
    if (slotCap < SLOTS) {
      log("chest only accepts " + slotCap + " slots; filling that many of the " + SLOTS + " rolled");
    }
    return slotCap;
  }

  function writeSlot(pos, idx, res, playerId) {
    if (!res) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, "Air", null, playerId); }, "clear" + idx, false);
    }
    var attrs = { customDisplayName: res.display, customDescription: res.desc };
    if (res.amount === null || res.amount === undefined) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, null, playerId, attrs); }, "slot" + idx, false);
    }
    return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, res.amount, playerId, attrs); }, "slot" + idx, false);
  }

  /* ------------------------------------------------------------------ tallies */
  function newTally() {
    return { slots: SLOTS, written: 0, empty: 0, coins: 0, thread: 0, armour: 0,
             needle: 0, needles: {}, armourBases: {}, attribute: 0, crate: 0,
             firstStitch: 0, lastStitch: 0, totem: 0, failedWrites: 0, overflow: 0,
             capacity: SLOTS, at: 0, who: "" };
  }
  function tallyWrite(t) {
    tc(function () { api.setLobbyDbValue(DB_TALLY, JSON.stringify(t)); }, "tally", null);
  }

  /* ------------------------------------------------------------- the opening */
  var busy = {};                                // playerId -> timestamp (re-entry guard)
  var lastRoll = {};                            // playerId -> tally

  function unitsHeld(playerId) {
    var n = tc(function () { return api.getInventoryItemAmount(playerId, CFG.unitBase); }, "units", 0);
    return (typeof n === "number" && isFinite(n)) ? Math.floor(n) : 0;
  }
  function consumeUnits(playerId, count) {
    return tc(function () { return api.removeItemName(playerId, CFG.unitBase, count); }, "consume", false);
  }

  function openCrate(playerId, pos) {
    // 1. gate + cost
    var held = unitsHeld(playerId);
    if (held < UNITS_PER_OPEN) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · you need " + UNITS_PER_OPEN +
          " " + CFG.unitDisplay + " units to open this. You are holding " + held + ".");
      return "preventOpen";
    }
    if (busy[playerId] && now() - busy[playerId] < 1500) return "preventOpen";
    busy[playerId] = now();

    // 2. consume before generating, so a failed roll cannot mint free loot
    if (consumeUnits(playerId, UNITS_PER_OPEN) === false) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · could not consume units; nothing opened.");
      return "preventOpen";
    }
    var after = unitsHeld(playerId);
    if (after > held - UNITS_PER_OPEN + 0 && after >= held) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · unit consumption unconfirmed; opening cancelled.");
      return "preventOpen";
    }

    // 3. roll 36 independent slots and write them into the physical chest
    var tally = newTally();
    tally.who = String(playerId);
    tally.at = now();
    var cap = chestCapacity(pos, playerId);
    tally.capacity = cap;
    for (var i = 0; i < SLOTS; i++) {
      if (i >= cap) { tally.overflow++; continue; }
      var res = rollSlot();
      if (writeSlot(pos, i, res, playerId) === false) { tally.failedWrites++; continue; }
      if (!res) { tally.empty++; continue; }
      tally.written++;
      if (res.kind === "coins") tally.coins += res.amount;
      else if (res.kind === "thread") tally.thread += res.amount;
      else if (res.kind === "armour") { tally.armour++; tally.armourBases[res.item] = (tally.armourBases[res.item] || 0) + 1; }
      else if (res.kind === "needle") { tally.needle++; tally.needles[res.item] = (tally.needles[res.item] || 0) + 1; }
      else if (res.kind === "attribute") tally.attribute++;
      else if (res.kind === "crate") tally.crate++;
      else if (res.kind === "firstStitch") tally.firstStitch++;
      else if (res.kind === "lastStitch") tally.lastStitch++;
      else if (res.kind === "totem") tally.totem++;
    }
    lastRoll[playerId] = tally;
    tallyWrite(tally);

    // 4. report in chat; the chest itself is the delivery
    var bits = [QUALITY.toUpperCase() + " CRATE OPENED · -" + UNITS_PER_OPEN + " units"];
    if (tally.coins) bits.push(tally.coins + " coins");
    if (tally.thread) bits.push(tally.thread + " thread");
    if (tally.armour) bits.push(tally.armour + " armour");
    if (tally.needle) bits.push(tally.needle + " needle");
    if (tally.attribute) bits.push(tally.attribute + " attribute");
    if (tally.crate) bits.push(tally.crate + " crate unit");
    if (tally.firstStitch) bits.push(tally.firstStitch + " first stitch");
    if (tally.lastStitch) bits.push(tally.lastStitch + " last stitch");
    if (tally.totem) bits.push(tally.totem + " totem");
    if (tally.written === 0) bits.push("nothing but empty slots");
    if (tally.overflow) bits.push("WARNING: chest holds only " + tally.capacity + " slots; " + tally.overflow + " rolled slots had no room");
    say(playerId, bits.join(" · "));
    say(playerId, "Loot is in the chest in front of you — open it to take it.");
    tc(function () { api.log("HR " + QUALITY + " open: " + JSON.stringify(tally)); }, "openlog", null);
    return null;                                 // allow the chest to open
  }

  function handleAttempt(playerId, x, y, z) {
    var pos = chestPos();
    if (!pos) return null;
    if (Math.floor(x) !== pos[0] || Math.floor(y) !== pos[1] || Math.floor(z) !== pos[2]) return null;
    return openCrate(playerId, pos);
  }

  /* --------------------------------------------------------------- chaining */
  (function chainCallbacks() {
    var prevChest = (typeof onPlayerAttemptOpenChest === "function") ? onPlayerAttemptOpenChest : null;
    onPlayerAttemptOpenChest = function (playerId, x, y, z, isMoon, isIron) {
      var r = null;
      if (prevChest) { r = prevChest(playerId, x, y, z, isMoon, isIron); if (r === "preventOpen") return r; }
      var mine = handleAttempt(playerId, x, y, z);
      return (mine === "preventOpen") ? mine : r;
    };

    var prevCmd = (typeof playerCommand === "function") ? playerCommand : null;
    playerCommand = function (playerId, msg) {
      var out = null;
      if (prevCmd) out = prevCmd(playerId, msg);
      if (out === true) return true;
      if (runCommand(playerId, msg)) return true;
      return (out === undefined || out === null) ? false : out;
    };
  })();

  /* --------------------------------------------------------------- commands */
  /* Iron chests are the only quest chest type with a passkey. World Code has no
     passkey API (api.md / callbacks.md contain none), and the passkey input
     screen is opened by the server, not the client. The one lever code has is
     the block itself: Bloxd clears block data when a block changes, and the
     lock timestamp lives in blockData.persisted.shared.passkeyLastUpdated.
     Re-placing the block therefore resets the lock state. That is what
     /crate <quality> unlock does — and it refuses to run while the chest holds
     loot, because re-placing a chest destroys its contents. */
  function clearLock(playerId) {
    var pos = chestPos();
    if (!pos) { say(playerId, "No crate chest placed yet. /crate " + QUALITY.toLowerCase() + " build"); return true; }
    var occupied = 0;
    for (var i = 0; i < SLOTS; i++) {
      var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(pos, ii); }; }(i), "unlockread" + i, null);
      if (it && it.name && it.name !== "Air") occupied++;
    }
    if (occupied > 0) {
      say(playerId, "Chest still holds " + occupied + " item slots — take everything out first. Replacing a chest destroys its contents, so I will not do it.");
      return true;
    }
    var before = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread", null);
    var beforeTxt = before ? JSON.stringify(before).slice(0, 180) : "none";
    var block = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], "Air"); }, "unlockair", null);
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], block); }, "unlockplace", null);
    if (typeof api.setBlockData === "function") {
      tc(function () { api.setBlockData(pos[0], pos[1], pos[2], {}); }, "unlockdata", null);
    }
    var after = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread2", null);
    slotCap = null;
    say(playerId, "Reset the " + block + " at " + pos.join(" ") + ". Block data was " + beforeTxt +
        ", now " + (after ? JSON.stringify(after).slice(0, 120) : "empty") + ".");
    if (block === "Iron Chest") {
      say(playerId, "If Bloxd still asks for a 4-digit code, it is re-issuing the iron chest passkey on placement — tell me and we use a plain Chest for that crate instead.");
    }
    return true;
  }

  function placeChest(playerId) {
    var p = tc(function () { return api.getPosition(playerId); }, "pos", null);
    if (!p || typeof p[0] !== "number") { say(playerId, "Cannot read your position."); return null; }
    var face = tc(function () { return api.getPlayerFacingInfo(playerId); }, "face", null);
    var dx = 0, dz = -1;
    if (face && face.dir && typeof face.dir[0] === "number") {
      var len = Math.sqrt(face.dir[0] * face.dir[0] + face.dir[2] * face.dir[2]);
      if (len > 0.01) { dx = face.dir[0] / len; dz = face.dir[2] / len; }
    }
    var bx = Math.floor(p[0] + dx * 3), bz = Math.floor(p[2] + dz * 3), by = Math.floor(p[1]);
    var pos = [bx, by, bz];
    var blockName = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(bx, by, bz, blockName); }, "setblock", null);
    var placed = tc(function () { return api.getBlock(bx, by, bz); }, "getblock", null);
    if (placed !== blockName) {                 // block refused: fall back, never leave no chest
      tc(function () { api.setBlock(bx, by, bz, "Chest"); }, "setblock-fallback", null);
      if (blockName !== "Chest") say(playerId, "This world will not take a " + blockName + " here; using a standard Chest instead.");
    }
    var map = rigRead(); map[QUALITY] = pos; rigWrite(map);
    slotCap = null;                             // re-probe: the chest is new
    // point the camera at the chest so the crosshair is on it
    tc(function () {
      api.setCameraDirection(playerId, [bx + 0.5 - p[0], by + 0.6 - (p[1] + 1.62), bz + 0.5 - p[2]]);
    }, "aim", null);
    for (var i = 0; i < SLOTS; i++) writeSlot(pos, i, null, playerId);
    return pos;
  }

  function giveUnits(playerId, n) {
    var added = tc(function () {
      return api.giveItem(playerId, CFG.unitBase, n,
        { customDisplayName: CFG.unitDisplay, customDescription: "10 matching units open one " + QUALITY + " chest" });
    }, "giveunits", 0);
    return added;
  }

  function runCommand(playerId, msg) {
    var parts = String(msg || "").replace(/^\//, "").trim().split(/\s+/);
    if (parts[0] !== "crate" && parts[0] !== "crates") return false;
    var q = (parts[1] || "").toLowerCase();
    var sub = (parts[2] || "").toLowerCase();

    if (q === "help") {
      say(playerId, "Crates: /crate frayed|even|fine|flawless build | units [n] | stats | where | slots | unlock");
      return true;
    }
    if (q !== QUALITY.toLowerCase()) return false;   // not my quality: let other blocks answer

    if (sub === "build") {
      var pos = placeChest(playerId);
      if (!pos) return true;
      say(playerId, String(QUALITY).toUpperCase() + " CRATE chest placed at " + pos.join(" ") +
          ". Use /crate " + QUALITY.toLowerCase() + " units 10, then right-click the chest.");
      return true;
    }
    if (sub === "units") {
      var n = parseInt(parts[3], 10);
      if (!isFinite(n) || n <= 0) n = UNITS_PER_OPEN;
      var added = giveUnits(playerId, n);
      say(playerId, "Granted " + n + " " + CFG.unitDisplay + " test units (" + added + " landed). Holding " + unitsHeld(playerId) + ".");
      return true;
    }
    if (sub === "where") {
      var c = chestPos();
      say(playerId, c ? String(QUALITY).toUpperCase() + " crate chest at " + c.join(" ") + " · holding " + unitsHeld(playerId) + " units"
                      : "No " + QUALITY + " crate chest placed. /crate " + QUALITY.toLowerCase() + " build");
      return true;
    }
    if (sub === "stats") {
      var t = tc(function () { return api.getLobbyDbValue(DB_TALLY); }, "tallyread", "");
      say(playerId, String(QUALITY).toUpperCase() + " · " + SLOTS + " slots · " + UNITS_PER_OPEN +
          " units/open · totem " + (CFG.totemChestChance * 100).toFixed(2) + "% per chest · last roll: " + (t || "none"));
      return true;
    }
    if (sub === "unlock" || sub === "clearcode" || sub === "wipe") return clearLock(playerId);
    if (sub === "slots") {                        // audit: what is physically in the chest now
      var cp = chestPos();
      if (!cp) { say(playerId, "No chest placed."); return true; }
      var lines = [], count = 0, nonEmpty = 0;
      for (var i = 0; i < SLOTS; i++) {
        var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(cp, ii); }; }(i), "read" + i, null);
        if (it && it.name && it.name !== "Air") {
          nonEmpty++;
          if (lines.length < 6) lines.push(i + ":" + it.name + "×" + it.amount);
        }
        count++;
      }
      say(playerId, "Chest " + cp.join(" ") + " · read " + count + " slots · " + nonEmpty + " occupied" +
          (lines.length ? " · " + lines.join(", ") : ""));
      return true;
    }
    say(playerId, "Unknown crate subcommand. /crate " + QUALITY.toLowerCase() + " build|units [n]|stats|where|slots|unlock");
    return true;
  }

  /* ------------------------------------------------------- load-time readout */
  tc(function () {
    api.log("HR crate block " + BLOCK + "/4 loaded: " + QUALITY +
            " · " + SLOTS + " slots · " + UNITS_PER_OPEN + " units · totem " +
            (CFG.totemChestChance * 100).toFixed(2) + "%/chest · chest " +
            (chestPos() ? chestPos().join(" ") : "unplaced"));
  }, "loadlog", null);

  // expose a tiny probe for the harness / debugging
  TC_PROBE["Frayed"] = { rollSlot: rollSlot, perSlotTotem: perSlotTotem, cfg: CFG, openCrate: openCrate };
})();

/* ============================================================================
 * HOLLOWREACH CRATE — CODE BLOCK 2 OF 4: EVEN CRATE
 * ----------------------------------------------------------------------------
 * Standalone. This block owns ONE crate quality end to end: its weights, its
 * 36-slot roller, its physical chest, its open handler and its commands.
 * Drop it alone into a world and the EVEN crate works by itself.
 *
 * Contract (fixed by design, do not "improve" without asking):
 *   - 10 matching crate units are consumed per opening. No extra opening fee.
 *   - 36 independent slots are rolled; empty slots are possible and normal.
 *   - Rewards are WRITTEN INTO THE PHYSICAL CHEST via
 *     api.setStandardChestItemSlot. Nothing is ever handed to the player's
 *     inventory by this code. The player opens the chest and takes what is in
 *     it — that is the only delivery path.
 *   - Totems roll per CRAFTED CHEST at 1% (at-least-one), converted to a
 *     per-slot chance so 36 slots do not multiply the odds.
 *
 * Weights are the draft values in uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md.
 * Commands:  /crate Even build | units [n] | stats | where | slots | help
 * ========================================================================== */
(function () {
  "use strict";

  var BUILD = "hollowreach_crates_v1";
  var QUALITY = "Even";
  var BLOCK = 2;
  var SLOTS = 36;
  var UNITS_PER_OPEN = 10;
  var DB_RIG = "hollowreach_crate_rig_v1";   // { "Frayed":[x,y,z], ... } every block reads this
  var DB_TALLY = "hollowreach_crate_tally_v1_" + QUALITY;

  /* Chest tier split (agreed): Frayed / Even / Fine use a plain "Chest",
     Flawless uses an "Iron Chest". CSS can only see the chest TYPE, never the
     roll result, so this is the only way to give a quality its own look.
     Iron chests are the passkey-capable type; /crate flawless unlock resets a
     stale lock (see the command help below). */
  var USE_CHEST_VARIANTS = true;

  /* ---------------------------------------------------------------- config */
  var CFG = {
    quality: QUALITY,
    unitPrice: 180,
    unitBase: "Fur",
    unitDisplay: "EVEN CRATE",
    chestBlock: "Chest",          // only used when USE_CHEST_VARIANTS is true
    totemChestChance: 0.01,
    coinStack: [30, 66],
    threadStack: [2, 3],
    weights: {"coins": 26, "thread": 14, "armour": 15, "needle": 0.1, "attribute": 0.25, "crate": 1.0, "firstStitch": 0.0, "lastStitch": 0.0, "empty": 43.65},
    swordBases: [["Starter", 55], ["Stone", 35], ["Diamond", 9], ["Magmasteel", 1]],
    armourBases: [["Iron", 80], ["Diamond", 19.8], ["Magmasteel", 0.2]],
    crateReturns: [["Fine", 1]]
  };

  /* ------------------------------------------------------- item name table */
  var SWORD_ITEM = {"Starter": "Wood Sword", "Stone": "Stone Sword", "Diamond": "Diamond Sword", "Magmasteel": "Moonstone Sword"};
  var ARMOUR_ITEM = {"Iron": "Iron", "Diamond": "Diamond", "Magmasteel": "Moonstone"};
  var ARMOUR_PIECES = ["Helmet", "Chestplate", "Leggings", "Boots", "Gauntlets"];
  var ATTRIBUTES = ["Lined", "Vented", "Lightened", "Reinforced", "Grained", "Biased"];
  var UNIT_ITEM = { Frayed: ["Bone", "FRAYED CRATE"], Even: ["Fur", "EVEN CRATE"],
                    Fine: ["Diamond Fragment", "FINE CRATE"], Flawless: ["Gold Fragment", "FLAWLESS CRATE"] };

  /* ------------------------------------------------------------- diagnostics */
  var warnOnce = {}, warnCount = 0;
  function log(s) {
    if (warnCount > 40) return;
    var k = String(s);
    if (warnOnce[k]) return;
    warnOnce[k] = 1; warnCount++;
    try { api.log("HR " + QUALITY + " crate: " + k); } catch (e) {}
  }
  function tc(fn, label, fallback) {
    try { return fn(); } catch (e) { log(label + " · " + ((e && e.message) || e)); return fallback; }
  }
  function say(playerId, msg) {
    tc(function () { api.sendMessage(playerId, msg, { color: "yellow" }); }, "say", null);
  }
  function now() { return tc(function () { return api.now(); }, "now", 0) || 0; }

  /* ------------------------------------------------------------------- rng */
  function pick(entries) {                      // entries: [[value, weight], ...]
    var total = 0, i;
    for (i = 0; i < entries.length; i++) total += entries[i][1];
    var r = Math.random() * total;
    for (i = 0; i < entries.length; i++) { r -= entries[i][1]; if (r < 0) return entries[i][0]; }
    return entries[entries.length - 1][0];
  }
  function randi(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function perSlotTotem() {                     // whole-chest chance -> per-slot chance
    return 1 - Math.pow(1 - CFG.totemChestChance, 1 / SLOTS);
  }

  /* -------------------------------------------------------------- the roller */
  var W = CFG.weights;
  var POOL = [
    ["coins",        W.coins],
    ["thread",       W.thread],
    ["armour",       W.armour],
    ["needle",       W.needle],
    ["attribute",    W.attribute],
    ["crate",        W.crate],
    ["firstStitch",  W.firstStitch],
    ["lastStitch",   W.lastStitch],
    ["empty",        W.empty]
  ];

  function rollSlot() {
    // Totem is rolled first, per slot, at the converted rate. Everything else
    // is selected from the conditional-on-no-totem pool above.
    if (Math.random() < perSlotTotem()) {
      return { kind: "totem", item: "Knight Heart", amount: 1,
               display: "DEATHWARD TOTEM",
               desc: "One use · prevents one death" };
    }
    var kind = pick(POOL);
    if (kind === "coins") {
      var c = randi(CFG.coinStack[0], CFG.coinStack[1]);
      return { kind: kind, item: "Gold Coin", amount: c,
               display: "HOLLOWREACH COIN", desc: "Coin payout · " + c };
    }
    if (kind === "thread") {
      var t = randi(CFG.threadStack[0], CFG.threadStack[1]);
      return { kind: kind, item: "Cotton", amount: t,
               display: "THREAD", desc: "Weaving thread · " + t };
    }
    if (kind === "armour") {
      var ab = pick(CFG.armourBases);
      var piece = ARMOUR_PIECES[Math.floor(Math.random() * ARMOUR_PIECES.length)];
      return { kind: kind, item: ARMOUR_ITEM[ab] + " " + piece, amount: null,
               display: "BLANK " + String(ab).toUpperCase() + " " + String(piece).toUpperCase() + " · UNWOVEN",
               desc: "Blank armour from a " + QUALITY + " crate · " + ab + " base" };
    }
    if (kind === "needle") {
      var sb = pick(CFG.swordBases);
      return { kind: kind, item: SWORD_ITEM[sb], amount: null,
               display: "NEEDLE · T0 · " + String(sb).toUpperCase() + " · UNWOVEN",
               desc: "Base (T0) Needle · " + sb + " base" };
    }
    if (kind === "attribute") {
      var an = ATTRIBUTES[Math.floor(Math.random() * ATTRIBUTES.length)];
      return { kind: kind, item: "Book", amount: 1,
               display: "ATTRIBUTE · " + String(an).toUpperCase() + " · " + String(QUALITY).toUpperCase(),
               desc: (an + " · " + QUALITY + " quality attribute item") };
    }
    if (kind === "crate") {
      var cq = pick(CFG.crateReturns);
      var ui = UNIT_ITEM[cq];
      return { kind: kind, item: ui[0], amount: 1,
               display: ui[1], desc: "10 matching units open one " + cq + " chest" };
    }
    if (kind === "firstStitch") {
      return { kind: kind, item: "Gold Bar", amount: 1,
               display: "FIRST STITCH · CATALYST",
               desc: "Adds one attribute slot beyond the gear's normal count · max 1 per item" };
    }
    if (kind === "lastStitch") {
      return { kind: kind, item: "Diamond", amount: 1,
               display: "LAST STITCH · CATALYST",
               desc: "Raises one attribute application by one quality step · cap Flawless" };
    }
    return null;                                // empty slot
  }

  /* ----------------------------------------------------------------- chest io */
  function rigRead() {
    var raw = tc(function () { return api.getLobbyDbValue(DB_RIG); }, "rigread", "");
    if (typeof raw !== "string" || !raw) return {};
    var o = tc(function () { return JSON.parse(raw); }, "rigparse", null);
    return (o && typeof o === "object") ? o : {};
  }
  function rigWrite(map) {
    tc(function () { api.setLobbyDbValue(DB_RIG, JSON.stringify(map)); }, "rigwrite", null);
  }
  function chestPos() {
    var p = rigRead()[QUALITY];
    if (!p || typeof p[0] !== "number") return null;
    return [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])];
  }
  /* Bloxd chests are not guaranteed to expose all 36 slots (a single Chest
     block and a double chest differ). Probe once, then fill only the slots the
     chest actually has, so loot can never be silently lost. */
  var slotCap = null;
  function chestCapacity(pos, playerId) {
    if (slotCap !== null) return slotCap;
    var cap = 0;
    for (var i = 0; i < 54; i++) {
      var ok = tc(function (ii) { return function () { return api.setStandardChestItemSlot(pos, ii, "Air", null, playerId); }; }(i), "probe" + i, false);
      if (ok === false) break;
      cap = i + 1;
    }
    slotCap = Math.min(cap || SLOTS, SLOTS);
    if (slotCap < SLOTS) {
      log("chest only accepts " + slotCap + " slots; filling that many of the " + SLOTS + " rolled");
    }
    return slotCap;
  }

  function writeSlot(pos, idx, res, playerId) {
    if (!res) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, "Air", null, playerId); }, "clear" + idx, false);
    }
    var attrs = { customDisplayName: res.display, customDescription: res.desc };
    if (res.amount === null || res.amount === undefined) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, null, playerId, attrs); }, "slot" + idx, false);
    }
    return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, res.amount, playerId, attrs); }, "slot" + idx, false);
  }

  /* ------------------------------------------------------------------ tallies */
  function newTally() {
    return { slots: SLOTS, written: 0, empty: 0, coins: 0, thread: 0, armour: 0,
             needle: 0, needles: {}, armourBases: {}, attribute: 0, crate: 0,
             firstStitch: 0, lastStitch: 0, totem: 0, failedWrites: 0, overflow: 0,
             capacity: SLOTS, at: 0, who: "" };
  }
  function tallyWrite(t) {
    tc(function () { api.setLobbyDbValue(DB_TALLY, JSON.stringify(t)); }, "tally", null);
  }

  /* ------------------------------------------------------------- the opening */
  var busy = {};                                // playerId -> timestamp (re-entry guard)
  var lastRoll = {};                            // playerId -> tally

  function unitsHeld(playerId) {
    var n = tc(function () { return api.getInventoryItemAmount(playerId, CFG.unitBase); }, "units", 0);
    return (typeof n === "number" && isFinite(n)) ? Math.floor(n) : 0;
  }
  function consumeUnits(playerId, count) {
    return tc(function () { return api.removeItemName(playerId, CFG.unitBase, count); }, "consume", false);
  }

  function openCrate(playerId, pos) {
    // 1. gate + cost
    var held = unitsHeld(playerId);
    if (held < UNITS_PER_OPEN) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · you need " + UNITS_PER_OPEN +
          " " + CFG.unitDisplay + " units to open this. You are holding " + held + ".");
      return "preventOpen";
    }
    if (busy[playerId] && now() - busy[playerId] < 1500) return "preventOpen";
    busy[playerId] = now();

    // 2. consume before generating, so a failed roll cannot mint free loot
    if (consumeUnits(playerId, UNITS_PER_OPEN) === false) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · could not consume units; nothing opened.");
      return "preventOpen";
    }
    var after = unitsHeld(playerId);
    if (after > held - UNITS_PER_OPEN + 0 && after >= held) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · unit consumption unconfirmed; opening cancelled.");
      return "preventOpen";
    }

    // 3. roll 36 independent slots and write them into the physical chest
    var tally = newTally();
    tally.who = String(playerId);
    tally.at = now();
    var cap = chestCapacity(pos, playerId);
    tally.capacity = cap;
    for (var i = 0; i < SLOTS; i++) {
      if (i >= cap) { tally.overflow++; continue; }
      var res = rollSlot();
      if (writeSlot(pos, i, res, playerId) === false) { tally.failedWrites++; continue; }
      if (!res) { tally.empty++; continue; }
      tally.written++;
      if (res.kind === "coins") tally.coins += res.amount;
      else if (res.kind === "thread") tally.thread += res.amount;
      else if (res.kind === "armour") { tally.armour++; tally.armourBases[res.item] = (tally.armourBases[res.item] || 0) + 1; }
      else if (res.kind === "needle") { tally.needle++; tally.needles[res.item] = (tally.needles[res.item] || 0) + 1; }
      else if (res.kind === "attribute") tally.attribute++;
      else if (res.kind === "crate") tally.crate++;
      else if (res.kind === "firstStitch") tally.firstStitch++;
      else if (res.kind === "lastStitch") tally.lastStitch++;
      else if (res.kind === "totem") tally.totem++;
    }
    lastRoll[playerId] = tally;
    tallyWrite(tally);

    // 4. report in chat; the chest itself is the delivery
    var bits = [QUALITY.toUpperCase() + " CRATE OPENED · -" + UNITS_PER_OPEN + " units"];
    if (tally.coins) bits.push(tally.coins + " coins");
    if (tally.thread) bits.push(tally.thread + " thread");
    if (tally.armour) bits.push(tally.armour + " armour");
    if (tally.needle) bits.push(tally.needle + " needle");
    if (tally.attribute) bits.push(tally.attribute + " attribute");
    if (tally.crate) bits.push(tally.crate + " crate unit");
    if (tally.firstStitch) bits.push(tally.firstStitch + " first stitch");
    if (tally.lastStitch) bits.push(tally.lastStitch + " last stitch");
    if (tally.totem) bits.push(tally.totem + " totem");
    if (tally.written === 0) bits.push("nothing but empty slots");
    if (tally.overflow) bits.push("WARNING: chest holds only " + tally.capacity + " slots; " + tally.overflow + " rolled slots had no room");
    say(playerId, bits.join(" · "));
    say(playerId, "Loot is in the chest in front of you — open it to take it.");
    tc(function () { api.log("HR " + QUALITY + " open: " + JSON.stringify(tally)); }, "openlog", null);
    return null;                                 // allow the chest to open
  }

  function handleAttempt(playerId, x, y, z) {
    var pos = chestPos();
    if (!pos) return null;
    if (Math.floor(x) !== pos[0] || Math.floor(y) !== pos[1] || Math.floor(z) !== pos[2]) return null;
    return openCrate(playerId, pos);
  }

  /* --------------------------------------------------------------- chaining */
  (function chainCallbacks() {
    var prevChest = (typeof onPlayerAttemptOpenChest === "function") ? onPlayerAttemptOpenChest : null;
    onPlayerAttemptOpenChest = function (playerId, x, y, z, isMoon, isIron) {
      var r = null;
      if (prevChest) { r = prevChest(playerId, x, y, z, isMoon, isIron); if (r === "preventOpen") return r; }
      var mine = handleAttempt(playerId, x, y, z);
      return (mine === "preventOpen") ? mine : r;
    };

    var prevCmd = (typeof playerCommand === "function") ? playerCommand : null;
    playerCommand = function (playerId, msg) {
      var out = null;
      if (prevCmd) out = prevCmd(playerId, msg);
      if (out === true) return true;
      if (runCommand(playerId, msg)) return true;
      return (out === undefined || out === null) ? false : out;
    };
  })();

  /* --------------------------------------------------------------- commands */
  /* Iron chests are the only quest chest type with a passkey. World Code has no
     passkey API (api.md / callbacks.md contain none), and the passkey input
     screen is opened by the server, not the client. The one lever code has is
     the block itself: Bloxd clears block data when a block changes, and the
     lock timestamp lives in blockData.persisted.shared.passkeyLastUpdated.
     Re-placing the block therefore resets the lock state. That is what
     /crate <quality> unlock does — and it refuses to run while the chest holds
     loot, because re-placing a chest destroys its contents. */
  function clearLock(playerId) {
    var pos = chestPos();
    if (!pos) { say(playerId, "No crate chest placed yet. /crate " + QUALITY.toLowerCase() + " build"); return true; }
    var occupied = 0;
    for (var i = 0; i < SLOTS; i++) {
      var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(pos, ii); }; }(i), "unlockread" + i, null);
      if (it && it.name && it.name !== "Air") occupied++;
    }
    if (occupied > 0) {
      say(playerId, "Chest still holds " + occupied + " item slots — take everything out first. Replacing a chest destroys its contents, so I will not do it.");
      return true;
    }
    var before = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread", null);
    var beforeTxt = before ? JSON.stringify(before).slice(0, 180) : "none";
    var block = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], "Air"); }, "unlockair", null);
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], block); }, "unlockplace", null);
    if (typeof api.setBlockData === "function") {
      tc(function () { api.setBlockData(pos[0], pos[1], pos[2], {}); }, "unlockdata", null);
    }
    var after = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread2", null);
    slotCap = null;
    say(playerId, "Reset the " + block + " at " + pos.join(" ") + ". Block data was " + beforeTxt +
        ", now " + (after ? JSON.stringify(after).slice(0, 120) : "empty") + ".");
    if (block === "Iron Chest") {
      say(playerId, "If Bloxd still asks for a 4-digit code, it is re-issuing the iron chest passkey on placement — tell me and we use a plain Chest for that crate instead.");
    }
    return true;
  }

  function placeChest(playerId) {
    var p = tc(function () { return api.getPosition(playerId); }, "pos", null);
    if (!p || typeof p[0] !== "number") { say(playerId, "Cannot read your position."); return null; }
    var face = tc(function () { return api.getPlayerFacingInfo(playerId); }, "face", null);
    var dx = 0, dz = -1;
    if (face && face.dir && typeof face.dir[0] === "number") {
      var len = Math.sqrt(face.dir[0] * face.dir[0] + face.dir[2] * face.dir[2]);
      if (len > 0.01) { dx = face.dir[0] / len; dz = face.dir[2] / len; }
    }
    var bx = Math.floor(p[0] + dx * 3), bz = Math.floor(p[2] + dz * 3), by = Math.floor(p[1]);
    var pos = [bx, by, bz];
    var blockName = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(bx, by, bz, blockName); }, "setblock", null);
    var placed = tc(function () { return api.getBlock(bx, by, bz); }, "getblock", null);
    if (placed !== blockName) {                 // block refused: fall back, never leave no chest
      tc(function () { api.setBlock(bx, by, bz, "Chest"); }, "setblock-fallback", null);
      if (blockName !== "Chest") say(playerId, "This world will not take a " + blockName + " here; using a standard Chest instead.");
    }
    var map = rigRead(); map[QUALITY] = pos; rigWrite(map);
    slotCap = null;                             // re-probe: the chest is new
    // point the camera at the chest so the crosshair is on it
    tc(function () {
      api.setCameraDirection(playerId, [bx + 0.5 - p[0], by + 0.6 - (p[1] + 1.62), bz + 0.5 - p[2]]);
    }, "aim", null);
    for (var i = 0; i < SLOTS; i++) writeSlot(pos, i, null, playerId);
    return pos;
  }

  function giveUnits(playerId, n) {
    var added = tc(function () {
      return api.giveItem(playerId, CFG.unitBase, n,
        { customDisplayName: CFG.unitDisplay, customDescription: "10 matching units open one " + QUALITY + " chest" });
    }, "giveunits", 0);
    return added;
  }

  function runCommand(playerId, msg) {
    var parts = String(msg || "").replace(/^\//, "").trim().split(/\s+/);
    if (parts[0] !== "crate" && parts[0] !== "crates") return false;
    var q = (parts[1] || "").toLowerCase();
    var sub = (parts[2] || "").toLowerCase();

    if (q === "help") {
      say(playerId, "Crates: /crate frayed|even|fine|flawless build | units [n] | stats | where | slots | unlock");
      return true;
    }
    if (q !== QUALITY.toLowerCase()) return false;   // not my quality: let other blocks answer

    if (sub === "build") {
      var pos = placeChest(playerId);
      if (!pos) return true;
      say(playerId, String(QUALITY).toUpperCase() + " CRATE chest placed at " + pos.join(" ") +
          ". Use /crate " + QUALITY.toLowerCase() + " units 10, then right-click the chest.");
      return true;
    }
    if (sub === "units") {
      var n = parseInt(parts[3], 10);
      if (!isFinite(n) || n <= 0) n = UNITS_PER_OPEN;
      var added = giveUnits(playerId, n);
      say(playerId, "Granted " + n + " " + CFG.unitDisplay + " test units (" + added + " landed). Holding " + unitsHeld(playerId) + ".");
      return true;
    }
    if (sub === "where") {
      var c = chestPos();
      say(playerId, c ? String(QUALITY).toUpperCase() + " crate chest at " + c.join(" ") + " · holding " + unitsHeld(playerId) + " units"
                      : "No " + QUALITY + " crate chest placed. /crate " + QUALITY.toLowerCase() + " build");
      return true;
    }
    if (sub === "stats") {
      var t = tc(function () { return api.getLobbyDbValue(DB_TALLY); }, "tallyread", "");
      say(playerId, String(QUALITY).toUpperCase() + " · " + SLOTS + " slots · " + UNITS_PER_OPEN +
          " units/open · totem " + (CFG.totemChestChance * 100).toFixed(2) + "% per chest · last roll: " + (t || "none"));
      return true;
    }
    if (sub === "unlock" || sub === "clearcode" || sub === "wipe") return clearLock(playerId);
    if (sub === "slots") {                        // audit: what is physically in the chest now
      var cp = chestPos();
      if (!cp) { say(playerId, "No chest placed."); return true; }
      var lines = [], count = 0, nonEmpty = 0;
      for (var i = 0; i < SLOTS; i++) {
        var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(cp, ii); }; }(i), "read" + i, null);
        if (it && it.name && it.name !== "Air") {
          nonEmpty++;
          if (lines.length < 6) lines.push(i + ":" + it.name + "×" + it.amount);
        }
        count++;
      }
      say(playerId, "Chest " + cp.join(" ") + " · read " + count + " slots · " + nonEmpty + " occupied" +
          (lines.length ? " · " + lines.join(", ") : ""));
      return true;
    }
    say(playerId, "Unknown crate subcommand. /crate " + QUALITY.toLowerCase() + " build|units [n]|stats|where|slots|unlock");
    return true;
  }

  /* ------------------------------------------------------- load-time readout */
  tc(function () {
    api.log("HR crate block " + BLOCK + "/4 loaded: " + QUALITY +
            " · " + SLOTS + " slots · " + UNITS_PER_OPEN + " units · totem " +
            (CFG.totemChestChance * 100).toFixed(2) + "%/chest · chest " +
            (chestPos() ? chestPos().join(" ") : "unplaced"));
  }, "loadlog", null);

  // expose a tiny probe for the harness / debugging
  TC_PROBE["Even"] = { rollSlot: rollSlot, perSlotTotem: perSlotTotem, cfg: CFG, openCrate: openCrate };
})();

/* ============================================================================
 * HOLLOWREACH CRATE — CODE BLOCK 3 OF 4: FINE CRATE
 * ----------------------------------------------------------------------------
 * Standalone. This block owns ONE crate quality end to end: its weights, its
 * 36-slot roller, its physical chest, its open handler and its commands.
 * Drop it alone into a world and the FINE crate works by itself.
 *
 * Contract (fixed by design, do not "improve" without asking):
 *   - 10 matching crate units are consumed per opening. No extra opening fee.
 *   - 36 independent slots are rolled; empty slots are possible and normal.
 *   - Rewards are WRITTEN INTO THE PHYSICAL CHEST via
 *     api.setStandardChestItemSlot. Nothing is ever handed to the player's
 *     inventory by this code. The player opens the chest and takes what is in
 *     it — that is the only delivery path.
 *   - Totems roll per CRAFTED CHEST at 5% (at-least-one), converted to a
 *     per-slot chance so 36 slots do not multiply the odds.
 *
 * Weights are the draft values in uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md.
 * Commands:  /crate Fine build | units [n] | stats | where | slots | help
 * ========================================================================== */
(function () {
  "use strict";

  var BUILD = "hollowreach_crates_v1";
  var QUALITY = "Fine";
  var BLOCK = 3;
  var SLOTS = 36;
  var UNITS_PER_OPEN = 10;
  var DB_RIG = "hollowreach_crate_rig_v1";   // { "Frayed":[x,y,z], ... } every block reads this
  var DB_TALLY = "hollowreach_crate_tally_v1_" + QUALITY;

  /* Chest tier split (agreed): Frayed / Even / Fine use a plain "Chest",
     Flawless uses an "Iron Chest". CSS can only see the chest TYPE, never the
     roll result, so this is the only way to give a quality its own look.
     Iron chests are the passkey-capable type; /crate flawless unlock resets a
     stale lock (see the command help below). */
  var USE_CHEST_VARIANTS = true;

  /* ---------------------------------------------------------------- config */
  var CFG = {
    quality: QUALITY,
    unitPrice: 820,
    unitBase: "Diamond Fragment",
    unitDisplay: "FINE CRATE",
    chestBlock: "Chest",          // only used when USE_CHEST_VARIANTS is true
    totemChestChance: 0.05,
    coinStack: [150, 325],
    threadStack: [3, 5],
    weights: {"coins": 24, "thread": 13, "armour": 18, "needle": 0.2, "attribute": 0.5, "crate": 0.75, "firstStitch": 0.15, "lastStitch": 0.0, "empty": 43.4},
    swordBases: [["Starter", 30], ["Stone", 35], ["Diamond", 32], ["Magmasteel", 3]],
    armourBases: [["Iron", 65], ["Diamond", 34.65], ["Magmasteel", 0.35]],
    crateReturns: [["Flawless", 0.5], ["Even", 0.5]]
  };

  /* ------------------------------------------------------- item name table */
  var SWORD_ITEM = {"Starter": "Wood Sword", "Stone": "Stone Sword", "Diamond": "Diamond Sword", "Magmasteel": "Moonstone Sword"};
  var ARMOUR_ITEM = {"Iron": "Iron", "Diamond": "Diamond", "Magmasteel": "Moonstone"};
  var ARMOUR_PIECES = ["Helmet", "Chestplate", "Leggings", "Boots", "Gauntlets"];
  var ATTRIBUTES = ["Lined", "Vented", "Lightened", "Reinforced", "Grained", "Biased"];
  var UNIT_ITEM = { Frayed: ["Bone", "FRAYED CRATE"], Even: ["Fur", "EVEN CRATE"],
                    Fine: ["Diamond Fragment", "FINE CRATE"], Flawless: ["Gold Fragment", "FLAWLESS CRATE"] };

  /* ------------------------------------------------------------- diagnostics */
  var warnOnce = {}, warnCount = 0;
  function log(s) {
    if (warnCount > 40) return;
    var k = String(s);
    if (warnOnce[k]) return;
    warnOnce[k] = 1; warnCount++;
    try { api.log("HR " + QUALITY + " crate: " + k); } catch (e) {}
  }
  function tc(fn, label, fallback) {
    try { return fn(); } catch (e) { log(label + " · " + ((e && e.message) || e)); return fallback; }
  }
  function say(playerId, msg) {
    tc(function () { api.sendMessage(playerId, msg, { color: "yellow" }); }, "say", null);
  }
  function now() { return tc(function () { return api.now(); }, "now", 0) || 0; }

  /* ------------------------------------------------------------------- rng */
  function pick(entries) {                      // entries: [[value, weight], ...]
    var total = 0, i;
    for (i = 0; i < entries.length; i++) total += entries[i][1];
    var r = Math.random() * total;
    for (i = 0; i < entries.length; i++) { r -= entries[i][1]; if (r < 0) return entries[i][0]; }
    return entries[entries.length - 1][0];
  }
  function randi(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function perSlotTotem() {                     // whole-chest chance -> per-slot chance
    return 1 - Math.pow(1 - CFG.totemChestChance, 1 / SLOTS);
  }

  /* -------------------------------------------------------------- the roller */
  var W = CFG.weights;
  var POOL = [
    ["coins",        W.coins],
    ["thread",       W.thread],
    ["armour",       W.armour],
    ["needle",       W.needle],
    ["attribute",    W.attribute],
    ["crate",        W.crate],
    ["firstStitch",  W.firstStitch],
    ["lastStitch",   W.lastStitch],
    ["empty",        W.empty]
  ];

  function rollSlot() {
    // Totem is rolled first, per slot, at the converted rate. Everything else
    // is selected from the conditional-on-no-totem pool above.
    if (Math.random() < perSlotTotem()) {
      return { kind: "totem", item: "Knight Heart", amount: 1,
               display: "DEATHWARD TOTEM",
               desc: "One use · prevents one death" };
    }
    var kind = pick(POOL);
    if (kind === "coins") {
      var c = randi(CFG.coinStack[0], CFG.coinStack[1]);
      return { kind: kind, item: "Gold Coin", amount: c,
               display: "HOLLOWREACH COIN", desc: "Coin payout · " + c };
    }
    if (kind === "thread") {
      var t = randi(CFG.threadStack[0], CFG.threadStack[1]);
      return { kind: kind, item: "Cotton", amount: t,
               display: "THREAD", desc: "Weaving thread · " + t };
    }
    if (kind === "armour") {
      var ab = pick(CFG.armourBases);
      var piece = ARMOUR_PIECES[Math.floor(Math.random() * ARMOUR_PIECES.length)];
      return { kind: kind, item: ARMOUR_ITEM[ab] + " " + piece, amount: null,
               display: "BLANK " + String(ab).toUpperCase() + " " + String(piece).toUpperCase() + " · UNWOVEN",
               desc: "Blank armour from a " + QUALITY + " crate · " + ab + " base" };
    }
    if (kind === "needle") {
      var sb = pick(CFG.swordBases);
      return { kind: kind, item: SWORD_ITEM[sb], amount: null,
               display: "NEEDLE · T0 · " + String(sb).toUpperCase() + " · UNWOVEN",
               desc: "Base (T0) Needle · " + sb + " base" };
    }
    if (kind === "attribute") {
      var an = ATTRIBUTES[Math.floor(Math.random() * ATTRIBUTES.length)];
      return { kind: kind, item: "Book", amount: 1,
               display: "ATTRIBUTE · " + String(an).toUpperCase() + " · " + String(QUALITY).toUpperCase(),
               desc: (an + " · " + QUALITY + " quality attribute item") };
    }
    if (kind === "crate") {
      var cq = pick(CFG.crateReturns);
      var ui = UNIT_ITEM[cq];
      return { kind: kind, item: ui[0], amount: 1,
               display: ui[1], desc: "10 matching units open one " + cq + " chest" };
    }
    if (kind === "firstStitch") {
      return { kind: kind, item: "Gold Bar", amount: 1,
               display: "FIRST STITCH · CATALYST",
               desc: "Adds one attribute slot beyond the gear's normal count · max 1 per item" };
    }
    if (kind === "lastStitch") {
      return { kind: kind, item: "Diamond", amount: 1,
               display: "LAST STITCH · CATALYST",
               desc: "Raises one attribute application by one quality step · cap Flawless" };
    }
    return null;                                // empty slot
  }

  /* ----------------------------------------------------------------- chest io */
  function rigRead() {
    var raw = tc(function () { return api.getLobbyDbValue(DB_RIG); }, "rigread", "");
    if (typeof raw !== "string" || !raw) return {};
    var o = tc(function () { return JSON.parse(raw); }, "rigparse", null);
    return (o && typeof o === "object") ? o : {};
  }
  function rigWrite(map) {
    tc(function () { api.setLobbyDbValue(DB_RIG, JSON.stringify(map)); }, "rigwrite", null);
  }
  function chestPos() {
    var p = rigRead()[QUALITY];
    if (!p || typeof p[0] !== "number") return null;
    return [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])];
  }
  /* Bloxd chests are not guaranteed to expose all 36 slots (a single Chest
     block and a double chest differ). Probe once, then fill only the slots the
     chest actually has, so loot can never be silently lost. */
  var slotCap = null;
  function chestCapacity(pos, playerId) {
    if (slotCap !== null) return slotCap;
    var cap = 0;
    for (var i = 0; i < 54; i++) {
      var ok = tc(function (ii) { return function () { return api.setStandardChestItemSlot(pos, ii, "Air", null, playerId); }; }(i), "probe" + i, false);
      if (ok === false) break;
      cap = i + 1;
    }
    slotCap = Math.min(cap || SLOTS, SLOTS);
    if (slotCap < SLOTS) {
      log("chest only accepts " + slotCap + " slots; filling that many of the " + SLOTS + " rolled");
    }
    return slotCap;
  }

  function writeSlot(pos, idx, res, playerId) {
    if (!res) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, "Air", null, playerId); }, "clear" + idx, false);
    }
    var attrs = { customDisplayName: res.display, customDescription: res.desc };
    if (res.amount === null || res.amount === undefined) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, null, playerId, attrs); }, "slot" + idx, false);
    }
    return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, res.amount, playerId, attrs); }, "slot" + idx, false);
  }

  /* ------------------------------------------------------------------ tallies */
  function newTally() {
    return { slots: SLOTS, written: 0, empty: 0, coins: 0, thread: 0, armour: 0,
             needle: 0, needles: {}, armourBases: {}, attribute: 0, crate: 0,
             firstStitch: 0, lastStitch: 0, totem: 0, failedWrites: 0, overflow: 0,
             capacity: SLOTS, at: 0, who: "" };
  }
  function tallyWrite(t) {
    tc(function () { api.setLobbyDbValue(DB_TALLY, JSON.stringify(t)); }, "tally", null);
  }

  /* ------------------------------------------------------------- the opening */
  var busy = {};                                // playerId -> timestamp (re-entry guard)
  var lastRoll = {};                            // playerId -> tally

  function unitsHeld(playerId) {
    var n = tc(function () { return api.getInventoryItemAmount(playerId, CFG.unitBase); }, "units", 0);
    return (typeof n === "number" && isFinite(n)) ? Math.floor(n) : 0;
  }
  function consumeUnits(playerId, count) {
    return tc(function () { return api.removeItemName(playerId, CFG.unitBase, count); }, "consume", false);
  }

  function openCrate(playerId, pos) {
    // 1. gate + cost
    var held = unitsHeld(playerId);
    if (held < UNITS_PER_OPEN) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · you need " + UNITS_PER_OPEN +
          " " + CFG.unitDisplay + " units to open this. You are holding " + held + ".");
      return "preventOpen";
    }
    if (busy[playerId] && now() - busy[playerId] < 1500) return "preventOpen";
    busy[playerId] = now();

    // 2. consume before generating, so a failed roll cannot mint free loot
    if (consumeUnits(playerId, UNITS_PER_OPEN) === false) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · could not consume units; nothing opened.");
      return "preventOpen";
    }
    var after = unitsHeld(playerId);
    if (after > held - UNITS_PER_OPEN + 0 && after >= held) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · unit consumption unconfirmed; opening cancelled.");
      return "preventOpen";
    }

    // 3. roll 36 independent slots and write them into the physical chest
    var tally = newTally();
    tally.who = String(playerId);
    tally.at = now();
    var cap = chestCapacity(pos, playerId);
    tally.capacity = cap;
    for (var i = 0; i < SLOTS; i++) {
      if (i >= cap) { tally.overflow++; continue; }
      var res = rollSlot();
      if (writeSlot(pos, i, res, playerId) === false) { tally.failedWrites++; continue; }
      if (!res) { tally.empty++; continue; }
      tally.written++;
      if (res.kind === "coins") tally.coins += res.amount;
      else if (res.kind === "thread") tally.thread += res.amount;
      else if (res.kind === "armour") { tally.armour++; tally.armourBases[res.item] = (tally.armourBases[res.item] || 0) + 1; }
      else if (res.kind === "needle") { tally.needle++; tally.needles[res.item] = (tally.needles[res.item] || 0) + 1; }
      else if (res.kind === "attribute") tally.attribute++;
      else if (res.kind === "crate") tally.crate++;
      else if (res.kind === "firstStitch") tally.firstStitch++;
      else if (res.kind === "lastStitch") tally.lastStitch++;
      else if (res.kind === "totem") tally.totem++;
    }
    lastRoll[playerId] = tally;
    tallyWrite(tally);

    // 4. report in chat; the chest itself is the delivery
    var bits = [QUALITY.toUpperCase() + " CRATE OPENED · -" + UNITS_PER_OPEN + " units"];
    if (tally.coins) bits.push(tally.coins + " coins");
    if (tally.thread) bits.push(tally.thread + " thread");
    if (tally.armour) bits.push(tally.armour + " armour");
    if (tally.needle) bits.push(tally.needle + " needle");
    if (tally.attribute) bits.push(tally.attribute + " attribute");
    if (tally.crate) bits.push(tally.crate + " crate unit");
    if (tally.firstStitch) bits.push(tally.firstStitch + " first stitch");
    if (tally.lastStitch) bits.push(tally.lastStitch + " last stitch");
    if (tally.totem) bits.push(tally.totem + " totem");
    if (tally.written === 0) bits.push("nothing but empty slots");
    if (tally.overflow) bits.push("WARNING: chest holds only " + tally.capacity + " slots; " + tally.overflow + " rolled slots had no room");
    say(playerId, bits.join(" · "));
    say(playerId, "Loot is in the chest in front of you — open it to take it.");
    tc(function () { api.log("HR " + QUALITY + " open: " + JSON.stringify(tally)); }, "openlog", null);
    return null;                                 // allow the chest to open
  }

  function handleAttempt(playerId, x, y, z) {
    var pos = chestPos();
    if (!pos) return null;
    if (Math.floor(x) !== pos[0] || Math.floor(y) !== pos[1] || Math.floor(z) !== pos[2]) return null;
    return openCrate(playerId, pos);
  }

  /* --------------------------------------------------------------- chaining */
  (function chainCallbacks() {
    var prevChest = (typeof onPlayerAttemptOpenChest === "function") ? onPlayerAttemptOpenChest : null;
    onPlayerAttemptOpenChest = function (playerId, x, y, z, isMoon, isIron) {
      var r = null;
      if (prevChest) { r = prevChest(playerId, x, y, z, isMoon, isIron); if (r === "preventOpen") return r; }
      var mine = handleAttempt(playerId, x, y, z);
      return (mine === "preventOpen") ? mine : r;
    };

    var prevCmd = (typeof playerCommand === "function") ? playerCommand : null;
    playerCommand = function (playerId, msg) {
      var out = null;
      if (prevCmd) out = prevCmd(playerId, msg);
      if (out === true) return true;
      if (runCommand(playerId, msg)) return true;
      return (out === undefined || out === null) ? false : out;
    };
  })();

  /* --------------------------------------------------------------- commands */
  /* Iron chests are the only quest chest type with a passkey. World Code has no
     passkey API (api.md / callbacks.md contain none), and the passkey input
     screen is opened by the server, not the client. The one lever code has is
     the block itself: Bloxd clears block data when a block changes, and the
     lock timestamp lives in blockData.persisted.shared.passkeyLastUpdated.
     Re-placing the block therefore resets the lock state. That is what
     /crate <quality> unlock does — and it refuses to run while the chest holds
     loot, because re-placing a chest destroys its contents. */
  function clearLock(playerId) {
    var pos = chestPos();
    if (!pos) { say(playerId, "No crate chest placed yet. /crate " + QUALITY.toLowerCase() + " build"); return true; }
    var occupied = 0;
    for (var i = 0; i < SLOTS; i++) {
      var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(pos, ii); }; }(i), "unlockread" + i, null);
      if (it && it.name && it.name !== "Air") occupied++;
    }
    if (occupied > 0) {
      say(playerId, "Chest still holds " + occupied + " item slots — take everything out first. Replacing a chest destroys its contents, so I will not do it.");
      return true;
    }
    var before = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread", null);
    var beforeTxt = before ? JSON.stringify(before).slice(0, 180) : "none";
    var block = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], "Air"); }, "unlockair", null);
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], block); }, "unlockplace", null);
    if (typeof api.setBlockData === "function") {
      tc(function () { api.setBlockData(pos[0], pos[1], pos[2], {}); }, "unlockdata", null);
    }
    var after = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread2", null);
    slotCap = null;
    say(playerId, "Reset the " + block + " at " + pos.join(" ") + ". Block data was " + beforeTxt +
        ", now " + (after ? JSON.stringify(after).slice(0, 120) : "empty") + ".");
    if (block === "Iron Chest") {
      say(playerId, "If Bloxd still asks for a 4-digit code, it is re-issuing the iron chest passkey on placement — tell me and we use a plain Chest for that crate instead.");
    }
    return true;
  }

  function placeChest(playerId) {
    var p = tc(function () { return api.getPosition(playerId); }, "pos", null);
    if (!p || typeof p[0] !== "number") { say(playerId, "Cannot read your position."); return null; }
    var face = tc(function () { return api.getPlayerFacingInfo(playerId); }, "face", null);
    var dx = 0, dz = -1;
    if (face && face.dir && typeof face.dir[0] === "number") {
      var len = Math.sqrt(face.dir[0] * face.dir[0] + face.dir[2] * face.dir[2]);
      if (len > 0.01) { dx = face.dir[0] / len; dz = face.dir[2] / len; }
    }
    var bx = Math.floor(p[0] + dx * 3), bz = Math.floor(p[2] + dz * 3), by = Math.floor(p[1]);
    var pos = [bx, by, bz];
    var blockName = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(bx, by, bz, blockName); }, "setblock", null);
    var placed = tc(function () { return api.getBlock(bx, by, bz); }, "getblock", null);
    if (placed !== blockName) {                 // block refused: fall back, never leave no chest
      tc(function () { api.setBlock(bx, by, bz, "Chest"); }, "setblock-fallback", null);
      if (blockName !== "Chest") say(playerId, "This world will not take a " + blockName + " here; using a standard Chest instead.");
    }
    var map = rigRead(); map[QUALITY] = pos; rigWrite(map);
    slotCap = null;                             // re-probe: the chest is new
    // point the camera at the chest so the crosshair is on it
    tc(function () {
      api.setCameraDirection(playerId, [bx + 0.5 - p[0], by + 0.6 - (p[1] + 1.62), bz + 0.5 - p[2]]);
    }, "aim", null);
    for (var i = 0; i < SLOTS; i++) writeSlot(pos, i, null, playerId);
    return pos;
  }

  function giveUnits(playerId, n) {
    var added = tc(function () {
      return api.giveItem(playerId, CFG.unitBase, n,
        { customDisplayName: CFG.unitDisplay, customDescription: "10 matching units open one " + QUALITY + " chest" });
    }, "giveunits", 0);
    return added;
  }

  function runCommand(playerId, msg) {
    var parts = String(msg || "").replace(/^\//, "").trim().split(/\s+/);
    if (parts[0] !== "crate" && parts[0] !== "crates") return false;
    var q = (parts[1] || "").toLowerCase();
    var sub = (parts[2] || "").toLowerCase();

    if (q === "help") {
      say(playerId, "Crates: /crate frayed|even|fine|flawless build | units [n] | stats | where | slots | unlock");
      return true;
    }
    if (q !== QUALITY.toLowerCase()) return false;   // not my quality: let other blocks answer

    if (sub === "build") {
      var pos = placeChest(playerId);
      if (!pos) return true;
      say(playerId, String(QUALITY).toUpperCase() + " CRATE chest placed at " + pos.join(" ") +
          ". Use /crate " + QUALITY.toLowerCase() + " units 10, then right-click the chest.");
      return true;
    }
    if (sub === "units") {
      var n = parseInt(parts[3], 10);
      if (!isFinite(n) || n <= 0) n = UNITS_PER_OPEN;
      var added = giveUnits(playerId, n);
      say(playerId, "Granted " + n + " " + CFG.unitDisplay + " test units (" + added + " landed). Holding " + unitsHeld(playerId) + ".");
      return true;
    }
    if (sub === "where") {
      var c = chestPos();
      say(playerId, c ? String(QUALITY).toUpperCase() + " crate chest at " + c.join(" ") + " · holding " + unitsHeld(playerId) + " units"
                      : "No " + QUALITY + " crate chest placed. /crate " + QUALITY.toLowerCase() + " build");
      return true;
    }
    if (sub === "stats") {
      var t = tc(function () { return api.getLobbyDbValue(DB_TALLY); }, "tallyread", "");
      say(playerId, String(QUALITY).toUpperCase() + " · " + SLOTS + " slots · " + UNITS_PER_OPEN +
          " units/open · totem " + (CFG.totemChestChance * 100).toFixed(2) + "% per chest · last roll: " + (t || "none"));
      return true;
    }
    if (sub === "unlock" || sub === "clearcode" || sub === "wipe") return clearLock(playerId);
    if (sub === "slots") {                        // audit: what is physically in the chest now
      var cp = chestPos();
      if (!cp) { say(playerId, "No chest placed."); return true; }
      var lines = [], count = 0, nonEmpty = 0;
      for (var i = 0; i < SLOTS; i++) {
        var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(cp, ii); }; }(i), "read" + i, null);
        if (it && it.name && it.name !== "Air") {
          nonEmpty++;
          if (lines.length < 6) lines.push(i + ":" + it.name + "×" + it.amount);
        }
        count++;
      }
      say(playerId, "Chest " + cp.join(" ") + " · read " + count + " slots · " + nonEmpty + " occupied" +
          (lines.length ? " · " + lines.join(", ") : ""));
      return true;
    }
    say(playerId, "Unknown crate subcommand. /crate " + QUALITY.toLowerCase() + " build|units [n]|stats|where|slots|unlock");
    return true;
  }

  /* ------------------------------------------------------- load-time readout */
  tc(function () {
    api.log("HR crate block " + BLOCK + "/4 loaded: " + QUALITY +
            " · " + SLOTS + " slots · " + UNITS_PER_OPEN + " units · totem " +
            (CFG.totemChestChance * 100).toFixed(2) + "%/chest · chest " +
            (chestPos() ? chestPos().join(" ") : "unplaced"));
  }, "loadlog", null);

  // expose a tiny probe for the harness / debugging
  TC_PROBE["Fine"] = { rollSlot: rollSlot, perSlotTotem: perSlotTotem, cfg: CFG, openCrate: openCrate };
})();

/* ============================================================================
 * HOLLOWREACH CRATE — CODE BLOCK 4 OF 4: FLAWLESS CRATE
 * ----------------------------------------------------------------------------
 * Standalone. This block owns ONE crate quality end to end: its weights, its
 * 36-slot roller, its physical chest, its open handler and its commands.
 * Drop it alone into a world and the FLAWLESS crate works by itself.
 *
 * Contract (fixed by design, do not "improve" without asking):
 *   - 10 matching crate units are consumed per opening. No extra opening fee.
 *   - 36 independent slots are rolled; empty slots are possible and normal.
 *   - Rewards are WRITTEN INTO THE PHYSICAL CHEST via
 *     api.setStandardChestItemSlot. Nothing is ever handed to the player's
 *     inventory by this code. The player opens the chest and takes what is in
 *     it — that is the only delivery path.
 *   - Totems roll per CRAFTED CHEST at 15% (at-least-one), converted to a
 *     per-slot chance so 36 slots do not multiply the odds.
 *
 * Weights are the draft values in uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md.
 * Commands:  /crate Flawless build | units [n] | stats | where | slots | help
 * ========================================================================== */
(function () {
  "use strict";

  var BUILD = "hollowreach_crates_v1";
  var QUALITY = "Flawless";
  var BLOCK = 4;
  var SLOTS = 36;
  var UNITS_PER_OPEN = 10;
  var DB_RIG = "hollowreach_crate_rig_v1";   // { "Frayed":[x,y,z], ... } every block reads this
  var DB_TALLY = "hollowreach_crate_tally_v1_" + QUALITY;

  /* Chest tier split (agreed): Frayed / Even / Fine use a plain "Chest",
     Flawless uses an "Iron Chest". CSS can only see the chest TYPE, never the
     roll result, so this is the only way to give a quality its own look.
     Iron chests are the passkey-capable type; /crate flawless unlock resets a
     stale lock (see the command help below). */
  var USE_CHEST_VARIANTS = true;

  /* ---------------------------------------------------------------- config */
  var CFG = {
    quality: QUALITY,
    unitPrice: 4000,
    unitBase: "Gold Fragment",
    unitDisplay: "FLAWLESS CRATE",
    chestBlock: "Iron Chest",          // only used when USE_CHEST_VARIANTS is true
    totemChestChance: 0.15,
    coinStack: [800, 1700],
    threadStack: [4, 8],
    weights: {"coins": 22, "thread": 12, "armour": 20, "needle": 0.5, "attribute": 1.0, "crate": 1.0, "firstStitch": 0.25, "lastStitch": 0.1, "empty": 43.15},
    swordBases: [["Starter", 15], ["Stone", 25], ["Diamond", 55], ["Magmasteel", 5]],
    armourBases: [["Iron", 50], ["Diamond", 49.5], ["Magmasteel", 0.5]],
    crateReturns: [["Flawless", 0.5], ["Fine", 0.5]]
  };

  /* ------------------------------------------------------- item name table */
  var SWORD_ITEM = {"Starter": "Wood Sword", "Stone": "Stone Sword", "Diamond": "Diamond Sword", "Magmasteel": "Moonstone Sword"};
  var ARMOUR_ITEM = {"Iron": "Iron", "Diamond": "Diamond", "Magmasteel": "Moonstone"};
  var ARMOUR_PIECES = ["Helmet", "Chestplate", "Leggings", "Boots", "Gauntlets"];
  var ATTRIBUTES = ["Lined", "Vented", "Lightened", "Reinforced", "Grained", "Biased"];
  var UNIT_ITEM = { Frayed: ["Bone", "FRAYED CRATE"], Even: ["Fur", "EVEN CRATE"],
                    Fine: ["Diamond Fragment", "FINE CRATE"], Flawless: ["Gold Fragment", "FLAWLESS CRATE"] };

  /* ------------------------------------------------------------- diagnostics */
  var warnOnce = {}, warnCount = 0;
  function log(s) {
    if (warnCount > 40) return;
    var k = String(s);
    if (warnOnce[k]) return;
    warnOnce[k] = 1; warnCount++;
    try { api.log("HR " + QUALITY + " crate: " + k); } catch (e) {}
  }
  function tc(fn, label, fallback) {
    try { return fn(); } catch (e) { log(label + " · " + ((e && e.message) || e)); return fallback; }
  }
  function say(playerId, msg) {
    tc(function () { api.sendMessage(playerId, msg, { color: "yellow" }); }, "say", null);
  }
  function now() { return tc(function () { return api.now(); }, "now", 0) || 0; }

  /* ------------------------------------------------------------------- rng */
  function pick(entries) {                      // entries: [[value, weight], ...]
    var total = 0, i;
    for (i = 0; i < entries.length; i++) total += entries[i][1];
    var r = Math.random() * total;
    for (i = 0; i < entries.length; i++) { r -= entries[i][1]; if (r < 0) return entries[i][0]; }
    return entries[entries.length - 1][0];
  }
  function randi(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function perSlotTotem() {                     // whole-chest chance -> per-slot chance
    return 1 - Math.pow(1 - CFG.totemChestChance, 1 / SLOTS);
  }

  /* -------------------------------------------------------------- the roller */
  var W = CFG.weights;
  var POOL = [
    ["coins",        W.coins],
    ["thread",       W.thread],
    ["armour",       W.armour],
    ["needle",       W.needle],
    ["attribute",    W.attribute],
    ["crate",        W.crate],
    ["firstStitch",  W.firstStitch],
    ["lastStitch",   W.lastStitch],
    ["empty",        W.empty]
  ];

  function rollSlot() {
    // Totem is rolled first, per slot, at the converted rate. Everything else
    // is selected from the conditional-on-no-totem pool above.
    if (Math.random() < perSlotTotem()) {
      return { kind: "totem", item: "Knight Heart", amount: 1,
               display: "DEATHWARD TOTEM",
               desc: "One use · prevents one death" };
    }
    var kind = pick(POOL);
    if (kind === "coins") {
      var c = randi(CFG.coinStack[0], CFG.coinStack[1]);
      return { kind: kind, item: "Gold Coin", amount: c,
               display: "HOLLOWREACH COIN", desc: "Coin payout · " + c };
    }
    if (kind === "thread") {
      var t = randi(CFG.threadStack[0], CFG.threadStack[1]);
      return { kind: kind, item: "Cotton", amount: t,
               display: "THREAD", desc: "Weaving thread · " + t };
    }
    if (kind === "armour") {
      var ab = pick(CFG.armourBases);
      var piece = ARMOUR_PIECES[Math.floor(Math.random() * ARMOUR_PIECES.length)];
      return { kind: kind, item: ARMOUR_ITEM[ab] + " " + piece, amount: null,
               display: "BLANK " + String(ab).toUpperCase() + " " + String(piece).toUpperCase() + " · UNWOVEN",
               desc: "Blank armour from a " + QUALITY + " crate · " + ab + " base" };
    }
    if (kind === "needle") {
      var sb = pick(CFG.swordBases);
      return { kind: kind, item: SWORD_ITEM[sb], amount: null,
               display: "NEEDLE · T0 · " + String(sb).toUpperCase() + " · UNWOVEN",
               desc: "Base (T0) Needle · " + sb + " base" };
    }
    if (kind === "attribute") {
      var an = ATTRIBUTES[Math.floor(Math.random() * ATTRIBUTES.length)];
      return { kind: kind, item: "Book", amount: 1,
               display: "ATTRIBUTE · " + String(an).toUpperCase() + " · " + String(QUALITY).toUpperCase(),
               desc: (an + " · " + QUALITY + " quality attribute item") };
    }
    if (kind === "crate") {
      var cq = pick(CFG.crateReturns);
      var ui = UNIT_ITEM[cq];
      return { kind: kind, item: ui[0], amount: 1,
               display: ui[1], desc: "10 matching units open one " + cq + " chest" };
    }
    if (kind === "firstStitch") {
      return { kind: kind, item: "Gold Bar", amount: 1,
               display: "FIRST STITCH · CATALYST",
               desc: "Adds one attribute slot beyond the gear's normal count · max 1 per item" };
    }
    if (kind === "lastStitch") {
      return { kind: kind, item: "Diamond", amount: 1,
               display: "LAST STITCH · CATALYST",
               desc: "Raises one attribute application by one quality step · cap Flawless" };
    }
    return null;                                // empty slot
  }

  /* ----------------------------------------------------------------- chest io */
  function rigRead() {
    var raw = tc(function () { return api.getLobbyDbValue(DB_RIG); }, "rigread", "");
    if (typeof raw !== "string" || !raw) return {};
    var o = tc(function () { return JSON.parse(raw); }, "rigparse", null);
    return (o && typeof o === "object") ? o : {};
  }
  function rigWrite(map) {
    tc(function () { api.setLobbyDbValue(DB_RIG, JSON.stringify(map)); }, "rigwrite", null);
  }
  function chestPos() {
    var p = rigRead()[QUALITY];
    if (!p || typeof p[0] !== "number") return null;
    return [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])];
  }
  /* Bloxd chests are not guaranteed to expose all 36 slots (a single Chest
     block and a double chest differ). Probe once, then fill only the slots the
     chest actually has, so loot can never be silently lost. */
  var slotCap = null;
  function chestCapacity(pos, playerId) {
    if (slotCap !== null) return slotCap;
    var cap = 0;
    for (var i = 0; i < 54; i++) {
      var ok = tc(function (ii) { return function () { return api.setStandardChestItemSlot(pos, ii, "Air", null, playerId); }; }(i), "probe" + i, false);
      if (ok === false) break;
      cap = i + 1;
    }
    slotCap = Math.min(cap || SLOTS, SLOTS);
    if (slotCap < SLOTS) {
      log("chest only accepts " + slotCap + " slots; filling that many of the " + SLOTS + " rolled");
    }
    return slotCap;
  }

  function writeSlot(pos, idx, res, playerId) {
    if (!res) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, "Air", null, playerId); }, "clear" + idx, false);
    }
    var attrs = { customDisplayName: res.display, customDescription: res.desc };
    if (res.amount === null || res.amount === undefined) {
      return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, null, playerId, attrs); }, "slot" + idx, false);
    }
    return tc(function () { api.setStandardChestItemSlot(pos, idx, res.item, res.amount, playerId, attrs); }, "slot" + idx, false);
  }

  /* ------------------------------------------------------------------ tallies */
  function newTally() {
    return { slots: SLOTS, written: 0, empty: 0, coins: 0, thread: 0, armour: 0,
             needle: 0, needles: {}, armourBases: {}, attribute: 0, crate: 0,
             firstStitch: 0, lastStitch: 0, totem: 0, failedWrites: 0, overflow: 0,
             capacity: SLOTS, at: 0, who: "" };
  }
  function tallyWrite(t) {
    tc(function () { api.setLobbyDbValue(DB_TALLY, JSON.stringify(t)); }, "tally", null);
  }

  /* ------------------------------------------------------------- the opening */
  var busy = {};                                // playerId -> timestamp (re-entry guard)
  var lastRoll = {};                            // playerId -> tally

  function unitsHeld(playerId) {
    var n = tc(function () { return api.getInventoryItemAmount(playerId, CFG.unitBase); }, "units", 0);
    return (typeof n === "number" && isFinite(n)) ? Math.floor(n) : 0;
  }
  function consumeUnits(playerId, count) {
    return tc(function () { return api.removeItemName(playerId, CFG.unitBase, count); }, "consume", false);
  }

  function openCrate(playerId, pos) {
    // 1. gate + cost
    var held = unitsHeld(playerId);
    if (held < UNITS_PER_OPEN) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · you need " + UNITS_PER_OPEN +
          " " + CFG.unitDisplay + " units to open this. You are holding " + held + ".");
      return "preventOpen";
    }
    if (busy[playerId] && now() - busy[playerId] < 1500) return "preventOpen";
    busy[playerId] = now();

    // 2. consume before generating, so a failed roll cannot mint free loot
    if (consumeUnits(playerId, UNITS_PER_OPEN) === false) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · could not consume units; nothing opened.");
      return "preventOpen";
    }
    var after = unitsHeld(playerId);
    if (after > held - UNITS_PER_OPEN + 0 && after >= held) {
      say(playerId, QUALITY.toUpperCase() + " CRATE · unit consumption unconfirmed; opening cancelled.");
      return "preventOpen";
    }

    // 3. roll 36 independent slots and write them into the physical chest
    var tally = newTally();
    tally.who = String(playerId);
    tally.at = now();
    var cap = chestCapacity(pos, playerId);
    tally.capacity = cap;
    for (var i = 0; i < SLOTS; i++) {
      if (i >= cap) { tally.overflow++; continue; }
      var res = rollSlot();
      if (writeSlot(pos, i, res, playerId) === false) { tally.failedWrites++; continue; }
      if (!res) { tally.empty++; continue; }
      tally.written++;
      if (res.kind === "coins") tally.coins += res.amount;
      else if (res.kind === "thread") tally.thread += res.amount;
      else if (res.kind === "armour") { tally.armour++; tally.armourBases[res.item] = (tally.armourBases[res.item] || 0) + 1; }
      else if (res.kind === "needle") { tally.needle++; tally.needles[res.item] = (tally.needles[res.item] || 0) + 1; }
      else if (res.kind === "attribute") tally.attribute++;
      else if (res.kind === "crate") tally.crate++;
      else if (res.kind === "firstStitch") tally.firstStitch++;
      else if (res.kind === "lastStitch") tally.lastStitch++;
      else if (res.kind === "totem") tally.totem++;
    }
    lastRoll[playerId] = tally;
    tallyWrite(tally);

    // 4. report in chat; the chest itself is the delivery
    var bits = [QUALITY.toUpperCase() + " CRATE OPENED · -" + UNITS_PER_OPEN + " units"];
    if (tally.coins) bits.push(tally.coins + " coins");
    if (tally.thread) bits.push(tally.thread + " thread");
    if (tally.armour) bits.push(tally.armour + " armour");
    if (tally.needle) bits.push(tally.needle + " needle");
    if (tally.attribute) bits.push(tally.attribute + " attribute");
    if (tally.crate) bits.push(tally.crate + " crate unit");
    if (tally.firstStitch) bits.push(tally.firstStitch + " first stitch");
    if (tally.lastStitch) bits.push(tally.lastStitch + " last stitch");
    if (tally.totem) bits.push(tally.totem + " totem");
    if (tally.written === 0) bits.push("nothing but empty slots");
    if (tally.overflow) bits.push("WARNING: chest holds only " + tally.capacity + " slots; " + tally.overflow + " rolled slots had no room");
    say(playerId, bits.join(" · "));
    say(playerId, "Loot is in the chest in front of you — open it to take it.");
    tc(function () { api.log("HR " + QUALITY + " open: " + JSON.stringify(tally)); }, "openlog", null);
    return null;                                 // allow the chest to open
  }

  function handleAttempt(playerId, x, y, z) {
    var pos = chestPos();
    if (!pos) return null;
    if (Math.floor(x) !== pos[0] || Math.floor(y) !== pos[1] || Math.floor(z) !== pos[2]) return null;
    return openCrate(playerId, pos);
  }

  /* --------------------------------------------------------------- chaining */
  (function chainCallbacks() {
    var prevChest = (typeof onPlayerAttemptOpenChest === "function") ? onPlayerAttemptOpenChest : null;
    onPlayerAttemptOpenChest = function (playerId, x, y, z, isMoon, isIron) {
      var r = null;
      if (prevChest) { r = prevChest(playerId, x, y, z, isMoon, isIron); if (r === "preventOpen") return r; }
      var mine = handleAttempt(playerId, x, y, z);
      return (mine === "preventOpen") ? mine : r;
    };

    var prevCmd = (typeof playerCommand === "function") ? playerCommand : null;
    playerCommand = function (playerId, msg) {
      var out = null;
      if (prevCmd) out = prevCmd(playerId, msg);
      if (out === true) return true;
      if (runCommand(playerId, msg)) return true;
      return (out === undefined || out === null) ? false : out;
    };
  })();

  /* --------------------------------------------------------------- commands */
  /* Iron chests are the only quest chest type with a passkey. World Code has no
     passkey API (api.md / callbacks.md contain none), and the passkey input
     screen is opened by the server, not the client. The one lever code has is
     the block itself: Bloxd clears block data when a block changes, and the
     lock timestamp lives in blockData.persisted.shared.passkeyLastUpdated.
     Re-placing the block therefore resets the lock state. That is what
     /crate <quality> unlock does — and it refuses to run while the chest holds
     loot, because re-placing a chest destroys its contents. */
  function clearLock(playerId) {
    var pos = chestPos();
    if (!pos) { say(playerId, "No crate chest placed yet. /crate " + QUALITY.toLowerCase() + " build"); return true; }
    var occupied = 0;
    for (var i = 0; i < SLOTS; i++) {
      var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(pos, ii); }; }(i), "unlockread" + i, null);
      if (it && it.name && it.name !== "Air") occupied++;
    }
    if (occupied > 0) {
      say(playerId, "Chest still holds " + occupied + " item slots — take everything out first. Replacing a chest destroys its contents, so I will not do it.");
      return true;
    }
    var before = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread", null);
    var beforeTxt = before ? JSON.stringify(before).slice(0, 180) : "none";
    var block = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], "Air"); }, "unlockair", null);
    tc(function () { api.setBlock(pos[0], pos[1], pos[2], block); }, "unlockplace", null);
    if (typeof api.setBlockData === "function") {
      tc(function () { api.setBlockData(pos[0], pos[1], pos[2], {}); }, "unlockdata", null);
    }
    var after = tc(function () { return api.getBlockData(pos[0], pos[1], pos[2]); }, "bdread2", null);
    slotCap = null;
    say(playerId, "Reset the " + block + " at " + pos.join(" ") + ". Block data was " + beforeTxt +
        ", now " + (after ? JSON.stringify(after).slice(0, 120) : "empty") + ".");
    if (block === "Iron Chest") {
      say(playerId, "If Bloxd still asks for a 4-digit code, it is re-issuing the iron chest passkey on placement — tell me and we use a plain Chest for that crate instead.");
    }
    return true;
  }

  function placeChest(playerId) {
    var p = tc(function () { return api.getPosition(playerId); }, "pos", null);
    if (!p || typeof p[0] !== "number") { say(playerId, "Cannot read your position."); return null; }
    var face = tc(function () { return api.getPlayerFacingInfo(playerId); }, "face", null);
    var dx = 0, dz = -1;
    if (face && face.dir && typeof face.dir[0] === "number") {
      var len = Math.sqrt(face.dir[0] * face.dir[0] + face.dir[2] * face.dir[2]);
      if (len > 0.01) { dx = face.dir[0] / len; dz = face.dir[2] / len; }
    }
    var bx = Math.floor(p[0] + dx * 3), bz = Math.floor(p[2] + dz * 3), by = Math.floor(p[1]);
    var pos = [bx, by, bz];
    var blockName = USE_CHEST_VARIANTS ? CFG.chestBlock : "Chest";
    tc(function () { api.setBlock(bx, by, bz, blockName); }, "setblock", null);
    var placed = tc(function () { return api.getBlock(bx, by, bz); }, "getblock", null);
    if (placed !== blockName) {                 // block refused: fall back, never leave no chest
      tc(function () { api.setBlock(bx, by, bz, "Chest"); }, "setblock-fallback", null);
      if (blockName !== "Chest") say(playerId, "This world will not take a " + blockName + " here; using a standard Chest instead.");
    }
    var map = rigRead(); map[QUALITY] = pos; rigWrite(map);
    slotCap = null;                             // re-probe: the chest is new
    // point the camera at the chest so the crosshair is on it
    tc(function () {
      api.setCameraDirection(playerId, [bx + 0.5 - p[0], by + 0.6 - (p[1] + 1.62), bz + 0.5 - p[2]]);
    }, "aim", null);
    for (var i = 0; i < SLOTS; i++) writeSlot(pos, i, null, playerId);
    return pos;
  }

  function giveUnits(playerId, n) {
    var added = tc(function () {
      return api.giveItem(playerId, CFG.unitBase, n,
        { customDisplayName: CFG.unitDisplay, customDescription: "10 matching units open one " + QUALITY + " chest" });
    }, "giveunits", 0);
    return added;
  }

  function runCommand(playerId, msg) {
    var parts = String(msg || "").replace(/^\//, "").trim().split(/\s+/);
    if (parts[0] !== "crate" && parts[0] !== "crates") return false;
    var q = (parts[1] || "").toLowerCase();
    var sub = (parts[2] || "").toLowerCase();

    if (q === "help") {
      say(playerId, "Crates: /crate frayed|even|fine|flawless build | units [n] | stats | where | slots | unlock");
      return true;
    }
    if (q !== QUALITY.toLowerCase()) return false;   // not my quality: let other blocks answer

    if (sub === "build") {
      var pos = placeChest(playerId);
      if (!pos) return true;
      say(playerId, String(QUALITY).toUpperCase() + " CRATE chest placed at " + pos.join(" ") +
          ". Use /crate " + QUALITY.toLowerCase() + " units 10, then right-click the chest.");
      return true;
    }
    if (sub === "units") {
      var n = parseInt(parts[3], 10);
      if (!isFinite(n) || n <= 0) n = UNITS_PER_OPEN;
      var added = giveUnits(playerId, n);
      say(playerId, "Granted " + n + " " + CFG.unitDisplay + " test units (" + added + " landed). Holding " + unitsHeld(playerId) + ".");
      return true;
    }
    if (sub === "where") {
      var c = chestPos();
      say(playerId, c ? String(QUALITY).toUpperCase() + " crate chest at " + c.join(" ") + " · holding " + unitsHeld(playerId) + " units"
                      : "No " + QUALITY + " crate chest placed. /crate " + QUALITY.toLowerCase() + " build");
      return true;
    }
    if (sub === "stats") {
      var t = tc(function () { return api.getLobbyDbValue(DB_TALLY); }, "tallyread", "");
      say(playerId, String(QUALITY).toUpperCase() + " · " + SLOTS + " slots · " + UNITS_PER_OPEN +
          " units/open · totem " + (CFG.totemChestChance * 100).toFixed(2) + "% per chest · last roll: " + (t || "none"));
      return true;
    }
    if (sub === "unlock" || sub === "clearcode" || sub === "wipe") return clearLock(playerId);
    if (sub === "slots") {                        // audit: what is physically in the chest now
      var cp = chestPos();
      if (!cp) { say(playerId, "No chest placed."); return true; }
      var lines = [], count = 0, nonEmpty = 0;
      for (var i = 0; i < SLOTS; i++) {
        var it = tc(function (ii) { return function () { return api.getStandardChestItemSlot(cp, ii); }; }(i), "read" + i, null);
        if (it && it.name && it.name !== "Air") {
          nonEmpty++;
          if (lines.length < 6) lines.push(i + ":" + it.name + "×" + it.amount);
        }
        count++;
      }
      say(playerId, "Chest " + cp.join(" ") + " · read " + count + " slots · " + nonEmpty + " occupied" +
          (lines.length ? " · " + lines.join(", ") : ""));
      return true;
    }
    say(playerId, "Unknown crate subcommand. /crate " + QUALITY.toLowerCase() + " build|units [n]|stats|where|slots|unlock");
    return true;
  }

  /* ------------------------------------------------------- load-time readout */
  tc(function () {
    api.log("HR crate block " + BLOCK + "/4 loaded: " + QUALITY +
            " · " + SLOTS + " slots · " + UNITS_PER_OPEN + " units · totem " +
            (CFG.totemChestChance * 100).toFixed(2) + "%/chest · chest " +
            (chestPos() ? chestPos().join(" ") : "unplaced"));
  }, "loadlog", null);

  // expose a tiny probe for the harness / debugging
  TC_PROBE["Flawless"] = { rollSlot: rollSlot, perSlotTotem: perSlotTotem, cfg: CFG, openCrate: openCrate };
})();
