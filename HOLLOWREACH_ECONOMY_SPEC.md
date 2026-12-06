# Hollowreach — Economy Spec

Complete economy design as settled through design discussion.
Everything here is agreed unless explicitly marked **[OPEN]**.

> **Current crate/forge addendum:** `HOLLOWREACH_CRATE_FORGE_UPDATE.md` is the latest record for crate prices, 10-unit / 36-slot weighted openings, totem rates, separate attribute drops, and First Stitch / Last Stitch. It supersedes the older crate rules in §4.3–§4.5 and updates attribute limits in §2.4. Its weights are a draft; expected value is not fully verified until all sell floors are priced.

---

## 0. Design Pillars

1. **No chapter may become obsolete.** Three independent locks enforce this (§7.4).
2. **Grind is deliberate, not a flaw.** The endgame is long by design.
3. **The market is the endgame.** Grind produces scarce, differentiated goods; trading them is the real game.
4. **Bosses gate knowledge; mobs gate material.** Neither alone provides power.
5. **Investment outranks base tier.** Value is the work put in, not the tier dropped.

---

## 1. Currencies

| Currency | Source | Purpose |
|---|---|---|
| **Coins** | Mobs, bosses, selling to Steward | Applying attributes and windings |
| **Thread** | Mobs (1–2), crates, salvage (50%) | Weaving — the universal material |
| **Boss materials** | Bosses only, **1 per kill, fixed** | Gating every tier upgrade |

### Boss materials

| Chapter | Material |
|---|---|
| I | **Tether Shard** |
| II | **Veil Heart** |
| III | **Bell Bronze** |
| Prestige | **Unrung Shard** |

**Boss materials do NOT scale with difficulty.** One boss = one material, always. Difficulty's reward is thread, coins and crates — not materials. Otherwise the boss grind collapses into a few Torment runs.

### Coin income (rescaled)

| Source | Coins |
|---|---:|
| Ch I mob | 10–20 |
| Ch II mob | 25–40 |
| Ch III mob | 60–100 |
| Boss | 500–2,000 |
| Selling gear to Steward | floor price |

> **[OPEN]** Base drops may need ×1.25 to compensate for Normal sitting at 0.8× rewards (§7.3).

---

## 2. Armour

### 2.1 Sets — specialisation, not ladder

Four sets × five slots (Helmet, Chestplate, Gauntlets, Leggings, Boots) = **20 items**.

| Set | Chapter | Base item | Specialisation |
|---|---|---|---|
| **Mothwing** | I | Wood | Survival (masks, defence) |
| **Bellbrass** | II | Iron | Silk (regen, capacity) |
| **Glasswright** | III | Gold | Damage (needle) |
| **Veil** | Prestige | Diamond | Utility (mixes bonuses) |

Sets are **not** strictly better than each other — they do different jobs. Players mix and match, which keeps every chapter's gear a live choice.

Base items are vanilla; flavour names appear in UI only.

### 2.2 Weaving — the cross-chapter tree

Your Chapter I piece is never replaced. It is the substrate you keep weaving into.

| Tier | Thread | Boss materials | Cumulative thread | Cumulative materials |
|---|---:|---|---:|---:|
| **T1** | 3 | 1 Tether | 3 | 1 Tether |
| **T2** | 5 | 1 Tether + 1 Veil | 8 | 2 Tether, 1 Veil |
| **T3** | 7 | 1 Tether + 1 Veil + 1 Bell | 15 | 3 Tether, 2 Veil, 1 Bell |
| **T4** | 9 | 1 of each | 24 | 4 Tether, 3 Veil, 2 Bell, 1 Unrung |

Each tier also requires the **pattern** dropped by that chapter's boss.

**Cumulative material rule:** every tier requires the materials of *every previous tier plus the current one*. This front-loads Chapter I material, making Chapter I the most-replayed content in the game rather than the least.

Total for a full five-piece set to T4: **120 thread, 20 Tether, 15 Veil, 10 Bell, 5 Unrung.**

### 2.3 Flaws **[OPEN — not yet confirmed]**

Each weave can roll a flaw (slub, snag, dropped thread). A flawed weave contributes less stat.

- 4 weaves = 0–4 flaws
- **0 flaws = flawless** — rare, visibly better, worth more on the market
- **Unpick:** spend thread to undo a weave and re-roll

This is the only random element in the system, and it moves the grind from the map (which can't survive repetition) to the forge (which can take it indefinitely).

### 2.4 Attributes

Six attribute names, each existing at four rarities. **Same name, tier changes the magnitude.**

| Attribute | Frayed | Even | Fine | Flawless |
|---|---:|---:|---:|---:|
| **Lined** (+defence) | +3% | +7% | +12% | +25% |
| **Vented** (+silk regen) | +3% | +7% | +12% | +25% |
| **Lightened** (+speed) | +3% | +7% | +12% | +25% |
| **Reinforced** (+health) | +3% | +7% | +12% | +25% |
| **Grained** (+def / −speed) | +4/−2 | +9/−5 | +15/−8 | +28/−12 |
| **Biased** (+speed / −def) | +4/−2 | +9/−5 | +15/−8 | +28/−12 |

24 items, six names to learn.

**Rules:**
- Percentages, not flat numbers — attributes multiply gear rather than replacing it
- **Slots = armour tier** (T1: 1, T2: 2, T3: 3, T4: 4)
- **No duplicates** on one item
- Applying costs coins, priced by **armour tier**:

| Armour tier | Cost per attribute |
|---|---:|
| T1 | 500 |
| T2 | 2,000 |
| T3 | 8,000 |
| T4 | 30,000 |

Grained and Biased are trade-off attributes — different players want opposite rolls, which is what makes the market liquid.

---

## 3. Weapons

Two separate classes.

### 3.1 The Needle — your damage

Runs the **full armour system**: weave tiers, attributes, cumulative materials.

Per the design decision: **no damage cap.**

| | Armour (per piece) | **Needle** |
|---|---:|---:|
| Thread per tier | 3 / 5 / 7 / 9 | **5 / 8 / 11 / 14** |
| Thread cumulative | 24 | **38** |
| Materials per tier | 1 of each | **2 of each** |
| Materials cumulative | 4 T, 3 V, 2 B, 1 U | **8 T, 6 V, 4 B, 2 U** |
| Apply cost | 500 / 2,000 / 8,000 / 30,000 | **750 / 3,000 / 12,000 / 45,000** |

Materials round to **2×, not 1.5×** — you cannot spend half a shard. Justified: armour spreads power across five pieces; the Needle is one item carrying everything.

> **Note:** removing the cap means Needle damage can exceed what locked bosses were tuned against. Accepted, because T4 costs 38 thread, 8 Tether and 45,000 coins — anyone holding it has already cleared the content.

### 3.2 Special weapons — your utility

Silk Spear, Silk Snare, and the rest. These **are** the skills.

| | |
|---|---|
| **Acquired** | Forged at the Forge |
| **Cost** | Thread + coins **only** |
| **Boss-gated?** | **No.** No patterns, no boss materials. |
| **Activation** | **Right-click** |
| **Damage** | Locked |
| **Skill numbers** | **Locked** |

**Canonical ability numbers — do not change:**
- Silk Spear — 1 Silk
- Silk Snare — 1 Silk, 12s
- X — grounded ~2s, 20s cooldown

Weapon recipes must use **thread + coins only**. If a weapon recipe requires a boss pattern, that reintroduces a boss lock on the exact thing that must not have one.

### 3.3 Windings — weapon customisation

Weapons use **windings**, not attributes. Windings change **how a weapon handles, not how hard it hits** — so no boss timing is ever affected.

| Rarity | Windings |
|---|---|
| **Frayed** | Slack (+reach), Whip-stitched (+projectile speed), Balanced (+recovery) |
| **Even** | Crossed (wider arc), Weighted (+knockback), Spring-loaded (faster draw) |
| **Fine** | Loose (faster swing, shorter reach), Tight (slower, longer reach) |
| **Flawless** | Resonant (hits mark enemies), Living (returns to hand), Hollow (pierces) |

Same four rarities, same slot structure, same apply costs as armour attributes.

You *weave* armour; you *wind* a weapon.

---

## 4. Crates

### 4.1 Tiers

| Tier | Name | Colour | Block |
|---|---|---|---|
| 1 | **Frayed Crate** | Gray | `Gray Planks` |
| 2 | **Even Crate** | Lime | `Lime Planks` |
| 3 | **Fine Crate** | Cyan | `Cyan Planks` |
| 4 | **Flawless Crate** | Yellow | `Yellow Planks` |

Named on **craft quality** rather than abstract rarity — Frayed/Even/Fine/Flawless is self-ordering, so nobody has to learn the ladder, and it is about thread, which is the subject of the game.

### 4.2 The governing principle

**Crates are a money sink, not a money source.** Opening one is *supposed* to lose you coins on average. The value is the chance at something rare and the experience of opening it — not profit.

This reverses the earlier design, which guaranteed set loot and was therefore profitable. That's wrong for what crates are meant to do.

### 4.3 Acquisition and gates

Crates are **found in the world** — from mobs (rare) and bosses (more often) — never bought. Two gates control how often you can open one:

| Gate | Value |
|---|---|
| **Crates per opening** | **10 of the same type** |
| **Target time to gather 10** | **~2 days of grinding** |

**Flawless crates drop in Torment difficulty only.**

Crate drop rate is multiplied by the difficulty reward multiplier (§7.3), so Torment players gather them ~5× faster than Easy players.

### 4.4 Opening cost — the sink

Opening costs a large amount of coins, scaled by tier:

| Crate | Opening cost | Typical return | Net |
|---|---:|---:|---|
| Frayed | 2,000 | ~1,300 | **−700** |
| Even | 8,000 | ~5,000 | **−3,000** |
| Fine | 25,000 | ~16,000 | **−9,000** |
| Flawless | **80,000** | ~50,000 | **−30,000** |

Every tier is negative expected value. You open crates for the shot at a rare attribute, not to come out ahead.

### 4.5 Loot — random, no guaranteed rows

Nothing is guaranteed. Each opening rolls from a weighted pool.

| **Frayed** | | **Even** | |
|---|---|---|---|
| Thread 30–80 | common | Thread 100–250 | common |
| Coins 500–1,200 | common | Coins 2,000–5,000 | common |
| 1 Tether Shard | uncommon | 1 Veil Heart | uncommon |
| Frayed attribute | rare | Even attribute | rare |
| Even attribute | very rare | Fine attribute | very rare |

| **Fine** | | **Flawless** | |
|---|---|---|---|
| Thread 300–700 | common | Thread 800–2,000 | common |
| Coins 6,000–15,000 | common | Coins 20,000–50,000 | common |
| 1 Bell Bronze | uncommon | 1 Unrung Shard | uncommon |
| Fine attribute | rare | **Flawless attribute** | rare |
| Flawless attribute | very rare | **Exclusive winding** | very rare |

The rare-attribute roll is the jackpot that justifies the loss.

### 4.6 The opening as an experience

Higher tiers must *feel* like an event, not a loot popup. Escalating ceremony:

| Crate | Ceremony |
|---|---|
| Frayed | Instant. Small particle puff. |
| Even | Short sequence with sound. |
| Fine | Staged reveal — items appear one at a time, with particles. |
| **Flawless** | **Full ceremony.** Dedicated space, escalating particle effects, bells ringing, items revealed one by one with pauses between. |

The Flawless opening should be the loudest moment in the game — thematically it is a bell being rung, which is the setting's central image. Build it with `api.playParticleEffect` and staged item reveals rather than a single message.

---

## 5. Drops

### Mobs

| | Base |
|---|---|
| Thread | 1–2 |
| Coins | by chapter (§1) |
| Crate | chance, tier by chapter |

All multiplied by the difficulty reward multiplier (§7.3).

### Bosses

| | |
|---|---|
| Boss material | **1, fixed** |
| Pattern | 1 (that chapter's tier) |
| Coins | 500–2,000 |
| Thread | lump sum |
| Iron | existing |

### Boss → chapter mapping

| Chapter | Bosses | Material |
|---|---|---|
| **I** | Brass Seamer | Tether Shard |
| **II** | Tether Widow, Glasswright | Veil Heart |
| **III** | Veilmother (**Veyra — later**) | Bell Bronze |
| **Sidequest** | **Bellbeast** | Unrung Shard |

**Current build priority is Chapters 2 and 3.**

### Bellbeast — reward needs replacing

Bellbeast was the sidequest boss granting **+1 mask and +2 silk**. With a permanent-upgrades NPC planned, that reward is now redundant and needs replacing.

**Recommended: Bellbeast becomes the Unrung Shard source.** It's a clean fit — sidequests are optional, and the prestige T4 tier is optional — and it gives Bellbeast real purpose instead of overlapping the upgrade NPC.

Other options if you'd rather:

| Option | |
|---|---|
| **Unlocks a unique winding** | "Bellbeast's Winding" — exclusive to this boss |
| **Gates Torment difficulty** | Sidequest as the entry to endgame difficulty |
| **One-time large cache** | Thread, coins and materials in one payout |

Note: T4 costs **4 Unrung per armour piece (20 for a full set)** and **2 for the Needle**, so if Bellbeast is the source it must be **repeatable**, not a one-time kill.

> **Note — single-boss bottleneck.** Both Chapter I (Brass Seamer) and Chapter III (Veilmother, until Veyra ships) have only **one** boss, yet their materials are the most-demanded drops in the game. Consider having a chapter's sole boss drop proportionally more (~5, vs ~3 each where a chapter has two) so no chapter becomes a bottleneck by arithmetic rather than design.

---

## 6. Difficulty

### 6.1 Tiers

| # | Name | Colour | Block |
|---|---|---|---|
| 1 | **Easy** | Lime | `Lime Concrete` |
| 2 | **Normal** | Green | `Green Concrete` |
| 3 | **Hard** | Yellow | `Yellow Concrete` |
| 4 | **Brutal** | Orange | `Orange Concrete` |
| 5 | **Torment** | Red | `Red Concrete` |

Generic, self-ordering, standard difficulty words.

### 6.2 Scaling

| Difficulty | Mob HP | Mob dmg | Move spd | Atk spd | Rewards |
|---|---:|---:|---:|---:|---:|
| Easy | 0.7× | 0.7× | 0.7× | 0.7× | 0.5× |
| Normal | 1× | 1× | 0.9× | 0.9× | 0.8× |
| Hard | 1.4× | 1.25× | 1.1× | 1.1× | 1.2× |
| Brutal | 1.9× | 1.6× | 1.3× | 1.3× | 1.8× |
| **Torment** | 2.5× | 2× | 1.5× | 1.5× | **2.5× + Flawless crates** |

Rewards apply to **thread, coins and crate drop rate** equally.

Move speed and attack speed are deliberately capped at 1.5× so mobs never outrun a player and never attack faster than a player can react. Per-hit damage is left high (2×) instead — big telegraphed hits are fair; unreactable chip damage is not.

Resulting incoming DPS: **0.49× / 0.9× / 1.38× / 2.08× / 3.0×**.

### 6.3 Rewards vs. time

| | Easy | Normal | Hard | Brutal | Torment |
|---|---:|---:|---:|---:|---:|
| Reward ÷ time to kill | 0.71 | 0.80 | 0.86 | 0.95 | **1.00** |
| Damage taken per fight | 0.34× | 0.90× | 1.93× | 3.71× | 7.50× |

Reward per unit time **rises** with difficulty; damage taken rises faster. That is intended — the limit on climbing is survivability, not efficiency.

### 6.4 Per-chapter, with unlock chain

- Difficulty is set **per chapter**, independently.
- **Clear difficulty N−1 to unlock N.** Easy → Normal → Hard → Brutal → **Torment**.
- Changing difficulty happens **at the Chapter Warden only**, outside chapter content, with a cooldown — otherwise players flip to Easy for bosses and back to Torment for trash.

---

## 7. Anti-obsolescence — three independent locks

The hard constraint is that no chapter may become obsolete later. Three separate mechanisms enforce it; any one alone would suffice.

1. **Cumulative materials.** T4 requires Tether Shards from Chapter I. Every chapter's boss material stays useful forever, and Chapter I's is needed in the *largest* quantity.
2. **Per-chapter Torment.** Flawless crates — the only source of Flawless attributes — drop only on Torment, and Torment is set per chapter. To max anything you must push **every** chapter to Torment.
3. **Set specialisation.** Sets do different jobs, not more or less of the same job. Chapter I's survival gear is never outclassed by Chapter III's damage gear because they are not comparable.

---

## 8. NPCs

| NPC | Role | Cap |
|---|---|---|
| **Sanctuary Guide** | Info, travel | — |
| **Crate Keeper** | Opens crates (10 → 1) | All four tiers |
| **Forge Smith** | Weaving, attributes, windings | **Hard cap T4** |
| **Exchange Steward** | Buy / sell / salvage | 50% thread returned |
| **Chapter Warden** | Chapter gating + **difficulty selection** | — |

---

## 9. Networth

```
Networth = coins held + Σ thread (held + woven into every item owned)
```

Thread is **destroyed on use**, so it cannot inflate — every unit spent weaving leaves the game. That is what makes a farmable currency viable as a unit of account.

An item's thread value: 1 raw, 3 at T2, 8 at T3, 15 at T4 (24 for the Needle), doubled if it has crossed a chapter boundary.

A Chapter I piece with 15 thread woven in is worth more than a fresh Chapter III drop with 1. **Value is the work, not the tier.**

---

## 10. Trading — phase 2

Trading is a pillar of the endgame, but it needs population. Build in two phases:

| Phase | Ship | Works with |
|---|---|---|
| **1** | Grind + **vendor floor** | Any population |
| **2** | Player market | Needs concurrent players |

**Critical rule for phase 1: nothing is soulbound.** Make everything tradeable from day one. Retrofitting tradeability later would mean rebuilding the entire item system.

- **Vendor floor:** the Steward always buys old gear at a floor price. Guarantees old gear always has value at any population.
- **Player market:** searchable, **asynchronous** listings (post, log off, return to offers) so a small population accumulates a market over time.
- Built on the shop API (`createShopItem` / `updateShopItemForPlayer`), **not** direct player-to-player swap — Bloxd's DB has no compare-and-swap, so naive direct trades can duplicate items.

---

## 11. Open items

| # | Item | Notes |
|---|---|---|
| 1 | **Flaws — keep or cut?** | Only random element left. Also: does the Needle get them? |
| 2 | **Patterns — consumed or permanent?** | Permanent is friendlier; consumed makes bosses repeatable content |
| 3 | **Base drops ×1.25?** | To offset Normal sitting at 0.8× rewards |
| 4 | **Crates found only, or buyable?** | Affects how many sinks coins have |
| 5 | **Salvage rate** | Assumed 50% |
| 6 | **Attribute/winding count** | 6 names × 4 tiers + ~20 windings. Cutting to 3 names per tier would ship faster |
| 7 | **Needle damage at T4** | No cap — worth sanity-checking against locked boss HP |
| 8 | **Bellbeast → Unrung Shard?** | Proposed above. Needs confirmation, plus a decision on whether the fight is repeatable. |
| 9 | **Permanent upgrades NPC** | What does it sell, at what prices? Interacts with §1 coin sinks — this could be the primary sink rather than attributes. |

### Secondary Unrung Shard sources

T4 needs a lot of them — **4 per armour piece (20 for a full set), 2 for the Needle**. If Bellbeast alone feels too slow, add one of these alongside it:

| Option | |
|---|---|
| **Torment clears** | Prestige as a mastery reward, not a boss dependency. Reinforces the anti-obsolescence lock. |
| **Craft from the other three** | 1 Tether + 1 Veil + 1 Bell → 1 Unrung. Adds a sink for surplus materials. |
| **Flawless crate loot** | Already listed as an uncommon roll — tune the rate as a pressure valve. |
