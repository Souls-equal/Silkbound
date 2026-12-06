# Current approved ability rules

This contract supersedes the earlier active-counter-versus-charge choice and the earlier “four base loadout combinations” descriptions. Historical review documents are not current combat specifications.

## User decisions
- Damage is measured in **normal Needle-hit equivalents**, not fractions/segments of boss health bars. Native HP values are not changed here.
- “Limit / wait” means **cooldown**, not animation duration.
- Passive avoidance is **always active after its existing Glasswright unlock**, alongside charged strike. It does not occupy a competing technique choice and has no retaliation.

| Ability | Approved damage / effect | Cooldown | Animation direction |
|---|---|---|---|
| Silkspear | 2 normal Needle-hit equivalents | 12 seconds | Retain the accepted taut forward Silk spear |
| Thread Storm | 3 visible impacts, **2 Needle-hit equivalents total** if all connect | 12 seconds | Three separated cuts with distinct target-impact flashes |
| Silk evasion passive | 10% chance to avoid an eligible incoming combat hit | No active-use cooldown specified | Brief white Silk cue on successful avoidance; no counterattack |
| Charged strike | 3 normal Needle-hit equivalents | 20 seconds | Approximately 2 seconds of Bind-like Silk gathering, then one Needle release; no healing |

Existing progression is retained: Seamer gives the Silk choices, Glasswright gives charge and the passive, Undertow gives one refinement, Chapter IV adds no required new power. The passive no longer competes with charge. Silk choices remain switchable at rests.

## Separate animation file
`HOLLOWREACH_ATTACK_ANIMATIONS_3D.html` is the non-playable visual review. Spear/Storm previews repeat on a 12-second cadence; charge repeats on a 20-second cadence. Replay manually restarts the visual study, not a gameplay cooldown. The passive loop deliberately illustrates a successful trigger: it is not an RNG experiment, 100% avoidance, or a measured demonstration of a 10% frequency.

The build/architecture file remains separate. Its loadout descriptions have been aligned with the new passive-plus-charge rule. At the time of that animation-only delivery, no native game code, HP, health bars, attack cadence, damage application or resources had been changed. The later staged native candidate is described separately below.

## Remaining decisions / validation
- Live keyboard press/release reliability and mobile layout; the approved bindings/costs/cancellation rules are recorded below.
- Passive eligibility for special damage types and hazards.
- Thread Storm’s per-hit damage allocation and rounding. Only the total was approved.
- Any refinement changes to the approved baseline numbers need separate approval.
- Live boss balance and animation timing validation. A two-second charge for three Needle hits may lose to ordinary attacks depending on normal attack cadence; test before changing its damage or making final balance claims.

## Camera requirement (user amendment)
Default gameplay camera Y offset must be **1.2**, separate from camera proximity/distance. Preserve adjustable height. The earlier zipline `/setcamera N` command controlled `playerZoom` (distance), while later combined code reused that command for height. Current tutorial distance command is `/hollow camera N` (4..11). Future integration should disambiguate `/setcamera distance N` and `/setcamera height N`, retain compatibility where appropriate, and apply height 1.2 consistently on normal gameplay entry/retry. Cinematic framing remains separate. This records the required default; protected original WorldCode has not been overwritten or installed in-game.

## Later approved native integration amendments

- Native Bloxd, through staged integration, ultimately one replacement World Code containing build and gameplay, at most **512,000 bytes**. First delivery is foundation + Chapter I test candidate, not the full four-chapter release.
- **Silkspear and Thread Storm each cost 1 Silk**, not 2 or 3. Existing pool 9 and Bind cost 5 remain.
- **Z** uses the selected Silk skill. **Hold/release X** prepares/releases charge. Preserve existing core controls.
- Charge requires grounded, stationary preparation for about two seconds, with no healing. Actual movement, jump, dash, actual damage or early release cancels. An avoided hit is not actual damage. A valid release starts the 20-second cooldown; charge costs no Silk. Cancellation does not start that cooldown.
- Ability/status **icons on the right**, with actual native mobile/touch positioning checked live. No unsupported promise that native custom action buttons can be forced to the right.
- **Session-only progress for now**, with a later persistence reminder. World-build metadata is separate from player progress.
- User per-write ceiling **360 supersedes 320**. Existing builders bound **inclusive block volume per rectangle**, not rectangle count. The Stage01 candidate conservatively splits new writes to <=320 blocks and throttles six writes/tick. Official rectangle docs did not establish the engine's claimed 360-count semantics; do not present that as independently documented.
- Existing accepted bosses are preserved. Ability integration/regression checks are not permission to redesign or demand fresh approval of them.

### Candidate versus approval

`HOLLOWREACH_GAME_STAGE01_WORLD_CODE.js` implements these foundations provisionally. See `HOLLOWREACH_STAGE01_TEST_GUIDE.md` for tested scope and limitations. It is mock-checked, **not live-Bloxd-validated**. The Keeper guard, geometry accommodation and rough native cues are not silently promoted to approved final content. Equal-thirds Storm allocation remains a candidate implementation, not an approved extension of the total-damage rule. Passive special/hazard eligibility and Undertow refinement numbers remain unresolved. Actual Glasswright/Undertow chapter progression is not integrated in Stage01; charge/passive are accessible only through an explicitly labelled owner sandbox there.
