# Forge UI in Bloxd: what the deobfuscated client actually lets us do

## Bottom line

There is a practical route to reproduce the **Forge interaction and Hollowreach visual language** inside Bloxd: use its real Shop menu as the component system, with per-player categories/cards, dropdown inputs, shop feedback, and the existing Hollowreach CSS skin.

There is **not** a World Code API for mounting arbitrary HTML/React or creating a separate custom three-column window. So the concept UI in `HOLLOWREACH_FORGE_MOCK.html` cannot be pixel-copied into a live Bloxd menu by World Code alone. The sidebar + selected-item stage + independent right-hand resource/catalyst panels are not available as user-created DOM regions.

## Evidence used

Inspected the supplied deobfuscated client source `uploads/BLOXD_NPC_CLIENT_ALL.js`, the generated API declarations in that same file, `.docs/api.md`, `.docs/js19.js`, and the live captured menu in `HOLLOWREACH_SHOP_LIVE.html`.

The supported `ShopItem` shape includes `image`, `amount`, `imageColour`, `canBuy`, `isSelected`, `customTitle`, `description`, `buyButtonText`, `cost`, `currency`, and `userInput`. `userInput` supports text, number, dropdown, player, and color controls. A dropdown is enough to give each attribute card a native quality selector. Category title, description, and order are configurable per player. World Code receives the selected item and input in `onPlayerBoughtShopItem`, can update the player-specific cards, and can return status with `sendOverShopInfo`.

The client renders those values into its fixed shop components. The pack parser turns CSS into a flat class-style map; it can reskin components already present, but cannot add a new preview panel, add real controls to a different region, or create a custom DOM subtree. The native UI request popup is a confirmation/text request, not a custom form window.

## Implemented proof of concept

`HOLLOWREACH_FORGE_BLOXD_LAB_WORLD_CODE.js` is an isolated **UI-only lab**, not a patch to Campaign 28. It opens the actual Bloxd Shop on join and provides:

- four native categories: gear, weave, attributes, catalysts;
- real Bloxd item icons and native shop cards;
- dropdown quality selection on attribute cards;
- staged FS/LS cards and the approved normal caps;
- draft T1→T2 and T2→T3 proposals, with T0→T1 deliberately unset;
- live card/description refreshes and native shop feedback.

It **does not alter inventory, coins, or actual gear**. Its sample items/resources only prove the UI path. No chat messages are sent, and it uses the existing Hollowreach pack rather than changing the pack.

`node test_forge_native_lab.cjs` runs ten checks against a fake API, including the shop categories, native dropdown options, the T2→T3 draft path, Last Stitch's single-step quality limit, and First Stitch's one-slot use. It does not prove Bloxd's rendered pixels; only a live in-game run can do that.

## What would make it closer

1. Paste the lab World Code into an **empty test world** with the Hollowreach texture pack enabled.
2. Capture the actual Forge shop screen at desktop and phone widths.
3. Adjust only the supported card text, ordering, icons, and existing CSS classes against those captures.
4. After the native layout is verified, decide whether to integrate its mechanics into the campaign. The current lab is not production Forge logic.

If the requirement is an **exact custom three-panel interface**, that needs a client-side feature Bloxd does not expose to World Code or texture packs. I won't disguise a web mockup or CSS-only static overlay as a live, interactive Bloxd UI.
