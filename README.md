# Chapter I · Beneath the Moss — code block placement

One block per room, eight rooms, one chapter. Each block is small on purpose: it hands the request
to the kernel and gets out of the way.

## Where to put them

Lane geometry (from `src/rooms/kernel.js`, derived from the room bounds so two players in the same
room can never share space):

* lane origin `[0, 64, 0]`
* lane width **88** blocks, lane depth **39**
* lanes **8** — that is eight simultaneous runners

Room `i` in lane `L` sits at:

```
x = 0 + L*88 + 6
y = 64 + 2
z = 0 - i*39
```

`schema` blocks in `blocks/ch1/` each carry their own eight lane positions in the
header, so you can place lane 0 first and clone the rest.

## The rooms

| id | name | file | size | boss |
|---|---|---|--:|---|
| C1R1 | Where the Cage Fell | `blocks/ch1/C1R1_fall.js` | 1130 | – |
| C1R2 | The Mossveil Ascent | `blocks/ch1/C1R2_ascent.js` | 1146 | – |
| C1R3 | The Rainwell | `blocks/ch1/C1R3_rain.js` | 1132 | – |
| C1R4 | Pilgrim’s Shelter | `blocks/ch1/C1R4_shelter.js` | 1150 | – |
| C1R5 | The Broken Causeway | `blocks/ch1/C1R5_causeway.js` | 1154 | – |
| C1R6 | The Carrying Arch | `blocks/ch1/C1R6_seamer_rest.js` | 1150 | – |
| C1R7 | The Brass Seamer | `blocks/ch1/C1R7_seamer.js` | 1148 | yes |
| C1R8 | The Fallen Cage · Court Viaduct | `blocks/ch1/C1R8_opening_scene.js` | 1178 | – |

## Wiring it up

1. Paste `src/rooms/kernel.js` and `src/rooms/ch1.js` into World Code (F8), in that order.
2. Create the host bridge once:

```js
var HR = HRRooms.createKernel({
  rooms: HRChapter1.CH1.rooms,
  host: {
    setPosition: function (pid, p) { api.setPosition(pid, p[0], p[1], p[2]) },
    getPosition: function (pid) { return api.getPosition(pid) },
    send:        function (pid, t, c) { api.sendMessage(pid, t, { color: c || "white" }) },
    log:         function (t) { console.log(t) },
    getDb:       function (pid, k) { return api.getPlayerDbValue(pid, k) },
    setDb:       function (pid, k, v) { api.setPlayerDbValue(pid, k, v) }
  }
});
onWorldTick = function () { HR.tick(1) };   // or api.onWorldTick, per the callback docs
```

3. Drop the eight blocks in, one per room, at the coordinates in their headers.
4. Click one. The player gets a lane, the kernel moves them into their own copy of that room.

## What each block does

```
api.setPlayerDbValue(playerId, "hr_room_req", '{"room":"C1R3",...}')
```

Nothing else. No room logic in the block: that lives in `src/rooms/ch1.js` where it can be tested
(`node tools/test_rooms.cjs` — 48 checks, 8 players at once).
