/*  HOLLOWREACH — ST_REVEAL  v1   (paste-ready world code / drop-in module)
 *
 *  The crate opens inside the card that was bought, for the buyer only.
 *
 *  Mechanism, all of it per-player shop patching:
 *    api.updateShopItemForPlayer(pid, CAT, KEY, { image, imageColour })
 *  50 frames at 50 ms = 2.5 s.  The grant fires at frame GRANT_AT (40), not at
 *  frame 0, so a disconnect mid-animation cannot pay out for an animation that
 *  never finished.  No inventory item, no new surface, no new DOM class.
 *
 *  Frame art is ITEM KEYS, not PNGs: the client routes a plain item to
 *  ItemTwoDRepresentation and draws it flat, filling the tile.  Hollowreach's
 *  pack overrides 14 fish, so a "sprite" here is one of those fish keys, and
 *  brightness/colour comes from imageColour, which multiplies the texture.
 *  That is how 50 frames are built out of 6 sprites.
 *
 *  NOT YET RUN IN A BLOXD WORLD.  The two-tile proof in §8 of
 *  HOW_TO_DRAW_WITH_ITEMS.md is still the gate: if updateShopItemForPlayer does
 *  not repaint a live tile at 20 Hz, none of this works and we find out cheaply.
 *  `!st reveal` in this file IS that proof, wired to the real animation.
 *
 *  Public surface:
 *    stRevealStart(playerId, { sealed, pull, grant, tierLabel })  -> boolean
 *    stRevealCancel(playerId, why)                                -> boolean
 *    stRevealRunning(playerId)                                    -> boolean
 *    stRevealStats()                                              -> { runs, done, cancelled, granted }
 *
 *  Hooks it installs (wrap or replace freely — each is guarded, never clobbers
 *  an existing callback blindly; see TAKE_OVER below).
 */

var ST_REVEAL = (function () {
  'use strict';

  // ------------------------------------------------------------------ config
  var CAT        = 'st_reveal';      // category key it owns
  var KEY        = 'reveal_card';    // the single tile it animates
  var FRAME_MS   = 50;               // 20 fps
  var GRANT_AT   = 40;               // grant index (0-based frame that pays out)
  var LAST_FRAME = 49;
  var COOLDOWN_MS = 1500;            // after a clean finish, before it may start again
  var SEALED     = 'alpha_moon_strongfish';   // crate_grey art: the sealed crate
  var TITLE      = 'CRATE';          // title shown while the card animates

  // the card as it looks before and after: the sealed crate, flat, buyable
  var REVERT = { image: SEALED, tint: '#ffffff', title: TITLE, desc: 'SEALED' };

  // 50 frames.  image = item key (pack-overridden fish), tint = imageColour
  // multiplier, amount = the little stack number the client draws (0/1 hidden).
  var FRAMES = [
    { image: 'alpha_moon_strongfish', tint: '#8c8c8c' },
    { image: 'alpha_moon_strongfish', tint: '#898887' },
    { image: 'alpha_moon_strongfish', tint: '#a4a19e' },
    { image: 'alpha_moon_strongfish', tint: '#9e9a96' },
    { image: 'alpha_moon_strongfish', tint: '#bcb5af' },
    { image: 'alpha_moon_strongfish', tint: '#b4aca4' },
    { image: 'alpha_moon_strongfish', tint: '#d4c9bd' },
    { image: 'alpha_moon_strongfish', tint: '#c9bdb1' },
    { image: 'alpha_moon_strongfish', tint: '#ebdbca' },
    { image: 'alpha_moon_strongfish', tint: '#dfcdbc' },
    { image: 'murk_stingray', tint: '#736556' },
    { image: 'murk_stingray', tint: '#877562' },
    { image: 'murk_stingray', tint: '#9b846c' },
    { image: 'murk_stingray', tint: '#af9274' },
    { image: 'murk_stingray', tint: '#c3a07c' },
    { image: 'murk_stingray', tint: '#d7ae83' },
    { image: 'murk_stingray', tint: '#ebbb88' },
    { image: 'murk_stingray', tint: '#ffc78c' },
    { image: 'aether_minnow', tint: '#ffc78c' },
    { image: 'murk_stingray', tint: '#b88f65' },
    { image: 'aether_minnow', tint: '#ffc78c' },
    { image: 'murk_stingray', tint: '#b88f65' },
    { image: 'aether_minnow', tint: '#ffc78c' },
    { image: 'murk_stingray', tint: '#b88f65' },
    { image: 'aether_minnow', tint: '#ffc78c' },
    { image: 'murk_stingray', tint: '#b88f65' },
    { image: 'boned_sturgeon', tint: '#735c44' },
    { image: 'alpha_moon_strongfish', tint: '#e7b989' },
    { image: 'boned_sturgeon', tint: '#8a7156' },
    { image: 'alpha_moon_strongfish', tint: '#cfa67b' },
    { image: 'boned_sturgeon', tint: '#a2866a' },
    { image: 'alpha_moon_strongfish', tint: '#b8936d' },
    { image: 'boned_sturgeon', tint: '#b99c7f' },
    { image: 'alpha_moon_strongfish', tint: '#a0815f' },
    { image: 'boned_sturgeon', tint: '#d0b395' },
    { image: 'alpha_moon_strongfish', tint: '#896e52' },
    { image: 'boned_sturgeon', tint: '#e8cbad' },
    { image: 'alpha_moon_strongfish', tint: '#725b44' },
    { image: 'boned_sturgeon', tint: '#ffe3c6' },
    { image: 'boned_sturgeon', tint: '#ffc78c' },
    { image: 'boned_sturgeon', tint: '#ffffff', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffcf9d', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffe0c0', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffeedd', amount: 1 },
    { image: 'boned_sturgeon', tint: '#fff7ee', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffffff', amount: 1 },
    { image: 'boned_sturgeon', tint: '#f2f2f2', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffffff', amount: 1 },
    { image: 'boned_sturgeon', tint: '#f2f2f2', amount: 1 },
    { image: 'boned_sturgeon', tint: '#ffffff', amount: 1 }
  ];

  // ------------------------------------------------------------------ state
  var runs  = {};                    // pid -> { t, i, granted, opts }
  var stats = { runs: 0, done: 0, cancelled: 0, granted: 0 };
  var cool  = {};                    // pid -> earliest ms it may start again

  function now() { return Date.now(); }

  //  Only the fields the animation actually changes.  An earlier version also
  //  sent cost:0 and sortPriority:100 "for completeness", which would have made
  //  a 80,000-coin card free and re-sorted the shelf.  Never send what you do
  //  not mean.
  function frameItem(f, extra) {
    var it = {
      image: f.image,
      imageColour: f.tint,
      customTitle: f.title || TITLE,
      description: f.desc || '',
      canBuy: !!f.canBuy,
      buyButtonText: f.btn || 'SEALED'
    };
    if (f.amount) it.amount = f.amount;
    if (extra) for (var k in extra) it[k] = extra[k];
    return it;
  }

  //  its own tile needs the missing fields filled in, once, at creation
  function ownTile(f) {
    return { image: f.image, imageColour: f.tint, customTitle: f.title || TITLE,
             description: f.desc || '', canBuy: !!f.canBuy, buyButtonText: f.btn || 'SEALED',
             amount: f.amount || 0, cost: 0, sortPriority: 100 };
  }

  function paint(pid, item, cat, key) {
    api.updateShopItemForPlayer(pid, cat || CAT, key || KEY, item);
  }

  //  Give the card back.  For a drop-in target the honest revert is "delete my
  //  overrides and let the engine's definition show again" — that restores the
  //  price, the title, the sort order and everything else in one call.  For its
  //  own tile it just paints the sealed frame back.
  function restore(pid, r) {
    if (r.own) {
      try { paint(pid, frameItem(REVERT, { canBuy: true, buyButtonText: 'SEALED' }), r.cat, r.key); }
      catch (e) { /* tile already gone */ }
      return;
    }
    try {
      if (typeof api.resetShopItemForPlayer === 'function') api.resetShopItemForPlayer(pid, r.cat, r.key);
      else paint(pid, frameItem(REVERT, { canBuy: true, buyButtonText: 'SEALED' }), r.cat, r.key);
    } catch (e) { /* override already gone */ }
  }

  function stopRun(pid, why, grants) {
    var r = runs[pid];
    if (!r) return false;
    clearInterval(r.t);
    delete runs[pid];
    restore(pid, r);
    if (why === 'done') { stats.done++; }
    else { stats.cancelled++; }
    cool[pid] = now() + (why === 'done' ? COOLDOWN_MS : 0);
    if (!grants && r.opts && r.opts.onCancel) {
      try { r.opts.onCancel(pid, why, r.i); } catch (e) {}
    }
    return true;
  }

  // ------------------------------------------------------------------ start
  function stRevealStart(pid, opts) {
    opts = opts || {};
    if (pid === null || pid === undefined) return false;
    if (runs[pid]) return false;                          // one reveal per player
    if (cool[pid] && now() < cool[pid]) return false;     // still settling

    var frames = opts.frames || FRAMES;
    if (!frames || frames.length !== LAST_FRAME + 1) {
      throw new Error('stRevealStart: expected ' + (LAST_FRAME + 1) + ' frames');
    }

    //  opts.cat / opts.key let this patch an EXISTING card — the tier tile the
    //  Steward already shows — instead of creating a second one.  Without them
    //  it animates its own st_reveal/reveal_card tile.
    var cat = opts.cat || CAT, key = opts.key || KEY;
    var own = !(opts.cat || opts.key);

    // frame 0 before any timer exists, so the card is never a blank tile
    paint(pid, frameItem(frames[0], { canBuy: false, buyButtonText: 'OPENING' }), cat, key);

    var r = { t: 0, i: 0, granted: false, opts: opts, cat: cat, key: key, own: own };
    runs[pid] = r;
    stats.runs++;

    r.t = setInterval(function () {
      var run = runs[pid];
      if (!run) return;                                   // cancelled underneath us

      run.i++;
      if (run.i > LAST_FRAME) {
        stopRun(pid, 'done', run.granted);
        return;
      }

      var f = frames[run.i];
      try {
        paint(pid, frameItem(f, run.i === LAST_FRAME
          ? { canBuy: true, buyButtonText: 'SEALED' }
          : { canBuy: false, buyButtonText: 'OPENING' }), run.cat, run.key);
      } catch (e) {
        // the shop was closed / the tile deleted — a cancelled reveal must not
        // keep ticking, and must not pay out
        stopRun(pid, 'paint-failed');
        return;
      }

      if (run.i === GRANT_AT && !run.granted) {
        run.granted = true;
        stats.granted++;
        if (opts.grant) {
          try { opts.grant(pid, run.i); }
          catch (e) { if (typeof log === 'function') log('stReveal grant threw: ' + e); }
        }
      }
    }, FRAME_MS);

    return true;
  }

  function stRevealCancel(pid, why) {
    return stopRun(pid, why || 'cancelled', false);
  }

  function stRevealRunning(pid) { return !!runs[pid]; }
  function stRevealStats() {
    return { runs: stats.runs, done: stats.done, cancelled: stats.cancelled, granted: stats.granted };
  }
  function stRevealFrames() { return FRAMES.slice(); }
  var COOL_RESET = {};                                   // exported read-only view

  // ------------------------------------------------------------------- hooks
  //  Close it when the surface goes away: a half-played animation must not
  //  survive the shop being shut, and must not pay out after it.
  var TAKE_OVER = true;

  function hookToggled(prev) {
    return function (pid, isOpen) {
      if (TAKE_OVER === false && typeof prev === 'function') return prev(pid, isOpen);
      if (!isOpen && runs[pid]) stRevealCancel(pid, 'shop-closed');
      if (typeof prev === 'function') return prev(pid, isOpen);
    };
  }

  function hookLeave(prev) {
    return function (pid) {
      if (runs[pid]) stRevealCancel(pid, 'left');
      if (typeof prev === 'function') return prev(pid);
    };
  }

  //  `typeof x === 'function'` rather than `!== 'undefined'`: an unset callback
  //  is undefined in a fresh world, and the first version of this file silently
  //  installed nothing because of it.
  function installHooks() {
    try {
      var p1 = (typeof onPlayerToggledShopMenu === 'function') ? onPlayerToggledShopMenu : null;
      onPlayerToggledShopMenu = hookToggled(p1);
    } catch (e) { if (typeof log === 'function') log('stReveal: could not hook onPlayerToggledShopMenu'); }
    try {
      var p2 = (typeof onPlayerLeave === 'function') ? onPlayerLeave : null;
      onPlayerLeave = hookLeave(p2);
    } catch (e) { if (typeof log === 'function') log('stReveal: could not hook onPlayerLeave'); }
  }

  // -------------------------------------------------------------- test entry
  //  `!st reveal`  → open a two-card proof shop, animate the first card.
  //  This is §8 of HOW_TO_DRAW_WITH_ITEMS.md, wearing the real animation: if
  //  the tile alternates smoothly, the mechanism is confirmed.
  function testCard(pid, opts) {
    opts = opts || {};
    api.createShopItemForPlayer(pid, CAT, KEY, ownTile(FRAMES[0]));
    api.createShopItemForPlayer(pid, CAT, 'proof_b',
      { image: 'arrowOfSlowness', cost: 0, canBuy: false, customTitle: 'PROOF B', description: 'the control tile. it must not move.' });
    api.openShop(pid, false, CAT, true);
    return stRevealStart(pid, {
      grant: function (p, i) {
        if (typeof log === 'function') log('GRANT ' + p + ' at frame ' + i);
        try { api.giveItem(p, opts.pull || SEALED, 1); } catch (e) {}
      }
    });
  }

  function stRevealCommand(pid, args) {
    var a = String(args || '').trim().toLowerCase();
    if (a === 'reveal' || a === 'reveal test') {
      var ok = testCard(pid, {});
      if (typeof sendMessage === 'function' || typeof api.sendMessage === 'function') {
        var say = typeof api.sendMessage === 'function' ? api.sendMessage : sendMessage;
        say(pid, ok ? 'reveal: ' + (LAST_FRAME + 1) + ' frames @ ' + FRAME_MS + 'ms, grant at ' + GRANT_AT
                    : 'reveal: already running (or cooling down)');
      }
      return true;
    }
    if (a === 'reveal stop') { stRevealCancel(pid, 'command'); return true; }
    if (a === 'reveal stats') {
      var s = stRevealStats();
      api.sendMessage(pid, 'runs ' + s.runs + ' · done ' + s.done + ' · cancelled ' + s.cancelled + ' · granted ' + s.granted);
      return true;
    }
    return false;
  }

  installHooks();

  return {
    start: stRevealStart,
    cancel: stRevealCancel,
    running: stRevealRunning,
    stats: stRevealStats,
    frames: stRevealFrames,
    command: stRevealCommand,
    hooks: { toggled: hookToggled, leave: hookLeave },
    testCard: testCard,
    CAT: CAT,
    KEY: KEY,
    FRAME_MS: FRAME_MS,
    GRANT_AT: GRANT_AT,
    LAST_FRAME: LAST_FRAME
  };
})();

// ------------------------------------------------------------------- wiring
//  Keeps the campaign's own chat handler intact and adds `!st …`.
//  (Campaign 28 already owns `!hr`; this prefixes `!st` so it cannot collide.)
var ST_REVEAL_CHAT = (function () {
  var prev = (typeof onPlayerChat === 'function') ? onPlayerChat : null;
  return function (pid, text) {
    var m = /^!st(?:\s+|$)/i.exec(String(text || ''));
    if (m && ST_REVEAL.command(pid, String(text).replace(/^!st\s*/i, ''))) return false;
    if (prev) return prev(pid, text);
  };
})();
onPlayerChat = ST_REVEAL_CHAT;
