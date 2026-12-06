/* Hollowreach Forge · native Bloxd shop UI lab
   Paste into an EMPTY TEST WORLD only. Does not touch Campaign 28 or player inventory.
   All transformations/resources are an interface simulation; only per-player lab state is saved.
*/
(function () {
  var BUILD = "hollowreach_forge_native_lab_02";
  var DB = "hollowreach_forge_native_lab_state_v2";
  var GEAR = [
    { key: "chest", title: "MOTHWING CHESTPLATE", image: "fa-solid fa-shield-halved", colour: "#b79554", tier: 2,
      attrs: [{ name: "Lined", q: "Even" }, { name: "Vented", q: "Even" }], desc: "Chapter I · woven armour" },
    { key: "boots", title: "MOTHWING BOOTS", image: "fa-solid fa-boot", colour: "#8e9daa", tier: 1,
      attrs: [{ name: "Lightened", q: "Frayed" }], desc: "Chapter I · woven armour" },
    { key: "needle", title: "NEEDLE", image: "fa-solid fa-scissors", colour: "#b8d6ce", tier: 0,
      attrs: [], desc: "Unwoven weapon · first stitch pending" }
  ];
  var ATTRS = ["Lined", "Vented", "Lightened", "Reinforced", "Grained", "Biased"];
  var Q = ["Frayed", "Even", "Fine", "Flawless"];
  var CATS = { gear: "hr_forge_lab_gear", weave: "hr_forge_lab_weave", attrs: "hr_forge_lab_attrs", cat: "hr_forge_lab_catalysts" };
  var TITLES = { gear: "YOUR GEAR", weave: "THE WEAVE", attrs: "ATTRIBUTES", cat: "STITCH CATALYSTS" };
  var live = {};
  var warned = false;

  function log(s) { if (warned) return; warned = true; try { api.log("Forge UI lab: " + s); } catch (e) {} }
  function call(fn, label, fallback) { try { return fn(); } catch (e) { log(label + " · " + (e && e.message || e)); return fallback; } }
  function fresh() {
    return { selected: "chest", tether: 164, veil: 74, fs: 1, ls: 1, stageFS: false, stageLS: false,
      items: JSON.parse(JSON.stringify(GEAR)), demoOnly: true };
  }
  function load(id) {
    if (live[id]) return live[id];
    var s = null, raw = call(function () { return api.getPlayerDbValue(id, DB); }, "load", null);
    if (typeof raw === "string" && raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!s || !s.items || !Array.isArray(s.items)) s = fresh();
    if (!s.selected || !s.items.some(function (x) { return x.key === s.selected; })) s.selected = "chest";
    s.stageFS = !!s.stageFS; s.stageLS = !!s.stageLS;
    live[id] = s; return s;
  }
  function save(id) { try { api.setPlayerDbValue(id, DB, JSON.stringify(live[id])); } catch (e) { log("save · " + (e && e.message || e)); } }
  function entry(s) { for (var i = 0; i < s.items.length; i++) if (s.items[i].key === s.selected) return s.items[i]; return s.items[0]; }
  function capIndex(t) { return t <= 0 ? -1 : Math.min(t - 1, 2); }
  function cap(t) { return t <= 0 ? "Unwoven" : Q[capIndex(t)]; }
  function countSlots(it) { return it.attrs.length + "/" + it.tier; }
  function header(s, section) {
    var it = entry(s), stage = (s.stageFS ? " · FS STAGED" : "") + (s.stageLS ? " · LS STAGED" : "");
    return "FORGE TEST · " + TITLES[section] + " · " + it.title + " · T" + it.tier + " / " + cap(it.tier).toUpperCase() + " · " + countSlots(it) + " SLOTS" + stage;
  }
  function configure(id, section, description) {
    var r = api.configureShopCategoryForPlayer(id, CATS[section], {
      customTitle: "HOLLOWREACH FORGE · " + TITLES[section],
      description: description,
      sortPriority: section === "gear" ? 100 : section === "weave" ? 90 : section === "attrs" ? 80 : 70
    });
    if (r === false) throw Error("category refused: " + section);
  }
  function put(id, section, key, icon, title, desc, action, opts) {
    opts = opts || {};
    var item = {
      image: icon,
      imageColour: opts.colour,
      amount: opts.amount,
      cost: 0,
      currency: "coins",
      canBuy: opts.canBuy !== false,
      isSelected: !!opts.selected,
      customTitle: title,
      description: desc,
      buyButtonText: action,
      userInput: opts.userInput,
      sortPriority: opts.priority || 0,
      badge: opts.badge
    };
    Object.keys(item).forEach(function (k) { if (item[k] === undefined) delete item[k]; });
    var r = api.createShopItemForPlayer(id, CATS[section], key, item);
    if (r === false) log("item refused: " + section + "/" + key);
  }
  function renderGear(id, s) {
    var it;
    configure(id, "gear", header(s, "gear") + " · DEMO GEAR · NOT INVENTORY");
    for (var i = 0; i < s.items.length; i++) {
      it = s.items[i];
      put(id, "gear", "gear|" + it.key, it.image, it.title,
        "T" + it.tier + " · " + cap(it.tier).toUpperCase() + " CAP · " + it.attrs.length + "/" + it.tier + " SLOTS USED.",
        it.key === s.selected ? "CURRENT ITEM" : "SELECT ITEM", { colour: it.colour, selected: it.key === s.selected, priority: 100 - i, badge: { text: it.key === s.selected ? "ACTIVE" : "T" + it.tier, type: it.key === s.selected ? "lucky" : "new" } });
    }
  }
  function renderWeave(id, s) {
    var it = entry(s), t = it.tier;
    configure(id, "weave", header(s, "weave") + " · RECIPE DRAFT · DEMO ONLY");
    put(id, "weave", "weave|t1", "fa-solid fa-cube", "FIRST WEAVE · T0 → T1",
      "Recipe not approved. No shard cost has been invented.", "RECIPE PENDING", { canBuy: false, selected: t === 0, priority: 30 });
    put(id, "weave", "weave|t2", "fa-solid fa-sparkle", "WEAVE · T1 → T2",
      "DRAFT · 60 Tether Shards proposed. Held in demo: " + s.tether + ".",
      t === 1 && s.tether >= 60 ? "WEAVE TO T2" : t > 1 ? "ALREADY WOVEN" : "WAIT FOR T1",
      { canBuy: t === 1 && s.tether >= 60, colour: "#6bbdb1", selected: t === 1, priority: 20, badge: { text: "PROPOSAL", type: "new" } });
    put(id, "weave", "weave|t3", "fa-solid fa-gem", "WEAVE · T2 → T3",
      "DRAFT · 120 Tether + 60 Veil proposed. Demo held: " + s.tether + "/" + s.veil + ".",
      t === 2 ? "WEAVE TO T3" : t === 3 ? "LAUNCH CAP" : "WAIT FOR T2",
      { canBuy: t === 2 && s.tether >= 120 && s.veil >= 60, colour: "#b69adb", selected: t === 2, priority: 10, badge: { text: "PROPOSAL", type: "new" } });
    put(id, "weave", "weave|cap", "fa-solid fa-trophy", "T3 · TWO-CHAPTER LAUNCH CAP",
      "No T4 weave is offered. The current launch ceiling is T3.", t === 3 ? "CURRENT CAP" : "T3 CAP",
      { canBuy: false, selected: t === 3, colour: "#d4af60", priority: 0 });
  }
  function renderAttrs(id, s) {
    var it = entry(s), t = it.tier, base = capIndex(t), max = base + (s.stageLS ? 1 : 0);
    configure(id, "attrs", header(s, "attrs") + " · EFFECT VALUES DRAFT");
    for (var i = 0; i < ATTRS.length; i++) {
      var name = ATTRS[i], duplicate = it.attrs.some(function (a) { return a.name === name; });
      var full = t > 0 && it.attrs.length >= t, blocked = t === 0 || duplicate || (full && !s.stageFS);
      var options = [];
      if (t > 0) for (var qi = 0; qi < Q.length; qi++) if (qi <= max) options.push(Q[qi]);
      put(id, "attrs", "attr|" + name, ({ Lined: "fa-solid fa-shield", Vented: "fa-solid fa-sparkle", Lightened: "fa-solid fa-feather-pointed", Reinforced: "fa-solid fa-shield-halved", Grained: "fa-solid fa-layer-group", Biased: "fa-solid fa-arrows-left-right" })[name], name.toUpperCase(),
        t === 0 ? "Weave this item before binding an attribute." : duplicate ? "Already bound · duplicates locked." :
          (full ? "Bonus slot · First Stitch required. " : "Next natural slot. ") + "Effect values are draft.",
        blocked ? (duplicate ? "ALREADY BOUND" : t === 0 ? "UNWOVEN" : "NEED FIRST STITCH") : "APPLY ATTRIBUTE",
        { canBuy: !blocked, colour: "#bca46c", priority: 100 - i,
          userInput: t > 0 ? { type: "dropdown", dropdownOptions: options, initialValue: options[Math.min(Math.max(base, 0), options.length - 1)] || "Frayed", autoSubmit: false } : undefined });
    }
  }
  function renderCatalysts(id, s) {
    var it = entry(s), full = it.tier > 0 && it.attrs.length >= it.tier;
    configure(id, "cat", header(s, "cat") + " · BONUS SLOT / QUALITY STEP");
    put(id, "cat", "catalyst|fs", "fa-solid fa-scissors", "FIRST STITCH · ×" + s.fs,
      "Adds one extra slot · once per item. " + (full ? "Ready." : "Fill natural slots first."),
      s.stageFS ? "UNSTAGE FIRST STITCH" : "STAGE FIRST STITCH",
      { canBuy: s.fs > 0 && (full || s.stageFS), colour: "#74c696", selected: s.stageFS, priority: 20, badge: { text: s.stageFS ? "STAGED" : "ONCE", type: s.stageFS ? "lucky" : "new" } });
    put(id, "cat", "catalyst|ls", "fa-solid fa-star", "LAST STITCH · ×" + s.ls,
      "One use raises one application by one quality step · maximum Flawless.",
      s.stageLS ? "UNSTAGE LAST STITCH" : "STAGE LAST STITCH",
      { canBuy: s.ls > 0 && it.tier > 0, colour: "#d59568", selected: s.stageLS, priority: 10, badge: { text: s.stageLS ? "STAGED" : "ONCE", type: s.stageLS ? "lucky" : "new" } });
    put(id, "cat", "catalyst|rules", "fa-solid fa-circle-info", "THE TWO STITCHES",
      "First Stitch: +1 slot once. Last Stitch: +1 quality step once, max Flawless. Normal caps by tier: Frayed / Even / Fine.",
      "RULES · PREVIEW", { canBuy: false, priority: 0 });
  }
  function renderAll(id) {
    var s = load(id);
    renderGear(id, s); renderWeave(id, s); renderAttrs(id, s); renderCatalysts(id, s);
    return s;
  }
  function note(id, text) {
    try { if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, text); } catch (e) { log("shop info · " + (e && e.message || e)); }
  }
  function open(id, section, text) {
    renderAll(id); note(id, text || "FORGE TEST · per-player demo state only · no inventory is changed.");
    try { api.openShop(id, false, CATS[section], true); } catch (e) { log("open · " + (e && e.message || e)); }
  }
  function change(id, cat, key, input) {
    var s = load(id), it = entry(s), parts = String(key || "").split("|"), a, q, qi, base, full, duplicate;
    if (parts[0] === "gear") {
      a = s.items.filter(function (x) { return x.key === parts[1]; })[0];
      if (!a) return "That sample item is no longer available.";
      s.selected = a.key; s.stageFS = false; s.stageLS = false;
      return a.title + " selected · T" + a.tier + ".";
    }
    if (parts[0] === "weave") {
      if (parts[1] === "t1") return "T0 → T1 recipe is deliberately unset; no value guessed.";
      if (parts[1] === "t2") {
        if (it.tier !== 1) return "Select a T1 item to use this proposal.";
        if (s.tether < 60) return "Need 60 Tether Shards; held: " + s.tether + ".";
        s.tether -= 60; it.tier = 2; s.stageFS = false; s.stageLS = false;
        return "Demo simulation · T1 → T2 · 60 Tether Shards used. No gear changed.";
      }
      if (parts[1] === "t3") {
        if (it.tier !== 2) return "Select a T2 item to use this proposal.";
        if (s.tether < 120 || s.veil < 60) return "Need 120 Tether + 60 Veil Hearts.";
        s.tether -= 120; s.veil -= 60; it.tier = 3; s.stageFS = false; s.stageLS = false;
        return "Demo simulation · T2 → T3 · proposed shards used. No gear changed.";
      }
      return "T3 is the two-chapter launch cap.";
    }
    if (parts[0] === "catalyst" && parts[1] === "fs") {
      full = it.tier > 0 && it.attrs.length >= it.tier;
      if (!full && !s.stageFS) return "Fill natural slots before staging First Stitch.";
      if (s.fs <= 0 && !s.stageFS) return "No First Stitch remains in the demo pouch.";
      s.stageFS = !s.stageFS; return s.stageFS ? "First Stitch staged · one bonus slot." : "First Stitch unstaged.";
    }
    if (parts[0] === "catalyst" && parts[1] === "ls") {
      if (it.tier <= 0) return "Weave this item before staging Last Stitch.";
      if (s.ls <= 0 && !s.stageLS) return "No Last Stitch remains in the demo pouch.";
      s.stageLS = !s.stageLS; return s.stageLS ? "Last Stitch staged · one over-cap application." : "Last Stitch unstaged.";
    }
    if (parts[0] === "attr") {
      a = parts[1]; q = String(input || ""); qi = Q.indexOf(q); base = capIndex(it.tier);
      if (it.tier <= 0) return "Weave this item before adding attributes.";
      if (ATTRS.indexOf(a) < 0 || qi < 0 || qi > base + (s.stageLS ? 1 : 0)) return "That attribute/quality choice is not available.";
      duplicate = it.attrs.some(function (x) { return x.name === a; });
      full = it.attrs.length >= it.tier;
      if (duplicate) return "That attribute is already bound; duplicates are not allowed.";
      if (full && !s.stageFS) return "Stage First Stitch before using a bonus slot.";
      if (qi > base && !s.stageLS) return "Stage Last Stitch before exceeding the normal cap.";
      it.attrs.push({ name: a, q: q });
      if (full) { s.fs = Math.max(0, s.fs - 1); s.stageFS = false; }
      if (qi > base) { s.ls = Math.max(0, s.ls - 1); s.stageLS = false; }
      return a + " · " + q + " bound in the Demo simulation. Effect numbers are draft.";
    }
    return "This card has no action.";
  }

  onPlayerJoin = function (id) {
    try { load(id); renderAll(id); open(id, "gear", "FORGE TEST · demo gear only · select a sample piece."); }
    catch (e) { log("join · " + (e && e.message || e)); }
  };
  onPlayerBoughtShopItem = function (id, category, key, boughtItem, userInput) {
    if (!CATS.gear && !CATS.weave) return;
    var section = null;
    Object.keys(CATS).forEach(function (k) { if (CATS[k] === category) section = k; });
    if (!section) return;
    var s = load(id), text = change(id, section, key, userInput);
    save(id); renderAll(id); note(id, text + " · FORGE TEST ONLY.");
    try { api.openShop(id, false, category, true); } catch (e) { log("refresh · " + (e && e.message || e)); }
  };
  onPlayerLeave = function (id) { save(id); delete live[id]; };
})();
