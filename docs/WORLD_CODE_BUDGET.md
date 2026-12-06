# Minimising World Code — the budget and the five levers
**Measured on `HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js` (515,593 B) · 6 November 2026**

---

## 1. Where the 515 KB actually goes

Measured, not guessed:

| part | bytes | share |
|---|--:|--:|
| function code — 276 `function name(){}` declarations | 276,942 | 54% |
| function code — 276 `x = function(){}` expressions (the layer tower) | 112,851 | 22% |
| **subtotal code** | **389,793** | **76%** |
| `F_PACK` — the 31 compressed room-geometry blobs | 84,574 | 16% |
| `F_META` — room table (names, bounds, enemies, doors) | 10,180 | 2% |
| everything else — tables, glue, top-level setup | 31,046 | 6% |

Two facts fall out of that:

* **The geometry is only 18%.** Even deleting every block of room data doesn't halve the file. The file is 76% *code*, and most of that code is layers written on top of layers: **202 monkey-patch wrappers** across 15 layer prefixes (`n13` 46, `n19` 34, `n15` 21, `n27` 19, `n17` 18, `n16` 15…).
* **The biggest single item after the blobs is the opening scene** — `N26` alone is 16,587 B, plus ~9 KB of `OP_*` helpers.

So "use code blocks instead" will not get you a small file by itself. The wins are in five different places, and the biggest one isn't blocks.

---

## 2. What a code block can and cannot do

Straight from Bloxd's own client bundle and help text:

| | code block / board | World Code (F8) |
|---|---|---|
| runs when | someone clicks it, or clicks/touches a block or board touching it | the world ticks, and on callbacks |
| namespace | `myId`, `playerId`, `thisPos`, `api` | `api`, callbacks |
| can tick | **no** | yes |
| can be read at runtime | **no — there is no API to read a block's text** | n/a |
| size | "boards only hold a little text — use a code block for anything longer" | the whole world |
| state | shared globals persist between runs (proven by your dungeon saves: `currentPartD1R1` set in one block, read in another) | its own |

That gives the rule that decides everything:

> **A block can only do things that finish before the next tick.** Anything that has to still be happening next tick — physics, enemies, doors mid-fight, the HUD, the boss, the save loop — must stay in World Code.

---

## 3. The five levers, in payoff order

### Lever 1 — Delete what a pre-built world makes unnecessary (≈ **−110 KB**)
You've decided the world gets built once and stays built. That decision makes the whole geometry pipeline dead weight *inside the code*:

* `F_PACK` + `F_META` — **94,754 B** — the rooms are already blocks in the world, there is nothing left to write.
* the staging engine: `fPlan`, `fScan`, `fStage`, `fWrite`, `fClearStep`, `fRestoreStage`, `fLoadTick`, `terrainLoadTick`, `baseLoadTick`, `labBuildTick`, `fRecover*`, `fRemove`, the journal — measured at 12.7 KB of named functions and more in wrappers, realistically **20–30 KB**.
* the build-only commands: `/game plan · build · resume · pause · remove · cancel · retry · status`.

**515 KB → ~400 KB, with no blocks involved at all.** This is the safest lever: it deletes code that only exists to generate something that will never be generated again.

### Lever 2 — Move click-time work into blocks (≈ **−40–60 KB**, needs the experiment in §5)
Only things that finish in one shot:

| moves to a block / board | why it qualifies |
|---|---|
| the owner-control shop (`n17` 3.5 KB + `n21` 1 KB + ~30 item definitions) | every item is a click, never a tick → becomes a **control room** of blocks |
| room entry, chapter select, lobby return | already blocks |
| difficulty / mode selection | the dungeon's concrete-pillar trick: `api.getBlock()` reads config, zero code |
| lore and inscriptions — **76 KB of prose strings** | static text belongs on **boards and books in the world**, not in code. Your dungeon saves carry dozens of boards *and* books for exactly this |
| the `!hr` / `!game` / `!map` command surface | replacement for commands that are really buttons |

### Lever 3 — Split chapters into separate worlds (≈ **−40%** per world)
One world per chapter. Each world's code carries its own eight rooms and no other chapter's anything — no chapter branch in the HUD, the map, the save, the boss table. Chapter I and Chapter II currently share a file that is written for both. You already have the separate-worlds groundwork in `uploads/MOONWEAVER_SEPARATE_WORLDS_START.md`, and `api.matchmakePlayer` exists for moving people between worlds.

### Lever 4 — Flatten the layer tower (bytes modest, **correctness large**)
202 wrappers means `glHud` is rebuilt from a chain, `fRequest` wrapped four times, `glHit` five. Folding each chain into one function: fewer bytes, but mostly fewer places for a bug to hide and less work per frame. This is what produced the 34 build's undefined-variable class of bug.

### Lever 5 — Minify the shipped file
Last, mechanical, ~10–20%. Only worth doing once 1–4 have stopped moving.

---

## 4. What must stay in World Code

The irreducible kernel:

* **tick** and the per-player loop
* **physics, hero, enemies, bosses** (`glTickPlayer`, `glEnemyTick`, `glHit`)
* **doors** mid-fight (`fDoorBuild`, `fDoorTick`, `fDoorLocks`)
* **HUD** and the map renderer (both are per-frame)
* **save/restore** and the chapter state machine
* **the room registry** — which player is in which room, in which lane

That's roughly 60–80 KB of the current file, and it is the part that should never be a block.

---

## 5. The experiment that sets Lever 2's ceiling — 5 minutes

One unknown decides how much can move: **do code blocks and World Code share the same global scope?**

* **If yes** — a block can call `HR.enter(playerId, "C1R3")` directly and blocks become first-class. Lever 2 grows a lot: menus, shops, room triggers, everything short.
* **If no** — blocks can only talk through `api.setPlayerDbValue` / `setLobbyDbValue`, exactly the ticket protocol already built, and Lever 2 is capped at "input device".

The test, in a scratch world:

```
world code:  onPlayerChat = function(id) { api.sendMessage(id, "probe=" + typeof X_probe) }
block:       X_probe = 1
```

Click the block, then say anything. If it prints `probe=number`, the scopes are shared.

---

## 6. Target

| stage | file | what's left |
|---|--:|---|
| today | 515,593 B | everything, both chapters, plus the whole build pipeline |
| + Lever 1 | ~405,000 B | geometry + staging engine deleted (pre-built world) |
| + Lever 3 | ~260,000 B | Chapter I alone in its own world |
| + Lever 2 | ~200,000 B | prose in boards/books, menus and shops in blocks |
| + Lever 5 | ~170,000 B | minified |

And the shape it ends in: **the rooms live in the world as blocks, the rules live in World Code as a small kernel.** That is the same split the dungeon files use — except theirs has no tick loop because it was never designed for several people at once.

---

## Addendum — measured, not assumed (see `CODE_LOADERS.md`)

The lever that actually removes the ceiling from the architecture isn't minifying; it's moving room
content **out of World Code and into code blocks**. Built and tested: `src/rooms/loader.js` +
`blocks/ch1/modules/*` + `blocks/ch1/registry.js`, **26/26** in `tools/test_loader.cjs`, with the
existing 58/58 in `tools/test_rooms.cjs` still green.

Consequence for the target table above: the 200 KB row was "chapters split into blocks." The stronger
result is **World Code stops containing room content at all** — Chapter I drops to ~360 KB of pure
engine + kernel, and chapters 2–5 then cost ~470 B per room *in the world*, not in the file.
One unknown gates it: whether `new Function` is exposed to World Code. Five-minute test in §5 of
`CODE_LOADERS.md`.
