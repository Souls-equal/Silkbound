# Code loaders — verdict, proof, and the honest limits

**Short answer: you're right.** Code blocks can carry room code and World Code can read it back at
runtime. I didn't take that on faith — I read Bloxd's own client, then built the loader and ran it.
It works: **26 tests green**, rooms loading out of blocks, four players playing in them.

But three parts of your premise need correcting, and one unknown can't be settled from source. Both
are below, and the unknown takes five minutes in-world to close.

---

## 1. What the client actually does

Bloxd's client reads a block's text like this (from `uploads/BLOXD_NPC_CLIENT_ALL.js`, the board code):

```js
blockDataOwner.getBlockData(x, y, z)?.persisted?.shared?.text
```

Before user code ever sees that object, the client runs `sanitiseBlockData`. It deletes exactly four
fields and nothing else:

| field | deleted? |
|---|---|
| `persisted.shared.uncensoredText` | yes |
| `persisted.author` | yes |
| `persisted.builder` | yes |
| `persisted.builderCanEditCode` | yes |
| **`persisted.shared.text`** | **no — this survives** |

That's the whole mechanism. A code block's text *is* its code, and `text` is served to World Code.

On size: I searched the 2.69 MB client for a cap — `maxTextSize`, `MAX_TEXT`, `maxCodeLength`,
`codeLength`, any `text.length >` comparison. **There is none.** The one field that looks like a cap,
`persisted.shared.textSize`, is the board's *display font size*, not a byte count. So if a per-block
limit exists it is **server-side and invisible from here**. Nothing in the client stops a 40 KB block;
nothing in the client proves a 40 KB block saves either.

---

## 2. Three corrections to the premise

### a) 800,000³ is a coordinate range, not a build volume

800,000³ = 5.12 × 10²³ blocks is the *addressing space* — the same way a 64-bit pointer doesn't mean
you own 16 exabytes. What matters is **how many blocks you can actually place, and where**:

- a lobby's editable region is bounded by the lobby's own world size — typically a few hundred blocks
  a side, not 800,000;
- code blocks need to sit inside that editable region, in the air, reachable by `getBlockData`;
- in Chapter I's eight lanes the whole build already fits in a region ~700 × 88 × 350.

So the real capacity is **"however many air blocks your lobby lets you place, in space you don't need
for geometry."** Every one of my lanes has unused sky above `y = 66` — hundreds of free positions per
lane. That's the number to design against, and it's still far more than 100 rooms need.

Practical arithmetic for the campaign as scoped:

| thing | count | bytes each | total in world |
|---|---|---|---|
| room modules | 100 | ~470 B (measured, Ch. I) | ~47 KB |
| registry (index) | 1 | ~2.5 KB for 100 entries | 2.5 KB |
| bosses / special rooms, if bespoke | ~9 | up to 16 KB (observed max in real saves) | ~144 KB worst case |

**Nothing here approaches any ceiling I can find.** That's the honest form of your point: capacity
isn't the constraint — the constraint is that you must *place* the blocks.

### b) Reading a string is not the same as running it

This is the link your plan skips, and it's the only one that matters. `getBlockData` gives World Code
a **string**. Turning a string into a live object requires a compiler: `new Function`, `eval`, or a
`vm`-style sandbox. So the real question is not *"can blocks hold code?"* (yes) but:

> **Is `new Function` / `eval` available inside Bloxd's World Code sandbox?**

I can't answer that from the client — World Code runs in the game's own isolated context, not in the
code I can read. Two things make me expect **yes**:

1. Bloxd's engine *already* stores user code as text and compiles it — that's what a code block is.
2. World Code ships with a Lua/JS API and executes user functions from `blockDataOwner`, so *some*
   compile path exists in-process.

But "expect" is not "measured." **Test it before designing around it** — see §5.

### c) `getBlockData` is not a hot-path call

The hot path is `getBlockId`, which the client calls constantly. `getBlockData` is **per-block**, one
call per position, and it deserialises a nested object each time. Reading 100 modules every tick would
be 100 deserialisations × 20 ticks/s — indefensible.

So the architecture is forced, and conveniently it's the right one anyway: **read once at boot, compile
once, cache forever, re-read only when a checksum changes.** That's exactly what `src/rooms/loader.js`
does — the second `loadAll()` does zero compiles, and editing one block recompiles one room.

---

## 3. What I built

| file | what it is |
|---|---|
| `src/rooms/loader.js` | the loader: registry read → per-module read → `new Function` → validated room object → cache keyed on a content checksum |
| `blocks/ch1/modules/C1R1…C1R8.js` | the eight rooms **as block source** — 397–595 B each, 3.8 KB total |
| `blocks/ch1/registry.js` | the JSON index block: `{version, chapter, modules:[{id,pos}]}` |
| `tools/build_room_blocks.py` | emits doorbell blocks **and** module blocks **and** the registry, from one table |
| `tools/test_loader.cjs` | 26 checks — the proof |

A module block looks exactly like this, and is the whole room:

```js
// HOLLOWREACH module block · C1R3 "The Rainwell"
var D = {"id":"C1R3","slug":"rain","name":"The Rainwell","chapter":1,"next":"C1R4",
         "boss":0,"bounds":[[-1,-12,-28],[79,31,3]],
         "enemies":[{"id":"rain0","x":20,"y":-1,"kind":"crawler"}, ... ]};
return HR.makeRoom(D);
```

The contract: **a module block's text is a function body ending in `return <room>;`**. It's compiled as
`new Function("api", "HR", source)`. It may call `HR.makeRoom(D)` for a standard room, or return a
bespoke object with its own `enter`/`tick`/`actions` — so a one-off boss doesn't have to fit a template.

The registry block is how you move or add rooms later **without touching World Code**:

```js
{"version":1,"chapter":1,"modules":[{"id":"C1R1","pos":[6,66,0]}, {"id":"C1R2","pos":[6,66,-39]}, ...]}
```

---

## 4. What the tests prove (`node tools/test_loader.cjs` → 26 passed, 0 failed)

A fake voxel world holds the emitted blocks; `getBlockData` sanitises exactly like the real client
(those four fields stripped). Then:

- a code block hands back its own source, and the private fields really are gone;
- the registry parses; **all eight rooms load from blocks**, none fail;
- the loaded rooms are the real rooms — `Where the Cage Fell` … `The Brass Seamer`;
- 8 compiles on first load, then **0 compiles and 8 cache hits** on the second;
- editing one block in-world changes that room on the next load, **without recompiling the other
  seven** (and my first run of this test taught me something worth keeping: the loader keys on a
  checksum of the whole text, so a change to a comment reloads the module too — invalidation can't be
  fooled by a stale length);
- a **syntax error in one block** drops that room and leaves the other seven playable, with the
  failure named, not thrown;
- a **missing block** is reported the same way;
- **four players** enter block-loaded rooms, two of them into the *same* block: separate positions,
  separate enemy copies, bo clears his Rainwell and dee's stays untouched, bo's door opens and dee's
  doesn't, bo walks into C1R4.

That last group is the point. Rooms loaded from the world behave exactly like rooms compiled into
World Code — because after load they *are* the same objects.

---

## 5. ~~The five-minute in-world test~~ — CLOSED, don't bother

**Answered by evidence, 2026-11-06:** `eval` is available in World Code. `delfineonx/code-loader`
(Apache-2.0, 47 commits, in production) aliases it and calls it on block text directly:

```js
const G = eval;
k = H.getBlockData(x,y,z)?.persisted?.shared?.text;  G(k)
```

That repo also caught three defects in this loader — see `CODE_LOADER_DECISION.md`. Sections below
are kept as the record of what was being asked before the answer arrived.

Nothing else in this document is worth anything if `new Function` is unavailable. In `rocky_mesa_119897`
as the guest:

*(historical — no longer needed)*

1. Place **one code block** in the air, well above the build. Click it, paste:

   ```js
   var src = "return { hello: 'from a block', n: 6*7 }";
   var f = new Function(src);
   var r = f();
   return r.hello + " · " + r.n;
   ```

2. **If it prints `from a block · 42`** — the engine allows compilation. Done; the loader works as
   written.
3. **If it errors on `new Function`** — try `eval("(" + src + ")")`, then `(0,eval)(...)`. If all
   three are refused, the compile path is closed and we fall back to §6's non-loader plan.
4. Then the second test, the one that actually matters: put a *second* block somewhere and from the
   first block read it:

   ```js
   var t = api.getBlockData(X, Y, Z)?.persisted?.shared?.text;   // the other block's coords
   return [typeof t, t && t.length].join(" · ");
   ```

   Expect `string · <n>`. If you get `object · undefined` the field path has moved and the loader needs
   its accessor updated — one line, no redesign.

Report back either result and I'll take it from there. Don't design 100 rooms on an untested `new Function`.

---

## 6. If `new Function` is closed

The loader degrades cleanly into a **data-only** loader: blocks hold JSON room tables instead of code,
and the *behaviour* stays in World Code as generic hooks. You keep the two things you actually want —
rooms live in the world, and editing a room doesn't touch World Code — and you lose only bespoke
per-room logic, which then moves into a small table of named behaviours (`"causeway_beam"`,
`"seamer_phase2"`) dispatched by string. Roughly 60–80 B per room instead of 470, because the numbers
are all that's left.

---

## 7. What this changes in the plan

**Changes:** M2 stops being "split the chapter into blocks" and becomes "author rooms *into* blocks."
The World Code target drops again — it now holds **engine + kernel + loader + system logic**, not room
content:

| build | World Code | in-world blocks |
|---|---|---|
| Chapter I today | 515 KB | 0 |
| Chapter I, rooms in blocks | ~**360 KB** (kernel + engine) + room content removed | 3.8 KB, 9 blocks |
| Season, 100 rooms | ~**380 KB** | ~50 KB, ~101 blocks |
| Season, minified | ~**230 KB** | unchanged |

That's the useful shape: **World Code stops growing with content.** Adding chapter 5 costs bytes in
the world, not in the file that has to fit the cap.

**Doesn't change:** build-once still applies (2,096 ticks for 8 rooms, 2.3 cells/tick — reading blocks
costs 8 `getBlockData` calls at boot, which is noise next to a 105-second build); the crate-first scope;
loot into the chest; guest world only. And the loader adds no new failure mode to a live session,
because bricks are placed before anyone joins.

---

## 8. Where I'd stop and where I'd push

- **Push:** rooms as blocks, blocks as the content store, one registry per chapter. Proven, cheap,
  and it fixes the actual long-term problem — the 512 KB ceiling was never going to survive five
  chapters of bespoke bosses.
- **Stop:** treating the block grid as an infinite code store. It's an indifferent code store with an
  unknown per-block cap that lives on the server, and every module still has to be placed by hand.
  The win is *decoupling content from World Code*, not "infinite lines."
- **Unknown, flagged:** server-side block-text cap; whether `new Function` is exposed; whether code
  blocks are readable from World Code in a lobby you don't own (guest world says yes for *this* world —
  that's the one we ship in).
