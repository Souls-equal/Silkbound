# Knightfall uploads — complete first-pass build and static-source analysis

**4 November 2026 · all 14 supplied files · analysis only**

## Verdict
These references establish a substantially higher architectural benchmark than the V8 Market Sanctuary preview. The difference is not simply size or the number of decorative blocks: it is the combination of strong silhouettes, multiple nested scales of detail, deeply modeled façades, sideways/top slabs, layered roofs, furnished room layouts, and terrain/planting that joins buildings into a place.

**V8 should not be described as matching this standard.** Its repeated rectangular building masses, identical roof language, thin side elevations and regular paving are still too schematic. I recommend developing a reusable, source-derived architectural kit before another full spawn attempt—not adding more generic trim to the existing five boxes.

No spawn was rebuilt, no native code installed, and no uploaded JavaScript executed during this analysis. Your ownership/use authorization is accepted; no additional permission check is needed.

## Crate decision recorded
Use **Tier 1 Crate / Tier 2 Crate / Tier 3 Crate / Tier 4 Crate**, with matching **Tier 1–4 Keys**. Do not display specific mob/boss categories as crate names. Acquisition sources/frequencies remain separate tuning, not the naming scheme.

Keep four buyable crates and keys; one owned crate plus one matching key per opening; earned currency; private rewards; no trading. No price/loot rebalance is implied by this rename. In a future revision, keep internal crate0–crate3/key0–key3 account IDs stable so the label change does not reset ownership. The existing V7/V8 deliverables have not been silently rewritten during this audit.

## 1. What was actually analysed
- **14/14** binary version-5 schematic exports decoded, despite their .txt filenames.
- **14,081,568 selected grid cells** analysed; **24,117,248 padded chunk cells** checked while decoding. These are different quantities.
- **1,802,784 non-Air/non-Unloaded selected grid positions**, summed across files. This is not unique world geometry: overlapping exports duplicate some positions, and a slab still occupies one grid position.
- **2,208 metadata records** parsed; all fall inside their selection bounds.
- No unknown numeric IDs and no Unloaded cells found in the selected arrays under the registry snapshot used.
- **245 placed Code Block cells**. Of those, **193 have metadata records**, with **151 nonempty code payload occurrences**; the remaining metadata-bearing blocks are empty. Do not confuse cell count, metadata count and unique program count.
- **133 unique source texts / 200,213 characters** inventoried, including shared exported WorldBuilder code. All 133 pass static JavaScript parsing with Acorn 8.19.0. Parsing is not execution, dependency resolution or a gameplay certification.
- **647 non-code text records** inventoried; author/lock values are not reproduced in the public-facing report.
- **71 stored chest inventory JSON strings** parsed successfully, **13 nonempty**. Some contain builder stock rather than intended player rewards.
- Diagnostic isometric views for all 14 selections; four horizontal cutaway plans for every selection; opposite-side views for the major building references; an additional upper-only k11 view to expose architecture hidden by its terrain mass.

### Rendering and ID caveats
The analysis uses the original block IDs, resolved through a saved public registry snapshot. Counts use the original selected cells. Diagnostic images use approximate colors and full-cell silhouettes; they are **not exact in-game texture, transparency, slab/door model, lighting or HT1 appearance reproductions**. Shape/state distributions are read from resolved canonical names, not guessed from the diagnostic pictures. Native collision, routes, performance, API behavior and live script selection are not tested.

The registry is a third-party snapshot of the Bloxd bundle, not a pack baked into these exports. Code Block ID 1510, the repeated Dungeons files and recognizable material families provide consistency checks; this does not independently certify every historical entry against the original world's runtime.

## 2. File inventory

Dimensions below are **selection X × Y × Z**, including empty space, staging fragments and terrain—not the usable room footprint.

| File | Selection XYZ | Occupied grid positions | Slab/stair/fence positions | Side slabs | Metadata |
|---|---:|---:|---:|---:|---:|
| k1 also | 243 × 91 × 242 | 213,573 | 37,192 | 23,752 | 528 |
| tavern | 82 × 67 × 41 | 16,597 | 2,888 | 1,451 | 262 |
| bridge | 20 × 58 × 92 | 30,682 | 3,338 | 2,089 | 0 |
| statue | 13 × 32 × 14 | 817 | 360 | 300 | 0 |
| fountain | 17 × 25 × 16 | 813 | 299 | 158 | 0 |
| colour pallettes | 68 × 1 × 159 | 917 | 60 | 24 | 11 |
| mansion | 54 × 74 × 78 | 30,020 | 4,949 | 2,779 | 25 |
| d55 | 94 × 74 × 80 | 98,022 | 1,152 | 628 | 1 |
| dungeon defence | 208 × 57 × 159 | 133,350 | 13,814 | 4,657 | 111 |
| twee | 14 × 23 × 16 | 408 | 114 | 22 | 14 |
| k22 | 47 × 83 × 60 | 8,176 | 246 | 72 | 31 |
| k11 | 181 × 123 × 216 | 1,206,675 | 35,125 | 22,180 | 755 |
| spawn+enchant+crate | 87 × 57 × 80 | 36,228 | 1,640 | 1,153 | 203 |
| hallway | 100 × 34 × 52 | 26,506 | 1,660 | 710 | 267 |

### Relationships and duplication
**k1 also / k11:** not two unrelated castle designs and not byte-identical whole files. Translation search found an exact shared region of **2,213,568 cells**, containing **130,529 occupied positions**. All occupied IDs in that shared region match, with no extra occupied positions in either array there. The local coordinate relationship is `k1 also = k11 + [-59, -39, 13]`. This is a schematic-local comparison, not an installation origin.

The selections include different surrounding areas and different amounts of terrain. Do not paste both and double-count their common architecture.

**spawn+enchant+crate / hallway:** their SHA-256 hashes exactly match the earlier Dungeons exports. They are useful retained functional/layout references, but these uploads are not new revisions of those two files. The prior Dungeons audit still applies to them.

## 3. Individual build analysis

### k1 also — primary composition reference
A large castle/town ensemble: tall stone towers, multiple turquoise-looking roof masses in the diagnostic view, layered main roof ridges, a strong central silhouette, lower timber buildings, walls, small pavilions and planting. The castle establishes the landmark; the smaller buildings and paths establish human scale.

**What to learn:** foreground/midground/background hierarchy; varied roof heights; repeated structural vocabulary without identical building silhouettes; the way planting, low walls and path edges join architecture.

**What to reuse:** selected façade bays, tower/roof profiles, wall-cap and railing details, market/timber building modules. Do not import the entire 243 × 242 selection as the spawn merely because it is impressive.

**Cautions:** detached/staging fragments and builder notes are present. Labels include layout/work-in-progress instructions. The exported source contains builder recipes, lighting/item utilities, chat callback assignment, class/profile modification and animation experiments. Exported quality does not imply every room/system is publication-ready.

### tavern — strongest lived-in service-building reference
A long timber-and-stone building with a steep roof, prominent vertical features, projecting front/rear details and substantial room division visible in cutaways. Stored signs identify reception, rooms, library, parlour, kitchen and brewery: these are useful evidence of intended room functions, not proof of active coded services.

**What to learn:** make interiors feel occupied; divide public counter/service space from back rooms; use smaller roof projections, frame depth and signs integrated with the building.

**What to reuse:** an appropriately sized frontage/interior segment for supplies and selling; reception/ledger room treatment for guidance or storage. A tavern visual theme does not require adding alcohol mechanics.

**Cautions:** the selection includes detached tree/staging elements and exposed vertical framing. Inspect crop boundaries before treating every projection as a finished architectural feature. Four stored code blocks are builder/debug utilities, not a complete working tavern controller.

### bridge — structural depth and approach reference
A long stone bridge with large arch openings, substantial piers, repeating parapet details and layered material relief. Its height is largely structural, not shop space.

**What to learn:** an arch should have thickness, a springing/support logic and a parapet profile; not just a hole outlined on a flat wall. The file uses 2,089 side slabs—more significant here than a generic stair-roof treatment.

**What to reuse:** arch profiles, pier shoulders, parapet modules or a short entrance crossing. The complete 92-block bridge is optional and should not lengthen mandatory shopping routes.

**Cautions:** a diagnostic render does not establish native clearances, fall protection or path width. No metadata/scripts are embedded.

### statue — compact landmark/detail reference
A vertically articulated humanoid stone silhouette, built from a small number of material families and extensive slab shaping: 360 slab positions out of 817 occupied grid positions, including 300 side slabs.

**What to learn:** thin sectional shaping creates an identifiable figure without a large solid block mass.

**What to reuse:** its construction technique or an authorized prop if the identity fits Hollowreach. Character/lore identity should be selected deliberately rather than assumed interchangeable.

**Cautions:** the selection is 32 blocks high but occupied geometry reaches only local Y 28 exclusive. It is not automatically the right scale for a short-route hub. No scripts/metadata are embedded.

### fountain — purpose-built courtyard landmark
A layered basin and raised central composition, with 299 slab positions and 93 exact Water cells. Watermelon and Iron Watermelon material names are not counted as water.

**What to learn:** multiple concentric levels, basin rims and a recognizable centre make a landmark stronger than a generic square pool.

**What to reuse:** a single properly scaled landmark if its footprint leaves wide routes. Adapt on the native grid; do not shrink an entire schematic into unsupported fractional blocks.

**Cautions:** the upper structure is tall relative to its 17 × 16 selection footprint. Water behavior, interaction and collision need native testing; no fountain animation/controller is embedded.

### colour pallettes — actual material-kit source
A one-cell-high reference selection, with scattered swatches/arrangements rather than a building. It includes many material/variant samples and a few unrelated written notes.

**What to learn:** select coherent structural, infill, trim, roof, ground and accent families before composing a whole district.

**What to reuse:** named block combinations and small swatch groups. Preserve their distinct purposes; do not randomly scatter every material over a wall.

**Cautions:** the 68 × 159 rectangle is mostly empty. Approximate ID colors in this report are not a substitute for inspecting the original in-game material appearance. The selection contains chest/owner metadata that is irrelevant to the palette kit.

### mansion — best façade and silhouette-detail reference
A strongly modeled composition with a large rounded/domed roof, subordinate turrets/roof masses, pale masonry, timber framing, recessed bays and many small projections. Cutaways show a structured, non-rectangular plan and room/floor organisation.

**What to learn:** depth at several scales—whole wings, bay projections, frames, sill/cornice details. Different roof forms can share one coherent material language.

**What to reuse:** a façade bay, entrance, roof transition or a small service-building composition developed from those parts—not necessarily the whole mansion.

**Cautions:** the opposite-side view exposes open timber framing/rear sections. This may be work-in-progress or selection clipping. It must not be presented as a fully enclosed, turnkey finished building based on its polished front alone. Stored chest inventories and original locks must not accompany a decorative import.

### d55 — terrain and route-framing reference
A vertically layered terrain/canyon-like scene, with rock faces, vegetated shelves, crossings and a small roofed architectural element. Large black boundary/backdrop surfaces belong to this selection's presentation, not automatically to the playable terrain kit.

**What to learn:** paths can be framed by terrain; rock strata and vegetation should follow landform rather than being pasted around a flat rectangle.

**What to reuse:** restrained edge treatment, ledges, ground transitions and small scenery sections around the spawn boundary.

**Cautions:** this is not a ready spawn circulation plan. Do not make players navigate its height changes to access routine services. No code is embedded; the single text record is scenery text, not a controller.

### dungeon defence — district and service-cluster reference
A broad walled town/arena-like layout with many distinct structures and a shared circulation network. Signs identify a market, blacksmith, tavern/bar, storehouse, hotel and other buildings. Different service identities are architecturally legible rather than just different floating labels on the same box.

**What to learn:** give buildings different massing while maintaining a common street language; coordinate courtyards, walls, paths and service approaches.

**What to reuse:** selected shopfront/interior kits and the principle of connected service clusters. Keep the Hollowreach hub smaller and quicker to navigate than the complete 208 × 159 layout.

**Cautions:** 28 metadata-bearing code blocks, 23 nonempty, include purchases, equipment/class helpers, slots/betting logic and hard-coded chest tests. Do not treat these as part of a safe decorative prefab or import their game mechanics into Hollowreach.

### twee — hand-built vegetation reference
A small stylised tree/organic prop, using mixed materials and 114 slab positions among 408 occupied positions. Its silhouette is noticeably more authored than a trunk with three identical leaf cubes.

**What to learn:** vary branch/canopy shape, use selected accents and make foliage follow a specific silhouette.

**What to reuse:** a few carefully placed vegetation modules to soften junctions—not a dense garden that obscures shops.

**Cautions:** some names are decorative material choices rather than botanical blocks. The full-cell diagnostic image exaggerates thin shapes. No active script was found.

### k22 — terrain-integrated focal composition
A compact water-surrounded landform with strong warm rock masses, greenery and a tall narrow tower/spire. Stored signage includes a World's End label. The architecture and landform are composed together.

**What to learn:** one focal silhouette can emerge from terrain; warm/cool contrast and asymmetry help orientation.

**What to reuse:** material transitions, a cliff/landmark edge or a small silhouette idea. A full tower/island is not required for spawn functionality.

**Cautions:** the 83-high selection includes more empty space than the occupied structure. Water, edge safety and any original player locks require deliberate conversion; no complete game controller is present.

### k11 — broader context, not an independent second castle
An expanded/cropped castle-town context with major terrain mass. The selected cells include **897,932 Stone positions** alone; this explains much of its 1,206,675 occupied-position total. The upper-only render separates architectural density from the lower terrain bulk.

**What to learn:** how the castle, lower timber town, walls, vegetation and routes form a connected district. Its best architectural vocabulary should be compared with k1 also, not counted twice.

**What to reuse:** a chosen region with its relevant terrain/context, after identifying the common section and stripping builder content.

**Cautions:** seven stored code payloads include the K030 inventory-clearing utility. Numerous signs and chest contents are builder/workshop material, not intended player-facing content. Do not import the entire foundation mass into a constrained spawn build without a cell/write budget.

### spawn+enchant+crate — retained Dungeons functional-layout comparator
A terraced/landscaped service area with distinct structures and embedded shop/economy source. It is byte-identical to the earlier supplied file.

**What to learn:** distribution of actual service locations and clear interaction points. Retain the earlier Dungeons audit's warning that several stored scripts are alternative/debug versions and are not all meant to be loaded together.

**What to reuse:** service-placement ideas after checking their actual distance and visibility; not an unreviewed gameplay router.

**Cautions:** 60 metadata-bearing code blocks, 48 nonempty. The exported World Code is WorldBuilder undo/redo, not proof that the Dungeons production controller is included. Its economy/controller findings remain in the prior Dungeons audit.

### hallway — retained Dungeons room/circulation comparator
A long enclosed repeated-bay structure, with an attached open/landscaped section. Cutaways and repeated material bays make it useful for thresholds and corridor-to-room transitions. It is byte-identical to the earlier supplied file.

**What to learn:** framing and continuity between rooms; repeated bays need variation/wayfinding when used at length.

**What to reuse:** a doorway, wall/corridor bay or service threshold. Do not bring a 100-block mandatory corridor into the spawn.

**Cautions:** 83 metadata-bearing code blocks, 58 nonempty, and the same exported WorldBuilder code as the other Dungeons file. Hard-coded game coordinates are not schematic-local placement instructions.

## 4. What the shape data actually says
Across all exports there are **102,837 slab/stair/fence positions**, including **59,975 side slabs**, **19,703 top slabs**, plus **6,911 trapdoor positions** counted separately. These totals include overlapping exports and are not a proposed spawn budget.

The important correction is **not simply 'add more stairs'**. Most individual references use no Stair-named blocks at all. Their detailed appearance often comes from sideways/top slabs, narrow material layers and door/trapdoor states. My V8 relied too heavily on repeated stepped roof strips and generic cuboids, while missing this richer structural vocabulary.

Useful examples:
- Statue: about 44% of occupied positions are slabs.
- Fountain: about 37% are slabs.
- Mansion: 2,779 side slabs and 260 trapdoor positions.
- Tavern: 1,451 side slabs, 861 top slabs and 315 trapdoor positions.
- Bridge: 2,089 side slabs and 727 top slabs.

A percentage target alone is not a quality target. The placements must define the silhouette, support, frames, bays and furniture rather than inflate a decorative-piece counter.

## 5. Static code findings — architecture must be separated from scripts
All findings below describe **stored source**, not a certification of the live Knightfall game. No payload was run. K### IDs follow STATIC_SCAN.json/SOURCE_CATALOG order; full original locations/byte anchors are retained.

### No complete Knightfall World Code in the 12 newly seen exports
The twelve new selections have a null world-source branch in the parsed export data. They do contain some standalone code-block payloads. The two repeated Dungeons selections contain the same 30,525-character WorldBuilder undo/redo payload. **This batch does not establish a self-contained Knightfall gameplay installation.** Do not label a static building as a working RPG/NPC/economy system merely because it looks complete.

### Stored utilities that must not enter a player spawn by accident
- **K000/K002/K011**: bulk crafting-recipe editors, producing large builder stacks. Relevant as construction tools, not player economy.
- **K003**: gives invisible-light items. These are not a portable lighting controller.
- **K005**: a zero-Dirt-cost recipe catalogue with builder/internal/state-variant items and one-pass recipe registration. It is deliberately a construction utility. The snippet itself does not include an owner-DB-ID gate. It must not be copied as a public shop.
- **K004**: writes player DB field `class = Cleric` and calls external `refreshUI`. Do not import a foreign class/profile namespace into Hollowreach.
- **K001**: assigns an onPlayerChat nickname-mute callback. It would conflict with a different chat router if installed as shared code; unrelated social settings should not be carried across.
- **K006–K010**: animation/mesh-attachment experiments. They are references, not a complete native NPC lifecycle.
- **K012/K013**: short builder/debug expressions using external context. Syntax-valid does not mean standalone.
- **K030**: directly calls `api.clearInventory(myId)`, then cosmetic sounds/particles/item-drop effects. No confirmation or recovery flow appears in this snippet. This is an intentional destructive utility, not a decorative interaction.

### Foreign economy snippets are not the approved crate system
- **K015** bets the entire held Gold Coin stack, clears that slot immediately, and registers a result in external `slots/activeSlots/sloticons` runtime state. The snippet contains no durable account receipt/refund recovery. It is not the approved owned-crate + matching-key transaction.
- **K014/K023/K024 and equipment purchase variants** grant items and remove physical currency in separate API calls. The snippets do not provide the V7 account-ledger transaction/receipt mechanism. Partial failure/full-inventory cases need separate testing; they are not claimed as proven live exploits.
- **K017/K020/K021/K026/K027** depend on external class/material/durability helpers or tables. Those helpers are not supplied as a complete selected runtime here.
- **K025/K028/K029** read/write hard-coded chest position `[-2,34,6]`. Relocating the decorative schematic does not relocate a coordinate literal inside a script.

### Metadata sanitation
Stored metadata includes ownership/placer IDs, chest lock data, inventories, builder notes and credits. **Do not transfer old chest contents, lock values, runtime state or builder clickpads along with decorative geometry.** Keep needed attribution/credits when directly reusing an authored asset; remove irrelevant private/admin metadata from a new functional prefab.

Raw metadata is retained locally for traceability but omitted from the shareable audit ZIP by default because it contains private owner/lock values. The main reports do not publish those values.

## 6. Implications for Hollowreach — recommendations, not a new build

### Reuse priority
1. **Tavern:** lived-in service interior/frontage modules.
2. **Mansion:** bay depth, structural framing, entrances and varied roof transitions; verify exposed/cropped sections.
3. **Bridge:** proper arch/pier/parapet construction vocabulary.
4. **Colour palettes:** material roles and controlled combinations.
5. **Fountain/statue/twee:** selected small landmarks and organic props, with lore/scale checked first.
6. **k1 also/k11:** composition and district connection; choose one context and avoid duplicate import.
7. **Dungeon defence:** service-building identities and street organisation, not its large footprint/gameplay.
8. **d55/k22:** terrain/edge framing, not mandatory traversal obstacles.
9. **Dungeons spawn/hallway:** functional-layout comparisons and prior code audit, not a replacement runtime.

### What should change from V8
- Stop treating the project as five similar roofed boxes around a flat tiled square.
- Use one or two truly developed service-building types and derive variants from a coherent kit.
- Introduce meaningful façade recesses, local projections, varied roof forms and layered structural edges.
- Replace uniform paving/three-cube trees with deliberate ground transitions and authored organic modules.
- Furnish rooms with a service purpose: stock, work, reception, private storage. Avoid expensive inaccessible rooms added only to fill mass.
- Keep routine services near arrival; do not copy the full castle/town/bridge scale to prove quality.
- Treat the former 84 × 76 as a planning budget, not a reason to squash an entire detailed reference or shrink native blocks off-grid.
- Keep approved Hollowreach progression/economy/controller logic separate. Relabel four crate tiers without altering saved item identity or acquisition tuning accidentally.

### Required next gate before construction
Choose the exact reference modules/palette, inspect their relevant native variants and cut boundaries, then produce a revised plan using measured service rooms/approaches. A future import needs a clean geometry-only prefab pass, explicit native variant support, new anchors/proximity/recovery hashes, and a separate empty private test site. No automatic migration/overwrite of an existing V7 build is authorized by this analysis.

## 7. Limits and reproducibility
This is a complete **first-pass static coverage of every supplied file**, with manual architectural review of overview/cutaway views and focused source review. It is not a claim of a line-by-line semantic proof of every duplicate payload, or a native eye-level inspection of every block face/interior/route.

The decoder verifies v5 headers, chunk RLE totals, selected extraction, metadata JSON and the recognised null/non-null world-source branches. Original opaque tail bytes are preserved and recorded; their full application semantics are not independently asserted. Original input files, active gameplay, V7 and V8 remain unchanged.

Scripts: analyse.py, render.py, check_metadata.py, scan_sources.cjs. Libraries: Python/NumPy/Pillow; Acorn 8.19.0 for parsing only. Registry reference: https://github.com/imu31465/Bloxd-Entries-Data (saved names snapshot). No registry-building script or uploaded game script was executed.
