# `gameCamera` — recorded, not implemented (2026-11-06)

Source: <https://bloxd.io/docs/client-options#gameCamera>

**Status:** recorded only. Decision on 2026-11-06 was *not now* — this file exists so the
capability, the do/don't list and the guardrails are not lost. Nothing in the built
world-code files references `gameCamera` yet.

## The API

Client option `gameCamera`, type `CameraSettings`, **default `{ mode: "default" }`** (an
object, not `null`).

| Mode | Behaviour |
|---|---|
| `default` | the player's own first/third-person camera |
| `fixed` | stands at `position`, looking at `lookAt` (a position or an entity id; the player if omitted) or along `lookDirection` |
| `follow` | moves with `target` (the player if omitted) `offset` blocks away; `offsetSpace:"target"` rotates the offset with the target, +z ahead of it; `avoidTerrain:true` pulls the camera in instead of cutting through terrain |
| `path` | flies through `keyframes` (`timeMs`, `position`, optional `lookAt`, `lookDirection`, `fov`, `easing`); holds the last keyframe, or `loop:true` |
| `frame` | keeps up to 64 `targets` in view, `viewElevation` degrees down (45 if omitted) towards `viewHeading` (0 = +z), with `padding`, between `closestDistance` and `furthestDistance` |

Every mode also accepts:

- `blendInMs` — glide from the current view (0 = cut straight to it)
- `transition: { colour, outMs, holdMs, inMs }` — fade through `colour` (`"#rrggbb"`, black if
  omitted); each leg 200–5000 ms, hold up to 5000 ms; it covers the world **and** the HUD,
  including chat history and the touch chat button, but **not** menus, the chat being typed in,
  dialogue, the respawn/sleeping screens, QTEs, UI requests, touch controls or the settings button
- `letterbox: true` — cinematic bars; a `frame` camera fits its targets between them
- `hideHud: true` — hides the HUD from the cut; nametags, dialogue, the chat while typing, the
  respawn/sleeping screens, QTEs, UI requests, touch controls, menus and the settings button stay
- `fov` (degrees), `playerLook: { maxYaw, maxPitch }` — omit an axis to lock it
- `playerFacing: "movement"` (default) | `"camera"` | `"cursor"` — `"cursor"` faces what is under
  the mouse or last tap, which is what they mine, build, hit and shoot at

Documented gotchas:

- **Setting the camera the player already has does nothing.** To replay a path from the start,
  set another camera first (in the same tick is fine).
- **Keep cameras and their targets inside the player's view distance** — they only see the world
  and entities loaded near them.
- Walking is always relative to the camera, whatever `playerFacing` is.
- A fade turns around at most once every 333 ms, to spare players flashing.

## Do not use it for these (approved decisions say no)

- **Top-down aiming** (`follow` + `playerFacing:"cursor"`). Hollowreach is a side-scroller:
  Needle is a click in front of you, dash is K, Bind is Z, Silk is Z-hold. Overhead cameras were
  already rejected in favour of the character POV at Y 1.2, and handing facing to the cursor
  would rewrite every approved combat rule.
- **Spectating other players.** The three worlds are single-player owner-practice builds — there
  is nobody to spectate. (Relevant only to a future shared lobby.)
- **Replacing the opening.** The 26-opening / 20-second / 85-mesh opening sequence is preserved
  as-is; it is not to be swapped for a camera fly-through.
- **Anything unskippable.** `hideHud` leaves touch controls and the settings button alive, so a
  cutscene must keep a Skip wired, consistent with the tutorial's Skip→spawn rule.

## Allowed uses, in priority order

1. **Map board — best fit, and it removes a live failure mode.**
   `p02_fMapOpen` currently *teleports* the player into a staging corridor at
   `SH.origin[2]+4.5`, checks three cells are `Air` (any change throws and drops to the text
   fallback "Map board unavailable; readable text map fallback: …"), forces
   `maxPlayerZoom 17 / playerZoom 12 / zoomOutDistance 12`, draws ~40 boxes, then teleports back.
   With `mode:"fixed"` the player never moves: point the camera at the board, then
   `{ mode:"default", blendInMs: … }` to return. That deletes the teleport, the Air check and the
   fallback branch, and no longer cancels velocity.
2. **Boss intro / arena framing.** `bossintro` already exists and waits for `gl_rest` to enter
   `fight`. A short `path` with `letterbox` + `hideHud` + a black `transition`, or `mode:"frame"`
   holding the boss and the player, adds a cinematic without touching geometry, meshes, damage or
   the approved boss rules.
3. **Death beat and story endings.** The death fade is presently a `cameraTint` ramp
   (`p.returnFadeEnd`). A `fixed`/`follow` blend reads better; the Seamer and Glasswright defeats
   and the chapter endings could each get a shot.

## Guardrails required before any of it ships

Learned the hard way with `customButtons`: an option the installed client does not know makes
`setClientOption` **throw**, and a throw inside the runtime is what dropped the live world into
recovery with "Encounter unavailable". So:

- Every `gameCamera` write goes through one guarded helper: try → on any throw, keep today's
  behaviour → never call it with `critical = true`.
- Snapshot/restore use `setClientOptionToDefault` when the saved value is missing. The default is
  the object `{ mode: "default" }`, not `null`, so the existing null-coercion path is not enough
  on its own.
- Restore loops stay per-option try/catch (the run restore already does this at
  `for (var k in p.opts) try { fRestoreOption(...) } catch { glWarn(...) }`).
- To replay a path, set `{mode:"default"}` in the same tick first.
- Keep every camera and target inside the player's view distance — rooms run to ~60 blocks wide.
- Cutscenes stay skippable.

Ship it through the same patch pipeline as the 2026-11-06 runtime fix
(`moonweaver_separate_v1/runtime_source_fixes.json`, `moonweaver_separate_v1/runtime_fix_block.js`,
`moonweaver_separate_v1/patch_runtime_fix.py`) so chapter I, chapter II and the tutorial all get
the same guarded helper from one place.

## What is in use today (interacts with any camera work)

`MOONWEAVER_CHAPTER_I_ONLY_WORLD_CODE.js` currently touches, via `glOption`:

| Option | Uses |
|---|---|
| `playerZoom` | 10 |
| `zoomOutDistance` | 7 |
| `maxPlayerZoom` | 3 |
| `cameraTint` | 12 |
| `cameraPositionOffset` | 8 |
| `forcedCameraDirection` | 5 |
| `gameCamera` | 0 |

## Verification caveat

`gameCamera` is a **client** option. The offline native adapter can only confirm that the option
was attempted and that a refusal is survivable — it cannot show what the camera does. Any of the
uses above need a check in the real world before they count as working.
