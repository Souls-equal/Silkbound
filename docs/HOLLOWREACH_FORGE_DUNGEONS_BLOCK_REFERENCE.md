# Hollowreach Forge — Dungeons block-machine reference

## Finding

The relevant reference is **`uploads/spawn+enchant+crate.txt`**, not the standalone `ENCHANTER 5000` board in `uploads/spawn dungeons 2.txt`, and not the short `Press to code / Enchant held Item with Imputed levels` board in `uploads/dungeon 2 (2).txt`.

The reference is a physical, multi-block enchanting station with roughly twenty code/label blocks. It is a live World Code interaction pattern, not a browser extension or a mock UI.

## What the station does

The exported sequence exposes these controls:

- `Input 1`, `5`, `10`, `50`, `100`, `500`, or `all` levels (board text entries 173–179).
- Input held enhancement material / limit breakers (181, 195).
- View staged input (170; supporting code at 184).
- Inspect odds (183; supporting code at 197).
- Enchant held gear (161; supporting code at 194).
- Return / remove staged inputs and levels (168, 182; refund logic at 196).

The state is staged per player in `playerData[playerId].enchanting`, notably `level`, `lb`, and `plb`.

### XP staging flow

The fixed-value buttons read the player's Aura level, check affordability, subtract the chosen level amount through `api.setTotalAura`, and add that amount to staged `enchanting.level`. The `all` button transfers the current level count to staging and sets Aura to zero. This makes the XP amount a deliberate physical input rather than a text/chat command.

### Material staging flow

The held item is checked and consumed into the player's staged state. The reference maps Iceball Blocks to standard limit breakers (cap 4) and Fireball Blocks to powerful limit breakers (cap 3). Its odds/enchant calculations then use `6 + lb + plb` as the total stat cap, and `3 + plb` as an individual-stat cap (with special caps for some stats).

### Preview, commit, and refund

- The odds block calculates a distribution from staged levels and the current cap and reports possible outcomes.
- The enchant block validates that the held item is eligible, rolls an outcome, writes custom item attributes, then clears staged levels and breaker counts.
- The remove/cancel block returns staged Aura and materials instead of committing them.

This gives Forge a useful transaction model: **stage → preview → commit**, with an explicit refund path. It also makes controls discoverable in-world rather than relying on the rejected native Shop-card mockup.

## Important implementation caveats

This is a reference pattern, not code to copy verbatim. Before adapting it, preserve the transaction guarantees and re-check the old implementation's assumptions:

1. The old Aura code reconstructs Aura from whole levels (`level * 100`) and may discard partial progress. Verify the actual Aura units/progress API before using it for Forge.
2. Refund/commit must be atomic and per-player; do not let one player read or mutate another player's staged session.
3. Validate the selected item and all costs before consuming anything. On any failed validation, leave the item, Aura, and staged state unchanged.
4. Protect against re-entry/double-press and disconnects; clear or safely restore staged inputs on leave/reset.
5. Keep all Forge costs, odds, and effect values **draft** until approved. Do not inherit the Dungeons balance numbers as Forge values.

## Overlay opportunity

Bloxd's supported `RightInfoText` client option is rendered by the game as `.RightInfoDivContainer .RightInfoDiv .RightInfoDivInner` (the renderer and CSS are present in the local client/docs capture). Dungeons uses it for a live right-side HUD text display. A forced pack can style that existing HUD surface through CSS, while World Code updates its contents per player.

That surface is **text-only and non-interactive**—it is not arbitrary DOM, and CSS cannot add executable JavaScript or clickable controls. But paired with physical code blocks, it can provide a live, skinned Forge status/readout overlay (staged XP, selected item, materials, preview result, and prompts), with the machine blocks remaining the actual controls.

## Recommended Forge direction

Build a separate, live prototype—not a shipped-game edit—using:

1. A physical Forge console laid out like the Dungeons block machine.
2. Per-player staged input and explicit cancel/refund/commit actions.
3. The existing supported `RightInfoText` surface as a styled dynamic ledger/status panel, if a true overlay is desired.
4. Forced-pack CSS only for styling the existing surface; no hidden injection, extension requirement, or fake “live” screen.
5. Draft labels for any unapproved prices, success odds, and effects.

This is the most direct fit for the requested live mechanics and the Dungeons XP-input reference. It is materially different from the rejected native Shop-card prototype.
