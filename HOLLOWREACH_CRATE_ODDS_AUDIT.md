# Hollowreach crates — odds audit (draft pools)

**Purpose:** finish the probability math before wiring the code-block/chest interaction. This audit uses the first-pass values in `uploads/HOLLOWREACH_CRATE_FORGE_UPDATE.md`; it does **not** approve or rebalance them.

## Roll model

Each chest costs 10 matching crate units and produces 36 independent slots. For each slot:

1. Roll a totem at per-slot probability `p = 1 − (1 − q)^(1/36)`, where `q` is the target *whole-chest chance of at least one totem*.
2. If it is not a totem, roll once from that tier's explicit weighted table. Those ordinary weights are conditional on not being a totem and sum to 100%.
3. Stack quantities are rolled only after the reward type is chosen.

For an ordinary outcome with conditional weight `w`, its actual per-slot probability is `(1 − p) × w/100`. Across 36 slots, the chance of at least one is `1 − (1 − per-slot probability)^36`.

## Prices and totem calibration

| Quality | Unit price | Units/opening | Chest cost | Target chance of ≥1 totem | Exact totem chance per slot | Expected totems/chest | Chance of 2+ totems |
|---|---:|---:|---:|---:|---:|---:|---:|
| Frayed | 40 | 10 | 400 | 0.50% | 0.013923% | 0.0050 | 0.0012% |
| Even | 180 | 10 | 1,800 | 1.00% | 0.027914% | 0.0100 | 0.0049% |
| Fine | 820 | 10 | 8,200 | 5.00% | 0.142380% | 0.0513 | 0.1237% |
| Flawless | 4,000 | 10 | 40,000 | 15.00% | 0.450424% | 0.1622 | 1.1547% |

The chest target means **at least one**, not “exactly one.” Independent slots therefore allow a small multi-totem chance, shown above. Do not put 0.5% / 1% / 5% / 15% on each slot; that would make higher-quality totems nearly guaranteed.

## Draft ordinary weights (per slot, conditional on no totem)

| Outcome | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Coins | 28% | 26% | 24% | 22% |
| Thread | 14% | 14% | 13% | 12% |
| Blank armour | 12% | 15% | 18% | 20% |
| T0 Needle | 0.05% | 0.10% | 0.20% | 0.50% |
| Attribute item (matching quality) | 0.10% | 0.25% | 0.50% | 1.00% |
| Returned crate unit | 0.75% | 1.00% | 0.75% | 1.00% |
| First Stitch | — | — | 0.15% | 0.25% |
| Last Stitch | — | — | — | 0.10% |
| Empty | 45.10% | 43.65% | 43.40% | 43.15% |
| **Total** | **100%** | **100%** | **100%** | **100%** |

First Stitch and Last Stitch are the specifically named forge catalysts and their draft weights are included. No additional unnamed catalyst outcome has been added.

## Chance per opening and average slots

The “≥1” column accounts for the totem chance taking precedence in each slot. “Mean slots” can be fractional because it is the long-run average per chest; there is no guarantee of a particular drop.

| Quality | Outcome | Mean slots/opening | Chance of ≥1/opening |
|---|---|---:|---:|
| Frayed | Coins | 10.079 | 99.9993% |
|  | Thread | 5.039 | 99.5612% |
|  | Blank armour | 4.319 | 98.9961% |
|  | T0 Needle | 0.018 | 1.7841% |
|  | Attribute item | 0.036 | 3.5372% |
|  | Returned crate unit | 0.270 | 23.7368% |
|  | First Stitch / Last Stitch | 0 / 0 | 0% / 0% |
|  | Empty | 16.234 | 99.99999996% chance of at least one empty slot |
| Even | Coins | 9.357 | 99.9980% |
|  | Thread | 5.039 | 99.5608% |
|  | Blank armour | 5.398 | 99.7117% |
|  | T0 Needle | 0.036 | 3.5367% |
|  | Attribute item | 0.090 | 8.6149% |
|  | Returned crate unit | 0.360 | 30.3516% |
|  | First Stitch / Last Stitch | 0 / 0 | 0% / 0% |
|  | Empty | 15.710 | 99.99999989% chance of at least one empty slot |
| Fine | Coins | 8.628 | 99.9948% |
|  | Thread | 4.673 | 99.3301% |
|  | Blank armour | 6.471 | 99.9202% |
|  | T0 Needle | 0.072 | 6.9441% |
|  | Attribute item | 0.180 | 16.4892% |
|  | Returned crate unit | 0.270 | 23.7101% |
|  | First Stitch | 0.054 | 5.2533% |
|  | Last Stitch | 0 | 0% |
|  | Empty | 15.602 | 99.99999987% chance of at least one empty slot |
| Flawless | Coins | 7.884 | 99.9863% |
|  | Thread | 4.301 | 98.9744% |
|  | Blank armour | 7.168 | 99.9662% |
|  | T0 Needle | 0.179 | 16.4426% |
|  | Attribute item | 0.358 | 30.2445% |
|  | Returned crate unit | 0.358 | 30.2445% |
|  | First Stitch | 0.090 | 8.5800% |
|  | Last Stitch | 0.036 | 3.5220% |
|  | Empty | 15.464 | 99.99999983% chance of at least one empty slot |

## Stack payout and known-value return

Coin and thread ranges are draft integer ranges, rolled uniformly and inclusively on each winning slot. Returned crate units are valued at the listed unit shop price. Thread is counted at 1 coin/unit here, as in the source audit.

| Quality | Avg coins/opening | Avg thread/opening | Avg returned-crate face value | Known-value return | Known return / chest cost |
|---|---:|---:|---:|---:|---:|
| Frayed | 100.79 | 7.56 | 48.59 | 156.94 | 39.23% |
| Even | 449.15 | 12.60 | 295.12 | 756.87 | 42.05% |
| Fine | 2,049.08 | 18.69 | 563.50 | 2,631.27 | 32.09% |
| Flawless | 9,855.41 | 25.80 | 863.69 | 10,744.90 | 26.86% |

**Known value = coins + thread at 1 coin/unit + returned crate-unit face value.** It excludes the value of armour, Needles, attribute items, First/Last Stitch, and totems because their NPC floors are unset. So these percentages neither prove nor disprove the full chest's money-sink target. Once sell/salvage floors are set, include all rewards and rerun the value audit.

## Rare-outcome readout

These are the odds of at least one result in a whole 36-slot opening under the draft tables—not guaranteed rewards:

| Reward | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| T0 Needle | 1.78% | 3.54% | 6.94% | 16.44% |
| Matching-quality attribute item | 3.54% | 8.61% | 16.49% | 30.24% |
| Returned crate unit | 23.74% | 30.35% | 23.71% | 30.24% |
| First Stitch | — | — | 5.25% | 8.58% |
| Last Stitch | — | — | — | 3.52% |
| At least one totem | 0.50% | 1.00% | 5.00% | 15.00% |

Returned crate-unit quality subweights are draft: Frayed returns Even; Even returns Fine; Fine returns 50% Flawless / 50% Even; Flawless returns 50% Flawless / 50% Fine.

## Gear-base split (accepted)

The user specified four sword bases (Starter, Stone, Diamond, Magmasteel), three armour bases (Iron, Diamond, Magmasteel), that all are eligible in every crate quality, and that better crates shift toward Diamond/Magmasteel. The following subweights were then accepted. These are applied only *after* a slot has selected the corresponding outer Needle/sword or blank-armour category; they do not increase the outer odds.

### Within a Needle/sword outcome

| Crate | Starter | Stone | Diamond | Magmasteel |
|---|---:|---:|---:|---:|
| Frayed | 75% | 22% | 2.8% | 0.2% |
| Even | 55% | 35% | 9% | 1% |
| Fine | 30% | 35% | 32% | 3% |
| Flawless | 15% | 25% | 55% | 5% |

### Within a blank-armour outcome

| Crate | Iron | Diamond | Magmasteel |
|---|---:|---:|---:|
| Frayed | 90% | 9.9% | 0.1% |
| Even | 80% | 19.8% | 0.2% |
| Fine | 65% | 34.65% | 0.35% |
| Flawless | 50% | 49.5% | 0.5% |

### Chance of at least one specific base per chest

| Base item | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Starter sword / Needle | 1.3410% | 1.9605% | 2.1345% | 2.6530% |
| Stone sword / Needle | 0.3952% | 1.2520% | 2.4859% | 4.3835% |
| Diamond sword / Needle | 0.0504% | 0.3234% | 2.2752% | 9.3976% |
| **Magmasteel sword / Needle** | **0.0036%** | **0.0360%** | **0.2155%** | **0.8921%** |
| Iron armour | 98.3654% | 98.9955% | 98.8583% | 97.7062% |
| Diamond armour | 34.9608% | 66.2129% | 90.1232% | 97.6131% |
| **Magmasteel armour** | **0.4310%** | **1.0741%** | **2.2400%** | **3.5220%** |

The sword-base odds are low because the outer Needle category itself is a rare roll. Armour base odds can overlap at chest level because one chest can contain multiple armour slots. Magmasteel remains the least likely base inside each category and its share rises with crate quality.

## Validation

- All four ordinary weighted pools sum to exactly 100%.
- Exact calculation uses the same 36-slot Bernoulli model as the roller.
- `node test_crate_roller.js` passed. Its 100,000-opening seeded check observed totem chances of 0.48%, 1.00%, 5.09%, and 14.87% against the targets 0.50%, 1%, 5%, and 15%.
- `python3 tools/simulate_crate_pool.py` also ran 100,000 openings per quality; its sampled known-return ratios were 39.2%, 42.0%, 32.1%, and 26.9%, consistent with the analytical expected values above.

## Decision summary

The odds are internally consistent and produce the stated rare-item frequencies. By known values alone, opening returns only about **27–42% of chest cost**. The complete total-value result remains pending the NPC sell/salvage floors, and all weights/quantities here remain draft until approved.
