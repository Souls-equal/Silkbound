# Hollowreach — the three-chapter spine (recorded 6 Nov 2026)

Decision, in your words: **three chapters. Ch I — Brass Seamer. Ch II — Tether Widow and Glasswright.
Ch III — Veilmother and future Veyra (coming soon).**

Everything below is read out of Campaign 28 (the patched Campaign 27), by decompressing its own room
metadata, so it is evidence rather than recollection. The decompressed table is reproduced in §2.

---

## 1. The good news: the spine is already built this way

The build's own completion gate is exactly your five:

```js
[1,2,3,7,8].every(k => p.run.defeated[k])      // 5 sites: records ×2, milestones, payout, eligibility
```

and the HUD ladder names them in order:

> reach the **Seamer** · follow the freed thread to the **Widow** · find the **Glasswright** and reforge the
> Needle · reach **Veilmother** beyond the bellworks · confront **Veyra** — final main boss

Bosses 4 (**Bellbeast**), 5 (**Split Undertow**) and 6 (**Ash Bursar**) are *not* in the gate — and the `n13`
layer already demoted the Bellbeast correctly: it cloned the room into `bellbeast_optional`
("The Unrung Bell", boss 4) on a dead-end side branch reached by the rigger's lift from `shaft`, and
repurposed the original room:

| Room | Authored | Live in Campaign 27/28 |
|---|---|---|
| `bellbeast` | The Bellbeast, boss 4 | renamed **"Veilmother's Loom"**, **boss 7** |
| `veilmother` | Veilmother, boss 7 | renamed **"The Throne of Tomorrow"**, **boss 8 (Veyra)** |
| `bellbeast_optional` | — | **"The Unrung Bell"**, boss 4, optional branch |

So the five encounters you named are the five encounters the code runs, in your order.

---

## 2. The 31 rooms, as the metadata actually holds them

Authored `map` is `[column, row]` on a 7 × 4 board the map code can draw directly.

| idx | id | ch (now) | boss | rest | side | map | name |
|---:|---|---|---:|---:|:--:|---|---|
| 0 | fall | 1 | | | | 0,0 | Where the Cage Fell |
| 1 | ascent | 1 | | | | 1,0 | The Mossveil Ascent |
| 2 | rain | 1 | | | | 2,0 | The Rainwell |
| 3 | shelter | 1 | | 15 | | 3,0 | Pilgrim's Shelter |
| 4 | causeway | 1 | | | | 4,0 | The Broken Causeway |
| 5 | seamer_rest | 1 | | 12 | | 5,0 | The Carrying Arch |
| 6 | **seamer** | 1 | **1** | | | 6,0 | The Brass Seamer |
| 7 | refuge | 1 | | 17 | | 0,1 | The Bellkeeper's Refuge |
| 8 | hanging | 1 | | | | 1,1 | The Hanging Moss |
| 9 | weaver | 1 | | | | 2,1 | The Weaver's Track |
| 10 | loom | 1 | | 12 | | 3,1 | The Abandoned Loom |
| 11 | **widow** | 1 | **2** | | | 4,1 | The Tether Widow |
| 12 | beyond | 1 | | 16 | | 5,1 | Beyond the Moss |
| 13 | reliquary | 1 | | | ● | 2.15,0.58 | Raincatch Reliquary |
| 14 | spindle | 1 | | 45 | ● | 2.15,1.58 | The Silent Spindle |
| 15 | opening_scene | 1 | | | | — | Beyond the Chapel (prologue, unlisted) |
| 16 | intake | 2 | | | | 6,1 | Cold Intake |
| 17 | embers | 2 | | | | 0,2 | Ember Walk |
| 18 | workshop | 2 | | 17 | | 1,2 | The Last Warm Workshop |
| 19 | gallery | 2 | | | | 2,2 | The Glass Galleries |
| 20 | **glasswright** | 2 | **3** | | | 3,2 | The Glasswright |
| 21 | thread | 2 | | 12 | | 4,2 | The Unbroken Thread |
| 22 | shaft | 2 | | | | 5,2 | Counterweight Shaft |
| 23 | bellworks | 2 | | | | 6,2 | The Bellworks |
| 24 | belfry | 2 | | 13 | | 0,3 | Belfry Rest |
| 25 | bellbeast → Veilmother's Loom | 2 | **7** | | | 1,3 | The Bellbeast / Veilmother's Loom |
| 26 | threadless | 2 | | 56 | | 2,3 | The Threadless Hall |
| 27 | veilmother → The Throne of Tomorrow | 2 | **8** | | | 3,3 | Veilmother / Throne of Tomorrow |
| 28 | road | 2 | | 18 | | 4,3 | The Open Road |
| 29 | cistern | 2 | | | ● | 0.15,2.58 | The Ash Cistern |
| 30 | watcher | 2 | | 46 | ● | 5.15,2.58 | The Watcher's Ledge |
| + | bellbeast_optional | clone | **4** | | ● | 3.6,−0.1 | The Unrung Bell |

26 main rooms, 5 side/optional, 1 prologue.

## 3. The re-cut this decision asks for

| | Rooms | Bosses |
|---|---|---|
| **Ch I — the Seamer** | `fall · ascent · rain · shelter · causeway · seamer_rest · seamer` (7) + prologue | 1 |
| **Ch II — Widow and Glasswright** | `refuge · hanging · weaver · loom · widow · beyond · intake · embers · workshop · gallery · glasswright` (11) + sides `reliquary`, `spindle` | 2, 3 |
| **Ch III — Veilmother and Veyra** | `thread · shaft · bellworks · belfry · bellbeast(Loom) · threadless · veilmother(Throne) · road` (8) + sides `cistern`, `watcher`, `bellbeast_optional` | 7, 8 (4 optional) |

Only **two rooms change chapter label**: `widow` leaves Ch I (it is currently Chapter I), and the whole
`thread → road` run plus `cistern`/`watcher` leave Ch II. Nothing moves in space; chapters are labelling,
gating and map grouping, not geometry.

## 4. What in Campaign 28 contradicts this

| Site | Today | Needs |
|---|---|---|
| `F_ROOMS[i].chapter` (metadata) | only **1** and **2** exist | 1/2/3 — room 11 → 2, rooms 21-30 → 3 |
| `N15_CHAPTERS={1:"THE BROKEN BELL",2:"THE BORROWED CROWN"}` | 2 entries | 3rd entry (name unresolved — §6) |
| `n15_chapter(r)` | `"CHAPTER "+(r.chapter===2?"II":"I")` | roman lookup |
| HUD sidebar | `r.chapter===2?"II":"I"` ×2 | roman lookup |
| map chapter switch (`C`, `mapChapter15`) | toggles 1 ↔ 2 only | cycles 1 → 2 → 3 |
| map column split | `cols[r.chapter===2?1:0]` | three columns |
| map band offset | `r.chapter===2?-.65:1.75` | third band |
| title cards | "CHAPTER I BENEATH THE MOSS" (tutorial end), "CHAPTER II THE GLASS AND THE BELL" (at `intake`) | a Chapter III card at `thread` |
| HUD copy | "CHAPTERS I + II · 26 main rooms · 4 optional · Five campaign encounters" | "I–III · 26 main · 5 optional" |

Estimated cost of all of the above: **~450–700 bytes**. Campaign 28 has **1,597 bytes** of headroom, so it
fits — this is the last structural change that will fit without consolidation.

## 5. Veyra "coming soon" — exactly what the code does today

The ending is split in two, which matters for you:

- **Killing Veilmother (boss 7)** sets `endingAt` and the campaign ends there: *"The veil is cut… The road
  belongs to those who walk it."* → `p.run.finished = true`.
- **Killing Veyra (boss 8)** is what sets `finished13`, writes the record and pays coins — and all five
  completion gates require `defeated[8]`.

So today a player can reach the story ending at Veilmother but **cannot bank a single coin**, because the
payout gate waits for a boss you are calling coming-soon. Two ways to resolve:

- **A · provisional (fits "coming soon")** — gate on `[1,2,3,7]`, Veyra's room stays reachable and
  playable but earns nothing ranked, HUD says "Chapter III · Veyra — coming soon". Costs ~120 bytes.
  Flip back to `[1,2,3,7,8]` when she ships.
- **B · required (today's behaviour)** — leave all five gates alone. Nothing to do, but no coins until
  Veyra is signed off.

Also note: `p.run.defeated[4]` (the optional Bellbeast) unlocks **six masks and eleven Silk** once per
campaign — so the only real permanent upgrade in the build is currently hidden behind an optional side
branch. Worth a deliberate decision.

## 6. Three questions I cannot answer from the files

1. **Chapter titles.** Three different sets are in play: `N15_CHAPTERS` says *THE BROKEN BELL / THE
   BORROWED CROWN*; the master plan says *The Hushed Marches / The Glass and the Bell*; the title cards say
   *BENEATH THE MOSS / THE GLASS AND THE BELL*. Which survives, and what is Chapter III called?
2. **Veyra: A or B above?**
3. **Architecture.** Is the ship target **one campaign world** (Campaign 28, all three chapters, as now) or
   **one world per chapter** (the `MOONWEAVER_*_ONLY` model, where each chapter is its own paste)? The
   re-cut above is written for the single world; separate worlds need the entry pads and save namespaces
   instead (`Ch1 [105,4.7,-78]`, `Ch2 [105,4.7,-378]`, so Ch3 would be `[105,4.7,-678]` — inferred, not
   measured).

Answer those three and the next build is a single patch on Campaign 28: `CAMPAIGN_29`, three chapters,
same five bosses, same rooms.
