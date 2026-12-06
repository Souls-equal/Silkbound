// =============================================================================
// HOLLOWREACH · Chapter I · Beneath the Moss · C1R7 "The Brass Seamer"
// Room 7 of 8. Bloxd code block — place it at one of these points:
//   lane 0  →  [6, 66, -234]
//   lane 1  →  [94, 66, -234]
//   lane 2  →  [182, 66, -234]
//   lane 3  →  [270, 66, -234]
//   lane 4  →  [358, 66, -234]
//   lane 5  →  [446, 66, -234]
//   lane 6  →  [534, 66, -234]
//   lane 7  →  [622, 66, -234]
//
// Clicking it runs for the clicking player only. It does not run the room: it drops a
// ticket that the kernel picks up on its next tick, so eight players can trigger eight
// different rooms at the same moment.
// =============================================================================
var ROOM35 = "C1R7";
try {
  api.setPlayerDbValue(playerId, "hr_room_req",
    JSON.stringify({ room: ROOM35, lane: null, at: typeof api.now === "function" ? api.now() : 0 }));
  api.sendMessage(playerId, "The Brass Seamer · entering", { color: "lightBlue" });
} catch (e) {
  api.sendMessage(playerId, "Hollowreach kernel is not running in this world.", { color: "red" });
}
