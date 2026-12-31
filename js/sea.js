/* sea.js: the blue bowl, a third land. Its sea has real waves: rain makes it rise, wind drives the boats, snow turns it into ice you can walk on, and you can dive to the floor. */
const sea = lands.bowl, PORT = { x: 17, z: -2, r: 11 }, SUGAR = { x: -19, z: -20, r: 6.6 }, LEMON = { x: -16, z: 19, r: 7.2 }, BANK = { x: 3, z: -28, r: 6 }, WRECK = { x: 7, z: 23 }, SQ = { x: -3, z: 2 }, SEA_Y = .84;
Object.assign(sea, { step: 0, level: 0, rough: .16, lit: 0, under: 0, boats: [], got: [], fish: [], stuck: 1, bell: 0, road: 0, warm: 0, squid: 0, party: 0 });

/* ---------- waves: every stud of water has a height and a speed, and pulls its neighbours ---------- */
const WN = SIDE * SIDE, WH = new Float32Array(WN), WV = new Float32Array(WN), FROZE = new Float32Array(WN), FROTH = new Float32Array(WN), SHORE1 = new Float32Array(WN), WET = new Uint8Array(WN), wavePix = new Uint8Array(WN * 4); { const t = new THREE.DataTexture(wavePix, SIDE, SIDE); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uWave.value = t }
const swell = (x, z, t) => sin(x * .21 + z * .08 + t * 1.1) * .6 + sin(z * .26 - x * .11 + t * .9) * .45 + sin((x + z) * .47 + t * 1.9) * .18; // the shader does the same sum
const seaAt = (x, z) => { if (!inside(x, z)) return SEA_Y + sea.level; const n = cell(x, z); if (FROZE[n] > .5) return SEA_Y + sea.level + .08; return SEA_Y + sea.level + WH[n] + swell(x, z, U.uTime.value) * sea.rough * SHORE1[n] };
const push = (x, z, v, r = 1.5) => { for (let i = floor(x - r); i <= x + r; i++) for (let j = floor(z - r); j <= z + r; j++) if (inside(i, j)) { const n = cell(i, j), d = hypot(i + .5 - x, j + .5 - z); if (WET[n] && d < r) WV[n] += v * (1 - d / r) } };
function press(x, z, v, r) { // wind presses the middle down and heaps the water up round it
  const R = r * 1.5; for (let i = floor(x - R); i <= x + R; i++) for (let j = floor(z - R); j <= z + R; j++) if (inside(i, j)) { const n = cell(i, j), d = hypot(i + .5 - x, j + .5 - z); if (WET[n] && d < R) WV[n] += v * (d < r ? 1 - d / r : -.267) }
}
function stepWaves(dt) {
  const C = 62 * dt, keep = exp(-.42 * dt), S = SIDE; for (let n = S; n < WN - S; n++) if (WET[n]) { const h = WH[n], a = (WET[n - 1] ? WH[n - 1] : h) + (WET[n + 1] ? WH[n + 1] : h) + (WET[n - S] ? WH[n - S] : h) + (WET[n + S] ? WH[n + S] : h) - 4 * h; WV[n] = (WV[n] + a * C) * keep * (1 - FROZE[n] * .2) }
  let top = 0; for (let n = S; n < WN - S; n++) if (WET[n]) { let h = WH[n] + WV[n] * dt; h = h > 3.6 ? 3.6 : h < -3 ? -3 : h * (FROZE[n] > .5 ? .8 : 1 - dt * .12); WH[n] = h; if (h > top) top = h; const f = FROTH[n] = max(FROTH[n] * (1 - dt * 1.1), h > .8 ? min(1, (h - .8) * 1.3) : 0, WV[n] > 4 ? .5 : 0), o = n * 4; wavePix[o] = 128 + h * 32; wavePix[o + 1] = FROZE[n] * 255; wavePix[o + 2] = f * 255 } sea.peak = top; U.uWave.value.needsUpdate = true;
}

/* ---------- the ground: a deep bowl with islands ---------- */
function laySea() {
  const by = {}, D = (x, z, o, k) => hypot(x - o.x, z - o.z) + (noise(x * .35 + k, z * .35) - .5) * 1.8; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const x = i - HALF + .5, z = j - HALF + .5, n = j * SIDE + i, r = hypot(x, z); if (r > 41.6) continue; let y = -25 + cloudy(x * .07 + 5, z * .07 + 2) * 11 - 3; y = lerp(y, -9, ease(34, 41, r)); let k = BED; const up = (d, R, h, s) => { const e = d < R ? h : h - (d - R) * s; if (e > y) { y = e; if (d < R) k = SAND } };
    up(D(x, z, PORT, 1), PORT.r, 6, 5); up(D(x, z, SUGAR, 7), SUGAR.r, 6, 6); up(D(x, z, LEMON, 3), LEMON.r, 6, 6); { const d = hypot((x - BANK.x) * .62, z - BANK.z) + (noise(x * .3, z * .3) - .5); const e = d < BANK.r ? 1 - (d / BANK.r) ** 2 * 3 : -2 - (d - BANK.r) * 3; if (e > y) y = e } y = round(y); GROUND[n] = y; KIND[n] = y >= 3 ? SAND : BED;
    const c = y >= 3 ? ['#ecd9a6', '#e6cf94', '#f2e2b6'] : y > -3 ? ['#e6d19a', '#dfc78c', '#ead7a6'] : cloudy(x * .1, z * .1 + 9) > .56 ? ['#5f9e7a', '#6bab84', '#54906d'] : ['#d9c690', '#cfbb84', '#e0cf9c']; (by[y] ||= new Map).set((i - HALF) + ',' + (j - HALF), c[floor(cloudy(x * .16 + 3, z * .16) * 5.3) % 3]);
  } FLOOR.set(GROUND); const deep = y => (x, z, w, d) => { let lo = y - 1; const t = (i, j) => { const g = G(i, j); lo = min(lo, g < -90 ? -30 : g) }; for (let i = 0; i < w; i++) { t(x + i, z - 1); t(x + i, z + d) } for (let j = 0; j < d; j++) { t(x - 1, z + j); t(x + w, z + j) } return lo }; for (const y in by) K.layer(by[y], +y, 0, { k: 3, deep: deep(+y), t: -99, sizes: [[4, 4], [4, 2], [2, 4], [2, 2], [3, 2], [2, 3], [2, 1], [1, 2], [1, 1]] });
  for (let n = 0; n < WN; n++) { WET[n] = GROUND[n] > -90 && GROUND[n] < 3 ? 1 : 0 } for (let n = 0; n < WN; n++) if (WET[n]) { let d = 9; const x = n % SIDE, z = floor(n / SIDE); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const m = (z + j) * SIDE + x + i; if (m >= 0 && m < WN && !WET[m]) d = min(d, hypot(i, j)) } SHORE1[n] = ease(.5, 6.5, d); wavePix[n * 4 + 3] = SHORE1[n] * 255 }
}
const BOWLR = [[41.2, -9], [42.6, -5], [44.4, 0], [46.4, 3.6], [48.6, 5.4], [50.6, 6]], bowlRim = r => { if (r > 50.9) return -99; for (let i = 1; i < BOWLR.length; i++) if (r <= BOWLR[i][0]) return lerp(BOWLR[i - 1][1], BOWLR[i][1], (r - BOWLR[i - 1][0]) / (BOWLR[i][0] - BOWLR[i - 1][0])); return 6 };
function makeBowlBody() {
  const V = a => a.map(p => new THREE.Vector2(...p)), t = new Toy, seg = SMALL ? 80 : 128, ring = (a, c) => t.put(new THREE.LatheGeometry(V(a), seg), 0, 0, 0, c), at = (r, e = .06) => { const y = bowlRim(r); return [r - e, y + e] };
  ring([[0, -13.2], [38, -11.5], ...BOWLR, [51, 5.7], [50.7, 4.9]], '#eef4fd'); ring([[50.7, 4.9], [47.9, 1.8], [46.2, -3.6], [44.4, -10], [41.8, -14.8], [35, -19.2], [25, -22], [23.4, -25.4], [21.8, -25.4]], '#4f86d8'); { const R = y => (y > -3.6 ? 46.2 + (y + 3.6) * .315 : 44.4 + (y + 10) * .281) + .07; for (const [a, b] of [[1.2, .3], [-7.8, -8.5]]) ring([[R(a), a], [R(b), b]].reverse(), '#ffffff'); for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, y = -3.4 + (i & 1 ? 1.1 : -1.1), s = i & 1 ? .8 : 1.35; t.ball(1, cos(a) * (R(y) - .06), y, sin(a) * (R(y) - .06), '#ffffff', { sx: .2, sy: s, sz: s, ry: -a, rz: -.3, seg: 14 }) } } for (const [a, b, c] of [[49.2, 50.2, '#2353ad'], [47.6, 48.2, '#2353ad'], [45.2, 45.7, '#5b9be6']]) ring([at(a), at((a + b) / 2), at(b)], c); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, r = 46.7, y = bowlRim(r); t.ball(1, cos(a) * r, y + .1, sin(a) * r, '#2353ad', { sx: .5, sy: .16, sz: i & 1 ? .95 : .5, ry: -a, rz: .55, seg: 9 }) }
  const m = t.mesh(plastic('TOY', { roughness: .2, side: THREE.DoubleSide, envMapIntensity: .8 }), false); sea.g.add(m); sea.body = m;
}
// a model from a recipe, set down in the land. Its bricks block the way like any wall
function settleModel(txt, x, y, z, solid = true) {
  const M = new Model; M.wipe(); M.t = -99; for (const l of txt.trim().split('\n')) { const q = cleanPart(JSON.parse(l)); if (q) addPart(M, q) } M.bare = true; M.draw(true); M.g.position.set(x - PL / 2, y * PLATE, z - PL / 2); M.g.updateMatrixWorld(); sea.g.add(M.g); const D = []; if (solid) for (const p of M.P.values()) { if (p.door) D.push([x - PL / 2 + p.door[0], z - PL / 2 + p.door[1], p]); if (p.man || p.wet) continue; const low = p.flat && p.h < 2; M.each(p, (i, a, b, c) => { const u = x - PL / 2 + a, v = z - PL / 2 + c; if (!inside(u, v)) return; const n = cell(u, v), h = (y + b + 1) * PLATE; if (h > TOP[n]) { TOP[n] = h; TOPC[n] = DYES[HUE[p.c ?? 0]] || '#ffffff' } if (!low && p.y < 6) BUSY[n] = 1; else if (low) FLOOR[n] = max(FLOOR[n], y + b + 1) }) } return { M, D };
}
const HARBOUR = `{"p":"box","x":14,"z":26,"y":0,"w":4,"d":6,"h":0.33,"c":["brown","tan"],"pat":"cols","flat":1}
{"p":"box","x":0,"z":14,"y":0,"w":7,"d":4,"h":0.33,"c":["tan","brown"],"pat":"cols","flat":1}
{"p":"cyl","x":9.5,"z":10,"y":0,"r":3.2,"h":5,"c":["white","white","sky","white","white"]}
{"p":"roof","x":6.5,"z":7,"y":5,"w":6,"d":6,"kind":"cone","c":"blue","h":4}
{"p":"door","x":9,"z":13,"y":0,"c":"red"}
{"p":"room","x":17,"z":6,"y":0,"w":8,"d":7,"h":4,"c":["cream","cream","mint"]}
{"p":"roof","x":17,"z":6,"y":4,"w":8,"d":7,"c":"teal","c2":"cream","dir":"x"}
{"p":"door","x":20,"z":12,"y":0,"c":"blue"}
{"p":"win","x":23,"z":12,"y":1.33,"w":1,"h":1.67}
{"p":"win","x":18,"z":12,"y":1.33,"w":1,"h":1.67}
{"p":"room","x":19,"z":18,"y":0,"w":7,"d":6,"h":4,"c":["white","white","pink"]}
{"p":"roof","x":19,"z":18,"y":4,"w":7,"d":6,"c":"red","c2":"white","dir":"z"}
{"p":"door","x":18,"z":20,"y":0,"f":"left","c":"navy"}
{"p":"win","x":22,"z":23,"y":1.33,"w":2,"h":2}
{"p":"box","x":7,"z":20,"y":0,"w":2,"d":2,"h":1,"c":"brown"}
{"p":"box","x":9,"z":21,"y":0,"w":2,"d":2,"h":1.33,"c":"orange"}
{"p":"box","x":7,"z":20,"y":1,"w":2,"d":2,"h":1,"c":"yellow"}
{"p":"lamp","x":13,"z":25,"h":3}
{"p":"lamp","x":18,"z":25,"h":3}
{"p":"lamp","x":7,"z":13,"h":3}
{"p":"flag","x":15,"z":16,"h":8,"c":"blue"}
{"p":"tree","x":25,"z":15,"h":7,"kind":"palm"}
{"p":"tree","x":13,"z":7,"h":8,"kind":"palm"}
{"p":"flowers","x":11,"z":17,"w":6,"d":4,"n":6,"c":["hotpink","orange"]}`;
const CANDLE = `{"p":"box","x":11,"z":12,"y":0,"w":4,"d":4,"h":2,"c":"white"}
{"p":"box","x":17,"z":11,"y":0,"w":4,"d":4,"h":2.67,"c":"cream"}
{"p":"box","x":12,"z":18,"y":0,"w":3,"d":3,"h":1.67,"c":"cream"}
{"p":"box","x":18,"z":18,"y":0,"w":3,"d":3,"h":1.33,"c":"white"}
{"p":"cyl","x":16,"z":16,"y":0,"r":3.4,"r2":2.5,"h":15,"c":["white","white","white","red"]}
{"p":"door","x":15,"z":19,"y":0,"c":"blue"}
{"p":"win","x":15,"z":18,"y":7,"w":2,"h":2}
{"p":"cyl","x":16,"z":16,"y":15,"r":3.6,"h":0.67,"c":"gold"}
{"p":"cyl","x":16,"z":16,"y":15.67,"r":1.4,"h":3,"c":"cream"}`;
const CITRUS = `{"p":"cyl","x":16,"z":16,"y":0,"r":6.6,"h":0.33,"c":"yellow"}
{"p":"cyl","x":16,"z":16,"y":0,"r":5.6,"h":0.33,"c":"cream"}
{"p":"wall","x":16,"z":11,"x2":16,"z2":20,"y":0,"h":0.33,"c":"yellow"}
{"p":"wall","x":11,"z":16,"x2":20,"z2":16,"y":0,"h":0.33,"c":"yellow"}
{"p":"wall","x":12,"z":12,"x2":19,"z2":19,"y":0,"h":0.33,"c":"yellow"}
{"p":"wall","x":19,"z":12,"x2":12,"z2":19,"y":0,"h":0.33,"c":"yellow"}
{"p":"tree","x":13,"z":13,"y":0.33,"h":8,"kind":"round"}
{"p":"light","x":11,"z":14,"y":3.6,"c":"yellow","r":0.45}
{"p":"light","x":15,"z":14,"y":4,"c":"yellow","r":0.45}
{"p":"light","x":13,"z":16,"y":3.4,"c":"yellow","r":0.45}
{"p":"cyl","x":19.5,"z":18.5,"y":0.33,"r":0.5,"h":4,"c":"white"}
{"p":"cone","x":19.5,"z":18.5,"y":4.33,"r":3,"h":1.6,"c":"hotpink"}
{"p":"box","x":18,"z":20,"y":0.33,"w":3,"d":1,"h":0.67,"c":"sky"}`;
const SUNK = `{"p":"ball","x":16,"z":16,"y":3.4,"rx":6,"ry":4.8,"rz":6,"c":"teal"}
{"p":"cut","x":15,"z":17,"y":3,"w":9,"d":8,"h":6}
{"p":"cyl","x":16,"z":16,"y":0,"r":3.4,"h":0.67,"c":"cream"}
{"p":"line","x":10,"z":15,"y":2.6,"x2":4.6,"z2":13,"y2":6.4,"r":1.1,"r2":0.8,"c":"teal"}
{"p":"line","x":21,"z":12,"y":5.6,"x2":25,"z2":10,"y2":5,"r":0.6,"c":"teal"}
{"p":"line","x":25,"z":10,"y":5,"x2":24,"z2":11,"y2":1.6,"r":0.6,"c":"teal"}
{"p":"cyl","x":25,"z":23,"y":0,"r":2.6,"h":0.67,"c":"teal"}
{"p":"ball","x":25,"z":23,"y":1.1,"r":0.8,"c":"gold"}
{"p":"box","x":13,"z":20,"y":0,"w":3,"d":2,"h":1.33,"c":"brown"}
{"p":"box","x":13,"z":20,"y":1.33,"w":3,"d":2,"h":0.33,"c":"gold"}`;

/* ---------- life under water ---------- */
function plantReef() {
  const r = seeded(77), C = ['#ff6f91', '#ff9f43', '#b78cff', '#ffd23f', '#4fd0c0']; for (let i = 0; i < 340; i++) {
    const a = i * 2.39996, d = 5 + sqrt(i / 340) * 33, x = floor(cos(a) * d) + .5, z = floor(sin(a) * d) + .5; if (!inside(x, z)) continue; const n = cell(x, z), g = GROUND[n]; if (g > -7 || BUSY[n] || hypot(x - WRECK.x, z - WRECK.z) < 9) continue; const y = g * PLATE, q = r(), c = C[floor(cloudy(x * .13, z * .13) * 9.9) % 5];
    if (q < .42) { const h = min(3 + r() * 5, -y - 1.2), m = 4; for (let j = 0; j < m; j++) K.add('box', x, y + j * h / m, z, .34, h / m + .03, .16, j & 1 ? '#5fae4e' : '#4c9a45', { t: -99, sway: .5 + j * .55, k: 5, ry: a, thin: 1 }) } else if (q < .62) { for (let j = 0; j < 5; j++) { const b = j * 1.9, e = j ? .72 : 0; K.add('cyl', x + cos(b) * e, y, z + sin(b) * e, .62, 1 + r() * 2.2, .62, c, { t: -99, k: 3, thin: 1 }) } } else if (q < .84) { const s = 1.5 + r() * 2.1; K.add('bloom', x, y, z, s, s * .9, s, c, { t: -99, sway: .5, k: 5 }) } else { K.add('box', x, y, z, 1.8, .9, 1.5, '#8d97a3', { t: -99, k: 3, thin: 1 }); K.add('box', x + .2, y + .9, z, 1.1, .6, 1, '#a7b0ba', { t: -99, k: 3, thin: 1 }) }
  }
}
const PEARLS = [[-3, -13], [27, 14], [-30, 1], [6, 31], [-6, 12], [33, -13], [-29, 13], [20, -24], [-6, -34], [-1, 33]];
function makeFish() {
  const lit = plastic('SOLO', { vertexColors: true, roughness: .3 }), f = new Toy().box(.36, .62, 1.1, 0, -.3, 0, '#ffffff', { b: .16 }).box(.1, .62, .42, 0, -.31, -.72, '#ffffff', { b: .04 }).ball(.09, .19, .06, .34, '#1d2233', { seg: 6 }).ball(.09, -.19, .06, .34, '#1d2233', { seg: 6 }).box(.4, .5, .16, 0, -.25, .1, '#ffe39a', { b: .05 }); sea.shoal = new Crowd(sea.g, f.geo(), 66, lit, false); const C = ['#ff8f2b', '#ffd23f', '#ff6f91', '#58c7f0', '#b78cff', '#ffffff'];
  for (let i = 0; i < 66; i++) { const s = floor(i / 11); sea.fish.push({ s, x: 0, y: -4, z: 0, a: 0, o: i * 2.4, r: 1 + (i % 11) * .28 }); sea.shoal.paint(i, C[s]) }
  sea.shells = new Crowd(sea.g, new Toy().ball(.85, 0, .12, 0, '#f6c7d6', { sy: .34, seg: 10 }).ball(.85, 0, .75, -.62, '#ffe1ea', { sy: .9, sz: .24, rx: -.5, seg: 10 }).geo(), 10, lit); sea.pearls = new Crowd(sea.g, new Toy().ball(.36, 0, .5, 0, '#ffffff', { seg: 12, glow: .35 }).geo(), 10, lit); PEARLS.forEach(([x, z], i) => { const y = GROUND[cell(x, z)] * PLATE + .1; PEARLS[i][2] = y; sea.shells.put(i, x, y, z, 1, atan2(-x, -z)); sea.pearls.put(i, x, y, z) }); for (const c of [sea.shoal, sea.shells, sea.pearls]) c.m.userData.fine = 1;
}
function stepFish(dt) {
  const t = U.uTime.value, h = hero, scare = h.on && h.dive ? h : null; sea.fish.forEach((f, i) => { const s = f.s, u = t * (.16 + s * .018) + s * 1.05, R = 15 + s * 3.4, cx = cos(u + s) * R + sin(u * .63 + s * 2) * 6, cz = sin(u * 1.13 + s * 1.7) * R * .9, b = f.o + t * 1.3; let x = cx + cos(b) * f.r, z = cz + sin(b * .9) * f.r, y = -4.4 - s % 3 * .9 + sin(b * .7) * .8; const g = inside(x, z) ? GROUND[cell(x, z)] * PLATE + 1 : 0; y = max(y, g); if (y > -1) y = -9; if (scare) { const dx = f.x - scare.x, dz = f.z - scare.z, d = hypot(dx, dz, f.y - scare.y - 1); if (d < 4) { f.fx = (f.fx || 0) + dx / (d + .1) * dt * 26; f.fz = (f.fz || 0) + dz / (d + .1) * dt * 26 } } f.fx = damp(f.fx || 0, 0, 1.2, dt); f.fz = damp(f.fz || 0, 0, 1.2, dt); x += f.fx; z += f.fz; const vx = x - f.x, vz = z - f.z; f.x = damp(f.x, x, 5, dt); f.z = damp(f.z, z, 5, dt); f.y = damp(f.y, y, 3, dt); if (hypot(vx, vz) > .02) f.a += turnTo(f.a, atan2(vx, vz)) * min(1, dt * 6); y > -8.9 && camPos.y < 26 ? sea.shoal.put(i, f.x, f.y, f.z, .8 + s % 2 * .3, f.a + sin(t * 9 + i) * .16) : sea.shoal.hide(i) });
  if (h.on && h.dive) PEARLS.forEach(([x, z, y], i) => { if (sea.got[i] || hypot(x - h.x, z - h.z) > 1.7 || abs(y - h.y) > 2) return; sea.got[i] = 1; sea.pearls.hide(i); const n = sea.got.filter(Boolean).length; earn(6); sfx.star(); bubbles(x, y + .6, z, 14); if (n === 10) { toast('pearl', 'All ten pearls', 'The sea has no more secrets for you.'); find('pearl') } else toast('pearl', 'A pearl!', `${n} of 10. You get 6 bricks for it.`); dirty() });
}
function bubbles(x, y, z, n) { for (let i = 0; i < n; i++) spray.bubble.add({ x: x + (any() - .5) * .8, y: y + any() * .5, z: z + (any() - .5) * .8, vy: 2 + any() * 1.6, life: 5, s: .5 + any() * .8, a: any() * 6 }) }

/* ---------- walnut boats ---------- */
class Boat {
  constructor(i, x, z) {
    const c = ['#e2334a', '#ffd23f', '#3f9df0'][i], t = new Toy; t.put(new THREE.LatheGeometry([[0, -1], [.42, -.92], [.76, -.66], [.95, -.3], [1, 0], [.9, 0], [.84, -.28], [.66, -.6], [.36, -.8], [0, -.86]].map(p => new THREE.Vector2(...p)), 22), 0, .1, 0, '#a86f3e', { sx: 1.5, sy: 1.2, sz: 2.5 }).put(new THREE.TorusGeometry(1, .13, 8, 26), 0, .1, 0, '#c98f54', { rx: PI / 2, sx: 1.5, sy: 2.5, sz: 1 }).box(2.2, .16, .7, 0, -.24, .5, '#d9b684', { b: .05 }).box(2, .16, .6, 0, -.24, -1, '#d9b684', { b: .05 }).cyl(.08, .1, 4.4, 0, -.2, -.25, '#8a5a35', { seg: 8 }); const s = new Toy; for (let j = 0; j < 4; j++) s.box(2.3 - j * .46, .8, .12, .1, j * .84, 0, j & 1 ? '#fffaf0' : c, { b: .05 }); s.cyl(.06, .06, .8, 0, 3.4, 0, '#8a5a35', { seg: 6 }).ball(.14, 0, 4.2, 0, '#ffd35c', { seg: 8 });
    this.g = new THREE.Group; this.g.rotation.order = 'YXZ'; this.g.add(t.mesh()); this.sail = s.mesh(); this.sail.position.set(0, .5, -.25); this.g.add(this.sail); sea.g.add(this.g); Object.assign(this, { i, boat: 1, seat: .05, x, z, y: 1, yaw: i * 2, vx: 0, vz: 0, puff: 0, home: [x, z], tip: 0, roll: 0 });
  }
  blocked(x, z) { for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const u = x + a, v = z + b; if (!inside(u, v) || !WET[cell(u, v)] || GROUND[cell(u, v)] > -1 || FROZE[cell(u, v)] > .5) return true } return false }
  step(dt) {
    const held = sea.squid > .3 && this.i === 0, w = now.on && now.parts.includes('wind') ? now.r + 3 : 0, dx = this.x - now.x, dz = this.z - now.z, d = hypot(dx, dz); if (w && d < w) { const kx = hero.on ? sin(hero.yaw) * 9 : ket.vx, kz = hero.on ? cos(hero.yaw) * 9 : ket.vz, sp = hypot(kx, kz), f = 15 * (1 + store.up.strong * .2); this.vx += ((sp > 2 ? kx / sp : dx / (d + .2)) * .75 + dx / (d + .2) * .45) * f * dt; this.vz += ((sp > 2 ? kz / sp : dz / (d + .2)) * .75 + dz / (d + .2) * .45) * f * dt; this.puff = 1 } else this.puff = damp(this.puff, .15, 1.2, dt);
    const s = hypot(this.vx, this.vz), top = this.who ? 15 + 6 * race.push : 10; if (s > top) { this.vx *= top / s; this.vz *= top / s } const drag = exp(-(this.who ? .5 : .55) * dt); this.vx *= drag; this.vz *= drag; if (held) { const T = U.uTime.value; this.x = damp(this.x, SQ.x, 1.4, dt); this.z = damp(this.z, SQ.z, 1.4, dt); this.vx = this.vz = 0; this.y = damp(this.y, 6.5 + sin(T * 1.7) * 1.2, 1.6, dt); this.tip = sin(T * 2.1) * .3; this.roll = cos(T * 1.6) * .4 } else {
      let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; if (this.who && this.blocked(nx, nz)) { // you sail: slide along the beach
        const n = this.near(), u0 = n ? this.x - n.x : -this.x, v0 = n ? this.z - n.z : -this.z, q = hypot(u0, v0) || 1, u = u0 / q, v = v0 / q, into = min(0, this.vx * u + this.vz * v); this.vx += u * (dt * 12 - into * 1.1); this.vz += v * (dt * 12 - into * 1.1); nx = this.x + this.vx * dt; nz = this.z + this.vz * dt; if (this.blocked(nx, nz) && !this.blocked(this.x + u * dt * 4, this.z + v * dt * 4)) { nx = this.x + u * dt * 4; nz = this.z + v * dt * 4 } }
      if (!this.blocked(nx, nz)) { this.x = nx; this.z = nz } else if (!this.blocked(nx, this.z)) { this.x = nx; this.vz *= -.5 } else if (!this.blocked(this.x, nz)) { this.z = nz; this.vx *= -.5 } else { this.vx *= -.5; this.vz *= -.5; if (this.blocked(this.x, this.z)) { const r = hypot(this.x, this.z), k = r > 30 ? -1 : 1, n = this.near(); this.x += (n ? (this.x - n.x) / (hypot(this.x - n.x, this.z - n.z) + .1) : this.x / (r + .1) * k) * dt * 5; this.z += (n ? (this.z - n.z) / (hypot(this.x - n.x, this.z - n.z) + .1) : this.z / (r + .1) * k) * dt * 5 } }
      for (const b of sea.boats) if (b !== this) { const u = this.x - b.x, v = this.z - b.z, e = hypot(u, v); if (e < 3.6 && e > .01) { this.vx += u / e * dt * 14; this.vz += v / e * dt * 14 } }
      const c = cos(this.yaw), n = sin(this.yaw), y0 = seaAt(this.x + n * 1.8, this.z + c * 1.8), y1 = seaAt(this.x - n * 1.8, this.z - c * 1.8), y2 = seaAt(this.x + c * 1.1, this.z - n * 1.1), y3 = seaAt(this.x - c * 1.1, this.z + n * 1.1); this.y = damp(this.y, (y0 + y1 + y2 + y3) / 4 + .62, 8, dt); this.tip = damp(this.tip, clamp((y1 - y0) / 3.6, -.6, .6), 6, dt); this.roll = damp(this.roll, clamp((y2 - y3) / 2.2, -.6, .6) + sin(U.uTime.value * 1.3 + this.i) * .04, 6, dt); if (s > .8) { if (!this.who) this.yaw += turnTo(this.yaw, atan2(this.vx, this.vz)) * min(1, dt * 2.2); push(this.x - n * 1.9, this.z - c * 1.9, -s * dt * 1.5, 1.7); if (s > 4 && any() < dt * s * 1.4) FROTH[inside(this.x - n * 2, this.z - c * 2) ? cell(this.x - n * 2, this.z - c * 2) : 0] = .7 } }
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(this.tip, this.yaw, this.roll); this.sail.rotation.y = damp(this.sail.rotation.y, .35 + sin(U.uTime.value * 2 + this.i) * .08 - this.puff * .3, 4, dt); this.sail.scale.set(1, 1, 1 + this.puff * 2);
  }
  near() { return [PORT, SUGAR, LEMON, BANK].find(o => hypot(this.x - o.x, this.z - o.z) < o.r + 6) }
  drive(h, dt, wx, wz, l) { // you hold the sail: it catches the wind the way you look
    const go = l > .1 ? (move.fast || race.on ? 12 : 8.5) : 0; if (go) this.yaw += turnTo(this.yaw, atan2(wx, wz)) * min(1, dt * 1.9); const c = sin(this.yaw), d = cos(this.yaw), along = this.vx * c + this.vz * d; if (go) { this.vx += c * go * dt * 1.1; this.vz += d * go * dt * 1.1 } const f = min(1, dt * 1.6), sx = this.vx - c * along, sz = this.vz - d * along; this.vx -= sx * f; this.vz -= sz * f; h.x = this.x - c * .75; h.z = this.z - d * .75; h.y = this.y; h.vx = this.vx; h.vz = this.vz; h.land = 1; h.swim = h.dive = 0; h.want = h.yaw = this.yaw; if (play.jump) { play.jump = 0; this.off(1) } if (sea.rough > .85 && hypot(this.vx, this.vz) > 6) find('wave');
  }
  off(leap) { const h = hero; h.mount = null; this.who = 0; h.y = this.y + .8; h.land = 0; h.vy = leap ? 10 : 6; let b = null, e = 99; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = this.x + cos(a) * 3.4, z = this.z + sin(a) * 3.4; if (inside(x, z) && WALK[cell(x, z)]) { const d = abs(turnTo(this.yaw, atan2(x - this.x, z - this.z))); if (d < e) { e = d; b = [x, z] } } } if (b) { h.vx = (b[0] - h.x) * 1.5; h.vz = (b[1] - h.z) * 1.5 } sfx.jump() }
}

/* ---------- the whale: an aubergine with a big heart ---------- */
const whale = { x: BANK.x, z: BANK.z, y: 1, yaw: 1.3, vx: 0, vz: 0, vy: 0, tip: 0, a: 0, t: 0, dive: 0, leap: 6, ride: 0, k: 1 };
function makeWhale() {
  const w = whale, p = '#5b3a8c', d = '#47296f', g = '#5fae4e', t = new Toy; t.ball(1, 0, 0, .6, p, { sx: 2.5, sy: 2.05, sz: 4.7, seg: 20 }).ball(1, 0, -.42, 1, '#e9dcf5', { sx: 2.2, sy: 1.75, sz: 4.1, seg: 18 }).ball(1, 0, .1, -3.6, d, { sx: 1.35, sy: 1.1, sz: 2.6, seg: 14 }); for (const s of [-1, 1]) t.ball(.34, s * 2.13, .42, 3.05, '#ffffff', { seg: 12 }).ball(.2, s * 2.33, .45, 3.22, '#1d2233', { seg: 10 }).ball(.3, s * 1.95, -.35, 3.75, '#ff9fc4', { sy: .55, seg: 9 }); for (let i = 0; i < 5; i++) t.box(.09, .5, 1.6, -1 + i * .5, -1.75, 3, '#c9b4e2', { b: .03 }); t.cyl(.3, .42, .3, 0, 1.96, 1.4, d, { seg: 12 });
  w.g = new THREE.Group; w.g.rotation.order = 'YXZ'; w.g.add(t.mesh()); const q = new Toy; q.box(.7, .5, 1.6, 0, 0, -.7, g, { mid: 1, b: .2 }); for (const s of [-1, 1]) q.box(2.1, .3, 1.15, s * 1.15, 0, -1.7, g, { mid: 1, ry: s * .5, b: .13 }).box(1.2, .26, .7, s * 2.2, 0, -2.25, '#7bc866', { mid: 1, ry: s * .75, b: .1 }); w.tail = q.mesh(); w.tail.position.set(0, .1, -5.6); w.g.add(w.tail); w.fins = [-1, 1].map(s => { const f = new Toy().box(2.4, .26, 1.2, s * 1.2, 0, 0, d, { mid: 1, ry: s * .35, b: .11 }).mesh(); f.position.set(s * 2, -.75, 1.6); w.g.add(f); return f }); sea.g.add(w.g);
}
const DEEPAT = (x, z) => inside(x, z) && WET[cell(x, z)] ? -GROUND[cell(x, z)] * PLATE : -1;
function stepWhale(dt) {
  const w = whale, T = U.uTime.value; w.t += dt; if (sea.stuck) { // on the sandbank, too heavy to move
    const f = clamp((sea.level - .15) / .85); sea.free = max(sea.free || 0, f); w.x = BANK.x; w.z = BANK.z; w.yaw = 1.3 + sin(T * 1.4) * .05 * (1 + f * 2); w.y = damp(w.y, 1.9 + f * .5, 2, dt); w.tip = sin(T * 1.8) * .05; w.tail.rotation.x = sin(T * 2.4) * .3 - .15; w.fins.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * (.15 + abs(sin(T * 3 + i)) * .3) }); if (any() < dt * .5) blowHole(1); if (f >= 1) { sea.stuck = 0; w.leap = 2.4; w.aim = [18, -31]; for (let i = 0; i < 3; i++) push(w.x + i * 2 - 2, w.z, 9, 4); sfx.splash(); blowHole(16) }
  } else {
    const deep = -DEEPAT(w.x, w.z); if (w.ride) steer(dt); else { // swims where the water is deep, comes up for air, and jumps when it is happy
      if (!w.aim || hypot(w.aim[0] - w.x, w.aim[1] - w.z) < 5 || w.t > 16) { w.t = 0; for (let i = 0; i < 40; i++) { const a = any() * TAU, r = 10 + any() * 24, x = cos(a) * r, z = sin(a) * r; if (clearSea(w.x, w.z, x, z)) { w.aim = [x, z]; break } } } if (sea.call > 0) { sea.call -= dt; const m = player(); if (DEEPAT(m.x, m.z) > 3) w.aim = [m.x, m.z] } const a = w.aim || [0, 0], sp = sea.call > 0 ? 11 : 5.2; let want = atan2(a[0] - w.x, a[1] - w.z); for (const e of [6, 9]) for (const s of [0, .5, -.5]) if (DEEPAT(w.x + sin(w.yaw + s) * e, w.z + cos(w.yaw + s) * e) < 3) want = w.yaw + (s > 0 ? -1.4 : s < 0 ? 1.4 : 1.8); w.yaw += clamp(turnTo(w.yaw, want), -1, 1) * dt * 1.3; w.vx = damp(w.vx, sin(w.yaw) * sp, 1.6, dt); w.vz = damp(w.vz, cos(w.yaw) * sp, 1.6, dt); w.x += w.vx * dt; w.z += w.vz * dt; const bank = DEEPAT(w.x, w.z); if (bank < 2.6) { const n = [PORT, SUGAR, LEMON, BANK].reduce((b, o) => hypot(w.x - o.x, w.z - o.z) < hypot(w.x - b.x, w.z - b.z) ? o : b), r = hypot(w.x, w.z), q = r > 35 ? [-w.x / r, -w.z / r] : [(w.x - n.x) / hypot(w.x - n.x, w.z - n.z), (w.z - n.z) / hypot(w.x - n.x, w.z - n.z)]; w.x += q[0] * dt * 9; w.z += q[1] * dt * 9 } w.leap -= dt * (now.on && now.parts.includes('rain') ? 2.4 : 1) }
    const top = seaAt(w.x, w.z), air = w.y > top + .5; if (!air) { const rest = w.ride ? w.deep ? -5.4 : -.55 : sin(w.t * .42) > -.2 ? -.7 : -3.6, was = w.y; w.y = damp(w.y, max(top + rest, -DEEPAT(w.x, w.z) + 2.2), w.vy > 0 ? 0 : 2.4, dt); w.y += w.vy * dt; w.vy = max(0, w.vy - 16 * dt); if (w.leap < 0 && !w.ride && DEEPAT(w.x, w.z) > 5) { w.leap = 8 + any() * 13; w.vy = 13.5; w.y = top + .55; splash(w.x, w.z, 1) } if (was < top - 1.2 && w.y > top - 1.1) blowHole(9) } else { w.vy -= 15 * dt; w.y += w.vy * dt; if (w.y < top + .5) { splash(w.x, w.z, 1.5); w.vy = 0; w.y = top + .2 } }
    w.tip = damp(w.tip, air ? clamp(-w.vy * .055, -.8, .8) : 0, 4, dt); const v = hypot(w.vx, w.vz); w.beat = (w.beat || 0) + dt * (2 + v * .5); w.tail.rotation.x = sin(w.beat) * .42; w.fins.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * (.1 + sin(w.beat * .5) * .3) }); if (!air && w.y > top - 2) push(w.x - sin(w.yaw) * 3.4, w.z - cos(w.yaw) * 3.4, -v * dt * 1.6, 2.6)
  } w.g.position.set(w.x, w.y, w.z); w.g.rotation.set(w.tip, w.yaw, sin(T * .8) * .05); w.g.visible = !(hypot(camPos.x - w.x, camPos.y - w.y, camPos.z - w.z) < 4.6) || !!w.ride;
}
const clearSea = (x, z, u, v) => { const n = ceil(hypot(u - x, v - z) / 2); for (let i = 0; i <= n; i++) if (DEEPAT(lerp(x, u, i / n), lerp(z, v, i / n)) < 3) return false; return true };
function blowHole(n) { const w = whale, x = w.x + sin(w.yaw) * 1.4, z = w.z + cos(w.yaw) * 1.4; if (hypot(camPos.x - x, camPos.z - z) < 90) for (let i = 0; i < n * 2; i++) { const a = any() * TAU, v = .6 + any() * 1.6; spray.spark.add({ x, y: w.y + 2.2, z, vx: cos(a) * v, vz: sin(a) * v, vy: 7 + any() * 4, life: .9, rx: 0, s: 1.1, c: FOAM }) } if (n > 6) sfx.splash() }
function splash(x, z, k) { push(x, z, -13 * k, 3.4); for (let i = 0; i < 26 * k; i++) { const a = any() * TAU, v = 3 + any() * 5; spray.rain.add({ x: x + cos(a) * 1.6, y: seaAt(x, z) + .3, z: z + sin(a) * 1.6, vx: cos(a) * v, vz: sin(a) * v, vy: 5 + any() * 8 * k, g: -30, life: .8, s: 1 }) } for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (inside(x + i, z + j) && hypot(i, j) < 3.4) FROTH[cell(x + i, z + j)] = 1; if (hypot(camPos.x - x, camPos.z - z) < 70) sfx.splash() }
function steer(dt) { // you sit on its back
  const w = whale, h = hero, c = cos(cam.yaw), s = sin(cam.yaw), me = photo.on ? IDLE : move, l = min(1, hypot(me.x, me.y)), wx = c * me.x - s * me.y, wz = -s * me.x - c * me.y, sp = l > .1 ? (race.on ? 19 * (1 + .25 * race.push) : move.fast ? 19 : 13) * l : 0; if (sp) w.yaw += clamp(turnTo(w.yaw, atan2(wx, wz)), -1, 1) * dt * 2.1; w.vx = damp(w.vx, sin(w.yaw) * sp, 2.4, dt); w.vz = damp(w.vz, cos(w.yaw) * sp, 2.4, dt); const nx = w.x + w.vx * dt, nz = w.z + w.vz * dt, okay = (x, z) => DEEPAT(x + sin(w.yaw) * 3, z + cos(w.yaw) * 3) > 1.6; if (okay(nx, nz)) { w.x = nx; w.z = nz } else if (okay(nx, w.z)) { w.x = nx; w.vz = 0 } else if (okay(w.x, nz)) { w.z = nz; w.vx = 0 } else { w.vx = w.vz = 0; const free = a => DEEPAT(w.x + sin(w.yaw + a) * 5, w.z + cos(w.yaw + a) * 5) > 2.4, side = [.7, -.7, 1.4, -1.4, 2.4, -2.4].find(free) ?? 3; w.yaw += sign(side) * dt * 3.2; if (abs(side) < 1) { w.x += sin(w.yaw + side) * dt * 4; w.z += cos(w.yaw + side) * dt * 4 } } w.deep = !!(keys.KeyF || stick.up < 0) && DEEPAT(w.x, w.z) > 6; const top = seaAt(w.x, w.z); if (play.jump) { play.jump = 0; if (w.y < top + .5 && w.y > top - 3.4) { w.vy = 16.5; w.y = top + .55; splash(w.x, w.z, 1.2) } }
  h.x = w.x; h.z = w.z; h.y = w.y + 1.7; h.vx = w.vx; h.vz = w.vz; h.want = h.yaw = w.yaw; h.land = 1; h.swim = 0; h.dive = w.y < top - 2.6 ? 1 : 0; find('whaleride');
}
const whaleSeat = { whale: 1, seat: 0, drive() { }, off() { const h = hero, w = whale; w.ride = 0; h.mount = null; h.y = w.y + 2.6; h.vy = 9; h.land = 0; h.vx = w.vx + cos(w.yaw) * 4; h.vz = w.vz - sin(w.yaw) * 4; sfx.jump() } };
function callWhale() { if (sea.step < 6) { note(sea.stuck ? 'Something big and purple lies on the sandbank' : 'The whale is still a little shy'); return } if (whale.ride) { whaleSeat.off(); return } sea.call = 14; sfx.whale(); note(hero.on ? 'Here comes the whale. Get close and tap Ride' : 'Here comes the whale. Hop out next to it to ride') }

/* ---------- the noodle squid ---------- */
const squid = { k: 0, happy: 0, hurt: 0 };
function makeSquid() { const s = new Toy().box(1, 1, 1, 0, -.5, 0, '#ffffff', { b: .3 }); squid.c = new Crowd(sea.g, s.geo(), 72, plastic('SOLO', { vertexColors: true, roughness: .35 })); const e = new Toy; for (const x of [-1, 1]) e.ball(1.15, x * 1.35, 0, 0, '#fff4d8', { seg: 14 }).ball(.72, x * 1.35, .12, .62, '#ffffff', { seg: 12 }).ball(.4, x * 1.3, .14, 1.12, '#1d2233', { seg: 10 }); squid.eyes = e.mesh(); sea.g.add(squid.eyes) }
function stepSquid(dt) {
  const Q = squid, T = U.uTime.value, on = sea.squid; Q.k = damp(Q.k, on ? 1 : sea.step > 5 ? .42 : 0, on ? .9 : .6, dt); const h = sea.warm; Q.eyes.visible = Q.k > .06; const m = player(), fx = atan2(m.x - SQ.x, m.z - SQ.z), y0 = seaAt(SQ.x, SQ.z); Q.eyes.position.set(SQ.x + sin(fx) * 2.2, y0 - 3 + Q.k * 3.6 + sin(T * 1.4) * .25, SQ.z + cos(fx) * 2.2); Q.eyes.rotation.set(0, Q.eyes.rotation.y + turnTo(Q.eyes.rotation.y, fx) * min(1, dt * 2), sin(T * .9) * .08); let n = 0; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, L = 12, wild = on ? 1 - h * .7 : .35; let x = SQ.x + cos(a) * 4.6, z = SQ.z + sin(a) * 4.6, y = y0 - 9.4 + Q.k * 9, lean = 0; for (let j = 0; j < L; j++) { lean = sin(T * (1.2 + wild) + i * 1.3 + j * .42) * .36 * wild + (on ? -.05 * j : .05 * j - .1) * (1 - h * .5); const s = lerp(1.25, .5, j / L); if (Q.k > .04 && y > y0 - 6) { Q.c.put(n, x, y, z, s, -a, 0, lean); Q.c.paint(n, tmpC.set(j > L - 3 ? '#ff9fc4' : j & 1 ? '#ffe9b8' : '#fff4d8').lerp(PINKY, sea.step > 5 ? .35 : h * .6)) } else Q.c.hide(n); n++; x -= cos(a) * sin(lean) * -s * .95; z -= sin(a) * sin(lean) * -s * .95; y += cos(lean) * s * .95 } }
  if (on && any() < dt * 7) { const a = any() * TAU; push(SQ.x + cos(a) * 4.6, SQ.z + sin(a) * 4.6, 5 * (any() - .5), 1.8) }
}
const tmpC = new THREE.Color, PINKY = new THREE.Color('#ff9fc4');
