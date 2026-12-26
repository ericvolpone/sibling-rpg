/**
 * The open world: one 240x160 continent, generated from a fixed seed so it is identical for everyone.
 * Places are fixed points; roads are routed between them over the terrain, so there is always
 * an obvious path, and it bridges rivers and cuts stairs into cliffs where it has to.
 */
import { fbm, noise, hash, mulberry, clamp } from '../core/rng.js';
import { T, O, idx, inside, flood, standable, DIRS } from './tiles.js';

export const W = 240, H = 160;
export const ZONES = ['sea', 'heartland', 'highlands', 'fernwood', 'meadow', 'frost', 'mirewood', 'saltcoast'];
export const ZONE_NAMES = { sea: 'Open Water', heartland: 'The Heartland', highlands: 'Stonehearth Highlands', fernwood: 'The Fernwood', meadow: 'Bloomhaven Meadows', frost: 'Frostpeak Range', mirewood: 'The Mirewood', saltcoast: 'The Saltcoast' };

export const PLACES = {
  stonehearth: { x: 46, y: 44, kind: 'town', name: 'Stonehearth' },
  fernveil: { x: 184, y: 42, kind: 'town', name: 'Fernveil' },
  bloomhaven: { x: 98, y: 134, kind: 'town', name: 'Bloomhaven' },
  crossways: { x: 100, y: 82, kind: 'town', name: 'Crossways' },
  saltwick: { x: 206, y: 90, kind: 'town', name: 'Saltwick' },
  mossgrave: { x: 46, y: 96, kind: 'town', name: 'Mossgrave' },
  quarry: { x: 37, y: 24, kind: 'dungeon', name: 'Gravelmaw Quarry' },
  thornroot: { x: 148, y: 136, kind: 'dungeon', name: 'Thornroot Hollow' },
  inkspire: { x: 172, y: 24, kind: 'dungeon', name: 'The Inkspire' },
  frostpeak: { x: 118, y: 20, kind: 'dungeon', name: 'Frostpeak Cavern' },
  grotto: { x: 210, y: 122, kind: 'dungeon', name: 'Drowned Grotto' },
  shrine: { x: 134, y: 86, kind: 'dungeon', name: 'The Sunken Shrine' },
};
const ROADS = [
  ['crossways', 'stonehearth', 1], ['crossways', 'fernveil', 1], ['crossways', 'bloomhaven', 1], ['crossways', 'saltwick', 1],
  ['fernveil', 'saltwick', 1], ['stonehearth', 'mossgrave', 0], ['mossgrave', 'bloomhaven', 0],
  ['stonehearth', 'quarry', 0], ['fernveil', 'inkspire', 0], ['bloomhaven', 'thornroot', 0], ['saltwick', 'grotto', 0], ['crossways', 'frostpeak', 0],
];
const ANCHORS = [['heartland', 104, 78, 1], ['heartland', 150, 74, 1], ['highlands', 40, 36, 1.15], ['fernwood', 190, 34, 1.15], ['meadow', 104, 132, 1.1], ['meadow', 148, 134, 1], ['frost', 118, 16, 1.0], ['mirewood', 40, 100, 1], ['saltcoast', 208, 104, 1.05]];
const ISLETS = [[176, 150, 6], [16, 138, 6], [232, 60, 5], [70, 8, 4]];
const gauss = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));

let cached;
export function overworld() { return (cached ??= generate()); }

function generate() {
  const n = W * H, m = { id: 'world', w: W, h: H, ground: new Uint8Array(n), obj: new Uint8Array(n), height: new Uint8Array(n), zone: new Uint8Array(n), road: new Uint8Array(n), entities: [] };
  const land = new Float32Array(n), rnd = mulberry(4242);
  const P = Object.values(PLACES);

  // --- land, water and zones
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const ex = (x - 120) / 112, ey = (y - 79) / 74;
    let v = 1.02 - Math.pow(ex * ex + ey * ey, 0.9) + (fbm(x / 22, y / 22, 1) - 0.5) * 0.75;
    for (const p of P) v += 0.45 * gauss(x, y, p.x, p.y, 7);
    const ld = Math.hypot((x - 134) * 0.92, y - 86) + (fbm(x / 7, y / 7, 5) - 0.5) * 5; // the lake
    if (ld < 17) v = Math.min(v, (ld - 13.5) * 0.045 + 0.16);
    if (ld < 5.5) v = 0.24 + (5.5 - ld) * 0.1;
    // the river: from the lake to the southern sea
    const rx = 128 + Math.sin(y / 9) * 5 + (fbm(y / 10, 3, 9) - 0.5) * 8;
    if (y > 98 && Math.abs(x - rx) < 2.6) v = Math.min(v, 0.05 + Math.abs(x - rx) * 0.05);
    for (const [ix, iy, r] of ISLETS) { const d = Math.hypot(x - ix, y - iy); if (d < r + 5) v = Math.min(v, d > r + 4 ? 0.12 : 0.02); v = Math.max(v, 0.62 * gauss(x, y, ix, iy, r) + (noise(x / 3, y / 3, 8) - 0.5) * 0.1); }
    v -= Math.max(0, 5 - Math.min(x, y, W - 1 - x, H - 1 - y)) * 0.3;
    land[i] = v;
    let best = 1e9, z = 'heartland';
    let ak = 0;
    for (const [name, ax, ay, w] of ANCHORS) {
      ak++;
      const d = Math.hypot(x - ax, (y - ay) * 1.15) / w + (fbm(x / 13, y / 13, 21 + ak * 7) - 0.5) * 34;
      if (d < best) { best = d; z = name; }
    }
    m.zone[i] = v < 0.06 ? 0 : ZONES.indexOf(z);
  }

  // --- elevation
  const raw = new Float32Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let e = (fbm(x / 17, y / 17, 33) - 0.5) * 2.1;
    e += 3.1 * gauss(x, y, 48, 27, 21) + 2.6 * gauss(x, y, 72, 46, 12) + 2.4 * gauss(x, y, 78, 62, 8) + 1.8 * gauss(x, y, 28, 52, 11) + 2.8 * gauss(x, y, 118, 16, 26)  + 1.3 * gauss(x, y, 156, 40, 14) + 2 * gauss(x, y, 160, 108, 10);
    e = Math.min(e, (land[i] - 0.24) * 9);
    raw[i] = e;
  }
  for (const p of P) { // flatten the ground around each place
    const c = Math.round(clamp(raw[p.y * W + p.x], 0, 3)); p.level = p.kind === 'town' ? Math.min(c, 1) : c;
    for (let y = p.y - 7; y <= p.y + 7; y++) for (let x = p.x - 7; x <= p.x + 7; x++) if (inside(m, x, y)) {
      const k = clamp(1.6 - Math.hypot(x - p.x, y - p.y) / 5, 0, 1), i = y * W + x;
      raw[i] = raw[i] * (1 - k) + (p.level + 0.02) * k;
    }
  }
  for (let i = 0; i < n; i++) m.height[i] = land[i] < 0.24 ? 0 : clamp(Math.round(raw[i]), 0, 3);
  for (let pass = 0; pass < 3; pass++) { // smooth away one-tile bumps
    const src = m.height.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const c = [0, 0, 0, 0];
      for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) c[src[(y + yy) * W + x + xx]]++;
      const h = src[y * W + x]; const b = c.indexOf(Math.max(...c)); if (c[h] < 5) m.height[y * W + x] = b;
    }
  }

  // --- ground cover
  const GROUND = { heartland: T.GRASS, highlands: T.GRASS, fernwood: T.FERN, meadow: T.MEADOW, frost: T.SNOW, mirewood: T.MARSH, saltcoast: T.GRASS, sea: T.SAND };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = land[i], z = ZONES[m.zone[i]], h = m.height[i];
    let g;
    if (v < 0.1) g = T.DEEP; else if (v < 0.19) g = T.SHALLOW; else if (v < (z === 'saltcoast' ? 0.42 : 0.26)) g = z === 'frost' ? T.SNOW : T.SAND;
    else { g = GROUND[z]; if (z === 'highlands' && (h >= 2 || fbm(x / 8, y / 8, 55) > 0.56)) g = T.ROCK; if (h >= 2 && z !== 'frost' && z !== 'fernwood') g = T.ROCK; if (z === 'mirewood' && fbm(x / 6, y / 6, 61) > 0.63 && h === 0) g = T.SHALLOW; }
    m.ground[i] = g; if (g <= T.SHALLOW) m.height[i] = 0;
  }
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (m.height[i - W] > m.height[i]) m.ground[i] = T.FACE; }

  // --- creeks run downhill to the lake or sea: one tile wide, meant to be hopped
  for (const [sx, sy, tx, ty] of [[60, 58, 14, 78], [92, 40, 122, 80], [170, 50, 148, 80], [76, 104, 78, 156], [180, 74, 232, 78], [176, 100, 178, 148]]) {
    const path = route(m, sx, sy, tx, ty, (i, x, y) => (m.ground[i] <= T.SHALLOW ? 0.5 : 1) + noise(x / 4, y / 4, 71) * 5 + m.height[i] * 3 + (m.ground[i] === T.FACE ? 9 : 0) + P.reduce((a, p) => a + (Math.hypot(p.x - x, p.y - y) < 8 ? 40 : 0), 0));
    for (const i of path) { if (m.ground[i] <= T.SHALLOW) break; if (m.ground[i] !== T.FACE) { m.ground[i] = T.CREEK; } }
  }

  // --- plants and rocks
  const F = { heartland: 0.6, highlands: 0.62, fernwood: 0.45, meadow: 0.61, frost: 0.58, mirewood: 0.47, saltcoast: 0.62, sea: 0.5 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, g = m.ground[i], z = ZONES[m.zone[i]]; if (g <= T.SAND || g === T.FACE || g === T.CREEK) { if (g === T.SAND && hash(x, y, 80) > 0.985) m.obj[i] = O.BOULDER; continue; }
    let f = fbm(x / 9, y / 9, 90); const r = hash(x, y, 91);
    for (const p of P) if (p.kind === 'dungeon' || p.name === 'Mossgrave') f += 0.14 * gauss(x, y, p.x, p.y, 13); // woods close in around hidden places
    const near = P.some((p) => Math.abs(p.x - x) <= 3 && Math.abs(p.y - y) <= 3);
    if (near) { if (r > 0.8) m.obj[i] = O.TUFT; continue; }
    if (g === T.ROCK) { if (f > 0.63) m.obj[i] = O.PEAK; else if (r > 0.95) m.obj[i] = O.BOULDER; else if (r > 0.86) m.obj[i] = O.PEBBLE; continue; }
    if (f > F[z] + 0.13 && r > 0.35) m.obj[i] = O.DENSE;
    else if (f > F[z] && r > 0.14) m.obj[i] = O.TREE;
    else if (r > 0.992) m.obj[i] = O.BOULDER; else if (r > 0.988) m.obj[i] = O.LOG;
    else if (r > (z === 'meadow' ? 0.74 : 0.93) && g !== T.SNOW) m.obj[i] = O.FLOWER;
    else if (r > 0.62) m.obj[i] = O.TUFT;
  }

  // --- roads
  for (const [a, b, main] of ROADS) {
    const A = PLACES[a], B = PLACES[b];
    const path = route(m, A.x, A.y + 1, B.x, B.y + 1, (i, x, y, from) => {
      if (m.road[i]) return 0.3;
      const g = m.ground[i], o = m.obj[i];
      let c = 1 + fbm(x / 7, y / 7, 13) * 9;
      if (g === T.DEEP) c += 14; else if (g === T.SHALLOW) c += 6; else if (g === T.FACE) c += 5; else if (g === T.CREEK) c += 2;
      if (m.height[i] !== m.height[from]) c += 6;
      if (o === O.PEAK) c += 6; else if (o === O.DENSE) c += 3; else if (o === O.TREE) c += 0.6;
      for (const p of P) if (p !== A && p !== B && Math.abs(p.x - x) <= 2 && Math.abs(p.y - y) <= 2) c += 60;
      return c;
    });
    let prev = -1;
    for (const i of path) {
      const g = m.ground[i];
      m.obj[i] = O.NONE;
      if (g === T.FACE) m.ground[i] = T.STAIRS;
      else if (g <= T.SHALLOW || g === T.CREEK) m.ground[i] = T.BRIDGE;
      else if (g !== T.STAIRS && g !== T.BRIDGE) m.ground[i] = T.ROAD;
      if (prev >= 0 && m.height[prev] !== m.height[i]) { const lo = m.height[prev] < m.height[i] ? prev : i; if (m.ground[lo] !== T.BRIDGE) m.ground[lo] = T.STAIRS; }
      m.road[i] = 1; prev = i;
    }
    if (main) for (const i of path) for (const d of [1, W]) { // widen the main roads
      const j = i + d; if (j < n && !m.road[j] && m.height[j] === m.height[i] && m.ground[j] > T.SHALLOW && m.ground[j] !== T.FACE && m.ground[j] !== T.CREEK && m.ground[i] === T.ROAD) { m.ground[j] = T.ROAD; m.obj[j] = O.NONE; }
    }
  }

  // --- places
  for (const [id, p] of Object.entries(PLACES)) {
    const town = p.kind === 'town';
    for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 2; x <= p.x + 2; x++) { const i = idx(m, x, y); m.obj[i] = O.NONE; if ([T.FACE, T.CREEK, T.SHALLOW, T.DEEP].includes(m.ground[i])) m.ground[i] = T.SAND; m.height[i] = m.height[idx(m, p.x, p.y)]; }
    if (town) for (const dx of [-1, 1]) m.obj[idx(m, p.x + dx, p.y)] = O.SOLID;
    m.entities.push({ kind: 'place', place: id, x: p.x, y: p.y, town, name: p.name });
  }

  // --- reachable ground, then things to find on it
  const c = PLACES.crossways;
  m.main = flood(m, c.x, c.y + 1, { hop: true });
  const walk = flood(m, c.x, c.y + 1), sea = flood(m, c.x, c.y + 1, { swim: true, hop: true });
  const used = new Set(m.entities.map((e) => idx(m, e.x, e.y)));
  const spot = (cx, cy, r0, r1, ok = (i) => walk[i]) => {
    for (let t = 0; t < 4000; t++) {
      const a = rnd() * 6.283, d = r0 + rnd() * (r1 - r0 + t / 400), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d);
      if (!inside(m, x, y)) continue; const i = idx(m, x, y);
      if (used.has(i) || m.road[i] || m.ground[i] === T.ROAD || [T.STAIRS, T.BRIDGE].includes(m.ground[i]) || !standable(m, x, y) || !ok(i, x, y)) continue;
      used.add(i); m.obj[i] = O.NONE; return { x, y };
    }
    throw new Error(`no spot near ${cx},${cy}`);
  };
  const add = (kind, at, o = {}) => m.entities.push({ kind, ...at, ...o });
  const dry = (i) => walk[i] && m.ground[i] > T.SHALLOW;

  for (const [id, p] of Object.entries(PLACES)) if (p.kind === 'town') add('waystone', spot(p.x, p.y, 3, 5, dry), { id: `way_${id}`, place: id });
  for (const [x, y, id] of [[72, 62, 'ridge'], [140, 58, 'northroad'], [164, 82, 'eastroad'], [122, 112, 'riverside'], [70, 118, 'southwest'], [112, 44, 'frostfoot'], [206, 60, 'fernedge']]) add('camp', spot(x, y, 0, 5, dry), { id: `camp_${id}` });
  // Shane's missing pages, deep enough in the ferns to be an outing
  [[162, 36], [200, 54], [192, 26]].forEach(([x, y], k) => add('pickup', spot(x, y, 0, 6, dry), { id: `page${k}`, item: 'page', quest: 'q_shane' }));
  add('pickup', spot(30, 112, 0, 6, dry), { id: 'locket', item: 'locket', quest: 'q_locket' });

  const CH = [
    [60, 34, ['potion', 2]], [22, 48, ['g:bracelet']], [36, 60, ['gold', 90]], [64, 44, ['ether', 1]], [170, 54, ['ether', 2]], [200, 36, ['g:lens']], [176, 20, ['gold', 110]], [222, 44, ['potion', 3]],
    [84, 124, ['potion', 2]], [116, 146, ['g:owlpendant']], [70, 140, ['gold', 90]], [140, 122, ['antidote', 3]], [162, 126, ['salts', 1]], [88, 70, ['potion', 2]], [120, 62, ['firecracker', 3]], [160, 66, ['g:shades']], [148, 104, ['hipotion', 1]],
    [24, 90, ['hipotion', 2]], [64, 84, ['gold', 200]], [58, 112, ['g:watch']], [222, 100, ['hipotion', 2]], [190, 112, ['tent', 1]], [96, 22, ['hipotion', 3]], [142, 24, ['g:buckle']], [134, 34, ['ether', 3]],
  ];
  CH.forEach(([x, y, loot], k) => add('chest', spot(x, y, 0, 7, dry), { id: `wc${k}`, loot }));
  // only reachable by swimming
  [[176, 150, ['gold', 1500]], [16, 138, ['ether', 10]], [232, 60, ['hipotion', 8]], [70, 8, ['salts', 5]]].forEach(([x, y, loot], k) => add('chest', spot(x, y, 0, 3, (i) => sea[i] && !m.main[i] && m.ground[i] > T.SHALLOW), { id: `sc${k}`, loot, swim: true }));
  // shrines: a free talent point each
  [[34, 40], [178, 34], [112, 126], [30, 104], [150, 48], [226, 88], [104, 30]].forEach(([x, y], k) => add('shrine', spot(x, y, 0, 6, dry), { id: `shrine${k}` }));
  // roaming monsters that guard good loot
  [[62, 26, 'wolf', 'highlands', ['g:sword3', 'g:wand3', 'g:bow3']], [216, 52, 'spider', 'fernwood', ['gold', 350]], [166, 142, 'thornling', 'meadow', ['ether', 4]], [24, 104, 'ghost', 'mirewood', ['g:plate4', 'g:robe4', 'g:garb4']], [218, 108, 'crab', 'saltcoast', ['gold', 700]], [136, 18, 'icegolem', 'frost', ['g:sword4', 'g:wand4', 'g:bow4']]]
    .forEach(([x, y, enemy, zone, loot], k) => add('elite', spot(x, y, 0, 6, dry), { id: `elite${k}`, enemy, zone, loot }));
  for (let k = 0; k < 90; k++) add('herb', spot(20 + rnd() * 200, 14 + rnd() * 130, 0, 45, (i, x, y) => dry(i) && m.ground[i] !== T.SNOW && m.ground[i] !== T.ROCK), { id: `herb${k}` });
  let fk = 0;
  for (const [x, y] of [[116, 82], [150, 96], [128, 70], [82, 148], [222, 94], [20, 70], [104, 146], [196, 134]]) {
    add('fish', spot(x, y, 0, 8, (i, X, Y) => walk[i] && Object.values(DIRS).some(([dx, dy]) => inside(m, X + dx, Y + dy) && m.ground[idx(m, X + dx, Y + dy)] <= T.SHALLOW) && m.ground[i] > T.SHALLOW), { id: `fish${fk++}` });
  }
  // signposts where the roads leave each town and at the big forks
  const sign = (x, y, text) => add('sign', spot(x, y, 0, 2, dry), { text });
  sign(103, 85, 'CROSSWAYS\nWest: Stonehearth. East: Fernveil and Saltwick.\nSouth: Bloomhaven. North: Frostpeak (bring a coat, and friends).');
  sign(49, 47, 'STONEHEARTH\nNorthwest: the old quarry. CLOSED. Something ate the foreman’s hat.\nEast: Crossways. South: Mossgrave.');
  sign(187, 45, 'FERNVEIL\nNorthwest: the Inkspire. No food, no drink, no fire.\nWest: Crossways. South: Saltwick.');
  sign(101, 137, 'BLOOMHAVEN\nEast, over the river: Thornroot Hollow.\nNorth: Crossways.');
  sign(209, 93, 'SALTWICK\nSouth: Drowned Grotto. Mind the tide.\nWest: Crossways. North: Fernveil.');
  sign(49, 99, 'MOSSGRAVE\nYou found us! Please act surprised.');
  m.walk = walk;
  return m;
}

/** A* over the grid. cost(i, x, y, fromIndex) */
export function route(m, sx, sy, tx, ty, cost) {
  const n = m.w * m.h, g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const heap = [], push = (f, i) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return top[1]; };
  const s = sy * m.w + sx, t = ty * m.w + tx; g[s] = 0; push(0, s);
  while (heap.length) {
    const i = pop(); if (done[i]) continue; done[i] = 1; if (i === t) break;
    const x = i % m.w, y = (i / m.w) | 0;
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= m.w - 1 || ny >= m.h - 1) continue;
      const j = ny * m.w + nx, c = g[i] + cost(j, nx, ny, i);
      if (c < g[j]) { g[j] = c; from[j] = i; push(c + (Math.abs(nx - tx) + Math.abs(ny - ty)) * 0.3, j); }
    }
  }
  const out = []; for (let i = t; i !== -1; i = from[i]) out.push(i); return out.reverse();
}
