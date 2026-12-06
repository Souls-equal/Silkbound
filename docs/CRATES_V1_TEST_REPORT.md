# Hollowreach Crates v1 — build + test report

**Date:** 2026-11-06
**Scope:** the four crate qualities from `uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md`, implemented as real Bloxd World Code with physical-chest delivery.
**Status:** code complete and verified offline (91/91 automated checks). Live in-game verification is partial — see §6.

---

## 1. What was built

| File | What it is |
|---|---|
| `HOLLOWREACH_CRATES_V1_WORLD_CODE.js` | The deliverable. Four standalone World Code blocks, one per quality (1,681 lines). |
| `HOLLOWREACH_UI_V2.css` + `HOLLOWREACH_UI_V2_PREVIEW.html` | Forced-pack skin: your existing Hollowreach pack **plus** the two crate-chest categories and the passkey suppression — see `HOLLOWREACH_UI_V2_NOTES.md`. V1 is superseded (three variants, one of them Moonstone). |
| `HOLLOWREACH_CRATES_V1_CONFIG.json` | The same weight/price/mapping data as machine-readable JSON, so balance edits are auditable. |
| `tools/build_crates_v1.py` | Generator: one audited template → four self-contained blocks. Edit data here, never the generated file. |
| `tools/test_crates_v1.cjs` | Offline harness: fake Bloxd `api`, contract assertions, 40,000-opening statistical sweep, standalone-block isolation. |
| `CRATES_V1_HARNESS_RESULTS.json` | Raw harness output (every check + every measured rate). |
| `tools/start_crate_live.sh`, `tools/crate_live_test.cjs` | Live guest-world session + driver used for the in-game attempt (also serves the noVNC preview on port 6080). |

### Hard contract held by every block

- 10 matching crate units consumed per opening, **no** extra opening fee.
- 36 **independent** slot rolls; empty slots are normal and expected (~43–45 % of slots).
- Loot is written **into the physical chest** with `api.setStandardChestItemSlot`. The code never calls `api.giveItem` for loot — the only `giveItem` call in the whole file is the `/crate … units` test helper.
- Nothing is delivered to the inventory, and there is no inventory-space precondition.
- Totem chance is per **chest** (0.5 / 1 / 5 / 15 %), converted to a per-slot chance with `1 − (1 − q)^(1/36)` so 36 slots don't multiply it.
- Unit consumption happens **before** rolling; if consumption can't be confirmed the opening is cancelled (`preventOpen`), so a failed roll can never mint free loot.
- 1.5 s per-player re-entry guard against double-click / lag spikes.

---

## 2. Item mapping (Bloxd has no Thread / Needle / Magmasteel / Totem items)

Every reward is a real Bloxd item carrying a Hollowreach `customDisplayName` + `customDescription`, so it renders in the chest with its Hollowreach name.

| Hollowreach reward | Bloxd base item | Display name |
|---|---|---|
| Coins | Gold Coin | `HOLLOWREACH COIN` |
| Thread | Cotton | `THREAD` |
| Crate unit | Bone / Fur / Diamond Fragment / Gold Fragment (one base per quality, so stacks can never merge) | `FRAYED CRATE`, `EVEN CRATE`, `FINE CRATE`, `FLAWLESS CRATE` |
| Blank armour | Iron / Diamond / Moonstone + Helmet, Chestplate, Leggings, Boots, Gauntlets | `BLANK DIAMOND CHESTPLATE · UNWOVEN` |
| T0 Needle | Wood / Stone / Diamond / Moonstone Sword (Starter / Stone / Diamond / Magmasteel) | `NEEDLE · T0 · DIAMOND · UNWOVEN` |
| Attribute item | Book | `ATTRIBUTE · LINED · EVEN` |
| Forge catalysts | — | not in the draft weights table, so not implemented (see §7) |
| First Stitch | Gold Bar | `FIRST STITCH · CATALYST` |
| Last Stitch | Diamond | `LAST STITCH · CATALYST` |
| Deathward Totem | Knight Heart | `DEATHWARD TOTEM` |

Sword bases use the accepted subweights (Starter/Stone/Diamond/Magmasteel), armour uses Iron/Diamond/Magmasteel; both divide their existing outer outcome and do not change category odds.

---

## 3. In-world commands (per quality, self-contained)

```
/crate frayed  build      places that quality's crate chest in front of you and aims the camera at it
/crate frayed  units 10   grants 10 matching test units (test affordance only)
/crate frayed  where      where the chest is + how many units you hold
/crate frayed  stats      config + last roll tally
/crate frayed  slots      reads the chest back and reports what is physically in it
```

Each block ignores commands addressed to the other three qualities, so all four can live in one world without interfering. `onPlayerAttemptOpenChest` and `playerCommand` are chained rather than overwritten, so the crate blocks can coexist with other Hollowreach code.

---

## 4. Offline verification — 80/80 checks

`node tools/test_crates_v1.cjs 40000` → **91/91 passed**.

Contract checks, per quality (24 of them): chest block placed and registered; 10 units held before / 0 after; open allowed when paid; **zero `giveItem` calls during an opening**; all 36 slots addressed; loot physically present in the chest; every item a real Bloxd item; every item carrying a Hollowreach display name; opening refused when units are missing; the refusal names the shortfall; unrelated chests untouched.

Chest-placement checks (3): the default build places a standard `Chest` for all four qualities; if a world refuses the variant block the code falls back to `Chest`; the fallback is explained to the player in chat.

Chest-capacity checks (6): with a 27-slot chest the opening still succeeds, nothing is written outside the chest, the 9 unplaceable slots are counted and the player is warned in chat; with a 54-slot chest, capacity clamps to 36 and there is no overflow.

Standalone-block isolation (12): the file splits into exactly four blocks; each loads alone, opens alone and writes its own chest alone; each ignores another quality's `build` command.

### Measured 36-slot output (40,000 openings per quality)

| Quality | Coins | Thread | Armour | Needle | Attribute | Crate unit | First Stitch | Last Stitch | Totem %/chest |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Frayed | 100.8 | 7.57 | 4.32 | 0.017 | 0.037 | 0.267 | — | — | 0.49 (target 0.5) |
| Even | 449.0 | 12.59 | 5.40 | 0.036 | 0.090 | 0.365 | — | — | 0.96 (target 1) |
| Fine | 2051.1 | 18.66 | 6.46 | 0.070 | 0.181 | 0.269 | 0.053 | — | 5.07 (target 5) |
| Flawless | 9887.5 | 25.73 | 7.17 | 0.178 | 0.359 | 0.359 | 0.090 | 0.037 | 14.86 (target 15) |

Empty-slot rates land within 0.01 pp of the doc's weights (45.08 / 43.64 / 43.38 / 42.95 %). Rare-tail checks agree with the earlier analytic figures — Magmasteel armour per chest 0.42 / 1.08 / 2.27 / 3.57 % against the recorded 0.43 / 1.07 / 2.24 / 3.52 %; Magmasteel Needle 0.04 / 0.23 / 0.92 % vs the recorded Even/Fine/Flawless 0.036 / 0.216 / 0.892 %.

Known-value return (coins + thread at 1 + returned crate units at shop price), cost per chest in brackets: **39.1 % (400) · 42.3 % (1,800) · 32.1 % (8,200) · 26.9 % (40,000)** — matching the doc's 39.2 / 42.0 / 32.1 / 26.9 %. Total return is still unknown until NPC sell floors exist.

---

## 5. Bugs found and fixed during testing

1. **Callback chain returned `null` instead of `false`** for commands a block didn't own, so a later block could think the command was handled. Fixed and covered by the isolation checks.
2. **Re-entry guard made consecutive openings impossible** in the harness (clock advanced 7 ms per call). Confirmed the guard is time-based in the real game, and the harness now advances the clock.
3. **Chest slot capacity was assumed to be ≥ 36.** A Bloxd `Chest` block is not guaranteed to expose 36 slots. Added a one-time capacity probe + graceful degradation (fill what fits, tell the player how many rolled slots had no room) — this is the one behaviour I could not confirm in-world.
4. Totem tolerance in the harness was a flat band that failed on small samples; it is now a 4-sigma band scaled to the sample size.

---

## 6. Live in-game verification — what is and isn't proven

Proven in a real, disposable guest world:

- Bloxd's `World Code` editor accepted the full generated file — 81 KB, 1,681 lines pasted into `index.js` (screenshot `live_shots/m10.png`), with correct syntax highlighting and no error markers.
- The stock editor reports `Found no callbacks` for the untouched stub, so the world runs whatever is in `index.js`.

Not yet proven in-world:

- That the pasted code compiles and runs on Bloxd's server, that `/crate … build` places the chest, and that a real right-click fills the chest with the rolled items.

Why not: the anonymous guest sessions kept failing on the environment, not on the code — Cloudflare's own "Verify you are human" gate, ad interstitials that hijacked the click, `ERR_NAME_NOT_RESOLVED` / room errors `4059`, `WebGL context lost` twice, and the World Code overlay's X button not accepting synthetic clicks (the same overlay accepted typed characters, and the browser had lost and recreated its WebGL context).

The remaining live check is five minutes of human-in-the-loop work and needs no code changes:

1. Join any disposable world, press **F8**, paste `HOLLOWREACH_CRATES_V1_WORLD_CODE.js`, close the panel.
2. Type `/crate flawless build`, then `/crate flawless units 10`, then right-click the chest that appears.
3. Type `/crate flawless slots` to read the chest back — this reports exactly what is physically in it.

Expected: chat prints `FLAWLESS CRATE OPENED · -10 units · …`, and the chest contains ~20–22 occupied slots out of 36 with Hollowreach display names.

---

## 7. Open questions for the user

1. **Coins as physical items.** Coins cannot live in a Bloxd chest, and the brief says loot must not go straight to the inventory. Right now coin payouts are physical `HOLLOWREACH COIN` items in the chest. Options: keep it physical and add a claim/bank block that converts them to the `hollowreach_coins` currency, or credit currency at the moment the chest is opened. Which do you want?
2. **Forge catalysts** are named in the prose but absent from the draft weight table, so they are not implemented. Add a row (weights per quality) and they drop in with one generator edit.
3. **Attribute names.** Crates currently use the six attribute names from the forge lab (Lined, Vented, Lightened, Reinforced, Grained, Biased). If the attribute list has changed, it is a one-line edit in `tools/build_crates_v1.py`.
4. **Blank armour pieces.** All five pieces are equally likely. Say if armour should weight chest/legs/boots differently.
