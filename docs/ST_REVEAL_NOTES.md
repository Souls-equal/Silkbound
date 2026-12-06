# ST_REVEAL — the crate opens inside the card

*Built 2026-11-06. Third item on the queued order in `HOLLOWREACH_FORWARD.md` §7.18:
fix the preview → prove the mechanism → build the reveal. This is the reveal; the
proof is included, wired to it.*

---

## 1. Where the queue stands

| # | Queued item | State |
|---|---|---|
| 1 | `build_shop_preview.py` flat-vs-cube: items render **flat**, only blocks are cubes | **Done and verified.** The generator emits `.ItemWrapper > .ItemTwoD > .TwoDImageIcon` (`FLAT`), not `BlockItemWrapper > BlockItem/2/3` (`CUBE`). Rebuilt `HOLLOWREACH_SHOP_LIVE.html`: **54 flat tiles, 0 cube tiles** — the only 10 `BlockItemWrapper` hits left in the file are CSS rules inside the dumped client stylesheets, not markup. |
| 2 | The 20-minute two-tile patch test in a scratch world (§8 of `HOW_TO_DRAW_WITH_ITEMS.md`) | **Ready to run, not run.** `!st reveal` in the world code *is* that test, wearing the real animation: it makes two tiles, animates one at 20 Hz, and hard-freezes the other as a control. Paste-and-look, ~30 seconds. |
| 3 | `ST_REVEAL` — crate opening in-card, ~50 frames @ 50 ms, per buyer, grant at frame 40 | **Built.** 50 frames, 50 ms, grant at frame 40, per-player, with the card restored afterwards. 93 offline checks green. |

---

## 2. What it is

`api.updateShopItemForPlayer(pid, cat, key, { image, imageColour })` re-points one
tile **for one player only**. So: buy a crate, and the tile you just clicked starts
animating in place — lid cracks, light, the pull rises, the pull is there — then the
card goes back to being a sealed crate. Nobody else in the world sees anything. No
inventory item, no new surface, no new DOM class.

- **50 frames × 50 ms = 2.50 s.**
- **The grant fires at frame 40 (t = 2000 ms)**, not at frame 0 — if the player
  disconnects or shuts the shop mid-animation, the reveal is cancelled and **nothing
  pays out**. That is the whole reason to animate at all rather than just granting.
- **The last frame is the item itself.** Frames 46–49 hold it (breathing, not
  frozen), then the card reverts.
- **Per buyer.** Ten players can open ten crates at once; each run has its own
  interval, its own target and its own grant.

---

## 3. The frame table (how 50 frames come out of 4 sprites)

Frame art is **item keys**, not PNGs. The client routes a plain item down
`ItemTwoDRepresentation` and draws it flat, filling the tile; `imageColour`
multiplies that texture. So a frame is `(fish key, multiply colour)` and the whole
animation costs **four item names**, not 50 textures and not a byte of the slot
budget.

| Frames | Sprite | What it does |
|---|---|---|
| 0–9 | `alpha_moon_strongfish` (crate_grey) | the lid cracks: brightness 0.55 → 0.97, warming, **alternate frames dimmed 10 %** so it shivers instead of sitting still |
| 10–17 | `murk_stingray` (empty crate) | a slit of light widening; brightness 0.45 → 1.00 |
| 18–25 | `aether_minnow` ↔ `murk_stingray` | the burst — two sprites alternating at 20 Hz reads as flicker |
| 26–39 | `boned_sturgeon` (crate_gold) ↔ sealed | the pull rising: cross-fade, the gold gaining every frame |
| 39 | `boned_sturgeon` | one full-brightness flash |
| **40** | `boned_sturgeon`, tint `#ffffff`, amount 1 | **GRANT** |
| 41–45 | `boned_sturgeon` | settle: one overshoot of warmth, then true colour |
| 46–49 | `boned_sturgeon` | hold the pull (46 and 48 at 95 % so it breathes) |

38 distinct tints, no two consecutive frames identical (a repeated pair is what
makes a hold read as *the animation broke*), and every sprite is a real pack
texture — `Hollowreach/textures/*.png`, the same 14 fish the pack already overrides.
**No new art is needed for this feature.**

---

## 4. Files

| File | What |
|---|---|
| `HOLLOWREACH_ST_REVEAL_WORLD_CODE.js` | 13.4 KB, `node --check` clean. Paste-ready: defines `ST_REVEAL`, installs its hooks, adds `!st …`, 50 frames inlined. |
| `HOLLOWREACH_ST_REVEAL_PREVIEW.html` | 31 KB, self-contained. Plays the real frames in a card at real cadence, plus a strip of all 50 with the grant frame outlined. |
| `src/st_reveal/world_code.template.js` | The source of the world code; `/*@FRAMES@*/` is the only generated part. |
| `src/st_reveal/frames.json` | The frame table (image, tint, brightness, warmth, phase) — read by the test harness. |
| `tools/build_st_reveal.py` | Builds frames → JS + JSON + preview. Timeline lives here, once. |
| `tools/test_st_reveal.cjs` | The 93-check offline harness. |
| `reveal_strip.png`, `reveal_crack/burst/rise/grant/hold.png` | Screenshots of the preview. |

Rebuild: `python3 tools/build_st_reveal.py && node tools/test_st_reveal.cjs`

---

## 5. What the harness actually proves (93 checks)

Run in a `vm` sandbox with a fake `api` and a **virtual clock**, so timing is exact
rather than flaky:

- cadence: every frame exactly 50 ms after the last; nothing ticks after the run ends; no timers left behind.
- the grant: fires **once**, at frame 40, at t = 2000 ms; **zero** grants at frame 39; the frame on screen at grant time *is* the pull.
- refusal: a second `start()` for the same player is rejected and adds no timer; a restart inside the 1.5 s cooldown is rejected; after it, allowed.
- cancellation: `cancel()`, closing the shop, and leaving the world all stop the run, clear the timer and **never pay out**; `onCancel` gets `(pid, why, frame)`.
- isolation: two buyers run concurrently, 51 paints each, each grant to the right player with the right pull.
- failure: if painting throws (tile deleted), the run cancels itself instead of ticking on.
- chat: ordinary messages still reach the previous `onPlayerChat`; `!st …` is swallowed before it is spoken.
- drop-in: animating an existing tier card creates no second category, and every frame is confined to that one card.

**The harness paid for itself twice.** Both of these were real bugs, caught offline:

1. **`cost: 0` and `sortPriority: 100`** were being sent on *every frame*, "for
   completeness". Against a drop-in card that makes an 80,000-coin crate **free**
   for 2.5 seconds and re-sorts the shelf. Now no frame sends a field it does not
   mean; the created-only fields live in a separate `ownTile()`.
2. **A cancelled reveal left the card mid-animation** — a warped, dimmed crate with
   `canBuy: false`, i.e. a dead tile until the player relogged. Cancelling now
   restores the card exactly once.

---

## 6. Restoring the card (why it uses `resetShopItemForPlayer`)

There is no getter for shop items, so the module cannot snapshot-and-replay. It
does not need to: `api.resetShopItemForPlayer(pid, cat, key)` **deletes that
player's overrides** and lets the engine/global definition show again — price,
title, description, sort order, badge, all of it, in one call. So:

- **drop-in target** (`opts.cat` / `opts.key` given): reset on finish *and* on cancel.
- **its own tile**: repaint the sealed frame.

This works whether the crate tiles were made with `createShopItemForPlayer` or are
global; either way our override is the only thing that goes away.

---

## 7. Running the 20-minute proof

1. Scratch world, no pack, no Steward. Paste `HOLLOWREACH_ST_REVEAL_WORLD_CODE.js`
   as the world code, activate.
2. Type **`!st reveal`**.
3. The shop opens with **two** tiles: `CRATE` (animating) and `PROOF B` (a control).

**If it works:** the first tile runs crack → light → gold in 2.5 s at 20 fps, the
control tile never moves, and at frame 40 the card shows the pull with a small `1`
badge. `!st reveal stats` then reports `runs 1 · done 1 · granted 1`.

**What each failure looks like:**

| Symptom | Meaning |
|---|---|
| The tile never changes | `updateShopItemForPlayer` does not repaint a live tile → the whole technique is dead, and nothing built on it is worth keeping |
| It changes, but at ~2 fps | the client coalesces updates; the animation needs ~8 blinks of ~24 frames instead of 50, or 100 ms frames |
| It changes for one frame, snaps back | per-player overrides are re-resolved on a slow poll — same fix as above |
| Colours all identical | `imageColour` is not `#rrggbb` (see §8) — the shape animation still proves the mechanism |

If it works, also run it **twice in a row** and once while **closing the shop
mid-animation** (`!st reveal`, then close): the second case must pay nothing and the
card must come back normal. That is the exact thing the harness asserts offline, but
only the live world can confirm the *client* agrees.

---

## 8. Caveats, stated plainly

- **None of this has ever run in a Bloxd world.** The mechanism is unproven; the
  tests prove the *module's* logic, not the client's behaviour. Every campaign
  handoff has carried this caveat and it applies doubly here.
- **`imageColour`'s format is assumed to be `#rrggbb`.** The type is `string` and
  the docs say nothing more. If it is `0xRRGGBB` or a named/array form, every frame
  arrives **untinted** — the shapes still animate, so the mechanism proof survives
  and only the colour ramp is lost. Check it in the proof before tuning frames.
- **`setInterval` in a backgrounded client may throttle**, which would stretch the
  animation. Nobody buys a crate with the tab hidden, so this is acceptable, but it
  is why the grant is keyed to *frame index* and not to elapsed wall-clock.
- **The shop must stay open.** Closing it cancels — deliberately.
- **50 frames is a choice, not a limit**; `FRAME_MS`, `GRANT_AT` and the table are
  all in one place. 40 ms × 60 frames is a longer, smoother reveal at the same cost.

---

## 9. Wiring it into the campaign

```js
// inside the existing purchase handler, after payment clears:
ST_REVEAL.start(pid, {
  cat: 'st_crates',            // the Steward's own category key
  key: tierKey,                // 'frayed' | 'even' | 'fine' | 'flawless'
  grant: function (p) { stGrantPull(p, tierKey); },   // the real grant, at frame 40
  onCancel: function (p, why) { /* refund path if the shop closed */ }
});
```

- `ST_REVEAL.start` returns `false` if that player already has one running or is
  inside the 1.5 s cooldown — so a double-click cannot buy two reveals, and the
  purchase handler can bail early.
- Put the call **after** the coins are taken and only if `start()` returned true;
  otherwise grant immediately the old way (a refusal must never eat a purchase).
- The `!st` chat prefix is separate from `!hr`, and the chat hook chains, so the
  campaign's own `!hr …` handler is untouched.
- The 4 sprites are already in the pack. **Nothing new to draw, nothing new to ship
  in the texture pack.**

---

## 10. Open

- The live two-tile proof (§7) — the only thing standing between this and being a fact.
- `imageColour` format, confirmed by eye in that same run.
- Deciding whether the reveal belongs on the crate tile (as built) or on the
  **result** card — the latter would let the pull sit still for a beat while the
  card stays readable.
- The still-missing `uploads/` texture pack and the lost reference-UI paragraph
  remain missing; neither blocks this feature.
