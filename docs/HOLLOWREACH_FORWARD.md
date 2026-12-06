# HOLLOWREACH — the forward document

**Written 6 November 2026.** This supersedes the status/plan sections of `MOONWEAVER_MASTER_DOCUMENT.md`.
Lore, room design and the ability contract still live in their own files; this one is **what is true now,
what is decided, and what happens next**. If a later session reads only one file, it should be this one.

---

## 0. Where things stand

| Thing | State |
|---|---|
| **Campaign 28** (`HOLLOWREACH_CAMPAIGN_28_WORLD_CODE.js`) | Built, 510,403 B, **1,597 B headroom**, `node --check` clean, 40/40 transform checks. **Not run in Bloxd.** |
| **Structure** | Decided: **three chapters, five bosses** (§1) |
| **Economy** | Spec accepted (`HOLLOWREACH_ECONOMY_SPEC.md`). **Cannot fit in Campaign 28** — needs a consolidated v3 world (§3) |
| **Native card UI** | Reverse-engineered and reproduced. Two labs built and tested (§4) |
| **Texture pack** | 20 verified tiles + skybox + **a working shop skin**. Folder is upload-valid (`tools/validate_pack_folder.py` exits 0) |
| **Shop skin** | Built against real class names from the client bundle. 30 flat rules, compile-checked, before/after rendered. **Not yet loaded in Bloxd** |
| **Lore** | revision 25 is current; SILKREND is historical but Veilmother still carries its meaning (§1.3) |
| **Chapter III** | Content exists and ships inside Campaign 28; only the *label* and the Veyra gate are open (§1.4) |

---

## 1. The game, locked

### 1.1 Shape

**Three chapters. Five bosses. One thread.**

| Chapter | Rooms | Boss |
|---|---|---|
| **I · the moss and the cage** | 7 + prologue | **1 Brass Seamer** |
| **II · glass and the bell** | 11 + sides `reliquary`, `spindle` | **2 Tether Widow**, **3 Glasswright** |
| **III · the throne of tomorrow** | 8 + sides `cistern`, `watcher`, `bellbeast_optional` | **7 Veilmother**, **8 Veyra** *(coming soon)* |

26 main rooms, 5 side rooms, 1 prologue. 262,748 authored cells (measured). Room-by-room table and the
exact re-cut live in `HOLLOWREACH_3_CHAPTER_SPEC.md`.

### 1.2 What is already correct in code

The completion gate is `[1,2,3,7,8].every(defeated)` in five places, and the HUD ladder names them in the
right order. Bellbeast / Split Undertow / Ash Bursar are outside it — Bellbeast is already demoted to the
optional "Unrung Bell" branch. **The boss spine needs no work.** Only chapter *labelling* does.

### 1.3 Lore spine, one paragraph

The bell once warned of failing roofs; the court made it an order. Glass carried the command, silk bound
the workers, and a thing built to protect people became a way to own them. Each guardian defends a
different failed idea, and **Veyra is your future self** — she remembers opening the gates and watching the
kingdom fall, and came back to seal the exits and call it protection. Victory is release, not restoration:
you cut the command and leave the crown behind. The older SILKREND layer ("the road was closed to give us
time, not to make us stay") is still true for Veilmother specifically.

### 1.4 The two open questions in the spine

1. **Veyra gate.** Killing Veilmother ends the story; killing Veyra is what pays coins, and all five gates
   wait for boss 8. If Veyra stays "coming soon", either gate on `[1,2,3,7]` (~120 B) or accept that a
   finished run banks nothing.
2. **Chapter titles.** Three conflicting sets exist. Pick one: `N15_CHAPTERS` (*The Broken Bell / The
   Borrowed Crown*), the master plan (*The Hushed Marches / The Glass and the Bell*), or the title cards
   (*Beneath the Moss / The Glass and the Bell*). Chapter III has no name in any build.

---

## 2. The lesson of Campaign 27/28: overlay patches have run out

Campaign 28 is 15 stacked layers (`single-player12` → `campaign-repairs28`), `glButtons` wrapped nine
times, 24 runtime overrides of the button/menu layer, and 1,597 bytes of room left. The four repairs we
added cost **+10 bytes net** only because each patch removed as much as it added.

**Consequence:** every feature from here — the chapter re-cut (~450–700 B), a card picker (~1.1–1.4 KB
compressed), any part of the economy (tens of KB) — needs something to be consolidated first. The next
build that adds a *feature* should be a **rebased v3**, not another overlay.

---

## 3. The economy: accepted, and it does not fit here

`HOLLOWREACH_ECONOMY_SPEC.md` is the design of record. Summary of what it commits to:

- three currencies (Coins, Thread, boss materials), boss materials **fixed at 1 per kill, never scaled**
- four armour sets × five slots, **weaving** T1–T4 with the **cumulative material rule**
- six attributes × four rarities; windings on weapons instead of attributes
- four crates (Frayed/Even/Fine/Flawless) that are a **coin sink**, opened **10 at a time**
- five difficulties, **per chapter**, unlocked in chain; Flawless crates on Torment only
- **three independent anti-obsolescence locks** (cumulative materials, per-chapter Torment, set specialisation)
- five NPCs: Sanctuary Guide, Crate Keeper, Forge Smith, Exchange Steward, Chapter Warden
- networth = coins + thread, everything tradeable from day one, vendor floor now / market later

### What it collides with in the current code

| Spec | Campaign 28 today | Verdict |
|---|---|---|
| Skills: Silkspear 1 Silk, Snare 1 Silk / 12 s (locked) | `p.silk-=2; silkReady=+200` (2 Silk / 10 s) | **code must change to the spec** |
| Charge: free, 20 s, cooldown only on valid release | `p.silk-=4` at press, `chargeReady=+400`, cancel keeps the cost | **code must change to the spec** |
| Thread as a currency | does not exist | new |
| Boss materials | does not exist (no Tether Shard / Veil Heart / Bell Bronze / Unrung Shard) | new |
| Crates | does not exist | new |
| Difficulty × 5, per chapter | does not exist | new |
| Coins earned | 110/125/150 per **finished run** | too flat; spec wants per-kill income |
| Permanent upgrade | six masks + eleven Silk from the *optional* Bellbeast | spec wants a permanent-upgrades NPC instead |

**So the economy is not a patch — it is the v3 world.** Two of those rows are pure wins: moving the
ability numbers *to* the spec fixes the standing contradiction I flagged earlier, and replacing the
Bellbeast reward with **Unrung Shard** (the spec's own recommendation) removes the weirdness of the only
permanent upgrade hiding behind an optional branch.

### Still open in the spec (§11) — my read

| # | Item | Recommendation |
|---|---|---|
| 1 | Flaws — keep or cut? | **Cut for v3**, add later. It is the only RNG in the system and the grind already carries the length. |
| 2 | Patterns consumed or permanent? | **Permanent.** Bosses stay repeatable content through materials, not through re-farming patterns. |
| 3 | Base drops ×1.25? | **Yes.** Otherwise Normal is strictly the worst difficulty per unit time. |
| 4 | Crates found only? | **Found only.** The spec already has enough coin sinks (openings, attributes); a crate shop would compete with them. |
| 5 | Salvage 50% | Keep. |
| 6 | 6 attributes + ~20 windings | **6 attributes × 4 tiers is fine** (one table); **cut windings to ~8 for v3** (four rarities × two). |
| 7 | Needle T4 no cap | Keep no cap, but sanity-check T4 needle damage against boss HP **before** Chapter III balance. |
| 8 | Bellbeast → Unrung Shard, repeatable? | **Yes and yes.** It is the only clean source, and T4 needs 20 for a full set. |
| 9 | Permanent upgrades NPC | Make it the second coin sink: masks / Silk / lives, priced per tier. Then attributes are the *long* sink and the NPC is the *early* one. |

One arithmetic warning worth acting on: **Chapter I and Chapter III each have only one boss**, and their
materials are the most demanded. Adopt the spec's own suggestion — a chapter's sole boss drops ~5 where a
two-boss chapter drops ~3 each — or Chapter I becomes the permanent bottleneck.

---

## 4. The native card UI (this is the economy's interface, and it exists now)

Reverse-engineered from your lobby screenshot and rebuilt with calls the campaign already uses. Full map
in `BLOXD_UI_DECOMPILED.md`. The short version:

| Element | Call |
|---|---|
| sidebar entry + heading | `configureShopCategoryForPlayer(id, cat, {customTitle, description, sortPriority})` |
| card | `createShopItemForPlayer(id, cat, key, {image, cost, canBuy, customTitle, description, buyButtonText})` |
| gold/selected/greyed state | re-register the item — there is no update call, so **redraw is the update** |
| click | `onPlayerBoughtShopItem(id, cat, key, item, input)` — **`canBuy:false` still fires** |
| open / close | `api.openShop(id, false, cat, true)` / `onPlayerToggledShopMenu` |
| green footer bar | `api.sendOverShopInfo(id, text)` |
| coin counter | native currency: `getCurrencyAmount` / `setCurrency(…, {icon:"coins", persistent:true})` |
| not available | card tilt, painted art, custom fonts (lobby plugin layer, not World Code) |

### Built and tested

| File | What | Checks |
|---|---|---|
| `HOLLOWREACH_PICKER_LAB_WORLD_CODE.js` | one screen, one constant swaps 4 bindings ↔ 3 chapters | 50/50 |
| `HOLLOWREACH_SHOP_BOARD_LAB_WORLD_CODE.js` | **four screens, one renderer**: Chapter Warden (3 chapters + 5 difficulties + clear), Crate Keeper (10-count + coin sink), Forge Smith (cumulative weave T1–T4), Binding; nav cards swap screens | **61/61** |
| `test_shop_board.cjs`, `test_picker_lab.cjs` | fake-api harnesses, including four "the api is broken" scenarios | — |
| `SKILL_PICKER_MOCK.html` | clickable design bench (native approximation vs target layout) | — |

The shop board is a **simulation harness for the economy spec**: the crate gate, the difficulty chain and
the cumulative weave rule are all implemented and asserted. Change a number in the spec and you can see
the arithmetic move in 61 checks.

### How to use it now, in order of value

1. **Chapter Warden** — replaces the "choose difficulty" menu and finally makes the three-chapter cut
   visible. 12 cards, ~1.4 KB compressed. **Do this first.**
2. **Crate Keeper** — the "10 more" counter is the single most legible thing in the spec, and a greyed
   card that says *"9 / 10 held"* explains the whole loop without a tutorial.
3. **Forge Smith** — the cumulative material rule is hard to explain in prose and obvious as four cards
   that grey out in order.
4. **Binding** — small, replaces an existing menu, no new systems.
5. **Exchange Steward** — needs the item system from v3. Later.
6. **Player market** — phase 2, and the spec is right that the shop API is the safe substrate.

**Where it goes:** all of it belongs in the **v3 world**, not in Campaign 28. The v3 world is the first
build where the UI, the economy and the three chapters are designed together instead of layered.

---

## 5. "Texture pack" — what it is, and what the code side needs

**The lobby screenshot is not a texture pack.** It is native Bloxd UI: a shop panel. Three separate layers
get confused here — but the middle one is now closed for the shop: the pack's CSS reskins that panel, because
the shop's class names are known (see below).

| Layer | What it changes | Who controls it |
|---|---|---|
| **UI / plugin** | menus, cards, sidebars, footers | World Code, via the shop API (§4) — *except* styling |
| **Texture pack** | how blocks and items *look* | the client / world resource pack — **not World Code**, and not something a script can install |
| **World Code look** | which blocks are placed, per-mesh colour, sky/ambient/fog/tint | World Code, completely |

So a texture pack can make the rooms look different, but only if the rooms use blocks the pack
retextures. **Here is exactly what the rooms use** — decoded from all 30 room streams (`F_NAMES` palette,
262,748 cells):

| Material | Total cells | Ch I | Ch II |
|---|---:|---:|---:|
| Andesite Bricks | 43,637 | 17,387 | 26,250 |
| Dark Green Bricks | 42,501 | 31,679 | 10,822 |
| Cracked Stone Bricks | 40,108 | 9,764 | 30,344 |
| Mossy Stone Bricks | 30,305 | 24,977 | 5,328 |
| Black Concrete | 29,642 | 10,571 | 19,071 |
| Block of Iron | 17,764 | 3,239 | 14,525 |
| Diorite Bricks | 13,256 | 2,199 | 11,057 |
| Messy Stone | 12,249 | 10,512 | 1,737 |
| Stone Bricks | 8,595 | 6,969 | 1,626 |
| Sandstone Bricks | 5,091 | 0 | 5,091 |
| Mossy Messy Stone | 4,251 | 3,646 | 605 |
| Pine Wood Planks | 3,643 | 2,150 | 1,493 |
| Pine Log | 3,017 | 2,082 | 935 |
| Block of Gold | 1,647 | 558 | 1,089 |
| Pine Leaves | 1,392 | 1,116 | 276 |
| Cyan Glass | 1,296 | 515 | 781 |
| Smooth Sandstone | 993 | 276 | 717 |
| Cobweb | 783 | 727 | 56 |
| Water | 752 | 422 | 330 |
| Orange Glass | 468 | 43 | 425 |
| Bookshelf | 445 | 186 | 259 |
| Smooth Stone | 396 | 178 | 218 |
| Yellow Glass | 244 | 122 | 122 |
| Red Wool | 182 | 98 | 84 |
| Purple Wool | 71 | 71 | 0 |
| Red Sandstone Bricks | 20 | 0 | 20 |

**28 materials, and that is the entire visual vocabulary of the game.** Two things follow:

1. **A texture pack only matters if it covers these 28.** Anything else is decoration. Check the pack
   against this list before pasting.
2. **Material identity is chapter-blind.** The palette carries no chapter distinction; what separates
   Chapter I from Chapter II is mostly *how much* of each block, plus **14 lighting profiles**
   (`moss, water, refuge, chapel, brass, silk, vista, industrial, fire, workshop, glass, bell, final,
   ending`), each a sky/ambient/fog triple set by `fLight`. **Lighting is the strongest lever you have
   and it is 100 % scriptable.**

### The shop skin, and why it works

The shop panel's styling *is* reachable from a texture pack. Not through World Code — through
`css/hollowreach.css`, which the client compiles into `customCss.classStyles`. The class names came
out of the live bundle: `static/js/v98qt8.19.51d79142.chunk.js` is the shop component,
`static/css/v98qt8.19.a36914e0.chunk.css` is its default look. (The chunk URLs need the `.chunk.js`
suffix; without it every chunk 404s, which is what made this look impossible for a while.)

The whole skin is 30 flat rules: `.ShopBody` cold ground, `.ShopItems` three columns, `.ShopItem`
vertical card, `.ShopItemNoInputCanBuy` lit steel, `.ShopItemNoInputSelected` gold. Because the
compiler keys on the **last class only**, state has to come from classes the game already places on
the element — never from `:hover`, which would collapse onto the base rule and become permanent.
`tools/css_compile_check.py` enforces that, and checks every class name against 8,852 names harvested
from the same bundle. Before/after in `HOLLOWREACH_SHOP_SKIN_PREVIEW.html`.

What CSS still cannot do: give each counter its own colour. There is no per-item style hook, so
sell/salvage are distinguished in-game by icon and badge, not by frame. See §4.

Two concrete things I can do here:

- **Palette remap.** Swapping any material is a one-entry change in `F_NAMES` (e.g. `Andesite Bricks` →
  `Cracked Stone Bricks`), applied to all 30 rooms at once, ~1 byte per entry. This is how a pack's look
  gets applied coherently — but it changes what blocks are placed, so it **requires a fresh world** (the
  build verifies readback against the palette).
- **Chapter separation by material.** If you want Chapters I/II/III to *read* as different places without
  a pack: `Dark Green Bricks` and `Mossy Stone Bricks` are almost exclusively Chapter I, `Sandstone
  Bricks` exclusively Chapter II, and Chapter III currently has no material of its own. Giving Chapter III
  a signature block is a small, high-value change.

---

## 6. Order of work

**Now (in Campaign 28, ~450–700 B):**
1. Answer §1.4: Veyra gate, chapter titles.
2. Cut the three chapters: label rooms, add Chapter III title card, extend the map to three bands and the
   `C` cycle to 1→2→3.

**Next (v3 world, the real build):**
3. Rebase: consolidate the 15 layers into one source with the repairs baked in. Room streams stay
   byte-identical — this is code surgery, not a redesign.
4. Ability numbers to the contract (1 Silk skills, free charge).
5. Economy core: thread, boss materials, per-kill coin income, difficulty × 5 per chapter.
6. **Shop board as the NPC layer**: Chapter Warden → Crate Keeper → Forge Smith → Binding.
   The **Exchange Steward v2 is already built** (`HOLLOWREACH_STEWARD_WORLD_CODE.js`): one NPC,
   three counters (Buy Crates / Sell items / Salvage weapons and gear) and — the part that matters —
   its sell and salvage lists are **generated from the player's real slots** (0–9 + 47) via
   `api.getItemSlot`, one card per filled slot, unstamped items refused as UNWOVEN. Real wallet,
   six money guards (v2 adds refund-on-failed-slot-clear), 146/146. The board is opened by a real spawned
   NPC, found again by nametag, with an `E · THE EXCHANGE STEWARD` prompt inside 6 blocks; buy-back is not in v2.
   It needs the v3 armour inventory and the mask/Silk adapter to become canon, and the canonical
   build needs the crate question answered first (see the flag in `STEWARD_BUILD_NOTES.md`).
7. Crates as a coin sink with the 10-count and escalating ceremony (§4.6 of the spec).
8. Weaving T1–T4 with the cumulative rule; attributes/windings last.

**Then:**
9. Bellbeast → repeatable Unrung Shard source; permanent-upgrades NPC.
10. Veyra. Exchange Steward. Later, the player market.

---

## 7. Standing constraints (do not break these)

- Rooms, traversal, dialogue, encounters and the 29 repairs are preserved; room streams stay
  byte-identical unless a decision says otherwise.
- The five approved ability numbers, once reconciled (§3), are locked.
- **W and S must never move the player.** No hidden W/S menu navigation. J cycles, E confirms, Q closes.
- Never re-ship superseded content (sleeping pose, rejected bed, old lore).
- No new percentages, prices or drop rates without a decision recorded here.
- Native NPCs only; no fake matchmaking, teams or duo.
- **Distinguish browser/offline checks from native Bloxd testing.** Every claim in this document is
  offline unless it says otherwise.
- Before deleting a file, grep the tests for it.

---

## 7.1 Two bugs found in game, 2026-11-06

**`setClientOption` was called with 4 arguments; the api accepts 3.** Bloxd enforces arity
and the throw message is exact: `ApiError: setClientOption got too many arguments (4 > 3)`.
It happened inside `stTry`, so it was caught and logged — and the thing it was drawing, the
`E · THE EXCHANGE STEWARD` prompt, silently never appeared. That is the whole "no dialogue
option" symptom: the board still opens when you click the body, but nothing ever tells you
the body is there. Fixed in the Steward and in both labs (`picker`, `shop board`).

The deeper fault was the **test fake**: it accepted any number of arguments, so 195 green
checks never touched it. `test_steward.cjs` now carries a `MAXARGS` table of confirmed
signatures, refuses over-calls the way the api does, does not record a refused call as a
call, and asserts at the end that nothing was over-called. Re-introducing the bug now fails
5 checks and exits 1. **196/196.**

**Nothing else in the api surface was over-called.** An audit of every `api.*` call in the
file, with arity counts, showed the only offenders were the two `setClientOption` sites.
`openShop` with 4 arguments is correct — it demonstrably works in game.

## 7.2 First real in-game run, 2026-11-06 — four fixes

The pack loaded and the skin applied, so the CSS pipeline is confirmed end to end. Four
things were still wrong, and all four were content, not plumbing.

**1. The `E` prompt never drew.** `setClientOption` can *refuse* the styled array and return
`false` without throwing — the campaign code already knew this and retries as a plain string.
The Steward did not, and it also cached "prompt shown" *before* the write, so a refused write
was never retried. Both fixed: `stOption()` checks the return value, falls back to plain text,
and the cache is only set on success.

**2. `?` icons.** `"Lime Dye"`, `"Gray Dye"` and `"Bundle"` are not items — the shop draws its
`?` fallback for an unknown image name. Cards now use the item's *own* name when it is real,
checked against 773 names lifted from the client's own recipe table (`ST_KNOWN`), plus a
per-counter icon for the GO cards.

**3. Half-applied look.** Two classes were never styled: `ShopItemNoInput` (every card with no
text input — default flat grey `#838383`) and `ActiveMenuSideBarBodyTab` (the open counter —
default olive with gold text). Also `ShopOnBoughtInfo`, the strip along the bottom, which is a
solid `#1dd06d` green and is what `sendOverShopInfo` writes into. All three now skinned;
34 keys.

**4. A weapon on the SELL counter.** An untagged `Amethyst Sword` carries no Steward tag, so it
was classified "unwoven" and treated as a material. Gear is now recognised by name when it is
untagged (`ST_GEAR_WORDS` / `ST_ARMOUR_WORDS`), so weapons and armour go to SALVAGE, never SELL.

**Also:** a fresh world now puts the Steward down beside the first player instead of requiring
`/steward place` first. That was why a new world had no body and no prompt at all. And
`stNpcAlive()` no longer treats "the probe could not run" as "the body is dead" — that was
spawning a fresh Steward on every tick in any build that cannot report mob names.

**Tests: 206/206.** Each fix has a test that fails when the fix is reverted — the gear test
lists the offending card titles, the prompt test drives a fake client that refuses styled
arrays, and the arity guard fails if a 4-argument `setClientOption` ever returns.

## 7.3 The official ShopItem fields, at last — 2026-11-06

`bloxd.io/docs` plus the community's copy of the `ShopItem` type settle something I had
been asserting wrongly: **there is a per-item colour hook.** The full documented shape:

```
image, cost?, currency?, amount?, imageColour?, canBuy?, isSelected?,
buyButtonText?, customTitle?, description?, onBoughtMessage?, redDot?,
forceRemoveRedDot?, badge?: { text, type: "new" | "lucky" }, userInput?,
sell?, sortPriority?, hidden?
```

What that changes here:

- **`imageColour`** tints the tile. Each counter now carries its own accent — crates
  `#ffa03a`, sell `#d9bd83`, salvage `#8fa89c`, exactly the three frame colours from
  `STEWARD.html`. The *card* is still one class and cannot differ, but the tile can.
- **`badge: { text, type }`** is a real chip above the title, so the tier is no longer
  smuggled in as a `\u25A0 ` prefix on `customTitle`.
- **`isSelected`** is the game's own selected state — the chosen size card uses it instead
  of faking it with a title.
- **`amount`** draws a count on the tile; 0 and 1 are hidden by the client, which is why
  crates held show and everything else stays clean.

Still not reachable from a texture pack, and the reason 1:1 stops where it does: the panel
builds its own DOM. There is no hook for a per-counter *card* frame, no hook for a
sub-element layout (qtybar, scroll strip, search), and `:hover` cannot be expressed at all
because the compiler flattens it onto the base class. The skin is 1:1 with the design; the
*structure* is the shop's, not ours.

## 7.4 Three client options I had been faking — 2026-11-06 (build `steward-2026-11-06-e`)

Finishing `https://bloxd.io/docs/client-options` (36 options, all published) found three
keys that replace workarounds I had built. All three are now wired and asserted: **210/210**.

**1. `dialogue` — a real NPC dialogue panel.** The docs describe it as *"a line of dialogue
in the panel below the crosshair, revealed word by word with a blip in its voice per
syllable"*, taking `{ line, speakerName?, voice?, animateIn? }`, voices `soft regular dark
high-pitched gruff lively posh mechanical`. Until now he *spoke in chat*. He now speaks in
the panel, voiced `gruff`, named "The Exchange Steward", and the panel is cleared the
moment the board opens so text and shop never overlap. This is the "no dialogue option"
complaint answered at the root — the client has a dialogue affordance and we should use it.

**2. `crosshairText` — the prompt belongs under the crosshair, not mid-screen.** *"Text to
display by the crosshair."* That is the exact spot a player's eye is on when deciding to
press E. `middleTextLower` is kept as the fallback for a client that refuses this slot, and
`/steward stamp`-era auto-retry still applies: styled array → plain string per key.

**3. `inventoryColourOverride`** (`#hex`, *"background colour of the hotbar, inventory and
crafting panels; slot colours are derived from it"*). A texture pack provably cannot reach
those panels, so the hotbar was always going to look like a different game from the shop.
Join now sets `#1b2129`; `/steward theme off` restores stock. This is skin work done through
the API rather than through CSS guesses.

Also confirmed while reading: `getClientOption`, `setClientOptions`, and
`setClientOptionToDefault` takes **2** args, not 3.

## 7.5 What I still cannot do, stated plainly

*(Revised 2026-11-06 after the live DOM was supplied. The earlier version of this section
claimed the board could not be per-state styled because "the shop builds its own DOM" — the
DOM shows that was wrong: the states are classes on the card element, and they are now
styled.)*

Still genuinely out of reach from a texture pack:

- **`:hover` / `:active`** — the compiler flattens the pseudo-class onto the base key, so a
  hover style becomes permanent. Not a limitation of the shop; of the pack format.
- **A per-counter card frame.** All cards are one class set. `ShopItem.imageColour` tints
  the *tile*, not the plate. Distinguishing the three counters by frame colour needs World
  Code layout, not CSS.
- **A different mechanism.** `STEWARD.html` is a carousel that shows three cards and slides;
  the shop is a grid that scrolls. Same composition, different machine.
- **Sub-element layout** — the quantity bar, scroll strip and search box are the board's,
  not ours. (`userInput` on a `ShopItem` is the supported way to add a control to a card.)

## 7.6 The live DOM, and the five things it corrected — 2026-11-06

A capture of the running shop was supplied. It is the only ground truth in this project
that is not a guess, and it corrected five things:

1. **A card has no cost button when it has no cost.** These cards are
   `ShopItem ShopItemNoInput` with `ShopItemNoInputCost > BuyItemCostAndIcon > BuyItemCost`.
   The label inside is `ShopItem.buyButtonText`. The skin had been styling `.ItemCostButton`
   — which exists only on cards that carry a `cost`, i.e. never on the Steward's crates. The
   visible cost row was therefore **unstyled**. Now `.BuyItemCostAndIcon` / `.BuyItemCost`
   are styled and the row reads as a chip.
2. **`.Selected` is not a hotbar class.** It is the game-wide "this one is chosen" marker
   (world cards, skyblock cards, pet drops, replay markers). A background there repaints the
   entire client. It is now a gold ring only — gold is already the game's own selected
   colour, so it is consistent everywhere instead of correct in one place.
3. **The 3-up grid needed the rail measured, not guessed.** The rail is content-sized; a
   `.10em` tracking widened it 218px→327px and shrank every card 307px→163px. The preview
   now measures and fails loudly if the rail moves again.
4. **`Dialogue` / `DialogueSpeaker` / `DialogueLine` exist** and are what the `dialogue`
   client option draws (`11.*.chunk.css`). They are now styled, so the panel he speaks in is
   the Steward's own voice plate rather than the client's blue-grey default.
5. **`CrosshairText` is positioned by the client** (`left:50%; top:50%; margin-left:2rem`)
   to sit just right of the crosshair. Styling text only — no position — is what keeps it
   there.

Consequence for the pack: **47 classStyles keys, every one traced to a class in the client
bundle**, no lossy selectors (`python3 tools/css_compile_check.py`), and a before/after
render built from the real markup (`HOLLOWREACH_SHOP_LIVE.html` / `.png`).

Also fixed in code, from the same capture:

- **A sealed card now says why.** At 0 coins all four crates are `SEALED` — correct, but the
  card gave no reason. The description now carries `· short N coins`, which is the shop's
  only text channel for the design's `.need` chip.
- **`/steward grant <coins>`** (owner only) exists so the buyable state can actually be
  seen; without it the first thing anyone sees is four sealed cards.

## 8. Verification honesty

Everything built this session is checked **offline only**: Campaign 28 transform 40/40, picker lab 50/50,
shop board 76/76, Steward 210/210, plus `node --check` on every artifact. The picker and shop-board labs are driven by a
fake api that records calls; they prove *sequence and arithmetic*, not appearance.

The one thing with real visual proof is the **shop skin**: `HOLLOWREACH_SHOP_SKIN_PREVIEW.html` renders
Bloxd's actual shop class names and stylesheets in a headless browser, twice — default and re-skinned —
and the screenshot was checked by eye. That proves the CSS does what it says **given that DOM**. What it
does not prove is that the live shop builds exactly that DOM in every state (text-input items, badges,
user-input variants were not exercised).

**Nothing from this session has been pasted into a world**, and the following are unverified: mesh
allocation, slab orientation, real custom-button behaviour, whether
`sendOverShopInfo` draws the green bar, icon-name coverage, mobile layout, physics, NPC spawning, DB
quotas and chunk streaming.

---

## 9. File inventory

**Campaign**
`HOLLOWREACH_CAMPAIGN_28_WORLD_CODE.js` (paste) · `HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js` (base, in `uploads/`)
`patch_campaign28.py` (regenerate, `--without` to drop a patch) · `test_campaign28.cjs` · `campaign28_patch_report.json`

**Exchange Steward v2 (built, standalone)**
`HOLLOWREACH_STEWARD_WORLD_CODE.js` (paste, NPC + board) + `test_steward.cjs` (**196/196**) + `STEWARD_BUILD_NOTES.md`
`STEWARD.html` — the design study: the three counters as the player sees them.
`HOLLOWREACH_SHOP_SKIN_PREVIEW.html` / `.png` — the game's own shop DOM, Bloxd default vs this pack's CSS.
`tools/build_shop_preview.py` (rebuild it) · `tools/css_compile_check.py` (compile emulator) ·
`tools/bloxd_classes.json` (8,852 proven class names).

**Steward, final for this pass.** No difficulty tiers; four crate tiers always buyable; sell =
materials→coins, salvage = gear→thread, both lists filtered with written empty states; every purchase
is a two-press, 3-second confirm; ×1/×5/×10/×50; cards you cannot afford render different artwork and
a rust SHORT badge; empty counters are a message panel, not a dead card; the panel scales to the window
instead of re-flowing; **no 3D transform anywhere** (that was silently killing clicks on the first
card — `tools/hitcheck.py` now guards it). Status lines are plain English. Crates carry the amber
identity by icon ramp + ■ badge, since the shop API has no styling hook.

**Steward, later same day.** Cards stopped forecasting losses (plain price + loot, as asked). The
crates counter gained a **×1 / ×5 / ×10 size chooser** — in the lab it is a segmented control above the
carousel, in the World Code it is three `SIZE` cards because the shop API has no stepper; the basket
re-prices, the arm key includes the size, and changing size clears any armed confirm. Cards the purse
cannot cover now render **different artwork** (desaturated palette + rust `SHORT n` badge on the art)
instead of the same gold picture with a dead button.

**Steward, 2026-11-06 — two rules changed.** Difficulty tiers (`CALM/BRAVE/DREAD/NIGHTMARE/TORMENT`)
and the Flawless Torment gate are **removed**. Crates are UNCOMMON / RARE / FINE / FLAWLESS and every
one of them is buyable at all times; only an empty purse greys the press, and the card writes the
shortfall. **Sell = materials → coins. Salvage = gear → thread.** Both lists are filtered, not just
sealed, and each has a written empty state. Every crate card names the expected loss
(`2,000 in · 30–80 thread out · ~1,300 back, ~700 gone`). Four screens verified in a real browser:
counters, crates, sell, salvage. Residual polish (not blockers): the four-card row is edge-faded and
horizontally swipeable, which is intended, but the FLAWLESS card's three-line description rags.

**UI labs**
`HOLLOWREACH_SHOP_BOARD_LAB_WORLD_CODE.js` + `test_shop_board.cjs`
`HOLLOWREACH_PICKER_LAB_WORLD_CODE.js` + `test_picker_lab.cjs`
`SKILL_PICKER_MOCK.html`

**Documents**
`HOLLOWREACH_FORWARD.md` ← **this file** · `HOLLOWREACH_3_CHAPTER_SPEC.md` · `HOLLOWREACH_ECONOMY_SPEC.md`
`BLOXD_UI_DECOMPILED.md` · `CAMPAIGN_28_HANDOFF.md` · `AUDIT_CAMPAIGN27_2026-11-06.md`
`MOONWEAVER_MASTER_DOCUMENT.md` (lore/rooms reference) · lore files · room-design ledgers

**Texture pack, rebuilt on real filenames (2026-11-06).** Every tile shipped with a Title Case
name (`Stone Bricks.png`) and Bloxd matches **exactly** — the real default pack is snake_case
(`stonebrick.png`). All 21 tiles were being silently ignored. Fixed against the 2,074-name tree
from the official repo; 20 verified, `Cobblestone.png` deleted (no such file exists upstream).
Also settled the CSS compiler: selectors are **flattened to their last class**
(`.HotBar .HotBarItem` → `classStyles.HotBarItem`), proven from a published pack's compiled
`_json` mirror, so rules must be flat.

**Pack folder format corrected (2026-11-06).** The pack shipped with a `pack.json` at its root
and the client rejected the whole folder — *"Invalid Texture Pack Folder"*. The folder parser
in the live bundle throws on any root entry whose name is not one of
`textures / models / skyBoxes / css / animations`; `pack.json` is not one, so nothing was read
at all. **A folder texture pack has no manifest** — the `pack.json`-shaped data in published
packs is the compiled server-side form (`_json/*.json`, base64 overrides), not an input. The
pack is now just the five folders, renamed `Hollowreach` (the folder name *is* the pack name),
and `tools/validate_pack_folder.py` reproduces the client's parser exactly — allowlist, one-root
rule, zero-byte filter, CSS regexes — so a bad entry is named instead of being silently fatal.

**Shop skin (2026-11-06).** The blocker on the in-game menu is gone — not a class dump, a real read
of the client bundle. `static/js/v98qt8.19.51d79142.chunk.js` is the shop component and
`static/css/v98qt8.19.a36914e0.chunk.css` its default look; ~30 shop classes recovered
(`ShopBody`, `ShopItems`, `ShopItem`, `ShopItemNoInputCanBuy`, `ShopItemNoInputSelected`,
`ItemCostButton`, `ShopCurrencyDiv`, `MenuSideBar*`, …). `css/hollowreach.css` is now a full skin —
30 flat rules, no pseudo-classes, three states from the game's own classes. Verified by
`tools/css_compile_check.py` (flat-key emulation + 8,852-name proof set): *no lossy selectors*.
Visual proof: `HOLLOWREACH_SHOP_SKIN_PREVIEW.html` renders the game's own shop DOM before/after.
See `TPACK_GUIDE.md`.

---

## §7.7 — five more limits, measured on 2026-11-06

Found by fixing the World Builder overflow and rebuilding the shop card against
`STEWARD.html`. All five are facts about the client, not opinions.

**1. A pack card's height is fixed, and stacking a card overflows it.** The
client sizes `.ShopItem` for its own *row* layout. A pack that turns it into a
column (art on top) needs ~90px more height than the box has, and the excess is
painted outside the card — over the row below. This is why the World Builder
palette's text fields and `EXECUTE` buttons spilled. `height: auto` on
`.ShopItem` is the fix, and it applies to every shop menu in the game at once,
because there is no per-menu class to target.

**2. The property allowlist is 108 properties.** The compiler validates each
declaration against a fixed map in module 1238 and drops anything else. The full
list was extracted this turn; it contains no `::before`/`::after`, no
`clip-path`, no `-webkit-line-clamp`, no `content`, no `cursor`, no `hover` of
any kind. Practical consequence: the client's "new" badge has a triangular notch
cut with an `::after`, which cannot be removed — so the badge was hidden rather
than restyled, and the tier moved into the description.

**3. The grid class is shared, so the column count is a game-wide decision.**
`repeat(3, 1fr)` in one shop menu is `repeat(3, 1fr)` in the World Builder
palette. `repeat(auto-fill, minmax(11rem, 1fr))` is the compromise: three across
at the shop's own width (~203px cards, against the design's 186px), fewer across
in a narrow window, and no crushing.

**4. The item tile is a percentage box, so it can be scaled from CSS.** `.BlockItem`
is `width: 40%` of `.ItemWrapper`, which fills `.ShopBlock`. Widening
`.ShopBlock` therefore scales the whole isometric cube with no risk to the
projection. That is how the object filled the art band instead of floating as a
small cube in a wide card.

**5. An item's count is drawn at 140% of the tile column's font size.** Inside
the shop's tile column that is ~90px; inside a hotbar slot it is fine. So a count
badge is safe on the hotbar and dangerous on a card — `.ItemAmount` now sets an
absolute `font-size`, and the Steward's cards carry no count badge at all.

---

## §7.8 — making an NPC move, and let go of the key

Researched on 2026-11-06 against `bloxd.io/docs` (Markdown mirrors: `mob-settings.md`,
`mesh-entities.md`, `entity-settings.md`, `client-options.md`, `how-to-interactable-npcs.md`).
These supersede anything guessed from the client bundle.

**1. A mob animates through its AI state, not through an animation call.** There is no
"play walk cycle" API for a mob. The engine animates the rig while the mob is *in* a
walking state, so the animation is a consequence of the state:

| state | what it does | params |
|---|---|---|
| `idle` | stood still, still aware | `null` |
| `turning` | picks a new facing at random | `null` |
| `walkingToPosition` | walks to a coordinate, stops inside `stoppingRadius` | `{ pos }` |
| `watching` | stood still, looking at a lifeform | `{ targetId }` |

`setMobAiState(mobId, state, params, opts)` — the 4th argument is `{ hold: true }`, which
stops the mob's own AI from wandering off after a few seconds. Without `hold` a shopkeeper
walks away from his own shop.

**2. `disabled` is the state that freezes everything.** The docs define it as stood still,
no awareness, "will not even react if provoked". That is what the previous build set, which
is why he never animated and never turned. Use `idle` for a body that should stand still
and still be alive.

**3. There is no pathfinding hook, but `api.setPosition(eId, x, y, z)` exists** (documented
under Mesh Entities, "set entity position using setPosition"). A body that must be put
somewhere exactly can be moved; a body that should *look* like it walks has to use
`walkingToPosition`, because `setPosition` teleports with no walk cycle.

**4. Movement is tuned with mob settings, not code**: `baseWalkingSpeed` (3.5 is the
example value; a shopkeeper wants ~1.5), `stoppingRadius` (0.5), `territoryRadius`,
`walkingSpeedMultiplier`, `chaseRadius`.

**5. The native interact prompt is an entity setting, not client text.**
`setTargetedPlayerSettingForEveryone(eId, "interactable", true, true)` makes the entity
aim-to-pick and fires `onPlayerAltAction` with it as the target;
`(eId, "interactionPrompt", "Talk", true)` replaces the label, and **the engine draws the
key glyph itself**. This is better than writing `crosshairText` by hand: the client owns the
key, hides the prompt on touchscreens (where a tap needs no prompt), and rejects native
action packets for interactable entities. Write what interacting *does*, not which key.
The 4th argument is `includeNewJoiners` — without it, players who join later get nothing.

**6. A name tag is `nameTagInfo`: `{ content, subtitle, backgroundColor,
subtitleBackgroundColor, border, healthbar }`.** Two lines, styled, per entity. That is the
plate in the reference screenshot (title, then a smaller subtitle), and it replaces writing
a bare `name`.

**7. Dialogue `line` is a plain string or `TranslatedText` — but `[[Item Name]]` renders
that item's icon inline.** So an inline picture is possible in a dialogue line by naming a
real item; it is not possible to colour individual words. `speakerName` accepts
`CustomTextStyling`, so a portrait + name can be styled. `animateIn: true` is the
word-by-word reveal with the voice's per-syllable blip.

**8. A dialogue line never expires on its own.** "A line stays up until it is replaced or
hidden." World code therefore has to hide it — otherwise the greeting sits under the
crosshair for the rest of the session, over the hotbar and over the board.

**9. There are no humanoid emote clips.** The built-in clip catalogue (extracted from the
client) has `humanoid.walk_arms / walk_legs / walk_bob`, `attack_swing / claw / pound /
slam`, `flinch_torso / flinch_no_torso`, `sleep_legs` — and gestures like `head_wave`,
`neck_nod` and `tail_sway` belong to the *quadruped* rig. So a waving shopkeeper is not
available; a walking, turning, head-following one is.

---

## §7.9 — authored animations, and the first screen

**1. `animateEntity` takes an `AnimationSchema`, not only a clip name.** This is the
difference between "he borrows a walk cycle" and "he makes the gesture I designed":

```ts
AnimationSchema = {
  animationDurationMs: number
  loop?: boolean | "hold-on-last-frame"
  nodeAnimations?: Record<NodeName, { timeline: KeyframeSchema[] }>
}
KeyframeSchema = { timeFraction: number, rotation?: Point, position?: Point }
```

Rotations are **radians**, positions are mesh-local units (0,0,0 = rest pose), and
`timeFraction` runs 0→1 across the duration. Humanoid nodes are `TorsoNode`, `HeadMesh`,
`ArmLeftMesh`, `ArmRightMesh`, `LegLeftMesh`, `LegRightMesh`. A Blockbench animation also
works, but with different units — seconds not ms, degrees not radians, x-axis mirrored —
so mixing the two silently animates backwards. Prefer the native schema.

**2. Blend-out is free.** Docs: a one-shot clip "blends back out when it ends". So a
gesture whose timelines start and end at rest needs no undo, no timer and no second call.
That is why every authored timeline above begins and ends at `[0,0,0]`.

**3. One animation per body at a time.** `animateEntity` replaces rather than layers
unless the clip sets `override_previous_animation`. Two gestures fired in the same beat
means the second wins.

**4. A shop menu is a flat list of categories, so a "first screen" is just another
category.** There is no nested-menu concept, so the chooser is a real category whose cards
open the others via `openShop(id, false, cat, true)`. The purchase callback receives the
category the *card* lives in, so a door card is identified by its key prefix
(`stand:`), not by its category — checking `category === hub` would also catch nothing
useful once the board switches.

**5. Doors cost nothing and must never touch the wallet.** A navigation card is a card
like any other, so it arrives through `onPlayerBoughtShopItem` with `cost: 0` and
`canBuy: true`. `cost: 0` renders no price and leaves the plate to `buyButtonText`, which
is how the plate can read `OPEN COUNTER` / `BACK` instead of a number.

---

## §7.10 — putting your own art on a shop card

**The chain that works, and the only one.** A card's picture is `.BlockItem`: three divs
with a PNG background, projected into an isometric cube by the client's CSS. `ShopItem.image`
must be a real item name and `imageColour` only tints it. The API has no image slot. So the
only way to get a drawing onto a card is:

    block name in the world code  ->  texture file in the pack  ->  the card's cube

**Overriding a texture changes that block everywhere**, world included, so the choice of
block is the whole cost. The nine used here are `compressed_messy_stone` and its five
deeper siblings (crafting intermediates), `carved_messy_stone`, `snowy_messy_stone` and
`chalk_bricks_black` — decorative or deep-craft, never something a player builds with.
`Chest` was used first and was wrong: it repainted every chest in the world.

**Texture keys are not derivable from block names.** `Black Chalk Bricks` is
`chalk_bricks_black`; `Mossy Messy Stone` has no `mossy_messy_stone` texture at all (it
draws from the mossy stonebrick set). A key that does not exist silently does nothing, so
every pair is asserted in the test suite against `default/textures/` in
`Bloxdy/texture-packs`, and the pack is validated for file presence.

**Icons only exist with the pack applied.** Without it the same blocks draw their stock
textures. That split is deliberate: appearance is the pack's job, behaviour is the
code's.

## §7.11 — the grid's minimum track can overflow the panel

`minmax(11rem, 1fr)` sets a floor the container may not be able to honour. The shop panel
is ~880px and the rail ~215px, leaving ~640px: three 176px tracks plus two 16px gaps is
592px and fits — until the rail widens or the window narrows, at which point the tracks
stay at their minimum, the grid overflows sideways, and the scroll well clips the cards
mid-word. `minmax(min(11rem, 100%), 1fr)` cannot exceed the container, so the floor
collapses instead. Measured at 880/1100/1500px: zero clipped cards, zero cards off the
right edge.

## §7.12 — a styled name tag is worse than the default one

`nameTagInfo` accepts `content`/`subtitle` with colours, but in game it renders as a
full-size plate around small tinted letters — a big empty box above the NPC. The engine's
own name tag is bolder, correctly sized and legible from further away. Style the *board*;
leave the name tag alone.

## §7.13 — what the live screenshots taught, 2026-11-08 (build `steward-2026-11-08-l`)

Four of these cost a redraw or a re-render. They are written down so they are not
re-learned.

**1. The card icon is the WHOLE texture, drawn three times.** `.BlockItem` is the top
quad, `.BlockItem2` and `.BlockItem3` are the two sides, and each one has
`background-size: 100% 100%` against the same PNG. Two consequences follow, and the
first draft of the icons got both wrong:

- anything dark in the middle of a texture appears three times — once per face — and the
  block reads as a hollow wireframe, which is what "textures shit" was looking at;
- anything directional (a chevron, an arrow, a letter) is mirrored on the side faces and
  turns into noise. Every icon has to be symmetric or the projection will break it.

So the rule for this art: **fill the face with the object's own colour and cut dark
detail into it.** A bright emblem on a dark field is the one thing that cannot work.

**2. The card's plate is a flex child with no `order`.** `ShopItemNoInputCost` is emitted
first, so with `.ShopItemLeft { order: 1 }` and `.ShopItemRight { order: 3 }` it sorted
ahead of the artwork: "OPEN COUNTER" sat above the picture on the live board. Nothing in
the CSS looked wrong, because nothing in the CSS was wrong — a band was simply missing its
`order`. **If a live board disagrees with the preview, suspect a missing `order` before
suspecting a selector.**

**3. Render the preview at the width the player actually gets.** The board was 880px in
the preview and ~1313px live. At 880 the `auto-fill` grid chose four columns and looked
correct; at 1313 it chose six and clipped the last card. Every previous fix "verified in
the preview" was verified at the wrong width. The preview iframes are 1330px now, and the
floor is `20rem` — three columns of 424px at that width.

**4. The dialogue panel was empty because only half of it was ever set.** The
`dialogue` client option takes `{ line, speakerName, voice, animateIn }`. The code set
`speakerName` and never set `line`, so the client drew a large black plate with a small
gold heading and nothing in it — the "wtf am i looking at" screenshot. There is no error
for a missing `line`; it simply renders empty. When a client option draws chrome but no
content, check for one missing key before assuming the option is unsupported.

**5. `String(obj)` is not a fallback value.** `setClientOption` can refuse a styled value
and return `false` rather than throw; the world code retries the same key as a plain
string. For the dialogue the plain-string retry was sending `"[object Object]"`. The
fallback now unwraps `{ line }` first. Any option whose value is an object needs the same
care, or a picky client gets one line of nonsense.

**6. Maverick is not a mob.** `maverickDialogue1_1…` exists 27 times in the client bundle
as *strings* — he is a character in Bloxd's adventure mode, not something world code can
spawn. The spawnable named humanoids are `Armour Collector`, `Furnace Knight`,
`Lil Knight`, `Bobino Musculino`, `Capitano Explovissimo`, `Lord Vulcan`, `Glass Bro`,
`Desert Fennec`; the plain `NPC` takes one of ten `variation`s. When someone asks for a
character "like X", the honest answer is the closest spawnable body plus a one-line
command to change it, not a claim that X is there.

## §7.14 — the name plate and the E box are the engine's, 2026-11-09 (`steward-2026-11-09-a`)

Both were asked for against a reference screenshot of a lobby NPC wearing
**Base Skins / Customise your base** and an **E · Customise Base** prompt. Neither is
something a pack can draw, and both have one sharp edge.

**1. `nameTagInfo.content` and `.subtitle` are ARRAYS of `StyledText`, never strings.**
`StyledText` is `{ str, style? }` and the field types are `StyledText[]`. A bare string
is accepted by the settings API and then renders as a big empty tinted plate: the client
has a background to paint and no text node to paint in it. This is the second time that
exact failure has cost a round trip, so it is written down: **if an entity tag looks like
an empty coloured box, check for `content: [ { str } ]` first.**

**2. The in-world name tag has no DOM.** `.TextFromServerEntityNameTag` and `.NameTagTrim`
exist in the stylesheets but they belong to *menu* name previews; the tag over a live
entity is drawn in 3D. So there is no CSS hook, no `::after`, no class to restyle — the
whole plate is `nameTagInfo` in World Code, and the only styling vocabulary is the five
keys the type allows (two background colours, a border, `minLighting`, and per-run
`style`). Do not promise pack work on it.

**3. The E box is a node pair, and only half of it is ours.**
`.CrosshairText.InteractPrompt` (`display:flex; align-items:center; gap:.4em`) holds
`.KeyboardButtonRepresentation` — the key cap, with the glyph chosen by the *client*:
`E` on desktop, the player's bound interact key, and **nothing on a touchscreen**, where
the docs say a tap needs no prompt and the interaction fires anyway. `.TextFromServerKeyBinding`
is the label, and it comes from `interactionPrompt`. Two consequences: the label must
describe the **action** rather than the key (the key is not always `E`), and it must be a
**plain string**, because a refused styled value is a silently invisible prompt.

**4. `interactionPrompt` also makes a "click him" affordance honest.** The engine's
interact and `onPlayerAltAction` are the same path, so a player who presses E and a player
who right-clicks the body both arrive at the same handler — which is why the dialogue
advance and the counter door can live in one function and one debounce.

## §7.15 — spend items nobody holds, and animate by swapping `image` (2026-11-09, `-b`)

**1. The card-art slot should be an item a player will never own.** Our first two attempts
put the drawings on `*_messy_stone` blocks, which are buildable: a wall made of compressed
messy stone turned into crates. Vanilla lobbies spend **rare fish** instead — a player has to
fish one up before they ever see it, and repainting it costs them one icon in a bag. That is
the rule from now on: **if a texture override would change something a player builds with or
carries by default, it is the wrong slot.**

**2. The texture key is the item's `textureInfo`, and it cannot be derived.** The client's
catalogue — 534 entries, `"Item":{ displayName, type, textureInfo }` — is the authority;
`.docs/items.json` is the dump. `Shadow Darter` → `darter_shadow`, `Alpha Moon Strongfish` →
`alpha_moon_strongfish`, `Coelacanth` → `coelacanth`. Guessing produces a silently stock
icon, so every pair is read out of the catalogue at test time, not typed by hand.

**3. Animation is a strip of textures with one frame each.** `ST_FRAMES` holds the item names
in order and the tick swaps the card's `image`. The swap must go through
**`updateShopItemForPlayer(playerId, categoryKey, itemKey, { image })`** — it changes an
existing item's properties in place. `createShopItemForPlayer` would replace the item, and a
re-render every 220 ms is exactly the flicker the reference strip avoids. Vanilla runs dozens
of frames; four is enough to prove it in a shop card and cheap enough to leave running.

**4. A per-frame image swap needs a guard for the lobby that cannot do it.**
`updateShopItemForPlayer` throws if the item does not exist, and a lobby without the method
throws on every tick. Both are checked before the first call (`stSpinCan`), and the command
says which of the two you are in rather than pretending the coin is turning.

**5. Guard the identity, not just the shape.** The glint call takes a `playerId` inside a
loop; closing over the loop variable without an IIFE sends every frame to the last player.
The same trap as the shop renderer — the same IIFE fixes it.

## §7.16 — pacing, and a state-cleanup bug that hid itself (2026-11-09, `steward-2026-11-09-b`)

**1. A greeting is a first-time event.** Six lines is a good introduction and a terrible
doorstep: the same script on the fifth pass through is half a minute of standing still.
The fix is a per-player `heard` flag — full script once per session, one line after that.
Anything with a script longer than two lines needs that distinction or the charm becomes an
obstacle.

**2. Never talk over your own UI.** The board owns the bottom of the screen and the
dialogue panel draws in the same place. Proximity now returns early while the board is
open. One `if` between "conversation" and "two panels fighting".

**3. The cleanup went in the wrong function, and it was invisible.** The `heard` flag was
deleted inside `stDialogueClear` — the function that hides the panel — so every hidden line
also erased the memory of the meeting. Nothing errors, nothing logs, the second greeting
just never shortens. **Player-scoped state must be cleaned in `onPlayerLeave`.** If a
per-player flag "does not persist", check whether the hide path is clearing it.

**4. A last line that stays up needs a number.** `dialogue` never expires on its own, so
world code has to hide it. Five minutes was the first value and it is a trap for an AFK
player; 45 s plus "clear on walk-away" and "clear on board-open" is right.

**5. A guide is state, not text.** The four steps advance on actions (walked up, finished
talking, opened a counter, completed a trade) and are stored in the player's record, so a
returning player is not taught again. The trap: a quantity chip also "succeeds", so the
trade check keys on the card key prefix (`crate_`, `sell_`, `salv_`), not on "no error".

**6. Two pastes, two Stewards.** Pasting over a running world leaves the old callbacks
alive, so the player gets a duplicate body and a doubled HUD. The build stamp in the lobby
db turns that into a sentence in chat, and `/steward clean` despawns the duplicates. Any
world code that spawns an entity should be able to answer "how many of these exist?".

## §7.17 — `main.js` is the stylesheet manifest, and the phone has no CSS at all (2026-11-09)

**1. The client's CSS is enumerable, and I had been guessing it.** `v98qt8.main.<hash>.js`
contains `miniCssF`, the chunk → content-hash table:

```js
miniCssF = n => "static/css/v98qt8." + n + "." +
    { 8:"778d5e31", 9:"91d7639d", 10:"c8047890", 11:"f008ea13", 13:"299e9fd7",
      14:"60dbc721", 19:"a36914e0", 20:"d0b73a3f", 21:"095132f8", 23:"3a7479c5",
      … 203:"8317284a" }[n] + ".chunk.css"
```

That is **21 chunks plus main.css**, and until now everything in this project was checked
against **four** of them — the ones I happened to have open when the shop DOM was first
captured. Every "class has proof in the client bundle" result was therefore proof against a
sample. `tools/build_css_index.py` now reads that table out of the live bundle, fetches all
23 stylesheets into `.docs/css/`, and writes the class → chunk index. **4367 distinct class
names**, all of them evidence; the proof set the compiler check uses is that index, not a
hand-curated list.

**2. The phone is not styled by any of them.** Searching all 23 stylesheets for
`Phone`, `PhoneApp`, `Messages`, `Jobs`, `CarApp`, `HomeScreen`, `CustomButton`: **zero
matches**. So the reference lobby's phone screen is not a client component we can borrow a
single class name from — it is that world's own construction, sitting on top of whatever the
client gives it. Building one means building it from nothing: own nodes, own layout, own
state, and a touch surface the API does not expose (there is no pointer input into the game
UI; the only player input is the engine's own keybinds and the two callback hooks). This is
worth writing down precisely because "the phone works lol" makes it sound like a feature
sitting in the client waiting to be turned on. It is not.

**3. What the manifest did confirm.** The classes this pack actually uses are spread across
exactly the chunks I had: `ShopItem`/`ShopBody`/`MenuSideBarBodyTab` in **19**, the crosshair,
key cap, `MiddleTextTop` and `NameTagTrim` in **9**, `Dialogue`/`DialogueSpeaker` in **11**
and **9**, `KeyboardButtonRepresentation` in **9** and **main**, name tags in **main**. The
skin was built on the right four chunks — by luck of which ones the capture exposed, not by
knowledge of the manifest.

**4. Two selectors did not survive the wider net.**
`.MenuSideBarFooter` had no evidence anywhere — not in any stylesheet, not in the recorded
DOM, not in the JS — and was removed. `.BuyItemCost` is emitted by the shop renderer but has
no rule of its own, so a stylesheet scan cannot prove it; it is now on a **second proof
tier** (`tools/bloxd_classes_dom.json`), one line of evidence each, for classes the client
emits but never styles. Two tiers beats one list that gets quietly padded.

## §7.18 — the mechanism, reconstructed (supersedes §7.15)

`HOW_TO_DRAW_WITH_ITEMS.md` is now the authority on how the reference UI is built, with the
bundle's own code paths behind each claim. Four corrections it forced:

1. **`api.setDirectionArrow(playerId, id, [x,y,z], text, showDistance, style)` exists.** The gold
   quest arrows are that call — a chevron at the screen edge when the target is off-screen, a dot
   when on-screen, label supports `CustomTextStyling`, re-callable with the same `id`, cleared
   with `clearDirectionArrow`. §7.15 recorded them as world-space billboards; wrong, and the real
   API is cheaper.
2. **No custom-button API.** `CustomButtonsType` is declared in `types.md` and referenced by no
   function in `api-reference.md`. The "phone = CustomButton pane" note was wrong twice over.
3. **Items render FLAT; only blocks are cubes.** `Yi()` checks
   `itemsClient[itemName].itemTexture` *before* building `.BlockItem/.BlockItem2/.BlockItem3`, and
   `ItemTwoDRepresentation` routes plain items to a flat sprite. So all pack art on fish/arrow
   slots must be **full-bleed squares**, and `build_shop_preview.py` — which renders those tiles
   as cubes — is **misleading and must be fixed** before it costs a test.
4. **Frame count is an item budget, not a render budget.** One frame = one item key. 79 fish + 22
   arrows = ~100 free slots, which is why 50+ frames is normal in the reference and why 4 frames
   was never a limit of the client.

Also newly established: `{icon:"<item>"}` in **any** `CustomTextStyling` renders that pack texture
inline (`TextFromServerIngameItem`), square, sized by `fontSize`, tinted by `style.color` — so
name tags, dialogue, `middleTextTop` and descriptions are all **sprite surfaces**, and tinting
multiplies one texture into many variants for free. `ProgressBar` and `StyledKeyBinding` render
inline the same way.

**Queued, in order:** (1) fix the preview's flat-vs-cube bug so preview == game; (2) run the
20-minute two-tile patch test in a scratch world (§8 of the new doc); (3) only if that passes,
build `ST_REVEAL` — the crate opening in the card, ~50 frames at 50 ms, per buyer, grant at frame
40.
