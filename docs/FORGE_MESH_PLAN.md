# THE FORGE, IN MESHES ONLY — plan and feasibility

No world blocks. Every piece is a mesh part hung off a host entity, the same
pipeline the five NPCs already use. Below is what the engine actually allows,
what is already spent, and what a forge can be built from inside the remainder.

---

## 1. What I read before writing this

| source | what it gave |
|---|---|
| `tools/mf/core/model.js` | `MAX_PARTS_PER_HOST 6`, `MAX_HOSTS 100`, `MAX_MESH_PARTS 600`, `HOST_SCALE .05`, node list, joints |
| `tools/mf/codegen/generator.js` | `MAX_CODEBLOCK_CHARS 16000`, `MAX_WORLD_CODE_CHARS 64000`, `COMPRESS_AFTER_LINES 500`, round-robin host packing |
| `.docs/t.md` · `MeshEntityOpts` | `Box { width, height, depth, diffuseColor, emissiveColor, texture, faceUV, animateTexture, backFaceCulling }`, `BloxdBlock`, `Person`, `Leaderboard`, `ParticleEmitter` |
| `.docs/t.md` · `AnimationSchema` | per-node keyframe timelines, `loop`, `hold-on-last-frame` |
| **Bloxd Particle Studio** (epicoo00000) | the real particle vocabulary — 13 textures, 5 blend modes, one `api.playParticleEffect` per particle |
| `.docs/api.md` | `playParticleEffect`, `updateMeshEntity`, `updateEntityNodeMeshAttachment`, `animateEntity`, `playSound`, `broadcastSound`, `getEntitiesInRect`, `setOtherEntitySettings` |
| mesh-forge editor | how hosts pack 6 parts, how facing is baked, why offsets are in 1/20-block units |
| bloxdhub / bloxdtools | community hub + obfuscated toolbox — no engine facts I can rely on, not used as a source |

Particle textures that actually exist: `arrow · bubble · critical_hit · drift ·
effect_5 · fishingFishSilhouette · generic_2 · glint · heart · scary_face ·
soul_0 · square_particle · z-particle`.
Blend modes: `1` normal · `2` glow additive · `0` glow ignoring alpha · `3` multiply · `4` multiply+add.

---

## 2. The budget, exactly

```
parts used   542 / 600      free 58
hosts used    91 / 100      free  9
mesh entities now 123       (91 hosts + 5 labels + 18 rank cards + 4 signs + 5 crew)
world code   88,359 chars  vs generator's 64,000 world-code ceiling
```

Per NPC: Herald 95 · Smith 105 · Warden 114 · SilkFly 114 · Steward 114.

**The forge has 58 parts and 9 hosts to live in.** That is the whole design
constraint, and it is why "only meshes" is a real problem rather than a style
choice: a naive smithy — brick hearth, anvil, bellows, trough, rack, tools —
is 120+ boxes if you model it like a person.

---

## 3. MESH THEORY — how 40 boxes read as a forge

Ten rules I would actually build to. Each one is a part saved.

1. **Texture beats geometry.** A `Box` takes `texture: "<block name>"`, wrapped
   per block, plus `faceUV` to crop it. One box wearing `Iron Block` next to one
   wearing `Stone Bricks` does more than eight boxes of flat colour. `Lava` and
   `Red Portal` support `animateTexture: true` — a fire that moves costs **one
   part** instead of a particle rig.
2. **Rotation is a chamfer.** A thin box rotated 45° is a bevel; three at
   30/45/60 make the anvil's horn. Curves are never modelled, they are implied
   by two angled plates meeting.
3. **Spend on silhouette, never on interior.** The outline — horn, heel, hood
   lip, handle curve — carries the read. Anything inside the silhouette can be
   left out; flat shading eats internals anyway.
4. **Overlap, never touch.** Coplanar faces z-fight. Every part buries 0.01–0.02
   into its parent. Free, and it removes shimmer at distance.
5. **Negative space as detail.** The gap under the anvil's waist, the arch mouth,
   the ring of the tongs. A hole is two parts, and it reads as craftsmanship.
6. **Emissive is heat.** `emissiveColor` on the ember bed and on the billet. Ramp
   it in three steps over time and the metal visibly heats without a single new
   part.
7. **A host is a transform.** Six parts on one host share one rotation — so
   anything that must move *alone* needs its own host. The hammer and the
   grindstone wheel are the only two pieces that earn that cost.
8. **Group detail by cull distance.** `hideDist` is per entity, so the fiddly
   small parts live together on one host: one number can drop the detail layer
   while the silhouette stays.
9. **Particles are free.** Sparks, smoke and embers are `playParticleEffect`
   calls — they never touch the 600. One call emits one particle, so the price
   is CPU and bandwidth, not budget: 8–14 per hammer strike is sane.
10. **Snap to 1/20 block.** Part offsets are baked in 0.05 units. Off-grid sizes
    produce seams you can see at 3 blocks.

---

## 4. The build — 40 parts, 8 hosts

| # | piece | parts | host | notes |
|---|---|---:|---|---|
| A | **anvil** | 6 | static | stump, waist, face plate (`Iron Block`), horn ×1 rotated, heel, hardy notch |
| B | **hearth** | 6 | static | base, back wall, two arch jambs, ember bed (`Lava` + `animateTexture`), hood mouth |
| C | **hood + flue** | 5 | static | hood cone (2 rotated), flue, cap, soot collar |
| D | **quench trough** | 5 | static | 3 walls + rim + water plane (`Water` texture) |
| E | **bellows** | 6 | static | body, top board, bottom board, nozzle, post, grip |
| F | **tool rack** | 6 | static | 2 posts, crossbar, tongs (2 angled boxes), hammer, poker |
| G | **striker hammer** | 3 | **moving** | handle, head, wedge — the host swings on tick |
| H | **grindstone** | 3 | **moving** | frame, wheel, axle — the host spins |
| | **total** | **40** | **8 hosts** | 18 parts and 1 host left spare |

Left over after that: 18 parts, 1 host — enough for a coal pile, a hanging sign,
or an invisible interact block so the forge itself is clickable.

Footprint: roughly **5 × 3 blocks**, three tall at the hood. It wants the corner
by the Smith — he stands at `77, 224, 95`, so the forge reads best at about
`82, 224, 93` facing back at him, clear of the Steward at `91, 224, 67`.

### What it does, with no extra parts

- **Strike:** hammer host rotates down over 220 ms, anvil rings (`playSound`),
  12 `glint` particles, blend `2`, gravity `[0,-9,0]`, one frame of emissive on
  the billet.
- **Fire:** the ember bed's `Lava` texture animates by itself; 3 `glint` embers
  per second, blend `2`; a `drift` smoke wisp every 2 s, blend `1`.
- **Heat:** stand at the trough, the metal cools — emissive steps down.
- **Interaction:** the forge is `interactable` via an invisible block, same
  trick the NPC labels use, and opens the Smith's existing `hr_smith` screen.

---

## 5. Feasibility

**Yes — inside the limit, with 18 parts of slack.** The limiter is not part
count, it is *hosts*: 9 free, and the design needs 8 because two pieces must
move independently. One host spare means no second animated piece without
paying for it elsewhere.

Three real risks:

1. **The 64,000-char world-code ceiling.** The hub is already 88,359 chars, past
   MeshForge's own constant. A forge adds ~6–8 KB. If a paste is ever refused,
   the fix is a **code block** (16,000 chars each) holding the forge table, not
   shrinking the hub.
2. **`ParticleEmitter` is a real mesh type but its options are not documented**
   in any source I have. `playParticleEffect` is the documented path and what
   Particle Studio generates — I would not guess at `MeshParticleSystemOpts`.
3. **The engine's true limit is on mesh *entities*, not parts.** MeshForge models
   it as 6 × 100; the hub already holds 123 entities. Adding 8 smithy hosts is
   low risk but unproven, and it is the first thing I would watch in-world.

**Where it stops being lean:** a genuinely showpiece smithy — beating heart in
the hearth, curved tongs, brick courses, hanging chains — is 90–120 parts. That
does not fit. If you want that, the budget has to come from somewhere:

- trim the five NPCs (each has 95–114 parts; a 20 % detail pass frees ~100)
- or accept a second forge-sized code block in a second world

---

## 6. Before I build — four answers

1. **Scope:** the anvil station beside the Smith, or a full smithy room?
2. **Alive or scenery:** does it need the strike/heat behaviour, or is it a
   still-life with particles?
3. **Where:** is `82, 224, 93` right, or give me the footprint corner?
4. **If it needs more than 58 parts,** do I get to trim NPC detail to pay for it?

Say go and I build it in the same pipeline: table → generated world code →
offline harness → renders, exactly like the five.

---

## 7. As built (superseded by §8 — the anvil scene is out of scope) — Round 21, throwaway world

Built from this plan, self-contained, no NPCs, no hub dependency.

**Files:** `HOLLOWREACH_FORGE_TEST_WORLD_CODE.js` (11,223 B, one paste) ·
`forge_preview.png` (approach view + front elevation) ·
`tools/forge/build_forge.py` (one part table → code + render, so they cannot
drift) · `tools/forge/forge_body.js` (behaviour) ·
`tools/forge/test_forge.mjs` (32 offline checks, all passing).

**42 mesh entities**, every one a `BloxdBlock`: hearth 10 · anvil 6 · trip
hammer 5 · trough 5 · bellows 5 · tools 5 · coal 4 · sign 2. Footprint 7.8 ×
3.7 blocks, 4.8 high. Well inside 600 parts / 100 hosts / 16,000 chars.

**Three decisions changed from the plan above:**

1. **No hand hammer.** With no smith, a hammer floating in mid-air is a lie.
   The moving host is now a **trip hammer**: a post, a bracket, and a beam with
   an iron head and a coal counterweight, pivoting on one point above the anvil
   face. It swings on interaction, strikes, and returns to rest. Same three
   moving parts, one pivot, one host — better justified and a better silhouette.
2. **No standing tool rack.** It read as a fence and it hid the anvil from the
   approach angle. Tongs, poker and hammer now hang on the hearth's right jamb,
   five parts instead of eight, right where a smith would reach.
3. **The fire reads as a recess, not a panel.** The furnace lining sits back;
   the lava coal bed comes forward through the mouth so the glow is on the lip,
   not behind a plate.

**Behaviour:** idle embers every 620 ms and smoke every 2.6 s while a player is
within 26 blocks; interaction within six blocks swings the beam, throws 12
`glint` sparks with gravity, and opens the Forge board.

**The board is masonry now, not shop cards.** The pasted concept is rebuilt as
an object in the world: a plinth-hung board 6.4 × 4.5 blocks standing on two
legs to the right of the forge, every panel a plate, every button a gold plate,
every word a nametag.

- **38 plates**: frame, header band, gold rule, the three gear tiles with little
  iron icons (chestplate, boots, needle), the current/next cards and the arrow
  between them, the cost bar, the weave button, three attribute slots, six trait
  plates, two catalyst plates and two ledger plates.
- **32 nametags** carry the type — the concept's own copy, no invented lines.
- **12 pressable plates.** Aim at one and interact; it fires the same rules the
  cards did. The tile you have in hand lights gold, the plates that cannot be
  used go dark and refuse.
- Live: weave T2 → T3 spends 120 Tether + 60 Veil and the ledger plate counts
  down; T0 → T1 stays unset so the Needle refuses; First Stitch appears only
  once the natural slots are full, is consumed forever, and opens one slot;
  Last Stitch is consumed only for an above-cap bind, even → fine → flawless;
  no duplicate traits; attributes survive every weave; T3 is the ceiling.
- The board re-types itself from state after every press, and the whole thing
  hangs off the same table→code→harness pipeline as the forge.

That is 42 forge meshes + 38 plates + 32 labels = 112 entities, 15,871
characters, one paste, still inside the 600 part and 16,000 character ceilings.

`.f <n>` (`.f 4` is the weave plate, `.f 10` the fourth trait, `.f 5` the First Stitch) is a fallback that drives the same cards
if a cost-0 purchase ever fails to fire in game. Ember and smoke are
`api.playParticleEffect` one-shots with 0–255 colours — the format the API
documents, and the one the first pass had wrong.

## 8. Round 22 — the menu itself, and nothing else

The anvil, hearth, trip hammer and tools are out of scope. What ships now is the
pasted mock, rebuilt as masonry: `HOLLOWREACH_FORGE_MENU_CODE.js`.

### 8.1 The grid is the mock's own grid

The mock is a 1440 px shell with `grid-template-columns:245px minmax(420,1fr) 292px; gap:13px`.
Every plate and every tag is placed in **mock pixels** and one constant turns them
into blocks:

```
K = 9 blocks / 1440 px = 1 px = 6.25 mm
```

So the shell is 9 blocks wide and 5.5 tall, and each column lands where the CSS puts it:

| mock | px | blocks | holds |
|---|---|---|---|
| left column | 245 | 1.53 | the gear list, three rows |
| gap | 13 | .08 | — |
| centre column | 877 | 5.48 | tabs, banner, both screens |
| gap | 13 | .08 | — |
| right column | 292 | 1.83 | catalysts and the ledger |

Change `K` and the whole board scales — the layout, the copy and the rules do not move.

### 8.2 Why it is nine blocks and not six

There is no text primitive in Bloxd. Every word rides on a `nameTagInfo`, and a
nametag's size is fixed **on screen**, not tied to the board. So the board's size
does not make the letters bigger; it decides how much room the letters get before
they overlap. The mock's own type is 8–11 px, i.e. 1/160th of the shell width.

The binding row is the ledger: `Chapter I · Tether Shard` (24 characters) plus its
count on one line, inside 292 px with a 32 px icon. At the mock's ratio that line
is ~108 px of glyphs; add the icon (32) and the number (60) and 200 of 276 px are
gone. Tags cannot wrap and cannot clip — they overlap. Nine blocks buys that row
its 1.83 blocks; at six blocks the same row needs 1.2 and the copy collides.

### 8.3 What is on the board

- **71 plates** — the page, the three panels and their header bands, the tab
  strip, the item banner, four weave steps, the current/next cards with their
  steel arts and the gold arrow between them, three cost blocks, the notice, the
  two action buttons, six attribute choices, an eight-way quality grid, three
  slot rows, two catalyst rows with their STAGE buttons and two ledger rows.
- **109 nametags** — the mock's copy, verbatim: `The Forge`, `Sanctuary services · 04`,
  the tagline, `Your gear`, `3 ITEMS`, `IN THE WEAVE`→`IN USE`/`SELECT`,
  `T2 · 2/2 slots`, `CURRENT WEAVE`, `NEXT STITCH`, `Carrying the woven history`,
  `Next weave`, `Tether Shards`, `Veil Hearts`, `Recipe status`, `PROPOSED`/`PENDING`,
  the recipe note, `Guaranteed weave · no failure roll · current two-chapter cap: T3`,
  `Stitch catalysts`, `ONE USE EACH`, both catalyst names and their effect lines,
  `Smith's ledger`, `DRAFT RULES`, both resource rows, `T1 cap Frayed · T2 cap Even`,
  `T3 cap Fine · launch ceiling T3` and the draft-values footnote.
- **180 entities, 30 hosts, 15,896 characters.** Inside 600 parts, 100 hosts and
  16,000 per block.

### 8.4 Every control is live

21 pressable plates across the two screens:

| keys | control |
|---|---|
| `1` `2` | the tab strip — the centre column is **deleted and rebuilt**, not hidden |
| `3` `4` `5` | chestplate, boots, needle |
| `6` | `Weave to T2/T3` — charges the wallet, bumps the tier |
| `7` | `Recipe notes` |
| `8` `9` | First Stitch, Last Stitch — stage, unstage, spend |
| `10–15` | the six traits |
| `16–19` | Frayed / Even / Fine / Flawless |
| `20` | `Apply <trait>` |

Aim and interact. Blocked plates go dark and refuse with the mock's own line
(`Stage First Stitch to open one bonus slot.`, `Last Stitch raises quality by one
step only.`, `Not enough held for that stitch.`). The plate you have chosen takes a
darker face, the spent catalyst reads `×0`, and the weave steps light up as you climb.

### 8.5 The rules are the mock's rules, not an interpretation

Ported line for line from the mock's `<script>`: `capIndex = min(tier-1,2)`, caps
Frayed/Even/Fine, launch ceiling T3, T0 → T1 deliberately unset, T1 → T2 costs 60
Tether, T2 → T3 costs 120 Tether + 60 Veil, `full = attrs.length >= tier`, First
Stitch needs the natural slots full, is one use ever, opens one bonus slot, Last
Stitch is consumed only for an above-cap bind, duplicates are refused, attributes
survive every weave, and `Apply` is disabled exactly when the mock disables it.

### 8.6 Verification

```
python3 tools/menu/build_menu.py      # tables, artefact, two previews
node tools/menu/test_menu.mjs         # 105/105
node --check HOLLOWREACH_FORGE_MENU_CODE.js
```

The harness drives the real artefact inside a `vm` against a stub `api`: it walks
the whole session (tab swap, duplicate refusal, First Stitch, above-cap bind,
weave, ceiling refusal, unwoven needle, chat fallback, teardown) and asserts the
mock's own sentences come back, plus the part/host/character ceilings.

### 8.7 What still cannot be 1:1

No borders, radii, gradients or shadows exist in-game, so panel edges are read
from colour steps between plates rather than hairlines. The mock's SVG icons are
not embeddable — the chestplate, boots and needle glyphs are built from small
plates, and the two item arts are steel blocks. Type is centred by the engine, so
left and right aligned lines are nudged by an estimated glyph width. Everything
else — column geometry, palette, wording, and every rule — is the mock's.

## 9. Round 22b — what the first in-game look exposed

The first paste went into a live world and came back with four defects. All four
are fixed in the artefact and pinned by the harness.

1. **Every plate was wearing its entity name.** `attemptCreateMeshEntity`'s third
   argument is the default nametag, so 75 slabs floated with `HRMENU` over them.
   Plates are now created unnamed **and** given `nameTagInfo:{content:[]}`, the
   empty-content path the client uses to drop a tag entirely.
2. **The board hung off to one side and faced wherever it liked.** The shells were
   emitted from x = 0, so the player stood at the board's left edge, and the wall
   was always square to world +z. The emit now centres on the shell, and `.menu`
   picks an axis-aligned basis from the player's heading — `EN` (out of the wall)
   is the axis opposite the player's facing, `ER = [EN.z, -EN.x]` is their right —
   so the wall is square to them, 4.5 blocks ahead, standing on their floor, with
   no per-entity rotation at all (the plate's width and depth swap axes instead).
3. **A highlight could resize a plate to a hundred blocks.** `ZS` cached the raw
   table row (centiblocks) instead of block dimensions, so the first `hi()` call
   would have resized a plate by 100×. Caught by the harness's size guard.
4. **It read as a scatter of black slabs.** There was no page behind the panels,
   and black-on-black gives no edges. Added: a 9 × 5.16 page plate in Black Wool,
   and a slate ring plate 2 px proud behind each panel, which reads as the mock's
   1 px border. Surfaces now step: page → panel → inset, with the ring as the line.

Zero name tags on plates, one page, four rings, a centred board square to the
player. 75 plates + 109 tags = 184 entities, 30 hosts, 15,851 characters.

## 10. Round 22c — the seat

The board is no longer a thing you walk up to. It is a place you are held in front of.

**`.forge`** seats you where you stand. It reads your heading, picks an axis-aligned
basis square to it, snaps you onto the block you are standing on, builds the board
five and a half blocks ahead of your eye, sets the view onto its centre, and cuts
your walking and jumping at the client:

```
api.setClientOptions(pi,{speedMultiplier:0,jumpMultiplier:0})
api.setPosition(pi, mark)
api.setCameraDirection(pi, [fx*5.5, 1, fz*5.5])
```

**`.stand`** hands walking back, takes the board down, frees the seat.

**One at a time.** `SEAT` holds one player. Anyone else who types `.forge` is told
`The forge is occupied.`, gets no board, is not frozen, and their alt-actions are
ignored because `onPlayerAltAction` returns unless `SEAT === playerId`.

**The mark is held.** `tick` re-places the seated player on their mark every 600 ms,
so a shove, a mob or a bad step puts them back without a per-frame cost.

### 10.1 Framing at five and a half blocks

The board is 9.0 x 5.16 blocks. At 5.5 blocks it subtends 79 degrees across and
49 degrees up and down, and the view is pitched 10.3 degrees up onto its centre.
With Bloxd's 70 degree vertical field of view that puts the entire board inside the
frame — roughly 77% of the width and 70% of the height — and nothing else is built
around it, per the answer to that question.

### 10.2 The bug that made the screenshot look like rubble

`lab()` estimates a tag's width so it can nudge left- and right-aligned lines by
half of it. The estimate was characters x px x 0.45 — a width in **pixels** — added
to a coordinate in **blocks**. A 24 character line threw its tag 50 blocks sideways.
Every aligned label on the board was flung out of its panel, which is most of what
the screenshot showed. The estimate is now multiplied into blocks (`KB = 9/1440`)
and the harness refuses any tag that sits outside the board's footprint.

Two more real defects died in the same pass, both found by the harness:

- `SEAT` was tested with `if(!SEAT)`, so player id `0` read as "nobody seated" —
  the seat-hold never ran and a second player could take the seat.
- `press` had been renamed `pr` but the new chat and alt-action handlers still
  called `press`, so the first press of a session would have thrown.

### 10.3 Budget

75 plates + 109 tags = **184 entities**, 31 hosts, **16,723 characters**. Parts and
hosts are inside their ceilings. On characters, the honest figure: 16,723 is a
world-code paste (ceiling 64,000) and it is over the 16,000 that caps a single
*code block*. It cannot be pasted into a code block; it is world code, which is
what it has always been — `tick`, `onPlayerChat` and `onPlayerLeave` only exist there.

## 11. Round 24 — the paste that showed nothing

11.1 **`Air` is not a mesh block.** `attemptCreateMeshEntity("BloxdBlock",{blockName:"Air"})` returns
null; `mk()` propagated the null and `lab()` bailed, so all 109 tags were skipped without an error.
The hub world proves the anchor: `blockName:"Invisible Solid"` (`tools/hub_world_body.js:574`) and it
treats `"Air"` as an absent name (`:198`). Constant `AN` now carries it.

11.2 **Thin plates are not hitboxes.** `Z=.06` at 5.5 blocks is unaimable. Every keyed control now
gets an invisible solid pad (>=0.5 x 0.5, depth .5, 0.25 proud), `interactable:true` + prompt. `VI`
holds the visible plate (highlights scale it), `KI` holds the pad (presses). Pads are pushed into the
group's id list so `drop()`/`cl()` delete them — the first attempt forgot that and leaked 20 pads.

11.3 **`canAltAction` gates the client raycast** (`BLOXD_NPC_CLIENT_ALL.js:6333`): without it there is
no `interactionPrompt` and no alt-action event. Set in its own `try` so a rejected key cannot take the
freeze down.

11.4 **Alt actions repeat every 50-150 ms**; a 260 ms same-key guard is in. **`targetEId` can be
null**; `near()` finds the closest pad within 1.6 blocks.

11.5 **`.diag`** prints plates / tags set / refused / pads / keys / base / seat, so one screenshot
identifies the failing branch. Harness 116/116, artefact 18,103 chars, 160 entities / 27 hosts.
