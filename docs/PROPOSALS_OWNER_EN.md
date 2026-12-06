# Hollowreach — proposals for owner approval

[Français](PROPOSITIONS_OWNER.md) | English

**Status: proposals, not an approved specification or delivered features.** The repository reorganization does not change game mechanics. Historical notes sometimes describe conflicting tests or decisions; their age and applicability to the current build still need confirmation. Not all tests mentioned in those notes are present in this repository. No Bloxd world test was performed as part of this work.

## Proposed shared foundation

- **Owner-confirmed development baseline: [build 27](../world-code/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js)**, identical to the supplied file. According to the owner, later versions, including build 51, did not work: use them only as historical references and do not automatically reintroduce their changes. First inventory saves, hooks, coordinates and gameplay differences; do not replace production World Code before validation.
- Build one World Code layer that owns the callbacks (`tick`, join/leave, interactions, purchases) and delegates to individual systems. Code blocks trigger actions; they must not overwrite callbacks or share global player progression. The [Bloxd documentation](https://bloxd.io/docs/getting-started) distinguishes click-run code blocks from persistent World Code.
- First deliverable in a test world: one chapter playable end to end, with the minimum systems, reproducible automated tests and in-game desktop/mobile checks. Keep a rollback version and back up the world before migration.

## 1. Animations, cutscenes and opening animation

**Current state.** Build 27 contains an opening scene; the [historical README](README.txt) and [camera notes](MOONWEAVER_GAMECAMERA_NOTES.md) suggest approaches, but do not currently prove that every scene works. The API documents [`animateEntity`](https://bloxd.io/docs/api-reference#animateEntity) and the [`gameCamera`](https://bloxd.io/docs/client-options#gameCamera) option. Rendering and limitations must be tested in the target world.

**Proposal.** Play one short, skippable opening on the first campaign launch, followed by brief cutscenes at key moments. A per-player controller manages preparation, playback, skipping, completion and cleanup; it restores the camera, HUD and controls even after death, disconnect or error. Offer a way to replay the opening without repeating it on every room entry. Diagnose and reuse existing scenes and animations rather than rewriting everything.

**Owner decisions:** Keep the current opening or create a new storyboard? Target duration, skip/replay options and frequency of boss scenes?

**Acceptance:** Starting, skipping, finishing, dying and reconnecting always return control; no duplicated scenes or interference between players. Verify camera, loading and animations in Bloxd.

## 2. Playable chapters, difficulties and launch code blocks

**Current state.** The [three-chapter specification](HOLLOWREACH_3_CHAPTER_SPEC.md) describes a narrative direction; build 51 targets Chapter I and build 27 retains more content. The kernel and blocks in `src/rooms/` and `code-blocks/chapter-1/` are experimental, not demonstrably integrated into build 27; build 51 must not be used as the baseline.

**Proposal.** Add a hub selector: unlocked chapter → difficulty → confirmation → instance/lane and state for the player or group. A launch block sends a validated request to World Code; it does not contain the game logic or progression by itself. Separate room data, bounds, enemies and rewards from shared rules. Start with Normal and Hard, with configurable health/damage modifiers and rewards; do not set final numbers before balancing. Persist unlocks and best completions; clean up entities and release the lane when a run ends or a player leaves.

**Owner decisions:** Solo or group, simultaneous player count, linear or free unlocking, number of difficulties, death/resume rules and rewards per difficulty? Confirm the narrative split for Chapters II/III and Veyra's role.

**Acceptance:** Launch and replay every available chapter from its block; progression and difficulty do not leak between players; disconnects and a full server do not leave a lane blocked; previous saves are migrated or preserved after testing. Lane feasibility and loading budget still need measurement in Bloxd.

## 3. Forge

**Current state.** [`HOLLOWREACH_FORGE_MENU_CODE.js`](../world-code/HOLLOWREACH_FORGE_MENU_CODE.js), its `HRF` blocks and the forced-pack prototype exist; the [forge notes](HOLLOWREACH_FORGE_BLOXD_PATH.md) distinguish the mockup, native menu and actual mechanics. They do not prove complete integration into the campaign.

**Proposal.** Use native Bloxd menus styled by the pack: select equipment, recipe and materials, then display cost and result before confirmation. World Code validates the item, balance, materials and rules, applies the operation once and refreshes the display. Use the First Stitch / Last Stitch rules and quality caps in the [crate/forge update](HOLLOWREACH_CRATE_FORGE_UPDATE.md) as a starting point **to reconfirm**; do not invent recipes or prices.

**Owner decisions:** Recipe list, costs and any probabilities, FS/LS limits, resource sources and failure behavior? Is the native interface acceptable instead of an exact HTML mockup?

**Acceptance:** Successes and refusals do not improperly create or destroy items; cover double-clicks, inventory changes, disconnects and saves with tests, followed by a disposable-world trial. Define recovery before any real writes.

## 4. Crates, special crate and spinning mesh

**Current state.** [`HOLLOWREACH_CRATES_V1_WORLD_CODE.js`](../world-code/HOLLOWREACH_CRATES_V1_WORLD_CODE.js) contains four standalone blocks and physical-chest delivery; the [v1 report](CRATES_V1_TEST_REPORT.md) records historical offline checks and partial live validation. Its test tools are no longer present. The [economy update](HOLLOWREACH_CRATE_FORGE_UPDATE.md) describes 10 units, 36 rolls and four qualities; loot probabilities remain provisional. Older documents disagree on prices and acquisition.

**Proposal.** After validation, start from that contract: check units, use an isolated physical chest and auditable weighted rolls, and explicitly handle non-empty chests, insufficient capacity, interruptions and concurrent access. Add a **separate special crate** with its own table and conditions, without deciding its rewards for the owner. Place a decorative spinning mesh above each crate; limit animation frequency, tie its creation/removal to the crate, and fall back to a static mesh if rotation or budget does not work in Bloxd. Decoration must never be the source of truth for loot.

**Owner decisions:** Purchase or discovery, final costs/odds, special-crate contents and acquisition, shared chest and uncollected-loot behavior? Mesh appearance?

**Acceptance:** No free or duplicate openings; no silent loss from a too-small or non-empty chest; tables and probabilities statistically checked; rotation visible without entity leaks and tested with multiple players. Recovery after failure must be explicitly designed and tested before production.

## 5. CSS and visual identity

**Current state.** V17/V22 variants and the existing pack are retained in `previews/` and `assets/texture-pack/`. The [forge notes](HOLLOWREACH_FORGE_BLOXD_PATH.md) explain that the HTML mockup is not an arbitrary interface available through World Code.

**Proposal.** Choose one reference theme, such as Ember, and incrementally improve contrast, hierarchy, card readability and enabled/disabled states using only components and classes actually supported by the Bloxd pack. Keep a readable source stylesheet and a verified deployable result; do not promise new elements or behavior through CSS. Compare desktop and mobile captures with and without the pack.

**Owner decisions:** Ember/Ice/Violet or another palette, visual references, HUD/shop/forge priorities, mobile compatibility and accessibility?

**Acceptance:** Readable text, identifiable buttons and usable menus at tested sizes; pack actually loaded in game and declarations recognized by its parser. First rebuild a reliable CSS pipeline: the old one is absent from the repository.

## 6. NPCs and meshes

**Current state.** The repository contains five `HUB_*` models and placement notes, other NPC models and interaction prototypes. Their mappings and in-game rendering were not all established by the reorganization.

**Proposal.** Maintain one NPC registry with stable ID, role, position, orientation, appearance and interaction; connect Guide, Warden, Smith, Steward and Herald to their systems. Use a native NPC or a carrier/mesh according to capabilities actually confirmed; separate the interaction target from decoration, limit entities, recreate cleanly after restart and prevent duplicates. Include proximity text and an accessible mobile alternative.

**Owner decisions:** Which five models/skins and dialogues, exact placements, click or proximity interactions, desired animation?

**Acceptance:** Each NPC appears once, opens the correct service at reasonable range and survives restart without duplication; measure cost and multiplayer behavior in game.

## 7. Tutorial and arrows

**Current state.** The campaign already contains tutorial elements; [HOLLOWREACH_FORWARD](HOLLOWREACH_FORWARD.md) mentions `setDirectionArrow` and clearing arrows. The exact build 27 logic and APIs used must be confirmed during the audit.

**Proposal.** A short, contextual and optional tutorial: movement/interactions → combat → first room → return to hub → forge/crates when available. Track one step per player with an objective and arrow to a known target; clear or update it on completion, skip, death and departure. Allow replay from the Guide; do not block indefinitely if a target is not loaded.

**Owner decisions:** Mandatory or skippable, exact actions and any reward, reminder frequency, persistent arrow or on-demand only?

**Acceptance:** A new player understands the next action without assistance; skip, resume and reconnect do not block progress; each player sees only their own guidance, including on mobile.

## Suggested order and cross-cutting decisions

1. Confirm the source version and saves, reproduce animation bugs, and establish tests and a Bloxd execution budget.
2. Approve the chapter split and deliver Chapter I launching with one difficulty, then the tutorial and opening; only then integrate II/III and other difficulties.
3. Stabilize NPCs and native UI; integrate the forge, then crates and decoration after approval of the economy and recovery scenarios.
4. Test multiplayer, mobile, interruptions, performance and migration in a disposable world before production.

**Shared questions:** Which world and build are authoritative? Which historical decisions still apply? Solo or group? Priorities and deadline? Who will provide captures or access to a test world? This list does not assume prior owner approval.

Official references: [getting started and code blocks](https://bloxd.io/docs/getting-started), [callbacks](https://bloxd.io/docs/callbacks), [API](https://bloxd.io/docs/api-reference), [client options](https://bloxd.io/docs/client-options).
