/**
 * src/rooms/ch1.js — Chapter I as eight room modules.
 *
 * The room DATA below is not invented: it was exported from Campaign 35's own decoded room table
 * (research/ch1_rooms.json) — names, widths, bounds, enemy ids/positions, npcs, rests, boss flags.
 * The HOOKS are the part the campaign keeps inside its 500 KB file today; here each room owns them,
 * which is the point of the exercise: one room, one block, one file.
 *
 * Every hook receives ctx for exactly one player (see src/rooms/kernel.js). Nothing here reads or
 * writes another player's state, so eight people can be in these eight rooms at the same time.
 */
(function (root) {
  "use strict";

  var BOSS_HP = { 1: 60, 2: 120, 3: 90, 7: 150, 8: 180 };
  var EPILOGUE_TICKS = 400;      // 20 s at 20 tps, same length as the campaign's opening scene

var CH1_DATA = [
  {"id":"C1R1","slug":"fall","name":"Where the Cage Fell","chapter":1,"w":64,"bounds":[[-2,-12,-28],[65,26,3]],"enemies":[{"id":"fall0","kind":"crawler","x":33,"y":0},{"id":"fall1","kind":"crawler","x":46,"y":1}],"boss":0,"npc":true,"rest":true,"inscription":false,"next":"C1R2"},
  {"id":"C1R2","slug":"ascent","name":"The Mossveil Ascent","chapter":1,"w":76,"bounds":[[-1,-12,-28],[77,35,3]],"enemies":[{"id":"ascent0","kind":"crawler","x":20,"y":1},{"id":"ascent1","kind":"flyer","x":44,"y":5},{"id":"ascent2","kind":"crawler","x":56,"y":3}],"boss":0,"npc":false,"rest":false,"inscription":false,"next":"C1R3"},
  {"id":"C1R3","slug":"rain","name":"The Rainwell","chapter":1,"w":78,"bounds":[[-1,-12,-28],[79,31,3]],"enemies":[{"id":"rain0","kind":"crawler","x":20,"y":-1},{"id":"rain1","kind":"flyer","x":44,"y":3},{"id":"rain2","kind":"guard","x":56,"y":1}],"boss":0,"npc":false,"rest":false,"inscription":false,"next":"C1R4"},
  {"id":"C1R4","slug":"shelter","name":"Pilgrim’s Shelter","chapter":1,"w":48,"bounds":[[0,-6,-17],[49,26,3]],"enemies":[],"boss":0,"npc":true,"rest":true,"inscription":false,"next":"C1R5"},
  {"id":"C1R5","slug":"causeway","name":"The Broken Causeway","chapter":1,"w":78,"bounds":[[-1,-15,-28],[78,33,3]],"enemies":[{"id":"causeway0","kind":"guard","x":23,"y":0},{"id":"causeway1","kind":"crawler","x":36,"y":0},{"id":"causeway2","kind":"guard","x":51,"y":0},{"id":"causeway3","kind":"flyer","x":69,"y":0}],"boss":0,"npc":false,"rest":false,"inscription":false,"next":"C1R6"},
  {"id":"C1R6","slug":"seamer_rest","name":"The Carrying Arch","chapter":1,"w":40,"bounds":[[0,-8,-18],[40,26,3]],"enemies":[],"boss":0,"npc":false,"rest":true,"inscription":true,"next":"C1R7"},
  {"id":"C1R7","slug":"seamer","name":"The Brass Seamer","chapter":1,"w":40,"bounds":[[0,-8,-15],[40,26,3]],"enemies":[],"boss":1,"npc":false,"rest":false,"inscription":false,"next":"C1R8","chapterEnd":true},
  {"id":"C1R8","slug":"opening_scene","name":"The Fallen Cage · Court Viaduct","chapter":1,"w":44,"bounds":[[1,-7,-13],[39,19,2]],"enemies":[],"boss":0,"npc":false,"rest":false,"inscription":false,"next":null}
];

  function makeRoom(d) {
    var room = {
      id: d.id, slug: d.slug, chapter: d.chapter, name: d.name,
      bounds: d.bounds, spawn: [6, 2, 0],
      boss: d.boss || 0, next: d.next, chapterEnd: !!d.chapterEnd,

      enter: function (ctx) {
        var s = ctx.state;
        s.enemies = (d.enemies || []).map(function (e) {
          return { id: e.id, kind: e.kind, x: e.x, y: e.y, hp: 3, alive: true };
        });
        s.total = s.enemies.length;
        s.cleared = s.enemies.length === 0;
        s.npcSpoke = false;
        s.rested = false;
        if (d.boss) s.boss = { hp: BOSS_HP[d.boss] || 60, max: BOSS_HP[d.boss] || 60, alive: true };
        if (d.slug === "opening_scene") s.epilogue = 0;   // the bookend replays here
        if (s.total) ctx.say(d.name + " · " + s.total + " hostiles");
      },

      tick: function (ctx) {
        var s = ctx.state;
        if (!s.cleared && s.enemies.every(function (e) { return !e.alive; })) {
          s.cleared = true;
          ctx.say("The door unseals.");
        }
        if (d.slug === "opening_scene" && s.epilogue !== null) {
          s.epilogue += 1;
          if (s.epilogue >= EPILOGUE_TICKS) {
            s.epilogue = null;
            ctx.finish("CHAPTER I COMPLETE · the Fallen Cage remembered. Back to the lobby.");
            ctx.leave();      // frees the lane for the next runner
          }
        }
      },

      exit: function (ctx) { ctx.state.leftMid = true; },

      actions: {
        // a hit on one enemy in this player's own copy of the room
        hit: function (ctx, id) {
          var s = ctx.state, e = null;
          for (var i = 0; i < s.enemies.length; i++) if (s.enemies[i].id === id) e = s.enemies[i];
          if (!e || !e.alive) return false;
          e.hp -= 1;
          if (e.hp <= 0) { e.alive = false; ctx.kill(); }
          if (s.enemies.every(function (q) { return !q.alive; })) s.cleared = true;
          return e.alive;
        },
        // the door
        cross: function (ctx) {
          var s = ctx.state;
          if (!s.cleared) { ctx.say("Door sealed · clear the room.", "red"); return false; }
          if (s.boss && s.boss.alive) { ctx.say("The Seamer stands in the way.", "red"); return false; }
          if (!d.next) { ctx.say("The road ends here.", "red"); return false; }
          if (d.chapterEnd) { ctx.say("The Fallen Cage opens."); }
          return ctx.advance(d.next);
        },
        // the boss
        strike: function (ctx, amount) {
          var s = ctx.state;
          if (!s.boss || !s.boss.alive) return false;
          s.boss.hp -= (amount || 5);
          if (s.boss.hp <= 0) {
            s.boss.alive = false; s.boss.hp = 0;
            ctx.kill();
            ctx.say("BOSS DOWN · the chapter door opens.", "gold");
          }
          return s.boss.hp;
        },
        rest: function (ctx) {
          if (!d.rest) return false;
          ctx.state.rested = true;
          ctx.say("Checkpoint set.");
          return true;
        },
        speak: function (ctx) {
          if (!d.npc) return false;
          ctx.state.npcSpoke = true;
          return true;
        }
      }
    };
    return room;
  }

  var CH1 = { chapter: 1, id: "ch1", rooms: CH1_DATA.map(makeRoom) };
  CH1.byId = {};
  CH1.rooms.forEach(function (r, i) { r.index = i; CH1.byId[r.id] = r; });

  var mod = { CH1: CH1, makeRoom: makeRoom, BOSS_HP: BOSS_HP, EPILOGUE_TICKS: EPILOGUE_TICKS };
  if (typeof module !== "undefined" && module.exports) module.exports = mod;
  root.HRChapter1 = mod;
})(typeof globalThis !== "undefined" ? globalThis : this);
