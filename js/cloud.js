/* cloud.js: your own clouds. Six of them float round the saucer. On each one you build anything you like:
   brick by brick, from a ready plan, or by telling Pip, the master builder. Loaded after hud.js. */
const CLOUDS = [[3.5, 112, 8], [1.85, 116, 11], [4.45, 114, 10], [1.0, 112, 7], [5.4, 116, 12], [.1, 113, 6]], isles = []; // angle, how far, how high. The way to the golden ring stays free
const shop = { on: false, k: 0, i: 0, yaw: .5, pitch: .4, d: 54, ty: 6, px: 0, pz: 0, cx: 0, cy: 0, cz: 0, tab: 'say', n: 0, c: 0, q: 0, mode: 'put', night: false, back: .3, undo: [], redo: [], mx: 0, my: 0, hot: false, old: true, busy: false, shift: 0 };
const newDesign = () => ({ n: '', p: 'blue', s: [], h: '' }), bare = d => !d || !d.s.length && !d.h;

/* ---------- the clouds themselves ---------- */
function makeIsles(home) {
  CLOUDS.forEach(([a, r, y], i) => {
    const g = new THREE.Group, X = round(sin(a) * r), Z = round(cos(a) * r), R = seeded(70 + i), base = new THREE.Group, cyl = new Skin(base, 'cyl'), st = new Skin(base, 'stud'), m = new Model, C = PL / 2, puff = (x, z, r, h, top, v) => { cyl.add(x, top - h, z, r * 2, h, r * 2, W0, v, -99, 0, 0, 3); return [x, z, r, top] };
    puff(C, C, 23.4, 4.4, -.5, 0); puff(C, C, 18, 4, -4.6, -.02); puff(C, C, 11, 3.4, -8.2, -.03); for (let j = 0; j < 11; j++) { const b = j / 11 * TAU + R() * .35, q = 19.5 + R() * 5, e = puff(C + cos(b) * q, C + sin(b) * q, 5 + R() * 4.6, 3.4 + R() * 2.4, -1 - R() * 2.6, -R() * .035); for (let n = 0; n < 4; n++) { const k = b - .9 + n * .6; st.add(e[0] + cos(k) * e[2] * .62, e[3], e[1] + sin(k) * e[2] * .62, 1.7, .6, 1.7, W0, 0, -99, 0, 0, 3) } } cyl.end(false); st.end(false);
    g.position.set(X - C, y, Z - C); g.add(base, m.g); home.add(g); isles.push({ i, g, m, X, Z, y, d: null, ready: false, count: 0, seen: 0 });
  }); shop.gg = new THREE.Group; home.add(shop.gg); shop.ghost = new Shade(shop.gg);
}
const keyOf = p => p.s + p.x + ',' + p.y + ',' + p.z + ',' + p.w + ',' + p.h + ',' + p.d + ',' + p.c, isleNow = () => isles[shop.i];
const PLUS = [{ p: 'box', x: 14, y: 0, z: 14, w: 4, d: 4, h: 1, c: 'white' }, { p: 'box', x: 14, y: 1, z: 15, w: 4, d: 2, h: 10, c: 'yellow' }, { p: 'box', x: 10, y: 4.33, z: 15, w: 12, d: 2, h: 3.33, c: 'yellow' }]; // a sign on the next free cloud
function raiseIsle(e, how = 'still') { // works the recipe out again. still: all at once, change: only what is new flies in, show: part after part
  const M = e.m, d = e.d, now = U.uTime.value, was = how === 'change' && gridOf === M ? new Set([...M.P.values()].map(keyOf)) : null, L = bare(d) && !(shop.on && shop.i === e.i) ? PLUS : d?.s || []; M.wipe(); M.plate = hueOf(d?.p, 'blue'); const gap = clamp(7 / max(1, L.length), .05, .55); M.t = how === 'still' ? -99 : now + .08;
  L.forEach((q, i) => { M.part = i; if (how === 'show') M.t = now + .15 + i * gap; const n = M.movers.length; addPart(M, q); if (how === 'change') for (const m of M.movers.slice(n)) m.t = -99 }); M.part = -1; if (d) for (const op of handOps(d.h)) layHand(M, op); if (was) for (const p of M.P.values()) if (was.has(keyOf(p))) p.t = -99; M.draw(shop.on && shop.i === e.i); e.ready = true; e.count = bare(d) ? 0 : M.P.size; shop.old = true; return how === 'show' ? .15 + L.length * gap + 1.7 : 1.7;
}
const nextFree = () => isles.find(e => bare(e.d)), used = () => isles.filter(e => !bare(e.d));
function stepIsles(dt) { // they rise and sink a little, wheels turn, chimneys smoke
  const t = play.t, free = nextFree(); let todo = null; for (const e of isles) {
    const mine = shop.on && shop.i === e.i, near = hypot(camPos.x - e.X, camPos.z - e.Z) < 44 && !(shop.k > 0 && shop.i === e.i); e.g.visible = (mine || !bare(e.d) || e === free) && !near; if (!e.g.visible) continue; e.g.position.y = damp(e.g.position.y, e.y + (mine || CALM ? 0 : sin(t * .5 + e.i * 1.7) * .5), 3, dt); if (!e.ready && !mine) todo ||= e;
    for (const m of e.m.movers) { const k = clamp((U.uTime.value - m.t) * 1.6); m.o.scale.setScalar(max(.001, ease(0, 1, k))); m.a += dt * m.sp; m.w.rotation.z = m.a; for (const c of m.o.userData.cabs || []) { const q = c.userData.q + m.a; c.position.set(cos(q) * m.r, sin(q) * m.r, 0) } }
    const far = hypot(camPos.x - e.X, camPos.z - e.Z); if (far < 150 && !CALM) for (const j of e.m.jets) { const x = e.g.position.x + j.x, y = e.g.position.y + j.y, z = e.g.position.z + j.z; if (j.k === 'smoke') { if (any() < dt * 3) steam(x, y, z, .5 + any() * .4, { life: 2.6, vy: 1.5, vx: .4 }) } else if (j.k === 'drops') { if (any() < dt * 26) { const a = any() * TAU, v = .7 + any() * .5; spray.spark.add({ x, y, z, vx: cos(a) * v, vz: sin(a) * v, vy: sqrt(26 * j.h * (.7 + any() * .3)), life: 1.1, rx: 0, s: .9, c: FOAM }) } } else if (any() < dt * 5) spray.spark.add({ x, y, z, vx: (any() - .5) * 1.4, vz: (any() - .5) * 1.4, vy: 4 + any() * 3, life: .7, rx: 0 }) }
  } if (todo && play.t > .5 && !shop.busy && !(shop.on || shop.k > 0) && (isles.clock = (isles.clock || 0) + 1) % 5 === 0) raiseIsle(todo);
}
const FOAM = new THREE.Color('#8fd4ff');

/* ---------- pieces you lay by hand. Never change the order: saved clouds use the place in this list ---------- */
const TURN = ['front', 'right', 'back', 'left'], one = (M, x, y, z, w, d, h, c, o = {}) => { const G = new Int16Array(PL * PL); for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) if (on3(i, 0, j)) G[j * PL + i] = 1; M.room(G, y, y + h); return M.put({ s: 'b', x, y, z, w, d, h, c, hand: 1, ...o }) };
function standing(M, kind, x, y, z, q, c) { // sails on a pole, or a fair wheel on four legs
  const f = TURN[q], [a, b] = FACES[f], Y = y * PLATE, hub = kind === 'sails' ? max(Y + .6, 5.2) : Y + 6.1, X = x + .5, Z = z + .5, col = HUE.indexOf(kind === 'sails' ? 'brown' : 'darkgrey'), bits = []; if (kind === 'sails') { if (hub - Y > 1) bits.push(['cyl', X - a * .35, Y, Z - b * .35, .5, hub - Y + .3, .5, col]) } else { const s = 2.2, L = hypot(s, hub - Y), r = Math.atan(s / (hub - Y)); for (const e of [1, -1]) for (const i of [1, -1]) bits.push(['box', X + (a ? e * .95 : i * s), Y, Z + (a ? -i * s : e * .95), .34, L, .34, col, { ry: a ? PI / 2 : 0, rz: i * r }]) }
  const p = M.kit(x, y, z, 1, 3, 1, bits, { c }), m = turner(M, kind, { x: kind === 'sails' ? x - a * .001 + .5 : X, y: hub / BRICK, z: kind === 'sails' ? z + .5 : Z, r: kind === 'sails' ? 4.5 : 5, f, c: kind === 'sails' ? HUE[c] : 'white', c2: kind === 'sails' ? 'brown' : HUE[c] }); if (p) p.mv = m; return p;
}
const PIECES = [
  ['2×2', 2, 2, 3], ['4×2', 4, 2, 3], ['2×1', 2, 1, 3], ['1×1', 1, 1, 3], ['4×1', 4, 1, 3], ['8×2', 8, 2, 3], ['Flat 2×2', 2, 2, 1], ['Flat 4×4', 4, 4, 1], ['Flat 8×8', 8, 8, 1], ['Smooth', 2, 2, 1, (M, x, y, z, q, c) => one(M, x, y, z, 2, 2, 1, c, { flat: 1 })],
  ['Slope', 2, 2, 3, (M, x, y, z, q, c) => slope(M, x, y, z, 2, 2, 3, TURN[q], c)], ['Corner', 2, 2, 3, (M, x, y, z, q, c) => hipCorner(M, x, y, z, 3, q, c)], ['Round', 1, 1, 3, (M, x, y, z, q, c) => tub(M, x + .5, z + .5, y, .5, 3, c)], ['Big round', 2, 2, 3, (M, x, y, z, q, c) => tub(M, x + 1, z + 1, y, 1, 3, c)], ['Drum', 4, 4, 3, (M, x, y, z, q, c) => tub(M, x + 2, z + 2, y, 2, 3, c)],
  ['Cone', 2, 2, 5, (M, x, y, z, q, c) => cap(M, x + 1, z + 1, y, 1, 5, c)], ['Big cone', 4, 4, 9, (M, x, y, z, q, c) => cap(M, x + 2, z + 2, y, 2, 9, c)], ['Ball', 2, 2, 5, (M, x, y, z, q, c) => M.kit(x, y, z, 2, 5, 2, [['ball', x + 1, y * PLATE, z + 1, 2, 2, 2, c]], { r: 1, c })],
  ['Window', 2, 1, 6, (M, x, y, z, q, c) => pane(M, x, y, z, 2, 6, TURN[q], c)], ['Big window', 4, 1, 9, (M, x, y, z, q, c) => pane(M, x, y, z, 4, 9, TURN[q], c)], ['Door', 2, 1, 12, (M, x, y, z, q, c) => doorway(M, x, y, z, 2, 12, TURN[q], c, W0)], ['Fence', 4, 1, 3, (M, x, y, z, q, c) => { for (let i = 0; i < 4; i++) rails(M, x + (q & 1 ? 0 : i), y, z + (q & 1 ? i : 0), !(q & 1), c) }],
  ['Lamp', 1, 1, 9, (M, x, y, z, q, c) => lampPost(M, x, y, z, 3, c)], ['Flag', 1, 1, 12, (M, x, y, z, q, c) => pennant(M, x, y, z, 12, c)], ['Flower', 1, 1, 2, (M, x, y, z, q, c) => bud(M, x, y, z, c)], ['Tree', 1, 1, 18, (M, x, y, z) => grow(M, x, y, z, 18, 'round', -1)], ['Pine', 1, 1, 21, (M, x, y, z) => grow(M, x, y, z, 21, 'pine', -1)], ['Palm', 1, 1, 18, (M, x, y, z) => grow(M, x, y, z, 18, 'palm', -1)],
  ['Water', 2, 2, 1, (M, x, y, z) => PARTS.water(M, { x, y: y / 3, z, w: 2, d: 2 })], ['Fire', 1, 1, 4, (M, x, y, z) => PARTS.fire(M, { x, y: y / 3, z })], ['Person', 1, 1, 5, (M, x, y, z, q, c) => doll(M, x, y, z, TURN[q], c, floor(speck(x, y, z) * 14))], ['Sails', 1, 1, 3, (M, x, y, z, q, c) => standing(M, 'sails', x, y, z, q, c)], ['Wheel', 1, 1, 3, (M, x, y, z, q, c) => standing(M, 'wheel', x, y, z, q, c)],
];
const PASTE = ['red', 'orange', 'gold', 'yellow', 'lime', 'green', 'darkgreen', 'mint', 'teal', 'sky', 'blue', 'navy', 'purple', 'lilac', 'pink', 'hotpink', 'brick', 'brown', 'tan', 'cream', 'white', 'silver', 'grey', 'darkgrey', 'black', 'glass', 'glow'].map(n => HUE.indexOf(n));
const b36 = (v, n = 1) => max(0, round(v)).toString(36).padStart(n, '0').slice(-n);
const packOp = o => o.rub ? 'z' + b36(o.x) + b36(o.z) + b36(o.y, 2) + b36(o.w) + b36(o.d) + b36(o.h, 2) : o.dye ? 'y' + b36(o.x) + b36(o.z) + b36(o.y, 2) + b36(o.c) : b36(o.k) + b36(o.x) + b36(o.z) + b36(o.y, 2) + b36(o.q) + b36(o.c);
function handOps(s) { const L = []; let i = 0; const n = k => { const v = parseInt(s.substr(i, k), 36); i += k; return v }; while (i < s.length) { const k = s[i++]; if (k === 'z') L.push({ rub: 1, x: n(1), z: n(1), y: n(2), w: n(1), d: n(1), h: n(2) }); else if (k === 'y') L.push({ dye: 1, x: n(1), z: n(1), y: n(2), c: n(1) }); else L.push({ k: parseInt(k, 36), x: n(1), z: n(1), y: n(2), q: n(1), c: n(1) }) } return L }
const boxOf = p => { const x = floor(p.x + .001), z = floor(p.z + .001); return { x: max(0, x), z: max(0, z), y: p.y, w: ceil(p.x + p.w - .001) - max(0, x), d: ceil(p.z + p.d - .001) - max(0, z), h: p.h } };
function layHand(M, o) { // one step of building by hand: lay a piece, take one away, or give it another colour
  if (o.dye) { const p = M.P.get(M.get(o.x, o.y, o.z)); if (p && HUE[o.c]) { if (p.bits) for (const b of p.bits) if (b[7] === p.c) b[7] = o.c; p.c = o.c; M.old = true } return p } if (o.rub) { for (const p of M.P.values()) { const b = boxOf(p); if (b.x === o.x && b.z === o.z && b.y === o.y && b.w === o.w && b.d === o.d && b.h === o.h) { if (p.grp) { for (const q of [...M.P.values()]) if (q.grp === p.grp) M.lift(q) } else M.lift(p); return p } } const G = new Int16Array(PL * PL); for (let j = o.z; j < o.z + o.d; j++) for (let i = o.x; i < o.x + o.w; i++) if (on3(i, 0, j)) G[j * PL + i] = 1; M.room(G, o.y, o.y + o.h, 1); return null }
  const P = PIECES[o.k]; if (!P || !HUE[o.c]) return null; M.low = o.y; M.grp = ++M.gn; const [w, d] = o.q & 1 ? [P[2], P[1]] : [P[1], P[2]], r = P[4] ? P[4](M, o.x, o.y, o.z, o.q & 3, o.c) : one(M, o.x, o.y, o.z, w, d, P[3], o.c); M.grp = 0; return r;
}
class Shade extends Model { // the piece in your hand, before it is laid
  constructor(g) { super(); this.g = g; this.P = new Map } room() { } put(p) { p.v = 0; p.t = -99; this.P.set(++this.id, p); return p }
  show(f, bad, glow) { this.P.clear(); this.id = 0; for (const e of this.movers) this.g.remove(e.o); this.movers.length = this.jets.length = 0; if (f) f(this); for (const e of this.movers) { this.g.remove(e.o) } this.movers.length = this.jets.length = 0; const S = this.skins, k = t => S[t] ||= new Skin(this.g, t), R = HUE.indexOf('red'); for (const e in S) S[e].n = 0; for (const p of this.P.values()) { if (p.s === 'b') { const c = bad ? R : p.c; k('box').add(p.x + p.w / 2, p.y * PLATE, p.z + p.d / 2, p.w, p.h * PLATE, p.d, c, 0, -99, 1 + glow, 0, p.flat ? 4 : 0); if (!p.flat) for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) k('stud').add(p.x + i + .5, (p.y + p.h) * PLATE, p.z + j + .5, .6, .2, .6, c, 0, -99, 1 + glow) } else for (const [s, X, Y, Z, a, b, c, col, e = {}] of p.bits) k(s).add(X, Y, Z, a, b, c, bad ? R : col, 0, s === 'water' ? 3 : -99, s === 'water' ? 1 : 1 + glow, e.sway || 0, e.k ?? 4, e.ry || 0, e.rz || 0) } for (const e in S) S[e].end(false) }
}

/* ---------- where the pointer is ---------- */
function pickAt(px, py) { // walks along the view, place by place, until it meets a brick or the plate
  const e = isleNow(); ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); caster.setFromCamera(ndc, game.camera); const D = caster.ray.direction, O = caster.ray.origin, g = e.g.position, o = [O.x - g.x, (O.y - g.y) / PLATE, O.z - g.z], d = [D.x, D.y / PLATE, D.z], hi = [PL, e.m.top, PL]; let t0 = 0, t1 = 1e9, ax = 1; if (gridOf !== e.m) raiseIsle(e);
  for (let i = 0; i < 3; i++) { if (abs(d[i]) < 1e-9) { if (o[i] < 0 || o[i] > hi[i]) t1 = -1; continue } const a = -o[i] / d[i], b = (hi[i] - o[i]) / d[i]; if (min(a, b) > t0) { t0 = min(a, b); ax = i } t1 = min(t1, max(a, b)) }
  if (t0 < t1) { const p = o.map((v, i) => v + d[i] * (t0 + 1e-5)), c = p.map((v, i) => clamp(floor(v), 0, hi[i] - 1)), s = d.map(v => v > 0 ? 1 : -1), T = c.map((v, i) => abs(d[i]) < 1e-9 ? 1e9 : (v + (s[i] > 0 ? 1 : 0) - o[i]) / d[i]), S = d.map(v => abs(v) < 1e-9 ? 1e9 : abs(1 / v)); let t = t0; for (let n = 0; n < 600; n++) { const id = GRID[at3(c[0], c[1], c[2])]; if (id) { const q = e.m.P.get(id); if (q) return { p: q, x: c[0], y: c[1], z: c[2], ax, s: s[ax], hx: o[0] + d[0] * t, hz: o[2] + d[2] * t } } ax = T[0] < T[1] ? (T[0] < T[2] ? 0 : 2) : T[1] < T[2] ? 1 : 2; t = T[ax]; c[ax] += s[ax]; T[ax] += S[ax]; if (c[ax] < 0 || c[ax] >= hi[ax]) break } }
  if (d[1] >= 0) return null; const t = -o[1] / d[1], x = o[0] + d[0] * t, z = o[2] + d[2] * t; return t > 0 && x >= 0 && z >= 0 && x < PL && z < PL ? { p: null, x: floor(x), y: -1, z: floor(z), ax: 1, s: -1, hx: x, hz: z } : null;
}
function aimPiece(h) { // the spot for the piece in your hand: on top of what you point at, or against its side
  const P = PIECES[shop.n], q = shop.q, w = q & 1 ? P[2] : P[1], d = q & 1 ? P[1] : P[2], H = P[3], M = isleNow().m, free = (x, y, z) => { if (x < 0 || z < 0 || y < 0 || x + w > PL || z + d > PL || y + H > PH) return false; for (let e = y; e < y + H; e++) for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) if (GRID[at3(i, e, j)]) return false; return true };
  let y = h.ax === 1 ? (h.s < 0 ? h.y + 1 : h.y - H) : h.p.y, x = clamp(round(h.hx - w / 2), 0, PL - w), z = clamp(round(h.hz - d / 2), 0, PL - d), cx = h.x, cz = h.z; if (h.ax === 0) { x = h.s > 0 ? h.x - w : h.x + 1; cx = h.x - h.s } if (h.ax === 2) { z = h.s > 0 ? h.z - d : h.z + 1; cz = h.z - h.s } const o = { k: shop.n, x, y, z, q, c: PASTE[shop.c] ?? 0, w, d, h: H, ok: true }; if (free(x, y, z)) return o;
  const L = []; for (let j = cz - d + 1; j <= cz; j++) for (let i = cx - w + 1; i <= cx; i++) L.push([i, j, hypot(i - x, j - z)]); L.sort((a, b) => a[2] - b[2]); for (const [i, j] of L) if (free(i, y, j)) return { ...o, x: i, z: j }; for (let e = 1; e <= 6; e++) if (free(x, y + e, z)) return { ...o, y: y + e }; return { ...o, x: clamp(x, 0, PL - w), y: max(0, y), z: clamp(z, 0, PL - d), ok: false };
}
function hover() { // shows what a click would do
  const G = shop.ghost, e = isleNow(), g = .22 + sin(play.t * 7) * .12, hot = shop.on && shop.k > .97 && shop.tab === 'hand' && shop.hot && !shop.busy; const h = hot ? pickAt(shop.mx, shop.my) : null; shop.gg.visible = !!h; if (!h) return; shop.gg.position.copy(e.g.position);
  if (shop.mode === 'put') { const a = aimPiece(h); G.show(m => layHand(m, a), !a.ok, g) } else if (h.p) { const b = h.p, c = PASTE[shop.c]; G.show(m => m.put({ s: 'x', bits: [['box', b.x + b.w / 2, b.y * PLATE - .03, b.z + b.d / 2, b.w + .1, b.h * PLATE + .06, b.d + .1, shop.mode === 'rub' ? HUE.indexOf('red') : c]] }), false, g) } else G.show(null)
}
function tapIsle(o, d) { // which cloud was tapped, seen from the valley
  if (hero.on || play.pour || build.open) return null; const w = d.y < 0 ? (4 - o.y) / d.y : 1e9, ground = w < 1e9 && hypot(o.x + d.x * w, o.z + d.z * w) < 50 ? w : 1e9; let b = null, best = ground; for (const e of isles) { if (!e.g.visible) continue; const h = e.m.top * PLATE * .5, x = e.X - o.x, y = e.y + h - o.y, z = e.Z - o.z, t = x * d.x + y * d.y + z * d.z; if (t > 0 && t < best && x * x + y * y + z * z - t * t < (15 + h * .4) ** 2) { best = t; b = e.i } } return b;
}
function shopTap(px, py) {
  if (shop.k < .97) return; const h = pickAt(px, py); if (shop.tab !== 'hand') return; if (!h) return; if (shop.busy) { note('Pip is still building. Wait a moment or press Stop'); return }
  if (shop.mode === 'put') { const a = aimPiece(h); if (!a.ok) { sfx.no(); note('There is no room for it here'); return } byHand(a) } else if (!h.p) sfx.no(); else if (shop.mode === 'rub') byHand({ rub: 1, ...boxOf(h.p) }); else if (h.p.c !== PASTE[shop.c]) byHand({ dye: 1, x: h.x, y: h.y, z: h.z, c: PASTE[shop.c] });
}
function byHand(o) {
  const e = isleNow(), M = e.m; if (M.P.size >= MAXP - 40) { note('This cloud is full. Take another one'); sfx.no(); return } keep(); e.d ||= newDesign(); if (e.d.h.length > 24000) { note('This cloud is full. Take another one'); return } if (gridOf !== M) raiseIsle(e); M.t = U.uTime.value; M.part = -1; const p = layHand(M, o); e.d.h += packOp(o); M.draw(true); e.count = M.P.size; if (o.rub) { sfx.pop(); if (p) burst(e.g.position.x + p.x + p.w / 2, e.g.position.y + p.y * PLATE + .6, e.g.position.z + p.z + p.d / 2, 5, [DYES[HUE[p.c]] || '#ffffff'], 4) } else if (o.dye) sfx.tick(); else sfx.pop(); changed();
}

/* ---------- take back, clear, change cloud ---------- */
const snap3 = () => JSON.stringify(isleNow().d);
function keep() { shop.undo.push(snap3()); if (shop.undo.length > 60) shop.undo.shift(); shop.redo.length = 0 }
function changed() { shop.old = true; shop.did = 1; dirty() }
function goBack(a, b) { if (shop.busy) return; if (!a.length) { sfx.no(); return } b.push(snap3()); const e = isleNow(); e.d = JSON.parse(a.pop()) || null; raiseIsle(e, 'change'); sfx.tick(); changed() }
function clearIsle() { const e = isleNow(); if (shop.busy || bare(e.d)) return; keep(); burst(e.X, e.y + 6, e.Z, 60, ['#dc2f2a', '#ffd534', '#2673d9', '#ffffff', '#3aa845'], 16, 2); e.d = null; raiseIsle(e, 'change'); sfx.sneeze(); note('Empty again. Undo brings it back'); changed() }
function goIsle(i, quiet) { i = (i + CLOUDS.length) % CLOUDS.length; const e = isles[i]; if (shop.busy) { note('Pip is still building here'); return } const old = isleNow(); shop.i = i; if (old !== e) { old.m.shade(false); if (bare(old.d)) raiseIsle(old) } shop.undo.length = shop.redo.length = 0; shop.px = shop.pz = 0; raiseIsle(e); shop.ty = midOf(e); shop.d = wideOf(e); shop.old = true; if (!quiet) sfx.whizz(); pipSays(bare(e.d) ? 'hello' : 'more') }
const midOf = e => clamp(e.m.top * PLATE * .42, 3, 17), wideOf = e => clamp(53 + max(0, e.m.top * PLATE - 14) * 1.05, 53, 88);

/* ---------- opening and closing ---------- */
function openShop(i) {
  if (!play.on || shop.on || cam.mix < 1 || trip.on) return; if (away()) { note('Fly home first. Your clouds float round the saucer', 3.4); sfx.no(); return } if (photo.on) openPhoto(false); if (build.open) toggleBuild(false); setPour(false); if (dragon.ride) getOff();
  shop.on = true; if (!(shop.k > 0)) shop.back = sky.day; cam.show = null; document.body.classList.add('making'); document.activeElement?.blur?.(); if (i == null) i = shop.did ? shop.i : (used().pop() || isles[0]).i; const e = isles[i]; if (!(shop.k > 0)) { shop.cx = e.X; shop.cz = e.Z; shop.cy = e.y } shop.yaw = .5; shop.pitch = .4; goIsle(i, true); if (bare(e.d)) raiseIsle(e, 'change'); sfx.whizz(); if (!shop.told) { shop.told = 1; dirty() } drawShop();
}
function closeShop() {
  if (!shop.on) return; mind.stop?.(); shop.on = false; shop.gg.visible = false; document.body.classList.remove('making'); document.activeElement?.blur?.(); const e = isleNow(); e.m.shade(false); if (bare(e.d)) raiseIsle(e); if (shop.did) { shop.did = 0; praise(e) } keysOff(); save(1); saveT = .01; sfx.tick();
}
const keysOff = () => { for (const k in keys) keys[k] = 0 };
function praise(e) { // people look up at what you built
  if (e.count < 40) return; shop.made = (shop.made | 0) + 1; const n = used().filter(q => q.count >= 40).length; later(() => { find('cloud'); if (n >= 3) find('cloud3') }); if ((store.sky || 0) < n) { store.sky = n; delight('what you built in the sky', 8); later(() => toast('heart', e.d.n ? `Everyone looks up at your ${e.d.n.toLowerCase()}` : 'Everyone looks up at your cloud', 'It makes the valley happier.')) } dirty();
}
function stepShop(dt) { // the valley waits while you build, only the sky and the falling bricks go on
  const s = shop; if (!s.on && !s.k) return; if (s.on) { U.uTime.value += dt; for (const k in spray) spray[k].step(dt) } const want = s.night ? .87 : .335, m = ease(.1, 1, s.k); let d = (want - s.back) % 1; if (d > .5) d -= 1; if (d < -.5) d += 1; sky.day = s.on || s.k > .02 ? (s.back + d * m + 1) % 1 : s.back; if (isleNow().m.old) isleNow().m.draw(true); if (s.busy && !s.moved) { s.ty = midOf(isleNow()); s.d = wideOf(isleNow()); s.yaw += dt * .05 } if (s.on) hover(); if (s.old) drawShop();
}
function shopKeys(dt) { const k = c => keys[c] ? 1 : 0, s = shop, sp = dt * s.d * .5, x = k('KeyD') - k('KeyA') + k('ArrowRight') - k('ArrowLeft'), z = k('KeyW') - k('KeyS'), y = k('ArrowUp') - k('ArrowDown'), c = cos(s.yaw), n = sin(s.yaw); s.px = clamp(s.px + (c * x - n * z) * sp, -18, 18); s.pz = clamp(s.pz + (-n * x - c * z) * sp, -18, 18); s.ty = clamp(s.ty + y * sp, 0, 52) }
function shopDrag(dx, dy, side) { const s = shop; if (side) { const c = cos(s.yaw), n = sin(s.yaw), f = s.d * .0016; s.px = clamp(s.px - c * dx * f, -18, 18); s.pz = clamp(s.pz + n * dx * f, -18, 18); s.ty = clamp(s.ty + dy * f, 0, 52) } else { s.yaw -= dx * .0062; s.pitch = clamp(s.pitch + dy * .005, -.12, 1.5) } s.held = 3; s.moved = true }
const shopZoom = k => { shop.d = clamp(shop.d * k, 9, 120); shop.held = 3; shop.moved = true };
function shopLook(dt, camera) { // flies to the cloud and circles it
  const s = shop, e = isleNow(); s.k = clamp(s.k + (CALM ? 99 : s.on ? dt * .72 : -dt * .95)); if (!s.k) return; const m = ease(0, 1, s.k), up = innerHeight > innerWidth, f = s.on ? 3.2 : 9; s.cx = damp(s.cx, e.X, f, dt); s.cz = damp(s.cz, e.Z, f, dt); s.cy = damp(s.cy, e.y, f, dt); s.sx = damp(s.sx ?? s.px, s.px, 9, dt); s.sz = damp(s.sz ?? s.pz, s.pz, 9, dt); s.sy = damp(s.sy ?? s.ty, s.ty, s.held ? 9 : 2.4, dt); s.sd = damp(s.sd ?? s.d, s.d, s.held ? 9 : 2.6, dt); s.held = max(0, (s.held || 0) - dt); s.ryaw = damp(s.ryaw ?? s.yaw, s.yaw, 14, dt); s.rp = damp(s.rp ?? s.pitch, s.pitch, 14, dt); const D = s.sd * (up ? clamp(.8 * innerHeight / innerWidth, 1, 1.75) : innerHeight < 560 ? 1.32 : 1), h = cos(s.rp) * D, far = hypot(s.cx - e.X, s.cz - e.Z);
  a0.set(s.cx + s.sx, s.cy + s.sy, s.cz + s.sz); p0.set(a0.x + sin(s.ryaw) * h, a0.y + sin(s.rp) * D + far * .16, a0.z + cos(s.ryaw) * h); if (p0.y < e.y - 2) p0.y = e.y - 2; camPos.lerp(p0, m); camAt.lerp(a0, ease(0, .8, s.k)); camPos.y += sin(m * PI) * 16;
}
