# Every little thing — audit of build 43

Mechanical pass over the AST plus a measured runtime probe, and a hand-read of the paths the
numbers pointed at. 416 functions, 16,932 lines, 439 touched state fields.

---

## The numbers

| | |
|---|---|
| file | 622,698 B · 16,932 lines |
| functions | 416 (avg 26.9 lines) |
| biggest | `extraTick` 293L · `moonSceneLeanRaw` 280L · `finaleStart` 251L · `finaleTick` 189L · `bsTick` 180L |
| top-level vars | 230 |
| identical function bodies | **0** |
| per tick, measured | **20.9 api calls · 0.158 ms** (node; Bloxd's QuickJS is slower) |
| `api.getPosition` per tick | **11.8** |
| try/catch blocks | 91 (12 of them empty) |
| magic numbers | 1,562 |
| `var` vs `let`/`const` | 1,718 vs 43 |
| lines over 160 chars | 95 |

---

## What is actually wrong

### 1. Damage has no visual feedback — the reader was in a shadowed function

`p.hudHurtUntil` is assigned whenever the player takes a hit:

```
8031:  p.hudHurtUntil = SH.tick + 6;
```

That is the **only** reference in the file. Nothing reads it. The code that checked
`p.hudHurtUntil > SH.tick` lived in the earlier of the two `glHud` declarations — the one that was
shadowed by the later copy and has never run. Build 42 deleted that dead copy, which is when the
orphan became visible.

**Fixed in build 44:** the live `glHud` reads it, and the masks and the `MASKS` label flash red for six
ticks on damage.

### 2. `api.getPosition` is called ~12 times per tick

Measured over 200 steady-state ticks in a live room with two enemies:

```
getPosition 11.8/t · getVelocity 3.0/t · setPosition 2.3/t · isBlockInLoadedChunk 1.0/t
getBlockCoordinatesPlayerStandingOn 1.0/t · getClientOption 0.6/t · now 0.6/t · getPlayerDbId 0.6/t
```

Eleven to twelve position reads per tick for one player. Every subsystem that needs to know where the
player is asks again. A single cached position per tick, refreshed at the top of the tick, would remove
about ten of those twenty-one calls — roughly **half the per-tick API traffic**. Not done here because
it touches every movement and hit path at once, and this pass was about correctness.

### 3. 39 state fields are written and never read

```
h, rot, d, callout, big, lastGround, healthMirror, mouse, bridgeBroken, bridgeBreak,
maskLoss, respawnPending, hitUntil, damageChip, deathBurst, dashGhostPending, sleepProgress,
reveal, rise, title04, titleUntil04, poseDirty04, altLast07, … (39 total)
```

These are the residue of features that were planned, half-wired, or whose only reader was in the dead
`glHud`. `maskLoss`, `respawnPending` and `healthMirror` in particular look like they once drove a
damage/respawn presentation that no longer exists. They cost nothing at runtime but they make the state
object lie about what the game tracks.

### 4. Randomness in the combat path

```
4605:  if (combat && p.run.defeated[3] && Math.random() < 0.1) {   // 10% passive evasion
2205:  … 12 + Math.floor(Math.random() * 12) …                    // enemy timing
```

Line 4605 sits behind `defeated[3]`, which cannot be true in a Chapter-I-only build, so it is dead
today — but if skills ever return it makes combat non-reproducible. The harness can verify voxel and
state hashes precisely *because* the world is deterministic; this is the one place that would break
that.

### 5. 12 silently swallowed exceptions

```
383, 5628, 6570, 12066, 14288, 14352, …
```

Six of them are `catch (e) {}` with no comment, no counter, no fallback. In a 600 KB file where a
failed call usually means "the engine rejected this", silence is the wrong default. Not a crash risk;
a diagnosis risk.

### 6. Size and shape

`extraTick` (293 lines), `finaleStart` (251), `finaleTick` (189), `bsTick` (180) are all Chapter II+
room builders. They survive because something still references them — terser's global diff does not
prove them dead, and my sweep only deletes what it can prove. If Chapter II is ever cut for good, that
is roughly 900 lines.

---

## What is healthy

- **Zero duplicate function bodies.** Every "duplicate" this pass found was a duplicate *declaration*,
  not copy-paste — 18 of those, now gone.
- **Deterministic.** `equiv` reproduces the world byte for byte: voxHash `1w4ili8`, stateHash
  `1tekr7s`, 2,135 build ticks, 68,072 voxels — identical across 39, 40, 41, 42, 43, 44.
- **Zero `console.log` in production paths.**
- **19 host-callable entry points**, all retained through minification — checked on every build since 39.
- **The 8 rooms all enter cleanly** and the opening scene resolves by id rather than by table position.

---

## Ranked to-dos

1. **Cache position per tick** — halves API traffic, touches every path, needs care. *(performance)*
2. **Prune the 39 write-only fields** — makes the state object honest. *(maintainability)*
3. **Cut the Chapter II+ builders** if that content is dead for good — ~900 lines. *(size)*
4. **Replace the `Math.random` in `glAttack`'s evasion with a tick-derived value** before skills return.
   *(determinism)*
5. **Give the fourteen `RightInfoText` writers one owner.** *(structure — the biggest remaining
   source of HUD surprises)*
