# Crate gear-base odds — proposed subweights

**Status: subweight split accepted by the user (“good enough”).** The outer crate weights and stack ranges remain first-pass draft values. This split applies inside the existing Needle/sword and blank-armour reward categories; it does not change those categories' overall odds.

## How these percentages are applied

The previously audited outer crate weights stay unchanged. First a slot chooses the reward class (`Needle` or `blank armour`) using its existing per-quality table weight. Only after that does the roller choose a base item from the matching subtable below. These rows each sum to 100%, so they do not increase the total sword/armour odds.

## Proposed base selection within a Needle/sword reward

| Crate quality | Starter | Stone | Diamond | Magmasteel |
|---|---:|---:|---:|---:|
| Frayed | 75% | 22% | 2.8% | 0.2% |
| Even | 55% | 35% | 9% | 1% |
| Fine | 30% | 35% | 32% | 3% |
| Flawless | 15% | 25% | 55% | 5% |

## Proposed base selection within a blank-armour reward

| Crate quality | Iron | Diamond | Magmasteel |
|---|---:|---:|---:|
| Frayed | 90% | 9.9% | 0.1% |
| Even | 80% | 19.8% | 0.2% |
| Fine | 65% | 34.65% | 0.35% |
| Flawless | 50% | 49.5% | 0.5% |

Magmasteel is the rarest base in every row. Its share increases with crate quality; Diamond's share also increases. The sword distribution moves the middle Stone share down again in Flawless as weight shifts toward Diamond/Magmasteel.

## Resulting whole-chest chances

These are odds of getting at least one of the named bases in 36 slots, after applying both the outer reward-class chance and the proposed inner split. Totem precedence is included.

| Base item | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Starter sword / Needle | 1.3410% | 1.9605% | 2.1345% | 2.6530% |
| Stone sword / Needle | 0.3952% | 1.2520% | 2.4859% | 4.3835% |
| Diamond sword / Needle | 0.0504% | 0.3234% | 2.2752% | 9.3976% |
| **Magmasteel sword / Needle** | **0.0036%** | **0.0360%** | **0.2155%** | **0.8921%** |
| Iron armour | 98.3654% | 98.9955% | 98.8583% | 97.7062% |
| Diamond armour | 34.9608% | 66.2129% | 90.1232% | 97.6131% |
| **Magmasteel armour** | **0.4310%** | **1.0741%** | **2.2400%** | **3.5220%** |

A chest can contain multiple armour drops, so the armour base chances are not mutually exclusive at chest level. The sword row is much rarer because the underlying Needle category itself has a very low per-slot weight.

## Context from the unchanged outer weights

The total chance of at least one Needle/sword of **any** base remains 1.78% / 3.54% / 6.94% / 16.44% for Frayed / Even / Fine / Flawless. The chance of at least one blank armour of **any** base remains 99.00% / 99.71% / 99.92% / 99.97%.

## Integration note

The two subweight tables are accepted. Before wiring them into chest item slots, provide the actual in-game item name used for “Starter” if it is not simply a display label. The crate chest also needs the final item-name mapping for each base; these odds calculations are independent of those engine item IDs.
