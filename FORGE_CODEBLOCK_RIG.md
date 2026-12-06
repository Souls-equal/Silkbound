# The forge as a code-block rig

Built the way your dungeon saves are built — I read all 1,947 extracted blocks in
`research/bloxd_dungeons/`. Their pattern, measured:

* a **research station is its own block**, sitting physically in the room, so it can be edited in-world
  without rebuilding 400 KB of world code (`block_0076.js` is one crate, end to end);
* every block runs in the **same long-lived global scope**, so `sellable`, `sellvalue`, `chests` and
  `myId` are assigned in one block and read in another;
* `myId` is **the player who clicked** — that is the hook the whole thing hangs on;
* a **sign or board beside it** carries the readable label ("press to buy", `Press to execute`), because
  a code block has no face.

So the forge gets the same treatment, with the one thing their dungeons get wrong left out: **no
world-wide progress variable**. State stays per player inside the kernel, so two people at two forges
never overwrite each other.

---

## 1. The rig

Nine stations in one row, in the ground row at the foot of the board, running along the board's own
width. One block apart, left to right. The two screen tabs sit together because you flick between them;
the two stitches sit before the actions that read them.

```
        ┌──────────────────────────────────────────────────────────┐
        │                     the forge page                       │   ← the mesh board
        │                    (9 × 5.5 blocks)                      │      built by HRF(myId,"build")
        └──────────────────────────────────────────────────────────┘
   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓   ▓▓▓▓▓
   ▓ B ▓   ▓ W ▓   ▓ A ▓   ▓ F ▓   ▓ L ▓   ▓ W ▓   ▓ A ▓   ▓ S ▓   ▓ D ▓  ← station blocks
   ▓ U ▓   ▓ E ▓   ▓ T ▓   ▓ I ▓   ▓ A ▓   ▓ E ▓   ▓ P ▓   ▓ T ▓   ▓ I ▓     (floor row)
   ▓ I ▓   ▓ A ▓   ▓ T ▓   ▓ R ▓   ▓ S ▓   ▓ A ▓   ▓ P ▓   ▓ A ▓   ▓ A ▓
   ▓ L ▓   ▓ V ▓   ▓ R ▓   ▓ S ▓   ▓ T ▓   ▓ V ▓   ▓ L ▓   ▓ N ▓   ▓ G ▓
   ▓ D ▓   ▓ E ▓   ▓ S ▓   ▓ T ▓   ▓   ▓   ▓ E ▓   ▓ Y ▓   ▓ D ▓   ▓   ▓
        sign    sign    sign    sign    sign    sign    sign    sign    sign
```

| # | block | contains | sign reads | what it hits |
|---|---|---|---|---|
| 01 | `01_build.js` | `HRF(myId,"build")` | Press to / BUILD THE FORGE | `sit()` |
| 02 | `02_tab_weave.js` | `HRF(myId,"w")` | Press to / WEAVE SCREEN | key 1 |
| 03 | `03_tab_attrs.js` | `HRF(myId,"a")` | Press to / ATTRIBUTES SCREEN | key 2 |
| 04 | `04_first.js` | `HRF(myId,"first")` | Press to / STAGE FIRST STITCH | key 8 |
| 05 | `05_last.js` | `HRF(myId,"last")` | Press to / STAGE LAST STITCH | key 9 |
| 06 | `06_weave.js` | `HRF(myId,"weave")` | Press to / WEAVE | key 6 |
| 07 | `07_apply.js` | `HRF(myId,"apply")` | Press to / APPLY | key 20 |
| 08 | `08_stand.js` | `HRF(myId,"stand")` | Press to / LEAVE THE FORGE | `rise()` |
| 09 | `09_diag.js` | `HRF(myId,"diag")` | Press to / READ THE BOARD | the readout |

Every block is **17–18 characters**. The limit is 16,000. There is nothing to run out of.

---

## 2. Where the blocks go

Stand where you want the forge to face you, run `.forge`, then `.rig`. It prints the exact coordinates
for the way you are facing — no arithmetic. At `[12, 70, -4]` facing `-z`:

```
station blocks, in order, at y 70
build  16 70 1
w      15 70 1
a      14 70 1
first  13 70 1
last   12 70 1
weave  11 70 1
apply  10 70 1
stand   9 70 1
diag    8 70 1
```

Place `01_build.js` at `16 70 1`, `02_tab_weave.js` at `15 70 1`, and so on down the row, then put each
sign on the block in front of its station. The row always sits in the ground at the board's foot, one
block apart — so it reads as a plinth under the forge and you can walk along it.

If you rebuild the forge facing another way, `.rig` prints a new row; move the blocks, the code does not
change.

---

## 3. Why this shape, and not tables in blocks

The obvious alternative is to put the screen tables in code blocks and have the world code read them.
That is worse, and the dungeon saves show why: blocks only run **when clicked**, so the data would not
exist until somebody clicked every block, in order, after every reload. Their own state machine gets
around it with a shared `currentPartD1R1` number, and that is exactly what pins them to one party at a
time.

Here the split is:

* **world code** — the kernel: plates, tags, the rules, the seat, the strip, the callbacks. One file,
  already 22.5 K of the 64 K ceiling.
* **code blocks** — buttons. One line each. No state, no globals, no load order.

`HRF` is defined once in the world code and every block calls it; Bloxd gives code blocks and world code
the same scope, which is the same trick the dungeons rely on for `myId`.

---

## 4. What `HRF` does with each word

```
build   → sit(pi)          places the board in front of you; refuses if someone else is at the forge
w       → key 1            the weave screen
a       → key 2            the attributes screen  ("attrs" also works)
first   → key 8            stage the First Stitch
last    → key 9            stage the Last Stitch
weave   → key 6            weave the selected piece
apply   → key 20           apply the staged work
stand   → rise(pi)         clears the board, hands movement back
diag    → the readout      plates · tags · refused · aim · keys · base · seat · off · btns · sd · grip · hd · rot
```

Any station clicked by a player who is not at the forge **seats them first**, then acts — so a fresh
player can walk up and click APPLY and the whole thing appears around them. A second player clicking
while someone is seated gets `The forge is occupied.` in chat, the same refusal as `.forge`.

---

## 5. The rig, in 3D

`FORGE_RIG_3D.html` — open it, drag to orbit, wheel to zoom, click any block.

It is built from the board's own tables, not a drawing: `tools/rigview/build_rig_view.py` reads
`tools/menu/build_menu.py` and bakes the same **75 plates and 109 labels** onto the page face, so the
board in the viewer is the board the kernel builds. The rig around it is the layout `.rig` prints —
nine blocks one block apart at the page's foot, a sign one block in front of each, the mark 4.5 blocks
back with the measure drawn between.

```
python3 tools/rigview/build_rig_view.py      # -> FORGE_RIG_3D.html
```

* **plan / front / side / top / eye level** presets, plus free orbit;
* **weave / attributes** swaps the page's centre column, the same way key 1 and key 2 do;
* clicking a tile or a sign runs its station: the block's source line, the sign copy, and what it
  actually does (`sit(pi)`, key 6, key 20 …);
* hand-written css 3d — cells, blocks, signs and the board face are real dom, so the type stays sharp
  at any zoom and nothing is loaded from a network.

Settled by measuring, not by eye: the ground is **one plane per block** (a single 12-block sheet paints
straight over the rig, because css3d sorts whole elements and that sheet reaches nearer the eye than the
signs do), and the camera is above the scene when the elevation is positive — `rotateX(-e)`, not `+e`.

Preview stills: `rig_view_plan.png`, `rig_view_front.png`, `rig_view_eye.png`.

---

## 6. If you would rather have nothing in the world

The blocks are optional. Everything they do is also available without them:

* `.forge` / `.stand` / `.grip` / `.face` / `.z n` / `.rig` / `.diag` from chat;
* the HUD strip (keys `1–9`, `A–K`, `X`) at any time;
* aiming at any plate or tag and pressing **E**.

Files: `blocks/forge/*.js` (the nine blocks), `blocks/forge/SIGNS.txt` (the sign text),
`FORGE_RIG_3D.html` (the viewer), `tools/rigview/` (its template and builder).
