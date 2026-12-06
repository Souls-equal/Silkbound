# MOONWEAVER / HOLLOWREACH — master document

**Compiled 6 November 2026.** This is the single reference for the game, the plan, the lore, the ideals and the code.
Everything below is taken from the workspace or from decisions you made in this project; where I am inferring something
rather than quoting a decision, it is marked **INFERRED**.

**Attached:** `MOONWEAVER_APPROVED_PACKAGE/` (and `MOONWEAVER_APPROVED_PACKAGE.zip`) holds the code, the viewers, the
maps, the lore files and the ideal/design documents this document talks about. Contents are listed in Appendix A.

---

## 0. Read this first — status and what I still need

### Fixed in the chapter builds today (verified offline only)

| # | Problem you reported | Root cause found in the code | Status |
|---|---|---|---|
| 1 | W and S walk the player forward/backward | Both button tables bound the up/down needle attacks `gl_up` → `KeyW`, `gl_down` → `KeyS`. A custom-button binding does **not** stop Bloxd's own WASD movement, and nothing clamped Z | **Fixed** — up/down attacks now use ArrowUp / ArrowDown; no file contains a `KeyW`/`KeyS` binding |
| 2 | Drifting out of the 2.5D plane | No per-tick plane lock existed | **Fixed** — `nativeTickPlayer` snaps any Z drift > 0.35 back to the play plane (only in `roam`/`fight`, so the opening cinematic, ziplines, room transitions and map staging keep their own moves) |
| 3 | The sleeping animation came back | `p03_glRest` set `p.sleeping=true; p.sleepStart=FN.t;` after the *CHECKPOINT SET* menu opened, and `p03_fMenu` re-armed it from any title matching `CHECKPOINT SET\|PILGRIM.*BED\|BELLKEEPER.*BED\|SPINDLE BED`. The top-level wrapper that clears it is bypassed by internal calls | **Fixed** — every `p.sleeping=` assignment in the file is now `false`; resting still sets the checkpoint |
| 4 | Map board broke / doors broke | Journal write exceeding the lobby DB limit killed the tick; map staging had a single slot; card allocation threw | **Fixed earlier** — compact journal (729 B peak vs 1,395 B), refused writes logged once, five staging slots, card failures return `null`. Tests pass **offline**; you still report the map broken in-world |
| 5 | Twenty duplicate Pilgrims | Actor journal mismatch on room re-entry | **Fixed earlier** — one Pilgrim after three re-entries |
| 6 | Owner controls missing from the chapter files | The chapter build did not carry the owner layer | **Fixed** — `!game status`, `!owner`, and the bar `R · E · J · I · Q` are in |

### Still open — I need words, not screenshots (I cannot view images in this session)

1. **The door.** I measured it in-engine instead of guessing: the room's floor stops **1.8 blocks past the door**, the back
   parapet stops **0.8 blocks past it**, while the frame is **3.3 wide and 5.25 tall** (two 0.5-wide posts, a lintel at
   y+4.45, two blocks intruding into the opening at ±0.97, a threshold, and two finials on top). While a room is sealed the
   opening carries only **two thin bars at y1.3 and y2.2**, leaving gaps above and below. Refused mesh allocations are
   silently skipped (`if(id===null)continue;`), so a part that fails to allocate simply disappears — a half door with a hole.
   I rendered exactly what the code builds (`maps/DOOR_CURRENT.png`, four views) and three candidate fixes
   (`maps/DOOR_OPTIONS.png`): **A** solid panel while sealed · **B** lower simple arch + panel · **C** panel + stone backing wall.
   Pick one, or describe it.
2. **The map.** Type what happens when you press the map key (nothing at all / old text list / board opens but blank or
   misplaced / flashes open then closes). My offline runs open the board, so the live failure is something I cannot reproduce.
3. **The bed and the lore.** You said the bed is the rejected version and the lore is old, and that the correct ones are in
   "the build where chapter 1 and chapter 2 both were merged". I checked: **the bed definition and the lore text are
   byte-identical in all 19 world-code files in the workspace**, including every merged/full-game build. There is no other
   version to port. So I need you to describe the bed you want and paste the lore lines you want, or point me at a file
   outside this workspace.
4. **The released base file is missing here.** `HOLLOWREACH_FULL_GAME_V2_WORLD_CODE.js` (the file named in
   `HOLLOWREACH_FULL_GAME_V2_RELEASE.json`, 481,010 bytes, SHA-256 `73225beb2e69191f…`) is **not in the workspace** — only its
   five fix-lineage descendants are. If that exact file is the one you approved, please re-upload it.

### Verification honesty

Every fix above is verified in an **offline native adapter** (a Node harness that fakes the Bloxd API), never in a real
Bloxd world. Suites today: `test_runtime_fixes.cjs` **10/10**, `test_chapters.cjs` ch1 **9/9** and ch2 **10/10**,
tutorial **21/21** and **5/5**, viewers **7/7** with zero page errors. Native behaviour — mesh allocation, slab orientation,
fence tops, physics, NPC spawning, chunk streaming, DB persistence — is **unverified**. I have never claimed otherwise.

---

## 1. The game

**Hollowreach** (the world/setting) is a dark, hand-built 2.5D action-adventure made inside Bloxd. You play a caged
thread-carrier freed by the Witness, crossing a kingdom where a warning bell was turned into an order: glass carried the
command, silk bound workers to it, and the thing built to protect people became the thing that owns them. You are not
collecting a throne; you are opening routes so other people's skills can make a life beyond them.

The internal project names you will see in the files:

| Name | Meaning |
|---|---|
| **Hollowreach** | the game/setting; every world-code file is `HOLLOWREACH_*` |
| **Moonweaver** | the lobby/spawn presentation and the separate-world builds (`MOONWEAVER_*`) |
| **SilkFly** | the guide voice used in the tutorial and the opening |
| **revision25 / V2 / 33** | generations of the codebase: `revision25` (lore), `FULL_GAME_V2` (the combined build), `universal_33` (the hub/lobby build) |

**Pillars**

1. **2.5D play plane.** Movement is A/D on a fixed plane at the room's Z, camera parked at Y 1.2 with a clear foreground.
   Not top-down, not free 3D. (Fixed this session: the plane is now actually locked.)
2. **Original rooms, not substitutes.** The 30 authored rooms, their traversal links, side passages, native NPCs and the
   five bespoke bosses are preserved byte-for-byte; the rejected compact-corridor replacement is not used.
3. **Private, earned, permanent.** Rewards go privately into the account, no public ground loot, no trading. Permanent
   capacities, equipment and currency survive a failed attempt; a run's own progress does not.
4. **Dark, legible, furnished.** Gothic fixtures, lamps, moss, ash, glass. Rooms are furnished places, not boxes; no
   kiosks, no collage of unrelated builds.
5. **Native, not simulated.** Real mobs, real NPCs, real blocks, real chests. No fake matchmaking, no fake teams, no
   invented API.

---

## 2. The plan

**Worlds (separate private worlds, each with its own World Code file):**

| World | Contains | File |
|---|---|---|
| **Lobby / hub** | Dungeons2-derived Moonweaver lobby, arrival plaque, chapter entries | `HOLLOWREACH_UNIVERSAL_33_WORLD_CODE.js` (role: `hub`) |
| **Tutorial** | 3 rooms, 15 lessons, no bosses | `MOONWEAVER_TUTORIAL_ONLY_WORLD_CODE.js` |
| **Chapter I — The Hushed Marches** | opening + fall, ascent, rain, shelter, causeway, seamer rest, Brass Seamer, side reliquary | `MOONWEAVER_CHAPTER_I_ONLY_WORLD_CODE.js` |
| **Chapter II — The Glass and the Bell** | refuge, hanging moss, weaver's track, loom, Tether Widow, beyond, intake, embers, workshop, gallery, Glasswright, sides (spindle, cistern) | `MOONWEAVER_CHAPTER_II_ONLY_WORLD_CODE.js` |
| **Chapter III** | thread, shaft, bellworks, belfry, Bellbeast, threadless hall, Veilmother, open road, watcher's ledge | Data exists in every build; **not built as a standalone yet — deferred by your instruction** |
| **Everything in one world** | Both chapters + sanctuary + economy + services | `HOLLOWREACH_FULL_GAME_V2_*_WORLD_CODE.js` (the "merged" build) |

**Boss assignment:** boss 1 (Brass Seamer) → Chapter I; bosses 2 (Tether Widow) and 3 (Glasswright) → Chapter II;
bosses 4 (Bellbeast) and 5/7 (Veilmother) → Chapter III (skipped for now).

**Current focus:** make Chapter I playable end to end (door, map, bed, lore), then mirror every fix into Chapter II, the
tutorial and the merged build. Nothing in Chapter III, the hub rebuild or the economy rebalance should be started until
Chapter I is signed off.

**Entry pads:** Chapter I `[105, 4.7, -78]`, Chapter II `[105, 4.7, -378]` in the shared coordinate space.

---

## 3. Systems — the canonical numbers

These are the approved values. Do not drift from them without a new decision.

**Combat**

| Thing | Value |
|---|---|
| Needle | 20 damage |
| Masks (health) | 5 |
| Silk | 9 |
| Bind | 5 ticks, stationary, interruptible |
| Dash | K or right-click; one air dash per jump |
| Pogo | one rebound per contact; jump + Needle or jump + S readies it |
| Bull (charge) | once per 6, then cooldown 11 |
| Silkspear | 1 Silk, 12 s cooldown, 40 damage |
| Silk Snare (control only) | 1 Silk, 12 s cooldown, 2 s hold on ordinary enemies, ~0.5 s on bosses; no damage, no cuts |
| Thread Storm | replaced by Silk Snare |
| Grounded charge (post-Glasswright) | hold X ~2 s, free 60 damage, 20 s cooldown on a valid release only; cancelling costs no cooldown |
| Post-Glasswright avoidance | 10% of eligible hits |
| Selected skill | Z |
| Camera | Y 1.2 |

**Run structure:** two base lives plus extra-life artifact capacity; checkpoints at rests; final defeat ends the attempt
without deleting banked permanent assets; reconnect and code reload resume with locked difficulty, checkpoint and lives.

**Economy:** four crate tiers and four matching keys — **Tier 1 Crate / Tier 2 Crate / Tier 3 Crate / Tier 4 Crate** with
**Tier 1–4 Keys** (draft prices 50/15, 150/45, 450/130, 1200/350 coins per crate/key pair, pending balance). One owned
crate plus one matching key per opening. Earned currency only; private rewards; no trading. Legacy enchanter price is 25.
Room 08's double-health quirk stays.

**RNG:** a weighted random result, never guaranteed loot. A server-issued run/enemy ticket makes a kill's result stable
across retries. Death does not pay the same enemy twice within an attempt. Replaying a new attempt can earn new drops.
These are provisional starting rates, not approved final balance.

**Progression:** currency and capacity are permanent; a fresh run's own state resets. Forge (+2 masks, +3 Silk).
MaskSigil and SilkSpindle are **not approved**. Tether Shards are Chapter I, Veil Hearts Chapter II. The temporary cloak
shield is approved.

---

## 4. Controls

**Chapters:** J or left-click = Needle · K or right-click = Dash · L = Bind · Z = selected Silk skill · E = interact ·
Q = map/close · I = bag · C = cloak · **ArrowUp / ArrowDown = up / down strike** (were W/S — moved this session because
they also walked the player) · P = pause. J cycles dialogue and menu choices, E confirms, Q closes. **No hidden W/S menu
navigation.**

**Sanctuary and menus:** E interact/confirm, J cycle, Q close, I bag, R reserve a chapter (or E at the pad).

**Tutorial (its own displayed set):** F = Needle, B = Bind, plus the native keys shown on screen.

**Owner commands:** `!hr load` installs (owner only) · `!game status` · `!game enter/resume/leave/retry` · `!game skill` ·
`!game claim` · `!game help` · `!game shutdown` · `!game cleanup CONFIRM OWNED` · `!game abandon CONFIRM` ·
`!hr scan/build/pause/resume/npcs/lighting/face/fund` · `!owner` lists all of them.

---

## 5. Maps

### Chapter I — The Hushed Marches

| Room | Chapter | Width | Enemies | Hazards | Features | Boss |
|---|---|---:|---:|---:|---|---|
| **fall** · Where the Cage Fell | 1 | 64 | 2 | 0 | — | — |
| **ascent** · The Mossveil Ascent | 1 | 76 | 3 | 0 | shortcut | — |
| **rain** · The Rainwell | 1 | 78 | 3 | 0 | branch | — |
| **shelter** · Pilgrim’s Shelter | 1 | 48 | 0 | 0 | npc, rest | — |
| **causeway** · The Broken Causeway | 1 | 78 | 4 | 0 | — | — |
| **seamer_rest** · The Carrying Arch | 1 | 40 | 0 | 0 | inscription, rest | — |
| **seamer** · The Brass Seamer | 1 | 40 | 0 | 0 | — | Brass Seamer |
| **reliquary** · Raincatch Reliquary | 1 | 48 | 2 | 0 | discovery | — |
| **opening_scene** · The Fallen Cage · Court Viaduct | 1 | 40 | 0 | 0 | — | — |

Main route: opening → **fall** → **ascent** → **rain** → **shelter** → **causeway** → **seamer_rest** → **seamer** (boss 1).
Side room: **reliquary** (Raincatch Reliquary, discovery).

### Chapter II — The Glass and the Bell

| Room | Chapter | Width | Enemies | Hazards | Features | Boss |
|---|---|---:|---:|---:|---|---|
| **refuge** · The Bellkeeper’s Refuge | 2 | 54 | 0 | 0 | npc, rest | — |
| **hanging** · The Hanging Moss | 2 | 80 | 5 | 0 | — | — |
| **weaver** · The Weaver’s Track | 2 | 82 | 3 | 0 | branch, zip | — |
| **loom** · The Abandoned Loom | 2 | 46 | 0 | 0 | inscription, rest | — |
| **widow** · The Tether Widow | 2 | 40 | 0 | 0 | — | Tether Widow |
| **beyond** · Beyond the Moss | 2 | 62 | 0 | 0 | npc, rest | — |
| **spindle** · The Silent Spindle | 2 | 54 | 3 | 0 | discovery, rest, shortcut | — |
| **intake** · Cold Intake | 2 | 72 | 3 | 0 | — | — |
| **embers** · Ember Walk | 2 | 82 | 4 | 4 | branch | — |
| **workshop** · The Last Warm Workshop | 2 | 54 | 0 | 0 | npc, rest | — |
| **gallery** · The Glass Galleries | 2 | 80 | 4 | 0 | — | — |
| **glasswright** · The Glasswright | 2 | 40 | 0 | 0 | — | Glasswright |
| **cistern** · The Ash Cistern | 2 | 58 | 2 | 0 | discovery | — |

Main route: **refuge** → **hanging** → **weaver** → **loom** → **widow** (boss 2) → **beyond** → **intake** → **embers** →
**workshop** → **gallery** → **glasswright** (boss 3). Side rooms: **spindle** (shortcut + discovery + rest), **cistern** (discovery).

### Chapter III — deferred (data present in every build)

| Room | Chapter | Width | Enemies | Hazards | Features | Boss |
|---|---|---:|---:|---:|---|---|
| **thread** · The Unbroken Thread | 3 | 58 | 0 | 0 | dummy, inscription, rest | — |
| **shaft** · Counterweight Shaft | 3 | 86 | 5 | 0 | branch | — |
| **bellworks** · The Bellworks | 3 | 84 | 4 | 2 | — | — |
| **belfry** · Belfry Rest | 3 | 44 | 0 | 0 | npc, rest | — |
| **bellbeast** · The Bellbeast | 3 | 40 | 0 | 0 | — | Bellbeast |
| **threadless** · The Threadless Hall | 3 | 70 | 2 | 0 | inscription, rest | — |
| **veilmother** · Veilmother | 3 | 40 | 0 | 0 | — | Veilmother |
| **road** · The Open Road | 3 | 66 | 0 | 0 | rest | — |
| **watcher** · The Watcher’s Ledge | 3 | 52 | 0 | 0 | discovery, rest | — |

### Tutorial map — 3 rooms, 15 lessons

Room 1 movement and pogo · Room 2 Silk skills and Bind · Room 3 reading enemies. Doors between rooms need the previous
stage's lesson. Skip returns to spawn. No difficulty selection. Borrowed powers and practice state are cleared on exit;
the tutorial awards no save. Reference images: `maps/tutorial_map_overview.png`, `maps/tutorial_map_lessons.png`.

| # | Lesson | Title | SilkFly line (abridged) |
|---|---|---|---|
| 1 | `map` | Know the way back | Q opens your Map. J cycles entries, E reads one, Q closes it. |
| 2 | `needle` | A measured strike | Come near the brass practice post. J or left-click strikes with your Needle. |
| 3 | `dash` | Cross the open air | K or right-click dashes in the direction you face. A dash is not another jump. |
| 4 | `pogo` | One rebound, then land | Jump above the gold bell: jump + Needle, or jump + S. It rebounds on contact. |
| 5 | `exit` | The first doorway | That is movement, not a spell. Walk into the far doorway; it opens automatically. |
| 6 | `spear` | Silkspear | Press Z with Silkspear selected: 1 Silk, 40 damage, 12 s cooldown. |
| 7 | `cooldown` | Let the thread settle | Pressing Z again will not bypass the 12-second cooldown. |
| 8 | `snare` | Hold them in place | Silk Snare costs 1 Silk and controls without damage: 2 s, about 0.5 s on bosses. |
| 9 | `equip` | Prepare what you own | I opens the practice bag. Equip the Cloth armour, close with Q. It is cleared on exit. |
| 10 | `charge` | Gather, then release | Within four blocks, hold X for two seconds without moving, then release: 60 damage. |
| 11 | `exit` | Take the lesson into a fight | All borrowed powers stay inside this tutorial. The last room teaches enemy tells. |
| 12 | `mossling` | Meet one enemy first | Approach the Mossling. Read its space instead of mashing from across the room. |
| 13 | `tell` | Watch before you answer | The Springtail winds up; dash away when it signals. You do not need to defeat this one. |
| 14 | `bellbug` | A longer warning | The Bellbug winds up before its lunge. Dash clear, then answer during recovery. |
| 15 | `exit` | Return to the sanctuary | Take the final door back to spawn. This tutorial awards no save. |

### The map board

The in-world map is a drawn board, not a text list: one card per discovered room, the player marked ◆, rests marked ▪,
sealed doors marked in red, legend at `J / K · select · Q close`. `C` switches chapter. It opens by teleporting the player
to a staging slot beside the room and restoring their exact position on close. The standalone map line
(`HOLLOWREACH_MAP_ONLY_*`) is the atlas used before it was folded into the campaign; build 14 is "V12 with one decorative
mesh removed" (Chapter I 107 meshes, Chapter II 115) — see `maps/HOLLOWREACH_MAP_ONLY_14_README.md`.
**The map's `HOLLOWREACH_MAP_ONLY_14_WORLD_CODE.js` file itself is not in this workspace** — only its README and QA JSON.

---

## 6. Enemies and bosses

| Boss | Chapter | Room |
|---|---|---|
| **The Brass Seamer** | I | `seamer` |
| **The Tether Widow** | II | `widow` |
| **The Glasswright** | II | `glasswright` |
| **The Bellbeast** | III (deferred) | `bellbeast` |
| **Veilmother** | III (deferred) | `veilmother` |

Ordinary enemies appear per room as listed in the tables above (Mossling, Springtail, Bellbug are the three tutorial
teaching enemies). Individual mob drops are authorised; rates are RNG and explained as such.

---

## 7. Lore — full text

### 7.1 The deeper story (authoritative narrative document)

# Hollowreach — the deeper story

Revision25 develops the existing story rather than replacing its maps, cast or gameplay. Spoilers below.

## The story in plain language

**The kingdom turned a warning into an order.** The bell once warned people about failing roofs. The court made it dictate their lives. Glass carried the command; silk bound workers to it. Something built to protect people became a way to own them.

**You are freeing people, not collecting a throne.** The Witness opens your cage, but warns that breaking one lock is not the same as bringing its prisoners home. That distinction carries the campaign: your strength opens the route; other people's skills make a life beyond it possible.

**Sera is the Pilgrim's missing daughter.** The Pilgrim mistakes her last letter—“I have left a space for you”—for a farewell. Sera has actually kept a place for a homecoming in her weaving. Her service crossing is practical care, not a royal monument. Seeing both of them on the final road now resolves a relationship established earlier.

**Veyra is your future self, not a stranger wearing your moves.** She remembers opening the gates and seeing the kingdom collapse. She returns convinced that freedom caused the disaster. Her mistake is treating one remembered future as the only future, and calling imprisonment protection. Her familiar fighting kit now reinforces that identity rather than merely making her a harder copy.

**The final victory rejects her answer, not the need for responsibility.** Defeating Veyra does not repair every roof or undo every loss. You leave the crown behind and join the people beyond the door. They can choose, cooperate and rebuild without being commanded. The survivors are the ending's answer to Veyra—not a decorative reward after her fight.

## Each character has a different stake

- **The Witness:** starts the escape; insists it must become more than an individual victory.
- **The Pilgrim / Sera:** separation, a misunderstood letter and an eventual homecoming.
- **The Bellkeeper:** admits enabling the oppression. The ending promises accountable action, not instant absolution.
- **Iri:** protects names the court erased. Her sister is not among the final survivors; the story does not invent a miraculous reunion or falsely certify her fate.
- **Orr:** saves one family before speaking of saving a kingdom.
- **Nemi:** recognises Veyra through familiar footsteps, foreshadowing identity without an early exposition dump.
- **The apprentice:** shows that a craft used for control can be used for repair.

The guardians defend different failed ideas: the Seamer confuses maintaining a gate with keeping it shut; the Widow fears the weight of what her threads hold; the Glasswright cannot trust silence; Veilmother calls forced unity survival. Veyra carries that reasoning to its conclusion.

## Dialogue examples

**Pilgrim:** “The last one said: I have left a space for you. I thought she meant a grave.”

**Sera after the spindle opens:** “A way out that does not ask for a crown. I can leave the loom without leaving everyone behind.”

**Veyra:** “I remember being you, certain that an open door was the end of the story. I came back to stop us.”

**Final Bellkeeper:** “A warning should tell people what is wrong, not what they must become.”

## What is implemented

Nine revised NPC conversations, eight revised existing tablets/discoveries, six guardian introductions, five conditional postprogress responses, Veyra's defeat passage and four distinct survivor epilogues. All eight tablet/discovery texts are attached to already-readable interactions.

E advances dialogue/confirms; J only cycles choices; Q closes. Compact pages preserve the full text. Native-HUD-only Coins, Veyra's160HP/40-damage buff, existing rewards, terrain, routes and meshes are unchanged.

Local lore checks, eleven inherited suites, all six24 repair regressions and the4MiB rehearsal pass. The old room-text equality assertion is replaced by a stricter comparison that permits speech/inscription changes only. Native presentation and balance are not certified.

## Updated complete code

`HOLLOWREACH_CAMPAIGN_25_WORLD_CODE.js.xz` contains the full standalone world code, compressed losslessly for workspace headroom. Extract it with7-Zip/XZ, then install the resulting `.js` as a complete replacement—not a patch appended to24. Expanded size489,508 bytes, below512,000.

Before replacing active code: in OLD code save the exact origin and use Leave play / restore options. Recover retained terrain read-only at that exact origin; never guess or Build over it. Story remains session-only; native Coins retain their keys. Existing24 installation precautions still apply.

Build/reproducers: `revision25/`. QA: `HOLLOWREACH_CAMPAIGN_25_QA.json`. Previous source files and accepted assets remain intact. Four superseded generated UI artifacts were retained losslessly in `HISTORICAL_UI_ARTIFACTS_25.tar.xz`; restoration hashes are in `maintenance/ARCHIVE25.json`.


### 7.2 In-world inscriptions (verbatim from the build)

**THE CAGEFALL**
> The cage broke. Your thread did not. Walk with A / D, jump with Space, strike with J and dash with K or right click. Meet the Witness by the fallen frame.

**THE RAINMARK**
> Iri carved these names where rain could not erase them. Her sister crossed the glass road; Iri stayed to remember those who could not. The marks are not a key. They are a promise to return.

**THE LAST WEAVER**
> Sera kept weaving after the bell fell silent. Each empty loop is a place saved for someone who never came home. Release the spindle, and she will let the road breathe again.

**THE CISTERN KEEPER**
> Orr lowered the furnace water by hand until his shell split. He did not save a city. He saved one sleeping child. Below the soot, that small story is still legible.

**THE WATCHER WITHOUT A BELL**
> Nemi was told to ring when the lost returned. When the bell cracked, she learned their footsteps instead. She still knows the difference between a pilgrim and a procession.


Raw object as shipped:

```js
var F04_LORE={fall:['THE CAGEFALL','The cage broke. Your thread did not. Walk with A / D, jump with Space, strike with J and dash with K or right click. Meet the Witness by the fallen frame.'],reliquary:['THE RAINMARK','Iri carved these names where rain could not erase them. Her sister crossed the glass road; Iri stayed to remember those who could not. The marks are not a key. They are a promise to return.'],spindle:['THE LAST WEAVER','Sera kept weaving after the bell fell silent. Each empty loop is a place saved for someone who never came home. Release the spindle, and she will let the road breathe again.'],cistern:['THE CISTERN KEEPER','Orr lowered the furnace water by hand until his shell split. He did not save a city. He saved one sleeping child. Below the soot, that small story is still legible.'],watcher:['THE WATCHER WITHOUT A BELL','Nemi was told to ring when the lost returned. When the bell cracked, she learned their footsteps instead. She still knows the difference between a pilgrim and a procession.']};
for(var f04i=0;
f04i<F_ROOMS.length;
f04i++){var f04r=F_ROOMS[f04i];
if(F04_LORE[f04r.id])f04r.inscription=F04_LORE[f04r.id][1];
if(f04r.id==='beyond'){f04r.chapterEnd=false;
f04r.next='intake';
}if(f04r.id==='intake')f04r.prev='beyond';
if(f04r.secret&&!f04r.npc){var f04ob=f04r.objects.filter(function(o){return o.type==='discovery';
})[0];
if(f04ob){f04r.npc=f04ob.x-3;
f04r.objects.push({type:'npc',x:f04r.npc,y:fFloor(f04r.npc,f04r),label:'Listen'});
}}}
```

### 7.3 NPC speech by room (verbatim)

**belfry**
- “Three notes. Then a silence. It always bites after the silence.”
- “That was the last bell. There is something above us that has never needed one.”

**beyond**
- “Beyond this lift, the earth keeps its own fire.”
- “The way back is yours now. Remember it.”

**refuge**
- “I was waiting for the carrying bell. Yours is not its sound.”
- “There is a voice beyond the chapel. Do not answer it.”
- “You came back. Sit. There is no hurry now.”

**shelter**
- “A little shelter. That is all I can offer. The old crossing still has its keeper.”
- “You silenced the crossing. I heard the wind return.”
- “Even the threads have grown quiet. You can rest here.”

**workshop**
- “Stand clear of the furnace. I will not have another traveller burned at my door.”
- “The glass no longer sings. Whatever you broke, it was holding something back.”
- “Take a moment. A good blade is no use to a shaking hand.”


### 7.4 Other lore sources in the package

- `lore/HOLLOWREACH_LORE_25.md` — the deeper story (reproduced above)
- `lore/revision25/lore.js` — the revision-25 lore data as shipped in code
- `lore/SILKREND_COMPLETE_LORE.md` — the older Silksong-era lore document (historical; superseded by revision 25)

---

## 8. Ideals

### 8.1 Dark — tone

The kingdom turned a warning into an order. Nothing here is heroic conquest: you free people, you open routes, and the
victory is refusing the antagonist's answer rather than taking her throne. Every room, inscription and NPC line is written
to that register — small, concrete, human-scale mercy (a lowered water level that saved one sleeping child; a weaver who
kept empty loops for people who never came home) instead of prophecy and destiny. Lighting, moss, ash, soot and glass
carry it visually; no kiosks, no bright menu furniture, no comedy props.

### 8.2 Knightfall — the architectural benchmark

The Knightfall uploads (14 supplied files) set the standard for what "built well enough" means. This is the verdict,
quoted from `docs/knightfall-analysis.md`:

# Knightfall uploads — complete first-pass build and static-source analysis

**4 November 2026 · all 14 supplied files · analysis only**

## Verdict
These references establish a substantially higher architectural benchmark than the V8 Market Sanctuary preview. The difference is not simply size or the number of decorative blocks: it is the combination of strong silhouettes, multiple nested scales of detail, deeply modeled façades, sideways/top slabs, layered roofs, furnished room layouts, and terrain/planting that joins buildings into a place.

**V8 should not be described as matching this standard.** Its repeated rectangular building masses, identical roof language, thin side elevations and regular paving are still too schematic. I recommend developing a reusable, source-derived architectural kit before another full spawn attempt—not adding more generic trim to the existing five boxes.

No spawn was rebuilt, no native code installed, and no uploaded JavaScript executed during this analysis. Your ownership/use authorization is accepted; no additional permission check is needed.

## Crate decision recorded
Use **Tier 1 Crate / Tier 2 Crate / Tier 3 Crate / Tier 4 Crate**, with matching **Tier 1–4 Keys**. Do not display specific mob/boss categories as crate names. Acquisition sources/frequencies remain separate tuning, not the naming scheme.

Keep four buyable crates and keys; one owned crate plus one matching key per opening; earned currency; private rewards; no trading. No price/loot rebalance is implied by this rename. In a future revision, keep internal crate0–crate3/key0–key3 account IDs stable so the label change does not reset ownership. The existing V7/V8 deliverables have not been silently rewritten during this audit.



**What is being carried into Hollowreach from it:** strong silhouettes rather than repeated rectangular masses; multiple
nested scales of detail; deeply modelled façades; sideways and top slabs; layered roofs; furnished interiors; terrain and
planting that join buildings into a place. The reusable, source-derived architectural kit comes before any more generic
trim. V8's five boxes must not be described as matching this standard.

**Crate naming decision that came out of the same analysis** (`docs/TIER_CRATE_DIRECTION.md`):

# Accepted crate naming correction — 4 November 2026

User instruction: "just make tiers of crates, instead of specific mob crates."

Player-facing names: **Tier 1 Crate, Tier 2 Crate, Tier 3 Crate, Tier 4 Crate**.
Matching keys: **Tier 1 Key, Tier 2 Key, Tier 3 Key, Tier 4 Key**.

This replaces mob/boss category names as the UI/sign/item labels. Acquisition sources and drop frequencies are independent tuning, not crate names. Do not replace physical/account-owned crate acquisition with key-only stations.

Preserve four buyable crates and four buyable keys; earned currency only; no trading; one owned crate and one matching key consumed per opening; private saved rewards. Renaming does not authorize a price/loot rebalance or a save reset. Retain internal crate0–crate3/key0–key3 ownership identifiers during the later native port, or explicitly migrate them if ever changed.

Current draft values remain 50/15, 150/45, 450/130 and 1200/350 coins per crate/key pair respectively, pending balancing. No campaign or active mob drops are added by this decision.

Scope of the present turn: analyse all Knightfall uploads first. The accepted naming direction is recorded here; the protected V7/V8 code/viewer artifacts were not silently modified during the audit.


### 8.3 Dungeons — the supplied worlds, what we take and what we refuse

Your `dungeon 1`, `dungeon 2`, `dungeons 3`, `dungeon 4`, `dungeon defence` and `spawn dungeons 2` uploads are binary
version-5 schematic exports; the lobby we are repurposing is the Dungeons2 spawn. From the analysis:

#### dungeon defence — district and service-cluster reference
A broad walled town/arena-like layout with many distinct structures and a shared circulation network. Signs identify a market, blacksmith, tavern/bar, storehouse, hotel and other buildings. Different service identities are architecturally legible rather than just different floating labels on the same box.

**What to learn:** give buildings different massing while maintaining a common street language; coordinate courtyards, walls, paths and service approaches.

**What to reuse:** selected shopfront/interior kits and the principle of connected service clusters. Keep the Hollowreach hub smaller and quicker to navigate than the complete 208 × 159 layout.

**Cautions:** 28 metadata-bearing code blocks, 23 nonempty, include purchases, equipment/class helpers, slots/betting logic and hard-coded chest tests. Do not treat these as part of a safe decorative prefab or import their game mechanics into Hollowreach.
#### spawn+enchant+crate — retained Dungeons functional-layout comparator
A terraced/landscaped service area with distinct structures and embedded shop/economy source. It is byte-identical to the earlier supplied file.

**What to learn:** distribution of actual service locations and clear interaction points. Retain the earlier Dungeons audit's warning that several stored scripts are alternative/debug versions and are not all meant to be loaded together.

**What to reuse:** service-placement ideas after checking their actual distance and visibility; not an unreviewed gameplay router.

**Cautions:** 60 metadata-bearing code blocks, 48 nonempty. The exported World Code is WorldBuilder undo/redo, not proof that the Dungeons production controller is included. Its economy/controller findings remain in the prior Dungeons audit.
#### hallway — retained Dungeons room/circulation comparator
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

**Rules for using them:** take service-building identity, street organisation, functional layout and clear interaction
points. Do **not** take their stored scripts as a runtime (several are alternative/debug versions and the exported World
Code is WorldBuilder undo/redo), do not trust hard-coded game coordinates as schematic-local placement, do not reproduce
their large footprints as gameplay space, and do not present their Code Block inventory as proof of a production
controller. Eight exports are legal to use as references; you authorised use of the pack and its ownership is yours.

---

## 9. Files — what exists, what it is, where it goes

### 9.1 Builds you can paste into a world

| File | Bytes | SHA-256 (16) | What it is |
|---|---:|---|---|| `HOLLOWREACH_FULL_GAME_V2_HUD_HANDOFF_FIX_WORLD_CODE.js` | 500,267 | `91acb85fa210faf2` | Combined Chapter I + II + sanctuary + economy (newest in the V2 fix chain) |
| `HOLLOWREACH_FULL_GAME_V2_ACTOR_JOURNAL_FIX_WORLD_CODE.js` | 494,272 | `cbf36a3888e254b3` | Combined build + every runtime fix in this session (journal, map, owner controls, W/S, sleeping) |
| `HOLLOWREACH_FULL_GAME_V2_FAST_ENGINE_FIX_WORLD_CODE.js` | 488,709 | `7a83f1350a5f204c` | Combined build, faster engine variant |
| `HOLLOWREACH_FULL_GAME_V2_BLOCK_NAME_FIX_WORLD_CODE.js` | 496,317 | `6778af1d56e70097` | Combined build, block-name fix variant |
| `HOLLOWREACH_FULL_GAME_V2_BLOCK_AUDIT_WORLD_CODE.js` | 498,583 | `6769e2b1483134d4` | Combined build, block-audit variant |
| `MOONWEAVER_CHAPTER_I_ONLY_WORLD_CODE.js` | 421,095 | `1e883861bbe0cedf` | Chapter I standalone — the file under test |
| `MOONWEAVER_CHAPTER_II_ONLY_WORLD_CODE.js` | 422,845 | `ddb9cd8905576fd3` | Chapter II standalone |
| `MOONWEAVER_TUTORIAL_ONLY_WORLD_CODE.js` | 92,836 | `2aeaf0b46461225c` | Tutorial standalone |
| `HOLLOWREACH_UNIVERSAL_33_WORLD_CODE.js` | 509,556 | `f339966fd56e8336` | Hub / lobby build (role: hub) |
| `HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js` | 510,393 | `0f34dd5a938868c6` | Other campaign lineage (typed arrays; not our runtime) |

### 9.2 Builders, tests and evidence

| Path | Purpose |
|---|---|
| `moonweaver_separate_v1/build_chapters.cjs` | builds the chapter-only files from `HOLLOWREACH_CHAPTER_*_PARTITIONED_WORLD_CODE.js` and applies `runtime_source_fixes.json` |
| `moonweaver_separate_v1/runtime_source_fixes.json` | the twelve source-level fixes applied to every build (journal, map, owner controls, W/S, plane lock, sleeping) |
| `moonweaver_separate_v1/patch_runtime_fix.py` | applies the same fix set to a full-game file |
| `moonweaver_separate_v1/test_runtime_fixes.cjs` | 10 regression checks for this session's chapter-I symptoms |
| `moonweaver_separate_v1/test_chapters.cjs` | 9/10 structural checks per chapter |
| `moonweaver_separate_v1/harness.cjs` | the offline native adapter (fake Bloxd API with the same 128-read / 6-write / 128-cell budgets) |
| `moonweaver_separate_v1/render_door.py`, `render_door_options.py` | the ray-caster that produced the door images |
| `tutorial_native_mesh_fix/`, `tutorial_native_v1/`, `tutorial_native_runtime_fix/` | tutorial builders and suites |
| `moonweaver_lobby/` | lobby work, Playwright, texture inspection |
| `silksong-bloxd/` | the older source tree, final lore, tutorial map images |

Build commands:

```
node moonweaver_separate_v1/build_chapters.cjs
python moonweaver_separate_v1/patch_runtime_fix.py HOLLOWREACH_FULL_GAME_V2_FAST_ENGINE_FIX_WORLD_CODE.js HOLLOWREACH_FULL_GAME_V2_ACTOR_JOURNAL_FIX_WORLD_CODE.js
node moonweaver_separate_v1/test_runtime_fixes.cjs
node moonweaver_separate_v1/test_chapters.cjs 1
node moonweaver_separate_v1/test_chapters.cjs 2
```

### 9.3 Documents

`MOONWEAVER_CH1_LIVE_FIXES.md` (fix log), `MOONWEAVER_SEPARATE_WORLDS_START.md` (how to install the separate worlds),
`MOONWEAVER_LOBBY_AUDIT.md` (lobby findings), `MOONWEAVER_GAMECAMERA_NOTES.md` (the `gameCamera` client option, recorded
but deliberately not implemented), `HOLLOWREACH_FULL_GAME_V2_START.md` (install and control reference for the merged
build), `HOLLOWREACH_ALL_CHAPTERS_DETAILED_DESIGN.md`, `HOLLOWREACH_FOUR_CHAPTER_MASTERPLAN.md`,
`HOLLOWREACH_APPROVED_ABILITY_RULES.md`. Copies of all of these are in `docs/`.

---

## 10. Standing constraints (the rules I must not break)

These are your explicit standing instructions, kept here so a fresh session cannot lose them.

- **Preserve** rooms, traversal, encounters, dialogue and transitions. No compact substitute corridors.
- **Exclude** the lobby, Chapter III and the unbuilt hub/economy from the chapter work.
- **W and S must not move the player**, and no hidden W/S menu navigation. J cycles, E confirms, Q closes.
- **Never re-ship superseded content** — the sleeping animation, the rejected bed and old lore text are the standing example.
- **No new percentages, prices or drop rates** without approval.
- **One custom game; no fake matchmaking, teams or duo.** Permanent gear, capacity and currency supersede fresh-run resets.
- **No private/admin/destructive metadata.** Owner prebuild and loading are accepted; no native/mock/render/latency guarantees.
- **Native NPCs only**, no sword portraits, no box disguises. Furnished, legal blocks, coherent moderate builds.
- **Bind left, Silk right, right-click dash, live UI.** Character POV, camera Y 1.2, clear foreground; overhead views rejected.
- **Preserve** the approved 20 s / 85-mesh opening, the 29 repairs, Chapter I's 15–16 dialogue pages, the `C` chapter switch,
  local numbers, full names, the legend, the shading and the gold selection. V12 geometry is locked.
- **Individual mob drops are authorised**; explain RNG rather than hiding it.
- **Distinguish browser/viewer checks from native testing** and never claim native verification that was not performed.
- **Deletion discipline:** before deleting anything, grep the test and loader scripts for the filename — deleting
  `HOLLOWREACH_TUTORIAL_NATIVE_WORLD_CODE.js` and `..._RUNTIME_FIX_...js` during the cleanup broke two suites, and
  `spawn_test_loader_v7/test_loader.cjs` can no longer run at all.
- **Backslash escaping in `build_chapters.cjs`:** text appended inside a template literal needs `\\n` and `\\s`; verify by
  comparing builder bytes with output bytes, not by eye.

---

## 11. Known traps in this codebase (so they are not re-discovered)

- `p02_fDoorBuild`'s frame is dead code — `p03_fDoorBuild` deletes those boxes and rebuilds the eight-part doorway.
  Edits aimed at the door must target `p03_fDoorBuild`.
- `p03_fDoorBuild` silently skips refused mesh allocations, so a part that fails to allocate just vanishes.
- `p03_glButtons` and the legacy `p02_glButtons` JSON are two separate key tables; both must be changed together.
- The top-level `fMenu` wrapper that clears `p.sleeping` is bypassed by every internal call inside the campaign factory.
- `p03_fDoorBuild`, `p03_glTargets` and friends live **inside** `fullMakeCampaign()`, so top-level overrides cannot see
  them — use source-level replacements.
- `setClientOption(id, k, null)` throws for `customButtons` and `cameraTint`; coerce null to `setClientOptionToDefault`
  and swallow errors. `gameCamera` defaults to the object `{mode:"default"}`, not null.
- The actor journal can exceed the lobby DB limit and a throw from it kills the tick; it must stay compact and log once.
- Anchor-based Y mapping (`shift=[low0,-(anchor+1),low2]`) is wrong — use `grid = play − low` on all three axes.

---

## Appendix A — what is in the attached package

Everything below is copied into `MOONWEAVER_APPROVED_PACKAGE/` (also zipped as `MOONWEAVER_APPROVED_PACKAGE.zip`).
Files that already live at the workspace root are **not** duplicated here.

| Path in package | Bytes | What |
|---|---:|---|
| `code/HOLLOWREACH_FULL_GAME_V2_ACTOR_JOURNAL_FIX_WORLD_CODE.js` | 494,272 | Merged Chapter I + II + sanctuary + economy, with every runtime fix from this session |
| `code/HOLLOWREACH_FULL_GAME_V2_HUD_HANDOFF_FIX_WORLD_CODE.js` | 500,267 | Merged build, newest in the V2 fix chain (pre-session-fixes) |
| `code/HOLLOWREACH_TUTORIAL_NATIVE_RUNTIME_FIX_WORLD_CODE.js` | 332,155 | Tutorial native build with runtime fixes |
| `code/MOONWEAVER_CHAPTER_II_ONLY_WORLD_CODE.js` | 422,845 | Chapter II standalone |
| `code/MOONWEAVER_CHAPTER_I_ONLY_WORLD_CODE.js` | 421,095 | Chapter I standalone — the file under test in your world |
| `code/MOONWEAVER_TUTORIAL_ONLY_WORLD_CODE.js` | 92,836 | Tutorial standalone (3 rooms, 15 lessons) |
| `docs/HOLLOWREACH_ALL_CHAPTERS_DETAILED_DESIGN.md` | 26,143 | All-chapter design detail |
| `docs/HOLLOWREACH_APPROVED_ABILITY_RULES.md` | 6,050 | Approved ability numbers |
| `docs/HOLLOWREACH_FOUR_CHAPTER_MASTERPLAN.md` | 23,770 | Four-chapter masterplan |
| `docs/HOLLOWREACH_FULL_GAME_V2_START.md` | 9,628 | Install + control reference for the merged build |
| `docs/MOONWEAVER_CH1_LIVE_FIXES.md` | 9,584 | Chapter I fix log |
| `docs/MOONWEAVER_GAMECAMERA_NOTES.md` | 6,796 | gameCamera client option (recorded, not implemented) |
| `docs/MOONWEAVER_LOBBY_AUDIT.md` | 23,064 | Lobby audit findings |
| `docs/MOONWEAVER_SEPARATE_WORLDS_START.md` | 7,014 | How to install the separate worlds |
| `docs/TIER_CRATE_DIRECTION.md` | 1,274 |  |
| `docs/knightfall-analysis.md` | 26,439 |  |
| `lore/HOLLOWREACH_LORE_25.md` | 5,034 | The deeper story — authoritative lore document |
| `lore/SILKREND_COMPLETE_LORE.md` | 13,576 | Older Silksong-era lore (historical, superseded) |
| `lore/lore.js` | 8,176 | revision-25 lore data as shipped in code |
| `maps/DOOR_CURRENT.png` | 60,077 | What the door looks like today, ray-cast from the block data (4 views) |
| `maps/DOOR_OPTIONS.png` | 94,242 | Three candidate door fixes (A panel / B lower arch / C backing wall) |
| `maps/HOLLOWREACH_MAP_ONLY_12_README.md` | 1,154 | Map-board build 12 notes |
| `maps/HOLLOWREACH_MAP_ONLY_13_README.md` | 1,167 | Map-board build 13 notes |
| `maps/HOLLOWREACH_MAP_ONLY_14_QA.json` | 1,384 | Map-board QA results |
| `maps/HOLLOWREACH_MAP_ONLY_14_README.md` | 962 | Approved map-board build notes (V12 minus one decorative mesh) |
| `maps/MAP_NAMES04.json` | 1,847 | Map label atlas names |
| `maps/tutorial_map_lessons.png` | 243,851 | Tutorial map — lesson layout |
| `maps/tutorial_map_overview.png` | 166,608 | Tutorial map — overview |
| `viewers/MOONWEAVER_CHAPTER_II_ONLY_3D.html` | 325,677 | Chapter II 3D viewer |
| `viewers/MOONWEAVER_CHAPTER_I_ONLY_3D.html` | 292,569 | Chapter I 3D viewer (works offline in a browser) |
| `viewers/MOONWEAVER_TUTORIAL_ONLY_3D.html` | 730,529 | Tutorial 3D viewer |

---

## Appendix B — the offline test results behind this document

| Suite | Result |
|---|---|
| `test_runtime_fixes.cjs` | **10/10 PASS** (compact journal 729 B; refused writes don't break play; one Pilgrim after 3 re-entries; restart reads the journal; map opens from a neighbouring slot; refused cards degrade; no KeyW/KeyS binding; plane lock; no sleeping pose; owner controls) |
| `test_chapters.cjs 1` | **9/9 PASS** |
| `test_chapters.cjs 2` | **10/10 PASS** |
| tutorial `test_native.cjs` | **21/21 PASS** |
| tutorial `test_native_fixes.cjs` | **5/5 PASS** |
| tutorial runtime-fix build | **18/18 PASS** |
| 3D viewers (browser) | **7/7 checks, zero page errors** |
| full-game patch | 7 passes |

All four shipped JS files pass `node --check`, end with `null;`, and contain zero NUL bytes.
Sizes today: chapter I **421,095 B**, chapter II **422,845 B**,
tutorial **92,836 B**, merged build **494,272 B**.
