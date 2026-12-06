# Hollowreach Forge — forced texture-pack test build

This is the strongest separable in-game approximation prepared for the forced-pack route. It uses the real Bloxd Shop UI and is visible to anyone using the `Hollowreach_Forge_Test` pack. It does **not** require a browser extension.

## Files

- `HOLLOWREACH_FORGE_FORCED_PACK_WORLD_CODE.js` — paste into an **empty test world** only. It opens the native shop with four Forge categories and per-player demo state.
- `Hollowreach_Forge_Test/` — upload this texture-pack folder to apply the Forge-specific skin. It is isolated from the current `Hollowreach/` pack.
- `Hollowreach_Forge_Test.zip` — same pack contents, with `css/` at the zip root.
- `test_forge_forced_pack.cjs` — fake-API interaction checks; this is not a Bloxd renderer test.

## Quick test

1. Back up any existing test-world World Code.
2. Paste `HOLLOWREACH_FORGE_FORCED_PACK_WORLD_CODE.js` into an empty test world.
3. Upload/enable `Hollowreach_Forge_Test/` as the texture pack (or the owner-forced pack if your world uses that feature).
4. Join the world and capture each Forge category at the resolution you care about.

## What changed for this pass

- Shortened category/status copy to keep the close-button corner clear and reduce clipped text.
- Reduced card title/description scale and image-panel height slightly for a tighter rhythm.
- Pass 2 gives cards, buttons, dropdowns, and currency chips a more coherent rounded stone/bronze treatment, with warmer active states and clearer focus styling.
- Replaced the misleading repeated block/item thumbnails with Bloxd-supported Forge glyphs (shield, boot, scissors, gem, feather, layers) and per-gear accent colours.
- Added native Shop badges for active gear, draft recipes, and staged stitches; the pack styles the badge treatment instead of hiding it.
- Kept gear, currency, and catalysts as sample/demo state; the code still does not modify inventory or coins.

## Hard boundary

A forced texture pack solves **distribution of styling**, not arbitrary interface creation. Bloxd's existing Shop still owns the layout: category sidebar and item-card grid. This build cannot create the exact concept's persistent left inventory / central forge stage / right ledger as new interactive regions, because World Code does not expose arbitrary client DOM and the pack's CSS cannot create elements. The extension-free version can be made cleaner and more thematic, but it cannot honestly be described as a pixel-matched copy of `HOLLOWREACH_FORGE_MOCK.html`.

All shard costs, tiers, quality values, and effect examples shown by this lab remain drafts. The script is only a test-world UI prototype and has not been verified in a live Bloxd session.
