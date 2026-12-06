/*  THE HALL OF FAME — three top-ten boards: most coins held, most coins earned,
    most time played. The engine's own leaderboard boards cannot be fed from World Code
    (proven: the whole reference has no score method), so these are ours: invisible blocks
    wearing name tags, ranked by gossip.

    GOSSIP. Every player-DB and the lobby-DB hold the same three lists. A join merges
    the carried lists with the lobby's; a poll re-ranks everyone present. Carriers spread
    the best-known ten lobby to lobby — eventual consistency, days not seconds. Entries
    rot after 30 days unseen, so a quitter's fortune fades instead of haunting the board.
    Live coins take the NEWEST value; earned coins and playtime are monotonic and take
    the MAX. Broadcasts only happen when a list actually changes.

    SCORES. Live coins come from the wallet; lifetime earned is the steward's own
    soldTotal, read from his save and never written; playtime is banked here every poll
    into its own key. Nothing is estimated and nothing is invented.

    COEXISTENCE. Pasted AFTER the guide: steward first, guide second, hall third. Four
    shared callbacks are CHAINED — the earlier pastes run, then this one. Boards are
    placed by the owner where they stand; the origin is saved to the world.           */
var HB_BUILD     = "hall-2026-11-09-n";
var HB_BUILD_KEY = "hollowreach_hall_build";
var HB_DB_AT     = "hollowreach_hall_at_v1";
var HB_DB_TIME   = "hollowreach_play_v1";
var HB_STW_DB    = "hollowreach_steward_v2";
var HB_STW_CUR   = "hollowreach_coins";
var HB_STW_OWN   = "hollowreach_steward_owner";
var HB_TOP       = 7;
var HB_EXPIRE    = 30 * 24 * 3600 * 1000;
var HB_POLL      = 30000;
var HB_ENT       = "HALL";
var HB_GAP       = 6;
var HB_ROW       = 0.6;
var HB_LIFT      = 4.8;
var HB_KEYS = {
  coins:  { db: "hollowreach_lb_coins",  title: "MOST COINS",    label: "Coins", live: true,
            ink: "#e8b53c", glow: [255, 215, 0] },
  earned: { db: "hollowreach_lb_earned", title: "MOST EARNED",   label: "Coins", live: false,
            ink: "#b57bff", glow: [181, 127, 255] },
  play:   { db: "hollowreach_lb_play",   title: "MOST GAMEPLAY", label: "Time",  live: false,
            ink: "#35d07f", glow: [53, 208, 127] }
};
var HB_ORDER = ["play", "coins", "earned"];
var HB_MEDAL = ["rgba(255, 215, 0, 1)", "rgba(192, 192, 192, 1)", "rgba(205, 127, 50, 1)"];
var HB = { at: null, boards: {}, rows: {}, sess: {}, warnedBuild: false, pollAt: 0 };
/*  EVERY DISTINCT ERROR, ONCE. */
var hbSeen_ = {};
function hbWarn(m) {
  m = String(m);
  if (hbSeen_[m]) return;
  if (Object.keys(hbSeen_).length > 20) return;
  hbSeen_[m] = 1;
  try { api.log("hall: " + m); } catch (e) {}
}
function hbDo(tag, fn) {
  var ok = false;
  try { fn(); ok = true; } catch (e) { hbWarn(tag + ": " + (e && e.message ? e.message : e)); }
  return ok;
}
function hbTry(fn, label) {
  try { return fn(); } catch (e) { hbWarn((label || "") + " " + e); return undefined; }
}
function hbNow() { return hbTry(function () { return api.now(); }, "now") || 0; }
function hbCommas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function hbFmtTime(secs) {
  secs = Math.max(0, Math.floor(secs));
  var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
  if (h > 0) return h + "h " + m + "m";
  if (m > 0) return m + "m";
  return secs + "s";
}
/*  THE CHAIN. Six callbacks — join, leave, click, alt, commands and the poll. No board
    means no bought and no toggle: those stay entirely with the earlier pastes. */
var hbBase = {
  join: (typeof onPlayerJoin === "function") ? onPlayerJoin : null,
  leave: (typeof onPlayerLeave === "function") ? onPlayerLeave : null,
  click: (typeof onPlayerClick === "function") ? onPlayerClick : null,
  alt: (typeof onPlayerAltAction === "function") ? onPlayerAltAction : null,
  command: (typeof playerCommand === "function") ? playerCommand : null,
  tick: (typeof tick === "function") ? tick : null
};
function hbChain(fn, tag, args) {
  if (!fn) return;
  hbTry(function () { fn.apply(null, args); return true; }, "chain:" + tag);
}
function hbSay(id, msg) {
  /*  An admin tool talks in chat, the steward's precedent — players never see this. */
  hbDo("msg", function () { api.sendMessage(id, msg, { color: "yellow" }); });
}
/* ============================ the gossip lists ============================ */
/*  ON THE WIRE: "dbid name value time," per entry. Names are escaped — a space in a
    name would slide every field sideways — and the id is the permanent db id, which
    survives rejoining where the session id does not. */
function hbE(s) {
  return String(s == null ? "" : s).replace(/[% ,|]/g, function (c) { return "%" + c.charCodeAt(0).toString(16); });
}
function hbU(s) {
  return String(s).replace(/%(25|20|2c|7c)/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
}
function hbParse(s) {
  var out = [];
  if (!s) return out;
  var parts = String(s).split(",");
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var f = parts[i].split(" ");
    if (f.length < 4 || !f[0]) continue;
    var v = Number(f[2]), t = Number(f[3]);
    if (!isFinite(v) || !isFinite(t)) continue;
    out.push({ id: f[0], name: hbU(f[1]), value: Math.floor(v), time: Math.floor(t) });
  }
  return out;
}
function hbString(a) {
  var s = "";
  for (var i = 0; i < a.length; i++) s += a[i].id + " " + hbE(a[i].name) + " " + a[i].value + " " + a[i].time + ",";
  return s;
}
function hbDbId(id) {
  var d = hbTry(function () { return api.getPlayerDbId(id); }, "dbid");
  return (typeof d === "string" && d) ? d : String(id);
}
function hbName(id) {
  var n = hbTry(function () { return api.getEntityName(id); }, "name");
  return (typeof n === "string" && n) ? n : String(id);
}
/*  THE MERGE. Two lists in, one top ten out. Live values go to whoever was seen last;
    monotonic values go to whoever reached highest. Anything unseen for 30 days rots. */
function hbMerge(key, a, b, now) {
  var live = HB_KEYS[key].live, map = {}, i, e, old;
  function take(list) {
    for (var j = 0; j < list.length; j++) {
      e = list[j];
      if (!e.id || now - e.time > HB_EXPIRE) continue;
      old = map[e.id];
      if (!old) { map[e.id] = e; continue; }
      if (live) { if (e.time >= old.time) map[e.id] = e; }
      else if (e.value > old.value) map[e.id] = e;
    }
  }
  take(a); take(b);
  var out = [];
  for (i in map) if (map.hasOwnProperty(i)) out.push(map[i]);
  out.sort(function (x, y) { return y.value - x.value; });
  return out.slice(0, HB_TOP);
}
function hbLobbyGet(key) {
  return hbTry(function () { return api.getLobbyDbValue(HB_KEYS[key].db); }, "lbget") || "";
}
function hbCarriedGet(id, key) {
  return hbTry(function () { return api.getPlayerDbValue(id, HB_KEYS[key].db); }, "lbcarry") || "";
}
/*  STORE ON CHANGE. The string is compared before anything is written, so a settled
    board costs nothing and a join carrying nothing new writes nothing. */
function hbStore(key, list) {
  var s = hbString(list), db = HB_KEYS[key].db;
  if (hbLobbyGet(key) !== s) hbDo("lbsave", function () { api.setLobbyDbValue(db, s); });
  var ids = hbTry(function () { return api.getPlayerIds(); }, "ids");
  if (!ids || typeof ids.length !== "number") return list;
  for (var i = 0; i < ids.length; i++) {
    (function (pid) {
      if (hbCarriedGet(pid, key) === s) return;
      hbDo("lbcarry", function () { api.setPlayerDbValue(pid, db, s); });
    })(ids[i]);
  }
  return list;
}
/*  RANK: this player's live score enters the list. UPDATE: a join merges what they
    carried with what the lobby knew. Both return the top ten. */
function hbRank(key, id, value, now) {
  var me = { id: hbDbId(id), name: hbName(id), value: Math.floor(value), time: now };
  var lobby = hbParse(hbLobbyGet(key)), carried = hbParse(hbCarriedGet(id, key));
  return hbStore(key, hbMerge(key, hbMerge(key, lobby, carried, now).concat([me]), [], now));
}
function hbUpd(key, id, now) {
  var lobby = hbParse(hbLobbyGet(key)), carried = hbParse(hbCarriedGet(id, key));
  return hbStore(key, hbMerge(key, lobby, carried, now));
}
/* ============================ the three scores ============================ */
function hbCoinsLive(id) {
  var n = hbTry(function () { return api.getCurrencyAmount(id, HB_STW_CUR); }, "balance");
  return (typeof n === "number" && isFinite(n) && n > 0) ? Math.floor(n) : 0;
}
function hbEarned(id) {
  /*  His soldTotal IS lifetime earnings: every trade pays into it, refunds and grants
      do not. Read from his save, never written — the guide's rule holds for the hall. */
  var raw = hbTry(function () { return api.getPlayerDbValue(id, HB_STW_DB); }, "stewread");
  if (typeof raw !== "string" || !raw) return 0;
  var rec = hbTry(function () { return JSON.parse(raw); });
  return (rec && typeof rec.soldTotal === "number" && rec.soldTotal > 0) ? Math.floor(rec.soldTotal) : 0;
}
function hbPlayBanked(id) {
  var raw = hbTry(function () { return api.getPlayerDbValue(id, HB_DB_TIME); }, "timeread");
  var n = Number(raw);
  return (isFinite(n) && n > 0) ? Math.floor(n) : 0;
}
function hbPlayTotal(id, now) {
  var total = hbPlayBanked(id);
  if (HB.sess[id] && now > HB.sess[id]) total += Math.floor((now - HB.sess[id]) / 1000);
  return total;
}
/*  BANK the session so far into the cumulative key. Loss on a crash is one poll. */
function hbBank(id, now) {
  if (!HB.sess[id] || now <= HB.sess[id]) return hbPlayBanked(id);
  var total = hbPlayBanked(id) + Math.floor((now - HB.sess[id]) / 1000);
  HB.sess[id] = now;
  hbDo("timesave", function () { api.setPlayerDbValue(id, HB_DB_TIME, total); });
  return total;
}
/* ============================ the boards ============================ */
function hbTag(eid, content, border) {
  hbDo("tag", function () {
    api.setTargetedPlayerSettingForEveryone(eid, "nameTagInfo", {
      content: content,
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      minLighting: 1,
      healthbar: { display: "never" },
      border: border
    }, true);
  });
}
function hbMake(x, y, z) {
  var eid = hbTry(function () {
    if (typeof api.attemptCreateMeshEntity !== "function") return undefined;
    return api.attemptCreateMeshEntity("BloxdBlock", { blockName: "Invisible Solid", size: 0 }, HB_ENT);
  }, "mesh");
  if (eid === null || eid === undefined) return null;
  hbDo("pos", function () { api.setPosition(eid, [x, y, z]); });
  return eid;
}
function hbDel(eid) {
  hbDo("del", function () {
    if (typeof api.deleteMeshEntity === "function") api.deleteMeshEntity(eid);
    else if (typeof api.deleteEntity === "function") api.deleteEntity(eid);
  });
}
/*  GHOSTS LIVE AT THE ORIGIN. A re-paste loses the RAM map but the boards stand where
    they stood, so cleanup scans the hall's own ground, not the whole world. */
function hbSweep() {
  if (!HB.at) return 0;
  var lo = [HB.at.x - 40, HB.at.y - 40, HB.at.z - 40], hi = [HB.at.x + 40, HB.at.y + 40, HB.at.z + 40];
  var ids = hbTry(function () { return api.getEntitiesInRect(lo, hi); }, "sweep");
  if (!ids || typeof ids.length !== "number") return 0;
  var n = 0;
  for (var i = 0; i < ids.length; i++) {
    (function (eid) {
      var nm = hbTry(function () { return api.getEntityName(eid); }, "sweepname");
      if (nm !== HB_ENT && (typeof nm !== "string" || nm.indexOf(HB_ENT + "_") !== 0)) return;
      hbDel(eid);
      n++;
    })(ids[i]);
  }
  return n;
}
function hbAtSave() {
  hbDo("atsave", function () { api.setLobbyDbValue(HB_DB_AT, JSON.stringify(HB.at)); });
}
function hbAtLoad() {
  var raw = hbTry(function () { return api.getLobbyDbValue(HB_DB_AT); }, "atload");
  if (typeof raw !== "string" || !raw) return false;
  var at = hbTry(function () { return JSON.parse(raw); });
  if (!at || typeof at.x !== "number" || typeof at.y !== "number" || typeof at.z !== "number") return false;
  at.fz = (at.fz === -1) ? -1 : 1;
  HB.at = at;
  return true;
}
function hbUntag(eid) {
  hbDo("untag", function () {
    api.setTargetedPlayerSettingForEveryone(eid, "nameTagInfo", {
      content: [{ str: "", style: { color: "rgba(0, 0, 0, 0)" } }],
      backgroundColor: "rgba(0, 0, 0, 0)"
    }, true);
  });
}
/*  THREE BOARDS IN A ROW, header over ten ranks, a gold trophy over each header and a
    gold glint breathing above that. Creation is once-ever per origin; after that only
    changed rows are rewritten. The glints do NOT auto-rotate — that spins the emitter,
    decompiled and proven — they stand still. */
function hbBuild() {
  if (!HB.at) return false;
  hbSweep();
  HB.boards = {};
  HB.rows = {};
  for (var b = 0; b < HB_ORDER.length; b++) {
    (function (key, x) {
      var hy = HB.at.y + HB_LIFT + HB_TOP * HB_ROW + 0.5;
      var head = hbMake(x, hy, HB.at.z);
      var rows = [];
      for (var i = 1; i <= HB_TOP; i++) rows.push(hbMake(x, HB.at.y + HB_LIFT + (HB_TOP - i) * HB_ROW, HB.at.z));
      HB.boards[key] = { head: head, rows: rows };
      HB.rows[key] = [];
      var trophy = hbTry(function () {
        return api.attemptCreateMeshEntity("BloxdBlock",
          { blockName: "INTERNAL_MESH_Gold Trophy", size: 5 }, HB_ENT);
      }, "trophy");
      if (trophy !== null && trophy !== undefined) {
        hbDo("trophypos", function () { api.setPosition(trophy, [x, hy + 1.2, HB.at.z]); });
        hbUntag(trophy);
      }
      var glint = hbTry(function () {
        return api.attemptCreateMeshEntity("ParticleEmitter", {
          texture: "glint", minLifeTime: 0.5, maxLifeTime: 0.5,
          minEmitPower: 1.5, maxEmitPower: 2, minSize: 0.15, maxSize: 0.25,
          gravity: [0, 1, 0],
          velocityGradients: [{ timeFraction: 0, factor: 0.1, factor2: 0.1 },
                              { timeFraction: 1, factor: 0.5, factor2: 0.5 }],
          colorGradients: [{ timeFraction: 0, minColor: HB_KEYS[key].glow.concat([1]), maxColor: HB_KEYS[key].glow.concat([1]) }],
          blendMode: 0, hideDist: 100, dir1: [-1, -1, -1], dir2: [1, 1, 1],
          height: 0.5, width: 1, depth: 1, emitRate: 30, emitterShape: "ring",
          meshOffset: [0, 0, 0], autoRotate: false, followTargetMeshOffset: true
        }, HB_ENT);
      }, "glint");
      if (glint !== null && glint !== undefined) {
        hbDo("glintpos", function () { api.setPosition(glint, [x, hy + 0.4, HB.at.z]); });
        hbUntag(glint);
      }
    })(HB_ORDER[b], HB.at.x + b * HB_GAP);
  }
  hbPaint(true);
  hbChampEnsure();
  hbChampSync();
  return true;
}
function hbRowText(key, i, e) {
  var v = HB_KEYS[key].label === "Time" ? hbFmtTime(e.value) : hbCommas(e.value);
  return "#" + i + " " + e.name + " - " + v;
}
function hbPaint(force) {
  var now = hbNow();
  for (var b = 0; b < HB_ORDER.length; b++) {
    (function (key) {
      var bd = HB.boards[key];
      if (!bd || bd.head === null || bd.head === undefined) return;
      var cfg = HB_KEYS[key];
      if (force || HB.rows[key + ":h"] !== cfg.title) {
        HB.rows[key + ":h"] = cfg.title;
        hbTag(bd.head,
          [{ str: "TOP " + HB_TOP + " — ", style: { color: "#8b95a6" } },
           { str: cfg.title, style: { color: cfg.ink, fontSize: "60px" } }],
          { colour: "gold", style: "glow", width: "3px", applyTo: "nametag" });
      }
      var list = hbParse(hbLobbyGet(key));
      for (var i = 1; i <= HB_TOP; i++) {
        (function (rank) {
          var eid = bd.rows[rank - 1];
          if (eid === null || eid === undefined) return;
          var e = list[rank - 1];
          var text = (e && e.value > 0) ? hbRowText(key, rank, e) : "#" + rank + " NONE";
          if (!force && HB.rows[key + ":" + rank] === text) return;
          HB.rows[key + ":" + rank] = text;
          var parts;
          if (e && e.value > 0) {
            var v = HB_KEYS[key].label === "Time" ? hbFmtTime(e.value) : hbCommas(e.value);
            parts = [{ str: "#" + rank + " ", style: { color: HB_MEDAL[rank - 1] || "white" } },
                     { str: e.name + " ", style: { color: "#eef2f8" } },
                     { str: "- " + v, style: { color: HB_KEYS[key].ink } }];
          } else {
            parts = [{ str: text, style: { color: "#8b95a6" } }];
          }
          hbTag(eid, parts,
            { colour: "gold", style: "solid", width: "3px", applyTo: "nametag" });
        })(i);
      }
    })(HB_ORDER[b]);
  }
}
function hbEnsure() {
  if (!HB.at && !hbAtLoad()) return false;
  if (HB.boards[HB_ORDER[0]]) return true;
  return hbBuild();
}
/* ============================ the Chronicler ============================ */
/*  He stands left of the boards and talks, that is all — no counter, no cards. His job
    is to tell you the hall is watching, because it is. */
var HB_N = {
  name: "Chronicler",
  job: "Keeper of Ranks \u00B7 the hall watches",
  mob: "NPC",
  variation: "leo",
  near: 4,
  prompt: "Ask the ranks"
};
var HB_RAMP = ["#fff3d6", "#e8b53c", "#7a5a1c"];
var hbN = { id: null, ai: "idle", aiSig: "", warned: false };
var hbTalk_ = {};
var hbDlgHide = {};
var HB_DLG_MS = 6500;
var HB_TALK_MS = 4600;
function hbRamp(t, a, b, c) {
  function hx(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; }
  function mix(x, y, k) {
    return Math.round(x[0] + (y[0] - x[0]) * k) + "," + Math.round(x[1] + (y[1] - x[1]) * k) + "," +
           Math.round(x[2] + (y[2] - x[2]) * k);
  }
  var A = hx(a), B = hx(b), C = hx(c);
  return t < 0.5 ? "rgb(" + mix(A, B, t * 2) + ")" : "rgb(" + mix(B, C, (t - 0.5) * 2) + ")";
}
function hbGrad(str) {
  var out = [], n = Math.max(1, String(str).length - 1), i;
  for (i = 0; i < String(str).length; i++) {
    out.push({ str: str.charAt(i), style: { color: hbRamp(i / n, HB_RAMP[0], HB_RAMP[1], HB_RAMP[2]) } });
  }
  return out;
}
/*  HIS VOICE IS THE PANEL. A herald of fame speaks posh or not at all. */
function hbDialogue(id, line, hold) {
  var ok = hbDo("dialogue", function () {
    api.setClientOption(id, "dialogue", {
      line: line, speakerName: "Chronicler", voice: "posh", animateIn: true
    });
  });
  if (ok) hbDlgHide[id] = hbNow() + (hold || HB_DLG_MS);
  return ok;
}
function hbDialogueClear(id) {
  delete hbDlgHide[id];
  hbDo("dlgclear", function () { api.setClientOption(id, "dialogue", null); });
}
function hbDialogueExpire(t) {
  for (var id in hbDlgHide) {
    if (!hbDlgHide.hasOwnProperty(id)) continue;
    if (t >= hbDlgHide[id]) hbDialogueClear(id);
  }
}
/*  THE FLOURISH, HIS AND HIS ALONE. Right arm sweeps up and out toward the boards,
    holds, and comes down across; left hand presents low; head nods once. Behold. */
var HB_NODE = { T: "TorsoNode", H: "HeadMesh", L: "ArmLeftMesh", R: "ArmRightMesh" };
var HB_GEST = {
  flourish: { ms: 2200, k: [
    ["R", 0, 0, 0, 0], ["R", .22, -1.5, 0, -.9], ["R", .5, -1.5, 0, -.9],
    ["R", .75, -.9, 0, .9], ["R", 1, 0, 0, 0],
    ["L", 0, 0, 0, 0], ["L", .3, -.5, 0, .4], ["L", .7, -.5, 0, .4], ["L", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .25, -.16, 0, 0], ["H", .75, -.16, 0, 0], ["H", 1, 0, 0, 0]] }
};

function hbGestureDo(id, name) {
  if (id == null) return false;
  var g = HB_GEST[name];
  if (!g) return false;
  var nodes = {}, i, k;
  for (i = 0; i < g.k.length; i++) {
    k = g.k[i];
    (nodes[HB_NODE[k[0]]] = nodes[HB_NODE[k[0]]] || { timeline: [] }).timeline.push(
      { timeFraction: k[1], rotation: [k[2], k[3], k[4]] });
  }
  var schema = { animationDurationMs: g.ms, nodeAnimations: nodes };
  return hbDo("gesture:" + name, function () { api.animateEntity(id, schema, 0, 1); });
}
function hbNpcGesture(name) {
  if (hbN.id == null) return false;
  return hbGestureDo(hbN.id, name);
}
var HB_TALK = [
  { g: "flourish", t: "Chronicler. I keep the ranks of the sanctuary — every coin, every hour, written down." },
  { t: "Hours on the left, purse in the middle, a lifetime on the right. That last one never forgets." },
  { t: "Yes, we're tracking you. Standing here counts. Breathing near the boards counts." },
  { t: "Make the wise envy you. Or the rich. I write down both." }
];
function hbTalkLine(id) {
  var t = hbTalk_[id];
  if (!t) return false;
  t.i = t.i % HB_TALK.length;
  var line = HB_TALK[t.i];
  if (!line || typeof line.t !== "string" || !line.t) return false;
  if (line.g) hbNpcGesture(line.g);
  hbDialogue(id, line.t, HB_TALK_MS + 900);
  t.at = hbNow() + HB_TALK_MS;
  return true;
}
function hbTalkStart(id) {
  hbTalk_[id] = { i: 0, at: 0 };
  return hbTalkLine(id);
}
function hbTalkAdvance(id) {
  var t = hbTalk_[id];
  if (!t) return hbTalkStart(id);
  t.i = (t.i + 1) % HB_TALK.length;
  return hbTalkLine(id);
}
function hbTalkStop(id) {
  if (!hbTalk_[id]) return false;
  delete hbTalk_[id];
  hbDialogueClear(id);
  return true;
}
/*  HIS SPOT IS THE ORIGIN'S SHADOW, two left and two back of the first board, on the
    ground the origin floats one above. Derived, never stored twice. */
function hbNpcSpot() {
  if (!HB.at) return null;
  return { x: HB.at.x - 2, y: HB.at.y - 1, z: HB.at.z - 2 };
}
function hbNpcFreeze(id) {
  hbDo("hostile", function () { api.setMobSetting(id, "hostilityRadius", 0); });
  hbDo("damage", function () { api.setMobSetting(id, "attackDamage", 0); });
  hbDo("knock", function () { api.setMobSetting(id, "knockbackReceivedMultiplier", 0); });
  hbDo("chase", function () { api.setMobSetting(id, "chaseRadius", 0); });
  hbDo("runaway", function () { api.setMobSetting(id, "runAwayRadius", 0); });
  hbDo("maxfollow", function () { api.setMobSetting(id, "maxFollowingRadius", 0); });
  hbDo("minfollow", function () { api.setMobSetting(id, "minFollowingRadius", 0); });
  hbDo("walkspeed", function () { api.setMobSetting(id, "baseWalkingSpeed", 0); });
  hbDo("runspeed", function () { api.setMobSetting(id, "baseRunningSpeed", 0); });
  hbDo("walkmult", function () { api.setMobSetting(id, "walkingSpeedMultiplier", 0); });
  hbDo("runmult", function () { api.setMobSetting(id, "runningSpeedMultiplier", 0); });
  hbDo("jumpxz", function () { api.setMobSetting(id, "baseJumpImpulseXZ", 0); });
  hbDo("jumpy", function () { api.setMobSetting(id, "baseJumpImpulseY", 0); });
  hbDo("territory", function () { api.setMobSetting(id, "territoryRadius", 0); });
  return true;
}
function hbNpcDress(id) {
  hbN.aiSig = "";
  hbNpcAi("idle", null);
  hbNpcFreeze(id);
  hbDo("tag", function () { api.setMobSetting(id, "name", HB_N.name); });
  hbDo("stop", function () { api.setMobSetting(id, "stoppingRadius", 3); });
  hbDo("face", function () { api.setEntityRotation(id, 0, 0, 0); });
  hbDo("nametag", function () {
    api.setTargetedPlayerSettingForEveryone(id, "nameTagInfo", {
      content: hbGrad(HB_N.name),
      subtitle: [{ str: HB_N.job, style: { color: "#e8b53c" } }]
    }, true);
  });
  hbDo("interactable", function () {
    api.setTargetedPlayerSettingForEveryone(id, "interactable", true, true);
    api.setTargetedPlayerSettingForEveryone(id, "canAttack", false, true);
    api.setTargetedPlayerSettingForEveryone(id, "interactionPrompt", HB_N.prompt, true);
  });
  return true;
}
function hbNpcSpawn() {
  var at = hbNpcSpot();
  if (!at) return false;
  var id = hbTry(function () {
    if (typeof api.attemptSpawnMob !== "function") return undefined;
    return api.attemptSpawnMob(HB_N.mob, at.x, at.y, at.z,
      { name: HB_N.name, variation: HB_N.variation, playSoundOnSpawn: false });
  }, "spawn");
  if (id === null || id === undefined) return false;
  hbN.id = id;
  hbNpcDress(id);
  return true;
}
function hbNpcAlive(id) {
  var t = hbTry(function () { return api.getEntityType(id); }, "alive");
  if (t === null || t === undefined) return false;
  if (t !== "NPC" && t !== HB_N.mob) return false;
  var nm = hbTry(function () { return api.getEntityName(id); }, "alivename");
  return nm === HB_N.name;
}
function hbNpcEnsure() {
  if (hbN.id != null) {
    if (hbNpcAlive(hbN.id)) return true;
    hbN.id = null;
  }
  if (!HB.at && !hbAtLoad()) return false;
  var spot = hbNpcSpot();
  if (!spot) return false;
  var lo = [spot.x - 8, spot.y - 8, spot.z - 8], hi = [spot.x + 8, spot.y + 8, spot.z + 8];
  var ids = hbTry(function () { return api.getEntitiesInRect(lo, hi); }, "find");
  if (ids && typeof ids.length === "number") {
    for (var i = 0; i < ids.length; i++) {
      if (hbNpcAlive(ids[i])) { hbN.id = ids[i]; hbNpcDress(ids[i]); return true; }
    }
  }
  return hbNpcSpawn();
}
function hbNpcAi(state, params, who) {
  var sig = state + "|" + (who || "");
  if (hbN.aiSig === sig) return true;
  if (hbN.id == null || typeof api.setMobAiState !== "function") return false;
  var sent = hbDo("ai:" + state, function () { api.setMobAiState(hbN.id, state, params, { hold: true }); });
  if (!sent) return false;
  hbN.aiSig = sig;
  hbN.ai = state;
  return true;
}
function hbNpcDist(id) {
  if (hbN.id == null) return -1;
  var m = hbTry(function () { return api.getPosition(hbN.id); }, "mobpos");
  var p = hbTry(function () { return api.getPosition(id); }, "pos");
  if (!m || typeof m[0] !== "number" || !p || typeof p[0] !== "number") return -1;
  var dx = p[0] - m[0], dy = p[1] - m[1], dz = p[2] - m[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
function hbNpcThink(t) {
  if (hbN.id == null) return;
  var ids = hbTry(function () { return api.getPlayerIds(); }, "ids");
  if (!ids || typeof ids.length !== "number") return;
  var best = null, bd = HB_N.near + 1.5, i, d;
  for (i = 0; i < ids.length; i++) {
    d = hbNpcDist(ids[i]);
    if (d >= 0 && d <= bd) { best = ids[i]; bd = d; }
  }
  if (best) hbNpcAi("watching", { targetId: best }, best);
  else hbNpcAi("idle", null);
}
function hbNpcProximity(id, t) {
  if (hbN.id == null) return;
  var d = hbNpcDist(id);
  if (d < 0) return;
  if (d > HB_N.near + 1.5) {
    if (hbTalk_[id]) { delete hbTalk_[id]; hbDialogueClear(id); }
    return;
  }
  if (d > HB_N.near) return;
  var st = hbTalk_[id];
  if (!st) { hbTalkStart(id); return; }
  if (t >= st.at) hbTalkAdvance(id);
}
/*  Clicks cycle his lines forever — he has no board to open. */
function hbNpcHit(id, target) {
  if (hbN.id == null || target !== hbN.id) return;
  var d = hbNpcDist(id);
  if (d < 0 || d > HB_N.near + 1.5) {
    hbDialogue(id, "The Chronicler stands " + Math.round(d) + " blocks away, left of the boards. Come closer.", HB_DLG_MS);
    return;
  }
  if (!hbTalk_[id]) { hbTalkStart(id); return; }
  hbTalkAdvance(id);
}
var HB_SKINS = ["default", "emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"];
function hbNpcVariation(v) {
  if (HB_SKINS.indexOf(v) < 0) return false;
  HB_N.variation = v;
  HB_N.mob = "NPC";
  if (hbN.id != null) hbDo("despawn", function () { api.despawnMob(hbN.id); });
  hbN.id = null;
  hbNpcEnsure();
  return true;
}
/* ============================ the champions ============================ */
/*  The three richest names, standing behind the MOST COINS board — in their own
    faces. Each poll reads the holders' equipped cosmetics and wears them on Person
    meshes; holders gone from the lobby wear their cached faces, strangers wear the
    default body. Silent: taps on them reach no talk. */
var HB_CH = {
  dx: [-2, 0, 2],
  slot: [1, 0, 2],
  dz: 5,
  size: [1, 0.9, 0.8],
  rise: [0.75, 1.25, 0.25]
};
var HB_WIZ = { head: "wizard" };
var HB_DB_TEX = "hollowreach_champ_tex_v1";
var HB_TEX_PARTS = ["skin", "hat", "head", "eyebrows", "eyes", "back", "body", "legs", "shoes"];
var hbChamp = [{ id: null }, { id: null }, { id: null }];
function hbChampName(i) { return HB_ENT + "_CHAMP_" + i; }
function hbFaceSide(id) {
  var f = hbTry(function () { return api.getPlayerFacingInfo(id); }, "face");
  if (f && f.dir && typeof f.dir[2] === "number" && f.dir[2] < 0) return -1;
  return 1;
}
function hbChampSpot(i) {
  if (!HB.at) return null;
  var slot = HB_CH.slot[i];
  var fz = (HB.at.fz === -1) ? -1 : 1;
  return { x: HB.at.x + HB_ORDER.indexOf("coins") * HB_GAP + HB_CH.dx[slot],
           y: HB.at.y - 1 + HB_CH.rise[slot], z: HB.at.z - fz * HB_CH.dz };
}
function hbChampReset() {
  for (var i = 0; i < 3; i++) hbChamp[i] = { id: null };
}
function hbChampTag(cid, i, e) {
  var parts;
  if (e) {
    parts = [{ str: "#" + (i + 1) + " ", style: { color: HB_MEDAL[i] || "white" } },
             { str: e.name + " ", style: { color: "#eef2f8" } },
             { str: "\u2014 " + hbCommas(e.value), style: { color: "#e8b53c" } }];
  } else {
    parts = [{ str: "#" + (i + 1) + " ", style: { color: HB_MEDAL[i] || "white" } },
             { str: "AWAITING A CHAMPION", style: { color: "#8b95a6" } }];
  }
  hbDo("champtag" + i, function () {
    api.setTargetedPlayerSettingForEveryone(cid, "nameTagInfo", {
      content: parts,
      subtitle: [{ str: "MOST COINS", style: { color: "#e8b53c" } }],
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      minLighting: 1,
      healthbar: { display: "never" },
      border: { colour: "gold", style: "solid", width: "3px", applyTo: "nametag" }
    }, true);
  });
}
function hbChampSpawn(i, tex) {
  var at = hbChampSpot(i);
  if (!at) return false;
  var eid = hbTry(function () {
    if (typeof api.attemptCreateMeshEntity !== "function") return undefined;
    return api.attemptCreateMeshEntity("Person", {
      size: HB_CH.size[i], textures: tex || {}, pose: "standing", autoRotate: false
    }, hbChampName(i));
  }, "champspawn" + i);
  if (eid === null || eid === undefined) return false;
  hbDo("champpos" + i, function () { api.setPosition(eid, [at.x, at.y, at.z]); });
  hbChamp[i].id = eid;
  hbChamp[i].sig = null;
  return true;
}
/*  The ensure adopts the standing; the sync raises the missing. */
function hbChampEnsure() {
  if (!HB.at && !hbAtLoad()) return false;
  var mid = hbChampSpot(1);
  var lo = [mid.x - 8, mid.y - 8, mid.z - 8], hi = [mid.x + 8, mid.y + 8, mid.z + 8];
  var ids = hbTry(function () { return api.getEntitiesInRect(lo, hi); }, "champfind");
  var seen = [null, null, null], k, i;
  if (ids && typeof ids.length === "number") {
    for (k = 0; k < ids.length; k++) {
      var nm = hbTry((function (eid) {
        return function () { return api.getEntityName(eid); };
      })(ids[k]), "champadopt");
      for (i = 0; i < 3; i++) {
        if (nm === hbChampName(i) && seen[i] === null) seen[i] = ids[k];
      }
    }
  }
  for (i = 0; i < 3; i++) hbChamp[i].id = seen[i];
  return true;
}
/*  FACES. Nine reads per player, internal _none slots filtered — the engine refuses
    to wear those. Cached by database id so the departed keep their faces. */
function hbTexRead(pid) {
  var tex = {};
  for (var i = 0; i < HB_TEX_PARTS.length; i++) {
    (function (part) {
      var v = hbTry(function () { return api.getPlayerCosmetic(pid, part); }, "texread");
      if (typeof v === "string" && v && v.slice(-5) !== "_none") tex[part] = v;
    })(HB_TEX_PARTS[i]);
  }
  return tex;
}
function hbTexLoad() {
  var raw = hbTry(function () { return api.getLobbyDbValue(HB_DB_TEX); }, "texload");
  if (typeof raw !== "string" || !raw) return {};
  var c = hbTry(function () { return JSON.parse(raw); });
  return (c && typeof c === "object") ? c : {};
}
function hbTexSave(cache) {
  var s = JSON.stringify(cache);
  hbDo("texsave", function () { api.setLobbyDbValue(HB_DB_TEX, s); });
}
function hbTexCachePresent(now) {
  var ids = hbTry(function () { return api.getPlayerIds(); }, "texids");
  if (!ids || typeof ids.length !== "number") return;
  var cache = hbTexLoad(), changed = false, i;
  for (i = 0; i < ids.length; i++) {
    (function (pid) {
      var dbid = hbDbId(pid);
      if (!dbid) return;
      var tex = hbTexRead(pid);
      var prev = cache[dbid];
      if (!prev || JSON.stringify(prev.tex) !== JSON.stringify(tex)) {
        cache[dbid] = { t: now, tex: tex };
        changed = true;
      }
    })(ids[i]);
  }
  for (var k in cache) {
    if (!cache.hasOwnProperty(k)) continue;
    if (!cache[k] || typeof cache[k].t !== "number" || now - cache[k].t > HB_EXPIRE) {
      delete cache[k];
      changed = true;
    }
  }
  if (changed) hbTexSave(cache);
}
/*  All three figures always stand, staggered high to low: holders in their own
    faces, the faceless and the vacant as wizards. Unchanged holders: untouched. */
function hbChampSync() {
  if (!HB.at) return 0;
  var list = hbParse(hbLobbyGet("coins")), n = 0, i, p;
  var present = hbTry(function () { return api.getPlayerIds(); }, "champids") || [];
  var byDb = {};
  for (p = 0; p < present.length; p++) {
    var dbid = hbDbId(present[p]);
    if (dbid) byDb[dbid] = present[p];
  }
  var cache = hbTexLoad();
  for (i = 0; i < 3; i++) {
    var e = (list[i] && list[i].value > 0) ? list[i] : null;
    var tex = HB_WIZ;
    if (e) {
      var t = {}, k, any = false;
      if (byDb[e.id]) t = hbTexRead(byDb[e.id]);
      else if (cache[e.id] && cache[e.id].tex) t = cache[e.id].tex;
      for (k in t) { if (t.hasOwnProperty(k)) { any = true; break; } }
      if (any) tex = t;
    }
    var sig = (e ? e.id + "|" + e.name + "|" + e.value : "vacant") + "|" + JSON.stringify(tex);
    if (hbChamp[i].id == null) {
      if (!hbChampSpawn(i, tex)) continue;
      hbChamp[i].sig = sig;
      hbChampTag(hbChamp[i].id, i, e);
      (function (eid) {
        hbDo("champturn" + i, function () { api.setEntityRotation(eid, 0, Math.PI, 0); });
      })(hbChamp[i].id);
      if (e) n++;
      continue;
    }
    (function (eid) {
      hbDo("champturn" + i, function () { api.setEntityRotation(eid, 0, Math.PI, 0); });
    })(hbChamp[i].id);
    if (hbChamp[i].sig === sig) { if (e) n++; continue; }
    hbChamp[i].sig = sig;
    hbChampTag(hbChamp[i].id, i, e);
    (function (eid, size, tx) {
      hbDo("champface", function () {
        api.updateMeshEntity(eid, "Person", {
          size: size, textures: tx, pose: "standing", autoRotate: false });
      });
    })(hbChamp[i].id, HB_CH.size[i], tex);
    if (e) n++;
  }
  return n;
}
/*  THE LOBBY BOARD. Press G: every player here, real faces, our three scores,
    sorted purse-first. Columns once per visit, values on join and every poll. */
var HB_LB_COLS = {
  name:     { displayName: "Name",     sortPriority: 10, sortOrder: "ascending" },
  coins:    { displayName: "Coins",    sortPriority: 0,  sortOrder: "descending" },
  earned:   { displayName: "Earned",   sortPriority: 1,  sortOrder: "descending" },
  gameplay: { displayName: "Gameplay", sortPriority: 2,  sortOrder: "descending" }
};
var hbLbCol_ = {};
var hbLbSig_ = {};
function hbLbCols(pid) {
  if (hbLbCol_[pid]) return;
  var ok = hbDo("lbcols", function () { api.setClientOption(pid, "lobbyLeaderboardInfo", HB_LB_COLS); });
  if (ok) hbLbCol_[pid] = true;
}
function hbLbVals(pid, now) {
  var v = { coins: hbCoinsLive(pid), earned: hbEarned(pid), gameplay: hbPlayTotal(pid, now) };
  var sig = v.coins + "|" + v.earned + "|" + v.gameplay;
  if (hbLbSig_[pid] === sig) return false;
  hbLbSig_[pid] = sig;
  hbDo("lbvals", function () {
    api.setTargetedPlayerSettingForEveryone(pid, "lobbyLeaderboardValues", v, true);
  });
  return true;
}
/* ============================ the poll ============================ */
function hbPoll(now) {
  var ids = hbTry(function () { return api.getPlayerIds(); }, "ids");
  if (!ids || typeof ids.length !== "number" || !ids.length) { hbPaint(false); return; }
  for (var i = 0; i < ids.length; i++) {
    (function (pid) {
      if (!HB.sess[pid]) HB.sess[pid] = now;
      hbRank("coins", pid, hbCoinsLive(pid), now);
      hbRank("earned", pid, hbEarned(pid), now);
      hbRank("play", pid, hbBank(pid, now), now);
      hbLbVals(pid, now);
    })(ids[i]);
  }
  hbPaint(false);
  hbChampEnsure();
  hbChampSync();
  hbTexCachePresent(now);
}
/*  The steward's owner holds the hall too — read-only. No holder on record means no
    gate: a gate that cannot be verified must fail open. */
function hbOwnerIs(id) {
  var held = hbTry(function () { return api.getLobbyDbValue(HB_STW_OWN); }, "ownr");
  if (typeof held !== "string" || !held) return true;
  var mine = hbDbId(id);
  return mine === held;
}
/* ============================ shared callbacks ============================ */
onPlayerJoin = function (id) {
  hbChain(hbBase.join, "join", [id]);
  hbTry(function () {
    var seen = api.getLobbyDbValue(HB_BUILD_KEY);
    if (typeof seen === "string" && seen && seen !== HB_BUILD && !HB.warnedBuild) {
      HB.warnedBuild = true;
      hbSay(id, "This world has also loaded " + seen + ". Pasting new code over a running world leaves both copies alive — rejoin (leave and come back) so only " + HB_BUILD + " is running.");
    }
    if (seen !== HB_BUILD && typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(HB_BUILD_KEY, HB_BUILD);
    return true;
  }, "buildstamp");
  var now = hbNow();
  HB.sess[id] = now;
  hbUpd("coins", id, now);
  hbUpd("earned", id, now);
  hbUpd("play", id, now);
  hbEnsure();
  hbNpcEnsure();
  hbPaint(false);
  hbChampEnsure();
  hbChampSync();
  hbLbCols(id);
  hbLbVals(id, now);
};
onPlayerLeave = function (id) {
  hbChain(hbBase.leave, "leave", [id]);
  hbBank(id, hbNow());
  delete HB.sess[id];
  delete hbTalk_[id];
  delete hbLbCol_[id];
  delete hbLbSig_[id];
};
onPlayerClick = function (id, alt, x, y, z, block, target) {
  hbChain(hbBase.click, "click", [id, alt, x, y, z, block, target]);
  if (target != null) hbNpcHit(id, target);
};
onPlayerAltAction = function (id, x, y, z, block, target) {
  hbChain(hbBase.alt, "alt", [id, x, y, z, block, target]);
  hbNpcHit(id, target);
};
playerCommand = function (id, raw) {
  var text = String(raw || "").replace(/^\//, "").trim();
  var a = text.split(/\s+/);
  if (a[0] !== "hall") { hbChain(hbBase.command, "command", [id, raw]); return; }
  var sub = (a[1] || "").toLowerCase();
  if (sub === "place") {
    if (!hbOwnerIs(id)) { hbSay(id, "The hall answers to the world's owner. Stand by as them and try again."); return true; }
    var p = hbTry(function () { return api.getPosition(id); }, "pos");
    if (!p || typeof p[0] !== "number") { hbSay(id, "Cannot read your position, so the hall stays unplaced."); return true; }
    HB.at = { x: Math.floor(p[0]), y: Math.floor(p[1]) + 1, z: Math.floor(p[2]), fz: hbFaceSide(id) };
    hbAtSave();
    if (hbN.id != null) hbDo("despawn", function () { api.despawnMob(hbN.id); });
    hbN.id = null;
    hbChampReset();
    hbBuild();
    hbNpcEnsure();
    hbSay(id, "The hall stands at " + HB.at.x + " " + HB.at.y + " " + HB.at.z + " — gameplay, coins, earned, ten ranks each, and the Chronicler on the left.");
    return true;
  }
  if (sub === "remove") {
    if (!hbOwnerIs(id)) { hbSay(id, "The hall answers to the world's owner. Stand by as them and try again."); return true; }
    var n = hbSweep();
    if (hbN.id != null) hbDo("despawn", function () { api.despawnMob(hbN.id); });
    hbN.id = null;
    hbChampReset();
    HB.at = null;
    HB.boards = {};
    HB.rows = {};
    hbDo("atclear", function () { api.setLobbyDbValue(HB_DB_AT, ""); });
    hbSay(id, n ? "The hall is gone — " + n + " boards taken down." : "No hall stands in this world.");
    return true;
  }
  if (sub === "where") {
    if (!HB.at && !hbAtLoad()) { hbSay(id, "No hall placed yet. /hall place"); return true; }
    var counts = [];
    for (var i = 0; i < HB_ORDER.length; i++) counts.push(HB_ORDER[i] + " " + hbParse(hbLobbyGet(HB_ORDER[i])).length);
    var cl = hbParse(hbLobbyGet("coins")), cn = [];
    for (var ci = 0; ci < 3; ci++) cn.push((cl[ci] && cl[ci].value > 0) ? cl[ci].name : "\u2014");
    hbSay(id, "Hall at " + HB.at.x + " " + HB.at.y + " " + HB.at.z + " · " + counts.join(" · ") +
      " · chronicler " + (hbN.id == null ? "not loaded" : hbN.id) +
      " · champions " + cn.join(", "));
    return true;
  }
  if (sub === "skin") {
    if (hbNpcVariation((a[2] || "").toLowerCase())) hbSay(id, "Skin set to " + HB_N.variation + ". He was respawned where he stood.");
    else hbSay(id, "Pick one of: " + HB_SKINS.join(" "));
    return true;
  }
  if (sub === "stamp") { hbSay(id, "Hall of Fame " + HB_BUILD + "."); return true; }
  if (sub === "diag") {
    var chained = (hbBase.join ? 1 : 0) + (hbBase.leave ? 1 : 0) + (hbBase.click ? 1 : 0) +
                  (hbBase.alt ? 1 : 0) + (hbBase.command ? 1 : 0) + (hbBase.tick ? 1 : 0);
    hbSay(id, "Hall " + HB_BUILD + " · chained " + chained + "/6" +
      " · boards " + (HB.at ? "at " + HB.at.x + " " + HB.at.y + " " + HB.at.z : "unplaced"));
    return true;
  }
  hbSay(id, "The hall's ways: /hall place · where · remove · skin <name> · stamp · diag");
  return true;
};
tick = function () {
  hbChain(hbBase.tick, "tick", []);
  var t = hbNow(), i, ids;
  if (!HB.thinkAt || t - HB.thinkAt >= 250) {
    HB.thinkAt = t;
    hbNpcThink(t);
    hbDialogueExpire(t);
    ids = hbTry(function () { return api.getPlayerIds(); }, "ids");
    if (ids && typeof ids.length === "number") {
      for (i = 0; i < ids.length; i++) hbNpcProximity(ids[i], t);
    }
  }
  if (!HB.ensureAt || t - HB.ensureAt >= 5000) {
    HB.ensureAt = t;
    hbNpcEnsure();
    if (hbN.id != null) hbNpcFreeze(hbN.id);
    hbChampEnsure();
    hbChampSync();
  }
  if (HB.pollAt && t - HB.pollAt < HB_POLL) return;
  HB.pollAt = t;
  hbNpcEnsure();
  hbPoll(t);
};
null;
