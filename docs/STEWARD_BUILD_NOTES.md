# Exchange Steward — v2

**Files**
`HOLLOWREACH_STEWARD_WORLD_CODE.js` (paste into a world) · `test_steward.cjs` (**146/146**)
`STEWARD.html` (the design study — what the player sees, with the real inventory feeding the lists)

One NPC. Three counters. Nothing else. **He is now a body in the world, not a chat command.**

| | |
|---|---|
| file size | see `wc -c` — 27 KB, far under the 512,000 B ceiling |
| spawn | `api.attemptSpawnMob("NPC", x, y, z, { name, variation, playSoundOnSpawn:false })` |
| identity | his nametag — found again after reload by scanning `getEntitiesInRect` |
| placement | lobby db key `hollowreach_steward_npc_v1` (`{x,y,z,yaw,name,variation}`) |
| prompt | `middleTextLower` → **E · THE EXCHANGE STEWARD** within 6 blocks, polled every 250 ms |
| reach | the **click** is the proof; refused only past 24 blocks, with the distance printed |
| chat | `steward` opens the board from anywhere (test hook) |
| commands | `/steward place` · `where` · `remove` · `skin <one of the nine built-in variations>` |

| Counter | Category key | One card per | Money |
|---|---|---|---|
| **Buy Crates** | `hr_stew_crate` | crate `crate_1..4` | 2,000 / 8,000 / 25,000 / 80,000 |
| **Sell materials** | `hr_stew_sell` | filled slot, **materials only** | floor = `base[kind] × tier + thread × 6` |
| **Salvage gear** | `hr_stew_salv` | filled gear slot | **thread**, `max(1, floor(thread × 0.5))` |

Navigation is the `go:` cards — the same trick as the six-screen shop-board lab, so the panel needs no
new UI concept and the player never has to learn a second menu dialect.

---

## 1. The inventory is real, and the API is already in your build

The question was "can it display items from the person's inventory". Yes — and not with a new API.
`uploads/MOONWEAVER_CHAPTER_I_ONLY_WORLD_CODE.js` already calls all four functions:

```js
api.getItemSlot(id, slot)                    // → { name, amount, attributes } | { name: "Air" }
api.setItemSlot(id, slot, name, count, {     // the write side, with the stamp
  customDisplayName, customDescription,
  customAttributes: { hr6: "…" }
})
api.getHeldItem(id)?.attributes?.customAttributes?.itemId
```

The slot-47 unmanaged-equipment guard is in Chapter I as well, which is why the Steward refuses
unstamped gear in slot 47 instead of inventing an owner for it.

**What the Steward scans:** slots **0–9 and 47**. Ten hotbar slots plus the one equipment slot. That
is the whole inventory surface Chapter I manages; anything elsewhere is not the Steward's business.

**How an item identifies itself:** the item's own record rides on
`attributes.customAttributes.hr = { id, kind, label, tier, thread, winding }`. The Steward never
guesses from the vanilla item name. No `.hr` record ⇒ the card reads **UNWOVEN · cannot be sold** —
byte-for-byte the same refusal Chapter I makes, so a player who learns it once has learned it twice.

**Card per slot, not per item type.** Two identical Needles in slots 0 and 1 are two cards with two
prices, because they are two different objects in the world. Selling one must not silently sell the
other, and the key (`sell_0`, `sell_47`, `salv_0`) is the slot, so it can't.

---

## 2. The three counters, in the player's words

**Buy Crates** — 2,000 / 8,000 / 25,000 / 80,000. Every description states the expected return
(≈1,300 / 5,000 / 16,000 / 50,000) so the negative EV is visible before the press, not after. Crate 4
(FLAWLESS) is sealed below Torment: `canBuy:false` **and** a sentence naming the unlock.

**Sell materials** — **coins, and materials only.** A weapon or a piece of armour is *not* a coin sale; it is
a salvage. Gear still appears in the list, sealed, with the button reading `SALVAGE IT` and the footer saying so —
better that the player sees the sword and learns where it goes than that it silently vanishes from the list.
Materials, shards and odds and ends sell at the floor. **Buy-back is not in this build** — `ST_BUYBACK = 1.25` is declared and
deliberately unused, reserved for the v3 board; v2 never sells anything back to the player, and the UI
says so rather than implying a safety net that isn't there. Boss materials sell, but the card adds
*keep these for weaving* — 12 coins is never worth a shard.

**Salvage gear** — **thread, and gear only.** Weapons and armour break down into `floor(thread × 0.5)`,
minimum 1, and the card names both sides: *"yields 7 thread · 8 thread lost"*. The loss is still stated —
a mechanic that hides its cost is a trap — but the reward is a **material**, not coins, which is the whole
point of the counter being separate from the exchange. Materials and boss materials are refused with the
reason on the card. Two presses, 3 s arm window (`ST_ARM_MS = 3000`).

---

## 2a. The two counters do different jobs

This is the rule the build now enforces, because it was wrong before:

| | sells for | refuses |
|---|---|---|
| **Exchange (Sell materials)** | **coins** | weapons, armour |
| **Salvage** | **thread** (the material) | materials, boss materials, consumables |

Coins are the wallet; thread is the weaving material. One counter converts *things* into money, the other
converts *gear* back into the material that gear is made of. Neither does the other's job, and the tests
assert both directions — `sell_0` (a weapon) must be `canBuy:false` with a `SALVAGE` instruction, and
`salv_2` (thread) must be `canBuy:false` with "materials are sold, not broken down".

## 2b. The NPC — one body, one board

Talking to him is `onPlayerAltAction(id, x, y, z, block, target)`: if `target` is his mob id, the board opens.
`onPlayerClick` is wired the same way as a fallback. Nothing opens on join any more — a shop that opens itself
was a demo, not an NPC.

Five rules the tests enforce:

1. **Find before spawn.** Scan `getEntitiesInRect` ±6 for an entity named exactly *The Exchange Steward*.
   Re-pasting the code must not clone him; a differently-named NPC must not be mistaken for him.
2. **Refuse loudly, retry quietly.** `attemptSpawnMob` returns `null` while chunks load. The tick retries once
   a second, warns at most once, and never spams chat.
3. **He cannot be hurt.** `setMobAiState(id,"disabled",null)`, `hostilityRadius 0`, `attackDamage 0`,
   `knockbackReceivedMultiplier 0`, and `onPlayerDamagingMob` returns `'preventDamage'` with a line of dialogue.
4. **The click is the proof of proximity.** You cannot right-click a body from across the world — the game
   made you walk over — so there is no 5-block veto to get stuck on. Distance is measured to the **live body**
   when the build can report it, the saved block is treated as a hint, and a drifted record is healed to where
   he really stands. Refusal only past 24 blocks, and it prints the number.
   *This replaced the v2 rule "refuse past 5 blocks", which produced a real bug: place him on a ledge, he falls
   fifteen blocks, and the stale record says "walk closer" forever while you stand on top of him.*
5. **Talking costs nothing.** Opening the board writes no save and no wallet call — asserted.
6. **The E box is the game's own affordance.** `middleTextLower`, the same line the campaign uses for
   `E · Bench`: written on change only, cleared with `setClientOptionToDefault` when you leave range, never
   drawn while a board is open (the footer owns that line), and cleaned up on leave.

`/steward place` puts him where the owner stands and writes the lobby db, because entities have no save slot of
their own. `/steward skin` swaps the variation without moving him.

## 3. Six money guards

1. **400 ms per-key window** (`ST_CLICK_MS = 400`) — a double-click is one purchase.
2. **Server re-reads the wallet** before charging; the panel's `cost` is a display, never the authority.
3. **Credit before clearing** — if `setItemSlot` fails to clear, the coin credit is **refunded** and the
   player is told. (New in v2. v1 only had "never remove gear before payment clears".)
4. **Stale / unknown key** → refuse, `sendMessage`, re-render the counter. Selling the same item twice
   pays once and says so once.
5. **Every `api` call is wrapped**; a failing or missing api moves no money and writes **at most one**
   `api.log` line per event.
6. **`canBuy:false` cards still fire** `onPlayerBoughtShopItem` — so every sealed press is a handled,
   explained no-op, never a silent one.

---

## 4. What v2 changed from v1 (the v1 notes are dead — do not read them for prices)

| | v1 | v2 |
|---|---|---|
| Counters | consumables + 2 buy-backs | crates / sell / salvage |
| Lists | canned prices | **generated from the player's slots** |
| Untested items | — | UNWOVEN refusal mirrors Chapter I's slot-47 guard |
| Salvage | single press | **two presses, 3 s** |
| Failed slot clear | not handled | refund + report |
| Buy-back | 2 canned buy-backs | **removed**; ×1.25 constant reserved for v3 |
| Tests | 71 | **146** |

`ST_PRICE_V3` and `hr_stew_buy/sell/salv` from v1 are gone. The live DB key is
`hollowreach_steward_v2` = `{ crates, diff, soldTotal, salvaged, bought, thread }`; the wallet is
`hollowreach_coins`.

---

## 5. The flag that blocks canon

**The economy spec says crates are found, never bought. This build sells them.**
That is what "Buy Crates" means, so it is what got built — as a coin sink, which is what the
110–150 coins/run economy needs. But the standing constraint was *found, never bought*, and I am not
going to quietly overturn it.

Three ways forward, pick one before the Steward enters the canonical build:

- **A. Crates are bought** (what the demo does). Amend the spec §"crates". Risk: ten crates per opening
  plus a purchase price needs the drop table re-tuned, or buying becomes the only route to anything.
- **B. Crates stay found; the counter becomes "Open Crates"** — the Steward takes a crate you are
  carrying and opens it, with the same ceremony and the same 10-per-opening rule. No coin sink; keeps
  the letter of the spec.
- **C. Both** — found crates are free to open, bought crates cost coins and are the sink. More code,
  but the two economies stop fighting.

Until that is answered, the Steward is standalone: it runs, it is tested, it is not canon.

---

## 6. What is still unproven (needs one real world)

- Whether a named NPC **survives a world reload with its nametag intact**. The find-again logic rests on it; if
  the tag is stripped the code spawns a second body rather than a wrong one, and `/steward where` says so.
- Whether `customAttributes.hr` **survives a World Code re-paste**. If it does not, every item in the
  world becomes UNWOVEN at once and the Steward's lists empty themselves.
- Whether `getItemSlot` returns exactly `{ name, amount, attributes }` — the code reads `attributes`
  first and `item.attributes` second, and falls back to `item.name` for display only.
- Panel pixels, card art, sound names. Nothing here has been seen on a screen.
- Whether re-registering the same key on re-render visually replaces the old card (the test harness
  models the replacement; Bloxd's real behaviour is assumed, not observed).

**Texture pack: not needed, and not possible to require.** Packs in Bloxd are a per-player client setting
(Options → Graphics → Texture Pack); World Code cannot ship, demand or detect one. The panel is the game's own
shop UI, the Steward wears one of nine built-in skins, and he carries nothing. A pack would only change blocks.

Two open questions that are not about code: **Veyra gate A vs B**, and what the **Sanctuary Guide**
should actually *do* beyond navigating.

## 2b. No locks, and each counter shows only its own goods

Two rules changed after review, and both are now enforced in the World Code **and** the HTML lab:

- **Every crate is buyable at every difficulty.** `CALM/BRAVE/DREAD/NIGHTMARE/TORMENT` is gone, the
  `diffMin` field is gone, and the Torment gate on the Flawless crate is gone. Crate tiers are
  **UNCOMMON, RARE, FINE, FLAWLESS**. Being short of coins greys the press and writes the shortfall on
  the card (`need 1,500 more`); it never removes the crate from the shelf.
- **Sell is materials only; Salvage is gear only.** The lists are *filtered*, not merely sealed:
  a weapon or armour never appears at the coin counter, and thread/shards/boss materials never appear
  at the salvage counter. Each list carries a written empty state ("NO MATERIALS TO SELL" →
  "Thread, shards and odds and ends live here. Gear belongs at Salvage.") so a filtered-out counter
  still explains itself.
- Every crate card **names the loss outright**: `2,000 in · 30–80 thread out · ~1,300 back, ~700 gone`.
  Negative EV is stated on the card, not discovered at the counter.

Verification: `node test_steward.cjs` → **160/160**.

## 2c. Plain cards, a size chooser, and art that shows what you can afford

- **No loss forecasting on any card.** Crate copy is now the simple thing:
  `UNCOMMON · 2,000 coins · 1 crate · thread 30–80`. The counter card reads
  "Four tiers. All of them always for sale." Negative EV is still true and still enforced by the
  price ladder; it is no longer narrated at the player.
- **Buy in bulk.** `×1 / ×5 / ×10` at the top of the crates counter. Every crate re-prices instantly
  (`BUY 5 · 40,000`, title becomes `EVEN CRATE ×5`), the arm key includes the size so a basket never
  inherits another basket's confirm, and **changing size clears any armed confirm** in the lab and
  `stSetQty()` in the World Code. Size is persisted (`rec.qty`), and an unknown size falls back to 1.
  In the Bloxd shop there is no stepper, so the sizes ship as three small cards at the end of the row
  (`SIZE · ×1 / ×5 / ×10`); choosing one is not a purchase and never arms.
- **Affordable vs unaffordable is a different picture, not a dead button.** A card the purse cannot
  cover renders its object through a desaturating palette (`dimmed()`), keeps a rust `SHORT 12,520`
  badge on the artwork, and its tier chip loses its gold. The buyable ones keep full colour. Same
  applies to a material that cannot be sold (`NOT WOVEN`).

Verification: `node test_steward.cjs` → **186/186**.

## 2d. Button states, and a counter with nothing to do

- **A button you can actually press is lit.** Three states, readable apart at a glance:
  *usable* = cool steel gradient, white label, full bevel and a faint glow; *armed* = the only gold on
  the screen; *refused* = flat near-black, dim label, no bevel at all. Previously every button —
  `OPEN COUNTER`, `BUY`, `SELL`, `SALVAGE` — rendered in the same grey-brown, so a live control looked
  disabled. One flag decides it (`live = !refused && !dim`), so the artwork, the cursor and the button
  can never disagree.
- **A counter with nothing to do is a message, not a card.** Sold the last material or salvaged the
  last piece of gear and the row is replaced by a written state: faded icon, `NOTHING TO SALVAGE`,
  one sentence saying why and where those items go, and a working **BACK TO COUNTERS** button. The
  counters screen mirrors it — that counter's card greys out, its chip reads `EMPTY`, and its
  description says *"Nothing to break down right now — no weapons or armour left."*
  In the World Code the same emptiness is a `NOTHING TO SALVAGE` card (`canBuy:false`, lock
  `NOTHING TO DO HERE · bring gear`) **and** a footer line, because the shop cannot show a panel.

Verification: `node test_steward.cjs` → **189/189**.

## 2e. The dead-card bug, and why it will not come back

**Symptom:** the first card on every 3-card screen could not be clicked — `OPEN COUNTER` on BUY
CRATES did nothing, the first sell card and the first salvage card were inert. Three reports, one cause.

**Cause:** `.tilt.three .track{ transform:rotateY(-6deg) rotateX(1deg) }` with `perspective:1500px`.
A 3D rotation moves what the browser *paints* away from the box it *hit-tests*. Measured with
`elementFromPoint` at nine points down card 0: **0 of 9 landed on the card**; card 1 only from the
halfway mark. `getBoundingClientRect()` agreed with the transform, so every geometry check passed
while the card was stone dead.

**Fix:** the row is translate-only. No rotation on the track, no rotation on a card, ever. Depth comes
from the painted scene, the hover lift and the shadow — all 2D, so what you see is what you click.

**Guard:** `tools/hitcheck.py` walks every screen at 1240×820, 1000×700, 900×650 and 800×600, probes
the centre of every visible button with `elementFromPoint`, and fails if the point does not belong to
that card. 16 screen/size combinations, all green. Run it before shipping any layout change.

**Also this round:** `×50` added to the size ladder (lab segmented control and `ST_QTYS` in the World
Code — cards `SIZE · ×1/×5/×10/×50`, whole crate counter stays at 8 cards, under the 12 ceiling).

Verification: `node test_steward.cjs` → **194/194** · `python3 tools/hitcheck.py` → **ALL CARDS CLICKABLE**.

## 2f. Narrow windows, and the one-card flip

Three faults from one session of use, all measured rather than guessed:

1. **The panel was re-flowing instead of scaling.** `.screen{width:1120px;max-width:100%}` meant that
   below 1120 px the grid squeezed: the carousel could only fit one card, the viewport clipped the
   seam of the first card, and the whole panel hung off both edges. The panel is now a **fixed
   1120×612 box scaled with `transform:scale()` to whatever room the window has** (`fit()`, called on
   load and on resize). Geometry inside never changes, so the card count per view can never change
   under the player's cursor — and nothing is clipped at 1220, 900 or 700 px wide.
2. **The selected card's gold ring was being cut** by `.viewport{overflow:hidden}` flush against the
   card edge. The viewport now carries 5 px of side padding, and the width maths accounts for it.
3. **A one-card counter flipped between the card and the empty message on every redraw.** Cause:
   `cards.length===1 && cards[0].empty` evaluates to **undefined** for an ordinary single card, and
   `classList.toggle(name, undefined)` is read as "no force given" — so it *toggles* instead of
   clearing. Two draws in a row and it flickered. Fixed by forcing the predicate to a boolean.

**Also removed:** the `DIRT` item (slot 5, the "not made by the game" placeholder). It was a demo
artefact and it is not a Hollowreach material.

Verification: `python3 tools/hitcheck.py` → every card clickable **and fully inside the panel** at
1240×820, 1000×700, 900×650 and 800×600 · `node test_steward.cjs` → **194/194**.

## 2g. Remove the lab chrome, plain status lines, and a primary counter

- **The dev footer is gone.** The `Lab · rail or 1–6 · ← → scroll · Esc closes` line and its
  `What is real` disclosure were scaffolding for reviewing copy; they are not part of the shop.
- **Status lines are plain and generic.** Every message in the green bar is now a normal sentence,
  not a character line: `Select a counter.` · `Buy crates with coins.` · `Sell materials for coins.` ·
  `Salvage gear for thread.` · `Bought 1 × FRAYED CRATE · thread 30–80.` · `Sold THREAD for 12 coins.` ·
  `Salvaged GLASSWRIGHT NEEDLE. +7 thread, 8 lost.` · `Press again within 3 seconds to confirm.` ·
  `Confirmation expired. Nothing was spent.` · `Not enough coins. You need N more.` · `Quantity ×50.` ·
  `Menu closed.`
- **The crate counter is now visibly the primary one.** Not just a different hue: its own `amber`
  palette (warmer and more saturated than the Flawless gold), an amber frame with an outer glow, a
  warm-tinted panel behind the label, a cream title, and an **amber button while the other two keep
  steel** — so the hierarchy reads as rank, not decoration.

**Also fixed while in here:** an earlier edit had accidentally landed inside `armOrGo`, replacing the
`fit()` call at startup. Reverted; `fit()` is back at load and the confirm hint now shows properly.

Verification: `python3 tools/hitcheck.py` → ALL CARDS CLICKABLE · `node test_steward.cjs` → **194/194**.

## 2h. Frames on all three counters, and the code hand-off

- **Every counter is framed**, in its own tint: crates `rgba(255,160,58,.55)` amber *with* an outer
  glow, sell `rgba(217,189,131,.42)` linen, salvage `rgba(143,168,156,.42)` cold steel-green. The
  crate counter still ranks first because it is the only one that glows and the only one with an
  amber button. Frame colour is a per-card `ring` in the data and a `--ring` custom property in CSS.
- **The World Code cannot do frames** — a Bloxd shop card has no styling hook, only
  `image / cost / canBuy / customTitle / description / buyButtonText`. So the counter's colour is
  carried the two ways that do exist:
  1. **The icon is the colour cue.** Crates are `Light Gray Planks → Orange Planks → Purple Planks →
     Yellow Planks`: grey → bronze → amethyst → gold, which is the same ramp the design uses.
  2. **An amber square (■) leads every crate card title**, so the amber counter is identifiable even
     when the description is cut off.
- Crate category line is plain: *"Four tiers. Every crate is for sale at all times."* No loss talk.

Verification: `node test_steward.cjs` → **196/196** (new: the ■ badge, and the four-icon ramp) ·
`node --check` clean · 37,320 B, ends `null;`, no typed arrays.

---

## build `steward-2026-11-07-h` — the body

- `stNpcDress` no longer sets AI `disabled` (that suppressed the rig entirely). It sets
  `idle` held, plus `baseWalkingSpeed 1.5`, `stoppingRadius 0.6`, `territoryRadius 6`,
  `chaseRadius 0`.
- `stNpcThink(t)` — 250ms beat in `tick`. Precedence: off-leash → walk home; customer at
  the counter → `watching`; otherwise patrol (`walkingToPosition` on a golden-angle waypoint
  inside 1.6 blocks, every third beat a `turning` instead). Every call is `{hold:true}` and
  deduplicated by signature, so a state is never re-sent.
- `stNpcProximity(id, t)` — same 250ms pass. Greet ≤6 blocks once per approach (45s gap),
  auto-open ≤3.4 blocks after 1.4s of standing there, everything reset past 9 blocks.
  `v.opened` per visit is what stops it fighting a player who closes the board.
- `stNpcNameTag()` — `nameTagInfo` with content/subtitle/colours, re-asserted every 30s
  (respawn and late joiners lose it otherwise).
- `stNpcRead()` — `interactable` / `interactionPrompt` / `canAttack:false`, all with
  `includeNewJoiners: true`. Sets `stN.nativePrompt`, which makes `stNpcPrompt` clear the
  hand-written crosshair line instead of drawing a second prompt.
- `stDialogue` arms `stDlgHide` (+6500ms); `stDialogueExpire` runs on the think beat.
  A dialogue line has no lifetime of its own.
- Commands: `body`, `roam [off]`, `proximity [off]`.
- Tests 247/247.
