# The plan — one game, rooms as blocks, everybody at once
**6 November 2026 · from two engines side by side to eight runners in one world**

---

## 1. Where we actually stand

Three things exist and each one works on its own:

| asset | state | evidence |
|---|---|---|
| `HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js` — the game | 8 Chapter I rooms, opening scene, chapter end, single player | 19/19 rig checks, `node tools/hr_test.cjs` |
| `src/rooms/kernel.js` + `ch1.js` — the room model | 8 room modules, 8 private lanes, per-player state | 58/58 checks, `node tools/test_rooms.cjs` |
| `blocks/ch1/*.js` — the doorbells | 8 blocks, ~1.1 KB each, generated with positions | run as real blocks inside the kernel test |

Nothing is missing conceptually. What's missing is that **they don't share a world**: the campaign is one player in one copy of a room; the kernel is eight players in eight empty rooms with no terrain.

The whole plan is closing this gap without throwing the tested campaign away.

---

## 2. The good news, measured

**The staging grid already has lanes in it.** The campaign lays rooms out with

```js
fBase(slot) = [ origin.x + (slot % 8) * 112, origin.y, origin.z - floor(slot / 8) * 96 ]
```

and — this is the part that matters — **`fStage(slot, rid)` already takes the position and the room as two separate arguments.** The room data (width ≤ 80, depth ≤ 31) is independent of where it is written (cell 112 × 96). So a lane is just `slot = lane * 8 + room`, and 8 lanes × 8 rooms = **64 slots in the same 8-row grid the campaign already reserves space for**. Only `8` call sites mention `slot` at all.

That turns "support N players" from a rewrite of the terrain system into a change of bookkeeping.

**Measured costs that shape the design:**

| measurement | value | consequence |
|---|--:|---|
| build 8 rooms | 2,096 ticks | ≈ 262 ticks ≈ **13 s per room** at 20 tps |
| build all 8 lanes up front | ≈ 16,800 ticks ≈ **14 min** | rejected — no pre-building the world |
| retired room blobs still shipped | 78,204 raw → **~104 KB** of base64 | the headroom we need |
| campaign 35 file size | 515,593 B | currently over the 512,000 B ceiling the project has worked to |
| widest / deepest room | 80 × 31 blocks | lane pitch 112 × 96 — fits with slack |

---

## 3. The milestones

Each one ends with something the rig can prove. None of them is "and then it works".

### M0 · Free the space — strip the 24 retired rooms (½ session)
**Change:** rebuild the packed room table without the retired blobs — decode the 31 deflate streams, drop the 24 that Chapter I retired, recompress, reindex. `F_ROOMS` stays 32 slots wide so `fIndex` and saves never move; the blobs are simply absent.
**Frees ~104 KB** and drops the file to roughly 410 KB, well under the ceiling, with room for the multi-player code that comes next.
**Proof:** `hr_test` 19/19 still green, blob count 31 → 7, byte-identical decompressed geometry for the 8 live rooms (assert per-room SHA-256 before/after).
**Risk:** the one genuinely fiddly patch in the plan — `KeyS` style corruption. Mitigated by asserting every live room's *decompressed* bytes are unchanged, which is stricter than the current file-level check.

### M1 · Lane-aware staging (1 session)
**Change:** `fPrepare(rid)` → `fPrepare(rid, lane)`; `slot = lane * 8 + rid`; `FN.slots` becomes 64 entries; the five `fBase(...)` call sites take the lane; retired rooms skipped as today. **The build pass stages every lane, once** (see §6, decided 6 Nov).
**Proof:** stage C1R3 in lane 0 *and* lane 3, then read every block back: **identical terrain at both origins, 112 × 96 apart, no overlap with any other slot.** This is the first time the campaign will have built the same room twice in one world.

### M2 · Per-player runtime — the big one (3–4 sessions)
**Change:** the campaign's single-player globals become per-player:

| today | becomes |
|---|---|
| `GL.p` | `GL.players[pid]` + a tick loop over them |
| `FN.room` | `p.room` |
| `SH.origin` | `p.origin` (which lane, which room) |
| `GL_SOLIDS` | `p.solids` |
| `fRequest(rid,x,first)` | `fRequest(p, rid, x, first)` |

Roughly 200 call sites, mechanical but not blind: each one gets its player from a `withPlayer(p, fn)` wrapper so a missed global throws instead of silently leaking between players.
**Proof (the one that matters):** two players, two lanes, two different rooms, 2,000 ticks — assert their positions, HP, kills, door states and HUD payloads never appear in each other's events; then eight of them, and a **leak detector** that fails if any room-tick touches a player id it wasn't given.

### M3 · Doors, arrival and loading, per player (1–2 sessions)
**Change:** a door crossing **teleports that player into the already-built copy of the next room in their own lane** — no staging, no loading screen, because every lane was built up front. Arrival, `first`-time intro and the chapter door all become per-player.
**Proof:** A crosses a door and is in the next room on the following tick while B fights in another room uninterrupted; the two lanes never touch.

### M4 · Blocks bolt on (1 session)
**Change:** the generated blocks already drop a ticket; the kernel already drains tickets. Wire the campaign as the kernel's room runtime: `enter()` allocates a lane, `fPrepare(rid, lane)` builds it, the player is teleported in.
**Proof:** click `blocks/ch1/C1R3_rain.js` in the headless host → that player ends up in their own C1R3, other players unaffected. (The kernel half of this is already proven; M4 proves the campaign half.)

### M5 · Eight-player soak (1 session)
**Change:** the rig grows a multi-player driver: 8 players, random rooms, arrivals, deaths, door crossings, a disconnect and a rejoin, 10,000 ticks.
**Proof:** invariants — no overlapping boxes, no cross-player state, no orphaned lane, no dropped ticket, no `error` events, and every player's room content identical to its single-player run.

### M6 · One real Bloxd session
First time any of this meets a real world. Meshes, physics, camera, chunk loading across 8 lanes, the blocks themselves. Everything before this is logic.

---

## 4. What I am deliberately not doing

* **Not porting room content into the modules first.** The room modules are the clean future, but writing room logic for a runtime that can't stage terrain yet is busywork. M2/M3 first, content after — and the data is already exported (`research/ch1_rooms.json`).
* **Not pre-building 64 rooms.** 14 minutes of build at world start. Lanes get built on claim, one room at a time, behind a loading screen the campaign already has.
* **Not rewriting the campaign as a room engine.** It runs, it's tested, its content is real. It gets *instanced*, not replaced.
* **Not shipping Chapter II while this lands.** Retirement stays until one chapter is solid at eight players.

---

## 5. Sequence and effort

```
M0  strip retired rooms        ½ session   → 410 KB, 104 KB of headroom
M1  lane-aware staging         1 session   → the same room, twice, in one world
M2  per-player runtime         3–4         → two players, two rooms, no leaks   ← the wall
M3  per-player doors/loading   1–2         → A stages while B fights
M4  blocks → kernel → campaign 1           → clicking a block starts a run
M5  eight-player soak          1           → invariants hold at full load
M6  Bloxd live                                                  → actually seen
```

M2 is the wall. Everything before it is preparation; everything after it is finishing. If M2 goes badly the fallback is honest and cheap: **4 lanes instead of 8** — the kernel's capacity is a config value, and four concurrent runs still beats the one the game has today.

---

## 6. Decisions

**Decided 6 November — build once, then never wait.** The first build may take as long as it takes; what matters is that no player ever waits for it again. So:

* every lane is staged in a **single up-front build pass**, not lazily on claim;
* joining is a teleport, not a build — the 13 s per-room figure below is a *world-setup* cost, not a player cost;
* the build is already resumable and journaled (`/game resume`, six rectangles per tick, per-slot verification), so an interrupted pass continues where it stopped instead of restarting;
* the origin gets **frozen into the build** so the coordinates in `blocks/manifest.json` stay valid after a world is saved and reloaded.

Cost of that pass, measured: 8 lanes ≈ **16,800 ticks ≈ 14 min**, 4 lanes ≈ **7 min**, once per world instance. Block writes are persistent world state, so a saved world is built forever; only a brand-new lobby pays again.

## 7. Two decisions still open

1. **8 lanes or 4?** 8 is 64 staged rooms of headroom and 8× the per-tick work. 4 is safer on a public world and still "used simultaneously by other people". I'd ship 4 first, flip to 8 after the soak.
2. **Does the single-player path stay?** Keeping it costs complexity in M2 but means the current, tested, working game stays shippable the whole way through. I'd keep it until M5 is green.

---

## 8. First move

**M0 + M1 in one pass**, because they touch the same code and share the same proof: a 410 KB file that builds `C1R3` in lane 0 and lane 3, byte-identical both times, all 19 existing checks still green, and a new check that says *"the same room exists twice in one world and they don't touch."*

That is a day's work and it is the point where the plan stops being a plan.
