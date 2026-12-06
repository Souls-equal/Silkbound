# `delfineonx/code-loader` — what it settles, and what I got wrong

Repo: <https://github.com/delfineonx/code-loader> · Apache-2.0 · 47 commits, first Oct 2025,
last touched May 2026 · in use, not a demo.

**Verdict: adopt its mechanics, not (yet) the whole framework.** It answers the one question I
couldn't — and it caught three real defects in the loader I wrote an hour ago. I've fixed all three;
`tools/test_loader.cjs` is now **42/42**, `tools/test_rooms.cjs` still **58/58**.

---

## 1. The line that closes the question

From `src/code_loader_minified.js`:

```js
const G = eval;                                        // aliased → indirect eval, global scope
...
if ((c[3] = H.getBlock(d, e, h)) === "Unloaded") { return !1 }   // chunk still streaming
try { k = H.getBlockData(d, e, h)?.persisted?.shared?.text; G(k) }
catch (l) { i[g] = [l.name, l.message, d, e, h]; g++ }
```

So, settled:

| my open question | answer |
|---|---|
| is `eval` / code compilation available in World Code? | **yes**, and this is exactly how it's done |
| is the block-text field path right? | **yes** — `.persisted?.shared?.text`, character for character the path I found |
| is there a per-block size cap? | nothing in a year of production use; they never chunk a source across blocks |
| is compiling free? | **no** — `execution_budget_per_tick: 8`, i.e. eight sources per tick by design |

That last one is a warning I would have walked into. I was planning to eval 100 rooms in one tick.

---

## 2. What it does better than my loader — no argument

My `src/rooms/loader.js` reads, compiles and caches rooms. It does **not** solve:

- **Boot is not atomic.** Bloxd fires callbacks across many ticks during `world code init`. Their
  loader runs an explicit 20-stage boot (`-3` → `17`) and tells you to early-return on every ordinary
  handler while `CL.stage > 0`. Without that, `tick` logic runs against half-built globals.
- **Handler identity.** Bloxd captures callback references at init, so a later
  `globalThis.onPlayerChat = fn` does nothing. They replace those globals with *accessors* backed by
  internal slots, which is why hot-swapping a handler works at all. `tick` gets the same treatment.
- **Join queue replay.** Players who were already online when a boot began need their joins replayed
  after sources execute — otherwise they're in your world but never "joined". They queue, mark, and
  replay at stage 14, with `CL.bootJoinStatus` for control.
- **Globals cleanup.** At stage 7 they delete every global that wasn't in the startup snapshot. Left
  alone, that's a landmine for my design (my `HR` helper would vanish); handled, it's why a reboot
  doesn't leak state between chapters.
- **Interruption.** Bloxd's engine is QuickJS-emscripten with a metered runtime; a long call throws
  `InternalError: Interrupted` **mid-flow**. Their bundled Interruption Framework catches it and
  retries the handler. Anything I eval that takes a long time can be interrupted.

I am not going to reimplement those five things. That's the honest reason to look at their code
rather than mine.

---

## 3. What it has that I don't want — and why I'm not vendoring it today

Their loader isn't a library, it's a **boot framework that owns `globalThis`**. Adopting it means:

- our 515 KB campaign becomes source blocks, executed as global scripts;
- our 202 layer wrappers stop being a private namespace and become globals that a cleanup pass may
  delete unless listed in `globals_to_preserve`;
- every handler assignment changes from `function onX(){}` to `onX = function(){}` (the README is
  blunt: declarations get hoisted into the startup snapshot and can never be cleaned up);
- every frequent handler needs a `if (CL.stage > 0) return;` guard;
- our loader, kernel and 42 tests are replaced by their conventions.

That's a **rewrite of how the campaign boots**, not a dependency. Right now the ask is "rooms live in
blocks", and my 6 KB loader does that with our own object contract and our own tests. So:

| | now (Chapter I, 8 rooms) | later (season, ~100 rooms) |
|---|---|---|
| loader | ours, 42 tests | theirs, vendored |
| World Code | kernel + engine + loader | config + their loader; campaign as source blocks |
| reason | works today, no conventions to adopt | boot safety, hot-swap, retry — at 100 rooms we'll need all three |

The trigger for switching is **chapter 2**, not a byte count: the moment two chapters have to boot,
reload and hot-swap independently, their stage machine stops being overhead and starts being the part
you can't safely hand-roll.

**If we do vendor it:** Apache-2.0 + a `NOTICE` file. Pasting the minified loader into World Code
without the `LICENSE` and `NOTICE` in the project would breach the licence — keep both at the repo
root, and note the modification (we'd be embedding it in a game, not linking).

---

## 4. The three defects it caught in my loader

All three are fixed in `src/rooms/loader.js` v2.1 and covered by tests.

### a) I chose the wrong primitive

I used `new Function("api", "HR", src)`. The proven path is `eval`, aliased. **Consequence, and it
nearly cost the design:** aliased eval is *indirect*, so it runs in **global scope** and you get its
**completion value** — a block ending in `HR.makeRoom(D);` *is* its export, no `return` needed. My
function-style contract can't express that, and worse, my first run of the eval path silently
compiled **zero** rooms because `HR` was a closure variable and indirect eval can't see closures.

Loaders now support both, in that order — eval first, `new Function` as the fallback for a block
written with a top-level `return`. The fallback is safe because eval's `SyntaxError` is a *parse*
failure: nothing has run, so no side effect can double-fire.

Generated blocks are now script style:

```js
var D = {"id":"C1R3","slug":"rain","name":"The Rainwell", ... };
HR.makeRoom(D);
```

### b) `"Unloaded"` is not an error

`api.getBlock(x,y,z)` returns the string `"Unloaded"` while a chunk is still streaming in, and block
data isn't readable yet. My v1 treated that as a missing block and dropped the room — which is
exactly what would have happened on a real server when a player reaches a chapter whose blocks are
in a chunk that hasn't loaded.

Now: an unloaded position **waits**, keeps its place in the queue, and retries next pump. Test covers
it, including that the blocks queued *behind* an unloaded one wait too (execution is ordered — I'd
rather stall than reorder a chapter).

### c) Compiling was unbudgeted

I had "load once at boot" and assumed cheap. Eight rooms: fine. A hundred: one tick doing a hundred
`eval`s of ~500 B to 16 KB each, on a metered QuickJS runtime that throws
`InternalError: Interrupted` when it decides you've had enough — and half a chapter booted.

Now `pump(n)` executes at most `budgetPerTick` (default **8**, matching theirs), cache hits are free
and don't spend budget, and `loadAll()` exists only as a test/harness convenience. Test: budget 3
drains 8 modules in three ticks.

---

## 5. What the repo revealed that nobody asked about but we need

**`Hide Code`** — in `Lobby Moderation` (shop menu) or in a published game's settings. It hides
**both `World Code` and code-block data** from players without coder permissions.

That matters more for Hollowreach than for most projects: our rooms-as-blocks plan puts the Seamer's
phases and every boss's tells in plain text inside the world. Without `Hide Code`, a curious player
reads the whole chapter's code — the block UI is right there. Turn it on before the first public
build. It also means **we cannot rely on blocks for anything a player must not see**, which is
worth remembering when I'm tempted to move loot tables into the world too.

**The runtime is metered.** Their interruption framework quotes
`operation_count % 5000 === 0 && runtime_count > RUNTIME_LOBBY_LIMIT` — so cost is counted in
operations, and a handler can be killed mid-way. Our build already spreads over 2,096 ticks at 2.3
cells/tick, which looks fine; but **N26's opening scene is a single 16,587 B blob**, and a 16 KB eval
plus its build in one tick is exactly the shape that gets interrupted. Worth a measurement before
chapter 2: eval each room block and log the tick duration.

---

## 6. Where this leaves the plan

Unchanged: rooms live in blocks, one registry per chapter, build-once, kernel stays in World Code.

Changed:

1. **Loader contract** is now script style, eval-based — matches the only proven implementation.
2. **The 5-minute in-world test is cancelled.** `eval` works; the repo is the proof. Save the world
   visit for something that needs it.
3. **Add a boot-budget rule:** rooms load at 8 per tick; a 100-room season boots in ~13 ticks (~0.65 s),
   started *before* the first player is admitted. This does not violate build-once — it's the same
   "nobody waits twice" rule, applied to loading instead of bricks.
4. **New standing item:** `Hide Code` on, before any public build.
5. **Chapter 2 trigger:** vendor their loader. Don't hand-roll stage machines twice.

---

## 7. Files

| file | state |
|---|---|
| `src/rooms/loader.js` | v2.1 — eval-first, Unloaded-aware, budgeted pump, checksum cache |
| `blocks/ch1/modules/*.js` | regenerated in script style (397–595 B each) |
| `blocks/ch1/registry.js` | unchanged index block |
| `tools/build_room_blocks.py` | emits both styles' contract; script style by default |
| `tools/test_loader.cjs` | **42/42** — read, cache, edit, break, both styles, Unloaded, budget, 4 players |
| `tools/test_rooms.cjs` | **58/58** — unchanged |
