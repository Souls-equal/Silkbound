/*  HOLLOWREACH — THE EXCHANGE STEWARD   ·   build steward-2026-11-09-q
    One file. Paste into World Code. Ends with `null;` on purpose.
    Design of record: STEWARD.html. Reasoning: HOLLOWREACH_FORWARD.md. Changes: WHAT_CHANGED.md.
    Card art is an item's texture (rare fish, never a block); he waves inside three blocks,
    talks in the client's own panel, wears the engine's E prompt, and opens the counter on a
    click or with /steward. Comments here are compressed on purpose; those files hold the rest.
 */

var ST_DB      = "hollowreach_steward_v2";
var ST_BUILD_KEY = "hollowreach_steward_build";
var ST_CUR     = "hollowreach_coins";
var ST_CATS    = { hub: "hr_stew_hub", crate: "hr_stew_crate", sell: "hr_stew_sell", salv: "hr_stew_salv" };
var ST_ORDER   = ["hr_stew_crate", "hr_stew_sell", "hr_stew_salv"];
var ST_ALL     = ["hr_stew_hub", "hr_stew_crate", "hr_stew_sell", "hr_stew_salv"];
var ST_SLOTS   = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 47];
var ST_QTYS = [1, 5, 10, 50];
/*  SELLING HAS ITS OWN LADDER. Crates are bought in fives because they cost thousands each;
    thread is sold in tens because it arrives in hundreds — and "all" is the one everybody
    actually wants when they are clearing a stack out. */
var ST_SELL_QTYS = [1, 10, 50, "all"];
var ST_ARM_MS  = 3000;
function stIsArmed(id, verb, key, ident) {
  var held = ST.armed[id + verb + key];
  return !!(held && held.until && held.ident === ident && stNow() <= held.until);
}
function stArmed(id, verb, key, ident, stamp) {
  var k = id + verb + key, held = ST.armed[k];
  if (!held || !held.until || stamp > held.until || held.ident !== ident) {
    ST.armed[k] = { until: stamp + ST_ARM_MS, ident: ident };
    return false;
  }
  delete ST.armed[k];
  return true;
}
var ST_CLICK_MS = 120;   /* see the guard in onPlayerBoughtShopItem */
var ST_BASE    = { weapon: 40, armour: 28, material: 12, bossmat: 12, consumable: 8 };
var ST_SALVAGE = 0.5;
/*  thread -> coin. One crate pays roughly its own price back in thread, sellable in lots. */
var ST_THREAD_COIN = 2;      /* coins per thread, one for one */
/*  CRATES SELL BACK AT 70% OF BUY. The number is the whole story: the cards name the sell
    value and never the difference, so the word "loss" appears nowhere near them. */
var ST_CRATE_SELL = 0.7;
function stCrateSell(c) { return Math.round(c.cost * ST_CRATE_SELL); }
var ST_PRICE_V3 = 20;
var ST_N = {
  key: "hollowreach_steward_npc_v1",
  name: "The Exchange Steward",
  subtitle: "Crates · thread · coin",
  job: "Shopkeeper \u00b7 crates, thread and coin",   /* the second line of his plate */
  mob: "Armour Collector",
  variation: "enoch",
  near: 3,
  maxRemote: 8,
  prompt: "Talk",
  promptOn: true,
  gesture: "wave",
  proximity: true,
  leash: 5
};
var ST_BUILD = "steward-2026-11-09-ac";
var stOpen_ = {};
/*  ...AND WHETHER THE OPEN BOARD IS OURS. stOpen_ is true for any open shop menu — B far
    away opens one with no steward card in it, and that is allowed. stOurs_ is true only
    when the board was opened at the counter, and it is the only board this file ever
    shuts behind a player who walks away. */
var stOurs_ = {};
var stN = {
  at: null,
  id: null,
  pos: null,
  ai: "",
  aiSig: "",
  who: null,
  whoD: -1,
  step: 0,
  walkAt: 0,
  tagAt: 0,
  warned: false,
  last: 0,
  tries: 0,
  greeted: {},
  heard: {},
  warnedBuild: false
};
/*  CARD ART = AN ITEM'S TEXTURE, AND THE ITEM IS A RARE FISH.
    `image` must be a real ItemName a pack can retexture. Never a block (repaints walls),
    never a Chest (repaints every chest), never anything a player can hold. Ten icons, each
    a real item from the client's 534-item catalogue — .docs/items.json, tools/render_picks.py.
 */
var ICON = {
  crate1: "Alpha Moon Strongfish",
  crate2: "Basalt Pipefish",
  crate3: "Coelacanth",
  crate4: "Boned Sturgeon",
  coins:  "Channel Sawfish",
  thread: "Eagle Ray",
  stack:  "Shadow Darter",
  back:   "Nomai Moray",
  empty:  "Murk Stingray",
  /*  the salvage mark: the smith's hammer. A tenth slot, because breaking things down deserves
      its own drawing rather than borrowing the thread spool it was using. */
  salv:   "Blackwater Bream"
};
/*  ONE TEXTURE PER CARD, AND NOTHING ELSE IN THE PACK.
    The animation strips are gone — 50 coin frames and 24 sheen frames, 74 files that existed
    only so a card could change picture. With animation off by instruction they were dead
    weight in the download, so they are deleted rather than shipped and ignored. The pack is
    now exactly the ten drawings the board can name.
    The rule that survives the deletion: NO TEXTURE MAY SERVE TWO ROLES. It shipped broken
    once — three coin frames were also crate frames, so the coin flashed a grey crate once per
    revolution. Ten slots, ten files, one owner each, asserted by the test suite.          */
/*  A CRATE BUYS A CRATE.
    It used to buy thread: the coins went, a die was rolled, and the crate counter moved by one
    while a thread number ticked up. Two numbers moving for one purchase, and neither of them
    the thing on the card. Now the only thing that moves is the crate count.
    So thread comes from SALVAGE (gear broken down) and nowhere else, and the crates are the
    thing you are collecting. Nothing else in the file reads a crate's payout range any more. */
var ST_CRATES = [
  { k: "crate_1", icon: ICON.crate1, title: "FRAYED CRATE",   tier: "UNCOMMON", cost: 2000,  hex: "#9aa0a8" },
  { k: "crate_2", icon: ICON.crate2, title: "EVEN CRATE",     tier: "RARE",     cost: 8000,  hex: "#c9863a" },
  { k: "crate_3", icon: ICON.crate3, title: "FINE CRATE",     tier: "FINE",     cost: 25000, hex: "#a98ade" },
  { k: "crate_4", icon: ICON.crate4, title: "FLAWLESS CRATE", tier: "FLAWLESS", cost: 80000, hex: "#ffd23f" }
];
var ST = { who: {}, warned: false, armed: {}, lastCat: {}, last: {}, pend: {}, seen: {}, keys: {}, owner: "", c: {}, shutAt: {} };
/*  EVERY DISTINCT ERROR, ONCE.
    This used to log the first error of the session and then go silent for ever — so a second,
    unrelated failure was invisible, and "nothing happens" was the only symptom a player could
    report. Now each distinct message is logged once, capped, so it cannot spam either. */
function stWarn(m) {
  m = String(m);
  if (ST.seen[m]) return;
  if (Object.keys(ST.seen).length > 20) return;
  ST.seen[m] = 1;
  try { api.log("steward: " + m); } catch (e) {}
}
function tryDo(tag, fn) {
  var ok = false;
  try { fn(); ok = true; } catch (e) { stWarn(tag + ": " + (e && e.message ? e.message : e)); }
  return ok;
}
function stTry(fn, label) {
  try { return fn(); } catch (e) { stWarn((label || "") + " " + e); return undefined; }
}
function stNow() { return stTry(function () { return api.now(); }, "now") || 0; }
function stText(s, c, size) { return { str: s, style: { color: c, fontSize: size } }; }
/*  A NAME TAG CANNOT HOLD A GRADIENT — BUT IT CAN HOLD ONE COLOUR PER ELEMENT.
    The tag is drawn on a canvas, not in the DOM (js9, the `en()` helper):
        en(ni, hii, Qi, Vi, ei, Hi) { ni.font = ei; ni.fillStyle = Hi; ni.fillText(...) }
    and the fill colour for an element is `Kb(ni.style)` — one solid colour per element, no
    gradient object, no per-character styling inside a string. So a gradient is made the only
    way it can be: split the name into its characters and give each one the next step of a
    ramp. Sixteen elements for a sixteen-letter name is nothing for a canvas, and the result
    is a real horizontal gradient rather than a tint.
    Everything else in the tag stays the engine's: this writes CONTENT ONLY, so plate 0 is
    still the vanilla box with a coloured name in it.                                       */
var ST_NAME_STOPS = {
  gold:  ["#fdf3d8", "#e8b53c", "#8a5a12"],   /* bone, through gold, into bronze */
  ember: ["#fff0b8", "#e8892b", "#8e2f10"],
  jade:  ["#eaf7ef", "#5fbf94", "#1d5f45"],
  frost: ["#f2fbff", "#8fc4e8", "#2f5f8a"],
  blood: ["#ffe0d8", "#d8483c", "#5e0f14"],
  violet:["#f6e9ff", "#b47bd6", "#4a2266"],
  plain: ["#f6e9c9", "#f6e9c9", "#f6e9c9"]
};
var ST_NAME_JOB = {
  gold: "#c8a24a", ember: "#c8732b", jade: "#5fa88a",
  frost: "#8fb4d8", blood: "#c86a5c", violet: "#a98ade", plain: "#c8a24a"
};
var ST_NAME_KEYS = ["gold", "ember", "jade", "frost", "blood", "violet", "plain"];
var ST_NAME = "gold";
function stRgb(h) {
  h = String(h).replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function stRamp(t, a, b, c) {
  /* three stops, so the middle of the name can carry its own hue instead of a flat blend */
  var A = stRgb(a), B = stRgb(b), C = stRgb(c), lo, hi, f, i, out = [];
  lo = t < 0.5 ? A : B; hi = t < 0.5 ? B : C;
  f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  for (i = 0; i < 3; i++) out.push(Math.round(lo[i] + (hi[i] - lo[i]) * f));
  return "#" + ((1 << 24) + (out[0] << 16) + (out[1] << 8) + out[2]).toString(16).slice(1);
}
function stGrad(str, preset) {
  var stops = ST_NAME_STOPS[preset] || ST_NAME_STOPS.gold;
  var out = [], n = Math.max(1, String(str).length - 1), i;
  for (i = 0; i < String(str).length; i++) {
    out.push({ str: str.charAt(i), style: { color: stRamp(i / n, stops[0], stops[1], stops[2]) } });
  }
  return out;
}
function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
var stPlain_ = {};
function stPlainText(v) {
  if (typeof v === "string") return v;
  /*  the dialogue option is { line, speakerName, voice, animateIn }. A client that
      refuses the styled object gets the line as a bare string — never "[object
      Object]", which is what String(obj) would have sent.                        */
  if (v && typeof v === "object" && typeof v.line === "string") return v.line;
  if (!v || typeof v.push !== "function") return String(v == null ? "" : v);
  var out = [], i, x;
  for (i = 0; i < v.length; i++) {
    x = v[i];
    if (typeof x === "string") out.push(x);
    else if (x && x.str) out.push(x.str);
    else if (x && x.icon) out.push(x.style && x.style.opacity < 0.5 ? "○" : "●");
  }
  return out.join("");
}
function stOption(id, key, value) {
  if (stPlain_[id + key]) value = stPlainText(value);
  var ok = false;
  stTry(function () {
    ok = api.setClientOption(id, key, value) !== false;
  }, "opt:" + key);
  if (ok) return true;
  stPlain_[id + key] = true;
  stTry(function () {
    ok = api.setClientOption(id, key, stPlainText(value)) !== false;
  }, "optplain:" + key);
  if (!ok) stWarn("could not write " + key + " for " + id);
  return ok;
}
function stOptionDefault(id, key) {
  delete stPlain_[id + key];
  stTry(function () { api.setClientOptionToDefault(id, key); }, "optclear:" + key);
}
function stBlank() {
  return { coinsV: null, crates: { crate_1: 0, crate_2: 0, crate_3: 0, crate_4: 0 },
           soldTotal: 0, salvaged: 0, bought: 0, thread: 0, qty: 1,
           guide: 0, guideDone: 0 };
}
function stLoad(id) {
  var rec = null;
  stTry(function () {
    var raw = api.getPlayerDbValue(id, ST_DB);
    if (typeof raw === "string" && raw.charAt(0) === "{") rec = JSON.parse(raw);
  }, "load");
  if (!rec || typeof rec !== "object") rec = stBlank();
  if (!rec.crates) rec.crates = {};
  if (ST_QTYS.indexOf(rec.qty) < 0) rec.qty = 1;
  if (ST_SELL_QTYS.indexOf(rec.sellQty) < 0) rec.sellQty = 1;
  for (var i = 0; i < ST_CRATES.length; i++) if (typeof rec.crates[ST_CRATES[i].k] !== "number") rec.crates[ST_CRATES[i].k] = 0;
  if (typeof rec.thread !== "number") rec.thread = 0;
  if (typeof rec.soldTotal !== "number") rec.soldTotal = 0;
  if (typeof rec.guide !== "number") rec.guide = 0;
  if (typeof rec.guideDone !== "number") rec.guideDone = 0;
  ST.who[id] = rec;
  return rec;
}
function stSave(id) {
  return stTry(function () { api.setPlayerDbValue(id, ST_DB, JSON.stringify(ST.who[id])); return true; }, "save") === true;
}
/*  DEFINE THE CURRENCY, DO NOT JUST MOVE IT: setCurrencyAmount moves a number, setCurrency
    creates the currency. Undefined currency = every priced tile draws disabled. */
/*  WHO MAY GRANT COINS — and why the old check locked the owner out.
    It read `api.ownerDbId`, which is not a thing: `ownerDbId` in the client is a MOB setting
    (one of "variation", "name", "heldItemName", ...), never an api property. So it was
    `undefined`, `id !== undefined` was always true, and the owner was told they were not the
    owner — on every world, every time.
    There is no owner API in the reference at all: no getOwner, no isOwner, nothing on the
    lobby. So ownership is claimed instead of asked for. The first player to run a granting
    command is recorded in the lobby db by their PERMANENT id (api.getPlayerDbId, which does
    survive rejoining), and only that id can grant afterwards. If the lobby db cannot be
    written, nobody is gated: a gate that cannot be verified must fail open, or it locks out
    the one person who needs it.                                                       */
var ST_OWN_KEY = "hollowreach_steward_owner";
function stDbId(id) {
  var d = stTry(function () { return api.getPlayerDbId(id); }, "dbid");
  return (typeof d === "string" && d) ? d : String(id);
}
function stOwnerGet() {
  var v = stTry(function () { return api.getLobbyDbValue(ST_OWN_KEY); }, "ownr");
  return (typeof v === "string" && v) ? v : "";
}
function stOwnerClaim(id) {
  var mine = stDbId(id);
  var held = stOwnerGet();
  if (!held) {
    var ok = stTry(function () { api.setLobbyDbValue(ST_OWN_KEY, mine); return api.getLobbyDbValue(ST_OWN_KEY) === mine; }, "ownw");
    if (ok === true) { ST.owner = mine; return mine; }
    /*  no lobby db = no way to know, so stop pretending there is a gate */
    ST.owner = mine;
    return mine;
  }
  return held;
}
function stOwnerIs(id) {
  var mine = stDbId(id);
  if (mine === ST.owner) return true;
  var held = stOwnerGet();
  if (!held) { stOwnerClaim(id); return true; }      /* first grab wins */
  return mine === held;
}
function stCurrencyDefine(id) {
  var coins = stCoins(id);
  var ok = stTry(function () {
    api.setCurrency(id, ST_CUR, {
      amount: coins === null ? 0 : coins,
      icon: "coins",
      iconColour: "#e8b53c",
      persistent: true,
      subtext: "Hollowreach"
    });
    return true;
  }, "currency");
  /*  Older builds have no setCurrency; seeding the amount is the only fallback left. */
  if (ok === false && coins === null) {
    stTry(function () { return api.setCurrencyAmount(id, ST_CUR, 0); }, "currencyseed");
  }
}
function stCoins(id) {
  var n = stTry(function () { return api.getCurrencyAmount(id, ST_CUR); }, "balance");
  if (typeof n === "number" && isFinite(n) && n >= 0) return Math.floor(n);
  return null;
}
function stMove(id, delta) {
  var have = stCoins(id);
  if (have === null) return "WALLET UNAVAILABLE";
  var target = have + delta;
  if (target < 0) return "NOT ENOUGH COINS";
  var ok = stTry(function () { return api.setCurrencyAmount(id, ST_CUR, target); }, "wallet");
  if (ok === false) return "COIN SAVE UNCONFIRMED";
  var after = stCoins(id);
  if (after !== null && after !== target) return "COIN MISMATCH · NOTHING MOVED";
  return null;
}
function stSlotRead(id, slot) {
  var raw = stTry(function () { return api.getItemSlot(id, slot); }, "read");
  if (!raw || typeof raw !== "object") return null;
  if (!raw.name || raw.name === "Air" || raw.name === "") return null;
  var att = raw.attributes && raw.attributes.customAttributes;
  var hr = att && att.hr;
  if (typeof hr === "string") { stTry(function () { hr = JSON.parse(hr); }); }
  var woven = !!(hr && typeof hr === "object" && hr.id);
  return {
    slot: slot,
    amount: raw.amount || 1,
    rawName: raw.name,
    woven: woven,
    tagged: woven,
    id: woven ? String(hr.id) : null,
    name: woven && hr.label ? String(hr.label) : String(raw.name),
    kind: woven && hr.kind ? String(hr.kind) : "unwoven",
    tier: woven && typeof hr.tier === "number" ? hr.tier : 0,
    thread: woven && typeof hr.thread === "number" ? hr.thread : 0,
    winding: woven && hr.winding ? String(hr.winding) : null
  };
}
function stInv(id) {
  var out = [], i, it;
  for (i = 0; i < ST_SLOTS.length; i++) {
    it = stSlotRead(id, ST_SLOTS[i]);
    if (it) out.push(it);
  }
  return out;
}
function stFloor(it) {
  var base = ST_BASE[it.kind] === undefined ? 8 : ST_BASE[it.kind];
  return Math.round(base * (it.tier || 1) + (it.thread || 0) * 6);
}
function stSalvThread(it) { return Math.max(1, Math.floor((it.thread || 1) * ST_SALVAGE)); }
var ST_GEAR_WORDS = /(Sword|Axe|Pickaxe|Shovel|Hoe|Shears|Bow|Rod|Spear|Dagger|Club|Mace|Hammer|Wand|Staff|Needle|Blade|Knife|Catapult)$/i;
var ST_ARMOUR_WORDS = /(Helmet|Chestplate|Leggings|Boots|Cap|Tunic|Vest|Greaves|Gauntlet|Shield|Mask|Crown)$/i;
function stIsGear(it) {
  if (!it) return false;
  if (it.kind === "weapon" || it.kind === "armour") return true;
  if (it.tagged) return false;
  var n = String(it.name || "");
  return ST_GEAR_WORDS.test(n) || ST_ARMOUR_WORDS.test(n);
}
function stClearSlot(id, slot) {
  var ok = tryDo("clear", function () { api.setItemSlot(id, slot, "Air"); });
  if (ok !== true) return false;
  return stSlotRead(id, slot) === null;
}
function stHead(cat) {
  if (cat === ST_CATS.hub) return ["CHOOSE A COUNTER", "THE EXCHANGE STEWARD · select a counter."];
  if (cat === ST_CATS.sell) return ["SELL MATERIALS", "MATERIALS · CRATES · NO GEAR"];
  if (cat === ST_CATS.salv) return ["SALVAGE GEAR", "THREAD BACK"];
  return ["BUY CRATES", "COINS IN · CRATES OUT"];
}
function stHub(id) {
  var st = ST.who[id], out = [], inv = stInv(id), mats = 0, gear = 0, i, n = 0;
  for (i = 0; i < inv.length; i++) { if (stIsGear(inv[i])) gear++; else if (inv[i].woven) mats++; }
  n = stCratesHeld(id);
  function stand(key, cat, icon, tint, title, chip, desc, verb) {
    return {
      key: "stand:" + key, icon: icon, tint: tint, title: title,
      desc: chip ? chip + " \u00B7 " + desc : desc,
      cost: 0, soon: false, lock: "", verb: "OPEN COUNTER", act: null
    };
  }
  /*  A STAND WEARS ITS OWN MARK WHETHER OR NOT THERE IS ANYTHING BEHIND IT.
      Both of these used to fall back to the empty-slot ring, so an empty board was three
      identical blank cards and you could not tell which counter you were looking at. The
      count in the description already says whether there is anything to do here.        */
  out.push(stand("crate", ST_CATS.crate, ICON.crate1, "#ffa03a",
    "BUY CRATES", "",
    "Four tiers, all of them always for sale."));
  out.push(stand("sell", ST_CATS.sell, ICON.coins, "#d9bd83",
    "SELL MATERIALS", mats ? mats + " SELLABLE" : "",
    mats ? "Coins for thread, shards and odds and ends."
         : "Nothing to sell \u2014 salvage gear, then weave."));
  out.push(stand("salv", ST_CATS.salv, ICON.salv, "#8fa89c",
    "SALVAGE GEAR", gear ? gear + " PIECES" : "",
    gear ? "Weapons and armour come apart into thread."
         : "Nothing to break down \u2014 bring gear."));
  /*  THREE COUNTERS. The fourth stand — SETTINGS · REVERT — was a page of switches for a build
      whose whole job is to stop things moving. With the animation gone and the plate fixed it
      was four rows of "nothing to do here", so it is deleted outright rather than kept as
      decoration. The switches are not lost: every one is still a command.
          /steward plate 0|1|2|3     his name and occupation, one line, name only, engine tag
          /steward prompt on|off     the word beside the E
          /steward safe on|off       every per-tick write at once
          /steward reset             the guide back to step 1                     */
  return out;
}
function stCards(id, cat) {
  var st = ST.who[id], out = [], i, it, inv;
  if (cat === ST_CATS.hub) return stHub(id);
  if (cat === ST_CATS.crate) {
    var coins = stCoins(id);
    for (i = 0; i < ST_CRATES.length; i++) {
      var c = ST_CRATES[i];
      var n = stQty(id), total = c.cost * n;
      var poor = coins !== null && coins < total;
      out.push({
        key: c.k, icon: c.icon,
        title: c.title,
        tint: c.hex, badge: c.tier,
        desc: c.tier + " · " + (n > 1 ? "\u00D7" + n + " · " : "") + commas(total) + " coins" +
              (poor ? " · short " + commas(total - (coins || 0)) : ""),
        cost: total, soon: poor,
        lock: "SHORT " + (total - (coins || 0)) + " COINS",
        verb: "BUY" + (n > 1 ? " " + n : "") + " · " + total,
        armed: stIsArmed(id, "crate", c.k, c.k + "|" + n),
        act: (function (cc, nn) { return function () { return stDoCrate(id, cc, nn); }; })(c, n)
      });
    }
    for (i = 0; i < ST_QTYS.length; i++) {
      (function (q) {
        var on = stQty(id) === q;
        out.push({
          key: "qty_" + q, icon: ICON.stack,
          tint: on ? "#ffd23f" : ST_TINT.crate, selected: on,
          title: "SIZE \u00D7" + q,
          desc: (on ? "CHOSEN · " : "") + q + (q > 1 ? " crates" : " crate") + " per purchase",
          cost: 0, soon: false, lock: "",
          verb: on ? "CHOSEN" : "SET",
          armed: false,
          act: function () { stSetQty(id, q); return null; }
        });
      })(ST_QTYS[i]);
    }
    return stNav(out, cat);
  }
  inv = stInv(id);
  /*  CRATES ARE A SHELF OF THEIR OWN. They are counted from the inventory, not the slots,
      so a bag of crates with empty slots is still a sell counter — and so is bare thread,
      which was unreachable for the same reason until now. */
  var shelf = [];
  if (cat === ST_CATS.sell) {
    for (var si = 0; si < ST_CRATES.length; si++) {
      var hd = stCrateHeld(id, ST_CRATES[si]);
      if (hd > 0) shelf.push({ c: ST_CRATES[si], held: hd });
    }
  }
  if (!inv.length && !shelf.length && !(cat === ST_CATS.sell && (st.thread || 0) > 0)) {
    out.push({ key: "none", icon: ICON.empty,
      title: cat === ST_CATS.sell ? "NOTHING TO SELL" : "NOTHING TO SALVAGE",
      desc: cat === ST_CATS.sell
        ? "He buys only what he wove. Salvage gear for thread, then weave."
        : "No filled slots in your inventory.", cost: 0, soon: true, lock: "EMPTY", act: null });
    return stNav(out, cat);
  }
  for (i = 0; i < inv.length; i++) {
    it = inv[i];
    if (cat === ST_CATS.sell) {
      if (stIsGear(it)) continue;
      if (!it.woven) continue;
      var price = stFloor(it);
      out.push({
        key: "sell_" + it.slot, icon: stIcon(it), tint: ST_TINT.sell, amount: it.amount,
        title: it.name,
        desc: it.woven
          ? "slot " + it.slot + " · T" + it.tier + (it.winding ? " · wound " + it.winding : "") +
            " · " + it.thread + " thread · floor " + price + " coins" +
            (it.kind === "bossmat" ? " · keep these for weaving" : "")
          : "slot " + it.slot + " · " + it.amount + "x · not made by the game",
        cost: 0, soon: !it.woven, lock: "NOT WOVEN · cannot be sold",
        verb: "SELL · " + price, armed: stIsArmed(id, "sell", it.slot, it.id),
        act: it.woven ? (function (ii, pr) { return function () { return stDoSell(id, ii, pr); }; })(it, price) : null
      });
      continue;
    }

    if (!stIsGear(it)) continue;
    out.push({
      key: "salv_" + it.slot, icon: stIcon(it), tint: ST_TINT.salv,
      title: "SALVAGE · " + it.name,
      desc: "T" + it.tier + (it.winding ? " · wound " + it.winding : "") + " · yields " +
            stSalvThread(it) + " thread" +
            (it.thread ? " · " + (it.thread - stSalvThread(it)) + " thread lost" : ""),
      cost: 0, soon: false, lock: "",
      verb: "SALVAGE", armed: stIsArmed(id, "salv", it.slot, it.id),
      act: (function (ii) { return function () { return stDoSalvage(id, ii); }; })(it)
    });
  }
  /*  THREAD IS SPENDABLE, OR IT IS NOT WORTH BUYING.
      A crate credits thread; without a way to turn thread back into coins the whole crate
      counter is a shop that only takes. This card is always present on the sell counter and
      names both numbers before you press it: what you hold, and what it pays.            */
  if (cat === ST_CATS.sell) {
    var held = st.thread || 0, lot = stSellLot(id, held), price = lot * ST_THREAD_COIN;
    var ladder = stSellQty(id);
    out.push({
      key: "sell_thread", icon: ICON.thread, tint: ST_TINT.sell, amount: held,
      title: "SELL THREAD",
      desc: held
        ? held + " thread held \u00B7 " + (ladder === "all" ? "all of it" : lot) +
          " at " + ST_THREAD_COIN + " coins each \u00B7 " + commas(price) + " coins"
        : "No thread yet. Thread comes out of salvage \u2014 break down gear at the other counter.",
      cost: 0, soon: held < 1, lock: held ? "" : "EMPTY",
      verb: held ? "SELL · " + commas(price) : "NO THREAD",
      armed: held ? stIsArmed(id, "thread", "sell_thread", "t" + lot) : false,
      act: held ? function () {
        var have = st.thread || 0;
        if (have < 1) return "NO THREAD";
        var qty = stSellLot(id, have), paid = qty * ST_THREAD_COIN;
        if (qty < 1) return "NO THREAD";
        if (!stArmed(id, "thread", "sell_thread", "t" + qty, stNow())) return "ARMED";
        var e = stMove(id, paid);
        if (e) return e;
        st.thread = have - qty;
        st.soldTotal += paid;
        stSave(id);
        return "+" + commas(paid) + " coins  (" + qty + " thread)";
      } : null
    });
    /*  THE CRATES YOU HOLD, PRICED TO GO BACK. One card per tier on the shelf, sharing
        the size row with thread: the lot it sells is the size you have set. The card
        names the holding and the sell value each — never the difference. Tiers you hold
        none of are simply not here. */
    for (var sj = 0; sj < shelf.length; sj++) {
      (function (cc, hd) {
        var lot = stSellLot(id, hd), unit = stCrateSell(cc);
        out.push({
          key: "sell_" + cc.k, icon: cc.icon, tint: cc.hex,
          title: cc.title,
          desc: hd + " held · sells for " + commas(unit) + " coins each",
          cost: 0, soon: false, lock: "",
          verb: "SELL · " + commas(lot * unit),
          armed: stIsArmed(id, "sell", "crate_" + cc.k, cc.k + "|" + lot),
          act: function () { return stDoSellCrate(id, cc); }
        });
      })(shelf[sj].c, shelf[sj].held);
    }
    /*  THE SIZE ROW, SAME AS THE CRATE COUNTER: 1 · 10 · 50 · ALL. */
    for (i = 0; i < ST_SELL_QTYS.length; i++) {
      (function (q) {
        var on = stSellQty(id) === q;
        var label = q === "all" ? "ALL" : "\u00D7" + q;
        out.push({
          key: "sqty_" + q, icon: ICON.stack,
          tint: on ? "#ffd23f" : ST_TINT.sell, selected: on,
          title: q === "all" ? "SIZE ALL" : "SIZE " + label,
          /*  THE ROW STATES THE RULE, NOT THE COUNT. It used to count thread — "×10 · 0
              thread per sale" on an empty purse — and it sizes the crate shelf too,
              so the count lied twice. */
          desc: (on ? "CHOSEN · " : "") + (q === "all"
            ? "sell everything per sale"
            : "sell " + q + " per sale"),
          cost: 0, soon: false, lock: "",
          verb: on ? "CHOSEN" : "SET",
          armed: false,
          act: function () { stSetSellQty(id, q); return null; }
        });
      })(ST_SELL_QTYS[i]);
    }
  }
  if (!out.length) {
    out.push({
      key: "none", icon: ICON.empty,
      title: cat === ST_CATS.sell ? "NOTHING TO SELL" : "NOTHING TO SALVAGE",
      desc: cat === ST_CATS.sell
        ? "You have no materials left. The exchange buys thread, shards and odds and ends. Gear is salvaged at the other counter."
        : "Every piece of gear you own has already been broken down. Salvage only takes weapons and armour.",
      cost: 0, soon: true, lock: "NOTHING TO DO HERE · " +
        (cat === ST_CATS.sell ? "bring materials" : "bring gear"), act: null
    });
  }
  return stNav(out, cat);
}
/*  NO ITEM-NAME TABLE, AND PER-ITEM ART ANYWAY.
    This file used to carry all 534 item names in a 12KB literal so it could decide whether a
    piece of loot's own name was safe to use as a card picture — and for a while loot cards
    showed kind icons instead. Then the sell counter was asked to show each item's own look,
    and the table still did not come back, because it was never needed: the name on a slot
    card comes from the live inventory, and a slot cannot hold an item the game does not
    have. The client is already drawing that exact texture in the player's bag. What the
    card must never wear is the item's WOVEN label, which is a name we made up and no
    texture answers to — so the picture is always the slot's own name, never the label. */
var ST_GO_ICON = { crate: ICON.crate1, sell: ICON.coins, salv: ICON.thread };
var ST_TINT = { crate: "#ffa03a", sell: "#d9bd83", salv: "#8fa89c" };
var ST_ICON = {
  weapon: "Iron Sword", armour: "Iron Chestplate", material: ICON.thread, bossmat: ICON.coins
};
/*  THE CARD WEARS WHAT THE SLOT HOLDS. The name is read from the live inventory, so it is
    a name the game has — no table, no guess. The kind marks underneath are a fallback for
    a card with no slot behind it, and the last fallback is thread, never the ring: the
    ring means "empty", and a card for something you own must never wear it. */
function stIcon(it) {
  if (it && it.rawName) return it.rawName;
  return (it && ST_ICON[it.kind]) || ICON.thread;
}
function stRevert(id) {
  /*  THE DEFAULTS: the job plate (name over occupation), the E prompt on, the guide at 1/4.
      There is no animation to revert — it is not in the file. */
  ST_PLATE = 0;
  ST_N.promptOn = true;
  if (stN.id != null) { stNpcTagWrite(true); stNpcRead(); }
  if (ST.who[id]) { ST.who[id].guide = 0; ST.who[id].guideDone = 0; stSave(id); }
  stGuideDraw(id);
  stSay(id, "Reverted: his name and occupation plate, E prompt on, guide back to 1/4. "
          + "Your coins, crates and thread are where you left them.");
  return true;
}
function stNav(out, cat) {
  out.push({
    key: "back", icon: ICON.back, tint: "#9aa1ab",
    title: "CHOOSE A COUNTER",
    desc: "The three stands.",
    cost: 0, soon: false, lock: "", verb: "BACK", act: null
  });
  return out;
}
function stQty(id) {
  var st = ST.who[id], q = st && st.qty;
  return ST_QTYS.indexOf(q) < 0 ? 1 : q;
}
function stSetQty(id, q) {
  var st = ST.who[id];
  if (ST_QTYS.indexOf(q) < 0) return "BAD SIZE";
  st.qty = q;
  for (var k in ST.armed) if (k.indexOf(id + "crate") === 0) delete ST.armed[k];
  stSave(id);
  stFoot(id, ST_CATS.crate, "×" + q + " at a time. Nothing bought yet.", false);
  return null;
}
/*  THE SELL LADDER: 1 · 10 · 50 · ALL, and it is remembered like the crate one.
    `all` is stored as the string "all", not as a number, so it means "everything I hold when I
    press" rather than "a number that was true when I chose it". */
function stSellQty(id) {
  var st = ST.who[id], q = st && st.sellQty;
  return ST_SELL_QTYS.indexOf(q) < 0 ? 1 : q;
}
function stSellLot(id, held) {
  var q = stSellQty(id);
  return q === "all" ? held : Math.min(held, q);
}
function stSetSellQty(id, q) {
  var st = ST.who[id];
  if (ST_SELL_QTYS.indexOf(q) < 0) return "BAD SIZE";
  st.sellQty = q;
  for (var k in ST.armed) if (k.indexOf(id + "thread") === 0) delete ST.armed[k];
  stSave(id);
  stFoot(id, ST_CATS.sell, "Selling " + (q === "all" ? "everything you hold" : q) +
    " at a time. Nothing sold yet.", false);
  return null;
}
/*  A CRATE IS AN ITEM IN YOUR BAG, NOT A NUMBER IN A SAVE FILE.
    The count used to live in the player record, which meant a crate existed only as a digit in
    a footer — you could not see it, carry it, drop it, or open it. Now the purchase calls
    `giveItem` with the very item whose texture IS the crate art (`ALPHA MOON STRONGFISH` is a
    FRAYED CRATE in the world; the pack repaints that item), so a crate arrives in the hotbar
    and stacks there like anything else.
    Two consequences that are handled below, not hidden:
      · the bag can be FULL. `giveItem` returns how much it actually took, so anything that did
        not fit is refunded coin for coin rather than swallowed;
      · the count now comes from the INVENTORY (`getInventoryItemAmount`), not the save. The
        save still keeps a mirror so the footer has a number on a lobby without that call.  */
function stCrateHeld(id, c) {
  var got = stTry(function () {
    if (typeof api.getInventoryItemAmount !== "function") return null;
    return api.getInventoryItemAmount(id, c.icon);
  }, "count");
  if (typeof got === "number" && got !== 0) return got < 0 ? 0 : got;   /* <0 = infinite, unused */
  var st = ST.who[id];
  return (st && st.crates && st.crates[c.k]) || 0;
}
function stCratesHeld(id) {
  var all = 0, i;
  for (i = 0; i < ST_CRATES.length; i++) all += stCrateHeld(id, ST_CRATES[i]);
  return all;
}
function stGiveCrate(id, c, n) {
  var st = ST.who[id], got = 0;
  stTry(function () {
    if (typeof api.giveItem === "function") got = api.giveItem(id, c.icon, n) || 0;
    return true;
  }, "give");
  if (typeof got !== "number" || got < 0) got = 0;
  st.crates[c.k] = (st.crates[c.k] || 0) + got;      /* the mirror, not the truth */
  return got;
}
function stDoCrate(id, c, n) {
  var st = ST.who[id];
  n = ST_QTYS.indexOf(n) < 0 ? stQty(id) : n;
  var total = c.cost * n;
  if (!stArmed(id, "crate", c.k, c.k + "|" + n, stNow())) return "ARMED";
  var err = stMove(id, -total);
  if (err) return err;
  var got = stGiveCrate(id, c, n);
  /*  A FULL BAG MUST NOT EAT THE COINS. `giveItem` says how much it took; whatever it could
      not take is refunded at the same unit price, and the confirmation says so. */
  if (got < n) {
    var back = (n - got) * c.cost;
    stMove(id, back);
    stSave(id);
    if (got <= 0) return "BAG IS FULL \u00B7 " + commas(back) + " coins back, nothing bought";
    var have0 = stCrateHeld(id, c);
    return "+" + got + " " + c.title + (got > 1 ? "S" : "") + "  · bag full, " + commas(back) +
           " coins back  · you hold " + commas(have0) + " " + c.title + (have0 === 1 ? "" : "S");
  }
  st.bought += got;
  stSave(id);
  /*  THE COUNT IS THIS CRATE, NOT EVERY CRATE. It used to add all four tiers together, so
      buying one Frayed with ten Frayed and five Flawless said "you hold 16". */
  var have = stCrateHeld(id, c);
  return "+" + got + " " + c.title + (got > 1 ? "S" : "") + "  · you hold " + commas(have) +
         " " + c.title + (have === 1 ? "" : "S");
}
function stDoSell(id, it, price) {
  var st = ST.who[id];
  if (!stArmed(id, "sell", it.slot, it.id, stNow())) return "ARMED";
  var check = stSlotRead(id, it.slot);
  if (!check || check.id !== it.id) return "THAT ITEM IS GONE";
  var err = stMove(id, price);
  if (err) return err;
  if (!stClearSlot(id, it.slot)) {
    var back = stMove(id, -price);
    return back ? "SLOT COULD NOT BE CLEARED · " + back : "SLOT COULD NOT BE CLEARED · NOTHING SOLD";
  }
  st.soldTotal += price;
  stSave(id);
  return null;
}
function stDoSellCrate(id, c) {
  var st = ST.who[id];
  var held = stCrateHeld(id, c);
  var lot = stSellLot(id, held);
  if (lot < 1) return "NO " + c.title + "S";
  if (!stArmed(id, "sell", "crate_" + c.k, c.k + "|" + lot, stNow())) return "ARMED";
  /*  the lot is in the arming, so changing size re-arms by itself: a stale confirm can
      never sell a size you no longer have set. */
  var before = stCrateHeld(id, c);
  var took = Math.min(lot, before);
  if (took < 1) return "THOSE CRATES ARE GONE";
  /*  THE MIRROR MOVES FIRST. The count falls back to the save at zero inventory, so the
      save has to agree before the shelf is touched — otherwise a successful sale still
      counts the old mirror and reads as a failure. It is restored on every failure below. */
  var m0 = st.crates[c.k] || 0;
  st.crates[c.k] = Math.max(0, m0 - took);
  /*  PAID FIRST, SHELVED AFTER — the material sale's order. If the shelf refuses to let
      go, the coins come straight back instead of paying for crates that never moved. */
  var paid = took * stCrateSell(c);
  var e = stMove(id, paid);
  if (e) { st.crates[c.k] = m0; return e; }
  stTry(function () {
    if (typeof api.removeItemName === "function") api.removeItemName(id, c.icon, took);
    return true;
  }, "unshelf");
  var sold = before - stCrateHeld(id, c);
  if (sold < 1) {
    st.crates[c.k] = m0;
    var back = stMove(id, -paid);
    return back ? "THOSE CRATES ARE GONE · " + back : "THOSE CRATES ARE GONE · NOTHING SOLD";
  }
  if (sold < took) {
    var kept = took - sold;
    st.crates[c.k] = Math.max(0, m0 - sold);
    var short = kept * stCrateSell(c);
    stMove(id, -short);
    paid -= short;
  }
  st.soldTotal += paid;
  stSave(id);
  return "+" + commas(paid) + " coins  (" + sold + " " + c.title + (sold === 1 ? "" : "S") + ")";
}
function stDoSalvage(id, it) {
  var st = ST.who[id], stamp = stNow();
  if (!stArmed(id, "salv", it.slot, it.id, stamp)) return "ARMED";
  var check = stSlotRead(id, it.slot);
  if (!check || check.id !== it.id) return "THAT ITEM IS GONE";
  var gain = stSalvThread(it);
  if (!stClearSlot(id, it.slot)) return "SLOT COULD NOT BE CLEARED · NOTHING SALVAGED";
  st.thread += gain;
  st.salvaged += 1;
  stSave(id);
  return "+" + gain + " thread";
}
function stFoot(id, cat, msg, warn) {
  var st = ST.who[id], line, coins = stCoins(id);
  if (msg) line = msg;
  else if (cat === ST_CATS.hub) {
    var held = stCratesHeld(id);
    line = coins + " coins \u00B7 " + held + " crates \u00B7 " + (st.thread || 0)
         + " thread \u00B7 select a counter";
  }
  else if (cat === ST_CATS.sell) {
    var mats = 0, inv0 = stInv(id), j;
    for (j = 0; j < inv0.length; j++) if (!stIsGear(inv0[j])) mats++;
    var shelfN = stCratesHeld(id);
    /*  THE SIZE ROW ONLY DOES ANYTHING IF THE FOOTER SAYS WHICH SIZE IS SET. */
    var sq = stSellQty(id);
    line = (mats || st.thread || shelfN
      ? coins + " coins · " + (st.thread || 0) + " thread · " + mats + " materials sellable" +
        (shelfN ? " · " + shelfN + " crates sellable" : "") + " · " +
        (sq === "all" ? "sell all" : "sell " + sq + " at a time")
      : "Nothing to sell. No materials, no thread and no crates left — the exchange buys all three.");
  }
  else if (cat === ST_CATS.salv) {
    var gear = 0, inv = stInv(id), i;
    for (i = 0; i < inv.length; i++) if (stIsGear(inv[i])) gear++;
    line = gear
      ? st.thread + " thread held · " + gear + " gear items can be broken down"
      : "Nothing to salvage. Every weapon and piece of armour you own has been broken down.";
  } else {
    var n = stCratesHeld(id);
    line = coins + " coins · " + n + " crates held · " + stQty(id) + " per purchase";
  }
  stTry(function () { if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, line); }, "info");
  stOption(id, "middleTextLower", [stText(line, warn ? "#d9986f" : "#7ee08a", "0.8em")]);
  /*  ON THE NORMAL SCREEN THE LINE IS A CURTAIN, NOT A LABEL. While the board is open the
      footer belongs to the menu; once it is shut — the close handler re-sets it so the
      player sees where they stand — it gets three seconds and then it is gone. Leaving
      range clears it at once (see the proximity arm below), so it never follows anyone. */
  if (stOpen_[id]) delete stMidHide[id];
  else stMidHide[id] = stNow() + ST_MID_MS;
}
var ST_MID_MS = 3000;
var stMidHide = {};
function stMidClear(id) {
  if (stMidHide[id] === undefined) return false;
  delete stMidHide[id];
  stOptionDefault(id, "middleTextLower");
  return true;
}
function stMidExpire(t) {
  for (var id in stMidHide) {
    if (!stMidHide.hasOwnProperty(id)) continue;
    if (t >= stMidHide[id]) stMidClear(id);
  }
}
function stRender(id, cat) {
  var head = stHead(cat), cards = stCards(id, cat), i, c, prev;
  var ok = stTry(function () {
    return api.configureShopCategoryForPlayer(id, cat, {
      customTitle: head[0], description: head[1], sortPriority: 95
    });
  }, "category");
  if (ok === false) { stWarn("category refused"); return false; }
  /*  EVERY CARD IS GATED ON A CURRENCY THE CLIENT HAS BEEN TOLD ABOUT.
      The press gate that runs before `onPlayerBoughtShopItem` is, in the client's own terms:
          void 0 !== item.currency && currencyAmounts[item.currency] &&
          item.cost <= currencyAmounts[item.currency].amount
      (module-30102:63, the same test that lights the shop red dot.) If our currency is
      absent from that map the gate fails for EVERY card, so every press is dropped in
      silence and the whole board reads as broken — with no handler call to log. The
      currency used to be defined once, on join. Paste this code while you are standing
      in the world and you never join again, so it was never defined. Define it here, on
      every render: it is idempotent and it is the difference between a shop and a picture. */
  stCurrencyDefine(id);
  /*  WHAT IS ACTUALLY ON THIS SCREEN — the keys the client was handed, recorded per player and
      per counter, so a press can be matched to a card without re-deriving the board.      */
  prev = (ST.keys[id] && ST.keys[id][cat]) || [];
  ST.keys[id] = ST.keys[id] || {};
  ST.keys[id][cat] = [];
  for (i = 0; i < cards.length; i++) {
    c = cards[i];
    if (ST.keys[id] && ST.keys[id][cat]) ST.keys[id][cat].push(c.key);
    /*  GLOBAL FIRST, THEN PER-PLAYER. A purchase is resolved by categoryKey + itemKey, so the
    key must exist globally; the per-player create then layers this player's own numbers on. */
    var verb = c.verb || (cat === ST_CATS.crate ? "BUY" : cat === ST_CATS.sell ? "SELL" : "SALVAGE");
    var label = c.soon ? "SEALED" : (c.nav ? "OPEN" :
                (c.armed ? "CONFIRM · 3S" : verb));
    stTry((function (cc, lb, nn) {
      return function () {
        /*  A CARD YOU CANNOT AFFORD IS STILL A CARD YOU CAN PRESS.
            `canBuy: false` made the client swallow the press entirely — the player sees a
            SEALED plate, presses it, and absolutely nothing happens, which reads as broken.
            Every card is pressable now; the handler answers with "short n coins" instead. */
        var item = {
          image: cc.icon,
          canBuy: true,
          customTitle: cc.title,
          description: cc.desc,
          buyButtonText: lb
        };
        /*  COST AND CURRENCY ARE THE CLICK GATE **AND** THE PAYLOAD. The client (chunk 19) gates on
    (isNaN(cost) || (currency in currencyAmounts && cost <= bal)) && canBuy && !hidden, then
    builds the purchase message from cost + currency. Both fields are therefore always present
    and always real: 0 for an action, the price for a purchase. Omitting cost passed the gate
    and sent nothing — "renders ready, press does nothing". Greyed art is the same gate. */
        /*  A free card is priced at ZERO in a currency it names — see the gate note above. */
        item.cost = typeof cc.cost === "number" ? cc.cost : 0;
        item.currency = ST_CUR;
        /*  the strip art is greyscale and the CARD supplies the colour */
        if (cc.tint) item.imageColour = cc.tint;
        if (cc.badge) item.badge = { text: cc.badge, type: "new" };
        if (typeof cc.amount === "number") item.amount = cc.amount;
        if (cc.selected) item.isSelected = true;
        /*  LIT, ON PURPOSE. The per-player copy is the visible one; the global it sits on
            is dark (see below), so visibility is per player and proximity can switch it. */
        item.hidden = false;
        /*  THE ARRAY IS THE ORDER. The client sorts cards by sortPriority, biggest first —
            and anything without one keeps first-created order, so a card that appears late
            (a crate tier bought after the first render, fresh loot) lands after BACK. Every
            card takes its index as its rank, so the board always reads exactly as built:
            sellables, then the size row, then the way home. */
        item.sortPriority = 1000 - nn;
        /*  The global entry is the one a purchase resolves against; the per-player entry
            carries this player's own numbers, art and state.
            THE GLOBAL IS WRITTEN ONCE AND DARK. Two reasons. First, creating a global item
            deletes every per-player override under the same keys (documented), so
            re-creating it on every render would strip every other player's numbers — and
            their visibility — in the middle of their shop. Second, the global is what a
            player with no override sees, and nobody without an override should see a
            steward card: `hidden` hides the item from the shop's display (per the type),
            so the fallback is invisible and each player is shown only their own lit copy. */
        if (!stBuilt_[cat + "|" + cc.key]) {
          stBuilt_[cat + "|" + cc.key] = true;
          (function (g) {
            g.hidden = true;
            stTry(function () { return api.createShopItem(cat, cc.key, g); }, "globalitem");
          })(JSON.parse(JSON.stringify(item)));
        }
        return api.createShopItemForPlayer(id, cat, cc.key, item);
      };
    })(c, label, i), "item");
  }
  /*  WHAT SOLD OUT LEAVES THE BOARD. The loop above only writes the cards that still
      exist; the per-player copy of a salvaged slot, a sold-out material or an emptied
      crate tier would otherwise sit there still lit after its trade. So anything this
      counter showed last time and does not show now is switched dark — the same
      { hidden } update the proximity arm uses, which is also why it heals itself: loot
      landing in the slot again is re-created lit on the next render. */
  if (typeof api.updateShopItemForPlayer === "function") {
    var now = ST.keys[id][cat] || [];
    for (i = 0; i < prev.length; i++) {
      if (now.indexOf(prev[i]) < 0) {
        (function (kk) {
          stTry(function () { return api.updateShopItemForPlayer(id, cat, kk, { hidden: true }); }, "stale");
        })(prev[i]);
      }
    }
  }
  return true;
}
/*  THE COUNTER IS LIT ONLY AT THE COUNTER.
    Bloxd opens the shop board from the B key and from the hotbar's shop button, and B is
    not ours to rebind — so this file never fights it. B always opens the menu. What this
    file decides, per player, is whether the steward's cards are visible inside it.
    The mechanism is the documented `hidden` flag on each shop item ("hides item from shop
    display"), applied as a per-player override:
      · the GLOBAL copy of every card is created once and dark (`hidden: true`, see
        stRender). It exists so a purchase has something to resolve against, and it is
        invisible, so a player with no overrides — fresh join, other side of the map —
        sees no steward content in the B menu.
      · the PER-PLAYER copy is lit (`hidden: false`) while its player stands at the
        counter, and switched dark when they leave. The client drops a category whose
        cards are all hidden — the rail tab goes with them — and a board left with
        nothing on it closes itself.
    So the menu never carries steward cards for a player who is not at the counter, and
    walking away with the board open shuts it (stOurs_ says whether the open board is
    ours to shut). Nothing here touches another shop's cards. */
var stWarm_ = {};
var stBuilt_ = {};
var stVis_ = {};
function stWarm(id) {
  if (!stWarm_[id]) {
    stWarm_[id] = true;
    stVis_[id] = true;         /* a render lights its own cards; see stRender */
    /*  ALL FOUR, IN ONE GO, BEFORE ANYTHING ASKS FOR ONE.
        A category exists for the client only once its items have been sent, so a switch
        issued in the same instant as the items is a switch to somewhere the client has
        not heard of. Building all four here means every counter exists by the time anyone
        presses a rail tab — and the rail's own tabs become real navigation, so the board
        is usable even if a card press is ever ignored again.                           */
    return stTry(function () {
      for (var ci = 0; ci < ST_ALL.length; ci++) stRender(id, ST_ALL[ci]);
      return true;
    }, "warm") === true || true;
  }
  /*  BACK AT THE COUNTER AFTER LEAVING: the cards exist but are dark. Relight them — an
      update, not a render: the numbers on them are still this player's. */
  if (stVis_[id] !== true) {
    stVis_[id] = true;
    stHideShow(id, false);
  }
  return true;
}
/*  DARKEN EVERY CARD THIS PLAYER WAS SHOWN. The update merges { hidden } into their
    per-player override; the dark global underneath means there is no flash of content
    either way. Silent per key: a key that was never rendered has no override and nothing
    to switch. Memoized: the tick runs at 4 Hz and this must fire once per departure, not
    once per tick. */
function stHide(id) {
  if (stVis_[id] === false) return false;
  stVis_[id] = false;
  stHideShow(id, true);
  return true;
}
function stHideShow(id, hide) {
  if (typeof api.updateShopItemForPlayer !== "function") return false;
  var known = ST.keys[id] || {}, cat, ks, i;
  for (cat in known) {
    if (!known.hasOwnProperty(cat)) continue;
    ks = known[cat] || [];
    for (i = 0; i < ks.length; i++) {
      (function (cc, kk) {
        stTry(function () { return api.updateShopItemForPlayer(id, cc, kk, { hidden: hide }); }, "hide");
      })(cat, ks[i]);
    }
  }
  return true;
}
/*  SHUT IT FROM THE OTHER SIDE. openShop's second argument is the documented "close it if it is
    already open", and a client that has nothing to show ignores the whole message — so this is
    safe to fire at a board that is already gone. Once per departure: the tick runs at 4 Hz and
    a second toggle arriving late would re-open what the first one closed.                */
function stShut(id, force) {
  if (!stOpen_[id] && !force) return false;
  var at = stNow();
  if (ST.shutAt[id] && at - ST.shutAt[id] < 800) return false;
  ST.shutAt[id] = at;
  delete ST.pend[id];
  stOpen_[id] = false;
  stOurs_[id] = false;
  stTry(function () { return api.openShop(id, true, null, false); }, "shut");
  return true;
}
/*  ONE RADIUS FOR THE WHOLE COUNTER. Warming, shutting, clicking him and opening all measure
    the same distance, so there is no band of ground where the board can open but not stay. */
function stAtCounter(id) {
  var d = stNpcDist(id);
  /*  unknown distance fails OPEN: a rule about where a menu may appear must never be able to
      brick the menu — no body, no position, no opinion. */
  if (d < 0) return true;
  return d <= ST_N.near + 1.5;
}
function stOpen(id, cat) {
  if (!ST.who[id]) stLoad(id);
  if (!stAtCounter(id)) {
    /*  HE IS A COUNTER, NOT A REMOTE CONTROL. And the refusal shuts nothing: a player
        reading another shop's menu out there keeps reading it. */
    var far = Math.round(stNpcDist(id));
    stSay(id, "The counter is at the stall, " + far + " blocks away. Stand by him and click, or E.");
    return false;
  }
  stWarm(id);
  stGuideTo(id, cat === ST_CATS.hub ? 2 : 3);
  ST.lastCat[id] = cat;
  /*  RENDER BEST-EFFORT, THEN OPEN REGARDLESS.
      Two separate refusals lived here: a failed category config returned early, and openShop
      was told `onlyIfNonEmpty`. Either one leaves the board sitting on the previous screen
      with no feedback — which is exactly what "the 3 options do not open" looked like. A
      counter with nothing on it is fine: it opens and says it is empty.                */
  stRender(id, cat);
  stOpen_[id] = true;
  stOurs_[id] = true;
  stDialogueClear(id);
  /*  `onlyIfNonEmpty` WAS THE REASON A COUNTER LOOKED DEAD.
      The cards for the destination category are created in the same instant the shop is told
      to switch to it. The client only knows about items it has been *told* about, so asking
      for a category it has not received yet makes it refuse the switch — and because the shop
      was already open on the chooser, the player sees absolutely nothing happen. So: open
      unconditionally, and repeat the request on the next few ticks in case the item message
      lands after the command. Toggle stays false throughout (the docs are explicit: holding
      interact re-fires, and a toggle would flicker).                                */
  stTry(function () { return api.openShop(id, false, cat, false); }, "open");
  /*    Two attempts, not four. Each one is a full client-side re-render of the board; the
        old count of four meant the shop could redraw while a player was pressing a card. */
  ST.pend[id] = { cat: cat, n: 2 };
  stFoot(id, cat);
}
onPlayerBoughtShopItem = function (id, category, key, item, input) {
  /*  NOT HIS COUNTER, NOT HIS PRESS. His sister NPCs chain this same callback — their
      presses arrive here first, and without this guard he would render his own cards
      into their categories. */
  if (ST_ALL.indexOf(category) < 0) return;
  /*  ONE VISIBLE LINE PER PRESS, ON PURPOSE.
      Twice now the report has been "the cards do nothing", and there was no way to tell a
      press that never arrived from one that arrived and did nothing. api.log writes to the
      log box the player can open, so the next report can say which.                    */
  stCount("press", category + " / " + key);
  /*  A PRESS IS PROOF. If a card answered, the board is demonstrably interactive, so the
      re-open pump has nothing left to fix — and it is the last thing in this build that
      re-renders the shop under the player's pointer. Cancel it on the first press. */
  delete ST.pend[id];
  /*  NO LOG LINE PER PRESS. It was there to tell a press that never arrived from one that
      arrived and did nothing — useful for one build, and four lines of noise per press in the
      log box for every player afterwards. `/steward diag` still counts the presses. */
  var st = ST.who[id] || stLoad(id);
  if (ST_ALL.indexOf(category) < 0) return;
  key = String(key);
  if (key.indexOf("stand:") === 0) {
    var dest = ST_CATS[key.slice(6)] || ST_CATS.hub;
    var g = key.slice(6);
    stNpcGesture(ST_GESTURE_FOR[g] || ST_N.gesture);
    stOpen(id, dest);
    return;
  }
  if (key === "back") { stOpen(id, ST_CATS.hub); return; }
  if (key.indexOf("go:") === 0) { stOpen(id, key.slice(3)); return; }
  /*  THE DEBOUNCE MUST NOT EAT THE CONFIRM.
      Every purchase is a two-press beat: press to arm, press again to commit. This guard was
      a flat 400ms window on the key, so pressing twice quickly — the natural thing to do —
      dropped the SECOND press: nothing happened, the card stayed armed and then silently
      timed out. That is exactly "clicks are sometimes working, but not always".
      A press that is completing an armed card is never debounced, and the plain window is
      short enough that a human double-press is not mistaken for a repeat.               */
  var stamp = stNow(), finishing = false, ak;
  for (ak in ST.armed) {
    if (ST.armed.hasOwnProperty(ak) && ak.indexOf(id) === 0 && ak.indexOf(key) > 0) { finishing = true; break; }
  }
  if (!finishing && ST.last[id + key] && stamp - ST.last[id + key] < ST_CLICK_MS) return;
  ST.last[id + key] = stamp;
  var cards = stCards(id, category), hit = null, i;
  for (i = 0; i < cards.length; i++) if (cards[i].key === key) hit = cards[i];
  if (!hit) {
    stFoot(id, category, "That offer is no longer available", true);
    stRender(id, category);
    return;
  }
  if (hit.soon || !hit.act) {
    stFoot(id, category, hit.title + " \u00B7 " + (hit.lock || "unavailable"), true);
    return;
  }
  var err = hit.act();
  stRender(id, category);
  if (err === "ARMED") {
    stFoot(id, category, hit.title + " · press it again to confirm. Nothing has moved yet.", true);
    return;
  }
  if (typeof err === "string" && err.charAt(0) === "+") {
    stGuideDone(id);               // a completed trade is the last step
    stFoot(id, category, hit.title + " · " + err, false);
    stTry(function () { api.playSound(id, "equip_leather1", 1, 1); }, "sound");
    return;
  }
  /*  A completed trade is the last guide step. Only trades count: choosing a quantity
      also "succeeds", and a size card must not tick the objective off. */
  if (!err && /^(crate_|sell_|salv_)/.test(key)) stGuideDone(id);
  stFoot(id, category, err ? hit.title + " · " + err : null, !!err);
  if (!err) stTry(function () { api.playSound(id, "equip_leather1", 1, 1); }, "sound");
};

/*  THE MENU TALKS IN THE MENU.
    Every purchase beat used to be said twice: once in the shop's own footer — which is where
    a player is looking, and which does not scroll — and once in chat, where it pushed the
    last thing somebody said off the screen. Worse, the arm beat put a countdown in chat:
    "press again within 3s. Nothing has moved yet." The footer already has the card's title and
    the button already says CONFIRM, so the chat line was pure noise.
    Chat is now for things that happen OUTSIDE the board: `/steward` command replies, the
    guide, the greeting, a refused plate, a build-stamp notice. If the board is shut there is
    no footer to read, so those answers still speak up.                                     */
function stSayBoard(id, msg, colour) {
  var open = !!stOpen_[id];
  if (!open) stTry(function () { api.sendMessage(id, msg, { color: colour || "yellow" }); }, "msg");
}
onPlayerToggledShopMenu = function (id, open) {
  stCount("toggle", open ? "open" : "closed");
  if (open) {
    /*  HE PRESSED B, OR THE HOTBAR BUTTON. The menu opens — it is his key, and this file
        does not fight it. What changes is what is inside: out there the steward's cards
        are darkened so none of them are in it, and the board is not marked ours, so
        walking on never shuts it. At the counter the cards are lit instead.
        It fails OPEN when the distance is unknown (no body, no position): a rule about
        where cards may appear must never be able to brick the menu.                   */
    if (!stAtCounter(id)) { stHide(id); stOpen_[id] = true; return; }
    stWarm(id);
    stOpen_[id] = true;
    stOurs_[id] = true;
    return;
  }
  /*  THE PLAYER CLOSED IT: stop any pending re-open, or the retry pump drags it back up. */
  delete ST.pend[id];
  stOpen_[id] = false;
  stOurs_[id] = false;
  stOptionDefault(id, "middleTextLower");
  var cat = ST.lastCat[id];
  if (cat) stFoot(id, cat);
  /* and he has something to say about the counter you have just shut */
  var riff = { hr_stew_crate: "crate", hr_stew_sell: "sell", hr_stew_salv: "salv" }[cat];
  if (riff && ST_N.proximity && stN.id != null && stNpcDist(id) <= ST_N.near + 1.5) stTalkStart(id, riff);
};
onPlayerJoin = function (id) {
  stLoad(id);
  stCurrencyDefine(id);
  stGuideDraw(id);
  /*  TWO PASTES IN ONE SESSION: the build stamp lives in the lobby db, so a world pasted over
    says so on join instead of leaving the player to work out why the HUD is doubled. */
  stTry(function () {
    var seen = api.getLobbyDbValue(ST_BUILD_KEY);
    if (typeof seen === "string" && seen && seen !== ST_BUILD && !stN.warnedBuild) {
      stN.warnedBuild = true;
      stSay(id, "This world has also loaded " + seen + ". Pasting new code over a running " +
                "world leaves both copies alive — rejoin (leave and come back) so only " +
                ST_BUILD + " is running.");
    }
    if (seen !== ST_BUILD && typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(ST_BUILD_KEY, ST_BUILD);
    return true;
  }, "buildstamp");
  if (!stN.saidBuild) {
    stN.saidBuild = true;
    tryDo("log", function () { api.log("Hollowreach Steward " + ST_BUILD + " loaded"); });
    if (ST.theme !== false) stOption(id, "inventoryColourOverride", "#1b2129");
  }
  /*  NO COUNTERS ARE BUILT HERE — see stWarm(). Nothing per-player is registered until its
      player has walked up to the counter, and the global fallback any player could see is
      dark, so a fresh join sees no steward content in the B menu either way. B itself is
      never fought: it opens whatever else the world has.                                   */
  stNpcEnsure();
  /*  THE PLATE IS PER PLAYER, so it cannot be written once and forgotten: it is written
      again here for whoever has just arrived, and again on every respawn of the body. */
  if (stN.id != null) stNpcTagFor(id, stNpcTagInfo());
  if (stN.id == null && !stN.warned) {
    stN.warned = true;
    stSay(id, "The Steward could not be put down here. Stand on open ground and type  /steward here  — or  /steward where  to ask what he can see.");
  }
};
function stSay(id, msg) {
  stTry(function () { api.sendMessage(id, "[Steward] " + msg, { color: "#dfcf9e" }); }, "say");
}
function stNpcLoad() {
  var rec = null;
  stTry(function () {
    if (typeof api.getLobbyDbValue !== "function") return;
    var raw = api.getLobbyDbValue(ST_N.key);
    if (typeof raw === "string" && raw.charAt(0) === "{") rec = JSON.parse(raw);
  }, "npcload");
  if (rec && typeof rec === "object") {
    if (typeof rec.x === "number" && typeof rec.y === "number" && typeof rec.z === "number") stN.at = rec;
    if (typeof rec.name === "string" && rec.name) ST_N.name = rec.name;
    if (typeof rec.variation === "string" && rec.variation) ST_N.variation = rec.variation;
    if (typeof rec.mob === "string" && rec.mob) ST_N.mob = rec.mob;
  }
  return stN.at;
}
function stNpcSave() {
  if (!stN.at) return false;
  return stTry(function () {
    if (typeof api.setLobbyDbValue !== "function") return false;
    api.setLobbyDbValue(ST_N.key, JSON.stringify({
      x: stN.at.x, y: stN.at.y, z: stN.at.z, yaw: stN.at.yaw || 0,
      name: ST_N.name, variation: ST_N.variation, mob: ST_N.mob
    }));
    return true;
  }, "npcsave") === true;
}
function stNpcAlive(id) {
  if (id == null) return false;
  var n = stTry(function () { return api.getEntityName(id); }, "alive");
  if (n === undefined) return true;
  if (n === null) return false;
  return typeof n === "string" && n.length > 0;
}
function stNpcFind() {
  if (!stN.at) return null;
  var a = stN.at, box = 6;
  var ids = null;
  stTry(function () {
    ids = api.getEntitiesInRect([a.x - box, a.y - 4, a.z - box], [a.x + box, a.y + 4, a.z + box]);
    return true;
  }, "scan");
  if (!ids || typeof ids.length !== "number") return null;
  for (var i = 0; i < ids.length; i++) {
    var n = stTry(function () { return api.getEntityName(ids[i]); }, "name");
    if (n === ST_N.name) return ids[i];
  }
  return null;
}
var G_NODE = { T: "TorsoNode", H: "HeadMesh", L: "ArmLeftMesh", R: "ArmRightMesh" };
var GEST = {
  present: { ms: 1250, k: [
    ["T", 0, 0, 0, 0], ["T", .22, .06, 0, 0], ["T", .48, .13, 0, 0], ["T", .72, .05, 0, 0], ["T", 1, 0, 0, 0],
    ["L", 0, 0, 0, 0], ["L", .2, -.5, 0, .85], ["L", .62, -.62, 0, 1], ["L", 1, 0, 0, 0],
    ["R", 0, 0, 0, 0], ["R", .2, -.5, 0, -.85], ["R", .62, -.62, 0, -1], ["R", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .3, .16, 0, 0], ["H", .5, -.05, 0, 0], ["H", 1, 0, 0, 0]] },
  bow: { ms: 1000, k: [
    ["T", 0, 0, 0, 0], ["T", .35, .3, 0, 0], ["T", .62, .3, 0, 0], ["T", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .35, .2, 0, 0], ["H", .62, .2, 0, 0], ["H", 1, 0, 0, 0]] },
  point: { ms: 900, k: [
    ["R", 0, 0, 0, 0], ["R", .3, -1.15, 0, -.15], ["R", .72, -1.15, 0, -.15], ["R", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .3, -.08, 0, 0], ["H", 1, 0, 0, 0]] },
  /*  THE WAVE: `present` held both arms out flat — a shrug. Right arm up beside the head,
    swung twice at the wrist. ArmRightMesh; -y throws it outward, -z is the swing. */
  wave: { ms: 1600, k: [
    ["R", 0, 0, 0, 0], ["R", .14, -1.42, 0, -.30], ["R", .34, -1.46, 0, -.72],
    ["R", .54, -1.42, 0, -.16], ["R", .74, -1.46, 0, -.72], ["R", .9, -1.30, 0, -.20],
    ["R", 1, 0, 0, 0],
    ["L", 0, 0, 0, 0], ["L", .2, -.14, .10, 0], ["L", .8, -.14, .10, 0], ["L", 1, 0, 0, 0],
    ["H", 0, 0, 0, 0], ["H", .2, -.07, 0, .16], ["H", .8, -.07, 0, .16], ["H", 1, 0, 0, 0]] }
};
function stGestureSchema(name) {
  var g = GEST[name], nodes = {}, i, k, n;
  if (!g) return null;
  for (i = 0; i < g.k.length; i++) {
    k = g.k[i];
    n = G_NODE[k[0]];
    (nodes[n] = nodes[n] || { timeline: [] }).timeline.push(
      { timeFraction: k[1], rotation: [k[2], k[3], k[4]] });
  }
  return { animationDurationMs: g.ms, nodeAnimations: nodes };
}
var ST_GESTURE_FOR = { hub: "wave", crate: "point", sell: "present", salv: "bow" };
var stGestureAt = 0;
function stNpcGesture(name) {
  if (stN.id == null) return false;
  name = String(name || ST_N.gesture || "present");
  if (name === "none") return true;
  var schema = stGestureSchema(name);
  if (!schema) return false;
  var ok = stTry(function () {
    api.animateEntity(stN.id, schema, 0, 1);
    return true;
  }, "gesture:" + name);
  if (ok) { stN.gestureOk = true; stGestureAt = stNow(); }
  else stN.gestureOk = false;
  return !!ok;
}
/*  THE ONLY HAND ON HIS MOOD. Watching is set from the think, idle from here and from the
    dress — and the memo means the mob hears about a change once, not 4 times a second.
    Held: without it the AI moves on by itself after a few seconds and the memo would say
    "watching" about a mob that has stopped. (This also defuses a landmine: the think used
    to call a setter that was never defined.) */
function stNpcAi(state, params, who) {
  var sig = state + "|" + (who || "");
  if (stN.aiSig === sig) return true;
  if (stN.id == null || typeof api.setMobAiState !== "function") return false;
  var sent = tryDo("ai:" + state, function () { api.setMobAiState(stN.id, state, params, { hold: true }); });
  if (!sent) return false;
  stN.aiSig = sig;
  stN.ai = state;
  return true;
}
function stNpcThink(t) {
  if (stN.id == null) return;
  var me = stTry(function () { return api.getPosition(stN.id); }, "mobpos");
  if (me && typeof me[0] === "number") stN.pos = [me[0], me[1], me[2]];
  /*  HE WATCHES THE NEAREST BROWSER. `watching` is stood still looking at the target —
      head and body, no feet — so the shopkeeper tracks whoever is in card range and stands
      easy when the stall is empty. Nearest wins; a new nearest re-sends, because the memo
      names the target. Nothing here ever asks for feet: idle and watching are the whole
      vocabulary. */
  var ids = stTry(function () { return api.getPlayerIds(); }, "ids");
  var best = null, bd = ST_N.near + 1.5, i, d;
  if (ids && typeof ids.length === "number") {
    for (i = 0; i < ids.length; i++) {
      d = stNpcDist(ids[i]);
      if (d >= 0 && d <= bd) { best = ids[i]; bd = d; }
    }
  }
  if (best) stNpcAi("watching", { targetId: best }, best);
  else stNpcAi("idle", null);
}
/*  THE PLATE OVER HIS HEAD: A NAME, AND HIS OCCUPATION UNDERNEATH.
    This is the only shape worth shipping, and it is the one the reference uses
    ("Base Skins" / "Customise your base"): a bold name on a dark box, and one line under it
    saying what the NPC is for. `nameTagInfo` takes `content` (name) plus `subtitle`
    (occupation); the subtitle gets its own container, which is exactly the second line —
    give it the same colour as the box and the two containers read as one plate.

    THE CALL THAT WAS WRONG, AND WHY IT LOOKED IMPOSSIBLE:
    `nameTagInfo` is NOT a mob setting. In the client's own schema it is an
    *other-entity* setting — `vU = { ..., nameTagInfo: HI, ... }` where `HI = "OEV_string"`,
    sitting beside `nameColour`, `ranks` and `multilineTextBox`, while the mob settings are
    the separate `wI = { variation, metaInfo, aiState, ... }` record. That is the whole
    meaning of the error in the log box — "Invalid argument #2 (string): nameTagInfo,
    expected: valid mob setting" — we were filing an other-entity setting in the mob
    settings drawer. It is also per-PLAYER (`relevantPlayerId`, `targetedEntityId`), so it
    has to be written once for everyone here and again for anyone who joins later.        */
var ST_PLATE = 0;
/*  0 VANILLA is the default and it is the whole point: two lines, the engine's box.
    The reference screenshot is an ordinary lobby NPC, so the way to look like one is to stop
    styling the tag and let the client draw it. 0 hands the engine a name and a job and NOTHING
    else — no colours, no border, no sizes — and the client fills in
        backgroundColor ?? "#22283b" · subtitleBackgroundColor ?? "#1a1e2d"
    with its own padding and its own width. The other four are our own art, kept because they
    are one command away and somebody may want them. */
var ST_PLATE_NAMES = ["ENGINE TAG · VANILLA", "OUR BOX", "ONE LINE", "NAME ONLY", "ENGINE BLUE BOX"];
/*  SAFE MODE — ONE COMMAND THAT SILENCES EVERYTHING THIS BUILD WRITES PER TICK.
    The animation is gone, so what is left is the second half of the same suspect: the
    pending-open pump, the 30-second plate and prompt refresh, the guide line and the
    greetings. All of them re-render the shop or the HUD under the player's pointer.
        /steward safe on    ->  no pump, no plate refresh, no guide, no greetings
        /steward safe off   ->  everything back
    If the cards become clickable in safe mode, one of those was the cause. If they are still
    dead, nothing in this file is touching input and the answer is outside the world code.  */
var ST_SAFE = false;
/*  WHAT ACTUALLY ARRIVED. Counted, not inferred: a press that never arrives and a press that
    arrives and does nothing look identical from the player's chair, and they have different
    causes. /steward diag prints these. */
var ST_C = { click: 0, alt: 0, press: 0, toggle: 0, btn: 0, lastClick: "", lastPress: "" };
function stCount(k, note) {
  if (ST_C[k] === undefined) ST_C[k] = 0;
  ST_C[k]++;
  if (note) ST_C["last" + k.charAt(0).toUpperCase() + k.slice(1)] = note;
}
function stNpcTagInfo() {
  /*  PLATE 0 — VANILLA. Two bare strings. Every styling key is left out on purpose so the
      client's own defaults apply, which is the only way to get the tag every other NPC in the
      game wears. Anything we set here — a colour, a border, `minLighting`, a font size —
      takes the tag back out of the engine's hands.                                        */
  if (ST_PLATE === 0) {
    /*  CONTENT ONLY — no box, no border, no sizes: the engine draws its own tag. The two
        things we do own are the words, so the name ramps and the job takes the flat accent. */
    return {
      content: stGrad(ST_N.name, ST_NAME),
      subtitle: [{ str: ST_N.job, style: { color: ST_NAME_JOB[ST_NAME] || ST_NAME_JOB.gold } }]
    };
  }
  var name = stGrad(ST_N.name, ST_NAME);
  var job  = stText(ST_N.job, ST_NAME_JOB[ST_NAME] || "#c8a24a", "0.9em");
  var info = {
    backgroundColor: "#12161d",
    subtitleBackgroundColor: "#12161d",            /* one box, two lines — not two bars */
    border: { colour: "#3a2c15", style: "solid", width: "2px", applyTo: "both" },
    minLighting: 1,
    content: name                 /* the gradient array, not an array holding it */
  };
  if (ST_PLATE === 2) info.content = name.concat([stText("  ·  ", "#7c5a22", "1em"), job]);
  else if (ST_PLATE === 1) info.subtitle = [job];  /* 1: the job goes underneath */
  /*  plate 3 is the name alone — no subtitle key at all, so the engine draws one line */

  /*  PLATE 4 — THE ENGINE'S OWN BOX, WRITTEN OUT BY HAND.
      The client builds `nameTagInfo` with its own defaults when fields are missing:
          backgroundColor        ?? "#22283b"
          subtitleBackgroundColor ?? backgroundColor
      so the navy box in every lobby screenshot is *those two defaults*. Leaving them off is
      what we do for plate 3 (no nameTagInfo at all, the engine draws its own tag), but that
      also gives up our two lines and our own colours. Plate 4 keeps both and simply adopts
      the engine's palette, so it is the same box the rest of the game wears.            */
  if (ST_PLATE === 4) {
    info.backgroundColor = "#22283b";
    info.subtitleBackgroundColor = "#22283b";
    info.border = undefined;                       /* the engine box has no border of its own */
    info.content = stGrad(ST_N.name, ST_NAME);
    info.subtitle = [stText(ST_N.job, "#9fb0c0", "0.9em")];
  }
  return info;
}
function stNpcNameTag() {
  if (stN.id == null) return false;
  tryDo("tag", function () { api.setMobSetting(stN.id, "name", ST_N.name); });
  return stNpcTagWrite(true);
}
/*  ONE PLAYER AT A TIME, ON THE SETTING'S OWN ROUTE.
    Tried in order of correctness, not of convenience: the documented other-entity setters
    first (two of them, one taking a whole object), and the older "for everyone" call last
    so a lobby that lacks the good route still gets something.                          */
function stNpcTagFor(pid, info) {
  if (stN.id == null) return false;
  /*  Nobody to write to: the only route that survives to a future joiner is the last one. */
  if (pid == null) return typeof api.setTargetedPlayerSettingForEveryone === "function" &&
    stTryBool(function () { api.setTargetedPlayerSettingForEveryone(stN.id, "nameTagInfo", info, true); });
  /*  SUCCESS IS "IT DID NOT THROW", NOT "IT RETURNED SOMETHING".
      These setters return void, so testing the return value against undefined marks every
      successful write as a failure and then reports the plate as refused. An earlier
      version of this function did exactly that.                                      */
  if (typeof api.setOtherEntitySettings === "function" &&
      stTryBool(function () { api.setOtherEntitySettings(pid, stN.id, { nameTagInfo: info }); })) return true;
  if (typeof api.setOtherEntitySetting === "function" &&
      stTryBool(function () { api.setOtherEntitySetting(pid, stN.id, "nameTagInfo", info); })) return true;
  if (typeof api.setTargetedPlayerSettingForEveryone === "function" &&
      stTryBool(function () { api.setTargetedPlayerSettingForEveryone(stN.id, "nameTagInfo", info, true); })) return true;
  return false;
}
/*  true when the call THREW, false is never the answer to "did it take effect" — a lobby
    that silently ignores an argument is indistinguishable from one that accepted it, and
    the plate either draws or it does not. */
function stTryBool(fn) {
  try { fn(); return true; } catch (e) { return false; }
}
function stNpcTagWrite(on) {
  if (stN.id == null) return false;
  var info = on ? stNpcTagInfo() : null, ids, i, n = 0;
  ids = stTry(function () { return api.getPlayerIds(); }, "players");
  if (!ids || typeof ids.length !== "number") ids = [];
  for (i = 0; i < ids.length; i++) if (stNpcTagFor(ids[i], info)) n++;
  /*  Nobody online (or no way to count): still try through the route that includes joiners. */
  if (!ids.length) n += stNpcTagFor(null, info) ? 1 : 0;
  stN.tagOn = !!on && n > 0;
  return stN.tagOn || (!on && n > 0);
}
function stNpcRead() {
  if (stN.id == null) return false;
  var a = stTry(function () {
    api.setTargetedPlayerSettingForEveryone(stN.id, "interactable", true, true);
    return true;
  }, "interactable");
  stTry(function () {
    api.setTargetedPlayerSettingForEveryone(stN.id, "canAttack", false, true);
    return true;
  }, "canattack");
  /*  THE E BOX: `interactionPrompt` is only the label beside the engine's own key glyph, and a
    plain string — a styled array is refused by some builds, and a refused prompt is invisible. */
  var b = stTry(function () {
    api.setTargetedPlayerSettingForEveryone(stN.id, "interactionPrompt", ST_N.prompt, true);
    return true;
  }, "prompt");
  stN.promptOk = !!(a && b);
  return stN.promptOk;
}
function stNpcDress(id) {
  /*  A FRESH BODY IS TOLD, NEVER ASSUMED. The memo is cleared so a respawned mob gets its
      standing orders even when the last thing the old body heard was also idle. */
  stN.aiSig = "";
  stNpcAi("idle", null);
  tryDo("hostile", function () { api.setMobSetting(id, "hostilityRadius", 0); });
  tryDo("damage", function () { api.setMobSetting(id, "attackDamage", 0); });
  tryDo("knock", function () { api.setMobSetting(id, "knockbackReceivedMultiplier", 0); });
  tryDo("chase", function () { api.setMobSetting(id, "chaseRadius", 0); });
  tryDo("tag", function () { api.setMobSetting(id, "name", ST_N.name); });
  tryDo("speed", function () { api.setMobSetting(id, "baseWalkingSpeed", 0); });
  tryDo("stop", function () { api.setMobSetting(id, "stoppingRadius", 3); });
  tryDo("territory", function () { api.setMobSetting(id, "territoryRadius", 0); });
  tryDo("face", function () { api.setEntityRotation(id, 0, 0, stN.at ? (stN.at.yaw || 0) : 0); });
  stNpcNameTag();
  if (ST_N.promptOn) stNpcRead();
  return true;
}
function stNpcSpawn() {
  var at = stN.at;
  if (!at) return false;
  var id = stTry(function () {
    if (typeof api.attemptSpawnMob !== "function") return undefined;
    var opts = { name: ST_N.name, playSoundOnSpawn: false };
    /*  `variation` is only legal on the plain NPC mob — the named characters have one
        skin each and reject the option. That is why it is added here and not fixed on
        the record.                                                                */
    if (ST_N.mob === "NPC") opts.variation = ST_N.variation;
    var made = api.attemptSpawnMob(ST_N.mob, at.x, at.y, at.z, opts);
    /*  THE LADDER: "Maverick" is a story NPC and not spawnable, so Armour Collector — a collector
    of gear — is the body. Fall back to the plain NPC rather than leave the counter empty. */
    if ((made === null || made === undefined) && ST_N.mob !== "NPC") {
      ST_N.mob = "NPC";
      opts.variation = ST_N.variation;
      made = api.attemptSpawnMob("NPC", at.x, at.y, at.z, opts);
      stNpcSave();
    }
    return made;
  }, "spawn");
  if (id === null || id === undefined) {
    stN.tries++;
    if (stN.tries > 3) stWarn("npc spawn refused after " + stN.tries + " attempts (" + at.x + "," + at.y + "," + at.z + ")");
    return false;
  }
  stN.tries = 0;
  stN.id = id;
  stNpcDress(id);
  return true;
}
function stNpcAutoPlace() {
  if (stN.at) return false;
  var ids = stTry(function () { return api.getPlayerIds(); }, "ids");
  if (!ids || !ids.length) return false;
  var id = ids[0];
  var p = stTry(function () { return api.getPosition(id); }, "pos");
  if (!p || typeof p[0] !== "number") return false;
  stN.at = { x: Math.floor(p[0]) + 2, y: Math.floor(p[1]), z: Math.floor(p[2]), yaw: 0 };
  stN.id = null;
  stN.tries = 0;
  stNpcSave();
  if (!stNpcEnsure()) { stN.at = null; return false; }
  stSay(id, "The Exchange Steward is standing to your side. Walk inside three blocks and he will " +
            "wave and start talking; click him to hurry it along, and the counter opens when he is done. " +
            "Move him with  /steward here , put him away with  /steward remove .");
  return true;
}
function stNpcEnsure() {
  if (stN.id != null) {
    if (stNpcAlive(stN.id)) { stNpcHeal(); return true; }
    stN.id = null;
  }
  if (!stN.at) stNpcLoad();
  if (!stN.at) stNpcAutoPlace();
  if (!stN.at) return false;
  var found = stNpcFind();
  if (found != null) { stN.id = found; stNpcDress(found); stNpcHeal(); return true; }
  var made = stNpcSpawn();
  if (made) stNpcHeal();
  return made;
}
/*  THE RANGE IS THE DOOR. Inside 3 blocks he waves and talks; past 4.5 he stops and clears.
    Nothing opens the shop except a click on his body, /steward open, or /steward. */
function stNpcProximity(id, t) {
  if (stN.id == null) return;
  var d = stNpcDist(id);
  if (d < 0) return;
  /*  LIGHT THE COUNTER IN RANGE; DARKEN IT OUT OF RANGE.
      In range: this player's cards are lit, so B, the hotbar button and every rail tab
      show the counter — at the counter, which is where they belong. Out of range: the
      cards go dark, so the B menu carries no steward content, and a board this file
      opened is shut, because a shop that follows you across the map is the complaint.
      A board it did not open is left alone, and the footer line is cleared at once
      either way. Warming happens even with the greeting
      switched off: greeting is a preference, and where the counter may be seen is not. */
  if (d <= ST_N.near + 1.5) stWarm(id);
  else { stHide(id); if (stOurs_[id]) stShut(id); stMidClear(id); }
  if (!ST_N.proximity) return;
  if (d > ST_N.near + 1.5) {
    if (stTalk_[id]) { delete stTalk_[id]; stDialogueClear(id); }
    return;
  }
  if (d > ST_N.near) return;
  if (stOpen_[id]) return;                 // the board owns the screen; he waits
  var st = stTalk_[id];
  if (!st) { stTalkStart(id, "hub"); return; }
  if (!st.done && t >= st.at) stTalkAdvance(id);
}
function stNpcDist(id) {
  var best = -1, p = null, d, dx, dy, dz;
  if (stN.id != null) {
    p = stTry(function () { return api.getPosition(stN.id); }, "mobpos");
    if (p && typeof p[0] === "number" && typeof p[1] === "number") {
      d = stTry(function () { return api.getPosition(id); }, "pos");
      if (d && typeof d[0] === "number") {
        dx = d[0] - p[0]; dy = d[1] - p[1]; dz = d[2] - p[2];
        best = Math.sqrt(dx * dx + dy * dy + dz * dz);
      }
    }
  }
  if (stN.at) {
    d = stTry(function () { return api.getPosition(id); }, "pos");
    if (d && typeof d[0] === "number") {
      dx = d[0] - stN.at.x; dy = d[1] - stN.at.y; dz = d[2] - stN.at.z;
      var alt = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (best < 0 || alt < best) best = alt;
    }
  }
  return best;
}
function stNpcHeal() {
  if (stN.id == null || !stN.at) return false;
  var p = stTry(function () { return api.getPosition(stN.id); }, "mobpos");
  if (!p || typeof p[0] !== "number" || typeof p[1] !== "number" || typeof p[2] !== "number") return false;
  var x = Math.floor(p[0]), y = Math.floor(p[1]), z = Math.floor(p[2]);
  if (!isFinite(x) || !isFinite(y) || !isFinite(z)) return false;
  if (x === stN.at.x && y === stN.at.y && z === stN.at.z) return false;
  if (Math.abs(x - stN.at.x) > 96 || Math.abs(y - stN.at.y) > 96 || Math.abs(z - stN.at.z) > 96) return false;
  stN.at.x = x; stN.at.y = y; stN.at.z = z;
  stNpcSave();
  return true;
}
/*  NOTHING MOVES. There is no animation code in this file at all.
    Three builds tried to keep a turning coin alive: a timer (wrong frame rate), a tick-counted
    strip (right frame rate, card rewritten under the cursor), then a hold-after-press. Each of
    those is a per-tick client-side update to the element the player is trying to click. The
    instruction settled it — remove the animation for coin, crates and salvage — so it is
    removed, not suspended: no strip, no frame state, no tick handler, no switch to turn it
    back on. The board is a static shop.                                                      */
/*  THE GUIDE LINE: the reference's numbered objective, in `middleTextTop` — four steps,
    advanced by what the player does, then gone for that player forever. */
var ST_STEPS = [
  { k: "find",  t: "1/4 · FIND THE STEWARD \u2014 walk up to him, inside three blocks" },
  { k: "talk",  t: "2/4 · LISTEN \u2014 click him or press E to move him on" },
  { k: "open",  t: "3/4 · OPEN A COUNTER \u2014 click him once he has finished" },
  { k: "buy",   t: "4/4 · BUY A CRATE \u2014 pick a tier on the crate counter" }
];
var stGuide = {};
function stGuideStep(id) {
  var st = ST.who[id];
  if (!st || st.guideDone) return -1;
  var step = st.guide || 0;
  return step >= 0 && step < ST_STEPS.length ? step : -1;
}
function stGuideDraw(id) {
  var n = stGuideStep(id);
  if (n < 0) { stOptionDefault(id, "middleTextTop"); stGuide[id] = ""; return; }
  var line = ST_STEPS[n].t;
  if (stGuide[id] === line) return;
  stGuide[id] = line;
  stOption(id, "middleTextTop", [stText(line, "#f0c14b", "0.62em")]);
}
function stGuideTo(id, step) {
  var st = ST.who[id];
  if (!st || st.guideDone) return;
  if (typeof step === "number" && step <= (st.guide || 0)) return;
  if (step >= ST_STEPS.length) { stGuideDone(id); return; }
  st.guide = step;
  stSave(id);
  stGuideDraw(id);
}
function stGuideDone(id) {
  var st = ST.who[id];
  if (!st) return;
  st.guideDone = 1;
  stSave(id);
  stGuide[id] = "";
  stOptionDefault(id, "middleTextTop");
}
var ST_DLG_MS = 6500;
var stDlgHide = {};
function stDialogue(id, line, hold, voice) {
  var ok = stOption(id, "dialogue", {
    line: line,
    speakerName: "The Exchange Steward",
    voice: voice || "gruff",
    animateIn: true
  });
  if (ok) stDlgHide[id] = stNow() + (hold || ST_DLG_MS);
  return ok;
}

/*  WHAT HE SAYS: a conversation, not a greeting. `hub` is the walk-up; the other three are
    openers for that counter. Every number quoted is a number the code charges. */
var ST_TALK_MS = 4600;
/*  The last line stays 45s: outlives a coffee break, and walking away or opening the board
    clears it first. (5 minutes was the first number, and an AFK player came back to a panel.) */
var ST_TALK_KEEP = 45000;
var ST_TALK = {
  hub: [
    { g: "wave", h: 3400, t: "Ha. A customer. I was starting to count the grass." },
    { t: "Exchange Steward. I hold the crates, I keep the coin, and I take the gear you would otherwise leave rusting in a field." },
    { t: "Three counters. Crates on the left — sealed, and I have never once opened one myself." },
    { t: "Materials in the middle. Salvage on the right, and that one is for what is already too broken to swing." },
    { t: "Prices do not move. Not for you, not for the owner, not for me. That is the whole trick of the place." },
    { t: "Click me when you want the board. Step away and I will go back to counting the grass." }
  ],
  crate: [
    { g: "point", t: "Sealed means sealed. What is inside is compressed stone and thread — mostly thread. The seal is what you are paying for." },
    { t: "Frayed opens small three times for every one time it opens well. Flawless costs forty times as much, and I have never had a complaint about it." },
    { t: "Buy the one your purse can survive losing. That is the only advice I give away." }
  ],
  sell: [
    { g: "present", t: "Weapons and armour come to me whole. I break them down, and the thread goes into the crates — you are selling into the pile you buy from." },
    { t: "Half the guide price, and it does not move on a Monday. Take it, or keep the thing and swing it until it bends." }
  ],
  salv: [
    { g: "bow", t: "Salvage is not selling. Selling is for what you can spare. Salvage is for what is already bent." },
    { t: "Nothing to break down means nothing to pay. Come back with a bent sword and I will find you some coin for it." }
  ]
};
var stTalk_ = {};
function stTalkScript(name) { return ST_TALK[name] || ST_TALK.hub; }
function stTalkDone(id) { var t = stTalk_[id]; return !!(t && t.done); }
function stTalkLine(id) {
  var t = stTalk_[id];
  if (!t) return false;
  var lines = stTalkScript(t.s), line = lines[t.i];
  if (!line || typeof line.t !== "string" || !line.t) { t.done = true; return false; }
  if (line.g) stNpcGesture(line.g);
  var hold = line.h || ST_TALK_MS;
  stDialogue(id, line.t, t.i === lines.length - 1 ? ST_TALK_KEEP : hold + 900);
  t.at = stNow() + hold;
  return true;
}
/*  PACING: the full script the first time in a session, one line after that, and never while
    the board is open — the board owns the bottom of the screen. */
function stTalkStart(id, name) {
  var key = ST_TALK[name] ? name : "hub";
  if (key === "hub" && stN.heard[id]) {
    /*  Already met: a wave and one line, and the click still works. */
    var short = stTalkScript("hub")[0];
    stTalk_[id] = { s: "hub", i: 0, at: 0, done: true };
    if (short && short.g) stNpcGesture(short.g);
    stDialogue(id, short.t, ST_TALK_KEEP);
    return true;
  }
  if (key === "hub") { stN.heard[id] = true; stGuideTo(id, 1); }
  stTalk_[id] = { s: key, i: 0, at: 0, done: false };
  return stTalkLine(id);
}
function stTalkAdvance(id) {
  var t = stTalk_[id];
  if (!t) return stTalkStart(id, "hub");
  if (t.done) return false;
  t.i++;
  if (!stTalkLine(id)) {
    t.done = true;
    stGuideTo(id, 2);              // he has said his piece; the next click is the door
    return false;
  }
  return true;
}
function stTalkStop(id) {
  if (!stTalk_[id]) return false;
  delete stTalk_[id];
  stDialogueClear(id);
  return true;
}
function stDialogueClear(id) {
  delete stDlgHide[id];
  stOption(id, "dialogue", null);
}
function stDialogueExpire(t) {
  for (var id in stDlgHide) {
    if (!stDlgHide.hasOwnProperty(id)) continue;
    if (t >= stDlgHide[id]) stDialogueClear(id);
  }
}
function stNpcTalk(id, fromBody) {
  stLoad(id);
  if (fromBody) {
    var d = stNpcDist(id);
    if (d > ST_N.maxRemote) {
      stSay(id, "Nothing happens: the body reports " + Math.round(d) + " blocks away. /steward where");
      return;
    }
    stNpcHeal();
  }
  stNpcGesture(ST_GESTURE_FOR.hub);
  stOpen(id, ST_CATS.hub);
}
/*  ONE CLICK, ONE BEAT. While he is talking a click moves the conversation on — that
    is what makes it a conversation and not a banner. When he has finished, the same
    click opens the counter, which is the only way in now that there is no key.    */
function stNpcHit(id, target) {
  /*  A CLICK ON HIM IS A CLICK ON HIM, NOT ON A REMEMBERED ID.
      Vanilla's own shopkeeper, module-31979 (bloxd client, chunk 9):
          if (!target || "Mesh" !== api.getEntityType(target)) return;
          "Upgrades" === api.getEntityName(target) ? api.openShop(id, false, "Upgrades") : ...
      Note what vanilla does NOT do: it never compares the clicked entity against a stored
      entity id. It checks the *name on the body*, because entity ids do not survive a
      respawn, an entity unload, or code being pasted over live code. Our gate compared
      target to stN.id, so the instant that id went stale every click on the Steward was
      dropped on the floor — no message, no footer, nothing. That is what a dead NPC looks
      like, and no amount of art fixes it. Adopt the id from the click instead. */
  if (target == null) return false;
  if (target !== stN.id) {
    var tn = stTry(function () { return api.getEntityType(target); }, "etype");
    if (tn === "Player") return false;              /* a player called Steward is not him */
    var nm = stTry(function () { return api.getEntityName(target); }, "ename");
    if (nm !== ST_N.name) return false;
    if (stN.id != null) stWarn("steward: id moved, re-adopted from click");
    stN.id = target;
    stNpcHeal();
  }
  var stamp = stNow();
  if (ST.last["talk" + id] && stamp - ST.last["talk" + id] < ST_CLICK_MS) return true;
  ST.last["talk" + id] = stamp;
  var d = stNpcDist(id);
  if (d > ST_N.maxRemote) {
    stSay(id, "Nothing happens: the body reports " + Math.round(d) + " blocks away. /steward where");
    return true;
  }
  stLoad(id);
  stNpcHeal();
  if (!stN.promptOk && ST_N.promptOn) stNpcRead();
  if (!stTalk_[id]) { stTalkStart(id, "hub"); return true; }
  if (!stTalkDone(id)) { stTalkAdvance(id); return true; }
  stNpcTalk(id, true);
  return true;
}
onPlayerAltAction = function (id, x, y, z, block, target) {
  stCount("alt", String(target));
  stNpcHit(id, target);
};
onPlayerClick = function (id, alt, x, y, z, block, target) {
  stCount("click", String(target));
  if (target != null) stNpcHit(id, target);
};
/*  A CUSTOM BUTTON PRESS IS THE PROOF THAT THE CLIENT CAN STILL SEE THE MOUSE.
    Nothing in this build uses custom buttons, so a press arriving here means the client's
    input layer is alive while the shop's own cards are not — which points at the shop panel,
    not at the world. It also gives us a button to press when every other button is dead. */
onPlayerPressedButton = function (id, buttonId) {
  stCount("btn", String(buttonId));
  /*  and no log line per custom button, for the same reason. */
};
onPlayerDamagingMob = function (id, mob) {
  if (stN.id != null && mob === stN.id) {
    stSay(id, "Put the needle down. He is the one who pays for it.");
    return "preventDamage";
  }
};
function stNpcPlace(id) {
  var p = stTry(function () { return api.getPosition(id); }, "pos");
  if (!p || typeof p[0] !== "number") { stSay(id, "Cannot read your position, so I will not guess where to stand him."); return false; }
  if (stN.id != null) tryDo("despawn", function () { api.despawnMob(stN.id); });
  stN.id = null;
  stN.at = { x: Math.floor(p[0]), y: Math.floor(p[1]), z: Math.floor(p[2]), yaw: 0 };
  stN.tries = 0;
  stNpcSave();
  if (!stNpcEnsure()) { stSay(id, "Coordinates saved, but the mob spawn was refused here — try  /steward place  on open ground."); return false; }
  stSay(id, "The Steward stands here now, saved to this world at " + stN.at.x + " " + stN.at.y + " " + stN.at.z + ". Walk up to him.");
  return true;
}
function stNpcRemove() {
  if (stN.id != null) tryDo("despawn", function () { api.despawnMob(stN.id); });
  stN.id = null;
  stN.at = null;
  stTry(function () { if (typeof api.setLobbyDbValue === "function") api.setLobbyDbValue(ST_N.key, ""); return true; }, "npcclear");
}
function stNpcVariation(v) {
  var list = ["default", "emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"];
  if (list.indexOf(v) < 0) return false;
  var keep = stN.at;
  ST_N.variation = v;
  /*  A variation only exists on the plain NPC mob — the named characters have one skin
      each and reject the option — so choosing a skin means choosing that body too. */
  ST_N.mob = "NPC";
  if (stN.id != null) tryDo("despawn", function () { api.despawnMob(stN.id); });
  stN.id = null;
  stN.at = keep;
  stNpcSave();
  stNpcEnsure();
  return true;
}
playerCommand = function (id, raw) {
  var text = String(raw || "").replace(/^\//, "").trim();
  var a = text.split(/\s+/);
  if (a[0] !== "steward") return;
  var sub = (a[1] || "").toLowerCase();
  if (sub === "theme") {
    var on = (a[2] || "").toLowerCase() !== "off";
    ST.theme = on;
    if (on) stOption(id, "inventoryColourOverride", "#1b2129");
    else stOptionDefault(id, "inventoryColourOverride");
    stSay(id, "Hotbar and inventory panels " + (on ? "matched to the Steward's palette." : "back to the stock colours."));
    return true;
  }
  /*  AN ENTRY POINT THAT DOES NOT DEPEND ON A CLICK — /steward open [crate|sell|salv|hub]
    runs the same path the cards do, and /steward coins prints what the gate compares. */
  if (sub === "open" || sub === "hub" || sub === "counter" || sub === "crate" || sub === "sell" || sub === "salv") {
    var want = sub === "open" || sub === "counter" ? (a[2] || "hub").toLowerCase() : sub;
    var dest = want.charAt(0) === "h" ? ST_CATS.hub
             : want.charAt(0) === "c" ? ST_CATS.crate
             : want.charAt(0) === "s" && want.charAt(1) === "e" ? ST_CATS.sell
             : ST_CATS.salv;
    if (stOpen(id, dest) === false) return true;      /* stOpen has already said where he is */
    stSay(id, "Opened the " + want + " counter by hand. If the cards take a click, use them instead.");
    return true;
  }
  if (sub === "coins" || sub === "wallet" || sub === "why") {
    var bal = stCoins(id);
    stSay(id, "Wallet: " + (bal === null ? "NOT DEFINED for this player" : bal + " coins") +
              ". Every card is priced in " + ST_CUR + " at 0 and above; the client needs that " +
              "currency to exist before a press counts. /steward grant 50000 to fill it.");
    return true;
  }
  if (sub === "claim" || sub === "owner") {
    if (sub === "owner") {
      stSay(id, "Coin grants are held by " + (stOwnerGet() || stDbId(id) + " (unclaimed, you)") + ".");
      return true;
    }
    ST.owner = stDbId(id);
    stTry(function () { api.setLobbyDbValue(ST_OWN_KEY, stDbId(id)); return true; }, "ownset");
    stSay(id, "You hold the coin grants in this world now.");
    return true;
  }
  if (sub === "reset" || sub === "revert" || sub === "defaults") {
    stRevert(id);
    return true;
  }
  if (sub === "stamp" || sub === "version") {
    stSay(id, "Steward build " + ST_BUILD + ". If you expected newer behaviour than this, " +
              "the world is still running an older paste.");
    return true;
  }
  if (sub === "grant") {
    if (!stOwnerIs(id)) {
      stSay(id, "Coins are locked to " + (stOwnerGet() || "another player") +
               " in this world. If that is stale, type  /steward claim  to take it back.");
      return true;
    }
    var n = Math.floor(Number(a[2]));
    if (!isFinite(n) || n <= 0) { stSay(id, "Usage: /steward grant <coins>"); return true; }
    var err = stMove(id, n);
    stSay(id, err ? err : "Granted " + n + " coins. The counter is live again.");
    return true;
  }
  if (sub === "proximity") {
    ST_N.proximity = (a[2] || "").toLowerCase() !== "off";
    if (!ST_N.proximity) for (var k in stTalk_) if (stTalk_.hasOwnProperty(k)) stTalkStop(k);
    stSay(id, ST_N.proximity
      ? "Walk inside " + ST_N.near + " blocks and he waves and talks. The board opens on a click, never on range."
      : "He will stay quiet until you click him.  /steward proximity on  brings the greeting back.");
    return true;
  }
  if (sub === "body") {
    stSay(id, "gesture " + (stN.gestureOk === false ? "REFUSED by this build" : ST_N.gesture) +
      " · range " + ST_N.near + " blocks · dialogue off" +
      " · AI " + (stN.ai || "unknown") +
      " · post " + (stN.at ? stN.at.x + " " + stN.at.y + " " + stN.at.z : "unset") +
      " · body " + (stN.pos ? Math.floor(stN.pos[0]) + " " + Math.floor(stN.pos[1]) + " " + Math.floor(stN.pos[2]) : "unreadable") +
      " · nearest " + (stN.who == null ? "nobody" : Math.round(stN.whoD) + " blocks") +
      " · mob " + ST_N.mob + (ST_N.mob === "NPC" ? " (" + ST_N.variation + ")" : "") +
      " · e box " + (ST_N.promptOn ? (stN.promptOk ? "\"" + ST_N.prompt + "\"" : "refused") : "off") +
      " · plate " + (stN.tagOn ? ST_PLATE_NAMES[ST_PLATE] : "engine default") +
      " · talking " + (stTalk_[id] ? (stTalkScript(stTalk_[id].s) ? stTalk_[id].s + " " + (stTalk_[id].i + 1) + "/" + stTalkScript(stTalk_[id].s).length + (stTalkDone(id) ? " (done)" : "") : "?") : "quiet") +
      " · proximity " + (ST_N.proximity ? "on" : "off"));
    return true;
  }
  if (sub === "place") { stNpcPlace(id); return true; }
  if (sub === "remove") { stNpcRemove(); stSay(id, "He is gone, and the world no longer remembers where he stood."); return true; }
  if (sub === "where") {
    if (!stN.at) { stSay(id, "Not placed in this world yet. /steward place"); return true; }
    var live = stN.id == null ? null : stTry(function () { return api.getPosition(stN.id); }, "mobpos");
    var d = stNpcDist(id);
    stSay(id, "Record " + stN.at.x + " " + stN.at.y + " " + stN.at.z +
      " · body " + (live && typeof live[0] === "number"
        ? Math.floor(live[0]) + " " + Math.floor(live[1]) + " " + Math.floor(live[2])
        : "position not readable") +
      " · mob " + (stN.id == null ? "not loaded" : stN.id) +
      " · " + ST_N.variation +
      " · " + (d < 0 ? "distance unreadable" : Math.round(d) + " blocks from you"));
    return true;
  }
  if (sub === "here") { stNpcPlace(id); return true; }
  if (sub === "skin") {
    if (stNpcVariation((a[2] || "").toLowerCase())) { stSay(id, "Variation set to " + ST_N.variation + ". Place him again."); }
    else stSay(id, "Pick one of: default emma leo isabel sanjay imara enoch sara carmen chef");
    return true;
  }
  if (sub === "gesture") {
    var g = (a[2] || "").toLowerCase();
    if (g === "play" || g === "test" || g === "") {
      stSay(id, stNpcGesture(a[3] || ST_N.gesture) ? "Playing it." : "He refused the animation — see /steward body.");
      return true;
    }
    if (g !== "none" && !GEST[g]) { stSay(id, "Pick one of: wave present bow point none"); return true; }
    ST_N.gesture = g;
    stSay(id, "Gesture set to " + g + ". That is what he does when the board opens.");
    return true;
  }
  if (sub === "prompt" || sub === "e") {
    /*  The E box is on by default and the label is the action. `/steward prompt off`
        takes it away for anyone who wants the range to be the only affordance.     */
    var w = a.slice(2).join(" ");
    if (!w) { stSay(id, "The E box reads \"" + ST_N.prompt + "\" right now.  /steward prompt <words>  changes it,  /steward prompt off  removes it."); return true; }
    ST_N.promptOn = w.toLowerCase() !== "off";
    if (ST_N.promptOn) ST_N.prompt = w.slice(0, 24);
    if (stN.id != null) {
      if (ST_N.promptOn) stNpcRead();
      else stTry(function () { api.setTargetedPlayerSettingForEveryone(stN.id, "interactionPrompt", "", true); return true; }, "promptoff");
    }
    stSay(id, ST_N.promptOn ? "The E box now reads \"" + ST_N.prompt + "\"." : "No E box. Walking up still starts him talking; click him for the counter.");
    return true;
  }
  if (sub === "clean") {
    /*  Ghost bodies. Two pastes in one session each spawn their own Steward, and a
        world that was pasted over with him placed twice leaves one standing there
        forever. This finds every body with his name that is not the one we drive. */
    var p = stTry(function () { return api.getPosition(id); }, "pos");
    var found = 0;
    if (p && typeof p[0] === "number") {
      var box = 32;
      var ids = stTry(function () {
        return api.getEntitiesInRect([p[0] - box, p[1] - 16, p[2] - box], [p[0] + box, p[1] + 16, p[2] + box]);
      }, "scan");
      if (ids && typeof ids.length === "number") {
        for (var gi = 0; gi < ids.length; gi++) {
          if (ids[gi] === stN.id) continue;
          var gn = stTry(function (e) { return function () { return api.getEntityName(e); }; }(ids[gi]), "name");
          if (gn === ST_N.name) { stTry(function (e) { return function () { api.despawnMob(e); }; }(ids[gi]), "despawn"); found++; }
        }
      }
    }
    stSay(id, found ? "Removed " + found + " duplicate Steward" + (found > 1 ? "s" : "") + "." :
                      "No duplicates within 32 blocks. If one is further away, stand nearer and run it again.");
    return true;
  }
  if (sub === "guide") {
    var g2 = (a[2] || "").toLowerCase();
    if (g2 === "off") { stGuideDone(id); stSay(id, "Guide line off."); return true; }
    ST.who[id].guideDone = 0; ST.who[id].guide = 0; stSave(id); stGuideDraw(id);
    stSay(id, "Guide line back to step 1.");
    return true;
  }
  if (sub === "safe") {
    ST_SAFE = (a[2] || "").toLowerCase() !== "off";
    if (ST_SAFE) {
      delete ST.pend[id];
      for (var sk in stTalk_) if (stTalk_.hasOwnProperty(sk)) stTalkStop(sk);
    }
    stSay(id, ST_SAFE
      ? "SAFE MODE ON. No animation, no re-open pump, no plate or prompt refresh. The counters "
        + "are static cards. Try to click one now: if it answers, tell me and I will slow the "
        + "animation down instead of stopping it.  /steward diag  then  /steward safe off."
      : "Safe mode off. Animation, pump and plate refresh are back.");
    return true;
  }
  if (sub === "diag" || sub === "diagnose" || sub === "clicks") {
    /*  THE EVIDENCE CHANNEL. Four numbers, and the last thing seen on each route. */
    stSay(id, "CLICKS RECEIVED — menu toggles " + ST_C.toggle
      + " · card presses " + ST_C.press
      + " · world clicks " + ST_C.click
      + " · alt-actions " + ST_C.alt
      + " · custom buttons " + ST_C.btn);
    stSay(id, "LAST — press: " + (ST_C.lastPress || "none")
      + " · click target: " + (ST_C.lastClick || "none")
      + " · safe mode: " + (ST_SAFE ? "ON" : "off"));
    /*  HOW TO READ IT. This is the whole point of the command. */
    stSay(id, ST_C.press
      ? "Card presses ARE reaching the world, so the world code is receiving clicks. If the "
        + "counter still looks dead, the handler above is answering where you cannot see it — "
        + "say which card."
      : "No card press has EVER reached the world. The click is being stopped before it gets "
        + "here, which is a client-side problem: /steward safe on, then try again.");
    return true;
  }
  if (sub === "tag" || sub === "nameplate" || sub === "plate") {
    var arg = (a[2] || "").toLowerCase();
    if (/^[0-4]$/.test(arg)) ST_PLATE = parseInt(arg, 10);
    var ok = stNpcTagWrite(true);
    stSay(id, ok
      ? "His plate: " + ST_PLATE_NAMES[ST_PLATE] + "  \u2014  " + ST_N.name + "  /  " + ST_N.job
        + "   ·   layouts:  /steward plate 0|1|2|3|4"
      : "This lobby refused the plate, so the engine's own tag is what you see. "
        + "That is the plain name, and it is still set.");
    return true;
  }
  if (sub === "name" || sub === "colour" || sub === "color" || sub === "gradient") {
    var want = (a[2] || "").toLowerCase();
    if (!want) {
      stSay(id, "Name colours: " + ST_NAME_KEYS.join(" · ") + ".  Current: " + ST_NAME
        + ".   /steward name jade");
      return true;
    }
    if (ST_NAME_KEYS.indexOf(want) < 0) {
      stSay(id, "No such colour. One of: " + ST_NAME_KEYS.join(" · "));
      return true;
    }
    ST_NAME = want;
    stNpcTagWrite(true);
    stSay(id, "His name is now a " + want + " gradient \u2014 one colour per letter, because a "
      + "tag can hold one colour per element and no ramp. The box is untouched.");
    return true;
  }
  if (sub === "look" || sub === "mob") {
    /*  The body is a mob, and the catalogue of humanoids you can spawn is short. This
        prints it rather than making anyone guess.                                    */
    var list = ["Armour Collector", "Furnace Knight", "Lil Knight", "Bobino Musculino",
                "Capitano Explovissimo", "Lord Vulcan", "Glass Bro", "Desert Fennec",
                "NPC"];
    if (!a[2]) {
      stSay(id, "Body: " + ST_N.mob + ". Change it with  /steward look <name> . The ones that spawn: " + list.join(" · "));
      if (ST_N.mob === "NPC") stSay(id, "Skins for the plain NPC: " + ["default", "emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"].join(" · ") + " — set with  /steward skin <name> .");
      return true;
    }
    // re-join the words so  /steward look armour collector  works too
    var wanted = a.slice(2).join(" ");
    var hit = null, i;
    for (i = 0; i < list.length; i++) if (list[i].toLowerCase() === wanted.toLowerCase()) hit = list[i];
    if (!hit) { stSay(id, "No such body. One of: " + list.join(" · ")); return true; }
    var keep = stN.at;
    ST_N.mob = hit;
    if (stN.id != null) tryDo("despawn", function () { api.despawnMob(stN.id); });
    stN.id = null;
    stN.at = keep;
    stNpcSave();
    stNpcEnsure();
    stSay(id, stN.id == null
      ? "Tried " + hit + "; the lobby refused it, so he may be missing.  /steward look NPC  gets him back."
      : "Body is now " + hit + ". He was respawned where he stood.");
    return true;
  }
  if (sub === "talk") {
    stTalkStart(id, (a[2] || "hub").toLowerCase());
    stSay(id, "Talking. Click him to move it on; the last line opens the counter.");
    return true;
  }
  stNpcTalk(id, false);
  return true;
};
onPlayerLeave = function (id) {
  delete stN.heard[id];
  delete stGuide[id];
  delete stOpen_[id];
  delete stOurs_[id];
  delete stWarm_[id];
  delete stVis_[id];
  delete stMidHide[id];
  delete stDlgHide[id];
  delete stTalk_[id];
};
onPlayerChat = function (id, text) {
  var t = String(text || "");
  if (!/^\s*steward\s*$/i.test(t)) return;
  /*  SAYING HIS NAME IS A DOOR ONLY AT THE COUNTER. It used to open the board from anywhere in
      the world, which is one more place the shop appeared that has nothing to do with him. */
  if (!stAtCounter(id)) {
    stSay(id, "He is " + Math.round(stNpcDist(id)) + " blocks away, at the stall. Type /steward where if you cannot find him.");
    return;
  }
  stNpcTalk(id, false);
};
var stTickBase = (typeof tick === "function") ? tick : null;
tick = function () {
  if (stTickBase) stTry(function () { stTickBase(); return true; }, "tick");
  var t = stNow();
  if (!stN.lookAt || t - stN.lookAt >= 250) {
    stN.lookAt = t;
    var ids = stTry(function () { return api.getPlayerIds(); }, "ids");
    if (ids && typeof ids.length === "number") {
      for (var i = 0; i < ids.length; i++) stNpcProximity(ids[i], t);
    }
  }
  if (!stN.thinkAt || t - stN.thinkAt >= 250) {
    stN.thinkAt = t;
    stNpcThink(t);
    stDialogueExpire(t);
    stMidExpire(t);
  }
  if (stN.last && t - stN.last < 1000) return;
  stN.last = t;
  stNpcEnsure();
  if (!ST_SAFE && stN.id != null && (!stN.tagAt || t - stN.tagAt >= 30000)) {
    /*  Both, every 30s: a client that loses an entity setting on a rejoin keeps the
        plate and the E box instead of silently going bare.                        */
    stN.tagAt = t;
    stNpcNameTag();
    if (ST_N.promptOn) stNpcRead();
  }
  /*  the pending-open pump: a shop switch is a message, so it can arrive before the items do */
  if (!ST_SAFE) for (var pid in ST.pend) {
    if (!ST.pend.hasOwnProperty(pid)) continue;
    var pnd = ST.pend[pid];
    if (!pnd.n) { delete ST.pend[pid]; continue; }
    pnd.n--;
    if (!pnd.n) { delete ST.pend[pid]; continue; }
    stTry(function () { return api.openShop(pid, false, pnd.cat, false); }, "reopen");
  }
};
null;

