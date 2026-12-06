# The Bloxd lobby screen, taken apart

Your screenshot is a **Bloxd lobby plugin UI**: a left sidebar of sections (PHONE · MESSAGES · JOBS ·
UTILITIES · LOBBY PLUGINS · LOBBY MODERATION · WORLD BUILDER), a centred heading ("CHOOSE YOUR JOB"),
four tilted cards each with art, a title, a one-line description and a button, one card in the gold
**SELECTED** state, a green footer bar ("You're working as Doctor") and a coin counter reading 200.

Almost every one of those is reachable from World Code. Here is the map.

---

## 1. Element → api call

| What you see | Native mechanism | Certainty |
|---|---|---|
| Left sidebar list, one entry highlighted | a **shop category**: `api.configureShopCategoryForPlayer(id, categoryKey, {customTitle, description, sortPriority})` | **certain** — the campaign's own owner panel does exactly this |
| Sidebar ordering | `sortPriority` (higher = further up; the campaign uses 100 for its owner panel) | **certain** |
| The centred heading | the category's `customTitle` | **certain** |
| Each card | a **shop item**: `api.createShopItemForPlayer(id, categoryKey, itemKey, item)` | **certain** |
| Card art | `item.image` is an **icon name** (`"Book"`, `"Shears"`, `"Knight Sword"`, `"Black Wool"` are already used in the build) — *not* a photograph | **certain it's an icon; certain it is not the lobby's painted art** |
| Card title / body | `item.customTitle` / `item.description` | **certain** |
| Button label + gold state | `item.buyButtonText`, plus `item.canBuy:false` for a greyed card; re-register the item to flip the label | **certain** |
| Clicking a card | `onPlayerBoughtShopItem(id, category, key, item, input)` | **certain** |
| Opening / closing | `api.openShop(id, false, categoryKey, true)`; `onPlayerToggledShopMenu(id, open)` | **certain** — both used in Campaign 27 |
| Removing a card | `api.resetShopItemForPlayer(id, category, key)` | **certain** |
| Green footer bar | `api.sendOverShopInfo(id, text)` — the shop's own info line | **probable** (it is the only per-player shop text channel; the green styling is Bloxd's) |
| Coin counter, bottom left | native currency: `api.getCurrencyAmount(id,"coins")` / `api.setCurrency(id,"coins",{amount, icon:"coins", iconColour:"#e3bd62", persistent:true})` | **certain** — this exact call is in the build |
| Card tilt, painted art, custom fonts | *not exposed by this api* | — |

So: **the structure is native and cheap; the styling is not yours.** Five native fields per card
(`image`, `customTitle`, `description`, `buyButtonText`, `canBuy`) plus one category header is the whole
vocabulary. What you *can* engineer is which cards exist, what they say, which one reads SELECTED, which
are SEALED, and what the green line under them says.

---

## 2. The state machine that makes it feel like the screenshot

The screen has one piece of real state — *which card is selected* — and it is redrawn, not mutated:

```
open(id)   → configureShopCategoryForPlayer(id, cat, {customTitle:"CHOOSE YOUR BINDING", …})
           → for each card: createShopItemForPlayer(id, cat, key, {…,
                 buyButtonText: sealed ? "SEALED" : (sel===key ? "SELECTED" : "SELECT"))
           → openShop(id, false, cat, true)
           → sendOverShopInfo(id, sel ? "You are bound to X." : "Nothing bound yet.")

bought(id, cat, key)
           → if sealed: sendOverShopInfo(id, locked reason); return      // no state change
           → sel = key; save to the player DB
           → rebuild every card (that flip is what turns the gold on)
           → sendOverShopInfo(id, "You are bound to X.")
```

Two details that matter:

- **`canBuy:false` still fires the click.** The campaign relies on this for its confirm-build tiles, so a
  SEALED card is not dead — it is a card that explains why it is sealed.
- **Redraw, don't patch.** There is no "update this item" call in the api; re-registering the same key is
  the update. That is why the campaign rebuilds its whole owner panel on every action.

---

## 3. What this gives the Silksong remake

The screenshot's real gift is that **a mutually-exclusive choice with a persistent status line** is the
shape of three screens Hollowreach already needs:

1. **Choose your binding** — Silkspear vs Silk Snare (and the two post-Glasswright unlocks shown SEALED).
   Today this is a plain menu at a rest. As a card picker it reads like a Silksong crest/vow screen, and
   the green line becomes *"You are bound to Silk Snare."*
2. **Choose your chapter** — the three-chapter cut you just locked in: I · Beneath the Moss,
   II · The Glass and the Bell, III · The Throne of Tomorrow (SEALED · coming soon). This is the cleanest
   use: it makes the chapter structure *visible* for the first time, and the sealed third card is a
   better trailer than any text.
3. **The rest bench** — one category, four cards: Bind / change binding / return to checkpoint / leave.
   A bench that looks like this is a bench people will actually open.

Later, the same component is your shop: Tier 1–4 crates and keys are four cards with `cost` set, and the
gold-selected state becomes "owned".

---

## 4. What I built from it

| File | What it is |
|---|---|
| `HOLLOWREACH_PICKER_LAB_WORLD_CODE.js` | **Paste-able.** A ~4 KB World Code that opens the real picker in an empty test world. One constant swaps BINDINGS ↔ CHAPTERS. Guarded so a refusing api logs once and never takes the tick down. |
| `test_picker_lab.cjs` | **50/50** against a fake api: call order, arguments, per-card states, save/restore, sealed cards, foreign categories, and four "the api is broken" scenarios. |
| `SKILL_PICKER_MOCK.html` | The design bench: native panel (approximate) and target layout side by side, clickable, in both modes, sharing the lab's state machine. |

Run it in an **empty** world — `Campaign 28` has 1,597 bytes of headroom and this lab is ~4 KB, so the
sequence is: feel it in the lab world, then I compress the keepable version (one mode, four cards, no
comments) into Campaign 29 at roughly 1.1–1.4 KB.

---

## 5. Honest limits

- **Not run in Bloxd.** The lab is `node --check` clean and 50/50 against a simulated api, and every call
  it makes is one that already runs in your campaign — but the shop panel's actual pixels, the icon
  rendering, whether `sendOverShopInfo` draws the green bar, and mobile layout are all unverified.
- **`api.openShop`'s 2nd and 4th arguments are unknown.** The build calls `openShop(id, false, category,
  true)` everywhere and `openShop(id, false, category, false)` once. I copy the working form rather than
  guess semantics.
- **No photographs, no tilt, no fonts.** If the painted cards are the point, that look lives in the lobby
  plugin layer, not in World Code.
- **`image` names are icons.** The four I chose (Diamond Sword, Shears, Knight Sword, Black Wool) are names
  the campaign already passes, so they should resolve; a long tail of icon names is undocumented, so keep
  a fallback label in the title.
