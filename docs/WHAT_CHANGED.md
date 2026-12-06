# WHAT CHANGED — turn 21

Build **`steward-2026-11-09-b`**. Nothing was added to the feature list; this pass is the
audit you asked for — what a live session would have caught, caught early.

**`TEST_PLAN.txt` is the thing to open first.** Nine numbered checks, each with what you
should see and what it means if you don't.

---

## The one that mattered: he was about to be very annoying

Six lines at 4.6 s is **half a minute of dialogue every time you walk past**. Fine once,
unbearable by the fifth. Now:

- **first time in a session** — the full script, and the guide line advances with it;
- **every time after** — a wave and *one* line;
- **never while the board is open** — the board owns the bottom of the screen, and talking
  over it is what made the old build feel like a wall;
- the last line used to stay up for **5 minutes**. It is 45 seconds now, and walking away or
  opening the board clears it first. That was a real bug: an AFK player came back to a
  dialogue panel over their screen.

## The guide line — the thing your reference actually had

The reference lobbies put a numbered objective on screen ("Follow the gold arrows", with
1 2 3 under it). We cannot draw arrows, but `middleTextTop` is the client's own plate
pinned under the top edge, so:

```
1/4 · FIND THE STEWARD — walk up to him, inside three blocks
2/4 · LISTEN — click him or press E to move him on
3/4 · OPEN A COUNTER — click him once he has finished
4/4 · BUY A CRATE — pick a tier on the crate counter
```

It advances on what you actually **do**, ticks over only on a completed trade (picking a
quantity must not count), and once the fourth is done it is gone for that player forever —
the flags live in their own record, so a returning player is not taught again. `/steward
guide` resets it to step 1, `/steward guide off` removes it.

The pack styles it: dark plate, oxblood spine, parchment type, gold tracking.
`.MiddleTextUpper` is left alone on purpose — that is the 3rem full-width countdown line,
and shrinking it would break every arena that draws one.

## Ghost builds: detected instead of explained

Two pastes in one session leaves the old callbacks alive, and the tell is two "loaded" lines
with different stamps. The build stamp is now **stored in the lobby db**, so on the next join
a world that was pasted over says so in chat and tells you to rejoin. And because two pastes
also means **two Stewards standing there**, there is now:

```
/steward clean    removes duplicate Stewards within 32 blocks, keeps the real one
```

## The coin frames were not the coin

The four frames originally drew a small coin on a dark field — which, on the cube, put a
small blob on each of three faces. Redrawn: the coin now **fills the face**, so the three
copies read as a medallion on a lit cube. Frame 0 is face-on, frame 2 is edge-on, so the
loop reads as a rotation rather than a flicker. I rendered the strip through the client's
own cube CSS to check, which is how the first version got caught.

## The bug the tests found for me

I added a "has he met this player" flag to make the pacing work, and put its cleanup in
`stDialogueClear` — the function that hides the panel. So **every time a line was hidden,
the game forgot it had met you**, and the short greeting never fired. The test caught it;
the delete now lives in `onPlayerLeave`, where a player's state actually ends. Written down
in §7.16 because it is exactly the kind of thing that is invisible until someone plays for
two minutes.

## Also, quietly

- the name plate and the E box are **re-applied every 30 s**, so a client that drops an
  entity setting on a rejoin does not silently go bare;
- the lobby db is only written when the stamp actually changes, not on every join;
- `tools/render_icon_test.py` now says what it **cannot** reproduce (the real card's height
  chain), so its front gap is no longer mistaken for a bug in the art.

---

## The stylesheet manifest is in `main.js` — so the proof set is now real

You were right that it matters. `v98qt8.main.<hash>.js` contains `miniCssF`, the table of
every CSS chunk and its content hash: **21 chunks plus main.css**. Every "this class is
proven" claim in this project until now was checked against **four** of them — whichever
happened to be open when the shop DOM was captured.

`tools/build_css_index.py` now reads that table out of the live bundle, fetches all 23
stylesheets into `.docs/css/`, and indexes **4367 distinct class names**. The compiler check
uses that index instead of a hand-curated list, so a selector can no longer be "proven" by
coincidence.

It also settled the phone question properly. Searching all 23 stylesheets for `Phone`,
`PhoneApp`, `Messages`, `Jobs`, `CarApp`, `HomeScreen` and `CustomButton`: **zero matches**.
The phone in the reference is that world's own build, not a client component — there is no
class to borrow and no pointer input into the game UI to drive it. So it is not a feature
waiting to be switched on.

Two things fell out of the wider net:

- **`.MenuSideBarFooter` was removed.** It had no evidence anywhere — not in a stylesheet,
  not in the recorded DOM, not in the JS. It looked like work and matched nothing.
- **`.BuyItemCost`** is emitted by the shop renderer but has no rule of its own, so no
  stylesheet scan can ever prove it. It now sits on a **second proof tier**
  (`tools/bloxd_classes_dom.json`) for classes the client emits but never styles.

The preview lab also stopped reading from `/tmp` and uses `.docs/css/`, so a wiped sandbox
no longer breaks it — one command refreshes everything.

---

## Turn 22 — the three things the screenshots found (build `-c`)

You tested, and every one of the three complaints had a cause in the client rather than in
the copy.

### 1. "No counter opening" — nothing in the build was pressable. At all.
The client decides whether a tile can be pressed, in chunk 19:

```js
buyable = ( isNaN(cost) || (currency in currencyAmounts && cost <= that amount) )
          && (canBuy ?? true) && !hidden
```

Every action card on the board costs nothing, so it was being sent `cost: 0` and no
`currency`. `undefined in currencyAmounts` is `false`, so the gate failed, the client drew
the tile **disabled**, and `onPlayerBoughtShopItem` never fired. Not just the counters —
BUY, SELL, SALVAGE, the size chips, all of it was dead.

The same gate explains the pale artwork: `.ItemWrapper { filter: grayscale(1); opacity: .55 }`
is what the client applies to an unbuyable tile's icon.

**Fix:** a free tile now carries **no `cost` key at all** — `isNaN(undefined)` is true and the
gate short-circuits open — and a priced tile names the currency it is priced in. A new check
walks every category and asserts no tile can render disabled, so this cannot come back.

### 2. "The name thing is too shit" — it was two plates, not one
The plate is drawn by the **engine**, not by CSS: in-world name tags have no DOM, so nothing
in `hollowreach.css` can ever touch them. Everything has to be carried by `nameTagInfo`, and
the old version sent a `subtitle`, which gets **its own container and its own background**.
That is the seam. The engine also sizes the plate for its own type, so our text sat small
inside a wide slab.

**Fix:** one plate. Name and role are elements inside `content`, the role in muted gold at
60% of the name's size, `subtitle` gone entirely. `/steward plate 1|2|3` switches between
three layouts live — one plate joined by a dot, name only, or name and role as separate
elements — so you can pick without repasting.

### 3. "Dimensions weird" — the sprite is stretched to its box
`.TwoDImageIcon { background-size: 100% 100% }` inside `.ItemTwoD { width:130%; height:130% }`
inside `.ItemWrapper { width:100%; height:100% }`. The texture is drawn to the **exact aspect
of the box**. That box was 62% wide by 100% tall in a 7rem band — about 200×112 — so every
square texture came out squashed sideways. **The art well is 6rem square now**, which makes
the stretch uniform, and the cards are capped at 68rem so three cards stop becoming three
450px slabs.

### 4. And the preview lab was lying
`build_shop_preview.py` rendered your tiles as isometric **cubes**. Items render **flat** —
the cube is only for blocks with no `itemTexture`. So the preview and the game disagreed about
your own art, which is the worst possible failure for a preview. It now emits the real markup
(`ShopBlock > ItemWrapper > ItemTwoD > TwoDImageIcon`) and shows what the game shows.

### 5. The white ticks down the rail
`.MenuSideBar .MenuSideBarBody .MenuSideBarBodyTab { border-right: .3rem solid #cfcfcf }` —
the client's own tab indicator, on every row, reading as a row of white dashes on our
palette. Faint now, gold on the active tab only.

**Tests: 398/398** (9 new: every category audited against the client's click gate, plus the
currency being *defined* with `api.setCurrency` rather than merely written).

---

## Turn 23 — "fix everything" (build `-d`)

Five more, and one of them was a claim I had to test rather than repeat.

### The name plate: I re-checked my own "cannot be styled"
I told you in-world name tags are engine-drawn with no DOM. Then I found `.NameTagTrim` in the
client CSS, which would contradict that — so I chased it into the JS. It is the **player-written
sign editor** (`WriteOnBoardBg > NameTagTrim`), not the entity plate. The entity plate is drawn
into the 3D scene and has no class anywhere in the 23 stylesheets. **The original call was
right**, and the proof is now in the repo rather than in my memory.

So the plate stays a data problem, and it now has four layouts you can compare without a
repaste — including the option of no custom plate at all:

```
/steward plate 0    the engine's own single-line tag (name only) — tightest, client-laid-out
/steward plate 1    name · role on one plate        (default)
/steward plate 2    name only, larger
/steward plate 3    name and role as separate elements
```

### The coin: 4 frames → 50
The four-pose glint at 220 ms was 4.5 fps, which is why it read as a flicker rather than
motion. It is now a **50-frame revolution at 55 ms** (2.75 s per turn), drawn as a real
rotation — apparent width follows `|cos θ|`, the reverse face is a shade darker, and a glint
travels round the rim once per revolution so no frame is identical.

And the reason 50 frames is affordable at all: **a frame costs one item slot, not one draw
call.** Every pose is the texture of a rare fish nobody can obtain — 50 of a pool of 69, none
of them touched by an icon. That is the whole trick the reference uses, applied literally.

### The salvage icon
A bright snow tile with a dark hollow — it read as a widescreen TV, which is not what
"salvage gear" means. Redrawn as a blade snapped in two, on the same dark field as the rest of
the pack. It also needed `Art.set(x, y, None)` to mean *cut back to the field*, not *black*;
that distinction is what makes the break read.

### It had to fit a 1200×567 window
Your screenshots are 1200 wide and ~567 tall. At a 7rem art band plus title, two description
lines and a 29px plate, one card was ~16rem — three rows wanted ~830px, so only two fitted and
the board looked like it fell off the bottom. Art band **5.2rem**, well **4.4rem**, plate
**1.55rem**: three rows fit a short window without shrinking the art past legibility.

### The compiler check grew a duplicate detector
`.X { a } .X { b }` merges into one object and the earlier declarations can vanish silently. I
introduced exactly that while tightening the card metrics and caught it by eye; now the check
reports it and calls it what it is — a silent overwrite. There are none in the pack.

**538/538** (52 new: fifty distinct spin frames, no repeated frame name, and the pack shipping
one file per frame) · 76/76 · 40/40 · pack validates · **60 files, 57,550 B**.

---

## Turn 24 — the cards did not press, and the file lost a quarter of its weight (build `-e`)

### Why the three counters ignored you
Not the gate — the gate said "ready", which is why they looked clickable. The client builds
its purchase message out of `cost` + `currency`:

```js
const data = { categoryKey, itemKey, shopVersion, userInput };
sendColyMessage(PURCHASE, data);        // ← cost/currency only exist to be resolved
```

A card with **no `cost` key** passed the gate (`isNaN(undefined)` is true) and then had
nothing to send. So the press went nowhere. Last build I removed `cost` to get past the gate —
that was the wrong half of the same coin: an action card needs a real `cost` of **0** *and* a
named currency, so there is something for the client to send and something for the server to
resolve.

Two supporting changes:

- **`stCurrencyDefine` on join** (`api.setCurrency`), because `cost <= balance` needs the
  currency to exist for that player at all.
- **Every card is created globally as well as per-player.** A purchase resolves against
  `categoryKey + itemKey`; if the only copy is a per-player override, that lookup has nothing
  to find. `createShopItem` goes in first, then `createShopItemForPlayer` layers the player's
  own numbers on top.

And a way in that does not depend on a click at all: **`/steward open [crate|sell|salv|hub]`**
runs the same code path as the cards, and **`/steward coins`** prints what the gate compares.
If a press ever fails again, the shop is still reachable and I can tell from one command
whether it is the client's click or my rendering.

### The name plate now defaults to no plate
`/steward plate 0` is the default: **no `nameTagInfo` at all**, so the engine draws its own
tag — his name, laid out the way every other mob in the game is. Everything the custom plates
add (background, border, a second line) fights that layout, which is what produced a wide bar
with small text in the corner. `1`, `2`, `3` remain if you want to compare.

### The salvage texture, third attempt
A snow tile read as a TV. A snapped blade read as a scratch. It is now a **mason's hammer**
filling the tile: bold silhouette, dark seams in its own colour, drawn the way the crates are.

### `compress more code` — 23% off, and the big win was not comments
- **84,182 → 64,668 bytes (-23%)**, 1,557 → 1,443 lines, longest line **12,199 → 214**.
- The single biggest item was a **12 KB string literal holding all 534 item names**, used for
  one membership test: "is this loot's name safe to use as a card picture?" Both halves of that
  are now unnecessary — the board has its own drawn icons per kind (weapon / armour / material),
  which look like one set instead of borrowed vanilla textures, and the item's name still
  appears in the card title. The table is gone, and with it the only reason a card could ever
  name an item that does not exist.
- **Comments: 28% → 13% of the file.** Every block over three lines was rewritten to the
  decision plus the trap, and the long prose already lives in `HOLLOWREACH_FORWARD.md` — which
  the header now says, so nobody has to wonder where the reasoning went.
- **Two dead functions** deleted (`stShort`, `stNpcPost`) and the stale header text corrected
  (it still claimed there was no E prompt, from before turn 19).
- **The test no longer checks the code against itself.** It used to scrape the item catalogue
  out of that 12 KB literal; it now resolves every name against the client's real
  `.docs/items.json`. That change is what caught the regression in the first place.

**561/561** (20 new: cost + currency on every card in every category, the global create route,
`/steward open`, `/steward coins`) · 76/76 · 40/40 · pack validates · **60 files, 57,607 B**.

---

## Turn 25 — the counter switch, the error in your log box, and two more animations (build `-f`)

### Why BUY CRATES did nothing, twice
Last build I fixed the *gate* — the card said it was pressable. It still didn't open. The
difference this time is that I read `openShop`'s own documentation instead of assuming:

> `onlyIfNonEmpty` — If true, will only open the shop if the category (or shop, if no category
> is provided) **is non-empty**.

The code was calling `api.openShop(id, false, cat, true)`. The destination category's cards are
created in the same instant, and the client only knows about items it has been *told* about — so
a switch to a category it has not received yet is refused. The shop was already open on the
chooser, so the refusal was invisible: **nothing happened, ever.**

Three changes, each independent:

- **`onlyIfNonEmpty = false`** — open unconditionally.
- **The open is repeated across the next few ticks** (`ST.pend`), because a shop switch is a
  message and can arrive before the items do. It is cancelled the moment the player closes the
  board themselves, so the retry pump can never fight them.
- **Every category is built on join.** All four exist before anyone presses anything — which
  also makes **the rail's own tabs real navigation**, so there are now two independent ways into
  every counter, and if one works and the other doesn't, that is the whole diagnosis.

### The error you sent
```
setMobSetting didn't work — Invalid argument #2 (string): "nameTagInfo"
```
`nameTagInfo` is **not a mob setting**; only the targeted-entity route accepts it. The fallback
was a guess from an earlier turn and it is now removed rather than left to throw. The default
plate is 0, which writes no `nameTagInfo` at all, so this cannot fire in normal use.

**And the reason that error was the *only* one you saw:** `stWarn` logged the first error of the
session and then went silent for ever. Every later, unrelated failure was invisible. It now logs
one line per **distinct** cause (capped at 20), and every card press writes
`steward: press <category> / <key>` to the log — so "the press never arrived" and "the press
arrived and did nothing" are now different reports.

### Crates and salvage animate too
Both strips are drawn **greyscale and tinted by the card** (`imageColour`). One 12-frame strip
therefore animates all four crates, each in its own tier colour, and the second strip does
salvage in steel. **24 item slots for both** — because a frame is a slot, not a draw call, so
the right move is to share a strip and vary the tint rather than draw four strips.

The coin strip stays 50 frames at 55 ms; the two sheen strips run at 62 ms. `/steward spin off`
stops all of it.

### Numbers
**611/611** (50 new: both strips' frames are real catalogue items with textures on disk, and the
name plate is never written through `setMobSetting`) · 76/76 · 40/40 · pack validates ·
**80 files, 77,918 B**.

---

## Turn 26 — opens even when empty, a settings screen you can revert from, and the real frame rate (build `-g`)

### "make it open if its empty too"
Two refusals were stacked in `stOpen`, and I had only fixed one of them:

- `if (!stRender(id, cat)) return;` — a failed *category config* stopped the open outright.
  Render is best-effort now; the open always happens.
- `openShop(..., onlyIfNonEmpty = true)` — already false since `-f`.

So an empty counter opens and says it is empty. Nothing about the open depends on there being
something to buy.

### A settings screen, not a list of commands
Everything visual this build changes is a switch, and switches should be undoable without a
repaste. There is now a fifth rail tab — **STEWARD · SETTINGS** — and a card on the first
screen that opens it:

| card | what it does |
|---|---|
| NAME PLATE | cycles engine tag → one plate → name only → two elements |
| ANIMATION | on/off, freezes every strip on its first frame |
| E PROMPT | the word beside the engine's interact key |
| GUIDE LINE | puts the 1/4 → 4/4 line back to step 1 |
| REVERT EVERYTHING | plate to engine, animation on, prompt on, guide from 1/4 |

`REVERT EVERYTHING` touches **no** player economy — coins, crates and thread are untouched, and
there is a check for exactly that. `/steward reset` does the same thing from chat.

### You asked what the frame rate is. The question found a bug.
`tick` is **20 times a second**, so 20 fps is the ceiling for anything animated from code. The
code was using `55 ms` timers — and on a 50 ms tick a 55 ms timer fires every **second** tick.
So the coin was running at **10 fps**, not the 18 fps the arithmetic suggested, and a 50-frame
revolution took **five seconds**.

Cadence is counted in ticks now, and each counter keeps its own:

| animation | rate | frames | cycle |
|---|---|---|---|
| coin on the sell stand | **20 fps** (every tick) | 50 | 2.5 s per revolution |
| crates (all four) and salvage | **10 fps** (every 2nd tick) | 12 | 1.2 s per sweep |

Both numbers are pinned by tests that count real `updateShopItemForPlayer` calls over 20 simulated
ticks, so a future "make it smoother" cannot quietly become "make it 4 fps again".

### Numbers
**628/628** (17 new: the settings screen, its cards passing the click gate, revert leaving the
economy alone, and the two frame rates measured over a second of ticks) · 76/76 · 40/40 ·
pack validates · **80 files, 77,918 B**.

---

## Turn 27 — the flash, the dead SEALED card, and animation aimed at nothing (build `-h`)

Your three symptoms were two bugs plus one silence, and the biggest one was mine.

### The flash: one texture file, two roles
Four files were doing double duty. `abyss_carp`, `aether_minnow` and `armoured_searobin` were
**coin frames and crate frames at the same time**, so the crate strip's files overwrote the
coin's — the coin flashed a **grey crate** once per revolution. And `alpha_moon_strongfish` was
both the Frayed crate's icon **and** a crate frame, so that card's art was overwritten by a strip
frame too.

Every role now owns its own file: **9 icons + 50 coin frames + 12 crate frames + 12 salvage
frames = 83 distinct textures, no collisions.** `tools/make_icons.py` asserts uniqueness at build
time (shipping the same file name in two lists is now impossible), and the test suite re-derives
the check from `.docs/items.json` so an item whose `textureInfo` collides fails loudly.

### The dead card: `canBuy: false` swallows the press
You pressed a **SEALED** crate and nothing happened, because the client eats presses on cards it
considers unbuyable. So a card you could not afford was not merely useless, it was *silently*
useless. Every card is pressable now — SEALED is a **label** — and the handler answers with the
shortfall, in chat and in the footer. Buttons that don't respond are worse than buttons that say
no.

### Animation aimed at nothing
The animation drove hard-coded keys (`salv_0`, `salv_1`…) that do not exist on the salvage
counter, while missing the cards that do. It now drives **whatever keys were actually rendered on
that screen**, recorded per category at render time, capped at 8 so a full inventory cannot flood
the socket.

### Also
The Frayed crate's icon is now correct again (it had been overwritten), and the pack is 84 files.

**636/636** (8 new: a SEALED press must answer without moving money, no texture may serve two
roles, and every role's art must exist on disk) · 76/76 · 40/40 · pack validates ·
**84 files, 81,145 B**.

---

## Turn 28 — "Only world owner can grant coins", to the world owner (build `-i`)

The gate was reading `api.ownerDbId`. **That is not a property.** In the client bundle,
`ownerDbId` appears exactly once, and it is a **mob setting** — one of
`["variation", "name", "heldItemName", "heldItemEnchantmentTier", "ownerDbId", "metaInfo"]`.
So it was `undefined`, `id !== undefined` was always true, and every player on every world was
told they were not the owner. Including you, on your own world.

There is **no owner API at all** in the reference — no `getOwner`, no `isOwner`, nothing on the
lobby — so ownership cannot be asked for; it has to be claimed:

- The first player to run a granting command is recorded in the **lobby db** by their
  **permanent id** (`api.getPlayerDbId`, which survives rejoining), and only that id can grant
  afterwards.
- **`/steward claim`** takes it back, so a stale value can never lock the real owner out.
  **`/steward owner`** says who holds it.
- **If there is no lobby db to write to, the gate fails open.** A gate that cannot be verified
  must not be enforced — otherwise the one person who needs it is the one it locks out.

### And the shape of this mistake, because it keeps recurring
Three turns in a row, the bug was **a field I assumed existed**: `cost` without `currency`,
`onlyIfNonEmpty` doing the opposite of what I wanted, and now `ownerDbId`. The tests now assert
against the shipped code that no `api.owner*` property is read, and ownership is exercised end
to end: first claim, second grant, rejoin, and the no-lobby-db case.

**644/644** (6 new, all on the owner path) · 76/76 · 40/40 · **84 files, 81,145 B**.

---

## Turn 29 — what your deobfuscation settled (build `-j`)

You gave me the partial deobfuscation of the real client. It is not decorative: it answered
two questions I had been inferring, and it found two live bugs that inference had missed.

**What it confirmed, and stops being guesswork:**

- **`ownerDbId` is genuinely not a world-owner property.** All four occurrences are
  **iron-chest** block data (`persisted.shared.ownerDbId`) plus the one mob setting. There is
  also no `isOwner`, `isHost` or `worldOwner` anywhere in the client, and the server API has
  no `getPlayerRank`. Ranks exist only client-side (`getPlayerRanks` → `ranks`), which is why
  the lobby-db claim from `-i` is the correct mechanism and not a workaround.
- **The purchase callback signature is right**: `onPlayerBoughtShopItem(id, category, key,
  item, input)`, and `openShop(playerId, onlyIfNonEmpty, categoryKey)` takes **three**
  arguments — the third really is the category key, passed straight through to the client as
  `showShopFromServer { toggle, y_ }`.
- **`getPlayerDbId` throws client-side for anyone who is not the local player.** Ours is
  wrapped, so a throw cannot take a command down with it.

**The two bugs it found.**

**1. A click on the Steward was keyed on a remembered entity id.** Vanilla's own shopkeeper
(`module-31979`, chunk 9) is nine lines long and does this:

```js
onPlayerAltAction: (id, x, y, z, block, target) => {
  if (!target || "Mesh" !== api.getEntityType(target)) return;
  const name = api.getEntityName(target);
  "Upgrades" === name ? api.openShop(id, false, "Upgrades")
                      : "Items" === name && api.openShop(id, false, "Recommended");
}
```

It identifies the shopkeeper by **the name on the body** and never compares against a stored
id — because entity ids do not survive a respawn, an entity unload, or code being pasted over
code. Ours compared `target !== stN.id`, so the moment that id went stale **every click was
dropped with no message at all**. That is not "the click did the wrong thing"; that is an NPC
you cannot talk to, which is indistinguishable from a broken one. The id is now **adopted from
the click** when the body carries his name, and a **player** who renamed themselves to
"The Exchange Steward" is explicitly refused (`getEntityType !== "Player"`).

**2. Every card could be dead for a whole session, with nothing to log.** The gate that runs
*client-side, before* any handler is called is:

```js
void 0 !== item.currency && currencyAmounts[item.currency] &&
item.cost <= currencyAmounts[item.currency].amount
```

If the currency is missing from that map the gate fails for **every card on every counter**,
and `onPlayerBoughtShopItem` never fires — so there is no press to log, no shortfall to show,
nothing. The currency was defined **once, on join**. Paste this code while you are already
standing in the world and you never join again, so it was never defined. `stCurrencyDefine`
now runs on **every render**: idempotent, cheap, and it makes any stale session heal itself
the first time a counter is opened.

**656/656** (12 new) · 76/76 · 40/40 · 50/50 picker lab · **84 files, 87,124 B**.

New checks: a re-spawned body still reaches the counter under a new id; a player wearing his
name is refused and is not answered; a differently-named mob is still nothing; the currency is
re-asserted on each render rather than trusted to the join; a player who never joined still
gets a real card that is pressable, priced, and names its currency.

---

## Turn 30 — the plate: his name, and his occupation under it (build `-k`)

You pointed at the lobby NPC whose tag reads **Base Skins** over **Customise your base** and
asked for the NPC's name with his occupation underneath. That is `nameTagInfo`, and there are
two separate reasons the Steward never had it.

**1. The setting was filed in the wrong drawer.** In the client, `nameTagInfo` is an
**other-entity** setting:

```js
vU = { opacity, zIndex, overlayColour, canSee, meshScaling,
       nameTagInfo: HI,      // HI === "OEV_string"
       multilineTextBox, hasPriorityNametag, ranks, nameColour, ... }
wI = { variation, metaInfo, aiState, ... }        // the mob settings, a different record
```

`OEV_*` is the *other-entity* prefix, and `nameTagInfo` sits beside `nameColour` and `ranks` —
not beside `aiState` and `variation`. That is the whole meaning of the error in your log box:
*"Invalid argument #2 (string): nameTagInfo. Expected type: valid mob setting."* We were asking
the mob-settings drawer for something it does not stock. The correct call is
`setOtherEntitySetting(playerId, entityId, "nameTagInfo", value)` — which is **per player**, so
it is now written for everyone present and again for anyone who joins.

**2. The default layout was "no plate at all."** `ST_PLATE = 0` meant *return null, let the
engine draw its own tag* — the tiny single line in your screenshot. The default is now the job
plate, and the four layouts are reachable from both the settings counter and chat:

| `/steward plate` | what he wears |
|---|---|
| `0` (default) | name, with the occupation as `subtitle` underneath |
| `1` | name and occupation as one line |
| `2` | name only |
| `3` | the engine's own tag — plate cleared |

`subtitleBackgroundColor` is set equal to `backgroundColor`, so the subtitle's own container
reads as the second line of **one** plate rather than a second bar with a seam. If the engine
still seams it, `plate 1` puts both lines into `content` instead.

**Two bugs the tests caught while I was writing it**, both of the same shape as everything else
this week: an **assumed return value**. These setters return `void`, and the first version of
`stNpcTagFor` treated `undefined` as *failure*, so every successful write was followed by the
next route and then reported as refused. Success is now "it did not throw". The second: plate 2
still carried a subtitle, so "name only" was not name only.

**661/661** (5 net new, 15 rewritten) · 76/76 · 40/40 · 50/50 · pack **84 files, 87,124 B** ·
world code **82,836 B**.

And the number I owe you an honest line about: the code has gone **78,931 → 82,836 B** across
`-i` to `-k` while you asked for *more* compression. Every byte added this turn is explanation
of a client behaviour that took three turns to find; the compression pass has not been done,
and it is still outstanding.

`PLATE_PREVIEW.html` draws the four layouts at engine scale if you want to judge the look
before loading the world. It is a mock of the *shape the code sends*, not a screenshot.

---

## Turn 31 — "I can't click in the world builder either" (build `-l`)

That sentence is the most useful thing reported in this whole project, because it changes the
diagnosis. A pack cannot change shop logic, and world code cannot reach the menu buttons. If
the **game menu and world builder** are also unclickable, the click is being eaten **above** the
shop — in the client's UI layer or in the input path — and no amount of work on `canBuy` was
ever going to fix it.

**The plate works.** Your screenshot shows `THE EXCHANGE STEWARD` with
`Shopkeeper · crates, thread and coin` underneath, on one box. That is plate 0, and it is the
default on every load.

**What this build does about the clicks.** I cannot reproduce your client, so instead of another
guess it ships the two things that make the *next* report decisive.

**1. `/steward diag` — what actually arrived.** Four counters, incremented in the callbacks
themselves: menu toggles, card presses, world clicks, alt-actions, custom buttons. Then it says
which of the two worlds you are in:

> *"No card press has EVER reached the world. The click is being stopped before it gets here,
> which is a client-side problem."*

versus

> *"Card presses ARE reaching the world… the handler above is answering where you cannot see it —
> say which card."*

Those are completely different bugs with completely different fixes, and until now we could not
tell them apart. A press that never arrives and a press that arrives and does nothing look
identical from the player's chair.

**2. `/steward safe on` — one switch that silences every per-tick write.** The two things this
build touches continuously are the **animation** (an item update every tick while a counter is
open — the client re-renders on each one) and the **pending-open pump**. Safe mode turns both
off, plus the plate and prompt refresh and the greetings, leaving a static board of plain cards.
Also on the settings counter as `sys_safe`, because if clicking is broken then chat is not a
reliable way in either.

If cards answer in safe mode, per-tick churn was the cause and the fix is a slower cadence, not
a static board. If they do not, nothing in this file is touching input.

**3. `Hollowreach_CLICKTEST.zip` — the isolation pack.** Every texture byte-identical, the
stylesheet **empty of rules**. That is the one part of this project that runs on *every* screen
you click, including the world builder's own sidebar: the pack restyles `.MenuSideBar`,
`.MenuSideBarBodyTab`, `.ActiveMenuSideBarBodyTab`, `.MiddleTextTop`, `.HudTextPanel`,
`.ChatInputWrapper` and `.CrosshairText` — all client-owned classes — with `!important`.

Load it, and the answer is binary: if clicking comes back, **my stylesheet has been eating your
clicks since the day the pack went in**, and every "the cards do nothing" report in this project
has the same cause. If it does not, the pack is innocent and the problem is the client, which
you can confirm in twenty seconds by opening any other world.

**677/677** (16 new) · 76/76 · 40/40 · 50/50 · pack unchanged (**84 files, 87,124 B**).

New checks: safe mode stops the animation dead and brings it back; nothing is written per tick
while it is on; `diag` reports zeros on a world where nothing was pressed and flips its advice
once a press lands; each route (click, alt-action, custom button, menu toggle) is counted
separately; the settings counter can toggle safe mode without chat.

---

## Turn 32 — crates give nothing, animations, and the fast-press swallow (build `-m`)

Three reports, three real bugs. One of them was a shop that only ever took.

### 1. "pretty sure i dont get the crates too" — correct, and worse than it looked

```js
st.crates[c.k] = (st.crates[c.k] || 0) + n;   // and that was the whole delivery
```

A purchase charged the coins and incremented a remembered number. `rec.thread` existed in the
save, was initialised to `0`, and **nothing in the file ever incremented it** — the crate cards
promised "thread 30-80" and delivered nothing anybody could see or spend. The crate counter was a
shop that only takes.

- Each crate now carries a real numeric range (`thread: [30, 80]`, and so on up).
- A purchase **rolls once per crate** — ×50 is fifty rolls, not one lucky one — credits the
  thread, and answers with the exact numbers: `+47 thread · you hold 47 thread`, in chat and in
  the footer.
- The chooser's HUD line now reads `50047 coins · 1 crates · 47 thread`.

And then thread had to be worth something, or it is a different dead number:

- **`SELL THREAD`** on the sell counter: always present, names what you hold and what the lot
  pays, 2 coins a thread, 500 a time, same press-to-arm beat. Coins → crate → thread → coins.

### 2. "animations are shit for everything except coins. keep it how it was"

Done, literally: **the coin on the three-option start page is the only thing that moves.** The
crate and salvage sheen strips are gone from the animation path — at 20 ticks a second, greyscale
strips tinted per card on up to eight cards read as a stutter, not a shine. The frame data stays
in the file; `/steward spin` still stops and starts the one animation left.

This is also a performance fix: every one of those frames was a client-side item write, and the
counters were being rewritten 10 times a second. That is one of the three candidates for clicks
going missing.

### 3. "clicks are sometimes working"

The remaining two candidates, both closed:

**The debounce was eating the confirm.** Every purchase is press-to-arm, press-to-confirm, and
the guard in front of it was a flat **400 ms** window on the card key. Press twice quickly — the
natural thing — and the *second* press was dropped: nothing happened, the card stayed armed, then
timed out silently. That is precisely "sometimes". A press that completes an armed card is never
debounced now, and the plain window is 120 ms.

**The re-open pump was redrawing the board under your cursor.** It retried four times after every
screen change, each retry a full client-side re-render. Now: two attempts, and **any card press
cancels it outright** — a press is proof the board is live. (It was also the thing printing
"counter is live again" in your chat.)

**695/695** (18 new) · 76/76 · 40/40 · 50/50 · pack unchanged (**84 files, 87,124 B**).

Still outstanding and not fixed by this: the world file has now grown to **91,247 B** against
your "compress more code" instruction, and the click problem is only *mitigated* — if presses are
still lost, `/steward diag` plus `Hollowreach_CLICKTEST.zip` are what will pin it down.

---

## Turn 33 — "the second I open the 3 counters, my clicks die" (build `-n`)

That repro is the diagnosis. Rejoin works; opening the board kills everything. **Opening the
board is exactly when the coin starts being rewritten every tick** — 20 times a second, on the
card you are aiming at. A DOM node that is replaced 20 times a second is a node where
`mousedown` and `mouseup` can land on two different elements, and when they do, **no click event
is ever generated**. It fails intermittently, always on the board, never before it opens. That is
the shape of every report you have made.

**Three defences, all in this build:**

1. **A third of the writes.** `ST_COIN_EVERY` is now **3 ticks a frame**, not 1 — 6.7 fps. Still
   a turn, a third of the traffic, and **150 ms of stillness per frame** for a press to complete
   inside.
2. **No duplicate frames.** A frame identical to the one already on the card is not sent. Writes
   that change nothing were pure risk.
3. **The strip freezes for 1.2 s after any press.** You press a card, the coin stops, you aim at
   the next one against a still target. This stamps at the *top* of the press handler — the first
   version stamped it after the early returns, so the navigation cards (`stand:`, `go:`, `back`)
   never armed it, which is to say the ones pressed on the chooser, which is to say the only
   screen that animates. The test suite caught that.

**`/steward spin off` is now remembered.** It is written to your player record, so if turning the
animation off is what makes your board usable, you type it once and it stays off through rejoins.
`/steward spin on` brings it back.

**And one CSS rule removed.** `.MiddleTextTop` had `position: relative !important` — in direct
violation of this file's own rule ("do not set display, position, flex-direction or transform").
`middleTextTop` is written to *exactly* when the board opens (the guide line), and forcing a
positioned element changes both its stacking and its containing block. It is a surface treatment;
it never needed `position`.

### The bisect packs, so this gets settled in two loads rather than two turns

| pack | what it changes | what the result proves |
|---|---|---|
| `Hollowreach_NOSHOPCSS.zip` | shop-board CSS rules removed, HUD/rail kept, all 83 textures identical | a shop rule is the cause → I ship them one at a time |
| `Hollowreach_NOHUDCSS.zip` | the mirror image | narrows it to the HUD rules |
| `Hollowreach_CLICKTEST.zip` | stylesheet completely empty | whether **any** CSS is implicated |
| `Hollowreach_SLIM.zip` | 59 textures, the 24 unused arrows dropped | a smaller pack once the animation question settles |

**703/703** (8 new) · 76/76 · 40/40 · 50/50 · main pack unchanged (**84 files, 87,124 B**).

New checks: 30 ticks produce ≤11 card rewrites instead of 30; no two consecutive writes are the
same frame; nothing is written in the 1.2 s after a press including for navigation cards; the
coin resumes after the hold; `spin off` is written to the player record, survives a rejoin, and
`spin on` restores it.

Still true and still not fixed: the world file is **94,038 B**. The compression pass remains
owed.

---

## Turn 34 — animation removed, all of it (build `-o`)

> if the animation is killing it, just remove the animation for the coin, crates, salvage.

Done, and done literally: **`ST_N.spin` is `false` by default.** Not slowed, not tuned, not
"holds still after a press" — off, on every screen, on every reload, with no command to type.
The crate and salvage strips were already gone; the coin followed them.

**Why this is the right move even though it costs you the one animation that worked.** The
hypothesis was specific: every frame is a client-side write to the element being clicked, and
opening the board is when the writes start. Removing them entirely is the only version of that
experiment with a clean result:

- **Clicks come back** → the animation was the cause, permanently, and it stays off.
- **Clicks still die** → then *nothing* is moving, *nothing* is being re-rendered per tick, and
  this file contains no per-tick write of any kind. That eliminates the world code and the
  animation together, and leaves the shop CSS or the client's own shop DOM.

A "reduced" animation would have left both of those answers ambiguous.

`/steward spin on` still exists, is remembered per player, and is never the default — there for
when the real cause is settled.

**The pack is now 10 files.** With no animation, the only textures still referenced are the
**9 icons**: 50 coin frames and 24 sheen frames are dead. So:

| pack | files | size | |
|---|---|---|---|
| `Hollowreach_MIN.zip` | **10** | **16.5 KB** | 9 icons + the stylesheet — **load this** |
| `Hollowreach.zip` | 86 | 85.6 KB | unchanged, valid, keeps the art if animation ever returns |

**713/713** (18 new) · 76/76 · 40/40 · 50/50.

New checks: 2 seconds on each of the four screens writes **zero** frames; going home does not
restart it; buying still charges and still pays out thread with animation off; a rejoin does not
bring it back; the settings card reads `ANIMATION · OFF` and offers `TURN ON`.

---

## Turn 35 — the settings page is gone, and a design lab instead (build `-p`)

### The page you pointed at is deleted, not hidden

`hr_stew_sys` no longer exists. It was four switches for a build whose whole job is to stop things
moving, and with the animation off and the plate fixed it had become four rows of *nothing to do
here*. The category is out of `ST_CATS`, out of `ST_ALL`, the stand card is gone from the chooser
(three counters again, as designed) and 2.8 KB of `stSys` is gone from the file.

**The switches are not lost — every one is still a command:**

```
/steward plate 0|1|2|3     his name + occupation / one line / name only / engine tag
/steward spin on|off       the coin — OFF by default, and remembered
/steward prompt on|off     the word beside the E
/steward safe on|off       every per-tick write at once
/steward reset             the guide back to step 1
```

`/steward reset` also had to change meaning: it used to turn the animation **on**, which would
have undone the very thing this build exists to test. It now reverts to the new defaults — job
plate, animation **off**, prompt on, guide at 1/4.

### `STEWARD_DESIGN_LAB.html` — every icon, twenty-one ways

Same **nine texture slots**, so any combination ships without touching the world code or growing
the pack: nine 32×32 PNGs, ten files total, 16 KB.

Seven sections, each with three options, every one drawn at full size **and at 24px card size**,
which is the only size that actually matters:

| section | options |
|---|---|
| **the four crates** | Chained · Reliquary · Silk-wrapped — the tier is a **count** (1/2/3 bands, cracks or knots), not just a hue |
| **coin** | Sovereign · Stack · Moth-mark |
| **thread** | Spool · Skein · Needle |
| **materials** | Gathered · Shards · Written |
| **the chooser** | Gate · Signpost · Lantern |
| **salvage** | Hammer · Broken blade · Crucible |
| **empty** | Ring · Void · Moth |

It ends with a **live mock of both screens** — the three-counter chooser and the crate counter —
redrawn with whatever you have picked, and a one-line code to paste back.

Everything is pure inline SVG on a 32-unit grid with pixel edges. No external files, no fonts, no
network — it renders in the sandboxed preview and in a plain browser identically.

**What I fixed while building it**, because the first drafts were bad: the coin was three
horizontal bars that read as a gold chest (now a computed pixel disc with a struck face and a
rim), the coin stack read as a bar chart (now five thin slabs, one pixel narrower each), the
thread skein was a bucket, the hammer was a broom, and the moth was invisible.

**717/717** · 76/76 · 40/40 · 50/50 · main pack **unchanged** (86 files, 87,645 B).

---

## Turn 36 — the picks are in, and a fourth plate (build `-q`)

Your line, cut into real textures:

```
crates:reliquary | coin:moth | thread:needle | mats:leaves | door:lantern | salv:hammer | empty:ring
```

| slot | item | drawing |
|---|---|---|
| Frayed / Even / Fine / Flawless crate | Alpha Moon Strongfish · Basalt Pipefish · Coelacanth · Boned Sturgeon | **Reliquary** — stone box, cut gem, **cracks spread with tier** |
| coin | Channel Sawfish | **Moth-mark** — the sigil struck into a disc |
| thread | Eagle Ray | **Needle** — upright, thread through the eye |
| materials | Shadow Darter | **Leaves** — three gathered, bright veins |
| the chooser's door | Nomai Moray | **Lantern** |
| salvage | **Blackwater Bream** *(new slot)* | **Hammer** |
| empty | Murk Stingray | **Ring** — bone frame, not ash |

**Ten slots now, not nine.** Salvage had been borrowing the thread spool; it gets own drawing on
a slot nothing else was using, so the "no texture serves two roles" rule still holds — checked, and
every one of the 60 files the code can reference is in the pack.

Three of the drawings were redrawn after rendering them at 24px: the needle was a sliver, the
empty ring was a smudge on the dark card, and the leaves read as three blobs. What ships is the
version that survives the size it is actually drawn at.

### Plate 4 — the engine's own blue box

You asked to try the alt. The client builds `nameTagInfo` with its own defaults when the fields
are missing:

```js
backgroundColor         = hii3.backgroundColor         ?? "#22283b"
subtitleBackgroundColor = hii3.subtitleBackgroundColor ?? hii3.backgroundColor
```

So the navy box in every lobby screenshot is **those two defaults**. Plate 4 adopts the palette
and keeps our two lines and type colours — the same box the rest of the game wears, with a job
under the name:

```
/steward plate 4     engine navy #22283b, no border, name + occupation
/steward plate 0     our dark box
/steward plate 1     both lines on one row
/steward plate 2     name only
/steward plate 3     the engine's own tag, nothing custom
```

It is a live switch, so flip 0 and 4 until you like one and tell me the number — I will make it
the default rather than guessing.

**727/727** (10 new) — superseded by 511/511 in turn 37 · 76/76 · 40/40 · 50/50 · pack **87 files, 85,229 B**.

New checks: plate 4 writes a real plate rather than clearing it, uses `#22283b` for both fills,
has no border, keeps the name and the occupation, and says which layout it chose.

---

## Turn 37 — the frames are deleted, not parked (build `-r`)

You looked at the pack and said: remove the animated frames, only have the shit needed. So the
74 frame PNGs are gone, and so is every line of code that stepped through them.

### The pack is ten files

| | before | now |
|---|---|---|
| PNGs | 84 | **10** |
| texture bytes | 55,902 | **3,123** |
| pack zip, unpacked | 87 entries | **14** |
| what each file is | 10 icons + 74 frames | one icon per slot, nothing else |

Nothing is orphaned: ten files, ten slots, one owner each. `tools/render_picks.py` is now the
only thing that writes the folder, and it **prunes anything it did not just draw** — so a stale
frame cannot survive a rebuild. That is the fix for the foot-gun I flagged last turn: there is no
longer a second tool that regenerates the old art and wipes your picks.

### The animation code is gone from the source, not disabled

Removed outright: `ST_FRAMES`, `ST_CRATE_FRAMES`, `ST_SALV_FRAMES`, `stAnimTick`, the tick-counted
cadence, the frame cache, the hold-after-press timestamp, and `/steward spin`. Not off-by-default,
not behind a switch — absent. `/steward spin on` now falls through to the conversation like any
other unknown word, because deleting a switch must not leave a word that pretends to work.

World code: **94,177 → 84,116 B** (−10 KB). The board has no per-tick write of any kind left in
it, which is exactly what makes the click test conclusive.

### Tests that pinned the animation are replaced by tests that pin its absence

**511/511** (was 727 — the 216 checks that measured frame cadence, duplicate frames, hold windows
and per-screen strips had nothing left to measure). What replaced them:

- the file contains **no** strip, cadence, tick handler, frame state, hold timestamp, spin switch,
  spin subcommand, or call to `updateShopItemForPlayer` — ten separate assertions;
- every screen, ticked 30 times, writes zero frames, and a rejoin does not change that;
- the pack holds **exactly** the ten textures the code names, and the code names exactly ten slots;
- `/steward plate 0|4`, `/steward safe`, `/steward reset` still answer and still mean what they say;
- the tick still runs — removing the animation did not remove the clock.

---

## Turn 38 — seven things the screenshots showed (build `-s`)

All seven from your three captures. Two of them were the build telling on itself.

### 1. A crate buys a crate

The purchase charged coins, rolled a die and credited **thread** while the crate counter moved
by one — one press, two numbers, and the thing printed on the card was neither of them. Now:

```
+1 FRAYED CRATE  · you hold 1 crates
```

The roll is gone, the range is gone from the table, `stRoll` is gone from the file. **Thread
now comes from salvage and nowhere else**, which is what makes each counter do one thing:
crates are bought, gear is broken down, thread is sold.

### 2. The crate cards lost their noise

`UNCOMMON · 2,000 coins · thread 30-80 · 0 held` → `UNCOMMON · 2,000 coins`. The hub's
`0 HELD` chip is gone too. The count lives in the footer, where the other totals already are.

### 3. A stand keeps its own picture when it is empty

SELL MATERIALS and SALVAGE GEAR fell back to the empty-slot ring, so an empty board was three
identical blank cards. They now always carry the coin and the hammer.

### 4. Selling has a size row

**1 · 10 · 50 · ALL**, remembered per player like the crate sizes. `ALL` is evaluated when you
press, not when you chose it, so it means "everything I hold" — the card and the footer
re-price themselves as the stack changes. The 500-a-lot ceiling is gone with it.

### 5. The board's title field is centred

`.ShopItemHeader` now grows into whatever height the card has and centres its children. On the
chooser — one card per row, so the panel stretches it — the title had been reading as a
caption that slid down the card under the artwork.

### 6. The log box is quiet

`api.log` no longer reports presses or button presses. That was four lines per purchase for
every player in the world. **Errors are still logged once each and the build stamp still
appears** — that is how you catch two copies of the code running. `/steward diag` still counts
every press that arrives.

### 7. The plate is the engine's own tag again

This is the one that was actually broken. The full-width black bar in your screenshot is what
happens when we style every field: width, padding, background and subtitle background are all
ours, and the client simply lays out what it is given.

**The reference is an ordinary lobby NPC, so the fix is to stop styling.** Plate 0 — now the
default — hands the client a name and a job and *nothing else*:

```js
{ content: [{ str: "The Exchange Steward" }],
  subtitle: [{ str: "Shopkeeper · crates, thread and coin" }] }
```

No colour, no border, no `minLighting`, no font size. The client fills in its own defaults
(`backgroundColor ?? "#22283b"`, `subtitleBackgroundColor ?? "#1a1e2d"`) and sizes the box to
the text, which is the tag every other NPC wears. The four styled layouts are one command away
and were renumbered:

```
0  ENGINE TAG · VANILLA   (default)   3  NAME ONLY
1  OUR BOX                            4  ENGINE BLUE BOX
2  ONE LINE
```

**537/537** · 76/76 · 40/40 · 50/50 · pack still 14 entries, validates.

---

## Turn 39 — colour, quiet, and crates you can hold (build `-t`)

### 1. The name is a real gradient

A name tag is a **canvas**, not DOM. The client's renderer does exactly one thing to a string:

```js
en(ni, hii, Qi, Vi, ei, Hi) { ni.font = ei; ni.fillStyle = Hi; ni.fillText(hii, Qi, Vi); }
// fillStyle comes from Kb(ni.style) — ONE solid colour per element
```

There is no gradient object it will take. So the ramp is **one element per letter**: sixteen
elements, each with the next step of a three-stop ramp, and the canvas draws them at their own
x. That is a real horizontal gradient rather than a tint.

```
/steward name gold | ember | jade | frost | blood | violet | plain
```

**The box is untouched** — plate 0 still sets no background, border or size, so the engine keeps
drawing its own tag and we only colour the words. `NAME_TAG.html` shows all seven at the
engine's own sizes, generated from the same `stRamp()` the world code runs.

### 2. The menu talks in the menu

Every purchase beat was said twice — the shop footer and a chat line — and the arm beat put a
**countdown** in chat: *"press again within 3s. Nothing has moved yet."* The footer already has
the card's title and the button already says CONFIRM.

Chat now carries only what happens **outside** the board: `/steward` replies, the greeting, the
guide, a refused plate, the two-pastes warning. Purchase feedback — success, refusal, the
confirm beat, "bag is full" — goes to `sendOverShopInfo` and nowhere else.

### 3. A crate is an item in your bag

The count was a digit in a save file: you could not see it, carry it, or drop it. The purchase
now calls **`api.giveItem(id, itemName, n)`** with the very item whose texture *is* the crate
art, so a crate lands in the hotbar and stacks there like anything else — painted as a crate
because the pack repaints that item.

Three things that follow, all handled rather than hidden:

- **A full bag is refunded.** `giveItem` returns how much it actually took; anything that did
  not fit is refunded at the unit price and the footer says `BAG IS FULL`.
- **The count reads the INVENTORY** (`getInventoryItemAmount`), not the save. The save keeps a
  mirror so the footer still has a number on a lobby without that call.
- **Crates stay off the other two counters.** They are unwoven non-gear items, so SELL skips
  them and SALVAGE skips them. Buying fifty crates cannot flood either board.

**553/553** · 76/76 · 40/40 · 50/50 · pack unchanged (14 entries).

---

## Turn 40 — everything compressed, and proven (build `-u`)

You asked for maximum compression with no compromise. The compromise on this kind of job is
always the same one: a minifier quietly changes something nobody tested. So the build is only
called finished when three different kinds of evidence agree.

### The numbers

| file | before | after | |
|---|---|---|---|
| `HOLLOWREACH_STEWARD_WORLD_CODE.js` | 92,672 B | **41,864 B** | −54.8% |
| `Hollowreach/css/hollowreach.css` | 29,999 B | **10,767 B** | −64.1% |
| `HOLLOWREACH_SHOP_BOARD_LAB_WORLD_CODE.js` | 15,345 B | **8,754 B** | −43.0% |
| `HOLLOWREACH_PICKER_LAB_WORLD_CODE.js` | 7,678 B | **3,730 B** | −51.4% |
| `Hollowreach.zip` | 15,488 B | **8,302 B** | −46.4% |
| `HOLLOWREACH_CAMPAIGN_28_MIN.js` (new) | 510,403 B | **443,179 B** | −13.2% |

The world code is now **one line**, with a single banner carrying the build stamp.

### Where the bytes came from

Terser (real scope analysis, not regex), configured for exactly this file:

- **engine hooks untouched** — `onPlayerJoin`, `tick`, `playerCommand` … are writes to globals
  the engine owns. They cannot be renamed or dropped, and they were not.
- **no `unsafe_*` options, no top-level dead-code elimination, no property mangling** — `.str`,
  `.style`, `.key` are API object shapes, and guessing at them is how a minifier breaks a game.
- **one wrapper, and it earns its 16 bytes.** The file is not free-standing: it has to leave
  `onPlayerJoin` and friends on the global object. So `!function(){ … }()` wraps it — the hooks
  are *writes to undeclared globals* and still escape the wrapper, while our own ~60 internal
  names become function-scoped and can safely be shortened to `e`, `t`, `n`. Without the
  wrapper the same 5 KB would put sixty short names into the world's global scope, which is a
  collision waiting for the next pasted script. A test pins the wrapper so it cannot be
  "simplified" away.
- **ES5 in, ES5 out**, and the trailing `null;` is put back (terser deletes it, correctly, as a
  side-effect-free expression; the house convention keeps it).
- **UTF-8 kept** — a `\u00B7` escape is six bytes where the character is two, so `ascii_only`
  would have made the file bigger.

### Why this one can be trusted

`tools/verify_build.sh` is the only thing allowed to call a build done. Three kinds of evidence:

1. **every suite runs against the shipped bytes** — 560 steward checks, 76 board, 52 picker,
   40 campaign;
2. **the same suite runs against the annotated source and the outputs are diffed** — 560
   observations, identical line for line;
3. **a seeded fuzz session drives both builds and diffs the entire api call log** — ~15,000
   calls per seed, four seeds, 60,000 calls of joins, commands, presses, alt-actions, clicks,
   board closes and ticks. Byte-identical traces.

### Two things the build caught

- **The pack compiler needs the trailing `;`.** The first CSS minifier stripped the last
  declaration's semicolon in each block — standard CSS practice — and `validate_pack_folder.py`
  reported **50 declarations silently dropped**. Bloxd splits declarations on `;` and discards
  the unterminated one. Fixed, and pinned by the validator.
- **The picker lab's chapter test edits source text** (`var PL_MODE = "binding";`), which a
  mangled build has renamed. That one check now reads the annotated source; everything else in
  that suite runs against the shipped bytes, and a new check asserts the two builds render the
  identical board.

### What you edit from now on

`src/*.annotated.js` is the source of truth; the shipped files are generated. `BUILD.md` says so
in one page. The build stamp moved to `-u` precisely because the artifact changed: if
`/steward stamp` still says `-t`, the paste did not take.

---

## Turn 62 — seven ranks at the old height (build `-n`)

> "no move it higher up. the same height it was"

The lift goes 3 → 4.8, exactly the three lost rows back: ranks 1–7, the
headers, the trophies and the glints all ride precisely where they rode with
ten. Only rows 8–10 are gone, off the bottom. (Side gift: the figures'
plates now clear the lowest rank with room to spare.)

---

## Turn 61 — revert to solid, down to seven (build `-m`)

> "revert. and make it top 7. and compress code"

The `-l` experiment is fully reverted: rank rows stand solid again at 0.7
and the champion plates read MOST COINS under their names once more. The
boards slim from ten ranks to seven — shorter columns, same gold. (Tighter
boards, tighter hall: seven rows at 0.6 step the columns down two blocks.)

---

## Turn 60 — the ranking yields to the avatars (build `-l`)

> "the avatars should have priority or opacity compared to the ranking"

The screenshot showed the truth: #3 clear and gorgeous at the side, #1 and
#2 buried where the translucent rows cross them. The decompiled nametag
renderer was checked first — tags are canvas sprites composited over meshes
with no depth/priority flag anywhere in `nameTagInfo`, so there is no switch
that puts a farther mesh over a nearer tag. Opacity it is: all thirty rank
rows drop to half-ghost backplates (0.35 alpha, headers stay solid at 0.7),
and the champion plates slim to a single line — the MOST COINS subtitle is
gone, the board header already says it. The figures keep full solid: they
glow through the slats instead of drowning under them.

---

## Turn 59 — figures behind, faces front, him frozen (build `-k`)

> "revert their positions. make them move 10 blocks back and reverse position
> of their faces" / "make npc move 2 blocks right and 2 blocks behind" /
> "make npc unmoveable. players can push npcs rn"

The rightward move is reverted: the trio centres on the coins board again,
dropped ten blocks back to five behind the boards, faces reversed to the
front (a guarded turn call every sync — if the engine ever ignores rotations
on meshes, it fails silent and the suite still pins the call). He stands two
right, two back of the first board. And the freeze: all thirteen locomotion
levers at zero — both speeds, both multipliers, both jump impulses, chase,
territory, hostility, knockback, flee, both follow radii — re-asserted every
five seconds. Honest limit, stated plainly: the full mob-setting list has no
anti-collision switch, so a determined shoulder may still nudge him; the soft
cage holds everything the engine exposes.

---

## Turn 58 — the figures move right of the hall (build `-j`)

> (screenshot) "u see the avatars on the left? they need to be on the right."

The trio floated centered on the coins board, which from the usual front
angle reads as overlapping the boards' left half. They now float right of the
whole hall — four blocks past earned, still five out front on the placer's
side, still staggered #1-highest. The sweep, the tags, the headroom proof:
all follow the new centre.

---

## Turn 57 — room to breathe between ranks (build `-i`)

> "need more space between all consequtive ranks"

Row spacing 0.4 to 0.6. The header, trophy, and glints ride relative, so the
whole board stretches cleanly and nothing else moved. All 126 hall checks
green untouched — the suite derives every position from the live entities.

---

## Turn 56 — figures on your side, big trophies, every board its colour (build `-h`)

> (screenshot) "they are BEHIND the board" / "the trophy looks too small" /
> "also need more colour"

Behind because the figures always stood at plus-five z while the screenshot
was taken from minus-z. Now `/hall place` reads which way the placer faces
and the figures stand on that side — the facing rides with the origin, so
re-pastes remember. Trophies went from size 3 to size 5 at the same gap. And
the colour: green hours, gold purse, purple lifetime — header titles, row
values, and the breathing glints all tinted per board, medals and frames
untouched. The figures grew too (1 / 0.9 / 0.8) so they read as people at a
distance; the headroom proof still clears.

The green `...onPlayerLeave, ...onPlayerClick` fragment in two screenshots
now: it is not ours — no source prints callback names. If it survives a
rejoin, the full line will name its owner.

### Tests

126 checks for the hall (up from 120: the facing, the remembered side, the
colours three ways, the bigger bodies and crowns), 662 for him, 100 for her.
888 checks in total across the three suites, all green.

---

## Turn 55 — he cycles, the podium is gone, wizards wait the empty slots (build `-g`)

> "make chronicler's dialogues cycleable" / "the avatars didnt spawn this time" /
> "just make the avatars spawn on different y levels. dont make podiums." / "the
> podium mesh is on the back side. make it to the front." / "remove the podium
> mesh. compress code"

Five in one. His four lines cycle forever now — clicks and standing time both
move the wheel, no last line, no short bow (the heard/short/done machinery is
deleted, not disabled). The podium mesh is deleted with it — tiers, tier tags,
tier adopt, all gone — and the sweep still eats build `-f`'s stray tiers by
prefix on the next place. The three figures float five blocks out front at
staggered heights, #1 highest, biggest, and middle; the headroom proof holds
with room to spare. And something always stands now: holders in their own
faces, the faceless and the vacant as wizards — so "didn't spawn" can only
mean no one ranks yet, never an empty plinth. Shipped compressed as always,
21,152 bytes.

### Tests

120 checks for the hall (up from 123: the tiers out, the wizards and the wheel
in), 662 for him, 100 for her. 882 checks in total across the three suites,
all green.

---

## Turn 54 — no face, no statue; trophies back down; air above the tags (build `-f`)

> (screenshot) "yea.. fix this."

The screenshot showed three real faults plus one of ours. First, the golden
blobs: a Person mesh with empty textures renders as a faceless gold lump, so
all three vacant statues stood as blobs. Now a statue stands only for a holder
with a face — the vacant and the faceless are named on their tier instead, and
the tier goes bare the moment a statue stands. Second, the trophies orbited:
back to the approved one-point-two gap over their headers, keeping the bigger
size. Third, the statue tags plastered the coins board's bottom rows: the
boards lifted one more block, so clean air sits between the tags and rank 10.
The tiers are named HALL_TIER_0/1/2 now (adopted by the ensure like everything
else), and the sweep is back to meshes only — build `-c`'s NPCs are long gone.

The fourth fault was procedure: the yellow warning in the shot says two copies
were alive at once, `-d` and `-e` fighting over the same statues. Paste, then
rejoin — every time.

### Tests

123 checks for the hall (up from 116: the conditional statues, the tier tags,
the rank-loss teardown, the trophy gap, the faceless named on tiers), 662 for
him, 100 for her. 885 checks in total across the three suites, all green.

---

## Turn 53 — a stepped podium, and heads that clear the tenth row (build `-e`)

> "make a podium for the positions (height different n stuff)" / "bring the
> avatars to the front" / "the max height of the avatar that gets 1st — the
> ranking's 10th spot should be higher than that" / "make trophy bigger too"

The podium stands four blocks in front of the coins board, classic order:
silver left, GOLD centre, bronze right, stepped 0.75 / 1.0 / 0.5 with #1
tallest, biggest (0.875), and middle. The ceiling is engineered, not eyeballed:
the boards rose two blocks, so #1's head tops out at 7.575 against the tenth
row at 8 — clear by nearly half a block even if the Person mesh runs tall —
and the suite asserts the inequality from the live entities every run. The
trophies went half again as big (size 3) and ride higher over their boards.
Forty-five meshes a sweep.

### Tests

116 checks for the hall (up from 111: the tiers, the slots, the sizes, the
headroom proof, the bigger trophies), 662 for him, 100 for her. 878 checks in
total across the three suites, all green.

---

## Turn 52 — real faces: you were right about the leaderboard (build `-d`)

> "wdym? why? the ranking leaderboard system has it im pretty sure"

You were right, and the correction is on record: Turn 49's "no World Code
score API" checked the wrong board. The physical 3D Leaderboard mesh is indeed
Studio-fed only — but the lobby leaderboard, the one behind G, is fully
writable from World Code, and the decompiled client proves the name column
renders each player's real avatar beside their name. Two past turns of
"borrowed faces" apologies are withdrawn. What stands now:

The G menu carries our three scores — Name, Coins, Earned, Gameplay — columns
dealt once per visit, values refreshed on join and every poll, sorted
purse-first with lifetime and hours as tie-breaks. Real faces, live lobby,
sorted by the engine itself.

And the podium statues wear real faces too. Each poll reads the top three
holders' equipped cosmetics — nine slots, internal `_none` refused — and wears
them on Person meshes, updated in place, never rebuilt. Holders who leave keep
their cached faces (30-day rot, keyed by database id); strangers nobody has
seen wear the default body. The NPC statues retired after one turn — re-place
sweeps them — along with their borrowed-face gestures. #1 stands tallest in
the middle at 1.2 scale.

The one limit that survives, honestly: the G board only ranks players in this
lobby right now. The all-time cross-lobby top ten is still the physical boards'
job — gossip, not engine. That is why both exist.

### Tests

111 checks for the hall (up from 100: live faces, `_none` filtering, in-place
refacing, the departed cached, the stranger defaulted, the NPC retirement, the
columns and values of the lobby board), 662 for him, 100 for her. 873 checks
in total across the three suites, all green.

---

## Turn 51 — the three richest stand before the coins board (build `-c`)

> "can u also have like have the top 3 player characters for the most coins
> option"

The honest limit first: nobody's actual character can stand there. The engine
has no API that reads a player's skin and none that writes one onto an NPC —
the ten preset faces are all anyone gets. So the top three stand as statues in
borrowed faces (leo, emma, default), renamed every poll to whoever holds MOST
COINS #1–3, each tagged in the row style — medal rank, white name, gold purse —
with MOST COINS beneath. #1 strikes the champion's arms-up V in the middle; #2
and #3 stand proud beside him. Fewer than three fortunes and the empty plinths
read AWAITING A CHAMPION.

They are statues in behaviour too: frozen, idle, never watching, and taps on
them reach no talk and no board — the click guard only knows the Chronicler.
The sweep learned the difference: HALL-prefixed NPCs are despawned, meshes are
deleted, and re-place still raises exactly three. `/hall where` names them
alongside him.

### Tests

100 checks for the hall (up from 79: the podium, the renaming, the vacant
plinths, the frozen idle, the poses, the silent taps, the despawn sweep), 662
for him, 100 for her. 862 checks in total across the three suites, all green.

---

## Turn 50 — the Chronicler, and a hall dressed for him (build `-b`)

> "make it look better. u even have access to texture packs." / "make an npc too
> for ranking. like it only has dialogues and tell u like theres a ranking, we're
> tracking u or smt smt. own animation too." / "npc on left, most gameplay on
> left, most coins in mid, most earned on right" / "custom animation for npc too"

Two honesties first. The texture pack cannot touch the hall — boards, trophies,
and nametags are engine meshes, and the pack only re-skins blocks, items, and UI
— so the beauty is all engine dressing, and the pack is byte-identical: fifteen
files, untouched. And the "billboard back-panel" idea died in the decompile: the
client's autoRotate spins the mesh continuously, so a back panel would pirouette
all day. The glints stand still instead.

What stands now, left to right: the Chronicler, then MOST GAMEPLAY, MOST COINS,
MOST EARNED. He is dialogue-only — four lines in his posh voice ("we're tracking
you" is the third), a click moves him on, the click past the last line replays
the bow, and no board ever opens: the suite asserts zero shop calls out of the
hall. He watches whoever stands nearest and idles when the hall is empty, his
name burns in a gold gradient with "Ask the ranks" under the crosshair, and his
flourish is his alone — right arm sweeping up toward the boards and across, left
hand presenting low, one nod, 2.2 seconds, no node shared with theirs. He wears
leo, and `/hall skin <name>` changes it from the same ten. The boards match him:
dim kickers on the headers, medal rank / white name / gold value on every row, a
gold trophy and a breathing gold glint over each. Thirty-nine entities a sweep,
and the chain is six hooks now — click and alt joined so his taps reach the base
too.

### Tests

79 checks for the hall (up from 46: his talk and replay, his watching, his face,
the order, the dressing, the six-chain), 662 for him, 100 for her. 841 checks in
total across the three suites, all green.

---

## Turn 49 — the Hall of Fame: three top-ten boards, ranked by gossip (build `-a`)

> "how about Most Gameplay and Most Coins, for now" — picked: gossip boards, both
> coin readings, playtime. "add both."

The third paste. Three boards stand in a row where the owner places them: MOST
COINS (the wallet now), MOST EARNED (lifetime trade income), MOST GAMEPLAY (time
played) — ten ranks each, medals for the top three, NONE below the last name.

Two findings shaped it. First, the engine's own leaderboard boards cannot be fed
from World Code — the whole API reference has no score method, so the screenshot's
beautiful native board is spawnable but unwritable, and its scores must come from
Studio. Ours are invisible blocks wearing name tags, ranked by the gossip the
open-source boards proved: every player carries the three top-tens in their own
save, joins merge them with the lobby's, and the best-known ten spreads lobby to
lobby. Ours adds what theirs lacks: entries rot after 30 days unseen, live coins
take the newest sighting while monotonic scores take the highest, names with
spaces survive the wire escaped, and nothing is broadcast or repainted unless it
changed. Second, lifetime earnings needed no new tracking at all — the steward's
soldTotal already accumulates exactly the trade income (refunds and grants never
touch it), so the hall reads his save the way the guide reads his thread, and
neither paste changed.

Playtime banks every 30 seconds into its own key, so a crash costs one poll, and
leaving banks the goodbye. The poll ranks everyone present on all three boards and
repaints changed rows only; between polls the world is not written at all. The
steward's owner holds the hall too — place and remove refuse strangers, read-only,
failing open when no owner is on record.

### Tests

46 checks for the hall: the 4-hook chain both ways, join-spread, truncation to
ten, newest-wins against highest-wins, 30-day rot, silent settled joins, banking
across visits, soldTotal read with his keys provably unwritten, thirty-three
entities placed six apart, medals, time in hours and minutes, escaped names,
ghost-sweeping re-place, the owner gate, and zero writes between polls. 808 checks
in total across the three suites, all green.

---


## Turn 48 — no scales, a voice, a face, and silence in chat (build `-b`)

> "remove net worth thing" / "have some dialogues too" / "have a feminine skin" /
> "no chat msgs please" / "polish too"

Four directives, one turn. The NETWORTH card is gone — card, weighing functions,
his save key, the footer coins, the "to your name" greeting, all of it — and the
scales texture went with it, so the pack is fifteen files again. Her board is ways
first, answers after, nothing else.

She talks now: four lines in the dialogue panel under your crosshair, in a soft
voice with her name above them, the first visit full and every return visit one
line. A click moves her on; the click past the last line opens the board; walking
away takes her voice down. And chat is silent: every command reply, every warning,
the arrival line, all of it moved into the panel. The suite scrapes her source for
chat calls and finds none.

She wears emma, and `/guide skin <name>` changes it — the same ten skins as his,
respawned where she stands. The polish: the footer reads ways-marked and arrow
only, the WHERE DO I START answer no longer begins with a weighing that does not
exist, and opening her board stops her talk first, the way his does.

### Tests

100 checks for her (up from 88: the talk, the skin, the silence, all pinned), 662
for him (his pack pins narrowed to fifteen with the coin echo still the one named
exception). Both suites run against the shipped bytes and the identical board is
asserted both ways. 762 checks in total, all green.

---


## Turn 47 — Silkfly answers, and her six icons join the pack (builds `-ac` + `-a`)

> "guide" — picked: she points, he sells. Her travel answers; his guard holds.

She is the second NPC: Silkfly at her own spot, on the shared wallet, with her own
board (`hr_guide`, 96 slots below his). Walk into her 3 blocks and she waves, talks,
and lights a gold arrow at the steward with a waypost readout — who, and how many
blocks. Her cards: NETWORTH (the scales — 100 coins plus held plus woven, each on
its own line), GO · THE STEWARD and GO · MARKED WAY (press to point, press again
within 3 seconds to travel — a respawn at his counter, and a stale first press only
re-arms), CLEAR (the X — the arrow comes down), and three explainers: what thread
is, what crates are, where to start. Walk away and her board shuts itself past her
radius, on the same curtain rule as his. She shares his watch (idle or watching,
never anything else) and his manners: B is never fought, and her board carries no
steward tabs.

He changed by one line: his bought handler now ignores any press whose category is
not one of his own. Without it her cards would have landed on his counter — same
lobby, same callback. Pastes go steward first, guide after: she chains onto his
loader, nine hooks of nine, and the chain is pinned both ways (9/9 together, 0/9
alone).

Her six icons are drawn, not borrowed: scales, waypost, bolted X, the unpicked
spool for the thread answer, a die for crates, steps with a light for the start.
Six rare fish nobody holds carry them, the way his ten do. Her stew card wears his
coin texture on purpose — it points at him, so it looks like him. The pack audit
now covers both NPCs: sixteen files, seventeen namings, nothing missing, nothing
left over. Along the way the audit itself got fixed — it scraped a table name the
minifier renames, so it had been failing outright; it reads the annotated sources
now.

### Tests

88 new checks for her, 18 new for him: his bought guard (her press ignored, his
own press still answers) and his ten-slot pack pins widened to the sixteen-file
pack, with the coin echo as the one named exception. Both suites run against the
shipped minified bytes, and the build now asserts her source and her shipped file
render the identical board. 752 checks in total, all green.

---


## Turn 46 — he watches the nearest browser (build `-ab`)

> "make npc follow player (no movement, but like head and body movement,
> in their proximity)"

The mob API has exactly this: `watching` is "stood still looking at the target".
The 250 ms think now picks the nearest player in card range and sets him watching
them — head and body, no feet — and back to `idle` when the stall is empty. Nearest
wins; a new nearest re-sends, because the memo names the target. Both states are
held, so the AI never wanders off them, and each change is sent once, not four times
a second. His whole AI vocabulary is now `idle` and `watching`: no chasing,
following, walking or turning state is ever issued, and his speed stays zero. This
also defused a landmine — the think called an AI setter that was never defined — and
the spawn dress routes through the same setter, with the memo cleared so a respawned
body always gets its standing orders (a re-dressed mob used to be assumed idle).

### Tests

6 new checks, 646 in total, all against the shipped minified bytes: he watches the
browser in range (held), is told once rather than every tick, stands easy when the
stall empties, follows the nearest of two, turns his head when the nearest changes,
and never leaves the idle/watching vocabulary. Block 18 was rewritten for the new
contract — it had pinned "idle throughout", which this turn deliberately changes.

---


## Turn 45, continued — slot cards wear their own look (build `-aa`)

> "what about the icons for the sellable items" — picked: each item's own look.

A material card used to wear the thread art and a boss material the coins art. Now
every slot card shows its own texture: the Thread stack its bundle, the spear its
shears. The picture is the slot's own name read from the live inventory — a slot
cannot hold an item the game does not have, so no name table came back for this —
and it is never the woven label, which is a made-up name no texture answers to. Two
things fell out of the same change: untagged gear on salvage used to wear the empty
ring (the kind table had no entry for it), and now shows its own metal; and the two
dead kind entries with it are deleted. The "?" guard still pins every piece of fixed
art against the client catalogue — the audit found that dump is partial (no dirt, no
stone), so it pins our choices, not the game's.

### Tests

7 new checks, 640 in total, all against the shipped minified bytes: material and boss
material cards wear the slot's name; no slot card wears a woven label; tagged and
untagged gear wear their own metal; no slot card anywhere wears the ring.

---


## Turn 45 — the board reads as built: sellables, size row, way home (build `-z`)

> "all sellable items come before quantity"
> "all salvageable items come before the choose counter thing."

The screenshot showed why this needed more than creation order: the Frayed Crate card
was created before the size row and still rendered after BACK. The shop dump explains
it — the item grid renders `Mh(items)`, keys sorted by `sortPriority` descending, and
a card without one keeps first-created order. So anything that appears late (a crate
tier bought after the first render, fresh loot) appended itself at the very end, past
BACK. Every card now takes its index as its rank (`sortPriority = 1000 - i`), so the
board always reads exactly as built: on SELL, materials · thread · crates, then the
SIZE row, then BACK; on SALVAGE, gear, then BACK. The type confirms it ("Descending,
bigger number means closer to the top"), and the proximity/hidden updates merge, so
the rank survives every darken and relight.

### Tests

7 new checks, 633 in total, all against the shipped minified bytes. The suite
replicates the client's own ordering — stable sort by `sortPriority` descending over
first-created order — across every render of the session, and asserts the board reads
sellables above sizes above BACK even when the crate tier is created two renders late,
and gear above BACK with BACK last on salvage.

---


## Turn 44 — sold-out cards leave the board, and the size row states the rule (build `-y`)

> "after ive salvaged an item, or sold something completely, can that item listing
> be deleted/cant be seem by the player."

Every press already re-renders its counter from the live inventory — but a re-render
only writes the cards that still exist. The per-player copy of a salvaged slot, a
sold-out material or an emptied crate tier sat there still lit after its trade, a card
for something the player no longer owns. (The harness had assumed a re-render replaces
the whole category; the game disagrees.) The render now snapshots which keys the
counter showed last time, and anything missing from the new pass is switched dark with
the same `{ hidden }` update the proximity arm uses — the pin on card updates now
allows exactly those two shapes, and nothing else may touch that call. It heals
itself: loot landing in the slot again is re-created lit on the next render, and
pressing a gone card is refused ("That offer is no longer available"), never paid.
The thread card is the deliberate exception: at zero it becomes the "NO THREAD" notice
telling you where thread comes from, rather than vanishing.

> "in sell option, it says 0 thread per sale, for the size. make it say smt like
> sell x items per sale or smt."

The size row counted thread — "×10 · 0 thread per sale" on an empty purse — while
sizing the crate shelf too, so the count lied twice. It now states the rule: "sell 1
per sale", "sell 10 per sale", "sell 50 per sale", "sell everything per sale" (with
the CHOSEN marker on whichever is set). The crate counter's own size row ("N crates
per purchase") never had the zero-count problem and is untouched.

### Tests

15 new checks, 626 in total, all against the shipped minified bytes:

- salvaging the needle darkens `salv_0` while `salv_1` stays lit, and pressing the
  gone card is refused;
- selling the thread stack darkens `sell_2` while the shard stays lit;
- selling the last Frayed darkens its crate card;
- the size row reads "sell N per sale" / "sell everything per sale", with "thread
  per sale" nowhere on the counter;
- loot back in an emptied slot re-creates its card lit.

---


## Turn 43 — the footer is a curtain, and crates sell back at 70% (build `-x`)

> "make this msg dissapear after 3 secs of it popping up on normal screen (not menu)
> and immediately after out of the proximity"

The screenshot showed the hub standing (`93372 coins · 45 crates · 0 thread · select
a counter`) stuck on an open field. The cause: the close handler clears the
`middleTextLower` line and then calls the footer writer, which puts it straight back —
with no timer to take it down. Now the line is a curtain: shutting the menu leaves the
standing up for **3 seconds** (`stMidHide`, expired on the 250 ms think cadence, same
shape as the dialogue expiry), and **leaving his range clears it at once** from the
proximity arm. While the board is open the menu owns the line and no timer runs. The
guide lives on `middleTextTop`, so it is untouched.

> "also make crates sellable (30% loss mathematically, but dont say loss, just say
> the sell value or smt)"

The sell counter now carries one card per crate tier held: `10 held · sells for 1,400
coins each`, verb `SELL · …` for the size-row lot (1 / 10 / 50 / ALL, shared with
thread). The rate is 70% of buy (`ST_CRATE_SELL`), and the word "loss" appears nowhere
near the cards — no test in the suite would pass if it did. The sale is the material
sale's shape: two-press arm (the lot is in the arming, so resizing re-arms), paid
first, crates lifted with `removeItemName`, count-verified, refund on refusal, save
mirror and `soldTotal` kept. One trap handled: the count falls back to the save mirror
at zero inventory, so the mirror moves *before* the shelf is touched — otherwise a
clean sale still counts the stale mirror and reads as a failure. Tiers held none of
simply have no card. Side effect of the same gate: bare thread with empty slots is a
sell counter now too, instead of a message card.

### Tests

17 new checks, 611 in total, all against the shipped minified bytes:

- shutting at the counter leaves the hub standing; 1 s in it stands, 3 s in it is gone;
- shutting and walking off clears it at once, and it stays cleared;
- ten Frayed puts `sell_crate_1` on the sell counter with holding + each-price, sized
  verb, and no "loss" on any card of the render;
- SIZE ALL + two presses pays 14,000 on 20,000 (70%), empties mirror and bag, and the
  footer confirms `+14,000 coins (10 FRAYED CRATES)`;
- no crates held means no crate cards; thread with empty slots sells.

---


## Turn 42 — B opens the menu; the counter is lit only at the counter (build `-w`)

> "when i press b, i want the menu to open, but inside the menu, there shouldnt be any of
> the npc's content, like buy/sell/salvage. when i get close to the npc, and interact with
> it, the menu appears. when i get out from the proximity, the menu dissapears."

Last build misunderstood this as "B must do nothing out there" and answered a faraway B
with a close. This build does what was asked: **B is never fought.** Visibility is per
player, through the documented `hidden` flag on each shop item ("hides item from shop
display"):

- the **global** copy of every card is created **once and dark**. It exists so a purchase
  has something to resolve against (per-player-only items do not resolve — proven in
  Turn 24), and it is invisible, so a player with no overrides sees no steward content.
  Once matters: a global create deletes every per-player override under the same keys,
  so the old every-render rewrite was stripping other players' numbers mid-shop.
- the **per-player** copy is **lit at the counter** (`hidden: false`) and **darkened away
  from it** (`updateShopItemForPlayer`, `{ hidden: true }`, once per departure — not per
  tick). The client drops a category whose cards are all hidden, rail tab included, and a
  board left with nothing closes itself.
- only a board **opened at the counter** (`stOurs_`) is ever shut behind a player who
  leaves. A B menu opened out there is none of ours and is left alone, as is a refusal:
  `/steward open` and the chat word still refuse far away, but the refusal shuts nothing.

Also read this turn, at your request: **every page of `bloxd.io/docs`** (via its
`llms.txt` index) — Welcome, Getting started, Snippets, How-Tos, the full API Reference,
Callbacks, Types, Entity/Mob/Vehicle settings, Client Options (all 3 parts), Changelog,
Variations, Plugins, SessionBasedGame, Interactable NPCs, Dialogue, Schematics, Mesh
Entities, QTEs, Dialogue Voices, Particles, Sounds & Music, Icons, Skins & Poses, and the
Block/Item name catalogues — plus the `code-api` GitHub repo and its Shop System notes,
which confirm `hidden` means "hides item from shop display" and that overrides resolve
player-first over global. Two things from the guides now baked into the comments: reopening
an open shop is a no-op (so `openShop` keeps toggle off from interactions), and
`onPlayerAltAction` re-fires while held (so non-idempotent interactions keep a cooldown).

### The crate count is per tier

> "if i buy 10 frayed + 5 flawless, the counting its giving me is 15. i only want the
> total count of the specific crate i just bought."

The purchase confirmation added all four tiers together. It now counts the crate on the
card and names it: `+1 FRAYED CRATE · you hold 11 FRAYED CRATES`. The hub and counter
footers still show overall totals — they describe the whole board, not the purchase.

### Tests

18 new checks, 594 in total, all against the shipped minified bytes:

- a join registers nothing; B far away is never closed, registers nothing, darkens nothing;
- at the counter every global is dark, every per-player copy lit, all four counters exist;
- walking away darkens every shown card exactly once and shuts nothing with no board open;
- walking back relights without re-registering or opening;
- leaving with our board open shuts it exactly once; `/steward open` far away refuses,
  shuts nothing, and names the distance;
- a static card is created globally exactly once across two players and a purchase;
- 10 Frayed + 5 Flawless + 1 Frayed confirms "you hold 11 FRAYED CRATES".

The animation scrape now pins the one allowed card update: every
`updateShopItemForPlayer` in the file must be the visibility switch carrying `{ hidden }`.

---


## Turn 41 — the shop is at the counter and nowhere else (build `-v`)

> "make it so the shop menu doesnt show up on pressing B. it should only show up in the
> proximity of the npc or clicking E to the npc. nowhere else should it pop up"

### Why B was opening a shop in the middle of nowhere

Not because of a key binding of ours — we have none. Bloxd's own client opens the shop board
from **B** and from the **hotbar shop button**, and gates both on exactly one thing: whether the
client holds any shop info for that player.

```
chunk 9, the key:      inputs.down.on("OpenShop", e => gi.s(e, SHOP, !isEmpty(shopInfo)))
chunk 19, the button:  HiddenButtonHotBarItem: isEmpty(shopInfo)
```

This file used to *pre-warm all four counters on join*, so that a category switch could never
arrive before the items did. That was the bug in disguise: every player was handed a full shop
the instant they joined, so the client's gate was always satisfied and B opened a shop anywhere
in the world.

### What it does now

| where you are | what B does | what E / clicking him does |
|---|---|---|
| never been near him | **nothing at all** — the client has no shop to open, and hides the hotbar shop button | nothing (he is not in reach) |
| walking up (within 4.5 blocks) | opens the counter | opens the counter |
| walking away with it open | — | the board closes itself, once, without a word |
| anywhere else after a visit | the board is shut again the moment it appears (see the caveat) | refused in chat with the distance |

One radius, `ST_N.near + 1.5` = 4.5 blocks, is now the definition of "at the counter" for
everything: warming the counters, arming the key, the chat word, `/steward open`, and shutting
the board when you leave. There is no band of ground where the board can open but not stay.

Also closed while we were in there:

- **`/steward open` far away** used to open the board anywhere. It now answers with the distance
  and the stall's location instead.
- **Typing `steward` in chat** used to open the counter from 400 blocks away — "on purpose". It
  now answers with the distance, and only opens when you are standing there.
- Greeting, dialogue and the E box are untouched: proximity still starts the conversation and
  never opens the board (that rule is still pinned by its own test).

### The one honest caveat

The client keeps a player's shop info for the whole session once it has been sent — categories
cannot be unregistered per player through the API. So after a player's **first** visit to the
counter, B out in the world is refused by us instead of by the client: the board appears and is
closed again in the same round trip. On a slow connection that can be a single frame of board.
A player who has never been to the counter never sees anything, because the client never opens
it in the first place. There is no chat noise either way.

### Tests

12 new checks, 577 in total, all against the shipped minified bytes:

- a join registers **no** shop item and **no** category;
- pressing B away from the counter is answered with a close, and registers no shop of its own;
- pressing B at the counter is not fought, and arms all four counters;
- walking up arms them without opening anything;
- walking away shuts an open board **exactly once** (not once per tick);
- with no body to measure, the gate fails open;
- `/steward open` from 60 blocks away opens nothing and says where he is.

The fuzzer now also spends steps walking (7 positions, including both sides of the range) and
toggling the board open, so the differential proof covers the new gates: four seeds, identical
api logs across the shipped and readable builds.

---

## Test counts

`388/388` steward (15 new) · `76/76` shop board · `40/40` campaign 28 · pack validates
(14 files) · CSS compiles with no unproven selector.

New checks: the guide starts at 1/4 for a new player, advances on talk, open and trade,
does **not** advance on choosing a quantity, is cleared from the screen when finished, and
is not shown again to a returning player; a familiar visitor gets exactly **one** line, not
six; a world pasted over warns in chat and rewrites the stamp only when it differs;
`/steward clean` removes a duplicate and leaves the real body alone.



## 1. The art moved off blocks and onto rare fish

Our icons were drawn onto `*_messy_stone` blocks. That was the wrong trade, and you named
why: **a player builds with those.** If someone walls a house in compressed messy stone,
every block in it becomes a crate.

Vanilla does the opposite — it spends **items nobody holds**: `alpha_moon_strongfish`,
`basalt_pipefish`, `coelacanth`, `boned_sturgeon`, `channel_sawfish`, `eagle_ray`,
`darter_shadow`, `nomai_moray`, `murk_stingray`. Exactly the species in your strip. A
player has to fish one up before they ever see it, and when they do it is one icon in a
bag, not a wall. Repainting it costs nothing.

Same nine drawings. New slots:

| drawing | item | file the pack ships |
| --- | --- | --- |
| Frayed crate | Alpha Moon Strongfish | `alpha_moon_strongfish.png` |
| Even crate | Basalt Pipefish | `basalt_pipefish.png` |
| Fine crate | Coelacanth | `coelacanth.png` |
| Flawless crate | Boned Sturgeon | `boned_sturgeon.png` |
| coins | Channel Sawfish | `channel_sawfish.png` |
| thread | Eagle Ray | `eagle_ray.png` |
| SIZE cards | Shadow Darter | `darter_shadow.png` |
| BACK | Nomai Moray | `nomai_moray.png` |
| empty | Murk Stingray | `murk_stingray.png` |

**The file name is not a guess.** I dumped the client's own catalogue — **534 items**, each
with its `type` and its `textureInfo` — to `.docs/items.json`, and every file above is that
item's real texture key. It is *not* derivable from the name: `Shadow Darter` →
`darter_shadow`, `Boned Sturgeon` → `boned_sturgeon`, `Alpha Moon Strongfish` →
`alpha_moon_strongfish`. A test now fails the build if a name is not in the catalogue or a
file is not shipped under its own key.

## 2. Animation: one item per frame, swapped on a running board

Your speedometer is dozens of textures, one frame each, swapped fast enough to look smooth.
Same mechanism here, at a size that suits a shop card:

- four more fish carry four frames of a **coin turning on its edge** — face, three-quarter,
  edge, return (`abyss_carp`, `aether_minnow`, `ash_lionfish`, `bamboo_catfish`);
- `ST_FRAMES` holds them in order, and the tick swaps the card's `image` every **220 ms**;
- the swap is `updateShopItemForPlayer(player, category, key, { image })` — the method that
  changes *existing* item properties. That matters: the alternative is re-rendering the
  whole category, which is what would make the board blink. One call, no rebuild;
- it only runs **while the board is open on the chooser**, only touches the **sell** card,
  and only sends `{ image }`;
- a lobby without `updateShopItemForPlayer` gets a still coin and a message that says so,
  rather than a tick loop throwing once a second.

```
/steward spin off    hold one frame
/steward spin on     start it again
```

Four frames is a glint, not a spin — enough to prove it works. The strip is data: add fish
to `ST_FRAMES` and the same loop drives more frames.

## 3. What this does not do (yet)

The reference lobby also has a **phone UI** (messages/jobs/cars), a **speedometer**, a
**quest banner with gold arrows**, and **billboard-scale block art**. None of those are in
this build, and the honest reason for each:

- the **phone** is only touchable through the client's `CustomButton` pane, which is one
  fixed stack on a screen edge — not a centred modal. Reporting that plainly is more useful
  than shipping a lookalike that behaves nothing like it;
- the **speedometer** is a per-frame image swap on an entity tag, which we have no entity
  to attach to;
- the **banner** is a world-space structure (billboard blocks), not UI.

---

## Test counts

`373/373` steward · `76/76` shop board · `40/40` campaign 28 · pack validates (14 files) ·
CSS compiles with no unproven selector.

New this turn: every icon and frame name is checked against the real 534-item catalogue;
every texture file is checked to exist under that item's own key; no slot may be a block, a
chest, or anything the counter trades; the glint must move, must touch only `stand:sell`,
must send only `{ image }`, must cycle all four frames, must never touch the wallet, must
stop on `/steward spin off`, and must not break a lobby that lacks the update method.
