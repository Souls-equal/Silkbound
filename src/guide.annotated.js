/*  SILKFLY — THE SANCTUARY GUIDE.
    "Information and travel. Every other service is here."
    She is the sanctuary's front desk: every service pointed at, and ways to walk them.
    Press a way once and she points (a direction arrow with the distance); press it twice
    and she sends you (a respawn at the far end — that part is stated on the card, not
    hidden). She speaks in the dialogue panel and the board footer, never in chat.

    COEXISTENCE. She is pasted ALONGSIDE the Exchange Steward, not over him: steward
    first, guide second. Every shared callback she needs is CHAINED — the steward's
    handler runs, then hers — so both NPCs stay alive in one world. Pasted in the wrong
    order the steward's assignments wipe hers; /guide diag says what she chained.

    SHARED WALLET. His currency key is read so a press has a currency the client has been
    told about — the defining is his, the reading is hers — and never written. The
    steward's stall is read from his lobby record, so her "where is he" card needs no
    setup. Marks — named ways the owner teaches her — live in her own lobby key. She
    keeps no per-player save at all.                                                      */
var GD_BUILD     = "guide-2026-11-09-b";
var GD_BUILD_KEY = "hollowreach_guide_build";
var GD_DB_MARKS  = "hollowreach_guide_marks_v1";
var GD_CAT       = "hr_guide";
/*  Another NPC's keys, read and never written. */
var GD_STW_CUR   = "hollowreach_coins";
var GD_STW_NPC   = "hollowreach_steward_npc_v1";
var GD_ARROW     = "hollowreach_guide_arrow";
var GD_MAX_MARKS = 12;
var GD_N = {
  key: "hollowreach_guide_npc_v1",
  name: "SilkFly",
  job: "Sanctuary Guide \u00B7 info & travel",
  mob: "NPC",
  variation: "emma",
  near: 3,
  prompt: "Ask the way"
};
/*  Fish, like his — every one of these renders in game, and none of them is one of his
    except the coins, which point at him on purpose: the same mark means the same fellow. */
var GD_ICON = {
  stew: "Channel Sawfish",
  mark: "Darter",
  clear: "Boomerang Fish",
  thread: "Aether Minnow",
  crate: "Abyss Carp",
  start: "Bamboo Catfish"
};
var GD_TINT = { stew: "#d9bd83", mark: "#b47bd6", clear: "#8a8f98", info: "#9fb0c0" };
var GD_WHY = [
  { k: "thread", icon: GD_ICON.thread, title: "WHAT IS THREAD",
    desc: "The game's second coin. Mobs drop it, salvage frees it, the Forge spends it. Weave it and it is gone — that is why it never inflates.",
    lock: "carry it to the Steward" },
  { k: "crates", icon: GD_ICON.crate, title: "WHAT ARE CRATES",
    desc: "Sealed chances. The Steward sells four tiers; the Keeper opens ten of a kind for loot. A sink, not a source — you open for the jackpot.",
    lock: "ten of a kind opens one" },
  { k: "start", icon: GD_ICON.start, title: "WHERE DO I START",
    desc: "Visit the Steward, come back with thread. The arrow knows every way I do — press a way once and follow it.",
    lock: "the Steward first, then the road" }
];
var GD_ARM_MS = 3000;
var GD = { armed: {}, last: {}, keys: {}, pend: {}, seen: {}, shutAt: {}, arrow: {} };
var gdOpen_ = {};
var gdOurs_ = {};
var gdWarm_ = {};
var gdBuilt_ = {};
var gdVis_ = {};
var gdN = {
  at: null, id: null, pos: null, tries: 0, ai: "idle", aiSig: "",
  tagOn: false, promptOk: false, warned: false, warnedBuild: false
};
/*  EVERY DISTINCT ERROR, ONCE. */
function gdWarn(m) {
  m = String(m);
  if (GD.seen[m]) return;
  if (Object.keys(GD.seen).length > 20) return;
  GD.seen[m] = 1;
  try { api.log("guide: " + m); } catch (e) {}
}
function gdDo(tag, fn) {
  var ok = false;
  try { fn(); ok = true; } catch (e) { gdWarn(tag + ": " + (e && e.message ? e.message : e)); }
  return ok;
}
function gdTry(fn, label) {
  try { return fn(); } catch (e) { gdWarn((label || "") + " " + e); return undefined; }
}
function gdTryBool(fn) {
  try { fn(); return true; } catch (e) { return false; }
}
function gdNow() { return gdTry(function () { return api.now(); }, "now") || 0; }
function gdText(s, c, size) { return { str: s, style: { color: c, fontSize: size } }; }
function gdCommas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
/*  THE CHAIN. Each shared callback is captured now; the steward's handler runs first,
    then hers. Anything missing is simply nobody's — she works alone too. */
var gdBase = {
  join: (typeof onPlayerJoin === "function") ? onPlayerJoin : null,
  leave: (typeof onPlayerLeave === "function") ? onPlayerLeave : null,
  chat: (typeof onPlayerChat === "function") ? onPlayerChat : null,
  click: (typeof onPlayerClick === "function") ? onPlayerClick : null,
  alt: (typeof onPlayerAltAction === "function") ? onPlayerAltAction : null,
  bought: (typeof onPlayerBoughtShopItem === "function") ? onPlayerBoughtShopItem : null,
  toggle: (typeof onPlayerToggledShopMenu === "function") ? onPlayerToggledShopMenu : null,
  command: (typeof playerCommand === "function") ? playerCommand : null,
  tick: (typeof tick === "function") ? tick : null
};
function gdChain(fn, tag, args) {
  if (!fn) return;
  gdTry(function () { fn.apply(null, args); return true; }, "chain:" + tag);
}
/*  READS, NEVER WRITES. Coins from his currency, thread from his save, woven thread from
    the bag's own tags. Anything unreadable is zero: a guide with no numbers still points. */
function gdCoins(id) {
  var n = gdTry(function () { return api.getCurrencyAmount(id, GD_STW_CUR); }, "balance");
  if (typeof n === "number" && isFinite(n) && n >= 0) return Math.floor(n);
  return 0;
}
/*  HIS STALL, FROM HIS RECORD. The lobby db belongs to the world, so her "where is he"
    card needs no setup and never goes stale. */
function gdStewardAt() {
  var raw = gdTry(function () { return api.getLobbyDbValue(GD_STW_NPC); }, "stewardpos");
  if (typeof raw !== "string" || !raw) return null;
  var at = gdTry(function () { return JSON.parse(raw); });
  if (!at || typeof at.x !== "number" || typeof at.y !== "number" || typeof at.z !== "number") return null;
  return { x: at.x, y: at.y, z: at.z };
}
/*  WAYS SHE HAS BEEN TAUGHT. { name: { x, y, z } } in her own lobby key. */
function gdMarks() {
  var raw = gdTry(function () { return api.getLobbyDbValue(GD_DB_MARKS); }, "marksread");
  if (typeof raw !== "string" || !raw) return {};
  var m = gdTry(function () { return JSON.parse(raw); });
  return (m && typeof m === "object") ? m : {};
}
function gdMarkSave(m) {
  return gdTry(function () { api.setLobbyDbValue(GD_DB_MARKS, JSON.stringify(m)); return true; }, "marksave") === true;
}
function gdPosOf(id) {
  var p = gdTry(function () { return api.getPosition(id); }, "pos");
  if (p && typeof p[0] === "number" && typeof p[1] === "number" && typeof p[2] === "number") return p;
  return null;
}
function gdDist(a, b) {
  var dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
/*  THE WHOLE BOARD, ONE SCREEN. Every way out first, then the answers.
    A way card is pressed twice: once to point, once to go. */
function gdCards(id) {
  var out = [], me = gdPosOf(id), i;
  function blocks(at) {
    if (!me || !at) return -1;
    return gdDist(me, [at.x, at.y, at.z]);
  }
  var stew = gdStewardAt(), sd = stew ? blocks(stew) : -1;
  out.push({
    key: "go_steward", icon: GD_ICON.stew, tint: GD_TINT.stew,
    title: "THE EXCHANGE STEWARD",
    desc: stew
      ? (sd >= 0 ? Math.round(sd) + " blocks · " : "") + "Coins for thread, crates and salvage. Press once and I point — twice and I send you."
      : "He has not been placed in this world yet. His stall will appear here itself.",
    cost: 0, soon: !stew, lock: "NO STALL YET",
    verb: stew ? "SHOW THE WAY" : "NO STALL",
    armed: stew ? gdIsArmed(id, "go_steward") : false,
    act: stew ? function () { return gdGo(id, "go_steward", "the Steward", stew); } : null
  });
  var marks = gdMarks(), names = Object.keys(marks).sort(), md;
  for (i = 0; i < names.length; i++) {
    (function (nm) {
      var at = marks[nm], ok = at && typeof at.x === "number" && typeof at.y === "number" && typeof at.z === "number";
      var md = ok ? blocks(at) : -1;
      out.push({
        key: "go_" + nm, icon: GD_ICON.mark, tint: GD_TINT.mark,
        title: String(nm).toUpperCase(),
        desc: ok
          ? (md >= 0 ? Math.round(md) + " blocks · " : "") + "A marked way. Once to point, twice to go — the trip is a respawn at the far end."
          : "This mark has no ground under it. Teach it again with  /guide mark " + nm,
        cost: 0, soon: !ok, lock: "UNMARKED",
        verb: ok ? "SHOW THE WAY" : "UNMARKED",
        armed: ok ? gdIsArmed(id, "go_" + nm) : false,
        act: ok ? function () { return gdGo(id, "go_" + nm, nm, at); } : null
      });
    })(names[i]);
  }
  if (GD.arrow[id]) {
    out.push({
      key: "clear", icon: GD_ICON.clear, tint: GD_TINT.clear,
      title: "CLEAR THE ARROW",
      desc: "The arrow to " + GD.arrow[id].label + " comes down. The ways stay where they are.",
      cost: 0, soon: false, lock: "",
      verb: "CLEAR",
      armed: false,
      act: function () { gdArrowDown(id); return "arrow's down"; }
    });
  }
  for (i = 0; i < GD_WHY.length; i++) {
    (function (w) {
      out.push({
        key: "why_" + w.k, icon: w.icon, tint: GD_TINT.info,
        title: w.title, desc: w.desc,
        cost: 0, soon: false, lock: w.lock,
        verb: "READ",
        armed: false,
        act: null
      });
    })(GD_WHY[i]);
  }
  return out;
}
/*  TWO PRESSINGS, 3 SECONDS. The first one points; only the second one moves you. */
function gdIsArmed(id, key) {
  var held = GD.armed[id + key];
  return !!(held && held.until && gdNow() <= held.until);
}
function gdArmed(id, key, stamp) {
  var k = id + key, held = GD.armed[k];
  if (!held || !held.until || stamp > held.until) {
    GD.armed[k] = { until: stamp + GD_ARM_MS };
    return false;
  }
  delete GD.armed[k];
  return true;
}
/*  ONCE TO POINT, TWICE TO GO. The arrow goes up on the first press, with its distance;
    the trip — a respawn at the far end, stated on every way card — only on the second. */
function gdGo(id, key, label, at) {
  var dest = { x: at.x, y: at.y, z: at.z };
  if (!gdArmed(id, key, gdNow())) {
    gdArrowUp(id, label, dest);
    gdNpcGesture("point");
    return "arrow's up · press again within 3s to travel";
  }
  var ok = gdDo("travel", function () { api.forceRespawn(id, [dest.x, dest.y, dest.z]); });
  if (!ok) return "THE TRIP REFUSED · the arrow's still up";
  gdArrowDown(id);
  gdTry(function () { api.playSound(id, "equip_leather1", 1, 1); }, "sound");
  return null;
}
function gdArrowUp(id, label, dest) {
  GD.arrow[id] = { x: dest.x, y: dest.y, z: dest.z, label: label };
  gdTry(function () {
    if (typeof api.setDirectionArrow !== "function") return undefined;
    api.setDirectionArrow(id, GD_ARROW, [dest.x, dest.y, dest.z], String(label), true, null);
    return true;
  }, "arrowup");
}
function gdArrowDown(id) {
  delete GD.arrow[id];
  gdTry(function () {
    if (typeof api.clearDirectionArrow !== "function") return undefined;
    api.clearDirectionArrow(id, GD_ARROW);
    return true;
  }, "arrowdown");
}
function gdRender(id) {
  var cards = gdCards(id), i, c;
  var prev = (GD.keys[id] && GD.keys[id][GD_CAT]) || [];
  var ok = gdTry(function () {
    return api.configureShopCategoryForPlayer(id, GD_CAT, {
      customTitle: "SANCTUARY GUIDE", description: "Information and travel. Every other service is here.", sortPriority: 96
    });
  }, "category");
  if (ok === false) { gdWarn("category refused"); return false; }
  /*  His currency is read, never defined — the defining is his. But a press still needs
      a currency the client has been told about, or the gate drops it in silence. So the
      defining happens here too: same key, same shape, idempotent. */
  gdTry(function () {
    api.setCurrency(id, GD_STW_CUR, {
      amount: gdCoins(id), icon: "coins", iconColour: "#e8b53c", persistent: true, subtext: "Hollowreach"
    });
    return true;
  }, "currency");
  GD.keys[id] = GD.keys[id] || {};
  GD.keys[id][GD_CAT] = [];
  for (i = 0; i < cards.length; i++) {
    c = cards[i];
    if (GD.keys[id] && GD.keys[id][GD_CAT]) GD.keys[id][GD_CAT].push(c.key);
    var verb = c.verb || "OPEN";
    var label = c.soon ? "SEALED" : (c.armed ? "GO · 3S" : verb);
    gdDo("item", (function (cc, lb, nn) {
      return function () {
        var item = {
          image: cc.icon,
          canBuy: true,
          customTitle: cc.title,
          description: cc.desc,
          buyButtonText: lb,
          cost: 0,
          currency: GD_STW_CUR,
          hidden: false,
          sortPriority: 1000 - nn
        };
        if (cc.tint) item.imageColour = cc.tint;
        if (!gdBuilt_[GD_CAT + "|" + cc.key]) {
          gdBuilt_[GD_CAT + "|" + cc.key] = true;
          (function (g) {
            g.hidden = true;
            gdTry(function () { return api.createShopItem(GD_CAT, cc.key, g); }, "globalitem");
          })(JSON.parse(JSON.stringify(item)));
        }
        return api.createShopItemForPlayer(id, GD_CAT, cc.key, item);
      };
    })(c, label, i));
  }
  /*  WHAT IS GONE LEAVES THE BOARD. A re-render only writes the cards that still exist;
      anything this screen showed last time and does not show now — a cleared arrow, a
      lifted mark — is switched dark, and heals itself if it comes back. */
  if (typeof api.updateShopItemForPlayer === "function") {
    var now = GD.keys[id][GD_CAT] || [];
    for (i = 0; i < prev.length; i++) {
      if (now.indexOf(prev[i]) < 0) {
        (function (kk) {
          gdTry(function () { return api.updateShopItemForPlayer(id, GD_CAT, kk, { hidden: true }); }, "stale");
        })(prev[i]);
      }
    }
  }
  return true;
}
/*  LIT ONLY AT HER FEET. B always opens the menu — it is the player's key — but her cards
    are per-player overrides, lit in range and dark out of it, over a global that is dark
    for everyone with no override. A board left with nothing on it closes itself. */
function gdWarm(id) {
  if (!gdWarm_[id]) {
    gdWarm_[id] = true;
    gdVis_[id] = true;
    return gdTry(function () { gdRender(id); return true; }, "warm") === true || true;
  }
  if (gdVis_[id] !== true) {
    gdVis_[id] = true;
    gdHideShow(id, false);
  }
  return true;
}
function gdHide(id) {
  if (gdVis_[id] === false) return false;
  gdVis_[id] = false;
  gdHideShow(id, true);
  return true;
}
function gdHideShow(id, hide) {
  if (typeof api.updateShopItemForPlayer !== "function") return false;
  var ks = (GD.keys[id] && GD.keys[id][GD_CAT]) || [], i;
  for (i = 0; i < ks.length; i++) {
    (function (kk) {
      gdTry(function () { return api.updateShopItemForPlayer(id, GD_CAT, kk, { hidden: hide }); }, "hide");
    })(ks[i]);
  }
  return true;
}
function gdFoot(id, msg, warn) {
  var line, marks = Object.keys(gdMarks()).length;
  if (msg) line = msg;
  else {
    line = marks + (marks === 1 ? " way" : " ways") + " marked" +
           (GD.arrow[id] ? " · arrow up: " + GD.arrow[id].label : "");
  }
  gdTry(function () { if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, line); }, "info");
  gdOption(id, "middleTextLower", [gdText(line, warn ? "#d9986f" : "#b79ae0", "0.8em")]);
  /*  ON THE NORMAL SCREEN THE LINE IS A CURTAIN, NOT A LABEL. While the board is open the
      footer belongs to the menu; once it is shut the line stands for 3 seconds, then goes. */
  if (!gdOpen_[id]) gdMidHide[id] = gdNow() + 3000;
}
function gdOption(id, k, v) {
  gdTry(function () { api.setClientOption(id, k, v); return true; }, "option");
}
function gdOptionDefault(id, k) {
  gdTry(function () { api.setClientOptionToDefault(id, k); return true; }, "default");
}
var gdMidHide = {};
function gdMidClear(id) {
  if (!gdMidHide[id]) return false;
  delete gdMidHide[id];
  gdOptionDefault(id, "middleTextLower");
  return true;
}
function gdMidExpire(t) {
  for (var id in gdMidHide) {
    if (!gdMidHide.hasOwnProperty(id)) continue;
    if (t >= gdMidHide[id]) gdMidClear(id);
  }
}
function gdShut(id, force) {
  if (!gdOpen_[id] && !force) return false;
  var at = gdNow();
  if (GD.shutAt[id] && at - GD.shutAt[id] < 800) return false;
  GD.shutAt[id] = at;
  delete GD.pend[id];
  gdOpen_[id] = false;
  gdOurs_[id] = false;
  gdTry(function () { return api.openShop(id, true, null, false); }, "shut");
  return true;
}
/*  ONE RADIUS FOR THE WHOLE BOARD. Warming, shutting, clicking her and opening all measure
    the same distance. Unknown distance fails OPEN: no body, no position, no opinion. */
function gdAtGuide(id) {
  var d = gdNpcDist(id);
  if (d < 0) return true;
  return d <= GD_N.near + 1.5;
}
function gdOpen(id) {
  if (!gdAtGuide(id)) {
    var far = Math.round(gdNpcDist(id));
    gdSay(id, "Her board is at her feet, " + far + " blocks away. Stand by her and click, or E.");
    return false;
  }
  if (gdTalk_[id]) { delete gdTalk_[id]; gdDialogueClear(id); }
  gdWarm(id);
  gdRender(id);
  gdOpen_[id] = true;
  gdOurs_[id] = true;
  gdTry(function () { return api.openShop(id, false, GD_CAT, false); }, "open");
  /*  The switch can arrive before the items do, so it is repeated on the next ticks. Two
      attempts: each one re-renders the board under the player's pointer. */
  GD.pend[id] = { n: 2 };
  gdFoot(id);
  return true;
}
/*  HER VOICE IS THE DIALOGUE PANEL, NEVER CHAT. Every gdSay — greeting, command reply,
    warning — lands under the crosshair in her soft voice and dies on its own timer. */
var GD_DLG_MS = 6500;
var gdDlgHide = {};
function gdDialogue(id, line, hold) {
  var ok = gdOption(id, "dialogue", {
    line: line,
    speakerName: "SilkFly",
    voice: "soft",
    animateIn: true
  });
  if (ok) gdDlgHide[id] = gdNow() + (hold || GD_DLG_MS);
  return ok;
}
function gdSay(id, msg) {
  gdDialogue(id, msg, GD_DLG_MS);
}
function gdDialogueClear(id) {
  delete gdDlgHide[id];
  gdOption(id, "dialogue", null);
}
function gdDialogueExpire(t) {
  for (var id in gdDlgHide) {
    if (!gdDlgHide.hasOwnProperty(id)) continue;
    if (t >= gdDlgHide[id]) gdDialogueClear(id);
  }
}
/*  WHAT SHE SAYS: a conversation, not a greeting. Plain, warm, short — and the trip is
    stated twice, because a respawn nobody warned you about is a betrayal. */
var GD_TALK_MS = 4600;
var GD_TALK_KEEP = 45000;
var GD_TALK = [
  { g: "wave", h: 3400, t: "SilkFly. I keep the ways of the sanctuary — what they are, and where they go." },
  { t: "Press a way once and I point: a gold arrow, and the blocks to it. Press it twice and I send you." },
  { t: "The trip is a respawn at the far end. The card says so, and so do I — no surprises on my road." },
  { t: "The Steward holds the crates. Everything else is on my board — click me when you want it." }
];
var gdTalk_ = {};
var gdHeard_ = {};
function gdTalkLine(id) {
  var t = gdTalk_[id];
  if (!t) return false;
  var line = GD_TALK[t.i];
  if (!line || typeof line.t !== "string" || !line.t) { t.done = true; return false; }
  if (line.g) gdNpcGesture(line.g);
  var hold = line.h || GD_TALK_MS;
  gdDialogue(id, line.t, t.i === GD_TALK.length - 1 ? GD_TALK_KEEP : hold + 900);
  t.at = gdNow() + hold;
  return true;
}
/*  PACING: the full talk the first time in a session, one line after that, and never
    while the board is open — the board owns the bottom of the screen. */
function gdTalkStart(id) {
  if (gdHeard_[id]) {
    var short = GD_TALK[0];
    gdTalk_[id] = { i: 0, at: 0, done: true };
    if (short && short.g) gdNpcGesture(short.g);
    gdDialogue(id, short.t, GD_TALK_KEEP);
    return true;
  }
  gdHeard_[id] = true;
  gdTalk_[id] = { i: 0, at: 0, done: false };
  return gdTalkLine(id);
}
function gdTalkAdvance(id) {
  var t = gdTalk_[id];
  if (!t) return gdTalkStart(id);
  if (t.done) return false;
  t.i++;
  if (!gdTalkLine(id)) { t.done = true; return false; }
  return true;
}
function gdTalkStop(id) {
  if (!gdTalk_[id]) return false;
  delete gdTalk_[id];
  gdDialogueClear(id);
  return true;
}
/* ============================ the body in the world ============================ */
var GD_NODE = { T: "TorsoNode", H: "HeadMesh", L: "ArmLeftMesh", R: "ArmRightMesh" };
var GD_GEST = {
  point: { ms: 900, k: [
    ["R", 0, 0, 0, 0], ["R", .3, -1.15, 0, -.15], ["R", .72, -1.15, 0, -.15], ["R", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .3, -.08, 0, 0], ["H", 1, 0, 0, 0]] },
  wave: { ms: 1600, k: [
    ["R", 0, 0, 0, 0], ["R", .14, -1.42, 0, -.30], ["R", .34, -1.46, 0, -.72],
    ["R", .54, -1.42, 0, -.16], ["R", .74, -1.46, 0, -.72], ["R", .9, -1.30, 0, -.20],
    ["R", 1, 0, 0, 0],
    ["L", 0, 0, 0, 0], ["L", .2, -.14, .10, 0], ["L", .8, -.14, .10, 0], ["L", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .2, -.07, 0, .16], ["H", .8, -.07, 0, .16], ["H", 1, 0, 0, 0]] }
};
function gdGestureSchema(name) {
  var g = GD_GEST[name], nodes = {}, i, k, n;
  if (!g) return null;
  for (i = 0; i < g.k.length; i++) {
    k = g.k[i];
    n = GD_NODE[k[0]];
    (nodes[n] = nodes[n] || { timeline: [] }).timeline.push(
      { timeFraction: k[1], rotation: [k[2], k[3], k[4]] });
  }
  return { animationDurationMs: g.ms, nodeAnimations: nodes };
}
function gdNpcGesture(name) {
  if (gdN.id == null) return false;
  var schema = gdGestureSchema(name);
  if (!schema) return false;
  return gdDo("gesture:" + name, function () { api.animateEntity(gdN.id, schema, 0, 1); });
}
/*  THE ONLY HAND ON HER MOOD. Memoized: the think runs at 4 Hz and she only hears change. */
function gdNpcAi(state, params, who) {
  var sig = state + "|" + (who || "");
  if (gdN.aiSig === sig) return true;
  if (gdN.id == null || typeof api.setMobAiState !== "function") return false;
  var sent = gdDo("ai:" + state, function () { api.setMobAiState(gdN.id, state, params, { hold: true }); });
  if (!sent) return false;
  gdN.aiSig = sig;
  gdN.ai = state;
  return true;
}
function gdNpcThink(t) {
  if (gdN.id == null) return;
  var me = gdTry(function () { return api.getPosition(gdN.id); }, "mobpos");
  if (me && typeof me[0] === "number") gdN.pos = [me[0], me[1], me[2]];
  /*  SHE WATCHES THE NEAREST TRAVELLER. Stood still looking at the target — head and
      body, no feet. Nearest in card range wins; an empty sanctuary, an easy stance. */
  var ids = gdTry(function () { return api.getPlayerIds(); }, "ids");
  var best = null, bd = GD_N.near + 1.5, i, d;
  if (ids && typeof ids.length === "number") {
    for (i = 0; i < ids.length; i++) {
      d = gdNpcDist(ids[i]);
      if (d >= 0 && d <= bd) { best = ids[i]; bd = d; }
    }
  }
  if (best) gdNpcAi("watching", { targetId: best }, best);
  else gdNpcAi("idle", null);
  /*  AN ARRIVED ARROW COMES DOWN BY ITSELF. Within 3 blocks of where it points, the trip
      is over — no need to walk back and clear it. */
  for (var pid in GD.arrow) {
    if (!GD.arrow.hasOwnProperty(pid)) continue;
    (function (who, ar) {
      var p = gdPosOf(who);
      if (p && gdDist(p, [ar.x, ar.y, ar.z]) <= 3) {
        gdArrowDown(who);
        if (gdOpen_[who]) gdFoot(who, "there you are · " + ar.label);
        else gdSay(who, "There you are — " + ar.label + ". The arrow's down.");
      }
    })(pid, GD.arrow[pid]);
  }
}
/*  HER NAME IN VIOLET, HER JOB UNDER IT — content only, so the engine draws its own box. */
var GD_RAMP = ["#f6e9ff", "#b47bd6", "#4a2266"];
function gdRamp(t, a, b, c) {
  function hx(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; }
  function mix(x, y, k) {
    return Math.round(x[0] + (y[0] - x[0]) * k) + "," + Math.round(x[1] + (y[1] - x[1]) * k) + "," +
           Math.round(x[2] + (y[2] - x[2]) * k);
  }
  var A = hx(a), B = hx(b), C = hx(c);
  return t < 0.5 ? "rgb(" + mix(A, B, t * 2) + ")" : "rgb(" + mix(B, C, (t - 0.5) * 2) + ")";
}
function gdGrad(str) {
  var out = [], n = Math.max(1, String(str).length - 1), i;
  for (i = 0; i < String(str).length; i++) {
    out.push({ str: str.charAt(i), style: { color: gdRamp(i / n, GD_RAMP[0], GD_RAMP[1], GD_RAMP[2]) } });
  }
  return out;
}
function gdNpcTagInfo() {
  return {
    content: gdGrad(GD_N.name),
    subtitle: [{ str: GD_N.job, style: { color: "#b47bd6" } }]
  };
}
function gdNpcTagFor(pid, info) {
  if (gdN.id == null) return false;
  if (pid == null) return typeof api.setTargetedPlayerSettingForEveryone === "function" &&
    gdTryBool(function () { api.setTargetedPlayerSettingForEveryone(gdN.id, "nameTagInfo", info, true); });
  if (typeof api.setOtherEntitySettings === "function" &&
      gdTryBool(function () { api.setOtherEntitySettings(pid, gdN.id, { nameTagInfo: info }); })) return true;
  if (typeof api.setOtherEntitySetting === "function" &&
      gdTryBool(function () { api.setOtherEntitySetting(pid, gdN.id, "nameTagInfo", info); })) return true;
  if (typeof api.setTargetedPlayerSettingForEveryone === "function" &&
      gdTryBool(function () { api.setTargetedPlayerSettingForEveryone(gdN.id, "nameTagInfo", info, true); })) return true;
  return false;
}
function gdNpcTagWrite(on) {
  if (gdN.id == null) return false;
  var info = on ? gdNpcTagInfo() : null, ids, i, n = 0;
  ids = gdTry(function () { return api.getPlayerIds(); }, "players");
  if (!ids || typeof ids.length !== "number") ids = [];
  for (i = 0; i < ids.length; i++) if (gdNpcTagFor(ids[i], info)) n++;
  if (!ids.length) n += gdNpcTagFor(null, info) ? 1 : 0;
  gdN.tagOn = !!on && n > 0;
  return gdN.tagOn || (!on && n > 0);
}
function gdNpcNameTag() {
  if (gdN.id == null) return false;
  gdDo("tag", function () { api.setMobSetting(gdN.id, "name", GD_N.name); });
  return gdNpcTagWrite(true);
}
function gdNpcRead() {
  if (gdN.id == null) return false;
  var a = gdTry(function () {
    api.setTargetedPlayerSettingForEveryone(gdN.id, "interactable", true, true);
    return true;
  }, "interactable");
  gdTry(function () {
    api.setTargetedPlayerSettingForEveryone(gdN.id, "canAttack", false, true);
    return true;
  }, "canattack");
  /*  A plain string — a styled array is refused by some builds, and a refused prompt
      is invisible. */
  var b = gdTry(function () {
    api.setTargetedPlayerSettingForEveryone(gdN.id, "interactionPrompt", GD_N.prompt, true);
    return true;
  }, "prompt");
  gdN.promptOk = !!(a && b);
  return gdN.promptOk;
}
function gdNpcDress(id) {
  /*  A FRESH BODY IS TOLD, NEVER ASSUMED. */
  gdN.aiSig = "";
  gdNpcAi("idle", null);
  gdDo("hostile", function () { api.setMobSetting(id, "hostilityRadius", 0); });
  gdDo("damage", function () { api.setMobSetting(id, "attackDamage", 0); });
  gdDo("knock", function () { api.setMobSetting(id, "knockbackReceivedMultiplier", 0); });
  gdDo("chase", function () { api.setMobSetting(id, "chaseRadius", 0); });
  gdDo("tag", function () { api.setMobSetting(id, "name", GD_N.name); });
  gdDo("speed", function () { api.setMobSetting(id, "baseWalkingSpeed", 0); });
  gdDo("stop", function () { api.setMobSetting(id, "stoppingRadius", 3); });
  gdDo("territory", function () { api.setMobSetting(id, "territoryRadius", 0); });
  gdDo("face", function () { api.setEntityRotation(id, 0, 0, gdN.at ? (gdN.at.yaw || 0) : 0); });
  gdNpcNameTag();
  gdNpcRead();
  return true;
}
function gdNpcSpawn() {
  var at = gdN.at;
  if (!at) return false;
  var id = gdTry(function () {
    if (typeof api.attemptSpawnMob !== "function") return undefined;
    return api.attemptSpawnMob(GD_N.mob, at.x, at.y, at.z,
      { name: GD_N.name, variation: GD_N.variation, playSoundOnSpawn: false });
  }, "spawn");
  if (id === null || id === undefined) {
    gdN.tries++;
    if (gdN.tries > 3) gdWarn("npc spawn refused after " + gdN.tries + " attempts (" + at.x + "," + at.y + "," + at.z + ")");
    return false;
  }
  gdN.tries = 0;
  gdN.id = id;
  gdNpcDress(id);
  return true;
}
function gdNpcAlive(id) {
  var t = gdTry(function () { return api.getEntityType(id); }, "alive");
  if (t === null || t === undefined) return false;
  if (t !== "NPC" && t !== GD_N.mob) return false;
  var nm = gdTry(function () { return api.getEntityName(id); }, "alivename");
  return nm === GD_N.name;
}
function gdNpcFind() {
  if (!gdN.at) return null;
  var lo = [gdN.at.x - 8, gdN.at.y - 8, gdN.at.z - 8], hi = [gdN.at.x + 8, gdN.at.y + 8, gdN.at.z + 8];
  var ids = gdTry(function () { return api.getEntitiesInRect(lo, hi); }, "find");
  if (!ids || typeof ids.length !== "number") return null;
  for (var i = 0; i < ids.length; i++) {
    if (gdNpcAlive(ids[i])) return ids[i];
  }
  return null;
}
function gdNpcHeal() {
  if (gdN.id == null || !gdN.at) return false;
  var p = gdTry(function () { return api.getPosition(gdN.id); }, "mobpos");
  if (!p || typeof p[0] !== "number" || typeof p[1] !== "number" || typeof p[2] !== "number") return false;
  var x = Math.floor(p[0]), y = Math.floor(p[1]), z = Math.floor(p[2]);
  if (!isFinite(x) || !isFinite(y) || !isFinite(z)) return false;
  if (x === gdN.at.x && y === gdN.at.y && z === gdN.at.z) return false;
  if (Math.abs(x - gdN.at.x) > 96 || Math.abs(y - gdN.at.y) > 96 || Math.abs(z - gdN.at.z) > 96) return false;
  gdN.at.x = x; gdN.at.y = y; gdN.at.z = z;
  gdNpcSave();
  return true;
}
function gdNpcSave() {
  gdTry(function () {
    if (typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(GD_N.key, JSON.stringify(gdN.at));
    return true;
  }, "npcsave");
}
function gdNpcLoad() {
  var raw = gdTry(function () { return api.getLobbyDbValue(GD_N.key); }, "npcload");
  if (typeof raw !== "string" || !raw) return false;
  var at = gdTry(function () { return JSON.parse(raw); });
  if (!at || typeof at.x !== "number") return false;
  gdN.at = at;
  return true;
}
function gdNpcEnsure() {
  if (gdN.id != null) {
    if (gdNpcAlive(gdN.id)) { gdNpcHeal(); return true; }
    gdN.id = null;
  }
  if (!gdN.at) gdNpcLoad();
  if (!gdN.at) return false;
  var found = gdNpcFind();
  if (found != null) { gdN.id = found; gdNpcDress(found); gdNpcHeal(); return true; }
  var made = gdNpcSpawn();
  if (made) gdNpcHeal();
  return made;
}
function gdNpcDist(id) {
  var best = -1, p = null, d, dx, dy, dz;
  if (gdN.id != null) {
    p = gdTry(function () { return api.getPosition(gdN.id); }, "mobpos");
    if (p && typeof p[0] === "number" && typeof p[1] === "number") {
      d = gdTry(function () { return api.getPosition(id); }, "pos");
      if (d && typeof d[0] === "number") {
        dx = d[0] - p[0]; dy = d[1] - p[1]; dz = d[2] - p[2];
        best = Math.sqrt(dx * dx + dy * dy + dz * dz);
      }
    }
  }
  if (gdN.at) {
    d = gdTry(function () { return api.getPosition(id); }, "pos");
    if (d && typeof d[0] === "number") {
      dx = d[0] - gdN.at.x; dy = d[1] - gdN.at.y; dz = d[2] - gdN.at.z;
      var alt = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (best < 0 || alt < best) best = alt;
    }
  }
  return best;
}
/*  THE RANGE IS THE DOOR. Cards light in range and darken out of it; past it a board of
    hers is shut, the footer clears, and her voice stops — the talk state is the
    once-per-approach flag, so walking off deletes it and walking back starts it. */
function gdNpcProximity(id, t) {
  if (gdN.id == null) return;
  var d = gdNpcDist(id);
  if (d < 0) return;
  if (d <= GD_N.near + 1.5) gdWarm(id);
  else {
    gdHide(id);
    if (gdOurs_[id]) gdShut(id);
    gdMidClear(id);
    if (gdTalk_[id]) { delete gdTalk_[id]; gdDialogueClear(id); }
    return;
  }
  if (d > GD_N.near) return;
  if (gdOpen_[id]) return;                 // the board owns the screen; she waits
  var st = gdTalk_[id];
  if (!st) { gdTalkStart(id); return; }
  if (!st.done && t >= st.at) gdTalkAdvance(id);
}
function gdNpcHit(id, target) {
  if (gdN.id == null || target !== gdN.id) return;
  if (!gdAtGuide(id)) {
    gdSay(id, "Her board is at her feet, " + Math.round(gdNpcDist(id)) + " blocks away. Stand by her and click, or E.");
    return;
  }
  /*  Talk first, board after: a click moves the talk on, and only a click past the last
      line opens the board. */
  if (!gdTalk_[id]) { gdTalkStart(id); return; }
  if (!gdTalk_[id].done) { gdTalkAdvance(id); return; }
  gdOpen(id);
}
function gdNpcPlace(id) {
  var p = gdPosOf(id);
  if (!p) { gdSay(id, "Cannot read your position, so I will not guess where to stand her."); return false; }
  if (gdN.id != null) gdDo("despawn", function () { api.despawnMob(gdN.id); });
  gdN.id = null;
  gdN.at = { x: Math.floor(p[0]), y: Math.floor(p[1]), z: Math.floor(p[2]), yaw: 0 };
  gdN.tries = 0;
  gdNpcSave();
  if (!gdNpcEnsure()) { gdSay(id, "Coordinates saved, but the mob spawn was refused here — try  /guide place  on open ground."); return false; }
  gdSay(id, "SilkFly stands here now, saved to this world at " + gdN.at.x + " " + gdN.at.y + " " + gdN.at.z + ". Walk up to her.");
  return true;
}
var GD_SKINS = ["default", "emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"];
function gdNpcVariation(v) {
  if (GD_SKINS.indexOf(v) < 0) return false;
  var keep = gdN.at;
  GD_N.variation = v;
  /*  A variation only exists on the plain NPC mob, so choosing a skin means choosing
      that body too — and she is respawned where she stood, made-over on the spot. */
  GD_N.mob = "NPC";
  if (gdN.id != null) gdDo("despawn", function () { api.despawnMob(gdN.id); });
  gdN.id = null;
  gdN.at = keep;
  gdNpcSave();
  gdNpcEnsure();
  return true;
}
function gdNpcRemove() {
  if (gdN.id != null) gdDo("despawn", function () { api.despawnMob(gdN.id); });
  gdN.id = null;
  gdN.at = null;
  gdTry(function () { if (typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(GD_N.key, ""); return true; }, "npcclear");
}
/* ============================ shared callbacks ============================ */
onPlayerBoughtShopItem = function (id, category, key, item, input) {
  /*  His first: a guarded steward ignores foreign categories and his own presses never
      reach her handler's body. */
  gdChain(gdBase.bought, "bought", [id, category, key, item, input]);
  if (category !== GD_CAT) return;
  delete GD.pend[id];
  var stamp = gdNow();
  if (GD.last[id + key] && stamp - GD.last[id + key] < 120) return;
  GD.last[id + key] = stamp;
  var cards = gdCards(id), hit = null, i;
  for (i = 0; i < cards.length; i++) if (cards[i].key === key) hit = cards[i];
  if (!hit) {
    gdFoot(id, "That way is no longer marked", true);
    gdRender(id);
    return;
  }
  if (hit.soon || !hit.act) {
    gdFoot(id, hit.title + " \u00B7 " + (hit.lock || "unavailable"), true);
    return;
  }
  var err = hit.act();
  gdRender(id);
  if (typeof err === "string" && err) {
    gdFoot(id, hit.title + " · " + err, false);
    return;
  }
  if (!err) gdTry(function () { api.playSound(id, "equip_leather1", 1, 1); }, "sound");
  gdFoot(id, null, false);
};
onPlayerToggledShopMenu = function (id, open) {
  gdChain(gdBase.toggle, "toggle", [id, open]);
  if (open) {
    if (!gdAtGuide(id)) { gdHide(id); gdOpen_[id] = true; return; }
    gdWarm(id);
    gdOpen_[id] = true;
    gdOurs_[id] = true;
    return;
  }
  delete GD.pend[id];
  gdOpen_[id] = false;
  gdOurs_[id] = false;
  gdOptionDefault(id, "middleTextLower");
  gdFoot(id);
};
onPlayerJoin = function (id) {
  gdChain(gdBase.join, "join", [id]);
  gdTry(function () {
    var seen = api.getLobbyDbValue(GD_BUILD_KEY);
    if (typeof seen === "string" && seen && seen !== GD_BUILD && !gdN.warnedBuild) {
      gdN.warnedBuild = true;
      gdSay(id, "This world has also loaded " + seen + ". Pasting new code over a running world leaves both copies alive — rejoin (leave and come back) so only " + GD_BUILD + " is running.");
    }
    if (seen !== GD_BUILD && typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(GD_BUILD_KEY, GD_BUILD);
    return true;
  }, "buildstamp");
  gdNpcEnsure();
  if (gdN.id != null) gdNpcTagFor(id, gdNpcTagInfo());
  if (gdN.id == null && !gdN.warned) {
    gdN.warned = true;
    gdSay(id, "SilkFly could not be put down here. Stand on open ground and type  /guide place  — or  /guide where  to ask what she can see.");
  }
};
onPlayerLeave = function (id) {
  gdChain(gdBase.leave, "leave", [id]);
  gdArrowDown(id);
  delete GD.keys[id];
  delete GD.pend[id];
  delete GD.arrow[id];
  delete gdOpen_[id];
  delete gdOurs_[id];
  delete gdWarm_[id];
  delete gdVis_[id];
  delete gdTalk_[id];
  delete gdMidHide[id];
};
onPlayerChat = function (id, text) {
  gdChain(gdBase.chat, "chat", [id, text]);
  var t = String(text || "");
  if (!/^\s*(silkfly|guide)\s*$/i.test(t)) return;
  if (!gdAtGuide(id)) {
    gdSay(id, "She is " + Math.round(gdNpcDist(id)) + " blocks away, at her post. Type /guide where if you cannot find her.");
    return;
  }
  gdOpen(id);
};
onPlayerClick = function (id, alt, x, y, z, block, target) {
  gdChain(gdBase.click, "click", [id, alt, x, y, z, block, target]);
  if (target != null) gdNpcHit(id, target);
};
onPlayerAltAction = function (id, x, y, z, block, target) {
  gdChain(gdBase.alt, "alt", [id, x, y, z, block, target]);
  gdNpcHit(id, target);
};
playerCommand = function (id, raw) {
  var text = String(raw || "").replace(/^\//, "").trim();
  var a = text.split(/\s+/);
  if (a[0] !== "guide") { gdChain(gdBase.command, "command", [id, raw]); return; }
  var sub = (a[1] || "").toLowerCase();
  if (sub === "place" || sub === "here") { gdNpcPlace(id); return true; }
  if (sub === "remove") { gdNpcRemove(); gdSay(id, "She is gone, and the world no longer remembers where she stood."); return true; }
  if (sub === "where") {
    if (!gdN.at) { gdSay(id, "Not placed in this world yet. /guide place"); return true; }
    var live = gdN.id == null ? null : gdTry(function () { return api.getPosition(gdN.id); }, "mobpos");
    var d = gdNpcDist(id);
    gdSay(id, "Record " + gdN.at.x + " " + gdN.at.y + " " + gdN.at.z +
      " · body " + (live && typeof live[0] === "number"
        ? Math.floor(live[0]) + " " + Math.floor(live[1]) + " " + Math.floor(live[2])
        : "position not readable") +
      " · mob " + (gdN.id == null ? "not loaded" : gdN.id) +
      " · " + (d < 0 ? "distance unreadable" : Math.round(d) + " blocks from you"));
    return true;
  }
  if (sub === "mark") {
    var nm = (a[2] || "").toLowerCase();
    if (!/^\w[\w-]{0,23}$/.test(nm)) { gdSay(id, "Teach me  /guide mark <name>  — one word, letters and dashes, standing where the way should point."); return true; }
    var p = gdPosOf(id);
    if (!p) { gdSay(id, "Cannot read your position, so the mark holds nothing."); return true; }
    var marks = gdMarks();
    if (!marks[nm] && Object.keys(marks).length >= GD_MAX_MARKS) { gdSay(id, "Twelve ways is all the board holds. Unmark one first:  /guide unmark <name>"); return true; }
    marks[nm] = { x: Math.floor(p[0]), y: Math.floor(p[1]), z: Math.floor(p[2]) };
    if (!gdMarkSave(marks)) { gdSay(id, "The mark would not save. Try again."); return true; }
    gdSay(id, "Marked: " + nm + " at " + marks[nm].x + " " + marks[nm].y + " " + marks[nm].z + ".");
    return true;
  }
  if (sub === "unmark") {
    var um = (a[2] || "").toLowerCase(), all = gdMarks();
    if (!all[um]) { gdSay(id, "No way called that.  /guide marks  lists them."); return true; }
    delete all[um];
    gdMarkSave(all);
    gdSay(id, "Unmarked: " + um + ".");
    return true;
  }
  if (sub === "marks") {
    var names = Object.keys(gdMarks()).sort();
    gdSay(id, names.length ? "Marked ways: " + names.join(", ") + "." : "No ways marked yet. Stand somewhere and  /guide mark <name>");
    return true;
  }
  if (sub === "clear") {
    if (!GD.arrow[id]) { gdSay(id, "No arrow up."); return true; }
    gdArrowDown(id);
    gdSay(id, "The arrow's down.");
    return true;
  }
  if (sub === "open") { gdOpen(id); return true; }
  if (sub === "skin") {
    if (gdNpcVariation((a[2] || "").toLowerCase())) gdSay(id, "Skin set to " + GD_N.variation + ". She was respawned where she stood.");
    else gdSay(id, "Pick one of: " + GD_SKINS.join(" "));
    return true;
  }
  if (sub === "stamp") { gdSay(id, "Sanctuary Guide " + GD_BUILD + "."); return true; }
  if (sub === "diag") {
    var chained = [], missing = [], k;
    var names2 = { join: "join", leave: "leave", chat: "chat", click: "click", alt: "alt", bought: "shop", toggle: "toggle", command: "commands", tick: "tick" };
    for (k in names2) {
      if (!names2.hasOwnProperty(k)) continue;
      if (gdBase[k]) chained.push(names2[k]); else missing.push(names2[k]);
    }
    var n2 = Object.keys(gdMarks()).length;
    gdSay(id, "SilkFly " + GD_BUILD + " · body " + (gdN.id == null ? "not loaded" : gdN.id) +
      " · marks " + n2 + " · AI " + (gdN.ai || "unknown") +
      " · chained " + chained.length + "/9" + (missing.length ? " (missing: " + missing.join(", ") + ")" : ""));
    return true;
  }
  gdSay(id, "SilkFly's ways: /guide place · where · mark <name> · unmark <name> · marks · clear · open · skin <name> · diag");
  return true;
};
tick = function () {
  gdChain(gdBase.tick, "tick", []);
  var t = gdNow();
  if (!gdN.lookAt || t - gdN.lookAt >= 250) {
    gdN.lookAt = t;
    var ids = gdTry(function () { return api.getPlayerIds(); }, "ids");
    if (ids && typeof ids.length === "number") {
      for (var i = 0; i < ids.length; i++) gdNpcProximity(ids[i], t);
    }
  }
  if (!gdN.thinkAt || t - gdN.thinkAt >= 250) {
    gdN.thinkAt = t;
    gdNpcThink(t);
    gdMidExpire(t);
    gdDialogueExpire(t);
  }
  if (gdN.last && t - gdN.last < 1000) return;
  gdN.last = t;
  gdNpcEnsure();
  if (gdN.id != null && (!gdN.tagAt || t - gdN.tagAt >= 30000)) {
    gdN.tagAt = t;
    gdNpcNameTag();
    gdNpcRead();
  }
  for (var pid in GD.pend) {
    if (!GD.pend.hasOwnProperty(pid)) continue;
    var pnd = GD.pend[pid];
    if (!pnd.n) { delete GD.pend[pid]; continue; }
    pnd.n--;
    if (!pnd.n) { delete GD.pend[pid]; continue; }
    gdTry(function () { return api.openShop(pid, false, GD_CAT, false); }, "reopen");
  }
};
null;

