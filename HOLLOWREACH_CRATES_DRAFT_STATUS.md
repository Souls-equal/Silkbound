# Hollowreach crates — implementation pass status

## Scope selected

Use `uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md` as the crate-system source of truth:

- Frayed / Even / Fine / Flawless qualities.
- Unit prices: 40 / 180 / 820 / 4,000 coins.
- Consume 10 matching units to open; no additional open fee.
- 36 independent reward slots.
- Whole-chest totem targets of 0.5% / 1% / 5% / 15%, converted to per-slot odds.

Do not apply the older Tier 1–4 matching-key model or the older 2,000 / 8,000 / 25,000 / 80,000 costs.

## Work completed in this pass

- Added `HOLLOWREACH_CRATE_ROLLER_DRAFT.js`: a pure, isolated reward roller based on the first-pass loot table. It produces 36 structured slot outcomes and records the 10-unit chest cost. It does not touch player inventory or live game code.
- Added `test_crate_roller.js`: deterministic checks for configuration totals, unit/chest prices, slot counts, reward quantity ranges, returned crate qualities, calibrated totem probability, and the accepted Magmasteel gear-base odds.
- Added the accepted within-category gear subweights to the roller: four sword bases and three armour bases across all crate qualities. Outer crate/slot weights remain draft.
- Ran `node --check HOLLOWREACH_CRATE_ROLLER_DRAFT.js` and `node test_crate_roller.js` after the accepted gear split. Tests pass; the seeded 100,000-opening check observed totem rates of 0.48% / 1.00% / 5.09% / 14.87% versus targets 0.50% / 1% / 5% / 15%. It also asserts that subweights preserve the outer sword/armour odds and Magmasteel is the rarest base in each subpool.
- Re-ran `tools/simulate_crate_pool.py` at 100,000 openings per tier. It reports known-value returns of 39.2%, 42.0%, 32.1%, and 26.9%; this is not the full-value audit because several reward sell floors are unset.

## Browser testing status

`uploads/TEST-REPORT.md` is from another Arena chat. I reviewed it for context only; it does **not** prove this session's crate code-block-to-physical-chest flow.

**Crates v1 is built and offline-verified (80/80 checks); see `CRATES_V1_TEST_REPORT.md`.**

The user authorized autonomous testing and approved the Bloxd privacy prompt. After session resets, Playwright/Chromium and browser system dependencies were reinstalled as needed; invoke the shell helper with `sh` because its executable bit does not persist. Current process `Bloxd guest test browser` is running. The browser-facing noVNC endpoint is discovered first and listens on `0.0.0.0:6080` (HTTP 200); x11vnc is deliberately restricted to loopback `127.0.0.1:5900` as its private backend, with no direct unprotected VNC exposure. The noVNC root auto-redirects to the connected desktop. On the latest successful run, Bloxd loaded the anonymous `My World` lobby `dusty_glade_226733`; the initial splash said “Press anywhere to enter game.” I clicked to enter, then opened the World Code editor. Current screen shows the stock `index.js` starter comment/code only; it has not been edited. Earlier retries showed Cloudflare/reCAPTCHA and matchmaking timeouts, but the user subsequently confirmed the game works and the current in-world UI is responsive. No login or purchase occurred. Continue only in this disposable guest world; keep it separate from any valuable/persistent world.

Local odds/code tests remain distinct from the pending live-world test.

## Dungeons interaction pattern to copy

The Dungeons export's crate opener is a **separate `Press to code` block for each tier**. Clicking that block checks the matching input, rolls 36 outcomes, writes them into the tier's physical standard chest with `api.setStandardChestItemSlot`, then consumes the input. The player takes the generated loot from that chest. It is not a reward-bundle grant or an inventory-capacity/claim-inbox flow.

For Hollowreach, retain the interaction shape but use the selected design's 10 matching crate units and explicit weighted pools—not Dungeons' key requirements, random-number reroll tricks, cooldowns, or loot values. The roller built in this pass currently returns structured outcomes in memory; it has not yet been wired to a physical chest or code block.

## Explicitly not implemented yet

The source design deliberately lacks several inputs needed for a safe live chest writer:

1. **Other catalyst category:** the table does specify draft probabilities for First Stitch and Last Stitch, and the roller retains both. If another catalyst type is intended beyond FS/LS, its row is not defined; following the user's direction, no additional catalyst reward has been added.
2. **Concrete item mapping:** the document gives reward categories, but not actual item names/attributes for blank armour, T0 Needle, quality-specific attribute items, coins/thread chest representation, or the totem. The roller returns logical reward records only.
3. **Chest placement:** no Hollowreach location is recorded for each quality's code block and physical standard chest. The implementation can use fixed coordinates or a consistent offset from the triggering block, once selected.
4. **Full return audit:** NPC sale/salvage floors for armour, Needles, attributes, stitches, and totems are still unpriced; therefore the money-sink target is not verified.
5. **Balance approval:** weights and quantity ranges remain first-pass draft values and have not been treated as approved production values.

## Next safe step

Get the Hollowreach chest coordinates and concrete reward-item mapping, then produce one tested code-block script per crate quality that writes the 36 results into its standard chest and consumes 10 matching crate units only after successful generation. Keep that build separate from the shipped game. No shipped game code has been changed in this pass.
