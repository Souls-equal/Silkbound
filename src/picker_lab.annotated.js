/* =====================================================================================
   HOLLOWREACH · CARD PICKER LAB — a native reproduction of the Bloxd lobby "CHOOSE YOUR
   JOB" screen, rebuilt from documented/native api calls only.

   Paste this whole file into the World Code of an EMPTY private test world and activate.
   It is NOT part of the campaign build and touches nothing in Campaign 28.
   Rejoin, or type  picker  in chat, to open it.

   Why a separate world: Campaign 28 has 1,597 bytes of headroom; this lab is ~4 KB. Feel
   the screen first, then the keepable version gets compressed into Campaign 29.

   Every api call below is one that already runs inside the campaign builds — no invented
   functions. Every call is wrapped: a refusal logs once and never kills the tick
   (the "throw inside the runtime" failure that dropped Chapter I into recovery).
   ===================================================================================== */

// ---------------------------------------------------------------- configuration
var PL_CAT  = "hr_picker";                 // the shop category = the left sidebar entry
var PL_DB   = "hollowreach_picker_lab";    // per-player save key
var PL_MODE = "binding";                   // "binding" | "chapter"  — swap to try the chapter cut
var PL_GRANT = 200;                        // coins granted once, to reproduce the counter
var PL_TITLE_COLOUR = "#7ee08a";           // the green footer line

var PL_BINDINGS = {
  eyebrow: "CHOOSE YOUR BINDING",
  blurb:   "One binding at a time. Change it at any rest.",
  verb:    "SELECT",
  cards: [
    { k:"spear",  icon:"Diamond Sword", title:"SILKSPEAR",
      desc:"A taut silk spear thrown along the lane. 2 Silk, 10s.", soon:false },
    { k:"snare",  icon:"Shears",        title:"SILK SNARE",
      desc:"Binds a foe in place for two seconds. No damage.",      soon:false },
    { k:"charge", icon:"Knight Sword",  title:"NEEDLE CHARGE",
      desc:"Hold still, gather, release. Earned from the Glasswright.", soon:true,
      locked:"SEALED · defeat the Glasswright" },
    { k:"cloak",  icon:"Black Wool",    title:"THREAD CLOAK",
      desc:"A shield of loose weave. Found, not chosen.",            soon:true,
      locked:"SEALED · not yet found" }
  ],
  foot: function (k) { return "You are bound to " + plName(k) + "."; },
  idle: "Nothing bound yet. Pick a card."
};

var PL_CHAPTERS = {
  eyebrow: "CHOOSE YOUR CHAPTER",
  blurb:   "Three chapters. One thread.",
  verb:    "WALK",
  cards: [
    { k:"ch1", icon:"Book",        title:"I · BENEATH THE MOSS",
      desc:"Where the cage fell, to the Brass Seamer.", soon:false },
    { k:"ch2", icon:"Book",        title:"II · THE GLASS AND THE BELL",
      desc:"The Tether Widow and the Glasswright.", soon:false },
    { k:"ch3", icon:"Knot",        title:"III · THE THRONE OF TOMORROW",
      desc:"Veilmother, and the future wearing your face.", soon:true,
      locked:"SEALED · coming soon" }
  ],
  foot: function (k) { return "You are walking " + plName(k) + "."; },
  idle: "No chapter chosen. Pick a card."
};

// ---------------------------------------------------------------- helpers
var PL = { sel: {}, warned: false, granted: {} };

function plSet()   { return PL_MODE === "chapter" ? PL_CHAPTERS : PL_BINDINGS; }
function plWarn(m) { if (!PL.warned) { PL.warned = true; try { api.log("picker lab: " + m); } catch (e) {} } }

function plName(k) {
  var cards = plSet().cards;
  for (var i = 0; i < cards.length; i++) if (cards[i].k === k) return cards[i].title;
  return "nothing";
}
function plCard(k) {
  var cards = plSet().cards;
  for (var i = 0; i < cards.length; i++) if (cards[i].k === k) return cards[i];
  return null;
}
function plText(s, c, size) { return { str: s, style: { color: c, fontSize: size } }; }

// ---------------------------------------------------------------- persistence
function plLoad(id) {
  try {
    var raw = api.getPlayerDbValue(id, PL_DB);
    if (typeof raw === "string" && raw.length < 64) PL.sel[id] = raw;
  } catch (e) { plWarn("load " + e); }
}
function plSave(id) {
  try { api.setPlayerDbValue(id, PL_DB, String(PL.sel[id] || "")); }
  catch (e) { plWarn("save " + e); }
}

// ---------------------------------------------------------------- the screen
//  left sidebar      = one shop category          (configureShopCategoryForPlayer)
//  card title        = item customTitle           (createShopItemForPlayer)
//  card body         = item description
//  card art          = item image  (icon name — NOT a photo; see the notes file)
//  card button       = item buyButtonText, greyed when canBuy:false
//  green footer bar  = sendOverShopInfo
//  coin counter      = the native currency wallet
function plRender(id) {
  var set = plSet(), sel = PL.sel[id] || "", i, it;
  try {
    if (api.configureShopCategoryForPlayer(id, PL_CAT, {
      customTitle: set.eyebrow, description: set.blurb, sortPriority: 99
    }) === false) throw Error("category refused");
  } catch (e) { plWarn("category " + e); return false; }

  for (i = 0; i < set.cards.length; i++) {
    it = set.cards[i];
    try {
      if (api.createShopItemForPlayer(id, PL_CAT, it.k, {
        image: it.icon,
        cost: 0,
        canBuy: !it.soon,
        customTitle: it.title,
        description: it.desc,
        buyButtonText: it.soon ? "SEALED" : (sel === it.k ? "SELECTED" : set.verb)
      }) === false) throw Error("item refused " + it.k);
    } catch (e) { plWarn("item " + e); }
  }
  return true;
}

function plFoot(id, text, colour) {
  try { if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, text); } catch (e) { plWarn("info " + e); }
  try { api.setClientOption(id, "middleTextLower", [plText(text, colour || PL_TITLE_COLOUR, "0.8em")]); } catch (e) {}
}

function plOpen(id) {
  if (!plRender(id)) return;
  try {
    if (api.openShop(id, false, PL_CAT, true) === false) throw Error("open refused");
  } catch (e) { plWarn("open " + e); }
  plFoot(id, PL.sel[id] ? plSet().foot(PL.sel[id]) : plSet().idle);
}

function plGrantOnce(id) {
  if (PL.granted[id]) return;
  PL.granted[id] = true;
  try {
    if (typeof api.getCurrencyAmount === "function" && typeof api.setCurrency === "function") {
      var n = api.getCurrencyAmount(id, "coins");
      if (n === null || n === undefined || n === 0) {
        api.setCurrency(id, "coins", { amount: PL_GRANT, icon: "coins", iconColour: "#e3bd62", persistent: true });
      }
    }
  } catch (e) { plWarn("currency " + e); }
}

// ---------------------------------------------------------------- events
onPlayerJoin = function (id) {
  plLoad(id);
  plGrantOnce(id);
  plOpen(id);
};

onPlayerBoughtShopItem = function (id, category, key, item, input) {
  if (category !== PL_CAT) return;
  var card = plCard(key);
  if (!card) return;
  if (card.soon) {                       // a sealed card: the grey button still fires
    plFoot(id, card.locked || "SEALED", "#d9986f");
    try { api.sendMessage(id, card.title + " · " + (card.locked || "SEALED"), { color: "red" }); } catch (e) {}
    return;
  }
  PL.sel[id] = key;
  plSave(id);
  plRender(id);                          // rebuild so the button flips to SELECTED
  plFoot(id, plSet().foot(key));
  try { api.playSound(id, "equip_leather1", 1, 1); } catch (e) {}
};

onPlayerToggledShopMenu = function (id, open) {
  if (open) return;
  try { api.setClientOptionToDefault(id, "middleTextLower"); } catch (e) {}
  if (PL.sel[id]) plFoot(id, plSet().foot(PL.sel[id]));
};

onPlayerChat = function (id, text) {
  if (!/^\s*picker\s*$/i.test(String(text || ""))) return;
  plLoad(id);
  plOpen(id);
};
