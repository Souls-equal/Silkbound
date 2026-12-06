# Crate loot pool — four crate tiers, keys, and tiered gear

Round 27. The pool is authored in **chest terms** (chance of at least one per opening) and
back-solved into per-slot weights, because the old draft was written per slot and 36 independent slots
turned a 12% armour weight into armour in 99% of chests and a 45% empty weight into 16 empty slots.

Every crate tier carries its own table: **the chances move as you climb**. Keys replace the old
"returned crate unit" row, and needles and armour are listed by every base in the tier's pool rather
than folded into one row.

* Source of truth: **`HOLLOWREACH_CRATES_V1_POOL.json`** (`tools/rebalance_pool.py --write`)
* Viewer: **`CRATE_LOOT_POOL_3D.html`** (`tools/pool_view/build_pool_view.py`)
* `HOLLOWREACH_CRATES_V1_CONFIG.json` and the four world-code blocks are untouched until this is signed off.

## Tier names

| crate | quality | chest block | cost a chest |
|---|---|---|---|
| Tier 1 | Frayed | Chest | 400c |
| Tier 2 | Even | Chest | 1,800c |
| Tier 3 | Fine | Chest | 8,200c |
| Tier 4 | Flawless | Iron Chest | 40,000c |

Ten units of the crate's own material open one chest (Bone / Fur / Diamond Fragment / Gold Fragment).
No extra fee. 36 slots, rolled independently.

## Chance of at least one, per opening

| outcome | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| coins | 100.00% | 100.00% | 100.00% | 100.00% |
| thread | 62.01% | 68.01% | 74.05% | 80.15% |
| needle | 1.50% | 3.00% | 6.01% | 15.06% |
| armour | 45.00% | 58.01% | 70.05% | 82.14% |
| crate key | 12.00% | 15.00% | 12.02% | 15.06% |
| attribute item | 3.00% | 7.00% | 14.02% | 25.10% |
| First Stitch | <0.01% | <0.01% | 5.01% | 8.03% |
| Last Stitch | <0.01% | <0.01% | <0.01% | 4.02% |
| totem | 0.50% | 1.00% | 5.00% | 15.00% |
| empty | 95.64% | 92.51% | 87.26% | 78.55% |

## Needles — one row per base, and the mix climbs with the crate

| needle | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Wood Sword | 1.13% | 1.65% | 1.80% | 2.26% |
| Stone Sword | 0.33% | 1.05% | 2.10% | 3.77% |
| Diamond Sword | 0.04% | 0.27% | 1.92% | 8.28% |
| Moonstone Sword | <0.01% | 0.03% | 0.18% | 0.75% |

## Armour — same shape, six bases' worth rolled into three

| armour base | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Iron | 40.50% | 46.41% | 45.53% | 41.07% |
| Diamond | 4.46% | 11.49% | 24.27% | 40.66% |
| Moonstone | 0.05% | 0.12% | 0.25% | 0.41% |

## Keys

| key returned | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| Tier 2 Key | 12.00% | — | 6.01% | — |
| Tier 3 Key | — | 15.00% | — | 7.53% |
| Tier 4 Key | — | — | 6.01% | 7.53% |

A key slot hands back a key for another crate tier, so a chest can pay for the next one. Which key
comes back changes per crate tier, above.

## Per-slot weights (what the roller reads)

| outcome | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| coins | 86.885 | 86.819 | 86.377 | 84.699 |
| thread | 2.652 | 3.116 | 3.678 | 4.392 |
| needle | 0.042 | 0.085 | 0.172 | 0.453 |
| armour | 1.647 | 2.382 | 3.294 | 4.673 |
| crate key | 0.354 | 0.451 | 0.355 | 0.453 |
| attribute item | 0.085 | 0.201 | 0.419 | 0.799 |
| First Stitch | 0.000 | 0.000 | 0.143 | 0.232 |
| Last Stitch | 0.000 | 0.000 | 0.000 | 0.114 |
| empty | 8.335 | 6.946 | 5.564 | 4.186 |

The totem row is not part of that 100%: a slot rolls its totem slice first
(0.5 / 1 / 5 / 15% a chest), and the table is the remaining weight, conditional on not being a totem.

## What a chest looks like

| | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| mean slots of coins | 31.28 | 31.25 | 31.10 | 30.49 |
| mean slots of thread | 0.95 | 1.12 | 1.32 | 1.58 |
| mean slots of empty | 3.00 | 2.50 | 2.00 | 1.51 |
| mean slots of armour | 0.59 | 0.86 | 1.19 | 1.68 |
| mean slots of needle | 0.02 | 0.03 | 0.06 | 0.16 |
| mean slots of crate key | 0.13 | 0.16 | 0.13 | 0.16 |
| coin stack | 4–9 | 19–39 | 89–185 | 469–974 |
| thread stack | 1–2 | 2–3 | 3–5 | 4–8 |
| chest cost | 400c | 1,800c | 8,200c | 40,000c |
| coins a chest | 203c | 906c | 4,260c | 22,000c |
| payback in coins | 51% | 50% | 52% | 55% |

## Why the numbers are the numbers

* **Thread is worth 2 coins** (`SELL THREAD`, turn 32 of `WHAT_CHANGED.md`). It cannot carry a chest's
  value, so coins are the filler and thread is a trickle.
* **Coin stacks are solved, not guessed**: each tier's range comes from a 50–55% payback target.
* **Armour and needles keep the accepted base subweights** from `HOLLOWREACH_CRATE_GEAR_ODDS_PROPOSAL.md`.
  Only the outer class weights moved, so those tables still hold.
* Totem rates stay per chest at 0.5 / 1 / 5 / 15%.

## Still open before code

* **Starter sword name** — `sword_items.Starter` is `Wood Sword`; confirm that is the in-game name and
  not `Needle`.
* **Attribute items** — the roller needs the real item name it writes into the slot.
* **Key items** — the key slots write `Tier N Key`; confirm those are real items and not a label.
* **Gear tier** — these are the *base* ladder (Wood → Stone → Diamond → Moonstone). If a crate should
  also drop a forged *tier* (T1–T4), that is a separate axis and needs its own decision.
