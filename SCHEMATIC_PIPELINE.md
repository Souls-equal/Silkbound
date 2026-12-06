# Schematic pipeline — how the hand-off actually works

Your plan: *"I upload the schematic, you tell me the exact coordinates to paste, you modify the code,
stack, we're gold."* That works. Three corrections, one of them urgent.

---

## 1. It is not text — upload the file

`.bloxdschem` / world-save files are **binary version-5**, not JSON and not base64. Header of the
`dungeons 3.` export you sent earlier:

```
05 00 00 00  16 64 75 6e 67 65 6f 6e 73 20 33 2e  ...   ← u32 version 5, u8-length "dungeons 3."
```

then an RLE block stream, then JSON regions (`"palette"`, `"blocks"`) and the code-block data as
`{"persisted":…}`. Paste that into a chat box and the bytes are destroyed.

**Upload it as a file with its real extension.** I parse it here — I already decoded 14 of these and
pulled 1,947 text blocks out of them, so the reading half is done. Scripted, so it's repeatable:

```
python3 tools/read_schematic.py <file>            # report
python3 tools/read_schematic.py <file> --json     # bounds, palette, code blocks, chest data
```

---

## 2. Don't hardcode the paste coordinate — derive it

If I give you `paste at (6, 66, -234)` and you're off by one block, **every** spawn, boss anchor,
door and room bound is wrong, and nothing in the game detects it. It fails silently and looks like a
logic bug.

Two mechanisms that can't drift:

**a) Marker block (works today, manual paste).** The schematic carries one unmistakable block —
say a `Gold Block` — at a fixed spot in its own local grid. World Code finds it once at boot:

```js
// scan the lane band for the marker, then set the chapter origin from it
for (var x = -64; x < 512; x += 1)
  for (var z = -384; z < 64; z += 1)
    if (api.getBlock(x, 70, z) === "Gold Block") { ORIGIN = [x, 70, z]; break; }
```

Every coordinate in the campaign then becomes `ORIGIN + roomOffset`. You can paste off by a block and
the game is still correct — only the marker has to be in a sane place. A boot-time scan that also
logs `ORIGIN` means a bad paste shows up in chat instead of in gameplay.

**b) Let the code paste it (no manual step at all).** This exists in the API:

```
setChunkAsSchematic(schematicPath, srcCoords, destCoords)
   "Replace a world chunk with a chunk from a project schematic, including air and block data."
   schematicPath : project-relative, e.g. "hollowreach_ch1.bloxdschem"
   srcCoords     : block coords in the schematic's chunk grid
   destCoords    : block coords in the world
```

Chunk-granular (32 blocks per axis), looped in code. Payoff is bigger than convenience: our current
build is **2,096 ticks / ~105 s** of `setBlock`; the same geometry by chunk copy is
**~144 calls** — 8 lanes × 18 chunks. The build stops being 105 seconds of world time and becomes
instant, which is the build-once rule made cheap instead of acceptable.

**One test needed:** whether `setChunkAsSchematic` is permitted outside the Code Editor (guest world,
published custom game). If it is, we never paste by hand again. If it isn't, we use the marker block
and the API call becomes a nice-to-have.

---

## 3. Change the lane pitch 88 → 96, before you build anything

A chunk paste **replaces the whole 32³ chunk, including air.** Paste a schematic next to something and
you erase whatever else shares those chunks.

Current lanes: `x = 6 + L*88`, 88 wide — **not a multiple of 32**, so lanes straddle chunk
boundaries and every paste eats into its neighbour.

Fix, one number:

```
lane pitch      88  →  96      (3 chunks)
lane envelope   88×39        →  96 × 64 × 96   (3 × 2 × 3 = 18 chunks)
lane L origin   x = 6 + L*88 →  x = L*96,  z = -96*i
```

Then chunks never straddle two rooms, every paste is a clean 18-chunk rectangle, and chapters stack
by adding multiples of 96 in x (or another 32-aligned band in z). Rooms inside the envelope stay well
under it — widest room is 80, deepest 31.

This is a one-line change in `tools/build_room_blocks.py` plus the kernel's lane maths, and it costs
nothing today. After we've placed 100 rooms it costs a re-layout.

---

## 4. What I actually do with the file

| step | what comes out |
|---|---|
| parse header + RLE stream | true dimensions, block import if it's a whole-world export |
| read `palette` + `blocks` | every occupied cell, and its block type |
| scan `{"persisted":…}` | **the code blocks inside the schematic, with their text** |
| compare against `src/rooms/ch1.js` | do the voxel extents match the bounds the kernel assumes? |
| rewrite | anchors, spawns, door positions, registry block positions |
| delete | `F_PACK`, `F_META`, and the geometry builder — ~95 KB of data + the pipeline |
| re-run | `node tools/hr_test.cjs` (19), `tools/test_loader.cjs` (42), `tools/test_rooms.cjs` (58) |

Because schematic exports carry block data, **one artifact can be a whole chapter**: geometry plus
the code blocks that drive it. World Code then holds engine + kernel + loader + registry, and nothing
room-specific.

That also means the paste *is* the deploy. A chapter ships as a schematic; the file is the source of
truth; World Code stops changing when content changes.

---

## 5. The numbers

| build | World Code | schematic |
|---|--:|---|
| Chapter I today | 515,593 B | – (built procedurally, 2,096 ticks) |
| + pasted schematic, pipeline deleted | ~405,000 B | one chapter |
| + rooms as code blocks (inside the schematic) | ~360,000 B | same artifact |
| + minified | ~230,000 B | same artifact |

---

## 6. What I need from you, in order

1. **The schematic file**, uploaded as a file, once you have one. If you don't yet, the first one has
   to be *made*: run Campaign 35 once in-world (it builds itself), select the eight lanes in World
   Builder, export selection as `.bloxdschem`, upload that.
2. **A yes/no on pitch 88 → 96.** I'd like to do it before anything is authored against 88.
3. **Paste mode:** marker block (works today) or `setChunkAsSchematic` (needs the one test).
4. **Permission to delete the geometry pipeline** from World Code once the schematic is verified.
   It's the single biggest byte win available and it's also the code most likely to break a paste.

Optional, and I'd try it before asking you to build anything in-world: I can attempt to **write** a
`.bloxdschem` here, generated straight from `F_PACK`, so the chapter exists as a file before you open
the game. It either imports or it doesn't — a two-minute answer in World Builder, and if it works you
never hand-build a chapter again.
