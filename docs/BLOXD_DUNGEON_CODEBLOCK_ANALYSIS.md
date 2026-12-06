# How the Bloxd dungeon files actually use code blocks
**Measured from the six files you sent, not guessed.** Every world save stores its code blocks and boards as plain JSON inside the binary, so I extracted them all: **1,947 text blocks**, written out to `research/bloxd_dungeons/<file>/`.

---

## 1. What is in the files

| file | size | text blocks | of which "Press to execute" boards | chests | books |
|---|--:|--:|--:|--:|--:|
| `dungeon 1` | 406 KB | 346 | 0 | 13 | – |
| `dungeons 3.` (= `d3 actually`) | 156 KB | 50 | 0 | 8 | – |
| `dungeon 4` | 390 KB | 136 | 2 | 20 | 33 |
| `dungeon 2 (2)` | 1.45 MB | 1,010 | 56 | 62 | – |
| `dungeon 2` | 142 KB | 60 | 0 | 9 | – |
| `spawn dungeons 2` | 305 KB | 96 | 15 | 6 | – |
| `spawn+enchant+crate` | 304 KB | 199 | 28 | 4 | – |

Block sizes: **median 33 B, mean 407 B, largest 16,079 B.** Most blocks are decoration, lore or one-liners — the real work sits in a few big ones.

---

## 2. The room convention: `D<dungeon>R<room>`

Their state variables are named by dungeon and room, and every block that drives a room reads the same variable:

```
currentPartD1R1   ← dungeon 1, room 1
currentPartD3R1   ← dungeon 3, room 1
currentSetD1R1    ← the difficulty setting for that room
```

Rooms **D1R1…D1R8** exist — eight rooms per dungeon, same as Hollowreach Chapter I's eight. **183 of the 1,947 blocks** are room part machines; the rest are props.

A room is a **state machine across blocks**:

```js
// block 0001, the entry block of D1R1
if (currentPartD1R1 === 0) {          // room not started
   ...read the difficulty block, set the modifiers, spawn the mobs...
   currentPartD1R1 = 1;                // advance
}

// block 0002, the next trigger in the same room
if (currentPartD1R1 === 2) { ... }
currentPartD1R1 = 3
```

So: **one room = N blocks, each block fires one "part" of the room, and the room's progress is a number.** That is the whole system. It is simple, it is editable in-world, and it survives a page reload.

---

## 3. The thing that makes it work — and the thing that breaks it

**Shared persistent global scope.** Not one block declares `currentPartD1R1`, `Mobs` or `opened` — they are assigned bare (`Mobs = [...]`, `opened = Array(134).fill(1)`, `currentPartD1R1 = 1`) in one block and read in another. Every code block in the world runs in the **same long-lived context**, so those assignments persist between clicks and between blocks.

That is why "rooms as code blocks" works at all in Bloxd — and it is also why **their dungeons only run one party at a time**:

* `currentPartD1R1` is **one number for the whole world**. Two players in room 1 share it. Whoever clicks second overwrites the other's progress.
* Room state is checked as `currentPartD1R1 === 0` — no player identity anywhere in it.
* Their own mob check scans for *any* player: `api.getEntitiesInRect([15,6,8],[-40,0,87])` then "is this a Player".

So the inspiration is exactly right for **authoring rooms as separate blocks**, and exactly wrong for your requirement: **several people running different rooms at once**. The missing ingredient is per-player state, and a private piece of world for each player.

---

## 4. What I am keeping from them

| their idea | keep? | why |
|---|---|---|
| One room = its own block(s), physically in the room | **yes** | editable in-world, no 500 KB rebuild to change one room |
| `D<dungeon>R<room>` naming | **yes** | becomes `C<chapter>R<room>` |
| Room progress as an explicit number | **yes** | debuggable, survives reloads |
| Blocks run by clicking / touching a board | **yes** | `myId` is the player who ran it — that is the concurrency hook |
| Reading world blocks as room config (the concrete difficulty pillar) | **yes** | lovely trick, zero UI needed |
| `Press to execute\n-43 19 95` boards | **yes** | 163 of them; a board is the "button" for a block next to it |
| Global room state | **no** | it is what caps them at one party |
| Rect scans for "is anyone here" | **no** | must be "is *this* player here" |

---

## 5. The system I am building instead

Same authoring model — **one room, one block, per chapter, in folders** — with three additions their version cannot do:

1. **Per-player room state.** `HR.player[myId].room` instead of a world-wide `currentPart`. Two people in the same room never see each other's progress.
2. **Lanes.** Each player gets a private strip of world at a fixed offset, so "the same room" for two players is two separate copies 64 blocks apart. Nobody can walk into someone else's instance.
3. **Tickets.** A room block does not run the room; it drops a request (`hr_room_req`) into the player's DB and the kernel picks it up. That keeps blocks tiny and keeps all the heavy state in one place.

Files: `src/rooms/kernel.js` (the scheduler), `src/rooms/ch1.js` (the eight Chapter I rooms), `tools/build_room_blocks.py` (emits `blocks/ch1/*.js` + manifest), `tools/test_rooms.cjs` (six players, no crosstalk).
