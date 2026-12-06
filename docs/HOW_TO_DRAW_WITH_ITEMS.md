# How the cool stuff is actually made

> **THIS BUILD HAS NO ANIMATION.** The frame technique below is documented because it is how
> the client does it, and it is the answer if animation ever comes back. As of build
> `steward-2026-11-09-r` there is no strip, no cadence and no switch: the 74 frame PNGs were
> deleted along with the code that stepped through them.

*Reconstructed from `v98qt8.main.<hash>.js` and `v98qt8.19.<hash>.chunk.js`, not from looking at
the pictures. Every claim below has a code path behind it. This replaces the guesswork in
`HOLLOWREACH_FORWARD.md §7.15`.*

---

## The one-sentence version

**There is no rendering API.** The client will draw exactly three kinds of thing for you — a
shop tile, an inline text sprite, and a block cube — and **the only pixels you control are the
textures that a texture pack replaces on real items**. So "building a phone" is not building a
UI. It is **choosing 60 items nobody will ever hold and turning them into 60 tiles of a screen,
then patching which tile is showing, per player, 20 times a second.**

That's the whole trick. Everything else is composition.

---

## 1. The three surfaces that can show your art

### a) A shop tile — flat sprite, fills the tile
`createShopItem` / `createShopItemForPlayer` take a `ShopItem` whose `image` is a string. The
renderer for that field (`Lh` in chunk 19) has exactly three branches:

```js
const { image, schematicId, imageColour } = item;
if (schematicId) return <div className="ShopSchematic">…</div>;       // a 3D schematic preview
if (isValidItemName(image))
    return <div className="ShopBlock" style={{minWidth, minHeight}}>
             <ItemTwoDRepresentation itemName={image}
                                     amount={item.amount ?? 0}
                                     amountFontSize={minHeight/4 + "rem"}/>
           </div>;
const ext = image.slice(-4);
if (ext === ".jpg" || ext === ".png")
    return <img className="ShopPixelImage"
                src={`/textures/games/${connectedGameNameWithVariation}/${image}`}/>;  // the
                // game's OWN uploaded asset, not yours
return <Icon name={image} className="SelectedItemImage" style={{color: imageColour}}/>;  // a named icon
```

**Branch 1 is the palette.** `isValidItemName(image)` → `ItemTwoDRepresentation` → for a plain
item it goes down the 2D sprite path (`mn` → `kn`/`Wi`), i.e. a **flat square sprite filling the
tile**, with the texture resolved as:

```js
getTexture(itemsClient[ni].itemTexture ?? itemsClient[ni].textureInfo ?? ni, ITEM).url
```

`itemsClient[ni].textureInfo` **is the filename your texture pack must use.** So:

> pick an item nobody can obtain → put a PNG at `textures/<textureInfo>.png` → that item now
> *is* your artwork → set it as a shop tile's `image` → the client draws your PNG, flat, filling
> the tile, with no CSS and no API.

**It is flat, not a cube.** Cubes (`BlockItemWrapper > .BlockItem/.BlockItem2/.BlockItem3`) are
only for **blocks** that have no `itemTexture` — `Yi()` in the bundle checks
`if (itemsClient[itemName].itemTexture) return <flat>;` *before* it builds a cube. Fish, arrows
and potions are 2D sprites. **Draw full-bleed squares.** (See correction §7.)

### b) An inline text sprite — the sleeper
Every text surface takes `CustomTextStyling`, and one element type is a sprite:

```js
if ("icon" in ni || "item" in ni) {
    const size = ni.style?.fontSize ?? "1.8em";
    const box  = { width: size, height: size, opacity: ni.style?.opacity };
    return <GameIcon icon={ni.icon} className="TextFromServerGameIcon" style={box}
        fallback={ isValidItemName(ni.icon)
            ? <div className="TextFromServerIngameItem" style={box}>
                <ItemIcon itemName={ni.icon} amount={0} tintColor={styleColour(ni.style)}/>
              </div>
            : <FontAwesomeIcon name={ni.icon} className="TextFromServerFontawesomeIcon"
                               style={{color, fontSize, opacity}}/> }/>;
}
```

So `{ icon: "<rare fish>" }` renders **that pack texture, inline, square, at any size**, inside:
name tags (`content` / `subtitle` arrays), dialogue lines, `middleTextTop`/`Upper`, shop item
`customTitle` / `description` / `buyButtonText`, item names, direction-arrow labels, chat.

That is the difference between "a name tag" and **a two-line plate whose first line is art**.
And note the tint: `tintColor` comes from `style.color` — **one texture × N colours = N cheap
variants.** That is a free frame multiplier.

Same list also renders `ProgressBar` (`TextFromServerProgressBar`, with its own fill elements)
and `StyledKeyBinding` — a real animated bar, from text, for free.

### c) A block cube — for when you *want* 3D
Pass a **block** name as `image` and you get the isometric cube, with the top/left/right faces
sampled from the block's atlas (`{topTex, leftTex, rightTex}`). Worth knowing and mostly not
worth using — you'd be retexturing world blocks, which repaints the map.

---

## 2. Why "items nobody owns" — the budget

The catalogue has **534 items**; **259** of them are plain `Item` type. Of those, the naturally
free ones:

| pool | count | why free |
|---|---|---|
| fish (carp, minnow, ray, moray, sturgeon, lionfish, searobin, …) | **79** | a shop/city world has no fishing |
| arrows of every effect (aura xp, brain rot, double jump, milk, …) | **22** | no bows, no combat |
| **total free slots** | **~100** | before you touch potions or event items |

**One frame = one item key.** That is the entire answer to "how do they have 50+ frames." A
50-frame animation costs 50 of a pool of 100 slots you were never going to use. Three
animations = 150 slots, which is where potions and the rest of the 259 come in.

The rule that falls out of this, and the one to keep: **never spend a slot on an item a player
can obtain.** If they can hold it, they'll see your art upside-down in their hotbar.

---

## 3. How animation works

There is no animation primitive. You patch the field, per player, on a timer:

```js
// per player, while they are looking at it
api.updateShopItemForPlayer(pid, categoryKey, itemKey, { image: FRAMES[i] });
```

Three things the bundle/docs force on you:

1. **It throws if the item does not exist for that player.** So `createShopItemForPlayer` the
   target first, then patch it. Never patch blind.
2. **It is per player and per item.** Two players watching two different frames is fine; that's
   the point — it is also how you get "only the buyer sees the crate open".
3. **It reaches the client as a message, so the floor is your cadence.** 220 ms (what the
   Steward's glint ships with) = 4.5 fps and reads as a stutter. 40–60 ms ≈ 20 fps reads as
   motion. Above ~30 Hz you're spending bandwidth to show frames nobody can distinguish.

**Cost per second ≈ 1000 / cadence, per watching player.** For one player at 50 ms, 20
messages/s — trivial. For a lobby of 20 all watching, 400/s — so animate the thing one player is
looking at, and stop when the shop closes.

---

## 4. How you get a *layout* out of tiles

You cannot position a tile. But you can order them: `ShopItem.sortPriority` (descending) and
`hidden`. So a "screen" is:

- one category per screen,
- one tile per cell, in the order you want them read (a 5-wide grid means cells read
  left-to-right, so a picture is `width` items per row and you control the wrap),
- `amount: 0` to suppress the count overlay, `imageColour` to tint, `badge` for a corner chip,
  `redDot` for a notification,
- and `customTitle` / `description` as the text layer **under** the art — which is where the
  inline sprites and progress bars go.

Text surfaces are the same idea at a different scale: a name tag is 2 lines × N inline sprites,
`middleTextTop` is one centred line, a direction arrow carries a label. Stack them and you have
"panels" — a plate above an NPC's head, a line under the crosshair, a chip at the screen edge.

---

## 5. What is genuinely impossible (so it can stop being planned for)

- **No pixels, no canvas, no arbitrary positioning.** Every element is a tile in a grid or a run
  of text. There is no "draw at x,y".
- **No pointer input into the UI.** The only player input you get is the engine's own actions
  (interact, keybinds) and `onPlayerPressedButton` / `onPlayerReleasedButton` — the latter only
  for buttons you declared, and `CustomButtonsType` is a *type* in the docs with **no API
  entry point in the current reference**. So: no tappable phone, no drag, no scroll of your own.
- **No external images.** The `.png` branch of `image` reads `/textures/games/<your game>/…`,
  the published game's own asset folder — not a URL you can host.
- **No new surfaces.** You get these and no others.

Which means the reference works *because* it is a shop menu with text on it. Anything that
looks impossible in it wasn't drawn; it was **enumerated** — one item key at a time.

---

## 6. Corrections to what I told you earlier

1. **The gold quest arrows are an API, not world-space billboards.**
   `api.setDirectionArrow(playerId, id, [x,y,z], text, showDistance, style)` — a rotating
   chevron at the screen edge when the target is off-screen, a dot when it's on-screen, with a
   rich-text label, updatable in place by reusing `id`, cleared with `clearDirectionArrow`. My
   earlier note was wrong and the real thing is better.
2. **"The phone is a CustomButton pane"** — wrong twice. There is no custom-button API, and
   `Phone` has no class in any of the 23 stylesheets. It's that world's own construction on a
   shop pane.
3. **The cube-vs-flat mistake is mine and it matters.** I argued for a coin redraw on the basis
   that the sprite appears three times on a cube's faces. Items render **flat**; only blocks are
   cubes. The art is fine (full-bleed is right for the flat case) but the reasoning was wrong,
   and **`HOLLOWREACH_SHOP_LIVE.html` is misleading**: it renders item tiles as cubes, so the
   preview does not match what you'll see in game. That needs fixing before it costs you a test.
4. **`ST_SPIN_MS = 220` with 4 frames is 4.5 fps** — that's why the coin "glints" rather than
   spins. Not a bug in the art; a cadence and frame-count choice.

---

## 7. What I'd build with it in Hollowreach

The best fit isn't decoration, because decoration is what we've already got. It's **the moment
the economy happens** — the crate opening:

**`ST_REVEAL` — the crate opens inside the card.**

1. Player buys a crate. Instead of instantly granting, the tile they just bought starts
   animating **in place**, for them only: ~50 frames at 50 ms = 2.5 s — lid cracks, light, the
   pull rises out of it and settles.
2. The last frame *is* the item they pulled (one of our 4 rarity tiles), then the card reverts.
3. The grant fires at frame 40, not at frame 0, so a disconnect mid-animation is still honest.
4. Nobody else sees it; no inventory, no new surface, no new class — `updateShopItemForPlayer`
   on the one card, 50 frames off our 100 free slots.

Why this and not the phone: it uses *every* part of the technique (per-player patching, 50
frames, the item palette, the existing shop surface), it survives the "does it look vanilla"
test, and it makes a mechanic feel expensive instead of adding a screen that doesn't do anything.
A ship of a 4-frame glint is a mechanism proof; this is what the mechanism is for.

**Cost:** 50 free slots, ~60 generated PNGs from the existing crate art, one `setInterval` that
only runs while `stOpen_[id] && lastCat === hub`, and it's guarded by `stSpinCan()`'s rules.

---

## 8. The 20-minute proof, before any of it goes in the real build

In a scratch world, no pack, no Steward:

```js
// 1. two tiles, both from free pool items
api.createShopItemForPlayer(pid, "test", "a", { image: "arrowOfMilk",  cost: 0, canBuy:false });
api.createShopItemForPlayer(pid, "test", "b", { image: "arrowOfSlowness", cost: 0, canBuy:false });
api.openShop(pid, "test");

// 2. does patching move the picture? 20 fps for 3 s
let i = 0;
const t = setInterval(() => {
  api.updateShopItemForPlayer(pid, "test", "a",
      { image: i % 2 ? "arrowOfMilk" : "arrowOfSlowness" });
  if (++i > 60) clearInterval(t);
}, 50);
```

If the tile alternates smoothly, the mechanism is confirmed and every later design is bookkeeping.
If it doesn't, everything above is wrong and we find out cheaply.

---

*Written 2026-11-09. Evidence: `v98qt8.main.62d8d238.js` (`ItemTwoDRepresentation`,
`TextFromServer*` renderer, texture resolver), `v98qt8.19.51d79142.chunk.js` (`Lh` — the shop tile
renderer), `bloxd.io/docs/api-reference.md` (`setDirectionArrow`, `createShopItemForPlayer`,
`updateShopItemForPlayer`), `.docs/items.json` (534 items).*
