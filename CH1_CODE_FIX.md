# Chapter I — the code fix

**What was wrong, what I did, what's left.** Every claim below is measured, not asserted: the
before/after difference was checked by replaying the same session through both files and comparing
every voxel and every tick of game state.

---

## 1. The diagnosis

`HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js` is not a program. It's **sediment** — 35 patch generations, each
one capturing the previous value of a global and replacing it:

```js
var n27_request = fRequest;  fRequest = function (rid, x, first) { ... n27_request(...) ... };
var n19_tick    = tick;      tick     = function () { n19_tick(); ...newwork... };
```

So the function you want to read is at the *bottom* of a stack of wrappers, and the file gives you no
way to see it:

| measurement | value |
|---|---|
| lines in the file | **112** |
| longest line | **509,524 characters** |
| bytes per line, average | ~4,600 |
| `var nNN_x = x; x = function…` layer statements | **190** |
| distinct functions buried under layers | **75** |
| deepest chains | `glButtons` **10**, `glTickPlayer` **9**, `glHud` **9**, `glRest` **8**, `onPlayerPressedButton` **8**, `brVictory` **7**, `fRoomReady` **7** |
| top-level definitions, all in one scope | 466 |
| comments | 3 lines |

To answer "what does `tick` do?", you have to read nine wrappers written across nine patch
generations. That is the thing that sucked.

---

## 2. What I did

Two transformations, both mechanical, both verified.

**a) Flattened the wrapper towers — where it is provably safe.**

A layer can be inlined when its call to the inner function is either:

- **S** — a plain statement, and nothing in the inner chain ever returns; or
- **T** — a tail call: `return inner(...)` as the last statement of its block,

and in both cases the arguments passed are exactly the inner parameter names in order, and the inner
chain never touches `arguments`, `this` or `super`.

The substitution is the inner body in place of the call statement. Where the inner declares
`let`/`const`/`class`/`function`, the body is wrapped in a block so scoping stays identical; where it
declares none, it's spliced bare so you get straight-line code instead of `{{{{{`.

**23 chains flattened**, including `fRoomReady` and `fActorsClear` (7 layers each), `playerCommand`
(5) and `fRequest` (3).

Before — `fRoomReady`, seven nested wrappers, indistinguishable from the rest of the line:

```
var n27_ready=fRoomReady;fRoomReady=function(p,x){if(p.run&&p.run.defeated[4])...;n26_ready(p,x);...}
```

After — one body, readable, in order:

```js
function fRoomReady(p, x) {
  if (p.run && p.run.defeated[4]) p.run.bellReward13 = true;
  p.rest04 = null;
  p.sleeping = false;
  p.bossIntro04 = null;
  p03_fRoomReady(p, x);
  var r = F_ROOMS[FN.room], t = f04Tutorial(p);
  if (r.id === "fall" && !t.done) { ... }
}
```

**b) Formatted it.** One statement per line, real indentation, `prettier`, 104 columns. The 509 KB
line became 17,988 lines. A generated header at the top says what the file does, in what order, and
where the entry points are — with line numbers.

---

## 3. The proof

`tools/equiv.cjs` loads a file in the headless Bloxd host and drives an identical session: plan the
world, confirm the disposable build, build all eight rooms, then play 600 ticks. It hashes:

- every voxel written during the build (all 65,765 of them, as `coord=blockname`)
- the game state every 20 ticks — room, position, hp, silk, live targets, rooms defeated
- the set of globals and their types

| | 35 (before) | 36 CLEAN | 36 SHIP |
|---|---|---|---|
| build ticks | 2,096 | 2,096 | 2,096 |
| voxels written | 65,765 | 65,765 | 65,765 |
| voxel hash | `r42c10` | `r42c10` | `r42c10` |
| state hash (600 ticks) | `19qbgg8` | `19qbgg8` | `19qbgg8` |
| globals | 799 | 799 | 799 |
| rig checks | 19/19 | **19/19** | **19/19** |

`IDENTICAL BEHAVIOUR`. Not "it looks the same" — the world it builds and the run it plays hash the
same.

---

## 4. What you get

| file | size | lines | what it's for |
|---|--:|--:|---|
| `HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js` | 515,593 B | 112 | the original. Untouched, still shippable |
| **`HOLLOWREACH_CAMPAIGN_36_CLEAN.js`** | 655,308 B | **17,988** | **to read, review and edit** — 674 top-level definitions, all indexed in the header |
| **`HOLLOWREACH_CAMPAIGN_36_SHIP.js`** | **502,058 B** | 1 | **to paste into World Code** — fits the 512 KB cap with 22 KB spare |

The CLEAN file is bigger than the original because indentation is 11% of it. That's the cost of being
able to read it. SHIP is the flattened source with whitespace removed — no compression, no mangling,
because Bloxd needs the global names exactly as written.

Tools, all reusable:
`tools/flatten_layers.cjs` (the inliner, refuses rather than guesses) ·
`tools/clean_campaign.cjs` (flatten → format → header → verify) ·
`tools/equiv.cjs` (the proof harness — **run this after every edit**).

---

## 5. What is still wrong — the honest list

**54 chains are still layered**, refused because inlining them would change behaviour. Ranked by how
much they hurt:

| why it was refused | count | the chains that matter |
|---|--:|---|
| inner can return early, and this layer does work afterwards | 10 | `tick`, `glHud`, `glRest`, `glTickPlayer`, `glHeroTick`… |
| inner's result is used as a value | 6 | `fDamageBoss`, `glHit`, `bsPose`, `fMapLinks` |
| call rewrites its arguments | 2 | `bsSetState`, `extraMark` |
| `return` is not the last statement | 2 | `bsHitPlayer`, `fLoadingHud` |
| (further variants) | 34 | `glButtons` (10 layers), `onPlayerPressedButton` (8), `brVictory` (7), `fMenuPick`, `fDoorBuild`, `onPlayerReleasedButton`… |

These can't be flattened by a machine safely, because each layer's inner function is an **early
exit** — `if (!p) return;` — and code after it in the layer must still run. Doing that correctly means
*composing the logic by hand*: read the 2–3 KB of each chain, understand what each generation added,
and write one function that does all of it in order.

That's the next pass, and it's the real one. 20 chains cover the hot paths (`tick`, `glHud`,
`glTickPlayer`, `glEnemyTick`, `glButtons`, `onPlayerPressedButton`, `brVictory`); the other 34 are
one- and two-layer scratches.

Beyond the layers, in rough order of payoff:

1. **Naming.** 990 references still say `n13_`, `n19_`, `p03_`, `h15_`. Naming these by what they do
   is what turns a flattened file into a readable one.
2. **Dead code.** Retired rooms, superseded tutorial/wardrobe/bell branches, and the 8-layer HUD that
   draws over itself.
3. **The boot inflate.** The file starts with a vendored zlib inflater that exists only to decode
   `F_PACK`/`F_META` at boot — ~95 KB of data plus the inflater. That's the schematic's job, and it
   goes when the schematic lands.
4. **Prose strings**, ~76 KB, still inline in the code.
5. **One scope for 466 definitions.** Worth splitting into sections at least, modules eventually.

---

## 6. Order of work from here

1. **Hand-compose the 20 hot chains** → `37`. Each one is checked with `tools/equiv.cjs` before it's
   kept, so behaviour stays pinned.
2. **Name the survivors** (`n13_*` family first — 40 references, the biggest).
3. **Delete dead layers** once they're named and nobody calls them.
4. Then the schematic work, at which point World Code loses the inflater, the geometry and the prose
   and the file stops being the place content lives.

Step 1 is the one that makes this feel fixed. Say go and I'll start with `tick`, `glHud` and
`glTickPlayer` — that's three chains, ~25 nested layers, and the highest-traffic code in the game.
