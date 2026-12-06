# Hollowreach — Crate & Forge-Catalyst Update

**Status:** Current design record for the crate/attribute/FS–LS decisions below. The loot weights and quantities are **first-pass balance values**, not game implementation. Tested with `tools/simulate_crate_pool.py` (100,000 openings per tier, 36 rolls per opening).

This update supersedes the older crate acquisition, cost, and loot text in §4.3–§4.5 of `HOLLOWREACH_ECONOMY_SPEC.md`. It also supersedes §2.4's prior attribute cap assumptions where noted here.

## Locked decisions

- Four crate qualities: **Frayed, Even, Fine, Flawless**.
- Unit prices: **40 / 180 / 820 / 4,000 coins**.
- **10 matching crate units** are consumed to open one chest. There is **no additional opening fee**. Total chest costs are **400 / 1,800 / 8,200 / 40,000 coins**.
- Crates are purchasable, can also drop rarely in dungeon play, and can appear as loot inside opened chests.
- Copy Dungeons' **36-slot weighted chest** structure: each slot rolls separately; quantities vary by reward; empty slots are possible. The attached code uses opaque integer rerolls; Hollowreach will use explicit weights for auditability.
- Chest rewards include coins, thread, blank armour, base (T0) Needles, separate attribute items, crate units, forge catalysts, and totems. Boss shards stay boss rewards.
- Attribute qualities are **Frayed / Even / Fine / Flawless**. Attribute items are separate rewards; armour and Needles from crates are blank/unwoven, so crates do not bypass the boss-shard forge gate.
- Gear-tier quality caps at launch: **T1 → Frayed, T2 → Even, T3 → Fine**. T3 is the two-chapter launch cap. Last Stitch can raise one forged attribute by one quality step, to a maximum of Flawless.
- **First Stitch (FS)** adds one attribute slot beyond the gear's normal slot count; maximum one bonus slot per item. It begins dropping in Fine and Flawless pools.
- **Last Stitch (LS)** raises one attribute application by one quality step; it appears only in the Flawless pool. It cannot push an attribute above Flawless.
- Totem rates are **per opened chest**, not per slot: **0.5% / 1% / 5% / 15%**. Totems are one-use death-prevention items, following the Dungeons model.

## Draft 36-slot weights

Each row is the weighted pool **conditional on that slot not rolling a totem**. It sums to 100%. Totem probability is handled per slot at a calibrated rate below; if no totem is rolled, select from the row.

| Reward per slot | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Coins | 28% | 26% | 24% | 22% |
| Thread | 14% | 14% | 13% | 12% |
| Blank armour | 12% | 15% | 18% | 20% |
| T0 Needle | 0.05% | 0.10% | 0.20% | 0.50% |
| Attribute item | 0.10% | 0.25% | 0.50% | 1.00% |
| Crate unit | 0.75% | 1.00% | 0.75% | 1.00% |
| First Stitch | — | — | 0.15% | 0.25% |
| Last Stitch | — | — | — | 0.10% |
| Empty | 45.10% | 43.65% | 43.40% | 43.15% |

Attribute items match the crate's quality. One crate-unit result gives one unit, with these draft tiers: Frayed → Even; Even → Fine; Fine → 50% Flawless / 50% Even; Flawless → 50% Flawless / 50% Fine. The crate-return subweights are provisional and should be tuned with the total-value audit.

### Stack sizes per winning slot (draft)

| Reward | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Coins | 6–14 | 30–66 | 150–325 | 800–1,700 |
| Thread | 1–2 | 2–3 | 3–5 | 4–8 |

The coin ranges are chosen so average coin payout is about **25% of chest cost** before other loot: approximately 101 / 449 / 2,052 / 9,900 coins per opening.

## Totem probability conversion

With 36 independent slots, the per-slot probability for a desired whole-chest chance `q` is `1 − (1 − q)^(1/36)`.

| Crate | Desired chance per chest | Per-slot totem chance |
|---|---:|---:|
| Frayed | 0.5% | 0.0139% |
| Even | 1% | 0.0279% |
| Fine | 5% | 0.1426% |
| Flawless | 15% | 0.4507% |

These are **at-least-one-totem** chances. Do not use the chest-level percentage on every slot; that would make totems nearly guaranteed in the higher crates.

## Simulation results and value check

The simulator ran **100,000 openings per tier**, 36 slot rolls each, with seed 19061. Observed totem chances were 0.47%, 1.04%, 4.96%, and 14.97%—within Monte Carlo variation of the targets.

| Crate | Chest cost | Mean coin return | Mean thread | Mean crate-unit face value | Known-value return* |
|---|---:|---:|---:|---:|---:|
| Frayed | 400 | 101 | 7.6 | 49 | 39.2% |
| Even | 1,800 | 450 | 12.6 | 294 | 42.0% |
| Fine | 8,200 | 2,047 | 18.7 | 566 | 32.1% |
| Flawless | 40,000 | 9,860 | 25.7 | 871 | 26.9% |

\*Known-value return counts coins at face value, thread at 1 coin/unit, and returned crate units at their listed shop price. It **excludes** blank armour, Needles, attribute items, FS/LS, and totems because their NPC sale floors have not been set. Therefore this is not yet the complete expected return and does not certify that the crates are a money sink. Set those floors and then rerun the audit; the proposed target is about 60% total return, with 65% as a ceiling.

## Expected rarity per opening from the draft weights

Approximate chance of at least one of each rare item in the 36 slots:

| Reward | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Attribute item | 3.5% | 8.6% | 16.5% | 30.2% |
| Needle | 1.8% | 3.5% | 7.0% | 16.5% |
| First Stitch | — | — | 5.3% | 8.6% |
| Last Stitch | — | — | — | 3.5% |
| Any crate unit | 23.7% | 30.3% | 23.7% | 30.3% |

These are draft probabilities implied by per-slot weights, not separately guaranteed chest rolls. Repeated results are possible where an item type is selected in more than one slot.

## Remaining balance work

1. Set NPC sell/salvage floors for blank armour, T0 Needles, attribute items, FS, LS, and totems; include those in expected return.
2. Tune the crate-unit subweights and catalyst weights to keep total average return below chest cost.
3. Confirm whether multiple LS may be used on different attributes of one item; Flawless remains the hard quality cap.
4. Set precise mob/boss crate drop rates by difficulty; the buy prices and rare-drop route are agreed, but drop probabilities are not.

Run the draft model with:

```bash
python3 tools/simulate_crate_pool.py
```
