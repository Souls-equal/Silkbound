# Ranking research — gossip leaderboard (PbLb / RLS / PbRls)

Source: Discord open-source drops + github.com/bloxdguyYT/PbRls (Kinetix_ RLS, CC BY 4.0; bloxdguy PbLb/PbRls).
Screenshot (uploads/image-45.png): RLS text board + person podium in a custom lobby. Renders as claimed.

## The trick (the part worth stealing)

No global db exists, so the top-N list travels IN PLAYERS. Every player-DB and the
lobby-DB hold the same "LB" string: `"name value [skin...],..."`. On join and on rank:
merge carried + lobby lists, dedupe by name, sort, truncate to N, write back to the
lobby AND every player present. Carriers spread the best-known list lobby to lobby —
eventual consistency in hours/days depending on traffic. This is the only cross-lobby
ranking Bloxd allows. Verdict: correct approach, rebuild the core ourselves (~40 lines,
no exports — we paste single-file).

Display techniques worth stealing: invisible BloxdBlock + nameTagInfo rows for the text
board; Person mesh + getPlayerCosmetic textures for the podium bodies; INTERNAL_MESH
trophies; lobbyLeaderboardValues for the lobby player list.

## Bugs / traps in the pasted code (do not paste as-is)

1. PbLb v1.0 `updLb`: `for (ids of ...)` writes `api.setPlayerDbValue(id, ...)` — `id`,
   not `ids`. Only the joiner gets the list. v1.2 fixes it. Never use v1.0.
2. Identity by display NAME. Key by playerDbId instead, store the name alongside.
3. No expiry: a rich quitter stays #1 forever (entries only change when re-ranked).
   Needs timestamp/decay or monotonic scores (see below).
4. The tick example ranks EVERY player EVERY tick = db-write spam at 20 Hz. This is
   exactly what killed our clicks. Throttle (≥5 s) + broadcast only when top-N changes.
5. `getLb` returns a string in v1.0, an array in v1.2. v1.2 only.
6. Names stored raw (`player+" "+value`) but split on space — a spaced name corrupts
   the row. Escape names (their E() only covers skin parts).
7. PbRls `updateLbNts` loops to topPC but the list holds LS=3 → rows 4+ show NONE.
   Raise LS together with topPC (costs db bytes).
8. `deleteAllEntities` scans the whole world rect; fine at init, never per tick.
   Re-paste ghosts need our stamp discipline, not just this.
9. RLS (non-public) ranks present players only — always fresh, per-lobby only.
   Honest complement: local "richest HERE" board + gossip "richest KNOWN" hall.

## The design question that matters: WHAT score?

Live wealth (coins/thread) ghosts: transfer to an alt and the board still shows the
old name until they're re-ranked (their own Q&A admits the shape of this). Honest
scores are MONOTONIC and non-transferable: lifetime thread earned, crates opened,
lifetime coins earned. Recommendation: rank lifetime-earned; show live wealth second.

## NATIVE Leaderboard mesh entity (screenshot 2) — proven UNFEEDABLE from World Code

Decompiled the renderer from .docs/js9.js (2026-11-09 client):

- Engine-rendered board: `TOP ${N} / ALL TIME` header (N is an engine constant, NOT
  in LeaderboardOpts — the screenshot shows 25, and no count option exists), title,
  RANK/PLAYER/score columns, YOUR RANK footer, per-viewer highlight, empty state
  ("No scores yet. Be the first on the board!").
- Data is engine-pushed: client subscribes `leaderboardTop|<name>` + per-viewer
  `leaderboardAround`. Server message carries `{category, timeframe, data}`;
  timeframes Today / This week / All Time exist engine-side; the mesh board shows ALL TIME.
- Grepped the ENTIRE API reference (95 KB, A–Z): zero score-submission methods, zero
  leaderboard methods. Full changelog: zero entries. CALLBACKS/CLIENT_OPTIONS/
  ENTITY_SETTINGS: only the LOBBY sidebar system (lobbyLeaderboardInfo/Values/Tags).
- Conclusion: named-leaderboard scores can only come from Studio-side config
  (/studio/leaderboard exists in the website bundle). World Code can SPAWN the board
  but cannot FEED it. If Studio binds a leaderboard to a player-DB key, the dream
  stack is: we write db values -> engine aggregates globally -> native board renders.
  UNVERIFIED — needs someone with Studio access to look.

## The fork for Hollowreach

A. Native look (screenshot 2): user wires scores in Studio; we provide db keys +
   spawn code. TOP 25 fixed, ALL TIME. Zero custom display code.
B. Custom gossip boards (screenshot 1 style): we build everything — gossip core,
   playtime tracker, top-10 text boards via invisible mesh + nameTagInfo. Proven
   pattern (PbRls), our discipline (throttle + change-detect + timestamps/expiry).

Third thing, not a shop board: a Hall corner (podium + text board) placed by owner
command like marks. Our rules apply: throttle + change-detect, fail open (no data →
NONE, no crash), chained tick/join, full suite. Score source: steward save + wallet
(read-only, as the guide does).

## Turn 52 correction — the notes already had the answer

Line 14 above ("Person mesh + getPlayerCosmetic", "lobbyLeaderboardValues") recorded
both techniques and Turn 49 still shipped "no World Code score API". The user called
it: the G-menu lobby leaderboard IS World-Code-writable (columns via the
`lobbyLeaderboardInfo` client option, values via the `lobbyLeaderboardValues` entity
setting), the decompiled client renders real avatars in its name column, and Person
meshes wear live cosmetic reads. Only the physical 3D Leaderboard mesh
(`leaderboardTop`) is Studio-fed. Both techniques are now built (hall `-d`).
