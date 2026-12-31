/* fest.js: festivals. On the real days the valley dresses up: a raft with a big model on the lake, lights from roof to roof, small things on the ground and something in the sky. You can also put each one up whenever you like */
Object.assign(ICON, {
  gift: [['#e2334a', 'M3 10h18v11.500H3z'], ['#ffd23f', 'M10.200 7h3.600v14.500h-3.600z'], ['#ff5d73', 'M2 6.500h20V11H2z'], ['#ffd23f', 'M10.200 6.500h3.600V11h-3.600zM12 6.500C7 7 5.500 2.500 8 2s4 2.500 4 4.500c0-2 1.500-5 4-4.500s1 5-4 4.500z']], diya: [['#ff8f2b', 'M12 2c3 3.500 3.500 6 0 9-3.500-3-3-5.500 0-9z'], ['#ffe39a', 'M12 6c1.300 1.800 1.300 3 0 4.500-1.300-1.500-1.300-2.700 0-4.500z'], ['#b5532a', 'M2 12h20c-1 5-4.500 8-10 8S3 17 2 12z'], ['#ffd23f', dot(7.5, 15.5, 1.1) + dot(12, 16.8, 1.1) + dot(16.5, 15.5, 1.1)]],
  pumpkin: [['#5f9e3e', 'M11 2h3l-.500 5h-2z'], ['#f07f1f', 'M12 6c6 0 10 3.500 10 8s-4 8-10 8S2 18.500 2 14s4-8 10-8z'], ['#c9601a', 'M9 6.500c-3 4-3 11 0 15M15 6.500c3 4 3 11 0 15', 1.2], ['#ffe39a', 'M6.500 13l2-3 2 3zM13.500 13l2-3 2 3zM7 16h10l-2 2.500-1.500-1.300-1.500 1.300-1.500-1.300L9 18.500z']], crescent: [['#ffc93c', 'M15 2.500A10 10 0 1 0 21.500 16 8 8 0 0 1 15 2.500z'], ['#ffe39a', 'M18 5l1 2.300 2.500.200-1.900 1.600.600 2.400-2.200-1.300-2.100 1.300.500-2.400-1.900-1.600 2.500-.200z']],
  bauble: [['#ffc93c', 'M10 2h4v4h-4z'], ['#e2334a', dot(12, 14, 8)], ['#fff', 'M4.500 12.500c5 2 10 2 15 0v3c-5 2-10 2-15 0z'], ['#ffb3bb', dot(9, 9.5, 1.5)]], rockets: [['#ffd23f', 'M12 2v5M12 11v5M5 9h5M14 9h5M7 4l3.500 3.500M17 4l-3.500 3.500M7 14l3.500-3.500M17 14l-3.500-3.500', 2], ['#e2334a', dot(12, 9, 1.8)], ['#8a5a35', 'M12 16v6', 1.6]],
});
const RAFT = { x: -26, z: 16, r: 7.6 }, DECK = r => `{"p":"cyl","x":16,"z":16,"y":0,"r":${r},"h":0.66,"c":["brown","tan"],"pat":"rows"}`, LUNE = 29.530588853 * 864e5, NEWMOON = Date.UTC(2000, 0, 6, 18, 14);
const moonDay = (y, m, d, half, h) => { const q = new Date(NEWMOON + (round((Date.UTC(y, m, d) - NEWMOON) / LUNE - half) + half) * LUNE + h * 36e5); return [new Date(q.getUTCFullYear(), q.getUTCMonth(), q.getUTCDate())] };
const calDay = (cal, mon, day, y) => { try { const f = new Intl.DateTimeFormat('en-u-ca-' + cal, { month: 'numeric', day: 'numeric' }), out = []; for (let d = new Date(y, 0, 1, 12); d.getFullYear() === y; d.setDate(d.getDate() + 1)) { const p = f.formatToParts(d), g = t => p.find(e => e.type === t)?.value; if (g('day') === String(day) && g('month') === String(mon)) out.push(new Date(y, d.getMonth(), d.getDate())) } return out } catch { return [] } };
/* span: days before and after the main day. The lunar days are worked out from the moon */
const FESTS = {
  newyear: { name: 'New Year', icon: 'rockets', span: [1, 1], days: y => [new Date(y, 0, 1)], say: 'Big golden numbers on the raft, and rockets all night.', hang: 'bulb', C: ['#ffd23f', '#ffffff', '#4fb8e8'], floor: 'lantern', air: 'rockets', lines: ['A new year, and the same old kettle. I like that.', 'Did you see the numbers on the lake? They are new!', 'My wish for this year: one more floor for my house.'] },
  kites: { name: 'Kite day', icon: 'kite', span: [1, 1], days: y => [new Date(y, 0, 14)], say: 'The sky is full of kites. Catch the loose ones with your kettle!', hang: 'flag', C: ['#ff5d73', '#ffd23f', '#4fb8e8', '#7bd06a', '#b78cff'], floor: 'lantern', air: 'kites', lines: ['My kite is the red one. No, the other red one.', 'If a string breaks, catch the kite with your kettle!', 'Sesame sweets first. Then kites.'] },
  holi: { name: 'Holi', icon: 'colour', span: [1, 1], days: y => moonDay(y, 2, 13, .5, 16), say: 'The festival of colours. Nobody stays clean today.', hang: 'flag', C: ['#ff4f93', '#ffc21f', '#35c0ff', '#6fd04a', '#a45cf0'], floor: 'heap', air: 'powder', lines: ['I was white this morning. Look at me now!', 'Pour some colours on me. Please?', 'Even the sheep are pink today.'] },
  eid: { name: 'Eid', icon: 'crescent', span: [0, 2], days: y => calDay('islamic-umalqura', 10, 1, y), say: 'The new moon is here. Lanterns, sweets and visits all day.', hang: 'bulb', C: ['#ffd23f', '#7fe0c8', '#ffffff'], floor: 'lantern', air: 'lights', lines: ['Sweet noodles at my house. Everybody comes!', 'I saw the thin moon first. I really did.', 'New shoes today. Please no rain.'] },
  moon: { name: 'Moon festival', icon: 'moon', span: [1, 1], days: y => calDay('chinese', 8, 15, y), say: 'A full moon rests on the lake, and paper lights rise to the sky.', hang: 'bulb', C: ['#ffb347', '#ff6f61', '#ffe39a'], floor: 'lantern', air: 'lights', lines: ['I wrote a wish on my paper light. It is a secret.', 'Round cakes for a round moon.', 'Sit down and look up. That is all you have to do.'] },
  pumpkin: { name: 'Pumpkin night', icon: 'pumpkin', span: [2, 0], days: y => [new Date(y, 9, 31)], say: 'A giant pumpkin grins on the lake. All its cousins glow in the dark.', hang: 'bulb', C: ['#ff8f2b', '#a45cf0', '#7bd06a'], floor: 'pumpkin', air: 'leaves', lines: ['Boo! Did I scare you? A little?', 'That pumpkin has more teeth than I have.', 'Haldi grew every single one of them.'] },
  diwali: { name: 'Diwali', icon: 'diya', span: [2, 2], days: y => moonDay(y, 10, 1, 0, -19), say: 'The festival of lamps. A light at every door, and rockets at night.', hang: 'bulb', C: ['#ffb347', '#ffd23f', '#ff6f91', '#fff0c0'], floor: 'diya', air: 'rockets', lines: ['I lit forty lamps. My brother says thirty-nine.', 'Take a sweet. Take two!', 'Tonight nobody needs the power from the mills.'] },
  winter: { name: 'Winter lights', icon: 'bauble', span: [5, 5], days: y => [new Date(y, 11, 25)], say: 'A tall tree on the lake, soft snow and lights on every roof.', hang: 'bulb', C: ['#ff4f4f', '#ffd23f', '#4fc36a', '#4fa8ff'], floor: 'cane', air: 'snow', lines: ['I hung up all the lights. Only one is broken. Somewhere.', 'The snowman on the raft looks like Figgy, no?', 'Warm chai, cold nose. My favourite days.'] },
};
const RAFTS = {
  winter: () => `${DECK(7)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":6.6,"h":0.33,"c":"white","flat":1}
{"p":"cyl","x":16,"z":16,"y":1,"r":1,"h":2,"c":"brown"}
{"p":"cone","x":16,"z":16,"y":2.66,"r":5,"h":4.33,"c":"darkgreen"}
{"p":"cone","x":16,"z":16,"y":5.33,"r":4,"h":4,"c":"green"}
{"p":"cone","x":16,"z":16,"y":8,"r":3,"h":3.66,"c":"darkgreen"}
{"p":"cone","x":16,"z":16,"y":10.66,"r":2,"h":3,"c":"green"}
{"p":"ball","x":16,"z":16,"y":14,"r":1,"c":"glow"}
{"p":"line","x":14,"y":14,"z":16,"x2":18,"y2":14,"z2":16,"r":0.35,"c":"gold"}
{"p":"line","x":16,"y":13,"z":16,"x2":16,"y2":15.6,"z2":16,"r":0.35,"c":"gold"}
{"p":"light","x":12,"y":3.66,"z":13,"mx":1,"mz":1}
{"p":"light","x":13,"y":6.33,"z":13,"mx":1,"mz":1}
{"p":"ball","x":16,"z":20.6,"y":3.6,"r":0.7,"c":"red","mz":1}
{"p":"ball","x":11.4,"z":16,"y":3.6,"r":0.7,"c":"gold","mx":1}
{"p":"ball","x":16,"z":19.4,"y":6.4,"r":0.7,"c":"sky","mz":1}
{"p":"ball","x":12.6,"z":16,"y":6.4,"r":0.7,"c":"hotpink","mx":1}
{"p":"ball","x":16,"z":18.4,"y":9,"r":0.7,"c":"red","mz":1}
{"p":"box","x":10,"z":19,"y":1,"w":2,"d":2,"h":1.33,"c":"red"}
{"p":"box","x":10,"z":19,"y":2.33,"w":2,"d":2,"h":0.33,"c":"yellow","flat":1}
{"p":"box","x":13,"z":21,"y":1,"w":2,"d":1,"h":1,"c":"sky"}
{"p":"box","x":10,"z":13,"y":1,"w":1,"d":2,"h":1.33,"c":"purple"}
{"p":"ball","x":20.5,"z":20,"y":2,"r":1.4,"c":"white"}
{"p":"ball","x":20.5,"z":20,"y":4,"r":1,"c":"white"}
{"p":"cyl","x":20.5,"z":20,"y":4.66,"r":1,"h":0.33,"c":"navy"}
{"p":"cyl","x":20.5,"z":20,"y":5,"r":0.6,"h":0.66,"c":"navy"}`,
  newyear: () => `${DECK(8.6)}
{"p":"box","x":7,"y":0.66,"z":15,"w":18,"d":2,"h":7,"c":"navy"}
{"p":"text","s":"${fest.year}","x":8,"y":1.66,"z":17,"f":"front","c":"glow"}
{"p":"line","x":9,"y":0.66,"z":13,"x2":9,"y2":9,"z2":13,"r":0.7,"c":"red","mx":1}
{"p":"line","x":13,"y":0.66,"z":12.5,"x2":13,"y2":10.6,"z2":12.5,"r":0.7,"c":"sky","mx":1}
{"p":"cone","x":9,"z":13,"y":9,"r":1.2,"h":2,"c":"yellow","mx":1}
{"p":"cone","x":13,"z":12.5,"y":10.66,"r":1.2,"h":2,"c":"white","mx":1}
{"p":"light","x":7.5,"y":7.66,"z":15.5,"rep":6,"dx":3.2}
{"p":"light","x":10,"y":0.66,"z":21,"mx":1}
{"p":"light","x":13,"y":0.66,"z":22,"mx":1}`,
  kites: () => `${DECK(7)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":3.6,"h":0.33,"c":"grey"}
{"p":"line","x":13,"y":1,"z":13,"x2":16,"y2":6,"z2":16,"r":0.5,"c":"brown","mx":1,"mz":1}
{"p":"line","x":16,"y":1,"z":12.4,"x2":16,"y2":5.6,"z2":15.6,"r":0.5,"c":"brown","mz":1}
{"p":"line","x":12.4,"y":1,"z":16,"x2":15.6,"y2":5.6,"z2":16,"r":0.5,"c":"brown","mx":1}
{"p":"fire","x":15,"y":1,"z":15,"mx":1,"mz":1}
{"p":"fire","x":14,"y":1,"z":16,"mx":1}
{"p":"fire","x":15.5,"y":3,"z":15.5}
{"p":"cyl","x":11,"z":20.4,"y":0.66,"r":1.3,"h":1,"c":"copper","mx":1}
{"p":"cone","x":11,"z":20.4,"y":1.66,"r":1.2,"h":1.2,"c":"sand","mx":1}
{"p":"cyl","x":11,"z":11.5,"y":0.66,"r":1.3,"h":1,"c":"copper","mx":1}
{"p":"cone","x":11,"z":11.5,"y":1.66,"r":1.2,"h":1.2,"c":"orange","mx":1}
{"p":"flag","x":9.5,"y":0.66,"z":16,"h":6,"c":"red"}
{"p":"flag","x":21.5,"y":0.66,"z":16,"h":6,"c":"sky"}`,
  holi: () => `${DECK(7)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":3,"h":0.66,"c":"white"}
{"p":"cyl","x":16,"z":16,"y":1.33,"r":2,"h":1.33,"c":"sky","open":1}
{"p":"fountain","x":16,"y":2.66,"z":16,"h":7}
{"p":"cyl","x":16,"z":21,"y":0.66,"r":1.6,"h":1.33,"c":"copper","mz":1}
{"p":"cyl","x":11.2,"z":18.4,"y":0.66,"r":1.6,"h":1.33,"c":"copper","mx":1}
{"p":"cyl","x":11.2,"z":13.4,"y":0.66,"r":1.6,"h":1.33,"c":"copper","mx":1}
{"p":"cone","x":16,"z":21,"y":2,"r":1.5,"h":2,"c":"hotpink"}
{"p":"cone","x":16,"z":11,"y":2,"r":1.5,"h":2,"c":"orange"}
{"p":"cone","x":11.2,"z":18.4,"y":2,"r":1.5,"h":2,"c":"yellow"}
{"p":"cone","x":20.8,"z":18.4,"y":2,"r":1.5,"h":2,"c":"lime"}
{"p":"cone","x":11.2,"z":13.4,"y":2,"r":1.5,"h":2,"c":"sky"}
{"p":"cone","x":20.8,"z":13.4,"y":2,"r":1.5,"h":2,"c":"purple"}`,
  eid: () => `${DECK(7)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":4,"h":0.66,"c":"teal"}
{"p":"cyl","x":16,"z":16,"y":1.33,"r":2.4,"h":1.33,"c":"white"}
{"p":"ball","x":16,"y":7.6,"z":16,"rx":6,"ry":6,"rz":1,"c":"gold"}
{"p":"cut","x":18.6,"y":8.9,"z":16,"r":4.9}
{"p":"ball","x":18.6,"y":8.9,"z":16,"r":1.3,"c":"glow"}
{"p":"cyl","x":10.4,"z":19,"y":0.66,"r":1.5,"h":2,"c":["white","mint"],"pat":"rows","mx":1}
{"p":"cone","x":10.4,"z":19,"y":2.66,"r":1.7,"h":2.33,"c":"teal","mx":1}
{"p":"lamp","x":13,"z":21,"h":2.66,"mx":1}
{"p":"lamp","x":13,"z":11,"h":2.66,"mx":1}`,
  moon: () => `${DECK(7)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":4,"h":0.66,"c":"navy"}
{"p":"cyl","x":16,"z":16,"y":1.33,"r":2.6,"h":0.66,"c":"blue"}
{"p":"ball","x":16,"y":6.6,"z":16,"r":5,"c":"glow"}
{"p":"lamp","x":10,"z":19,"h":2,"mx":1}
{"p":"lamp","x":10,"z":13,"h":2,"mx":1}
{"p":"ball","x":13,"y":1.5,"z":21,"rx":1.1,"ry":1,"rz":1.2,"c":"white"}
{"p":"ball","x":13,"y":2.7,"z":21.6,"r":0.8,"c":"white"}
{"p":"ball","x":12.6,"y":3.7,"z":21.5,"rx":0.26,"ry":0.8,"rz":0.26,"c":"white"}
{"p":"ball","x":13.4,"y":3.7,"z":21.5,"rx":0.26,"ry":0.8,"rz":0.26,"c":"white"}
{"p":"ball","x":19,"y":1.5,"z":21,"rx":1.1,"ry":1,"rz":1.2,"c":"tan"}
{"p":"ball","x":19,"y":2.7,"z":21.6,"r":0.8,"c":"tan"}
{"p":"ball","x":18.6,"y":3.7,"z":21.5,"rx":0.26,"ry":0.8,"rz":0.26,"c":"tan"}
{"p":"ball","x":19.4,"y":3.7,"z":21.5,"rx":0.26,"ry":0.8,"rz":0.26,"c":"tan"}`,
  pumpkin: () => `${DECK(7)}
{"p":"ball","x":16,"y":5.2,"z":16,"rx":6,"ry":5,"rz":6,"c":["orange","gold"],"pat":"cols"}
{"p":"box","x":12,"y":5.33,"z":20,"w":2,"d":1,"h":2,"c":"glow","mx":1}
{"p":"box","x":14,"y":2.66,"z":20,"w":4,"d":2,"h":1.33,"c":"glow"}
{"p":"box","x":12,"y":3.33,"z":19,"w":2,"d":2,"h":1,"c":"glow","mx":1}
{"p":"box","x":15.5,"y":3.33,"z":20,"w":1,"d":2,"h":0.66,"c":"orange"}
{"p":"box","x":15,"y":4.66,"z":21,"w":2,"d":1,"h":1,"c":"glow"}
{"p":"line","x":16,"y":9.6,"z":16,"x2":17.4,"y2":12,"z2":15.4,"r":0.9,"c":"green"}
{"p":"ball","x":10,"y":1.6,"z":21,"rx":1.2,"ry":1,"rz":1.2,"c":"orange"}
{"p":"ball","x":22,"y":1.6,"z":20.4,"rx":1.4,"ry":1.1,"rz":1.4,"c":"orange"}
{"p":"light","x":14,"y":0.66,"z":22,"mx":1}`,
  diwali: () => `${DECK(7.6)}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":7,"h":0.33,"c":"hotpink","flat":1}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":6,"h":0.33,"c":"yellow","flat":1}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":5,"h":0.33,"c":"teal","flat":1}
{"p":"cyl","x":16,"z":16,"y":0.66,"r":4,"h":0.33,"c":"white","flat":1}
{"p":"cyl","x":16,"z":16,"y":1,"r":2,"h":0.66,"c":"copper"}
{"p":"ball","x":16,"y":4.6,"z":16,"rx":5,"ry":3.2,"rz":5,"half":"bottom","c":"copper"}
{"p":"cyl","x":16,"z":16,"y":4.33,"r":5.2,"h":0.33,"c":"gold"}
{"p":"cyl","x":16,"z":16,"y":4.66,"r":4,"h":0.33,"c":"orange","flat":1}
{"p":"cone","x":16,"z":16,"y":5,"r":2.3,"h":6.33,"c":"glow"}
{"p":"light","x":10,"y":1,"z":16,"mx":1}
{"p":"light","x":15.5,"y":1,"z":22}
{"p":"light","x":15.5,"y":1,"z":9}
{"p":"light","x":11.5,"y":1,"z":20,"mx":1}
{"p":"light","x":11.5,"y":1,"z":11,"mx":1}`,
};
const fest = { id: '', pin: 'auto', got: '', seen: '', year: 0, m: null, cells: [], t: 0, lv: 0, dirty: 0, day: null, real: '', caught: 0, sky: [], hang: [], floor: [] };

/* ---------- which day is it? ---------- */
const mainDays = {}, daysOf = (id, y) => mainDays[id + y] ||= FESTS[id].days(y), noon = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), apart = (a, b) => round((noon(a) - noon(b)) / 864e5), dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function festOn(d = new Date()) { let best = '', far = 99; for (const id in FESTS) for (const y of [d.getFullYear() - 1, d.getFullYear(), d.getFullYear() + 1]) for (const m of daysOf(id, y)) { const n = apart(d, m), [a, b] = FESTS[id].span; if (n >= -a && n <= b && abs(n) < far) { far = abs(n); best = id } } return best }
function festNext(id, d = new Date()) { const [a, b] = FESTS[id].span; for (let y = d.getFullYear() - 1; y < d.getFullYear() + 3; y++) for (const m of daysOf(id, y)) if (apart(d, m) <= b) { const s = new Date(m), e = new Date(m); s.setDate(s.getDate() - a); e.setDate(e.getDate() + b); return { s, e, now: apart(d, s) >= 0 } } return null }
const span1 = q => { const M = d => d.toLocaleDateString('en-GB', { month: 'long' }), y = q.e.getFullYear() !== new Date().getFullYear() ? ' ' + q.e.getFullYear() : ''; return apart(q.e, q.s) === 0 ? `${q.s.getDate()} ${M(q.s)}${y}` : `${q.s.getDate()}${M(q.s) === M(q.e) ? '' : ' ' + M(q.s)} to ${q.e.getDate()} ${M(q.e)}${y}` };

/* ---------- putting it up and taking it down ---------- */
function dressUp(quiet) { // the right festival for today, or the one you picked
  const d = new Date(); fest.day = dayKey(d); fest.real = festOn(d); const id = fest.pin === 'auto' ? fest.real : fest.pin === 'off' ? '' : fest.pin; if (id === fest.id) return; undress(); if (!id) return; const f = FESTS[id], home = lands.valley.g; fest.id = id; fest.year = d.getMonth() > 5 ? d.getFullYear() + 1 : d.getFullYear(); fest.t = 0;
  const g = fest.g = new THREE.Group; home.add(g); const raft = fest.raft = new THREE.Group; raft.position.set(RAFT.x, .3, RAFT.z); raft.rotation.y = PI / 2; g.add(raft); const M = fest.m = new Model; M.wipe(); M.t = !quiet ? U.uTime.value : U.uTime.value < 2.3 ? 2.3 : -99; for (const l of RAFTS[id]().trim().split('\n')) { const q = cleanPart(JSON.parse(l)); if (q) addPart(M, q) } M.bare = true; M.shine = { moon: .42, pumpkin: .7, newyear: .8 }[id] || 1; M.draw(true); M.g.position.set(-PL / 2, 0, -PL / 2); raft.add(M.g);
  const H = new Map; for (const p of M.P.values()) M.each(p, (i, a, b, c) => { const x = RAFT.x + (c + .5 - PL / 2), z = RAFT.z - (a + .5 - PL / 2); if (!inside(x, z)) return; const n = cell(x, z); H.set(n, max(H.get(n) || 0, (b + 1) * PLATE)) }); fest.cells = [...H].map(([n, h]) => [n, h, 0, 0]); settleRaft(true);
  const box = new Toy().box(1.5, 1.1, 1.5, 0, 0, 0, '#e2334a', { b: .1 }).box(1.7, .4, 1.7, 0, 1, 0, '#ff5d73', { b: .1 }).box(.42, 1.46, 1.74, 0, -.02, 0, '#ffd23f', { b: .06 }).box(1.74, 1.46, .42, 0, -.02, 0, '#ffd23f', { b: .06 }).ball(.34, -.32, 1.62, 0, '#ffd23f', { seg: 10, sx: 1.3 }).ball(.34, .32, 1.62, 0, '#ffd23f', { seg: 10, sx: 1.3 }).mesh(); fest.box = box; box.scale.setScalar(1.25); g.add(box);
  makeHang(f); makeFloor(f); makeAir(f); fest.dirty = 1; fest.y = .3 + fest.lv; fest.box.visible = false; fest.blink = 0;
}
function undress() { const F = fest; if (!F.id) return; settleRaft(false); if (gridOf === F.m) gridOf = null; F.g.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isLineSegments) o.material.dispose() }); F.g.removeFromParent(); Object.assign(F, { id: '', m: null, g: null, box: null, bulbs: null, wires: null, bits: null, fly: null, strings: null, cells: [], sky: [], hang: [], floor: [] }) }
function settleRaft(on) { // the raft is solid: you can land on it and walk round it
  const G = away() ? lands.valley.grid : null, T = G ? G.TOP : TOP, B = G ? G.BUSY : BUSY, lv = fest.lv = away() ? 0 : valley.level; for (const c of fest.cells) { const n = c[0]; if (on) { if (!c[4]) { c[2] = T[n]; c[3] = B[n]; c[4] = 1 } T[n] = c[1] + .3 + lv; B[n] = 2 } else if (c[4]) { T[n] = c[2]; B[n] = c[3] } } if (!away()) topChanged();
}
const giftWaits = () => !!fest.id && fest.id === fest.real && fest.got !== fest.day;

/* ---------- lights and flags from the tower to the roofs ---------- */
function makeHang(f) {
  const t = new Toy; if (f.hang === 'bulb') t.ball(.3, 0, -.34, 0, '#ffffff', { seg: 9, sy: 1.25 }).cyl(.13, .16, .2, 0, .02, 0, '#3b4256', { seg: 7 }); else t.put(new THREE.CylinderGeometry(.62, .02, 1.1, 3, 1).scale(1, 1, .14), 0, -.55, 0, '#ffffff'); fest.bulbs = new Crowd(fest.g, t.geo(), 190, CROWD, false); fest.bulbs.m.receiveShadow = false; fest.bulbs.m.userData.fine = 1; fest.wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(190 * 6), 3)), new THREE.LineBasicMaterial({ color: '#2b3350' })); fest.wires.frustumCulled = false; fest.wires.userData.fine = 1; fest.g.add(fest.wires);
}
function hangUp() { // from the big tower to every roof
  const f = FESTS[fest.id], B = fest.bulbs, P = fest.wires.geometry.attributes.position; let n = 0; fest.hang = []; const y0 = TOP[cell(TOWER.x + .5, TOWER.z + .5)] + .6, L = HOMES.filter(h => !h.set || h.up).map(h => { let y = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) y = max(y, landY(h.x + i, h.z + j)); return [h.x, y + .5, h.z, hypot(h.x - TOWER.x, h.z - TOWER.z)] }).filter(h => h[3] > 9 && h[3] < 38).sort((a, b) => a[3] - b[3]).slice(0, 11);
  for (const [x, y, z, d] of L) { const u = (x - TOWER.x) / d, v = (z - TOWER.z) / d, a = [TOWER.x + u * 5.5, y0, TOWER.z + v * 5.5], m = clamp(round(d / 1.45), 6, 20), at = i => { const q = i / m; return [lerp(a[0], x, q), lerp(a[1], y, q) - sin(q * PI) * d * .13, lerp(a[2], z, q)] }; for (let i = 0; i < m && n < 190; i++) { const p = at(i), q = at(i + 1); P.setXYZ(n * 2, ...p); P.setXYZ(n * 2 + 1, ...q); const r = f.hang === 'flag' ? atan2(-v, u) : any() * 6; B.put(n, ...p, 1, r); B.paint(n, f.C[n % f.C.length]); fest.hang.push([...p, r]); n++ } }
  for (let i = n; i < 190; i++) { B.hide(i); P.setXYZ(i * 2, 0, -90, 0); P.setXYZ(i * 2 + 1, 0, -90, 0) } P.needsUpdate = true;
}

/* ---------- small things on the ground ---------- */
const FLOORS = {
  diya: t => t.put(new THREE.LatheGeometry([[0, 0], [.34, .02], [.56, .2], [.62, .34], [.5, .34], [.4, .2], [0, .16]].map(p => new THREE.Vector2(...p)), 12), 0, 0, 0, '#b5532a').cyl(.02, .17, .34, 0, .26, 0, '#ff9a2e', { seg: 7, glow: 2.4 }).ball(.15, 0, .34, 0, '#ffd870', { seg: 7, glow: 2.8 }),
  lantern: t => t.cyl(.34, .4, .12, 0, 0, 0, '#3b4256', { seg: 8 }).cyl(.36, .3, .62, 0, .12, 0, '#ffcf6a', { seg: 8, glow: 1.9 }).cyl(.1, .46, .26, 0, .74, 0, '#c93a22', { seg: 8 }).ball(.09, 0, 1.06, 0, '#ffd35c', { seg: 6 }),
  heap: t => t.cyl(.02, .82, .86, 0, 0, 0, '#ffffff', { seg: 12 }).ball(.3, .5, .02, .4, '#ffffff', { seg: 7 }).ball(.22, -.6, .02, -.2, '#ffffff', { seg: 7 }),
  pumpkin: t => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; t.ball(.4, cos(a) * .24, .4, sin(a) * .24, '#f07f1f', { seg: 9, sy: 1.05 }) } t.cyl(.07, .11, .3, 0, .74, 0, '#5f9e3e', { seg: 6 }); for (const s of [-1, 1]) t.box(.16, .16, .1, s * .19, .48, .6, '#ffe39a', { b: .03, glow: 2.6 }); t.box(.42, .11, .1, 0, .24, .6, '#ffe39a', { b: .03, glow: 2.6 }) },
  cane: t => { for (let i = 0; i < 5; i++) t.cyl(.13, .13, .24, 0, i * .24, 0, i & 1 ? '#ffffff' : '#e2334a', { seg: 8 }); for (let i = 0; i < 5; i++) { const a = PI - i / 4 * PI; t.ball(.145, .3 + cos(a) * .3, 1.24 + sin(a) * .3, 0, i & 1 ? '#e2334a' : '#ffffff', { seg: 8 }) } t.ball(.4, 0, 0, 0, '#ffffff', { seg: 9, sy: .4 }) },
};
function makeFloor(f) { const t = new Toy; FLOORS[f.floor](t); fest.bits = new Crowd(fest.g, t.geo(), 120, CROWD, false); fest.bits.m.userData.fine = 1 }
function layOut() { // round the lake, round the green and next to every door, wherever nothing stands
  const f = FESTS[fest.id], B = fest.bits, r = seeded(fest.id.length * 7 + 3), L = [], put = (x, z, a) => { x = floor(x) + .5; z = floor(z) + .5; if (!inside(x, z) || L.length >= 120) return; const n = cell(x, z); if (BUSY[n] || FLOOR[n] < 4 || RIVERS.has(n) || TOP[n] > FLOOR[n] * PLATE + .3 || KIND[n] === BED || L.some(q => hypot(q[0] - x, q[1] - z) < 1.6)) return; L.push([x, z, a]) };
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU; put(LAKE.x + cos(a) * (LAKE.a + 1.6), LAKE.z + sin(a) * (LAKE.b + 1.6), -a) } for (const h of HOMES) if (h.door && (!h.set || h.up)) { const [x, z] = h.door, a = atan2(x - h.x, z - h.z); for (const s of [-1, 1]) put(x + cos(a) * s * 1.7, z - sin(a) * s * 1.7, a) } for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; put(GREEN.x + cos(a) * 6.4, GREEN.z + sin(a) * 6.4, -a) } for (let i = 0; i < 260 && L.length < 116; i++) { const a = r() * TAU, d = 9 + r() * 28; put(TOWER.x + cos(a) * d, TOWER.z + sin(a) * d, r() * 6) }
  L.forEach(([x, z, a], i) => { B.put(i, x, FLOOR[cell(x, z)] * PLATE + .02, z, 1, a); B.paint(i, f.floor === 'heap' ? f.C[i % f.C.length] : '#ffffff') }); for (let i = L.length; i < 120; i++) B.hide(i); fest.floor = L;
}

/* ---------- in the air ---------- */
function makeAir(f) {
  fest.sky = []; if (f.air === 'kites') { const t = new Toy().put(new THREE.OctahedronGeometry(1), 0, 0, 0, '#ffffff', { sx: 1, sy: 1.35, sz: .16 }).box(.12, 2.6, .14, 0, 0, .1, '#fffaf0', { mid: 1, b: .04 }).box(1.9, .12, .14, 0, .12, .1, '#fffaf0', { mid: 1, b: .04 }); for (let i = 0; i < 5; i++) t.box(.42, .14, .1, sin(i) * .22, -1.7 - i * .62, 0, i & 1 ? '#ffffff' : '#ffe39a', { mid: 1, b: .04, rz: i }); fest.fly = new Crowd(fest.g, t.geo(), 18, CROWD); for (let i = 0; i < 18; i++) { fest.sky.push({ i, a: i * 2.4, h: 13 + (i * 5) % 12, cut: 0, wait: 0 }); fest.fly.paint(i, f.C[i % f.C.length]) } fest.strings = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18 * 6), 3)), new THREE.LineBasicMaterial({ color: '#ffffff' })); fest.strings.frustumCulled = false; fest.g.add(fest.strings); fest.next = 7 }
  if (f.air === 'lights') { const t = new Toy().cyl(.62, .44, 1.1, 0, 0, 0, '#ffb45a', { seg: 10, glow: 1.9 }).cyl(.3, .62, .3, 0, 1.1, 0, '#ffd08a', { seg: 10, glow: 1.7 }).ball(.2, 0, .02, 0, '#fff2b0', { seg: 7, glow: 3 }); fest.fly = new Crowd(fest.g, t.geo(), 34, CROWD, false); for (let i = 0; i < 34; i++) fest.sky.push({ i, t: any(), x: 0, z: 0, new: 1 }) }
}
function stepAir(dt, f) {
  const T = U.uTime.value, S = fest.sky, night = sky.night; if (f.air === 'snow') { if (camPos.y < 60) for (let i = 0; i < 2; i++) if (any() < dt * 13) { const a = any() * TAU, r = sqrt(any()) * 30, x = camPos.x * .4 + cam.fx * .6 + cos(a) * r, z = camPos.z * .4 + cam.fz * .6 + sin(a) * r; if (hypot(x, z) < 52) spray.snow.add({ x, y: camAt.y + 13 + any() * 5, z, g: max(0, landY(x, z)), life: 9, s: .55 + any() * .35, a: any() * 6, ry: any() * 6, vx: .6 }) } return }
  if (f.air === 'rockets') { const y = new Date(), twelve = fest.id === 'newyear' && y.getMonth() === 0 && y.getDate() === 1 && y.getHours() === 0 && y.getMinutes() < 5; if ((night > .55 || twelve) && any() < dt * (twelve ? 2.6 : .55)) { const a = any() * TAU, r = any() * 30; boom(cos(a) * r, 24 + any() * 13, sin(a) * r, pick(PARTY.slice(0, 5)), 46, 13); if (any() < .5) sfx.firework() } return }
  if (f.air === 'powder') { if (sky.night < .6 && any() < dt * 2.4) { const c = pick(crumbs); if (c?.k > .5 && c.mode === 'free') { c.dyed = 1; const C = pick(f.C); if (any() < .4) c.talk('colour', 1.6); c.cheer = max(c.cheer, 1.4); for (let i = 0; i < 10; i++) { const a = any() * TAU, v = 2 + any() * 4; spray.powder.add({ x: c.x, y: c.y + 2.2, z: c.z, vx: cos(a) * v, vz: sin(a) * v, vy: 5 + any() * 5, life: 1.9, s: .5 + any() * .4, ry: any() * 6, c: dye(C) }) } } } return }
  if (f.air === 'leaves') { if (any() < dt * 5) { const a = any() * TAU, r = any() * 36, x = cos(a) * r, z = sin(a) * r; spray.leaf.add({ x, y: landY(x, z) + 6 + any() * 6, z, vx: 3, vz: 1, life: 4, s: 1, a: any() * 6, c: dye(pick(['#ff8f2b', '#c9601a', '#ffd23f'])) }) } return }
  if (f.air === 'lights') { for (const p of S) { p.t += dt / 44; if (p.t > 1 || p.new) { if (night < .3 && !p.new) { p.t = 1; fest.fly.hide(p.i); continue } const q = p.i & 1 ? [RAFT.x + span(-9, 9), RAFT.z + span(-8, 8)] : pick(HOMES.filter(h => !h.set || h.up).map(h => [h.x + span(-3, 3), h.z + span(-3, 3)])); p.x = q[0]; p.z = q[1]; p.y = max(1, landY(...q)) + 1; if (!p.new) p.t = 0; p.new = 0 } const u = p.t, k = ease(0, .06, u) * (1 - ease(.86, 1, u)) * ease(.2, .5, night); if (k < .02) { fest.fly.hide(p.i); continue } fest.fly.put(p.i, p.x + sin(T * .5 + p.i) * 1.2 + u * 7, p.y + u * 42, p.z + cos(T * .4 + p.i * 2) * 1.2, k * 1.1, T * .2 + p.i, sin(T * .9 + p.i) * .1); fest.fly.glow(p.i, 1.25) } return }
  // kites: each one hangs on a roof. Now and then a string breaks: catch it!
  const H = HOMES.filter(h => !h.set || h.up), P = fest.strings.geometry.attributes.position; fest.next -= dt; if (fest.next < 0) { fest.next = 8 + any() * 8; const p = pick(S.filter(p => !p.cut && !p.wait)); if (p) p.cut = .01 } for (const p of S) {
    const h = H[p.i % H.length], y0 = landY(h.x, h.z) + .6; if (p.wait > 0) { p.wait -= dt; fest.fly.hide(p.i); P.setXYZ(p.i * 2, 0, -90, 0); P.setXYZ(p.i * 2 + 1, 0, -90, 0); if (p.wait <= 0) p.k = 0; continue } p.k = min(1, (p.k ?? 1) + dt * .3); if (!p.cut) { p.x = h.x + 5 + sin(T * .7 + p.a) * 3 + cos(p.a) * 4; p.y = y0 + p.h * p.k + sin(T * 1.3 + p.a) * 1.2; p.z = h.z + 3 + cos(T * .6 + p.a) * 3 + sin(p.a) * 4 } else { p.cut += dt; p.x += (sin(T * 1.1 + p.a) * 3 + 1.6) * dt; p.z += cos(T * .9 + p.a) * 3 * dt; p.y -= 1.25 * dt; const m = player(), me = hero.on ? hero : ket; if (hypot(p.x - me.x, p.z - me.z) < 4.2 && abs(p.y - me.y) < 5) { p.cut = 0; p.wait = 9; fest.caught++; earn(4); sfx.star(); burst(p.x, p.y, p.z, 12, f.C, 5); if (fest.caught === 1 || fest.caught % 5 === 0) toast('kite', fest.caught === 1 ? 'You caught a kite!' : `${fest.caught} kites`, 'Each one gives you 4 bricks.'); continue } if (p.y < max(0, landY(p.x, p.z)) + 1 || hypot(p.x, p.z) > 54) { p.cut = 0; p.wait = 6 } }
    fest.fly.put(p.i, p.x, p.y, p.z, 1.25, .5 + sin(T * .5 + p.a) * .3, -.35, sin(T * (p.cut ? 3.6 : 2) + p.a) * (p.cut ? .9 : .3)); if (p.cut) { P.setXYZ(p.i * 2, p.x, p.y - 1.6, p.z); P.setXYZ(p.i * 2 + 1, p.x + sin(T * 2) * .6, p.y - 5, p.z) } else { P.setXYZ(p.i * 2, h.x, y0, h.z); P.setXYZ(p.i * 2 + 1, p.x, p.y, p.z) }
  } P.needsUpdate = true;
}

/* ---------- one step ---------- */
function stepFest(dt) {
  const F = fest; F.check = (F.check || 0) + dt; if (F.check > 20) { F.check = 0; if (dayKey() !== F.day) dressUp() } if (!F.id) return; const f = FESTS[F.id], T = U.uTime.value; F.t += dt; if (play.sets.length !== F.sets) { F.sets = play.sets.length; F.dirty = 1 } if (play.on && F.t > 3 && !play.found.fest && !cam.show) find('fest'); if (play.on && play.wish > 0 && F.t > 5 && F.seen !== F.day && F.real === F.id) festHello(); if (F.dirty && T > 3.7) { F.dirty = max(0, F.dirty - dt * 2); if (!F.dirty) { hangUp(); layOut() } }
  const lv = valley.level; if (abs(lv - F.lv) > .14) settleRaft(true); F.y = damp(F.y, .3 + lv, 5, dt); F.raft.position.y = F.y + (CALM ? 0 : sin(T * .9) * .06); F.raft.rotation.z = CALM ? 0 : sin(T * .7) * .008; F.raft.rotation.x = CALM ? 0 : cos(T * .6) * .008; for (const m of F.m.movers) { m.a += dt * m.sp; m.w.rotation.z = m.a }
  if (hypot(camPos.x - RAFT.x, camPos.z - RAFT.z) < 110 && !CALM) for (const j of F.m.jets) { const x = RAFT.x + (j.z - PL / 2), y = F.raft.position.y + j.y, z = RAFT.z - (j.x - PL / 2); if (j.k === 'smoke') { if (any() < dt * 3) steam(x, y, z, .5 + any() * .4, { life: 2.6, vy: 1.5 }) } else if (j.k === 'drops') { if (any() < dt * 30) { const a = any() * TAU, v = .8 + any(); (F.id === 'holi' ? spray.powder : spray.spark).add({ x, y, z, vx: cos(a) * v * 1.6, vz: sin(a) * v * 1.6, vy: sqrt(26 * j.h * (.7 + any() * .3)), life: 2, rx: 0, s: .9, c: dye(F.id === 'holi' ? pick(f.C) : '#dff6ff') }) } } else { if (any() < dt * 7) spray.spark.add({ x: x + any() - .5, y: y + .5, z: z + any() - .5, vx: any() - .5, vz: any() - .5, vy: 5 + any() * 4, life: .9, rx: 0, s: 1, c: dye('#ffb347') }); if (any() < dt * 1.2) steam(x, y + 3, z, .6, { life: 2.4, vy: 2.2, c: '#d8dde6' }) } }
  F.blink -= dt; if (F.blink < 0 && F.hang.length) { F.blink = .12; const n = sky.night, B = F.bulbs, a = B.m.geometry.attributes.aFx; if (f.hang === 'bulb') { for (let i = 0; i < F.hang.length; i++) a.setY(i, 1.12 + n * (1.15 + sin(T * 2.6 + i * 1.7) * .55)); a.needsUpdate = true } } if (f.hang === 'flag' && F.hang.length && hypot(camPos.x, camPos.z) < 90) for (let i = 0; i < F.hang.length; i++) { const [x, y, z, r] = F.hang[i]; F.bulbs.put(i, x, y, z, 1, r, 0, sin(T * 3 + i * .9) * .22) }
  F.box.visible = giftWaits() && T > 3.4; if (F.box.visible) { const y = F.raft.position.y + 1.2 + (F.id === 'newyear' ? 0 : .1), x = RAFT.x + 5.6, z = RAFT.z + 2.6; F.box.position.set(x, y + 1.1 + abs(sin(T * 2.2)) * .7, z); F.box.rotation.y = T * .9; if (any() < dt * 5) spray.star.add({ x: x + any() * 3 - 1.5, y: y + 1 + any() * 3, z: z + any() * 3 - 1.5, vx: 0, vy: 1.2, vz: 0, life: .9, s: .4, ry: 0, rx: 0, c: dye('#ffe08a') }); const h = hero, near = h.on ? hypot(h.x - x, h.z - z) < 3.4 && abs(h.y - y) < 4 : hypot(ket.x - x, ket.z - z) < 5.5 && ket.y < y + 20; if (near && play.on && !race.on && !cam.show) openGift(x, y + 2, z) } else if (F.box) F.box.visible = false;
  stepAir(dt, f); F.crowd = (F.crowd ?? 9) - dt; if (F.crowd < 0) { F.crowd = 30 + any() * 40; if (sky.night > .4 && sky.night < .99 && !race.on) for (const c of crumbs) if (c.mode === 'free' && !c.glide && !c.sit && !c.act && any() < .5) { c.cheer = 2.4; c.talk(any() < .5 ? f.icon : 'heart', 2.2) } }
}
function openGift(x, y, z) { const F = fest, f = FESTS[F.id]; F.got = F.day; earn(30); delight('the festival', 5); gainXp(10); sfx.win(); burst(x, y, z, 40, f.C, 8); for (let i = 0; i < 3; i++) setTimeout(() => { if (!document.hidden && here === 'valley') boom(x + span(-5, 5), y + 9 + any() * 5, z + span(-5, 5), pick(f.C), 34, 10) }, i * 300); const n = festNext(F.id), more = n && apart(n.e, new Date()) > 0; toast('gift', `${f.name}: a gift for you`, `30 bricks were in the box. ${more ? 'Tomorrow there is a new one.' : 'See you at the next festival!'}`); find('gift'); dirty() }
function festHello() { // once a day
  if (!fest.real || fest.id !== fest.real || fest.seen === fest.day) return; fest.seen = fest.day; const f = FESTS[fest.id]; queue.unshift({ t: 1.2, home: 1, f: () => { toast(f.icon, `${f.name}!`, giftWaits() ? 'The valley is dressed up. A gift waits for you on the raft in the lake.' : 'The valley is dressed up.'); if (!hero.on) showOff(RAFT.x, 7, RAFT.z, 34, 6); dirty() } });
}
function unpackFest(a) { if (!Array.isArray(a)) return; fest.pin = a[0] === 'off' || Object.hasOwn(FESTS, a[0]) ? a[0] : 'auto'; for (const [k, v] of [['got', a[1]], ['seen', a[2]]]) if (typeof v === 'string' && /^\d{4}-\d\d?-\d\d?$/.test(v)) fest[k] = v; fest.caught = floor(num(a[3], 0, 99999, 0)) }

/* ---------- the calendar in the book ---------- */
function drawFests() {
  const top = document.createElement('li'); top.className = 'wide'; top.innerHTML = `<i>${svg('star')}</i><p><b>The valley knows the calendar</b><span>On real festival days it dresses up by itself, and a gift waits on the raft. You can also put up any festival right now.</span></p><div><button type="button" class="btn" aria-pressed="${fest.pin !== 'off'}" aria-label="Dress up on festival days">${fest.pin === 'off' ? 'Off' : 'On'}</button></div>`; top.querySelector('button').onclick = () => { fest.pin = fest.pin === 'off' ? 'auto' : 'off'; dressUp(); drawFests(); sfx.tick(); dirty() };
  const L = Object.keys(FESTS).map(id => [id, festNext(id)]).sort((a, b) => (a[1]?.s ?? 9e15) - (b[1]?.s ?? 9e15)); $('fests').replaceChildren(top, ...L.map(([id, q]) => { const f = FESTS[id], li = document.createElement('li'), on = fest.id === id; if (q?.now) li.className = 'got'; li.innerHTML = `<i>${svg(f.icon)}</i><p><b>${f.name}</b><span>${f.say}</span></p><div><strong>${q?.now ? 'Now!' : ''}</strong><button type="button" class="btn ${on ? '' : 'go'}">${on ? 'Put away' : 'Put up'}</button></div><em>${q ? span1(q) : ''}</em>`; li.querySelector('button').onclick = () => { fest.pin = on ? (fest.real === id ? 'off' : 'auto') : fest.real === id ? 'auto' : id; dressUp(); sfx.tick(); dirty(); if (fest.id && !on) { $('book').close(); if (!away() && !hero.on) showOff(RAFT.x, 7, RAFT.z, 34, 6); else if (away()) note('It is up at home, in the valley') } else drawFests() }; return li })); put('found', fest.id ? FESTS[fest.id].name : 'No festival today');
}
on('ground', () => { if (fest.id) fest.dirty = 1 });
