// =============================================================================================
// HOLLOWREACH — MESH CARRIERS.  The mesh-attachment library, patched from what the live test
// proved. Drop this file into a build and call meshCreate/meshMove/meshUpdate/meshDelete; plain
// mesh ids still work, so it is a drop-in replacement for the three api calls.
//
// WHAT THE LIVE TEST SHOWED (image-70):
//   meshes attach and render at the right offsets ......... yes, all six nodes, boxes + text
//   carriers survive a rejoin ............................ yes, "restored from DB 4"
//   20 meshes cost 4 carriers + 1 plain mesh ............. 5x saving at text scale
//   persistence is capped ............................... 793 chars per full 6-slot carrier, and
//                                                          the lobby DB holds 10,000 -> ~12
//                                                          carriers (72 meshes) and then
//                                                          setLobbyDbValue THROWS and takes the
//                                                          build down with it.
//
// SO THIS PATCH DOES THREE THINGS:
//   1. persistence is OFF by default. Buildings are procedural - the world code can rebuild a
//      board in a few ticks, and a rebuild cannot overflow anything. meshPersist(true) turns the
//      old behaviour back on for small scenes.
//   2. every save is size-checked and wrapped, so a long record degrades to "not saved" instead
//      of throwing mid-build. meshLastError reports what went wrong.
//   3. saves are compacted (3 decimals, short keys) when persistence is on: ~35% smaller.
// =============================================================================================

var meshPersistOn = false;
var meshLastError = null;
function meshPersist(on) { meshPersistOn = !!on; }

function meshCompact(n) {
  if (!n) return null;
  var o = n[1] || {}, c = {};
  if (o.width !== undefined) c.w = Math.round(o.width * 1000) / 1000;
  if (o.height !== undefined) c.h = Math.round(o.height * 1000) / 1000;
  if (o.depth !== undefined) c.d = Math.round(o.depth * 1000) / 1000;
  if (o.size !== undefined) c.z = o.size;
  if (o.diffuseColor) c.c = o.diffuseColor;
  if (o.pose) c.p = o.pose;
  return [n[0], c, Math.round(n[2] * 1000) / 1000, Math.round(n[3] * 1000) / 1000,
    Math.round(n[4] * 1000) / 1000, n[5] || [0, 0, 0]];
}
function meshExpand(c) {
  if (!c) return null;
  var k = c[1] || {}, o = {};
  if (k.w !== undefined) o.width = k.w;
  if (k.h !== undefined) o.height = k.h;
  if (k.d !== undefined) o.depth = k.d;
  if (k.z !== undefined) o.size = k.z;
  if (k.c) { o.diffuseColor = k.c; o.emissiveColor = k.c; }
  if (k.p) o.pose = k.p;
  return [c[0], o, c[2], c[3], c[4], c[5]];
}

/* ------------------------------------------------------------------ the library, as given --- */
const carrier_size = 0.000001
const carrier_size_cap = 0.0001
const max_offset_units = 100000000
const attach_center_origin = true
const db_prefix = "mc_"
const node_table = [["TorsoNode", 0, 0.75, 0], ["HeadMesh", 0, 1.4375, 0], ["ArmLeftMesh", 0.3125, 1.3125, 0], ["ArmRightMesh", -0.3125, 1.3125, 0], ["LegLeftMesh", 0.125, 0.75, 0], ["LegRightMesh", -0.125, 0.75, 0]]
let carriers = null
let carrier_index = []

function meshJson(raw, fallback) {
    try { return typeof raw === "string" ? JSON.parse(raw) : fallback } catch (e) { return fallback }
}
/* safe saves: nothing here is allowed to throw, and nothing is written when persistence is off */
function meshSafeSet(key, value) {
    if (!meshPersistOn) return false;
    var text = typeof value === "string" ? value : JSON.stringify(value);
    if (text.length > 9000) { meshLastError = "record for " + key + " is " + text.length + " chars; the lobby DB allows 10000 in total, so it was not saved"; return false; }
    try { return api.setLobbyDbValue(key, text) !== false; }
    catch (e) { meshLastError = String((e && e.message) || e); return false; }
}
function meshDbSave(id) {
    var rec = carriers[id];
    if (!rec) return;
    var packed = { k: rec.k, s: rec.s, p: rec.p.map(function (v) { return Math.round(v * 1000) / 1000; }), n: rec.n.map(meshCompact) };
    meshSafeSet(db_prefix + id, packed);
}
function meshIndexSave() { meshSafeSet(db_prefix + "idx", carrier_index); }
function meshAlive(id) {
    try { return !!api.checkValid(id) && !!api.getPosition(id) } catch (e) { return false }
}
function meshKill(id) {
    try { api.deleteMeshEntity(id) } catch (e) {}
    api.deleteLobbyDbValue(db_prefix + id)
}
function meshDrop(id) {
    meshKill(id)
    delete carriers[id]
    carrier_index = carrier_index.filter((v) => v !== id)
    meshIndexSave()
}
function meshLoad() {
    if (carriers) return
    carriers = {}
    carrier_index = []
    carrier_index = meshJson(api.getLobbyDbValue(db_prefix + "idx"), [])
    const keep = []
    for (const id of carrier_index) {
        const rec0 = meshJson(api.getLobbyDbValue(db_prefix + id), null)
        if (!rec0 || !meshAlive(id)) { meshKill(id); continue }
        const rec = { k: rec0.k, s: rec0.s, p: rec0.p, n: (rec0.n || []).map(meshExpand) }
        carriers[id] = rec
        keep.push(id)
        const p = api.getPosition(id)
        if (Math.abs(p[0] - rec.p[0]) + Math.abs(p[1] - rec.p[1]) + Math.abs(p[2] - rec.p[2]) > 0.01) api.setPosition(id, rec.p)
    }
    if (keep.length !== carrier_index.length) { carrier_index = keep; meshIndexSave() }
}
function meshAttach(id, c, ni) {
    const [type, opts, x, y, z, rot] = c.n[ni]
    const nd = node_table[ni]
    const k = 1 / c.s
    const o = Object.assign({}, opts)
    if (type === "Box") { o.width *= k; o.height *= k; o.depth *= k }
    else if (type === "BloxdBlock") o.size = Array.isArray(o.size) ? o.size.map((v) => v * k) : o.size * k
    else {
        o.size = (o.size === undefined ? 1 : o.size) * k
        if (type === "Leaderboard") {
            if (o.width) o.width *= k
            if (o.height) o.height *= k
        }
    }
    const half = attach_center_origin && type === "Box" ? opts.height / 2 : 0
    api.updateEntityNodeMeshAttachment(id, nd[0], type, o, [(x - c.p[0]) * k - nd[1], (y + half - c.p[1]) * k - nd[2], (z - c.p[2]) * k - nd[3]], rot)
}
function meshFit(id, c, x, y, z) {
    const need = Math.max(Math.abs(x - c.p[0]), Math.abs(y - c.p[1]), Math.abs(z - c.p[2])) / max_offset_units
    if (need <= c.s) return 0
    if (need > carrier_size_cap) return -1
    c.s = Math.min(carrier_size_cap, need * 2)
    api.updateMeshEntity(id, "Person", { size: c.s, pose: "standing" })
    for (let i = 0; i < 6; i++) if (c.n[i]) meshAttach(id, c, i)
    return 1
}
function meshParse(handle) {
    const i = typeof handle === "string" ? handle.lastIndexOf("|") : -1
    return i < 0 ? null : { id: handle.slice(0, i), ni: +handle.slice(i + 1) }
}
function meshGet(handle) {
    const h = meshParse(handle)
    meshLoad()
    const c = carriers[h.id]
    const alive = c && meshAlive(h.id)
    if (c && !alive) meshDrop(h.id)
    if (alive && c.n[h.ni]) return { h, c }
    throw new Error("Mesh handle " + handle + " was not found. Its carrier was lost or the mesh was deleted. Create the mesh again.")
}
function meshCreate(type, opts, x, y, z, rot, key, name, physics_options, initiator_id) {
    if (!key) {
        if (rot && (rot[0] || rot[1] || rot[2])) throw new Error("meshCreate got a rotation but no key.")
        const plain_id = api.attemptCreateMeshEntity(type, opts, name, physics_options, initiator_id)
        if (plain_id) api.setPosition(plain_id, x, y, z)
        return plain_id
    }
    if (!["Box", "BloxdBlock", "Person", "Leaderboard"].includes(type)) throw new Error("meshCreate got type " + type + " with a key.")
    meshLoad()
    let id = carrier_index.find((cid) => carriers[cid].k === key && carriers[cid].n.includes(null) && meshFit(cid, carriers[cid], x, y, z) >= 0)
    if (id === undefined) {
        id = api.attemptCreateMeshEntity("Person", { size: carrier_size, pose: "standing" }, "", { doPhysics: false })
        if (!id) throw new Error("meshCreate could not make a carrier: world is at the mesh entity limit.")
        api.setPosition(id, x, y, z)
        carriers[id] = { k: key, s: carrier_size, p: [x, y, z], n: [null, null, null, null, null, null] }
        meshDbSave(id)
        carrier_index.push(id)
        meshIndexSave()
    }
    const c = carriers[id]
    const ni = c.n.indexOf(null)
    c.n[ni] = [type, opts, x, y, z, rot || [0, 0, 0]]
    meshDbSave(id)
    meshAttach(id, c, ni)
    return id + "|" + ni
}
function meshMove(handle, x, y, z) {
    if (!meshParse(handle)) return api.setPosition(handle, x, y, z)
    const { h, c } = meshGet(handle)
    const m = c.n[h.ni]
    const old = m.slice(2, 5)
    m.splice(2, 3, x, y, z)
    const r = meshFit(h.id, c, x, y, z)
    if (r < 0) {
        m.splice(2, 3, ...old)
        throw new Error("meshMove target too far from the carrier of " + handle)
    }
    meshDbSave(h.id)
    if (r === 0) meshAttach(h.id, c, h.ni)
}
function meshUpdate(handle, type, opts) {
    if (!meshParse(handle)) return api.updateMeshEntity(handle, type, opts)
    const { h, c } = meshGet(handle)
    c.n[h.ni].splice(0, 2, type, opts)
    meshDbSave(h.id)
    meshAttach(h.id, c, h.ni)
}
function meshDelete(handle) {
    const h = meshParse(handle)
    if (!h) return api.deleteMeshEntity(handle)
    meshLoad()
    const c = carriers[h.id]
    if (!c || !c.n[h.ni]) return false
    if (meshAlive(h.id)) api.updateEntityNodeMeshAttachment(h.id, node_table[h.ni][0], null)
    c.n[h.ni] = null
    if (c.n.every((m) => !m)) meshDrop(h.id)
    else meshDbSave(h.id)
    return true
}
function meshDeleteKey(key) {
    meshLoad()
    carrier_index.filter((cid) => carriers[cid].k === key).forEach(meshDrop)
}
function meshOnEntityDeleted(eId) {
    meshLoad()
    if (carriers[eId]) meshDrop(eId)
}
function meshRefreshAll() {
    meshLoad()
    for (const cid of carrier_index) {
        const c = carriers[cid]
        api.setPosition(cid, c.p)
        for (let i = 0; i < 6; i++) if (c.n[i]) meshAttach(cid, c, i)
    }
}

/* ---------------------------------------------------------------- reporting helpers --------- */
function meshStats() {
    meshLoad();
    var boxes = 0, i, j;
    for (i = 0; i < carrier_index.length; i++)
        for (j = 0; j < 6; j++) if (carriers[carrier_index[i]].n[j]) boxes++;
    return { carriers: carrier_index.length, attached: boxes, persist: meshPersistOn, error: meshLastError };
}
null;
