// =============================================================================================
// HOLLOWREACH — CHAPTER I WORLD CODE
// =============================================================================================
// Eight rooms, five guardians, one chapter door: fall → ascent → rain → shelter → causeway →
// seamer rest → the Brass Seamer. The prologue (opening_scene) is the bookend.
//
// This file is generated. Source of truth: HOLLOWREACH_CAMPAIGN_35_CHAPTER1.js
//   node tools/clean_campaign.cjs <in> <out>    flatten + format
//   node tools/equiv.cjs <in> <out>            prove nothing changed
//
// WHAT IT DOES, IN ORDER
//   1. inflate the room table   F_PACK / F_META (base64 + inflate) → F_ROOMS
//   2. build every lane         fPrepare, one room per job, ~2,300 ticks total, once, before play
//   3. play                     tick → input handlers → glTickPlayer → glEnemyTick → HUD
//   4. save                     n27_* — native player DB, verified by read-back
//
// WHERE TO LOOK
//     5511  tick                     the whole game runs from here
//    17587  playerCommand            chat commands: /game plan|build|play|save
//     5371  onPlayerLeave            save on exit
//     9111  onPlayerClick            mouse down
//     9129  onPlayerClickUp          mouse up
//     9055  onPlayerPressedButton    key down
//     9048  onPlayerAttemptAltAction right click
//      644  fPrepare                 builds the next room
//    17476  fRoomReady               room is built, spawn actors
//    15760  fActorsClear             enemies dead, open the door
//     9202  fDoorBuild               door meshes
//     9287  fDoorTick                door animation
//     8851  glHud                    every HUD element
//     9132  glTickPlayer             player movement and combat, per tick
//     9675  glEnemyTick              enemy AI, per tick
//     8189  brVictory                boss defeated
//    17430  fRequest                 move a player to a room
//     6089  fLeave                   tear a room down
//    17399  n27_save                 campaign save (write + verify)
//    17321  n27_payload              campaign save (shape)
//
// 674 top-level definitions. Formatted from 515,593 bytes of
// patch-layered source; wrapper chains that could be inlined safely have been inlined. Chains that
// could not are still layered and are listed by tools/flatten_layers.cjs --verbose.
// =============================================================================================

// HOLLOWREACH CAMPAIGN 35 - CHAPTER I. Eight rooms, one boss, prologue bookend.
// Generated from Campaign 28 by patch_campaign35.py. Room geometry untouched.
// Run tools/hr_test.cjs before shipping.
var TINF_OK = 0;
var TINF_DATA_ERROR = -3;
function Tree() {
  this.table = new Uint16Array(16);
  this.trans = new Uint16Array(288);
}
function Data(source, dest) {
  this.source = source;
  this.sourceIndex = 0;
  this.tag = 0;
  this.bitcount = 0;
  this.dest = dest;
  this.destLen = 0;
  this.ltree = new Tree();
  this.dtree = new Tree();
}
var sltree = new Tree();
var sdtree = new Tree();
var length_bits = new Uint8Array(30);
var length_base = new Uint16Array(30);
var dist_bits = new Uint8Array(30);
var dist_base = new Uint16Array(30);
var clcidx = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var code_tree = new Tree();
var lengths = new Uint8Array(288 + 32);
function tinf_build_bits_base(bits, base, delta, first) {
  var i, sum;
  for (i = 0; i < delta; ++i) bits[i] = 0;
  for (i = 0; i < 30 - delta; ++i) bits[i + delta] = (i / delta) | 0;
  for (sum = first, i = 0; i < 30; ++i) {
    base[i] = sum;
    sum += 1 << bits[i];
  }
}
function tinf_build_fixed_trees(lt, dt) {
  var i;
  for (i = 0; i < 7; ++i) lt.table[i] = 0;
  lt.table[7] = 24;
  lt.table[8] = 152;
  lt.table[9] = 112;
  for (i = 0; i < 24; ++i) lt.trans[i] = 256 + i;
  for (i = 0; i < 144; ++i) lt.trans[24 + i] = i;
  for (i = 0; i < 8; ++i) lt.trans[24 + 144 + i] = 280 + i;
  for (i = 0; i < 112; ++i) lt.trans[24 + 144 + 8 + i] = 144 + i;
  for (i = 0; i < 5; ++i) dt.table[i] = 0;
  dt.table[5] = 32;
  for (i = 0; i < 32; ++i) dt.trans[i] = i;
}
var offs = new Uint16Array(16);
function tinf_build_tree(t, lengths, off, num) {
  var i, sum;
  for (i = 0; i < 16; ++i) t.table[i] = 0;
  for (i = 0; i < num; ++i) t.table[lengths[off + i]]++;
  t.table[0] = 0;
  for (sum = 0, i = 0; i < 16; ++i) {
    offs[i] = sum;
    sum += t.table[i];
  }
  for (i = 0; i < num; ++i) {
    if (lengths[off + i]) t.trans[offs[lengths[off + i]]++] = i;
  }
}
function tinf_getbit(d) {
  if (!d.bitcount--) {
    d.tag = d.source[d.sourceIndex++];
    d.bitcount = 7;
  }
  var bit = d.tag & 1;
  d.tag >>>= 1;
  return bit;
}
function tinf_read_bits(d, num, base) {
  if (!num) return base;
  while (d.bitcount < 24) {
    d.tag |= d.source[d.sourceIndex++] << d.bitcount;
    d.bitcount += 8;
  }
  var val = d.tag & (65535 >>> (16 - num));
  d.tag >>>= num;
  d.bitcount -= num;
  return val + base;
}
function tinf_decode_symbol(d, t) {
  while (d.bitcount < 24) {
    d.tag |= d.source[d.sourceIndex++] << d.bitcount;
    d.bitcount += 8;
  }
  var sum = 0,
    cur = 0,
    len = 0;
  var tag = d.tag;
  do {
    cur = 2 * cur + (tag & 1);
    tag >>>= 1;
    ++len;
    sum += t.table[len];
    cur -= t.table[len];
  } while (cur >= 0);
  d.tag = tag;
  d.bitcount -= len;
  return t.trans[sum + cur];
}
function tinf_decode_trees(d, lt, dt) {
  var hlit, hdist, hclen;
  var i, num, length;
  hlit = tinf_read_bits(d, 5, 257);
  hdist = tinf_read_bits(d, 5, 1);
  hclen = tinf_read_bits(d, 4, 4);
  for (i = 0; i < 19; ++i) lengths[i] = 0;
  for (i = 0; i < hclen; ++i) {
    var clen = tinf_read_bits(d, 3, 0);
    lengths[clcidx[i]] = clen;
  }
  tinf_build_tree(code_tree, lengths, 0, 19);
  for (num = 0; num < hlit + hdist;) {
    var sym = tinf_decode_symbol(d, code_tree);
    switch (sym) {
      case 16:
        var prev = lengths[num - 1];
        for (length = tinf_read_bits(d, 2, 3); length; --length) {
          lengths[num++] = prev;
        }
        break;
      case 17:
        for (length = tinf_read_bits(d, 3, 3); length; --length) {
          lengths[num++] = 0;
        }
        break;
      case 18:
        for (length = tinf_read_bits(d, 7, 11); length; --length) {
          lengths[num++] = 0;
        }
        break;
      default:
        lengths[num++] = sym;
        break;
    }
  }
  tinf_build_tree(lt, lengths, 0, hlit);
  tinf_build_tree(dt, lengths, hlit, hdist);
}
function tinf_inflate_block_data(d, lt, dt) {
  while (1) {
    var sym = tinf_decode_symbol(d, lt);
    if (sym === 256) {
      return TINF_OK;
    }
    if (sym < 256) {
      d.dest[d.destLen++] = sym;
    } else {
      var length, dist, offs;
      var i;
      sym -= 257;
      length = tinf_read_bits(d, length_bits[sym], length_base[sym]);
      dist = tinf_decode_symbol(d, dt);
      offs = d.destLen - tinf_read_bits(d, dist_bits[dist], dist_base[dist]);
      for (i = offs; i < offs + length; ++i) {
        d.dest[d.destLen++] = d.dest[i];
      }
    }
  }
}
function tinf_inflate_uncompressed_block(d) {
  var length, invlength;
  var i;
  while (d.bitcount > 8) {
    d.sourceIndex--;
    d.bitcount -= 8;
  }
  length = d.source[d.sourceIndex + 1];
  length = 256 * length + d.source[d.sourceIndex];
  invlength = d.source[d.sourceIndex + 3];
  invlength = 256 * invlength + d.source[d.sourceIndex + 2];
  if (length !== (~invlength & 65535)) return TINF_DATA_ERROR;
  d.sourceIndex += 4;
  for (i = length; i; --i) d.dest[d.destLen++] = d.source[d.sourceIndex++];
  d.bitcount = 0;
  return TINF_OK;
}
function tinf_uncompress(source, dest) {
  var d = new Data(source, dest);
  var bfinal, btype, res;
  do {
    bfinal = tinf_getbit(d);
    btype = tinf_read_bits(d, 2, 0);
    switch (btype) {
      case 0:
        res = tinf_inflate_uncompressed_block(d);
        break;
      case 1:
        res = tinf_inflate_block_data(d, sltree, sdtree);
        break;
      case 2:
        tinf_decode_trees(d, d.ltree, d.dtree);
        res = tinf_inflate_block_data(d, d.ltree, d.dtree);
        break;
      default:
        res = TINF_DATA_ERROR;
    }
    if (res !== TINF_OK) throw new Error("Data error");
  } while (!bfinal);
  if (d.destLen < d.dest.length) {
    if (typeof d.dest.slice === "function") return d.dest.slice(0, d.destLen);
    else return d.dest.subarray(0, d.destLen);
  }
  return d.dest;
}
tinf_build_fixed_trees(sltree, sdtree);
tinf_build_bits_base(length_bits, length_base, 4, 3);
tinf_build_bits_base(dist_bits, dist_base, 2, 1);
length_bits[28] = 0;
length_base[28] = 258;
var F_NAMES = [
  "Stone Bricks",
  "Cracked Stone Bricks",
  "Mossy Stone Bricks",
  "Messy Stone",
  "Mossy Messy Stone",
  "Dark Green Bricks",
  "Andesite Bricks",
  "Diorite Bricks",
  "Smooth Stone",
  "Sandstone Bricks",
  "Smooth Sandstone",
  "Red Sandstone Bricks",
  "Pine Wood Planks",
  "Pine Log",
  "Block of Gold",
  "Block of Iron",
  "Red Wool",
  "Purple Wool",
  "Black Concrete",
  "Pine Leaves",
  "Bookshelf",
  "Cyan Glass",
  "Yellow Glass",
  "Orange Glass",
  "Cobweb",
  "Grass Block",
  "Green Stone",
  "Water",
];
var F_META =
  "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";
var F_META_SIZE = 21025;
var F_PACK = [
  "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",
];
function fUnpackMetadata(s, size) {
  s = s || F_META;
  size = size || F_META_SIZE;
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    arr = new Uint8Array(Math.floor((s.length * 3) / 4)),
    n = 0,
    bits = 0,
    val = 0;
  for (var j = 0; j < s.length; j++) {
    var k = chars.indexOf(s[j]);
    if (k < 0) continue;
    val = (val << 6) | k;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      arr[n++] = (val >>> bits) & 255;
    }
  }
  var bytes = tinf_uncompress(arr.subarray(0, n), new Uint8Array(size)),
    out = [];
  for (var a = 0; a < bytes.length; a += 1024)
    out.push(String.fromCharCode.apply(null, bytes.subarray(a, Math.min(bytes.length, a + 1024))));
  return JSON.parse(out.join(""));
}
var F_ROOMS = fUnpackMetadata();
F_META = null;
var FN = {
  t: 0,
  state: "idle",
  owner: null,
  origin: null,
  slots: [],
  active: -1,
  room: 0,
  job: null,
  plan: null,
  seq: 0,
  run: null,
  save: null,
  errors: [],
  progress: 0,
  prepared: 0,
  allReady: false,
  waitSince: 0,
};
var SH = { state: "idle", origin: null, tick: 0, journal: 0 };
var SH_META = { version: "hollowreach-two-chapters-polish-04" };
var GL_SOLIDS = F_ROOMS[0].solids;
function shTry(f, alt) {
  try {
    return f();
  } catch (e) {
    return alt;
  }
}
function shMsg(id, s) {
  try {
    api.sendMessage(id, s, { color: "#dbd5bd" });
  } catch (e) {}
}
function shOwner(id) {
  var o = shTry(function () {
      return api.ownerDbId;
    }, null),
    d = shTry(function () {
      return api.getPlayerDbId(id);
    }, null);
  return o !== null && o !== undefined && d !== null && d !== undefined && String(o) === String(d);
}
function shPoint(a) {
  return [SH.origin[0] + a[0], SH.origin[1] + a[1], SH.origin[2] + a[2]];
}
function fIndex(id) {
  for (var i = 0; i < F_ROOMS.length; i++) if (F_ROOMS[i].id === id) return i;
  throw Error("Unknown room " + id);
}
function p03_fBase(slot) {
  return [FN.origin[0] + (slot % 8) * 112, FN.origin[1], FN.origin[2] - Math.floor(slot / 8) * 96];
}
function fBounds(slot, rid) {
  var b = F_ROOMS[rid].bounds,
    a = fBase(slot);
  return [
    [a[0] + b[0][0] - 2, a[1] + b[0][1] - 2, a[2] + b[0][2] - 2],
    [a[0] + b[1][0] + 1, a[1] + b[1][1] + 1, a[2] + 6],
  ];
}
function fInside(p, b, pad) {
  return (
    p[0] >= b[0][0] - pad &&
    p[0] <= b[1][0] + pad &&
    p[1] >= b[0][1] - pad &&
    p[1] <= b[1][1] + pad &&
    p[2] >= b[0][2] - pad &&
    p[2] <= b[1][2] + pad
  );
}
function fOthers(slot, rid) {
  var ids = api.getPlayerIds(),
    b = fBounds(slot, rid);
  for (var i = 0; i < ids.length; i++) if (fInside(api.getPosition(ids[i]), b, 1)) return ids[i];
  return null;
}
function fDecode(i) {
  var s = F_PACK[i],
    chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    arr = new Uint8Array(Math.floor((s.length * 3) / 4)),
    n = 0,
    bits = 0,
    val = 0;
  for (var j = 0; j < s.length; j++) {
    var k = chars.indexOf(s[j]);
    if (k < 0) continue;
    val = (val << 6) | k;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      arr[n++] = (val >>> bits) & 255;
    }
  }
  return tinf_uncompress(arr.subarray(0, n), new Uint8Array(F_ROOMS[i].rawBytes));
}
function fRect(raw, pos) {
  return [
    raw[pos] - 4,
    raw[pos + 1] - 32,
    raw[pos + 2] - 32,
    raw[pos + 3],
    raw[pos + 4],
    raw[pos + 5],
    raw[pos + 6] & 31,
    raw[pos + 6] >> 5,
  ];
}
function fVol(r) {
  return r[3] * r[4] * r[5];
}
function fCell(r, n, b) {
  var z = n % r[5],
    y = Math.floor(n / r[5]) % r[4],
    x = Math.floor(n / (r[5] * r[4]));
  return [b[0] + r[0] + x, b[1] + r[1] + y, b[2] + r[2] + z];
}
function fWrite(r, b, name) {
  var v = fVol(r);
  if (v < 1 || v > 128 || v > 360) throw Error("Write volume guard " + v);
  api.setBlockRect(
    [b[0] + r[0], b[1] + r[1], b[2] + r[2]],
    [b[0] + r[0] + r[3] - 1, b[1] + r[1] + r[4] - 1, b[2] + r[2] + r[5] - 1],
    name,
  );
}
function fScan(j, slot, rid) {
  var room = F_ROOMS[rid],
    base = fBase(slot),
    reads = 0;
  if (!j.scanRaw) {
    j.scanRaw = fDecode(rid);
    j.scanPos = 0;
    j.scanCell = 0;
    j.scan = 0;
    j.scanRegion = 0;
    var hi = 0;
    for (var i = 0; i < room.solids.length; i++) hi = Math.max(hi, room.solids[i][2]);
    j.corridor = [room.w + 4, hi + 18, 17];
  }
  while (j.scanRegion === 0 && j.scanPos < j.scanRaw.length && reads < 512) {
    var r = fRect(j.scanRaw, j.scanPos),
      v = fVol(r);
    while (j.scanCell < v && reads < 512) {
      var a = fCell(r, j.scanCell, base);
      if (fRead(a[0], a[1], a[2]) !== "Air")
        throw Error("Occupied build footprint at " + a.join(",") + ". No terrain will be erased.");
      j.scanCell++;
      reads++;
    }
    if (j.scanCell === v) {
      j.scanCell = 0;
      j.scanPos += 7;
    }
  }
  if (j.scanPos === j.scanRaw.length) j.scanRegion = 1;
  var dims = j.corridor,
    total = dims[0] * dims[1] * dims[2];
  while (j.scanRegion === 1 && j.scan < total && reads < 512) {
    var n = j.scan,
      x = base[0] - 2 + (n % dims[0]),
      y = base[1] - 9 + (Math.floor(n / dims[0]) % dims[1]),
      z = base[2] + Math.floor(n / (dims[0] * dims[1]));
    if (fRead(x, y, z) !== "Air")
      throw Error(
        "Occupied play/camera corridor at " + [x, y, z].join(",") + ". No terrain will be erased.",
      );
    j.scan++;
    reads++;
  }
  FN.progress =
    j.scanRegion === 0 ? (j.scanPos / j.scanRaw.length) * 0.35 : 0.35 + (j.scan / total) * 0.65;
  return j.scanRegion === 1 && j.scan === total;
}
function fClearStep(j) {
  var old = j.old,
    raw = j.raw,
    b = fBase(j.slot),
    reads = 0,
    writes = 0,
    volume = 0,
    limit = old.journal;
  while (j.pos < limit && reads < 256 && writes < 6) {
    var r = fRect(raw, j.pos),
      v = fVol(r),
      name = F_NAMES[r[6]];
    if (!j.cell) {
      if (reads + v > 256 || volume + v > 128) break;
      var all = true;
      for (var n = 0; n < v; n++) {
        var c = fCell(r, n, b);
        if (fRead(c[0], c[1], c[2]) !== name) all = false;
      }
      reads += v;
      if (all) {
        fWrite(r, b, "Air");
        volume += v;
        writes++;
        j.pos += 7;
        continue;
      }
    }
    for (var k = j.cell; k < v && reads < 256 && writes < 6 && volume < 128; k++) {
      var at = fCell(r, k, b),
        got = fRead(at[0], at[1], at[2]);
      reads++;
      if (got === name) {
        api.setBlockRect(at, at, "Air");
        writes++;
        volume++;
      } else if (got !== "Air") {
        FN.preserved = (FN.preserved || 0) + 1;
      }
      j.cell = k + 1;
    }
    if (j.cell >= v) {
      j.cell = 0;
      j.pos += 7;
    }
  }
  return j.pos >= limit;
}
function fRestoreStage() {
  if (!FN.save) return;
  var s = FN.save;
  for (var k in s.opts)
    shTry(
      (function (key) {
        return function () {
          var v = s.opts[key].v;
          fRestoreOption(s.id, key, v);
        };
      })(k),
    );
  shTry(function () {
    api.setPosition(s.id, s.at[0], s.at[1], s.at[2]);
    api.setVelocity(s.id, 0, 0, 0);
  });
  FN.save = null;
}
function fPlan(id, args) {
  if (
    FN.job ||
    GL.p ||
    FN.slots.some(function (s) {
      return !!s;
    })
  )
    throw Error("Leave and remove existing tracked rooms before planning again.");
  var p = api.getPosition(id),
    a = args.length
      ? args.map(Number)
      : [Math.floor(p[0]) + 16, Math.floor(p[1]) + 48, Math.floor(p[2]) - 36];
  if (
    a.length !== 3 ||
    a.some(function (n) {
      return !isFinite(n) || Math.floor(n) !== n || Math.abs(n) > 1e6;
    })
  )
    throw Error("plan [integer X Y Z]");
  for (var i = 0; i < F_NAMES.length; i++)
    if (typeof api.blockNameToBlockId(F_NAMES[i], true) !== "number")
      throw Error("Unsupported native material: " + F_NAMES[i]);
  fPreflight(id);
  FN.owner = id;
  FN.origin = a;
  FN.room = 0;
  FN.plan = null;
  FN.stopped = false;
  FN.job = { phase: "plan", scan: 0 };
  FN.state = "planning";
  shMsg(
    id,
    "Read-only first-room scan. Confirmed build prepares CHAPTER I only - eight rooms - BEFORE play. Retained layout: 8 columns at 112-block spacing, 4 rows at 96-block spacing. No terrain bulldozing.",
  );
}
function fSave(id) {
  if (!FN.save) FN.save = { id: id, at: api.getPosition(id).slice(), opts: {} };
}
function fLoadOption(k, v) {
  if (GL.p) {
    glOption(GL.p, k, v, true);
    return;
  }
  var saved = FN.save;
  if (!saved) {
    if (FN.stopped) return;
    throw Error("Missing loading snapshot; work must be paused before UI changes.");
  }
  var id = saved.id;
  if (!Object.prototype.hasOwnProperty.call(saved.opts, k))
    saved.opts[k] = { v: api.getClientOption(id, k) };
  api.setClientOption(id, k, v);
}
function fStage(slot, rid) {
  if (!GL.p) fSave(FN.owner);
  else GL.p.motionSig = null;
  var b = fBase(slot),
    r = F_ROOMS[rid];
  fLoadOption("speedMultiplier", 0);
  fLoadOption("gravityMultiplier", 0);
  fLoadOption("jumpAmount", 0);
  fLoadOption("invincible", true);
  fLoadOption("cameraPositionOffset", [0, 1.2, 0]);
  fLoadOption("forcedCameraDirection", [0, 0, -1]);
  fLoadOption("playerZoom", 8);
  if (!GL.p || !GL.p.noDeathTint) fLoadOption("cameraTint", [0.025, 0.035, 0.045, 1]);
  api.setPosition(FN.owner, b[0] + r.w / 2, b[1] + 2, b[2] + 12);
  api.setVelocity(FN.owner, 0, 0, 0);
}
function fStart(id, a) {
  if (
    !FN.plan ||
    FN.t > FN.plan.expires ||
    a[2] !== "CONFIRM" ||
    a[3] !== "DISPOSABLE" ||
    a[4] !== FN.plan.token
  )
    throw Error("Use the exact unexpired build command printed by /game plan.");
  if (FN.job || GL.p) throw Error("Task already active");
  FN.plan = null;
  FN.run = {
    visited: {},
    defeated: {},
    cleared: {},
    discoveries: {},
    checkpoint: { room: "fall", x: 4 },
    intro: false,
    finished: false,
    activeTicks: 0,
  };
  FN.prepared = 0;
  FN.allReady = false;
  FN.stopped = false;
  fPrepare(0);
}
function fPrepare(rid) {
  fStage(rid, rid);
  FN.job = {
    phase: "warm",
    until: FN.t + 20,
    slot: rid,
    rid: rid,
    pos: 0,
    scan: 0,
    cell: 0,
    preparing: true,
  };
  FN.state = "preparing";
  FN.waitSince = 0;
  FN.progress = 0;
  fLoadingHud();
}
function baseLoadTick() {
  var j = FN.job;
  if (!j) return;
  if (!shOwner(FN.owner)) throw Error("Verified owner unavailable.");
  if (j.phase === "plan") {
    if (fOthers(0, 0) !== null) throw Error("Player inside planned first room.");
    if (fScan(j, 0, 0)) {
      FN.plan = { token: "G" + ++FN.seq, expires: FN.t + 2400 };
      FN.job = null;
      FN.state = "ready";
      shMsg(
        FN.owner,
        "First room Air verified. All rooms will be separately scanned, built and verified BEFORE play. /game build CONFIRM DISPOSABLE " +
          FN.plan.token,
      );
    }
    return;
  }
  if (j.phase === "arrival") {
    if (FN.t >= j.until) fArrive(j);
    return;
  }
  if (j.phase === "warm") {
    if (FN.t < j.until) return;
    j.phase = "scan";
  }
  var checkRid = j.phase === "clear" ? j.old.rid : j.rid;
  if (fOthers(j.slot, checkRid) !== null)
    throw Error("Player entered the work bounds; move outside and /game resume.");
  if (j.phase === "clear") {
    if (fClearStep(j)) {
      FN.slots[j.slot] = null;
      fNextRemoval(j);
    }
    return;
  }
  if (j.phase === "scan") {
    if (fScan(j, j.slot, j.rid)) {
      j.raw = j.scanRaw;
      j.scanRaw = null;
      j.phase = "build";
      j.pos = 0;
      FN.progress = 0;
      FN.slots[j.slot] = { rid: j.rid, journal: 0, verified: false };
    }
    return;
  }
  var b = fBase(j.slot),
    reads = 0,
    calls = 0,
    volume = 0;
  if (j.phase === "build") {
    while (j.pos < j.raw.length && calls < 6) {
      var r = fRect(j.raw, j.pos),
        v = fVol(r);
      if (reads + v > 256 || volume + v > 128) break;
      for (var n = 0; n < v; n++) {
        var c = fCell(r, n, b);
        if (fRead(c[0], c[1], c[2]) !== "Air") throw Error("Build cell changed after Air scan.");
      }
      reads += v;
      FN.slots[j.slot].journal = j.pos + 7;
      fWrite(r, b, F_NAMES[r[6]]);
      j.pos += 7;
      calls++;
      volume += v;
    }
    FN.progress = j.pos / j.raw.length;
    if (j.pos === j.raw.length) {
      j.phase = "verify";
      j.pos = 0;
    }
    return;
  }
  if (j.phase === "verify") {
    while (j.pos < j.raw.length) {
      var r = fRect(j.raw, j.pos),
        v = fVol(r);
      if (reads + v > 256) break;
      for (var n = 0; n < v; n++) {
        var at = fCell(r, n, b);
        if (fRead(at[0], at[1], at[2]) !== F_NAMES[r[6]])
          throw Error("Verification mismatch at " + at.join(","));
      }
      reads += v;
      j.pos += 7;
    }
    if (j.pos === j.raw.length) {
      FN.slots[j.slot].verified = true;
      FN.prepared++;
      if (j.rid < F_ROOMS.length - 1) fPrepare(j.rid + 1);
      else {
        FN.allReady = true;
        FN.job = null;
        FN.state = "built";
        shMsg(FN.owner, "Chapter I built and verified - eight stages.");
        if (FN.run.intro) fRequest(fIndex(FN.run.checkpoint.room), FN.run.checkpoint.x, false);
        else fRequest(fIndex("opening_scene"), 20, true);
      }
    }
    return;
  }
}
function fNextRemoval(j) {
  FN.slots[j.slot] = null;
  var slot = -1;
  for (var i = 0; i < FN.slots.length; i++)
    if (FN.slots[i]) {
      slot = i;
      break;
    }
  if (slot < 0) {
    FN.job = null;
    FN.state = "idle";
    FN.active = -1;
    FN.allReady = false;
    FN.prepared = 0;
    SH.state = "idle";
    SH.origin = null;
    shMsg(
      FN.owner,
      "remove complete. Exact-matching tracked cells removed; " +
        (FN.preserved || 0) +
        " differing edits preserved.",
    );
    return;
  }
  fStage(slot, slot);
  FN.job = {
    phase: "clear",
    slot: slot,
    rid: slot,
    old: FN.slots[slot],
    raw: fDecode(slot),
    pos: 0,
    cell: 0,
    removing: true,
  };
}
function fRemove(id) {
  fLeave(id);
  FN.stopped = false;
  FN.waitSince = 0;
  FN.plan = null;
  FN.job = null;
  FN.owner = id;
  FN.preserved = 0;
  FN.state = "removing";
  fNextRemoval({ slot: -1 });
  if (!FN.job) fRestoreStage();
}
function labBuildTick() {
  FN.t++;
  if (FN.job && !FN.stopped)
    try {
      fLoadTick();
      FN.waitSince = 0;
      FN.waiting = false;
      if (!FN.job && !GL.p) fRestoreStage();
    } catch (e) {
      var text = String(e);
      if (text.indexOf("CHUNK_WAIT") >= 0) {
        var wj = FN.job,
          wm = [wj.phase, wj.scanPos, wj.scanCell, wj.scan, wj.pos, wj.cell, FN.prepared].join(":");
        if (!FN.waitSince || FN.waitMark15 !== wm) {
          FN.waitSince = FN.t;
          FN.waitMark15 = wm;
        }
        FN.waiting = true;
        if (FN.t - FN.waitSince > 600) {
          FN.stopped = true;
          FN.errors.push("Native chunks made no scan/write progress for 30 seconds: " + text);
          shMsg(
            FN.owner,
            FN.errors[FN.errors.length - 1] +
              " · keep code installed; /game resume or confirmed remove.",
          );
        }
      } else {
        FN.stopped = true;
        FN.errors.push(text);
        if (FN.errors.length > 8) FN.errors.shift();
        shMsg(
          FN.owner,
          "Stopped safely: " +
            text +
            " · /game resume or /game remove CONFIRM DISPOSABLE. Keep this code installed.",
        );
      }
    }
  if (FN.job && FN.t % 10 === 0)
    try {
      fLoadingHud();
    } catch (hudError) {
      FN.stopped = true;
      var message = "Loading HUD: " + String(hudError);
      if (FN.errors.indexOf(message) < 0) {
        FN.errors.push(message);
        shMsg(FN.owner, message + " · work paused; journal retained.");
      }
    }
  if (GL.p && !FN.job && !FN.stopped && GL.p.mode !== "loading") {
    SH.tick++;
    FN.run.activeTicks++;
  }
  BR.t = SH.tick;
}
function fResume() {
  if (FN.job && FN.job.phase !== "plan") {
    fStage(FN.job.slot, FN.job.rid);
    FN.waitSince = 0;
  }
  FN.stopped = false;
  if (GL.p && GL.p.menu) GL.p.menu = null;
}
var GL = { p: null, fx: [], warnings: [], events: [], inputs: 0 };

function glWarn(s) {
  s = String(s);
  if (GL.warnings.indexOf(s) < 0) GL.warnings.push(s);
  if (GL.warnings.length > 12) GL.warnings.shift();
}
function glEvent(s) {
  GL.events.push([SH.tick, s]);
  if (GL.events.length > 12) GL.events.shift();
}
function glMessage(id, s) {
  shMsg(id, "HOLLOWREACH · " + s);
}
function glAt(p) {
  var a = api.getPosition(p.id);
  return [a[0] - SH.origin[0], a[1] - SH.origin[1], a[2] - SH.origin[2]];
}
function glDelete(id) {
  try {
    api.deleteMeshEntity(id);
  } catch (e) {
    glWarn("mesh cleanup: " + e);
  }
}
function glBox(at, size, color) {
  var id = null;
  try {
    id = n11_createMesh(
      "Box",
      {
        width: size[0],
        height: size[1],
        depth: size[2],
        diffuseColor:
          Math.max.apply(null, color) <= 1
            ? color.map(function (n) {
                return n * 255;
              })
            : color,
        emissiveColor: [0, 0, 0],
      },
      "",
      undefined,
      GL.p && GL.p.id,
    );
    if (id === null || id === undefined) throw Error("Mesh allocation rejected");
    api.setPosition(id, SH.origin[0] + at[0], SH.origin[1] + at[1], SH.origin[2] + at[2]);
    return id;
  } catch (e) {
    if (id !== null) glDelete(id);
    glWarn("Target/FX unavailable: " + e);
    return null;
  }
}
function glParticles(at, color, count) {
  color = color.slice();
  if (Math.max.apply(null, color.slice(0, 3)) > 1) for (var ci = 0; ci < 3; ci++) color[ci] /= 255;
  if (color.length < 4) color.push(1);
  try {
    var a = shPoint(at);
    api.playParticleEffect({
      dir1: [-1, -0.2, -1],
      dir2: [1, 1, 1],
      pos1: a,
      pos2: [a[0] + 0.15, a[1] + 0.2, a[2] + 0.15],
      texture: "drift",
      minLifeTime: 0.12,
      maxLifeTime: 0.4,
      minEmitPower: 0.3,
      maxEmitPower: 1,
      minSize: 0.04,
      maxSize: 0.1,
      manualEmitCount: count || 8,
      gravity: [0, -1, 0],
      colorGradients: [{ timeFraction: 0, minColor: color, maxColor: color }],
      velocityGradients: [{ timeFraction: 0, factor: 1, factor2: 1 }],
      blendMode: 1,
    });
  } catch (e) {
    glWarn("Particle cue: " + e);
  }
}
function glLine(a, b, life, color) {
  if (GL.fx.length >= 6) return;
  var dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.sqrt(dx * dx + dy * dy),
    id = glBox(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [Math.max(0.08, len), 0.055, 0.055],
      color || [0.92, 0.91, 0.8],
    );
  if (id === null) return;
  try {
    api.setEntityRotation(id, 0, 0, Math.atan2(dy, dx));
  } catch (e) {
    glWarn("FX rotation: " + e);
  }
  GL.fx.push({ id: id, end: SH.tick + life });
}
function glClearFx() {
  for (var i = 0; i < GL.fx.length; i++) glDelete(GL.fx[i].id);
  GL.fx = [];
}
function glGround(p, at) {
  if (SH.tick < p.jumpLock || p.vy > 0.2) return false;
  var stand = api.getBlockCoordinatesPlayerStandingOn(p.id);
  return !!(stand && stand.length);
}
function glStationary(p, at) {
  return p.ground && Math.abs(p.vx) < 0.4 && Math.abs(at[0] - p.last[0]) < 0.12;
}
function baseEnter(id) {
  if (SH.state !== "built") throw Error("Finish /game plan and confirmed build first.");
  if (GL.p) throw Error("One controller tester at a time. /game leave first.");
  var p = {
    id: id,
    opts: {},
    at: api.getPosition(id).slice(),
    health: api.getHealth(id),
    shield: api.getShieldAmount(id),
    hp: 100,
    silk: 5,
    face: 1,
    vx: 0,
    vy: 0,
    ground: false,
    jumpLock: 0,
    lastGround: -100,
    jumpBuffer: -100,
    keys: {},
    mouse: false,
    last: [5, 0.04, 0.5],
    lastSafe: [5, 0.04, 0.5],
    checkpoint: 5,
    attackReady: 0,
    attackCount: 0,
    dashEnd: 0,
    dashReady: 0,
    bind: null,
    charge: null,
    chargeHeld: false,
    chargeReady: 0,
    silkReady: 0,
    storm: null,
    pogoUsed: false,
    dead: false,
    iframes: SH.tick + 25,
    abilities: false,
    skill: "spear",
    targets: [],
    cameraY: 1.2,
    cameraD: 8,
  };
  GL.p = p;
  try {
    var o = {
      speedMultiplier: 1.12,
      gravityMultiplier: 0.88,
      jumpAmount: FN.jumpPower || 10,
      airJumpCount: 0,
      invincible: true,
      fallDamage: false,
      healthRegenAmount: 0,
      canChange: false,
      canClimbWalls: false,
      canCrouch: false,
      dealingDamageMultiplier: 0,
      useInventory: false,
      canAltAction: true,
      forcedCameraDirection: [0, -0.08, -1],
      forcedCameraDirectionTransitionMs: 0,
      cameraPositionOffset: [0, 1.2, 0],
      cameraRotationOffset: [0, 0, 0],
      cameraRoll: 0,
      playerZoom: 8,
      maxPlayerZoom: 15,
      zoomOutDistance: 12,
      canUseZoomKey: false,
      movementBasedFovScale: 0,
      showBasicMovementControls: false,
      lightingOverride: true,
      ambientLightColourOverride: "#a6b3af",
      skyLightColourOverride: "#d0d9c9",
      fogColourOverride: "#20343a",
      fogChunkDistanceOverride: 4,
      customButtons: glButtons(),
      touchscreenActionButton: "NEEDLE",
    };
    for (var k in o)
      glOption(
        p,
        k,
        o[k],
        [
          "speedMultiplier",
          "gravityMultiplier",
          "jumpAmount",
          "customButtons",
          "invincible",
          "maxHealth",
        ].indexOf(k) >= 0,
      );
    glHealth(p);
    var at = shPoint(p.last);
    api.setPosition(id, at[0], at[1], at[2]);
    api.setVelocity(id, 0, 0, 0);
    glTargets(p);
    glHud(p);
    glMessage(
      id,
      "Hollowreach entered. Q atlas, E interact, B owner controls. Story progress is session-only. Logical mask health is authoritative.",
    );
  } catch (e) {
    baseLeave(id);
    throw e;
  }
}
function baseLeave(id) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  glClearFx();
  for (var i = 0; i < p.targets.length; i++)
    for (var j = 0; j < p.targets[i].parts.length; j++) glDelete(p.targets[i].parts[j]);
  for (var k in p.opts)
    try {
      fRestoreOption(id, k, p.opts[k].v);
    } catch (e) {
      glWarn("Restore " + k + ": " + e);
    }
  try {
    api.setPosition(id, p.at[0], p.at[1], p.at[2]);
    api.setVelocity(id, 0, 0, 0);
  } catch (e) {
    glWarn("Restore player: " + e);
  }
  GL.p = null;
  glMessage(
    id,
    "Saved client options and position restored; native health and shield were not modified. Clean up with /game remove CONFIRM DISPOSABLE before changing code.",
  );
}
function glLOS(a, b) {
  var n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) * 2);
  for (var i = 1; i < n; i++) {
    var t = i / n,
      p = shPoint([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.5]);
    if (!api.isBlockInLoadedChunk(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2]))) return false;
    var name = api.getBlock(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2]));
    if (name !== "Air") return false;
  }
  return true;
}


function baseChargeDown(p) {
  if (!glCan(p) || !p.abilities || p.chargeHeld) return;
  p.chargeHeld = true;
  if (p.bind || SH.tick < p.chargeReady || !glStationary(p, glAt(p))) return;
  p.charge = SH.tick;
  p.chargeAt = glAt(p);
  glEvent("Charge start");
}
function baseChargeUp(p) {
  if (!p) return;
  p.chargeHeld = false;
  if (p.charge === null) return;
  var a = glAt(p),
    valid =
      SH.tick - p.charge >= 40 &&
      glStationary(p, a) &&
      Math.abs(a[0] - p.chargeAt[0]) < 0.2 &&
      Math.abs(a[1] - p.chargeAt[1]) < 0.2;
  p.charge = null;
  if (!valid) {
    glEvent("Charge cancelled: early release");
    return;
  }
  p.chargeReady = SH.tick + 400;
  glHit(p, 18, 4.2, false, false);
  glLine([a[0], a[1] + 1.3, 0.7], [a[0] + p.face * 4.2, a[1] + 1.3, 0.7], 6);
  glEvent("Charge released");
}

function basePress(id, b) {
  var p = GL.p;
  if (!p || p.id !== id || p.dead) return;
  GL.inputs++;
  p.keys[b] = true;
  if (b === "gl_jump") glJump(p);
  else if (b === "gl_attack") glAttack(p);
  else if (b === "gl_dash") glDash(p);
  else if (b === "gl_bind") glBind(p);
  else if (b === "gl_rest") glRest(p);
  else if (b === "gl_silk") glSilk(p);
  else if (b === "gl_charge") glChargeDown(p);
}
function onAttemptKillPlayer(id) {
  if (GL.p && GL.p.id === id) return "preventDeath";
}
function onPlayerDamagingOtherPlayer(a, b) {
  if (GL.p && (GL.p.id === a || GL.p.id === b)) return "preventDamage";
}
function onMobDamagingPlayer(m, id) {
  if (GL.p && GL.p.id === id) return "preventDamage";
}

var F_OPENING_POOL = [],
  F_GUARD_POSES = [[], []];
function moonS(t, a, b) {
  var x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
function moonRx(y, z, a) {
  var c = Math.cos(a),
    s = Math.sin(a);
  return [c * y - s * z, s * y + c * z];
}
function moonSceneLeanRaw(t, guard, hero) {
  if (!isFinite(t)) throw Error("finite time required");
  t = Math.max(0, Math.min(20, t));
  var travel = moonS(t, 0, 7),
    breaks = moonS(t, 11.65, 13.4),
    fall = moonS(t, 14.2, 18),
    gf = moonS(t, 13.8, 17.6),
    phi = 0.4 * fall,
    proc = 40 - 0.65 + travel * 0.8,
    baseY = -fall * 8,
    scale = 0.78,
    frames = [];
  function out(tag, index, x, y, z, w, h, d, rot, col, visible) {
    if (
      (tag === "guard0" || tag === "guard1") &&
      [
        0, 1, 3, 8, 9, 11, 12, 13, 15, 16, 19, 20, 23, 26, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53,
        54, 55, 56, 57, 58, 59, 60,
      ].indexOf(index) < 0
    )
      return;
    if ((tag === "left" || tag === "right") && [0, 1, 2, 3, 4, 7, 8, 9].indexOf(index) < 0) return;
    var q = F_OPENING_POOL[frames.length] || {};
    F_OPENING_POOL[frames.length] = q;
    q.tag = tag;
    q.index = index;
    q.x = x;
    q.y = y;
    q.z = z;
    q.w = w;
    q.h = h;
    q.d = d;
    q.rot = rot;
    q.col = col;
    q.visible = visible !== false;
    frames.push(q);
  }
  function falling(tag, index, x, y, z, w, h, d, rot, col, visible) {
    var yz = moonRx(y * scale, z * scale, phi);
    out(
      tag,
      index,
      x * scale,
      baseY + yz[0],
      proc + yz[1],
      w * scale,
      h * scale,
      d * scale,
      rot + phi,
      col,
      visible,
    );
  }
  for (var i = 0; i < hero.length; i++) {
    var H = hero[i],
      o = H.tr.offset;
    falling(
      "hero",
      i,
      6.45 + o[0],
      0.68 + o[1],
      o[2],
      H.size[2],
      H.size[1],
      H.size[0],
      -H.tr.rx,
      H.color,
      true,
    );
  }
  for (var side = -1; side <= 1; side += 2) {
    var half = side < 0 ? "left" : "right",
      defs = [],
      k;
    for (k = 0; k < 4; k++)
      defs.push([7.05, 2.05, side * [0.08, 0.48, 0.88, 1.31][k], 0.11, 3.42, 0.11, 0, "#b1c6b4"]);
    for (k = 0; k < 4; k++)
      defs.push([7.05, [0.34, 1.2, 2.62, 3.76][k], side * 0.68, 0.12, 0.12, 1.38, 0, "#a3b8a9"]);
    defs.push([
      7.05,
      4.105,
      side * 0.735,
      0.12,
      Math.sqrt(0.69 * 0.69 + 1.15 * 1.15),
      0.12,
      -side * Math.atan2(1.15, 0.69),
      "#b1c6b4",
    ]);
    defs.push([7.05, 4.45, side * 0.16, 0.12, 0.12, 0.36, 0, "#b1c6b4"]);
    var angle = -side * breaks * 0.28;
    for (k = 0; k < defs.length; k++) {
      var d = defs[k],
        yz = moonRx(d[1] - 4.45, d[2] - side * 0.16, angle);
      falling(
        half,
        k,
        d[0],
        yz[0] + 4.45,
        yz[1] + side * 0.16,
        d[3],
        d[4],
        d[5],
        d[6] + angle,
        d[7],
        true,
      );
    }
  }
  var sealDefs = [
      [3.05, -0.84],
      [3.05, 0.84],
      [1.35, 0],
    ],
    sealWorld = [];
  for (var i = 0; i < 3; i++) {
    var sd = sealDefs[i],
      yz = moonRx(sd[0] * scale, sd[1] * scale, phi);
    sealWorld.push([7.18 * scale, baseY + yz[0], proc + yz[1]]);
    falling("seal", i, 7.18, sd[0], sd[1], 0.1, 0.33, 0.33, 0.785, "#e4f1d7", t < 11.65);
  }
  for (var g = 0; g < 2; g++) {
    var offset = g ? 2 : 0,
      dir = g ? 1 : -1,
      poses = F_GUARD_POSES[g];
    for (var pj = 0; pj < guard.parts.length; pj++) {
      var P0 = guard.parts[pj],
        Q0 = poses[pj] || (poses[pj] = {});
      Q0.x = P0.x;
      Q0.y = P0.y;
      Q0.z = P0.z;
      Q0.w = P0.w;
      Q0.h = P0.h;
      Q0.d = P0.d;
      Q0.rot = P0.rot;
      Q0.c = P0.c;
    }
    function limb(idx, ay, az, by, bz) {
      var p = poses[idx];
      p.y = (ay + by) / 2;
      p.z = (az + bz) / 2;
      p.h = Math.sqrt((by - ay) * (by - ay) + (bz - az) * (bz - az));
      p.rot = Math.atan2(bz - az, by - ay);
    }
    for (var si = -1; si <= 1; si += 2) {
      var n = si < 0 ? 55 : 58;
      var release = moonS(t, 13.8, 14.5),
        hy = 3.52 + (1.05 - 3.52) * release,
        hz = si * (1.18 + 0.07 * release),
        ay = 1.96,
        az = 0.72 * si,
        dy = hy - ay,
        dz = hz - az,
        dist = Math.sqrt(dy * dy + dz * dz),
        u = Math.sqrt(0.72 * 0.72 + 0.25 * 0.25),
        v = Math.sqrt(0.84 * 0.84 + 0.21 * 0.21),
        along = (u * u - v * v + dist * dist) / (2 * dist),
        arc = Math.sqrt(Math.max(0, u * u - along * along)),
        ey = ay + (dy / dist) * along - ((si * dz) / dist) * arc,
        ez = az + (dz / dist) * along + ((si * dy) / dist) * arc;
      limb(n, ay, az, ey, ez);
      limb(n + 1, ey, ez, hy, hz);
      poses[n].h = u;
      poses[n + 1].h = v;
      poses[n + 2].y = hy;
      poses[n + 2].z = hz;
    }
    for (var k = 0; k < guard.legs.length; k++) {
      var L = guard.legs[k],
        phase = t * 3.8 + (L.index === 0 || L.index === 3 ? 0 : Math.PI) + offset,
        stride = Math.sin(phase) * (L.index >= 2 ? 0.07 : 0.17),
        lift = Math.max(0, Math.cos(phase)) * 0.09,
        hip = (L.index >= 2 ? 0.3 : 0.46) * L.side,
        foot = (L.index >= 2 ? 0.6 : 0.89) * L.side + stride,
        knee = (hip + foot) / 2 + L.side * 0.12;
      var fy = 0.05 + lift,
        dy = fy - 0.72,
        dz = foot - hip,
        dist = Math.sqrt(dy * dy + dz * dz),
        arc = Math.sqrt(Math.max(0, 0.49 * 0.49 - (dist * dist) / 4)),
        ky = (0.72 + fy) / 2 + ((L.side * dz) / dist) * arc,
        kz = (hip + foot) / 2 + ((L.side * -dy) / dist) * arc;
      limb(L.leg, 0.72, hip, ky, kz);
      limb(L.shin, ky, kz, fy, foot);
      poses[L.leg].h = 0.49;
      poses[L.shin].h = 0.49;
      limb(L.foot, 0.05 + lift, foot, 0.05 + lift, foot + L.side * 0.12);
    }
    var ga = dir * gf * 0.32,
      gy = Math.sin(t * 5 + offset) * 0.035 - gf * 8;
    for (var j = 0; j < poses.length; j++) {
      var P = poses[j],
        yz = moonRx(P.y, P.z, ga);
      out(
        "guard" + g,
        j,
        6 + P.x,
        gy + yz[0],
        proc + dir * 7 + yz[1],
        P.w,
        P.h,
        P.d,
        P.rot + ga,
        P.c,
        true,
      );
    }
  }
  out("pole", 0, 6, 3.52 - gf * 8, proc, 0.14, 0.14, 16.5, gf * 0.12, "#788e80", true);
  var ss = 0.25 + 0.75 * moonS(t, 11.65, 12.4),
    angles = [0, 0.9, 2.1, 3.1, 4.1, 5.2];
  for (var i = 0; i < 6; i++) {
    var ang = angles[i];
    falling(
      "silk",
      i,
      7.25,
      2.5 + Math.cos(ang) * 0.85 * ss,
      Math.sin(ang) * 0.85 * ss,
      0.12 * ss,
      1.55 * ss,
      0.12 * ss,
      ang,
      "#eefcf0",
      t >= 11.65 && t < 13.4,
    );
  }
  for (var i = 0; i < 4; i++) {
    var target = sealWorld[i % 3],
      s = i % 2 ? 1 : -1,
      delay = (i % 10) * 0.09,
      start = 2.6 + delay,
      arrive = moonS(t, start, 6.9 + delay * 0.35),
      flee = moonS(t, 11.95, 14.4),
      settle = moonS(t, 8.3, 10.5),
      radius = (0.62 + (i % 5) * 0.08) * (1 - settle) + (0.1 + (i % 4) * 0.025) * settle,
      phase = t * 2.2 + ((Math.floor(i / 3) % 10) * Math.PI * 2) / 10 + (i % 3) * 0.35;
    var fromZ = 40 + s * (5.4 + (i % 7) * 0.5),
      fromY = 5.4 + (i % 6) * 0.32,
      scatterZ = s * (1.2 + (i % 6) * 0.25),
      scatterY = 1.2 + (i % 4) * 0.22,
      show = t >= start && t < 14.45,
      appear = moonS(t, start, start + 0.35),
      disappear = 1 - moonS(t, 13.4, 14.4),
      sz = (0.39 + (i % 4) * 0.045) * appear * disappear;
    var xx = target[0] + 0.12 + (i % 3) * 0.045,
      yy =
        target[1] * arrive + fromY * (1 - arrive) + Math.sin(phase) * radius * arrive + flee * scatterY,
      zz =
        target[2] * arrive + fromZ * (1 - arrive) + Math.cos(phase) * radius * arrive + flee * scatterZ,
      wing = Math.sin(t * 10 + i * 0.7) * 0.42;
    out("fly" + i, 0, xx, yy, zz, 0.12 * sz, 0.16 * sz, 0.13 * sz, 0, "#edf9df", show);
    out(
      "fly" + i,
      1,
      xx,
      yy + 0.09 * sz,
      zz - 0.15 * sz,
      0.055 * sz,
      0.27 * sz,
      0.23 * sz,
      wing,
      "#edf9df",
      show,
    );
    out(
      "fly" + i,
      2,
      xx,
      yy + 0.09 * sz,
      zz + 0.15 * sz,
      0.055 * sz,
      0.27 * sz,
      0.23 * sz,
      -wing,
      "#edf9df",
      show,
    );
  }
  return frames;
}
function moonSceneStageFix(t, guard, hero, sceneEvaluator) {
  var evaluator = sceneEvaluator || moonScene,
    raw = Math.max(0, Math.min(1, t / 7)),
    travel = raw * raw * (3 - 2 * raw);
  var a = evaluator(t, guard, hero),
    proc = 40 - 0.65 + travel * 0.8;
  var snapped = Math.round(proc * 20) / 20;
  for (var i = 0; i < a.length; i++) {
    var p = a[i];
    p.x += 2.2;
    if (p.tag === "guard0" || p.tag === "guard1") {
      p.z += p.tag === "guard0" ? 1.25 : -1.25;
      if (t < 13.8) {
        p.z += snapped - proc;
        p.y -= Math.sin(t * 5 + (p.tag === "guard1" ? 2 : 0)) * 0.035;
      }
    }
    if (p.tag === "pole") p.d = 14;
    if (p.tag.indexOf("fly") === 0 && p.visible) {
      var fly = Number(p.tag.slice(3)),
        base = 0.39 + (fly % 4) * 0.045;
      var dims = p.index === 0 ? [0.12, 0.16, 0.13] : [0.055, 0.27, 0.23];
      var f = p.w / (dims[0] * base),
        step = Math.max(0.25, Math.min(1, Math.floor(f * 4 + (fly % 10) / 10) / 4));
      p.w = dims[0] * base * step;
      p.h = dims[1] * base * step;
      p.d = dims[2] * base * step;
    }
  }
  return a;
}
function moonLiteSmooth(t, a, b) {
  var x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
function moonSceneLite(t, guard, hero, sceneEvaluator) {
  var evaluator = sceneEvaluator || moonSceneStageFix;
  var f = evaluator(
      t,
      guard,
      hero,
      typeof moonSceneLeanRaw !== "undefined" ? moonSceneLeanRaw : undefined,
    ),
    out = [];
  for (var i = 0; i < f.length; i++) {
    var q = f[i],
      tag = q.tag;
    if (tag === "guard0" || tag === "guard1") {
      if (LITE_GUARD.indexOf(q.index) < 0) continue;
      if (q.index === 8 || q.index === 9) q.x += 0.15;
      if (t >= 13.8) q.y -= Math.sin(t * 5 + (tag === "guard1" ? 2 : 0)) * 0.035;
      if (t < 13.8) {
        var raw = Math.max(0, Math.min(1, t / 7)),
          proc = 39.35 + raw * raw * (3 - 2 * raw) * 0.8;
        q.z -= Math.round(proc * 20) / 20 - proc;
      }
    } else if (tag === "left" || tag === "right") {
      if (LITE_CAGE.indexOf(q.index) < 0) continue;
      q.col = "#899b94";
      if (q.index === 9) q.col = "#b3af91";
    } else if (tag.indexOf("fly") === 0) {
      var fly = Number(tag.slice(3));
      if (fly >= 4) continue;
      var start = 2.6 + (fly % 10) * 0.09,
        appear = moonLiteSmooth(t, start, start + 0.35),
        fade = 1 - moonLiteSmooth(t, 13.4, 14.4),
        sz = (0.39 + (fly % 4) * 0.045) * appear * fade * 1.8,
        dims = q.index === 0 ? [0.12, 0.16, 0.13] : [0.055, 0.27, 0.23];
      q.w = dims[0] * sz;
      q.h = dims[1] * sz;
      q.d = dims[2] * sz;
    }
    if (
      tag === "hero" ||
      tag === "left" ||
      tag === "right" ||
      tag === "seal" ||
      tag === "silk" ||
      tag.indexOf("fly") === 0
    )
      q.x += 0.5;
    if (
      tag === "guard0" ||
      tag === "guard1" ||
      tag === "hero" ||
      tag === "left" ||
      tag === "right" ||
      tag === "seal" ||
      tag === "silk" ||
      tag === "pole" ||
      tag.indexOf("fly") === 0
    )
      q.y += 0.5;
    if (
      tag === "hero" ||
      tag === "left" ||
      tag === "right" ||
      tag === "seal" ||
      tag === "silk" ||
      tag.indexOf("fly") === 0
    ) {
      var tilt = 0.4 * moonLiteSmooth(t, 14.2, 18);
      q.y -= 0.4 * Math.cos(tilt);
      q.z -= 0.4 * Math.sin(tilt);
    }
    out.push(q);
  }
  var pole = null,
    left = null,
    right = null;
  for (var j = 0; j < out.length; j++) {
    var p = out[j];
    if (p.tag === "pole") pole = p;
    else if (p.tag === "left" && p.index === 9) left = p;
    else if (p.tag === "right" && p.index === 9) right = p;
  }
  if (pole && left && right) {
    var angle = (left.rot + right.rot) / 2;
    pole.x = (left.x + right.x) / 2;
    pole.y = (left.y + right.y) / 2 + 0.45 * Math.cos(angle);
    pole.z = (left.z + right.z) / 2 + 0.45 * Math.sin(angle);
    pole.rot = angle;
    pole.w = 0.18;
    pole.h = 0.18;
    pole.col = "#bcc6ad";
    for (var k = 0; k < 2; k++) {
      var collar = k ? right : left;
      collar.y += 0.225 * Math.cos(angle);
      collar.z += 0.225 * Math.sin(angle);
      collar.rot = angle;
      collar.h = 0.5;
      collar.w = 0.16;
      collar.d = 0.12;
      collar.col = "#dbc49a";
    }
  }
  return out;
}
var LITE_GUARD = [
  0, 1, 3, 8, 9, 11, 12, 13, 15, 16, 19, 20, 23, 26, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55,
  56, 57, 58, 59, 60,
];
var LITE_CAGE = [0, 1, 2, 3, 4, 7, 8, 9];
var MW_GUARD = fUnpackMetadata(
  "tZjbbts4EIbfRb21DM6B5NCvsuiFJDrbAIt20RTY7hZ591IWh9aBTmtH64vAscyP//wazoz8o/m7+/rtpTn98aP53pzMofm3OcGR3aH57/LvP+nv0cqh+XT53B6aOH4S0idDc2o+wBMZjM2h+frlW7rwephxpq/NOI4vnPQGLxw4gnIw0EB2zWnN0VBmjWvmLJtZrCxWFBDheSNJSXAMK5JkEkkmkaoiw0jdbVUpgHBhtZNJ8yjTNXWLUKU56ggL74g8Q9ocqPWK9LgJ1mUkyjVankW7RK5UPiKyfVvlIyLnSHMEyCI9L24LuIzzmHHiMo6NBe62dxgzCe2SpLo4g5ymCnUcmerZi0fwC4xXQZpwpGcg4hm7WxTL9WzzqkZkbvxWzZFsRnlaxkULQZPCCym66AfzBmklakv6XRBJHQQanYWMGvwQ+36LYswop2mPkGlGvTKiGaWWCzLCLKHA3QI+wFvgiDKOy7kk1nBRffMZCErs7YBdnKd8uIl8hLgAmilkupz4SSOTEn0mWg0aNE36fnC9mWkkvol8hFgHki0lk1cnFDX/NGliiHEIv1CYgffzljjR9iCb+quVDUmLpR6Q0En0lQMCmoSASnNBaeWQQMax+jeYLgpXKpvN4lzBjbkzZXVYdsJZyoRehpq6day7hrpvpO8LdDxXU6CwrFO4rlOsYXYx9L5Whf2NPlVOrKJIs62zwbgKilWVX6oyOh9BOVjaGyL2USotj/RO2rBEqVemqNKmN3R9kFBJCqetvWSsXZ8nHRZAex8RCw0VXSHDhDc0Q5pkmhXG2syTTowbfkcc76mN95NmdtNldhR1Sd+9dF1hu0jbMc3elWXt1NryeFuaSlgPpCSBxQmDCBkjouMu6AkDj4JO8anNg3FiAzsmMt5RZT9U/T5wmL/WVYaNWKKQUODIjNcXDQ499dfhPY2Mzrr0zRA8CIu3la2NRhrIbsY47QJjPZlq2rmPnegGqe5444MjdEm4BOfe8LLdwcz2Hjfbne1s7/GzfcjQ9qaj0+PU+5Ozp9R6u18m52y7vXJzcNFcnwBuejnb+X9JzYqR7Q5OtndY2e7sZXuHmfvnpbFlMipbCK/ttOj9GAgaL2TLWAJak3voz908IucCe+M8gDgDtf0cm/lrGqaSUqO/coAOVGRJyAEaTCOZbJ+tkp3YP82eM1IoDGl/h57BClWC9bqdjs5lpix49TKgf3JQaYVr595v3MO+vd+2O1x7xLSPh+av85/Tb5XpTXMaH0hfPj1/Tu+S4Kcv49dGH1+e4zltcWieP8fz9+z3tMKVFb6sEF3RXpfAdUnQJdbokvE3jfUmWFZYLCuorODKJvT68fUn",
  5505,
);
var MW_HERO = fUnpackMetadata(
  "rZRNj5swEIb/i3sF5Bl/59Yceuqp6m21B5aYJCrEEXBou9r/XptsVriQxmwXCSSjsZ533vl4eCansrVkQ6rGlT9IRvrjb398oIXKaKH9y+VjRirXuM5HfTIAFisfN/jjM3F13dshxPtIA1lOC8p9fPeTbGhGzm7vyKYum96+vGRvrINtpyQtA0aEj5mypKA13GBJM7LUXVZb9lFaMuTF1Qxma1vtnpZgUAR9CaiD606fpyzQVxZErBqs3dlllgl30LzCfI4c/wnczoFreR6C1+T87Vs0+8tGrOAKQLAm6hCowCxWrUAlgpkyVBrvuulxX8ruf4j5WmRflV0dzcDoJfqPwCnxyTDBdsuGsssUiLu0smvntROz4lUUJYNFP7XH0aAOVArtbztXAvOVxMbu42kIg3AtxBsNLSpcmrsCgvk46sMU2Pb9sHwl7eTnqZlMA1yaJLQmREtFW9jxpeRY2Jf+VYmsqHZrcfka3nA8x2XLXlsFdNpOwcL3DxVKKOBGahDjZgfJ/T9OOddcSsWSFpzXsp1pkeu0MKWNokozpJqOy45RQ5kCJrwSjpiy+7rjaf/dnWcdRseOoUykVZ2HshkV7jATP/cLEzRs3TC49kNkaBR08sC7NX219TBVdBFz0bXOmCABeSRBJkn4dtwfPk4DV7eW9+Mf",
  2352,
);
var BR_HERO = fUnpackMetadata(
  "pdI7b4MwEADg/+KuKPKZ8MpWhk6dqm5RBsccCSpgZFjaKP+9dmkrH5Yimg6chOTvfA9f2CDNNLLd/sJ62SHbMdVq+cYiNjYf9nfPN1nEN7n9tukhYkq32thTDwUACsWu0S88Y+ezPHUmcaHwYZrwGgjs5EguTN2N2yyQWKOqjuRKbfpHn0L+Q4HQGhArXNIypCskviNxrk8AGzgZECgoaJ8WPklznx2VNDXZylepwoZE+PRYxElc+VSaLuwzCRpVXKQxLOCy3tW2xRNdjNuJg6RYgSITx4Ur73G93VLr7QXm2bjRAnlDOUK1DSVpdD2emoG2GX0PCfLbj8jCMoDpCmia/vSqh2BGXLgp8Ti5XbDjpZ4m3f0nwzPWk+9nOmdZ41+a0/mPCQ7XTw==",
  1196,
);
function p02_brHeroTransform(p, def, vel) {
  var n = def.name,
    f = p.face,
    t = BR.t,
    attack = t < p.attackEnd,
    pogo = attack && p.pogoPose,
    dash = t < p.dashEnd,
    bind = t < p.bindEnd,
    air = !p.ground;
  var o = {
    cloak: [0, 0.91, dash ? -0.18 : -0.04],
    hem: [0, 0.69, dash ? -0.27 : -0.07],
    mask: [0, 1.6, 0.07],
    hornA: [0, 1.98, 0.29],
    hornB: [0, 1.98, -0.2],
    eye: [0.275, 1.63, 0.2],
    eyeFar: [-0.275, 1.63, 0.2],
    scarf: [0, 1.31, -0.05],
    arm: [0.28, bind ? 1.15 : 1.02, attack ? 0.33 : 0.17],
    armFar: [-0.28, bind ? 1.15 : 1.02, attack ? 0.33 : 0.17],
    legA: [0.1, 0.25, air ? 0.14 : 0.12],
    legB: [-0.1, 0.25, air ? -0.14 : -0.12],
    needle: pogo ? [0.3, 0.28, 0.12] : [0.3, attack ? 1.1 : 0.9, attack ? 0.94 : 0.7],
    needleFar: pogo ? [-0.3, 0.28, 0.12] : [-0.3, attack ? 1.1 : 0.9, attack ? 0.94 : 0.7],
  };
  var ex = pogo ? 0.12 : (attack ? 0.94 : 0.7) - 0.3,
    ey = pogo ? 0.84 : attack ? 1.1 : 0.9;
  o.tipA = [0, 1.98 + Math.cos(0.42) * 0.31, 0.29 + Math.sin(0.42) * 0.31];
  o.tipB = [0, 1.98 + Math.cos(0.4) * 0.28, -0.2 - Math.sin(0.4) * 0.28];
  o.ringTop = [0.42, ey + 0.075, ex];
  o.ringBottom = [0.42, ey - 0.075, ex];
  o.ringLeft = [0.42, ey, ex - 0.075];
  o.ringRight = [0.42, ey, ex + 0.075];
  var v = o[n],
    rx = 0,
    run = p.ground && !dash && Math.abs(vel[2]) > 0.8,
    leg = run ? Math.sin(t * 0.45) * 0.22 * Math.min(1, Math.abs(vel[2]) / 3) : air && !dash ? 0.18 : 0;
  if (n === "hornA" || n === "tipA") rx = 0.42 * f;
  else if (n === "hornB" || n === "tipB") rx = -0.4 * f;
  else if (n === "legA") rx = leg * f;
  else if (n === "legB") rx = -leg * f;
  var yy = v[1],
    zz = v[2] * f,
    fall = 0;
  if (
    bind &&
    (n === "needle" ||
      n === "needleFar" ||
      n === "ringTop" ||
      n === "ringBottom" ||
      n === "ringLeft" ||
      n === "ringRight")
  ) {
    var focus = Math.min(1, Math.floor((t - p.bindStart + 1) / 7) / 3),
      fa = -f * 0.98 * focus,
      fdY = yy - 1.08,
      fdZ = zz - 0.27 * f,
      fc = Math.cos(fa),
      fs = Math.sin(fa);
    yy = 1.08 + fdY * fc - fdZ * fs;
    zz = 0.27 * f + fdY * fs + fdZ * fc;
    rx -= fa;
  }
  var bindLean = bind ? -f * 0.13 * Math.min(1, Math.floor((t - p.bindStart + 1) / 7) / 3) : 0;
  if (bindLean) {
    var by = yy - 0.65,
      bc = Math.cos(bindLean),
      bn = Math.sin(bindLean);
    yy = 0.65 + by * bc - zz * bn;
    zz = by * bn + zz * bc;
  }
  var progress =
    typeof p.deathProgress === "number" ? p.deathProgress : Math.min(1, (p.deathStage || 0) / 4);
  if (progress > 0) {
    var ease = progress * progress * (3 - 2 * progress);
    fall = -f * 1.48 * ease;
    var dy = yy - 0.5,
      c = Math.cos(fall),
      sn = Math.sin(fall);
    yy = 0.5 + dy * c - zz * sn;
    zz = dy * sn + zz * c;
  }
  var rot = -rx + bindLean + fall;
  if (
    progress > 0 &&
    (n === "needle" ||
      n === "needleFar" ||
      n === "ringTop" ||
      n === "ringBottom" ||
      n === "ringLeft" ||
      n === "ringRight")
  ) {
    var u = Math.abs(fall) / 1.48,
      ty = n === "ringTop" ? 0.195 : n === "ringBottom" ? 0.045 : 0.12,
      tz =
        (n === "needle" || n === "needleFar"
          ? -0.33
          : n === "ringLeft"
            ? -0.705
            : n === "ringRight"
              ? -0.555
              : -0.63) * f;
    yy = yy * (1 - u) + ty * u;
    zz = zz * (1 - u) + tz * u;
    rot = rot * (1 - u);
  }
  return { offset: [v[0], yy, zz], rx: rot, pogo: pogo };
}
var BS_PARTS = fUnpackMetadata(
  "lZJLboMwEIbv4mxd5BfGLJML9ABRFsY4IhKqI6CpevvOjDFFyqLNAjSWv3/8z+N8FlxU0nHBZaVriJWBX2M4O+horBGMs+F2Zxd+fhOVUXCJlMRAE0qR2/NdSssRFZsApKL+Q3EiBdhQxGsLoYPPoimAXaODjgAHf48bq8i5gQKqti7Ora2j6QBd0jSnwmKVlZEQCcxpVa6DHbq27WwL+H30y5aa7oVCFxjhS5Wze9chjaOfCt+uVrBg+9TDeUifYx+nOeOqEggatEWBfTbjQTCljyKoc37ZYG6b+8gOfRtCR0OKvi+otpSb/IJzyg2s6tRVBWAftzlN60hh3pCbWkNlIotSgQO6NsE4zB6/4/y7A5rmX5aFGqXc3vuQpo8jozGasgf/Ep0Y3zQwT9hJPKtcRT4puxeF0X+txoiXfF01adfdkcjHJupwxU0bfZ9H/ELl78sQS78sLlDbbDNz5UeyXvi+qUE23R5xye+8prj8AA==",
  915,
);
var BS_MARK_N = 4;
function bsPose(b) {
  var s = b.state,
    u = b.until > b.t0 ? (BR.t - b.t0) / (b.until - b.t0) : 1,
    pose = { lean: 0, crouch: 0, claw: "down", blade: "down", spread: 0 };
  if (s === "rushWind") {
    pose.lean = -0.25 * brEase(u * 2);
    pose.crouch = -0.15;
    pose.claw = "raised";
    pose.blade = "down";
  } else if (s === "rush") {
    pose.lean = 0.3;
    pose.crouch = -1.1;
    pose.claw = "forward";
    pose.blade = "back";
  } else if (s === "pinPause") {
    pose.crouch = -0.3;
    pose.claw = "down";
    pose.blade = "raised";
  } else if (s === "pinReturn") {
    pose.crouch = -0.45;
    pose.lean = -0.2;
    pose.claw = "down";
    pose.blade = "behind";
  } else if (s === "recover" || s === "slashRec") {
    pose.crouch = -0.12;
    pose.lean = 0.1;
  } else if (s === "hopWind") {
    pose.crouch = -0.35;
    pose.claw = "raised";
    pose.blade = "raised";
  } else if (s === "air" || s === "mark") {
    pose.claw = "raised";
    pose.blade = "raised";
    pose.spread = 0.15;
  } else if (s === "plunge") {
    pose.claw = "spike";
    pose.blade = "spike";
  } else if (s === "land") {
    pose.crouch = -0.4;
    pose.claw = "spike";
    pose.blade = "spike";
  } else if (s === "slashWind") {
    pose.lean = -0.15;
    pose.claw = "raised";
  } else if (s === "slash") {
    pose.lean = 0.25;
    pose.claw = "forward";
  } else if (s === "stagger") {
    pose.crouch = -0.7;
    pose.lean = 0.2;
  } else if (s === "dead") {
    pose.crouch = -0.9 - Math.min(1.6, (BR.t - b.t0) * 0.05);
  }
  return pose;
}
function bsArm(role, pose) {
  var claw = role === "claw",
    sa = claw ? 0.85 : -0.85,
    sy = 1.92,
    k = pose[role];
  if (k === "raised")
    return {
      a: sa * (claw ? 0.9 : 1),
      y: sy + 0.7 + pose.spread,
      len: claw ? 0.26 : 0.16,
      h: claw ? 1.3 : 1.6,
    };
  if (k === "forward")
    return {
      a: sa + 0.9 * (claw ? 1 : -1) + (claw ? 0 : 1.8),
      y: sy - 0.2,
      len: claw ? 1.8 : 1,
      h: 0.26,
    };
  if (k === "back" || k === "behind") return { a: -0.85 - 1.15, y: sy - 0.25, len: 2.3, h: 0.16 };
  if (k === "spike")
    return { a: claw ? 0.45 : -0.45, y: -0.35, len: claw ? 0.26 : 0.16, h: claw ? 1.5 : 1.7 };
  return { a: claw ? 0.95 : -0.95, y: claw ? 1.3 : 1.1, len: claw ? 0.26 : 0.16, h: claw ? 1.3 : 1.6 };
}
function bsCreate(p, slot) {
  var b = {
    kind: 1,
    name: "The Brass Seamer",
    hp: 36,
    max: 36,
    z: slot,
    y: 7,
    face: -1,
    state: "loading",
    t0: BR.t,
    until: BR.t,
    parts: [],
    marks: [],
    count: 0,
    phase: 1,
    flashEnd: 0,
    lostEnd: 0,
    lostSeg: -1,
    seen: {},
    hitsTaken: 0,
    started: BR.t,
    armKey: {},
    wave: null,
    eyeHot: false,
  };
  p.boss = b;
  return b;
}
function bsClear(p) {
  var b = p.boss;
  if (!b) return;
  for (var i = 0; i < b.parts.length; i++) brDelete(b.parts[i]);
  for (var j = 0; j < b.marks.length; j++) brDelete(b.marks[j]);
  p.boss = null;
}
function bsLoadTick(p) {
  var b = p.boss;
  if (!b || b.state !== "loading") return true;
  for (var n = 0; n < 4 && b.parts.length < BS_PARTS.length; n++) {
    var d = BS_PARTS[b.parts.length],
      id = brMesh(d[5], d[4], d[3], brColor(d[6]), d[7] === "eyes" ? 0.9 : 0.33);
    if (id === null || id === undefined) return false;
    b.parts.push(id);
    bsPlacePart(b, b.parts.length - 1, { lean: 0, crouch: 0, claw: "down", blade: "down", spread: 0 });
  }
  if (b.parts.length === BS_PARTS.length && b.marks.length < BS_MARK_N) {
    var specs = [
      [1.1, 0.06, 1, [240, 150, 60]],
      [1.8, 0.06, 3.2, [230, 70, 60]],
      [0.9, 0.55, 0.5, [240, 200, 120]],
      [0.9, 0.55, 0.5, [240, 200, 120]],
    ];
    var s = specs[b.marks.length],
      m = brMesh(s[0], s[1], s[2], s[3], 0.7);
    if (m === null || m === undefined) return false;
    b.marks.push(m);
    bsHideMark(b, b.marks.length - 1);
  }
  if (b.parts.length === BS_PARTS.length && b.marks.length === BS_MARK_N) {
    bsSetState(b, "intro", 46);
    b.y = 7;
  }
  return true;
}
function bsWorld(x, y, z, h) {
  var w = brW(x, y, z);
  if (!BR.meshCenter) w[1] -= h / 2;
  return w;
}
function bsPlacePart(b, i, pose) {
  var d = BS_PARTS[i],
    f = b.face,
    role = d[7],
    a = d[0],
    y = d[1],
    len = d[3],
    h = d[4],
    dep = d[5],
    w = d[2],
    boot = 0;
  if (role === "claw" || role === "blade") {
    var g = bsArm(role, pose);
    a = g.a;
    y = g.y;
    len = g.len;
    h = g.h;
    var key = len + "/" + h;
    if (b.armKey[role] !== key) {
      b.armKey[role] = key;
      brTry(function () {
        ba.updateMeshEntity(b.parts[i], "Box", brMeshOpts(dep, h, len, brColor(d[6])));
      });
    }
  }
  if (role === "bootA" || role === "bootB") {
    if (b.state === "stalk") {
      var ph = Math.sin(BR.t * 0.45) * (role === "bootA" ? 1 : -1);
      boot = Math.max(0, ph) * 0.18;
      a += ph * 0.12;
    }
  }
  if (d[8] !== undefined) {
    var rr = Math.round(d[8] * f * 100) / 100;
    b.partRotations = b.partRotations || {};
    if (b.partRotations[i] !== rr) {
      brTry(
        (function (id, r) {
          return function () {
            ba.setEntityRotation(id, r, 0, 0);
          };
        })(b.parts[i], rr),
      );
      b.partRotations[i] = rr;
    }
  }
  var yy =
      b.y +
      y +
      (role === "bootA" || role === "bootB" || role === "hip"
        ? Math.max(pose.crouch, -0.3) * 0.3
        : pose.crouch) +
      boot,
    az = a + (role === "bootA" || role === "bootB" || role === "hip" ? 0 : pose.lean);
  var pos = bsWorld(BR_LANE_X + w, yy, b.z + az * f, h);
  var key = pos
    .map(function (n) {
      return Math.round(n * 100) / 100;
    })
    .join(",");
  b.positionKeys = b.positionKeys || {};
  if (b.positionKeys[i] !== key) {
    ba.setPosition(b.parts[i], pos[0], pos[1], pos[2]);
    b.positionKeys[i] = key;
  }
}
function bsVisual(b) {
  var pose = bsPose(b);
  for (var i = 0; i < b.parts.length; i++) bsPlacePart(b, i, pose);
  var hot =
    b.state === "rushWind" ||
    b.state === "hopWind" ||
    b.state === "slashWind" ||
    b.state === "pinPause" ||
    b.state === "mark";
  var flash = BR.t < b.flashEnd;
  var key = (hot ? "h" : "") + (flash ? "f" : "");
  if (b.eyeKey !== key) {
    b.eyeKey = key;
    var e = BS_PARTS[11],
      c = flash ? [255, 255, 255] : hot ? [255, 246, 214] : brColor(e[6]);
    brTry(function () {
      ba.updateMeshEntity(b.parts[11], "Box", brMeshOpts(e[5], e[4], e[3], c, hot || flash ? 1 : 0.9));
    });
    var eo = BS_PARTS[16];
    brTry(function () {
      ba.updateMeshEntity(
        b.parts[16],
        "Box",
        brMeshOpts(eo[5], eo[4], eo[3], c, hot || flash ? 1 : 0.9),
      );
    });
    var t = BS_PARTS[4],
      tc = flash ? [235, 225, 205] : brColor(t[6]);
    brTry(function () {
      ba.updateMeshEntity(b.parts[4], "Box", brMeshOpts(t[5], t[4], t[3], tc, flash ? 0.6 : 0.33));
    });
  }
}
function bsHideMark(b, i) {
  if (!b.marks[i]) return;
  var w = brW(BR_LANE_X, -40, 20),
    key = w
      .map(function (n) {
        return Math.round(n * 100) / 100;
      })
      .join(",");
  b.markKeys = b.markKeys || {};
  if (b.markKeys[i] !== key)
    brTry(function () {
      ba.setPosition(b.marks[i], w[0], w[1], w[2]);
      b.markKeys[i] = key;
    });
}
function bsMark(b, i, z, y, len) {
  var m = b.marks[i];
  if (len !== undefined && b["mlen" + i] !== len) {
    b["mlen" + i] = len;
    brTry(function () {
      ba.updateMeshEntity(m, "Box", brMeshOpts(1.1, 0.06, len, [240, 150, 60], 0.75));
    });
  }
  var w = bsWorld(BR_LANE_X + 0.2, y, z, 0.06),
    key = w
      .map(function (n) {
        return Math.round(n * 100) / 100;
      })
      .join(",");
  b.markKeys = b.markKeys || {};
  if (b.markKeys[i] !== key) {
    ba.setPosition(m, w[0], w[1], w[2]);
    b.markKeys[i] = key;
  }
}
function bsSetState(b, s, dur) {
  b.state = s;
  b.t0 = BR.t;
  b.until = BR.t + Math.max(1, Math.round(dur));
}
function bsSpeed(b, n) {
  return b.phase === 2 ? n * 0.75 : n;
}
function bsNext(b, p, pl) {
  var dz = pl.z - b.z,
    dist = Math.abs(dz);
  b.face = dz >= 0 ? 1 : -1;
  b.count++;
  if (b.count % 3 === 0) {
    bsSetState(b, "hopWind", bsSpeed(b, 12));
    bsCall(p, "plunge");
    brSound(p, "woosh", 0.5, 0.7);
    return;
  }
  if (dist < 3.2) {
    bsSetState(b, "slashWind", bsSpeed(b, 10));
    bsCall(p, "slash");
    return;
  }
  var travel = brClamp(dist + 3, 6, 11);
  b.rushFrom = b.z;
  b.rushTo = brClamp(b.z + b.face * travel, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
  b.rushDir = b.face;
  bsSetState(b, "rushWind", bsSpeed(b, 18));
  bsCall(p, "rush");
  brSound(p, "equip_leather", 0.5, 0.6);
}
function bsCall(p, kind) {
  var b = p.boss;
  b.seen[kind] = (b.seen[kind] || 0) + 1;
  var txt = {
    rush: "LUNGE — JUMP IT OR DASH THROUGH",
    slash: "CLOSE SLASH — BACK OFF",
    plunge: "MARKED PLUNGE — GET OFF THE MARK",
    pin: "PINCER RETURN — WAIT FOR IT",
  }[kind];
  p.callout = { text: txt, until: BR.t + (b.seen[kind] <= 2 ? 34 : 18), hot: true };
  brHud(p);
}
function bsHitPlayer(p, pl, reason) {
  if (pl.invuln) return;
  var heavy = {
    "devour bite": 1,
    "late bell bite": 1,
    "tongs clamp": 1,
    "second tongs clamp": 1,
    "veil slam": 1,
    "kite dive": 1,
    "second kite dive": 1,
  };
  brHurt(p, reason, p.boss ? p.boss.z : null, heavy[reason] ? 2 * BR_MASK : BR_MASK);
}
function bsTick(p, pl) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    if (!bsLoadTick(p)) {
      bsClear(p);
      p.mode = "hub";
      brMsg(
        p.id,
        "Boss could not spawn (mesh limit). Use /game retry after checking entity limits.",
        "#ff9b8d",
      );
    }
    return;
  }
  var now = BR.t,
    done = now >= b.until,
    dz = pl.z - b.z,
    feet = pl.y - b.y;
  if (b.state === "intro") {
    var u = (now - b.t0) / (b.until - b.t0);
    b.y = 7 * (1 - brEase(Math.min(1, u * 1.6)));
    if (u > 0.62 && !b.landed) {
      b.landed = true;
      brSound(p, "hit3", 0.6, 0.5);
      brParticles(brW(BR_LANE_X, 0.1, b.z), [0.85, 0.75, 0.5, 1], 14, 0.8, 0.3);
    }
    b.face = dz >= 0 ? 1 : -1;
    if (done) {
      b.y = 0;
      bsSetState(b, "stalk", 20);
    }
  } else if (b.state === "stalk") {
    b.face = dz >= 0 ? 1 : -1;
    var want = Math.abs(dz) > 5.5 ? 1 : Math.abs(dz) < 3 ? -1 : 0,
      sp = (b.phase === 2 ? 0.09 : 0.07) * (Math.abs(dz) > 10 ? 2 : 1);
    b.z = brClamp(b.z + want * b.face * sp, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
    if (done) bsNext(b, p, pl);
  } else if (b.state === "rushWind") {
    var len = Math.abs(b.rushTo - b.z) + 0.8;
    bsMark(b, 0, (b.z + b.rushTo) / 2, 0.02, len);
    if (done) {
      bsSetState(b, "rush", 7);
      brSound(p, "sweep", 0.6, 0.7);
    }
  } else if (b.state === "rush") {
    var k = (now - b.t0) / 7;
    b.z = b.rushFrom + (b.rushTo - b.rushFrom) * brEase(k);
    if (Math.abs(dz) < 1.5 && feet < 1) bsHitPlayer(p, pl, "lunge");
    if (done) {
      b.z = b.rushTo;
      bsHideMark(b, 0);
      b.pinTo = brClamp(b.z - b.rushDir * 4.5, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
      bsSetState(b, "pinPause", bsSpeed(b, 11));
      bsCall(p, "pin");
      bsMark(b, 0, (b.z + b.pinTo) / 2, 0.02, Math.abs(b.z - b.pinTo) + 0.8);
    }
  } else if (b.state === "pinPause") {
    if (done) {
      b.pinFrom = b.z;
      bsSetState(b, "pinReturn", 6);
      brSound(p, "sweep", 0.6, 1.1);
    }
  } else if (b.state === "pinReturn") {
    var q = (now - b.t0) / 6;
    b.z = b.pinFrom + (b.pinTo - b.pinFrom) * brEase(q);
    var lead = dz * -b.rushDir;
    if (lead > -0.8 && lead < 3.2 && feet < 2.3) bsHitPlayer(p, pl, "pincer");
    if (done) {
      b.z = b.pinTo;
      bsHideMark(b, 0);
      bsSetState(b, "recover", b.phase === 2 ? 18 : 26);
      p.callout = { text: "OPENING — STRIKE", until: now + 14, good: true };
    }
  } else if (b.state === "recover" || b.state === "slashRec") {
    if (done)
      bsSetState(
        b,
        "stalk",
        b.phase === 2 ? 12 + Math.floor(Math.random() * 12) : 22 + Math.floor(Math.random() * 18),
      );
  } else if (b.state === "slashWind") {
    if (done) {
      bsSetState(b, "slash", 3);
      brSound(p, "sweep", 0.6, 0.9);
    }
  } else if (b.state === "slash") {
    var fwd = dz * b.face;
    if (fwd > -0.6 && fwd < 2.9 && feet < 2.7) bsHitPlayer(p, pl, "slash");
    if (done) bsSetState(b, "slashRec", b.phase === 2 ? 10 : 15);
  } else if (b.state === "hopWind") {
    if (done) {
      b.hopFrom = b.z;
      b.markZ = pl.z;
      bsSetState(b, "air", 12);
      brSound(p, "woosh", 0.5, 1.2);
    }
  } else if (b.state === "air") {
    var a = (now - b.t0) / 12;
    b.y = 6.5 * Math.sin((Math.PI / 2) * Math.min(1, a));
    b.markZ += brClamp(pl.z - b.markZ, -0.3, 0.3);
    b.z += brClamp(b.markZ - b.z, -0.35, 0.35);
    bsMark(b, 1, b.markZ, 0.02);
    if (done) bsSetState(b, "mark", bsSpeed(b, 16));
  } else if (b.state === "mark") {
    var lock = b.until - now <= 6;
    if (lock && !b.lockShown) {
      b.lockShown = true;
      brTry(function () {
        ba.updateMeshEntity(b.marks[1], "Box", brMeshOpts(1.8, 0.06, 3.2, [255, 240, 220], 1));
      });
      brSound(p, "click", 0.5, 1.4);
    }
    if (!lock) b.markZ += brClamp(pl.z - b.markZ, -0.22, 0.22);
    b.z += brClamp(b.markZ - b.z, -0.3, 0.3);
    b.y = 6.5 + 0.15 * Math.sin(now * 0.6);
    bsMark(b, 1, b.markZ, lock ? 0.04 : 0.02);
    if (done) {
      b.z = b.markZ;
      b.plungeFrom = b.y;
      bsSetState(b, "plunge", 4);
    }
  } else if (b.state === "plunge") {
    var c = (now - b.t0) / 4;
    b.y = b.plungeFrom * (1 - c * c);
    if (done) {
      b.y = 0;
      bsHideMark(b, 1);
      b.lockShown = false;
      brTry(function () {
        ba.updateMeshEntity(b.marks[1], "Box", brMeshOpts(1.8, 0.06, 3.2, [230, 70, 60], 0.7));
      });
      brSound(p, "hit3", 0.8, 0.45);
      brParticles(brW(BR_LANE_X, 0.1, b.z), [0.9, 0.8, 0.55, 1], 20, 1.2, 0.35);
      if (Math.abs(dz) < 1.6 && feet < 2.2) bsHitPlayer(p, pl, "plunge");
      if (b.phase === 2) b.wave = { z1: b.z, z2: b.z, t: 0 };
      bsSetState(b, "land", b.phase === 2 ? 22 : 28);
      p.callout = { text: "LANDED — PUNISH", until: now + 14, good: true };
    }
  } else if (b.state === "land") {
    if (done) bsSetState(b, "stalk", b.phase === 2 ? 12 : 20);
  } else if (b.state === "stagger") {
    if (done) {
      bsSetState(b, "stalk", 8);
    }
  } else if (b.state === "dead") {
    if (done) {
      bsClear(p);
      brVictory(p);
      return;
    }
  }
  if (p.mode === "defeat") return;
  if (b.wave) {
    var wv = b.wave;
    wv.t++;
    wv.z1 -= 0.45;
    wv.z2 += 0.45;
    var alive = wv.t < 20;
    if (alive) {
      bsMark(b, 2, brClamp(wv.z1, BR_ZMIN, BR_ZMAX), 0.28);
      bsMark(b, 3, brClamp(wv.z2, BR_ZMIN, BR_ZMAX), 0.28);
      if (pl.y < 0.75 && (Math.abs(pl.z - wv.z1) < 0.5 || Math.abs(pl.z - wv.z2) < 0.5))
        bsHitPlayer(p, pl, "shockwave");
    } else {
      bsHideMark(b, 2);
      bsHideMark(b, 3);
      b.wave = null;
    }
  }
  if (p.mode === "defeat") return;
  b.z = brClamp(b.z, BR_ZMIN + 0.4, BR_ZMAX - 0.4);
  try {
    bsVisual(b);
  } catch (e) {
    bsClear(p);
    p.mode = "hub";
    brMsg(p.id, "Fight stopped: boss mesh update failed (" + String(e) + ").", "#ff9b8d");
  }
}
function bsStrike(p, pl, pogoOnly) {
  var b = p.boss;
  if (!b || b.state === "loading" || b.state === "intro" || b.state === "dead" || b.state === "stagger")
    return false;
  if (b.kind >= 4) return finaleStrike(p, pl, pogoOnly);
  if (b.kind !== 1) return extraStrike(p, pl, pogoOnly);
  var dz = b.z - pl.z,
    rel = pl.y - b.y,
    height = b.state === "rush" ? 2.3 : b.state === "stagger" ? 2.6 : 3.3;
  var pogo = !pl.ground && Math.abs(dz) < 1.35 && rel >= height * 0.35 && rel <= height + 1.4;
  var front = dz * p.face >= -0.7 && dz * p.face <= 2.9 && rel > -1 && rel < height;
  if (pogo && p.pogoUsed) return false;
  if (!pogo && (pogoOnly || !front)) return false;
  brHitSlash(p, b.z - p.face * 0.3, b.y + 1.6, pogo);
  b.hp--;
  b.flashEnd = BR.t + 3;
  b.lostSeg = Math.ceil((b.hp / b.max) * 20);
  b.lostEnd = BR.t + 6;
  brParticles(brW(BR_LANE_X + 0.4, b.y + 1.6, b.z - p.face * 0.3), [1, 0.93, 0.7, 1], 8, 0.35, 0.22);
  brSound(p, "hit", 0.45, 1.3);
  if (pogo) {
    p.pogoUsed = true;
    p.pogoPose = true;
    var v = brVel(p.id);
    brTry(function () {
      ba.setVelocity(p.id, 0, BR_POGO, v[2] * 0.3);
    });
    p.jumpLock = BR.t + 5;
  }
  if (b.hp <= 0) {
    b.hp = 0;
    bsHideAll(b);
    bsSetState(b, "dead", 40);
    p.big = { text: "THE BRASS SEAMER IS UNSTITCHED", color: "#f0d79a", until: BR.t + 70 };
    brSound(p, "levelup", 0.6, 0.7);
  } else if (b.phase === 1 && b.hp <= b.max / 2) {
    b.phase = 2;
    bsHideAll(b);
    b.wave = null;
    bsSetState(b, "stagger", 40);
    p.big = {
      text: "THE SEAMER TIGHTENS",
      sub: "INVULNERABLE · PHASE CHANGE",
      color: "#e7a06a",
      until: BR.t + 40,
    };
    brSound(p, "hit3", 0.7, 0.6);
  }
  return true;
}
function bsHideAll(b) {
  for (var i = 0; i < b.marks.length; i++) bsHideMark(b, i);
}
var WD_PARTS = fUnpackMetadata(
  "tVTBbtswDP0X9yobpERK1LE9D9hpp6IHuVZaDGlSpAGG/f1IKc66oQECdPOBsJP3yMf3ZN/fg8Mpshth8nonrMWzg4nFDTdEfgllcEOZl/1L3Q0PrhGyAsDw3gp5fYyGZwmZkuKP+8Pb/oy2/0PSO7DOGbWgV7gwS8wKf92WY+1wP3FwxiIxmJVk2FJFUlXs4367LYcODqZilWIiohWDV1rk0ZQ817KsnVMTYjrIeicrrOBZchADfy8/DGtmiDUPXfiKtVG2Zl1S5I3i68/6diKoCWFihRnQ2nOnKbpWWNCk7A+728GsDiboWsrd4DpDiUmc7YCxe4PmoyU33Cxpnot5WQ4vfYjnNuU6ShvSGea9BRxy974vjkaAUvKshLnsltUob8ae8WhYH1YCzVRECZuye7odmoIm6nrWXdul0UY7O/mPyw5vbsuewlSIEKSAUQCRIJw91bO8CSZ+W5/gm2mJzDFz9NETctBjAzZEt0d4f5m2BH/99G6kvTCSfGYUD6QnY504kxTxp4lfWooQY4oBM4EK9BLWka0NtU3wvEhkBXqBHBGyp48WwbZITgkoxggghJ7JYe+a+yvxuylOwUPiFFhIkvakj7Ri06rvJucc1BkKalJv+k8TGC9E8P8SGC9F8LkExgsRfCqB8WIE13+bvh6fq34qH34B",
  1511,
);
var WD_PARTS_LITE = WD_PARTS.filter(function (d) {
  return String(d[7]).indexOf("leg") === 0
    ? d[9] !== 1
    : d[7] !== "eyesLowerA" && d[7] !== "eyesLowerB" && d[7] !== "carapaceSeam";
});
var GW_PARTS = fUnpackMetadata(
  "lVLLboMwEPwX9woIv80x+YF+QJSDMUaplNaRQYr6991dG8SRHrIyyszu7M7cbn3Du140bd9xB0+lodim77Ru2Ie0SinPGhb8K7J7Q2hp4G+g8E5g4Ro+rQK0FpZbRK8pL2mHYzcloDgFZYAfF4AexmCCBPTr6de9ubNbc+3ghTTrUIlSTveoJD2fPhe4OGjhBMViUPk0TnOYAf+IfkI0LCgkMnCAJBVVCjTACXae5skAI/7GpTKkA8YAEJRCvbEIfpQfcnr/XBh21ajqPOnK8OzEauuJdFEDcHw5IhogikEGJYA4prReaPuN0J5gXOs+Dt1V+95wN6oH63z+vpAsIWjIKcaVNZXQ8hKjXlTzuMGcuPI6HGB5+DyVQbpavx+Ay81KMma3clnz1xZDuLCl1TEAFEGttiHW+eAjXTkua13dcOBQuvg2QpEsTO4YYogK05Jy8VI4Wv88q5hZaf9I2uf6iBDn+x8=",
  906,
);
function extraCreate(p, kind, z) {
  var b = {
    kind: kind,
    name: BR_BOSSES[kind - 1].n,
    hp: kind === 2 ? 46 : 34,
    max: kind === 2 ? 46 : 34,
    z: z,
    y: 6,
    face: -1,
    state: "loading",
    t0: BR.t,
    until: BR.t,
    parts: [],
    marks: [],
    phase: 1,
    flashEnd: 0,
    lostEnd: 0,
    lostSeg: -1,
    seen: {},
    hitsTaken: 0,
    count: 0,
    positionKeys: {},
    markKeys: {},
    rotationKeys: {},
  };
  if (kind === 2) b.rig = p.widowLite ? WD_PARTS_LITE : WD_PARTS;
  if (kind === 3) {
    b.mirrorA = BR_ZMAX - 1;
    b.mirrorB = BR_ZMIN + 1;
    b.shiftCount = 0;
  }
  p.boss = b;
  return b;
}
function extraParts(b) {
  return b.kind === 2 ? b.rig || WD_PARTS : GW_PARTS;
}
function extraLoad(p) {
  var b = p.boss,
    parts = extraParts(b);
  for (var n = 0; n < 4 && b.parts.length < parts.length; n++) {
    var d = parts[b.parts.length],
      id = brMesh(d[5], d[4], d[3], brColor(d[6]), d[7] === "eyes" ? 0.9 : 0.33);
    if (id === null || id === undefined) return false;
    b.parts.push(id);
  }
  if (b.parts.length === parts.length && b.marks.length < (b.kind === 3 ? 8 : 6)) {
    var m = brMesh(0.35, 0.35, 0.35, [225, 180, 120], 0.65);
    if (m === null || m === undefined) return false;
    b.marks.push(m);
    bsHideMark(b, b.marks.length - 1);
  }
  if (b.parts.length === parts.length && b.marks.length === (b.kind === 3 ? 8 : 6)) {
    b.y = 6;
    bsSetState(b, "intro", 34);
  }
  return true;
}
function p02_extraVisual(b) {
  var parts = extraParts(b),
    lower = 0,
    lean = 0,
    arm = 0;
  if (b.kind === 2 && b.webLunge) {
    arm = b.webLunge.stage === "wind" ? 0.34 : -0.2;
    lean = b.webLunge.stage === "wind" ? -0.18 : 0.27;
  } else if (b.kind === 2 && (b.state === "biteWind" || b.state === "biteBurst")) {
    arm = b.state === "biteWind" ? 0.34 : -0.22;
    lean = b.state === "biteWind" ? -0.14 : 0.22;
  } else if (b.kind === 3 && b.guard) {
    arm = b.guard.stage === "wind" ? 0.36 : -0.22;
    lean = b.guard.stage === "wind" ? -0.12 : 0.18;
  } else if (
    b.state === "threadWind" ||
    b.state === "shotWind" ||
    b.state === "glassWind" ||
    b.state === "rainWind" ||
    b.state === "dartWind" ||
    b.state === "crossWind"
  ) {
    arm = 0.24;
    lean = -0.1;
  } else if (b.state === "lungeWind") {
    arm = 0.32;
    lean = -0.2;
  } else if (b.state === "lunge") {
    arm = -0.2;
    lean = 0.28;
    lower = -0.25;
  } else if (b.state === "recover" || b.state === "webBreak" || b.state === "stagger") {
    lower = -0.18;
    lean = 0.1;
  } else if (b.state === "dead") {
    lower = -Math.min(2.25, (BR.t - b.t0) * 0.055);
    lean = 0.2;
  }
  for (var i = 0; i < b.parts.length; i++) {
    var d = parts[i],
      role = d[7],
      a = d[0],
      y = d[1],
      w = d[2],
      leg = role.indexOf("leg") === 0 || role.indexOf("boot") === 0;
    if (leg && b.state === "stalk") {
      var legGroup = d[9] === undefined ? i % 2 : d[9] % 2;
      var step = Math.sin(Math.floor(BR.t / 4) * 1.15 + legGroup * Math.PI);
      a += step * (b.kind === 2 ? 0.07 : 0.11);
      y += Math.max(0, step) * (b.kind === 2 ? 0.07 : 0.1);
    }
    if (role.indexOf("arm") === 0 || role === "shard") {
      y += arm;
      a += arm * (a < 0 ? -1 : 1);
    }
    var v = bsWorld(BR_LANE_X + w, b.y + y + lower, b.z + (a + lean) * b.face, d[4]),
      key = v
        .map(function (x) {
          return Math.round(x * 100) / 100;
        })
        .join(",");
    if (b.positionKeys[i] !== key) {
      ba.setPosition(b.parts[i], v[0], v[1], v[2]);
      b.positionKeys[i] = key;
    }
    var rot = (d[8] || 0) * b.face,
      rkey = Math.round(rot * 100) / 100;
    if (b.rotationKeys[i] !== rkey) {
      brTry(
        (function (id, r) {
          return function () {
            ba.setEntityRotation(id, r, 0, 0);
          };
        })(b.parts[i], rkey),
      );
      b.rotationKeys[i] = rkey;
    }
  }
  var ix = b.kind === 2 ? 6 : 5,
    d = parts[ix],
    hot =
      BR.t < b.flashEnd ||
      b.state === "threadWind" ||
      b.state === "shotWind" ||
      b.state === "glassWind" ||
      b.state === "lungeWind" ||
      (b.kind === 2 && !!b.webLunge) ||
      b.state === "biteWind" ||
      b.state === "rainWind" ||
      b.state === "dartWind" ||
      b.state === "crossWind" ||
      (b.kind === 3 && !!b.guard);
  if (b.eyeKey !== hot) {
    b.eyeKey = hot;
    var color = BR.t < b.flashEnd ? [255, 255, 255] : hot ? [255, 238, 205] : brColor(d[6]);
    brTry(function () {
      ba.updateMeshEntity(b.parts[ix], "Box", brMeshOpts(d[5], d[4], d[3], color, hot ? 1 : 0.9));
    });
    for (var ei = 0; ei < parts.length; ei++) {
      if (ei === ix || String(parts[ei][7]).indexOf("eyes") !== 0) continue;
      (function (j, def) {
        brTry(function () {
          ba.updateMeshEntity(
            b.parts[j],
            "Box",
            brMeshOpts(def[5], def[4], def[3], color, hot ? 1 : 0.9),
          );
        });
      })(ei, parts[ei]);
    }
  }
}
function extraMark(b, i, z, y, width, height, len, color) {
  var id = b.marks[i];
  if (!id) return;
  var shape = [width, height, len, color].join("/");
  b.markShapes = b.markShapes || {};
  if (b.markShapes[i] !== shape) {
    b.markShapes[i] = shape;
    var c = brColor(color);
    ba.updateMeshEntity(id, "Box", brMeshOpts(width, height, len, c, 0.8));
  }
  var w = bsWorld(BR_LANE_X + 0.18, y, z, height),
    key = w
      .map(function (n) {
        return Math.round(n * 100) / 100;
      })
      .join(",");
  if (b.markKeys[i] !== key) {
    ba.setPosition(id, w[0], w[1], w[2]);
    b.markKeys[i] = key;
  }
}
function extraHint(p, text, dur, good) {
  p.callout = { text: text, until: BR.t + (dur || 24), good: !!good, hot: !good };
  brHud(p);
}
function wdPlanDarts(p, pl, overlap) {
  var b = p.boss,
    dir = pl.z >= b.z ? 1 : -1,
    fire = BR.t + 18;
  b.darts = [{ i: 4, z: b.z, dir: dir, at: fire, age: 0 }];
  var other = brClamp(pl.z + dir * 7, BR_ZMIN + 0.3, BR_ZMAX - 0.3);
  b.darts.push({ i: 5, z: other, dir: -dir, at: fire + (b.phase === 2 ? 3 : 7), age: 0 });
  extraHint(
    p,
    overlap === "rain"
      ? "SILK RAIN + NEEDLES — MOVE OR JUMP"
      : overlap
        ? "THREAD + NEEDLES — JUMP OR DASH"
        : "SILK NEEDLES — JUMP OR DASH",
    27,
  );
}
function wdDartTick(p, pl) {
  var b = p.boss;
  if (b.kind !== 2 || !b.darts) return;
  if (b.state === "dead" || b.state === "stagger" || b.state === "intro") {
    b.darts = null;
    bsHideMark(b, 4);
    bsHideMark(b, 5);
    return;
  }
  var keep = [];
  for (var i = 0; i < b.darts.length; i++) {
    var d = b.darts[i],
      armed = BR.t >= d.at;
    if (armed) {
      d.z += d.dir * (b.phase === 2 ? 0.54 : 0.46);
      d.age++;
    }
    if (d.z < BR_ZMIN || d.z > BR_ZMAX || d.age > 105) {
      bsHideMark(b, d.i);
      continue;
    }
    extraMark(b, d.i, d.z, 0.52, 0.32, 0.38, 0.55, armed ? "#f4d5ca" : "#e6ac6d");
    if (armed && Math.abs(pl.z - d.z) < 0.65 && pl.y < 1) bsHitPlayer(p, pl, "silk needle");
    keep.push(d);
  }
  b.darts = keep.length ? keep : null;
}
function gwPlanCross(p, pl) {
  var b = p.boss,
    left = brClamp(pl.z - 6, BR_ZMIN + 0.2, BR_ZMAX - 0.2),
    right = brClamp(pl.z + 6, BR_ZMIN + 0.2, BR_ZMAX - 0.2);
  b.crossShots = [
    { i: 4, z: left, dir: 1, age: 0 },
    { i: 5, z: right, dir: -1, age: 0 },
  ];
  b.crossEcho = null;
  extraHint(p, "TWO GLASS SHARDS — JUMP OR DASH", 30);
}
function gwCrossTick(p, pl) {
  var b = p.boss;
  if (b.kind !== 3 || (!b.crossShots && !b.crossEcho)) return;
  if (b.state === "dead" || b.state === "stagger" || b.state === "intro") {
    b.crossShots = null;
    b.crossEcho = null;
    bsHideMark(b, 4);
    bsHideMark(b, 5);
    bsHideMark(b, 2);
    return;
  }
  var armed = b.state === "crossVolley",
    keep = [],
    shots = b.crossShots || [];
  for (var i = 0; i < shots.length; i++) {
    var d = shots[i];
    if (armed) {
      d.z += d.dir * (b.phase === 2 ? 0.48 : 0.4);
      d.age++;
    }
    if (d.z < BR_ZMIN || d.z > BR_ZMAX || d.age > 45) {
      bsHideMark(b, d.i);
      continue;
    }
    extraMark(b, d.i, d.z, 0.44, 0.42, 0.46, 0.56, armed ? "#a9f1e4" : "#e8b875");
    if (armed && Math.abs(pl.z - d.z) < 0.65 && pl.y < 0.96) bsHitPlayer(p, pl, "crossfire shard");
    keep.push(d);
  }
  b.crossShots = keep.length ? keep : null;
  if (armed && b.phase === 2 && b.crossEchoAt && BR.t >= b.crossEchoAt && !b.crossEchoUsed) {
    b.crossEchoUsed = true;
    b.crossEcho = { z: brClamp(pl.z, BR_ZMIN + 1.3, BR_ZMAX - 1.3), fire: BR.t + 24, end: BR.t + 29 };
    extraHint(p, "CROSSFIRE + GLASS MARK — MOVE", 28);
  }
  var e = b.crossEcho;
  if (e) {
    var burst = BR.t >= e.fire;
    extraMark(
      b,
      2,
      e.z,
      burst ? 0.48 : 0.04,
      1.05,
      burst ? 0.9 : 0.06,
      2.6,
      burst ? "#a4e9dc" : "#e8b46d",
    );
    if (burst && Math.abs(pl.z - e.z) < 1.35 && pl.y < 1.05) bsHitPlayer(p, pl, "crossfire mark");
    if (BR.t >= e.end) {
      bsHideMark(b, 2);
      b.crossEcho = null;
    }
  }
}
function wdThreadLunge(p, pl) {
  var b = p.boss,
    now = BR.t;
  if (b.kind !== 2) return;
  if (b.state !== "threadActive") {
    if (b.webLunge) {
      bsHideMark(b, 3);
      b.webLunge = null;
    }
    return;
  }
  if (!b.webLunge && b.webLungeLeft > 0 && now >= b.nextWebLunge) {
    var dir = pl.z >= b.z ? 1 : -1,
      travel = brClamp(Math.abs(pl.z - b.z) + 1.5, 4, 9);
    b.face = dir;
    b.webLunge = {
      stage: "wind",
      from: b.z,
      to: brClamp(b.z + dir * travel, BR_ZMIN + 0.6, BR_ZMAX - 0.6),
      until: now + (b.phase === 2 ? 14 : 17),
    };
    extraHint(p, "THREAD + LUNGE — JUMP OR DASH", 24);
  }
  var w = b.webLunge;
  if (!w) return;
  if (w.stage === "wind") {
    extraMark(b, 3, (w.from + w.to) / 2, 0.04, 1, 0.06, Math.abs(w.to - w.from) + 0.7, "#ef9869");
    if (now >= w.until) {
      w.stage = "rush";
      w.start = now;
      w.until = now + 8;
      brSound(p, "sweep", 0.5, 1);
    }
  } else {
    b.z = w.from + (w.to - w.from) * brEase((now - w.start) / 8);
    if (Math.abs(pl.z - b.z) < 1.35 && pl.y < 1.15) bsHitPlayer(p, pl, "thread lunge");
    if (now >= w.until) {
      b.z = w.to;
      bsHideMark(b, 3);
      b.webLunge = null;
      b.webLungeLeft--;
      b.nextWebLunge = now + 5;
    }
  }
}
function wdCloseBite(p, pl) {
  var b = p.boss;
  if (b.kind !== 2) return;
  var now = BR.t,
    eligible = b.state === "stalk" || b.state === "recover";
  if (eligible && Math.abs(pl.z - b.z) < 3.05 && now >= (b.biteCooldown || 0))
    b.biteNear = (b.biteNear || 0) + 1;
  else b.biteNear = 0;
  if ((b.biteNear || 0) >= 8) {
    b.biteNear = 0;
    b.face = pl.z >= b.z ? 1 : -1;
    bsSetState(b, "biteWind", b.phase === 2 ? 13 : 16);
    extraHint(p, "WIDOW PINCER — JUMP OR DASH", 24);
    brSound(p, "click", 0.45, 1);
  }
}
function glassGuard(p, pl) {
  var b = p.boss,
    now = BR.t;
  if (b.kind !== 3) return;
  if (b.state === "dead" || b.state === "stagger" || b.state === "intro") {
    if (b.guard) {
      b.guard = null;
      bsHideMark(b, 3);
    }
    b.nearTicks = 0;
    return;
  }
  var eligible =
    b.state === "stalk" || b.state === "recover" || b.state === "shot" || b.state === "crossVolley";
  if (!b.guard) {
    if (eligible && Math.abs(pl.z - b.z) < 3.4 && now >= (b.guardCooldown || 0))
      b.nearTicks = (b.nearTicks || 0) + 1;
    else b.nearTicks = 0;
    if ((b.nearTicks || 0) >= 8) {
      b.nearTicks = 0;
      b.guard = { stage: "wind", until: now + (b.phase === 2 ? 13 : 16) };
      extraHint(p, "GLASS GUARD — JUMP OR DASH AWAY", 25);
      brSound(p, "click", 0.45, 1.2);
    }
  }
  var g = b.guard;
  if (!g) return;
  if (g.stage === "wind") {
    extraMark(b, 3, b.z, 0.04, 1.1, 0.07, 6.4, "#e8ae70");
    if (now >= g.until) {
      g.stage = "burst";
      g.until = now + 5;
      brSound(p, "hit3", 0.48, 1.2);
    }
  } else {
    extraMark(b, 3, b.z, 0.38, 1.1, 0.72, 6.4, "#a6ecdc");
    if (Math.abs(pl.z - b.z) < 3.2 && pl.y < 1.05) bsHitPlayer(p, pl, "glass guard");
    if (now >= g.until) {
      bsHideMark(b, 3);
      b.guard = null;
      b.guardCooldown = now + 6;
    }
  }
}
function extraTick(p, pl) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    if (!extraLoad(p)) {
      bsClear(p);
      p.mode = "hub";
      brMsg(
        p.id,
        "Boss could not spawn (mesh limit). Use /game retry after checking entity limits.",
        "#ff9b8d",
      );
    }
    return;
  }
  var now = BR.t,
    done = now >= b.until,
    dz = pl.z - b.z;
  if (b.state === "intro") {
    var u = (now - b.t0) / (b.until - b.t0);
    b.y = 6 * (1 - brEase(Math.min(1, u * 1.5)));
    b.face = dz >= 0 ? 1 : -1;
    if (done) {
      b.y = 0;
      bsSetState(b, "stalk", 22);
    }
  } else if (b.state === "stalk") {
    b.face = dz >= 0 ? 1 : -1;
    var dist = Math.abs(dz),
      want = dist > 7 ? 1 : dist < 3.2 ? -1 : 0;
    b.z = brClamp(b.z + want * b.face * (b.phase === 2 ? 0.09 : 0.07), BR_ZMIN + 0.6, BR_ZMAX - 0.6);
    if (done && !(b.kind === 3 && b.guard)) {
      b.count++;
      if (b.kind === 2) {
        var move = b.count % 4;
        if (move === 1) {
          var c = brClamp(pl.z, BR_ZMIN + 3, BR_ZMAX - 3);
          b.anchorA = c - 2.8;
          b.anchorB = c + 2.8;
          bsSetState(b, "threadWind", b.phase === 2 ? 18 : 21);
          extraHint(p, "SILK THREAD CHARGING — MOVE OR BREAK ANCHOR", 29);
        } else if (move === 2) {
          b.lungeFrom = b.z;
          b.lungeTo = brClamp(
            b.z + b.face * brClamp(Math.abs(dz) + 2, 5, 9),
            BR_ZMIN + 0.6,
            BR_ZMAX - 0.6,
          );
          bsSetState(b, "lungeWind", b.phase === 2 ? 14 : 17);
          extraHint(p, "WIDOW LUNGE — JUMP OR DASH", 24);
        } else if (move === 3) {
          b.rainRound = 0;
          b.rainZ = brClamp(pl.z, BR_ZMIN + 1.4, BR_ZMAX - 1.4);
          bsSetState(b, "rainWind", b.phase === 2 ? 17 : 20);
          wdPlanDarts(p, pl, "rain");
        } else {
          wdPlanDarts(p, pl, false);
          bsSetState(b, "dartWind", 18);
        }
      } else {
        var gm = b.count % 4;
        if (gm === 1) {
          b.shotWall = b.phase === 2 ? (b.face > 0 ? b.mirrorA : b.mirrorB) : b.mirrorA;
          b.shotDir = b.shotWall >= b.z ? 1 : -1;
          bsSetState(b, "shotWind", b.phase === 2 ? 22 : 28);
          extraHint(p, "MIRROR SHARD — OUT AND BACK", 30);
        } else if (gm === 2) {
          b.glassZ = brClamp(pl.z, BR_ZMIN + 1.3, BR_ZMAX - 1.3);
          bsSetState(b, "glassWind", b.phase === 2 ? 22 : 28);
          extraHint(p, "GLASS MARK — MOVE CLEAR", 30);
        } else if (gm === 3) {
          b.shiftWhich = b.phase === 2 && b.shiftCount % 2 === 1 ? "mirrorB" : "mirrorA";
          b.shiftCount++;
          var right = b.shiftWhich === "mirrorA";
          var near = right ? BR_ZMAX - 4.5 : BR_ZMIN + 4.5,
            far = right ? BR_ZMAX - 1 : BR_ZMIN + 1;
          b.shiftTo = Math.abs(b[b.shiftWhich] - far) < 0.1 ? near : far;
          bsSetState(b, "glassShiftWind", 22);
          extraHint(p, "MIRROR SHIFT — WATCH THE OUTLINE", 26);
        } else {
          gwPlanCross(p, pl);
          bsSetState(b, "crossWind", b.phase === 2 ? 22 : 26);
        }
      }
    }
  } else if (b.state === "threadWind" || b.state === "threadActive") {
    var active = b.state === "threadActive";
    extraMark(b, 0, b.anchorA, 0.32, 0.42, 0.64, 0.42, "#b98a75");
    extraMark(b, 1, b.anchorB, 0.32, 0.42, 0.64, 0.42, "#b98a75");
    extraMark(
      b,
      2,
      (b.anchorA + b.anchorB) / 2,
      0.4,
      0.12,
      0.12,
      b.anchorB - b.anchorA,
      active ? "#f1796b" : "#e3c48d",
    );
    if (active && pl.z >= b.anchorA && pl.z <= b.anchorB && pl.y < 0.9)
      bsHitPlayer(p, pl, "silk thread");
    if (done) {
      if (!active) {
        bsSetState(b, "threadActive", b.phase === 2 ? 94 : 74);
        b.webLungeLeft = b.phase === 2 ? 3 : 2;
        b.webLunge = null;
        b.nextWebLunge = BR.t + 9;
        wdPlanDarts(p, pl, true);
      } else {
        bsHideAll(b);
        bsSetState(b, "recover", b.phase === 2 ? 12 : 17);
        extraHint(p, "OPENING — STRIKE", 12, true);
      }
    }
  } else if (b.state === "lungeWind") {
    extraMark(
      b,
      3,
      (b.lungeFrom + b.lungeTo) / 2,
      0.04,
      1,
      0.06,
      Math.abs(b.lungeTo - b.lungeFrom) + 0.7,
      "#ed9b66",
    );
    if (done) {
      bsSetState(b, "lunge", 8);
      brSound(p, "sweep", 0.5, 0.9);
    }
  } else if (b.state === "lunge") {
    var q = brEase((now - b.t0) / 8);
    b.z = b.lungeFrom + (b.lungeTo - b.lungeFrom) * q;
    if (Math.abs(pl.z - b.z) < 1.35 && pl.y < 1.15) bsHitPlayer(p, pl, "widow lunge");
    if (done) {
      b.z = b.lungeTo;
      bsHideAll(b);
      bsSetState(b, "recover", b.phase === 2 ? 14 : 19);
      extraHint(p, "OPENING — STRIKE", 12, true);
    }
  } else if (b.state === "biteWind") {
    extraMark(b, 3, b.z, 0.04, 1.05, 0.07, 6.2, "#e7a571");
    if (done) {
      bsSetState(b, "biteBurst", 5);
      brSound(p, "hit3", 0.5, 0.9);
    }
  } else if (b.state === "biteBurst") {
    extraMark(b, 3, b.z, 0.4, 1.05, 0.76, 6.2, "#e8c1a8");
    if (Math.abs(pl.z - b.z) < 3.1 && pl.y < 1.05) bsHitPlayer(p, pl, "widow pincer");
    if (done) {
      bsHideMark(b, 3);
      b.biteCooldown = now + 20;
      bsSetState(b, "recover", b.phase === 2 ? 9 : 13);
      extraHint(p, "OPENING — STRIKE", 12, true);
    }
  } else if (b.state === "rainWind") {
    extraMark(b, 3, b.rainZ, 0.04, 1.05, 0.06, 2.8, "#edb66f");
    if (done) {
      bsSetState(b, "rainBurst", 5);
      brSound(p, "hit3", 0.45, 1.2);
    }
  } else if (b.state === "rainBurst") {
    extraMark(b, 3, b.rainZ, 0.48, 1, 0.9, 2.8, "#e5c9b1");
    if (Math.abs(pl.z - b.rainZ) < 1.4 && pl.y < 1.05) bsHitPlayer(p, pl, "silk rain");
    if (done) {
      bsHideMark(b, 3);
      if (b.rainRound === 0) {
        b.rainRound = 1;
        b.rainZ = brClamp(pl.z, BR_ZMIN + 1.4, BR_ZMAX - 1.4);
        bsSetState(b, "rainWind", b.phase === 2 ? 17 : 20);
        extraHint(p, "SECOND SILK MARK — KEEP MOVING", 24);
      } else {
        bsSetState(b, "recover", b.phase === 2 ? 12 : 17);
        extraHint(p, "OPENING — STRIKE", 12, true);
      }
    }
  } else if (b.state === "dartWind") {
    if (done) bsSetState(b, "dartVolley", 110);
  } else if (b.state === "dartVolley") {
    if ((!b.darts && now > b.t0 + 1) || done) {
      bsHideMark(b, 4);
      bsHideMark(b, 5);
      b.darts = null;
      bsSetState(b, "recover", b.phase === 2 ? 12 : 16);
      extraHint(p, "OPENING — STRIKE", 12, true);
    }
  } else if (b.state === "crossWind") {
    if (done) {
      b.crossEchoAt = BR.t + 6;
      b.crossEchoUsed = false;
      bsSetState(b, "crossVolley", 100);
    }
  } else if (b.state === "crossVolley") {
    if ((!b.crossShots && !b.crossEcho && now > b.t0 + 1) || done) {
      bsHideMark(b, 4);
      bsHideMark(b, 5);
      bsHideMark(b, 2);
      b.crossShots = null;
      b.crossEcho = null;
      bsSetState(b, "recover", b.phase === 2 ? 14 : 19);
      extraHint(p, "OPENING — STRIKE", 14, true);
    }
  } else if (b.state === "glassShiftWind") {
    extraMark(b, 1, b.shiftTo, 1.1, 0.35, 2, 0.2, "#e8b46d");
    if (done) {
      b[b.shiftWhich] = b.shiftTo;
      bsHideMark(b, 1);
      bsSetState(b, "recover", 14);
      extraHint(p, "MIRROR SET — STRIKE", 12, true);
    }
  } else if (b.state === "shotWind") {
    var routeLen = Math.abs(b.shotWall - b.z) + 0.8,
      routeMid = (b.z + b.shotWall) / 2;
    extraMark(b, 1, routeMid, 0.035, 1.05, 0.06, routeLen, "#e4be79");
    extraMark(b, 2, routeMid, 0.14, 0.52, 0.06, routeLen, "#88d8d0");
    if (done) {
      b.shotZ = b.z;
      b.shotHome = b.z;
      b.shotAge = 0;
      b.bounced = false;
      bsHideMark(b, 1);
      bsHideMark(b, 2);
      bsSetState(b, "shot", 150);
      brSound(p, "sweep", 0.45, 1.2);
    }
  } else if (b.state === "shot") {
    b.shotAge++;
    b.shotZ += b.shotDir * (b.phase === 2 ? 0.52 : 0.46);
    if (
      !b.bounced &&
      ((b.shotDir < 0 && b.shotZ <= b.shotWall) || (b.shotDir > 0 && b.shotZ >= b.shotWall))
    ) {
      b.shotZ = b.shotWall;
      b.shotDir = -b.shotDir;
      b.bounced = true;
      extraHint(p, "BOUNCE — JUMP OR DASH", 22);
      brSound(p, "hit", 0.4, 1.6);
    }
    extraMark(b, 0, b.shotZ, 0.42, 0.5, 0.5, 0.55, b.bounced ? "#9af2df" : "#d7f6e8");
    if (Math.abs(pl.z - b.shotZ) < 0.65 && pl.y < 0.92) bsHitPlayer(p, pl, "glass shard");
    if ((b.bounced && (b.shotDir > 0 ? b.shotZ >= b.shotHome : b.shotZ <= b.shotHome)) || done) {
      bsHideAll(b);
      bsSetState(b, "recover", b.phase === 2 ? 14 : 18);
      extraHint(p, "OPENING — STRIKE", 14, true);
    }
  } else if (b.state === "glassWind") {
    extraMark(b, 2, b.glassZ, 0.04, 1.05, 0.06, 2.6, "#e8b46d");
    if (done) {
      bsSetState(b, "glassBurst", 5);
      brSound(p, "hit3", 0.55, 1.2);
    }
  } else if (b.state === "glassBurst") {
    extraMark(b, 2, b.glassZ, 0.48, 0.85, 0.9, 2.6, "#a4e9dc");
    if (Math.abs(pl.z - b.glassZ) < 1.35 && pl.y < 1.05) bsHitPlayer(p, pl, "glass burst");
    if (done) {
      bsHideAll(b);
      bsSetState(b, "recover", b.phase === 2 ? 16 : 22);
      extraHint(p, "OPENING — STRIKE", 14, true);
    }
  } else if (b.state === "recover" || b.state === "webBreak" || b.state === "stagger") {
    if (done && !(b.kind === 3 && b.guard))
      bsSetState(b, "stalk", b.kind === 2 ? (b.phase === 2 ? 8 : 12) : b.phase === 2 ? 13 : 19);
  } else if (b.state === "dead") {
    if (done) {
      bsClear(p);
      brVictory(p);
      return;
    }
  }
  if (p.mode === "defeat") return;
  b.z = brClamp(b.z, BR_ZMIN + 0.4, BR_ZMAX - 0.4);
  wdThreadLunge(p, pl);
  if (p.mode === "defeat") return;
  wdDartTick(p, pl);
  if (p.mode === "defeat") return;
  wdCloseBite(p, pl);
  if (p.mode === "defeat") return;
  gwCrossTick(p, pl);
  if (p.mode === "defeat") return;
  glassGuard(p, pl);
  if (p.mode === "defeat") return;
  if (b.kind === 3 && b.state !== "stagger" && b.state !== "dead" && b.state !== "intro") {
    extraMark(b, 6, b.mirrorA, 1.1, 0.32, 2, 0.2, "#85c5c0");
    if (b.phase === 2) extraMark(b, 7, b.mirrorB, 1.1, 0.32, 2, 0.2, "#85c5c0");
    else bsHideMark(b, 7);
  }
  try {
    extraVisual(b);
  } catch (e) {
    bsClear(p);
    p.mode = "hub";
    brMsg(p.id, "Fight stopped: boss mesh update failed (" + String(e) + ").", "#ff9b8d");
  }
}
function extraStrike(p, pl, pogoOnly) {
  var b = p.boss,
    dz = b.z - pl.z,
    rel = pl.y - b.y;
  if (
    b.kind === 2 &&
    (b.state === "threadWind" || b.state === "threadActive") &&
    !pogoOnly &&
    pl.y < 2.2
  ) {
    for (var i = 0; i < 2; i++) {
      var az = i === 0 ? b.anchorA : b.anchorB,
        ad = (az - pl.z) * p.face;
      if (ad >= -0.5 && ad <= 2.9) {
        b.webLunge = null;
        b.webLungeLeft = 0;
        bsHideAll(b);
        bsSetState(b, "webBreak", 27);
        extraHint(p, "ANCHOR CUT — THREAD BROKEN", 24, true);
        brSound(p, "hit", 0.4, 1.5);
        brParticles(brW(BR_LANE_X, 0.4, az), [1, 0.9, 0.7, 1], 7, 0.3, 0.2);
        return false;
      }
    }
  }
  var height = b.kind === 2 ? 4 : 3.4,
    pogo = !pl.ground && Math.abs(dz) < 1.35 && rel >= height * 0.35 && rel <= height + 1.4,
    front = dz * p.face >= -0.7 && dz * p.face <= 2.9 && rel > -1 && rel < height;
  if (pogo && p.pogoUsed) return false;
  if (!pogo && (pogoOnly || !front)) return false;
  brHitSlash(p, b.z - p.face * 0.3, b.y + 1.7, pogo);
  b.hp--;
  b.flashEnd = BR.t + 3;
  b.lostSeg = Math.ceil((b.hp / b.max) * 20);
  b.lostEnd = BR.t + 6;
  brParticles(brW(BR_LANE_X + 0.4, b.y + 1.7, b.z - p.face * 0.3), [1, 0.93, 0.8, 1], 7, 0.35, 0.22);
  brSound(p, "hit", 0.45, 1.3);
  if (pogo) {
    p.pogoUsed = true;
    p.pogoPose = true;
    var v = brVel(p.id);
    brTry(function () {
      ba.setVelocity(p.id, 0, BR_POGO, v[2] * 0.3);
    });
    p.jumpLock = BR.t + 5;
  }
  if (b.hp <= 0) {
    b.hp = 0;
    b.webLunge = null;
    b.webLungeLeft = 0;
    b.darts = null;
    b.crossShots = null;
    b.crossEcho = null;
    if (b.kind === 3) b.guard = null;
    bsHideAll(b);
    bsSetState(b, "dead", 40);
    p.big = { text: b.name.toUpperCase() + " DEFEATED", color: "#f0d79a", until: BR.t + 60 };
    brSound(p, "levelup", 0.6, 0.7);
  } else if (b.phase === 1 && b.hp <= b.max / 2) {
    b.phase = 2;
    b.webLunge = null;
    b.webLungeLeft = 0;
    b.darts = null;
    b.crossShots = null;
    b.crossEcho = null;
    if (b.kind === 3) b.guard = null;
    bsHideAll(b);
    bsSetState(b, "stagger", 35);
    p.big = {
      text: b.kind === 2 ? "THE THREAD TIGHTENS" : "THE GLASS FRACTURES",
      sub: "INVULNERABLE · PHASE CHANGE",
      color: "#e7a06a",
      until: BR.t + 35,
    };
    brSound(p, "hit3", 0.6, 0.6);
  }
  return true;
}
var FIN_RIGS = fUnpackMetadata(
  "nVbJbtswEP0X5SoLHC5Dsje71/TS5RTkoM2xG8cyHLdBUPTfOzOkHMdwCiU+KIQyb7Y3fKM/hS0+3dzMVGVKqKIr6aSQjtbRQ5eqClgWV1g7bZZFWTT9ZvN92BW35Yix/ogJjuwN0iMyKFiMts+gb/fr/eEEpm2G6UpxGOCXyhCsVbX2PsO+rh9OQIoDKKCH5ijW8ikwxsUeA2HaTb3b9fsjRldIGDJzDIXAJ86tDiGiZsB+eNqyOVWquQadQkAFfGJ05QlgWttaRYBVX3dsDxweKuRsFGcjSKkeLQGcRnAc4XE7/DokhIuEMJyEipwJ5w/84JRgqb0GAvysn5K54gCR/2/imL2E45J7bDy2ZN4/98lcaJO+6DEC4NHcdLG1ZH4YhsNqnhAmTocsck+pTM38plSkSS7xV1x12MTQcJPqbbfp56mvRPVUxBhEx9LI9AkRYYRdgrxMYwg8TOzaiv+XB6EiNdfyBG+HQ7tSJwMyDQG5lukxdEJ4zTdJablaRo88YkQL0YIJLmolUwQyZ2jRNDL99ePhur9TPwpBogdvgjEBgobILIn76J06+YEMy+ufP4vsxlh1HW2+aTnWdYpFryMARCQwAqZYM7mfZ6WwLwyoNTiqxFNichculwJUCgPRuBAAvUKPNByQnGv3Kuvw/0oksEVqhfcYHIJVb9cF1xI4KKfQeA+gKbcogU8J+hA/8BY/MJ2fifTAW/TAGT0fYkddZke9g50PkaMuk6Nub8vC83JSabXMspIg0+XZH62r4opct4Z1sG664aFPWj4KM11X2WqUv07ZcQINZZ73y3MyJ68+yR6JYnaddL+zJIL1ie6zMbBQsi5LH7RN3PHqakODLxI+y4LhORfLETSMks+C0TfOyobMGv5Oc3JP4k1CmVacjI/nOrnMLnTLlsVoNey38zQ4EmIiZCGsZJnkNX1MilSYXvkkyoRyXdd2hFrW27t5IV4l0HTUQtITGP0lbnUV5K4La/KQ/a1Z/xEDOB7cx9162+fKbGYmmjI1PdOC+XQOW2Rxfk+oz9IRO84Xu5fdKSCPaYGedDEP5Jd6f5/Z8vyFIZzKp4usWghHIBKQP2L269/9YT6uj+kQKur27z8=",
  2514,
);
function finSpiderLeg(side, root, joint, foot, depth, group) {
  function seg(a, b, col, role) {
    var dx = a[0] - b[0],
      dy = a[1] - b[1],
      len = Math.sqrt(dx * dx + dy * dy);
    FIN_RIGS[7].push([
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      depth,
      0.18,
      len,
      0.2,
      col,
      "leg" + group + role,
      Math.atan2(dx, dy),
      group,
    ]);
  }
  var a = [side * root[0], root[1]],
    j = [side * joint[0], joint[1]],
    f = [side * foot[0], foot[1]];
  seg(a, j, "#30412f", "U");
  seg(j, f, "#65755b", "L");
}
for (var finSide = -1; finSide <= 1; finSide += 2) {
  finSpiderLeg(finSide, [0.78, 2.19], [1.45, 1.42], [1.75, 0.1], -0.3, 0);
  finSpiderLeg(finSide, [0.9, 1.95], [1.83, 1.4], [2.55, 0.1], -0.14, 1);
}
var FIN_HP = { 4: 52, 5: 48, 6: 72, 7: 72 };
var FIN_MOVES = {
  4: ["peal", "drop", "resonance", "hammer"],
  5: ["cross", "alternate", "undertow", "currents"],
  6: ["furnace", "cinders", "vent", "burning"],
  7: ["sweep", "slam", "spit", "cocoons"],
};
function finaleCreate(p, kind, z) {
  var b = {
    kind: kind,
    name: BR_BOSSES[kind - 1].n,
    hp: FIN_HP[kind],
    max: FIN_HP[kind],
    z: z,
    twinZ: brClamp(z + 6, BR_ZMIN + 0.6, BR_ZMAX - 0.6),
    y: 6,
    face: -1,
    state: "loading",
    t0: BR.t,
    until: BR.t,
    parts: [],
    marks: [],
    phase: 1,
    flashEnd: 0,
    lostEnd: 0,
    lostSeg: -1,
    seen: {},
    hitsTaken: 0,
    count: 0,
    positionKeys: {},
    markKeys: {},
    rotationKeys: {},
    hazards: [],
    echoes: [],
  };
  if (kind === 6) b.heat = 0;
  if (kind === 5) {
    b.diverMax = 24;
    b.kiteMax = 24;
    b.diverHp = b.diverMax;
    b.kiteHp = b.kiteMax;
    b.solo = null;
  }
  p.boss = b;
  return b;
}
function finaleLoad(p) {
  var b = p.boss,
    parts = FIN_RIGS[b.kind];
  for (var n = 0; n < 4 && b.parts.length < parts.length; n++) {
    var d = parts[b.parts.length],
      id = brMesh(d[5], d[4], d[3], brColor(d[6]), d[7].toLowerCase().indexOf("eye") >= 0 ? 0.9 : 0.33);
    if (id === null || id === undefined) return false;
    b.parts.push(id);
  }
  if (b.parts.length === parts.length && b.marks.length < (b.kind === 5 ? 6 : 7)) {
    var m = brMesh(0.35, 0.35, 0.35, [225, 180, 120], 0.65);
    if (m === null || m === undefined) return false;
    b.marks.push(m);
    bsHideMark(b, b.marks.length - 1);
  }
  if (b.parts.length === parts.length && b.marks.length === (b.kind === 5 ? 6 : 7)) {
    b.y = 6;
    bsSetState(b, "intro", 34);
  }
  return true;
}
function finKiteLift(b) {
  if (
    (b.currentMove === "soloKiteDive" || b.currentMove === "undertow") &&
    b.state === "cast" &&
    typeof b.kiteFlightHeight === "number"
  )
    return b.kiteFlightHeight;
  return b.state === "recover" || b.state === "stagger" ? 0.25 : 0.9;
}
function finaleVisual(b, pl) {
  var parts = FIN_RIGS[b.kind],
    lean =
      b.state === "dashWind" ? -0.15 : b.state === "dash" ? 0.22 : b.state === "stagger" ? 0.12 : 0,
    lower = b.state === "stagger" ? -0.15 : b.state === "dead" ? -Math.min(2, (BR.t - b.t0) * 0.05) : 0;
  var castActive = false;
  if (b.state === "cast") {
    for (var h = 0; h < b.hazards.length; h++)
      if (BR.t >= b.hazards[h].fire) {
        castActive = true;
        break;
      }
    lean = castActive ? 0.18 : -0.12;
  }
  for (var i = 0; i < b.parts.length; i++) {
    var d = parts[i],
      role = d[7],
      twin = role.indexOf("twin") === 0,
      root = twin ? b.twinZ : b.z,
      f = twin ? (pl.z >= root ? 1 : -1) : b.face,
      a = d[0],
      y = d[1],
      extraRot = 0;
    if (b.kind === 5 && ((twin && b.kiteHp <= 0) || (!twin && b.diverHp <= 0))) {
      var hidden = brW(BR_LANE_X, -40, 20),
        hk = hidden
          .map(function (n) {
            return Math.round(n * 100) / 100;
          })
          .join(",");
      if (b.positionKeys[i] !== hk) {
        ba.setPosition(b.parts[i], hidden[0], hidden[1], hidden[2]);
        b.positionKeys[i] = hk;
      }
      continue;
    }
    if (b.kind === 5 && twin) y += finKiteLift(b);
    if (b.kind === 4 && role.indexOf("beastLeg") === 0 && b.state === "stalk") {
      var bp = Math.sin(Math.floor(BR.t / 5) * 1.05 + (d[9] % 2) * Math.PI);
      a += bp * 0.05;
      y += Math.max(0, bp) * 0.04;
    }
    if (b.kind === 7 && role.indexOf("leg") === 0 && b.state === "stalk") {
      var sp = Math.sin(Math.floor(BR.t / 4) * 1.15 + (d[9] % 2) * Math.PI);
      a += sp * 0.07;
      y += Math.max(0, sp) * 0.07;
    }
    if (
      b.kind === 7 &&
      b.state === "cast" &&
      b.currentMove === "sweep" &&
      role.indexOf("leg") === 0 &&
      d[9] === 1 &&
      d[0] > 0
    ) {
      extraRot = castActive ? -0.06 : -0.3;
      var dx = a - 0.9,
        dy = y - 1.95;
      a = 0.9 + Math.cos(extraRot) * dx + Math.sin(extraRot) * dy;
      y = 1.95 - Math.sin(extraRot) * dx + Math.cos(extraRot) * dy;
    }
    if (role.toLowerCase().indexOf("boot") >= 0 && b.state === "stalk") {
      var step = Math.sin(Math.floor(BR.t / 4) * 1.15 + (i % 2) * Math.PI);
      a += step * 0.09;
      y += Math.max(0, step) * 0.08;
    }
    if (role.toLowerCase().indexOf("arm") >= 0 && (b.state === "dashWind" || b.state === "cast")) {
      y += 0.2;
      a += a < 0 ? -0.16 : 0.16;
    }
    var v = bsWorld(BR_LANE_X + d[2], b.y + y + lower, root + (a + lean) * f, d[4]),
      key = v
        .map(function (x) {
          return Math.round(x * 100) / 100;
        })
        .join(",");
    if (b.positionKeys[i] !== key) {
      ba.setPosition(b.parts[i], v[0], v[1], v[2]);
      b.positionKeys[i] = key;
    }
    var rot = Math.round(((d[8] || 0) + extraRot) * f * 100) / 100;
    if (b.rotationKeys[i] !== rot) {
      brTry(
        (function (id, r) {
          return function () {
            ba.setEntityRotation(id, r, 0, 0);
          };
        })(b.parts[i], rot),
      );
      b.rotationKeys[i] = rot;
    }
  }
  if (b.kind === 4) {
    for (var n = 0; n < 3; n++) {
      var lit = false;
      if (b.currentMove === "peal" && b.state === "cast")
        for (var hi = 0; hi < b.hazards.length; hi++) {
          var hz = b.hazards[hi];
          if (hz.slot === 2 + n && BR.t >= hz.fire - 4 && BR.t < hz.fire + 3) lit = true;
        }
      var nk = "notch" + n;
      if (b[nk] !== lit) {
        b[nk] = lit;
        for (var ni = 0; ni < parts.length; ni++)
          if (parts[ni][7] === nk) {
            (function (id, d, on) {
              brTry(function () {
                ba.updateMeshEntity(
                  id,
                  "Box",
                  brMeshOpts(d[5], d[4], d[3], on ? [255, 232, 164] : brColor(d[6]), on ? 1 : 0.33),
                );
              });
            })(b.parts[ni], parts[ni], lit);
            break;
          }
      }
    }
  }
  if (b.kind === 6 && b.heatKey !== b.heat) {
    b.heatKey = b.heat;
    for (var pi = 0; pi < parts.length; pi++) {
      var pr = parts[pi][7];
      if (pr.indexOf("heatPip") === 0) {
        (function (id, d, on) {
          brTry(function () {
            ba.updateMeshEntity(
              id,
              "Box",
              brMeshOpts(d[5], d[4], d[3], on ? [255, 169, 98] : brColor(d[6]), on ? 1 : 0.33),
            );
          });
        })(b.parts[pi], parts[pi], Number(pr.slice(7)) < b.heat);
      }
    }
  }
  var hot = b.state === "stagger" || BR.t < b.flashEnd || b.state === "dashWind" || b.state === "cast",
    k = hot ? "hot" : "idle";
  if (k !== b.eyeKey) {
    b.eyeKey = k;
    for (var j = 0; j < parts.length; j++)
      if (parts[j][7].toLowerCase().indexOf("eye") >= 0) {
        (function (ix, d) {
          var c = hot ? [255, 238, 205] : brColor(d[6]);
          brTry(function () {
            ba.updateMeshEntity(b.parts[ix], "Box", brMeshOpts(d[5], d[4], d[3], c, hot ? 1 : 0.9));
          });
        })(j, parts[j]);
      }
  }
}
function finaleZone(b, slot, z, len, start, fire, dur, label) {
  b.hazards.push({
    type: "zone",
    slot: slot,
    z: brClamp(z, BR_ZMIN, BR_ZMAX),
    len: len,
    start: start,
    fire: fire,
    end: fire + dur,
    label: label,
  });
}
function finaleWave(b, slot, z, dir, start, fire, speed, label, high) {
  b.hazards.push({
    type: "wave",
    slot: slot,
    z: brClamp(z, BR_ZMIN + 0.1, BR_ZMAX - 0.1),
    dir: dir,
    start: start,
    fire: fire,
    speed: speed,
    age: 0,
    label: label,
    high: !!high,
  });
}
function finQueueEcho(b, h) {
  if (b.kind !== 7 || !h.recordEcho) return;
  var cap = b.phase === 2 ? 2 : 1;
  if (b.echoes.length >= cap) return;
  var used = {};
  for (var i = 0; i < b.echoes.length; i++) used[b.echoes[i].slot] = true;
  var slot = used[0] ? 1 : 0;
  b.echoes.push({
    slot: slot,
    type: h.type,
    z: h.echoOrigin,
    len: h.len,
    dir: h.dir,
    speed: h.speed,
    fire: BR.t + (b.phase === 2 ? 20 : 26),
    end: BR.t + (b.phase === 2 ? 27 : 33),
    age: 0,
  });
}
function finEchoTick(p, pl) {
  var b = p.boss,
    keep = [];
  for (var i = 0; i < b.echoes.length; i++) {
    var e = b.echoes[i],
      active = BR.t >= e.fire;
    if (e.type === "zone") {
      if (BR.t >= e.end) {
        bsHideMark(b, e.slot);
        continue;
      }
      extraMark(
        b,
        e.slot,
        e.z,
        active ? 0.42 : 0.08,
        0.85,
        active ? 0.65 : 0.08,
        e.len,
        active ? "#eee5d2" : e.fire - BR.t < 8 ? "#f1dfc7" : "#a4beb5",
      );
      if (active && Math.abs(pl.z - e.z) < e.len / 2 && pl.y < 1.05)
        bsHitPlayer(p, pl, "remembered sweep");
    } else {
      if (active) {
        e.z += e.dir * e.speed;
        e.age++;
      }
      if (e.z < BR_ZMIN || e.z > BR_ZMAX || e.age > 80) {
        bsHideMark(b, e.slot);
        continue;
      }
      if (active) {
        extraMark(b, e.slot, e.z, 0.42, 0.52, 0.6, 0.64, "#eee5d2");
        if (Math.abs(pl.z - e.z) < 0.64 && pl.y < 1) bsHitPlayer(p, pl, "remembered spit");
      } else {
        var end = e.dir > 0 ? BR_ZMAX : BR_ZMIN;
        extraMark(
          b,
          e.slot,
          (e.z + end) / 2,
          0.08,
          0.65,
          0.08,
          Math.abs(end - e.z) + 0.4,
          e.fire - BR.t < 8 ? "#f1dfc7" : "#a4beb5",
        );
      }
    }
    keep.push(e);
  }
  b.echoes = keep;
}
function finaleHazards(p, pl) {
  var b = p.boss,
    now = BR.t,
    keep = [];
  for (var i = 0; i < b.hazards.length; i++) {
    var h = b.hazards[i];
    if (now < h.start) {
      keep.push(h);
      continue;
    }
    if (h.capture) {
      h.z = brClamp(pl.z, BR_ZMIN, BR_ZMAX);
      h.capture = false;
    }
    if (h.label === "late bell bite" && now === h.start)
      extraHint(p, "LATE BELL BITE · 2 MASKS — BACK OUT", 24);
    var active = now >= h.fire;
    if (h.type === "zone") {
      if (now >= h.end) {
        finQueueEcho(b, h);
        bsHideMark(b, h.slot);
        continue;
      }
      extraMark(
        b,
        h.slot,
        h.z,
        active ? 0.42 : 0.04,
        1,
        active ? 0.76 : 0.07,
        h.len,
        active ? "#f08060" : "#e8b86d",
      );
      if (active && Math.abs(pl.z - h.z) < h.len / 2 && pl.y < 1.05) bsHitPlayer(p, pl, h.label);
    } else {
      if (active) {
        h.z += h.dir * h.speed;
        h.age++;
      }
      if (h.z < BR_ZMIN || h.z > BR_ZMAX || h.age > 80) {
        finQueueEcho(b, h);
        bsHideMark(b, h.slot);
        continue;
      }
      if (h.trace && !active) {
        var edge = h.dir > 0 ? BR_ZMAX : BR_ZMIN;
        extraMark(
          b,
          h.slot,
          (h.z + edge) / 2,
          h.slot === 2 ? 0.07 : 0.17,
          0.58,
          0.06,
          Math.abs(edge - h.z) + 0.4,
          h.slot === 2 ? "#edb66f" : "#b7d7cd",
        );
      } else
        extraMark(
          b,
          h.slot,
          h.z,
          h.high ? 2.15 : active ? 0.42 : 0.12,
          0.52,
          active ? 0.6 : 0.24,
          0.64,
          active ? (h.high ? "#b4e0da" : "#e8d9b6") : h.high ? "#80c1bd" : "#efb56e",
        );
      if (active && Math.abs(pl.z - h.z) < 0.64 && (h.high ? pl.y > 1.35 && pl.y < 3 : pl.y < 1))
        bsHitPlayer(p, pl, h.label);
    }
    keep.push(h);
  }
  b.hazards = keep;
}
function finaleStart(p, pl, move) {
  var b = p.boss,
    t = BR.t,
    phase = b.phase === 2,
    origin = b.kind === 5 && b.solo === "kite" ? b.twinZ : b.z,
    dir = pl.z >= origin ? 1 : -1,
    z = pl.z;
  b.currentMove = move;
  b.seen[move] = (b.seen[move] || 0) + 1;
  b.hazards = [];
  b.face = dir;
  if (b.kind === 6) b.heat = move === "vent" ? 0 : Math.min(3, (b.heat || 0) + 1);
  var title = "";
  if (move === "soloDiverWave") {
    title = "DIVER SOLO — TWO LOW PASSES";
    finaleWave(b, 2, b.z, dir, t, t + 20, 0.46, "diver pass");
    finaleWave(b, 3, b.z, dir, t + 8, t + 33, 0.46, "diver return");
  } else if (move === "soloDiverDrag") {
    title = "DIVER SOLO — DRAG AND RETURN";
    finaleZone(b, 2, brClamp(b.z + dir * 2.5, BR_ZMIN, BR_ZMAX), 4.2, t, t + 22, 7, "anchor drag");
    finaleZone(
      b,
      3,
      brClamp(b.z + dir * 2.5, BR_ZMIN, BR_ZMAX),
      4.2,
      t + 10,
      t + 36,
      6,
      "anchor return",
    );
  } else if (move === "soloDiverSweep") {
    title = "DIVER SOLO — TRIPLE LOW SWEEP";
    for (var sd = 0; sd < 3; sd++)
      finaleZone(
        b,
        2 + sd,
        brClamp(b.z + dir * (1.7 + sd * 1.8), BR_ZMIN, BR_ZMAX),
        2.5,
        t + sd * 6,
        t + 22 + sd * 9,
        6,
        "diver sweep",
      );
  } else if (move === "soloKiteDive") {
    title = "KITE SOLO · 2 MASK DIVES — MOVE";
    var z2 = brClamp(z + dir * 3.5, BR_ZMIN + 1, BR_ZMAX - 1);
    finaleZone(b, 2, z, 3.2, t, t + 23, 7, "kite dive");
    finaleZone(b, 3, z2, 3, t + 9, t + 38, 7, "second kite dive");
    b.kiteFlightHeight = 0.9;
    b.kiteDiveRoutes = [
      { from: b.twinZ, to: z, fire: t + 23 },
      { from: z, to: z2, fire: t + 38 },
    ];
  } else if (move === "soloKiteHigh") {
    title = "KITE SOLO — HIGH PASS, STAY LOW";
    finaleWave(b, 2, b.twinZ, z >= b.twinZ ? 1 : -1, t, t + 20, 0.46, "kite high pass", true);
    finaleZone(b, 3, z, 2.6, t + 7, t + 35, 6, "kite landing");
  } else if (move === "soloKitePursuit") {
    title = "KITE SOLO — HIGH PASS + LOCKED STRIKE";
    finaleWave(b, 2, b.twinZ, z >= b.twinZ ? 1 : -1, t, t + 20, 0.5, "kite high pass", true);
    finaleZone(b, 3, z, 2.8, t + 6, t + 34, 6, "kite landing");
    finaleZone(
      b,
      4,
      brClamp(z + dir * 3.2, BR_ZMIN, BR_ZMAX),
      2.6,
      t + 16,
      t + 46,
      6,
      "kite follow-up",
    );
  } else if (move === "peal") {
    title = phase ? "THREE PEALS + LATE BITE · 2 MASKS" : "THREE PEALS — QUICK, QUICK, DELAYED";
    for (var i = 0; i < 3; i++)
      finaleWave(
        b,
        2 + i,
        b.z + (i - 1) * 0.28,
        dir,
        t,
        t + (phase ? 18 : 22) + [0, 9, 26][i],
        phase ? 0.48 : 0.41,
        "bell peal",
      );
    if (phase)
      finaleZone(
        b,
        5,
        brClamp(b.z + dir * 2.2, BR_ZMIN, BR_ZMAX),
        3.2,
        t + 44,
        t + 64,
        6,
        "late bell bite",
      );
  } else if (move === "drop") {
    title = "BELL DROP + WAVES — MOVE OR JUMP";
    finaleZone(b, 2, z, 3.6, t, t + (phase ? 19 : 24), 7, "bell drop");
    finaleWave(b, 3, z, dir, t + 6, t + 30, 0.4, "bell landing echo");
    if (phase) finaleWave(b, 4, z, -dir, t + 8, t + 33, 0.4, "bell return echo");
  } else if (move === "resonance") {
    title = "CLAPPER HOOK — WATCH THE SWEEP";
    var hook = brClamp(b.z + dir * 2, BR_ZMIN, BR_ZMAX);
    finaleZone(b, 2, hook, 3.8, t, t + (phase ? 19 : 23), 6, "clapper hook");
    if (phase) finaleZone(b, 3, hook, 3.8, t + 8, t + 34, 6, "clapper return");
  } else if (move === "hammer") {
    title = "DEVOUR · 2 MASKS — BACK OUT";
    finaleZone(
      b,
      2,
      brClamp(b.z + dir * 2, BR_ZMIN, BR_ZMAX),
      3.4,
      t,
      t + (phase ? 19 : 23),
      6,
      "devour bite",
    );
  } else if (move === "undertow") {
    title = "KITE DIVE · 2 MASKS — LEAVE THE MARK";
    var diveZ = brClamp(z, BR_ZMIN + 1, BR_ZMAX - 1),
      diveFire = t + (phase ? 23 : 27);
    finaleZone(b, 2, b.z, 4, t, t + (phase ? 19 : 23), 6, "diver wake");
    finaleZone(b, 3, diveZ, 3, t, diveFire, 7, "kite dive");
    b.kiteFlightHeight = 0.9;
    b.kiteDiveRoutes = [{ from: b.twinZ, to: diveZ, fire: diveFire }];
  } else if (move === "currents") {
    title = "OPPOSED CURRENTS — JUMP OR DASH";
    finaleWave(
      b,
      2,
      b.z,
      z >= b.z ? 1 : -1,
      t,
      t + (phase ? 19 : 23),
      phase ? 0.47 : 0.4,
      "undertow current",
    );
    finaleWave(
      b,
      3,
      b.twinZ,
      z >= b.twinZ ? 1 : -1,
      t,
      t + (phase ? 23 : 27),
      phase ? 0.47 : 0.4,
      "high kite current",
      true,
    );
  } else if (move === "furnace") {
    title = "TONGS CLAMP · 2 MASKS — MOVE";
    finaleZone(b, 2, z, 3.2, t, t + (phase ? 21 : 26), 7, "tongs clamp");
    if (phase)
      finaleZone(
        b,
        3,
        brClamp(z + dir * 3.5, BR_ZMIN, BR_ZMAX),
        3.2,
        t + 8,
        t + 37,
        6,
        "second tongs clamp",
      );
  } else if (move === "burning") {
    title = "ASH CURTAIN — JUMP OR DASH";
    finaleWave(b, 2, b.z, dir, t, t + (phase ? 20 : 24), 0.38, "ash curtain");
    if (phase) {
      finaleZone(b, 3, z, 2.6, t + 8, t + 34, 6, "ember footprint");
      b.hazards[b.hazards.length - 1].capture = true;
    }
  } else if (move === "cinders") {
    title = "EMBER FOOTPRINTS — KEEP MOVING";
    for (var fp = 0; fp < 3; fp++) {
      var born = t + fp * 8;
      finaleZone(b, 3 + fp, z, 2.6, born, born + 24, 6, "ember footprint");
      if (fp > 0) b.hazards[b.hazards.length - 1].capture = true;
    }
    finaleZone(
      b,
      2,
      brClamp(b.z + dir * 2, BR_ZMIN, BR_ZMAX),
      4.2,
      t + (phase ? 8 : 20),
      t + (phase ? 35 : 44),
      6,
      "furnace vent",
    );
  } else if (move === "vent") {
    title = "FURNACE VENT — JUMP OR BACK OFF";
    finaleZone(b, 2, b.z, 6.4, t, t + (phase ? 20 : 24), 7, "furnace vent");
    if (phase) {
      finaleZone(b, 3, z, 2.6, t + 8, t + 32, 6, "ember footprint");
      b.hazards[b.hazards.length - 1].capture = true;
    }
  } else if (move === "sweep") {
    title = phase ? "DOUBLE LEG SWEEP — JUMP OR DASH" : "LEG SWEEP — JUMP OR DASH";
    var sw = brClamp(b.z + dir * 3, BR_ZMIN, BR_ZMAX);
    finaleZone(b, 2, sw, 6.2, t, t + (phase ? 16 : 20), 6, "leg sweep");
    if (phase) finaleZone(b, 3, sw, 6.2, t + 10, t + 31, 6, "second leg sweep");
  } else if (move === "slam") {
    title = "VEILMOTHER SLAM · 2 MASKS — MOVE";
    finaleZone(b, 2, z, 5.5, t, t + (phase ? 20 : 24), 7, "veil slam");
    if (phase)
      finaleZone(b, 3, brClamp(z + dir * 4, BR_ZMIN, BR_ZMAX), 2.6, t + 8, t + 35, 6, "falling cocoon");
  } else if (move === "spit") {
    title = phase ? "DOUBLE SILK SPIT — JUMP OR DASH" : "SILK SPIT — JUMP OR DASH";
    finaleWave(b, 2, b.z, dir, t, t + (phase ? 18 : 22), phase ? 0.5 : 0.43, "silk spit");
    if (phase) finaleWave(b, 3, b.z - dir * 0.25, dir, t + 5, t + 29, 0.5, "second silk spit");
  } else if (move === "cocoons") {
    title = "COCOON CHORUS — TWO LOW ROUTES";
    finaleWave(b, 2, BR_ZMIN + 0.5, 1, t, t + (phase ? 22 : 27), 0.36, "cocoon left");
    b.hazards[b.hazards.length - 1].trace = true;
    finaleWave(b, 3, BR_ZMAX - 0.5, -1, t + 10, t + (phase ? 45 : 50), 0.36, "cocoon right");
    b.hazards[b.hazards.length - 1].trace = true;
  } else if (move === "cross" || move === "alternate") {
    var wind = phase ? 16 : 20,
      target = brClamp(z + dir * 2, BR_ZMIN + 0.6, BR_ZMAX - 0.6),
      twin = move === "cross" || move === "alternate";
    b.dash = {
      from: b.z,
      to: target,
      twinFrom: b.twinZ,
      twinTo: brClamp(z + (z >= b.twinZ ? 1 : -1) * 2, BR_ZMIN + 0.6, BR_ZMAX - 0.6),
      wind: wind,
      duration: twin ? 18 : 9,
      twin: twin,
      alternate: twin,
      kiteFirst: move === "alternate",
    };
    title =
      move === "cross"
        ? "LOW / HIGH RELAY — WATCH BOTH"
        : move === "alternate"
          ? "CROSSING WAKE — WAIT FOR BOTH"
          : move === "hammer"
            ? "HAMMER RUSH — JUMP OR DASH"
            : "BURNING RUSH — JUMP OR DASH";
    if (phase && move !== "cross" && move !== "alternate")
      finaleZone(b, 3, z, 2.6, t, t + wind + 12, 6, "delayed strike");
    bsSetState(b, "dashWind", wind);
    extraHint(p, title, 30);
    brSound(p, "click", 0.45, 0.9);
    return;
  }
  if (b.kind === 7 && (move === "sweep" || move === "slam" || move === "spit") && b.hazards.length) {
    b.hazards[0].recordEcho = true;
    b.hazards[0].echoOrigin = b.hazards[0].z;
  }
  bsSetState(b, "cast", 240);
  extraHint(p, title, 32);
  brSound(p, "click", 0.45, 0.9);
}
function finCloseGuard(p, pl) {
  var b = p.boss;
  if (!b || [4, 6, 7].indexOf(b.kind) < 0) return;
  var now = BR.t;
  if (b.state === "stagger" || b.state === "dead" || b.state === "intro" || p.mode === "defeat") {
    if (b.closeGuard) {
      b.closeGuard = null;
      bsHideMark(b, 6);
    }
    b.guardNear = 0;
    return;
  }
  if (!b.closeGuard) {
    if (
      !(b.kind === 7 && b.currentMove === "cocoons") &&
      (b.state === "cast" || b.state === "recover") &&
      Math.abs(pl.z - b.z) < 3 &&
      now >= (b.closeGuardCooldown || 0)
    )
      b.guardNear = (b.guardNear || 0) + 1;
    else b.guardNear = 0;
    if (b.guardNear >= (b.kind === 6 ? 6 : 8)) {
      b.guardNear = 0;
      b.closeGuard = { stage: "wind", until: now + (b.kind === 4 ? 18 : 17) };
      extraHint(p, "CLOSE COUNTER — JUMP OR DASH", 23);
    }
  }
  var g = b.closeGuard;
  if (!g) return;
  if (g.stage === "wind") {
    extraMark(b, 6, b.z, 0.12, 0.95, 0.07, 5.4, "#edb879");
    if (now >= g.until) {
      g.stage = "strike";
      g.until = now + 5;
    }
  } else {
    extraMark(b, 6, b.z, 0.42, 0.95, 0.74, 5.4, "#e3ccc0");
    if (Math.abs(pl.z - b.z) < 2.7 && pl.y < 1.05) bsHitPlayer(p, pl, "close counter");
    if (now >= g.until) {
      bsHideMark(b, 6);
      b.closeGuard = null;
      b.closeGuardCooldown = now + 24;
    }
  }
}
function finaleTick(p, pl) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    if (!finaleLoad(p)) {
      bsClear(p);
      p.mode = "hub";
      brMsg(
        p.id,
        "Boss could not spawn (mesh limit). Use /game retry after checking entity limits.",
        "#ff9b8d",
      );
    }
    return;
  }
  var now = BR.t,
    done = now >= b.until,
    dz = pl.z - b.z;
  if (b.state === "intro") {
    var u = (now - b.t0) / (b.until - b.t0);
    b.y = 6 * (1 - brEase(Math.min(1, u * 1.5)));
    b.face = dz >= 0 ? 1 : -1;
    if (done) {
      b.y = 0;
      bsSetState(b, "stalk", 20);
    }
  } else if (b.state === "stalk") {
    b.face = dz >= 0 ? 1 : -1;
    if (b.kind === 5) {
      var left = brClamp(pl.z - 5, BR_ZMIN + 0.6, BR_ZMAX - 0.6),
        right = brClamp(pl.z + 5, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
      if (b.diverHp > 0) b.z += brClamp(left - b.z, -0.13, 0.13);
      if (b.kiteHp > 0) b.twinZ += brClamp(right - b.twinZ, -0.13, 0.13);
    } else {
      var want = Math.abs(dz) > 7 ? 1 : Math.abs(dz) < 3.2 ? -1 : 0;
      b.z += want * b.face * (b.phase === 2 ? 0.09 : 0.07);
    }
    if (done) {
      var move =
        b.kind === 5 && b.solo
          ? b.solo === "diver"
            ? ["soloDiverWave", "soloDiverDrag", "soloDiverSweep"][b.count % 3]
            : ["soloKiteDive", "soloKiteHigh", "soloKitePursuit"][b.count % 3]
          : FIN_MOVES[b.kind][b.count % 4];
      b.count++;
      finaleStart(p, pl, move);
    }
  } else if (b.state === "dashWind") {
    var d = b.dash;
    extraMark(b, 0, (d.from + d.to) / 2, 0.04, 1, 0.06, Math.abs(d.to - d.from) + 0.7, "#eab66d");
    if (d.twin)
      extraMark(
        b,
        1,
        (d.twinFrom + d.twinTo) / 2,
        2,
        0.7,
        0.06,
        Math.abs(d.twinTo - d.twinFrom) + 0.7,
        "#90cfcc",
      );
    if (done) {
      bsSetState(b, "dash", d.duration);
      brSound(p, "sweep", 0.5, 0.9);
    }
  } else if (b.state === "dash") {
    var d = b.dash,
      elapsed = now - b.t0,
      lowStart = d.kiteFirst ? 9 : 0,
      highStart = d.kiteFirst ? 0 : 9,
      k = brEase(Math.max(0, Math.min(1, (elapsed - lowStart) / 9)));
    b.z = d.from + (d.to - d.from) * k;
    if (elapsed >= lowStart && elapsed <= lowStart + 9 && Math.abs(pl.z - b.z) < 1.3 && pl.y < 1.15)
      bsHitPlayer(p, pl, "boss rush");
    if (d.twin) {
      var kt = brEase(Math.max(0, Math.min(1, (elapsed - highStart) / 9)));
      b.twinZ = d.twinFrom + (d.twinTo - d.twinFrom) * kt;
      if (
        elapsed >= highStart &&
        elapsed <= highStart + 9 &&
        Math.abs(pl.z - b.twinZ) < 1.15 &&
        pl.y > 1.35 &&
        pl.y < 3.2
      )
        bsHitPlayer(p, pl, "high kite crossing");
    }
    if (done) {
      b.z = d.to;
      if (d.twin) b.twinZ = d.twinTo;
      bsHideMark(b, 0);
      bsHideMark(b, 1);
      b.dash = null;
      bsSetState(b, "cast", 160);
    }
  } else if (b.state === "cast") {
    if (b.hazards.length === 0 || done) {
      bsHideAll(b);
      b.hazards = [];
      bsSetState(
        b,
        "recover",
        b.kind === 5
          ? b.phase === 2
            ? 8
            : 11
          : b.kind === 6
            ? b.phase === 2
              ? 7
              : 9
            : b.phase === 2
              ? 9
              : 12,
      );
      extraHint(p, "OPENING — STRIKE", 13, true);
    }
  } else if (b.state === "recover" || b.state === "stagger") {
    if (done)
      bsSetState(
        b,
        "stalk",
        b.kind === 5
          ? b.phase === 2
            ? 7
            : 10
          : b.kind === 6
            ? b.phase === 2
              ? 6
              : 8
            : b.phase === 2
              ? 8
              : 12,
      );
  } else if (b.state === "dead") {
    if (done) {
      bsClear(p);
      brVictory(p);
      return;
    }
  }
  if (
    b.kind === 5 &&
    b.kiteHp > 0 &&
    (b.currentMove === "soloKiteDive" || b.currentMove === "undertow") &&
    b.state === "cast" &&
    b.kiteDiveRoutes
  ) {
    var route = null;
    for (var ri = 0; ri < b.kiteDiveRoutes.length; ri++) {
      if (now <= b.kiteDiveRoutes[ri].fire + 6) {
        route = b.kiteDiveRoutes[ri];
        break;
      }
    }
    if (route) {
      var ku = brEase(brClamp((now - (route.fire - 8)) / 8, 0, 1));
      b.twinZ = route.from + (route.to - route.from) * ku;
      b.kiteFlightHeight = 0.9 - 0.65 * ku;
      extraMark(
        b,
        0,
        (route.from + route.to) / 2,
        2,
        0.7,
        0.07,
        Math.abs(route.to - route.from) + 0.8,
        "#90cfcc",
      );
    } else {
      bsHideMark(b, 0);
      b.kiteDiveRoutes = null;
    }
  }
  if (b.hazards.length && b.state !== "stagger" && b.state !== "dead") finaleHazards(p, pl);
  if (p.mode === "defeat") return;
  if (b.kind === 7 && b.echoes.length && b.state !== "stagger" && b.state !== "dead")
    finEchoTick(p, pl);
  if (p.mode === "defeat") return;
  finCloseGuard(p, pl);
  if (p.mode === "defeat") return;
  b.z = brClamp(b.z, BR_ZMIN + 0.4, BR_ZMAX - 0.4);
  b.twinZ = brClamp(b.twinZ, BR_ZMIN + 0.4, BR_ZMAX - 0.4);
  try {
    finaleVisual(b, pl);
  } catch (e) {
    bsClear(p);
    p.mode = "hub";
    brMsg(p.id, "Fight stopped: boss mesh update failed (" + String(e) + ").", "#ff9b8d");
  }
}
function finaleStrike(p, pl, pogoOnly) {
  var b = p.boss,
    roots = b.kind === 5 ? [b.z, b.twinZ] : [b.z],
    hit = null,
    height = b.kind === 7 ? 4 : 3.5;
  for (var i = 0; i < roots.length; i++) {
    if (b.kind === 5 && ((i === 0 && b.diverHp <= 0) || (i === 1 && b.kiteHp <= 0))) continue;
    var dz = roots[i] - pl.z,
      rel = pl.y - b.y - (b.kind === 5 && i === 1 ? finKiteLift(b) : 0),
      pogo = !pl.ground && Math.abs(dz) < 1.3 && rel >= height * 0.35 && rel <= height + 1.4,
      front = dz * p.face >= -0.7 && dz * p.face <= 2.9 && rel > -1 && rel < height;
    if (pogo || (!pogoOnly && front)) {
      hit = { z: roots[i], pogo: pogo, body: i };
      break;
    }
  }
  if (!hit || (hit.pogo && p.pogoUsed)) return false;
  brHitSlash(p, hit.z, b.y + 1.5 + (b.kind === 5 && hit.body === 1 ? finKiteLift(b) : 0), hit.pogo);
  var fell = false;
  if (b.kind === 5) {
    if (hit.body === 0) {
      b.diverHp = Math.max(0, b.diverHp - 1);
      fell = b.diverHp === 0;
    } else {
      b.kiteHp = Math.max(0, b.kiteHp - 1);
      fell = b.kiteHp === 0;
    }
    b.hp = b.diverHp + b.kiteHp;
  } else b.hp--;
  b.flashEnd = BR.t + 3;
  b.lostSeg = Math.ceil((b.hp / b.max) * 20);
  b.lostEnd = BR.t + 6;
  brParticles(brW(BR_LANE_X + 0.4, b.y + 1.5, hit.z), [1, 0.93, 0.8, 1], 7, 0.35, 0.22);
  brSound(p, "hit", 0.45, 1.3);
  if (hit.pogo) {
    p.pogoUsed = true;
    p.pogoPose = true;
    var v = brVel(p.id);
    brTry(function () {
      ba.setVelocity(p.id, 0, BR_POGO, v[2] * 0.3);
    });
    p.jumpLock = BR.t + 5;
  }
  if (b.hp <= 0) {
    b.hp = 0;
    b.hazards = [];
    b.echoes = [];
    b.closeGuard = null;
    b.dash = null;
    bsHideAll(b);
    bsSetState(b, "dead", 40);
    p.big = { text: b.name.toUpperCase() + " DEFEATED", color: "#f0d79a", until: BR.t + 45 };
    brSound(p, "levelup", 0.6, 0.7);
  } else if (b.kind === 5 && fell) {
    b.solo = b.diverHp > 0 ? "diver" : "kite";
    b.hazards = [];
    b.dash = null;
    bsHideAll(b);
    bsSetState(b, "stalk", 8);
    p.callout = {
      text: (b.solo === "diver" ? "DIVER" : "KITE") + " FIGHTS ALONE",
      until: BR.t + 26,
      hot: true,
    };
  } else if (b.phase === 1 && b.hp <= b.max / 2) {
    b.phase = 2;
    b.hazards = [];
    b.echoes = [];
    b.closeGuard = null;
    b.dash = null;
    bsHideAll(b);
    bsSetState(b, "stagger", 40);
    p.big = {
      text: b.kind === 7 ? "THE VEIL TEARS" : "THE FIGHT CHANGES",
      sub: "INVULNERABLE · PHASE CHANGE",
      color: "#e7a06a",
      until: BR.t + 40,
    };
    brSound(p, "hit3", 0.7, 0.6);
  }
  return true;
}
var BR = { t: 0, meshCenter: true },
  BR_LANE_X = 6.5,
  BR_ZMIN = 2.7,
  BR_ZMAX = 37.3,
  BR_MASK = 20,
  BR_POGO = 10.5;
var BR_BOSSES = [
  { n: "The Brass Seamer" },
  { n: "The Tether Widow" },
  { n: "The Glasswright" },
  { n: "The Bellbeast" },
  { n: "The Split Undertow" },
  { n: "The Ash Bursar" },
  { n: "Veilmother" },
];
var ba = {
  setPosition: function (id, x, y, z) {
    api.setPosition(id, x, y, z);
  },
  setEntityRotation: function (id, x, y, z) {
    api.setEntityRotation(id, -z, -y, -x);
  },
  updateMeshEntity: function (id, type, o) {
    n11_updateMesh(id, type, o);
  },
  setVelocity: function (id, x, y, z) {
    var p = GL.p;
    if (p && p.id === id) {
      p.vy = y;
      p.vx = z;
      if (y > 0) {
        p.ground = false;
        p.lastGround = -100;
      }
      api.setVelocity(id, z, y, 0);
    }
  },
  getPosition: function (id) {
    var a = glAt(GL.p);
    return [BR_LANE_X, a[1], a[0]];
  },
};
function brW(x, y, z) {
  return shPoint([z, y, 0.5 + x - BR_LANE_X]);
}
function brTry(f, alt) {
  return shTry(f, alt);
}
function brClamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}
function brEase(n) {
  n = brClamp(n, 0, 1);
  return n * n * (3 - 2 * n);
}
function brColor(c) {
  if (Array.isArray(c))
    return c.map(function (n) {
      return n <= 1 ? n * 255 : n;
    });
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function brMeshOpts(w, h, d, c, g) {
  c = brColor(c);
  return {
    width: d,
    height: h,
    depth: w,
    diffuseColor: c,
    emissiveColor: c.map(function (n) {
      return Math.round(n * (g || 0.12));
    }),
  };
}
function brMesh(w, h, d, c, g) {
  return shTry(function () {
    return n11_createMesh("Box", brMeshOpts(w, h, d, c, g), "", undefined, FN.owner);
  }, null);
}
function brDelete(id) {
  if (id !== null && id !== undefined) glDelete(id);
}
function brMsg(id, s) {
  shMsg(id, s);
}
function brHud() {
  if (GL.p) glHud(GL.p);
}
function brSound(p, n, v, r) {
  shTry(function () {
    api.playSound(p.id, n, v || 0.3, r || 1);
  });
}
function brParticles(pos, c, n, spread, size) {
  glParticles(
    [pos[0] - SH.origin[0], pos[1] - SH.origin[1], pos[2] - SH.origin[2]],
    c,
    Math.min(12, n),
  );
}
function brHitSlash(p, x, y, pogo) {
  glParticles([x, y, 0.9], [0.96, 0.93, 0.84, 1], 3);
}
function brHurt(p, why, from, amount) {
  return glHurt(p, amount || 20, true, false, from, why);
}

function fNote(s) {
  var p = GL.p;
  if (p) {
    p.notice = String(s);
    p.noticeUntil = SH.tick + 90;
  }
  shMsg(FN.owner, s);
}
function fFloor(x, room) {
  var ss = (room || F_ROOMS[FN.room]).solids,
    best = -12;
  for (var i = 0; i < ss.length; i++)
    if (x >= ss[i][0] && x <= ss[i][1]) best = Math.max(best, ss[i][2]);
  return best;
}
function glHealth(p) {
  p.healthMirror = "logical mask HUD";
}
function p02_fActorsClear(p) {
  brDashOverlayClear(p);
  if (p.boss) bsClear(p);
  for (var i = 0; i < (p.targets || []).length; i++)
    for (var j = 0; j < p.targets[i].parts.length; j++) brDelete(p.targets[i].parts[j]);
  p.targets = [];
  for (var k = 0; k < (p.roomMeshes || []).length; k++) brDelete(p.roomMeshes[k]);
  p.roomMeshes = [];
  glClearFx();
  p.projectiles = [];
  fIntroClear(p);
}
function p02_glTargets(p) {
  p.run = FN.run;
  p.mode = "roam";
  p.targets = [];
  p.roomMeshes = [];
  p.projectiles = [];
  var r = F_ROOMS[FN.room];
  for (var i = 0; i < r.enemies.length; i++) {
    var d = r.enemies[i];
    if (p.run.cleared[d.id]) continue;
    var hp = d.kind === "guard" ? 4 : 3,
      m = {
        id: d.id,
        kind: d.kind,
        x: d.x,
        y: d.y,
        baseY: d.y,
        hp6: hp * 6,
        max6: hp * 6,
        state: "idle",
        until: SH.tick + 20,
        face: -1,
        parts: [],
        defs: null,
      };
    p.targets.push(m);
    glTargetDraw(m);
  }
  p.boss = null;
  for (var c = 0; c < r.corrections.length; c++) {
    var q = r.corrections[c],
      id = null;
    if (q.type === "cloth") {
      id = shTry(function () {
        return n11_createMesh(
          "Box",
          {
            width: q.size[0],
            height: q.size[1],
            depth: q.size[2],
            texture: q.texture === "veil" ? "White Wool" : "Brown Wool",
            diffuseColor: [255, 255, 255],
            backFaceCulling: false,
          },
          "",
          undefined,
          p.id,
        );
      }, null);
      if (id !== null) {
        var a = shPoint(q.center);
        api.setPosition(id, a[0], a[1], a[2]);
      }
    } else if (q.type === "cable") {
      var a = q.a,
        b = q.b,
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      id = glBox(
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
        [len, q.thickness, q.thickness],
        [217, 211, 178],
      );
      if (id !== null) api.setEntityRotation(id, 0, 0, Math.atan2(dy, dx));
    }
    if (id !== null && id !== undefined) p.roomMeshes.push(id);
    else glWarn("Thin correction unavailable in " + r.id);
  }
}
function glTargetDraw(m) {
  if (m.hp6 <= 0) {
    for (var i = 0; i < m.parts.length; i++) brDelete(m.parts[i]);
    m.parts = [];
    return;
  }
  var col =
      m.kind === "guard" ? [119, 81, 90] : m.kind === "spitter" ? [130, 114, 87] : [113, 129, 105],
    h = m.kind === "crawler" ? 1 : 1.65;
  var d = [
    [
      0,
      m.kind === "crawler" ? 0.8 : 1,
      0,
      m.kind === "crawler" ? 1.4 : 0.8,
      m.kind === "crawler" ? 0.6 : 1.4,
      0.7,
      col,
    ],
    [0.25, h, 0.1, 0.8, 0.65, 0.7, [197, 197, 170]],
    [0.47, h + 0.07, 0.49, 0.15, 0.14, 0.06, [38, 62, 51]],
    [-0.35, h + 0.4, 0, 0.17, 0.5, 0.25, [197, 197, 170]],
    [0.35, h + 0.4, 0, 0.17, 0.5, 0.25, [197, 197, 170]],
    [-0.4, 0.35, 0, 0.12, 0.7, 0.14, [27, 49, 44]],
    [0.4, 0.35, 0, 0.12, 0.7, 0.14, [27, 49, 44]],
  ];
  if (m.kind === "guard")
    d.push(
      [-0.05, 1, -0.34, 0.95, 1.5, 0.15, [105, 58, 69]],
      [0, 1.4, 0.38, 0.63, 0.5, 0.14, [163, 139, 96]],
      [1.25, 0.9, 0.2, 1.7, 0.07, 0.08, [209, 205, 181]],
    );
  if (m.kind === "flyer")
    d.push(
      [-0.8, 1.1, -0.2, 1.3, 0.2, 0.7, [172, 182, 163]],
      [0.8, 1.1, -0.2, 1.3, 0.2, 0.7, [172, 182, 163]],
    );
  if (m.kind === "crawler") d.push([-0.65, 0.7, -0.1, 0.9, 0.5, 0.75, [89, 111, 80]]);
  if (m.kind === "spitter")
    d.push(
      [-0.35, 0.6, -0.2, 0.9, 0.8, 0.8, [139, 128, 87]],
      [0.6, 1.65, 0.1, 0.3, 0.35, 0.35, [76, 85, 67]],
    );
  m.defs = d;
  for (var n = 0; n < d.length; n++) {
    var q = d[n],
      id = glBox([m.x + q[0], m.y + q[1], q[2] + 0.5], [q[3], q[4], q[5]], q[6]);
    if (id === null) throw Error("Enemy model allocation failed");
    m.parts.push(id);
  }
}



function p03_fIntroStart(p) {
  fIntroStart(p);
}
function fIntroClear(p) {
  for (var i = 0; i < (p.introParts || []).length; i++) brDelete(p.introParts[i].id);
  p.introParts = [];
  p.introFrame = null;
  F_OPENING_POOL = [];
}
function p03_fIntroTick(p) {
  fIntroTick(p);
}
function fIntroFinish(p) {
  fIntroClear(p);
  p.run.intro = true;
  p.mode = "roam";
  fRequest(0, 4, false);
}
function fEnter(id) {
  baseEnter(id);
  var p = GL.p;
  if (!p) return;
  if (FN.save) {
    p.at = FN.save.at.slice();
    for (var k in FN.save.opts) p.opts[k] = FN.save.opts[k];
    FN.save = null;
  }
  p.run = FN.run;
  p.abilities = false; // SKILLS REMOVED (39)
  p.skill = p.run.skill || null;
  p.checkpoint = p.run.checkpoint.x;
  p.hero = [];
  p.nativeHero = false;
}
function prior_fRoomReady(p, x) {
  glOption(p, "middleTextUpper", "", false);
  var r = F_ROOMS[FN.room];
  GL_SOLIDS = r.solids;
  p.run = FN.run;
  p.mode = "roam";
  p.dead = false;
  p.keys = {};
  p.mouse = false;
  p.chargeHeld = false;
  p.motionSig = null;
  p.bind = null;
  p.charge = null;
  p.storm = null;
  p.zip = null;
  p.vx = p.vy = 0;
  p.pogoUsed = false;
  p.jumpLock = SH.tick + 2;
  p.lastGround = -100;
  p.iframes = SH.tick + 25;
  p.attackEnd = 0;
  p.callout = null;
  p.big = null;
  p.bridgeBroken = false;
  p.bridgeBreak = 0;
  var xx = brClamp(x === undefined ? 3 : x, 0.6, r.w - 0.6),
    yy = fFloor(xx, r);
  p.last = [xx, yy + 0.04, 0.5];
  p.lastSafe = p.last.slice();
  var a = shPoint(p.last);
  api.setPosition(p.id, a[0], a[1], a[2]);
  api.setVelocity(p.id, 0, 0, 0);
  fActorsClear(p);
  glTargets(p);
  if (r.id !== "opening_scene") p.run.visited[r.id] = true;
  p.roomEntered = SH.tick;
  p.endingAt = r.id === "road" && p.run.defeated[7] && !p.run.finished ? SH.tick + 65 : 0;
  fLight(p, r);
  glHud(p);
  fNote(r.hint || r.name);
}
function p03_fStartBoss(p) {
  var r = F_ROOMS[FN.room];
  if (!r.boss || p.run.defeated[r.boss] || p.boss) return;
  p.mode = "fight";
  p.keys = {};
  p.mouse = false;
  glCancel(p, "encounter");
  p.hp = n13_maxHP(p);
  p.silk = Math.max(5, p.silk);
  p.iframes = SH.tick + 25;
  p.vx = p.vy = 0;
  p.pogoUsed = false;
  var a = shPoint([7, 0.04, 0.5]);
  api.setPosition(p.id, a[0], a[1], a[2]);
  api.setVelocity(p.id, 0, 0, 0);
  if (r.boss === 1) bsCreate(p, 25);
  else if (r.boss === 2 || r.boss === 3) extraCreate(p, r.boss, 25);
  else finaleCreate(p, r.boss, 25);
  p.boss.name = r.boss === 4 ? "The Bellbeast" : p.boss.name;
  fNote("The way closes. Read the wind-up. Survive the return.");
}
function fDamageBoss(p, amount, reach, area) {
  var b = p.boss;
  if (!b || ["loading", "intro", "dead", "stagger"].indexOf(b.state) >= 0) return false;
  var a = glAt(p),
    dx = (b.z - a[0]) * p.face;
  if (!(area ? Math.abs(dx) <= reach : dx >= -0.6 && dx <= reach) || Math.abs(a[1] - b.y) > 4)
    return false;
  b.hp = Math.max(0, Math.round((b.hp - amount) * 6e3) / 6e3);
  b.flashEnd = BR.t + 3;
  if (b.hp <= 5e-4) {
    b.hp = 0;
    b.hazards = [];
    b.echoes = [];
    b.darts = null;
    b.crossShots = null;
    b.crossEcho = null;
    b.wave = null;
    b.guard = null;
    b.webLunge = null;
    bsHideAll(b);
    bsSetState(b, "dead", 40);
  } else if (b.phase === 1 && b.hp <= b.max / 2) {
    b.phase = 2;
    b.hazards = [];
    b.echoes = [];
    b.darts = null;
    b.crossShots = null;
    b.crossEcho = null;
    b.wave = null;
    b.guard = null;
    b.webLunge = null;
    b.closeGuard = null;
    b.dash = null;
    bsHideAll(b);
    bsSetState(b, "stagger", 40);
  }
  return true;
}
function prior_glHit(p, amount6, reach, area, pogoAllowed) {
  if (p.boss) {
    if (pogoAllowed) {
      var a = glAt(p);
      if (
        p.keys.gl_up &&
        Math.abs(p.boss.z - a[0]) < 1.5 &&
        p.boss.y - a[1] > 0.7 &&
        p.boss.y - a[1] < 4.2
      )
        return fDamageBoss(p, 1, 1.5, true);
      return bsStrike(
        p,
        { z: a[0], y: a[1], ground: p.ground, invuln: SH.tick < p.iframes || SH.tick < p.dashEnd },
        !!p.keys.gl_down,
      );
    }
    return fDamageBoss(p, amount6 / 6, reach, area);
  }
  var a = glAt(p),
    hit = false;
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) continue;
    var dx = (m.x - a[0]) * p.face,
      dy = a[1] - m.y,
      pogo = pogoAllowed && !p.ground && Math.abs(dx) < 1.3 && dy >= 1.2 && dy <= 3.8;
    if (pogo && p.pogoUsed) continue;
    var up = pogoAllowed && p.keys.gl_up,
      ok = up
        ? Math.abs(dx) < 1.3 && dy < -0.5 && dy > -3.8
        : pogo || ((area ? Math.abs(dx) <= reach : dx >= -0.6 && dx <= reach) && Math.abs(dy) < 2.7);
    if (!ok || !glLOS([a[0], a[1] + (pogo ? 0.2 : 1.2)], [m.x, m.y + 1.2])) continue;
    m.hp6 = Math.max(0, m.hp6 - amount6);
    glParticles([m.x, m.y + 1, 0.5], [245, 239, 213, 1], 8);
    hit = true;
    if (pogo) {
      p.pogoUsed = true;
      p.pogoPose = true;
      p.vy = 10.5;
      p.ground = false;
      p.jumpLock = SH.tick + 4;
      api.setVelocity(p.id, p.vx, p.vy, 0);
    }
    if (!m.hp6) {
      p.run.cleared[m.id] = true;
      glTargetDraw(m);
    }
    if (!area) break;
  }
  if (!hit && pogoAllowed && F_ROOMS[FN.room].dummy && Math.abs(a[0] - F_ROOMS[FN.room].dummy) < 3) {
    hit = true;
    glParticles([F_ROOMS[FN.room].dummy, 2, 0.5], [240, 235, 210, 1], 5);
  }
  return hit;
}
function prior_glHurt(p, amount, combat, force, from, why) {
  if (!glCan(p) && !(p && !p.dead && p.mode === "zip")) return false;
  if (!force && (SH.tick < p.iframes || SH.tick < p.dashEnd)) return false;
  if (combat && p.run.defeated[3] && Math.random() < 0.1) {
    glParticles([glAt(p)[0], glAt(p)[1] + 1, 0.5], [245, 250, 240, 1], 8);
    fNote("SILK EVASION");
    return false;
  }
  glCancel(p, "damage");
  p.zip = null;
  var before = p.hp;
  p.hp = Math.max(0, p.hp - amount);
  p.maskLoss = {
    from: Math.ceil(before / 20),
    to: Math.ceil(p.hp / 20),
    start: SH.tick,
    end: SH.tick + 14,
  };
  p.iframes = SH.tick + 30;
  var a = glAt(p);
  p.vx = (a[0] >= (from === undefined ? a[0] : from) ? 1 : -1) * 9;
  p.vy = 7;
  api.setVelocity(p.id, p.vx, p.vy, 0);
  p.ground = false;
  p.lastGround = -100;
  glHealth(p);
  if (!p.hp) {
    p.dead = true;
    p.mode = "defeat";
    p.deathAt = SH.tick + 50;
    p.deathStart = SH.tick;
    p.storm = null;
    p.keys = {};
    p.mouse = false;
    p.chargeHeld = false;
    p.dashEnd = 0;
    p.vx = p.vy = 0;
    glClearFx();
    api.setVelocity(p.id, 0, 0, 0);
    fNote("DEFEATED · returning to the last rest.");
  }
  return true;
}
function prior_fNearby(p) {
  if (!glCan(p) || p.mode === "fight") return null;
  var a = glAt(p),
    r = F_ROOMS[FN.room],
    best = null,
    d = 99;
  for (var i = 0; i < r.objects.length; i++) {
    var o = r.objects[i],
      dd = Math.abs(o.x - a[0]);
    if (o.type === "shortcut" && !p.run.discoveries.spindle) continue;
    if (dd < 2.8 && Math.abs(o.y - a[1]) < 2.5 && dd < d) {
      best = o;
      d = dd;
    }
  }
  return best;
}
function prior_glRest(p) {
  if (!p) return;
  if (p.mode === "intro" || p.mode === "introprep") {
    fIntroFinish(p);
    return;
  }
  if (p.dead) return;
  if (p.menu) {
    fMenuPick(p);
    return;
  }
  var o = fNearby(p),
    r = F_ROOMS[FN.room];
  if (!o) return;
  if (o.type === "rest") {
    if (r.secret === "spindle" && !p.run.discoveries.spindle) {
      fNote("The bench is still bound to the spindle.");
      return;
    }
    for (var i = 0; i < p.targets.length; i++)
      if (p.targets[i].hp6 > 0 && Math.abs(p.targets[i].x - glAt(p)[0]) < 9) {
        fNote("Find a little distance from the fight first.");
        return;
      }
    glCancel(p, "rest");
    p.hp = n13_maxHP(p);
    p.silk = Math.max(5, p.silk);
    p.run.checkpoint = { room: r.id, x: glAt(p)[0] };
    var opts = [];
    if (p.run.defeated[1])
      opts.push(
        { text: "Equip Silkspear", action: "spear" },
        { text: "Equip Silk Snare", action: "storm" },
      );
    opts.push({ text: "Leave bench", action: "close" });
    fMenu("REST · SESSION CHECKPOINT", "Masks restored; at least five Silk. Cooldowns retained.", opts);
  } else if (o.type === "npc") {
    var ss = r.speech || ["The wind is changing."],
      ix = p.run.defeated[7]
        ? ss.length - 1
        : p.run.defeated[3]
          ? Math.min(1, ss.length - 1)
          : p.run.defeated[1]
            ? Math.min(1, ss.length - 1)
            : 0;
    fMenu(r.name, ss[ix], [{ text: "Leave quietly", action: "close" }]);
  } else if (o.type === "inscription")
    fMenu("WORDS ON STONE", r.inscription || "", [{ text: "Continue", action: "close" }]);
  else if (o.type === "branch" || o.type === "shortcut")
    fRequest(fIndex(o.to), o.at === undefined ? 3 : o.at, false);
  else if (o.type === "discovery") {
    if (p.run.discoveries[r.secret]) return fNote("The mechanism remembers your touch.");
    if (
      r.secret === "spindle" &&
      p.targets.some(function (m) {
        return m.hp6 > 0;
      })
    )
      return fNote("The spindle is held. Silence its guards.");
    p.run.discoveries[r.secret] = true;
    fMenu("DISCOVERY", r.reward || "The road opens.", [{ text: "Continue", action: "close" }]);
  } else if (o.type === "zip") {
    glCancel(p, "zipline");
    var z = r.zipline;
    p.zip = {
      a: z[0],
      ay: z[1],
      b: z[2],
      by: z[3],
      t: 0,
      duration: Math.sqrt(Math.pow(z[2] - z[0], 2) + Math.pow(z[3] - z[1], 2)) / 14,
    };
    p.mode = "zip";
    p.keys = {};
    fNote("Silk line · Space to release.");
  } else if (o.type === "dummy")
    fNote(
      "Hold X still for two seconds, then release. Starting Charge costs four Silk and begins its twenty-second cooldown, even if cancelled.",
    );
}
function p02_glEnemyTick(p) {
  var a = glAt(p),
    r = F_ROOMS[FN.room];
  if (p.boss) {
    var pl = {
      z: a[0],
      y: a[1],
      ground: p.ground,
      invuln: SH.tick < p.iframes || SH.tick < p.dashEnd || p.dead,
    };
    if (p.boss.kind === 1) bsTick(p, pl);
    else if (p.boss.kind === 2 || p.boss.kind === 3) extraTick(p, pl);
    else finaleTick(p, pl);
    if (p.mode === "hub") {
      p.mode = "roam";
      fMenu(
        "ENCOUNTER UNAVAILABLE",
        "Native entity allocation failed. Try the native-avatar option, then retry. The exit remains locked.",
        [
          { text: "Retry encounter", action: "retryboss" },
          { text: "Native avatar and retry", action: "nativeRetry" },
          { text: "Leave game", action: "leave" },
        ],
      );
    }
    return;
  }
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) continue;
    var dx = a[0] - m.x;
    m.face = dx >= 0 ? 1 : -1;
    if (m.kind === "flyer") m.y = m.baseY + 1.8 + Math.sin(SH.tick * 0.12 + m.x) * 0.35;
    if (m.state === "idle") {
      if (Math.abs(dx) < 13) {
        if (m.kind !== "spitter" && Math.abs(dx) > 2.6) {
          var nx = m.x + m.face * (m.kind === "crawler" ? 0.05 : 0.06);
          if (fFloor(nx) > -10 && Math.abs(fFloor(nx) - m.baseY) < 1.5) m.x = nx;
        }
        if (Math.abs(dx) < (m.kind === "spitter" ? 13 : 3.7)) {
          m.state = "wind";
          m.until = SH.tick + (m.kind === "crawler" ? 16 : 20);
        }
      }
    } else if (m.state === "wind" && SH.tick >= m.until) {
      m.state = "strike";
      m.until = SH.tick + 8;
      m.targetX = a[0];
      m.targetY = a[1] + 1.2;
      if (m.kind === "spitter") {
        var dist = Math.sqrt(Math.pow(m.targetX - m.x, 2) + Math.pow(m.targetY - m.y - 1.3, 2)) || 1;
        p.projectiles.push({
          x: m.x,
          y: m.y + 1.3,
          vx: ((m.targetX - m.x) / dist) * 6,
          vy: ((m.targetY - m.y - 1.3) / dist) * 6,
          end: SH.tick + 100,
        });
      }
    } else if (m.state === "strike") {
      if (m.kind !== "spitter") {
        var xx = m.x + m.face * 0.22;
        if (fFloor(xx) > -10 && Math.abs(fFloor(xx) - m.baseY) < 1.5) m.x = xx;
        if (Math.abs(dx) < 1.6 && Math.abs(a[1] - m.y) < 2.2)
          glHurt(p, 20, true, false, m.x, "guarded strike");
      }
      if (SH.tick >= m.until) {
        m.state = "recover";
        m.until = SH.tick + 24;
      }
    } else if (m.state === "recover" && SH.tick >= m.until) m.state = "idle";
    if (m.state === "wind" && SH.tick % 5 === 0)
      glLine([m.x, m.y + 0.05, 0.7], [m.x + m.face * 3, m.y + 0.05, 0.7], 4, [216, 181, 120]);
    fEnemyVisual(m);
  }
  for (var k = p.projectiles.length - 1; k >= 0; k--) {
    var q = p.projectiles[k];
    q.x += q.vx * 0.05;
    q.y += q.vy * 0.05;
    if (Math.abs(q.x - a[0]) < 0.55 && Math.abs(q.y - a[1] - 1.3) < 1.15) {
      glHurt(p, 20, true, false, q.x, "thrown shard");
      q.end = 0;
    }
    if (SH.tick >= q.end) p.projectiles.splice(k, 1);
    else if (SH.tick % 2 === 0)
      glLine([q.x - 0.12, q.y, 0.8], [q.x + 0.12, q.y, 0.8], 3, [225, 200, 145]);
  }
  if (!(p.run.discoveries.cistern && r.id === "embers"))
    for (var n = 0; n < r.hazards.length; n++) {
      var h = r.hazards[n],
        cycle = (SH.tick + Math.floor(h.phase * 60)) % 90,
        active = cycle >= 58 && cycle < 76,
        warn = cycle >= 36 && cycle < 58;
      if ((active || warn) && SH.tick % 3 === 0)
        glLine(
          [h.x - 1, h.y + 0.1, 0.6],
          [h.x + 1, h.y + (active ? 4 : 0.25), 0.6],
          4,
          [234, 170, 105],
        );
      if (active && Math.abs(a[0] - h.x) < 1.3 && a[1] < h.y + 3.8)
        glHurt(p, 20, false, false, h.x, "furnace jet");
    }
}
function prior_glTickPlayer(p) {
  if (p.mode === "loading" || FN.job || FN.stopped) {
    api.setVelocity(p.id, 0, 0, 0);
    return;
  }
  if (p.menu) {
    fMotion(p, false);
    api.setVelocity(p.id, 0, 0, 0);
    fHeroTick(p);
    return;
  }
  if (p.mode === "intro" || p.mode === "introprep") {
    fMotion(p, false);
    fIntroTick(p);
    return;
  }
  if (p.mode === "zip") {
    fMotion(p, false);
    var z = p.zip;
    if (!z) {
      p.mode = "roam";
      return;
    }
    z.t += 0.05;
    var t = Math.min(1, z.t / z.duration),
      a = shPoint([z.a + (z.b - z.a) * t, z.ay + 0.04 + (z.by - z.ay) * t, 0.5]);
    api.setPosition(p.id, a[0], a[1], a[2]);
    api.setVelocity(p.id, 0, 0, 0);
    if (t >= 1) {
      p.zipArrived15 = true;
      p.zip = null;
      p.mode = "roam";
      p.motionSig = null;
      fMotion(p, true);
      p.vy = -1;
      p.lastGround = -100;
      p.jumpLock = SH.tick + 2;
    }
    fHeroTick(p);
    return;
  }
  nativeTickPlayer(p);
  if (FN.job || p.menu) return;
  fFocusTick(p);
  fHeroTick(p);
  if (p.dead) return;
  var r = F_ROOMS[FN.room],
    a = glAt(p);
  if (p.endingAt && SH.tick >= p.endingAt) {
    p.endingAt = 0;
    p.run.finished = true;
    fMenu(
      "THE ROAD BEYOND",
      "The veil is cut. " +
        Object.keys(p.run.discoveries).length +
        " / 4 discoveries found. The road belongs to those who walk it.",
      [
        { text: "Continue exploring", action: "close" },
        { text: "Leave game", action: "leave" },
      ],
    );
    return;
  }
  if (r.boss && !p.run.defeated[r.boss]) {
    if (p.mode === "roam" && a[0] >= 10) fStartBoss(p);
    else fDoorTick(p);
    return;
  }
  fDoorTick(p);
}

function prior_fMenuPick(p) {
  if (!p.menu) return;
  var o = p.menu.options[p.menu.selected],
    a = o.action;
  p.menu = null;
  if (a === "spear" || a === "storm") {
    p.skill = a;
    p.run.skill = a;
    fNote(
      a === "spear"
        ? "Silkspear equipped · 1 Silk / 12s"
        : "Silk Snare equipped · three impacts / two total Needle hits",
    );
  } else if (a === "leave") fLeave(p.id);
  else if (a === "map") fMapOpen(p);
  else if (a === "retryboss" || a === "nativeRetry") {
    if (a === "nativeRetry") {
      p.nativeHero = true;
      fHeroClear(p);
    }
    fStartBoss(p);
  }
  glHud(p);
}

function prior_fLeave(id) {
  var p = GL.p;
  if (p && p.id === id) {
    fActorsClear(p);
    fHeroClear(p);
    baseLeave(id);
  } else fRestoreStage();
  if (FN.job) FN.stopped = true;
  shMsg(
    id,
    "Viewing/input settings restored. Prepared rooms remain tracked; /game remove CONFIRM DISPOSABLE before code replacement.",
  );
}
function fStatus(id) {
  var p = GL.p;
  shMsg(
    id,
    JSON.stringify({
      version: SH_META.version,
      state: FN.state,
      playState: FN.playState || "not-playing",
      room: F_ROOMS[FN.room].id,
      origin: FN.origin,
      activeRoomSlot: FN.active,
      prepared: FN.prepared,
      allTerrainReady: FN.allReady,
      waitingForChunks: !!FN.waiting,
      movement: "native boss-rush physics",
      acceptedJumpOption: FN.jumpPower,
      scope: "Chapters I + II;31 campaign regions plus opening",
      lighting: "district profiles; supported native options",
      job: FN.job && {
        phase: FN.job.phase,
        room: F_ROOMS[FN.job.rid || 0].id,
        progress: Math.round(FN.progress * 100),
      },
      stopped: !!FN.stopped,
      trackedRooms: FN.slots
        .map(function (s) {
          return s ? F_ROOMS[s.rid].id + ":" + (s.verified ? "ok" : s.journal / 7) : null;
        })
        .filter(function (s) {
          return s !== null;
        }),
      playing: !!p,
      health: p && p.hp,
      healthDisplay: "logical mask HUD; no native health setter",
      silk: p && p.silk,
      mode: p && p.mode,
      boss: p &&
        p.boss && { kind: p.boss.kind, state: p.boss.state, hp: p.boss.hp, phase: p.boss.phase },
      defeated: FN.run && Object.keys(FN.run.defeated),
      visited: FN.run && Object.keys(FN.run.visited).length,
      discoveries: FN.run && Object.keys(FN.run.discoveries),
      checkpoint: FN.run && FN.run.checkpoint,
      warnings: GL.warnings,
      errors: FN.errors,
      inputs: GL.inputs,
    }),
  );
}
function prior_playerCommand(id, raw) {
  var a = String(raw || "")
    .trim()
    .replace(/^\//, "")
    .split(/\s+/);
  if (a[0] !== "game" && a[0] !== "hr") return false;
  if (!shOwner(id)) {
    shMsg(id, "Verified world owner only; this candidate supports one challenger.");
    return true;
  }
  try {
    var p = GL.p && GL.p.id === id ? GL.p : null,
      c = a[1];
    if (c === "plan") fPlan(id, a.slice(2));
    else if (c === "build") fStart(id, a);
    else if (c === "status") fStatus(id);
    else if (c === "resume") {
      fResume();
    } else if (c === "play") {
      if (p) throw Error("Already playing");
      if (FN.job) throw Error("Finish or resume preparation first.");
      if (!FN.allReady) throw Error("All rooms must finish preparation first.");
      if (FN.active < 0 || !FN.slots[FN.active] || !FN.slots[FN.active].verified)
        throw Error("Plan and confirmed build first.");
      FN.owner = id;
      SH.origin = fBase(FN.active);
      SH.state = "built";
      var ck = FN.run.checkpoint;
      fRequest(fIndex(ck.room), ck.x, false);
    } else if (c === "leave") fLeave(id);
    else if (c === "remove") {
      if (a[2] !== "CONFIRM" || a[3] !== "DISPOSABLE") throw Error("remove CONFIRM DISPOSABLE");
      FN.stopped = false;
      fRemove(id);
    } else if (c === "cancel") {
      fLeave(id);
      FN.stopped = true;
      FN.plan = null;
      shMsg(
        id,
        "Work paused, tracked cells retained. /game resume or /game remove CONFIRM DISPOSABLE.",
      );
    } else if (c === "stop") {
      if (p) {
        p.keys = {};
        p.mouse = false;
        p.chargeHeld = false;
        glCancel(p, "input reset");
        p.vx = 0;
        p.dashEnd = 0;
        api.setVelocity(id, 0, p.vy, 0);
      }
    } else if (c === "retry") {
      if (!p) throw Error("Play first");
      p.menu = null;
      if (p.dead) glRespawn(p);
      else if (F_ROOMS[FN.room].boss && !p.run.defeated[F_ROOMS[FN.room].boss]) {
        fActorsClear(p);
        fRoomReady(p, 7);
        fStartBoss(p);
      } else throw Error("Retry is for defeat or a live encounter.");
    } else if (c === "map") {
      if (p) fMenu("THE LOWLANDS · EXPLORED MAP", fMapText(p), [{ text: "Return", action: "close" }]);
    } else if (c === "pause") {
      shMsg(id, "No pause function.");
    } else if (c === "skill") {
      if (
        !p ||
        !p.run.defeated[1] ||
        ["spear", "storm"].indexOf(a[2]) < 0 ||
        !fNearby(p) ||
        fNearby(p).type !== "rest"
      )
        throw Error("Choose skill spear | storm at a bench after Seamer.");
      p.skill = a[2];
      p.run.skill = a[2];
    } else if (c === "camera") {
      if (!p) throw Error("Play first");
      var n = Number(a[3]);
      if (a[2] === "height" && isFinite(n) && n >= 0 && n <= 4)
        ((p.cameraY = n), glOption(p, "cameraPositionOffset", [0, n, 0], true));
      else if (a[2] === "distance" && isFinite(n) && n >= 4 && n <= 15) {
        p.cameraD = n;
        glOption(p, "playerZoom", n, true);
        glOption(p, "zoomOutDistance", n, true);
      } else throw Error("camera height 0..4 | distance 4..15");
    } else if (c === "hero") {
      if (!p || ["native", "mesh"].indexOf(a[2]) < 0) throw Error("hero native | mesh");
      fHeroClear(p);
      p.nativeHero = a[2] === "native";
    } else if (c === "roof") {
      if (!p || FN.job || ["cut", "restore"].indexOf(a[2]) < 0)
        throw Error("roof cut | restore while playing");
      fRoof(p, a[2] === "restore");
    } else
      shMsg(
        id,
        "NEW DISPOSABLE WORLD ONLY. /game plan [X Y Z], build (printed confirmation), play, status, resume, pause, map, stop, retry, hero native|mesh, camera height|distance N, roof cut|restore, leave, cancel, remove CONFIRM DISPOSABLE. No sandbox campaign unlocks.",
      );
  } catch (e) {
    shMsg(id, String(e));
  }
  return true;
}
function prior_onPlayerPressedButton(id, b) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  GL.inputs++;
  if (p.mode === "intro" || p.mode === "introprep") {
    if (b === "gl_rest" || b === "gl_rest2") fIntroFinish(p);
    return;
  }
  if (FN.job) return;
  if (b === "gl_map") {
    fMapOpen(p);
    return;
  }
  if (b === "gl_pause") {
    if (p.menu) p.menu = null;
    else
      fMenu("THE ROAD CAN WAIT", "Session-only. Cooldowns pause in menus.", [
        { text: "Resume", action: "close" },
        { text: "Map", action: "map" },
        { text: "Leave game", action: "leave" },
      ]);
    return;
  }
  if (p.menu) {
    if (b === "gl_left" || b === "gl_left2")
      p.menu.selected = (p.menu.selected + p.menu.options.length - 1) % p.menu.options.length;
    else if (b === "gl_right" || b === "gl_right2")
      p.menu.selected = (p.menu.selected + 1) % p.menu.options.length;
    else if (["gl_attack", "gl_rest", "gl_rest2", "gl_jump", "gl_jump2"].indexOf(b) >= 0) fMenuPick(p);
    if (GL.p) glHud(p);
    return;
  }
  if (b === "gl_left2") b = "gl_left";
  if (b === "gl_right2") b = "gl_right";
  if (b === "gl_jump2") b = "gl_jump";
  if (b === "gl_rest2") b = "gl_rest";
  if (p.dead) return;
  if (p.mode === "zip") {
    if (b === "gl_jump") glJump(p);
    return;
  }
  basePress(id, b);
}



function p03_onPlayerJump(id) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (p.zip) {
    fZipRelease(p);
    return;
  }
  if (!glCan(p)) return;
  glCancel(p, "jump");
  p.ground = false;
  p.jumpLock = SH.tick + 5;
  p.lastGround = -100;
}
function onTouchscreenActionButton(id) {
  if (GL.p && GL.p.id === id) glAttack(GL.p);
}
function onPlayerLeave(id) {
  n21_forget(id);
  if (id === FN.owner) {
    if (N15.practice) {
      FN.run = N15.practice.run;
      if (GL.p) GL.p.run = FN.run;
      N15.practice = null;
    }
    fLeave(id);
    FN.stopped = true;
  }
}
function onClose() {
  if (FN.owner) fLeave(FN.owner);
}
function onPlayerAttemptChangeBlock(id, x, y, z) {
  if (GL.p && GL.p.id === id) return "preventChange";
  if (FN.origin)
    for (var s = 0; s < FN.slots.length; s++)
      if (FN.slots[s] && fInside([x, y, z], fBounds(s, FN.slots[s].rid), 0)) return "preventChange";
}
function onPlayerChat(id, text) {
  if (id === FN.owner && /^!hr(?:\s|$)/i.test(String(text))) {
    playerCommand(id, String(text).replace(/^!hr/, "hr"));
    return false;
  }
}
function fRoof(p, restore) {
  if (p.mode === "intro" || p.mode === "introprep" || p.dead)
    throw Error("Finish the opening / retry first.");
  var s = FN.slots[FN.active];
  var at = api.getPosition(p.id).slice(),
    mode = p.mode;
  p.menu = null;
  p.keys = {};
  p.mouse = false;
  glCancel(p, "roof cutaway");
  p.mode = "loading";
  fStage(FN.active, FN.room);
  FN.job = {
    phase: "roof",
    slot: FN.active,
    rid: FN.room,
    raw: fDecode(FN.room),
    pos: 0,
    cell: 0,
    restore: restore,
    at: at,
    mode: mode,
  };
  FN.state = "roof";
}
function terrainLoadTick() {
  var j = FN.job;
  if (!j || j.phase !== "roof") return baseLoadTick();
  if (!shOwner(FN.owner)) throw Error("Verified owner unavailable");
  if (fOthers(j.slot, j.rid) !== null)
    throw Error("Player in roof-work bay; move outside and /game resume");
  var reads = 0,
    calls = 0,
    volume = 0,
    b = fBase(j.slot);
  while (j.pos < j.raw.length && calls < 6) {
    var r = fRect(j.raw, j.pos);
    if (!r[7]) {
      j.pos += 7;
      continue;
    }
    var v = fVol(r),
      want = j.restore ? "Air" : F_NAMES[r[6]];
    if (!j.cell) {
      if (reads + v > 256 || volume + v > 128) break;
      var all = true;
      for (var n = 0; n < v; n++) {
        var a = fCell(r, n, b);
        if (fRead(a[0], a[1], a[2]) !== want) all = false;
      }
      reads += v;
      if (all) {
        fWrite(r, b, j.restore ? F_NAMES[r[6]] : "Air");
        calls++;
        volume += v;
        j.pos += 7;
        continue;
      }
    }
    for (var k = j.cell; k < v && reads < 256 && calls < 6 && volume < 128; k++) {
      var a = fCell(r, k, b),
        got = fRead(a[0], a[1], a[2]);
      reads++;
      if (got === want) {
        api.setBlockRect(a, a, j.restore ? F_NAMES[r[6]] : "Air");
        calls++;
        volume++;
      }
      j.cell = k + 1;
    }
    if (j.cell >= v) {
      j.cell = 0;
      j.pos += 7;
    }
  }
  if (j.pos >= j.raw.length) {
    FN.slots[j.slot].roofCut = !j.restore;
    FN.job = null;
    FN.state = "built";
    var p = GL.p;
    if (p) {
      p.mode = j.mode;
      p.keys = {};
      glOption(p, "cameraTint", null, false);
      p.motionSig = null;
      fMotion(p, p.mode === "roam" || p.mode === "fight");
      api.setPosition(p.id, j.at[0], j.at[1], j.at[2]);
      api.setVelocity(p.id, 0, 0, 0);
    }
    shMsg(
      FN.owner,
      j.restore ? "Roof restored; edited cells preserved." : "Roof cut away; edited cells preserved.",
    );
  }
}
function recoveryFrame() {
  labBuildTick();
  for (var i = GL.fx.length - 1; i >= 0; i--)
    if (SH.tick >= GL.fx[i].end) {
      brDelete(GL.fx[i].id);
      GL.fx.splice(i, 1);
    }
  var player = GL.p;
  if (player)
    try {
      glTickPlayer(player);
    } catch (e) {
      var id = player.id;
      glWarn("Gameplay stopped: " + e);
      fLeave(id);
      shMsg(id, "Gameplay stopped safely: " + e + " · /game status. Keep code installed for cleanup.");
    }
}
function tick() {
  try {
    recoveryFrame();
  } catch (e) {
    FN.stopped = true;
    var msg = "Tick stopped: " + String(e);
    if (FN.errors.indexOf(msg) < 0) {
      FN.errors.push(msg);
      shMsg(FN.owner, msg + " · journal retained; /game status.");
    }
  }
}
function fPlain(value) {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return String(value || "");
  return value
    .map(function (x) {
      if (typeof x === "string") return x;
      if (x.str) return x.str;
      if (x.icon) return x.style && x.style.opacity < 0.5 ? "○" : "●";
      return "";
    })
    .join("");
}
function normalLoadingHud() {
  if (!FN.owner || !FN.job || FN.job.phase === "plan" || (!GL.p && !FN.save)) return;
  var j = FN.job,
    preparing = FN.state === "preparing",
    frac = preparing
      ? (FN.prepared +
          (j.phase === "scan"
            ? 0.15
            : j.phase === "build"
              ? 0.2 + FN.progress * 0.6
              : j.phase === "verify"
                ? 0.85
                : 0)) /
        F_ROOMS.length
      : 0,
    n = Math.floor(frac * 20),
    bar = "",
    title = preparing
      ? "PREPARING THE ROAD"
      : j.phase === "arrival"
        ? "THE ROAD CONTINUES"
        : FN.state === "removing"
          ? "RESTORING THE WORLD"
          : "CHECKING EMPTY SPACE";
  for (var i = 0; i < 20; i++) bar += i < n ? "■" : "·";
  var room = F_ROOMS[j.rid || 0],
    phase = FN.stopped
      ? "STOPPED — /game status"
      : FN.waiting
        ? "Waiting for native chunks"
        : j.phase.toUpperCase();
  fLoadOption("middleTextTop", "H O L L O W R E A C H");
  fLoadOption(
    "middleTextUpper",
    title +
      "\n\n" +
      (preparing
        ? bar +
          "  " +
          Math.floor(frac * 100) +
          "%\n" +
          FN.prepared +
          " / " +
          F_ROOMS.length +
          " stages verified\n"
        : "") +
      room.name +
      "\n" +
      phase,
  );
  fLoadOption(
    "middleTextLower",
    preparing
      ? "All terrain is prepared once, before play. Keep WorldCode installed."
      : "Keep WorldCode installed until the operation finishes.",
  );
  fLoadOption(
    "RightInfoText",
    preparing
      ? "CHAPTERS I + II\n26 main rooms · 4 optional\nFive campaign encounters\n\nNative blocks · exact verification\nNo terrain clearing\n\n/game status\n/game cancel"
      : "/game status · /game cancel",
  );
}
function fLight(p, r) {
  var style = r.style,
    profiles = {
      moss: ["#acd5c3", "#7b9d8b", "#263e3c"],
      water: ["#a4ced7", "#7898a4", "#233b47"],
      refuge: ["#dac8a4", "#aa947c", "#29343d"],
      chapel: ["#bcc5d1", "#8d929f", "#2b3440"],
      brass: ["#d4c5a5", "#a18c78", "#34343c"],
      silk: ["#bfc6e2", "#8c90b2", "#2c344d"],
      vista: ["#c3dfdb", "#93b1a8", "#2a4249"],
      industrial: ["#adc1c5", "#858e93", "#303b42"],
      fire: ["#d5b49d", "#a78b78", "#42343b"],
      workshop: ["#dcc6a2", "#a4937a", "#35383b"],
      glass: ["#c8e1dc", "#8faeb0", "#294650"],
      bell: ["#c6c0ad", "#948e80", "#343944"],
      final: ["#c5bcdc", "#9290b3", "#30364e"],
      ending: ["#dce5d5", "#aab8a5", "#3b5157"],
    },
    v = profiles[style] || profiles.chapel;
  glOption(p, "lightingOverride", true, false);
  glOption(p, "skyBox", "default", false);
  glOption(p, "skyLightColourOverride", v[0], false);
  glOption(p, "ambientLightColourOverride", v[1], false);
  glOption(p, "visionMinLightColour", "#394348", false);
  glOption(p, "fogColourOverride", v[2], false);
  glOption(p, "fogChunkDistanceOverride", 3, false);
  glOption(p, "fogOnSkybox", true, false);
  glOption(p, "cameraTint", null, false);
  glOption(p, "forcedCameraDirection", [0, 0, -1], true);
  glOption(p, "forcedCameraDirectionTransitionMs", 0, false);
  glOption(p, "cameraPositionOffset", [0, p.cameraY === undefined ? 1.2 : p.cameraY, 0], true);
  glOption(p, "playerZoom", p.cameraD || 8, false);
  glOption(p, "zoomOutDistance", p.cameraD || 8, false);
  glOption(p, "showBasicMovementControls", true, false);
  glOption(p, "hideCoordinates", true, false);
  if (r.id === "opening_scene") {
    glOption(p, "skyLightColourOverride", "#d1e0d6", false);
    glOption(p, "ambientLightColourOverride", "#a0b7a5", false);
    glOption(p, "fogColourOverride", "#344b4b", false);
  }
  p.lightNodes = [];
  var lamps = r.lightData ? fUnpackMetadata(r.lightData, r.lightBytes) : [];
  for (var i = 0; i < lamps.length && i < 4; i++) {
    var l = lamps[i],
      color = brColor(l[3]),
      id = shTry(function () {
        return n11_createMesh(
          "Box",
          { width: 0.1, height: 0.14, depth: 0.1, diffuseColor: [245, 235, 210], emissiveColor: color },
          "",
          undefined,
          p.id,
        );
      }, null);
    if (id !== null) {
      var a = shPoint(l);
      api.setPosition(id, a[0], a[1], a[2]);
      p.roomMeshes.push(id);
      p.lightNodes.push(l);
    }
  }
}
function fAtmosphere(p) {
  if (p.boss || p.dead || p.menu || SH.tick % 40 !== 0) return;
  var r = F_ROOMS[FN.room],
    a = glAt(p),
    color =
      r.style === "fire"
        ? [0.96, 0.68, 0.43, 0.55]
        : r.style === "final"
          ? [0.79, 0.75, 0.94, 0.35]
          : [0.77, 0.87, 0.81, 0.3];
  glParticles([a[0] - 3 + (SH.tick % 7), a[1] + 2, -1.3], color, 2);
  var lights = p.lightNodes || [];
  for (var i = 0; i < lights.length; i++)
    if (Math.abs(lights[i][0] - a[0]) < 12) {
      glParticles(
        [lights[i][0], lights[i][1], lights[i][2]],
        r.style === "glass" ? [0.72, 0.95, 0.94, 0.5] : [1, 0.81, 0.5, 0.5],
        1,
      );
      break;
    }
}

function fMotion(p, on) {
  p.jumpPower = p.jumpPower || FN.jumpPower || 10;
  var sig = (on ? "on" : "off") + (p.bind ? "bind" : ""),
    speed = on && !p.bind ? 1.12 : 0;
  if (p.motionSig === sig) return;
  p.motionSig = sig;
  glOption(p, "airJumpCount", 0, true);
  glOption(p, "speedMultiplier", speed, true);
  glOption(p, "gravityMultiplier", on ? 0.88 : 0, true);
  glOption(p, "jumpAmount", on ? p.jumpPower : 0, true);
}
function nativeTickPlayer(p) {
  var a = glAt(p),
    v = api.getVelocity(p.id);
  if (p.dead) {
    fDeathTick(p);
    return;
  }
  if (
    !api.isBlockInLoadedChunk(
      Math.floor(a[0] + SH.origin[0]),
      Math.floor(a[1] + SH.origin[1]),
      Math.floor(a[2] + SH.origin[2]),
    )
  )
    throw Error("Player chunk not ready; journal retained.");
  p.vx = v[0];
  p.vy = v[1];
  p.ground = glGround(p, a);
  if (p.ground) {
    p.lastGround = SH.tick;
    p.pogoUsed = false;
    for (var i = 0; i < GL_SOLIDS.length; i++) {
      var q = GL_SOLIDS[i];
      if (a[0] >= q[0] - 0.3 && a[0] <= q[1] + 0.3 && Math.abs(a[1] - q[2]) < 0.3) {
        p.lastSafe = [brClamp(a[0], q[0] + 0.5, q[1] - 0.5), q[2] + 0.04, 0.5];
        break;
      }
    }
  }
  if (SH.tick >= p.dashEnd && Math.abs(v[0]) > 0.6) p.face = v[0] > 0 ? 1 : -1;
  var move = (p.keys.gl_right ? 1 : 0) - (p.keys.gl_left ? 1 : 0),
    changed = false;
  if (move) {
    p.face = move;
    glCancel(p, "movement");
    p.vx = move * 7.6;
    changed = true;
    p.touchMoving = true;
  } else if (p.touchMoving) {
    p.touchMoving = false;
    p.vx = 0;
    changed = true;
  }
  if (
    (p.bind && (!p.ground || Math.abs(a[0] - p.bind.x) > 0.2 || Math.abs(v[0]) > 0.8)) ||
    (p.charge !== null &&
      (!p.ground ||
        Math.abs(a[0] - p.chargeAt[0]) > 0.2 ||
        Math.abs(a[1] - p.chargeAt[1]) > 0.2 ||
        Math.abs(v[0]) > 0.8))
  )
    glCancel(p, "movement");
  if (p.bind && SH.tick >= p.bind.end) {
    p.bind = null;
    if (p.silk >= 5) {
      p.silk -= 5;
      p.hp = Math.min(n13_maxHP(p), p.hp + 20);
      glHealth(p);
    }
  }
  fMotion(p, true);
  var e = 0.5 - a[2],
    depth = Math.abs(e) > 0.08 ? Math.max(-1.5, Math.min(1.5, e * 3)) : 0;
  if (changed || Math.abs(v[2] - depth) > 0.05) api.setVelocity(p.id, p.vx, p.vy, depth);
  if (a[1] < -8) {
    glHurt(p, 20, false, true);
    if (!p.dead) {
      var safe = shPoint(p.lastSafe);
      api.setPosition(p.id, safe[0], safe[1], safe[2]);
      api.setVelocity(p.id, 0, 0, 0);
      p.vx = p.vy = 0;
      p.iframes = SH.tick + 30;
    }
    return;
  }
  if (p.storm) {
    while (p.storm.next < 3 && SH.tick - p.storm.at >= 4 + p.storm.next * 10) {
      p.storm.next++;
      glHit(p, 4, 3.2, true, false);
      s03Storm(p, p.storm.next, a);
    }
    if (p.storm.next === 3) p.storm = null;
  }
  if (p.dashOverlay && SH.tick >= p.dashEnd) brDashOverlayClear(p);
  glEnemyTick(p);
  p.last = a.slice();
  fAtmosphere(p);
  if (SH.tick % 4 === 0) glHud(p);
}
function n04_onPlayerReleasedButton(id, b) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (b === "gl_left2") b = "gl_left";
  if (b === "gl_right2") b = "gl_right";
  GL.inputs++;
  p.keys[b] = false;
  if (b === "gl_charge") glChargeUp(p);
}
function fRestoreOption(id, key, value) {
  if (value === undefined || (key === "customButtons" && value === null)) {
    try {
      api.setClientOptionToDefault(id, key);
    } catch (e) {
      if (key === "customButtons") api.setClientOption(id, key, []);
      else throw e;
    }
    return;
  }
  api.setClientOption(id, key, value);
}
function fPreflight(id) {
  var keys = [
      "dialogue",
      "airJumpCount",
      "speedMultiplier",
      "gravityMultiplier",
      "jumpAmount",
      "customButtons",
      "invincible",
      "forcedCameraDirection",
      "cameraPositionOffset",
    ],
    saved = {},
    error = null,
    jump = null;
  for (var i = 0; i < keys.length; i++) saved[keys[i]] = api.getClientOption(id, keys[i]);
  try {
    for (var n = 0; n < 2; n++) {
      var candidate = n === 0 ? 10 : 8;
      try {
        var result = api.setClientOption(id, "jumpAmount", candidate);
        if (result === false) continue;
        var actual = api.getClientOption(id, "jumpAmount");
        if (typeof actual === "number" && Math.abs(actual - candidate) > 0.001) continue;
        jump = candidate;
        break;
      } catch (ignored) {}
    }
    if (jump === null)
      throw Error("Neither integer jump option 10 nor 8 was accepted. No terrain built.");
    var options = {
      dialogue: { line: "", speakerName: "", animateIn: false },
      airJumpCount: 0,
      speedMultiplier: 1.12,
      gravityMultiplier: 0.88,
      customButtons: glButtons(),
      invincible: true,
      forcedCameraDirection: [0, 0, -1],
      cameraPositionOffset: [0, 1.2, 0],
    };
    for (var k in options)
      if (api.setClientOption(id, k, options[k]) === false)
        throw Error("Critical option rejected: " + k);
    if (api.setClientOption(id, "jumpAmount", 0) === false)
      throw Error("Jump-freeze option 0 rejected.");
  } catch (e) {
    error = e;
  } finally {
    for (var j = 0; j < keys.length; j++) {
      var key = keys[j];
      try {
        fRestoreOption(id, key, saved[key]);
      } catch (e) {
        error = Error("Preflight restoration failed for " + key + ": " + e);
      }
    }
  }
  if (error) throw error;
  FN.jumpPower = jump;
  shMsg(
    id,
    "Native input/options checked and restored. Accepted integer jumpAmount: " +
      jump +
      ". Chapters I + II; no terrain written.",
  );
}
var F_SHORT = [
  "Cagefall",
  "Mossveil",
  "Rainwell",
  "Shelter",
  "Causeway",
  "Carrying Arch",
  "Brass Seamer",
  "Bell Refuge",
  "Hanging Moss",
  "Weaver's Track",
  "Old Loom",
  "Tether Widow",
  "Beyond Moss",
  "Rainmark",
  "Spindle",
];

function p03_fRoomReady(p, x) {
  prior_fRoomReady(p, x);
  p.map = null;
  p.doors = [];
  p.doorUntil = SH.tick + 18;
  p.doorArmed = false;
  p.hitNotice = null;
  p.ground = false;
  p.face = x > F_ROOMS[FN.room].w / 2 ? -1 : 1;
  fDoorBuild(p);
  FN.playState = "actors-ready";
  p.respawnPending = false;
  p.returnFadeEnd = 0;
  glHud(p);
}
function p03_fDoorPoint(r, side) {
  var chosen = null;
  for (var i = 0; i < r.solids.length; i++) {
    var q = r.solids[i];
    if (q[1] - q[0] < 1.9) continue;
    var x = side < 0 ? Math.max(0.85, q[0] + 0.85) : Math.min(r.w - 0.85, q[1] - 0.85);
    if (x < q[0] + 0.5 || x > q[1] - 0.5) continue;
    if (!chosen || (side < 0 ? x < chosen.x : x > chosen.x)) chosen = { x: x, y: fFloor(x, r) };
  }
  return chosen || { x: side < 0 ? 2 : r.w - 2, y: fFloor(side < 0 ? 2 : r.w - 2, r) };
}
function p02_fDoorBuild(p) {
  var r = F_ROOMS[FN.room];
  if (r.id === "opening_scene") return;
  for (var side = -1; side <= 1; side += 2) {
    var dest = side < 0 ? r.prev : r.next;
    if (!dest && !(side > 0 && r.chapterEnd)) continue;
    var q = fDoorPoint(r, side),
      door = {
        side: side,
        x: q.x,
        y: q.y,
        to: dest,
        terminal: !dest,
        parts: [],
        bars: [],
        locked: null,
      };
    var defs = [
      [-0.65, 1.45, 0.16, 2.9],
      [0.65, 1.45, 0.16, 2.9],
      [0, 2.96, 1.46, 0.18],
    ];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i],
        id = glBox([q.x + d[0], q.y + d[1], -0.35], [d[2], d[3], 0.22], [163, 194, 172]);
      if (id === null) throw Error("Door frame allocation failed");
      door.parts.push(id);
      p.roomMeshes.push(id);
    }
    for (var j = 0; j < 2; j++) {
      var id = glBox([q.x, q.y + 1.1 + j * 0.65, -0.17], [1.22, 0.1, 0.12], [194, 115, 110]);
      if (id === null) continue;
      door.bars.push(id);
      p.roomMeshes.push(id);
    }
    p.doors.push(door);
  }
  fDoorLocks(p);
}

function p02_glTickPlayer(p) {
  if (p.returnFadeEnd) {
    var f = p.returnFadeEnd - SH.tick;
    glOption(p, "cameraTint", f > 0 ? [0, 0, 0, Math.round((f / 8) * 10) / 10] : null, false);
    if (f <= 0) p.returnFadeEnd = 0;
  }
  if (p.map) {
    api.setVelocity(p.id, 0, 0, 0);
    fMotion(p, false);
    return;
  }
  prior_glTickPlayer(p);
}
function p02_glHit(p, amount6, reach, area, pogo) {
  var boss = p.boss,
    old = boss && boss.hp,
    before = (p.targets || []).map(function (m) {
      return m.hp6;
    }),
    hit = prior_glHit(p, amount6, reach, area, pogo);
  p.hitNotice = hit
    ? "HIT"
    : boss && ["stagger", "intro", "loading"].indexOf(boss.state) >= 0
      ? "INVULNERABLE"
      : "MISS";
  p.hitUntil = SH.tick + 8;
  if (hit && !boss)
    for (var i = 0; i < p.targets.length; i++)
      if (p.targets[i].hp6 < before[i]) p.targets[i].flashUntil = SH.tick + 4;
  if (hit && boss && old > boss.hp) p.damageChip = { hp: old, until: SH.tick + 12 };
  return hit;
}
function n04_glHurt(p, amount, combat, force, from, why) {
  var was = p && p.dead,
    hit = prior_glHurt(p, amount, combat, force, from, why);
  if (hit && p.dead && !was) {
    p.deathStart = SH.tick;
    p.deathAt = SH.tick + 50;
    p.deathBurst = false;
    brDashOverlayClear(p);
    p.menu = null;
    p.map = null;
    p.attackEnd = 0;
    glHud(p);
  }
  return hit;
}
function p03_glRespawn(p) {
  if (!p || !p.dead) return;
  var ck = p.run.checkpoint || { room: "fall", x: 4 };
  p.hp = n13_maxHP(p);
  p.silk = 5;
  p.dead = false;
  p.mode = "loading";
  p.deathProgress = 0;
  p.keys = {};
  p.mouse = false;
  p.bind = null;
  p.charge = null;
  p.chargeHeld = false;
  p.vx = p.vy = 0;
  p.run.cleared = {};
  p.respawnPending = true;
  fActorsClear(p);
  fRequest(fIndex(ck.room), ck.x, false);
}
function fLeave(id) {
  var p = GL.p;
  if (p && p.id === id && p.map)
    try {
      fMapClose(p);
    } catch (e) {
      p.map = null;
      glWarn("Map pose restore unavailable on leave: " + e);
    }
  prior_fLeave(id);
}
function fInteractionName(o) {
  return o.type === "rest"
    ? "Rest"
    : o.type === "npc"
      ? "Listen"
      : o.type === "inscription"
        ? "Examine"
        : o.type === "discovery"
          ? "Examine"
          : o.type === "branch"
            ? "Enter"
            : o.type === "shortcut"
              ? "Follow shortcut"
              : o.type === "zip"
                ? "Ride silk line"
                : "Examine";
}
function p02_glRest(p) {
  if (!p || p.dead || p.map) return;
  if (p.menu) {
    fMenuPick(p);
    return;
  }
  if (p.mode === "intro" || p.mode === "introprep") {
    fIntroFinish(p);
    return;
  }
  var o = fNearby(p),
    r = F_ROOMS[FN.room];
  if (!o) return;
  var name =
    r.id === "shelter"
      ? "PILGRIM'S BED"
      : r.id === "refuge"
        ? "BELLKEEPER'S BED"
        : r.id === "spindle"
          ? "SPINDLE BED"
          : r.name.toUpperCase();
  if (o.type === "rest") {
    if (r.secret === "spindle" && !p.run.discoveries.spindle) {
      fMenu("THE BOUND BED", "The spindle still holds this bed. Release the mechanism before resting.");
      return;
    }
    if (
      p.targets.some(function (m) {
        return m.hp6 > 0 && Math.abs(m.x - glAt(p)[0]) < 9;
      })
    ) {
      fMenu("REST IS NOT SAFE", "An enemy is too close. Clear a little space, then return.");
      return;
    }
    p.hp = n13_maxHP(p);
    p.silk = Math.max(5, p.silk);
    p.run.checkpoint = { room: r.id, x: glAt(p)[0], activated: true };
    p.run.cleared = {};
    var opts = [];
    if (p.run.defeated[1])
      opts.push(
        { text: "Equip Silkspear", action: "spear" },
        { text: "Equip Silk Snare", action: "storm" },
      );
    opts.push({ text: "Rise", action: "close" });
    fMenu(
      name + " · CHECKPOINT SET",
      "Five masks restored. Silk is at least five. Every defeat, including a boss defeat, returns here. Cooldowns retained.",
      opts,
    );
    return;
  }
  if (o.type === "branch" || o.type === "shortcut") {
    var rr = F_ROOMS[fIndex(o.to)];
    fMenu(
      o.type === "shortcut" ? "THE RELEASED THREAD" : "A SIDE ROAD",
      "A connected passage leads to " + rr.name + ". No attack or damage is triggered.",
      [
        { text: "Enter " + rr.name, action: "passage", to: o.to, x: o.at === undefined ? 3 : o.at },
        { text: "Stay here", action: "close" },
      ],
    );
    return;
  }
  if (o.type === "zip") {
    fMenu("THE SILK LINE", "Ride the fixed line. Space / U releases it into a single jump.", [
      { text: "Ride", action: "ride" },
      { text: "Stay here", action: "close" },
    ]);
    return;
  }
  if (o.type === "discovery") {
    if (p.run.discoveries[r.secret]) {
      fMenu("A THREAD REMEMBERED", r.reward || "This mechanism is already released.");
      return;
    }
    if (
      r.secret === "spindle" &&
      p.targets.some(function (m) {
        return m.hp6 > 0;
      })
    ) {
      fMenu("THE HELD SPINDLE", "Its guards still hold the mechanism. Silence them first.");
      return;
    }
    fMenu(
      r.secret === "spindle" ? "THE BOUND SPINDLE" : "RAINMARK RELIQUARY",
      r.inscription || r.reward || "A surviving thread waits to be examined.",
      [
        {
          text: r.secret === "spindle" ? "Release the spindle" : "Read the rainmark",
          action: "discover",
        },
        { text: "Leave", action: "close" },
      ],
    );
    return;
  }
  if (o.type === "terminal") {
    fMenu(
      "THE CHAPTER DOOR",
      "Chapter I ends at this arch. Defeat the Seamer, then press Z to replay the Fallen Cage and return to the lobby.",
    );
    return;
  }
  if (o.type === "dummy") {
    fMenu(
      "THE PRACTICE FRAME",
      "Needle: J / left click. Dash: K / right click. Bind: L while grounded and still, using five Silk to restore at most one mask.",
    );
    return;
  }
  prior_glRest(p);
}
function p02_fMenuPick(p) {
  if (!p.menu) return;
  var o = p.menu.options[p.menu.selected];
  if (o.action === "passage") {
    p.menu = null;
    p.keys = {};
    fRequest(fIndex(o.to), o.x, false);
    return;
  }
  if (o.action === "ride") {
    p.menu = null;
    var z = F_ROOMS[FN.room].zipline;
    glCancel(p, "zipline");
    p.zip = {
      a: z[0],
      ay: z[1],
      b: z[2],
      by: z[3],
      t: 0,
      duration: Math.sqrt(Math.pow(z[2] - z[0], 2) + Math.pow(z[3] - z[1], 2)) / 14,
    };
    p.mode = "zip";
    p.keys = {};
    return;
  }
  if (o.action === "discover") {
    var r = F_ROOMS[FN.room];
    p.run.discoveries[r.secret] = true;
    fMenu("THREAD RELEASED", r.reward || "The passage opens.", [{ text: "Continue", action: "close" }]);
    return;
  }
  prior_fMenuPick(p);
  if (GL.p && !p.menu && !p.map) {
    p.motionSig = null;
    fMotion(p, true);
    glHud(p);
  }
}
function fBars(value, max, n, on, off) {
  var s = "",
    count = Math.ceil(brClamp(value / max, 0, 1) * n);
  for (var i = 0; i < n; i++) s += i < count ? on : off;
  return s;
}






function fMapInfo(p) {
  var i = p.map.selected,
    r = F_ROOMS[i],
    names = [],
    edges = fMapLinks(p);
  for (var j = 0; j < edges.length; j++) {
    var e = edges[j],
      n = e[0] === i ? e[1] : e[1] === i ? e[0] : -1;
    if (n < 0) continue;
    names.push(p.run.visited[F_ROOMS[n].id] ? F_SHORT[n] : "Unexplored exit");
  }
  return (
    r.name +
    "\n" +
    (i === FN.room ? "YOU ARE HERE · " : "") +
    (p.run.checkpoint.room === r.id
      ? p.run.checkpoint.activated
        ? "LAST BED · "
        : "INITIAL SPAWN · "
      : "") +
    (r.boss ? (p.run.defeated[r.boss] ? "BOSS DEFEATED" : "BOSS SEAL") : "EXPLORED") +
    (r.secret && p.run.discoveries[r.secret] ? " · DISCOVERY RELEASED" : "") +
    "\nKnown exits: " +
    names.join(" / ")
  );
}

function p02_onPlayerPressedButton(id, b) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (p.dead) return;
  if (p.map) {
    if (b === "gl_map" || b === "gl_pause") {
      fMapClose(p);
      return;
    }
    if (["gl_left", "gl_right", "gl_up", "gl_down"].indexOf(b) >= 0) {
      var m = p.map;
      if (m.lastSelect !== undefined && FN.t - m.lastSelect < 3) return;
      m.lastSelect = FN.t;
      var k = m.known.indexOf(m.selected),
        d = b === "gl_left" || b === "gl_up" ? -1 : 1;
      m.selected = m.known[(k + d + m.known.length) % m.known.length];
      fMapSelection(p);
      glHud(p);
    }
    return;
  }
  prior_onPlayerPressedButton(id, b);
  if (GL.p && b === "gl_pause" && !p.menu) {
    p.motionSig = null;
    fMotion(p, true);
    glHud(p);
  }
}
function p02_playerCommand(id, raw) {
  var a = String(raw || "")
    .trim()
    .replace(/^\//, "")
    .split(/\s+/);
  if ((a[0] === "game" || a[0] === "hr") && shOwner(id)) {
    var p = GL.p;
    if (a[1] === "recover") {
      try {
        fRecoverStart(id, a);
      } catch (e) {
        shMsg(id, String(e));
      }
      return true;
    }
    if (a[1] === "retry" && p && p.dead) {
      shMsg(id, "The defeat sequence is returning you to your last bed.");
      return true;
    }
    if (a[1] === "flash") {
      if (!p) {
        shMsg(id, "Enter Chapter I first.");
        return true;
      }
      p.reducedFlash = a[2] !== "normal";
      shMsg(
        id,
        p.reducedFlash ? "Reduced death flash enabled." : "Normal brief lethal-only flash enabled.",
      );
      return true;
    }
    if (a[1] === "map") {
      if (p) fMapOpen(p);
      return true;
    }
    if (a[1] === "resetui" && !p && !FN.job) {
      fRestoreOption(id, "customButtons", null);
      ["middleTextTop", "middleTextUpper", "middleTextLower", "RightInfoText"].forEach(function (k) {
        api.setClientOption(id, k, "");
      });
      shMsg(id, "Stale Chapter I overlays/buttons cleared. No terrain changed.");
      return true;
    }
    if (p && p.map && ["retry", "pause", "camera", "hero", "roof", "skill"].indexOf(a[1]) >= 0)
      fMapClose(p);
  }
  return prior_playerCommand(id, raw);
}
function n04_fNearby(p) {
  var o = prior_fNearby(p);
  if (o || !glCan(p)) return o;
  for (var i = 0; i < (p.doors || []).length; i++) {
    var d = p.doors[i];
    if (d.terminal && Math.abs(glAt(p)[0] - d.x) < 2.8)
      return { type: "terminal", label: "The sealed road", x: d.x, y: d.y };
  }
  return null;
}

function fEnemyVisual(m) {
  prior_fEnemyVisual(m);
  var flash = !!(m.flashUntil && SH.tick < m.flashUntil);
  if (m.hp6 <= 0 || m.flashShown === flash) return;
  m.flashShown = flash;
  for (var i = 0; i < Math.min(2, m.parts.length); i++) {
    var d = m.defs[i];
    n11_updateMesh(m.parts[i], "Box", {
      width: d[3],
      height: d[4],
      depth: d[5],
      diffuseColor: flash ? [244, 238, 216] : d[6],
      emissiveColor: flash ? [80, 80, 65] : [0, 0, 0],
    });
  }
}
function brRefreshFace(p) {
  if (BR.t < p.dashEnd) return;
  var v = brVel(p.id);
  if (Math.abs(v[2]) > 0.6) p.face = v[2] > 0 ? 1 : -1;
}
function mwNextAttack(p, now) {
  var base =
    typeof p.attackSchedule === "number" && now >= p.attackSchedule && now - p.attackSchedule < 1
      ? p.attackSchedule
      : now;
  p.attackSchedule = base + 70 / 9;
  return p.attackSchedule;
}
function brDashGhostDetach(p, id) {
  brTry(function () {
    api.removeFollowingEntityFromPlayer(p.id, id);
  });
}
function brDashGhostClear(p) {
  p.dashGhostPending = null;
  if (!p.dashGhost) return;
  for (var i = 0; i < p.dashGhost.parts.length; i++) {
    var id = p.dashGhost.parts[i].id;
    brDashGhostDetach(p, id);
    brDelete(id);
  }
  p.dashGhost = null;
}
function brDashOverlayClear(p) {
  if (!p.dashOverlay) return;
  for (var i = 0; i < p.dashOverlay.length; i++) {
    var id = p.dashOverlay[i];
    brDashGhostDetach(p, id);
    brDelete(id);
  }
  p.dashOverlay = null;
}
function brDashOverlayPart(p, back, y, h, d, col, angle) {
  if (p.mode === "defeat") return;
  if (!p.dashOverlay) p.dashOverlay = [];
  if (p.dashOverlay.length >= 6) return;
  var id = brMesh(0.045, h, d, brColor(col), 0.65);
  if (id === null || id === undefined) return;
  try {
    api.addFollowingEntityToPlayer(p.id, id, [-p.face * back, y, 0.45], false);
    if (angle) api.setEntityRotation(id, 0, 0, -angle * p.face);
    p.dashOverlay.push(id);
  } catch (e) {
    brDashGhostDetach(p, id);
    brDelete(id);
  }
}
function brDashVisual(p) {
  var spark = [
    [0.52, 0.62],
    [0.78, 0.79],
    [0.93, 1.03],
    [0.62, 1.22],
    [0.88, 1.4],
  ];
  for (var j = 0; j < spark.length; j++)
    brDashOverlayPart(p, spark[j][0], spark[j][1], 0.1, 0.1, j % 2 ? "#eaffea" : "#a6e6d5", 0);
}
function glAttack(p) {
  if (!glCan(p) || p.bind || p.charge !== null || BR.t < p.attackReady) return;
  brRefreshFace(p);
  p.attackReady = mwNextAttack(p, BR.t);
  p.attackEnd = BR.t + 4;
  p.pogoPose = false;
  brFX(p, "attack");
  var pl = brPl(p);
  if (pl && glHit(p, 6, 2.9, false, true)) p.silk = Math.min(n13_maxSilk(p), p.silk + 1);
  brFastPose(p);
  brHud(p);
}
function glDash(p) {
  if (!glCan(p) || BR.t < p.dashReady) return;
  glCancel(p, "dash");
  brRefreshFace(p);
  var v = brVel(p.id);
  try {
    api.setVelocity(p.id, p.face * 18, v[1], 0);
  } catch (e) {
    return;
  }
  p.dashReady = BR.t + 24;
  p.dashStart = BR.t;
  p.dashEnd = BR.t + 7;
  brFxClearKind(p, "dash");
  brDashOverlayClear(p);
  brDashGhostClear(p);
  brDashVisual(p);
  p.iframes = Math.max(p.iframes, BR.t + 7);
  brFastPose(p);
  brSound(p, "equip_leather", 0.35, 1);
}
function glJump(p) {
  if (p && p.zip) {
    fZipRelease(p);
    return;
  }
  if (!glCan(p) || !p.ground) return;
  if (p.bind) glCancel(p, "jump");
  var v = brVel(p.id);
  brTry(function () {
    api.setVelocity(p.id, v[2], typeof p.jumpPower === "number" ? p.jumpPower : 10, 0);
  });
  p.ground = false;
  p.jumpLock = BR.t + 5;
}
function brVel(id) {
  var p = GL.p,
    v = api.getVelocity(id === undefined ? p.id : id);
  return [v[2], v[1], v[0]];
}
function brPl(p) {
  var a = glAt(p);
  return { z: a[0], y: a[1], ground: p.ground, invuln: SH.tick < p.iframes || p.dead };
}

function brFX(p, kind) {
  brSound(p, kind === "hurt" ? "hit3" : kind === "bind" ? "levelup" : "sweep", 0.35, 1);
}
function brFxClearKind(p, kind) {}
function fZipRelease(p) {
  p.zip = null;
  p.mode = "roam";
  p.motionSig = null;
  fMotion(p, true);
  p.vy = p.jumpPower || FN.jumpPower || 10;
  p.vx = p.face * 7.6;
  p.ground = false;
  p.jumpLock = SH.tick + 5;
  api.setVelocity(p.id, p.vx, p.vy, 0);
}
function p03_fRecoverStart(id, a) {
  if (
    GL.p ||
    FN.job ||
    FN.slots.some(function (s) {
      return !!s;
    })
  )
    throw Error("Recover only in a clean code session, after the OLD code /game leave.");
  if (a[2] !== "CONFIRM" || a[3] !== "DISPOSABLE" || a.length !== 7)
    throw Error(
      "recover CONFIRM DISPOSABLE X Y Z — use exact OLD /game status origin, never guessed coordinates.",
    );
  var v = a.slice(4).map(Number);
  if (
    v.some(function (n) {
      return !isFinite(n) || n !== Math.floor(n) || Math.abs(n) > 1e6;
    })
  )
    throw Error("Integer OLD origin required.");
  for (var i = 0; i < F_NAMES.length; i++)
    if (typeof api.blockNameToBlockId(F_NAMES[i], true) !== "number")
      throw Error("Unsupported native material " + F_NAMES[i]);
  fPreflight(id);
  FN.owner = id;
  FN.origin = v;
  FN.prepared = 0;
  FN.allReady = false;
  FN.stopped = false;
  FN.plan = null;
  FN.run = {
    visited: {},
    defeated: {},
    cleared: {},
    discoveries: {},
    checkpoint: { room: "fall", x: 4 },
    intro: true,
    finished: false,
    activeTicks: 0,
  };
  fRecoverPrepare(0);
  shMsg(
    id,
    "Read-only recovery of exact retained terrain. Full footprint and corridor audit; NO block writes. Story/checkpoint progress starts over. Stop on any mismatch.",
  );
}
function fRecoverPrepare(rid) {
  fStage(rid, rid);
  FN.job = {
    phase: "recover-warm",
    recover: true,
    slot: rid,
    rid: rid,
    until: FN.t + 20,
    pos: 0,
    scan: 0,
    absent: {},
  };
  FN.state = "recovering";
  FN.waitSince = 0;
  FN.progress = 0;
  fLoadingHud();
}
function fRecoverCorridor(j) {
  var r = F_ROOMS[j.rid],
    hi = 0;
  for (var i = 0; i < r.solids.length; i++) hi = Math.max(hi, r.solids[i][2]);
  j.dims = [r.w + 4, hi + 18, 17];
  j.expected = new Uint8Array(j.dims[0] * j.dims[1] * 17);
  for (var off = 0; off < j.raw.length; off += 7) {
    var q = fRect(j.raw, off);
    if (j.absent[off]) continue;
    for (var n = 0; n < fVol(q); n++) {
      var at = fCell(q, n, [0, 0, 0]),
        x = at[0] + 2,
        y = at[1] + 9,
        z = at[2];
      if (x >= 0 && x < j.dims[0] && y >= 0 && y < j.dims[1] && z >= 0 && z < 17)
        j.expected[x + j.dims[0] * (y + j.dims[1] * z)] = q[6] + 1;
    }
  }
  j.phase = "recover-corridor";
  j.scan = 0;
}
function p03_fRecoverTick(j) {
  if (!shOwner(FN.owner)) throw Error("Verified owner unavailable.");
  if (j.phase === "recover-warm") {
    if (FN.t < j.until) return;
    j.raw = fDecode(j.rid);
    j.phase = "recover-footprint";
  }
  if (fOthers(j.slot, j.rid) !== null)
    throw Error("Player inside recovered stage; move outside and resume.");
  var reads = 0,
    b = fBase(j.slot);
  if (j.phase === "recover-footprint") {
    while (j.pos < j.raw.length) {
      var q = fRect(j.raw, j.pos),
        v = fVol(q);
      if (reads + v > 512) break;
      var want = F_NAMES[q[6]],
        bridge =
          F_ROOMS[j.rid].id === "opening_scene" &&
          q[0] >= 10 &&
          q[0] <= 28 &&
          q[1] === -2 &&
          q[3] === 2 &&
          q[4] === 2 &&
          q[5] === 9;
      for (var n = 0; n < v; n++) {
        var at = fCell(q, n, b),
          got = fRead(at[0], at[1], at[2]);
        reads++;
        if (bridge && n === 0 && got === "Air") {
          want = "Air";
          j.absent[j.pos] = true;
        }
        if (got !== want)
          throw Error(
            "Recovery mismatch at " +
              at.join(",") +
              ": expected " +
              want +
              ", found " +
              got +
              ". NO terrain written; keep code installed.",
          );
      }
      j.pos += 7;
    }
    FN.progress = (j.pos / j.raw.length) * 0.5;
    if (j.pos === j.raw.length) fRecoverCorridor(j);
    return;
  }
  if (j.phase === "recover-corridor") {
    var dims = j.dims,
      total = j.expected.length;
    while (j.scan < total && reads < 512) {
      var n = j.scan,
        x = n % dims[0],
        y = Math.floor(n / dims[0]) % dims[1],
        z = Math.floor(n / (dims[0] * dims[1])),
        want = j.expected[n] ? F_NAMES[j.expected[n] - 1] : "Air",
        at = [b[0] - 2 + x, b[1] - 9 + y, b[2] + z];
      if (fRead(at[0], at[1], at[2]) !== want)
        throw Error(
          "Recovery corridor mismatch at " +
            at.join(",") +
            ". NO terrain written; no unknown structure adopted.",
        );
      j.scan++;
      reads++;
    }
    FN.progress = 0.5 + (j.scan / total) * 0.5;
    if (j.scan === total) {
      FN.slots[j.slot] = { rid: j.rid, journal: j.raw.length, verified: true, recovered: true };
      FN.prepared++;
      if (FN.upgrade04 && j.rid === 15) {
        FN.job = null;
        FN.state = "preparing";
        fPrepare(16);
      } else if (j.rid < F_ROOMS.length - 1) fRecoverPrepare(j.rid + 1);
      else {
        FN.allReady = true;
        FN.job = null;
        FN.playState = "terrain-ready";
        shMsg(
          FN.owner,
          "All 32 retained stages exactly audited. Zero terrain writes. Session journal recovered; starting Chapter I at the initial checkpoint.",
        );
        fRequest(0, 4, false);
      }
    }
  }
}
function fLoadingHud() {
  if (FN.state !== "recovering") return normalLoadingHud();
  if (!FN.owner || !FN.job || (!GL.p && !FN.save)) return;
  fLoadOption("middleTextTop", "H O L L O W R E A C H");
  fLoadOption(
    "middleTextUpper",
    "AUDITING THE RETAINED ROAD\n\n" +
      FN.prepared +
      " / " +
      C35.COUNT +
      " stages verified\n" +
      F_ROOMS[FN.job.rid].name +
      "\n" +
      FN.job.phase.toUpperCase() +
      "\n\nNO TERRAIN WRITES",
  );
  fLoadOption(
    "middleTextLower",
    "Full geometry and camera-corridor verification. Keep code installed.",
  );
  fLoadOption(
    "RightInfoText",
    "RETAINED ROAD AUDIT\nExact saved origin only\nNo clearing or rebuilding\nNew session progression\n\n/game status · /game cancel",
  );
}
var S03_MAP_SCALE = 2.6,
  S03_CLAY = [
    "White",
    "Orange",
    "Magenta",
    "Light Blue",
    "Yellow",
    "Lime",
    "Pink",
    "Gray",
    "Light Gray",
    "Cyan",
    "Purple",
    "Blue",
    "Brown",
    "Green",
    "Red",
  ];
function s03Text(s, c, size) {
  return { str: s, style: { color: c || "#e8e0cc", fontSize: size || "0.78em" } };
}


function p03_fMenuPick(p) {
  p02_fMenuPick(p);
  if (!p.menu) {
    p.sleeping = false;
    p.sleepProgress = 0;
    s03Dialogue(p, null, null);
    s03Buttons(p);
  }
}
function p03_glRest(p) {
  var near = p && fNearby(p);
  if (near && near.type === "npc") {
    var r = F_ROOMS[FN.room],
      lines = r.speech || ["The road is quiet."],
      index = p.run.defeated[1] ? Math.min(1, lines.length - 1) : 0;
    fMenu(p.npcName || r.name, lines[index], [{ text: "Farewell", action: "close" }]);
    return;
  }
  if (
    near &&
    (near.type === "branch" || near.type === "shortcut") &&
    p.targets.some(function (m) {
      return m.hp6 > 0;
    })
  ) {
    fMenu("THE WAY IS SEALED", "Clear the enemies in this room before crossing.");
    return;
  }
  p02_glRest(p);
  if (p && p.menu && /CHECKPOINT SET/.test(p.menu.title)) {
    p.menu.text = "Rest easy. This bed now holds your thread.";
    p.menu.reveal = true;
    glHud(p);
  }
}

function s03Buttons(p) {
  var b = glButtons(),
    key = JSON.stringify(b);
  if (p.sent19 && p.sent19.customButtons === key) return;
  glOption(p, "customButtons", b, true);
}
function p03_onPlayerPressedButton(id, b) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (p.menu && (b === "gl_attack" || b === "gl_dash")) {
    var d = b === "gl_attack" ? 1 : -1;
    p.menu.selected = (p.menu.selected + d + p.menu.options.length) % p.menu.options.length;
    p.menu.reveal = false;
    glHud(p);
    return;
  }
  if (p.map && (b === "gl_attack" || b === "gl_dash")) {
    var map = p.map,
      k = map.known.indexOf(map.selected),
      d = b === "gl_attack" ? 1 : -1;
    map.selected = map.known[(k + d + map.known.length) % map.known.length];
    fMapSelection(p);
    glHud(p);
    return;
  }
  p02_onPlayerPressedButton(id, b);
  if (GL.p) {
    if (!p.menu) p.sleeping = false;
    s03Buttons(p);
  }
}
function p03_glTargets(p) {
  p02_glTargets(p);
  for (var mwN = 0; mwN < ((p && p.npcIds) || []).length; mwN++) {
    try {
      api.despawnMob(p.npcIds[mwN]);
    } catch (e) {}
  }
  p.npcIds = [];
  var r = F_ROOMS[FN.room];
  if (!r.npc) return;
  var name = r.id === "shelter" ? "The Pilgrim" : r.id === "refuge" ? "The Bellkeeper" : "The Weaver",
    a = shPoint([r.npc, fFloor(r.npc) + 0.05, -0.5]);
  if (typeof api.attemptSpawnMob !== "function")
    throw Error("Native NPC API missing; current Bloxd build required.");
  var id = api.attemptSpawnMob("NPC", a[0], a[1], a[2], {
    name: name,
    variation: r.id === "refuge" ? "enoch" : "imara",
    playSoundOnSpawn: false,
  });
  if (id === null || id === undefined)
    throw Error("Native NPC spawn rejected; room remains retryable.");
  p.npcIds.push(id);
  p.npcName = name;
  api.setMobAiState(id, "disabled", null);
  api.setMobSetting(id, "hostilityRadius", 0);
  api.setMobSetting(id, "attackDamage", 0);
  api.setMobSetting(id, "knockbackReceivedMultiplier", 0);
}
function p03_fActorsClear(p) {
  s03BindClear(p);
  s03SpellClear(p);
  for (var i = 0; i < (p.npcIds || []).length; i++)
    shTry(
      (function (id) {
        return function () {
          api.despawnMob(id);
        };
      })(p.npcIds[i]),
    );
  p.npcIds = [];
  for (var j = 0; j < (p.targets || []).length; j++)
    if (p.targets[j].tell)
      for (var k = 0; k < p.targets[j].tell.length; k++) brDelete(p.targets[j].tell[k]);
  for (var z = 0; z < (p.projectiles || []).length; z++) brDelete(p.projectiles[z].mesh);
  p02_fActorsClear(p);
}
function glHit(p, amount, reach, area, pogo) {
  if (p.boss) return p02_glHit(p, amount, reach, area, pogo);
  if (!pogo) return p02_glHit(p, amount, reach, area, false);
  var a = glAt(p),
    chosen = null,
    best = 99;
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) continue;
    var dx = Math.abs(m.x - a[0]),
      dy = a[1] - m.y,
      width = m.kind === "crawler" ? 1.4 : m.kind === "flyer" ? 1.6 : 0.9;
    if (
      !p.ground &&
      !p.pogoUsed &&
      dx <= width / 2 + 0.85 &&
      dy >= 0.65 &&
      dy <= 4.2 &&
      glLOS([a[0], a[1] + 0.1], [m.x, m.y + 0.9]) &&
      dx < best
    ) {
      best = dx;
      chosen = m;
    }
  }
  if (chosen) {
    chosen.hp6 = Math.max(0, chosen.hp6 - amount);
    chosen.flashUntil = SH.tick + 4;
    p.pogoUsed = true;
    p.pogoPose = true;
    p.vy = 10.5;
    p.ground = false;
    p.jumpLock = SH.tick + 5;
    p.lastGround = -100;
    var v = api.getVelocity(p.id);
    p.vx = v[0] * 0.3;
    api.setVelocity(p.id, p.vx, 10.5, 0);
    glParticles([chosen.x, chosen.y + 0.8, 0.6], [0.95, 0.91, 0.8, 1], 3);
    if (!chosen.hp6) {
      p.run.cleared[chosen.id] = true;
      glTargetDraw(chosen);
    }
    return true;
  }
  return p02_glHit(p, amount, reach, area, true);
}
function fDoorLocks(p) {
  var living = (p.targets || []).some(function (m) {
    return m.hp6 > 0;
  });
  for (var i = 0; i < (p.doors || []).length; i++) {
    var d = p.doors[i],
      locked =
        d.terminal || living || !!(F_ROOMS[FN.room].boss && !p.run.defeated[F_ROOMS[FN.room].boss]);
    if (d.locked === locked) continue;
    d.locked = locked;
    for (var j = 0; j < d.bars.length; j++) {
      var a = shPoint([d.x, locked ? d.y + (j ? 2.2 : 2.25) : -70, -0.17]);
      api.setPosition(d.bars[j], a[0], a[1], a[2]);
    }
  }
}



function fHeroTick(p) {
  p02_fHeroTick(p);
  if (p.sleeping) p.ground = true;
  for (var i = 0; i < (p.hero || []).length; i++) {
    var part = p.hero[i];
    if (part.def.name !== "eye" && part.def.name !== "eyeFar") continue;
    var closed = !!p.sleeping || !!p.rest04;
    if (part.closed03 === closed) continue;
    part.closed03 = closed;
    var size = part.def.size;
    n11_updateMesh(
      part.id,
      "Box",
      brMeshOpts(size[2], closed ? 0.035 : size[1], size[0], brColor(part.def.color), 0.15),
    );
  }
}
function fFocusTick(p) {
  if (p.bind) {
    if (!p.bindSilk) s03BindStart(p);
    if (SH.tick % 7 === 0) s03BindFrame(p, Math.min(3, Math.floor((SH.tick - p.bindStart) / 7)));
  } else s03BindClear(p);
}
function s03BindClear(p) {
  for (var i = 0; i < (p.bindSilk || []).length; i++) brDelete(p.bindSilk[i].id);
  p.bindSilk = null;
}
function s03BindStart(p) {
  if (!p || !p.abilities) return; // SKILLS REMOVED (39)
  s03BindClear(p);
  p.bindStart = p.bind.end - 28;
  p.bindEnd = p.bind.end;
  p.bindSilk = [];
  var dirs = [
    [0.78, 0.62],
    [-0.78, 0.62],
    [0.78, -0.62],
    [-0.78, -0.62],
  ];
  for (var i = 0; i < 4; i++) {
    var id = brMesh(0.055, 1, 0.055, brColor(i % 2 ? "#c8f2dc" : "#fbedd7"), 0.7);
    if (id !== null) p.bindSilk.push({ id: id, dy: dirs[i][0], dz: dirs[i][1] });
  }
  s03BindFrame(p, 0);
}
function s03BindFrame(p, stage) {
  if (!p.bindSilk || !p.bind) return;
  var a = glAt(p),
    def = null;
  for (var n = 0; n < BR_HERO.parts.length; n++)
    if (BR_HERO.parts[n].name === "needle") def = BR_HERO.parts[n];
  if (!def) return;
  var tr = brHeroTransform(p, def, [0, 0, 0]),
    center = [a[0] + tr.offset[2], a[1] + tr.offset[1], 1.07],
    len = [1.02, 0.78, 0.53, 0.27][Math.min(3, stage)];
  for (var i = 0; i < p.bindSilk.length; i++) {
    var e = p.bindSilk[i];
    n11_updateMesh(
      e.id,
      "Box",
      brMeshOpts(0.055, len, 0.055, brColor(i % 2 ? "#c8f2dc" : "#fbedd7"), 0.7),
    );
    var at = shPoint([
      center[0] + e.dz * (0.12 + len / 2),
      center[1] + e.dy * (0.12 + len / 2),
      center[2],
    ]);
    api.setPosition(e.id, at[0], at[1], at[2]);
    api.setEntityRotation(e.id, 0, 0, -Math.atan2(e.dz, e.dy));
  }
}
function p03_glTickPlayer(p) {
  if (p.noDeathTint && !p.dead && p.mode !== "loading") p.noDeathTint = false;
  p02_glTickPlayer(p);
  if (GL.p === p) {
    s03SpellTick(p);
    s03Buttons(p);
    if (!p.bind) s03BindClear(p);
  }
}
function s03SpellClear(p) {
  for (var i = 0; i < (p.spellParts || []).length; i++) brDelete(p.spellParts[i].id);
  p.spellParts = [];
  p.spearVisual = null;
}
function s03SpellPart(p, at, size, color, until, extra) {
  p.spellParts = p.spellParts || [];
  if (p.spellParts.length >= 32) return null;
  var id = glBox(at, size, color);
  if (id !== null) p.spellParts.push({ id: id, until: until, extra: extra });
  return id;
}

function s03SpellTick(p) {
  var list = p.spellParts || [];
  for (var i = list.length - 1; i >= 0; i--) {
    var q = list[i];
    if (SH.tick >= q.until) {
      brDelete(q.id);
      list.splice(i, 1);
      continue;
    }
    if (q.extra && q.extra.spear && p.spearVisual) {
      var s = p.spearVisual,
        u = brClamp((SH.tick - s.start) / 12, 0, 1),
        a = shPoint([s.at[0] + s.face * (u * 18 + q.extra.x), s.at[1] + 1.2 + q.extra.y, 0.8]);
      api.setPosition(q.id, a[0], a[1], a[2]);
    }
  }
}


function p03_glEnemyTick(p) {
  if (p.boss) return p02_glEnemyTick(p);
  var a = glAt(p);
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) {
      s03Tell(p, m, false, false);
      continue;
    }
    var dx = a[0] - m.x;
    if (m.state === "idle") {
      m.face = dx >= 0 ? 1 : -1;
      if (m.kind === "flyer") m.y = m.baseY + 1.6 + Math.sin(SH.tick * 0.1) * 0.25;
      if (Math.abs(dx) < 12 && Math.abs(dx) > 3 && m.kind !== "spitter") {
        var nx = m.x + m.face * 0.055;
        if (fFloor(nx) > -8 && Math.abs(fFloor(nx) - m.baseY) < 1.5) m.x = nx;
      }
      if (Math.abs(dx) < (m.kind === "spitter" ? 13 : 4)) {
        m.state = "wind";
        m.until = SH.tick + (m.kind === "spitter" ? 34 : 28);
        m.attackFace = m.face;
        m.targetX = a[0];
        m.targetY = a[1] + 1.2;
      }
    } else if (m.state === "wind") {
      m.face = m.attackFace;
      s03Tell(p, m, true, false);
      if (SH.tick >= m.until) {
        m.state = "strike";
        m.until = SH.tick + 8;
        s03Tell(p, m, true, true);
        if (m.kind === "spitter") {
          var dist =
              Math.sqrt(
                (m.targetX - m.x) * (m.targetX - m.x) +
                  (m.targetY - m.y - 1.3) * (m.targetY - m.y - 1.3),
              ) || 1,
            q = {
              x: m.x,
              y: m.y + 1.3,
              vx: ((m.targetX - m.x) / dist) * 6,
              vy: ((m.targetY - m.y - 1.3) / dist) * 6,
              end: SH.tick + 100,
            };
          q.mesh = glBox([q.x, q.y, 0.8], [0.19, 0.19, 0.19], [229, 161, 110]);
          p.projectiles.push(q);
        }
      }
    } else if (m.state === "strike") {
      s03Tell(p, m, true, true);
      if (m.kind !== "spitter") {
        var nx = m.x + m.attackFace * 0.14;
        if (fFloor(nx) > -8 && Math.abs(fFloor(nx) - m.baseY) < 1.5) m.x = nx;
        if (Math.abs(m.x - a[0]) < 1.55 && Math.abs(m.y - a[1]) < 2.2)
          glHurt(p, 20, true, false, m.x, "telegraphed strike");
      }
      if (SH.tick >= m.until) {
        m.state = "recover";
        m.until = SH.tick + 30;
        s03Tell(p, m, false, false);
      }
    } else if (m.state === "recover" && SH.tick >= m.until) m.state = "idle";
    fEnemyVisual(m);
  }
  for (var k = p.projectiles.length - 1; k >= 0; k--) {
    var q = p.projectiles[k];
    q.x += q.vx * 0.05;
    q.y += q.vy * 0.05;
    if (Math.abs(q.x - a[0]) < 0.55 && Math.abs(q.y - a[1] - 1.2) < 1.1) {
      glHurt(p, 20, true, false, q.x, "spitter shard");
      q.end = 0;
    }
    if (SH.tick >= q.end) {
      brDelete(q.mesh);
      p.projectiles.splice(k, 1);
    } else if (q.mesh !== null) {
      var at = shPoint([q.x, q.y, 0.8]);
      api.setPosition(q.mesh, at[0], at[1], at[2]);
    }
  }
}






var S03_WD = WD_PARTS.slice(0, 14),
  S03_WD_LEGS = [];
for (var ws = -1; ws <= 1; ws += 2)
  for (var wp = 0; wp < 3; wp++) {
    var shoulder = [ws * 0.65, 1.95],
      knee = [ws * (1.1 + wp * 0.32), 1.05],
      foot = [ws * (1.7 + wp * 0.42), 0.06],
      depth = -0.35 + wp * 0.35,
      idx = S03_WD.length;
    S03_WD_LEGS.push({
      index: idx,
      side: ws,
      pair: wp,
      shoulder: shoulder,
      knee: knee,
      foot: foot,
      depth: depth,
    });
    for (var seg = 0; seg < 2; seg++) {
      var aa = seg ? knee : shoulder,
        bb = seg ? foot : knee,
        dx = bb[0] - aa[0],
        dy = bb[1] - aa[1];
      S03_WD.push([
        (aa[0] + bb[0]) / 2,
        (aa[1] + bb[1]) / 2,
        depth,
        0.19,
        Math.sqrt(dx * dx + dy * dy),
        0.22,
        seg ? "#b48a82" : "#523b48",
        "leg" + wp + (seg ? "L" : "U"),
        Math.atan2(-dx, -dy),
        wp,
      ]);
    }
    S03_WD.push([knee[0], knee[1], depth, 0.27, 0.27, 0.27, "#8e6c71", "joint" + wp, 0, wp]);
  }
S03_WD.push([0.28, 3.03, 0.37, 0.17, 0.1, 0.08, "#ed765f", "eyesOther"]);
WD_PARTS = S03_WD;
WD_PARTS_LITE = WD_PARTS;
function extraVisual(b) {
  p02_extraVisual(b);
  if (b.kind !== 2 || b.parts.length < WD_PARTS.length) return;
  for (var i = 0; i < S03_WD_LEGS.length; i++) {
    var leg = S03_WD_LEGS[i],
      phase = Math.sin(
        Math.floor(BR.t / 4) * 0.8 + leg.pair * Math.PI * 0.7 + (leg.side < 0 ? Math.PI : 0),
      ),
      lift = b.state === "stalk" ? Math.max(0, phase) * 0.14 : 0,
      k = [leg.knee[0] + (b.state === "stalk" ? phase * 0.06 : 0), leg.knee[1] + lift * 0.5],
      foot = [leg.foot[0], leg.foot[1] + lift],
      points = [leg.shoulder, k, foot];
    for (var j = 0; j < 2; j++) {
      var a = points[j],
        c = points[j + 1],
        dx = c[0] - a[0],
        dy = c[1] - a[1],
        len = Math.sqrt(dx * dx + dy * dy),
        index = leg.index + j,
        id = b.parts[index],
        world = brW(BR_LANE_X + leg.depth, b.y + (a[1] + c[1]) / 2, b.z + ((a[0] + c[0]) / 2) * b.face);
      api.setPosition(id, world[0], world[1], world[2]);
      api.setEntityRotation(id, 0, 0, -Math.atan2(-dx, -dy) * b.face);
      if (b.state === "stalk" && BR.t % 4 === 0)
        n11_updateMesh(id, "Box", {
          width: 0.19,
          height: len,
          depth: 0.22,
          diffuseColor: brColor(j ? "#b48a82" : "#523b48"),
          emissiveColor: [0, 0, 0],
        });
    }
    var pos = brW(BR_LANE_X + leg.depth, b.y + k[1], b.z + k[0] * b.face);
    api.setPosition(b.parts[leg.index + 2], pos[0], pos[1], pos[2]);
  }
}
function p03_playerCommand(id, raw) {
  var a = String(raw || "")
    .trim()
    .replace(/^\//, "")
    .split(/\s+/);
  if (a[0] === "setcamera" && GL.p && GL.p.id === id) {
    var n = Number(a[1]);
    if (isFinite(n) && n >= 0 && n <= 4) {
      GL.p.cameraY = n;
      glOption(GL.p, "cameraPositionOffset", [0, n, 0], true);
      shMsg(id, "Camera height " + n);
    }
    return true;
  }
  return p02_playerCommand(id, raw);
}
function onPlayerDamagingMob(playerId, mobId) {
  var p = GL.p;
  if (p && (p.id === playerId || (p.npcIds || []).indexOf(mobId) >= 0)) return "preventDamage";
}
var F04_PATH = [
  "fall",
  "ascent",
  "rain",
  "shelter",
  "causeway",
  "seamer_rest",
  "seamer",
  "refuge",
  "hanging",
  "weaver",
  "loom",
  "widow",
  "beyond",
  "intake",
  "embers",
  "workshop",
  "gallery",
  "glasswright",
  "thread",
  "shaft",
  "bellworks",
  "belfry",
  "bellbeast",
  "threadless",
  "veilmother",
  "road",
];
var F04_BOSS_LINES = {
  1: "The brass remembers every thread it has cut. Show me one that will not break.",
  2: "I held this roof through a hundred winters. Do not mistake my chains for mercy.",
  3: "Glass keeps the shape of what is lost. Stand still, little needle. Let me remember you.",
  4: "Four feet to carry the bell. One heart to bear its weight. Hear what you have awakened.",
  7: "Every thread you followed was once a voice. Will you cut the last one, or learn to listen?",
};
var F04_LORE = {
  fall: [
    "THE CAGEFALL",
    "The cage broke. Your thread did not. Walk with A / D, jump with Space, strike with J and dash with K or right click. Meet SilkFly by the fallen frame.",
  ],
  reliquary: [
    "THE RAINMARK",
    "Iri carved these names where rain could not erase them. Her sister crossed the glass road; Iri stayed to remember those who could not. The marks are not a key. They are a promise to return.",
  ],
  spindle: [
    "THE LAST WEAVER",
    "Sera kept weaving after the bell fell silent. Each empty loop is a place saved for someone who never came home. Release the spindle, and she will let the road breathe again.",
  ],
  cistern: [
    "THE CISTERN KEEPER",
    "Orr lowered the furnace water by hand until his shell split. He did not save a city. He saved one sleeping child. Below the soot, that small story is still legible.",
  ],
  watcher: [
    "THE WATCHER WITHOUT A BELL",
    "Nemi was told to ring when the lost returned. When the bell cracked, she learned their footsteps instead. She still knows the difference between a pilgrim and a procession.",
  ],
};
for (var f04i = 0; f04i < F_ROOMS.length; f04i++) {
  var f04r = F_ROOMS[f04i];
  if (F04_LORE[f04r.id]) f04r.inscription = F04_LORE[f04r.id][1];
  if (f04r.id === "beyond") {
    f04r.chapterEnd = false;
    f04r.next = "intake";
  }
  if (f04r.id === "intake") f04r.prev = "beyond";
  if (f04r.secret && !f04r.npc) {
    var f04ob = f04r.objects.filter(function (o) {
      return o.type === "discovery";
    })[0];
    if (f04ob) {
      f04r.npc = f04ob.x - 3;
      f04r.objects.push({ type: "npc", x: f04r.npc, y: fFloor(f04r.npc, f04r), label: "Listen" });
    }
  }
}
for (var fi = 0; fi < F_ROOMS.length; fi++) {
  var rr = F_ROOMS[fi];
  if (rr.secret && rr.npc && rr.rest !== undefined && Math.abs(rr.npc - rr.rest) < 3) {
    rr.npc = Math.max(3, rr.npc - 6);
    for (var oi = 0; oi < rr.objects.length; oi++)
      if (rr.objects[oi].type === "npc") {
        rr.objects[oi].x = rr.npc;
        rr.objects[oi].y = fFloor(rr.npc, rr);
      }
  }
}
var f04fall = F_ROOMS[fIndex("fall")];
f04fall.npc = 8;
f04fall.objects.push({ type: "npc", x: 8, y: fFloor(8, f04fall), label: "SilkFly" });
function fBase(slot) {
  return p03_fBase(slot);
}
function f04Tutorial(p) {
  if (!p.run.tutorial)
    p.run.tutorial = {
      move: false,
      jump: false,
      attack: false,
      dash: false,
      done: !!p.run.defeated[1],
    };
  return p.run.tutorial;
}
function f04Lesson(p) {
  var t = f04Tutorial(p);
  return !t.move
    ? "Walk away from the cage: A / D."
    : !t.jump
      ? "Jump over broken ground: Space."
      : !t.attack
        ? "Draw your Needle: J / left click."
        : !t.dash
          ? "Dash through open air: K / right click."
          : "Cross the doorway. Hold S + J above an enemy to pogo; land before another bounce. L Binds one mask for five Silk, grounded and still.";
}



function n04_glTargets(p) {
  p03_glTargets(p);
  var r = F_ROOMS[FN.room],
    names = {
      fall: "SilkFly",
      reliquary: "Iri, the Namekeeper",
      spindle: "Sera, the Last Weaver",
      cistern: "Orr, the Cistern Keeper",
      watcher: "Nemi, the Watcher",
    };
  if (names[r.id]) {
    p.npcName = names[r.id];
    for (var n = 0; n < p.npcIds.length; n++) api.setMobSetting(p.npcIds[n], "name", p.npcName);
  }
  var tier = p.run.defeated[7]
    ? 4
    : p.run.defeated[4]
      ? 3
      : p.run.defeated[3]
        ? 2
        : p.run.defeated[2]
          ? 2
          : p.run.defeated[1]
            ? 1
            : 0;
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    m.tier04 = tier;
    m.hp6 += Math.min(2, tier) * 6;
    m.max6 = m.hp6;
    m.combo04 = tier >= 1 && m.kind === "guard";
    m.volley04 = tier >= 2 && m.kind === "spitter";
    m.hop04 = tier >= 3 && m.kind === "crawler";
  }
  for (var k = 0; k < r.objects.length; k++) {
    var o = r.objects[k];
    if (o.type === "inscription" || o.type === "discovery") {
      var id = null;
      if (id !== null) p.roomMeshes.push(id);
    }
  }
}
function n04_glRest(p) {
  if (!p) return;
  if (p.rest04) {
    f04Rise(p);
    return;
  }
  if (p.mode === "bossintro") {
    f04BossBegin(p);
    return;
  }
  var o = fNearby(p),
    r = F_ROOMS[FN.room];
  if (o && o.type === "npc") {
    var lore = F04_LORE[r.id],
      line =
        r.id === "fall"
          ? f04Lesson(p) +
            "\nThe little winged husks will teach you to read a wind-up. The door opens when your lesson and the room are clear."
          : lore
            ? lore[1] +
              (r.id === "spindle" && p.run.zipMemory04
                ? " The rigger tied that line so the youngest could cross without touching the broken floor. You have followed their last safe crossing."
                : "") +
              (p.run.defeated[7]
                ? " The veil is cut. Their voices can travel again."
                : p.run.defeated[2]
                  ? " The Widow has loosened her hold. There is still time to carry this story beyond the moss."
                  : "")
            : (r.speech || ["The road remembers."])[
                Math.min(
                  p.run.defeated[7] ? 2 : p.run.defeated[2] ? 1 : 0,
                  (r.speech || [""]).length - 1,
                )
              ];
    fMenu(p.npcName || r.name, line, [{ text: "Until we meet again", action: "close" }]);
    return;
  }
  if (o && o.type === "inscription") {
    fMenu(
      (F04_LORE[r.id] || ["A WORN TABLET"])[0],
      r.inscription || "Someone cut a thread into the stone. Even here, a way was remembered.",
      [{ text: "Step back", action: "close" }],
    );
    return;
  }
  p03_glRest(p);
  if (o && o.type === "rest" && p.menu && /CHECKPOINT SET/.test(p.menu.title)) {
    p.sleeping = false;
    p.menu = null;
    glCancel(p, "rest");
    var bx = o.x,
      by = fFloor(bx),
      a = shPoint([bx, by + 0.04, 0.5]);
    api.setPosition(p.id, a[0], a[1], a[2]);
    api.setVelocity(p.id, 0, 0, 0);
    p.run.checkpoint.x = bx;
    p.rest04 = { start: FN.t, x: bx, y: by, mode: p.mode };
    p.mode = "rest";
    p.keys = {};
    p.vx = p.vy = 0;
    fMotion(p, false);
    s03Dialogue(
      p,
      "A MOMENT OF QUIET",
      "The mattress holds your weight. Your Needle rests within reach. E to rise; Z cycles an earned skill.",
      "soft",
      true,
    );
    glHud(p);
  }
}
function f04Rise(p) {
  if (!p.rest04) return;
  p.rest04.rise = FN.t;
  p.keys = {};
}

function n04_brHeroTransform(p, def, vel) {
  var pose = p02_brHeroTransform(p, def, vel),
    n = def.name;
  if (SH.tick < p.stormPose) {
    var stage = p.stormCut04 || 1,
      phase = 1 - (p.stormPose - SH.tick) / 8,
      ang = (stage % 2 ? -1 : 1) * (-0.8 + phase * 1.6) * p.face;
    if (n === "needle" || n === "needleFar" || n.indexOf("ring") === 0) {
      var dy = pose.offset[1] - 1.12,
        dx = pose.offset[2] - 0.28 * p.face,
        c = Math.cos(ang),
        s = Math.sin(ang);
      pose.offset[1] = 1.12 + dy * c - dx * s;
      pose.offset[2] = 0.28 * p.face + dy * s + dx * c;
      pose.rx += ang;
    } else if (n === "arm" || n === "armFar") {
      pose.offset[1] = 1.22;
      pose.offset[2] = 0.28 * p.face;
    }
  }
  return pose;
}
function f04Storm(p, index, a) {
  p.stormCut04 = index;
  p.stormPose = SH.tick + 8;
  p.attackEnd = 0;
  p.pogoPose = false;
  for (var j = 0; j < 6; j++) {
    var t = -1.1 + j * 0.38,
      u = t + 0.38,
      rad = 1.8,
      sg = index % 2 ? 1 : -1,
      x1 = a[0] + p.face * (0.5 + Math.cos(t) * rad),
      y1 = a[1] + 1.2 + Math.sin(t) * rad * sg,
      x2 = a[0] + p.face * (0.5 + Math.cos(u) * rad),
      y2 = a[1] + 1.2 + Math.sin(u) * rad * sg,
      dx = x2 - x1,
      dy = y2 - y1,
      id = s03SpellPart(
        p,
        [(x1 + x2) / 2, (y1 + y2) / 2, 0.85],
        [Math.sqrt(dx * dx + dy * dy), 0.04, 0.04],
        [238, 236, 219],
        SH.tick + 5,
      );
    if (id !== null) api.setEntityRotation(id, 0, 0, Math.atan2(dy, dx));
  }
}
function s03Storm(p, index, a) {
  f04Storm(p, index, a);
}
function n04_f04BossIntroTick(p) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    if (b.kind === 1) bsLoadTick(p);
    else if (b.kind === 2 || b.kind === 3) extraLoad(p);
    else finaleLoad(p);
  }
  if (b.state !== "loading") {
    b.y = Math.max(0, 5 - (FN.t - p.bossIntro04.at) * 0.12);
    if (b.kind === 1) bsVisual(b);
    else if (b.kind === 2 || b.kind === 3) extraVisual(b);
    else finaleVisual(b, brPl(p));
  }
  api.setVelocity(p.id, 0, 0, 0);
  fMotion(p, false);
  fHeroTick(p);
}
function fStartBoss(p) {
  p03_fStartBoss(p);
  if (!p.boss) return;
  p.run.bossIntros04 = p.run.bossIntros04 || {};
  var k = p.boss.kind,
    seen = p.run.bossIntros04[k];
  p.mode = "bossintro";
  p.bossIntro04 = { at: FN.t, kind: k };
  fMenu(p.boss.name, seen ? "The way seals again. Your opponent remembers." : F04_BOSS_LINES[k], [
    { text: seen ? "Try again" : "Face " + p.boss.name, action: "bossbegin" },
  ]);
}
function n04_f04BossBegin(p) {
  if (!p.boss || !p.bossIntro04) return;
  var b = p.boss;
  if (b.state === "loading") {
    p.menu.text = "The sealed hall stirs. A moment longer…";
    p.menu.reveal = true;
    glHud(p);
    return;
  }
  p.run.bossIntros04[b.kind] = true;
  p.menu = null;
  p.mode = "fight";
  p.bossIntro04 = null;
  b.y = 0;
  bsSetState(b, "intro", 20);
  p.keys = {};
  p.iframes = Math.max(p.iframes, SH.tick + 25);
  s03Dialogue(p, null, null);
  p.motionSig = null;
  fMotion(p, true);
  s03Buttons(p);
  glHud(p);
}

function f04FloorBelow(x, y) {
  var best = -12,
    r = F_ROOMS[FN.room];
  for (var i = 0; i < r.solids.length; i++) {
    var q = r.solids[i];
    if (x >= q[0] && x <= q[1] && q[2] <= y + 0.15) best = Math.max(best, q[2]);
  }
  return best;
}
function fDeathTick(p) {
  p.noDeathTint = true;
  fMotion(p, false);
  var a = glAt(p),
    floor = f04FloorBelow(a[0], a[1]);
  if (!p.landed04) {
    p.fallVy04 = Math.min(0, p.fallVy04 || 0) - 1.056;
    var yy = Math.max(floor + 0.04, a[1] + p.fallVy04 * 0.05),
      at = shPoint([a[0], yy, 0.5]);
    api.setPosition(p.id, at[0], at[1], at[2]);
    p.vy = p.fallVy04;
    p.ground = false;
    if (yy <= floor + 0.041 || yy < -10) {
      p.landed04 = true;
      p.ground = true;
      p.vy = 0;
      p.deathStart = SH.tick;
      p.deathAt = Math.max(p.deathAt, SH.tick + 28);
    }
  }
  api.setVelocity(p.id, 0, 0, 0);
  if (!p.landed04) p.deathStart = SH.tick;
  if (SH.tick >= p.deathAt && p.landed04) {
    glRespawn(p);
    return;
  }
  if (SH.tick % 4 === 0) glHud(p);
}
function glRespawn(p) {
  p.landed04 = false;
  p.fallVy04 = 0;
  p03_glRespawn(p);
}
function n04_glEnemyTick(p) {
  if (p.boss) {
    var b = p.boss;
    if ((b.state === "stagger" || b.state === "dead") && b.y > 0) {
      b.settle04 = (b.settle04 || 0) + 0.045;
      b.y = Math.max(0, b.y - b.settle04);
    } else b.settle04 = 0;
    p03_glEnemyTick(p);
    return;
  }
  var follow = [];
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.combo04 && m.state === "recover" && SH.tick >= m.until - 15 && !m.second04) {
      m.second04 = true;
      m.state = "wind";
      m.until = SH.tick + 20;
      m.attackFace = m.face;
      s03Tell(p, m, true, false);
    }
    if (m.state === "idle") m.second04 = false;
    if (m.volley04 && m.state === "wind" && SH.tick >= m.until) follow.push(m);
    if (m.hop04 && m.state === "wind")
      m.y = m.baseY + Math.sin(brClamp(1 - (m.until - SH.tick) / 28, 0, 1) * Math.PI) * 0.8;
    else if (m.hop04) m.y = m.baseY;
  }
  p03_glEnemyTick(p);
  for (var j = 0; j < follow.length; j++) {
    var m = follow[j],
      q = p.projectiles[p.projectiles.length - 1];
    if (q) {
      var shot = { x: q.x, y: q.y + 0.35, vx: q.vx * 0.9, vy: q.vy + 1, end: SH.tick + 100 };
      shot.mesh = glBox([shot.x, shot.y, 0.8], [0.19, 0.19, 0.19], [229, 161, 110]);
      p.projectiles.push(shot);
    }
  }
  var r = F_ROOMS[FN.room],
    a = glAt(p);
  if (!(p.run.discoveries.cistern && r.id === "embers"))
    for (var n = 0; n < r.hazards.length; n++) {
      var h = r.hazards[n],
        cycle = (SH.tick + Math.floor(h.phase * 60)) % 90,
        active = cycle >= 58 && cycle < 76,
        warn = cycle >= 36 && cycle < 58;
      if ((active || warn) && SH.tick % 6 === 0)
        glLine(
          [h.x - 1, h.y + 0.1, 0.6],
          [h.x + 1, h.y + (active ? 4 : 0.25), 0.6],
          5,
          [234, 170, 105],
        );
      if (active && Math.abs(a[0] - h.x) < 1.3 && a[1] < h.y + 3.8)
        glHurt(p, 20, false, false, h.x, "furnace jet");
    }
}
function fDoorPoint(r, side) {
  var best = null;
  for (var i = 0; i < r.solids.length; i++) {
    var q = r.solids[i];
    if (q[1] - q[0] < 3.6) continue;
    var x = side < 0 ? q[0] + 1.8 : q[1] - 1.8;
    if (!best || (side < 0 ? x < best.x : x > best.x)) best = { x: x, y: fFloor(x, r) };
  }
  return best || p03_fDoorPoint(r, side);
}

function n04_fDoorTick(p) {
  if (!glCan(p)) return;
  var a = glAt(p),
    r = F_ROOMS[FN.room],
    t = f04Tutorial(p);
  fDoorLocks(p);
  var near = false;
  for (var i = 0; i < (p.doors || []).length; i++) {
    var d = p.doors[i],
      v = d.entry04,
      inside =
        a[0] >= v.xmin &&
        a[0] <= v.xmax &&
        a[1] >= v.ymin &&
        a[1] <= v.ymax &&
        a[2] >= v.zmin &&
        a[2] <= v.zmax;
    if (Math.abs(a[0] - d.x) < 1.4) near = true;
    if (inside && d.to && !d.locked && d.ready09 && p.doorArmed && SH.tick >= p.doorUntil) {
      if (r.id === "fall" && !t.done) {
        if (!(
          t.move &&
          t.jump &&
          t.attack &&
          t.dash &&
          t.pogo15 &&
          t.bind13 &&
          t.map13 &&
          t.checkpoint13
        )) {
          fNote(f04Lesson(p));
          continue;
        }
        t.done = true;
        p.title04 = "CHAPTER I\nBENEATH THE MOSS";
        p.titleUntil04 = FN.t + 80;
      }
      var rr = F_ROOMS[fIndex(d.to)],
        pt = fDoorPoint(rr, -d.side),
        x = brClamp(pt.x - d.side * 2, 0.6, rr.w - 0.6);
      fRequest(fIndex(d.to), x, false);
      FN.job.face = d.side;
      return;
    }
  }
  if (!near) p.doorArmed = true;
}
function n04_fActorsClear(p) {
  p.rest04 = null;
  p.sleeping = false;
  p.bossIntro04 = null;
  p03_fActorsClear(p);
}
function brFastPose(p) {
  p.poseDirty04 = true;
}
function n04_glTickPlayer(p) {
  if (p.mode === "bossintro") {
    f04BossIntroTick(p);
    s03Buttons(p);
    return;
  }
  if (p.rest04) {
    var rest = p.rest04;
    fMotion(p, false);
    api.setVelocity(p.id, 0, 0, 0);
    p.ground = true;
    fHeroTick(p);
    if (rest.rise !== undefined && FN.t - rest.rise >= 16) {
      p.rest04 = null;
      p.mode = "roam";
      p.motionSig = null;
      fMotion(p, true);
      s03Dialogue(p, null, null);
    }
    s03Buttons(p);
    return;
  }
  var wasZip = p.mode === "zip",
    zipEnd = wasZip && p.zip ? p.zip.b : null;
  p03_glTickPlayer(p);
  if (GL.p !== p) return;
  if (wasZip && !p.zip && p.mode === "roam" && Math.abs(glAt(p)[0] - zipEnd) < 2) {
    p.run.zipMemory04 = true;
    fNote(
      "The old rigger’s line reaches the Spindle side road. Sera remembers who kept these threads alive.",
    );
  }
  var t = f04Tutorial(p),
    a = glAt(p);
  if (!t.done && F_ROOMS[FN.room].id === "fall" && glCan(p)) {
    if (Math.abs(a[0] - (t.startX || 4)) >= 5) t.move = true;
    if (p.vy > 2) t.jump = true;
    if (p.attackReady > 0) t.attack = true;
    if (p.dashStart > 0) t.dash = true;
  }
  p.poseDirty04 = false;
}
function n04_onPlayerPressedButton(id, b) {
  var p = GL.p;
  if (p && p.id === id) {
    if (p.mode === "bossintro") {
      if (b === "gl_rest" || b === "gl_pause") f04BossBegin(p);
      return;
    }
    if (p.rest04) {
      if (b === "gl_silk" && p.run.defeated[1]) {
        p.skill = p.skill === "spear" ? "storm" : "spear";
        p.run.skill = p.skill;
        glHud(p);
      } else if (b === "gl_rest" || b === "gl_pause") f04Rise(p);
      return;
    }
  }
  p03_onPlayerPressedButton(id, b);
}
function n04_onPlayerJump(id) {
  var p = GL.p;
  if (p && p.id === id && p.rest04) return;
  if (p && p.id === id && p.mode === "bossintro") return;
  p03_onPlayerJump(id);
}
function fMapKnown(p) {
  var out = [];
  for (var i = 0; i < F_ROOMS.length; i++)
    if (F_ROOMS[i].id !== "opening_scene" && p.run.visited[F_ROOMS[i].id]) out.push(i);
  return out;
}
function fMapCoord(i) {
  var id = F_ROOMS[i].id,
    k = F04_PATH.indexOf(id);
  if (k >= 0) {
    var row = Math.floor(k / 7),
      col = k % 7;
    if (row % 2) col = 6 - col;
    return [(col - 3) * 1.8, 2.1 - row * 2.2];
  }
  var coords = {
    reliquary: [-1.8, 3.55],
    spindle: [1.8, -1.2],
    cistern: [-3.6, -3.4],
    watcher: [7.2, -2.3],
  };
  return coords[id] || [0, 0];
}
function fMapLinks(p) {
  var out = [],
    seen = {};
  function edge(a, b) {
    if (a === b) return;
    var key = Math.min(a, b) + ":" + Math.max(a, b);
    if (!seen[key]) {
      seen[key] = true;
      out.push([a, b]);
    }
  }
  for (var i = 0; i < F_ROOMS.length; i++) {
    var r = F_ROOMS[i];
    if (r.id === "opening_scene") continue;
    if (r.next) edge(i, fIndex(r.next));
    for (var j = 0; j < r.objects.length; j++) {
      var o = r.objects[j];
      if (
        o.to &&
        (o.type === "branch" || o.type === "shortcut") &&
        (o.type !== "shortcut" || p.run.discoveries.spindle)
      )
        edge(i, fIndex(o.to));
    }
  }
  return out;
}

function fRecoverStart(id, a) {
  FN.upgrade04 = false;
  p03_fRecoverStart(id, a);
  shMsg(
    id,
    "This build audits all 32 stages. Use upgrade, not recover, for a retained Chapter I installation.",
  );
}
function fRecoverTick(j) {
  p03_fRecoverTick(j);
}
function n04_playerCommand(id, raw) {
  var a = String(raw || "")
    .trim()
    .replace(/^\//, "")
    .split(/\s+/);
  if ((a[0] === "game" || a[0] === "hr") && shOwner(id)) {
    if (a[1] === "upgrade") {
      try {
        p03_fRecoverStart(id, a);
        FN.upgrade04 = true;
        shMsg(
          id,
          "UPGRADE: read-only audit of retained slots 0–15; then full Air scan/build/verify of slots 16–30. No retained C1 terrain will be written. Session story starts over.",
        );
      } catch (e) {
        shMsg(id, String(e));
      }
      return true;
    }
    if (a[1] === "flash") {
      shMsg(id, "Death flicker and full-screen death tints remain disabled in Polish 04.");
      return true;
    }
    if (a[1] === "perf") {
      shMsg(
        id,
        "Rush movement acceptance remains immediate; hero pose commits on next 20 Hz update. Native client/network latency is not measurable here. No artificial input queue.",
      );
      return true;
    }
  }
  return p03_playerCommand(id, raw);
}
null;
function p02_fHeroTick(p) {
  if (p.nativeHero || p.mode === "intro" || p.mode === "introprep" || p.mode === "loading") return;
  if (!p.hero) p.hero = [];
  p.attackEnd = p.attackEnd || 0;
  p.bindEnd = p.bind ? p.bind.end : 0;
  p.bindStart = p.bind ? p.bind.end - 28 : 0;
  p.deathProgress = p.dead ? Math.max(0, Math.min(1, (SH.tick - p.deathStart) / 20)) : 0;
  for (var n = 0; n < 3 && p.hero.length < BR_HERO.parts.length; n++) {
    var def = BR_HERO.parts[p.hero.length],
      id = brMesh(def.size[2], def.size[1], def.size[0], brColor(def.color), 0.15);
    if (id === null) {
      fHeroClear(p);
      p.nativeHero = true;
      glWarn("Hornet rig could not allocate; native avatar fallback is active.");
      return;
    }
    p.hero.push({ id: id, def: def, follow: false });
  }
  for (var i = 0; i < p.hero.length; i++) {
    var part = p.hero[i],
      tr = brHeroTransform(p, part.def, [0, p.vy, p.vx]);
    if (part.def.name === "needle" || part.def.name === "needleFar") {
      var vertical = !!tr.pogo || !!(p.keys.gl_up && SH.tick < p.attackEnd);
      if (vertical && !tr.pogo) {
        tr.offset[1] = 2.2;
        tr.offset[2] = 0.08 * p.face;
      }
      if (part.vertical !== vertical) {
        var ss = part.def.size;
        n11_updateMesh(
          part.id,
          "Box",
          brMeshOpts(
            ss[2],
            vertical ? 1.12 : ss[1],
            vertical ? 0.1 : ss[0],
            brColor(part.def.color),
            0.3,
          ),
        );
        part.vertical = vertical;
      }
    }
    if (p.keys.gl_up && SH.tick < p.attackEnd) {
      var pn = part.def.name;
      if (pn === "arm" || pn === "armFar") {
        tr.offset[1] = 1.45;
        tr.offset[2] = 0.08 * p.face;
      }
      if (pn.indexOf("ring") === 0) {
        tr.offset[1] = 1.64 + (pn === "ringTop" ? 0.075 : pn === "ringBottom" ? -0.075 : 0);
        tr.offset[2] = (0.08 + (pn === "ringLeft" ? -0.075 : pn === "ringRight" ? 0.075 : 0)) * p.face;
      }
    }
    var o = [tr.offset[2], tr.offset[1], tr.offset[0]],
      key = o
        .map(function (x) {
          return Math.round(x * 200) / 200;
        })
        .join(","),
      rot = tr.rx;
    if (!part.follow || part.key !== key) {
      if (part.follow) api.removeFollowingEntityFromPlayer(p.id, part.id);
      api.addFollowingEntityToPlayer(p.id, part.id, o, false);
      part.follow = true;
      part.key = key;
    }
    if (part.rot !== rot) {
      api.setEntityRotation(part.id, 0, 0, -rot);
      part.rot = rot;
    }
  }
  if (p.hero.length === BR_HERO.parts.length && !p.hidden06) {
    p.hidden06 = true;
    shTry(function () {
      api.setPlayerOpacity(p.id, 0);
      api.setPlayerOpacityForOnePlayer(p.id, p.id, 0);
    });
  }
}
function fHeroClear(p) {
  p.hidden06 = false;
  for (var i = 0; i < (p.hero || []).length; i++) {
    var q = p.hero[i];
    if (q.follow)
      shTry(
        (function (id) {
          return function () {
            api.removeFollowingEntityFromPlayer(p.id, id);
          };
        })(q.id),
      );
    brDelete(q.id);
  }
  p.hero = [];
  shTry(function () {
    api.setPlayerOpacity(p.id, 1);
    api.setPlayerOpacityForOnePlayer(p.id, p.id, 1);
  });
}
function prior_fEnemyVisual(m) {
  if (m.hp6 <= 0) return;
  m.pos06 = m.pos06 || {};
  for (var n = 0; n < m.parts.length; n++) {
    var d = m.defs[n],
      wing = m.kind === "flyer" && n >= 7,
      leg = n === 5 || n === 6,
      phase = Math.sin(SH.tick * 0.45 + (n === 5 ? 0 : Math.PI)),
      yy =
        d[1] +
        (wing
          ? Math.sin(SH.tick * 0.7) * 0.18
          : leg && m.state === "idle"
            ? Math.max(0, phase) * 0.1
            : 0),
      a = shPoint([m.x + d[0] * m.face, m.y + yy, 0.5 + d[2]]),
      key = a
        .map(function (x) {
          return Math.round(x * 1e3);
        })
        .join(",");
    if (m.pos06[n] !== key) {
      api.setPosition(m.parts[n], a[0], a[1], a[2]);
      m.pos06[n] = key;
    }
  }
}
function s03Tell(p, m, show, red) {
  if (!m.tell) m.tell = [];
  if (show && !m.tell.length) {
    for (var i = 0; i < 3; i++) {
      var id = glBox([m.x, m.y - 0.02, -0.05], [i ? 0.22 : 3, i ? 0.2 : 0.06, 0.14], [211, 175, 94]);
      if (id === null) break;
      m.tell.push(id);
    }
  }
  for (var j = 0; j < m.tell.length; j++) {
    var x = j === 0 ? m.x + m.attackFace * 1.3 : m.x + m.attackFace * (j === 1 ? 2.7 : 2.35),
      a = shPoint([x, show ? m.y + 0.06 + (j === 2 ? 0.18 : 0) : -70, 0.78]);
    m.tellPos06 = m.tellPos06 || {};
    var key = a.join(",");
    if (m.tellPos06[j] !== key) {
      api.setPosition(m.tell[j], a[0], a[1], a[2]);
      m.tellPos06[j] = key;
    }
    if (m.tellRed !== red)
      n11_updateMesh(m.tell[j], "Box", {
        width: j ? 0.22 : 3,
        height: j ? 0.2 : 0.06,
        depth: 0.14,
        diffuseColor: red ? [222, 109, 91] : [218, 187, 106],
      });
  }
  m.tellRed = red;
}
null;
SH_META.version = "hollowreach-single-player12";
var N11 = {
  center: false,
  promptSupported: typeof api.setOtherEntitySettings === "function",
  apiCount: 0,
};
function n11_opts(kind, opts) {
  if (kind === "Box" && opts && typeof opts.height === "number") {
    var out = {};
    for (var k in opts) out[k] = opts[k];
    out.meshOffset = N11.center ? [0, -opts.height / 2, 0] : [0, 0, 0];
    return out;
  }
  return opts;
}
function n11_createMesh(kind, opts, name, physics, owner) {
  if (N11.allocTick !== FN.t) {
    N11.allocTick = FN.t;
    N11.allocs = 0;
  }
  N11.allocs++;
  return api.attemptCreateMeshEntity(kind, n11_opts(kind, opts), name, physics, owner);
}
function glCan(p) {
  return !!p && !p.dead && !FN.job && !FN.stopped && (p.mode === "roam" || p.mode === "fight");
}
function glButtons() {
  var p = GL.p,
    near = p && glCan(p) ? fNearby(p) : null,
    showE =
      !p || p.menu || p.mode === "intro" || p.mode === "introprep" || p.mode === "bossintro" || near,
    b = [
      { id: "gl_attack", keycode: "KeyJ", icon: "hand-fist", description: "Needle" },
      { id: "gl_dash", keycode: "KeyK", icon: "bolt", description: "Dash" },
      { id: "gl_bind", keycode: "KeyL", icon: "heart", description: "Bind" },
      {
        id: "gl_rest",
        keycode: "KeyE",
        icon: "list", // 40: no gear fallback
        description: showE
          ? near
            ? "E · " + (near.type === "rest" ? "Set checkpoint" : fInteractionName(near))
            : "E · Continue"
          : "Interact",
      },
    ];
  b.push(
    { id: "gl_up", keycode: "ArrowUp", icon: "arrow-up", description: "Aim Needle up" },
    { id: "gl_down", keycode: "ArrowDown", icon: "arrow-down", description: "Aim Needle down / pogo" },
    { id: "gl_map", keycode: "KeyQ", icon: "map", description: "Live map" },
  );
  if (p && p.run && p.run.defeated[1])
    b.push({ id: "gl_silk", keycode: "KeyZ", icon: "star", description: "Silk · 1 Silk" });
  if (p && p.run && p.run.defeated[3])
    b.push({
      id: "gl_charge",
      keycode: "KeyX",
      icon: "bullseye",
      description: "Hold / release Charge",
    });
  if (p && p.zip)
    b.push({ id: "gl_jump", keycode: "KeyU", icon: "arrow-up", description: "Jump off line" });
  return b;
}
function n12_count(p, k) {
  if (!p.input12) p.input12 = {};
  p.input12[k] = (p.input12[k] || 0) + 1;
}
function n12_interact(p) {
  if (!p || p.dead || p.map) return false;
  var context =
    p.menu || p.mode === "intro" || p.mode === "introprep" || p.mode === "bossintro" || fNearby(p);
  if (!context) return false;
  if (p.interactAt12 !== undefined && FN.t - p.interactAt12 < 5) return true;
  p.interactAt12 = FN.t;
  p.altLast07 = FN.t;
  n12_count(p, "interactions");
  glRest(p);
  return true;
}
function n11_closeUI(p) {
  if (p.map) fMapClose(p);
  p.menu = null;
  p.sleeping = false;
  p.rest04 = null;
  s03Dialogue(p, null, null);
  glOption(p, "middleTextLower", "", false);
  p.motionSig = null;
}
function fMenu(title, text, options) {
  var p = GL.p;
  if (!p || p.dead) return;
  if (p.map) fMapClose(p);
  p.menu = {
    title: title,
    text: String(text),
    options: options && options.length ? options : [{ text: "Continue", action: "close" }],
    selected: 0,
    reveal: true,
    page: 0,
    pages: n11_pages(text),
  };
  p.sleeping = false;
  p.rest04 = null;
  glHud(p);
  s03Buttons(p);
}

function fMenuPick(p) {
  if (!p || !p.menu) return;
  if (p.menu.page < p.menu.pages.length - 1) {
    p.menu.page++;
    p.menu.reveal = true;
    glHud(p);
    return;
  }
  if (p.mode === "bossintro") {
    f04BossBegin(p);
    return;
  }
  p03_fMenuPick(p);
  if (GL.p === p) {
    n11_syncPrompts(p);
    p.sleeping = false;
    p.rest04 = null;
    p.motionSig = null;
    fMotion(p, true);
    glHud(p);
  }
}
// ============================ HUD v5 ==========================================================
// Bloxd's HUD is StyledText, so "graphics" means glyphs and colour. v5 stops pretending a bar is
// a row of the same character: bars fill with block eighths, so a 20-cell boss bar steps at 2.5%
// instead of 5%, and a partial cell reads as partial instead of as a missing one.









// ---- engine UI, guarded ---------------------------------------------------------------------
// These exist in current Bloxd but not in older clients or in the headless harness. Every call is
// optional: a missing widget must never take down a tick.






function n11_prompt(p, id, label, obj) {
  p.interactions07 = p.interactions07 || [];
  var done10 = !!(obj && obj.type === "discovery" && p.run.discoveries[F_ROOMS[FN.room].secret]);
  p.interactions07.push({ id: id, obj: obj, disabled10: done10 });
  if (N11.promptSupported) {
    try {
      api.setOtherEntitySettings(p.id, id, {
        interactable: !done10,
        interactionPrompt: done10 ? "Remembered" : label,
        canAttack: false,
      });
    } catch (e) {
      N11.promptSupported = false;
      glWarn("Native interaction keycap unavailable: " + e);
    }
  }
}
function glRest(p) {
  if (!p || p.dead) return;
  if (p.menu) {
    fMenuPick(p);
    return;
  }
  if (p.mode === "bossintro") {
    f04BossBegin(p);
    return;
  }
  if (p.mode === "intro" || p.mode === "introprep") {
    fIntroFinish(p);
    return;
  }
  var o = fNearby(p),
    r = F_ROOMS[FN.room];
  if (!o) return;
  if (o.type === "rest") {
    if (
      p.targets.some(function (m) {
        return m.hp6 > 0 && Math.abs(m.x - glAt(p)[0]) < 9;
      })
    ) {
      fNote("Checkpoint unsafe: clear nearby enemies first.");
      return;
    }
    if (r.secret === "spindle" && !p.run.discoveries.spindle) {
      fNote("Release the spindle first.");
      return;
    }
    glCancel(p, "checkpoint");
    p.hp = n13_maxHP(p);
    p.silk = Math.max(5, p.silk);
    p.run.checkpoint = { room: r.id, x: o.x, activated: true };
    p.run.cleared = {};
    glHealth(p);
    fNote("Checkpoint set. Masks restored.");
    if (p.run.defeated[1])
      fMenu(
        "CHECKPOINT",
        "Masks restored; at least five Silk. Choose a skill or continue. No sleep state; the world stays live.",
        [
          { text: "Equip Silkspear", action: "spear" },
          { text: "Equip Silk Snare", action: "storm" },
          { text: "Continue", action: "close" },
        ],
      );
    else
      fMenu("CHECKPOINT SET", "Masks restored. Your return point is set. Continue when ready.", [
        { text: "Continue", action: "close" },
      ]);
    return;
  }
  n04_glRest(p);
  p.sleeping = false;
  p.rest04 = null;
}
function glHurt(p, amount, combat, force, from, why) {
  var mapBefore10 = p && p.map;
  var hit = n04_glHurt(p, amount, combat, force, from, why);
  if (hit && p) {
    if (mapBefore10 && !p.map) {
      p.map = mapBefore10;
      fMapClose(p);
    }
    n11_closeUI(p);
    p.hudHurtUntil = SH.tick + 6;
    if (!p.dead) fMotion(p, true);
  }
  return hit;
}
function onPlayerAltAction(id, x, y, z, block, target) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  n12_count(p, "altComplete");
  n12_interact(p);
}
function onPlayerAttemptAltAction(id, x, y, z, block, target) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  n12_count(p, "altAttempt");
  n12_interact(p);
  return "preventAction";
}
function onPlayerPressedButton(id, b) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (b === "gl_pause") return;
  GL.inputs++;
  if (b === "gl_rest") {
    n12_count(p, "eCustom");
    p.eUntil12 = FN.t + 2;
    n12_interact(p);
    return;
  }
  if (b === "gl_map" && p.mode === "bossintro") {
    f04BossBegin(p);
    return;
  }
  if (b === "gl_map") {
    if (p.menu) n11_closeUI(p);
    else if (p.map) fMapClose(p);
    else fMapOpen(p);
    return;
  }
  if (p.menu) {
    if (b === "gl_attack" || b === "gl_dash") {
      var d = b === "gl_attack" ? 1 : -1;
      p.menu.selected = (p.menu.selected + d + p.menu.options.length) % p.menu.options.length;
      glHud(p);
    }
    return;
  }
  if (p.map) {
    if (b === "gl_attack" || b === "gl_dash") {
      var m = p.map,
        k = m.known.indexOf(m.selected),
        d = b === "gl_attack" ? 1 : -1;
      m.selected = m.known[(k + d + m.known.length) % m.known.length];
      fMapSelection(p);
      glHud(p);
    }
    return;
  }
  if (b === "gl_charge") {
    glChargeDown(p);
    return;
  }
  if (b === "gl_silk") {
    glSilk(p);
    return;
  }
  n04_onPlayerPressedButton(id, b);
}
function onPlayerReleasedButton(id, b) {
  n04_onPlayerReleasedButton(id, b);
}
function onPlayerJump(id) {
  n04_onPlayerJump(id);
}
function onPlayerClick(id, alt) {
  var p = GL.p;
  if (!p || p.id !== id) return;
  if (alt) {
    n12_count(p, "altClick");
    if (
      (p.eUntil12 !== undefined && FN.t <= p.eUntil12) ||
      (p.interactAt12 !== undefined && FN.t - p.interactAt12 < 5)
    )
      return;
    if (n12_interact(p) || p.menu || p.map) return;
    n12_count(p, "dashClick");
    glDash(p);
  } else if (!p.menu && !p.map) {
    p.mouse = true;
    glAttack(p);
  }
}
function onPlayerClickUp(id, alt) {
  if (GL.p && GL.p.id === id && !alt) GL.p.mouse = false;
}
function glTickPlayer(p) {
  if (p.noDeathTint && !p.dead && p.mode !== "loading") p.noDeathTint = false;
  if (p.returnFadeEnd) {
    var fade = p.returnFadeEnd - SH.tick;
    glOption(p, "cameraTint", fade > 0 ? [0, 0, 0, Math.round((fade / 8) * 10) / 10] : null, false);
    if (fade <= 0) p.returnFadeEnd = 0;
  }
  if (FN.job || FN.stopped || p.mode === "loading") {
    if (p.mode === "loading") api.setVelocity(p.id, 0, 0, 0);
    return;
  }
  if (p.mode === "intro" || p.mode === "introprep") {
    fIntroTick(p);
    return;
  }
  if (p.mode === "bossintro") {
    f04BossIntroTick(p);
    s03Buttons(p);
    return;
  }
  if (p.mode === "zip") {
    n04_glTickPlayer(p);
    return;
  }
  if (p.dead) {
    fDeathTick(p);
    fHeroTick(p);
    return;
  }
  nativeTickPlayer(p);
  if (GL.p !== p || FN.job) return;
  fFocusTick(p);
  fHeroTick(p);
  n11_mapPump(p);
  s03SpellTick(p);
  if (!p.bind) s03BindClear(p);
  if (p.dead) return;
  var r = F_ROOMS[FN.room],
    a = glAt(p),
    t = f04Tutorial(p);
  if (!t.done && r.id === "fall") {
    if (Math.abs(a[0] - (t.startX || 4)) >= 5) t.move = true;
    if (p.vy > 2) t.jump = true;
    if (p.attackReady > 0) t.attack = true;
    if (p.dashStart > 0) t.dash = true;
  }
  if (r.boss && !p.run.defeated[r.boss] && p.mode === "roam" && a[0] >= 10) {
    n11_closeUI(p);
    fStartBoss(p);
  } else fDoorTick(p);
  if (
    p.menu &&
    !p.menu.keep13 &&
    p.mode !== "bossintro" &&
    p.menu.page === 0 &&
    p.menu.title.indexOf("CHECKPOINT") < 0
  ) {
    var o = fNearby(p);
    if (!o && SH.tick - p.roomEntered > 40) n11_closeUI(p);
  }
  if (p.endingAt && SH.tick >= p.endingAt) {
    p.endingAt = 0;
    p.run.finished = true;
    fMenu("THE OPEN ROAD", "The veil is cut. The road belongs to those who walk it.");
  }
  if (SH.tick % 4 === 0) {
    s03Buttons(p);
    glHud(p);
  }
}
function fDoorBuild(p) {
  p02_fDoorBuild(p);
  for (var i = 0; i < p.doors.length; i++) {
    var d = p.doors[i];
    for (var n = 0; n < d.parts.length; n++) {
      var id = d.parts[n];
      p.roomMeshes = p.roomMeshes.filter(
        (function (id) {
          return function (x) {
            return x !== id;
          };
        })(id),
      );
      brDelete(id);
    }
    d.parts = [];
    d.leaves07 = [];
    var defs = [
      [-1.33, 2.125, -0.25, 0.48, 4.25, 0.66],
      [1.33, 2.125, -0.25, 0.48, 4.25, 0.66],
      [-1.33, 0.14, -0.25, 0.68, 0.28, 0.8],
      [1.33, 0.14, -0.25, 0.68, 0.28, 0.8],
      [0, 4.48, -0.25, 3.15, 0.37, 0.8],
      [0, 0.04, 0.03, 2.17, 0.08, 0.34],
    ];
    for (var k = 0; k < defs.length; k++) {
      var q = defs[k],
        id = glBox([d.x + q[0], d.y + q[1], q[2]], [q[3], q[4], q[5]], [100, 117, 101]);
      if (id === null) throw Error("Door rig allocation failed");
      d.parts.push(id);
      p.roomMeshes.push(id);
    }
    for (var side = -1; side <= 1; side += 2) {
      var leaf = glBox([d.x + side * 0.55, d.y + 2.05, -0.3], [1.04, 3.94, 0.16], [54, 76, 65]);
      if (leaf === null) throw Error("Door leaf allocation failed");
      p.roomMeshes.push(leaf);
      d.leaves07.push(leaf);
    }
    d.entry04 = {
      xmin: d.x - 0.65,
      xmax: d.x + 0.65,
      ymin: d.y - 0.15,
      ymax: d.y + 3.8,
      zmin: -0.6,
      zmax: 1.6,
    };
    d.leafKey07 = null;
  }
  n11_doors(p);
}
function n11_doors(p) {
  fDoorLocks(p);
  for (var i = 0; i < p.doors.length; i++) {
    var d = p.doors[i],
      target = d.locked ? 0 : 1;
    if (d.open09 === undefined) {
      var arrival10 = glAt(p);
      d.open09 = d.locked && d.to && Math.abs(arrival10[0] - d.x) < 3.2 ? 1 : 0;
    }
    if (d.target09 !== target) {
      d.target09 = target;
      d.from09 = d.open09;
      d.start09 = SH.tick;
      d.duration09 = Math.max(1, Math.ceil(11 * Math.abs(target - d.open09)));
    }
    var t = brClamp((SH.tick - d.start09) / d.duration09, 0, 1),
      u = t * t * (3 - 2 * t),
      open = d.from09 + (target - d.from09) * u;
    d.open09 = open;
    var angle = open * 1.3,
      key = Math.round(angle * 1e5);
    d.ready09 = !d.locked && open >= 0.985;
    if (d.poseKey09 === key) continue;
    d.poseKey09 = key;
    for (var j = 0; j < d.leaves07.length; j++) {
      var side = j ? 1 : -1,
        rotation = -side * angle,
        x = d.x + side * 1.08 - side * 0.53 * Math.cos(angle),
        z = -0.3 - 0.53 * Math.sin(angle),
        at = shPoint([x, d.y + 2.05, z]);
      api.setPosition(d.leaves07[j], at[0], at[1], at[2]);
      api.setEntityRotation(d.leaves07[j], 0, rotation, 0);
    }
  }
}
function fDoorTick(p) {
  if (!glCan(p)) return;
  var a = glAt(p),
    r = F_ROOMS[FN.room];
  n11_doors(p);
  for (var i = 0; i < p.doors.length; i++) {
    var d = p.doors[i],
      out = d.side < 0 ? a[0] < d.x - 0.8 : a[0] > d.x + 0.8;
    if (d.locked && out && a[1] < d.y + 3.8 && a[2] > -0.6 && a[2] < 1.6) {
      var x = d.x - d.side * 1.6,
        at = shPoint([x, a[1], 0.5]),
        v = api.getVelocity(p.id);
      api.setPosition(p.id, at[0], at[1], at[2]);
      api.setVelocity(p.id, -d.side * Math.min(3, Math.abs(v[0])), v[1], 0);
      p.face = -d.side;
      p.motionSig = null;
      fMotion(p, true);
      p.cornerRecoveries07 = (p.cornerRecoveries07 || 0) + 1;
      return;
    }
  }
  n04_fDoorTick(p);
  if (!FN.job && p.mode !== "loading") {
    n11_edge(p);
    a = glAt(p);
    if (a[1] < -3 && f04FloorBelow(a[0], a[1]) < -8 && p.lastSafe) {
      var safe = shPoint(p.lastSafe);
      api.setPosition(p.id, safe[0], safe[1], safe[2]);
      api.setVelocity(p.id, 0, -1, 0);
      p.motionSig = null;
      fMotion(p, true);
    }
  }
}
S03_MAP_SCALE = 0.62;
function fMapOpen(p) {
  if (
    !p ||
    p.dead ||
    FN.job ||
    FN.stopped ||
    ["intro", "introprep", "bossintro", "loading", "zip"].indexOf(p.mode) >= 0
  )
    return;
  if (p.map) {
    fMapClose(p);
    return;
  }
  p.menu = null;
  var at = api.getPosition(p.id),
    known = fMapKnown(p);
  if (!known.length) return;
  p.map = {
    at: at.slice(),
    anchor: [at[0], at[1] + 1.25, SH.origin[2] + 3],
    parts: [],
    items: [],
    center: fMapCoord(FN.room),
    selected: FN.room,
    known: known,
    mode: p.mode,
    fallback: false,
  };
  try {
    fMapBox(p, [0, 0.3, 0], [12.6, 6, 0.12], [18, 29, 31], null, null, true);
    var edges = fMapLinks(p);
    for (var j = 0; j < edges.length; j++) {
      var e = edges[j];
      if (!p.run.visited[F_ROOMS[e[0]].id] && !p.run.visited[F_ROOMS[e[1]].id]) continue;
      fMapLine(p, fMapCoord(e[0]), fMapCoord(e[1]), [121, 148, 130]);
    }
    for (var k = 0; k < known.length; k++) {
      var i = known[k],
        c = fMapCoord(i),
        u = (i % 4) / 4,
        v = Math.floor(i / 4) / 4;
      fMapBox(p, [c[0], c[1], 0.18], [1.43, 0.78, 0.035], [255, 255, 255], "Black Wool", [
        u,
        1 - v - 0.25,
        u + 0.25,
        1 - v,
      ]);
    }
    fMapSelection(p);
  } catch (e) {
    for (var m = 0; m < p.map.parts.length; m++) {
      shTry(
        (function (id) {
          return function () {
            api.removeFollowingEntityFromPlayer(p.id, id);
          };
        })(p.map.parts[m]),
      );
      brDelete(p.map.parts[m]);
    }
    p.map.parts = [];
    p.map.items = [];
    p.map.fallback = true;
    glWarn("Live map uses text fallback: " + e);
  }
  glOption(p, "playerZoom", p.cameraD || 8, false);
  glOption(p, "zoomOutDistance", p.cameraD || 8, false);
  glHud(p);
  s03Buttons(p);
}
function fMapBox(p, at, size, col, texture, uv, fixed) {
  var m = p.map;
  if (m.items.length >= 144) throw Error("Map budget exceeded");
  var kind = "Box",
    opts = {
      width: size[0] * S03_MAP_SCALE,
      height: size[1] * S03_MAP_SCALE,
      depth: size[2],
      diffuseColor: col,
      emissiveColor: [8, 12, 10],
    };
  if (texture) {
    var index = Math.round(uv[0] * 4) + Math.round((1 - uv[3]) * 4) * 4;
    if (index > 15) index--;
    kind = "Box";
    opts = {
      width: size[0] * S03_MAP_SCALE,
      height: size[1] * S03_MAP_SCALE,
      depth: size[2],
      texture: index < 15 ? S03_CLAY[index] + " Ceramic [R]" : S03_CLAY[index - 15] + " Concrete",
      faceUV: [
        [0, 0, 1, 1],
        [0, 0, 1, 1],
        [0, 0, 1, 1],
        [0, 0, 1, 1],
        [0, 0, 1, 1],
        [0, 0, 1, 1],
      ],
      diffuseColor: [255, 255, 255],
      emissiveColor: [8, 8, 8],
    };
  }
  var q = {
    id: null,
    at: at.slice(),
    opts: { width: size[0], height: size[1], depth: size[2], diffuseColor: col },
    nativeOpts: opts,
    kind: kind,
    fixed: !!fixed,
  };
  m.items.push(q);
  return q;
}
function fMapLine(p, a, b, color) {
  var dx = b[0] - a[0],
    dy = b[1] - a[1];
  var q = fMapBox(
    p,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.09],
    [Math.sqrt(dx * dx + dy * dy), 0.055, 0.035],
    color,
  );
  q.line = [a.slice(), b.slice()];
  q.angle07 = Math.atan2(dy, dx);
}
function fMapSelection(p) {
  var m = p.map;
  if (!m || m.fallback) return;
  var c = fMapCoord(m.selected);
  m.center = c;
  if (!m.cursorItem) {
    m.cursorItem = fMapBox(p, [c[0], c[1], 0.125], [1.55, 0.91, 0.035], [206, 184, 126]);
  } else m.cursorItem.at = [c[0], c[1], 0.125];
  fMapLayout(p);
}
function n11_mapPump(p) {
  var m = p.map;
  if (!m || m.fallback) return;
  var spare = 6 - (N11.allocTick === FN.t ? N11.allocs : 0);
  try {
    for (var i = 0; i < m.items.length && spare > 0; i++) {
      var q = m.items[i];
      if (q.id !== null) continue;
      var id = n11_createMesh(q.kind, q.nativeOpts, "", undefined, p.id);
      if (id === null || id === undefined) throw Error("Map mesh unavailable");
      q.id = id;
      m.parts.push(id);
      spare--;
      if (q.line) api.setEntityRotation(id, 0, 0, q.angle07);
    }
    fMapLayout(p);
  } catch (e) {
    for (var i = 0; i < m.parts.length; i++) {
      var id = m.parts[i];
      shTry(
        (function (id) {
          return function () {
            api.removeFollowingEntityFromPlayer(p.id, id);
          };
        })(id),
      );
      brDelete(id);
    }
    m.parts = [];
    m.items = [];
    m.fallback = true;
    glWarn("Map allocation: live text fallback. " + e);
  }
}
function fMapLayout(p) {
  var m = p.map;
  if (!m || m.fallback) return;
  for (var i = 0; i < m.items.length; i++) {
    var q = m.items[i];
    if (q.id === null) continue;
    var x = q.at[0] - (q.fixed ? 0 : m.center[0]),
      y = q.at[1] - (q.fixed ? 0 : m.center[1]),
      hide = false,
      width = q.opts.width;
    if (q.line) {
      var a = q.line[0],
        b = q.line[1],
        ax = a[0] - m.center[0],
        ay = a[1] - m.center[1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        lo = 0,
        hi = 1,
        pp = [-dx, dx, -dy, dy],
        qq = [ax + 5.65, 5.65 - ax, ay + 2.55, 2.55 - ay];
      for (var j = 0; j < 4; j++) {
        if (Math.abs(pp[j]) < 1e-5) {
          if (qq[j] < 0) hide = true;
        } else {
          var t = qq[j] / pp[j];
          if (pp[j] < 0) lo = Math.max(lo, t);
          else hi = Math.min(hi, t);
        }
      }
      if (lo > hi) hide = true;
      var x1 = ax + dx * lo,
        y1 = ay + dy * lo,
        x2 = ax + dx * hi,
        y2 = ay + dy * hi;
      x = (x1 + x2) / 2;
      y = (y1 + y2) / 2;
      width = Math.max(0.001, Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)));
    } else if (
      !q.fixed &&
      (Math.abs(x) > 5.65 - q.opts.width / 2 || Math.abs(y) > 2.55 - q.opts.height / 2)
    )
      hide = true;
    var offset = [x * S03_MAP_SCALE, hide ? -80 : 1.25 + y * S03_MAP_SCALE, 2.5 + q.at[2]],
      key = offset.join(",") + ":" + width;
    if (q.layoutKey07 === key) continue;
    if (q.line)
      n11_updateMesh(q.id, "Box", {
        width: width * S03_MAP_SCALE,
        height: 0.055 * S03_MAP_SCALE,
        depth: 0.035,
        diffuseColor: q.opts.diffuseColor,
        emissiveColor: [8, 12, 10],
      });
    if (q.follow07) api.removeFollowingEntityFromPlayer(p.id, q.id);
    api.addFollowingEntityToPlayer(p.id, q.id, offset, false);
    q.follow07 = true;
    q.layoutKey07 = key;
  }
}
function fMapHud(p) {
  var r = F_ROOMS[p.map.selected],
    edges = fMapLinks(p),
    links = [];
  for (var i = 0; i < edges.length; i++) {
    var e = edges[i],
      n = e[0] === p.map.selected ? e[1] : e[1] === p.map.selected ? e[0] : -1;
    if (n >= 0) links.push(p.run.visited[F_ROOMS[n].id] ? F_ROOMS[n].name : "Unexplored exit");
  }
  glOption(
    p,
    "RightInfoText",
    [
      s03Text(
        "LIVE MAP · Q CLOSE\n" +
          r.name +
          "\n" +
          (p.map.selected === FN.room ? "YOU ARE HERE\n" : "") +
          (p.run.checkpoint.room === r.id ? "CHECKPOINT\n" : "") +
          "\n" +
          links.join("\n") +
          "\n\nJ / K · Select\nWorld stays live.",
        "#d4ddce",
        "0.7em",
      ),
    ],
    false,
  );
  s03Dialogue(p, null, null);
  glOption(
    p,
    "middleTextLower",
    [s03Text("Q · Close   J / K · Select   WORLD LIVE", "#c7d7c4", "0.65em")],
    false,
  );
}
function fNearby(p) {
  if (!p || !glCan(p) || p.mode === "fight") return null;
  var at = glAt(p),
    r = F_ROOMS[FN.room],
    best = null,
    d = 99;
  for (var i = 0; i < r.objects.length; i++) {
    var o = r.objects[i];
    if (o.type === "shortcut" && !p.run.discoveries.spindle) continue;
    if (o.type === "discovery" && r.secret && p.run.discoveries[r.secret]) continue;
    var dx = Math.abs(o.x - at[0]);
    if (dx < (o.type === "rest" ? 4.2 : 3) && Math.abs(o.y - at[1]) < 2.7 && dx < d) {
      best = o;
      d = dx;
    }
  }
  var fallback = best || n04_fNearby(p);
  return fallback && fallback.type === "discovery" && r.secret && p.run.discoveries[r.secret]
    ? null
    : fallback;
}
function n11_checkpoint(p, x) {
  var y = fFloor(x),
    defs = [
      [0, 0.09, 0, 0.92, 0.18, 0.72, 90, 112, 101],
      [0, 0.24, 0, 0.72, 0.12, 0.54, 130, 144, 120],
      [-0.38, 1.01, 0, 0.13, 1.42, 0.23, 125, 147, 127],
      [0.38, 1.01, 0, 0.13, 1.42, 0.23, 125, 147, 127],
      [0, 1.76, 0, 0.9, 0.14, 0.3, 177, 176, 140],
      [0, 1.3, 0.03, 0.46, 0.53, 0.27, 235, 226, 200],
      [-0.1, 1.33, 0.185, 0.07, 0.11, 0.02, 34, 43, 40],
      [0.1, 1.33, 0.185, 0.07, 0.11, 0.02, 34, 43, 40],
      [-0.1, 1.33, -0.125, 0.07, 0.11, 0.02, 34, 43, 40],
      [0.1, 1.33, -0.125, 0.07, 0.11, 0.02, 34, 43, 40],
      [-0.18, 1.67, 0.03, 0.11, 0.38, 0.17, 235, 226, 200],
      [0.18, 1.67, 0.03, 0.11, 0.38, 0.17, 235, 226, 200],
      [0, 0.67, 0.03, 0.14, 0.57, 0.16, 174, 165, 126],
    ];
  p.checkpoint08 = [];
  for (var i = 0; i < defs.length; i++) {
    var a = defs[i],
      id = glBox([x + a[0], y + a[1], a[2]], [a[3], a[4], a[5]], [a[6], a[7], a[8]]);
    if (id === null) throw Error("Checkpoint shrine allocation failed");
    p.roomMeshes.push(id);
    p.checkpoint08.push(id);
    if (i === 5) n11_prompt(p, id, "Set checkpoint", { type: "rest", x: x, y: y });
  }
  for (var k = 0; k < 6; k++) {
    var a = (k * Math.PI) / 3,
      b = ((k + 1) * Math.PI) / 3,
      dx = (Math.cos(b) - Math.cos(a)) * 0.51,
      dy = (Math.sin(b) - Math.sin(a)) * 0.51,
      id = glBox(
        [
          x + (Math.cos(a) + Math.cos(b)) * 0.255,
          y + 1.36 + (Math.sin(a) + Math.sin(b)) * 0.255,
          -0.11,
        ],
        [0.045, Math.sqrt(dx * dx + dy * dy), 0.055],
        [181, 193, 155],
      );
    if (id === null) throw Error("Checkpoint halo allocation failed");
    api.setEntityRotation(id, 0, 0, -Math.atan2(dx, dy));
    p.roomMeshes.push(id);
    p.checkpoint08.push(id);
  }
}
function n11_edge(p) {
  if (!glCan(p)) return;
  var a = glAt(p),
    r = F_ROOMS[FN.room];
  if (a[0] >= 0.62 && a[0] <= r.w - 0.62) return;
  var x = a[0] < 0.62 ? 1.35 : r.w - 1.35,
    v = api.getVelocity(p.id),
    y = a[1],
    below = f04FloorBelow(x, y + 0.08);
  if (below > -8 && y < below + 0.03) y = below + 0.04;
  var at = shPoint([x, y, 0.5]),
    inward = a[0] < 0.62 ? 1 : -1;
  api.setPosition(p.id, at[0], at[1], at[2]);
  api.setVelocity(p.id, inward * Math.min(2, Math.max(0.5, Math.abs(v[0]))), v[1], 0);
  p.vx = inward;
  p.vy = v[1];
  p.face = inward;
  p.motionSig = null;
  fMotion(p, true);
  p.edgeRecoveries08 = (p.edgeRecoveries08 || 0) + 1;
}
function glEnemyTick(p) {
  if (p.boss) return n04_glEnemyTick(p);
  var a = glAt(p);
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) continue;
    if (m.kind === "spitter" && m.state === "wind" && m.until - SH.tick > 8) {
      m.targetX = a[0];
      m.targetY = a[1] + 1.2;
    }
    if (m.state === "idle" && m.kind !== "spitter") {
      var dx = a[0] - m.x;
      if (Math.abs(dx) < 18 && Math.abs(dx) > 2.4) {
        var nx = m.x + (dx > 0 ? 1 : -1) * (Math.abs(dx) > 8 ? 0.055 : 0.035),
          fy = fFloor(nx);
        if (fy > -8 && Math.abs(fy - m.baseY) < 1.5) m.x = nx;
      }
    }
  }
  n04_glEnemyTick(p);
  for (var i = 0; i < p.targets.length; i++) {
    var m = p.targets[i];
    if (m.hp6 <= 0) continue;
    if (m.state === "recover" && m.pressureState08 !== "recover")
      m.until = Math.max(SH.tick + 14, m.until - 8);
    m.pressureState08 = m.state;
  }
}
function brHeroTransform(p, def, vel) {
  var pose = n04_brHeroTransform(p, def, vel),
    n = def.name;
  if (n === "hornA" || n === "tipA") pose.rx += 0.84 * p.face;
  else if (n === "hornB" || n === "tipB") pose.rx -= 0.8 * p.face;
  return pose;
}
function n11_syncPrompts(p) {
  var r = F_ROOMS[FN.room];
  if (!r.secret || !p.run.discoveries[r.secret]) return;
  for (var i = 0; i < (p.interactions07 || []).length; i++) {
    var q = p.interactions07[i];
    if (!q.obj || q.obj.type !== "discovery" || q.disabled10) continue;
    q.disabled10 = true;
    if (N11.promptSupported)
      try {
        api.setOtherEntitySettings(p.id, q.id, {
          interactable: false,
          interactionPrompt: "Remembered",
        });
      } catch (e) {
        N11.promptSupported = false;
        glWarn("Prompt update unavailable: " + e);
      }
  }
}
function f04BossBegin(p) {
  if (!p || !p.boss || !p.bossIntro04) return;
  if (p.boss.state === "loading") {
    if (!p.menu || !p.menu.loading11) {
      fMenu(
        p.boss.name || "THE SEALED HALL",
        "The hall is taking shape. E or Q continues once the entrance is ready.",
        [{ text: "Continue when ready", action: "close" }],
      );
      p.menu.loading11 = true;
    }
    return;
  }
  return n04_f04BossBegin(p);
}
function f04BossIntroTick(p) {
  n04_f04BossIntroTick(p);
  if (p.boss && p.boss.state !== "loading" && p.menu && p.menu.loading11 && !p.menu.ready11) {
    p.menu.ready11 = true;
    p.menu.text = "Ready. E or Q to begin.";
    p.menu.pages = [p.menu.text];
    p.menu.page = 0;
    p.menu.reveal = true;
    glHud(p);
  }
}
null;
var HR13 = { version: 13 };
HR13.part = function (x, y, z, w, h, d, c, role, r) {
  return [x, y, z, w, h, d, c, role || "stone", r || 0];
};
HR13.tablet = function () {
  var p = [],
    a = HR13.part;
  p.push(
    a(0, 0.1, 0, 1.5, 0.2, 1.05, "#52645e", "base"),
    a(0, 0.29, 0, 1.24, 0.18, 0.8, "#7a8270", "step"),
    a(0, 1.31, 0, 1.05, 1.92, 0.32, "#485853", "slab"),
    a(0, 1.36, 0.19, 0.84, 1.56, 0.1, "#252e30", "recess"),
    a(-0.51, 1.31, 0.1, 0.12, 1.92, 0.3, "#a9ac8a", "edge"),
    a(0.51, 1.31, 0.1, 0.12, 1.92, 0.3, "#a9ac8a", "edge"),
    a(0, 2.29, 0.04, 1.16, 0.16, 0.4, "#c8c5a0", "crown"),
    a(0, 0.39, 0.12, 1.15, 0.15, 0.4, "#a9ac8a", "sill"),
  );
  for (var i = 0; i < 5; i++) {
    var y = 1.85 - i * 0.25;
    p.push(
      a(
        -0.12 + (i % 2) * 0.08,
        y,
        0.256,
        0.53 - (i % 3) * 0.08,
        0.025,
        0.022,
        "#a7c7b4",
        "inscription",
      ),
    );
    p.push(a(-0.25 + i * 0.1, y - 0.045, 0.258, 0.025, 0.12, 0.025, "#c7d9bd", "rune"));
  }
  p.push(a(0, 2.08, 0.26, 0.16, 0.16, 0.028, "#dcc487", "seal", Math.PI / 4));
  return p;
};
HR13.portal = function () {
  var a = HR13.part,
    p = [
      a(0, 0.055, -0.1, 3.45, 0.11, 1.35, "#7e8870", "threshold"),
      a(-1.43, 2.05, -0.4, 0.42, 4.1, 0.65, "#626f60", "pillar"),
      a(1.43, 2.05, -0.4, 0.42, 4.1, 0.65, "#626f60", "pillar"),
      a(0, 4.12, -0.4, 3.3, 0.3, 0.78, "#b3b399", "lintel"),
      a(-0.69, 1.99, -0.32, 1.27, 3.8, 0.18, "#293e3b", "leafLeft"),
      a(0.69, 1.99, -0.32, 1.27, 3.8, 0.18, "#293e3b", "leafRight"),
    ];
  for (var s = -1; s <= 1; s += 2) {
    p.push(
      a(s * 1.44, 0.28, -0.37, 0.66, 0.45, 0.88, "#8e9781", "foot"),
      a(s * 1.44, 3.86, -0.37, 0.66, 0.28, 0.88, "#bcc0a1", "capital"),
      a(s * 0.17, 2, -0.19, 0.09, 0.26, 0.07, "#d7bd83", "handle"),
    );
  }
  p.push(a(0, 4.52, -0.35, 0.4, 0.4, 0.12, "#d7bd83", "optionalEmblem", Math.PI / 4));
  return p;
};
HR13.future = function () {
  var a = HR13.part,
    p = [
      a(0, 1.6, 0, 1.1, 1.55, 0.6, "#35212d", "cloak"),
      a(0, 0.87, 0.04, 1.46, 0.7, 0.65, "#5a2037", "hem"),
      a(0, 2.68, 0.12, 1.04, 0.78, 0.64, "#e9e6d6", "mask"),
      a(-0.42, 3.32, 0.1, 0.19, 0.9, 0.24, "#f1ead4", "hornA", -0.24),
      a(0.42, 3.32, 0.1, 0.19, 0.9, 0.24, "#f1ead4", "hornB", 0.24),
      a(-0.24, 2.72, 0.46, 0.19, 0.14, 0.04, "#262435", "eyes"),
      a(0.24, 2.72, 0.46, 0.19, 0.14, 0.04, "#262435", "eyesOther"),
      a(0, 2.16, 0.1, 1.25, 0.17, 0.72, "#bc4163", "collar"),
      a(-0.65, 1.65, 0.2, 0.22, 0.85, 0.25, "#972e4b", "armA", -0.2),
      a(0.65, 1.65, 0.2, 0.22, 0.85, 0.25, "#972e4b", "armB", 0.2),
      a(-0.36, 0.43, 0.22, 0.2, 0.86, 0.24, "#8d7784", "bootA"),
      a(0.36, 0.43, 0.22, 0.2, 0.86, 0.24, "#8d7784", "bootB"),
      a(1.56, 1.32, 0.35, 2.35, 0.08, 0.1, "#e9d7a3", "needle"),
      a(0.55, 1.32, 0.35, 0.11, 0.42, 0.13, "#d0a957", "guard"),
    ];
  for (var i = 0; i < 5; i++)
    p.push(
      a(
        (i - 2) * 0.15,
        3.08 + (0.12 - Math.abs(i - 2) * 0.035),
        0.42,
        0.08,
        0.24,
        0.09,
        "#d0a957",
        "crown",
      ),
    );
  return p;
};
HR13.snare = function (t) {
  var out = [];
  for (var i = 0; i < 8; i++) {
    var a = (i * Math.PI) / 4 + t * 0.5,
      b = a + Math.PI / 4,
      r = 1.15 + Math.sin(t * 5) * 0.035,
      x1 = Math.cos(a) * r,
      y1 = Math.sin(a) * r,
      x2 = Math.cos(b) * r,
      y2 = Math.sin(b) * r;
    out.push([
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)),
      Math.atan2(y2 - y1, x2 - x1),
    ]);
  }
  return out;
};
HR13.charge = function (t) {
  var out = [],
    u = Math.min(1, t / 2);
  for (var i = 0; i < 8; i++) {
    var a = (i * Math.PI) / 4 + t * (2 + u * 3),
      r = 1.4 - u * 0.5;
    out.push([Math.cos(a) * r, 1.1 + Math.sin(a) * r, 0.05 + u * 0.04]);
  }
  return out;
};
HR13.phase = function (t, role) {
  var u = Math.max(0, Math.min(1, t / 2)),
    pulse = Math.sin(u * Math.PI),
    arm = String(role).toLowerCase().indexOf("arm") >= 0;
  return {
    y: (arm ? 0.62 : 0.1) * pulse,
    x: arm ? 0.18 * pulse : Math.sin(t * 28) * 0.025 * pulse,
    rot: arm ? 0.35 * pulse : Math.sin(t * 14) * 0.04 * pulse,
  };
};
HR13.TABLET = HR13.tablet();
HR13.PORTAL = HR13.portal();
HR13.FUTURE = HR13.future();
HR13.npc = function (style) {
  var a = HR13.part,
    p = [],
    cloth = ["#3d6259", "#62516c", "#477e7a", "#86775c"][style],
    trim = ["#b6c4a5", "#cab58c", "#b5d4c9", "#cbbf9f"][style];
  p.push(
    a(0, 1.05, 0, 0.75, 1.14, 0.5, cloth, "robe"),
    a(0, 0.54, 0, 0.92, 0.32, 0.56, cloth, "hem"),
    a(0, 1.69, 0.06, 0.67, 0.59, 0.5, "#dbdfca", "mask"),
    a(-0.17, 1.73, 0.326, 0.11, 0.09, 0.035, "#263d3a", "eye"),
    a(0.17, 1.73, 0.326, 0.11, 0.09, 0.035, "#263d3a", "eye"),
    a(-0.29, 2.11, 0.02, 0.12, 0.48, 0.15, trim, "horn", -0.2),
    a(0.29, 2.11, 0.02, 0.12, 0.48, 0.15, trim, "horn", 0.2),
    a(0, 1.38, 0.02, 0.86, 0.15, 0.61, trim, "collar"),
    a(-0.45, 1.05, 0.04, 0.17, 0.68, 0.2, cloth, "sleeve", -0.12),
    a(0.45, 1.05, 0.04, 0.17, 0.68, 0.2, cloth, "sleeve", 0.12),
    a(-0.48, 0.67, 0.1, 0.17, 0.15, 0.19, trim, "hand"),
    a(0.48, 0.67, 0.1, 0.17, 0.15, 0.19, trim, "hand"),
    a(-0.23, 0.22, 0.06, 0.17, 0.44, 0.23, "#34413d", "foot"),
    a(0.23, 0.22, 0.06, 0.17, 0.44, 0.23, "#34413d", "foot"),
    a(0, 1.04, 0.27, 0.055, 0.64, 0.035, trim, "seam"),
  );
  if (style === 0)
    p.push(
      a(-0.15, 1.27, 0.33, 0.16, 0.24, 0.06, "#b38a70", "brooch"),
      a(0.33, 1.09, -0.3, 0.37, 0.68, 0.2, "#695543", "pack"),
    );
  if (style === 1)
    p.push(
      a(0, 1.99, -0.04, 0.92, 0.22, 0.68, "#55435f", "hood"),
      a(0, 2.15, -0.03, 0.55, 0.2, 0.57, "#8e7b93", "hoodCrown"),
      a(0.51, 0.7, 0.26, 0.22, 0.27, 0.18, "#dec483", "bell"),
    );
  if (style === 2) {
    p.push(a(0.52, 0.73, 0.18, 0.28, 0.27, 0.3, "#cfccb0", "spool"));
    for (var i = 0; i < 3; i++)
      p.push(a(0.52, 0.67 + i * 0.06, 0.34, 0.25, 0.025, 0.025, "#8baf9f", "thread"));
  }
  if (style === 3) {
    p.push(a(-0.5, 0.77, 0.2, 0.3, 0.46, 0.1, "#bdad8c", "book"));
    for (var j = 0; j < 3; j++)
      p.push(a(-0.5, 0.91 - j * 0.08, 0.26, 0.18, 0.018, 0.018, "#596558", "writing"));
  }
  return p;
};
var n13_npcPlain = HR13.npc;
HR13.npc = function (style) {
  var p = n13_npcPlain(style),
    texture = ["Green Wool", "Purple Wool", "Cyan Wool", "Brown Wool"][style];
  for (var i = 0; i < p.length; i++)
    if (["robe", "hem", "sleeve"].indexOf(p[i][7]) >= 0) p[i][9] = texture;
  return p;
};
SH_META.version = "hollowreach-overhaul13-candidate";
function n13_maxHP(p) {
  return p && p.run && p.run.bellReward13 ? 120 : 100;
}
function n13_maxSilk(p) {
  return p && p.run && p.run.bellReward13 ? 11 : 9;
}


var n13_bellSource = fIndex("bellbeast"),
  n13_optional = JSON.parse(JSON.stringify(F_ROOMS[n13_bellSource]));
n13_optional.id = "bellbeast_optional";
n13_optional.name = "The Unrung Bell";
n13_optional.boss = 4;
n13_optional.prev = "shaft";
n13_optional.next = null;
n13_optional.returnX = 49;
n13_optional.objects = [
  { type: "branch", x: 4, y: 0, to: "shaft", at: 49, label: "Return down the shaft" },
];
n13_optional.npc = undefined;
n13_optional.rest = undefined;
F_ROOMS.push(n13_optional);
F_PACK.push(F_PACK[n13_bellSource]);
F_ROOMS[n13_bellSource].boss = 7;
F_ROOMS[n13_bellSource].name = "Veilmother’s Loom";
F_ROOMS[fIndex("veilmother")].boss = 8;
F_ROOMS[fIndex("veilmother")].name = "The Throne of Tomorrow";
var n13_shaft = F_ROOMS[fIndex("shaft")];
n13_shaft.objects.push({ type: "zipboss13", x: 49, y: 6, label: "Ascend to the Unrung Bell" });
BR_BOSSES.push({ n: "Veyra of Tomorrow" });
FIN_HP[8] = 54;
FIN_RIGS[8] = HR13.FUTURE;
F04_BOSS_LINES[8] =
  "You followed every thread I left behind. I am what waits when saving this kingdom becomes owning it.";
F04_BOSS_LINES[4] = "No throne commands this bell. No ruler survived its final peal.";
function n13_lockDepth(p, capture) {
  if (!p || FN.job || p.mode === "loading" || p.mode === "introprep") return;
  var a = api.getPosition(p.id),
    v = api.getVelocity(p.id),
    z = SH.origin[2] + 0.5;
  if (capture) {
    var free = !p.dead && !p.menu && !p.map && (p.mode === "roam" || p.mode === "fight");
    if (free && Math.abs(v[2]) > 0.12) {
      p.nativeAim13 = v[2] < 0 ? "up" : "down";
      p.nativeAimUntil13 = FN.t + 1;
    } else if (FN.t > p.nativeAimUntil13) p.nativeAim13 = null;
    p.keys.gl_up = !!(p.aimHeld13 && p.aimHeld13.up) || (free && p.nativeAim13 === "up");
    p.keys.gl_down = !!(p.aimHeld13 && p.aimHeld13.down) || (free && p.nativeAim13 === "down");
  }
  if (Math.abs(a[2] - z) > 0.001) api.setPosition(p.id, a[0], a[1], z);
  if (Math.abs(v[2]) > 0.001) api.setVelocity(p.id, v[0], v[1], 0);
}
var n13_buttons = glButtons;
glButtons = function () {
  var p = GL.p,
    b = n13_buttons();
  for (var i = 0; i < b.length; i++) {
    var q = b[i];
    if (q.id === "gl_up") {
      q.keycode = "ArrowUp";
      q.icon = "arrow-up";
      q.description = "ArrowUp · Aim Needle up";
    }
    if (q.id === "gl_down") {
      q.keycode = "ArrowDown";
      q.icon = "hand-fist";
      q.description = "ArrowDown · Downward pogo";
    }
    if (q.id === "gl_silk") q.description = "Skill · 2 Silk";
    if (q.id === "gl_charge") q.description = "Charge · 4 Silk";
  }
  return b;
};
var n13_press = onPlayerPressedButton,
  n13_release = onPlayerReleasedButton;
onPlayerPressedButton = function (id, b) {
  var p = GL.p;
  if (p && p.id === id && (b === "gl_up" || b === "gl_down")) {
    p.aimHeld13 = p.aimHeld13 || {};
    p.aimHeld13[b === "gl_up" ? "up" : "down"] = true;
  }
  n13_press(id, b);
};
onPlayerReleasedButton = function (id, b) {
  var p = GL.p;
  if (p && p.id === id && (b === "gl_up" || b === "gl_down")) {
    p.aimHeld13 = p.aimHeld13 || {};
    p.aimHeld13[b === "gl_up" ? "up" : "down"] = false;
  }
  n13_release(id, b);
};
var n13_hurt = glHurt;
glHurt = function (p, amount, combat, force, from, why) {
  if (p && !force && p.charge !== null && SH.tick < p.chargeInvulnUntil13) return false;
  var hit = n13_hurt(p, amount, combat, force, from, why);
  if (hit && p) {
    p.run.deaths13 = p.run.deaths13 || 0;
    if (p.dead) p.run.deaths13++;
  }
  return hit;
};
function n13_effect(p, kind, target, until) {
  p.effects13 = p.effects13 || [];
  p.effects13.push({ kind: kind, target: target, until: until, ids: [] });
}
function glSilk(p) {
  if (
    !glCan(p) ||
    !p.abilities ||
    p.bind ||
    p.charge !== null ||
    p.silk < 2 ||
    SH.tick < p.silkReady ||
    !p.skill
  )
    return;
  p.silk -= 2;
  p.silkReady = SH.tick + 200;
  var a = glAt(p);
  p.run.lessons13 = p.run.lessons13 || {};
  if (p.skill === "storm" || p.skill === "snare") {
    var b = p.boss,
      chosen = null;
    if (
      b &&
      ["stalk", "recover", "webBreak"].indexOf(b.state) >= 0 &&
      Math.abs(b.z - a[0]) <= 9 &&
      glLOS([a[0], a[1] + 1.2], [b.z, b.y + 1.5])
    ) {
      b.snareUntil13 = SH.tick + 10;
      n13_effect(p, "snare", b, SH.tick + 10);
      chosen = b;
    } else if (!b) {
      var best = 10;
      for (var i = 0; i < p.targets.length; i++) {
        var m = p.targets[i],
          dx = (m.x - a[0]) * p.face;
        if (
          m.hp6 > 0 &&
          dx >= -0.4 &&
          dx < best &&
          Math.abs(m.y - a[1]) < 4 &&
          glLOS([a[0], a[1] + 1.2], [m.x, m.y + 1])
        ) {
          chosen = m;
          best = dx;
        }
      }
      if (chosen) {
        chosen.snareUntil13 = SH.tick + 40;
        n13_effect(p, "snare", chosen, SH.tick + 40);
      }
    }
    fNote(chosen ? "SILK SNARE · THREADS TIGHTEN" : "SILK SNARE · NO VULNERABLE TARGET");
    if (chosen) p.run.lessons13.snare = true;
  } else {
    var spearHit13 = glHit(p, 12, 18, false, false);
    p.spearVisual = { at: a, face: p.face, start: SH.tick };
    var pieces = [
      [0, 0, 1.5, 0.065],
      [0.82, 0, 0.25, 0.16],
      [-0.85, 0, 0.25, 0.13],
      [-0.85, 0.09, 0.07, 0.08],
      [-0.85, -0.09, 0.07, 0.08],
    ];
    for (var j = 0; j < pieces.length; j++) {
      var q = pieces[j];
      s03SpellPart(
        p,
        [a[0] + q[0] * p.face, a[1] + 1.2 + q[1], 0.8],
        [q[2], q[3], 0.07],
        [239, 233, 211],
        SH.tick + 13,
        { spear: true, x: q[0], y: q[1] },
      );
    }
    if (spearHit13) p.run.lessons13.spear = true;
  }
  glHud(p);
}
function n13_effectTick(p) {
  var list = p.effects13 || [];
  if (p.charge !== null && !p.chargeEffect13) {
    p.chargeEffect13 = true;
    n13_effect(p, "charge", p, SH.tick + 1200);
  }
  for (var j = list.length - 1; j >= 0; j--) {
    var e = list[j],
      end =
        SH.tick >= e.until ||
        (e.kind === "charge" && p.charge === null) ||
        (e.target.hp6 !== undefined && e.target.hp6 <= 0) ||
        (e.kind === "snare" &&
          e.target.kind !== undefined &&
          e.target.hp !== undefined &&
          e.target !== p.boss);
    if (end) {
      for (var d = 0; d < e.ids.length; d++) brDelete(e.ids[d]);
      list.splice(j, 1);
      if (e.kind === "charge") p.chargeEffect13 = false;
      continue;
    }
    var points =
        e.kind === "charge" ? HR13.charge((SH.tick - p.charge) / 20) : HR13.snare(SH.tick / 20),
      a =
        e.kind === "charge"
          ? glAt(p)
          : [e.target.z === undefined ? e.target.x : e.target.z, (e.target.y || 0) + 1.3, 0.7];
    for (var n = 0; n < points.length; n++) {
      if (e.ids[n] === undefined) {
        if ((N11.allocTick === FN.t ? N11.allocs : 0) >= 6) break;
        var id = n11_createMesh(
          "Box",
          {
            width: e.kind === "charge" ? 0.09 : points[n][2],
            height: 0.045,
            depth: 0.045,
            diffuseColor: e.kind === "charge" ? [246, 224, 170] : [198, 232, 225],
            emissiveColor: [80, 95, 90],
          },
          "",
          undefined,
          p.id,
        );
        if (id === null) break;
        e.ids[n] = id;
      }
      var q = points[n];
      api.setPosition(
        e.ids[n],
        SH.origin[0] + a[0] + q[0],
        SH.origin[1] + a[1] + q[1],
        SH.origin[2] + 0.95,
      );
      if (e.kind === "snare") api.setEntityRotation(e.ids[n], 0, 0, q[3]);
    }
  }
}
var n13_enemyTick = glEnemyTick;
glEnemyTick = function (p) {
  if (p.boss && p.boss.kind === 8) {
    n13_futureTick(p, brPl(p));
    return;
  }
  var b = p.boss;
  if (b && SH.tick < b.snareUntil13) {
    b.until++;
    b.t0++;
    if (b.kind === 1) bsVisual(b);
    else if (b.kind < 4) extraVisual(b);
    else finaleVisual(b, brPl(p));
    return;
  }
  var all = p.targets,
    active = [];
  for (var i = 0; i < all.length; i++) {
    var m = all[i];
    if (SH.tick < m.snareUntil13) {
      m.until++;
      if (typeof m.until13 === "number") m.until13++;
      if (typeof m.start13 === "number") m.start13++;
      fEnemyVisual(m);
    } else active.push(m);
  }
  p.targets = active;
  try {
    n13_enemyTick(p);
  } finally {
    p.targets = all;
  }
};
var n13_hit = glHit;
glHit = function (p, amount, reach, area, pogo) {
  var b = p.boss,
    old = b && b.hp,
    hit = n13_hit(p, amount, reach, area, pogo);
  if (b && hit && b.hp < old) {
    b.hitFlash13 = SH.tick + 5;
    glParticles([b.z, b.y + 1.6, 1], [240, 228, 188, 1], 9);
    glLine([b.z - 0.35, b.y + 1.2, 0.9], [b.z + 0.35, b.y + 2, 0.9], 4, [255, 235, 190]);
  }
  return hit;
};
var n13_extraVisual = extraVisual;
extraVisual = function (b) {
  n13_extraVisual(b);
  var parts = extraParts(b);
  if (b.state === "stagger") {
    for (var i = 0; i < b.parts.length; i++) {
      var d = parts[i],
        q = HR13.phase((BR.t - b.t0) / 20, d[7]),
        v = brW(BR_LANE_X + d[2], b.y + d[1] + q.y, b.z + (d[0] + q.x) * b.face);
      api.setPosition(b.parts[i], v[0], v[1], v[2]);
      api.setEntityRotation(b.parts[i], 0, 0, -((d[8] || 0) + q.rot) * b.face);
    }
    b.positionKeys = {};
    b.rotationKeys = {};
  }
  if (BR.t < b.hitFlash13) {
    for (var j = 0; j < Math.min(parts.length, b.parts.length); j++)
      if (j === 1 || j === 4 || String(parts[j][7]).indexOf("arm") === 0) {
        var d = parts[j];
        n11_updateMesh(b.parts[j], "Box", brMeshOpts(d[5], d[4], d[3], [247, 233, 194], 0.6));
      }
    b.restoreHit13 = true;
  } else if (b.restoreHit13) {
    for (var k = 0; k < Math.min(parts.length, b.parts.length); k++) {
      var d = parts[k];
      n11_updateMesh(b.parts[k], "Box", brMeshOpts(d[5], d[4], d[3], brColor(d[6]), 0.22));
    }
    b.restoreHit13 = false;
  }
};
for (var n13i = 0; n13i < GW_PARTS.length; n13i++) {
  var n13d = GW_PARTS[n13i];
  if (/^arm/.test(n13d[7])) {
    n13d[2] = 0.52;
    n13d[3] = 0.26;
    n13d[6] = "#729ba0";
  }
  if (/^boot/.test(n13d[7])) {
    n13d[2] = 0.4;
    n13d[6] = "#78979b";
  }
}
var n13_setState = bsSetState;
bsSetState = function (b, state, dur) {
  n13_setState(b, state, dur);
  if (state === "stagger" && b.phase === 2 && GL.p) {
    var text =
      {
        1: "THE SEAMS SPLIT",
        2: "THE TETHER TIGHTENS",
        3: "THE GLASS AWAKENS",
        4: "THE FINAL PEAL",
        7: "THE VEIL TEARS",
        8: "TOMORROW WILL NOT YIELD",
      }[b.kind] || "THE FIGHT CHANGES";
    GL.p.phaseWarning13 = { text: text, until: SH.tick + 40 };
  }
};
var n13_finVisual = finaleVisual;
finaleVisual = function (b, pl) {
  n13_finVisual(b, pl);
  if (b.state === "stagger") {
    var defs = FIN_RIGS[b.kind];
    for (var i = 0; i < b.parts.length; i++) {
      var d = defs[i],
        q = HR13.phase((BR.t - b.t0) / 20, d[7]),
        v = brW(BR_LANE_X + d[2], b.y + d[1] + q.y, b.z + (d[0] + q.x) * b.face);
      api.setPosition(b.parts[i], v[0], v[1], v[2]);
      api.setEntityRotation(b.parts[i], 0, 0, -((d[8] || 0) + q.rot) * b.face);
    }
    b.positionKeys = {};
    b.rotationKeys = {};
  }
};
function n13_futureTick(p, pl) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    finaleLoad(p);
    return;
  }
  if (SH.tick < b.snareUntil13) {
    b.until++;
    b.t0++;
    finaleVisual(b, pl);
    return;
  }
  var now = BR.t,
    done = now >= b.until,
    dz = pl.z - b.z;
  b.face = dz >= 0 ? 1 : -1;
  if (b.state === "dead") {
    if (done) {
      bsClear(p);
      brVictory(p);
      return;
    }
  } else if (b.state === "stagger") {
    if (done) bsSetState(b, "stalk", 16);
  } else if (b.state === "intro") {
    b.y = Math.max(0, b.y - 0.35);
    if (done) {
      b.y = 0;
      bsSetState(b, "stalk", 20);
    }
  } else if (b.state === "stalk") {
    b.z += brClamp(dz - b.face * 5, -0.1, 0.1);
    if (done) {
      b.move13 = b.count++ % 3;
      b.from13 = b.z;
      b.to13 = brClamp(pl.z + b.face * 2, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
      bsSetState(b, "futureWind", b.phase === 2 ? 16 : 22);
      extraHint(
        p,
        b.move13 === 0
          ? "SOVEREIGN LUNGE — JUMP"
          : b.move13 === 1
            ? "CROWN DESCENT — MOVE OFF THE MARK"
            : "ROYAL THREAD — JUMP THE CROSSING",
        25,
      );
    }
  } else if (b.state === "futureWind") {
    extraMark(
      b,
      0,
      b.move13 === 1 ? b.to13 : (b.from13 + b.to13) / 2,
      0.05,
      1,
      0.08,
      b.move13 === 1 ? 2.4 : Math.abs(b.to13 - b.from13) + 1,
      "#e7b082",
    );
    if (b.move13 === 1) b.y = Math.sin((Math.min(1, (now - b.t0) / 16) * Math.PI) / 2) * 3.6;
    if (done) {
      bsSetState(b, "futureStrike", b.move13 === 2 ? 32 : 10);
    }
  } else if (b.state === "futureStrike") {
    var u = brClamp((now - b.t0) / 10, 0, 1);
    if (b.move13 < 2) {
      b.z = b.from13 + (b.to13 - b.from13) * brEase(u);
      if (b.move13 === 1) b.y = 3.6 * (1 - u);
      if (Math.abs(pl.z - b.z) < 1.15 && Math.abs(pl.y - b.y) < 1.45)
        bsHitPlayer(p, pl, "sovereign strike");
    } else {
      var t = (now - b.t0) / 32;
      for (var k = 0; k < 2; k++) {
        var x = k ? BR_ZMAX - t * (BR_ZMAX - BR_ZMIN) : BR_ZMIN + t * (BR_ZMAX - BR_ZMIN);
        extraMark(b, k + 1, x, 0.7, 0.2, 0.65, 0.4, "#d1bce8");
        if (Math.abs(pl.z - x) < 0.6 && pl.y < 1.1) bsHitPlayer(p, pl, "royal thread");
      }
    }
    if (done) {
      b.y = 0;
      bsHideAll(b);
      if (b.phase === 2 && b.move13 === 0 && !b.return13) {
        b.return13 = true;
        b.from13 = b.z;
        b.to13 = brClamp(pl.z - b.face * 2, BR_ZMIN + 0.6, BR_ZMAX - 0.6);
        bsSetState(b, "futureWind", 14);
        extraHint(p, "SOVEREIGN RETURN — WAIT FOR THE SECOND LUNGE", 22);
      } else {
        b.return13 = false;
        bsSetState(b, "recover", b.phase === 2 ? 14 : 21);
      }
    }
  } else if (b.state === "recover" && done) bsSetState(b, "stalk", b.phase === 2 ? 12 : 20);
  b.z = brClamp(b.z, BR_ZMIN + 0.4, BR_ZMAX - 0.4);
  finaleVisual(b, pl);
}

var n13_rest = glRest;
glRest = function (p) {
  if (!p || p.dead) return;
  var o = !p.menu && fNearby(p);
  if (o && o.type === "zipboss13") {
    glCancel(p, "zipline");
    p.mode = "zip";
    p.zip = {
      a: o.x,
      ay: o.y,
      b: o.x + 3,
      by: o.y + 9,
      t: 0,
      duration: 1.8,
      to13: "bellbeast_optional",
    };
    p.keys = {};
    fNote("ASCENDING · Space releases before the upper doorway");
    return;
  }
  n13_rest(p);
  if (p.menu) {
    p.menu.title = p.menu.title.replace(/BED/g, "CHECKPOINT");
    for (var i = 0; i < p.menu.options.length; i++)
      p.menu.options[i].text = p.menu.options[i].text.replace(/Thread Storm/g, "Silk Snare");
  }
  if (o && o.type === "rest" && p.menu) {
    p.hp = n13_maxHP(p);
    p.menu.pages = [
      "Masks restored. This checkpoint is your return point. The world remains live. Skills cost two Silk; Charge costs four.",
    ];
    p.menu.page = 0;
    p.menu.reveal = true;
    glHud(p);
  }
};

var n13_heroTransform = brHeroTransform;
brHeroTransform = function (p, d, v) {
  var q = n13_heroTransform(p, d, v);
  if (p.charge !== null) {
    var u = Math.min(1, (SH.tick - p.charge) / 40);
    if (d.name === "needle" || d.name === "needleFar") {
      q.offset[1] = 1.12 + u * 0.14;
      q.offset[2] = (0.35 - u * 0.55) * p.face;
      q.rx += (-0.4 - u * 0.35) * p.face;
    }
    if (d.name === "arm" || d.name === "armFar") {
      q.offset[1] = 1.13;
      q.offset[2] = -0.15 * p.face;
    }
    if (d.name === "cloak" || d.name === "hem") q.offset[1] -= 0.08;
  }
  if (p.celebrateUntil13 > SH.tick) {
    if (d.name === "arm" || d.name === "armFar") {
      q.offset[1] = 1.85;
      q.rx += 0.6 * p.face;
    }
    if (d.name === "needle" || d.name === "needleFar") {
      q.offset[1] = 2.1;
      q.rx += 1.2 * p.face;
    }
  }
  if (p.mode === "zip") {
    if (d.name === "arm" || d.name === "armFar") q.offset[1] = 1.9;
    if (d.name === "needle" || d.name === "needleFar") q.rx += 0.5 * p.face;
    if (d.name === "legA" || d.name === "legB") q.rx -= 0.3 * p.face;
  }
  return q;
};
function brVictory(p) {
  var r = F_ROOMS[FN.room],
    k = r.boss;
  if (!k) return;
  p.run.defeated[k] = true;
  p.boss = null;
  p.bossIntro04 = null;
  p.mode = "roam";
  p.hp = n13_maxHP(p);
  p.silk = Math.max(5, p.silk);
  p.abilities = false; // SKILLS REMOVED (39)
  p.callout = null;
  p.big = null;
  if (k === 4 && !p.run.bellReward13) {
    p.run.bellReward13 = true;
    p.hp = 120;
    p.silk = 11;
    fMenu(
      "THE UNRUNG BELL",
      "The bell falls silent. Maximum masks increased to six; maximum Silk increased to eleven. This reward is granted once for this campaign.",
    );
  } else if (k === 1) {
    p.skill = null;
    fMenu(
      "SKILLS UNBOUND",
      "At a checkpoint, equip Silkspear or Silk Snare. Both cost two Silk and recover in ten seconds. Silkspear strikes along the lane. Silk Snare visibly binds an enemy for two seconds; vulnerable bosses briefly stagger.",
    );
  } else if (k === 3) {
    p.run.needleReforged13 = true;
    fMenu(
      "THE NEEDLE REFORGED",
      "Your Needle keeps its familiar damage. X now gathers a guarded charge: stand still and hold for two seconds, then release for two Needle hits. Starting costs four Silk and begins a twenty-second cooldown. Moving, jumping or releasing early cancels with no refund.",
    );
    for (var i = 0; i < (p.hero || []).length; i++) {
      var q = p.hero[i];
      if (q.def.name.indexOf("needle") === 0) {
        q.def = { name: q.def.name, size: q.def.size.slice(), color: "#c1e4df" };
        q.forge13 = true;
        n11_updateMesh(
          q.id,
          "Box",
          brMeshOpts(q.def.size[2], q.def.size[1], q.def.size[0], brColor(q.def.color), 0.5),
        );
      }
    }
  } else if (k === 7)
    fMenu(
      "THE VEIL IS CUT",
      "Veilmother guarded the throne, not the kingdom. Beyond her waits the future that learned to call its chains protection.",
    );
  else if (k === 8) {
    p.run.finished = true;
    p.run.finishTicks13 = p.run.activeTicks;
    p.run.finished13 = true;
    fMenu(
      "TOMORROW IS UNBOUND",
      "You have broken the throne without taking its place. The survivors are waiting on the Open Road.",
    );
  } else fNote("The way opens.");
  if (p.menu) p.menu.keep13 = true;
  glHud(p);
  s03Buttons(p);
}

function glHud(p) {
  if (!p) return;
  // 44: p.hudHurtUntil has been written on every hit since the beginning and never read —
  // the reader lived in the glHud that was shadowed by this one. Masks flash on damage.
  var hurt = p.hudHurtUntil > SH.tick,
    top = [s03Text("MASKS  ", hurt ? "#d9909a" : "#b8ac95")],
    count = n13_maxHP(p) / 20;
  for (var i = 0; i < count; i++)
    top.push({
      icon: "fa-solid fa-skull",
      style: { color: hurt ? "#ff8f8f" : "#f1ecda", fontSize: "1.05em", opacity: i < Math.ceil(p.hp / 20) ? 1 : 0.23 },
    });
  // 43: silk stays. glAttack() still awards +1 per landed hit; the sinks (bind, the
  // silk skill) are the ability-gated parts, so the bar reads a resource you are banking.
  top.push(
    s03Text("   SILK  ", "#b8ac95"),
    s03Text(fBars(p.silk, n13_maxSilk(p), n13_maxSilk(p), "▰", "▱"), "#ebdec2"),
  );
  if (p.boss) {
    // 48: the percentage, drawn as a percentage bar. Same fBars() the silk readout uses, so
    // the two bars stay the same shape; 20 cells means every cell is exactly 5%.
    var pct = p.boss.max > 0 ? Math.max(0, Math.ceil((100 * p.boss.hp) / p.boss.max)) : 0,
      hue = pct > 50 ? "#d8d0bd" : pct > 20 ? "#e7cc99" : "#e2807f";
    top.push(
      s03Text("\n" + p.boss.name.toUpperCase() + "  ", "#e7cc99"),
      s03Text(fBars(pct, 100, 20, "\u25b0", "\u25b1"), hue),
      s03Text("  " + pct + "%", hue),
    );
  }
  glOption(p, "middleTextTop", top, false);
  if (p.map) {
    fMapHud(p);
    return;
  }
  var r = F_ROOMS[FN.room],
    alive = (p.targets || []).filter(function (m) {
      return m.hp6 > 0;
    }).length,
    skill = p.skill === "spear" ? "SILKSPEAR" : p.skill ? "SILK SNARE" : "CHOOSE AT CHECKPOINT",
    cd = Math.max(0, Math.ceil((p.silkReady - SH.tick) / 20)),
    text =
      "◇  " +
      r.name +
      "\n────────────────\n" +
      (p.boss ? "◆  BOSS SEAL" : alive ? "◆  " + alive + " ENEMIES · SEALED" : "◇  PASSAGE OPEN") +
      "\n\n✦  SKILL\n";
  text += p.run.defeated[1]
    ? skill + "\n2 SILK  ·  " + (cd ? cd + "s" : "READY")
    : "Earned after Seamer";
  if (p.run.defeated[3])
    text +=
      "\n\n◇  REFORGED CHARGE\n4 SILK · " +
      (p.charge !== null
        ? SH.tick - p.charge >= 40
          ? "RELEASE X"
          : "GATHERING THREAD"
        : SH.tick < p.chargeReady
          ? Math.ceil((p.chargeReady - SH.tick) / 20) + "s"
          : "READY");
  text +=
    "\n\nW / S · Aim Needle\nQ · Live map\nRUN " +
    Math.floor((p.run.finishTicks13 || p.run.activeTicks || 0) / 1200) +
    ":" +
    ("0" + Math.floor(((p.run.finishTicks13 || p.run.activeTicks || 0) / 20) % 60)).slice(-2);
  glOption(p, "RightInfoText", [s03Text(text, "#dce0d2", "0.72em")], false);
  if (p.phaseWarning13 && SH.tick < p.phaseWarning13.until)
    glOption(p, "middleTextUpper", [s03Text(p.phaseWarning13.text + "\n", "#e9ad91", "1em")], false);
  else glOption(p, "middleTextUpper", [], false);
  if (p.menu) {
    var m = p.menu;
    s03Dialogue(
      p,
      m.title,
      (m.pages ? m.pages[m.page] : m.text) +
        (m.options.length > 1
          ? "\n" +
            m.options
              .map(function (o, i) {
                return (i === m.selected ? "› " : "  ") + o.text;
              })
              .join("\n")
          : ""),
      "soft",
      m.reveal !== false,
    );
    m.reveal = false;
    glOption(p, "middleTextLower", [s03Text("E · Continue     Q · Close", "#cfdbc9", "0.7em")], false);
  } else {
    s03Dialogue(p, null, null);
    var o = fNearby(p),
      line = p.bind
        ? "BIND · STAY STILL"
        : o
          ? "E · " +
            (o.type === "rest"
              ? "Set checkpoint"
              : o.type === "zipboss13"
                ? "Ascend to the Unrung Bell"
                : fInteractionName(o))
          : p.noticeUntil > SH.tick
            ? String(p.notice).slice(0, 125)
            : "";
    glOption(p, "middleTextLower", [s03Text(line, "#dce0d0", "0.75em")], false);
  }
}
var n13_mapCoord = fMapCoord;
fMapCoord = function (i) {
  return F_ROOMS[i].id === "bellbeast_optional" ? [3.6, -0.1] : n13_mapCoord(i);
};
var n13_mapLinks = fMapLinks;
fMapLinks = function (p) {
  var out = n13_mapLinks(p);
  out.push([fIndex("shaft"), fIndex("bellbeast_optional")]);
  return out;
};
var n13_mapBox = fMapBox;
fMapBox = function (p, at, size, col, texture, uv, fixed) {
  var q = n13_mapBox(p, at, size, col, texture, uv, fixed);
  if (texture && uv) {
    var index = Math.round(uv[0] * 4) + Math.round((1 - uv[3]) * 4) * 4;
    if (index === 31) q.nativeOpts.texture = "Black Ceramic [R]";
  }
  if (fixed) {
    q.nativeOpts.texture = "Black Wool";
    q.nativeOpts.diffuseColor = [255, 255, 255];
    q.nativeOpts.faceUV = [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ];
  }
  return q;
};
var n13_tick = glTickPlayer;
glTickPlayer = function (p) {
  n13_lockDepth(p, true);
  var z = p.zip,
    route = z && z.to13;
  n13_tick(p);
  if (GL.p !== p) return;
  if (route && !p.zip && !FN.job && !p.dead && p.zipArrived15) {
    fRequest(fIndex(route), 4, false);
    return;
  }
  if (p.dead || FN.job) return;
  n13_lockDepth(p, false);
  n13_effectTick(p);
  for (var i = 0; i < (p.portals13 || []).length; i++) {
    var q = p.portals13[i],
      near = Math.abs(glAt(p)[0] - q.x) < 3.2;
    var previous = q.open;
    q.open += (near ? 1 : -1) * 0.09;
    q.open = brClamp(q.open, 0, 1);
    if (previous === q.open) continue;
    for (var j = 0; j < 2; j++) {
      var side = j ? 1 : -1,
        id = q.ids[4 + j],
        angle = side * q.open * 1.25,
        x = q.x + side * 1.32 - side * 0.63 * Math.cos(angle),
        a = shPoint([x, q.y + 1.99, -0.82 + Math.sin(angle) * 0.63]);
      api.setPosition(id, a[0], a[1], a[2]);
      api.setEntityRotation(id, 0, -angle, 0);
    }
  }
  if (p.celebrateUntil13 > SH.tick && SH.tick % 8 === 0) {
    var x = 24 + (SH.tick % 5) * 3;
    glParticles([x, 4 + (SH.tick % 3), 0.6], [0.95, 0.78, 0.4, 1], 12);
  }
};
var n13_seamerPose = bsPose;
bsPose = function (b) {
  var q = n13_seamerPose(b);
  if (b.state === "stagger") {
    var u = brClamp((BR.t - b.t0) / 40, 0, 1);
    q.claw = "raised";
    q.blade = "raised";
    q.spread = Math.sin(u * Math.PI) * 0.45;
    q.crouch = -0.14 * Math.sin(u * Math.PI);
    q.lean = Math.sin(BR.t * 1.3) * 0.025;
  }
  return q;
};
var n13_bellPlan = finaleStart;
finaleStart = function (p, pl, move) {
  n13_bellPlan(p, pl, move);
  var b = p.boss;
  if (b && b.kind === 4) {
    var now = BR.t;
    b.until = now + Math.max(14, Math.ceil((b.until - now) * 0.85));
    for (var i = 0; i < (b.hazards || []).length; i++) {
      var h = b.hazards[i];
      if (typeof h.fire === "number" && h.fire > now) {
        var shift = Math.max(12, Math.ceil((h.fire - now) * 0.85)) - (h.fire - now);
        h.fire += shift;
        if (typeof h.end === "number") h.end += shift;
      }
    }
  }
};
var n13_interactionName = fInteractionName;
fInteractionName = function (o) {
  if (o && (o.type === "branch" || o.type === "shortcut") && o.to)
    return "Enter " + F_ROOMS[fIndex(o.to)].name;
  if (o && o.type === "zipboss13") return "Ascend to the Unrung Bell";
  return n13_interactionName(o);
};
var n13_unscaledMapCoord = fMapCoord;
fMapCoord = function (i) {
  var a = F_ROOMS[i].id === "bellbeast_optional" ? [7.2, -0.1] : n13_unscaledMapCoord(i);
  return [a[0] * 0.5 - 1.5, a[1] * 0.48 + 0.25];
};
var n13_overviewBox = fMapBox;
fMapBox = function (p, a, s, c, t, uv, fixed) {
  s = s.slice();
  if (t && !fixed) {
    s[0] = 0.78;
    s[1] = 0.5;
  } else if (!t && !fixed && s[0] === 1.55) {
    s[0] = 0.9;
    s[1] = 0.62;
  }
  return n13_overviewBox(p, a, s, c, t, uv, fixed);
};
function n13_mapTexture(i) {
  var n = i > 15 ? i - 1 : i;
  return n === 30
    ? "Black Ceramic [R]"
    : n < 15
      ? S03_CLAY[n] + " Ceramic [R]"
      : S03_CLAY[n - 15] + " Concrete";
}
fMapSelection = function (p) {
  var m = p.map;
  if (!m || m.fallback) return;
  var a = fMapCoord(m.selected);
  m.center = [0, 0];
  if (!m.cursorItem)
    m.cursorItem = fMapBox(p, [a[0], a[1], 0.125], [0.9, 0.62, 0.035], [206, 184, 126]);
  else m.cursorItem.at = [a[0], a[1], 0.125];
  if (!m.detailCard13) {
    m.detailCard13 = n13_mapBox(
      p,
      [4.15, 0.4, 0.18],
      [2.65, 1.66, 0.035],
      [255, 255, 255],
      null,
      null,
      true,
    );
    m.detailCard13.nativeOpts.texture = n13_mapTexture(m.selected);
    m.detailCard13.nativeOpts.faceUV = [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ];
  } else if (m.detailCard13.nativeOpts.texture !== n13_mapTexture(m.selected)) {
    m.detailCard13.nativeOpts.texture = n13_mapTexture(m.selected);
    if (m.detailCard13.id !== null) n11_updateMesh(m.detailCard13.id, "Box", m.detailCard13.nativeOpts);
  }
  fMapLayout(p);
};
var n13_overviewOpen = fMapOpen;
fMapOpen = function (p) {
  n13_overviewOpen(p);
  if (!p || !p.map || p.map.fallback) return;
  var a = fMapCoord(FN.room);
  fMapBox(p, [a[0], a[1] + 0.33, 0.19], [0.12, 0.12, 0.04], [123, 233, 205]);
  var known = fMapKnown(p);
  for (var i = 0; i < known.length; i++) {
    var r = F_ROOMS[known[i]];
    if (r.rest !== undefined) {
      var c = fMapCoord(known[i]);
      fMapBox(p, [c[0] - 0.3, c[1] - 0.19, 0.19], [0.1, 0.1, 0.04], [229, 190, 113]);
    }
  }
};
var n13_forgeHero = fHeroTick;
fHeroTick = function (p) {
  n13_forgeHero(p);
  if (!p || !p.run.needleReforged13) return;
  for (var i = 0; i < (p.hero || []).length; i++) {
    var q = p.hero[i];
    if (q.def.name.indexOf("needle") === 0 && !q.forge13) {
      q.def = { name: q.def.name, size: q.def.size.slice(), color: "#c1e4df" };
      q.forge13 = true;
      n11_updateMesh(
        q.id,
        "Box",
        brMeshOpts(
          q.def.size[2],
          q.vertical ? 1.12 : q.def.size[1],
          q.vertical ? 0.1 : q.def.size[0],
          brColor(q.def.color),
          0.4,
        ),
      );
    }
  }
};
var n13_fall = F_ROOMS[fIndex("fall")];
n13_fall.rest = 58;
n13_fall.objects.push({ type: "rest", x: 58, y: 0, label: "Set checkpoint" });
var N13_LESSONS = [
  ["move", "A / D · Walk away from the cage"],
  ["jump", "SPACE · Jump across the broken ground"],
  ["attack", "J · Strike with your Needle"],
  ["dash", "K · Dash through clear space"],
  ["upNeedle13", "Hold W + J · Strike the raised practice beetle"],
  ["downNeedle13", "Jump above the practice beetle · Hold S + J to pogo"],
  ["bind13", "Stand still · Press L to Bind for five Silk"],
  ["map13", "Q · Open and close the live map"],
  ["checkpoint13", "E · Activate the checkpoint beside the exit"],
];
function n13_lesson(p) {
  if (!p || !p.run || !F_ROOMS[FN.room] || F_ROOMS[FN.room].id !== "fall") return null;
  var t = f04Tutorial(p);
  if (t.done) return null;
  for (var i = 0; i < N13_LESSONS.length; i++) if (!t[N13_LESSONS[i][0]]) return N13_LESSONS[i];
  return null;
}
f04Lesson = function (p) {
  var l = n13_lesson(p);
  return l ? l[1] : "The road is yours. Cross the doorway.";
};
var n13_attack = glAttack;
glAttack = function (p) {
  var old = p && p.attackReady,
    pogo = p && p.pogoUsed;
  n13_attack(p);
  if (p && p.attackReady !== old) {
    var t = f04Tutorial(p);
    if (p.keys.gl_up && p.hitNotice === "HIT") t.upNeedle13 = true;
    if (p.keys.gl_down && p.pogoUsed && !pogo) t.downNeedle13 = true;
  }
};
function glBind(p) {
  if (!glCan(p) || p.bind || p.charge !== null || p.silk < 5) return;
  var l = n13_lesson(p);
  if (p.hp >= n13_maxHP(p) && (!l || l[0] !== "bind13")) return;
  var a = glAt(p);
  if (!glStationary(p, a)) return;
  p.bind = { end: SH.tick + 28, x: a[0], y: a[1] };
  p.vx = 0;
}
var n13_lessonMapOpen = fMapOpen,
  n13_lessonMapClose = fMapClose;
fMapOpen = function (p) {
  n13_lessonMapOpen(p);
  if (p && p.map) p.mapOpened13 = true;
};
fMapClose = function (p) {
  var was = p && p.map;
  n13_lessonMapClose(p);
  if (was && p.mapOpened13) f04Tutorial(p).map13 = true;
};
var n13_lessonRest = glRest;
glRest = function (p) {
  var o = p && !p.menu && fNearby(p);
  if (o && (o.type === "branch" || o.type === "shortcut")) {
    for (var i = 0; i < (p.portals13 || []).length; i++)
      if (p.portals13[i].object === o && p.portals13[i].open < 0.95) {
        fNote("The doorway is opening.");
        return;
      }
  }
  n13_lessonRest(p);
  if (
    p &&
    o &&
    o.type === "rest" &&
    p.run.checkpoint &&
    p.run.checkpoint.room === F_ROOMS[FN.room].id &&
    p.run.checkpoint.activated &&
    Math.abs(p.run.checkpoint.x - o.x) < 0.1 &&
    p.menu
  )
    f04Tutorial(p).checkpoint13 = true;
};
var n13_lessonMenuPick = fMenuPick;
fMenuPick = function (p) {
  var old = p && p.skill;
  n13_lessonMenuPick(p);
  if (p && p.skill && p.skill !== old) {
    p.run.lessons13 = p.run.lessons13 || {};
    var key = p.skill === "spear" ? "spear" : "snare";
    if (!p.run.lessons13[key]) {
      p.run.lessonQueue13 = [key];
      p.run.lessonOldSkill13 = p.skill;
      p.silk = Math.max(2, p.silk);
      fMenu(
        key === "spear" ? "PRACTICE · SILKSPEAR" : "PRACTICE · SILK SNARE",
        key === "spear"
          ? "Face a target and press Z. The spear costs two Silk and reaches along the lane. It recovers in ten seconds."
          : "Face a nearby target and press Z. Watch the woven restraint: ordinary enemies stop for two seconds. Vulnerable bosses stagger briefly; phase changes cannot be snared.",
      );
    }
  }
};
var n13_tutorialHud = glHud;
glHud = function (p) {
  n13_tutorialHud(p);
  if (!p || p.menu || p.map || (p.phaseWarning13 && SH.tick < p.phaseWarning13.until)) return;
  var l = n13_lesson(p);
  if (l) glOption(p, "middleTextUpper", [s03Text("THE WITNESS · " + l[1], "#dfcc9b", "0.85em")], false);
};
function n13_practice(p, l) {
  var t = f04Tutorial(p),
    need = l && (l[0] === "upNeedle13" || l[0] === "downNeedle13");
  var m = p.practice13;
  if (m && (!need || m.hp6 <= 0 || m.lesson13 !== l[0])) {
    for (var i = 0; i < m.parts.length; i++) brDelete(m.parts[i]);
    var k = p.targets.indexOf(m);
    if (k >= 0) p.targets.splice(k, 1);
    p.practice13 = null;
    m = null;
  }
  if (need && !m) {
    var a = glAt(p),
      x = brClamp(a[0] + 2, 3, F_ROOMS[FN.room].w - 4),
      y = fFloor(x);
    if (y < -5) {
      var safe14 = n14_safePractice(p);
      if (!safe14) return;
      x = safe14[0];
      y = safe14[1];
    }
    m = {
      id: "practice13",
      kind: "crawler",
      x: x,
      y: y + (l[0] === "upNeedle13" ? 2.7 : 0),
      baseY: y,
      hp6: 12,
      max6: 12,
      state: "idle",
      until: 0,
      face: -1,
      parts: [],
      practice13: true,
      lesson13: l[0],
    };
    p.practice13 = m;
    p.targets.push(m);
    glTargetDraw(m);
  }
  if (l && l[0] === "bind13" && !t.bindSupply13) {
    t.bindSupply13 = true;
    p.silk = Math.max(5, p.silk);
  }
  if (p.bind) {
    t.bindStarted13 = true;
    t.bindSilk13 = p.silk;
  } else if (t.bindStarted13 && p.silk < t.bindSilk13) {
    t.bind13 = true;
    t.bindStarted13 = false;
  }
}
function n13_customMob(p, m) {
  var a = glAt(p),
    now = SH.tick;
  if (m.kind === "crawler") {
    if (!m.move13) {
      m.move13 = "wait";
      m.until13 = now + 24;
    }
    if (m.move13 === "wait" && now >= m.until13 && Math.abs(a[0] - m.x) < 8) {
      m.move13 = "wind";
      m.until13 = now + 18;
      m.face = a[0] >= m.x ? 1 : -1;
      s03Tell(p, m, true, false);
    } else if (m.move13 === "wind" && now >= m.until13) {
      m.move13 = "hop";
      m.start13 = now;
      m.from13 = m.x;
      m.to13 = brClamp(a[0], 1, F_ROOMS[FN.room].w - 1);
      if (fFloor(m.to13) < -5) m.to13 = m.from13;
      m.until13 = now + 20;
      s03Tell(p, m, false, false);
    } else if (m.move13 === "hop") {
      var u = brClamp((now - m.start13) / 20, 0, 1);
      m.x = m.from13 + (m.to13 - m.from13) * u;
      m.y = m.baseY + Math.sin(u * Math.PI) * 1.7;
      if (u > 0.15 && u < 0.9 && Math.abs(a[0] - m.x) < 1 && Math.abs(a[1] - m.y) < 1.4)
        glHurt(p, 20, true, false, m.x, "leaping beetle");
      if (now >= m.until13) {
        m.y = m.baseY = fFloor(m.x);
        m.move13 = "wait";
        m.until13 = now + 32;
      }
    }
  } else if (m.kind === "flyer") {
    if (!m.move13) {
      m.move13 = "hover";
      m.until13 = now + 30;
    }
    if (m.move13 === "hover") {
      m.y = m.baseY + 2.5 + Math.sin(now * 0.1) * 0.25;
      m.x += brClamp(a[0] - m.x, -0.045, 0.045);
      if (now >= m.until13 && Math.abs(a[0] - m.x) < 10) {
        m.move13 = "wind";
        m.until13 = now + 20;
        m.startY13 = m.y;
        m.targetX = a[0];
        s03Tell(p, m, true, false);
      }
    } else if (m.move13 === "wind" && now >= m.until13) {
      m.move13 = "dive";
      m.start13 = now;
      m.until13 = now + 24;
      m.from13 = m.x;
      s03Tell(p, m, false, false);
    } else if (m.move13 === "dive") {
      var u = brClamp((now - m.start13) / 24, 0, 1);
      m.x = m.from13 + (m.targetX - m.from13) * Math.sin((u * Math.PI) / 2);
      m.y = m.startY13 - Math.sin(u * Math.PI) * 2.1;
      if (u > 0.15 && u < 0.8 && Math.abs(a[0] - m.x) < 0.9 && Math.abs(a[1] - m.y) < 1.25)
        glHurt(p, 20, true, false, m.x, "diving moth");
      if (now >= m.until13) {
        m.move13 = "hover";
        m.until13 = now + 38;
      }
    }
  }
  fEnemyVisual(m);
}
var n13_distinctEnemies = glEnemyTick;
glEnemyTick = function (p) {
  if (p.boss) return n13_distinctEnemies(p);
  var all = p.targets,
    pass = [];
  for (var i = 0; i < all.length; i++) {
    var m = all[i];
    if (m.hp6 <= 0) {
      pass.push(m);
      continue;
    }
    if (m.practice13) {
      fEnemyVisual(m);
      continue;
    }
    if ((m.kind === "crawler" || m.kind === "flyer") && SH.tick >= m.snareUntil13) n13_customMob(p, m);
    else pass.push(m);
  }
  p.targets = pass;
  try {
    n13_distinctEnemies(p);
  } finally {
    p.targets = all;
  }
};
var n13_finalTick = glTickPlayer;
glTickPlayer = function (p) {
  var hadBind = !!p.bind,
    silkBefore = p.silk;
  n13_finalTick(p);
  if (GL.p !== p || FN.job || p.dead || p.mode === "loading") return;
  var l = n13_lesson(p);
  n13_practice(p, l);
  if (hadBind && !p.bind && silkBefore - p.silk >= 5) f04Tutorial(p).bind13 = true;
};


var n13_victoryRecord = brVictory;
brVictory = function (p) {
  var last = F_ROOMS[FN.room].boss;
  n13_victoryRecord(p);
  if (last === 8) p.run.recordStored13 = n13_record(p);
};

var n13_survivorNearby = fNearby;
fNearby = function (p) {
  if (p && glCan(p) && p.run.finished13 && F_ROOMS[FN.room].id === "road") {
    var a = glAt(p),
      names = ["The Pilgrim", "The Bellkeeper", "Sera", "Iri"],
      lines = [
        "You came back without a crown. That is how I knew it was you. Thank you.",
        "For the first time, this bell marks a beginning, not a command. We will remember what you did.",
        "I saved a place in the weaving for every soul we lost. Now there is room for the living too.",
        "The names on the rainmark can rest. Tonight, let us speak the names of those who made it home.",
      ];
    for (var i = 0; i < 4; i++)
      if (
        p.survivors21 &&
        p.survivors21[i] &&
        p.survivors21[i].ready &&
        Math.abs(a[0] - (24 + i * 3)) < 1.35
      )
        return { type: "survivor13", x: 24 + i * 3, y: 0, name: names[i], line: lines[i] };
  }
  return n13_survivorNearby(p);
};
var n13_survivorRest = glRest;
glRest = function (p) {
  var o = p && !p.menu && fNearby(p);
  if (o && o.type === "survivor13") {
    fMenu(o.name, o.line);
    return;
  }
  n13_survivorRest(p);
};
var n13_survivorName = fInteractionName;
fInteractionName = function (o) {
  return o && o.type === "survivor13" ? "Speak to " + o.name : n13_survivorName(o);
};
var n13_skinTick = glTickPlayer;
glTickPlayer = function (p) {
  n13_skinTick(p);
  if (GL.p === p && !FN.job && !p.dead && p.mode !== "loading") n13_npcSkinTick(p);
};

var N13_SKILL_LESSONS = {
  spear: "Face the practice beetle · Z sends Silkspear along the lane · land one hit",
  snare: "Face the practice beetle · Z binds it · watch the full two-second restraint",
  charge: "Stand still · hold X for two seconds · release into the practice beetle",
};
var n13_practicalVictory = brVictory;
brVictory = function (p) {
  var k = F_ROOMS[FN.room].boss;
  n13_practicalVictory(p);
  p.run.lessons13 = p.run.lessons13 || {};
  if (k === 1 && (!p.run.lessons13.spear || !p.run.lessons13.snare)) {
    p.run.lessonOldSkill13 = p.skill;
    p.run.lessonQueue13 = ["spear", "snare"].filter(function (s) {
      return !p.run.lessons13[s];
    });
  }
  if (k === 3 && !p.run.lessons13.charge) {
    p.run.lessonOldSkill13 = p.skill;
    p.run.lessonQueue13 = ["charge"];
  }
};
function n13_skillDummyClear(p) {
  var m = p.skillDummy13;
  if (!m) return;
  m.hp6 = 0;
  glTargetDraw(m);
  var i = p.targets.indexOf(m);
  if (i >= 0) p.targets.splice(i, 1);
  p.skillDummy13 = null;
}
function n13_skillLessonTick(p) {
  var queue = p.run.lessonQueue13;
  if (!queue || !queue.length || p.menu || p.map || p.dead || p.boss || !glCan(p)) return;
  var goal = queue[0],
    m = p.skillDummy13;
  if (p.run.lessons13[goal] && (goal !== "snare" || !m || SH.tick >= m.snareUntil13)) {
    n13_skillDummyClear(p);
    queue.shift();
    p.skillLessonStarted13 = null;
    if (!queue.length) {
      p.skill = p.run.lessonOldSkill13;
      p.run.lessonOldSkill13 = null;
      fMenu(
        "PRACTICE COMPLETE",
        "You have used the skill successfully. Its normal cost and cooldown remain unchanged. Choose your equipped skill at a checkpoint.",
      );
      if (p.menu) p.menu.keep13 = true;
    } else {
      fMenu(
        "NEXT SKILL · SILK SNARE",
        N13_SKILL_LESSONS[queue[0]] +
          ". Both equipped skills cost two Silk and recover in ten seconds.",
      );
      if (p.menu) p.menu.keep13 = true;
    }
    return;
  }
  if (p.skillLessonStarted13 !== goal) {
    p.skillLessonStarted13 = goal;
    p.silk = Math.max(p.silk, goal === "charge" ? 4 : 2);
  }
  if (goal !== "charge") p.skill = goal === "snare" ? "storm" : "spear";
  if (m && m.hp6 <= 0) {
    n13_skillDummyClear(p);
    m = null;
  }
  if (!m) {
    var a = glAt(p),
      x = brClamp(a[0] + p.face * 2, 2, F_ROOMS[FN.room].w - 2),
      y = fFloor(x);
    if (y < -5) {
      var safe14 = n14_safePractice(p);
      if (!safe14) return;
      x = safe14[0];
      y = safe14[1];
    }
    m = {
      id: "skillPractice13_" + goal,
      kind: "guard",
      x: x,
      y: y,
      baseY: y,
      hp6: 18,
      max6: 18,
      state: "idle",
      until: 0,
      face: -p.face,
      parts: [],
      practice13: true,
    };
    p.targets.push(m);
    p.skillDummy13 = m;
    glTargetDraw(m);
  }
  glOption(
    p,
    "middleTextUpper",
    [s03Text("PRACTICE · " + N13_SKILL_LESSONS[goal], "#e4d3a5", "0.85em")],
    false,
  );
}
var n13_practicalTick = glTickPlayer;
glTickPlayer = function (p) {
  n13_practicalTick(p);
  if (GL.p === p && !FN.job && !p.dead) n13_skillLessonTick(p);
};

null;
SH_META.version = "hollowreach-game14-release-candidate";
var n14_press = onPlayerPressedButton,
  n14_release = onPlayerReleasedButton;
onPlayerPressedButton = function (id, b) {
  var p = GL.p;
  if (p && p.id === id && (b === "gl_up" || b === "gl_down"))
    p.aimLast14 = b === "gl_up" ? "up" : "down";
  return n14_press(id, b);
};
onPlayerReleasedButton = function (id, b) {
  return n14_release(id, b);
};
var n14_depth = n13_lockDepth;
n13_lockDepth = function (p, capture) {
  n14_depth(p, capture);
  if (!p || !capture || FN.job || p.mode === "loading" || p.mode === "introprep") return;
  var free = !p.dead && !p.menu && !p.map && (p.mode === "roam" || p.mode === "fight");
  if (!free) {
    p.keys.gl_up = p.keys.gl_down = false;
    p.aimHeld13 = {};
    p.nativeAim13 = null;
    return;
  }
  if (p.keys.gl_up && p.keys.gl_down) {
    if (p.aimLast14 === "down") p.keys.gl_up = false;
    else p.keys.gl_down = false;
  }
};
var n14_buttons = glButtons;
glButtons = function () {
  var b = n14_buttons();
  for (var i = 0; i < b.length; i++) if (b[i].id === "gl_down") b[i].icon = "arrow-down";
  return b;
};

function glChargeUp(p) {
  if (!p) return;
  if (!glCan(p) || p.menu || p.map) {
    glCancel(p, "inactive release");
    p.chargeHeld = false;
    p.chargeInvulnUntil13 = 0;
    return;
  }
  if (!p) return;
  var old = p.chargeReady;
  baseChargeUp(p);
  if (p.chargeReady > old) p.attackEnd = SH.tick + 7;
}

function glCancel(p, why) {
  if (p.bind) {
    p.bind = null;
    glEvent("Bind cancelled: " + why);
  }
  if (p.charge !== null) {
    p.charge = null;
    glEvent("Charge cancelled: " + why);
  }
  if (p && p.charge === null) p.chargeInvulnUntil13 = 0;
}
function n14_safePractice(p) {
  var a = glAt(p),
    w = F_ROOMS[FN.room].w;
  for (var d = 2; d <= 12; d++)
    for (var side = 0; side < 2; side++) {
      var x = brClamp(a[0] + (side ? -p.face : p.face) * d, 2, w - 2),
        y = fFloor(x);
      if (isFinite(y) && y >= -5) return [x, y];
    }
  for (var x = 2; x < w - 2; x++) {
    var y = fFloor(x);
    if (isFinite(y) && y >= -5) return [x, y];
  }
  return null;
}
function n14_rows() {
  try {
    var raw = api.getLobbyDbValue("hollowreach14_lobby_records");
    if (!raw) return [];
    raw = String(raw);
    if (raw.length > 65536) return [];
    var rows = JSON.parse(raw);
    if (!Array.isArray(rows)) return [];
    return rows
      .filter(function (r) {
        return (
          r &&
          typeof r.player === "string" &&
          r.player.length > 0 &&
          r.player.length <= 128 &&
          typeof r.ticks === "number" &&
          isFinite(r.ticks) &&
          r.ticks > 0 &&
          Math.floor(r.ticks) === r.ticks &&
          typeof r.deaths === "number" &&
          isFinite(r.deaths) &&
          r.deaths >= 0 &&
          Math.floor(r.deaths) === r.deaths &&
          r.version === 14
        );
      })
      .sort(function (a, b) {
        return a.ticks - b.ticks;
      })
      .slice(0, 30);
  } catch (e) {
    return [];
  }
}
function n13_record(p) {
  var r = p && p.run;
  if (
    !r ||
    r.recordWritten14 ||
    !r.finished13 ||
    r.invalidRecord13 ||
    ![1, 2, 3, 7, 8].every(function (k) {
      return r.defeated[k];
    }) ||
    typeof r.finishTicks13 !== "number" ||
    !isFinite(r.finishTicks13) ||
    r.finishTicks13 <= 0 ||
    Math.floor(r.finishTicks13) !== r.finishTicks13 ||
    typeof api.getLobbyDbValue !== "function" ||
    typeof api.setLobbyDbValue !== "function"
  )
    return false;
  try {
    var id = api.getPlayerDbId(p.id);
    if (typeof id !== "string" || !id.length || id.length > 128) return false;
    var rows = n14_rows(),
      deaths = r.deaths13 || 0;
    if (typeof deaths !== "number" || !isFinite(deaths) || deaths < 0 || Math.floor(deaths) !== deaths)
      return false;
    rows.push({ player: id, ticks: r.finishTicks13, deaths: deaths, version: 14 });
    rows.sort(function (a, b) {
      return a.ticks - b.ticks;
    });
    if (api.setLobbyDbValue("hollowreach14_lobby_records", JSON.stringify(rows.slice(0, 30))) === false)
      return false;
    r.recordWritten14 = true;
    return true;
  } catch (e) {
    glWarn("Lobby record unavailable: " + e);
    return false;
  }
}

null;
SH_META.version = "hollowreach-game14.1-chunk-staging-candidate";
function h15_stageRead(job, x, y, z) {
  if (!job || !FN.owner || !shOwner(FN.owner)) return;
  var slot = job.phase === "plan" ? 0 : job.slot,
    rid = job.phase === "plan" ? 0 : job.rid;
  if (slot === undefined || rid === undefined) return;
  var b = fBase(slot),
    bounds = fBounds(slot, rid),
    front = bounds[1][2] + 3,
    back = bounds[0][2] - 3,
    bayZ = Math.abs(z - front) <= Math.abs(z - back) ? front : back,
    key = [x, y, z].join(",");
  if (job.warm15 && FN.t - job.warm15.t < 20) return;
  if (!FN.save && !GL.p) fSave(FN.owner);
  fLoadOption("speedMultiplier", 0);
  fLoadOption("gravityMultiplier", 0);
  fLoadOption("jumpAmount", 0);
  fLoadOption("invincible", true);
  api.setPosition(FN.owner, x + 0.5, y + 2, bayZ);
  api.setVelocity(FN.owner, 0, 0, 0);
  job.warm15 = { cell: key, t: FN.t, at: [x + 0.5, y + 2, bayZ] };
  FN.chunk15 = {
    cell: key,
    phase: job.phase,
    attempts: ((FN.chunk15 && FN.chunk15.attempts) || 0) + 1,
  };
}

function fRead(x, y, z) {
  try {
    if (!api.isBlockInLoadedChunk(x, y, z)) throw Error("CHUNK_WAIT " + [x, y, z].join(","));
    var n = api.getBlock(x, y, z);
    if (typeof n !== "string") throw Error("Unknown terrain read");
    return n;
  } catch (e) {
    if (String(e).indexOf("CHUNK_WAIT") >= 0 && FN.job && !FN.stopped) h15_stageRead(FN.job, x, y, z);
    throw e;
  }
}
var h15_plan = fPlan;
fPlan = function (id, args) {
  h15_plan(id, args);
  FN.waitSince = 0;
  FN.waiting = false;
  FN.chunk15 = null;
  try {
    fStage(0, 0);
    shMsg(
      id,
      "Read-only scan temporarily stages you beside the proposed room to warm native chunks. Position/settings restore when the scan finishes or you cancel. No terrain writes before build confirmation.",
    );
  } catch (e) {
    FN.stopped = true;
    fRestoreStage();
    throw e;
  }
};
fResume = function () {
  var j = FN.job;
  FN.waitSince = 0;
  FN.waiting = false;
  FN.stopped = false;
  if (j) {
    j.warm15 = null;
    var slot = j.phase === "plan" ? 0 : j.slot,
      rid = j.phase === "plan" ? 0 : j.rid;
    if (slot !== undefined && rid !== undefined) fStage(slot, rid);
  }
  if (GL.p && GL.p.menu) GL.p.menu = null;
};
var h15_status = fStatus;
fStatus = function (id) {
  h15_status(id);
  if (FN.chunk15)
    shMsg(
      id,
      "Chunk warm-up: " +
        FN.chunk15.phase +
        " · last blocked cell " +
        FN.chunk15.cell +
        " · " +
        FN.chunk15.attempts +
        " staging request(s). No unloaded-cell bypass.",
    );
};
var h15_hud = fLoadingHud;
fLoadingHud = function () {
  var j = FN.job;
  if (!j || j.phase !== "plan") return h15_hud();
  if (!FN.save) return;
  fLoadOption("middleTextTop", "H O L L O W R E A C H");
  fLoadOption(
    "middleTextUpper",
    "READ-ONLY SITE SCAN\n" +
      Math.floor((FN.progress || 0) * 100) +
      "%\n" +
      (FN.stopped ? "PAUSED" : FN.waiting ? "Warming native chunks" : "Checking empty space"),
  );
  fLoadOption(
    "middleTextLower",
    "No terrain writes. Position/settings restore on completion or /game cancel.",
  );
  fLoadOption(
    "RightInfoText",
    "FIRST ROOM\n" +
      (FN.chunk15 ? "Waiting at " + FN.chunk15.cell : "Scanning proposed footprint") +
      "\n/game status\n/game cancel",
  );
};
null;
SH_META.version = "hollowreach15-campaign-review";
var N15 = { practice: null, selecting: false };
var N15_CHAPTERS = { 1: "THE BROKEN BELL", 2: "THE BORROWED CROWN" };
function n15_time(t) {
  t = Math.max(0, Math.floor(t || 0));
  return Math.floor(t / 1200) + ":" + ("0" + (Math.floor(t / 20) % 60)).slice(-2);
}
function n15_milestones(p) {
  return [1, 2, 3, 7, 8].filter(function (k) {
    return !!p.run.defeated[k];
  }).length;
}
function n15_chapter(r) {
  return "CHAPTER " + (r.chapter === 2 ? "II" : "I") + " — " + N15_CHAPTERS[r.chapter || 1];
}
function n15_objective(p) {
  var r = F_ROOMS[FN.room];
  if (p.run.finished13) return "Campaign complete · meet the survivors";
  if (p.mode === "zip") return "Ride to the landing · Space releases safely";
  if (r.id === "shaft" || r.id === "weaver") return "Cross the silk line · optional doors return here";
  if (r.secret || r.id === "bellbeast_optional") return "Explore the branch · return to your entry";
  if (r.boss && !p.run.defeated[r.boss])
    return (
      "Defeat " +
      ({ 1: "the Seamer", 2: "the Widow", 3: "the Glasswright", 7: "Veilmother", 8: "Veyra" }[r.boss] ||
        "the guardian")
    );
  return [
    "Reach the Seamer · first of five main bosses",
    "Follow the freed thread to the Widow",
    "Find the Glasswright and reforge the Needle",
    "Reach Veilmother beyond the bellworks",
    "Confront Veyra · final main boss",
  ][Math.min(4, n15_milestones(p))];
}
n13_lockDepth = function (p) {
  if (!p || FN.job || p.mode === "loading" || p.mode === "introprep") return;
  p.keys.gl_up = false;
  p.keys.gl_down = false;
  p.aimHeld13 = {};
  p.nativeAim13 = null;
  var a = api.getPosition(p.id),
    v = api.getVelocity(p.id),
    z = SH.origin[2] + 0.5;
  if (Math.abs(a[2] - z) > 0.001) api.setPosition(p.id, a[0], a[1], z);
  if (Math.abs(v[2]) > 0.001) api.setVelocity(p.id, v[0], v[1], 0);
};
var n15_buttons = glButtons;
glButtons = function () {
  var b = n15_buttons();
  for (var i = 0; i < b.length; i++) {
    var q = b[i];
    if (q.id === "gl_silk") {
      q.icon = GL.p && GL.p.skill === "spear" ? "Diamond Sword" : "Shears";
      q.description = "Skill · 2 Silk / 10s";
    }
    if (q.id === "gl_charge") {
      q.icon = "Knight Sword";
      q.description = "Charge · 4 Silk / 20s";
    }
    if (q.id === "gl_bind") q.icon = "Heal Potion";
    if (q.id === "gl_map") q.icon = "Artisan Shears";
  }
  if (GL.p && GL.p.map)
    b.push({ id: "gl_chapter15", keycode: "KeyC", icon: "Book", description: "Other chapter map" });
  return b;
};
var n15_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  var p = GL.p;
  if (p && p.id === id && b === "gl_chapter15") {
    if (p.map) {
      var chapter = p.mapChapter15 === 2 ? 1 : 2;
      if (
        !F_ROOMS.some(function (r) {
          return r.chapter === chapter && p.run.visited[r.id];
        })
      ) {
        fNote("No discovered rooms in that chapter yet.");
        return;
      }
      fMapClose(p);
      p.mapChapter15 = chapter;
      fMapOpen(p);
    }
    return;
  }
  return n15_press(id, b);
};
var n15_release = onPlayerReleasedButton;
onPlayerReleasedButton = function (id, b) {
  if (b === "gl_up" || b === "gl_down") return;
  return n15_release(id, b);
};
N13_LESSONS = [
  ["move", "A / D · Follow the lit path away from the cage"],
  ["jump", "SPACE · Clear the broken step"],
  ["attack", "J / left-click · Land a Needle hit"],
  ["pogo15", "Jump above the practice beetle · Strike to bounce"],
  ["dash", "K / right-click · Dash across clear ground"],
  ["bind13", "Stand still · L binds five Silk into one mask"],
  ["map13", "Q · Open and close your chapter map"],
  ["checkpoint13", "E · Set the checkpoint beside the exit"],
];
var n15_attack = glAttack;
glAttack = function (p) {
  var used = p && p.pogoUsed;
  n15_attack(p);
  if (p && p.pogoUsed && !used) {
    p.pogoPose = true;
    f04Tutorial(p).pogo15 = true;
    glLine(
      [glAt(p)[0], glAt(p)[1] + 0.8, 0.8],
      [glAt(p)[0], glAt(p)[1] - 0.7, 0.8],
      5,
      [233, 228, 202],
    );
  }
};
var n15_tutorialPractice = n13_practice;
n13_practice = function (p, l) {
  if (l && l[0] === "pogo15") l = ["downNeedle13", l[1]];
  n15_tutorialPractice(p, l);
  if (l && l[0] === "bind13" && p.hp >= n13_maxHP(p) && !p.run.tutorial.bindHealth15) {
    p.run.tutorial.bindHealth15 = true;
    p.hp = Math.max(20, n13_maxHP(p) - 20);
    glHud(p);
  }
};
for (var n15id of ["weaver", "shaft"]) {
  var n15r = F_ROOMS[fIndex(n15id)];
  n15r.enemies = [];
}
var n15_lore = {
  fall: [
    "SilkFly",
    "The bell was a warning once. The court made it a command: wake, work, forget. I loosened your cage before the guards changed. Follow the lanterns; the others are waiting beyond the Seamer.",
  ],
  shelter: [
    "The Pilgrim",
    "My daughter worked the lower looms. Her letters stopped when the bell began ringing through the night. I cannot cross the Seamer’s road, but you can. Bring the living back—not another relic.",
  ],
  refuge: [
    "The Bellkeeper",
    "I rang the alarm when the looms failed. Veilmother ordered me to keep ringing, so no one would hear the workers below. Every strike kept them at their stations. Open the road before you silence the bell.",
  ],
  spindle: [
    "Sera, the Last Weaver",
    "I tied this crossing for children too small to climb the broken stairs. The spindle still holds the old service doors shut. Release it, and the survivors will have a way out that does not pass the throne.",
  ],
  reliquary: [
    "Iri, the Namekeeper",
    "These are not royal graves. They are the workers the court removed from its records. I kept their names here. Leave the gold; take the names into daylight.",
  ],
  workshop: [
    "The Glasswright’s Apprentice",
    "My master made the glass that carries the bell’s command. He thinks breaking it would bury everyone below. Defeat him without taking his craft, and I can turn that glass into a way out.",
  ],
  cistern: [
    "Orr, the Cistern Keeper",
    "The pumps feed the throne while our wells run dry. This wheel opens a service channel back to the road you entered from. I will hold it until the last family has crossed.",
  ],
  watcher: [
    "Nemi, the Watcher",
    "The figure beyond Veilmother wears your face. She came back to stop the kingdom falling again. Now she will not let anyone leave. You will have to choose freedom without a promise of safety.",
  ],
  belfry: [
    "The Bellkeeper",
    "Veilmother kept the workers bound; Veyra keeps the exits sealed. Cut the command first. Then face the one who believes a prison is kinder than another collapse.",
  ],
};
F04_BOSS_LINES[8] =
  "I opened these gates once. The kingdom burned. I will not let you mistake an open door for a future.";
for (var n15key in n15_lore) {
  var n15room = F_ROOMS[fIndex(n15key)];
  n15room.speech = [n15_lore[n15key][1]];
  n15room.inscription = "A worker’s mark, not a royal seal. This road was built to carry people home.";
}
function n11_pages(text) {
  var sentences = String(text)
    .replace(/\s+/g, " ")
    .trim()
    .match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [""];
  var out = [],
    page = "";
  for (var i = 0; i < sentences.length; i++) {
    var words = sentences[i].trim().split(" "),
      s = "";
    for (var j = 0; j < words.length; j++) {
      if ((s + " " + words[j]).length > 220) {
        if (page) out.push(page);
        out.push(s);
        page = "";
        s = "";
      }
      s += (s ? " " : "") + words[j];
    }
    if (page && (page + " " + s).length > 220) {
      out.push(page);
      page = "";
    }
    page += (page ? " " : "") + s;
  }
  if (page) out.push(page);
  return out.length ? out : [""];
}

var n15_menuBase = fMenu;
fMenu = function (title, text, options) {
  n15_menuBase(title, text, options);
  var p = GL.p;
  if (p && p.menu) {
    p.menu.keep13 = true;
    p.menu.revealUntil15 = /CHECKPOINT SET/.test(title)
      ? 0
      : SH.tick + Math.min(70, Math.max(12, Math.ceil(p.menu.pages[0].length / 4)));
    p.menu.generation15 = (p.menuSequence15 || 0) + 1;
    p.menuSequence15 = p.menu.generation15;
    glHud(p);
  }
};
var n15_menuPickBase = fMenuPick;
fMenuPick = function (p) {
  if (!p || !p.menu) return;
  var m = p.menu;
  if (SH.tick < m.revealUntil15) {
    m.revealUntil15 = 0;
    p.dialogueKey = null;
    s03Dialogue(p, m.title, m.pages[m.page], "soft", false);
    return;
  }
  if (m.page < m.pages.length - 1) {
    m.page++;
    m.reveal = true;
    m.revealUntil15 = SH.tick + Math.min(70, Math.max(12, Math.ceil(m.pages[m.page].length / 4)));
    glHud(p);
    return;
  }
  var action = m.options[m.selected] && m.options[m.selected].action;
  if (action === "survivors15") {
    n11_closeUI(p);
    fRequest(fIndex("road"), 24, false);
    return;
  }
  if (action === "results15") {
    n11_closeUI(p);
    n15_results(p);
    return;
  }
  return n15_menuPickBase(p);
};

var n15_rest = glRest;
glRest = function (p) {
  if (!p || p.dead) return;
  if (p.menu) return fMenuPick(p);
  var o = fNearby(p),
    r = F_ROOMS[FN.room];
  if (o && o.type === "npc" && n15_lore[r.id]) {
    var l = n25_loreFor(p, r.id);
    fMenu(l[0], r.id === "fall" ? f04Lesson(p) + "\n" + l[1] : l[1]);
    return;
  }
  p.zipArrived15 = false;
  if (o && o.type === "zipboss13") p.zipOrigin15 = { room: r.id, x: glAt(p)[0], face: p.face };
  return n15_rest(p);
};

var n15_mapLinks = fMapLinks;
fMapLinks = function (p) {
  return n15_mapLinks(p).filter(function (e) {
    return F_ROOMS[e[0]].chapter === F_ROOMS[e[1]].chapter;
  });
};
fMapCoord = function (i) {
  var r = F_ROOMS[i],
    same = [];
  for (var k = 0; k < F_ROOMS.length; k++)
    if (F_ROOMS[k].chapter === r.chapter && F_ROOMS[k].id !== "opening_scene") same.push(k);
  var n = same.indexOf(i),
    row = Math.floor(n / 6),
    col = n % 6;
  if (row % 2) col = 5 - col;
  return [(col - 2.5) * 1.6, 1.4 - row * 1.4];
};
fMapKnown = function (p) {
  var chapter = p.mapChapter15 || F_ROOMS[FN.room].chapter;
  return F_ROOMS.map(function (r, i) {
    return i;
  }).filter(function (i) {
    return (
      F_ROOMS[i].id !== "opening_scene" &&
      F_ROOMS[i].chapter === chapter &&
      p.run.visited[F_ROOMS[i].id]
    );
  });
};
var n15_mapOpen = fMapOpen;
fMapOpen = function (p) {
  if (!p) return;
  if (!p.map) p.mapChapter15 = p.mapChapter15 || F_ROOMS[FN.room].chapter;
  n15_mapOpen(p);
  if (p.map && p.map.known.indexOf(p.map.selected) < 0) {
    p.map.selected = p.map.known[0];
    fMapSelection(p);
  }
  if (!p.map) fNote("No discovered rooms in this chapter yet.");
};
fMapHud = function (p) {
  var m = p.map,
    r = F_ROOMS[m.selected],
    visited = p.run.visited[r.id],
    mark =
      m.selected === FN.room
        ? "YOU ARE HERE"
        : p.run.checkpoint.room === r.id
          ? "YOUR CHECKPOINT"
          : r.boss
            ? "BOSS ARENA"
            : r.secret
              ? "OPTIONAL BRANCH"
              : "EXPLORED";
  var lines = [
    s03Text(n15_chapter(r) + "\n", "#e2c58e", "0.85em"),
    s03Text(r.name + "\n" + mark + "\n\n", "#c4dfce", "0.95em"),
    s03Text(
      "CURRENT LOCATION\n" +
        F_ROOMS[FN.room].name +
        "\n\n" +
        n15_objective(p) +
        "\n\nJ / K · Select room\nC · Other chapter\nQ · Close map\nWorld stays live.",
      "#c4ccc5",
      "0.75em",
    ),
  ];
  glOption(p, "RightInfoText", lines, false);
  s03Dialogue(p, null, null);
  glOption(p, "middleTextLower", "J / K select · C chapter · Q close · WORLD LIVE", false);
};
FIN_RIGS[8] = [
  HR13.part(0, 1.45, 0, 0.82, 1.35, 0.55, "#642c47", "cloak"),
  HR13.part(0, 0.76, 0.02, 1.16, 0.5, 0.59, "#8b3c55", "hem"),
  HR13.part(0, 2.42, 0.1, 0.82, 0.72, 0.58, "#eae5d3", "mask"),
  HR13.part(-0.32, 3.02, 0.1, 0.14, 0.75, 0.2, "#eae5d3", "hornA", -0.18),
  HR13.part(0.32, 3.02, 0.1, 0.14, 0.75, 0.2, "#eae5d3", "hornB", 0.18),
  HR13.part(-0.19, 2.46, 0.403, 0.13, 0.1, 0.04, "#232532", "eyeA"),
  HR13.part(0.19, 2.46, 0.403, 0.13, 0.1, 0.04, "#232532", "eyeB"),
  HR13.part(-0.52, 1.45, 0.24, 0.2, 0.8, 0.23, "#af6375", "armA", -0.15),
  HR13.part(0.52, 1.45, 0.24, 0.2, 0.8, 0.23, "#af6375", "armB", 0.15),
  HR13.part(-0.25, 0.35, 0.2, 0.18, 0.7, 0.22, "#c4a0a5", "bootA"),
  HR13.part(0.25, 0.35, 0.2, 0.18, 0.7, 0.22, "#c4a0a5", "bootB"),
  HR13.part(1.34, 1.15, 0.39, 1.85, 0.075, 0.1, "#e0d8b9", "needle"),
  HR13.part(0.56, 1.15, 0.39, 0.1, 0.34, 0.14, "#b79d69", "guard"),
  HR13.part(0, 1.96, 0.08, 0.98, 0.14, 0.65, "#c59078", "collar"),
];
n13_futureTick = function (p, pl) {
  var b = p.boss;
  if (!b) return;
  if (b.state === "loading") {
    finaleLoad(p);
    return;
  }
  var now = BR.t,
    done = now >= b.until;
  if (now < b.snareUntil13) {
    b.until++;
    b.t0++;
    finaleVisual(b, pl);
    return;
  }
  if (b.state === "dead") {
    if (done) {
      bsClear(p);
      brVictory(p);
      return;
    }
  } else if (b.state === "stagger") {
    if (done) bsSetState(b, "stalk", 22);
  } else if (b.state === "intro") {
    b.y = Math.max(0, b.y - 0.25);
    if (done) bsSetState(b, "stalk", 26);
  } else if (b.state === "stalk") {
    b.face = pl.z >= b.z ? 1 : -1;
    if (done) {
      b.pattern15 = (b.pattern15 === undefined ? 0 : b.pattern15 + 1) % 3;
      b.from15 = b.z;
      b.target15 = brClamp(pl.z, BR_ZMIN + 2, BR_ZMAX - 2);
      b.return15 = false;
      bsSetState(b, "sovereignWind", b.pattern15 === 0 ? 28 : b.pattern15 === 1 ? 34 : 36);
      extraHint(
        p,
        [
          "NEEDLE DRAW — CROSS BEHIND HER",
          "RISING NEEDLE — KEEP MOVING",
          "LOW THREAD — JUMP THE SWEEP",
        ][b.pattern15],
        38,
      );
    }
  } else if (b.state === "sovereignWind") {
    if (done) {
      b.from15 = b.z;
      b.to15 =
        b.pattern15 === 0 ? brClamp(b.target15 + b.face * 2, BR_ZMIN + 1, BR_ZMAX - 1) : b.target15;
      bsSetState(b, "sovereignStrike", b.pattern15 === 0 ? 12 : b.pattern15 === 1 ? 32 : 36);
    }
  } else if (b.state === "sovereignStrike") {
    var duration = b.pattern15 === 0 ? 12 : b.pattern15 === 1 ? 32 : 36,
      u = brClamp((now - b.t0) / duration, 0, 1);
    if (b.pattern15 < 2) {
      b.z = b.from15 + (b.to15 - b.from15) * brEase(u);
      b.y = b.pattern15 === 1 ? Math.sin(u * Math.PI) * 4.2 : 0;
      if (u > 0.12 && u < 0.9 && Math.abs(pl.z - b.z) < 0.85 && Math.abs(pl.y - b.y) < 1.25)
        bsHitPlayer(p, pl, "sovereign Needle");
    } else {
      var wave = b.face > 0 ? BR_ZMIN + u * (BR_ZMAX - BR_ZMIN) : BR_ZMAX - u * (BR_ZMAX - BR_ZMIN);
      extraMark(b, 1, wave, 0.52, 0.1, 1.1, 0.3, "#e1bfd0");
      if (Math.abs(pl.z - wave) < 0.55 && pl.y < 1.05) bsHitPlayer(p, pl, "low royal thread");
    }
    if (done) {
      b.y = 0;
      bsHideAll(b);
      if (b.phase === 2 && b.pattern15 === 0 && !b.return15) {
        b.return15 = true;
        b.face = -b.face;
        b.target15 = brClamp(pl.z, BR_ZMIN + 2, BR_ZMAX - 2);
        bsSetState(b, "sovereignWind", 22);
        extraHint(p, "SHE DRAWS AGAIN — WAIT FOR THE RETURN", 26);
      } else bsSetState(b, "recover", b.phase === 2 ? 23 : 30);
    }
  } else if (b.state === "recover" && done) bsSetState(b, "stalk", 22);
  b.z = brClamp(b.z, BR_ZMIN + 0.5, BR_ZMAX - 0.5);
  finaleVisual(b, pl);
};
var n15_state = bsSetState;
bsSetState = function (b, s, d) {
  n15_state(b, s, d);
  if (GL.p) GL.p.phaseWarning13 = null;
};
function n15_grade(p) {
  var d = (p.run.result21 || p.run).deaths13 || 0;
  return d === 0 ? "S · UNBROKEN" : d <= 3 ? "A · STEADFAST" : "B · SURVIVOR";
}
function n15_rows() {
  try {
    var raw = api.getLobbyDbValue("hollowreach15_lobby_records");
    if (!raw || String(raw).length > 65536) return [];
    var a = JSON.parse(String(raw));
    return Array.isArray(a)
      ? a
          .filter(function (r) {
            return (
              r &&
              typeof r.player === "string" &&
              r.player.length <= 128 &&
              Number.isFinite(r.ticks) &&
              r.ticks > 0 &&
              r.version === 15
            );
          })
          .sort(function (a, b) {
            return a.ticks - b.ticks;
          })
          .slice(0, 100)
      : [];
  } catch (e) {
    return [];
  }
}
n13_record = function (p) {
  return n21_record(p);
};
var n15_victory = brVictory;
brVictory = function (p) {
  var k = F_ROOMS[FN.room].boss;
  n15_victory(p);
  if (k === 8) {
    p.run.finishedWall15 = Date.now();
    p.celebrateUntil13 = SH.tick + 180;
    p.celebration15 = { until: SH.tick + 180, x: glAt(p)[0] };
    n15_results(p);
  }
};

var n15_hud = glHud;
glHud = function (p) {
  n15_hud(p);
  if (!p) return;
  var r = F_ROOMS[FN.room];
  if (p.map) return fMapHud(p);
  var skill = p.skill === "spear" ? "SILKSPEAR" : "SILK SNARE",
    sc = Math.max(0, Math.ceil((p.silkReady - SH.tick) / 20)),
    cc = Math.max(0, Math.ceil((p.chargeReady - SH.tick) / 20)),
    out = [
      s03Text(n15_chapter(r) + "\n", "#d9bd84", "0.82em"),
      s03Text(r.name + "\n\n", "#d4e4da", "0.95em"),
      { icon: "Artisan Shears", style: { fontSize: "1.1em" } },
      s03Text("  CURRENT OBJECTIVE\n" + n15_objective(p) + "\n\n", "#b9cbc3", "0.74em"),
    ];
  if (p.run.defeated[1])
    out.push(
      { icon: p.skill === "spear" ? "Diamond Sword" : "Shears", style: { fontSize: "1.5em" } },
      s03Text(
        "  Z · " + skill + "\n2 SILK · " + (sc ? sc + "s" : "READY") + "\n\n",
        "#e5dfbf",
        "0.8em",
      ),
    );
  if (p.run.defeated[3])
    out.push(
      { icon: "Knight Sword", style: { fontSize: "1.5em" } },
      s03Text(
        "  X · REFORGED CHARGE\n4 SILK · " +
          (p.charge !== null ? "HOLD · RELEASE AFTER 2s" : cc ? cc + "s" : "READY") +
          "\n\n",
        "#dfc595",
        "0.8em",
      ),
    );
  out.push(
    { icon: "Heal Potion" },
    s03Text(
      "  L · BIND · 5 SILK\n\n" +
        n15_milestones(p) +
        " / 5 MAIN GUARDIANS\n2 CHAPTER CAMPAIGN\nRUN " +
        n15_time(p.run.finishTicks13 || p.run.activeTicks) +
        (p.run.practice15 ? "\nPRACTICE · UNRANKED" : "") +
        "\nQ · CHAPTER MAP",
      "#a9bfb6",
      "0.73em",
    ),
  );
  glOption(p, "RightInfoText", out, false);
  var l = n13_lesson(p),
    queue = p.run.lessonQueue13 || [],
    upper = l
      ? "LESSON " +
        (N13_LESSONS.findIndex(function (v) {
          return v[0] === l[0];
        }) +
          1) +
        " / " +
        N13_LESSONS.length +
        " · " +
        l[1]
      : queue.length && !p.menu
        ? "SKILL PRACTICE · " + N13_SKILL_LESSONS[queue[0]]
        : p.run.finished13
          ? "CAMPAIGN COMPLETE · " + n15_time(p.run.finishTicks13) + " · " + n15_grade(p)
          : SH.tick < p.chapterUntil15
            ? n15_chapter(r)
            : "";
  glOption(p, "middleTextUpper", upper, false);
  if (p.menu) {
    var m = p.menu,
      page = m.pages[m.page],
      choices =
        m.page === m.pages.length - 1 && m.options.length > 1
          ? "\n" +
            m.options
              .map(function (o, i) {
                return (i === m.selected ? "› " : "  ") + o.text;
              })
              .join("\n")
          : "";
    s03Dialogue(p, m.title, page + choices, "soft", m.reveal !== false);
    m.reveal = false;
    glOption(
      p,
      "middleTextLower",
      "E · " +
        (SH.tick < m.revealUntil15 ? "Reveal" : "Continue") +
        "   " +
        (m.page + 1) +
        " / " +
        m.pages.length +
        "   Q · Close",
      false,
    );
  } else if (!p.rest04 && ["intro", "introprep", "bossintro"].indexOf(p.mode) < 0) {
    s03Dialogue(p, null, null);
  }
};
var n15_playerTick = glTickPlayer;
glTickPlayer = function (p) {
  n15_playerTick(p);
  if (GL.p !== p || FN.job || p.dead) return;
  if (p.celebration15 && SH.tick < p.celebration15.until && SH.tick % 12 === 0) {
    var x = p.celebration15.x;
    glParticles([x - 3, 4, 0.7], [0.93, 0.74, 0.42, 1], 12);
    glParticles([x + 3, 5, 0.7], [0.48, 0.8, 0.76, 1], 12);
  }
  if (SH.tick % 10 === 0) glHud(p);
};
function n15_test(p, kind) {
  if (
    ["tutorial", "skill", "hornet", "ending", "zip", "route", "dialogue", "map", "hud"].indexOf(kind) <
    0
  )
    throw Error("Unknown practice entry.");
  if (!p || !FN.allReady || FN.job) throw Error("Finish preparation and enter the campaign first.");
  if (!N15.practice)
    N15.practice = {
      run: FN.run,
      room: FN.room,
      x: glAt(p)[0],
      hp: p.hp,
      silk: p.silk,
      skill: p.skill,
      abilities: p.abilities,
      skillWait: Math.max(0, p.silkReady - SH.tick),
      chargeWait: Math.max(0, p.chargeReady - SH.tick),
    };
  var run = {
    visited: {},
    defeated: { 1: true, 2: true, 3: true, 7: true },
    cleared: {},
    discoveries: { spindle: true },
    checkpoint: { room: "shelter", x: 15 },
    intro: true,
    finished: false,
    activeTicks: 0,
    tutorial: { done: true },
    lessons13: {},
    practice15: true,
    invalidRecord13: true,
    deaths13: 0,
  };
  FN.run = run;
  p.run = run;
  p.hp = 100;
  p.silk = 9;
  p.skill = "spear";
  p.abilities = false; // SKILLS REMOVED (39)
  p.chargeReady = p.silkReady = 0;
  var room = "shelter",
    x = 15;
  if (kind === "tutorial") {
    room = "fall";
    x = 4;
    run.tutorial = { done: false };
    run.defeated = {};
    p.abilities = false;
  } else if (kind === "hornet") {
    room = "veilmother";
    x = 7;
    run.defeated[8] = false;
  } else if (kind === "ending") {
    room = "veilmother";
    x = 7;
  } else if (kind === "zip") {
    room = "shaft";
    x = 49;
  } else if (kind === "route") {
    room = "rain";
    x = 33;
  } else if (kind === "dialogue") {
    room = "refuge";
    x = 17;
  } else if (kind === "map") {
    room = "refuge";
    x = 17;
    for (var i = 0; i < F_ROOMS.length; i++) run.visited[F_ROOMS[i].id] = true;
  } else if (kind === "skill") {
    run.lessonQueue13 = ["spear", "snare", "charge"];
    run.lessonOldSkill13 = "spear";
  } else if (kind !== "hud")
    throw Error("test tutorial | skill | hornet | ending | zip | route | dialogue | map | hud");
  N15.selecting = true;
  try {
    fRequest(fIndex(room), x, false);
  } finally {
    N15.selecting = false;
  }
  p.testPending15 = kind;
  shMsg(p.id, "PRACTICE · " + kind + " · unranked · /game testend restores your campaign.");
}

function fArrive(j) {
  var b = fBase(j.rid),
    r = F_ROOMS[j.rid],
    xx = brClamp(j.x, 0.6, r.w - 0.6),
    yy = fFloor(xx, r),
    a = [Math.floor(b[0] + xx), Math.floor(b[1] + yy), Math.floor(b[2] + 0.5)];
  if (!api.isBlockInLoadedChunk(a[0], a[1], a[2])) throw Error("CHUNK_WAIT " + a.join(","));
  FN.active = j.rid;
  FN.room = j.rid;
  SH.origin = b;
  SH.state = "built";
  GL_SOLIDS = r.solids;
  FN.playState = "terrain-ready";
  if (!GL.p) fEnter(FN.owner);
  var p = GL.p;
  glOption(p, "cameraTint", null, false);
  fRoomReady(p, j.x);
  if (j.face) p.face = j.face;
  if (j.first && !p.run.intro) fIntroStart(p);
  FN.job = null;
  FN.state = "built";
  FN.playState = p.mode === "intro" || p.mode === "introprep" ? "opening" : "playing";
  fMotion(p, p.mode === "roam");
  var p = GL.p;
  if (!p || !p.testPending15) return;
  var kind = p.testPending15;
  p.testPending15 = null;
  if (kind === "hornet") {
    fStartBoss(p);
  } else if (kind === "ending") {
    p.run.activeTicks = 36e3;
    p.run.startedWall15 = Date.now() - 18e5;
    p.run.defeated[8] = false;
    brVictory(p);
  } else if (kind === "map") fMapOpen(p);
}

null;
var n15_leaveBase = fLeave;
fLeave = function (id) {
  if (N15.practice && id === FN.owner) {
    FN.run = N15.practice.run;
    if (GL.p) GL.p.run = FN.run;
    N15.practice = null;
  }
  return n15_leaveBase(id);
};
null;
SH_META.version = "hollowreach16-campaign-polish";
var N16_CONFIG = {
  returnGame: "",
  returnLobby: "",
  persistentCoins: false,
  economyKey: "hollowreach16_economy_v1",
};
function n16_stats(p) {
  return (
    p.run.stats16 ||
    (p.run.stats16 = { needleSwings: 0, needleHits: 0, damage: 0, skillCasts: 0, charges: 0 })
  );
}
function n16_reward(p) {
  var r = p.run.result21 || p.run;
  return (r.deaths13 || 0) === 0 ? 150 : (r.deaths13 || 0) <= 3 ? 125 : 110;
}
function n16_pay(p) {
  var r = p.run;
  if (
    r.practice15 ||
    r.invalidRecord13 ||
    !r.finished13 ||
    ![1, 2, 3, 7, 8].every(function (k) {
      return r.defeated[k];
    })
  )
    return "PRACTICE / INELIGIBLE · NO COINS";
  if (r.coinPaid16) return "+" + r.coinPaid16 + " COINS · SAVED";
  if (!N16_CONFIG.persistentCoins) return n16_reward(p) + " COINS PREVIEW · ECONOMY NOT ENABLED";
  if (typeof api.getPlayerDbValue !== "function" || typeof api.setPlayerDbValue !== "function")
    return "COIN STORAGE UNAVAILABLE";
  try {
    var raw = api.getPlayerDbValue(p.id, N16_CONFIG.economyKey),
      e = raw === null || raw === undefined ? { balance: 0, receipts: [] } : JSON.parse(String(raw));
    if (
      !e ||
      !Number.isSafeInteger(e.balance) ||
      e.balance < 0 ||
      !Array.isArray(e.receipts) ||
      e.receipts.length > 64 ||
      e.receipts.some(function (v) {
        return !v || typeof v.id !== "string" || !Number.isSafeInteger(v.amount) || v.amount < 0;
      })
    )
      return "COIN STORAGE INVALID · NOT MODIFIED";
    var id = r.runId16;
    if (!id) return "RUN ID MISSING · NO PAYMENT";
    var old = e.receipts.find(function (v) {
      return v.id === id;
    });
    if (old) {
      r.coinPaid16 = old.amount;
      return "+" + old.amount + " COINS · ALREADY SAVED";
    }
    var amount = n16_reward(p);
    if (!Number.isSafeInteger(e.balance + amount)) return "COIN LIMIT REACHED";
    e.balance += amount;
    e.receipts.push({ id: id, amount: amount });
    e.receipts = e.receipts.slice(-64);
    var value = JSON.stringify(e);
    api.setPlayerDbValue(p.id, N16_CONFIG.economyKey, value);
    if (String(api.getPlayerDbValue(p.id, N16_CONFIG.economyKey)) !== value)
      return "COIN SAVE UNCONFIRMED · RETRY RESULTS";
    r.coinPaid16 = amount;
    return "+" + amount + " COINS · SAVED";
  } catch (err) {
    return "COIN SAVE UNCONFIRMED · RETRY RESULTS";
  }
}
var n16_attack = glAttack;
glAttack = function (p) {
  if (!p) return;
  var old = p.attackReady;
  p.needleAttempt16 = true;
  p.needleHit16 = false;
  try {
    n16_attack(p);
  } finally {
    p.needleAttempt16 = false;
  }
  if (p.attackReady !== old) {
    var s = n16_stats(p);
    s.needleSwings++;
    if (p.needleHit16) s.needleHits++;
  }
};
var n16_hit = glHit;
glHit = function (p, a, b, c, d) {
  var hit = n16_hit(p, a, b, c, d);
  if (hit && p.needleAttempt16) p.needleHit16 = true;
  return hit;
};
var n16_hurt = glHurt;
glHurt = function (p, a, b, c, d, e) {
  var hp = p && p.hp,
    hit = n16_hurt(p, a, b, c, d, e);
  if (hit && p && p.hp < hp) n16_stats(p).damage += hp - p.hp;
  return hit;
};
var n16_skill = glSilk;
glSilk = function (p) {
  var cd = p && p.silkReady;
  n16_skill(p);
  if (p && p.silkReady !== cd) n16_stats(p).skillCasts++;
};

function glChargeDown(p) {
  var cd = p && p.chargeReady;
  if (p && p.run.defeated[3]) baseChargeDown(p);
  if (p && p.chargeReady !== cd) n16_stats(p).charges++;
}
function n16_summary(p) {
  var s = n16_stats(p),
    r = p.run,
    accuracy = s.needleSwings
      ? Math.round((100 * s.needleHits) / s.needleSwings) +
        "% (" +
        s.needleHits +
        "/" +
        s.needleSwings +
        ")"
      : "— (no Needle swings)",
    optional =
      Object.keys(r.discoveries).filter(function (k) {
        return !!r.discoveries[k];
      }).length + (r.bellReward13 ? 1 : 0);
  return (
    "ACTIVE TIME  " +
    n15_time(r.finishTicks13 || r.activeTicks) +
    "\nTIER  " +
    n15_grade(p) +
    "\nDEATHS  " +
    (r.deaths13 || 0) +
    "\nDAMAGE TAKEN  " +
    s.damage +
    " HP\nNEEDLE ACCURACY  " +
    accuracy +
    "\nSKILL CASTS  " +
    s.skillCasts +
    "\nCHARGES STARTED  " +
    s.charges +
    "\nOPTIONAL FINDS  " +
    optional +
    "\nMAIN GUARDIANS  " +
    n15_milestones(p) +
    " / 5\n\n" +
    (r.rewardText16 || "") +
    "\n\nTier: S = 0 deaths · A = 1–3 · B = 4+\nGlobal ranking is not connected."
  );
}
n15_results = function (p) {
  p.run.rewardText16 = n16_pay(p);
  fMenu(
    "HOLLOWREACH · RUN COMPLETE",
    "Two chapters freed. Run " +
      n15_time(p.run.finishTicks13 || p.run.activeTicks) +
      ". " +
      n15_grade(p) +
      ". " +
      p.run.rewardText16 +
      ". Your analysis is on the right.",
    [
      { text: "Return to matchmaking lobby", action: "return16" },
      { text: "Review run analysis", action: "analysis16" },
      { text: "Meet the survivors", action: "survivors15" },
      { text: "Close results", action: "close" },
    ],
  );
};
var n16_pick = fMenuPick;
fMenuPick = function (p) {
  if (p && p.menu) {
    var m = p.menu,
      o = m.options[m.selected];
    if (SH.tick >= m.revealUntil15 && m.page === m.pages.length - 1 && o) {
      if (o.action === "return16") {
        n11_closeUI(p);
        n16_return(p);
        return;
      }
      if (o.action === "analysis16") {
        n11_closeUI(p);
        fMenu(
          "RUN ANALYSIS",
          "See your recorded run statistics on the right. Accuracy counts Needle swings that hit, not the number of targets hit. Tier is currently death-based; no untested speed threshold is used.",
          [
            { text: "Back to results", action: "results16" },
            { text: "Return to matchmaking lobby", action: "return16" },
          ],
        );
        return;
      }
      if (o.action === "results16") {
        n11_closeUI(p);
        n15_results(p);
        return;
      }
      if (o.action === "ride16") {
        n11_closeUI(p);
        var q = p.zipOffer16;
        if (!q || FN.room !== q.room || Math.abs(glAt(p)[0] - q.x) > 3) {
          fNote("Return to the lower lift station.");
          return;
        }
        glCancel(p, "silk lift");
        p.zipOrigin15 = { room: F_ROOMS[FN.room].id, x: glAt(p)[0], face: p.face };
        p.zipArrived15 = false;
        p.zip = {
          a: q.x,
          ay: q.y,
          b: q.x + 12,
          by: q.y + 8,
          t: 0,
          duration: 2.6,
          to13: "bellbeast_optional",
        };
        p.mode = "zip";
        p.keys = {};
        p.menu = null;
        fNote("THE RIGGER’S LIFT · Space releases early · upper ring transfers to the Unrung Bell");
        return;
      }
    }
  }
  return n16_pick(p);
};
function n16_plan(p, at, size, color, texture, rotation, tag) {
  p.detailPlan16 = p.detailPlan16 || [];
  p.detailPlan16.push({
    at: at,
    size: size,
    color: color,
    texture: texture,
    rotation: rotation || 0,
    tag: tag || "",
  });
}
function n16_cable(p, a, b, thickness, color, tag) {
  var dx = b[0] - a[0],
    dy = b[1] - a[1];
  n16_plan(
    p,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    [Math.sqrt(dx * dx + dy * dy), thickness, thickness],
    color,
    null,
    Math.atan2(dy, dx),
    tag,
  );
}


var n16_rest = glRest;
glRest = function (p) {
  if (p && !p.dead && !p.menu) {
    var o = fNearby(p);
    if (o && o.type === "zipboss13") {
      if ((p.detailPlan16 || []).length) {
        fNote("The lift rig is settling. Try again in a moment.");
        return;
      }
      p.zipOffer16 = { room: FN.room, x: o.x, y: o.y };
      fMenu(
        "THE RIGGER’S LAST CROSSING",
        "The rigger raised this silk lift to carry children above the broken bellworks. The Unrung Bell still guards the upper passage. Defeat its optional Bellbeast for +1 maximum mask and +2 maximum Silk, once per campaign. The exit returns to this lower station.",
        [
          {
            text: p.run.bellReward13
              ? "Ride again · reward already claimed"
              : "Take the optional lift · +1 mask / +2 Silk",
            action: "ride16",
          },
          { text: "Stay on the main road", action: "close" },
        ],
      );
      return;
    }
  }
  return n16_rest(p);
};
function n16_celebrate(p) {
  p.celebrateUntil13 = 0;
  p.celebration15 = null;
  p.pogoPose = false;
  p.attackEnd = 0;
  p.stormPose = 0;
  p.charge = null;
  p.chargeHeld = false;
  p.celebration16 = {
    start: SH.tick,
    until: SH.tick + 180,
    x: glAt(p)[0],
    floor: fFloor(glAt(p)[0]),
    bursts: 0,
  };
}
var n16_transform = brHeroTransform;
brHeroTransform = function (p, d, v) {
  var until = p.celebrateUntil13;
  p.celebrateUntil13 = 0;
  var pose;
  try {
    pose = n16_transform(p, d, v);
  } finally {
    p.celebrateUntil13 = until;
  }
  return pose;
};
function n16_firework(p) {
  var c = p.celebration16;
  if (!c || SH.tick >= c.until || SH.tick < c.next) return;
  var n = c.bursts++,
    r = F_ROOMS[FN.room],
    angle = n * 2.399963,
    dist = 3 + (n % 3) * 2,
    x = brClamp(c.x + Math.cos(angle) * dist, 1.5, r.w - 1.5),
    y = Math.max(0, c.floor) + 4 + (n % 4),
    z = 0.5 + Math.sin(angle) * 2.5,
    palette = [
      [0.95, 0.76, 0.35, 1],
      [0.48, 0.88, 0.78, 1],
      [0.8, 0.67, 0.95, 1],
    ],
    color = palette[n % 3],
    a = shPoint([x, y, z]);
  c.next = SH.tick + 16;
  try {
    api.playParticleEffect({
      presetId: ["yellowFirecrackerLarge", "lightBlueFirecrackerLarge", "purpleFirecrackerLarge"][
        n % 3
      ],
      pos1: a,
      pos2: a.slice(),
    });
  } catch (presetError) {
    try {
      api.playParticleEffect({
        dir1: [-1, -1, -1],
        dir2: [1, 1, 1],
        pos1: a,
        pos2: a.slice(),
        texture: "drift",
        minLifeTime: 0.65,
        maxLifeTime: 1.25,
        minEmitPower: 2.5,
        maxEmitPower: 5.5,
        minSize: 0.16,
        maxSize: 0.28,
        manualEmitCount: 32,
        gravity: [0, -2.1, 0],
        colorGradients: [
          { timeFraction: 0, minColor: color, maxColor: color },
          {
            timeFraction: 1,
            minColor: [color[0], color[1], color[2], 0],
            maxColor: [color[0], color[1], color[2], 0],
          },
        ],
        velocityGradients: [
          { timeFraction: 0, factor: 1, factor2: 1 },
          { timeFraction: 1, factor: 0.2, factor2: 0.35 },
        ],
        blendMode: 1,
      });
    } catch (err) {
      glWarn("Firework unavailable: " + err);
    }
  }
}

var n16_victory = brVictory;
brVictory = function (p) {
  var k = F_ROOMS[FN.room].boss;
  n16_victory(p);
  if (k === 8) {
    n16_celebrate(p);
    n15_results(p);
  }
};
var n16_hud = glHud;
glHud = function (p) {
  n16_hud(p);
  if (p && p.run.finished13 && !p.map) {
    glOption(
      p,
      "RightInfoText",
      [s03Text("RUN ANALYSIS\n\n", "#dfc58b", "0.95em"), s03Text(n16_summary(p), "#d3dfd3", "0.76em")],
      false,
    );
  }
};
var n16_tick = glTickPlayer;
glTickPlayer = function (p) {
  n16_tick(p);
  if (GL.p !== p || FN.job || p.dead) return;
  n16_details(p);
  n16_firework(p);
  if (p.zipStation16) {
    var z = p.zip,
      at = z ? glAt(p) : [p.zipStation16.x, p.zipStation16.y + 0.04, 0.5];
    for (var i = 0; i < (p.zipGrip16 || []).length; i++) {
      var q = p.zipGrip16[i],
        a = shPoint([at[0], at[1] - 0.04 + q.dy, 0.4]);
      api.setPosition(q.id, a[0], a[1], a[2]);
    }
  }
};

null;
SH_META.version = "hollowreach17-native-controls-map";
N16_CONFIG.persistentCoins = true;
var N17 = {
  players: {},
  wallets: {},
  boot: 0,
  configLoaded: false,
  ownerCategory: "hollowreach_owner17",
  walletCategory: "hollowreach_wallet17",
};
function n17_balance(id) {
  try {
    if (typeof api.getPlayerDbValue !== "function") return null;
    var raw = api.getPlayerDbValue(id, N16_CONFIG.economyKey);
    if (raw === null || raw === undefined) return 0;
    var e = JSON.parse(String(raw));
    return e && Number.isSafeInteger(e.balance) && e.balance >= 0 && Array.isArray(e.receipts)
      ? e.balance
      : null;
  } catch (err) {
    return null;
  }
}
function n17_refreshBalance(id) {
  N17.wallets[id] = n17_balance(id);
  return N17.wallets[id];
}
var n17_pay = n16_pay;
n16_pay = function (p) {
  var text = n17_pay(p);
  if (p.run.coinPaid16 && !p.run.coinAnnounced17 && !p.run.practice15 && !p.run.invalidRecord13) {
    p.run.coinAnnounced17 = true;
    var b = n17_refreshBalance(p.id);
    p.coinToast17 = { amount: p.run.coinPaid16, until: SH.tick + 100 };
    glMessage(
      p.id,
      "+" + p.run.coinPaid16 + " Coins" + (b !== null ? " · Balance: " + b + " Coins" : ""),
    );
  }
  return text;
};
fMapKnown = function () {
  var out = [];
  for (var i = 0; i < F_ROOMS.length; i++) if (F_ROOMS[i].id !== "opening_scene") out.push(i);
  return out;
};
fMapCoord = function (i) {
  var r = F_ROOMS[i],
    list = fMapKnown().filter(function (k) {
      return F_ROOMS[k].chapter === r.chapter;
    }),
    n = list.indexOf(i),
    row = Math.floor(n / 8),
    col = n % 8;
  return [(col - 3.5) * 1.48, (r.chapter === 2 ? -0.65 : 1.75) - row * 1.1];
};
fMapLinks = function (p) {
  var e = n13_mapLinks(p).slice();
  e.push([fIndex("shaft"), fIndex("bellbeast_optional")]);
  return e;
};
fMapBox = function (p, at, size, col, texture, uv, fixed) {
  var m = p.map;
  if (m.items.length >= 144) throw Error("Map budget exceeded");
  var opts = {
    width: size[0] * S03_MAP_SCALE,
    height: size[1] * S03_MAP_SCALE,
    depth: size[2],
    diffuseColor: col,
    emissiveColor: [5, 7, 6],
  };
  if (texture) {
    opts.texture = texture;
    opts.faceUV = [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ];
  }
  var q = {
    id: null,
    at: at.slice(),
    opts: { width: size[0], height: size[1], depth: size[2], diffuseColor: col },
    nativeOpts: opts,
    kind: "Box",
    fixed: !!fixed,
  };
  m.items.push(q);
  return q;
};
fMapLayout = function (p) {
  var m = p.map;
  if (!m || m.fallback) return;
  m.center = [0, 0];
  for (var i = 0; i < m.items.length; i++) {
    var q = m.items[i];
    if (q.id === null) continue;
    var offset = [q.at[0] * S03_MAP_SCALE, 1.25 + q.at[1] * S03_MAP_SCALE, 2.5 + q.at[2]],
      key = offset.join(",");
    if (q.layoutKey07 === key) continue;
    if (q.follow07) api.removeFollowingEntityFromPlayer(p.id, q.id);
    api.addFollowingEntityToPlayer(p.id, q.id, offset, false);
    q.follow07 = true;
    q.layoutKey07 = key;
  }
};
fMapSelection = function (p) {
  var m = p.map;
  if (!m || m.fallback) return;
  var a = fMapCoord(m.selected);
  m.center = [0, 0];
  if (!m.cursorItem)
    m.cursorItem = fMapBox(p, [a[0], a[1], 0.13], [1.39, 0.86, 0.035], [223, 192, 119]);
  else m.cursorItem.at = [a[0], a[1], 0.13];
  fMapLayout(p);
};
fMapOpen = function (p) {
  if (
    !p ||
    p.dead ||
    FN.job ||
    FN.stopped ||
    ["intro", "introprep", "bossintro", "loading", "zip"].indexOf(p.mode) >= 0
  )
    return;
  if (p.map) {
    fMapClose(p);
    return;
  }
  n11_closeUI(p);
  glCancel(p, "map");
  p.keys = {};
  p.mouse = false;
  p.dashEnd = 0;
  S03_MAP_SCALE = 0.7;
  var at = api.getPosition(p.id),
    known = fMapKnown();
  p.map = {
    at: at.slice(),
    anchor: [at[0], at[1] + 1.25, SH.origin[2] + 3],
    parts: [],
    items: [],
    center: [0, 0],
    selected: known.indexOf(FN.room) >= 0 ? FN.room : known[0],
    known: known,
    mode: p.mode,
    fallback: false,
    allRegions17: true,
    locked17: [],
  };
  try {
    fMapBox(p, [0, 0.15, 0], [12.8, 6.15, 0.12], [18, 29, 31], "Black Wool", null, true);
    var edges = fMapLinks(p),
      seen = {};
    for (var j = 0; j < edges.length; j++) {
      var edge = edges[j],
        k = edge
          .slice()
          .sort(function (a, b) {
            return a - b;
          })
          .join(":");
      if (seen[k]) continue;
      seen[k] = true;
      var visited = p.run.visited[F_ROOMS[edge[0]].id] && p.run.visited[F_ROOMS[edge[1]].id];
      fMapLine(p, fMapCoord(edge[0]), fMapCoord(edge[1]), visited ? [105, 163, 143] : [56, 76, 75]);
    }
    for (var n = 0; n < known.length; n++) {
      var i = known[n],
        r = F_ROOMS[i],
        a = fMapCoord(i),
        unlocked = !!p.run.visited[r.id];
      var card = fMapBox(
        p,
        [a[0], a[1], 0.18],
        [1.28, 0.76, 0.035],
        unlocked ? [255, 255, 255] : [110, 122, 119],
        n13_mapTexture(i),
      );
      card.region17 = i;
      card.locked17 = !unlocked;
      if (!unlocked) {
        p.map.locked17.push(i);
        fMapBox(p, [a[0] + 0.46, a[1] - 0.24, 0.23], [0.16, 0.12, 0.035], [223, 188, 111]);
        fMapBox(p, [a[0] + 0.46, a[1] - 0.15, 0.23], [0.09, 0.08, 0.035], [223, 188, 111]);
      } else if (i === FN.room)
        fMapBox(p, [a[0] - 0.47, a[1] - 0.24, 0.23], [0.13, 0.13, 0.04], [111, 231, 198]);
    }
    fMapLine(p, [-5.7, 0.05], [5.7, 0.05], [128, 126, 91]);
    fMapSelection(p);
  } catch (err) {
    p.map.fallback = true;
    glWarn("All-region atlas: " + err);
  }
  glOption(p, "playerZoom", p.cameraD || 8, false);
  glOption(p, "zoomOutDistance", p.cameraD || 8, false);
  glHud(p);
  s03Buttons(p);
};
fMapHud = function (p) {
  var m = p.map,
    r = F_ROOMS[m.selected],
    unlocked = !!p.run.visited[r.id],
    text =
      "ALL REGIONS · BOTH CHAPTERS\n\n" +
      n15_chapter(r) +
      "\n" +
      r.name +
      "\n\n" +
      (unlocked
        ? m.selected === FN.room
          ? "YOU ARE HERE"
          : r.boss
            ? p.run.defeated[r.boss]
              ? "BOSS DEFEATED"
              : "BOSS REGION"
            : "EXPLORED"
        : "LOCKED · NOT VISITED") +
      "\n\n" +
      (unlocked
        ? n15_objective(p)
        : "Travel to this region through the campaign to unlock it. Map selection does not teleport or bypass progression.") +
      "\n\n" +
      Object.keys(p.run.visited).filter(function (id) {
        return id !== "opening_scene";
      }).length +
      " / " +
      m.known.length +
      " REGIONS VISITED\nGold padlock = unexplored\nTeal marker = current region\n\nJ / K · Select any region\nQ · Close map · WORLD LIVE";
  glOption(p, "RightInfoText", [s03Text(text, "#d3dfd4", "0.76em")], false);
  glOption(
    p,
    "middleTextUpper",
    "HOLLOWREACH · ALL31 REGIONS\nCHAPTER I (TOP) · CHAPTER II (BOTTOM)",
    false,
  );
  glOption(p, "middleTextLower", "J / K · Select   Q · Close   GOLD LOCK = UNVISITED", false);
  s03Dialogue(p, null, null);
};
var n17_transform = brHeroTransform;
brHeroTransform = function (p, d, v) {
  if (!p.zip) return n17_transform(p, d, v);
  var z = p.zip,
    n = d.name,
    f = p.face,
    pose = n17_transform(p, d, v),
    slope = Math.atan2(z.by - z.ay, z.b - z.a),
    t = z.t || 0,
    swing = Math.sin(t * 5) * 0.14;
  pose.pogo = false;
  if (n === "needle" || n === "needleFar") {
    pose.offset = [n === "needle" ? 0.16 : -0.16, 1.94, 0];
    pose.rx = -slope;
  } else if (n === "arm" || n === "armFar") {
    pose.offset = [n === "arm" ? 0.23 : -0.23, 1.62, -0.04 * f];
    pose.rx = -0.08 * f;
  } else if (n === "legA" || n === "legB") {
    pose.offset[1] = 0.25;
    pose.rx = (n === "legA" ? swing : -swing) * f;
  } else if (n.indexOf("ring") === 0) {
    pose.offset[1] = 1.94 + (n === "ringTop" ? 0.075 : n === "ringBottom" ? -0.075 : 0);
    pose.offset[2] = (-0.3 + (n === "ringLeft" ? -0.075 : n === "ringRight" ? 0.075 : 0)) * f;
    pose.rx = -slope;
  }
  return pose;
};
var n17_heroTick = fHeroTick;
fHeroTick = function (p) {
  n17_heroTick(p);
  if (!p) return;
  for (var i = 0; i < (p.hero || []).length; i++) {
    var q = p.hero[i],
      n = q.def.name;
    if (n !== "arm" && n !== "armFar") continue;
    var hanging = !!p.zip;
    if (q.zipArm17 === hanging) continue;
    q.zipArm17 = hanging;
    var s = q.def.size;
    n11_updateMesh(
      q.id,
      "Box",
      brMeshOpts(s[2], hanging ? 0.7 : s[1], s[0], brColor(q.def.color), 0.15),
    );
  }
};
function n17_queueDoor(p, x) {
  if (p.returnDoor17 || p.returnDoorQueued17) return;
  p.returnDoorQueued17 = true;
  var y = fFloor(x),
    z = 0.35;
  p.returnDoor17 = { x: x, y: y, room: FN.room };
  var parts = [
    [x - 1.65, y + 2, z, 0.38, 4, 1, "Diorite Bricks"],
    [x + 1.65, y + 2, z, 0.38, 4, 1, "Diorite Bricks"],
    [x, y + 4.05, z, 3.7, 0.42, 1, "Diorite Bricks"],
    [x - 0.77, y + 1.9, z, 0.1, 3.8, 0.32, "Block of Gold"],
    [x + 0.77, y + 1.9, z, 0.1, 3.8, 0.32, "Block of Gold"],
    [x, y + 0.16, z, 3.5, 0.32, 1.6, "Diorite Bricks"],
    [x, y + 1.9, z - 0.1, 2.9, 3.55, 0.1, "Cyan Glass"],
  ];
  for (var i = 0; i < parts.length; i++) {
    var a = parts[i];
    n16_plan(p, a.slice(0, 3), a.slice(3, 6), [255, 255, 255], a[6], 0, "returnDoor");
  }
  n16_plan(p, [x, y + 4.7, z], [0.03, 0.03, 0.03], [219, 195, 132], null, 0, "returnLabel");
}

function n16_details(p) {
  var pending = p.detailPlan16 || [],
    labels = pending.filter(function (q) {
      return q.tag === "returnLabel";
    }),
    before = p.roomMeshes.length;
  var list = p.detailPlan16 || [];
  if (N11.allocTick !== FN.t) {
    N11.allocTick = FN.t;
    N11.allocs = 0;
  }
  var budget = Math.max(0, Math.min(4, 6 - N11.allocs));
  while (budget-- > 0 && list.length) {
    var d = list.shift(),
      id = n11_createMesh(
        "Box",
        {
          width: d.size[0],
          height: d.size[1],
          depth: d.size[2],
          diffuseColor: d.texture ? [255, 255, 255] : d.color,
          texture: d.texture || undefined,
          emissiveColor: [0, 0, 0],
        },
        "",
        undefined,
        p.id,
      );
    if (id === null || id === undefined) {
      p.detailRejected16 = true;
      continue;
    }
    var a = shPoint(d.at);
    api.setPosition(id, a[0], a[1], a[2]);
    if (d.rotation) api.setEntityRotation(id, 0, 0, d.rotation);
    p.roomMeshes.push(id);
    if (d.tag === "grip" || d.tag === "gripstem") {
      p.zipGrip16 = p.zipGrip16 || [];
      p.zipGrip16.push({ id: id, dy: d.tag === "grip" ? 1.88 : 1.64 });
    }
  }
  if (
    labels.length &&
    p.roomMeshes.length > before &&
    !pending.some(function (q) {
      return q.tag === "returnLabel";
    })
  ) {
    var id = p.roomMeshes[p.roomMeshes.length - 1];
    try {
      api.setOtherEntitySettings(p.id, id, {
        multilineTextBox: {
          content: [
            {
              str: "Return to Lobby",
              style: { fontSize: "2em", fontWeight: "bold", color: "#f5dda0" },
            },
          ],
          backgroundColor: "rgba(13,28,33,0.82)",
          visibleThroughWalls: false,
        },
        interactable: true,
        interactionPrompt: "Return to Lobby",
      });
    } catch (err) {
      glWarn("Door label: " + err);
    }
    p.returnLabel17 = id;
    n11_prompt(p, id, "Return to Lobby", null);
  }
}
var n17_near = fNearby;
fNearby = function (p) {
  if (
    p &&
    p.returnDoor17 &&
    p.run.finished13 &&
    FN.room === p.returnDoor17.room &&
    Math.abs(glAt(p)[0] - p.returnDoor17.x) < 3.1
  )
    return { type: "return17", label: "Return to Lobby" };
  return n17_near(p);
};
var n17_name = fInteractionName;
fInteractionName = function (o) {
  return o && o.type === "return17" ? "Return to Lobby" : n17_name(o);
};
var n17_rest = glRest;
glRest = function (p) {
  if (p && !p.menu && !p.dead && fNearby(p) && fNearby(p).type === "return17") {
    n16_return(p);
    return;
  }
  return n17_rest(p);
};


var n17_victory = brVictory;
brVictory = function (p) {
  var k = F_ROOMS[FN.room].boss;
  if (p.boss) bsClear(p);
  n17_victory(p);
  if (k === 8) n17_queueDoor(p, F_ROOMS[FN.room].w - 6);
};
var n17_hud = glHud;
glHud = function (p) {
  n17_hud(p);
  if (!p) return;
  if (!p.map) {
    if (p.coinToast17 && SH.tick < p.coinToast17.until)
      glOption(
        p,
        "middleTextUpper",
        [s03Text("+" + p.coinToast17.amount + " Coins", "#f2cf78", "1.7em")],
        false,
      );
    var b = N17.wallets[p.id];
    if (b !== undefined && b !== null) {
      var current = p.opts.RightInfoText;
      var rich = [s03Text("\nCOINS  " + b + "  ·  B wallet", "#e0c38a", "0.8em")];
      try {
        var old = api.getClientOption(p.id, "RightInfoText");
        if (Array.isArray(old)) glOption(p, "RightInfoText", old.concat(rich), false);
      } catch (err) {}
    }
  }
};
function n17_item(id, category, key, title, description, action, input) {
  var item = {
    image: "Book",
    cost: 0,
    canBuy: true,
    customTitle: title,
    description: description,
    buyButtonText: action || "Open",
  };
  if (input) item.userInput = input;
  if (n21_item(id, category, key, item) === false) throw Error("Shop item rejected: " + key);
}
function n17_wallet(id) {
  return n24_currencyOnly(id);
}
function n17_owner(id) {
  if (!shOwner(id) || typeof api.createShopItemForPlayer !== "function") return;
  N17.players[id] = N17.players[id] || { registered: true };
  var cat = N17.ownerCategory;
  n21_category(id, cat, {
    customTitle: "Hollowreach · OWNER CONTROLS",
    description: "Owner only. Free control actions; no coins are spent.",
    sortPriority: 100,
  });
  n17_item(
    id,
    cat,
    "status",
    "World status",
    FN.state + " · " + FN.prepared + "/32 prepared · " + (FN.job ? FN.job.phase : "idle"),
    "Refresh",
  );
  n17_item(
    id,
    cat,
    "plan",
    "1 · Read-only world plan",
    "Fresh disposable world only. Scans without writing blocks. Does not remove an existing tracked build.",
    "Scan",
  );
  n17_item(
    id,
    cat,
    "build",
    "2 · Build prepared world",
    FN.plan
      ? "Plan ready. Explicitly confirm DISPOSABLE in the next tile before any writes."
      : "Finish the read-only scan first.",
    "Review",
  );
  n17_item(
    id,
    cat,
    "cancel",
    "Pause preparation",
    "Stops the current task and retains tracked terrain/journal. Does not delete the world.",
    "Pause",
  );
  n17_item(
    id,
    cat,
    "resume",
    "Resume safely",
    "Resume a paused job with its retained journal. Does not bypass unavailable chunks.",
    "Resume",
  );
  n17_item(id, cat, "play", "Enter campaign", "Enter after the32 stages are ready.", "Enter");
  n17_item(
    id,
    cat,
    "practice",
    "Focused practice",
    "Temporary unranked run. Restores your normal run when you leave practice.",
    "Go",
    {
      type: "dropdown",
      dropdownOptions: [
        "tutorial",
        "skill",
        "hornet",
        "ending",
        "zip",
        "route",
        "dialogue",
        "map",
        "hud",
      ],
      initialValue: "zip",
    },
  );
  n17_item(
    id,
    cat,
    "testend",
    "Return from practice",
    "Restore the normal campaign state/resources/location.",
    "Restore",
  );
  n17_item(id, cat, "retry", "Retry encounter", "Normal retry; no campaign unlocks.", "Retry");
  n17_item(
    id,
    cat,
    "hubgame",
    "Lobby return · actual game ID",
    "Current: " + (N16_CONFIG.returnGame || "not configured"),
    "Save",
    { type: "text", placeholderText: "Actual game identifier", initialValue: N16_CONFIG.returnGame },
  );
  n17_item(
    id,
    cat,
    "hublobby",
    "Lobby return · original hub lobby",
    "Current: " + (N16_CONFIG.returnLobby || "not configured"),
    "Save",
    {
      type: "text",
      placeholderText: "Actual matchmaking lobby name",
      initialValue: N16_CONFIG.returnLobby,
    },
  );
  n17_item(
    id,
    cat,
    "map",
    "All-region map",
    "Both chapters visible together. Unvisited regions remain locked.",
    "Open",
  );
  n17_item(
    id,
    cat,
    "leave",
    "Leave play / restore options",
    "Leaves campaign control without deleting built terrain.",
    "Leave",
  );
}
function n17_saveConfig() {
  return n21_saveConfig();
}
function n17_panel(id) {
  n17_wallet(id);
  if (!shOwner(id)) return;
  if (GL.p && GL.p.id === id && GL.p.map) fMapClose(GL.p);
  n17_owner(id);
  if (typeof api.openShop === "function") api.openShop(id, false, N17.ownerCategory, true);
}
var n17_shopBought = typeof onPlayerBoughtShopItem === "function" ? onPlayerBoughtShopItem : null;
onPlayerBoughtShopItem = function (id, category, key, item, input) {
  if (category === N17.walletCategory) {
    n17_wallet(id);
    return;
  }
  if (category !== N17.ownerCategory) {
    if (n17_shopBought) return n17_shopBought(id, category, key, item, input);
    return;
  }
  if (!shOwner(id)) return;
  try {
    if (key === "status") {
      fStatus(id);
    } else if (key === "plan") {
      playerCommand(id, "game plan");
    } else if (key === "build") {
      if (!FN.plan) throw Error("No finished read-only plan.");
      N17.players[id].confirmToken = FN.plan.token;
      n17_item(
        id,
        N17.ownerCategory,
        "confirmBuild",
        "CONFIRM DISPOSABLE BUILD",
        "This writes the staged campaign into the scanned disposable site. Never use your installed Shelter world.",
        "CONFIRM DISPOSABLE",
      );
      api.openShop(id, false, N17.ownerCategory, true);
    } else if (key === "confirmBuild") {
      if (!FN.plan || !N17.players[id] || N17.players[id].confirmToken !== FN.plan.token)
        throw Error("Plan changed or confirmation expired. Review Build again.");
      N17.players[id].confirmToken = null;
      playerCommand(id, "game build CONFIRM DISPOSABLE " + FN.plan.token);
    } else if (key === "practice") {
      if (
        ["tutorial", "skill", "hornet", "ending", "zip", "route", "dialogue", "map", "hud"].indexOf(
          input,
        ) < 0
      )
        throw Error("Select a valid practice entry.");
      n15_test(GL.p, input);
    } else if (key === "testend") {
      n15_testEnd(GL.p);
    } else if (key === "hubgame" || key === "hublobby") {
      var text = String(input || "").trim();
      if (!text || text.length > 128 || /[\r\n]/.test(text))
        throw Error("Enter an actual destination,1–128 characters.");
      if (key === "hubgame") N16_CONFIG.returnGame = text;
      else N16_CONFIG.returnLobby = text;
      n17_saveConfig();
    } else if (key === "map") {
      if (GL.p) fMapOpen(GL.p);
    } else if (["resume", "play", "retry", "leave", "cancel"].indexOf(key) >= 0)
      playerCommand(id, "game " + key);
    n17_owner(id);
    if (typeof api.sendOverShopInfo === "function")
      api.sendOverShopInfo(id, "Control handled. Check status / the world before repeating.");
  } catch (err) {
    if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, String(err));
    else shMsg(id, String(err));
  }
};
var n17_shopToggle = typeof onPlayerToggledShopMenu === "function" ? onPlayerToggledShopMenu : null;
onPlayerToggledShopMenu = function (id, open) {
  if (n17_shopToggle) n17_shopToggle(id, open);
  if (open) {
    n17_wallet(id);
    if (shOwner(id)) n17_owner(id);
  }
};
var n17_buttons = glButtons;
glButtons = function () {
  var b = n17_buttons().filter(function (q) {
    return q.id !== "gl_chapter15";
  });
  b.push({
    id: "gl_panel17",
    keycode: "KeyB",
    icon: "Book",
    description: GL.p && shOwner(GL.p.id) ? "Owner controls / Coins" : "Coins / wallet",
  });
  return b;
};
var n17_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  if (b === "gl_chapter15") return;
  if (b === "gl_panel17") {
    n17_panel(id);
    return;
  }
  return n17_press(id, b);
};
var n17_mapPump = n11_mapPump;
n11_mapPump = function (p) {
  n17_mapPump(p);
};
var n17_playerTick = glTickPlayer;
glTickPlayer = function (p) {
  n17_playerTick(p);
  if (GL.p !== p || FN.job || p.dead) return;
  if (
    p.run.finished13 &&
    !p.run.coinPaid16 &&
    !p.run.practice15 &&
    !p.run.invalidRecord13 &&
    SH.tick % 20 === 0 &&
    (p.run.coinRetries17 || 0) < 5
  ) {
    p.run.coinRetries17 = (p.run.coinRetries17 || 0) + 1;
    p.run.rewardText16 = n16_pay(p);
  }
};
var n17_tick = tick;
tick = function () {
  n17_tick();
  if (++N17.boot % 20 === 1) n21_boot();
};
null;
SH_META.version = "hollowreach18-thread-atlas";
var N18 = { pending: null };
function n18_rooms() {
  return F_ROOMS.map(function (r, i) {
    return { index: i, label: ("0" + (i + 1)).slice(-2) + " · " + r.name };
  });
}
function n18_teleport(id, index) {
  if (!shOwner(id)) throw Error("Owner only.");
  if (!GL.p || GL.p.id !== id || !FN.allReady || FN.job)
    throw Error("Enter the prepared campaign; wait for any transfer to finish.");
  if (!Number.isInteger(index) || index < 0 || index >= F_ROOMS.length)
    throw Error("Unknown numbered room.");
  if (!N15.practice) n15_test(GL.p, "hud");
  N18.pending = { id: id, index: index };
  shMsg(
    id,
    "OWNER ROOM INSPECTION · UNRANKED · " +
      n18_rooms()[index].label +
      " · Return from practice restores your campaign.",
  );
}
var n18_owner = n17_owner;
n17_owner = function (id) {
  n18_owner(id);
  if (!shOwner(id) || typeof api.createShopItemForPlayer !== "function") return;
  var list = n18_rooms().map(function (r) {
    return r.label;
  });
  n17_item(
    id,
    N17.ownerCategory,
    "room18",
    "Teleport · numbered rooms",
    "Inspect any of32 prepared rooms, including the opening. Isolated practice only: no coins, rankings or normal progress overwrite. Return from practice restores your original location/run.",
    "Teleport",
    { type: "dropdown", dropdownOptions: list, initialValue: list[0] },
  );
  n17_item(
    id,
    N17.ownerCategory,
    "analysis18",
    "Example run analysis",
    "Illustrative statistics, not a recorded clear. No payment or result submission.",
    "View example",
  );
};
var n18_bought = onPlayerBoughtShopItem;
onPlayerBoughtShopItem = function (id, category, key, item, input) {
  if (category === N17.ownerCategory && (key === "room18" || key === "analysis18")) {
    if (!shOwner(id)) return;
    try {
      if (key === "analysis18") {
        if (!GL.p || GL.p.id !== id) throw Error("Enter campaign first.");
        n18_example(GL.p);
      } else {
        var list = n18_rooms(),
          i = list.findIndex(function (q) {
            return q.label === input;
          });
        n18_teleport(id, i);
      }
    } catch (err) {
      if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, String(err));
    }
    return;
  }
  return n18_bought(id, category, key, item, input);
};
var n18_tick = tick;
tick = function () {
  n18_tick();
  var q = N18.pending;
  if (!q || FN.job || FN.stopped) return;
  N18.pending = null;
  var p = GL.p;
  if (!p || p.id !== q.id || !shOwner(q.id) || !N15.practice || !p.run.practice15) return;
  N15.selecting = true;
  try {
    n11_closeUI(p);
    fRequest(
      q.index,
      F_ROOMS[q.index].id === "opening_scene" ? 20 : Math.min(7, F_ROOMS[q.index].w - 2),
      false,
    );
  } finally {
    N15.selecting = false;
  }
};

function n15_testEnd(p) {
  N18.pending = null;
  var b = N15.practice;
  if (!b || !p || FN.job) throw Error("No returnable practice session, or transfer still active.");
  N15.practice = null;
  FN.run = b.run;
  p.run = b.run;
  p.hp = b.hp;
  p.silk = b.silk;
  p.skill = b.skill;
  p.abilities = b.abilities;
  p.silkReady = SH.tick + b.skillWait;
  p.chargeReady = SH.tick + b.chargeWait;
  N15.selecting = true;
  try {
    fRequest(b.room, b.x, false);
  } finally {
    N15.selecting = false;
  }
  p.testPending15 = null;
}
var n18_leave = fLeave;
fLeave = function (id) {
  if (N18.pending && N18.pending.id === id) N18.pending = null;
  return n18_leave(id);
};
function n18_next(p) {
  if (!p || !p.menu || p.menu.page !== p.menu.pages.length - 1 || p.menu.options.length < 2) return;
  if (p.nextOption18 !== undefined && SH.tick - p.nextOption18 < 3) return;
  p.nextOption18 = SH.tick;
  p.menu.selected = (p.menu.selected + 1) % p.menu.options.length;
  p.menu.revealUntil15 = 0;
  p.menu.reveal = false;
  glHud(p);
  s03Buttons(p);
}
var n18_buttons = glButtons;
glButtons = function () {
  var b = n18_buttons(),
    p = GL.p;
  if (p && p.menu && p.menu.options.length > 1 && p.menu.page === p.menu.pages.length - 1)
    b.push({ id: "gl_next18", keycode: "KeyN", icon: "arrow-right", description: "Next option" });
  return b;
};
var n18_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  if (b === "gl_next18") {
    if (GL.p && GL.p.id === id) n18_next(GL.p);
    return;
  }
  return n18_press(id, b);
};
var n18_mapBox = fMapBox;
fMapBox = function (p, at, size, col, texture, uv, fixed) {
  if (size[0] === 1.28 && size[1] === 0.76) texture = null;
  return n18_mapBox(p, at, size, col, texture, uv, fixed);
};
fMapLinks = function () {
  return [];
};
var n18_mapOpen = fMapOpen;
fMapOpen = function (p) {
  var closing = p && p.map,
    oldLine = fMapLine;
  fMapLine = function () {};
  try {
    n18_mapOpen(p);
  } finally {
    fMapLine = oldLine;
  }
  if (!p || !p.map || closing) return;
  S03_MAP_SCALE = 0.52;
  p.map.brand18 = "THREAD ATLAS";
  for (var i = 0; i < p.map.items.length; i++) {
    var q = p.map.items[i];
    q.nativeOpts.width *= 0.52 / 0.7;
    q.nativeOpts.height *= 0.52 / 0.7;
    if (q.region17 !== undefined) {
      q.nativeOpts.diffuseColor = q.locked17 ? [45, 62, 70] : [63, 128, 119];
      q.nativeOpts.emissiveColor = [4, 8, 9];
    }
  }
  glHud(p);
};
var n18_mapPump = n11_mapPump;
n11_mapPump = function (p) {
  n18_mapPump(p);
  if (!p.map) return;
  for (var i = 0; i < p.map.items.length; i++) {
    var q = p.map.items[i];
    if (q.id === null || q.region17 === undefined || q.label18) continue;
    try {
      var number = ("0" + (q.region17 + 1)).slice(-2);
      api.setOtherEntitySettings(p.id, q.id, {
        multilineTextBox: {
          content: [
            {
              str: number,
              style: {
                fontSize: ".65em",
                fontWeight: "bold",
                color: q.locked17 ? "#c7b789" : "#e5fff4",
              },
            },
          ],
          backgroundColor: "rgba(12,27,32,0.85)",
          visibleThroughWalls: false,
        },
      });
      q.label18 = true;
    } catch (err) {
      glWarn("Atlas numbers: " + err);
    }
  }
};
fMapHud = function (p) {
  var m = p.map,
    r = F_ROOMS[m.selected],
    open = !!p.run.visited[r.id],
    number = ("0" + (m.selected + 1)).slice(-2);
  glOption(
    p,
    "RightInfoText",
    [
      s03Text("THREAD ATLAS\n", "#e4c783", "1em"),
      s03Text("ALL31 REGIONS · BOTH CHAPTERS\n\n", "#9aadae", ".65em"),
      s03Text(number + " · " + r.name + "\n\n", "#e7f1e9", ".95em"),
      s03Text(
        (open ? (m.selected === FN.room ? "YOU ARE HERE" : "EXPLORED") : "LOCKED · UNVISITED") +
          "\n\n" +
          (open ? n15_objective(p) : "Reach this region through the campaign to unlock it.") +
          "\n\nTOP TWO ROWS · CHAPTER I\nBOTTOM TWO · CHAPTER II\nTeal = explored · Gold lock = unvisited\n16 = opening (owner inspection)\n\nJ / K · Region details\nQ · Close · World live",
        "#b5cbc1",
        ".76em",
      ),
    ],
    false,
  );
  glOption(p, "middleTextUpper", "THREAD ATLAS ·31 REGIONS", false);
  glOption(p, "middleTextLower", "J / K · Select numbered region   Q · Close", false);
  s03Dialogue(p, null, null);
};
function n18_example(p) {
  var sample = {
    run: {
      activeTicks: 34640,
      finishTicks13: 34640,
      deaths13: 2,
      stats16: { needleSwings: 146, needleHits: 109, damage: 180, skillCasts: 24, charges: 8 },
      discoveries: { spindle: true, archive: true },
      bellReward13: true,
      defeated: { 1: true, 2: true, 3: true, 7: true, 8: true },
      rewardText16: "EXAMPLE ·125 COINS PROJECTED · NO PAYMENT",
    },
  };
  fMenu(
    "RUN ANALYSIS · EXAMPLE",
    "Illustrative completed run, not an actual playthrough. Your real run, wallet and ranking are unchanged. Read the analysis panel.",
    [{ text: "Close example", action: "close" }],
  );
  if (p.menu) p.menu.example18 = n16_summary(sample);
  glHud(p);
}
var n18_hud = glHud;
glHud = function (p) {
  n18_hud(p);
  if (!p) return;
  var m = p.menu;
  if (m && m.options.length > 1 && m.page === m.pages.length - 1)
    glOption(p, "middleTextLower", "E · Select   N · Next option   Q · Close", false);
  if (m && m.example18)
    glOption(
      p,
      "RightInfoText",
      [s03Text("ILLUSTRATIVE EXAMPLE\n\n" + m.example18, "#dfebdf", ".88em")],
      false,
    );
};
null;
SH_META.version = "hollowreach21-lifecycle-polish+51picks";
var N19 = { batch: 0, queued: {}, currency: "hollowreach_coins", introIds: {} };
function n19_now() {
  return typeof api.now === "function" ? api.now() : Date.now();
}


// ============================ 40 · UI CHOKE POINT ============================
// Every HUD writer in this file funnels through glOption(). Filtering here fixes all
// fourteen of them at once instead of chasing each call site.
function u40_plain(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (!Array.isArray(v)) return v.str !== undefined ? String(v.str) : "";
  var t = "";
  for (var i = 0; i < v.length; i++) {
    var e = v[i];
    if (typeof e === "string") t += e;
    else if (e && e.str !== undefined) t += e.str;
  }
  return t;
}
// The right panel was a paragraph: room, divider, enemies, door, skill block, lesson,
// three key hints and a run timer. Keep the three facts and drop the rest.
function u40_side(v) {
  if (!v || typeof v.icon !== "undefined") return v;      // icon-only panel: not ours to trim
  var txt = u40_plain(v);
  if (!txt || txt.length < 2) return v;
  var lines = txt.split("\n"), keep = [];
  for (var i = 0; i < lines.length; i++) {
    var L = lines[i], t = L.trim();
    if (!t) { if (keep.length && keep[keep.length - 1] !== "") keep.push(""); continue; }
    if (/^[\u2500-\u257F_=\-\u00b7.\s]+$/.test(t)) continue;          // divider rails
    if (/^[WASDQEJKXZPUL]\s*\/\s*[WASDQEJKXZPUL]\b/i.test(t)) continue; // "W / S \u00b7 Aim"
    if (/^[WASDQEJKXZPUL]\s*[\u00b7:]\s/i.test(t)) continue;            // "Q \u00b7 Map"
    if (/^RUN\s/i.test(t)) continue;
    if (/Earned after/i.test(t)) continue;
    if (/^PRESS\b/i.test(t)) continue;
    keep.push(t.replace(/^[\u25c7\u25c6\u2726\u2727\u25c8]\s*/, ""));
  }
  var out = [], blank = false;
  for (var j = 0; j < keep.length; j++) {
    if (keep[j] === "") { if (!blank && out.length) { out.push(""); blank = true; } continue; }
    blank = false; out.push(keep[j]);
  }
  if (out.length > 4) out = out.slice(0, 4);
  return out.length ? [s03Text(out.join("\n"), "#d5decd", "0.74em")] : v;
}
// Four of the seven left buttons were the same gear glyph, because gl_up / gl_down /
// gl_map are keyboard-only and gl_rest falls back to "gear". And with skills retired
// (build 39) Dash and Bind are dead keys. Emit what exists; drop the rest.

// The reference card is two lines: a title and a subtitle, out of one text node.
// The client renders `description` as a single string, so the newline is the whole trick —
// CSS does the rest with ::first-line.
var U41_TITLE = {
  gl_attack: "Needle", gl_dash: "Dash", gl_bind: "Bind", gl_rest: "Interact",
  gl_silk: "Silk", gl_charge: "Charge", gl_jump: "Jump",
  gl_up: "Aim up", gl_down: "Pogo", gl_map: "Map"
};
var U41_SUB = {
  gl_attack: "fire a thread", gl_dash: "dash forward", gl_bind: "bind a soul",
  gl_rest: "use \u00b7 continue", gl_silk: "spend 1 silk", gl_charge: "hold \u00b7 release",
  gl_jump: "off the line",
  gl_up: "needle up", gl_down: "aim down · pogo", gl_map: "live map"
};
var U47_OWN = {
  "Needle": 1, "Dash": 1, "Bind": 1, "Interact": 1, "Aim Needle up": 1,
  "Aim Needle down / pogo": 1, "Live map": 1, "E \u00b7 Continue": 1
};
function u41_desc(b) {
  if (!b || !b.id || !U41_TITLE[b.id]) return;
  var d = String(b.description || "");
  if (d.indexOf("\n") >= 0) return;                       // already shaped
  if (!U47_OWN[d] &&
      !/^(?:[A-Z]|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Space)\s*\u00b7\s*/.test(d)) return;
  var sub = U41_SUB[b.id] || "";
  d = d.replace(/^[A-Z]\s*\u00b7\s*/, "");                 // the key is on the badge already
  var low = d.toLowerCase();
  if (low.indexOf("set checkpoint") >= 0) sub = "set checkpoint";
  else if (low.indexOf("continue") >= 0) sub = "continue";
  else if (!sub && d && d.length <= 24 && d.toLowerCase() !== U41_TITLE[b.id].toLowerCase())
    sub = d.charAt(0).toLowerCase() + d.slice(1);
  b.description = U41_TITLE[b.id] + (sub ? "\n" + sub : "");
}

// The client draws a bare name as a Font Awesome glyph and an ITEM name as that item's sprite.
// "Artisan Shears" and "Book" were the item branch, and in game they came back as a missing-
// texture checkerboard and a brown blob. So the three buttons that were on the item branch are
// pinned to glyphs here — one table, checked at the choke point every button array passes.
var U49_ICON = {
  gl_attack: "wand",
  gl_dash: "wind",
  gl_bind: "heart-pulse",
  gl_rest: "hand-pointer",     // in play; the opening scene overrides it below
  gl_up: "chevron-up",
  gl_down: "chevron-down",
  gl_map: "map-location-dot",
  gl_panel17: "book-open",     // owner controls
  gl_tutorial19: "map-signs",  // chapter / tutorial menu
  gl_chapter15: "map-signs",
  n26_leave: "door-closed"
};
// The opening scene's only two buttons share ids with Interact and Live map but mean something
// else, so they are the one place where the pick depends on what the button is doing.
var U51_INTRO = {
  gl_rest: "chevrons-right"    // "Skip opening"
};
// Item names seen in game as sprites rather than glyphs, and what each becomes:
//   Artisan Shears -> map-location-dot   (gl_map; the per-id pin above is the same answer)
//   Book           -> book               (owner controls)
//   Knight Sword   -> bullseye           (charge)
//   Heal Potion    -> heart              (bind's alternate)
//   Shears / Diamond Sword -> star       (silk)
var U50_ITEM = {
  "Artisan Shears": "map-location-dot",
  "Book": "book",
  "Knight Sword": "bullseye",
  "Heal Potion": "heart",
  "Shears": "star",
  "Diamond Sword": "star"
};
function u49_icon(b) {
  if (!b) return;
  var intro = !!(b.id && U51_INTRO[b.id] && /^skip\b/i.test(String(b.description || "")));
  if (intro) b.icon = U51_INTRO[b.id];
  else if (b.id && U49_ICON[b.id]) b.icon = U49_ICON[b.id];
  else if (typeof b.icon === "string" && U50_ITEM[b.icon]) b.icon = U50_ITEM[b.icon];
}
function u40_buttons(p, v) {
  if (!Array.isArray(v)) return v;
  var out = [], seen = {};
  for (var i = 0; i < v.length; i++) {
    var b = v[i];
    if (!b) continue;
    if (b.id) { if (seen[b.id]) continue; seen[b.id] = 1; }
    // 45: no more dropping. glDash() and glBind() were never ability-gated, so cutting their
    // buttons in 40 removed two live controls. Only the identical "gear" duplicates go.
    if (b.icon === "gear") continue;
    u49_icon(b);
    u41_desc(b);
    out.push(b);
  }
  return out;
}
function glOption(p, k, v, critical) {
  if (k === "RightInfoText") v = u40_side(v);
  if (k === "customButtons") v = u40_buttons(p, v);
  if (
    N19.batch &&
    [
      "middleTextTop",
      "middleTextUpper",
      "middleTextLower",
      "RightInfoText",
      "dialogue",
      "customButtons",
    ].indexOf(k) >= 0
  ) {
    N19.queued[p.id + ":" + k] = { p: p, k: k, v: v, critical: critical };
    return;
  }
  if (
    [
      "middleTextTop",
      "middleTextUpper",
      "middleTextLower",
      "RightInfoText",
      "dialogue",
      "customButtons",
    ].indexOf(k) >= 0
  ) {
    delete N19.queued[p.id + ":" + k];
    return n20_send(p, k, v, critical);
  }
  if (!Object.prototype.hasOwnProperty.call(p.opts, k)) p.opts[k] = { v: api.getClientOption(p.id, k) };
  var hud =
    k === "middleTextTop" ||
    k === "middleTextUpper" ||
    k === "middleTextLower" ||
    k === "RightInfoText";
  p.hudKeys = p.hudKeys || {};
  p.hudPlain = p.hudPlain || {};
  var key = JSON.stringify(v);
  if (hud && p.hudKeys[k] === key) return;
  try {
    var value = hud && p.hudPlain[k] ? fPlain(v) : v,
      result = api.setClientOption(p.id, k, value);
    if (result === false) throw Error("Option returned false: " + k);
    if (hud) p.hudKeys[k] = key;
  } catch (e) {
    if (hud) {
      p.hudPlain[k] = true;
      try {
        api.setClientOption(p.id, k, fPlain(v));
        p.hudKeys[k] = key;
      } catch (other) {
        glWarn("HUD " + k + ": " + other);
      }
    } else {
      if (critical) throw e;
      glWarn(k + ": " + e);
    }
  }
}
function n19_flush() {
  var list = N19.queued;
  N19.queued = {};
  for (var k in list) {
    var q = list[k];
    if (GL.p !== q.p) continue;
    try {
      if (n20_send(q.p, q.k, q.v, q.critical) === false) N19.queued[k] = q;
    } catch (err) {
      N19.queued[k] = q;
      glWarn("UI retry " + q.k + ": " + err);
    }
  }
}
fMapOpen = function (p) {
  if (
    !p ||
    p.dead ||
    FN.job ||
    ["intro", "introprep", "bossintro", "loading", "zip"].indexOf(p.mode) >= 0
  )
    return;
  if (p.map) {
    fMapClose(p);
    return;
  }
  n11_closeUI(p);
  glCancel(p, "map");
  p.keys = {};
  p.mapOpened13 = true;
  p.map = {
    known: fMapKnown(),
    selected: FN.room === 15 ? 0 : FN.room,
    parts: [],
    items: [],
    mode: p.mode,
    fallback: true,
    text19: true,
  };
  glHud(p);
  s03Buttons(p);
};

function fMapClose(p) {
  var was = p && p.map;
  if (was && was.text19) {
    p.map = null;
    p.motionSig = null;
    if (p.mapOpened13) f04Tutorial(p).map13 = true;
    glHud(p);
    s03Buttons(p);
    return;
  }
  if (!p || !p.map) return;
  var m = p.map;
  p.map = null;
  for (var i = 0; i < m.parts.length; i++) {
    shTry(
      (function (id) {
        return function () {
          api.removeFollowingEntityFromPlayer(p.id, id);
        };
      })(m.parts[i]),
    );
    brDelete(m.parts[i]);
  }
  glOption(p, "playerZoom", p.cameraD || 8, false);
  glOption(p, "zoomOutDistance", p.cameraD || 8, false);
  glHud(p);
  s03Buttons(p);
}
fMapSelection = function () {};
fMapHud = function (p) {
  var m = p.map,
    out = [s03Text("THREAD ATLAS\n", "#e5ca83", ".85em")];
  for (var ch = 1; ch <= 2; ch++) {
    out.push(s03Text("\nCHAPTER " + (ch === 1 ? "I" : "II") + "\n", "#a0bdb4", ".70em"));
    for (var i = 0; i < F_ROOMS.length; i++) {
      var r = F_ROOMS[i];
      if (r.id === "opening_scene" || r.chapter !== ch) continue;
      var seen = !!p.run.visited[r.id];
      out.push(
        s03Text(
          (m.selected === i ? "› " : "  ") +
            ("0" + (i + 1)).slice(-2) +
            " " +
            r.name +
            (i === FN.room ? " ◀" : seen ? "" : " [LOCK]") +
            "\n",
          seen ? "#dfede5" : "#96a3a5",
          ".62em",
        ),
      );
    }
  }
  glOption(p, "RightInfoText", out, false);
  glOption(p, "middleTextUpper", "", false);
  glOption(p, "middleTextLower", [s03Text("J / K · Select    Q · Close", "#b8cfc3", ".60em")], false);
  s03Dialogue(p, null, null);
};
var n19_hud = glHud;
glHud = function (p) {
  if (!p) return;
  N19.batch++;
  try {
    n19_hud(p);
    if (p.map) {
      fMapHud(p);
      return;
    }
    var m = p.menu,
      r = F_ROOMS[FN.room];
    glOption(
      p,
      "middleTextUpper",
      p.completeWall19 > n19_now()
        ? [s03Text("CAMPAIGN COMPLETE\n" + n15_time(p.run.finishTicks13), "#f0dcaa", ".85em")]
        : [],
      false,
    );
    if (!m) {
      var out = [
        s03Text(n15_chapter(r) + "\n" + r.name + "\n\n", "#d4d8bd", ".76em"),
        s03Text(
          (p.run.finished13
            ? p.mode === "completion21"
              ? "THE EXIT IS OPEN\nThe survivors wait beyond the door."
              : n21_survivorText(p)
            : n15_objective(p)) + "\n\n",
          "#c3d6ce",
          ".73em",
        ),
      ];
      if (p.run.defeated[1])
        out.push(
          s03Text(
            "Z · " +
              (!p.skill
                ? "CHOOSE SKILL AT CHECKPOINT"
                : (p.skill === "spear" ? "SILKSPEAR" : "SILK SNARE") +
                  " · 2 SILK · " +
                  (SH.tick < p.silkReady ? Math.ceil((p.silkReady - SH.tick) / 20) + "s" : "READY")) +
              "\n",
            "#e2d8b9",
            ".72em",
          ),
        );
      if (p.run.defeated[3])
        out.push(
          s03Text(
            "X · CHARGE · 4 SILK · " +
              (SH.tick < p.chargeReady ? Math.ceil((p.chargeReady - SH.tick) / 20) + "s" : "READY") +
              "\n",
            "#e2d8b9",
            ".72em",
          ),
        );
      out.push(
        s03Text(
          "\nL · BIND · 5 SILK\n" +
            n15_milestones(p) +
            " / 5 GUARDIANS\n" +
            (p.run.practice15 ? "PRACTICE · UNRANKED\n" : "") +
            "Q · Atlas",
          "#a6bdb1",
          ".70em",
        ),
      );
      glOption(p, "RightInfoText", out, false);
    }
    if (m) {
      var last = m.page === m.pages.length - 1,
        choices =
          last && m.options.length > 1
            ? "\n› " +
              n22_choice(m.options[m.selected].text) +
              " [" +
              (m.selected + 1) +
              "/" +
              m.options.length +
              "]"
            : "";
      var footer =
        "\nE " +
        (last ? "Confirm" : "Next " + (m.page + 1) + "/" + m.pages.length) +
        (last && m.options.length > 1 ? " · J Choose" : "") +
        " · Q Close";
      s03Dialogue(p, m.title, m.pages[m.page] + choices + footer, "soft", false);
      glOption(p, "middleTextLower", "", false);
      if (m.example18) glOption(p, "RightInfoText", [s03Text(m.example18, "#d5e5d9", ".72em")], false);
      else if (m.analysis19)
        glOption(p, "RightInfoText", [s03Text(n16_summary(p), "#d5e5d9", ".72em")], false);
      else glOption(p, "RightInfoText", "", false);
    }
  } finally {
    N19.batch--;
    if (!N19.batch) n19_flush();
  }
};
var n19_buttons = glButtons;
glButtons = function () {
  var b = n19_buttons().filter(function (q) {
      return q.id !== "gl_next18";
    }),
    p = GL.p;
  if (p && p.menu) {
    b = b.filter(function (q) {
      return q.id !== "gl_attack";
    });
    if (p.menu.options.length > 1 && p.menu.page === p.menu.pages.length - 1)
      b.push({ id: "gl_next19", keycode: "KeyJ", icon: "arrow-right", description: "Next option" });
  }
  return b;
};
var n19_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  var p = GL.p;
  if (p && p.id === id && p.menu && (b === "gl_next19" || b === "gl_attack")) {
    n18_next(p);
    return;
  }
  if (b === "gl_next18") return;
  if (p && p.id === id && b === "gl_map" && p.map) {
    fMapClose(p);
    return;
  }
  return n19_press(id, b);
};
var n19_pick = fMenuPick;
fMenuPick = function (p) {
  var o = p && p.menu && p.menu.page === p.menu.pages.length - 1 && p.menu.options[p.menu.selected];
  if (o && o.action === "skip19") {
    var t = f04Tutorial(p);
    for (var i = 0; i < N13_LESSONS.length; i++) t[N13_LESSONS[i][0]] = true;
    t.done = true;
    t.skipped19 = true;
    p.tutorialSeen19 = null;
    n11_closeUI(p);
    glHud(p);
    return;
  }
  if (o && o.action === "practice19") {
    n11_closeUI(p);
    return;
  }
  return n19_pick(p);
};
function n19_tutorial(p) {
  if (p.dead || p.map || p.menu || p.mode !== "roam" || FN.job) return;
  var l = n13_lesson(p);
  if (!l || p.tutorialSeen19 === l[0]) return;
  p.tutorialSeen19 = l[0];
  fMenu(
    "THE WITNESS · " +
      (N13_LESSONS.findIndex(function (q) {
        return q[0] === l[0];
      }) +
        1) +
      " / 8",
    l[1] + (l[0] === "map13" ? " Open the atlas with Q, then close it with Q." : ""),
    [
      { text: "Practise this lesson", action: "practice19" },
      { text: "Skip tutorial", action: "skip19" },
    ],
  );
}
var n19_owner = n17_owner;
n17_owner = function (id) {
  n19_owner(id);
  if (!shOwner(id) || typeof api.createShopItemForPlayer !== "function") return;
  n21_item(id, N17.ownerCategory, "room18", {
    image: "Book",
    cost: 0,
    canBuy: false,
    hidden: true,
    customTitle: "Retired dropdown",
  });
  for (var i = 0; i < F_ROOMS.length; i++)
    n17_item(
      id,
      N17.ownerCategory,
      "room19_" + i,
      ("0" + (i + 1)).slice(-2) + " · " + F_ROOMS[i].name,
      "Owner inspection · unranked · Return from practice restores your campaign.",
      "Teleport",
    );
};
n18_teleport = function (id, index) {
  if (!shOwner(id)) throw Error("Owner only.");
  var p = GL.p;
  if (!p || p.id !== id || !FN.allReady || FN.job || !Number.isInteger(index) || !F_ROOMS[index])
    throw Error("Enter a prepared campaign and wait for any active transfer.");
  N18.pending = null;
  if (!N15.practice)
    N15.practice = {
      run: FN.run,
      room: FN.room,
      x: glAt(p)[0],
      hp: p.hp,
      silk: p.silk,
      skill: p.skill,
      abilities: p.abilities,
      skillWait: Math.max(0, p.silkReady - SH.tick),
      chargeWait: Math.max(0, p.chargeReady - SH.tick),
    };
  FN.run = {
    visited: {},
    defeated: { 1: true, 2: true, 3: true, 7: true },
    cleared: {},
    discoveries: { spindle: true },
    checkpoint: { room: F_ROOMS[index].id, x: 7 },
    intro: true,
    activeTicks: 0,
    tutorial: { done: true },
    lessons13: {},
    practice15: true,
    invalidRecord13: true,
    deaths13: 0,
  };
  p.run = FN.run;
  p.hp = 100;
  p.silk = 9;
  p.skill = "spear";
  p.abilities = false; // SKILLS REMOVED (39)
  p.testPending15 = null;
  N15.selecting = true;
  try {
    fRequest(index, F_ROOMS[index].id === "opening_scene" ? 20 : 7, false);
  } finally {
    N15.selecting = false;
  }
};
var n19_bought = onPlayerBoughtShopItem;
onPlayerBoughtShopItem = function (id, cat, key, item, input) {
  if (cat === N17.ownerCategory && /^room19_\d+$/.test(key)) {
    if (!shOwner(id)) return;
    try {
      n18_teleport(id, Number(key.slice(7)));
    } catch (err) {
      if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, String(err));
    }
    return;
  }
  return n19_bought(id, cat, key, item, input);
};
var n19_legacyBalance = n17_balance;
function n19_currency(id) {
  if (typeof api.getCurrencyAmount !== "function" || typeof api.setCurrency !== "function") return null;
  try {
    var n = api.getCurrencyAmount(id, N19.currency);
    if (n === null || n === undefined) {
      var legacy = n19_legacyBalance(id);
      if (legacy === null) return null;
      if (typeof api.getPlayerDbValue === "function" && n20_ledger(id).receipts.length) {
        N20.errors[id] = "NATIVE CURRENCY MISSING · REVIEW REQUIRED";
        return null;
      }
      api.setCurrency(id, N19.currency, {
        amount: legacy,
        icon: "coins",
        iconColour: "#e3bd62",
        persistent: true,
      });
      n = api.getCurrencyAmount(id, N19.currency);
    }
    return Number.isSafeInteger(n) && n >= 0 ? n20_recover(id, n) : null;
  } catch (err) {
    N20.errors[id] = String(err);
    return null;
  }
}
n17_balance = n19_currency;
var N20 = { locks: {}, errors: {}, rewardKey: "hollowreach19_rewards_v1" };
function n20_eligible(r) {
  return (
    !!r &&
    !r.practice15 &&
    !r.invalidRecord13 &&
    r.finished13 &&
    r.exitCompleted19 &&
    r.defeated &&
    [1, 2, 3, 7, 8].every(function (k) {
      return !!r.defeated[k];
    }) &&
    typeof r.runId16 === "string" &&
    r.runId16.length > 0
  );
}
function n20_ledger(id) {
  var raw = api.getPlayerDbValue(id, N20.rewardKey),
    l =
      raw === null || raw === undefined
        ? { receipts: [], serialized20: true }
        : JSON.parse(String(raw)),
    seen = {};
  if (
    !l ||
    !Array.isArray(l.receipts) ||
    l.receipts.length > 64 ||
    l.receipts.some(function (v) {
      if (
        !v ||
        typeof v.id !== "string" ||
        !v.id ||
        seen[v.id] ||
        !Number.isSafeInteger(v.amount) ||
        v.amount < 0 ||
        !Number.isSafeInteger(v.before) ||
        v.before < 0 ||
        !Number.isSafeInteger(v.target) ||
        v.target !== v.before + v.amount ||
        typeof v.done !== "boolean"
      )
        return true;
      seen[v.id] = true;
      return false;
    })
  )
    throw Error("REWARD DATA INVALID");
  for (var i = 1; i < l.receipts.length; i++)
    if (l.receipts[i].before !== l.receipts[i - 1].target)
      throw Error("HISTORICAL REWARD CHAIN REVIEW REQUIRED");
  var pending = l.receipts.filter(function (v) {
    return !v.done;
  });
  if (pending.length > 1 || (pending.length && l.receipts[l.receipts.length - 1] !== pending[0]))
    throw Error("HISTORICAL REWARD RECONCILIATION REQUIRED");
  l.serialized20 = true;
  return l;
}
function n20_save(id, l) {
  var value = JSON.stringify(l);
  if (
    api.setPlayerDbValue(id, N20.rewardKey, value) === false ||
    String(api.getPlayerDbValue(id, N20.rewardKey)) !== value
  )
    throw Error("REWARD SAVE UNCONFIRMED");
}
function n20_resolve(id, l, current) {
  var tail = l.receipts[l.receipts.length - 1];
  if (tail && tail.done && current !== tail.target)
    throw Error("WALLET / LEDGER DRIFT REVIEW REQUIRED");
  for (var i = 0; i < l.receipts.length; i++) {
    var r = l.receipts[i];
    if (r.done) continue;
    if (current === r.before) {
      if (api.setCurrencyAmount(id, N19.currency, r.target) === false)
        throw Error("COIN SAVE UNCONFIRMED");
    } else if (current !== r.target) throw Error("REWARD RECONCILIATION REQUIRED");
    current = api.getCurrencyAmount(id, N19.currency);
    if (current !== r.target) throw Error("COIN SAVE UNCONFIRMED");
    r.done = true;
    n20_save(id, l);
  }
  return current;
}
function n20_recover(id, current) {
  if (
    typeof api.getPlayerDbValue !== "function" ||
    typeof api.setPlayerDbValue !== "function" ||
    typeof api.setCurrencyAmount !== "function"
  )
    return current;
  try {
    var n = n20_resolve(id, n20_ledger(id), current);
    delete N20.errors[id];
    return n;
  } catch (err) {
    N20.errors[id] = String(err);
    return null;
  }
}
n16_pay = function (p) {
  var r = p.run;
  if (!n20_eligible(r)) return "PRACTICE / INELIGIBLE · NO COINS";
  if (r.coinPaid16) return "+" + r.coinPaid16 + " COINS · SAVED";
  if (N20.locks[p.id]) return "REWARD RETRY REQUIRED";
  if (
    typeof api.getPlayerDbValue !== "function" ||
    typeof api.setPlayerDbValue !== "function" ||
    typeof api.setCurrencyAmount !== "function"
  )
    return "COIN STORAGE UNAVAILABLE";
  N20.locks[p.id] = true;
  try {
    var current = n19_currency(p.id);
    if (current === null) return "REWARD UNAVAILABLE · " + (N20.errors[p.id] || "STORAGE");
    var ledger = n20_ledger(p.id);
    current = n20_resolve(p.id, ledger, current);
    var rec = ledger.receipts.find(function (q) {
      return q.id === r.runId16;
    });
    if (!rec) {
      rec = {
        id: r.runId16,
        amount: n16_reward(p),
        before: current,
        target: current + n16_reward(p),
        done: false,
      };
      if (!Number.isSafeInteger(rec.target)) return "COIN LIMIT REACHED";
      ledger.receipts = ledger.receipts
        .filter(function (q) {
          return q.done;
        })
        .slice(-63);
      ledger.receipts.push(rec);
      n20_save(p.id, ledger);
    }
    n20_resolve(p.id, ledger, current);
    r.coinPaid16 = rec.amount;
    r.coinAnnounced17 = true;
    N17.wallets[p.id] = api.getCurrencyAmount(p.id, N19.currency);
    glMessage(p.id, "+" + rec.amount + " Coins");
    return "+" + rec.amount + " COINS · SAVED";
  } catch (err) {
    return "COIN SAVE UNCONFIRMED";
  } finally {
    delete N20.locks[p.id];
  }
};
var n19_victory = brVictory;
brVictory = function (p) {
  if (F_ROOMS[FN.room].boss !== 8) return n19_victory(p);
  if (p.boss) bsClear(p);
  p.run.defeated[8] = true;
  p.run.hornetWon19 = true;
  p.run.finished = p.run.finished13 = false;
  p.run.exitCompleted19 = false;
  p.bossIntro04 = null;
  p.mode = "roam";
  p.hp = n13_maxHP(p);
  p.silk = Math.max(5, p.silk);
  p.celebration16 = null;
  p.celebration15 = null;
  p.celebrateUntil13 = 0;
  n11_closeUI(p);
  fDoorLocks(p);
  fMenu(
    "NO CROWN TO CARRY",
    "Veyra lowers her Needle. “I thought a crown would keep them safe.” You leave it where it fell. Beyond the door, people are waiting for one another, not for a ruler. The future she remembers is not the only one you can make.",
  );
};

var n19_request = fRequest;
var n19_queueDoor = n17_queueDoor;
n17_queueDoor = function (p, x) {
  if (F_ROOMS[FN.room].id !== "road" || !p.run.exitCompleted19) return;
  return n19_queueDoor(p, 60);
};
var n19_skin = n13_npcSkinTick;
function n13_npcSkinTick(p) {
  if (!p.npcSkins13) p.npcSkins13 = [];
  if (!p.skinKnown13) p.skinKnown13 = {};
  var styles = {
      shelter: 0,
      refuge: 1,
      spindle: 2,
      reliquary: 3,
      watcher: 3,
      cistern: 1,
      workshop: 2,
      belfry: 1,
    },
    r = F_ROOMS[FN.room];
  for (var i = 0; i < (p.npcIds || []).length; i++) {
    var id = p.npcIds[i];
    if (!p.skinKnown13[id]) {
      p.skinKnown13[id] = true;
      p.npcSkins13.push({
        npc: id,
        defs: HR13.npc(r.id === "road" ? n24_survivorRole(p, id) : styles[r.id] || 0),
        ids: [],
        ready: false,
        failed: false,
      });
    }
  }
  for (var n = 0; n < p.npcSkins13.length; n++) {
    var s = p.npcSkins13[n];
    if (s.ready || s.failed) continue;
    try {
      while (s.ids.length < s.defs.length && (N11.allocTick === FN.t ? N11.allocs : 0) < 6) {
        var d = s.defs[s.ids.length],
          id = n11_createMesh(
            "Box",
            {
              width: d[3],
              height: d[4],
              depth: d[5],
              diffuseColor: d[9] ? [255, 255, 255] : brColor(d[6]),
              texture: d[9] || undefined,
              emissiveColor: [3, 4, 3],
            },
            "",
            undefined,
            p.id,
          );
        if (id === null) break;
        s.ids.push(id);
        p.roomMeshes.push(id);
        api.addFollowingEntityToPlayer(s.npc, id, [d[0], d[1] - 80, d[2]], false);
        if (d[8]) api.setEntityRotation(id, 0, 0, d[8]);
      }
      if (s.ids.length === s.defs.length) {
        var result = api.setPlayerOpacityForOnePlayer(p.id, s.npc, 0);
        if (result === false) throw Error("NPC opacity rejected");
        for (var j = 0; j < s.ids.length; j++) {
          var d = s.defs[j];
          api.removeFollowingEntityFromPlayer(s.npc, s.ids[j]);
          api.addFollowingEntityToPlayer(s.npc, s.ids[j], [d[0], d[1], d[2]], false);
        }
        s.ready = true;
        n11_prompt(p, s.ids[2], "Speak to the traveller", null);
      }
    } catch (e) {
      s.failed = true;
      shTry(
        (function (id) {
          return function () {
            api.setPlayerOpacityForOnePlayer(p.id, id, 1);
          };
        })(s.npc),
      );
      for (var k = 0; k < s.ids.length; k++) {
        shTry(
          (function (npc, id) {
            return function () {
              api.removeFollowingEntityFromPlayer(npc, id);
            };
          })(s.npc, s.ids[k]),
        );
        brDelete(s.ids[k]);
        var index = p.roomMeshes.indexOf(s.ids[k]);
        if (index >= 0) p.roomMeshes.splice(index, 1);
      }
      s.ids = [];
      glWarn("Native NPC appearance retained: " + e);
    }
  }
}

n15_results = function (p) {
  fMenu(
    "YOUR JOURNEY",
    n15_time(p.run.finishTicks13 || p.run.activeTicks) +
      " · " +
      n15_grade(p) +
      "\n" +
      (p.run.rewardText16 || "") +
      "\nYour saved coins appear in the native currency HUD.",
    [
      { text: "Review run analysis", action: "analysis16" },
      { text: "Close", action: "close" },
    ],
  );
};

function fIntroStart(p) {
  p03_fIntroStart(p);
  if (!p.introFrame) return;
  for (var t = 0; t <= 20; t += 2) {
    var fr = moonSceneLite(t, MW_GUARD, MW_HERO);
    for (var i = 0; i < p.introFrame.length; i++) {
      var d = p.introFrame[i],
        q = fr[i];
      if (!d.stable19 && q && q.visible && q.w > 0.001 && q.h > 0.001 && q.d > 0.001) {
        d.w = q.w;
        d.h = q.h;
        d.d = q.d;
        d.stable19 = true;
      }
    }
  }
}

function n11_updateMesh(id, kind, opts) {
  if (N19.introIds[id]) return;
  return api.updateMeshEntity(id, kind, n11_opts(kind, opts));
}

function fIntroTick(p) {
  p03_fIntroTick(p);
  for (var i = 0; i < (p.introParts || []).length; i++) N19.introIds[p.introParts[i].id] = true;
}
var n19_introClear = fIntroClear;
fIntroClear = function (p) {
  for (var i = 0; i < (p.introParts || []).length; i++) delete N19.introIds[p.introParts[i].id];
  return n19_introClear(p);
};
var n19_tick = tick;
tick = function () {
  N19.batch++;
  try {
    n19_tick();
    var p = GL.p;
    if (p && !p.dead) {
      if (p.completeWall19 && n19_now() >= p.completeWall19) {
        p.completeWall19 = 0;
        p.celebration16 = null;
        glOption(p, "middleTextUpper", [], false);
      }
      if (FN.job && FN.job.phase === "completion21") n16_firework(p);
      if (!FN.job) {
        n19_tutorial(p);
        if (FN.t % 10 === 0) n21_survivors(p, 1);
      }
      if (
        n20_eligible(p.run) &&
        !p.run.recordWritten15 &&
        FN.t >= (p.run.recordRetryAt21 || 0) &&
        (p.run.recordAttempts21 || 0) < 8
      )
        n13_record(p);
    }
  } finally {
    N19.batch--;
    if (!N19.batch) n19_flush();
  }
};
null;
(function () {
  var r = F_ROOMS[fIndex("weaver")];
  r.zipline = null;
  r.objects = r.objects.filter(function (o) {
    return o.type !== "zip";
  });
  r.hint = "Follow the stepped platforms. Jump the gaps; use the stepped route.";
})();
function n19_liftClear(p, q) {
  var raw = fDecode(FN.room),
    rects = [];
  for (var i = 0; i < raw.length; i += 7) {
    var r = fRect(raw, i);
    if (F_NAMES[r[6]] !== "Air" && ["Cobweb"].indexOf(F_NAMES[r[6]]) < 0) rects.push(r);
  }
  for (var n = 1; n <= 104; n++) {
    var u = n / 104,
      x = q.x + 12 * u,
      y = q.y + 8 * u + 0.04;
    for (var j = 0; j < rects.length; j++) {
      var a = rects[j];
      if (
        x + 0.28 > a[0] &&
        x - 0.28 < a[0] + a[3] &&
        y + 1.8 > a[1] &&
        y < a[1] + a[4] &&
        0.78 > a[2] &&
        0.22 < a[2] + a[5]
      )
        return false;
    }
  }
  return true;
}
var n19_rest = glRest;
glRest = function (p) {
  var o = p && !p.menu && fNearby(p);
  if (o && o.type === "zipboss13") {
    var q = { x: o.x, y: o.y };
    if (!n19_liftClear(p, q)) {
      fMenu(
        "THE RIGGER’S UPPER PASSAGE",
        "The old cable route is obstructed. Use the upper doorway instead. The optional Bellbeast grants +1 maximum mask and +2 maximum Silk once; its exit returns here.",
        [
          { text: "Enter the Unrung Bell · optional", action: "upper19" },
          { text: "Stay here", action: "close" },
        ],
      );
      p.upperOrigin19 = { room: F_ROOMS[FN.room].id, x: glAt(p)[0], face: p.face };
      return;
    }
  }
  return n19_rest(p);
};
var n19_pick2 = fMenuPick;
fMenuPick = function (p) {
  var o = p && p.menu && p.menu.page === p.menu.pages.length - 1 && p.menu.options[p.menu.selected];
  if (o && o.action === "upper19") {
    p.zipOrigin15 = p.upperOrigin19;
    n11_closeUI(p);
    fRequest(fIndex("bellbeast_optional"), 4, false);
    return;
  }
  if (o && o.action === "analysis16") {
    n11_closeUI(p);
    fMenu("RUN ANALYSIS", "Your recorded run. Coins are native persistent custom-game currency.", [
      { text: "Close analysis", action: "close" },
    ]);
    p.menu.analysis19 = true;
    glHud(p);
    return;
  }
  return n19_pick2(p);
};
var N19_ATTACKS = [
  "Needle lunge",
  "Aerial plunge",
  "Low-thread sweep",
  "Silkspear",
  "Silk Snare",
  "Reforged Charge",
  "Interruptible Bind",
  "Afterthread",
  "Cross-stitch",
  "Pinned Tomorrow",
  "Severing Sweep",
  "Borrowed Self",
];
var n19_future = n13_futureTick;
n13_futureTick = function (p, pl) {
  var b = p.boss;
  if (!b) return;
  var now = BR.t;
  if (b.state === "stalk" && now >= b.until) {
    b.sequence19 = (b.sequence19 === undefined ? -1 : b.sequence19) + 1;
    b.move19 = b.sequence19 % 12;
    if (b.move19 < 3) {
      b.pattern15 = b.move19 - 1;
      return n19_future(p, pl);
    }
    b.from19 = b.z;
    b.mark19 = brClamp(pl.z, BR_ZMIN + 2, BR_ZMAX - 2);
    b.target19 = brClamp(pl.z + b.face * 2, BR_ZMIN + 1, BR_ZMAX - 1);
    b.interrupted19 = false;
    bsSetState(b, "royalWind19", b.move19 === 5 ? 40 : b.move19 === 6 ? 48 : b.phase === 2 ? 22 : 30);
    extraHint(
      p,
      N19_ATTACKS[b.move19].toUpperCase() +
        " · " +
        (b.move19 === 6 ? "STRIKE TO INTERRUPT" : "WATCH THE THREAD"),
      40,
    );
  }
  if (b.state !== "royalWind19" && b.state !== "royalStrike19") return n19_future(p, pl);
  if (now < b.snareUntil13) {
    b.until++;
    b.t0++;
    finaleVisual(b, pl);
    return;
  }
  var m = b.move19;
  if (b.state === "royalWind19") {
    extraMark(b, 0, b.mark19, 0.12, 0.12, m === 9 ? 4 : 1.2, 0.15, "#e0bb83");
    if (m === 6 && now >= b.until) {
      if (!b.interrupted19) b.hp = Math.min(b.max, b.hp + b.max * 0.06);
      bsHideAll(b);
      bsSetState(b, "recover", 28);
    } else if (now >= b.until) {
      bsHideAll(b);
      bsSetState(b, "royalStrike19", m === 3 ? 32 : m === 4 ? 20 : m === 5 ? 12 : 40);
    }
  } else {
    var duration = m === 3 ? 32 : m === 4 ? 20 : m === 5 ? 12 : 40,
      u = brClamp((now - b.t0) / duration, 0, 1),
      danger = false;
    if (m === 3) {
      var sx = b.from19 + (b.target19 - b.from19) * u;
      extraMark(b, 1, sx, 1.2, 0.1, 0.1, 1.3, "#edf1ce");
      danger = n20_bodyHit(pl, sx, 1.2, 0.7, 0.12);
    }
    if (m === 4) {
      extraMark(b, 1, b.mark19, 0.15, 0.2, 2, 0.2, "#c1e5da");
      if (Math.abs(pl.z - b.mark19) < 1 && pl.y < 1.1) {
        p.snareUntil19 = SH.tick + 10;
        danger = true;
      }
    }
    if (m === 5) {
      b.z = b.from19 + (b.target19 - b.from19) * brEase(u);
      danger = Math.abs(pl.z - b.z) < 1.05 && pl.y < 1.6;
    }
    if (m === 7) {
      var echoU = brClamp((u - 0.45) / 0.4, 0, 1),
        echoX = b.from19 + (b.target19 - b.from19) * echoU;
      extraMark(b, 1, echoX, 1, 0.12, 0.18, 2, "#b7c9e7");
      danger = u > 0.45 && u < 0.85 && Math.abs(pl.z - echoX) < 1 && pl.y < 1.8;
    }
    if (m === 11) {
      for (var g = 0; g < 2; g++) {
        var gu = brClamp((u - (g ? 0.3 : 0)) / 0.65, 0, 1),
          gx = g ? BR_ZMAX - gu * (BR_ZMAX - BR_ZMIN) : BR_ZMIN + gu * (BR_ZMAX - BR_ZMIN),
          mi = 1 + g * 3;
        extraMark(b, mi, gx, 1.7, 0.25, 0.65, 0.6, "#b7c9e7");
        extraMark(b, mi + 1, gx, 0.9, 0.22, 0.9, 0.7, "#82668f");
        extraMark(b, mi + 2, gx + (g ? -0.8 : 0.8), 1, 0.1, 0.08, 1.6, "#dbe9ec");
        if (gu > 0.1 && gu < 0.9 && Math.abs(pl.z - gx) < 0.8 && pl.y < 1.7) danger = true;
      }
    }
    if (m === 8) {
      for (var k = 0; k < 2; k++) {
        var cross = k ? BR_ZMAX - u * (BR_ZMAX - BR_ZMIN) : BR_ZMIN + u * (BR_ZMAX - BR_ZMIN);
        extraMark(b, k + 1, cross, k ? 2.1 : 0.65, 0.13, 0.12, 1, "#dcbedc");
        if (n20_bodyHit(pl, cross, k ? 2.1 : 0.65, 0.65, 0.12)) danger = true;
      }
    }
    if (m === 9) {
      for (var k = 0; k < 3; k++) {
        var spike = b.mark19 + (k - 1) * 2;
        extraMark(b, k + 1, spike, 1, 0.18, 2, 0.3, "#e0c79a");
        if (u > 0.25 && Math.abs(pl.z - spike) < 0.55 && pl.y < 2.2) danger = true;
      }
    }
    if (m === 10) {
      var gap = brClamp(b.mark19, BR_ZMIN + 3, BR_ZMAX - 3);
      extraMark(
        b,
        1,
        (BR_ZMIN + gap - 1.2) / 2,
        0.65,
        0.15,
        0.16,
        Math.max(0.1, gap - 1.2 - BR_ZMIN),
        "#c8d9eb",
      );
      extraMark(
        b,
        2,
        (BR_ZMAX + gap + 1.2) / 2,
        0.65,
        0.15,
        0.16,
        Math.max(0.1, BR_ZMAX - gap - 1.2),
        "#c8d9eb",
      );
      danger = u > 0.3 && u < 0.8 && Math.abs(pl.z - gap) > 1.2 && pl.y < 1.2;
    }
    if (danger) bsHitPlayer(p, pl, N19_ATTACKS[m]);
    if (now >= b.until) {
      b.y = 0;
      bsHideAll(b);
      bsSetState(b, "recover", b.phase === 2 ? 16 : 24);
    }
  }
  b.z = brClamp(b.z, BR_ZMIN + 0.5, BR_ZMAX - 0.5);
  finaleVisual(b, pl);
};
var n19_damage = fDamageBoss;
fDamageBoss = function (p, amount, reach, area) {
  var b = p.boss,
    before = b && b.hp,
    ok = n19_damage(p, amount, reach, area);
  if (ok && b && b.kind === 8 && b.move19 === 6 && b.hp < before && b.state === "royalWind19") {
    b.interrupted19 = true;
    bsHideAll(b);
    bsSetState(b, "recover", 30);
  }
  return ok;
};

n17_wallet = function (id) {
  return n24_currencyOnly(id);
};
if (n15_lore.shelter)
  n15_lore.shelter[1] +=
    " Someone at the throne uses your grip. The Pilgrim looks away before you can ask why.";
if (n15_lore.belfry)
  n15_lore.belfry[1] +=
    " A needle-scratch beneath the bell reads: I remember when you first learned to jump.";
null;
function n19_bodyClear(x, y) {
  var e = 1e-6,
    a = shPoint([x - 0.28 + e, y + e, 0.22 + e]),
    b = shPoint([x + 0.28 - e, y + 1.8 - e, 0.78 - e]);
  for (var ix = Math.floor(a[0]); ix <= Math.floor(b[0]); ix++)
    for (var iy = Math.floor(a[1]); iy <= Math.floor(b[1]); iy++)
      for (var iz = Math.floor(a[2]); iz <= Math.floor(b[2]); iz++) {
        if (!api.isBlockInLoadedChunk(ix, iy, iz)) return false;
        var block = api.getBlock(ix, iy, iz);
        if (block !== "Air" && block !== "Cobweb") return false;
      }
  return true;
}
var n19_playerTick = glTickPlayer;
glTickPlayer = function (p) {
  var z = p && p.zip;
  if (!z || z.to13 !== "bellbeast_optional") return n19_playerTick(p);
  if (p.dead) {
    p.zip = null;
    p.motionSig = null;
    return n19_playerTick(p);
  }
  if (FN.job) return;
  fMotion(p, false);
  var t = Math.min(z.duration, z.t + 0.05),
    u = t / z.duration,
    x = z.a + (z.b - z.a) * u,
    y = z.ay + 0.04 + (z.by - z.ay) * u;
  var safe = true;
  for (var step = 1; step <= 4; step++) {
    var su = (z.t + ((t - z.t) * step) / 4) / z.duration;
    if (!n19_bodyClear(z.a + (z.b - z.a) * su, z.ay + 0.04 + (z.by - z.ay) * su)) {
      safe = false;
      break;
    }
  }
  if (!safe) {
    p.zip = null;
    p.mode = "roam";
    var back = n21_liftReturn(p, z),
      origin = shPoint(back);
    api.setPosition(p.id, origin[0], origin[1], origin[2]);
    api.setVelocity(p.id, 0, 0, 0);
    p.motionSig = null;
    fMotion(p, true);
    p.upperOrigin19 = { room: F_ROOMS[FN.room].id, x: back[0], face: p.face };
    fMenu(
      "LIFT ROUTE BLOCKED",
      "The route is not safely clear/loaded. No terrain was changed. Use the optional upper doorway or remain on the main road.",
      [
        { text: "Use the optional upper doorway", action: "upper19" },
        { text: "Stay here", action: "close" },
      ],
    );
    return;
  }
  z.t = t;
  var a = shPoint([x, y, 0.5]);
  api.setPosition(p.id, a[0], a[1], a[2]);
  api.setVelocity(p.id, 0, 0, 0);
  p.last = [x, y, 0.5];
  for (var i = 0; i < (p.zipGrip16 || []).length; i++) {
    var q = p.zipGrip16[i];
    api.setPosition(q.id, SH.origin[0] + x, SH.origin[1] + y + q.dy, SH.origin[2] + 0.4);
  }
  fHeroTick(p);
  if (u >= 1) {
    p.zip = null;
    p.mode = "roam";
    p.motionSig = null;
    fMotion(p, true);
    p.zipArrived15 = true;
    fRequest(fIndex("bellbeast_optional"), 4, false);
    return;
  }
  if (SH.tick % 4 === 0) {
    glHud(p);
    s03Buttons(p);
  }
};
null;
var n19_firework = n16_firework;
n16_firework = function (p) {
  if (!p.run.exitCompleted19) return n19_firework(p);
  var now = n19_now(),
    end = p.run.completeWall20 || 0;
  if (!end || now >= end) {
    p.celebration16 = null;
    return;
  }
  if (!p.celebration16) n16_celebrate(p);
  var c = p.celebration16;
  if (now < (c.nextWall21 || 0)) return;
  c.nextWall21 = now + 800;
  c.next = 0;
  c.until = SH.tick + 2;
  c.x = glAt(p)[0];
  c.floor = fFloor(c.x);
  return n19_firework(p);
};
null;
var n19_startBoss = fStartBoss;
fStartBoss = function (p) {
  n19_startBoss(p);
  if (p.boss && p.boss.kind === 8) p.boss.name = "Veyra of Tomorrow";
};
var n19_objective = n15_objective;
n15_objective = function (p) {
  return n19_objective(p)
    .replace(/Veyra/g, "Veyra of Tomorrow")
    .replace(/Veyra of Tomorrow/g, "Veyra of Tomorrow");
};
null;
var n19_compactButtons = glButtons;
glButtons = function () {
  var b = n19_compactButtons(),
    p = GL.p;
  if (p && p.menu) {
    b = b.filter(function (q) {
      return ["gl_rest", "gl_map", "gl_next19", "gl_panel17"].indexOf(q.id) >= 0;
    });
    for (var i = 0; i < b.length; i++) if (b[i].id === "gl_map") b[i].description = "Close dialogue";
  } else if (p && !p.map && n13_lesson(p))
    b.push({ id: "gl_tutorial19", keycode: "KeyT", icon: "Book", description: "Tutorial / Skip" });
  return b;
};
var n19_press2 = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  if (b === "gl_tutorial19") {
    var p = GL.p;
    if (p && p.id === id && n13_lesson(p) && !p.map) {
      var l = n13_lesson(p);
      fMenu("THE WITNESS · CURRENT LESSON", l[1], [
        { text: "Keep practising", action: "practice19" },
        { text: "Skip tutorial", action: "skip19" },
      ]);
    }
    return;
  }
  return n19_press2(id, b);
};
null;
var n19_ownerRecovery = n17_owner;
n17_owner = function (id) {
  n19_ownerRecovery(id);
  if (!shOwner(id) || typeof api.createShopItemForPlayer !== "function") return;
  n17_item(
    id,
    N17.ownerCategory,
    "recoverOrigin19",
    "Existing campaign · old origin",
    "Paste the exact three integer coordinates from OLD Owner controls → Status. Never guess. Recovery audits retained terrain; it does not rebuild or restore story progress.",
    "Save origin",
    {
      type: "text",
      placeholderText: "Exact old origin: X Y Z",
      initialValue: N19.recoverOrigin19 || "",
    },
  );
  n17_item(
    id,
    N17.ownerCategory,
    "recover19",
    "Recover existing terrain · READ ONLY",
    "Clean code session only, after leaving through the OLD code. Requires exact old origin. Stops on mismatch; NO terrain writes.",
    "Audit retained rooms",
  );
};
var n19_recoveryBought = onPlayerBoughtShopItem;
onPlayerBoughtShopItem = function (id, cat, key, item, input) {
  if (cat === N17.ownerCategory && (key === "recoverOrigin19" || key === "recover19")) {
    if (!shOwner(id)) return;
    try {
      if (key === "recoverOrigin19") {
        var a = String(input || "")
          .trim()
          .split(/[\s,]+/);
        if (
          a.length !== 3 ||
          a.some(function (v) {
            return !/^-?\d+$/.test(v) || Math.abs(Number(v)) > 1e6;
          })
        )
          throw Error("Paste the exact OLD three integer coordinates.");
        N19.recoverOrigin19 = a.join(" ");
      } else {
        if (!N19.recoverOrigin19) throw Error("Supply the exact old origin first.");
        fRecoverStart(
          id,
          ["game", "recover", "CONFIRM", "DISPOSABLE"].concat(N19.recoverOrigin19.split(" ")),
        );
      }
    } catch (err) {
      if (typeof api.sendOverShopInfo === "function") api.sendOverShopInfo(id, String(err));
    }
    return;
  }
  return n19_recoveryBought(id, cat, key, item, input);
};
null;
n11_pages = function (text) {
  var words = String(text).trim().split(/\s+/),
    out = [],
    line = "";
  for (var i = 0; i < words.length; i++) {
    if (line && (line + " " + words[i]).length > 150) {
      out.push(line);
      line = "";
    }
    line += (line ? " " : "") + words[i];
  }
  if (line) out.push(line);
  return out.length ? out : [""];
};
var n19_menu = fMenu;
fMenu = function (title, text, options) {
  n19_menu(title, text, options);
  if (GL.p && GL.p.menu) {
    GL.p.menu.revealUntil15 = 0;
    glHud(GL.p);
  }
};
fMapHud = function (p) {
  var m = p.map,
    cols = [[], []];
  for (var i = 0; i < F_ROOMS.length; i++) {
    var r = F_ROOMS[i];
    if (r.id !== "opening_scene") cols[r.chapter === 2 ? 1 : 0].push(i);
  }
  function cell(index) {
    if (index === undefined) return "                ";
    var r = F_ROOMS[index],
      name = r.name
        .replace(/\b(The|of|Where|the)\b/g, "")
        .replace(/\s+/g, " ")
        .trim();
    if (name.length > 11) name = name.slice(0, 10) + "…";
    var text =
      ("0" + (index + 1)).slice(-2) +
      (index === FN.room ? "@" : p.run.visited[r.id] ? "+" : "L") +
      " " +
      name;
    while (text.length < 16) text += " ";
    return text;
  }
  var out = [
    s03Text("THREAD ATLAS\n", "#e4c887", ".85em"),
    s03Text("CHAPTER I          | CHAPTER II\n", "#9bbab1", ".65em"),
  ];
  for (var row = 0; row < 16; row++)
    out.push(s03Text(cell(cols[0][row]) + " | " + cell(cols[1][row]) + "\n", "#bdcec7", ".62em"));
  var selected = F_ROOMS[m.selected];
  out.push(
    s03Text(
      "\n" + ("0" + (m.selected + 1)).slice(-2) + " · " + selected.name + "\n",
      "#e0d3a9",
      ".75em",
    ),
    s03Text(
      (p.run.visited[selected.id] ? "EXPLORED" : "LOCKED · UNVISITED") +
        "\n\nL Locked · + Explored · @ Here\nJ/K Select · Q Close · World live",
      "#abc3b8",
      ".65em",
    ),
  );
  glOption(p, "RightInfoText", out, false);
  glOption(p, "middleTextUpper", "", false);
  glOption(p, "middleTextLower", "", false);
  s03Dialogue(p, null, null);
};
null;
var n19_finalPick = fMenuPick;
fMenuPick = function (p) {
  if (p && p.menu) p.menu.revealUntil15 = 0;
  return n19_finalPick(p);
};
null;
function n20_send(p, k, v, critical) {
  var key = JSON.stringify(v);
  p.sent19 = p.sent19 || {};
  if (p.sent19[k] === key) return true;
  if (!Object.prototype.hasOwnProperty.call(p.opts, k)) p.opts[k] = { v: api.getClientOption(p.id, k) };
  try {
    if (api.setClientOption(p.id, k, v) === false) throw Error("Option rejected: " + k);
  } catch (err) {
    if (["middleTextTop", "middleTextUpper", "middleTextLower", "RightInfoText"].indexOf(k) >= 0) {
      try {
        if (api.setClientOption(p.id, k, fPlain(v)) === false) throw Error("Plain option rejected");
      } catch (other) {
        delete p.sent19[k];
        if (p.hudKeys) delete p.hudKeys[k];
        glWarn("HUD " + k + ": " + other);
        return false;
      }
    } else {
      delete p.sent19[k];
      if (k === "dialogue") p.dialogueKey = null;
      if (critical) throw err;
      glWarn(k + ": " + err);
      return false;
    }
  }
  p.sent19[k] = key;
  if (k === "customButtons") p.buttons03 = key;
  p.hudKeys = p.hudKeys || {};
  p.hudKeys[k] = key;
  return true;
}
function n20_bodyHit(pl, x, y, rx, ry) {
  return Math.abs(pl.z - x) < rx + 0.28 && pl.y < y + ry && pl.y + 1.8 > y - ry;
}
fMotion = function (p, on) {
  p.jumpPower = p.jumpPower || FN.jumpPower || 10;
  var slow = on && !p.bind && p.snareUntil19 > SH.tick,
    sig = (on ? "on" : "off") + (p.bind ? "bind" : "") + (slow ? "snare" : "");
  if (p.motionSig === sig) return;
  p.motionSig = sig;
  glOption(p, "airJumpCount", 0, true);
  glOption(p, "speedMultiplier", on && !p.bind ? (slow ? 0.28 : 1.12) : 0, true);
  glOption(p, "gravityMultiplier", on ? 0.88 : 0, true);
  glOption(p, "jumpAmount", on ? p.jumpPower : 0, true);
};
var n20_nativeTick = nativeTickPlayer;
nativeTickPlayer = function (p) {
  n20_nativeTick(p);
  if (p.snareUntil19 > SH.tick && !p.dead) {
    var v = api.getVelocity(p.id);
    if (Math.abs(v[0]) > 1.9) {
      p.vx = v[0] < 0 ? -1.9 : 1.9;
      api.setVelocity(p.id, p.vx, v[1], v[2]);
    }
  }
};
var n20_owner = n17_owner;
n17_owner = function (id) {
  n20_owner(id);
  if (shOwner(id) && typeof api.createShopItemForPlayer === "function")
    n17_item(
      id,
      N17.ownerCategory,
      "journey20",
      "Your journey · actual run",
      "Completed run statistics and reward retry. Not the illustrative example.",
      "View journey",
    );
};
var n20_bought = onPlayerBoughtShopItem;
onPlayerBoughtShopItem = function (id, cat, key, item, input) {
  if (cat === N17.ownerCategory && key === "journey20") {
    if (shOwner(id) && GL.p && GL.p.id === id && GL.p.run.exitCompleted19) n15_results(GL.p);
    else if (shOwner(id)) shMsg(id, "Complete the campaign exit before reviewing your journey.");
    return;
  }
  return n20_bought(id, cat, key, item, input);
};

function n15_results(p) {
  if (!p || !p.run.exitCompleted19) return;
  if (n20_eligible(p.run)) p.run.rewardText16 = n16_pay(p);
  n13_record(p);
  var r = p.run,
    rows = typeof api.getLobbyDbValue === "function" ? n15_rows() : [],
    id = String(api.getPlayerDbId(p.id)),
    rank = rows.findIndex(function (v) {
      return v.player === id;
    }),
    position = r.practice15
      ? "PRACTICE · NOT RANKED"
      : rank >= 0
        ? "THIS LOBBY · #" + (rank + 1) + " of " + rows.length
        : "THIS LOBBY · result not stored",
    elapsed =
      r.finishedWall15 && r.startedWall15
        ? n15_time((r.finishedWall15 - r.startedWall15) / 50)
        : "not measured";
  fMenu(
    "HOLLOWREACH COMPLETE",
    "Both chapters are free. Five main guardians defeated. Active run: " +
      n15_time(r.finishTicks13 || r.activeTicks) +
      ". Elapsed: " +
      elapsed +
      ". Deaths: " +
      (r.deaths13 || 0) +
      ". Completion grade: " +
      n15_grade(p) +
      ". " +
      position +
      ". Global ranking is not connected.",
    [
      { text: "Meet the survivors", action: "survivors15" },
      { text: "Close results", action: "close" },
    ],
  );
}
null;
var N21 = { configError: null, configWanted: null };

function n21_view(p) {
  if (!p.run.result21) return p;
  var r = {},
    s = p.run.result21;
  for (var k in s) r[k] = s[k];
  r.rewardText16 = p.run.rewardText16;
  return { id: p.id, run: r };
}
var n21_summary = n16_summary;
n16_summary = function (p) {
  return n21_summary(n21_view(p)) + "\nLOCAL RECORD  " + (p.run.recordStatus21 || "Not submitted");
};
function n21_record(p) {
  var r = p.run,
    v = n21_view(p).run;
  if (r.recordWritten15) return !!r.recordStored13;
  if (!n20_eligible(r) || !n20_eligible(v)) {
    r.recordStatus21 = r.practice15 || r.invalidRecord13 ? "PRACTICE · NOT RANKED" : "INELIGIBLE";
    return false;
  }
  r.recordAttempts21 = (r.recordAttempts21 || 0) + 1;
  r.recordRetryAt21 = FN.t + Math.min(200, 20 * Math.pow(2, Math.min(4, r.recordAttempts21 - 1)));
  try {
    if (
      !Number.isSafeInteger(v.finishTicks13) ||
      v.finishTicks13 <= 0 ||
      typeof api.getLobbyDbValue !== "function" ||
      typeof api.setLobbyDbValue !== "function"
    )
      throw Error("Local record storage unavailable");
    var key = "hollowreach15_lobby_records",
      raw = api.getLobbyDbValue(key);
    if (raw !== null && raw !== undefined && String(raw).length > 65536)
      throw Error("Local record data exceeds limit");
    var rows = raw === null || raw === undefined ? [] : JSON.parse(String(raw));
    if (
      !Array.isArray(rows) ||
      rows.some(function (q) {
        return (
          !q ||
          typeof q.player !== "string" ||
          !q.player ||
          q.player.length > 128 ||
          q.version !== 15 ||
          !Number.isSafeInteger(q.ticks) ||
          q.ticks <= 0 ||
          !Number.isSafeInteger(q.deaths) ||
          q.deaths < 0
        );
      })
    )
      throw Error("Invalid local record data; preserved");
    var id = String(api.getPlayerDbId(p.id));
    if (!id || id.length > 128) throw Error("Player identity unavailable");
    var best = { player: id, ticks: v.finishTicks13, deaths: v.deaths13 || 0, version: 15 };
    rows.forEach(function (q) {
      if (q.player === id && q.ticks < best.ticks) best = q;
    });
    rows = rows.filter(function (q) {
      return q.player !== id;
    });
    rows.push(best);
    rows.sort(function (a, b) {
      return a.ticks - b.ticks;
    });
    rows = rows.slice(0, 100);
    var value = JSON.stringify(rows);
    if (api.setLobbyDbValue(key, value) === false || String(api.getLobbyDbValue(key)) !== value)
      throw Error("Local record save unconfirmed");
    r.recordWritten15 = true;
    r.recordStored13 = rows.some(function (q) {
      return q.player === id;
    });
    r.recordStatus21 = r.recordStored13 ? "SAVED · THIS LOBBY BEST" : "OUTSIDE LOCAL TOP100";
    return r.recordStored13;
  } catch (err) {
    r.recordStatus21 = "PENDING · Review journey to retry";
    r.recordError21 = String(err);
    return false;
  }
}
function n21_forget(id) {
  delete N17.players[id];
  delete N17.wallets[id];
  delete N20.errors[id];
  delete N20.locks[id];
}
function n21_saveConfig() {
  N21.configWanted = { game: N16_CONFIG.returnGame, lobby: N16_CONFIG.returnLobby };
  var value = JSON.stringify(N21.configWanted);
  if (
    typeof api.setLobbyDbValue !== "function" ||
    typeof api.getLobbyDbValue !== "function" ||
    api.setLobbyDbValue("hollowreach17_owner_config", value) === false ||
    String(api.getLobbyDbValue("hollowreach17_owner_config")) !== value
  )
    throw Error("Hub configuration not yet confirmed; retry pending");
  N21.configWanted = null;
  N21.configError = null;
  N17.configLoaded = true;
  if (GL.p && N16_CONFIG.returnGame && N16_CONFIG.returnLobby)
    GL.p.run.return16 = { game: N16_CONFIG.returnGame, lobby: N16_CONFIG.returnLobby };
}
function n21_boot() {
  try {
    if (N21.configWanted) n21_saveConfig();
    else if (!N17.configLoaded && typeof api.getLobbyDbValue === "function") {
      var raw = api.getLobbyDbValue("hollowreach17_owner_config");
      if (raw !== null && raw !== undefined) {
        var c = JSON.parse(String(raw));
        if (
          !c ||
          typeof c.game !== "string" ||
          typeof c.lobby !== "string" ||
          c.game.length > 128 ||
          c.lobby.length > 128 ||
          /[\r\n]/.test(c.game + c.lobby)
        )
          throw Error("Invalid hub config; preserved");
        N16_CONFIG.returnGame = c.game;
        N16_CONFIG.returnLobby = c.lobby;
      }
      N17.configLoaded = true;
      N21.configError = null;
      if (GL.p && N16_CONFIG.returnGame && N16_CONFIG.returnLobby)
        GL.p.run.return16 = { game: N16_CONFIG.returnGame, lobby: N16_CONFIG.returnLobby };
    }
  } catch (err) {
    N21.configError = String(err);
    glWarn("Hub config retry: " + err);
  }
  var ids = api.getPlayerIds(),
    active = {};
  for (var i = 0; i < ids.length; i++) active[ids[i]] = true;
  for (var key in N17.players) if (!active[key]) n21_forget(key);
  if (typeof api.createShopItemForPlayer !== "function") return;
  var budget = 2;
  ids.sort(function (a, b) {
    return (shOwner(a) ? 0 : 1) - (shOwner(b) ? 0 : 1);
  });
  for (var n = 0; n < ids.length; n++) {
    var id = ids[n],
      entry = N17.players[id] || (N17.players[id] = {});
    if (FN.t < (entry.retryAt21 || 0)) continue;
    if (entry.ready21 && (!shOwner(id) || entry.opened21)) continue;
    if (budget-- <= 0) break;
    try {
      if (!entry.ready21) {
        n17_wallet(id);
        if (shOwner(id)) n17_owner(id);
        entry.ready21 = true;
        entry.registered = true;
      }
      if (shOwner(id) && !entry.opened21 && typeof api.openShop === "function") {
        if (api.openShop(id, false, N17.ownerCategory, true) === false)
          throw Error("Owner Shop open rejected");
        entry.opened21 = true;
      }
      entry.attempts21 = 0;
    } catch (err) {
      entry.attempts21 = (entry.attempts21 || 0) + 1;
      entry.retryAt21 = FN.t + Math.min(200, 20 * Math.pow(2, Math.min(entry.attempts21 - 1, 4)));
      glWarn("Shop registration retry: " + err);
    }
  }
}
function n21_survivors(p, budget) {
  if (F_ROOMS[FN.room].id !== "road" || !p.run.exitCompleted19) return;
  p.survivors21 = p.survivors21 || [];
  var living = null;
  if (typeof api.getMobIds === "function")
    try {
      living = api.getMobIds();
    } catch (err) {}
  var names = ["The Pilgrim", "The Bellkeeper", "Sera", "Iri"];
  for (var i = 0; i < 4; i++) {
    var q = p.survivors21[i] || (p.survivors21[i] = { id: null, ready: false, next: 0, attempts: 0 });
    if (q.id !== null && living && living.indexOf(q.id) < 0) {
      var old = q.id;
      p.npcIds = p.npcIds.filter(function (id) {
        return id !== old;
      });
      p.interactions07 = (p.interactions07 || []).filter(function (entry) {
        return entry.id !== old;
      });
      q.id = null;
      q.ready = false;
      q.next = 0;
    }
    if (q.ready || FN.t < q.next || budget <= 0) continue;
    budget--;
    try {
      if (q.id === null) {
        var at = shPoint([24 + i * 3, fFloor(24 + i * 3) + 0.04, -0.4]),
          id = api.attemptSpawnMob("NPC", at[0], at[1], at[2], {
            name: names[i],
            variation: i % 2 ? "enoch" : "imara",
            playSoundOnSpawn: false,
          });
        if (id === null || id === undefined) throw Error("Survivor allocation unavailable");
        q.id = id;
        p.npcIds.push(id);
      }
      if (
        api.setMobAiState(q.id, "disabled", null) === false ||
        api.setMobSetting(q.id, "hostilityRadius", 0) === false ||
        api.setMobSetting(q.id, "attackDamage", 0) === false
      )
        throw Error("Survivor configuration rejected");
      n11_prompt(p, q.id, "Speak to " + names[i], null);
      q.ready = true;
      q.attempts = 0;
    } catch (err) {
      q.ready = false;
      q.attempts++;
      q.next = FN.t + Math.min(200, 20 * Math.pow(2, Math.min(4, q.attempts - 1)));
      glWarn("Survivor retry: " + err);
    }
  }
}
function n21_survivorText(p) {
  if (F_ROOMS[FN.room].id !== "road")
    return "JOURNEY COMPLETE · The original-hub door is on the Open Road.";
  var ready = 0;
  for (var i = 0; i < 4; i++) if (p.survivors21 && p.survivors21[i] && p.survivors21[i].ready) ready++;
  return ready === 4
    ? "THE OPEN ROAD · Speak to the survivors.\nReturn door beyond them."
    : "THE OPEN ROAD · " +
        ready +
        " / 4 travellers ready.\nNative actors retry automatically; no invisible conversations.";
}
function n21_liftReturn(p, z) {
  for (var d = 0; d <= 4; d += 2) {
    var x = z.a - d,
      y = fFloor(x) + 0.04;
    try {
      if (n19_bodyClear(x, y)) return [x, y, 0.5];
    } catch (err) {}
  }
  return glAt(p);
}

function fLoadTick() {
  var j = FN.job;
  if (j && j.phase === "completion21") {
    var p = GL.p;
    if (!p) {
      FN.job = null;
      FN.state = "built";
      return;
    }
    fMotion(p, false);
    api.setVelocity(p.id, 0, 0, 0);
    if (n19_now() >= j.untilWall) {
      p.completeWall19 = 0;
      p.celebration16 = null;
      glOption(p, "middleTextUpper", [], false);
      p.mode = "roam";
      FN.job = null;
      n19_request(j.rid, j.x, false);
    }
    return;
  }
  var j = FN.job;
  if (j && j.recover) return fRecoverTick(j);
  return terrainLoadTick();
}
var n21_loading = fLoadingHud;
fLoadingHud = function () {
  if (FN.job && FN.job.phase === "completion21" && GL.p) {
    glHud(GL.p);
    return;
  }
  return n21_loading();
};
null;
function n21_category() {
  var result = api["configureShopCategoryForPlayer"].apply(api, arguments);
  if (result === false) throw Error("Shop category rejected");
  return result;
}
function n21_item() {
  var result = api["createShopItemForPlayer"].apply(api, arguments);
  if (result === false) throw Error("Shop item rejected");
  return result;
}
var n21_leave = fLeave;
fLeave = function (id) {
  if (id === FN.owner && FN.job && FN.job.phase === "completion21") {
    FN.job = null;
    FN.state = "built";
  }
  return n21_leave(id);
};
null;
SH_META.version = "hollowreach22-native-screenshot-repairs";
function n22_choice(s) {
  return String(s)
    .replace("Equip Silkspear", "Silkspear")
    .replace("Equip Silk Snare", "Silk Snare")
    .replace("Take the optional lift · +1 mask / +2 Silk", "Ride · +1 mask / +2 Silk")
    .replace("Ride again · reward already claimed", "Ride again · reward claimed")
    .replace("Stay on the main road", "Stay here");
}
n11_pages = function (text) {
  var words = String(text).replace(/\s+/g, " ").trim().split(" "),
    out = [],
    page = "";
  for (var i = 0; i < words.length; i++) {
    if (page.length + words[i].length + 1 > 106 && page) {
      out.push(page);
      page = "";
    }
    page += (page ? " " : "") + words[i];
  }
  if (page) out.push(page);
  return out.length ? out : [""];
};
var n22_hud = glHud;
glHud = function (p) {
  if (p && p.menu) {
    var m = p.menu;
    if (
      m.pages.some(function (s) {
        return s.length > 106;
      })
    ) {
      var out = [];
      m.pages.forEach(function (s) {
        out = out.concat(n11_pages(s));
      });
      m.pages = out;
      m.page = Math.min(m.page, out.length - 1);
    }
  }
  return n22_hud(p);
};
fMapOpen = function (p) {
  if (
    !p ||
    p.dead ||
    FN.job ||
    FN.stopped ||
    ["intro", "introprep", "bossintro", "loading", "zip"].indexOf(p.mode) >= 0
  )
    return;
  if (p.map) return fMapClose(p);
  n18_mapOpen(p);
  if (!p.map) return;
  var m = p.map;
  m.mesh22 = true;
  m.text19 = false;
  m.fallback = false;
  S03_MAP_SCALE = 0.52;
  p.mapOpened13 = true;
  for (var i = 0; i < m.items.length; i++) {
    var q = m.items[i];
    q.nativeOpts.width = q.opts.width * S03_MAP_SCALE;
    q.nativeOpts.height = q.opts.height * S03_MAP_SCALE;
    if (q.region17 !== undefined)
      q.nativeOpts.diffuseColor = q.locked17 ? [145, 155, 150] : [255, 255, 255];
  }
  glHud(p);
};
fMapSelection = function (p) {
  if (!p || !p.map) return;
  var m = p.map,
    a = fMapCoord(m.selected);
  m.center = [0, 0];
  if (!m.cursorItem) m.cursorItem = fMapBox(p, [a[0], a[1], 0.14], [1.4, 0.88, 0.035], [226, 196, 126]);
  else m.cursorItem.at = [a[0], a[1], 0.14];
  m.labelKey22 = null;
  fMapLayout(p);
};
fMapHud = function (p) {
  for (var i = 0; i < 3; i++)
    glOption(p, ["RightInfoText", "middleTextUpper", "middleTextLower"][i], [], false);
  s03Dialogue(p, null, null);
};
function n22_mapLabel(p, q) {
  var m = p.map,
    r = F_ROOMS[m.selected],
    key = m.selected + ":" + !!p.run.visited[r.id];
  if (q.region17 !== undefined) {
    if (q.label22) return;
    var num = ("0" + (q.region17 + 1)).slice(-2);
    if (
      api.setOtherEntitySettings(p.id, q.id, {
        multilineTextBox: {
          content: [
            {
              str: num + (q.locked17 ? " · LOCKED" : q.region17 === FN.room ? " · HERE" : ""),
              style: { fontSize: ".55em", color: "#f1e5bd" },
            },
          ],
          backgroundColor: "rgba(14,26,31,.7)",
          visibleThroughWalls: true,
        },
      }) === false
    )
      throw Error("Map label rejected");
    q.label22 = true;
  } else if (q === m.items[0] && m.labelKey22 !== key) {
    if (
      api.setOtherEntitySettings(p.id, q.id, {
        multilineTextBox: {
          content: [
            {
              str:
                "THREAD ATLAS · I / II\n" +
                ("0" + (m.selected + 1)).slice(-2) +
                " · " +
                r.name +
                "\n" +
                (p.run.visited[r.id]
                  ? m.selected === FN.room
                    ? "YOU ARE HERE"
                    : "EXPLORED"
                  : "LOCKED · UNVISITED") +
                "\nJ/K Select · Q Close",
              style: { fontSize: ".7em", color: "#f0dfb4" },
            },
          ],
          backgroundColor: "rgba(14,26,31,.88)",
          visibleThroughWalls: true,
        },
      }) === false
    )
      throw Error("Map title rejected");
    m.labelKey22 = key;
  }
}
n11_mapPump = function (p) {
  var m = p.map;
  if (!m || FN.t < (m.retry22 || 0)) return;
  var spare = Math.max(0, 6 - (N11.allocTick === FN.t ? N11.allocs : 0));
  for (var i = 0; i < m.items.length; i++) {
    var q = m.items[i];
    try {
      if (q.id === null) {
        if (spare <= 0) continue;
        var id = n11_createMesh(q.kind, q.nativeOpts, "", undefined, p.id);
        spare--;
        if (id === null || id === undefined) throw Error("Mesh atlas allocation pending");
        q.id = id;
        m.parts.push(id);
        if (q.line) api.setEntityRotation(id, 0, 0, q.angle07);
      }
      n22_mapLabel(p, q);
    } catch (err) {
      m.retry22 = FN.t + 20;
      glWarn("Mesh atlas retry: " + err);
      break;
    }
  }
  fMapLayout(p);
};
var n22_opts = n11_opts;
n11_opts = function (kind, opts) {
  var out = n22_opts(kind, opts);
  if (kind === "Box" && opts && opts.center22) {
    delete out.center22;
    out.meshOffset = [0, -opts.height / 2, 0];
  }
  return out;
};
var n22_cable = n16_cable;
n16_cable = function (p, a, b, t, c, tag) {
  n22_cable(p, a, b, t, c, tag);
  var d = p.detailPlan16[p.detailPlan16.length - 1];
  d.ends22 = [a.slice(), b.slice()];
};

function n16_zipBuild(p, o) {
  var x = o.x,
    y = o.y;
  p.zipStation16 = { x: x, y: y, room: FN.room };
  n16_plan(p, [x - 0.9, y + 0.22, -0.55], [1.8, 0.44, 1.25], [191, 184, 158], "Diorite Bricks");
  n16_plan(p, [x - 1.4, y + 1.3, -0.55], [0.24, 2.2, 0.38], [112, 125, 118], "Block of Iron");
  n16_plan(p, [x - 0.8, y + 2.25, -0.55], [1.4, 0.22, 0.38], [123, 137, 125], "Block of Iron");
  n16_cable(p, [x - 1.4, y + 0.48, -0.55], [x - 0.2, y + 2.2, -0.55], 0.13, [116, 131, 123]);
  n16_plan(p, [x - 0.82, y + 1.05, -0.25], [0.7, 0.72, 0.3], [165, 140, 88], "Block of Gold");
  n16_plan(p, [x - 0.82, y + 1.05, -0.05], [0.12, 1, 0.12], [209, 196, 150], null, 0.65);
  n16_cable(p, [x, y + 1.9, 0.4], [x + 12, y + 9.9, 0.4], 0.065, [210, 221, 196], "cable");
  n16_cable(p, [x, y + 1.97, 0.52], [x + 12, y + 9.97, 0.52], 0.025, [130, 160, 149], "cable");
  var ux = x + 12,
    uy = y + 8;
  n16_plan(p, [ux, uy + 1.9, -0.5], [2.2, 0.25, 2], [125, 139, 128], "Block of Iron");
  n16_plan(p, [ux - 1, uy + 1.1, -1], [0.22, 1.8, 1.1], [157, 168, 149], "Diorite Bricks");
  n16_plan(p, [ux + 1, uy + 1.1, -1], [0.22, 1.8, 1.1], [157, 168, 149], "Diorite Bricks");
  n16_plan(p, [ux, uy + 2.6, -1], [2.3, 0.25, 1.1], [177, 170, 141], "Diorite Bricks");
  n16_cable(p, [ux - 1, uy + 0.25, -1], [ux, uy + 1.8, -1], 0.13, [132, 151, 140]);
  n16_cable(p, [ux + 1, uy + 0.25, -1], [ux, uy + 1.8, -1], 0.13, [132, 151, 140]);
  n16_plan(p, [ux, uy + 2.15, -0.3], [0.28, 0.28, 0.28], [214, 189, 115], "Yellow Glass");
  n16_plan(p, [x, y + 1.88, 0.4], [0.36, 0.18, 0.32], [168, 181, 165], "Block of Iron", 0, "grip");
  n16_plan(p, [x, y + 1.64, 0.4], [0.09, 0.34, 0.09], [209, 216, 192], null, 0, "gripstem");
  var plan = p.detailPlan16;
  for (var i = 0; i < plan.length; i++)
    if (plan[i].tag === "cable") {
      plan[i].color = [231, 237, 213];
      plan[i].size[1] = Math.max(0.055, plan[i].size[1]);
      var second = plan[i].ends22[0][2] > 0.45,
        a = [o.x, o.y + 1.92 + (second ? 0.035 : 0), 0.4 + (second ? 0.035 : 0)],
        b = [o.x + 12, o.y + 9.92 + (second ? 0.035 : 0), 0.4 + (second ? 0.035 : 0)];
      plan[i].ends22 = [a, b];
      plan[i].at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    }
  p.zipStation16.path22 = {
    a: [o.x, o.y + 0.04, 0.5],
    b: [o.x + 12, o.y + 8.04, 0.5],
    gripHeight: 1.88,
  };
}
var n22_player = glTickPlayer;
glTickPlayer = function (p) {
  n22_player(p);
  if (GL.p !== p || p.zip || !p.zipStation16) return;
  var q = p.zipStation16;
  for (var i = 0; i < (p.zipGrip16 || []).length; i++) {
    var grip = p.zipGrip16[i],
      a = shPoint([q.x, q.y + 0.04 + grip.dy, 0.4]);
    api.setPosition(grip.id, a[0], a[1], a[2]);
  }
};

n17_queueDoor = function (p, x) {
  if (F_ROOMS[FN.room].id !== "road" || !p.run.exitCompleted19 || p.returnDoorQueued17) return;
  x = 60;
  var y = fFloor(x),
    z = -0.25;
  p.returnDoorQueued17 = true;
  p.returnDoor17 = { x: x, y: y, room: FN.room };
  var parts = [
    [x - 1.45, y + 1.8, z, 0.36, 3.6, 0.65, [111, 136, 123]],
    [x + 1.45, y + 1.8, z, 0.36, 3.6, 0.65, [111, 136, 123]],
    [x, y + 3.62, z, 3.25, 0.36, 0.65, [154, 162, 132]],
    [x, y + 0.12, z, 3.25, 0.24, 1.05, [132, 146, 130]],
    [x - 1.14, y + 1.8, z + 0.15, 0.09, 3.25, 0.12, [214, 184, 112]],
    [x + 1.14, y + 1.8, z + 0.15, 0.09, 3.25, 0.12, [214, 184, 112]],
    [x, y + 3.35, z + 0.15, 2.37, 0.1, 0.12, [214, 184, 112]],
    [x, y + 1.77, z - 0.12, 2.45, 3.25, 0.08, [32, 77, 75]],
  ];
  for (var i = 0; i < parts.length; i++) {
    var a = parts[i];
    n16_plan(p, a.slice(0, 3), a.slice(3, 6), a[6], null, 0, "returnDoor");
  }
  n16_plan(p, [x, y + 4.05, z + 0.4], [0.18, 0.18, 0.1], [218, 195, 134], null, 0, "returnLabel");
};
function n22_doorLabel(p) {
  if (!p.returnLabel17 || p.returnLabelReady22 || FN.t < (p.returnLabelRetry22 || 0)) return;
  try {
    if (
      api.setOtherEntitySettings(p.id, p.returnLabel17, {
        multilineTextBox: {
          content: [
            {
              str: "RETURN TO LOBBY\nE · Original matchmaking hub",
              style: { fontSize: "1.1em", fontWeight: "bold", color: "#f5dda0" },
            },
          ],
          backgroundColor: "rgba(13,28,33,.9)",
          visibleThroughWalls: true,
        },
        interactable: true,
        interactionPrompt: "Return to original lobby",
      }) === false
    )
      throw Error("Door sign rejected");
    p.returnLabelReady22 = true;
  } catch (err) {
    p.returnLabelRetry22 = FN.t + 20;
    glWarn("Door sign retry: " + err);
  }
}
n16_details = function (p) {
  var list = p.detailPlan16 || [];
  if (N11.allocTick !== FN.t) {
    N11.allocTick = FN.t;
    N11.allocs = 0;
  }
  var budget = Math.max(0, Math.min(4, 6 - N11.allocs));
  while (budget-- > 0 && list.length) {
    var d = list[0],
      id = n11_createMesh(
        "Box",
        {
          width: d.size[0],
          height: d.size[1],
          depth: d.size[2],
          diffuseColor: d.texture ? [255, 255, 255] : d.color,
          texture: d.texture || undefined,
          emissiveColor: d.tag === "cable" ? [38, 45, 32] : [0, 0, 0],
          center22: true,
        },
        "",
        undefined,
        p.id,
      );
    if (id === null || id === undefined) break;
    list.shift();
    p.roomMeshes.push(id);
    var a = shPoint(d.at);
    api.setPosition(id, a[0], a[1], a[2]);
    if (d.rotation) api.setEntityRotation(id, 0, 0, d.rotation);
    if (d.tag === "grip" || d.tag === "gripstem") {
      p.zipGrip16 = p.zipGrip16 || [];
      p.zipGrip16.push({ id: id, dy: d.tag === "grip" ? 1.88 : 1.64 });
    }
    if (d.tag === "returnLabel") {
      p.returnLabel17 = id;
      p.returnLabelReady22 = false;
    }
  }
  n22_doorLabel(p);
};
n13_npcSkinTick = function (p) {
  for (var i = 0; i < (p.npcSkins13 || []).length; i++) {
    var s = p.npcSkins13[i];
    if (s.failed && FN.t >= (s.retry22 || 0)) {
      s.failed = false;
      s.attempts22 = (s.attempts22 || 0) + 1;
      s.retry22 = FN.t + Math.min(200, 20 * Math.pow(2, Math.min(4, s.attempts22)));
    }
  }
  return n19_skin(p);
};

function fActorsClear(p) {
  p.returnLabelReady22 = false;
  p.returnLabelRetry22 = 0;
  p.interactAt12 = undefined;
  p.eUntil12 = undefined;
  if (p.map) fMapClose(p);
  p.menu = null;
  p.interactions07 = [];
  p.hidden06 = false;
  n04_fActorsClear(p);
}
var n22_mark = extraMark;
extraMark = function (b, i, z, y, w, h, len, color) {
  if (b.kind === 8 && b.draw22) b.draw22[i] = true;
  return n22_mark(b, i, z, y, w, h, len, color);
};
function n22_attackVisual(p, pl) {
  var b = p.boss;
  if (!b || b.kind !== 8 || b.marks.length < 7) return;
  var wind = b.state === "royalWind19" || b.state === "sovereignWind",
    strike = b.state === "royalStrike19" || b.state === "sovereignStrike";
  if (!wind && !strike) return;
  var m = b.state.indexOf("sovereign") === 0 ? b.pattern15 : b.move19,
    from = b.from19 === undefined ? b.z : b.from19,
    target = m < 3 ? b.target15 : b.mark19,
    u = brClamp((BR.t - b.t0) / (m === 3 ? 32 : m === 4 ? 20 : m === 5 ? 12 : 40), 0, 1),
    col = wind ? "#ecc574" : "#edbfd5";
  function mark(i, x, y, h, len, c) {
    extraMark(b, i, x, y, 0.25, h, Math.max(0.08, len), c || col);
  }
  function path(a, z) {
    mark(0, (a + z) / 2, 0.08, 0.12, Math.abs(z - a) + 1.4);
  }
  if (wind) {
    if (m === 0 || m === 5 || m === 7)
      path(b.z, m === 0 ? brClamp(b.target15 + b.face * 2, BR_ZMIN + 1, BR_ZMAX - 1) : b.target19);
    else if (m === 1) {
      mark(0, b.target15, 0.06, 0.12, 2);
      mark(1, b.target15, 1.2, 2.2, 0.16);
    } else if (m === 2 || m === 8 || m === 11) path(BR_ZMIN, BR_ZMAX);
    else if (m === 9) {
      for (var i = 0; i < 3; i++) mark(i, b.mark19 + (i - 1) * 2, 0.06, 0.12, 1.1);
    } else if (m === 10) {
      var gap = brClamp(b.mark19, BR_ZMIN + 3, BR_ZMAX - 3);
      mark(0, (BR_ZMIN + gap - 1.2) / 2, 0.08, 0.12, gap - 1.2 - BR_ZMIN);
      mark(1, (BR_ZMAX + gap + 1.2) / 2, 0.08, 0.12, BR_ZMAX - gap - 1.2);
      mark(2, gap, 0.09, 0.13, 2.4, "#a2ebca");
    } else if (m === 6) {
      mark(0, b.z, 1.1, 1.8, 0.18, "#a2ebca");
      mark(1, b.z - 1, 0.3, 0.15, 0.8, "#a2ebca");
      mark(2, b.z + 1, 0.3, 0.15, 0.8, "#a2ebca");
    } else mark(0, b.mark19, 0.09, 0.15, m === 4 ? 2 : 1.4);
    return;
  }
  if (m === 0 || m === 1 || m === 5) {
    mark(0, b.z, b.y + 1, 0.17, 2.1);
    mark(2, b.z - b.face * 0.8, b.y + 0.7, 0.14, 1.4);
  } else if (m === 2) {
    var d = 36,
      v = brClamp((BR.t - b.t0) / d, 0, 1),
      x = b.face > 0 ? BR_ZMIN + v * (BR_ZMAX - BR_ZMIN) : BR_ZMAX - v * (BR_ZMAX - BR_ZMIN);
    mark(1, x, 0.55, 1.05, 1.1);
  } else if (m === 3) mark(1, from + (b.target19 - from) * u, 1.2, 0.24, 1.4, "#f1f5db");
  else if (m === 4) {
    mark(1, b.mark19, 0.08, 0.16, 2);
    mark(2, b.mark19 - 1, 0.5, 1, 0.14);
    mark(3, b.mark19 + 1, 0.5, 1, 0.14);
  } else if (m === 7) {
    var eu = brClamp((u - 0.45) / 0.4, 0, 1),
      x = from + (b.target19 - from) * eu;
    mark(1, x, 1.15, 1.7, 0.45, "#bbcdeb");
    mark(2, x + 0.65, 0.8, 0.15, 1.3, "#f1f5db");
  } else if (m === 8) {
    for (var i = 0; i < 2; i++) {
      var x = i ? BR_ZMAX - u * (BR_ZMAX - BR_ZMIN) : BR_ZMIN + u * (BR_ZMAX - BR_ZMIN);
      mark(i + 1, x, i ? 2.1 : 0.65, 0.25, 1.3);
    }
  } else if (m === 9) {
    for (var i = 0; i < 3; i++) mark(i + 1, b.mark19 + (i - 1) * 2, 1.1, 2.2, 1.1);
  } else if (m === 10) {
    var gap = brClamp(b.mark19, BR_ZMIN + 3, BR_ZMAX - 3);
    mark(1, (BR_ZMIN + gap - 1.2) / 2, 0.6, 1.2, gap - 1.2 - BR_ZMIN);
    mark(2, (BR_ZMAX + gap + 1.2) / 2, 0.6, 1.2, BR_ZMAX - gap - 1.2);
    mark(3, gap, 0.06, 0.12, 2.4, "#a2ebca");
  }
}
var n22_future = n13_futureTick;
n13_futureTick = function (p, pl) {
  var b = p.boss;
  if (!b) return;
  b.draw22 = {};
  n22_future(p, pl);
  if (p.boss !== b) return;
  n22_attackVisual(p, pl);
  var old = b.visibleMarks22 || {};
  for (var i in old) if (!b.draw22[i]) bsHideMark(b, Number(i));
  b.visibleMarks22 = b.draw22;
  b.draw22 = null;
};
null;
BR_BOSSES[7].n = "Veyra of Tomorrow";
var n22_survivors = n21_survivors;
n21_survivors = function (p, budget) {
  var before = (p.survivors21 || []).map(function (q) {
    return q.id;
  });
  n22_survivors(p, budget);
  var current = (p.survivors21 || []).map(function (q) {
    return q.id;
  });
  for (var n = 0; n < before.length; n++) {
    var old = before[n];
    if (old === null || current.indexOf(old) >= 0) continue;
    var dead = {};
    p.npcSkins13 = (p.npcSkins13 || []).filter(function (s) {
      if (s.npc !== old) return true;
      for (var j = 0; j < s.ids.length; j++) {
        var id = s.ids[j];
        dead[id] = true;
        shTry(
          (function (id) {
            return function () {
              api.removeFollowingEntityFromPlayer(old, id);
            };
          })(id),
        );
        brDelete(id);
      }
      return false;
    });
    p.roomMeshes = p.roomMeshes.filter(function (id) {
      return !dead[id];
    });
    p.interactions07 = (p.interactions07 || []).filter(function (q) {
      return !dead[q.id];
    });
    if (p.skinKnown13) delete p.skinKnown13[old];
  }
};
null;
SH_META.version = "hollowreach23-dialogue-and-final-guardian";
FIN_HP[8] = 160;
var n23_buttons = glButtons;
glButtons = function () {
  var b = n23_buttons(),
    p = GL.p;
  if (!p || !p.menu) return b;
  var m = p.menu;
  b = b.filter(function (q) {
    return q.id !== "gl_attack" && q.id !== "gl_next19";
  });
  if (m.page === m.pages.length - 1 && m.options.length > 1)
    b.push({ id: "gl_next19", keycode: "KeyJ", icon: "arrow-right", description: "Next option" });
  return b;
};
var n23_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, button) {
  var p = GL.p;
  if (p && p.id === id && p.menu && (button === "gl_next19" || button === "gl_attack")) {
    var m = p.menu;
    if (m.page !== m.pages.length - 1 || m.options.length < 2) return;
    if (p.nextDialogue23 !== undefined && FN.t - p.nextDialogue23 < 4) return;
    p.nextDialogue23 = FN.t;
    m.revealUntil15 = 0;
    m.reveal = false;
    n18_next(p);
    return;
  }
  return n23_press(id, button);
};

function s03Dialogue(p, speaker, line, voice, animate) {
  var value =
      line === null
        ? null
        : { speakerName: speaker, line: line, voice: voice || "soft", animateIn: !!animate },
    key = JSON.stringify(
      value && { speakerName: value.speakerName, line: value.line, voice: value.voice },
    );
  if (p.dialogueKey === key) return;
  p.dialogueKey = key;
  try {
    glOption(p, "dialogue", value, true);
  } catch (e) {
    p.dialogueKey = null;
    throw Error("Native dialogue panel rejected: " + e);
  }
}
var n23_state = bsSetState;
bsSetState = function (b, state, ticks) {
  if (b.kind === 8) {
    if (state === "recover") ticks = b.phase === 2 ? 10 : 16;
    else if (state === "stalk") ticks = b.phase === 2 ? 8 : 12;
    else if (state === "sovereignWind" || state === "royalWind19")
      ticks = Math.max(b.phase === 2 ? 14 : 16, Math.round(ticks * (b.phase === 2 ? 0.72 : 0.8)));
  }
  return n23_state(b, state, ticks);
};
var n23_hit = bsHitPlayer;
bsHitPlayer = function (p, pl, reason) {
  if (!p.boss || p.boss.kind !== 8) return n23_hit(p, pl, reason);
  if (pl.invuln) return;
  return brHurt(p, reason, p.boss.z, 2 * BR_MASK);
};
null;
SH_META.version = "hollowreach24-veyra-audit-repairs";
function n24_currencyOnly(id) {
  var value = n17_refreshBalance(id),
    entry = N17.players[id] || (N17.players[id] = {});
  if (
    typeof api.resetShopItemForPlayer === "function" &&
    !entry.currencyUiCleared24 &&
    FN.t >= (entry.currencyUiRetry24 || 0)
  ) {
    try {
      if (api.resetShopItemForPlayer(id, N17.walletCategory, "balance") === false)
        throw Error("Retired Coins item cleanup rejected");
      entry.currencyUiCleared24 = true;
    } catch (err) {
      entry.currencyUiAttempts24 = (entry.currencyUiAttempts24 || 0) + 1;
      entry.currencyUiRetry24 =
        FN.t + Math.min(200, 20 * Math.pow(2, Math.min(4, entry.currencyUiAttempts24 - 1)));
      glWarn("Retired Coins UI retry: " + err);
    }
  }
  return value;
}
var n24_boot = n21_boot;
n21_boot = function () {
  n24_boot();
  if (typeof api.resetShopItemForPlayer !== "function") return;
  var ids = api.getPlayerIds();
  for (var i = 0; i < ids.length; i++) {
    var entry = N17.players[ids[i]];
    if (entry && !entry.currencyUiCleared24 && FN.t >= (entry.currencyUiRetry24 || 0))
      n24_currencyOnly(ids[i]);
  }
};
var n24_buttons = glButtons;
glButtons = function () {
  return n24_buttons().filter(function (q) {
    if (q.id !== "gl_panel17") return true;
    if (!GL.p || !shOwner(GL.p.id)) return false;
    q.description = "Owner controls";
    return true;
  });
};
function n24_survivorRole(p, id) {
  for (var i = 0; i < (p.survivors21 || []).length; i++) if (p.survivors21[i].id === id) return i;
  return 0;
}
function n24_detailRetry(d, err) {
  d.attempts24 = (d.attempts24 || 0) + 1;
  d.retryAt24 = FN.t + Math.min(200, 20 * Math.pow(2, Math.min(4, d.attempts24 - 1)));
  glWarn("Detail transform retry: " + err);
}
n16_details = function (p) {
  var list = p.detailPlan16 || [];
  if (N11.allocTick !== FN.t) {
    N11.allocTick = FN.t;
    N11.allocs = 0;
  }
  var work = 4;
  while (work-- > 0 && list.length) {
    var d = list[0];
    if (FN.t < (d.retryAt24 || 0)) break;
    try {
      if (d.id24 === undefined) {
        if (N11.allocs >= 6) break;
        var id = n11_createMesh(
          "Box",
          {
            width: d.size[0],
            height: d.size[1],
            depth: d.size[2],
            diffuseColor: d.texture ? [255, 255, 255] : d.color,
            texture: d.texture || undefined,
            emissiveColor: d.tag === "cable" ? [38, 45, 32] : [0, 0, 0],
            center22: true,
          },
          "",
          undefined,
          p.id,
        );
        if (id === null || id === undefined || id === false) throw Error("Detail allocation pending");
        d.id24 = id;
        p.roomMeshes.push(id);
      }
      if (!d.positioned24) {
        var a = shPoint(d.at);
        if (api.setPosition(d.id24, a[0], a[1], a[2]) === false)
          throw Error("Detail position rejected");
        d.positioned24 = true;
      }
      if (!d.rotated24) {
        if (d.rotation && api.setEntityRotation(d.id24, 0, 0, d.rotation) === false)
          throw Error("Detail rotation rejected");
        d.rotated24 = true;
      }
      if (d.tag === "grip" || d.tag === "gripstem") {
        p.zipGrip16 = p.zipGrip16 || [];
        p.zipGrip16.push({ id: d.id24, dy: d.tag === "grip" ? 1.88 : 1.64 });
      }
      if (d.tag === "returnLabel") {
        p.returnLabel17 = d.id24;
        p.returnLabelReady22 = false;
      }
      list.shift();
    } catch (err) {
      n24_detailRetry(d, err);
      break;
    }
  }
  n22_doorLabel(p);
};
n11_mapPump = function (p) {
  var m = p.map;
  if (!m || FN.t < (m.retry22 || 0)) return;
  var spare = Math.max(0, 6 - (N11.allocTick === FN.t ? N11.allocs : 0));
  for (var i = 0; i < m.items.length; i++) {
    var q = m.items[i];
    try {
      if (q.id === null) {
        if (spare <= 0) continue;
        var id = n11_createMesh(q.kind, q.nativeOpts, "", undefined, p.id);
        spare--;
        if (id === null || id === undefined || id === false)
          throw Error("Mesh atlas allocation pending");
        q.id = id;
        m.parts.push(id);
      }
      if (q.line && !q.rotationReady24) {
        if (api.setEntityRotation(q.id, 0, 0, q.angle07) === false)
          throw Error("Map link rotation rejected");
        q.rotationReady24 = true;
      }
      n22_mapLabel(p, q);
    } catch (err) {
      m.retry22 = FN.t + 20;
      glWarn("Mesh atlas retry: " + err);
      break;
    }
  }
  fMapLayout(p);
};
null;
SH_META.version = "hollowreach25-veyra-lore";
var N25_LORE = {
  fall: [
    "SilkFly",
    "The bell once warned us when a roof was failing. Then the court made it ring for waking, working, even mourning. I loosened your cage because I heard someone inside it refuse the rhythm. Follow the lanterns. Do not mistake breaking a cage for bringing its prisoners home.",
  ],
  shelter: [
    "The Pilgrim",
    "My daughter Sera worked the lower looms. Her letters grew shorter as the bell rang longer. The last one said: I have left a space for you. I thought she meant a grave. If you find her, tell her I am still keeping the lamp lit. Bring me an answer, not a crown.",
  ],
  refuge: [
    "The Bellkeeper",
    "I rang the first alarm when the looms began to fail. Veilmother ordered me to keep ringing so nobody would hear the workers below. I told myself a warning could not become a weapon. Then I watched people keep working through it. I do not ask you to forgive me. Open a road my bell cannot close.",
  ],
  spindle: [
    "Sera, the Last Weaver",
    "I am the Pilgrim’s daughter. I stopped writing when letters began to count as stolen work. I kept a place in this weave for home, not for a grave. This spindle holds the service doors shut. Release it and the youngest can cross without climbing the broken stairs. A way out should fit more than its strongest traveller.",
  ],
  reliquary: [
    "Iri, the Namekeeper",
    "My sister crossed the glass road. The court erased her name before anyone knew whether she had died. These marks are the people their records refuse to hold. I cannot promise that remembering will bring them back. I can refuse to let a ruler decide they never lived.",
  ],
  workshop: [
    "The Glasswright’s Apprentice",
    "My master made glass to carry the warning farther. The court taught it to repeat a command. He keeps replacing cracked panes because he thinks silence will bring the roofs down. He has forgotten that hands can hold a roof without a bell ordering them. Stop him, and I can reforge a Needle that cuts the command, not the people carrying it.",
  ],
  cistern: [
    "Orr, the Cistern Keeper",
    "The throne still has water. The lower wells do not. I kept the pumps running because one family was sleeping behind this wall. Turn this wheel and the service channel opens back to your road. I will hold it for the next family too. Saving a kingdom ought to begin somewhere smaller than a throne.",
  ],
  watcher: [
    "Nemi, the Watcher",
    "I was taught to recognise the ruler’s procession by its bell. The one beyond Veilmother walks without an escort. I know those footsteps. I have heard them hesitate at this very stair. Be careful of someone who remembers your choices so well that she forgets you can make another.",
  ],
  belfry: [
    "The Bellkeeper",
    "Veilmother carries the command. Veyra seals the exits. They call it protection because neither can bear to watch the kingdom fall. I used that word too. When the bell stops, the roofs will still need mending. That is not a reason to keep the workers chained beneath them.",
  ],
};
for (var n25key in N25_LORE) {
  var n25i = fIndex(n25key);
  if (n25i >= 0) {
    n15_lore[n25key] = N25_LORE[n25key];
    F_ROOMS[n25i].speech = [N25_LORE[n25key][1]];
  }
}
var N25_STONES = {
  seamer_rest:
    "Once this gate measured the weight a bridge could bear. The court changed its marks. Now it measures who is permitted to cross.",
  loom: "The first threads held up a roof. Later knots tethered the hands beneath it. No one recorded the day the repair became a restraint.",
  thread:
    "A warning knot should come loose when the danger passes. Every knot here has been tightened twice.",
  threadless:
    "Where the command cannot reach, the workers have tied loose threads between their doors. The knots can be opened from either side.",
  reliquary:
    "The rainmark lists no victories and names no rulers. Beside one name, Iri has left the space where an account of her sister’s death should be. The court’s silence is not proof that she never lived.",
  spindle:
    "The spindle binds the service gates to the royal road. Beneath its seal: For their safety. Someone has scratched a smaller crossing beside it, wide enough for children to walk together.",
  cistern:
    "The pump’s service wheel has been turned so often that the metal has worn to the shape of a hand. Beyond it, water runs toward rooms the throne has stopped counting.",
  watcher:
    "A needle-scratch beneath the broken bell reads: I remember standing here. A second line, deeper: Remembering is not the same as being right.",
};
for (var n25stone in N25_STONES) {
  var n25r = fIndex(n25stone);
  if (n25r >= 0) F_ROOMS[n25r].inscription = N25_STONES[n25stone];
}
F04_LORE.reliquary = ["THE NAMES THE COURT REMOVED", N25_LORE.reliquary[1]];
F04_LORE.spindle = ["A PLACE LEFT OPEN", N25_LORE.spindle[1]];
F04_LORE.cistern = ["ONE FAMILY FIRST", N25_LORE.cistern[1]];
F04_LORE.watcher = ["A FAMILIAR FOOTSTEP", N25_LORE.watcher[1]];
F04_BOSS_LINES[1] =
  "This gate was built to hold a bridge together. I was ordered to keep it closed. I have forgotten which duty came first.";
F04_BOSS_LINES[2] =
  "I held this roof through a hundred winters. Every thread you cut carries weight. Tell me who will hold it when you are gone.";
F04_BOSS_LINES[3] =
  "I heard a warning break into a thousand voices. I gave it glass so none would be lost. Now you ask me to trust a silence I cannot repair.";
F04_BOSS_LINES[4] =
  "No court commands this bell. No throne can claim its voice. Hear what the rigger chose to leave beyond their reach.";
F04_BOSS_LINES[7] =
  "Every voice was different. I made them one, and the kingdom survived. Will you call that cruelty while its roofs still stand?";
F04_BOSS_LINES[8] =
  "I opened these gates. The bell fell silent. Then the roofs fell. I remember being you, certain that an open door was the end of the story. I came back to stop us. Put down your Needle. I can keep them safe.";
var N25_SURVIVORS = [
  "Sera is here. All this time I thought her silence meant I had lost her. You did not bring back the old kingdom. You brought my daughter somewhere she could answer. Leave the crown. We have a home to mend.",
  "I will not ring until someone asks me to. If a roof is failing, I will name the house and go there myself. A warning should tell people what is wrong, not what they must become. Remembering my part is where the work starts.",
  "The space in my weaving was for a homecoming. I can fill it now. There are still people on the other roads, and rooms that need a roof. Next time I tie a crossing, the ones using it will help me choose where it goes.",
  "My sister is not here. An open gate cannot undo that. But nobody beyond it can order me to forget her. Tonight I will say the names of the lost and the living. Neither list belongs to a ruler.",
];
var n25_near = fNearby;
fNearby = function (p) {
  var o = n25_near(p);
  if (o && o.type === "survivor13") {
    var role = Math.round((o.x - 24) / 3);
    if (role >= 0 && role < 4) o.line = N25_SURVIVORS[role];
  }
  return o;
};
null;
function n25_loreFor(p, id) {
  var base = N25_LORE[id] || n15_lore[id],
    text = base[1],
    r = p.run;
  if (id === "spindle" && r.discoveries.spindle)
    text =
      "You opened it. A way out that does not ask for a crown. I can leave the loom without leaving everyone behind. If you see the Pilgrim before I do, say I am coming home, not that the work is finished.";
  else if (id === "reliquary" && r.discoveries.rainmark)
    text =
      "You read them. Now someone beyond this chamber can say what the court erased. Remember my sister without promising to bring her back. A name is not a debt the living must die trying to repay.";
  else if ((id === "refuge" || id === "belfry") && r.defeated[7])
    text =
      "The command is gone. Listen: people are calling to one another without waiting for the bell. The roofs still need mending. This time I will ask for help, and leave room for someone to say no.";
  else if (id === "workshop" && r.defeated[3])
    text =
      "The glass is quiet enough to hear the hammer again. Your Needle can cut a command; mine can help repair what carried it. Neither of us has to inherit our master’s mistake.";
  else if (id === "fall" && r.defeated[1])
    text =
      "The brass gate is open. Good. Now remember why you crossed it. A broken lock is only a beginning if the people behind it can walk away.";
  return [base[0], text];
}
null;
(function () {
  var r = F_ROOMS[15];
  r.name = "The Fallen Cage · Court Viaduct";
  r.rawBytes = 2233;
  r.rects = 319;
  r.blocks = 3705;
  r.bounds = [
    [1, -7, -13],
    [39, 19, 2],
  ];
  r.solids = [
    [1, 8, 10],
    [31, 40, 10],
    [16, 31, 2],
  ];
})();
N25_LORE.fall = [
  "SilkFly",
  "Veyra asked us to watch the crossing. The others reached shelter; we stayed for you. Follow the lanterns to the Seamer. A broken lock is only the beginning: now we make a road the others can use.",
];
var N26 = (function () {
  var OP_ALL = [],
    OP_MATS = {};
  function OP_V(x, y, z) {
    this.x = x || 0;
    this.y = y || 0;
    this.z = z || 0;
  }
  OP_V.prototype.set = function (x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  };
  OP_V.prototype.setScalar = function (v) {
    return this.set(v, v, v);
  };
  OP_V.prototype.copy = function (v) {
    return this.set(v.x, v.y, v.z);
  };
  function material(color, glow) {
    var k = color + ":" + (glow || 0);
    if (!OP_MATS[k]) OP_MATS[k] = { color: color, glow: glow || 0 };
    return OP_MATS[k];
  }
  function OP_Mesh(g, m) {
    this.geometry = g;
    this.material = m || material("#ffffff");
    this.position = new OP_V();
    this.scale = new OP_V(1, 1, 1);
    this.rotation = new OP_V();
    this.visible = true;
    this.id = null;
    this.sig = null;
    this.lastPos = null;
    this.lastRot = null;
    OP_ALL.push(this);
  }
  function box(x, y, z, w, h, d, c) {
    var m = new OP_Mesh(null, material(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  var mode = "directed",
    target = new OP_V(),
    camPos = new OP_V();
  var camera = {
    position: new OP_V(),
    aspect: 16 / 9,
    look: new OP_V(),
    lookAt: function (x, y, z) {
      if (typeof x === "object") this.look.copy(x);
      else this.look.set(x, y, z);
    },
  };
  const actors = [],
    baseline = JSON.parse(JSON.stringify(moonSceneLite(0, MW_GUARD, MW_HERO)));
  for (let q of baseline) actors.push(new OP_Mesh(null, material(q.col)));
  const cageFloor = [
    box(0, 0, 0, 1.08, 0.15, 1.25, "#65746b"),
    box(0, 0, 0, 1.08, 0.15, 1.25, "#65746b"),
  ];
  const deck = [],
    rails = [];
  for (let i = 0; i < 6; i++) {
    let x = -11 + (i + 0.5) * (22 / 6);
    deck.push({
      m: box(x, 0.22, 0, 22 / 6 - 0.06, 0.48, 3.45, "#455252"),
      x: x,
      y: 0.22,
      z: 0,
      central: true,
    });
  }
  for (let i = 0; i < 4; i++) {
    let x = -8.25 + i * 5.5;
    rails.push({ m: box(x, 0.95, -1.7, 0.16, 0.8, 0.16, "#65746b"), x: x, y: 0.95, z: -1.7 });
  }
  var OP_GUARD_KEEP = [0, 11, 12, 15, 16, 19, 20, 43, 44, 46, 47, 49, 50, 52, 53, 55, 56, 58, 59];
  OP_ALL = actors
    .filter(function (m, i) {
      var q = baseline[i];
      if (q.tag === "hero") return [1, 7, 13, 16, 17, 18, 19].indexOf(q.index) < 0;
      if (q.tag === "guard0" || q.tag === "guard1") return OP_GUARD_KEEP.indexOf(q.index) >= 0;
      if (q.tag === "left" || q.tag === "right") return [0, 3, 4, 8, 9].indexOf(q.index) >= 0;
      return q.tag === "pole" || q.tag === "seal" || (q.tag.indexOf("fly") === 0 && q.index !== 0);
    })
    .concat(
      cageFloor,
      deck.map(function (d) {
        return d.m;
      }),
      rails.map(function (d) {
        return d.m;
      }),
    );
  OP_ALL.forEach(function (m) {
    m.rendered = true;
  });
  function OP_dropProgress(t, a, b) {
    var u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return u * u * u * u * (15 - 24 * u + 10 * u * u);
  }
  function OP_sceneFrame(seconds) {
    var t = seconds * OP_SCENE_RATE;
    pose(t);
    for (var i = 0; i < baseline.length; i++) {
      var q = baseline[i],
        m = actors[i];
      if ((q.tag === "guard0" || q.tag === "guard1") && q.index === 12) {
        m.scale.y = 0.4;
        m.position.x += Math.sin(m.rotation.z) * 0.095;
        m.position.y -= Math.cos(m.rotation.z) * 0.095;
      }
    }
    for (var a = 0; a < baseline.length; a++) {
      var q = baseline[a],
        m = actors[a];
      if (!m.rendered) continue;
      if (q.tag === "hero" && q.index === 0) {
        m.scale.x *= 1.18;
        m.scale.y *= 1.05;
        m.position.y -= 0.02;
      }
      if (q.tag.indexOf("fly") === 0) m.scale.x *= 1.3;
      if (q.tag === "guard0" || q.tag === "guard1") {
        if ([44, 47, 50, 53, 56, 59].indexOf(q.index) >= 0) {
          var extend = q.index === 56 || q.index === 59 ? 0.1 : 0.08;
          m.scale.y += extend;
          m.position.x -= (Math.sin(m.rotation.z) * extend) / 2;
          m.position.y += (Math.cos(m.rotation.z) * extend) / 2;
        }
      }
    }
    {
      var feet = [actors[10], actors[11]],
        bottom = Infinity;
      for (var j = 0; j < feet.length; j++) {
        var m = feet[j],
          r = m.rotation.z;
        bottom = Math.min(
          bottom,
          m.position.y -
            (Math.abs(Math.cos(r)) * m.scale.y) / 2 -
            (Math.abs(Math.sin(r)) * m.scale.x) / 2,
        );
      }
      for (var k = 0; k < baseline.length; k++)
        if (baseline[k].tag === "hero")
          actors[k].position.y += 0.6304 - 8.6304 * OP_dropProgress(t, 16, 20.2) - bottom;
    }
    OP_acting(t);
  }
  function OP_fallSquared(u) {
    return u * u * S(u, 0, 0.5);
  }
  function OP_acting(t) {
    var prepare = 0.075 * S(t, 15.2, 16) * (1 - OP_dropProgress(t, 16, 20.2)),
      land = 0.16 * Math.sin(Math.PI * S(t, 20.2, 21.4)),
      crouch = prepare + land;
    for (var i = 0; i < baseline.length; i++) {
      if (baseline[i].tag !== "hero") continue;
      var m = actors[i],
        n = baseline[i].index;
      if (n === 10 || n === 11) {
        var r = m.rotation.z,
          b =
            m.position.y -
            (Math.abs(Math.cos(r)) * m.scale.y) / 2 -
            (Math.abs(Math.sin(r)) * m.scale.x) / 2;
        m.scale.y *= 1 - crouch * 0.9;
        m.position.y =
          b + (Math.abs(Math.cos(r)) * m.scale.y) / 2 + (Math.abs(Math.sin(r)) * m.scale.x) / 2;
      } else m.position.y -= crouch;
    }
  }
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    S = (x, a, b) => {
      x = clamp((x - a) / (b - a));
      return x * x * x * (10 - 15 * x + 6 * x * x);
    },
    mix = (a, b, x) => a + (b - a) * x;
  function phase(t) {
    if (t < 7) return t;
    if (t < 10) return mix(7, 10.5, S(t, 7, 10));
    if (t < 12) return mix(10.5, 11.65, S(t, 10, 12));
    if (t < 14.5) return mix(11.65, 13.4, S(t, 12, 14.5));
    return mix(13.4, 13.79, S(t, 14.5, 16));
  }
  function limb(q, ay, az, by, bz, center) {
    q.y = (ay + by) / 2 + 0.5;
    q.z = center + (az + bz) / 2;
    q.h = Math.hypot(by - ay, bz - az);
    q.rot = Math.atan2(bz - az, by - ay);
  }
  function guardPose(frame, g, t, center) {
    const tag = "guard" + g,
      parts = {};
    frame.forEach((q) => {
      if (q.tag === tag) parts[q.index] = q;
    });
    const u = clamp(t / 7),
      speed = 4 * u * (1 - u),
      travel = S(t, 0, 7) * 3.5;
    for (const L of MW_GUARD.legs) {
      let ph = travel * 5.5 + (L.index === 0 || L.index === 3 ? 0 : Math.PI) + g * 0.65,
        stride = Math.sin(ph) * 0.13 * speed,
        lift = Math.pow(Math.max(0, Math.cos(ph)), 2) * 0.08 * speed,
        hip = (L.index >= 2 ? 0.3 : 0.46) * L.side,
        foot = (L.index >= 2 ? 0.6 : 0.89) * L.side + stride,
        fy = 0.05 + lift,
        dy = fy - 0.72,
        dz = foot - hip,
        d = Math.hypot(dy, dz),
        arc = Math.sqrt(Math.max(0, 0.49 * 0.49 - (d * d) / 4)),
        ky = (0.72 + fy) / 2 + ((L.side * dz) / d) * arc,
        kz = (hip + foot) / 2 - ((L.side * dy) / d) * arc;
      limb(parts[L.leg], 0.72, hip, ky, kz, center);
      limb(parts[L.shin], ky, kz, fy, foot, center);
      limb(parts[L.foot], fy, foot, fy, foot + L.side * 0.12, center);
      parts[L.leg].h = parts[L.shin].h = 0.49;
    }
    for (let si of [-1, 1]) {
      let n = si < 0 ? 55 : 58,
        release = S(t, 15.35, 16.15),
        hy = mix(3.52, 1.05, release),
        hz = si * (1.18 + 0.07 * release),
        ay = 1.96,
        az = 0.72 * si,
        dy = hy - ay,
        dz = hz - az,
        d = Math.hypot(dy, dz),
        u = Math.hypot(0.72, 0.25),
        v = Math.hypot(0.84, 0.21),
        along = (u * u - v * v + d * d) / (2 * d),
        arc = Math.sqrt(Math.max(0, u * u - along * along)),
        ey = ay + (dy / d) * along - ((si * dz) / d) * arc,
        ez = az + (dz / d) * along + ((si * dy) / d) * arc;
      limb(parts[n], ay, az, ey, ez, center);
      limb(parts[n + 1], ey, ez, hy, hz, center);
      parts[n].h = u;
      parts[n + 1].h = v;
      parts[n + 2].y = hy + 0.5;
      parts[n + 2].z = center + hz;
    }
  }
  function rotatePoint(q, pivotY, pivotZ, a) {
    let y = q.y - pivotY,
      z = q.z - pivotZ;
    q.y = pivotY + y * Math.cos(a) - z * Math.sin(a);
    q.z = pivotZ + y * Math.sin(a) + z * Math.cos(a);
    q.rot += a;
  }
  function pose(t) {
    const s = phase(t),
      f = moonSceneLite(s, MW_GUARD, MW_HERO),
      proc = 39.35 + S(s, 0, 7) * 0.8,
      shift = -3.5 + 3.5 * S(t, 0, 7) - (proc - 40.15);
    f.forEach((q) => (q.z += shift));
    let center = 40.15 - 3.5 + 3.5 * S(t, 0, 7);
    guardPose(f, 0, t, center - 5.75);
    guardPose(f, 1, t, center + 5.75);
    const landAt = 20.2,
      flight = OP_dropProgress(t, 16, landAt),
      drop = 8.6304 * flight,
      landDip = 0.23 * Math.sin(Math.PI * S(t, landAt, 21.4)),
      recover = S(t, 21.4, 22.5),
      heroLean =
        0.1 * S(t, 7.2, 9.2) -
        0.18 * S(t, 14.7, 16) +
        0.32 * flight -
        0.24 * S(t, landAt, 21.4) -
        0 * recover;
    for (let q of f) {
      let tag = q.tag;
      if (tag === "hero") {
        let n = MW_HERO[q.index].name,
          head = ["mask", "hornA", "hornB", "eye", "eyeFar", "tipA", "tipB"].includes(n);
        rotatePoint(q, 1.3, center, heroLean);
        if (head) rotatePoint(q, 1.65, center + 0.04, -0.15 * S(t, 7, 9) + 0.15 * S(t, 12, 14));
        if (n === "arm" || n === "armFar")
          rotatePoint(
            q,
            1.25,
            center + 0.1,
            0.5 * S(t, 10, 12) - 0.5 * S(t, 15, 16) + 0.32 * flight - 0.32 * recover,
          );
        if (n === "legA" || n === "legB")
          q.rot += (n === "legA" ? 1 : -1) * (0.23 * flight + 0.35 * landDip) * (1 - recover);
        if (n === "hem" || n === "scarf") {
          q.rot += Math.sin(t * 4) * 0.025 + 0.18 * flight * (1 - recover);
          q.z -= 0.09 * flight * (1 - recover);
        }
        q.y -= drop + landDip;
        q.z += 0.5 * flight;
      }
      if (tag === "seal") {
        let fade = 1 - S(t, 11.8 + q.index * 0.22, 12.4 + q.index * 0.22);
        q.w *= fade;
        q.h *= fade;
        q.d *= fade;
        q.visible = fade > 0.015;
        q.rot += 0.12 * S(t, 11.2 + q.index * 0.22, 12.4 + q.index * 0.22);
      }
      if (tag === "left" || tag === "right" || tag === "seal") {
        if (t > 16) {
          let u = t - 16,
            side = tag === "left" ? -1 : 1;
          rotatePoint(q, 2.5, center, side * 0.3 * S(t, 16, 17.8));
          q.y -= 1.3 * OP_fallSquared(u);
          q.x -= 6.5 * S(t, 16, 17.65);
          q.z += side * 4.8 * S(t, 16, 18);
          q.visible = q.visible && t < 19.2;
        }
      }
      if (tag === "guard0" || tag === "guard1") {
        let g = tag === "guard0" ? 0 : 1,
          u = Math.max(0, t - 16.05 - g * 0.12),
          a = (g ? 1 : -1) * 0.35 * S(t, 16, 18);
        rotatePoint(q, 2, center + (g ? 5.75 : -5.75), a);
        q.y -= 1.35 * OP_fallSquared(u);
        q.x -= 6.5 * S(t, 16, 17.65);
        q.visible = t < 19.5;
      }
      if (tag === "pole") {
        let u = Math.max(0, t - 15.95);
        q.y -= 1.35 * OP_fallSquared(u);
        q.x -= 6.5 * S(t, 16, 17.65);
        q.rot += u * S(u, 0, 0.5) * 0.55;
        q.z -= u * S(u, 0, 0.5) * 0.6;
        q.visible = t < 19.1;
      }
      if (tag.startsWith("fly")) {
        if (t > 14.5) {
          let u = t - 14.5,
            i = Number(tag.slice(3));
          q.z += (i % 2 ? 1 : -1) * u * S(u, 0, 0.5) * 0.95;
          q.y += u * S(u, 0, 0.5) * 0.75;
          q.w *= 1 - S(t, 16, 17.1);
          q.h *= 1 - S(t, 16, 17.1);
          q.d *= 1 - S(t, 16, 17.1);
          q.visible = t < 17.1;
        }
      }
    }
    for (let i = 0; i < f.length; i++) {
      let q = f[i],
        m = actors[i];
      if (!m.rendered) continue;
      m.visible = q.visible && Math.min(q.w, q.h, q.d) > 1e-4;
      m.position.set(q.z - 40, q.y, q.x - 8);
      m.scale.set(Math.max(1e-4, q.d), Math.max(1e-4, q.h), Math.max(1e-4, q.w));
      m.rotation.set(0, 0, -q.rot);
      if (q.tag === "seal") {
        m.material = material(t > 10 ? "#eff6d5" : q.col, t > 10 ? 0.5 : 0);
      } else if (q.tag === "silk") m.material = material("#eefcf0", 0.4);
    }
    for (let i = 0; i < 2; i++) {
      const q = f.find((q) => q.tag === (i ? "right" : "left") && q.index === 4),
        m = cageFloor[i];
      m.position.set(q.z - 40 + 0.19 * Math.sin(q.rot), q.y + 0.19 * Math.cos(q.rot), q.x - 8 - 0.2);
      m.rotation.z = -q.rot;
      m.visible = q.visible;
    }
    for (let d of deck) {
      let u = Math.max(0, t - 16 - Math.abs(d.x) * 0.025);
      d.m.position.set(d.x, d.y - 0.06 * S(t, 15.2, 16), d.z);
      d.m.rotation.set(0, 0, Math.sign(d.x) * 0.015 * S(t, 15.2, 16));
      if (d.central && u > 0) {
        d.m.position.y -= 1.45 * OP_fallSquared(u);
        d.m.position.z -= 6 * S(u, 0, 1.6);
        d.m.position.x += Math.sign(d.x) * 0.12 * u * S(u, 0, 0.5);
        d.m.rotation.z += Math.sign(d.x) * u * S(u, 0, 0.5) * 0.3;
        d.m.rotation.x = u * S(u, 0, 0.5) * 0.18;
      }
      d.m.visible = d.m.position.y > -20;
    }
    for (let d of rails) {
      let u = Math.max(0, t - 16);
      d.m.position.set(d.x, d.y - 1.4 * OP_fallSquared(u), d.z - 6 * S(u, 0, 1.6));
      d.m.rotation.z = Math.sign(d.x) * u * S(u, 0, 0.5) * 0.3;
      d.m.visible = d.m.position.y > -20;
    }
    let cx = center - 40 + 0.5 * flight,
      cy = 1.8 - 8.6304 * OP_dropProgress(t, 16, 19.35);
    if (mode === "directed") {
      let close = S(t, 7, 10) * (1 - S(t, 14.2, 16)),
        pull = S(t, 16, 18.4);
      target.set(cx, cy + 0.2, 0);
      camPos.set(
        cx + mix(0.8, 2, pull),
        cy + 3 - close * 0.6,
        Math.max(
          24 - close * 3 + pull * 1.5,
          16 / (2 * Math.tan((19 * Math.PI) / 180) * camera.aspect),
        ),
      );
      camera.position.copy(camPos);
      camera.lookAt(target);
    } else if (mode === "side") {
      camera.position.set(
        cx,
        cy + 2,
        Math.max(29, 16 / (2 * Math.tan((19 * Math.PI) / 180) * camera.aspect)),
      );
      camera.lookAt(cx, cy, 0);
    } else {
      target.set(cx, cy, 0);
      camera.position.set(
        target.x + dist * Math.sin(yaw) * Math.cos(pitch),
        target.y + dist * Math.sin(pitch),
        dist * Math.cos(yaw) * Math.cos(pitch),
      );
      camera.lookAt(target);
    }
    return f;
  }
  const captions = [
    { a: 0, b: 2.5, s: "REAR GUARD", v: "She only opened the refuge." },
    { a: 2.7, b: 5.2, s: "HORNET", v: "You heard them calling. You left them there." },
    { a: 5.4, b: 7.7, s: "LEAD GUARD", v: "Keep walking. The court wants her alive." },
    { a: 8, b: 10.5, s: "SilkFly", v: "Hold still. We can cut these bindings." },
    { a: 10.8, b: 12.6, s: "SilkFly", v: "The lower stones will hold. Trust us." },
    { a: 12.8, b: 13.6, s: "LEAD GUARD", v: "Pull back!" },
    { a: 17, b: 20.01, s: "SilkFly", v: "Veyra sent us. The others are safe." },
  ];
  var OP_DURATION = 20,
    OP_SCENE_RATE = 24 / OP_DURATION;
  function OP_color(c) {
    if (typeof c === "number") return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
    if (typeof c !== "string" || !/^#[0-9a-fA-F]{6}$/.test(c)) throw Error("Invalid colour " + c);
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  }
  function OP_optionsFor(m) {
    var c = OP_color(m.material.color),
      g = Math.max(0.22, m.material.glow || 0),
      o = {
        width: Math.max(0.001, m.scale.x),
        height: Math.max(0.001, m.scale.y),
        depth: Math.max(0.001, m.scale.z),
        diffuseColor: c,
        emissiveColor: c.map(function (v) {
          return Math.round(v * g);
        }),
        meshOffset: [0, 0, 0],
        hideDist: 160,
        backFaceCulling: true,
      };
    if (
      ["#354346", "#3c4a4b", "#455252", "#39484b", "#4b5754", "#475551", "#465450"].indexOf(
        m.material.color,
      ) >= 0
    )
      o.texture = m.material.color === "#455252" ? "Cracked Stone Bricks" : "Stone Bricks";
    return o;
  }
  function OP_q(n) {
    if (!isFinite(n)) throw Error("Non-finite transform");
    return Math.round(n * 1e4) / 1e4;
  }
  function OP_flush(m, create) {
    if (!m.visible && !create) {
      if (m.lastPos !== "hidden") {
        if (api.setPosition(m.id, OP.origin[0], OP.origin[1] - 90, OP.origin[2]) === false)
          throw Error("Hidden mesh position rejected");
        m.lastPos = "hidden";
      }
      return;
    }
    var sig = [
        OP_q(m.scale.x),
        OP_q(m.scale.y),
        OP_q(m.scale.z),
        m.material.color,
        m.material.glow || 0,
      ].join("|"),
      pos = [
        m.position.x + OP.origin[0],
        m.visible ? m.position.y + OP.origin[1] : OP.origin[1] - 90,
        m.position.z + OP.origin[2],
      ].map(OP_q),
      pk = pos.join(","),
      rot = [m.rotation.x, m.rotation.y, m.rotation.z].map(OP_q),
      rk = rot.join(",");
    if (create) {
      m.id = n11_createMesh("Box", OP_optionsFor(m), "", undefined, owner26.id);
      if (m.id === null || m.id === undefined || m.id === false)
        throw Error("Mesh budget exhausted at " + OP.prep + " / " + OP_ALL.length);
      m.sig = sig;
    } else if (sig !== m.sig) {
      if (n11_updateMesh(m.id, "Box", OP_optionsFor(m)) === false) throw Error("Mesh update rejected");
      m.sig = sig;
    }
    if (pk !== m.lastPos) {
      if (api.setPosition(m.id, pos[0], pos[1], pos[2]) === false)
        throw Error("Mesh position rejected");
      m.lastPos = pk;
    }
    if (rk !== m.lastRot) {
      if (api.setEntityRotation(m.id, rot[0], rot[1], rot[2]) === false)
        throw Error("Mesh rotation rejected");
      m.lastRot = rk;
    }
  }
  function OP_particles(x, y, z, count, color) {
    var p = [OP.origin[0] + x, OP.origin[1] + y, OP.origin[2] + z];
    try {
      api.playParticleEffect({
        dir1: [-1, -0.2, -1],
        dir2: [1, 1, 1],
        pos1: p,
        pos2: [p[0] + 0.15, p[1] + 0.2, p[2] + 0.15],
        texture: "drift",
        minLifeTime: 0.15,
        maxLifeTime: 0.6,
        minEmitPower: 0.3,
        maxEmitPower: 1.6,
        minSize: 0.04,
        maxSize: 0.1,
        manualEmitCount: count,
        gravity: [0, -1, 0],
        colorGradients: [{ timeFraction: 0, minColor: color, maxColor: color }],
        velocityGradients: [{ timeFraction: 0, factor: 1, factor2: 1 }],
        blendMode: 1,
      });
    } catch (e) {}
  }
  function OP_effects() {
    var t = OP.time * OP_SCENE_RATE;
    if (t >= 12 && !OP.fx.silk) {
      OP.fx.silk = true;
      OP_particles(0.15, 2.2, 0.2, 12, [0.92, 0.99, 0.93, 1]);
    }
    if (t >= 16 && !OP.fx.bridge) {
      OP.fx.bridge = true;
      OP_particles(0.15, 0.5, 0, 8, [0.65, 0.7, 0.64, 1]);
      OP_particles(-5.5, 0.45, 0, 4, [0.65, 0.7, 0.64, 1]);
      OP_particles(5.5, 0.45, 0, 4, [0.65, 0.7, 0.64, 1]);
    }
    if (t >= 20.2 && !OP.fx.land) {
      OP.fx.land = true;
      OP_particles(0.65, -7.95, -0.27, 8, [0.65, 0.7, 0.64, 1]);
    }
  }
  var owner26 = null,
    OP = { origin: null, state: "idle", prep: 0, time: 0, options: {}, fx: {} },
    saved26 = null,
    epoch26 = 0,
    caption26 = null,
    zoom26 = 0;
  function OP_now() {
    return n19_now();
  }
  function OP_set(k, v, required) {
    var key = JSON.stringify(v);
    if (OP.options[k] === key) return;
    glOption(owner26, k, v, required);
    OP.options[k] = key;
  }
  function ui26() {
    OP_set("middleTextTop", "Fallen Cage · " + OP.time.toFixed(1) + " / 20.0", false);
    OP_set("middleTextUpper", "", false);
    OP_set("middleTextLower", "E · Skip opening     Q · Leave game", false);
    OP_set("RightInfoText", "", false);
    var cap = null;
    for (var i = 0; i < captions.length; i++)
      if (OP.time >= captions[i].a && OP.time < captions[i].b) {
        cap = captions[i];
        break;
      }
    var key = cap ? cap.s + cap.v : "";
    if (caption26 !== key) {
      s03Dialogue(owner26, cap ? cap.s : null, cap ? cap.v : null, "soft", false);
      caption26 = key;
    }
  }
  function clear26(p) {
    if (owner26 !== p) return;
    for (var i = 0; i < OP_ALL.length; i++) {
      var m = OP_ALL[i];
      if (m.id !== null) brDelete(m.id);
      m.id = null;
      m.sig = m.lastPos = m.lastRot = null;
    }
    p.introParts = [];
    p.intro26 = false;
    p.introFrame = null;
    api.setVelocity(p.id, 0, 0, 0);
    if (saved26) {
      for (var k in saved26) {
        if (saved26[k] === undefined) fRestoreOption(p.id, k, undefined);
        else glOption(p, k, OP_clone(saved26[k]), false);
      }
    }
    if (typeof api.setCameraZoom === "function") api.setCameraZoom(p.id, zoom26);
    saved26 = null;
    p.hudKeys = {};
    p.dialogueKey = null;
    s03Dialogue(p, null, null);
    OP.state = "idle";
    OP.options = {};
    owner26 = null;
  }
  function start26(p) {
    if (p.intro26) return;
    fActorsClear(p);
    fHeroClear(p);
    p.mode = "introprep";
    p.menu = null;
    p.keys = {};
    p.mouse = false;
    p.motionSig = null;
    fMotion(p, false);
    owner26 = p;
    p.intro26 = true;
    p.opened26 = true;
    p.introParts = [];
    var b = fBase(FN.active);
    OP.origin = [b[0] + 20, b[1] + 10, b[2]];
    OP.state = "preparing";
    OP.time = 0;
    OP.prep = 0;
    OP.options = {};
    OP.fx = {};
    caption26 = null;
    zoom26 =
      typeof api.getClientOption(p.id, "playerZoom") === "number"
        ? api.getClientOption(p.id, "playerZoom")
        : 8;
    saved26 = {};
    var options = {
      forcedCameraDirection: [0, 0, -1],
      forcedCameraDirectionTransitionMs: 0,
      cameraPositionOffset: [0, 0, 0],
      cameraRotationOffset: [0, 0, 0],
      cameraRoll: 0,
      maxPlayerZoom: 0,
      playerZoom: 0,
      zoomOutDistance: 0,
      canUseZoomKey: false,
      movementBasedFovScale: 0,
      showBasicMovementControls: false,
      lightingOverride: false,
      ambientLightColourOverride: "#d0d9c9",
      skyLightColourOverride: "#d0d9c9",
      fogColourOverride: "#101d22",
      fogChunkDistanceOverride: 4,
      fogOnSkybox: true,
      cameraTint: [0, 0, 0, 1],
    };
    for (var k in options) {
      saved26[k] = OP_clone(api.getClientOption(p.id, k));
      OP_set(
        k,
        options[k],
        [
          "forcedCameraDirection",
          "cameraPositionOffset",
          "playerZoom",
          "maxPlayerZoom",
          "zoomOutDistance",
        ].indexOf(k) >= 0,
      );
    }
    OP_set("customButtons", n26_buttons(p), true);
    if (typeof api.setCameraZoom === "function") api.setCameraZoom(p.id, 0);
    api.setPlayerOpacity(p.id, 0);
    api.setPlayerOpacityForOnePlayer(p.id, p.id, 0);
    OP_sceneFrame(0);
    var xyz = [OP.origin[0] + 0.15, OP.origin[1] - 3.62, OP.origin[2] + 13];
    if (api.setPosition(p.id, xyz[0], xyz[1], xyz[2]) === false) throw Error("Opening camera rejected");
    api.setVelocity(p.id, 0, 0, 0);
  }
  function tick26(p) {
    if (owner26 !== p) return;
    if (OP.state === "preparing") {
      for (var i = 0; i < 6 && OP.prep < OP_ALL.length; i++) {
        var m = OP_ALL[OP.prep];
        OP_flush(m, true);
        p.introParts.push({ id: m.id });
        OP.prep++;
      }
      OP_set("middleTextTop", "Preparing opening · " + OP.prep + " / 85", false);
      if (OP.prep === OP_ALL.length) {
        OP.state = "playing";
        p.mode = "intro";
        epoch26 = OP_now();
        p.introAt = SH.tick;
        OP_set("cameraTint", null, false);
        ui26();
      }
      return;
    }
    OP.time = Math.max(OP.time, Math.min(20, (OP_now() - epoch26) / 1e3));
    OP_sceneFrame(OP.time);
    for (var i = 0; i < OP_ALL.length; i++) OP_flush(OP_ALL[i], false);
    OP_effects();
    ui26();
    if (OP.time >= 20) fIntroFinish(p);
  }
  function OP_clone(v) {
    return v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v;
  }
  return {
    start: start26,
    tick: tick26,
    clear: clear26,
    ui: ui26,
    active: function (p) {
      return owner26 === p;
    },
    parts: function () {
      return OP_ALL.length;
    },
    time: function () {
      return OP.time;
    },
  };
})();
var n26_buttonsOld = glButtons;
function n26_buttons(p) {
  return [
    { id: "gl_rest", keycode: "KeyE", icon: "forward", description: "Skip opening" },
    { id: "n26_leave", keycode: "KeyQ", icon: "door-open", description: "Leave game" },
  ];
}
glButtons = function () {
  return GL.p && GL.p.intro26 ? n26_buttons(GL.p) : n26_buttonsOld();
};
var n26_clearOld = fIntroClear;
fIntroClear = function (p) {
  if (p.intro26) N26.clear(p);
  else n26_clearOld(p);
};
fIntroStart = function (p) {
  try {
    N26.start(p);
  } catch (e) {
    glWarn("Opening preparation: " + e);
    fIntroFinish(p);
  }
};
fIntroTick = function (p) {
  try {
    N26.tick(p);
  } catch (e) {
    glWarn("Opening unavailable; continuing safely: " + e);
    fIntroFinish(p);
  }
};
fIntroFinish = function (p) {
  if (!p || GL.p !== p || (!p.intro26 && p.run.intro && F_ROOMS[FN.room].id !== "opening_scene"))
    return;
  fIntroClear(p);
  p.run.intro = true;
  p.mode = "loading";
  p.keys = {};
  p.mouse = false;
  p.motionSig = null;
  p.interactAt12 = FN.t;
  api.setVelocity(p.id, 0, 0, 0);
  fRequest(fIndex("fall"), 4, false);
};
var n26_depth = n13_lockDepth;
n13_lockDepth = function (p, capture) {
  if (p && p.intro26) return;
  n26_depth(p, capture);
};
var n26_hud = glHud;
glHud = function (p) {
  if (p && p.intro26) {
    N26.ui();
    return;
  }
  n26_hud(p);
};
var n26_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, b) {
  var p = GL.p,
    key = typeof b === "string" ? b : b && b.id;
  if (p && p.id === id && p.intro26) {
    if (key === "n26_leave") fLeave(id);
    else if (key === "gl_rest" || key === "gl_rest2") fIntroFinish(p);
    return;
  }
  return n26_press(id, b);
};
var n26_leave = fLeave;
fLeave = function (id) {
  var p = GL.p,
    was = p && p.id === id && p.opened26,
    z = was && p.opts.playerZoom && p.opts.playerZoom.v;
  n26_leave(id);
  if (was && typeof api.setCameraZoom === "function")
    api.setCameraZoom(id, typeof z === "number" ? z : 0);
};
SH_META.version = "hollowreach26-approved-opening08";
null;
var N27 = { key: "hollowreach_campaign_save_v1", loaded: {}, status: {}, last: 0 };
function n27_optional(r) {
  return !!r && (!!r.secret || r.id === "bellbeast_optional");
}
(function () {
  for (var i = 0; i < F_ROOMS.length; i++) {
    var r = F_ROOMS[i];
    if (n27_optional(r)) {
      delete r.rest;
      r.objects = r.objects.filter(function (o) {
        return o.type !== "rest";
      });
    }
    var seen = {};
    r.objects = r.objects.filter(function (o) {
      var k = o.type + ":" + (o.to || "");
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
    if (r.id === "weaver") r.hint = "Follow the stepped platforms and jump the gaps.";
    if (r.id === "shaft") {
      r.objects = r.objects.filter(function (o) {
        return !(o.type === "branch" && o.to === "bellbeast_optional");
      });
      for (var j = 0; j < r.objects.length; j++) {
        if (r.objects[j].type === "branch") r.objects[j].label = "Enter the Watcher’s Ledge";
        if (r.objects[j].type === "zipboss13") r.objects[j].label = "Lift to the Unrung Bell";
      }
    }
  }
})();
n13_npcSkinTick = function (p) {
  p.npcSkins13 = p.npcSkins13 || [];
  p.skinKnown13 = p.skinKnown13 || {};
};
s03Dialogue = function (p, speaker, line, voice, animate) {
  var value =
      line === null
        ? null
        : { speakerName: String(speaker), line: line, voice: voice || "soft", animateIn: false },
    key = JSON.stringify(value);
  if (p.dialogueKey === key) return;
  p.dialogueKey = key;
  glOption(p, "dialogue", value, true);
};
function n27_short(text) {
  var s = String(text).replace(/\s+/g, " ").trim();
  if (s.length <= 260) return s;
  var cut = s.slice(0, 260),
    at = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return at > 100 ? cut.slice(0, at + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
}
n11_pages = function (text) {
  return [n27_short(text)];
};
var n27_menu = fMenu;
fMenu = function (title, text, options) {
  n27_menu(title, n27_short(text), options);
  var p = GL.p;
  if (p && p.menu) {
    p.menu.pages = [n27_short(text)];
    p.menu.page = 0;
    p.menu.revealUntil15 = 0;
    glHud(p);
  }
};
var n27_near = fNearby;
fNearby = function (p) {
  if (!p || !glCan(p) || p.mode === "fight") return null;
  var at = glAt(p),
    r = F_ROOMS[FN.room],
    special = n27_near(p);
  if (special && ["return17", "survivor13"].indexOf(special.type) >= 0) return special;
  var best = null,
    dist = 1.85;
  for (var i = 0; i < r.objects.length; i++) {
    var o = r.objects[i];
    if (
      (o.type === "rest" && n27_optional(r)) ||
      (o.type === "shortcut" && !p.run.discoveries.spindle) ||
      (o.type === "discovery" && r.secret && p.run.discoveries[r.secret])
    )
      continue;
    var dx = Math.abs(o.x - at[0]);
    if (dx < dist && Math.abs((o.y === undefined ? fFloor(o.x) : o.y) - at[1]) < 2.3) {
      best = o;
      dist = dx;
    }
  }
  return best;
};

function glTargets(p) {
  p.checkpoint08 = [];
  var r = F_ROOMS[FN.room];
  if (r.id === "spindle" && !FN.run.discoveries.spindle)
    for (var i = 0; i < r.enemies.length; i++) delete FN.run.cleared[r.enemies[i].id];
  n04_glTargets(p);
  p.interactions07 = [];
  var r = F_ROOMS[FN.room];
  for (var i = 0; i < (p.npcIds || []).length; i++)
    n11_prompt(p, p.npcIds[i], "Speak to " + (p.npcName || "the traveller"), null);
  if (r.rest !== undefined) n11_checkpoint(p, r.rest);
  for (var n = 0; n < r.objects.length; n++) {
    var o = r.objects[n];
    if (o.type === "inscription" || o.type === "discovery") {
      var id = null;
      if (id !== null) {
        p.roomMeshes.push(id);
        n11_prompt(p, id, "Read inscription", o);
      }
    }
  }
  if (r.npc !== undefined && r.npc !== null) {
    var lore = N25_LORE[r.id] || n15_lore[r.id],
      name = lore ? lore[0] : p.npcName || "Traveller";
    p.npcName = name;
    for (var j = 0; j < (p.npcIds || []).length; j++) {
      api.setMobSetting(p.npcIds[j], "name", name);
      api.setPlayerOpacityForOnePlayer(p.id, p.npcIds[j], 1);
    }
  }
}
FIN_HP[8] = 96;
for (var n27i = 0; n27i < FIN_RIGS[8].length; n27i++) {
  var n27d = FIN_RIGS[8][n27i],
    n27name = n27d[7];
  if (n27name === "cloak" || n27name === "hem") n27d[6] = "#344c63";
  if (n27name.indexOf("arm") === 0) n27d[6] = "#7994a4";
  if (n27name === "collar" || n27name === "guard") n27d[6] = "#e0bb69";
  if (n27name.indexOf("horn") === 0) {
    n27d[4] *= 0.6;
    n27d[1] -= 0.15;
    n27d[6] = "#dfbd72";
  }
}
var n27_bossHit = bsHitPlayer;
bsHitPlayer = function (p, pl, reason) {
  if (p.boss && p.boss.kind === 8) {
    if (!pl.invuln) return brHurt(p, reason, p.boss.z, BR_MASK);
    return;
  }
  return n27_bossHit(p, pl, reason);
};
function n27_impact(p, b, old) {
  if (!b || b.hp >= old) return;
  b.hitFlash13 = SH.tick + 7;
  p.hitNotice = "HIT";
  p.hitUntil = SH.tick + 10;
  p.damageChip = { hp: old, until: SH.tick + 14 };
  glParticles([b.z, b.y + 1.5, 0.9], [255, 239, 187, 1], 10);
  glLine([b.z - 0.55, b.y + 0.9, 0.9], [b.z + 0.55, b.y + 2.1, 0.9], 5, [255, 245, 210]);
}
var n27_damage = fDamageBoss;
fDamageBoss = function (p, a, b, c) {
  var boss = p.boss,
    old = boss && boss.hp,
    out = n27_damage(p, a, b, c);
  n27_impact(p, boss, old);
  return out;
};
var n27_hit = glHit;
glHit = function (p, a, b, c, d) {
  var boss = p.boss,
    old = boss && boss.hp,
    out = n27_hit(p, a, b, c, d);
  if (boss && boss.hitFlash13 !== SH.tick + 7) n27_impact(p, boss, old);
  return out;
};
var n27_press = onPlayerPressedButton;
onPlayerPressedButton = function (id, button) {
  var key = typeof button === "string" ? button : button && button.id,
    p = GL.p;
  if (p && p.id === id && key === "gl_attack" && !p.menu && !p.map && !p.intro26 && glCan(p)) {
    p.keys.gl_attack = true;
    n12_count(p, "needle27");
    glAttack(p);
    return;
  }
  return n27_press(id, key);
};
var n27_release = onPlayerReleasedButton;
onPlayerReleasedButton = function (id, button) {
  var key = typeof button === "string" ? button : button && button.id;
  if (GL.p && GL.p.id === id && key === "gl_attack") GL.p.keys.gl_attack = false;
  return n27_release(id, key);
};
var n27_buttons = glButtons;
glButtons = function () {
  var b = n27_buttons();
  for (var i = 0; i < b.length; i++) {
    if (b[i].id === "gl_bind") {
      b[i].icon = "heart";
      b[i].description = "Bind · 5 Silk → 1 mask";
    }
    if (b[i].id === "gl_attack") b[i].icon = "cut";
  }
  return b;
};
n16_cable = function (p, a, b, t, c, tag) {
  var dx = b[0] - a[0],
    dy = b[1] - a[1];
  n16_plan(
    p,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    [t, Math.sqrt(dx * dx + dy * dy), t],
    c,
    null,
    -Math.atan2(dx, dy),
    tag,
  );
  p.detailPlan16[p.detailPlan16.length - 1].ends22 = [a.slice(), b.slice()];
};
n16_zipBuild = function (p, o) {
  var x = o.x,
    y = o.y,
    ux = x + 12,
    uy = y + 8;
  p.zipStation16 = {
    x: x,
    y: y,
    room: FN.room,
    path22: { a: [x, y + 0.04, 0.5], b: [ux, uy + 0.04, 0.5], gripHeight: 1.88 },
  };
  for (var side = 0; side < 2; side++) {
    var px = side ? ux : x,
      py = side ? uy : y,
      floor = fFloor(px),
      height = py + 2.35 - floor;
    if (floor < -5 || height <= 0) throw Error("Lift has no supported endpoint");
    n16_plan(
      p,
      [px - 0.65, floor + height / 2, -0.6],
      [0.3, height, 0.55],
      [116, 136, 128],
      "Stone Bricks",
    );
    n16_plan(p, [px - 0.65, floor + 0.18, -0.6], [1, 0.36, 1], [140, 153, 136], "Stone Bricks");
    n16_plan(p, [px, py + 2.2, -0.05], [1.65, 0.2, 1.5], [176, 175, 145], "Block of Iron");
    n16_plan(p, [px, py + 0.12, -0.25], [2.2, 0.24, 1.5], [140, 153, 136], "Stone Bricks");
  }
  n16_cable(p, [x, y + 1.92, 0.4], [ux, uy + 1.92, 0.4], 0.07, [231, 237, 213], "cable");
  n16_plan(p, [x, y + 1.92, 0.4], [0.36, 0.18, 0.32], [190, 194, 167], "Block of Iron", 0, "grip");
  n16_plan(p, [x, y + 1.68, 0.4], [0.09, 0.34, 0.09], [209, 216, 192], null, 0, "gripstem");
};
n17_queueDoor = function (p, x) {
  if (F_ROOMS[FN.room].id !== "road" || !p.run.exitCompleted19 || p.returnDoorQueued17) return;
  x = 60;
  var y = fFloor(x);
  p.returnDoorQueued17 = true;
  p.returnDoor17 = { x: x, y: y, room: FN.room };
  var parts = [
    [-1.55, 2, 0.5, 4, 0.8],
    [1.55, 2, 0.5, 4, 0.8],
    [0, 4.15, 3.6, 0.4, 0.9],
    [0, 0.12, 3.6, 0.24, 1.2],
    [-1.24, 2, 0.09, 3.7, 0.2],
    [1.24, 2, 0.09, 3.7, 0.2],
    [0, 3.87, 2.6, 0.12, 0.2],
  ];
  for (var i = 0; i < parts.length; i++) {
    var a = parts[i];
    n16_plan(
      p,
      [x + a[0], y + a[1], -0.45],
      a.slice(2),
      i > 3 ? [225, 190, 111] : [128, 150, 139],
      i > 3 ? null : "Stone Bricks",
      0,
      "returnDoor",
    );
  }
  n16_plan(p, [x, y + 4.65, 0], [0.1, 0.1, 0.1], [225, 190, 111], null, 0, "returnLabel");
};
function n27_payload(p) {
  var r = p.run;
  if (!r || r.practice15 || N15.practice) return null;
  var keep = [
    "visited",
    "defeated",
    "cleared",
    "discoveries",
    "checkpoint",
    "intro",
    "finished",
    "finished13",
    "activeTicks",
    "tutorial",
    "lessons13",
    "bellReward13",
    "needleReforged13",
    "skill",
    "branch15",
    "chapterII04",
    "runId16",
    "stats16",
    "deaths13",
    "finishTicks13",
    "hornetWon19",
    "exitCompleted19",
    "coinPaid16",
    "recordStored13",
    "rewardText16",
    "invalidRecord13",
    "lessonQueue13",
    "lessonOldSkill13",
  ];
  var run = {};
  for (var i = 0; i < keep.length; i++) if (r[keep[i]] !== undefined) run[keep[i]] = r[keep[i]];
  run.skill = p.skill || null;
  var room = F_ROOMS[FN.room],
    location = n27_optional(room) ? r.checkpoint : { room: room.id, x: glAt(p)[0] };
  if (!location || location.room === "opening_scene") location = r.checkpoint || { room: "fall", x: 4 };
  return { schema: 1, run: run, location: location };
}
function n27_valid(s) {
  if (!s || s.schema !== 1 || !s.run || !s.location) throw Error("Unknown campaign save schema");
  var r = s.run;
  for (var i = 0; i < 4; i++) {
    var k = ["visited", "defeated", "cleared", "discoveries"][i];
    if (!r[k] || typeof r[k] !== "object" || Array.isArray(r[k])) throw Error("Invalid saved " + k);
  }
  for (var key of ["checkpoint"]) {
    var a = r[key];
    if (
      !a ||
      fIndex(a.room) < 0 ||
      n27_optional(F_ROOMS[fIndex(a.room)]) ||
      typeof a.x !== "number" ||
      !isFinite(a.x)
    )
      throw Error("Invalid saved checkpoint");
  }
  if (
    fIndex(s.location.room) < 0 ||
    s.location.room === "opening_scene" ||
    n27_optional(F_ROOMS[fIndex(s.location.room)]) ||
    typeof s.location.x !== "number" ||
    !isFinite(s.location.x)
  )
    throw Error("Invalid resume location");
  if (
    typeof r.activeTicks !== "number" ||
    r.activeTicks < 0 ||
    !isFinite(r.activeTicks) ||
    Object.keys(r.defeated).some(function (k) {
      return ["1", "2", "3", "4", "7", "8"].indexOf(k) < 0;
    })
  )
    throw Error("Invalid saved campaign");
  return s;
}
function n27_save(p, force) {
  if (!p || !p.run || p.run.practice15 || N15.practice) return false;
  try {
    if (typeof api.setPlayerDbValue !== "function" || typeof api.getPlayerDbValue !== "function")
      throw Error("Native player storage unavailable");
    var s = n27_payload(p);
    n27_valid(s);
    var text = JSON.stringify(s);
    if (text.length > 24e3) throw Error("Campaign save exceeds safety limit");
    if (!force && N27.status[p.id] === text) return true;
    if (
      api.setPlayerDbValue(p.id, N27.key, text) === false ||
      String(api.getPlayerDbValue(p.id, N27.key)) !== text
    )
      throw Error("Save read-back unconfirmed");
    N27.status[p.id] = text;
    N27.error = null;
    return true;
  } catch (e) {
    var m = String(e);
    if (N27.error !== m) {
      N27.error = m;
      glMessage(
        p.id,
        "Campaign NOT confirmed saved: " + m + ". Keep this session active; /game save retries.",
      );
    }
    return false;
  }
}

function fRequest(rid, x, first) {
  var id = FN.owner;
  if (!GL.p && id) {
    try {
      if (typeof api.getPlayerDbValue !== "function") throw Error("Native player save API unavailable");
      var raw = api.getPlayerDbValue(id, N27.key);
      if (raw !== null && raw !== undefined && raw !== "") {
        var saved = n27_valid(JSON.parse(String(raw)));
        FN.run = saved.run;
        if (FN.run.defeated[4]) FN.run.bellReward13 = true;
        rid = fIndex(saved.location.room);
        x = saved.location.x;
        first = false;
        shMsg(id, "Saved campaign restored.");
      }
      N27.loaded[id] = true;
    } catch (e) {
      throw Error("Saved campaign preserved, not overwritten: " + e);
    }
  }
  if (FN.job) throw Error("An operation is already active.");
  if (!FN.allReady || !FN.slots[rid] || !FN.slots[rid].verified)
    throw Error("Complete upfront preparation first.");
  var p = GL.p;
  if (p) {
    glCancel(p, "travel");
    p.keys = {};
    p.mouse = false;
    p.chargeHeld = false;
    p.storm = null;
    p.zip = null;
    p.mode = "loading";
    fActorsClear(p);
  }
  fStage(rid, rid);
  FN.job = {
    phase: "arrival",
    slot: rid,
    rid: rid,
    x: x === undefined ? 3 : x,
    first: !!first,
    until: FN.t + 8,
  };
  FN.state = "arrival";
}

function fRoomReady(p, x) {
  if (p.run && p.run.defeated[4]) p.run.bellReward13 = true;
  p.rest04 = null;
  p.sleeping = false;
  p.bossIntro04 = null;
  p03_fRoomReady(p, x);
  var r = F_ROOMS[FN.room],
    t = f04Tutorial(p);
  if (r.id === "fall" && !t.done) {
    t.startX = x || 4;
    if (!t.started) {
      t.started = true;
      fMenu(
        "THE WITNESS",
        "Your cage is broken, not your thread. Learn the road by walking it. A / D move; Space jumps; J strikes; K dashes. I will wait beside the fallen frame.",
        [{ text: "Stand and begin", action: "close" }],
      );
    }
  }
  if (r.id === "intake" && !p.run.chapterII04) {
    p.run.chapterII04 = true;
    p.title04 = "CHAPTER II\nTHE GLASS AND THE BELL";
    p.titleUntil04 = FN.t + 80;
  }
  if (r.id === "shelter" && p.run.discoveries.rainmark)
    r.speech = [
      "Iri stayed for the names. I carried her sister through the first glass storm. Tell the rainmark that someone reached shelter.",
      "The thread is not asking you to be stronger. Only to carry one true story farther than its teller.",
    ];
  if (p.run.bellReward13) p.hp = Math.min(120, Math.max(p.hp, 100));
  FN.roomNameUntil = FN.t + 70;
  if (!n27_optional(F_ROOMS[FN.room])) n27_save(p, false);
}
var n27_victory = brVictory;
brVictory = function (p) {
  var kind = F_ROOMS[FN.room].boss;
  n27_victory(p);
  if (kind === 4) {
    p.run.bellReward13 = true;
    p.hp = 120;
    p.silk = 11;
    glHealth(p);
  }
  n27_save(p, true);
  glHud(p);
};
var n27_rest = glRest;
glRest = function (p) {
  var o = p && !p.menu && fNearby(p);
  if (o && o.type === "rest" && n27_optional(F_ROOMS[FN.room])) return;
  n27_rest(p);
  if (p && !p.run.practice15) n27_save(p, false);
};
var n27_leave = fLeave;
fLeave = function (id) {
  if (GL.p && GL.p.id === id) n27_save(GL.p, true);
  return n27_leave(id);
};

function n16_return(p) {
  if (!p.run.practice15 && !n27_save(p, true)) {
    glMessage(p.id, "Return paused: save is unconfirmed. /game save to retry.");
    return;
  }
  if (p.run.practice15) {
    fNote("Practice cannot transfer or earn coins. Use /game testend.");
    return false;
  }
  if (!p.run.finished13) {
    fNote("Finish the campaign before returning through results.");
    return false;
  }
  var d = p.run.return16;
  if (!d || !d.game || !d.lobby) {
    fMenu(
      "LOBBY RETURN NOT CONFIGURED",
      "No matchmaking-hub destination has been supplied. Your result stays here. The owner must configure the actual game and original hub lobby; this is not a local teleport.",
    );
    return false;
  }
  if (typeof api.matchmakePlayer !== "function") {
    fNote("Native lobby transfer is unavailable; your result is retained.");
    return false;
  }
  if (p.returnPending16 && SH.tick < p.returnPending16 + 200) {
    fNote("Lobby transfer already requested.");
    return false;
  }
  try {
    var result = api.matchmakePlayer(p.id, d.game, d.lobby);
    if (result === false) {
      fNote("Lobby transfer rejected; your result is retained.");
      return false;
    }
    p.returnPending16 = SH.tick;
    fNote("Returning to your matchmaking lobby. Transfer may be delayed.");
    return true;
  } catch (err) {
    p.returnPending16 = 0;
    fNote("Transfer failed; your result is retained. Try again.");
    return false;
  }
}
var n27_tick = tick;
tick = function () {
  n27_tick();
  if (GL.p && !FN.job && !FN.stopped && FN.t - N27.last >= 100) {
    N27.last = FN.t;
    n27_save(GL.p, false);
  }
};

function playerCommand(id, raw) {
  var a = String(raw || "")
    .replace(/^\//, "")
    .trim()
    .split(/\s+/);
  if ((a[0] === "game" || a[0] === "hr") && a[1] === "save") {
    if (GL.p && GL.p.id === id && n27_save(GL.p, true)) glMessage(id, "Campaign saved and verified.");
    return true;
  }
  var a = String(raw || "")
    .trim()
    .replace(/^\//, "")
    .split(/\s+/);
  if ((a[0] === "game" || a[0] === "hr") && shOwner(id)) {
    if (a[1] === "pause") {
      shMsg(id, "No pause option. Q closes live UI.");
      return true;
    }
    if (a[1] === "inputs") {
      var p = GL.p;
      shMsg(
        id,
        p
          ? "INPUTS12 " +
              JSON.stringify(p.input12 || {}) +
              " · mode " +
              p.mode +
              " · nearby " +
              (fNearby(p) ? fNearby(p).type : "none")
          : "No active player",
      );
      return true;
    }
    if (a[1] === "controls") {
      shMsg(
        id,
        "J Needle / K Dash / L Bind (left). Z Silk / X hold-release Charge (earned; shown right). E Interact; Q Live Map. Experimental12 pack targets keyboard helpers, Silk/Charge right and E near centre; selector acceptance is not yet native-verified.",
      );
      return true;
    }
    if (a[1] === "perf") {
      shMsg(
        id,
        "09 retains the07 write caches. User reported no native latency in07;08 latency has not been verified. Local call counts are not input timings.",
      );
      return true;
    }
  }
  return n04_playerCommand(id, raw);
}
var n27_hud = glHud;
glHud = function (p) {
  n27_hud(p);
  if (!p || p.intro26) return;
  var top = [s03Text("MASKS  ", "#cbbd9d")];
  for (var i = 0; i < n13_maxHP(p) / 20; i++)
    top.push({
      icon: "fa-solid fa-skull",
      style: { color: "#fff1ce", fontSize: "1.05em", opacity: i < Math.ceil(p.hp / 20) ? 1 : 0.22 },
    });
  top.push(s03Text("   SILK  " + fBars(p.silk, n13_maxSilk(p), n13_maxSilk(p), "▰", "▱"), "#f1dda2"));
  if (p.boss)
    top.push(
      s03Text("\n" + p.boss.name + "  " + Math.ceil(p.boss.hp) + " / " + p.boss.max, "#edc684", ".8em"),
    );
  glOption(p, "middleTextTop", top, false);
  if (p.menu || p.map || p.intro26) return;
  var r = F_ROOMS[FN.room],
    alive = (p.targets || []).filter(function (m) {
      return m.hp6 > 0;
    }).length,
    out = [
      s03Text("◆  " + n15_chapter(r) + "\n", "#dfbd72", ".72em"),
      s03Text(r.name + "\n", "#f1ecdb", "1em"),
      s03Text("━━━━━━━━━━━━\n", "#769d94", ".7em"),
      s03Text(n15_objective(p) + "\n\n", "#c6dacf", ".78em"),
      s03Text(
        "◇  " +
          (p.boss ? "GUARDIAN ENCOUNTER" : alive ? alive + " ENEMIES REMAIN" : "PASSAGE CLEAR") +
          "\n",
        "#d5b378",
        ".72em",
      ),
    ];
  if (p.run.defeated[1])
    out.push(
      { icon: "cut", style: { color: "#dcc786" } },
      s03Text(
        " Z  " +
          (p.skill === "spear" ? "SILKSPEAR" : p.skill ? "SILK SNARE" : "CHOOSE SKILL") +
          " · " +
          (SH.tick < p.silkReady ? Math.ceil((p.silkReady - SH.tick) / 20) + "s" : "READY") +
          "\n",
        "#e3d9b7",
        ".75em",
      ),
    );
  if (p.run.defeated[3])
    out.push(
      s03Text(
        "✦  X  CHARGE · " +
          (SH.tick < p.chargeReady ? Math.ceil((p.chargeReady - SH.tick) / 20) + "s" : "READY") +
          "\n",
        "#e3bd8e",
        ".75em",
      ),
    );
  out.push(
    { icon: "heart", style: { color: "#da9f9e" } },
    s03Text(
      " L  BIND · 5 SILK\n\n" +
        n15_milestones(p) +
        " / 5 GUARDIANS\n" +
        (p.run.practice15
          ? "PRACTICE · UNRANKED"
          : N27.error
            ? "SAVE NEEDS RETRY"
            : "CAMPAIGN AUTOSAVE") +
        "\nQ · Atlas",
      "#a9c9bc",
      ".72em",
    ),
  );
  glOption(p, "RightInfoText", out, false);
};
n11_checkpoint = function (p, x) {
  var y = fFloor(x),
    defs = [
      [0, 0.65, 0, 2.3, 0.18, 0.85],
      [-0.85, 0.32, 0, 0.18, 0.64, 0.7],
      [0.85, 0.32, 0, 0.18, 0.64, 0.7],
      [0, 1.1, -0.35, 2.3, 0.55, 0.12],
      [1.5, 1.2, -0.4, 0.12, 2.4, 0.16],
      [1.5, 2.35, -0.4, 0.45, 0.12, 0.45],
      [1.5, 2.08, -0.4, 0.3, 0.42, 0.3],
      [1.5, 1.83, -0.4, 0.45, 0.1, 0.45],
    ];
  p.checkpoint08 = [];
  for (var i = 0; i < defs.length; i++) {
    var a = defs[i],
      id = glBox(
        [x + a[0], y + a[1], a[2]],
        a.slice(3),
        i === 6 ? [237, 203, 117] : i < 4 ? [114, 128, 104] : [125, 145, 133],
      );
    if (id === null) throw Error("Bench allocation failed");
    p.roomMeshes.push(id);
    p.checkpoint08.push(id);
    if (i === 0) n11_prompt(p, id, "Set checkpoint", { type: "rest", x: x, y: y });
  }
};
var n27_doors = fDoorBuild;
fDoorBuild = function (p) {
  n27_doors(p);
  if (F_ROOMS[FN.room].boss !== 8) return;
  for (var i = 0; i < p.doors.length; i++) {
    var d = p.doors[i];
    if (d.side < 0) continue;
    var sizes = [
      [0.48, 4.25, 0.66],
      [0.48, 4.25, 0.66],
      [0.68, 0.28, 0.8],
      [0.68, 0.28, 0.8],
      [3.15, 0.37, 0.8],
      [2.17, 0.08, 0.34],
    ];
    for (var j = 0; j < Math.min(6, d.parts.length); j++)
      n11_updateMesh(d.parts[j], "Box", {
        width: sizes[j][0],
        height: sizes[j][1],
        depth: sizes[j][2],
        diffuseColor: j === 4 ? [223, 187, 103] : [133, 159, 145],
        emissiveColor: [10, 12, 9],
      });
  }
};
// =============================================================================================
// CAMPAIGN 35 · CHAPTER I — eight rooms, the Seamer as the chapter door, the prologue as the
// bookend.  Everything below is additive: no room geometry, no blob, no tick layer is edited.
// =============================================================================================
var C35 = (function () {
  var CH = ["fall", "ascent", "rain", "shelter", "causeway", "seamer_rest", "seamer", "opening_scene"];
  var COUNT = CH.length;
  // ---- Chapter I only: the other 39 room records are gone, not just retired --------------------
  // Filtering in place keeps every existing index and closure valid — F_ROOMS is the same array,
  // it simply holds eight entries instead of 47.
  var retired = [],   // nothing is retired any more: the room is either kept or it is gone
    KEEP = CH.slice(),
    kept = [];
  for (var k = 0; k < F_ROOMS.length; k++) if (KEEP.indexOf(F_ROOMS[k].id) >= 0) kept.push(F_ROOMS[k]);
  F_ROOMS.length = 0;
  for (var k2 = 0; k2 < kept.length; k2++) {
    kept[k2].retired = false;
    F_ROOMS.push(kept[k2]);
  }
  var IDX = {};
  function idxOf(id) {
    for (var i = 0; i < F_ROOMS.length; i++) if (F_ROOMS[i].id === id) return i;
    throw Error("C35: unknown room " + id);
  }
  CH.forEach(function (id, i) {
    IDX[id] = idxOf(id);
  });
  // ---- the chapter spine: fall -> ... -> seamer, and the seamer is the end --------------------
  for (var s = 0; s < CH.length - 1; s++) F_ROOMS[IDX[CH[s]]].next = CH[s + 1];
  var seamer = F_ROOMS[IDX.seamer];
  seamer.next = null;
  seamer.chapterEnd = true;
  seamer.prev = "seamer_rest";
  F_ROOMS[IDX.fall].prev = null;
  var opening = F_ROOMS[IDX.opening_scene];
  opening.prev = null;
  opening.next = null;
  opening.chapterEnd = false;
  // ---- build: stage only live rooms ------------------------------------------------------------
  function finishBuild() {
    FN.allReady = true;
    FN.job = null;
    FN.state = "built";
    shMsg(FN.owner, "Chapter I built and verified · " + COUNT + " stages. /game play.");
    if (FN.run.intro) fRequest(fIndex(FN.run.checkpoint.room), FN.run.checkpoint.x, false);
    else fRequest(IDX.opening_scene, 20, true);
  }
  var c35_prepare = fPrepare;
  fPrepare = function (rid) {
    while (rid < F_ROOMS.length && F_ROOMS[rid].retired) rid++; // no-op now, kept for safety
    if (rid >= F_ROOMS.length) {
      finishBuild();
      return;
    }
    return c35_prepare(rid);
  };
  // ---- the epilogue: replay the opening, then go home ------------------------------------------
  function epilogue(p) {
    if (!p || GL.p !== p || p.ep35) return false;
    try {
      fIntroClear(p);
    } catch (e) {}
    p.ep35 = true;
    p.run.intro = false;
    p.mode = "loading";
    p.keys = {};
    p.mouse = false;
    p.motionSig = null;
    try {
      api.setVelocity(p.id, 0, 0, 0);
    } catch (e) {}
    shMsg(p.id, "CHAPTER I · the Fallen Cage remembers. Press E to skip the replay.");
    fRequest(IDX.opening_scene, 20, true);
    return true;
  }
  var c35_finish = fIntroFinish;
  fIntroFinish = function (p) {
    if (p && GL.p === p && p.ep35) {
      p.ep35 = false;
      p.run.intro = true;
      p.run.chapterDone35 = true;
      try {
        fIntroClear(p);
      } catch (e) {}
      p.mode = "roam";
      p.keys = {};
      p.mouse = false;
      try {
        api.setVelocity(p.id, 0, 0, 0);
      } catch (e) {}
      shMsg(
        p.id,
        "CHAPTER I COMPLETE · " +
          COUNT +
          " rooms, one boss, one true story. Return to the lobby to run it again.",
      );
      try {
        fLeave(p.id);
      } catch (e) {}
      return;
    }
    return c35_finish(p);
  };
  // ---- the chapter door: Z at the arch once the Seamer is down ---------------------------------
  var c35_buttons = glButtons;
  glButtons = function () {
    var b = c35_buttons() || [],
      p = GL.p;
    if (p && FN.room === IDX.seamer && p.run && p.run.defeated && p.run.defeated[1] && !p.menu)
      b.push({ id: "gl_c35_end", keycode: "KeyZ", icon: "flag" });
    return b;
  };
  var c35_press = onPlayerPressedButton;
  onPlayerPressedButton = function (id, b) {
    var key = typeof b === "string" ? b : b && b.id;
    if (key === "gl_c35_end" && GL.p && GL.p.id === id) {
      epilogue(GL.p);
      return;
    }
    return c35_press.apply(this, arguments);
  };
  // ---- the chart: eight stages on one clean line, no dead branches -------------------------------
  var MAPX = {};
  (function () {
    var span = 1.4,
      n = CH.length - 1; // 7 spine rooms + the prologue
    for (var k = 0; k < n; k++) MAPX[IDX[CH[k]]] = [(k - (n - 1) / 2) * span, 0.55];
    MAPX[IDX.opening_scene] = [(-(n - 1) / 2) * span, -1.65]; // the Fallen Cage, below the start
  })();
  var c35_known = fMapKnown;
  fMapKnown = function (p) {
    return (c35_known(p) || []).filter(function (i) {
      return !F_ROOMS[i].retired;
    });
  };
  var c35_coord = fMapCoord;
  fMapCoord = function (i) {
    var q = MAPX[i];
    return q ? q.slice() : c35_coord(i);
  };
  fMapLinks = function () {
    var e = [];
    for (var k = 0; k < CH.length - 2; k++) e.push([IDX[CH[k]], IDX[CH[k + 1]]]);
    return e;
  };
  var c35_mapInfo = fMapInfo;
  fMapInfo = function (p) {
    var r = F_ROOMS[p.map.selected];
    if (r && r.chapterEnd)
      return (
        r.name +
        "\n" +
        (r.id === F_ROOMS[FN.room].id ? "YOU ARE HERE · " : "") +
        (p.run.defeated && p.run.defeated[r.boss]
          ? "SEAMER DOWN · press Z at the arch to close the chapter"
          : "BOSS SEAL")
      );
    return c35_mapInfo(p);
  };
  // ---- guard: a retired room can never be entered ------------------------------------------------
  var c35_request = fRequest;
  fRequest = function (rid, x, first) {
    if (rid >= 0 && rid < F_ROOMS.length && F_ROOMS[rid].retired) {
      if (GL.p && !GL.p.ep35) {
        shMsg(GL.p.id, "That room is not part of Chapter I.");
      }
      return;
    }
    return c35_request(rid, x, first);
  };
  return {
    COUNT: COUNT,
    CH: CH,
    IDX: IDX,
    retired: retired,
    epilogue: epilogue,
    active: function () {
      return F_ROOMS.filter(function (r) {
        return !r.retired;
      });
    },
  };
})();
SH_META.version = "hollowreach35-chapter1";
null;
null;
