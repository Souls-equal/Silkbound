# Campaign 39 — Chapter I only

**Files**
- `HOLLOWREACH_CAMPAIGN_39_CH1_ONLY.js` — 657,677 B, readable build of record
- `HOLLOWREACH_CAMPAIGN_39_SHIP.js` — **502,883 B** (cap 524,288 → 21,405 B spare), `mangle:false, compress:false`
- `HOLLOWREACH_UI_V6.css` — **one merged pack**, 8,860 B / 226 lines, base = your `style.css`; min 5,146 B
- `HOLLOWREACH_UI_PREVIEW.html` — live render of that pack on a mocked screen
- `HOLLOWREACH_39_BUNDLE.zip` — 206 KB: ship js + min css + min lib

## What changed from 38

| | before | after |
|---|---|---|
| room records | 47 (39 flagged `retired`) | **8**, no retired concept |
| room ids | — | `fall, ascent, rain, shelter, causeway, seamer_rest, seamer, opening_scene` |
| build stages | 47 iterated, 39 skipped | 8 |
| build cost | 2,096 ticks | 2,135 ticks (267 / stage) |
| ability grants | 5 sites (`4316, 4638, 10610, 12311, 14173`) | all `false` → Z / X / L dead at source |
| `s03BindStart` | live | guarded on `p.abilities` |
| HUD right column | 4 lines (masks, silk, charge, boss) | **2 lines** (masks, boss) |

`equiv 38 → 39`: voxels written 65,765 → 68,072, voxel hash `r42c10` → `1w4ili8`, build ticks 2,096 → 2,135, globals unchanged (807, `o8zne0`). **This is expected and not a regression** — room geometry is pitched by room index, so re-indexing 47 → 8 relocates every stage; the counter counts write calls, so different overlap = different count. `last state 0,100,5,2,4,0` is identical.

`hr_test` **20/20** on both the readable and the ship file.

## The two rig test failures that were fixed (and why they were the rig's fault)

1. `play starts in the opening scene` — the test matched the literal `r15`, the slot `opening_scene` held in the 47-room table. Now it resolves the index by **id**.
2. `retired rooms refuse entry` — asserted `F_ROOMS.some(r => r.retired)`. Replaced with the new invariants: the table **is** exactly the eight Chapter I rooms, and nothing is merely retired.

The first real boot bug was mine, not the engine's: the prune originally ran **after** `IDX` was built, so `IDX.opening_scene` still pointed at slot 15 of a now-8-slot array → `TypeError: Cannot set properties of undefined` at `:17880`. The prune now runs immediately after `CH`/`COUNT`, before `IDX`.

## CSS — answer to "what about the css?"

Your pack is the base; v6 is appended, one file, no `@import`. It changes **20 distinct classes / 29 rules**.

**Left side (the icons).** There is still no left *widget* slot in the API. But the client renders every button you register through `customButtons` as `.CustomIcon` inside `.CustomIcons`, and that container is ordinary DOM — which your own pack already proves, since it moves three of them with `position:fixed` + `:has(.fa-star)`. v6 takes the same lever further: the rail is pinned to the left edge, centred vertically, chips are 46 px icon-only squares, labels hidden (`display:none` on `.CustomIconDescription`) except on the three action chips you'd already positioned, which keep their width and label. Turn this off and the buttons snap back to Bloxd's default strip — nothing in the world code depends on it.

**Right side.** `RightInfoDiv` becomes a tight pill (max-width 178 px, 12 px radius, teal outline) because the HUD now writes two lines instead of four; empty `.TextFromServer` nodes collapse so the box never shows dead space.

**Top strip.** `MiddleTextTop` gets a translucent plate; `MiddleTextLower` a text shadow so crosshair prompts stay legible over light floors.

**Noise.** Ad banners, inventory ads, super-rank and cosmetic-pack banners hidden.

**Not in the file:** the boss bar and hitmarker are engine widgets drawn outside the CSS DOM — they're styled by the client, so they were tuned in the JS (38), not here.

## Known-good ship chain

35 → 36_CLEAN → 36_SHIP (502,058) → 37_POLISH → 37_SHIP (503,081) → 38 (503,147) → **39_SHIP 502,883**.


## Compression pass (post-39)

| build | chars | bytes | note |
|---|---|---|---|
| readable 39 | 657,677 | — | source of record |
| A `compress:false` (old ship) | 502,883 | 503,548 | what 39 shipped with yesterday |
| C `compress:true, mangle:false` | 491,245 | 491,910 | −11.6 KB, safe |
| **G `+ toplevel, entry points retained`** | **465,745** | **466,313** | **−37 KB more; shipped** |
| D `toplevel, nothing retained` | 463,636 | 464,204 | **rejected** — drops `tick`, `onPlayerDamagingMob`, `onAttemptKillPlayer` |

G retains all **19** host-callable names (`tick` + every `on*`), so `mangle:false` is now paired with surgical top-level DCE rather than blanket `toplevel:true`. Globals 807 → 589; the 218 dropped are the Chapter II+ room internals (`bsCreate`, `finaleCreate`, `n13_*`, `p03_*`) and the skill plumbing — code that was still linked but unreachable now that the rooms are gone.

Verified: 20/20 rig; `equiv C → G` **IDENTICAL** (build 2,135 ticks, 68,072 voxels, voxHash `1w4ili8`, stateHash `1tekr7s`).

Library code: `kernel.min.js` 12,065→6,337, `ch1.min.js` 6,583→3,984, `loader.min.js` 12,008→5,745. Swapped in and re-tested: **58/58 rooms, 42/42 loader**, originals restored beside the minified copies. The eight `blocks/ch1/*.js` stay readable — they are eval-loaded room scripts, each ~4 KB, and their readability is the point of the block system.
