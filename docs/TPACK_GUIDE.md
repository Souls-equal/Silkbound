# HOLLOWREACH texture pack + UI skin

**The pack is now the CSS skin and nothing else.** One folder, one file:

    Hollowreach/
      css/
        hollowreach.css

The 37 block tiles and the night skybox have been moved out to
`Hollowreach_artpack/` in this workspace. They were never what the Steward
needed — he is a mob, his board is a native shop menu, and the skin is CSS.
Everything that was not required for him has been taken out of the installed
pack, which is what the zip on disk now contains.

If you ever want the world to look cold again, `Hollowreach_artpack/` still
has `textures/` (37 tiles) and `skyBoxes/default/` (six faces), and the rules
below still apply to it — just copy those two folders back in beside `css/`.

Version **3** — the CSS is a full skin of the real in-game shop, built against
class names read out of Bloxd's own client bundle.

---

## Install

1. Bloxd → **Options (O)** → **Texture Pack** → **Custom**.
2. Drag the **folder `Hollowreach/`** onto the drop zone (or click it and pick the folder).
   Not the zip. Not the files inside. Not the zip *and* the folder.
3. Refresh. Leave *Disable Block Texture Atlas* **unchecked**.

`Hollowreach.zip` is the same folder zipped, for keeping a copy. **Extract it first** — the
uploader takes a folder, never a zip.

---


## Install

1. Bloxd → **Options (O)** → **Texture Pack** → **Custom**.
2. Drag the **folder `Hollowreach/`** onto the drop zone (or click it and pick the folder).
   Not the zip. Not the files inside. Not the zip *and* the folder.
3. Refresh. Leave *Disable Block Texture Atlas* **unchecked**.

`Hollowreach.zip` is the same folder zipped, for keeping a copy. **Extract it first** — the
uploader takes a folder, never a zip.

### Why you got "Invalid Texture Pack Folder"

That message is the client rejecting the folder during parsing, and it is a single `try/catch`
around the whole folder read — so it tells you nothing about *what* was wrong. The parser is
in the client bundle (`static/js/v98qt8.main.*.js`, the texture-pack folder reader) and it
enforces this:

```js
if (1 !== roots.length) throw new Error;                 // drop exactly ONE folder
root.children.forEach(c => {                             // every direct child must be...
  if (!['textures','models','skyBoxes','css','animations'].includes(c.name))
    throw new Error;                                     // ...one of those five names
});
```

The previous build had a **`pack.json` at the root**, and the pack root also carried
`models/README.txt` and `skyBoxes/README.txt`. `pack.json` is not in the allowlist, so the
entire pack was thrown away before a single texture was read. **A folder texture pack has no
manifest at all** — there is no `pack.json` in this format, and no name/author/preview field.
The client names the pack after the folder itself, which is why the folder is now called
`Hollowreach` and not `HOLLOWREACH_TPACK` (which is what it used to be called).

Two rules that follow, and both cost people a lot of time:

- **Nothing else at the root.** No `README.md`, no `LICENSE`, no `preview.png`, no `.DS_Store`.
  Delete it or move it inside one of the five folders.
- **`skyBoxes/` takes folders, not files.** Each child of `skyBoxes/` is one skybox, named
  after the folder, and its faces must be named exactly `nx ny nz px py pz`.

If you extract on macOS, **delete `__MACOSX/` and any `.DS_Store`** before uploading — either
one at the root invalidates the pack.

### The zips are packed root-level on purpose

`Hollowreach.zip` and `HR_SMOKE.zip` contain `textures/` (and `css/`, `skyBoxes/`) at the
**top of the archive**, not wrapped in a named folder. That is deliberate: Windows "Extract
All" and macOS Archive Utility both create one folder named after the zip, so the result is
`Hollowreach/textures/…` — never `Hollowreach/Hollowreach/textures/…`. The earlier zips
wrapped the folder, and extracting them produced exactly that double nesting, which the
client rejects before reading a file. Do not "fix" this by adding the folder back.

### If it still refuses: bisect in ten seconds

`HR_SMOKE/` is a pack with one file in it — `textures/stonebrick.png`, nothing else.
Drop it. It cannot fail for any content reason, so it splits the problem in half:

- **`HR_SMOKE` loads** → the fault is inside the big pack. Compare the two trees.
- **`HR_SMOKE` is refused** → the fault is the drop itself, not the pack. Almost always
  one of these:

  ```
  Hollowreach/Hollowreach/textures/…     <- extracted one level too deep
  __MACOSX/  or  .DS_Store  or  ._x.png  <- created by macOS when unzipping
  ```

  The rule that settles it: **the folder you drop must have `textures` as its own direct
  child.** If you have to open two folders to reach `textures`, you are one level too high.

The name in the drop box is `Hollowreach` when it works. If it still shows an old pack's
name after a drop, the drop never landed — the previous pack's name stays on screen because
nothing replaced it.

### Check it before you upload

```
$ python3 tools/validate_pack_folder.py Hollowreach
```

That script is the client's parser transcribed — same allowlist, same one-root rule, same
zero-byte filter, same CSS regexes — so it fails on exactly what the game fails on, but it
prints *which* entry is wrong instead of one useless sentence. It exits 0 on the current
folder. Run it after every edit:

```
  root entries: css
  css/hollowreach.css  ->  48 classStyles keys
OK — the client will accept this folder.
```

---

## The thing that was broken until now: every filename was wrong

Bloxd matches texture filenames **exactly** and silently ignores anything it does not
recognise. Our 21 tiles were named in Title Case (`Stone Bricks.png`, `Block of Gold.png`).
The real default pack is **snake_case** — `stonebrick.png`, `gold_block.png`. Every single
tile in the previous build was being discarded without a warning.

Fixed by reading the 2,074 real filenames out of the official pack
(`api.github.com/repos/Bloxdy/texture-packs/git/trees/main?recursive=1`) and renaming against
that list. All 20 verified to exist:

| tile | real filename |
|---|---|
| Andesite Bricks | `andesite_brick.png` |
| Black Concrete | `black_concrete.png` |
| Block of Gold | `gold_block.png` |
| Block of Iron | `iron_block.png` |
| Cobweb | `cobweb.png` |
| Cracked Stone Bricks | `stonebrick_cracked.png` |
| Cyan Glass | `glass_cyan.png` |
| Dark Green Bricks | `dark_green_bricks.png` |
| Diorite Bricks | `diorite_brick.png` |
| Messy Stone | `messy_stone.png` |
| Mossy Stone Bricks | `stonebrick_mossy.png` |
| Orange Glass | `glass_orange.png` |
| Pine Leaves | `leaves_pine.png` |
| Pine Log | `log_pine.png` |
| Pine Wood Planks | `planks_pine.png` |
| Purple Wool | `wool_colored_purple.png` |
| Red Wool | `wool_colored_red.png` |
| Sandstone Bricks | `sandstone_brick.png` |
| Stone Bricks | `stonebrick.png` |
| Yellow Glass | `glass_yellow.png` |

**`Cobblestone.png` was removed.** There is no `cobblestone.png` in the real pack — the game
only ships `cobblestone_mossy.png` and `mossy_cobblestone.png`. Nothing to override, so
nothing to ship. Chapter I loses one tile and keeps the other 20.

---

## How the CSS is actually compiled (settled)

The client does not hand the stylesheet to the browser. It flattens it into an object:

```json
"customCss": {
  "fontFaces": [ { "font-family": "...", "src": "url(...)", "unicode-range": "..." } ],
  "classStyles": {
    "HotBarItem":   { "background-color": "#701515 !important" },
    "SelectedItem": { "background-color": "#5c1111 !important" }
  }
}
```

Read from published packs in the official repo, not guessed. Two consequences:

1. **The last class in a selector wins; everything before it is thrown away.**
   `h4des` ships `.HotBar .HotBarItem { … }` and it compiles to `classStyles.HotBarItem`.
   The `.HotBar` ancestor is gone. So `.A .B` is just `.B` with extra typing — write **flat,
   single-class rules**.
2. **Properties are stored verbatim, `!important` included**, which is how a pack beats the
   game's own rule.

`@font-face` is supported and lands in `fontFaces[]`.

### Class names — read out of the live client, not guessed

The shop classes are no longer a mystery. They were pulled two ways: the shop component
itself (`static/js/v98qt8.19.51d79142.chunk.js`, 78 KB) and its default stylesheet
(`static/css/v98qt8.19.a36914e0.chunk.css`, 46 KB). Every class in `css/hollowreach.css`
appears in Bloxd's own bundle. Nothing here is invented.

*(Getting there required one fix worth recording: the chunk URLs need the `.chunk.js`
suffix — `static/js/v98qt8.9.a80ad3b3.chunk.js`, not `…9.a80ad3b3.js`. Without it every
chunk 404s and the hash map looks stale. It isn't.)*

**The shop, as the game really builds it**

| class | what it is | what the default looks like |
|---|---|---|
| `Menu` + `ShopBody` | the shop root (both classes, one element) | `display:flex` |
| `MenuSideBar` | the category rail | `#394980`, max 13rem |
| `MenuSideBarBodyTab` | one category tab | right border `#cfcfcf` |
| `MenuSideBarSectionTitle` / `MenuSideBarFooter` | rail heading / wallet plate | — |
| `ShopItemsWrapper` / `ShopItemsInner` | scroll area | — |
| `ShopItems` | the card grid | `display:grid`, **2 columns**, max 62rem |
| `ShopItem` | one card | `#394980`, `2px solid #0f0f0f`, flex row |
| `ShopItemLeft` / `ShopItemRight` | artwork / text column | `font-size:4rem` / flex column |
| `ShopItemHeader` · `…Title` · `…Description` | heading block | `1.4rem` / `#cfcfcf` `1.1rem` |
| `ShopItemNoInput` | card with no text input | — |
| `ShopItemNoInputCanBuy` | **this card can be pressed** (a sealed card does not get it) | `#2e80ee`, `cursor:pointer` |
| `ShopItemNoInputSelected` | **armed / selected** | `#2e80ee`, border `#ffb914` |
| `ShopItemNoInputCost` | the row under the description | — |
| `BuyItemCost` · `BuyItemCostAndIcon` | **the label chip — this is the visible "SEALED"/"CHOSEN"/"SET" box** | grey `hsla(0,0%,64%,.4)`, no border |
| `ItemCostButton` | the buy button — **only on cards that carry a `cost`**, so never on the Steward's crates | `font-size:1.2rem` |
| `ShopBadgeContainer` / `ShopBadgeMain` | corner badge | — |
| `ShopCurrencyDiv` · `…Details` · `…AmtIcon` · `…Subtext` | wallet readout | — |
| `ShopCategoryDescription` | blurb over the grid | — |
| `ShopItemInputsContainer`, `ShopItemUserInput*`, `ShopSchematic`, `ShopPixelImage`, `ShopBlock`, `ShopResumeButton` | exist in the bundle, unused by us | — |

Gameplay-side classes, proven in the live capture and the `9.*` / `11.*` chunks:

| class | what it is | default |
|---|---|---|
| `Crosshair` | the aiming mark | white `+` |
| `CrosshairText` | **the "E · THE EXCHANGE STEWARD" prompt** — positioned by the client just right of the crosshair | `1.4rem`, `left:50%; top:50%` |
| `HudTextPanel` · `MiddleText` | the plate + text under the crosshair | `rgba(0,0,0,.3)` |
| `HotBarItem` · `SelectedItem` | the two hotbar *buttons* (B / Tab) | `#394980`, `#303a59` border |
| `InvenItem` | **one item slot** — hotbar, grid and armour all use it | `#394980` |
| `Selected` | the chosen slot — **also used game-wide**, so ring only | gold `#ffb914` outline |
| `SelectedItemName` · `ItemAmount` | floating item name / count on the tile | `1.5rem` / `140%` |
| `Dialogue` · `DialogueSpeaker` · `DialogueLine` | **the panel the `dialogue` client option draws** | `rgba(38,52,93,.85)`, speaker `#ffb914` |
| `ShopBlock` | the icon well inside a card | holds the isometric cube |

The two names flagged as `HotBarItem` / `SelectedItem` in the compile check are the only keys
that don't appear in the shop chunk — they're gameplay (inventory) classes, proven from the
shipped `h4des` pack instead.

### The three states are classes, not pseudo-classes

This is the part worth understanding before editing anything. The client keeps exactly one
style object per class name, so `.ShopItem:hover { … }` and `.ShopItem { … }` collide on the
same key and the hover declarations become permanent. There is no hover in a texture pack.

So the skin gets its three states from classes the game already puts on the same element:

```
ShopItem ShopItemNoInput                        →  cannot afford: flat, dark, dead
ShopItem ShopItemNoInputCanBuy                  →  affordable: lit steel edge, white label
ShopItem ShopItemNoInputCanBuy ShopItemNoInputSelected  →  armed: gold card, gold button
```

Same for the toolbar, where the game hands you `SelectedItem`.

### What the skin changes

- **`.ShopBody`** — cold radial ground (`#1e2531` → `#05070a`) instead of the blue panel.
- **`.ShopItems`** — three across at `repeat(auto-fill, minmax(11rem, 1fr))`, gap `1rem`,
  max `62rem`. `11rem` is what produces ~203px cards against `STEWARD.html`'s 186px, and
  `auto-fill` means a narrower window drops to two across instead of crushing the cards.
  **This grid is shared with every other shop menu in the game** — measured in the World
  Builder palette, where a fixed `repeat(3, 1fr)` squeezed its text fields out of their cards.
- **`.ShopItem`** — the design's card, band for band: full-bleed artwork band on top, then the
  tier line, then centred title and description, then a full-width plate pinned to the bottom
  by `margin-top: auto`. **`height: auto` is the load-bearing rule** — the client gives a card
  a fixed height sized for its own *row* layout, and anything a stacked card cannot fit spills
  out of it. Letting the card grow fixes every menu that shares the class.
- **`.ShopBadgeContainer`** — *hidden*. The client's "new" badge has a triangular notch drawn
  by an `::after`, and `::after`/`clip-path` are outside the compiler's property allowlist, so
  the notch cannot be removed; the tier is carried by the description instead, which already
  opens with it.
- **`.BuyItemCostAndIcon` / `.BuyItemCost`** — the card's plate, not a pill: full width, 1.8rem,
  bevelled, tracked uppercase label. The client paints a flat grey lozenge that hugs its text,
  which is why "SEALED" read as dead text in the corner.
- **`.ShopItemUserInput` / `.ShopItemUserInputText`** — the inset field on World Builder cards.
- **`.ItemCostButton`** — the gold buy button, in every state, because a pack cannot tell
  states apart and an unaffordable card has no cost button to begin with.
- **`.MenuSideBar` / `MenuSideBarBodyTab`** — near-black rail with a 2 px left accent.
- **`.ShopCurrencyDiv` …** — wallet plate with tabular figures.

**48 compiled keys, no pseudo-classes.** Verified with `tools/css_compile_check.py`, which
re-implements the client's flattening and fails on anything the compiler would mangle:

```
$ python3 tools/css_compile_check.py
compiled classStyles (48 keys)
keys with no proof in the client bundle: none
no lossy selectors
```

Every key is checked against `tools/bloxd_classes.json` — 8,852 class names harvested from
the live bundle, so a typo in a class name fails the build instead of silently doing nothing.

**See it:** `HOLLOWREACH_SHOP_LIVE.html` (and the `.png` beside it) renders the game's
actual shop DOM twice — once with Bloxd's default CSS, once with this file — side by side.
Rebuild with `python3 tools/build_shop_preview.py`.

---

## What is inside

```
Hollowreach/                     <- the folder you upload; its name is the pack's name
  css/hollowreach.css            the skin — 48 flat class rules (shop + HUD + dialogue)
```

That is all that ships. The world tiles and the skybox are optional and live outside the
installed pack, in `Hollowreach_artpack/`:

```
Hollowreach_artpack/             <- NOT installed; kept for the art, copy into Hollowreach/ to use
  textures/                      37 tiles, 32×32 PNG, exact Bloxd filenames
  skyBoxes/default/              nx ny nz px py pz .jpg, 512², cold night undercloud + hazy moon
```

**That is the whole format.** No `pack.json`, no manifest, no metadata file. The zip beside it
(`Hollowreach.zip`, 22 KB, 2 entries) is the same folder archived for keeping; extract it and
upload the folder that comes out.

The compiled mirror lives *outside* the pack, at `Hollowreach_compiled.json` — it is a
build artifact for inspection, not something a player should be handed, and putting it inside
`css/` would break the pack.

### On `pack.json` — a correction

An earlier version of this guide said `pack.json` carries a `previewImage` and should ship in
the folder. **That was wrong, and it is what broke the pack.** The `pack.json`-shaped data you
can see in published packs (`metaData.id/version/name/author/previewImage`,
`textureOverrides` with base64 images) is the **compiled, server-side form** — the `_json/*.json`
files in the official repo. It is produced *from* a folder by Bloxd's pipeline and served from
their CDN. It is not an input, and a user cannot hand one to the client. Loading a published
pack, the client only reads `metaData.id`, `version` and `fromFolderName` from it — even the
name and author are cosmetic, coming from the server's pack index.

So: a local folder pack is anonymous apart from its folder name. `Hollowreach_preview.png`
is for humans (this repo, screenshots) — the game will not pick it up, and trying to make it
will invalidate the pack.

---

## Testing checklist (5 minutes, one world)

1. Load the pack, join any world. **Stone Bricks and Pine Planks should look different
   immediately** — that is the proof the filenames now match. If nothing changed, the folder
   is in the wrong place or the files are still Title Case.
2. Look up: the sky should be a cold night with a hazy moon, not blue day.
3. Open the inventory: hotbar slots cold, the selected one ringed gold.
4. **Open a shop** (`bloxd.openShop(id)` from chat, or walk into the Steward's counter). The
   panel should be cold and near-black, the cards three-across and upright, an affordable
   crate should have a lit steel edge, and the one you press should turn gold. If it is still
   blue and two-across, the CSS did not load — check for a `css/` folder typo.
5. Walk into a room built from Dark Green Brick and Cracked Stone — the two Chapter I
   signature materials. If they read as mossy stone and pale brick, the pack is off.

---

## Next, if you want it

- **Sell / salvage counters.** The Steward's three counters share one shop component, so all
  three inherit this skin — but they can't be told apart by CSS alone. Per-counter colour has
  to come from the item's own icon and badge (`■`), because there is no per-item styling hook
  in the shop API. `HOLLOWREACH_FORWARD.md` has the frame colours to port.
- **A `_json/HOLLOWREACH.json` mirror with the textures embedded as base64, if you want to
  share the pack as a link instead of a folder. The official repo keeps one per pack.
- Chapter III has **no signature material** in the measured palette. It needs one tile of its
  own before that chapter has an identity.
