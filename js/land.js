/* land.js: the valley on the saucer. Ground, water, kitchen-ware village, tower, farm, mills and woods.
   Heights in the maps are in plates (PLATE = .4). North is -z. */
let K = new Kit; // the kit in use: swapped for a moment when a new building goes up
const GROUND = new Int16Array(SIDE * SIDE).fill(-99), KIND = new Uint8Array(SIDE * SIDE), BUSY = new Uint8Array(SIDE * SIDE), WALK = new Uint8Array(SIDE * SIDE);
let FLOOR; // what people stand on: the ground, or a pier over it
const GRASS = 1, PATH = 2, ROCK = 3, SOIL = 4, SAND = 5, PLAZA = 6, BED = 7, SNOWCAP = 8;
const TOWER = { x: 0, z: -4 }, LAKE = { x: -23, z: 16, a: 14.5, b: 12.8 }, PEAK = { x: -27, z: -24 }, HILL = { x: 27, z: -22 }, RIDE = { x: 1, z: 29 }, WHISK = { x: -7, z: 35 }, MEADOW = { x: 33, z: -1, r: 6 }, GREEN = { x: 4.5, z: 6.5 };
const FIELDS = [{ n: 'pumpkin', x: 13, z: 14, w: 8, d: 8 }, { n: 'sunflower', x: 24, z: 13, w: 9, d: 7 }, { n: 'cabbage', x: 16, z: 25, w: 8, d: 6 }];
const LIGHTS = [], PANES = [], WARN = []; // WARN: spots where two things were put on top of each other
const groundY = (x, z) => inside(x, z) && FLOOR[cell(x, z)] > -90 ? FLOOR[cell(x, z)] * PLATE : -9;

/* houses: some stand from the start, the ones with a set are built while you play */
const HOMES = [
  { n: 'toaster', x: 15, z: -7, q: 3, w: 8, d: 6 }, { n: 'carton', x: 13, z: 5, q: 3, w: 6, d: 6, c: ['#fff6e2', '#ff7a5c', '#d9483b'] }, { n: 'teapot', x: -1, z: -20, q: 0, r: 4.4, c: ['#36a6a0', '#fff1d0', '#f6b93b'] },
  { n: 'carton', x: 12, z: -17, q: 0, w: 6, d: 6, c: ['#fdf7ea', '#4d8fd6', '#2f62b3'] }, { n: 'cake', x: -9, z: -14, q: 0, r: 4.7, c: ['#ffb7c8', '#fff8f2', '#8a4a30'] }, { n: 'tin', x: 5, z: 13, q: 2, w: 8, d: 6, c: ['#27408f', '#f7d57a', '#fff3dc'] },
  { n: 'carton', x: -5, z: 7, q: 2, w: 6, d: 6, c: ['#fffaf0', '#f5b335', '#e08a1e'] },
  { n: 'carton', x: 23, z: 6, q: 3, w: 6, d: 6, c: ['#fbf6ff', '#9a77d6', '#6a48b0'], set: 'home1' }, { n: 'tin', x: 33, z: 9, q: 3, w: 8, d: 6, c: ['#c9374b', '#fff0d2', '#ffe2b0'], set: 'home2' },
  { n: 'cake', x: 15, z: -31, q: 0, r: 4.7, c: ['#a8e0c0', '#fffdf6', '#6b3f2a'], set: 'home3' }, { n: 'teapot', x: 0, z: -34, q: 0, r: 4.4, c: ['#f2f4f8', '#3d6fd0', '#3d6fd0'], set: 'home4' },
];
const rectGap = (x, z, h) => { const w = h.r || (h.q & 1 ? h.d : h.w) / 2, d = h.r || (h.q & 1 ? h.w : h.d) / 2; return h.r ? hypot(x - h.x, z - h.z) - h.r : hypot(max(0, abs(x - h.x) - w), max(0, abs(z - h.z) - d)) };

/* ---------- the shape of the ground ---------- */
const lakeAt = (x, z) => away() ? 9 : hypot((x - LAKE.x) / LAKE.a, (z - LAKE.z) / LAKE.b) + (cloudy(x * .16 + 5, z * .16) - .5) * .2;
const RIVER = [[-21.5, -19, 19], [-19, -14.6, 17], [-18.6, -13.6, 17], [-18.6, -13.5, 5], [-17.2, -8, 5], [-17.6, -2, 4], [-19.5, 5, 2]], SPILLWAY = [[-31, 23.4, 1], [-45, 34.4, 1]];
const PATHS = [
  [2.4, [0, 4], [.5, 10], [-.6, 17], [.4, 23]], [2, [-.6, 18], [-8.5, 17]], [2, [-2, 19], [-7, 22], [-8, 26], [-7.5, 33]], [2.4, [8, -1.5], [18.5, -.6], [18.5, 11.5], [22.5, 13], [22.5, 24.5]],
  [2, [18.5, -.6], [24, -4], [25.5, -11], [25.5, -17], [27, -20]], [2, [24, -4], [27.5, -2]], [2, [4.5, -12], [6.7, -15], [6.8, -22], [8, -29], [8, -36]], [1.8, [-5, -12], [-5.4, -9]], [1.8, [18.5, 6], [20.5, 6]], [1.8, [24, -4], [30, 4.4], [29.4, 9]], [1.8, [7.5, -25.4], [15, -25.2]], [1.8, [7, -26.6], [-9, -27.4]], [1.8, [.4, -26.8], [.4, -28.6]],
];
function along(L, x, z) { // nearest point of a line: distance, its height
  let b = { d: 1e9 }; for (let i = 0; i < L.length - 1; i++) {
    const [ax, az, ah = 0] = L[i], [bx, bz, bh = 0] = L[i + 1], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)), d = hypot(x - ax - ux * t, z - az - uz * t); if (d < b.d) b = { d, h: lerp(ah, bh, t), s: i + t };
  } return b;
}
const edgeAt = a => 42.4 + 1.3 * sin(a * 5 + 1) + .8 * sin(a * 11 + 2);
const RIVERS = new Map; // cell -> water height in plates
{
  const flat = [{ x: TOWER.x, z: TOWER.z, r: 13 }, { x: 4, z: 8, r: 9 }, { x: RIDE.x, z: RIDE.z, r: 7 }, { x: WHISK.x, z: WHISK.z, r: 3 }, { x: MEADOW.x, z: MEADOW.z, r: 7 }, ...HOMES.map(h => ({ ...h, r: h.r && h.r + .6 })), ...FIELDS.map(f => ({ x: f.x + f.w / 2, z: f.z + f.d / 2, w: f.w + 2, d: f.d + 2, q: 0 }))];
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const x = i - HALF + .5, z = j - HALF + .5, n = j * SIDE + i, r = hypot(x, z), a = atan2(z, x); if (r > edgeAt(a)) continue;
    let y = 4 + max(0, cloudy(x * .07 + 3, z * .07) - .42) * 9, k = GRASS; const q = ease(12.5, 4.6, hypot(x - HILL.x, z - HILL.z)); y = max(y, 4 + q * 12);
    let w = 0; for (const f of flat) w = max(w, ease(3.6, .8, rectGap(x, z, f))); y = lerp(y, 4, w);
    const m = clamp(1 - hypot(x - PEAK.x, z - PEAK.z) / 18.5), mh = m ** 1.25 * 50 * (.74 + .5 * cloudy(x * .17, z * .17 + 8)) * (1 - w); y = max(y, 4 + mh); if (mh > 7) { y = round((y - 1) / 3) * 3 + 1; k = ROCK; if (y > 30 + noise(x * .5, z * .5) * 6) k = SNOWCAP }
    y = round(y); const e = lakeAt(x, z); if (e < 1.08) { y = e > .94 ? 4 : e > .9 ? 3 : 3 - ceil((.9 - e) * 14); y = max(y, -6); k = y >= 1 ? SAND : BED }
    const s = along(SPILLWAY, x, z); if (s.d < 1.7) { y = min(y, 1); k = SAND } else if (s.d < 3 && k !== BED && y < 4) y = 4;
    if (k === GRASS && noise(x * .4, z * .4) > .8 && r > 38) k = ROCK;
    GROUND[n] = y; KIND[n] = k;
  }
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { // the stream and the pool under its fall
    const x = i - HALF + .5, z = j - HALF + .5, n = j * SIDE + i; if (GROUND[n] < -90 || KIND[n] === BED) continue; const v = along(RIVER, x, z), pool = hypot((x + 18.4) / 1.3, z + 11.6) < 2.4 && z > -13.5; let bed = round(v.h); if (pool) bed = 5;
    if (v.d < 1.6 || pool) { GROUND[n] = bed; KIND[n] = BED; if (lakeAt(x, z) > .9) RIVERS.set(n, bed + 1) } else if (v.d < 2.8 && GROUND[n] < bed + 2 && lakeAt(x, z) > 1.05) GROUND[n] = bed + 2;
  }
  for (const [w, ...L] of PATHS) for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const n = j * SIDE + i, x = i - HALF + .5, z = j - HALF + .5; if (GROUND[n] >= 3 && KIND[n] !== BED && along(L, x, z).d < w / 2 + (noise(x * .7, z * .7) - .5) * .5) KIND[n] = PATH }
  for (let n = 0; n < SIDE * SIDE; n++) { const x = n % SIDE - HALF + .5, z = floor(n / SIDE) - HALF + .5; if (GROUND[n] > -90 && hypot(x - TOWER.x, z - TOWER.z) < 9.3) { KIND[n] = PLAZA; GROUND[n] = 4 } for (const f of FIELDS) if (x > f.x && x < f.x + f.w && z > f.z && z < f.z + f.d) { KIND[n] = SOIL; GROUND[n] = 4 } }
}
const G = (i, j) => i < -HALF || j < -HALF || i >= HALF || j >= HALF ? -99 : GROUND[cell(i, j)];
FLOOR = GROUND.slice();
function busy(test, x, z, r) { for (let i = floor(x - r); i <= x + r; i++) for (let j = floor(z - r); j <= z + r; j++) if (inside(i, j) && test(i + .5, j + .5)) { if (BUSY[cell(i, j)]) WARN.push([i, j]); BUSY[cell(i, j)] = 1 } }
const busyDisc = (x, z, r) => busy((i, j) => hypot(i - x, j - z) < r, x, z, r + 1), busyRect = (x, z, w, d) => busy((i, j) => i > x && i < x + w && j > z && j < z + d, x + w / 2, z + d / 2, max(w, d) / 2 + 1);

function layGround() {
  const tint = { [GRASS]: ['#86cb4e', '#79c044', '#95d65a'], [PATH]: ['#f0d8a8', '#e8cb94'], [ROCK]: ['#9ba2b8', '#8b92aa', '#adb3c6'], [SAND]: ['#f4dba4', '#ecce90'], [BED]: ['#5d8f8c', '#4c7f82', '#6b9a90'], [SNOWCAP]: ['#f3f7ff', '#e6eefc'] }, by = {};
  for (let n = 0; n < SIDE * SIDE; n++) {
    const y = GROUND[n]; if (y < -90) continue; const x = n % SIDE - HALF, z = floor(n / SIDE) - HALF, k = KIND[n]; let c;
    if (k === PLAZA) { const r = hypot(x + .5 - TOWER.x, z + .5 - TOWER.z), a = floor((atan2(z + .5 - TOWER.z, x + .5) + PI) / TAU * 16); c = r > 8.2 ? '#4f8fd0' : r > 7 ? '#fff4e0' : a & 1 ? '#f7dcb4' : '#f3a78c' }
    else if (k === SOIL) c = (z & 1) ? '#8f5733' : '#7c4928'; else { const T = tint[k]; c = T[floor(cloudy(x * .13 + k * 7, z * .13) * 5.3) % T.length] }
    ((by[y] ||= { g: new Map, o: new Map })[k === GRASS ? 'g' : 'o']).set(x + ',' + z, c);
  }
  const deep = y => (x, z, w, d) => { let lo = y - 1; const t = (i, j) => { const g = G(i, j); lo = min(lo, g < -90 ? -13 : g) }; for (let i = 0; i < w; i++) { t(x + i, z - 1); t(x + i, z + d) } for (let j = 0; j < d; j++) { t(x - 1, z + j); t(x + w, z + j) } return lo };
  const time = (x, z) => .1 + hypot(x, z) * .026 + rnd() * .25, sizes = [[4, 4], [4, 2], [2, 4], [4, 4], [2, 2], [3, 2], [2, 3], [2, 1], [1, 2], [1, 1]];
  for (const y in by) { K.layer(by[y].g, +y, 0, { k: 2, deep: deep(+y), time, sizes }); K.layer(by[y].o, +y, 0, { k: 1, deep: deep(+y), time, sizes }) }
}
const WATER_Y = .56, waterCells = [];
function layWater() {
  for (let n = 0; n < SIDE * SIDE; n++) {
    const y = GROUND[n]; if (y < -90) continue; const x = n % SIDE - HALF + .5, z = floor(n / SIDE) - HALF + .5;
    if (RIVERS.has(n)) { const v = along(RIVER, x, z), h = RIVERS.get(n) * PLATE; K.add('water', x, h - .24, z, 1, .36, 1, '#fff', { t: v.s * 6 + rnd() * .4, glow: .4, sway: 1, k: 3 }); continue }
    if (y <= 4 && (lakeAt(x, z) < 1.1 || along(SPILLWAY, x, z).d < 1.7) && KIND[n] !== PATH) { K.add('water', x, WATER_Y, z, 1, .36, 1, '#fff', { t: 0, glow: max(0, .8 - y * PLATE), sway: 0, k: 3 }); if (y < 2) waterCells.push([x, z, y]) }
  }
  for (let i = 0; i < 64; i++) K.add('fall', -18.6 + (rnd() - .5) * 3.4, 6.7, -13.2 + rnd() * .5, .75, .9, .75, '#fff', { t: rnd(), glow: 4.7, sway: 0, k: .75 + rnd() * .2 });
  let s = 0; const [a, b] = SPILLWAY, l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; while (G(floor(a[0] + ux * s), floor(a[1] + uz * s)) > -90) s += .2; OUTLET.x = a[0] + ux * s; OUTLET.z = a[1] + uz * s;
  for (let i = 0; i < 150; i++) { const q = (rnd() - .5) * 3.6; K.add('fall', OUTLET.x - uz * q + ux * (.2 + rnd() * .9), .35, OUTLET.z + ux * q + uz * (.2 + rnd() * .9), .85, 1.5, .85, '#fff', { t: rnd(), glow: 26, sway: 1, k: .34 + rnd() * .08 }) }
}
const OUTLET = { x: -35, z: 27 };

/* ---------- building helpers ---------- */
function stack(cx, cz, py, rows, paint, o = {}) { // round rows of bricks, only the parts you can see
  rows.forEach(([r, hp], i) => {
    const up = rows[i + 1]?.[0] ?? 0, m = new Map; for (let a = floor(-r); a <= r; a++) for (let b = floor(-r); b <= r; b++) { const u = a + .5, v = b + .5, d = hypot(u, v); if (d <= r && (d > r - 1.35 || d > up - 1.35)) m.set((cx + a) + ',' + (cz + b), paint(u, v, i, d)) }
    K.layer(m, py, hp, { sizes: [[3, 2], [2, 3], [2, 2], [3, 1], [1, 3], [2, 1], [1, 2], [1, 1]], ...o, ...(o.row ? o.row(i) : {}) }); py += hp;
  }); return py;
}
class Site { // a place to build: local front is +z, q quarter turns
  constructor(x, z, q = 0, py) { this.x = x; this.z = z; this.q = q; this.py = py ?? GROUND[cell(x, z)]; this.y = this.py * PLATE }
  at(x, z) { for (let i = 0; i < this.q; i++) [x, z] = [z, -x]; return [this.x + x, this.z + z] }
  blocks(B, up = 0, o = {}) { const R = new Blocks; for (const [k, c] of B.m) { let [x, y, z] = k.split(',').map(Number); for (let i = 0; i < this.q; i++) [x, z] = [z, -x - 1]; R.put(x, y, z, c) } R.build(K, this.x, this.py + up, this.z, o.hp || 3, o); return this }
  box(w, hh, d, x, y, z, c, o = {}) { const [a, b] = this.at(x, z); return K.add('box', a, this.y + y, b, this.q & 1 ? d : w, hh, this.q & 1 ? w : d, c, { k: 3, thin: 1, ...o }) }
  cyl(dia, hh, x, y, z, c, o = {}) { const [a, b] = this.at(x, z); return K.add('cyl', a, this.y + y, b, dia, hh, dia, c, { thin: 1, ...o }) }
  wedge(len, x, y, z, dir, c, hh = .8, o = {}) { const [a, b] = this.at(x, z); return K.add('wedge', a, this.y + y, b, 1, hh, len, c, { ry: (dir + this.q) * PI / 2, ...o }) }
  pane(x, y, z, f, w = .74) { const ax = f & 1, nx = [0, 1, 0, -1][f], nz = [1, 0, -1, 0][f]; this.box(ax ? .16 : w + .36, 1.3, ax ? w + .36 : .16, x + nx * .06, y, z + nz * .06, '#fffaf0'); this.box(ax ? .14 : w, .94, ax ? w : .14, x + nx * .11, y + .18, z + nz * .11, '#7cc4e6', { glow: 1 }); const [a, b] = this.at(x + nx * 1.6, z + nz * 1.6); PANES.push([a, b]); return this }
  door(x, z, f, c) { const ax = f & 1, nx = [0, 1, 0, -1][f], nz = [1, 0, -1, 0][f]; this.box(ax ? .2 : 1.9, 2.7, ax ? 1.9 : .2, x + nx * .06, 0, z + nz * .06, '#fffaf0'); this.box(ax ? .2 : 1.45, 2.42, ax ? 1.45 : .2, x + nx * .13, 0, z + nz * .13, c); this.box(.18, .18, .18, x + nx * .3 + (ax ? 0 : .46), 1.05, z + nz * .3 + (ax ? .46 : 0), '#ffd35c'); this.out = this.at(x + nx * 1.3, z + nz * 1.3); this.sill = this.at(x + nx * .1, z + nz * .1); return this }
}
const SPLIT = L => L === 8 ? pick([[4, 4], [2, 4, 2], [3, 2, 3]], rnd) : [L];

/* ---------- the kitchen-ware houses ---------- */
const BUILD = {
  carton(s, [main, band, roof]) {
    s.blocks(new Blocks().box(-3, 0, -3, 6, 4, 6, (x, y, z) => y === 2 ? band : y === 1 && (x + z & 1) ? band : main), 0, { studs: false }); const g = new Blocks;
    for (let i = 0; i < 4; i++) { for (const [d, q] of [[0, 1], [2, -1]]) { let z = -4; for (const l of SPLIT(8)) { s.wedge(l, (3.5 - i) * q, 4.8 + i * .8, z + l / 2, d, roof); z += l } } if (i < 3) g.box(-3 + i, i, -3, 6 - 2 * i, 1, 1, main).box(-3 + i, i, 2, 6 - 2 * i, 1, 1, main) } s.blocks(g, 12, { hp: 2, studs: false });
    s.box(.5, 1.1, 7.6, 0, 7.85, 0, band, { thin: 0 }); s.box(.56, .16, 7.62, 0, 8.45, 0, main); s.door(-1.3, 3, 0, roof).pane(1.5, 1.3, 3, 0).pane(3, 1.3, -1.2, 1).pane(3, 1.3, 1.3, 1).pane(-3, 1.3, 0, 3).pane(0, 1.3, -3, 2);
    s.cyl(1.2, 1.5, 1.9, 6.2, -2, '#fff6e6'); s.cyl(1.5, .3, 1.9, 7.7, -2, band); return [1.9, 8.1, -2];
  },
  teapot(s, [main, band, trim]) {
    stack(s.x, s.z, s.py, [[3.7, 3], [4.3, 3], [4.4, 3], [4.1, 3], [3.5, 2], [3.8, 1], [2.7, 2], [1.6, 2]], (u, v, i) => i === 5 ? trim : i === 2 ? (round(atan2(v, u) / TAU * 12) & 1 ? band : main) : i > 5 ? main : i === 1 || i === 3 ? main : main);
    const b = new Blocks; for (const z of [-1, 0]) { for (const [x, y] of [[-5, 1], [-6, 1], [-6, 2], [-7, 2], [-7, 3], [-8, 3], [4, 3], [5, 3], [5, 2], [5, 1], [4, 1]]) b.put(x, y, z, x < 0 ? main : trim) } s.blocks(b); s.box(2.2, .3, 2.2, -7, 4.8, 0, trim, { k: 0 });
    s.cyl(1.1, .5, 0, 7.6, 0, trim); s.cyl(1.5, .7, 0, 8.1, 0, trim); s.door(0, 4, 0, trim).pane(2.5, 2.5, 4, 0).pane(-2.5, 2.5, 4, 0).pane(0, 2.5, -4, 2); return [-7, 5.4, 0];
  },
  cake(s, [main, ice, choc]) {
    const spr = ['#ff5d73', '#ffc83d', '#4fb8e8', '#7bd06a'], p = stack(s.x, s.z, s.py, [[4.3, 3], [4.3, 3], [4.3, 3], [4.7, 1], [2.8, 3], [2.8, 3], [3.2, 1]], (u, v, i) => i === 3 || i === 6 ? (rnd() < .16 ? pick(spr, rnd) : ice) : i === 1 ? choc : main);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = .4 + rnd() * .9; s.cyl(1, l, cos(a) * 4.25, 3.65 - l, sin(a) * 4.25, ice, { k: 3 }) } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, l = .3 + rnd() * .7; s.cyl(.9, l, cos(a) * 2.7, 6.45 - l, sin(a) * 2.7, ice, { k: 3 }) }
    s.cyl(1.7, 1.1, 0, 6.8, 0, '#e2324a', { v: 0 }); s.cyl(1.1, .3, 0, 7.9, 0, '#e2324a', { v: 0 }); s.box(.16, 1, .16, .2, 8.1, 0, '#4f8f3a'); s.door(0, 4, 0, choc).pane(2.5, 1.3, 4, 0).pane(-2.5, 1.3, 4, 0).pane(4, 1.3, 0, 1).pane(-4, 1.3, 0, 3); s.cyl(1, 1.3, 3, 4, -2.4, choc); return [3, 5.5, -2.4];
  },
  tin(s, [main, gold, cream]) {
    s.blocks(new Blocks().box(-4, 0, -3, 8, 3, 6, (x, y, z) => y === 1 && ((x + z + 40) % 4 === 0) ? gold : y === 1 && ((x + z + 40) % 4 === 2) ? cream : main), 0, { studs: false }); s.blocks(new Blocks().box(-5, 0, -4, 10, 1, 8, gold), 9, { hp: 1 }); s.blocks(new Blocks().box(-4, 0, -3, 8, 1, 6, (x, y, z) => x < -3 || x > 2 || z < -2 || z > 1 ? main : cream), 10, { hp: 2 });
    s.cyl(2, .5, 0, 4.8, 0, gold); s.cyl(1.4, .7, 0, 5.3, 0, main); s.door(-1.5, 3, 0, gold).pane(1.6, 1.3, 3, 0, 1.3).pane(4, 1.3, 0, 1).pane(-4, 1.3, 0, 3).pane(0, 1.3, -3, 2, 1.3); s.cyl(1.1, 1.6, 2.8, 4.8, -1.8, cream); return [2.8, 6.6, -1.8];
  },
  toaster(s) {
    const st = '#cfd9e4', co = '#ff6f5b'; s.blocks(new Blocks().box(-4, 0, -3, 8, 4, 6, (x, y, z) => y === 0 ? '#3b4256' : y === 1 ? co : (x === -4 || x === 3) ? '#b9c6d4' : st), 0, { at: y => ({ studs: y === 3 }) });
    for (const z of [-1.1, 1.1]) s.box(5.6, .24, 1.1, 0, 4.8, z, '#2b2f3d'); s.box(.5, 1.6, .5, 4.2, 1.6, 0, '#3b4256'); s.box(.8, .4, 1.3, 4.5, 2.7, 0, co);
    for (let i = 0; i < 5; i++) s.wedge(1, i - .4, 2.75, 3.5, 3, i & 1 ? '#fff6e6' : co, .75); s.door(-2.2, 3, 0, '#3b4256'); s.box(4.6, 1.15, .7, 1.6, 0, 3.4, '#a9683c', { k: 0 }); for (let i = 0; i < 4; i++) s.box(.75, .4, .45, .1 + i, 1.15, 3.4, ['#e2a14f', '#c97b32', '#f0bf73'][i % 3]); s.pane(1.6, 1.35, 3, 0, 2.6).pane(-4, 1.6, .2, 3).pane(0, 1.6, -3, 2, 1.3); return null;
  },
};
const TOAST = { x: 15, z: -7, y: 6.2 };

/* the tower: crockery piled up. Two storeys stand, the rest arrive as you help people */
const STOREYS = {}; let LID_SPOT;
function buildTower() {
  const T = TOWER, wheel = (u, v, n) => floor((atan2(v, u) + PI) / TAU * n + .001); let y = 4; const s = new Site(T.x, T.z, 0);
  K.born = 1.3; y = stack(T.x, T.z, y, [[6.2, 3], [5.7, 3], [5.7, 3], [5.7, 3], [6.8, 1]], (u, v, i) => i === 4 ? '#fffaf0' : i === 0 ? '#3f79c4' : (wheel(u, v, 24) + i) % 3 === 0 ? '#3f79c4' : '#fff4df'); s.door(0, 6, 0, '#e2543f'); for (const x of [-3.5, 3.5]) s.pane(x, 2.6, 5, 0);
  const part = (set, ox, rows, paint, extra) => { K.set = set; K.born = set ? 1e9 : 1.6; const y0 = y; y = stack(T.x + ox, T.z, y, rows, paint); const S = new Site(T.x + ox, T.z, 0); S.py = y0; S.y = y0 * PLATE; if (extra) extra(S, y0); STOREYS[set || y0] = { y: y0 * PLATE, top: y * PLATE, x: T.x + ox }; K.set = '' };
  part('', 0, [[4.6, 3], [4.6, 3], [4.6, 3], [5.4, 1]], (u, v, i) => i === 3 ? '#fffaf0' : i === 1 ? '#ffd9c9' : '#ff7660', S => { const b = new Blocks; for (const z of [-1, 0]) for (const [x, k] of [[5, 0], [6, 0], [7, 1], [6, 2], [5, 2]]) b.put(x, k, z, '#ff7660'); S.blocks(b); S.pane(-1.5, .9, 5, 0).pane(1.5, .9, 5, 0) });
  part('', 1, [[4, 3], [4.8, 3], [4.2, 3], [5.2, 1]], (u, v, i) => i === 3 ? '#fffaf0' : i === 1 && wheel(u, v, 20) & 1 ? '#fff0c4' : '#f5b32f', S => S.pane(-1.5, 2, 5, 0).pane(1.5, 2, 5, 0));
  part('tower1', -1, [[4.2, 3], [4.2, 3], [3.8, 3], [3.4, 3], [4.4, 1]], (u, v, i) => i === 4 ? '#3f79c4' : i === 1 ? '#3f79c4' : '#fbfbf7', S => { const b = new Blocks; for (const z of [-1, 0]) { b.put(-5, 3, z, '#fbfbf7'); b.put(-6, 3, z, '#fbfbf7'); for (const [x, k] of [[4, 0], [5, 1], [5, 2], [4, 3]]) b.put(x, k, z, '#3f79c4') } S.blocks(b); S.pane(-1, .1, 4, 0).pane(1, .1, 4, 0) });
  part('tower2', 0, [[2.6, 3], [3.5, 3], [4.4, 3], [4.9, 1]], (u, v, i) => i === 3 ? '#ffd35c' : i === 1 && wheel(u, v, 14) & 1 ? '#fff' : '#7fd8b4', S => S.pane(0, 1.35, 4, 0, 1.2));
  part('tower3', 1, [[3.7, 3], [3.7, 3], [4.3, 1], [3.6, 1]], (u, v, i) => i > 1 ? (floor(u + 20) + floor(v + 20) & 1 ? '#e2435a' : '#fff6ef') : i === 0 ? '#c2264f' : '#e04a72', S => S.pane(-1.2, 1, 4, 0).pane(1.2, 1, 4, 0));
  part('tower4', 0, [[3, 3], [3, 3], [2.4, 3], [2.8, 1]], (u, v, i) => i === 3 ? '#fffaf0' : (wheel(u, v, 10) + i) & 1 ? '#fff' : '#33439c', S => S.pane(0, 1, 3, 0));
  part('tower5', 0, [[3.4, 3], [4.3, 3], [4.6, 3], [4.2, 3], [3.4, 2], [3.7, 1]], (u, v, i) => i === 5 ? '#ffd35c' : i === 2 && wheel(u, v, 16) & 1 ? '#f0a05c' : '#cf7440', S => { const b = new Blocks; for (const z of [-1, 0]) for (const [x, k] of [[-6, 1], [-7, 2], [-6, 2], [-7, 3], [-8, 3], [5, 3], [6, 2], [6, 1], [5, 3], [5, 1]]) b.put(x, k, z, '#cf7440'); S.blocks(b); S.pane(-1.6, 2.6, 5, 0).pane(1.6, 2.6, 5, 0) });
  LID_SPOT = { x: T.x, y: y * PLATE, z: T.z }; for (let i = 1; i <= 5; i++) K.queue('tower' + i, 1.5);
}

/* ---------- woods, lamps, farm, mills, fair ---------- */
const OWN = new Map; // which tree or stone stands on a stud, so a building can clear it
const TREES = [], LEAF = { broccoli: ['#4fae4c', '#3f9c45', '#62bd55'], mint: ['#2c9b7a', '#238a6c', '#3aad88'], blossom: ['#ff9fc4', '#ffb9d4', '#ff86b3'], peach: ['#ffa24a', '#ff8a3a', '#ffbd63'] };
function tree(x, z, kind, big = 1) {
  const from = {}; for (const t in K.p) from[t] = K.p[t].length; const py = G(x, z), c = LEAF[kind], rows = kind === 'mint' ? (big > 1 ? [[2.5, 3], [1.6, 3], [2.1, 3], [1.2, 3], [1.6, 2], [.8, 3]] : [[2.2, 3], [1.5, 2], [1.6, 3], [.8, 3]]) : big > 1 ? [[1.8, 2], [2.7, 3], [2.8, 3], [2.2, 3], [1.2, 2]] : [[1.5, 2], [2.2, 3], [2.2, 3], [1.3, 2]], up = kind === 'mint' ? 3 : 6;
  K.add('cyl', x, py * PLATE, z, 1, up * PLATE + .2, 1, '#8a5a35', { thin: 1 }); stack(x, z, py + up, rows, (u, v, i) => c[(i + floor(NOISE[abs(x * 7 + z * 3 + i) & 4095] * 2)) % 3], { row: i => ({ sway: .35 + i * .3, k: kind === 'mint' ? 5 : 0 }) }); busyDisc(x, z, 2.1); const t = { x, z, kind, big, kit: K, y: (py + up) * PLATE, h: rows.reduce((s, r) => s + r[1], 0) * PLATE, burn: 0, bits: [] }; for (const q in K.p) t.bits.push(...K.p[q].slice(from[q])); for (let i = floor(x - 3); i <= x + 3; i++) for (let j = floor(z - 3); j <= z + 3; j++) if (inside(i, j) && hypot(i + .5 - x, j + .5 - z) < 2.1) OWN.set(cell(i, j), t); TREES.push(t); return t;
}
function lamp(x, z) { const y = groundY(x, z); K.add('cyl', x, y, z, .34, 3, .34, '#23566b', { thin: 1 }); K.add('cyl', x, y, z, .8, .3, .8, '#23566b', { thin: 1 }); K.add('box', x, y + 3, z, .8, .85, .8, '#ffe39a', { thin: 1, k: 3, glow: -1 }); K.add('cyl', x, y + 3.85, z, 1.15, .22, 1.15, '#23566b', { thin: 1 }); LIGHTS.push([x, z]); BUSY[cell(x, z)] = 1 }
const MILLS = [{ x: 23, z: -24 }, { x: 31, z: -20 }];
function plantVillage() {
  K.born = 1.5; for (const h of HOMES) {
    K.set = h.set || ''; K.born = h.set ? 1e9 : 1.5 + hypot(h.x, h.z) * .02; const s = new Site(h.x, h.z, h.q), c = BUILD[h.n](s, h.c); h.door = s.out; h.sill = s.sill; h.y = s.y; if (c) { const [a, b] = s.at(c[0], c[2]); h.smoke = [a, s.y + c[1], b]; } if (h.r) busyDisc(h.x, h.z, h.r + .4); else busyRect(h.x - (h.q & 1 ? h.d : h.w) / 2 - .4, h.z - (h.q & 1 ? h.w : h.d) / 2 - .4, (h.q & 1 ? h.d : h.w) + .8, (h.q & 1 ? h.w : h.d) + .8);
    if (h.set) K.queue(h.set, 1.6);
  } K.set = ''; for (const [x, z] of [[-8, -20], [-7, -20], [-8, -21], [-7, -21], [4, -20], [5, -20], [4, -21], [5, -21]]) BUSY[cell(x, z)] = 1;
  buildTower(); busyDisc(TOWER.x, TOWER.z, 6.6);
  K.born = 1.9; for (const m of MILLS) {
    const s = new Site(m.x, m.z, 0); stack(m.x, m.z, s.py - 1, [[3.4, 4], [3, 3], [2.8, 3], [2.6, 3], [2.4, 3], [2.4, 3], [2.8, 1]], (u, v, i) => i === 1 || i === 4 ? '#ffe6bd' : i === 6 ? '#ffd35c' : '#a45a30'); s.cyl(4, .8, 0, 7.6, 0, '#a45a30'); s.cyl(2.6, .7, 0, 8.4, 0, '#8c4a26'); s.cyl(1.5, 1, 0, 9.1, 0, '#ffd35c'); s.door(0, 3, 0, '#2f8f8c'); m.y = s.y + 6; busyDisc(m.x, m.z, 3.6); m.door = s.out;
  }
  // the fair: a round stage; the turning part is in folk.js
  stack(RIDE.x, RIDE.z, 4, [[6.6, 1], [6.2, 1]], (u, v, i) => floor((atan2(v, u) + PI) / TAU * 16 + .001) & 1 ? (i ? '#ff8fb0' : '#fff') : (i ? '#fff7ef' : '#ff6f93')); busyDisc(RIDE.x, RIDE.z, 6.8); stack(WHISK.x, WHISK.z, 4, [[2.4, 3], [1.9, 3]], (u, v, i) => i ? '#3f79c4' : '#fff4df'); busyDisc(WHISK.x, WHISK.z, 2.6);
  // pier and bridge
  for (let x = -9; x >= -17; x--) { for (const z of [15, 16]) { if (G(x, z) < 4 || x < -10) { K.brick(x, 4, z, 1, 1, 1, x & 1 ? '#b9804d' : '#a87042', { studs: false }); FLOOR[cell(x, z)] = 5; KIND[cell(x, z)] = PATH } } if (x % 3 === 0) for (const z of [14.8, 17.2]) K.add('cyl', x + .5, -2, z, .5, 4.6, .5, '#7a4c2a', { thin: 1 }) }
  for (let x = -21; x <= -14; x++) { const u = (x + 17.5) / 3.5, p = 5 + round((1 - u * u) * 2.2); for (let z = -4; z < -2; z++) { if (G(x, z) >= p) continue; K.brick(x, p, z, 1, 1, 1, x & 1 ? '#c98d55' : '#b87a45', { studs: false }); FLOOR[cell(x, z)] = p + 1; KIND[cell(x, z)] = PATH } if (abs(u) < 1.05) for (const z of [-4.1, -1.9]) K.add('cyl', x + .5, (p + 1) * PLATE, z, .22, .9, .22, '#8a5a35', { thin: 1 }) }
  // meadow fence, with a gap at the west side
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (abs(turnTo(a, PI)) < .3) continue; const x = MEADOW.x + cos(a) * MEADOW.r, z = MEADOW.z + sin(a) * MEADOW.r, y = groundY(x, z); if (y < 0) continue; K.add('cyl', x, y, z, .42, 1.15, .42, '#fff4e0', { thin: 1 }); K.add('cyl', x, y + 1.15, z, .56, .16, .56, '#ff8f6b', { thin: 1 }); BUSY[cell(x, z)] = 1 }
  for (const f of FIELDS) { for (let i = 0; i <= f.w; i += 2) for (const z of [f.z - .4, f.z + f.d + .4]) { K.add('cyl', f.x + i, groundY(f.x + i, z), z, .3, .8, .3, '#c98d55', { thin: 1 }) } for (let j = 0; j < f.d; j++) for (let i = 0; i < f.w; i++) BUSY[cell(f.x + i, f.z + j)] = 2 }
  for (const [x, z] of [[-6.5, 4.4], [6.8, 4], [7.6, -14.4], [-10.4, -7.4], [-9.8, 1.6], [3.5, -14.6], [2.4, 18.5], [-6.6, 19.6], [-9.6, 30], [9, 25], [16.6, 1.6], [20.4, 11.6], [24, 21], [23, -7], [28, -13], [9.4, -24], [10, -33.5], [-9.6, 14], [26, .6]]) if (!BUSY[cell(x, z)] && G(floor(x), floor(z)) > 2) lamp(x, z);
  // two market stalls on the plaza edge
  for (const [x, z, q, c] of [[-9, -3, 1, '#3aa39b'], [9, -10, 3, '#ff7a5c']]) { const s = new Site(x, z, q); for (const i of [-1.8, 1.8]) s.box(.24, 3, .24, i, 0, -.7, '#8a5a35'); s.box(4, 1.1, 1.2, 0, 0, .4, '#c98d55', { k: 0 }); for (let i = 0; i < 4; i++) { s.wedge(1, i - 1.5, 3, .5, 3, i & 1 ? '#fff6e6' : c, .7); s.box(1, .3, 1, i - 1.5, 3.4, -.5, i & 1 ? '#fff6e6' : c); s.cyl(.7, .45, i - 1.5, 1.1, .4, ['#ff9c3a', '#7bd06a', '#ff5d73', '#ffd35c'][i]) } busyRect(x - (q & 1 ? 1 : 2), z - (q & 1 ? 2 : 1), q & 1 ? 2 : 4, q & 1 ? 4 : 2) }
}
function plantWoods() {
  K.born = 1.7; const ok = (x, z, r) => { for (let i = floor(x - r); i <= x + r; i++) for (let j = floor(z - r); j <= z + r; j++) { const n = cell(i, j); if (!inside(i, j) || GROUND[n] < 4 || BUSY[n] || KIND[n] === PATH || KIND[n] === BED || KIND[n] === SAND || KIND[n] === PLAZA || KIND[n] === SOIL || abs(G(i, j) - G(floor(x), floor(z))) > 2) return false } return hypot(x, z) < 39.4 };
  const put = (x, z, k, b) => { if (ok(x, z, 2)) { tree(x, z, k, b); return 1 } return 0 };
  for (const [x, z] of [[-12, -3], [-12, -20], [18, 10], [10, 10], [-1, 14], [11, 21], [-5, -11], [16, -14], [-8, 12], [9, -5]]) put(x, z, 'blossom', 1);
  for (let i = 0, n = 0; i < 1500 && n < 74; i++) {
    const a = rnd() * TAU, r = sqrt(rnd()) * 39, x = round(cos(a) * r), z = round(sin(a) * r), wood = z < -24 && x > -16 && x < 20, west = x < -34 && z < 12, rim = r > 33 && !(x > 20 && z < 4 && z > -30); if (!(wood || west || (rim && rnd() < .5) || rnd() < .05)) continue;
    n += put(x, z, wood ? (rnd() < .6 ? 'mint' : 'broccoli') : west ? 'mint' : pick(['broccoli', 'broccoli', 'peach', 'blossom'], rnd), rnd() < .45 ? 2 : 1);
  }
  // loose stones and tufts so the grass is not empty
  for (let i = 0; i < 260; i++) { const x = floor(span(-41, 41, rnd)), z = floor(span(-41, 41, rnd)), n = cell(x, z); if (GROUND[n] < 4 || BUSY[n] || KIND[n] !== GRASS) continue; if (rnd() < .22) { const a = K.p.box.length, b = K.p.stud.length, w = rnd() < .5 ? 2 : 1; K.brick(x, GROUND[n], z, w, 1 + floor(rnd() * 2), 1, pick(['#b4bace', '#9ba2b8'], rnd)); BUSY[n] = 1; const s = { stone: 1, x: x + w / 2, z: z + .5, kit: K, bits: [...K.p.box.slice(a), ...K.p.stud.slice(b)], n: w > 1 ? [n, n + 1] : [n] }; for (const m of s.n) if (!OWN.has(m)) OWN.set(m, s) } else K.add('cone', x + .5, GROUND[n] * PLATE, z + .5, .5, .7 + rnd() * .5, .5, pick(['#5fae3c', '#a5dd63'], rnd), { sway: .25, thin: 1 }) }
  // flowers wait in the grass until rain and sun wake them
  const petals = ['#ff6f91', '#ffffff', '#ffd23f', '#ff9f43', '#b78cff', '#5ec8ff']; for (let n = 0; n < SIDE * SIDE; n++) { if (KIND[n] !== GRASS || BUSY[n] === 1 || rnd() > (SMALL ? .4 : .62)) continue; const x = n % SIDE - HALF + .5, z = floor(n / SIDE) - HALF + .5, c = petals[floor(cloudy(x * .09 + 11, z * .09) * 9.7) % 6]; K.add('bloom', x, GROUND[n] * PLATE + .16, z, .95 + rnd() * .3, .5, .95 + rnd() * .3, rnd() < .85 ? c : pick(petals, rnd), { t: .12 + rnd() * .55, sway: .1 }) }
}
function moreTrees() { // a second round of trees, planted last so that everything else keeps its place
  K.born = 1.8; const r = seeded(41); for (let i = 0, n = 0; i < 4000 && n < 15; i++) {
    const a = r() * TAU, d = sqrt(r()) * 38, x = round(cos(a) * d), z = round(sin(a) * d); if (hypot(x + 9.5, z + 31) < 9 || hypot(x - MEADOW.x, z - MEADOW.z) < 9 || hypot(x - GREEN.x, z - GREEN.z) < 5 || TREES.some(t => hypot(t.x - x, t.z - z) < 5.4) || HOMES.some(h => rectGap(x, z, h) < 3.6) || MILLS.some(m => hypot(m.x - x, m.z - z) < 7) || hypot(x - TOWER.x, z - TOWER.z) < 11 || hypot(x - RIDE.x, z - RIDE.z) < 10 || LIGHTS.some(l => hypot(l[0] - x, l[1] - z) < 3.2)) continue; let ok = 1; for (let u = -3; u <= 3 && ok; u++) for (let v = -3; v <= 3; v++) { const m = cell(x + u, z + v); if (hypot(u, v) < 2.4 && (!inside(x + u, z + v) || GROUND[m] < 4 || BUSY[m] || KIND[m] !== GRASS || abs(G(x + u, z + v) - G(x, z)) > 3)) { ok = 0; break } } if (!ok) continue;
    tree(x, z, z < -22 ? (r() < .6 ? 'mint' : 'broccoli') : x < -20 ? (r() < .5 ? 'mint' : 'peach') : ['broccoli', 'peach', 'blossom'][floor(r() * 3)], r() < .4 ? 2 : 1); n++;
  }
}
function sugarIslands() { // sugar cubes drifting round the saucer
  K.born = 2.2; for (const [x, y, z, s, k] of [[-68, 6, -30, 8, 'mint'], [64, 10, -44, 7, 'blossom'], [78, -2, 12, 9, 'broccoli'], [-60, -4, 52, 6, 'peach'], [20, -6, 82, 7, 'blossom'], [6, 14, -88, 8, 'mint']]) {
    const py = round(y / PLATE); new Blocks().box(-s / 2 | 0, 0, -s / 2 | 0, s, 4, s, (a, b, c) => NOISE[(a * 31 + b * 17 + c * 7) & 4095] > .5 ? '#ffffff' : '#eef3fb').build(K, x, py, z, 3, { k: 3 });
    const top = py + 12, c = LEAF[k]; K.add('cyl', x, top * PLATE, z, 1, 1.6, 1, '#8a5a35', { thin: 1 }); stack(x, z, top + 3, [[1.8, 3], [2.4, 3], [1.6, 3]], (u, v, i) => c[i], { k: 3 });
  }
}
function saucer(scene) {
  const pts = [[0, -5.6], [24, -5.4], [32, -3.9], [41, -3.3], [44, -2.3], [47, -.7], [50, 1.4], [52.4, 3.2], [53.4, 3.75], [54, 3.55], [53.4, 2.7], [50.5, .1], [47, -2.4], [42, -4.8], [33, -6.4], [27, -7], [25.6, -9.4], [23.4, -9.4], [22.6, -7], [1, -7]].reverse().map(p => new THREE.Vector2(...p)); // from under the foot, over the rim, to the middle
  const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const g = c.getContext('2d'), n = pts.length - 1, Y = i => i / n * 512; g.fillStyle = '#eef2fa'; g.fillRect(0, 0, 4096, 512); g.fillStyle = '#2f5fc0'; g.fillRect(0, Y(8.1), 4096, Y(9.15) - Y(8.1)); g.fillRect(0, Y(4.9), 4096, 5); g.fillRect(0, Y(4.55), 4096, 3);
  for (let i = 0; i < 48; i++) { const x = (i + .5) / 48 * 4096, y = Y(6.35), k = i % 3; g.save(); g.translate(x, y); g.scale(1.05, .62); if (k === 0) { for (const [a, b, r] of [[-13, 3, 12], [2, -6, 16], [17, 4, 11]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill() } g.fillRect(-14, 4, 32, 11) } else if (k === 1) { for (const q of [-14, 0, 14]) { g.beginPath(); g.moveTo(q, -20); g.quadraticCurveTo(q + 10, 6, q, 10); g.quadraticCurveTo(q - 10, 6, q, -20); g.fill() } } else { g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = '#2f5fc0'; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; g.beginPath(); g.moveTo(cos(a) * 16, sin(a) * 16); g.lineTo(cos(a) * 26, sin(a) * 26); g.stroke() } } g.restore() }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const phi = atan2(OUTLET.x, OUTLET.z), gap = .075, mat = new THREE.MeshStandardMaterial({ map, color: '#f0ede8', roughness: .14, envMapIntensity: .75 }), m = new THREE.Mesh(new THREE.LatheGeometry(pts, SMALL ? 96 : 160, phi + gap, TAU - gap * 2), mat); m.receiveShadow = m.castShadow = true; scene.add(m);
  // the chip in the rim, where the lake runs out
  const sh = new THREE.Shape(pts), cg = new THREE.ShapeGeometry(sh), clay = new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: .9, side: THREE.DoubleSide }); for (const s of [1, -1]) { const e = new THREE.Mesh(cg, clay); e.rotation.y = phi + gap * s - PI / 2; scene.add(e) }
  PLAIN.push(mat, clay); return m;
}
const PLAIN = []; // materials without the brick shader, dimmed at night with the rest

function buildLand(scene) {
  layGround(); layWater(); plantVillage(); plantWoods(); moreTrees(); sugarIslands(); cloudSea(); K.make(scene); const disc = saucer(scene);
  { // deep water under the round plates
    const g = [], n = []; for (const [x, z] of waterCells) { g.push(x - .5, 0, z - .5, x - .5, 0, z + .5, x + .5, 0, z - .5, x + .5, 0, z - .5, x - .5, 0, z + .5, x + .5, 0, z + .5); for (let i = 0; i < 6; i++) n.push(0, 1, 0) } const m = new THREE.Mesh(shape(g, n), new THREE.MeshStandardMaterial({ color: '#0b4f96', roughness: .3 })); m.position.y = .5; m.receiveShadow = true; scene.add(m); PLAIN.push(m.material); buildLand.deep = m;
  }
  // silver spoon on the rim
  const spoon = new Toy, bowl = new THREE.LatheGeometry([[0, -1], [.5, -.88], [.82, -.58], [.97, -.2], [1, 0], [.93, 0], [.88, -.2], [.74, -.52], [.45, -.78], [0, -.88]].map(p => new THREE.Vector2(...p)), 36); spoon.put(bowl, 0, 0, 0, '#dfe6f0', { sx: 4.2, sy: 1.9, sz: 5.6 });
  const arm = new THREE.CatmullRomCurve3([[0, -.1, 5.3], [0, .9, 8], [0, 2.4, 12], [0, 3, 18], [0, 2.4, 25]].map(p => new THREE.Vector3(...p))), tube = new THREE.TubeGeometry(arm, 30, 1, 10); { const p = tube.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = .5 + ease(10, 24, z) * .9, c = arm.getPoint(clamp((z - 5.3) / 19.7)); p.setX(i, p.getX(i) * w); p.setY(i, c.y + (p.getY(i) - c.y) * .3) } tube.computeVertexNormals() } spoon.put(tube, 0, 0, 0, '#dfe6f0'); spoon.ball(1.5, 0, 2.3, 25, '#dfe6f0', { sy: .25, sz: 1.3 });
  const sp = spoon.mesh(COPPER); sp.position.set(33.5, 4.6, 33.5); sp.rotation.set(-.09, PI / 4, 0, 'YXZ'); scene.add(sp);
  // where people may walk
  for (let n = 0; n < SIDE * SIDE; n++) WALK[n] = FLOOR[n] >= 3 && FLOOR[n] < 30 && !BUSY[n] && (KIND[n] !== BED || FLOOR[n] > GROUND[n]) && !RIVERS.has(n) || (RIVERS.has(n) && FLOOR[n] > GROUND[n] + 1) ? 1 : 0;
  // lamp light and window light, painted once
  bakeLamps(); return { disc, spoon: sp };
}
const lampPix = new Uint8Array(SIDE * SIDE * 4); { const t = new THREE.DataTexture(lampPix, SIDE, SIDE); t.minFilter = t.magFilter = THREE.LinearFilter; U.uLamp.value = t }
function bakeLamps() {
  const L = lampPix; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const x = i - HALF + .5, z = j - HALF + .5; let a = 0, w = 0; for (const [u, v] of LIGHTS) a += max(0, 1 - hypot(x - u, z - v) / 6.4) ** 2; for (const [u, v] of PANES) w += max(0, 1 - hypot(x - u, z - v) / 3.4) ** 2; const n = (j * SIDE + i) * 4; a = min(1, a); L[n] = 255 * a; L[n + 1] = 255 * a * .7; L[n + 2] = 255 * a * .34; L[n + 3] = 255 * min(1, w) }
  U.uLamp.value.needsUpdate = true;
}
