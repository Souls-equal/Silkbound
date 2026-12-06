/* =====================================================================================
   HOLLOWREACH · SHOP BOARD LAB  —  the economy spec turned into an interface.

   Four Native NPC screens, built from ONE renderer, using only api calls that already
   run inside the campaign builds:

       CHAPTER WARDEN   three chapters + five difficulties, chained SEALED
       CRATE KEEPER     Frayed / Even / Fine / Flawless, "3 / 10" gating, coin sink
       FORGE SMITH      weave T1-T4, thread + boss materials, cumulative rule
       BINDING          Silkspear / Silk Snare / Needle Charge

   Paste into the World Code of an EMPTY private test world. Activate. Rejoin, or type
   `board` in chat, to reopen. Nav cards at the bottom of each screen switch between them.

   State lives in the player DB so re-joining proves the persistence path works.

   NOT part of Campaign 28. Nothing here touches the campaign file.
   Every call is guarded: a refusal logs once and never kills the tick.
   ===================================================================================== */

var SB_DB = "hollowreach_shop_board";
var SB_CAT = { guide: "hr_guide", warden: "hr_warden", keeper: "hr_keeper", smith: "hr_smith", steward: "hr_steward", bind: "hr_bind" };
var SB_ORDER = ["hr_guide", "hr_warden", "hr_keeper", "hr_smith", "hr_steward", "hr_bind"];
var SB_START = {
  ch: 1, diff: 0,
  unlock: [true, false, false, false, false],
  crate: { frayed: 3, even: 1, fine: 0, flawless: 0 },
  thread: 26, coins: 4200,
  mat: { tether: 2, veil: 0, bell: 0, unrung: 0 },
  tier: 0, binding: null
};
var SB = { who: {}, warned: false, last: {} };

/* ---------------------------------------------------------------- helpers */
function sbWarn(m) { if (!SB.warned) { SB.warned = true; try { api.log("shop board: " + m); } catch (e) {} } }
function sbText(s, c, size) { return { str: s, style: { color: c, fontSize: size } }; }

function sbLoad(id) {
  var st = null;
  try {
    var raw = api.getPlayerDbValue(id, SB_DB);
    if (typeof raw === "string" && raw.charAt(0) === "{") st = JSON.parse(raw);
  } catch (e) { sbWarn("load " + e); }
  if (!st || typeof st !== "object") st = JSON.parse(JSON.stringify(SB_START));
  if (!st.crate) st.crate = SB_START.crate;
  if (!st.mat) st.mat = SB_START.mat;
  if (!st.unlock || st.unlock.length !== 5) st.unlock = SB_START.unlock.slice();
  SB.who[id] = st;
  return st;
}
function sbSave(id) {
  try { api.setPlayerDbValue(id, SB_DB, JSON.stringify(SB.who[id])); }
  catch (e) { sbWarn("save " + e); }
}

/* ---------------------------------------------------------------- the four screens
   A card is: { key, icon, title, desc, soon, lock, act }
   "soon"    -> canBuy:false and the button reads SEALED
   "act"     -> what the click does; null means "show me the lock reason"          */
var SB_DIFFS = ["EASY", "NORMAL", "HARD", "BRUTAL", "TORMENT"];
var SB_CRATES = [
  { k: "frayed",   t: "FRAYED CRATE",   icon: "Gray Planks",   cost: 2000,  mat: "thread 30-80" },
  { k: "even",     t: "EVEN CRATE",     icon: "Lime Planks",   cost: 8000,  mat: "thread 100-250" },
  { k: "fine",     t: "FINE CRATE",     icon: "Cyan Planks",   cost: 25000, mat: "thread 300-700" },
  { k: "flawless", t: "FLAWLESS CRATE", icon: "Yellow Planks", cost: 80000, mat: "thread 800-2000" }
];
var SB_WEAVE = [
  { t: 1, thread: 3,  mats: { tether: 1 },                        label: "1 Tether Shard" },
  { t: 2, thread: 5,  mats: { tether: 2, veil: 1 },               label: "2 Tether · 1 Veil" },
  { t: 3, thread: 7,  mats: { tether: 3, veil: 2, bell: 1 },      label: "3 Tether · 2 Veil · 1 Bell" },
  { t: 4, thread: 9,  mats: { tether: 4, veil: 3, bell: 2, unrung: 1 }, label: "4 T · 3 V · 2 B · 1 U" }
];

function sbDeficit(st, w) {
  var need = [];
  if (st.thread < w.thread) need.push((w.thread - st.thread) + " more thread");
  for (var m in w.mats) if ((st.mat[m] || 0) < w.mats[m]) need.push((w.mats[m] - (st.mat[m] || 0)) + " more " + m);
  return need;
}

function sbCards(id, cat) {
  var st = SB.who[id], out = [], i;

  // ---- SANCTUARY GUIDE: the index of every service ------------------------------
  if (cat === SB_CAT.guide) {
    var net = st.coins + st.thread;
    out.push({ key: "net", icon: "Block of Gold", title: "NETWORTH",
      desc: net.toLocaleString() + " · coins held + all thread woven or carried.",
      soon: false, lock: "", act: null });
    // the generic nav row at the bottom supplies the links to every other service
    out.push({ key: "rec", icon: "Clock", title: "BEST CLEAR",
      desc: (st.best || "no clear yet") + " · fastest finished run.",
      soon: false, lock: "", act: null });
  }

  // ---- EXCHANGE STEWARD: buy, sell, salvage ------------------------------------
  if (cat === SB_CAT.steward) {
    out.push({ key: "sell", icon: "Chest", title: "SELL GEAR",
      desc: "The floor price is always paid. Nothing is soulbound.",
      soon: false, lock: "", act: function () { st.sold = (st.sold || 0) + 1; } });
    out.push({ key: "salvage", icon: "Shears", title: "SALVAGE",
      desc: "Break one piece down · 50% of its thread returns.",
      soon: false, lock: "", act: function () { st.thread += 1; } });
    var conv = (st.mat.tether >= 1 && st.mat.veil >= 1 && st.mat.bell >= 1);
    out.push({ key: "conv", icon: "Block of Iron", title: "CONVERT · 1 T + 1 V + 1 B",
      desc: conv ? "Three materials become 1 Unrung Shard." : "Needs 1 Tether, 1 Veil and 1 Bell.",
      soon: !conv, lock: "NEED 1 TETHER · 1 VEIL · 1 BELL",
      act: conv ? function () {
        st.mat.tether -= 1; st.mat.veil -= 1; st.mat.bell -= 1; st.mat.unrung += 1;
      } : null });
    out.push({ key: "floor", icon: "Bookshelf", title: "FLOOR PRICE",
      desc: "What the Steward pays for each tier. Guarantees old gear keeps value.",
      soon: false, lock: "", act: null });
  }

  if (cat === SB_CAT.warden) {
    var names = ["I · BENEATH THE MOSS", "II · THE GLASS AND THE BELL", "III · THE THRONE OF TOMORROW"];
    for (i = 0; i < 3; i++) {
      out.push({
        key: "ch" + (i + 1), icon: "Book", title: names[i],
        desc: i === 2 ? "Veilmother, and the future wearing your face."
                      : (i === 0 ? "Where the cage fell, to the Brass Seamer." : "The Tether Widow and the Glasswright."),
        soon: i === 2, lock: "SEALED · coming soon",
        act: st.ch === (i + 1) ? null : function (n) { return function () { st.ch = n; }; }(i + 1)
      });
    }
    for (i = 0; i < 5; i++) {
      var open = st.unlock[i];
      out.push({
        key: "d" + i, icon: "Stone Bricks", title: SB_DIFFS[i],
        desc: open ? (st.diff === i ? "Current difficulty." : "Clear " + SB_DIFFS[Math.max(0, i - 1)] + " to unlock.")
                   : "Clear " + SB_DIFFS[Math.max(0, i - 1)] + " to unlock.",
        soon: !open, lock: "LOCKED · clear " + SB_DIFFS[Math.max(0, i - 1)],
        act: (open && st.diff !== i) ? function (n) { return function () { st.diff = n; }; }(i) : null
      });
    }
    // A clear is a game event, not a menu choice — in this lab one card stands in for it.
    var canClear = st.diff + 1 < 5 && !st.unlock[st.diff + 1];
    out.push({
      key: "clear", icon: "Block of Gold", title: "MARK " + SB_DIFFS[st.diff] + " CLEARED",
      desc: canClear ? "Lab stand-in for finishing a run. Unlocks " + SB_DIFFS[st.diff + 1] + "."
                     : "This chapter is already clear to its highest difficulty.",
      soon: !canClear, lock: "ALREADY CLEARED THROUGH " + SB_DIFFS[st.diff],
      act: canClear ? function () { st.unlock[st.diff + 1] = true; } : null
    });
  }

  if (cat === SB_CAT.keeper) {
    for (i = 0; i < SB_CRATES.length; i++) {
      var c = SB_CRATES[i], have = st.crate[c.k] || 0;
      var torment = c.k !== "flawless" || st.diff === 4;
      var can = have >= 10 && st.coins >= c.cost && torment;
      out.push({
        key: c.k, icon: c.icon, title: c.t,
        desc: have + " / 10 held · opens for " + c.cost + " coins · " + c.mat,
        soon: !can,
        lock: !torment ? "TORMENT ONLY · flawless crates never drop below it"
             : have < 10 ? "NEED 10 · you hold " + have
             : "NEED " + (c.cost - st.coins) + " more coins",
        act: can ? function (k, cost) { return function () {
          st.crate[k] -= 10; st.coins -= cost; st.thread += 40;   // a sample roll, not the real table
        }; }(c.k, c.cost) : null
      });
    }
  }

  if (cat === SB_CAT.smith) {
    for (i = 0; i < SB_WEAVE.length; i++) {
      var w = SB_WEAVE[i], need = st.tier === w.t - 1 ? sbDeficit(st, w) : ["weave T" + (w.t - 1) + " first"];
      var ok = need.length === 0;
      out.push({
        key: "t" + w.t, icon: w.t === 4 ? "Block of Gold" : "Block of Iron",
        title: "WEAVE T" + w.t, desc: w.thread + " thread + " + w.label,
        soon: !ok, lock: "NEED " + need.join(" · "),
        act: ok ? function (ww) { return function () {
          st.thread -= ww.thread;
          for (var m in ww.mats) st.mat[m] -= ww.mats[m];
          st.tier = ww.t;
        }; }(w) : null
      });
    }
  }

  if (cat === SB_CAT.bind) {
    var skills = [
      { k: "spear",  i: "Diamond Sword", t: "SILKSPEAR", d: "A taut silk spear along the lane. 1 Silk, 12s.", soon: false },
      { k: "snare",  i: "Shears",        t: "SILK SNARE", d: "Binds a foe for two seconds. No damage.",       soon: false },
      { k: "charge", i: "Knight Sword",  t: "NEEDLE CHARGE", d: "Hold still, gather, release. Glasswright's gift.", soon: true }
    ];
    for (i = 0; i < skills.length; i++) {
      var sk = skills[i];
      out.push({
        key: sk.k, icon: sk.i, title: sk.t, desc: sk.d, soon: sk.soon,
        lock: "SEALED · defeat the Glasswright",
        act: (!sk.soon && st.binding !== sk.k) ? function (k) { return function () { st.binding = k; }; }(sk.k) : null
      });
    }
  }

  // nav row. On the guide this is the service index (four NPCs — the rest bench is not a
  // service). On every other screen it is a route back plus the other services.
  var navSkip = cat === SB_CAT.guide ? [SB_CAT.guide, SB_CAT.bind] : [cat];
  for (i = 0; i < SB_ORDER.length; i++) if (navSkip.indexOf(SB_ORDER[i]) < 0) {
    out.push({ key: "go:" + SB_ORDER[i], icon: "Book", title: "GO · " + sbName(SB_ORDER[i]),
               desc: sbBlurb(SB_ORDER[i]), soon: false, lock: "", nav: SB_ORDER[i], act: null });
  }
  return out;
}

function sbName(cat) {
  if (cat === SB_CAT.guide)   return "SANCTUARY GUIDE";
  if (cat === SB_CAT.warden)  return "CHAPTER WARDEN";
  if (cat === SB_CAT.keeper)  return "CRATE KEEPER";
  if (cat === SB_CAT.smith)   return "FORGE SMITH";
  if (cat === SB_CAT.steward) return "EXCHANGE STEWARD";
  return "REST BENCH";
}
function sbBlurb(cat) {
  if (cat === SB_CAT.guide)   return "Every service in the sanctuary.";
  if (cat === SB_CAT.warden)  return "Chapters and difficulties.";
  if (cat === SB_CAT.keeper)  return "Ten crates opens one.";
  if (cat === SB_CAT.smith)   return "Weave thread into gear.";
  if (cat === SB_CAT.steward) return "Buy, sell and salvage.";
  return "Change your binding.";
}

function sbHead(cat) {
  if (cat === SB_CAT.guide)   return ["SANCTUARY GUIDE", "Information and travel. Every other service is here."];
  if (cat === SB_CAT.warden)  return ["CHOOSE YOUR CHAPTER", "Three chapters, five difficulties."];
  if (cat === SB_CAT.keeper)  return ["CRATE KEEPER", "Ten of a kind opens one. Crates are a coin sink, not a source."];
  if (cat === SB_CAT.smith)   return ["FORGE SMITH", "Weave thread and boss materials into one piece. It is never replaced."];
  if (cat === SB_CAT.steward) return ["EXCHANGE STEWARD", "Buy, sell and salvage. Nothing is soulbound."];
  return ["CHOOSE YOUR BINDING", "One binding at a time. Change it at any rest."];
}

/* ---------------------------------------------------------------- render + open */
function sbFoot(id, cat) {
  var st = SB.who[id], line;
  if (cat === SB_CAT.guide) line = "Networth " + (st.coins + st.thread) + " · best clear " + (st.best || "none");
  else if (cat === SB_CAT.warden) line = "Chapter " + st.ch + " · difficulty " + SB_DIFFS[st.diff];
  else if (cat === SB_CAT.keeper) line = st.coins + " coins · " + (st.crate.frayed + st.crate.even + st.crate.fine + st.crate.flawless) + " crates held";
  else if (cat === SB_CAT.smith) line = "Weave T" + st.tier + " · " + st.thread + " thread";
  else if (cat === SB_CAT.steward) line = "Floor prices active · nothing is soulbound";
  else line = st.binding ? "You are bound to " + st.binding.toUpperCase() + "." : "Nothing bound yet. Pick a card.";
  try { if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, line); } catch (e) { sbWarn("info " + e); }
  try { api.setClientOption(id, "middleTextLower", [sbText(line, "#7ee08a", "0.8em")]); } catch (e) {}
}

function sbRender(id, cat) {
  var head = sbHead(cat), cards = sbCards(id, cat), i, c, st = SB.who[id];
  try {
    if (api.configureShopCategoryForPlayer(id, cat, {
      customTitle: head[0], description: head[1], sortPriority: 90
    }) === false) throw Error("category refused");
  } catch (e) { sbWarn("category " + e); return false; }

  for (i = 0; i < cards.length; i++) {
    c = cards[i];
    var chosen = c.key === "ch" + st.ch || c.key === "d" + st.diff || c.key === st.binding || c.key === "t" + st.tier;
    var label = c.soon ? "SEALED" : (chosen ? "SELECTED" : (c.nav ? "OPEN" : "SELECT"));
    try {
      if (api.createShopItemForPlayer(id, cat, c.key, {
        image: c.icon, cost: 0, canBuy: !c.soon,
        customTitle: c.title, description: c.desc, buyButtonText: label
      }) === false) throw Error("item refused " + c.key);
    } catch (e) { sbWarn("item " + e); }
  }
  return true;
}

function sbOpen(id, cat) {
  if (!SB.who[id]) sbLoad(id);
  SB.last[id] = cat;
  if (!sbRender(id, cat)) return;
  try { if (api.openShop(id, false, cat, true) === false) throw Error("open refused"); }
  catch (e) { sbWarn("open " + e); }
  sbFoot(id, cat);
}

/* ---------------------------------------------------------------- events */
onPlayerJoin = function (id) { sbLoad(id); sbOpen(id, SB_CAT.guide); };

onPlayerBoughtShopItem = function (id, category, key, item, input) {
  var st = SB.who[id] || sbLoad(id);
  var cat = category;
  if (key.indexOf("go:") === 0) { sbOpen(id, key.slice(3)); return; }   // nav card
  if (SB_ORDER.indexOf(cat) < 0) return;

  var cards = sbCards(id, cat), hit = null, i;
  for (i = 0; i < cards.length; i++) if (cards[i].key === key) hit = cards[i];
  if (!hit) return;

  if (hit.soon || !hit.act) {           // sealed, or already chosen: explain, change nothing
    sbFoot(id, cat);
    try { api.sendMessage(id, hit.title + " · " + (hit.lock || "already selected"), { color: "red" }); } catch (e) {}
    return;
  }
  hit.act();
  sbSave(id);
  sbRender(id, cat);
  sbFoot(id, cat);
  try { api.playSound(id, "equip_leather1", 1, 1); } catch (e) {}
};

onPlayerToggledShopMenu = function (id, open) {
  if (open) return;
  try { api.setClientOptionToDefault(id, "middleTextLower"); } catch (e) {}
  var cat = SB.last[id];
  if (cat) sbFoot(id, cat);
};

onPlayerChat = function (id, text) {
  if (!/^\s*board\s*$/i.test(String(text || ""))) return;
  sbLoad(id);
  sbOpen(id, SB.last[id] || SB_CAT.guide);
};
