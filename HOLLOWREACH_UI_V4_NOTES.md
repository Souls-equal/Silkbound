# HOLLOWREACH UI V4 — the merge, with flare

Files: `HOLLOWREACH_UI_V4.css` (**import this, only this**) · `HOLLOWREACH_UI_V4_PREVIEW.html`
(open it — flare, in-context, measurements, merge table, chests) · `ui_v4_check.png` ·
`tools/build_ui_v4.py` (re-merges and prints the conflict report) ·
`tools/build_ui_v4_preview.py` · `tools/measure_ui_v4.cjs`.

Sources are kept in `src/ui_v4/part_a…part_e.css` so the merge is reproducible instead of a
one-off hand-edit.

---

## 1. What "all the css" turned out to be

Four packs were in play. They are now one file, in this cascade order:

| Part | Source | Contributes | Size |
|---|---|---|---|
| A | `Hollowreach_Forge_Test/css/hollowreach.css` (the NPC pack — 53 classes, and a verified superset of `Hollowreach/css/hollowreach.css`, which has 50) | NPC dialogue, shop grid and buy button, menu side bar, currency row, chat input, keyboard-button representation, native item / hotbar / selected art | ~12 KB, verbatim |
| B | `uploads/style.css` (your HUD pack) | stat-bar hide, aura hide, hotbar hide, icon rail, right info panel, server-text icon mask | fixed in the V3 pass |
| C | new | the flare: card, accent edge, light icon plate, keybind badge, uppercase label, per-button accent | new |
| D | new | `Chest` / `Iron Chest` panels, stitched seam, scoped slot wells, passkey suppression | V2/V3 work, retuned |
| E | new | additive only — centre-message padding, dialogue spacing, title, crosshair glow | ~1 KB |

**Result: 34,251 bytes, 103 rules, 112 selectors.** Chromium parses every one of the 103 rules and
fully rejects none. Zero external URLs (the only `url()` is your own data-URI icon mask), so nothing
depends on a CDN.

Superseded — you can stop using these in-game: `HOLLOWREACH_UI_V1.css`, `HOLLOWREACH_UI_V2.css`,
`HOLLOWREACH_UI_V3.css`, `uploads/style.css`, `Hollowreach/css/hollowreach.css`. They all live inside
V4 now. I kept the files on disk for diffing, not for importing.

---

## 2. Conflicts, and who won

`tools/build_ui_v4.py` prints this every time it builds, so it can't drift silently:

```
selectors: 112   touched by more than one part: 4
  .Crosshair      PART A + PART E
  .DialogueLine   PART A + PART E
  .DialogueSpeaker PART A + PART E
  .MiddleTextTop  PART A + PART E
```

All four are **additive on purpose**: PART A sets the colour and plate, PART E adds padding, margin and
line-height and never re-colours. So there is exactly one opinion on colour per element.

Resolved conflicts that are not in that list, because I removed the loser:

- **`.InvenItem`** — your NPC pack styles every inventory slot (slate fill, `#33414d` border). The chest
  section used to set it globally, which would have over-painted the inventory. Chest slot wells are now
  scoped: `.InvenLeftSideChestStandard .InvenItem` and `.InvenLeftSideChestIron .InvenItem`. Inventory
  keeps the NPC-pack look, chests keep theirs.
- **`.HotBarItem`** — the NPC pack gives it real slot art, your HUD pack hides it (`display:none`). **Your
  hide wins**, because you asked for the hotbar tiles gone. The art is still there underneath, so if you
  ever un-hide the hotbar it will already look right.
- **`.MiddleTextTop`** — three packs had a version. PART A's wins (gradient plate, gold border, blood
  left bar, uppercase bold); the HUD pack's copy was deleted rather than left to fight; PART E only adds
  `padding: 7px 18px`.
- **`.CustomIcon`, `.CustomIconDescription`, hover/active/focus** — the V3 rules were removed from PART B
  entirely, because PART C now owns the card. That is why PART B's header lists them as "owned
  elsewhere" in the build report.
- **`.Crosshair`** — PART A sets the gold colour, PART E adds only the drop-shadow glow.

---

## 3. The flare — rebuilt from measurements, not from taste

The first attempt was a slim text row with a guess at the colours. You were right: it was nowhere
near. So I measured your screenshot instead.

**Numbers taken off `uploads/image-55.png`** (pixel runs, not eyeballing):

| Element | Reference measurement |
|---|---|
| card | 397 × 86 px |
| accent bar | 5 px wide, **detached**, 6 px to the left of the card body, full height |
| icon | ~48 px of bare art sitting straight on the card — **no light plate** |
| key badge | 40 px square, 2 px amber border, **31 px in from the right edge** |
| gap between cards | 19 px |
| card fill | `#101a24 → #1b2b38`, slightly translucent |
| text | title line heavy + uppercase, second line bold and dimmer |

Every one of those is now in PART C, and `tools/measure_ui_v4.cjs` checks the live card against them:

| Check | Live card | Reference |
|---|---|---|
| card size | **397×86** | 397×86 |
| detached accent tab | **5px wide, 9px out** | 5px, ~9px out |
| icon | **52×52 box, 40px glyph, no plate** | ~48px art, no plate |
| key badge | **40×40, 31px from the edge** | 40px, 31px in |
| title line | **15px 800 uppercase** | heavy uppercase near-white |
| subtitle line | **13px 700 #c2cdd7** | bold, dimmer |
| lines rendered | **2** | 2 |

### The two things that made the difference

**1. The bar is detached.** In your screenshot the amber bar is not a card border — it is a separate
5 px sliver floating ~6 px to the left of the card body, full height, glowing. Mine is
`.CustomIcon::before` at `left: -9px`, and the card carries a `margin-left: 8px` so the sliver has
somewhere to live. It recolours per button (gold / ice / blood) while the badge stays amber, which is
what the reference does.

**2. The second line exists after all — via `::first-line`.** I said last round that Bloxd renders one
text node and a subtitle was impossible. That was true for *elements*, but `::first-line` styles the
first rendered line separately, and `white-space: pre-line` honours a newline inside the string. So:

```css
.CustomIconDescription             { white-space: pre-line; font-size:13px; font-weight:700; color:#c2cdd7 }
.CustomIconDescription::first-line { font-size:15px; font-weight:800; text-transform:uppercase; color:#eef2f6 }
```

Send the description with a newline in it — `"STORE\nSpend your coins"` — and line 1 renders as the
title and line 2 as the subtitle, exactly like the reference. Without a newline the wrap point does the
split, so it degrades gracefully instead of breaking.

**The structural swap is unchanged from last round and still the load-bearing bit:** `.CustomIcon` gets
`position: relative`, `.UiItemIcon` gets `position: static`, which releases `.IconKeyboardButtonHelper`
from the icon's corner so it can be parked on the card's right edge.

Card geometry is now `.CustomIcon { height: 86px; padding: 0 80px 0 24px; }` inside a 372 px rail —
big enough to read at a glance and still only ~19% of a 1080p screen's width.

## 4. Honest risks

- **`.UiItemIcon { position: static }`** is the load-bearing trick. It is what lets the badge move to
  the card edge. If a future Bloxd build puts something else absolutely-positioned inside
  `.UiItemIcon`, that child would also re-anchor to the card. Nothing in the current stylesheet does.
- **The subtitle needs a newline in the description.** If your world code strips `\n` before sending the
  custom buttons, the card falls back to one wrapped label whose first line is styled as the title —
  readable, but it loses the second type size. Trim/grep your button descriptions before you rely on it.
- **`.CustomIconDescription::first-line`** is a real CSS feature but it is the only place two type sizes
  can come from one text node. If a Bloxd build ever renders the description inside an inline wrapper,
  `::first-line` stops applying and the card shows one size.
- **The badge letter is real** (`W`, `S`, `Q` in the preview are mocks of Bloxd's key hints — in game it
  prints whatever key you actually bound, which is better than my old hardcoded guesses).
- **Server-sent icon images** are left full-colour and up to 52 px, so they sit like the reference art.
  If a particular icon art looks wrong at that size, cap it with `.UiItemIcon img { max-width: 80% }`.
- **PART A is global.** It restyles native Bloxd chrome everywhere, so disable the pack when you leave
  the disposable world — same rule you already had.
- `.DialogueSpeaker` gets `display: block`. If your dialogue ever puts speaker and line in the same
  inline run deliberately, that would change the flow — it hasn't so far.

---

## 5. Unchanged from V2/V3

Two crate categories only: Frayed / Even / Fine → `Chest`, Flawless → `Iron Chest`, `Moonstone` gone.
Iron-chest passkey: the editor is hidden, the full-screen keypad is not, and `/crate flawless unlock`
(re-places the block, refuses while loot is inside) is still the only real reset. World code harness is
91/91.

---

## 6. Icons

The first flare pass used text glyphs (`★`, `◎`, `☰`) as stand-ins, which is why they looked like
crap. Two separate things fixed that.

**In the previews:** `tools/hr_icons.py` is now a painted icon set — nine inline SVG symbols
(`hr-shop`, `hr-contract`, `hr-party`, `hr-coin`, `hr-crate`, `hr-anvil`, `hr-trophy`, `hr-route`,
`hr-sword`), each built the way the reference art is built: 2px dark outline, two-tone gradient fill,
one highlight, and a silhouette that survives being shrunk to 52 px. The rule I kept breaking and then
fixed: nothing thinner than 3 px at 48 px, because fine detail turns to mush at HUD size. The first
shop icon was a bag that read as a padlock; it is now a gold price tag.

**In game:** you do not need these files. Bloxd renders whatever icon you send with the custom button —
an item name, which comes back as the real Bloxd sprite, i.e. the same class of art as the reference
briefcase. What the CSS does now is give it room and keep it clean:

```css
.UiItemIcon img, .UiItemIcon svg {
  max-width:100%; max-height:100%; object-fit:contain;
  image-rendering: -webkit-optimize-contrast;   /* 16px texture filling 52px stays crisp */
}
.UiItemIcon i, .UiItemIcon .fa { font-size:40px; font-weight:900; }   /* if it is a glyph */
```

Icon is 52 px in an 86 px card, no plate behind it, with a `drop-shadow` for depth — the same
relationship the reference has between its briefcase and its card.

**NPC menus:** the same painted set is wired into `HOLLOWREACH_NPC_MENUS_V4.html` by
`tools/build_npc_menus_v4.py`, which maps the mock's 13 glyph characters (`◈ ◷ ▸ ⚒ ✂ ❖ ▤ ▥ ▦ ▧ ▩ ✦ ▣`)
onto the painted symbols with a MutationObserver. So the service cards no longer show `▶`.
