# Rooms as code blocks — the system
**Built 6 November 2026 · 58 checks passing · `node tools/test_rooms.cjs`**

---

## 1. The answer in one paragraph

Yes — one code block per room, grouped in a folder per chapter, and **eight people can run eight different rooms at the same time** without touching each other. The catch is that a code block only runs when someone clicks it, so the room cannot *live* in the block. The block is the **doorbell**; the room lives in a kernel in World Code; the kernel gives every player a private lane of world and a private copy of the room's state. That split is what makes simultaneous use possible — the dungeon files you sent can't do it, because their room state is one number for the whole world.

---

## 2. What your dungeon files actually do

I extracted all **1,947 code blocks and boards** out of the six saves (they're stored as plain JSON inside the binary) — they're in `research/bloxd_dungeons/`, one file per block. Full write-up in `research/BLOXD_DUNGEON_CODEBLOCK_ANALYSIS.md`.

* Their convention is `currentPartD**1**R**1**` — dungeon 1, room 1. **Eight rooms per dungeon** (R1…R8), the same count as Chapter I.
* A room is a **state machine spread across ~21–29 blocks**: block 1 fires part 0 and sets `currentPartD1R1 = 1`, block 2 checks `=== 2` and sets 3, and so on.
* **No block declares those variables.** They're assigned bare (`Mobs = […]`, `opened = Array(134).fill(1)`, `currentPartD1R1 = 1`) and read by other blocks — so every code block in a Bloxd world shares one long-lived scope. That's the trick that makes in-world room logic possible at all.
* It's also the ceiling: `currentPartD1R1` is one number for the whole world, and their "is anyone still alive" check is `api.getEntitiesInRect(…)` for *any* player. **One party at a time, by construction.**
* Their click targets are boards whose text is literally `Press to execute\n-43 19 95` — 163 of them. The board is the button, the block next to it does the work.

What I kept: one room = its own block, the `D?R?` naming (now `C?R?`), progress as an explicit number, clicking as the trigger, boards as buttons.
What I dropped: world-wide room state, and "is anyone here" checks.

---

## 3. The architecture

```
  Bloxd world                        World Code (F8)
  ┌───────────────────────┐          ┌──────────────────────────────────────────┐
  │ blocks/ch1/C1R1…R8.js │  ticket  │  kernel  (src/rooms/kernel.js)           │
  │  · ~1.1 KB each       │ ───────▶ │   players[pid] = { lane, room, state }   │
  │  · click = doorbell   │  player  │   lanes: private strip of world per player│
  └───────────────────────┘   DB     │   rooms: src/rooms/ch1.js  (8 modules)    │
                                     └──────────────────────────────────────────┘
```

**Three invariants, all tested:**

1. **No crosstalk.** A room module only ever receives `ctx` for one player. There is no "current room" variable anywhere in the kernel. Two people in the same room get two state objects, two enemy lists, two kill counts.
2. **No collision.** Every `(player, room)` pair maps to a disjoint world box. Lane width is **derived from the room bounds**, not typed by hand: widest room is 80 → lane **88**; deepest is 31 → lane depth **39**. (A first draft used a hand-written 64 and the test caught six players overlapping in one room.)
3. **No orphan.** A lane is freed on leave and reused by the next player, so the world never fills up with abandoned rooms.

**Lane maths** — room `i`, lane `L`:

```
x = 0 + L*88 + 6
y = 64 + 2
z = 0 - i*39
```

Eight lanes × eight rooms = 64 private rooms in one world, all live at once.

---

## 4. What is proven, and by what

`node tools/test_rooms.cjs` → **58 passed, 0 failed.** The interesting ones:

| check | why it matters |
|---|---|
| six players pile into **one** room → 0 overlapping boxes | the worst case for concurrency |
| anna clears her room, bo's room is untouched | no shared state |
| anna's kills = 2, bo's = 0 | per-player progress |
| the door opens for anna and refuses bo, same room | per-player gating |
| one room block, clicked by two players → two different copies | the ask, literally |
| 100 ticks with two players in one room → no errors | the tick loop is per player |
| boss dies → epilogue room → 400-tick bookend → player gone, lane freed | chapter end under concurrency |
| save → disconnect → restore → same room, same lane, progress intact | rejoin |
| 8 players, 8 rooms, 200 ticks → 0 errors, 0 overlaps | full load |
| 9th player refused, leaver's lane reused | capacity |
| generated blocks run as real Bloxd blocks (same `api`, `playerId`) and land the right player in the right room | block → kernel wiring |

Regenerate the blocks any time with `python3 tools/build_room_blocks.py`.

---

## 5. What ships

| path | what |
|---|---|
| `src/rooms/kernel.js` | the scheduler: lanes, per-player state, tickets, tick, save/restore (~330 lines) |
| `src/rooms/ch1.js` | Chapter I as eight modules — **real data**, exported from Campaign 35's decoded room table (names, widths, bounds, enemy ids and positions, npcs, rests, boss flags) |
| `blocks/ch1/C1R1…C1R8.js` | the eight code blocks, ~1.1 KB each, each carrying its eight lane positions in the header |
| `blocks/manifest.json` | positions + metadata for the placement pass |
| `blocks/README.md` | placement sheet and the 4-step wiring |
| `tools/test_rooms.cjs` | the 58 checks |
| `tools/build_room_blocks.py` | the generator |
| `research/BLOXD_DUNGEON_CODEBLOCK_ANALYSIS.md` | what your six saves do, measured |
| `research/bloxd_dungeons/` | all 1,947 extracted blocks, readable |

---

## 6. Wiring it into a world

1. Paste `src/rooms/kernel.js` then `src/rooms/ch1.js` into **World Code (F8)**. Not into a code block — a code block only runs on click, so it can't hold a tick loop. (That's Bloxd's rule, straight from their own help text: *"World Code runs for the whole world instead of when someone clicks."*)
2. Add the ~12-line host bridge from `blocks/README.md` — it is the only place that touches `api`.
3. Tick it: `onWorldTick = function () { HR.tick(1) }`.
4. Place the eight blocks at the coordinates in their headers.

---

## 7. What this is not, yet

* **The campaign file is not converted.** `HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js` still has all eight rooms inside its 500 KB. The kernel and the campaign are two engines side by side: the kernel proves the room-per-block model, the campaign is still where the real terrain, enemy AI and doors live. Porting means, per room, moving its content out of the campaign into its module — one room at a time, testable each time.
* **Terrain.** The kernel positions rooms and owns their state; it does not yet write the 3D room geometry into each lane. That is the next real job: each lane needs its copy of the room built (the campaign already knows how — `fStage`/`fLoadTick` — it just builds one world, not N lanes).
* **Nothing has run in Bloxd.** Same caveat as everything else here: the tests prove logic, not meshes.
