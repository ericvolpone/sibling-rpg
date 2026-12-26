/** Cinderreach: a small, hand-placed volcanic country for campaign two. Same rules as the first world, different ingredients. */
import { fbm, noise, hash, mulberry } from '../core/rng.js';
import { T, O, idx, inside, flood, standable } from './tiles.js';
import { route } from './overworld.js';
import { PEOPLE } from '../story/ember.js';

export const EW = 128, EH = 88;
export const EMBER_ZONES = ['lava', 'ashfields', 'glasswood', 'slaglands', 'scorch'];
export const EMBER_NAMES = { lava: 'The Burning Sea', ashfields: 'The Ashfields', glasswood: 'The Glasswood', slaglands: 'The Slaglands', scorch: 'The Scorch' };
export const EMBER_LV = { ashfields: 30, glasswood: 31, slaglands: 33, scorch: 36 };
export const EMBER_PLACES = {
  cinderhold: { x: 44, y: 60, kind: 'town', name: 'Cinderhold' },
  kettle: { x: 80, y: 18, kind: 'town', name: 'Kettle' },
  slag: { x: 15, y: 46, kind: 'dungeon', name: 'The Slagworks' },
  vents: { x: 50, y: 24, kind: 'dungeon', name: 'The Singing Vents' },
  forge: { x: 94, y: 66, kind: 'dungeon', name: 'The Great Forge' },
  caldera: { x: 110, y: 28, kind: 'dungeon', name: 'Mount Sear' },
};
const ROADS = [['cinderhold', 'slag'], ['cinderhold', 'vents'], ['vents', 'kettle'], ['cinderhold', 'forge'], ['kettle', 'caldera'], ['forge', 'caldera']];
const ANCHORS = [['ashfields', 40, 62], ['ashfields', 18, 48], ['glasswood', 54, 20], ['glasswood', 78, 20], ['slaglands', 94, 66], ['slaglands', 74, 50], ['scorch', 110, 28]];
const COVER = { ashfields: T.ASH, glasswood: T.BASALT, slaglands: T.ASH, scorch: T.BASALT };

let cached;
export function ember() { return (cached ??= generate()); }
function generate() {
  const W = EW, H = EH, n = W * H, rnd = mulberry(909), P = Object.values(EMBER_PLACES);
  const m = { id: 'ember', w: W, h: H, ground: new Uint8Array(n), obj: new Uint8Array(n), height: new Uint8Array(n), zone: new Uint8Array(n), road: new Uint8Array(n), entities: [] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, near = Math.min(...P.map((p) => Math.hypot(p.x - x, p.y - y)));
    let v = 1.05 - Math.pow(((x - 63) / 60) ** 2 + ((y - 43) / 41) ** 2, 0.85) + (fbm(x / 14, y / 14, 301) - 0.5) * 0.8 + Math.max(0, 0.5 - near * 0.06);
    const river = Math.abs(fbm(x / 30, y / 30, 340) - 0.5); if (river < 0.014 && near > 6) v = Math.min(v, 0.04); // slow rivers of lava
    v -= Math.max(0, 5 - Math.min(x, y, W - 1 - x, H - 1 - y)) * 0.3;
    let best = 1e9, z = 'ashfields'; ANCHORS.forEach(([name, ax, ay], k) => { const d = Math.hypot(x - ax, y - ay) + (fbm(x / 9, y / 9, 320 + k * 5) - 0.5) * 24; if (d < best) { best = d; z = name; } });
    m.zone[i] = v < 0.08 ? 0 : EMBER_ZONES.indexOf(z);
    m.ground[i] = v < 0.08 ? T.LAVA : v < 0.17 ? T.CRUST : fbm(x / 7, y / 7, 350) > 0.6 ? (COVER[z] === T.ASH ? T.BASALT : T.ASH) : COVER[z];
    if (m.ground[i] === T.LAVA) continue;
    const f = fbm(x / 7, y / 7, 360), r = hash(x, y, 361); if (near < 3.5) { if (r > 0.85) m.obj[i] = O.PEBBLE; continue; }
    if (z === 'scorch' && f > 0.58) m.obj[i] = O.PEAK; else if (z === 'glasswood') { if (f > 0.6 && r > 0.3) m.obj[i] = O.DENSE; else if (f > 0.5 && r > 0.35) m.obj[i] = O.TREE; else if (r > 0.97) m.obj[i] = O.CRYSTAL; }
    else if (f > 0.68) m.obj[i] = O.PEAK; else if (f > 0.6 && r > 0.5) m.obj[i] = O.TREE;
    if (!m.obj[i]) { if (r > 0.985) m.obj[i] = O.BOULDER; else if (r > 0.93) m.obj[i] = O.PEBBLE; else if (r > 0.87) m.obj[i] = O.TUFT; }
  }
  for (const [a, b] of ROADS) {
    const A = EMBER_PLACES[a], B = EMBER_PLACES[b];
    const path = route(m, A.x, A.y + 1, B.x, B.y + 1, (i, x, y) => {
      if (m.road[i]) return 0.3; const g = m.ground[i], o = m.obj[i];
      let c = 1 + fbm(x / 6, y / 6, 370) * 7 + (g === T.LAVA ? 9 : 0) + (o === O.PEAK ? 5 : o === O.DENSE ? 3 : 0);
      for (const p of P) if (p !== A && p !== B && Math.abs(p.x - x) <= 2 && Math.abs(p.y - y) <= 2) c += 60; return c;
    });
    for (const i of path) { m.obj[i] = O.NONE; m.ground[i] = m.ground[i] === T.LAVA ? T.BRIDGE : m.ground[i] === T.BRIDGE ? T.BRIDGE : T.ROAD; m.road[i] = 1; if (!m.zone[i]) m.zone[i] = 1; }
    for (const i of path) for (const d of [1, W]) { const j = i + d; if (j < n && !m.road[j] && m.ground[i] === T.ROAD && m.ground[j] !== T.LAVA && m.ground[j] !== T.BRIDGE) { m.ground[j] = T.ROAD; m.obj[j] = O.NONE; } }
  }
  for (const [id, p] of Object.entries(EMBER_PLACES)) {
    for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 2; x <= p.x + 2; x++) { const i = idx(m, x, y); m.obj[i] = O.NONE; if (m.ground[i] === T.LAVA) m.ground[i] = T.ASH; }
    if (p.kind === 'town') for (const dx of [-1, 1]) m.obj[idx(m, p.x + dx, p.y)] = O.SOLID;
    m.entities.push({ kind: 'place', place: id, x: p.x, y: p.y, town: p.kind === 'town', name: p.name });
  }
  const c = EMBER_PLACES.cinderhold, walk = (m.main = m.walk = flood(m, c.x, c.y + 1)), used = new Set(m.entities.map((e) => idx(m, e.x, e.y)));
  const spot = (cx, cy, r) => {
    for (let t = 0; t < 4000; t++) {
      const a = rnd() * 6.283, d = rnd() * (r + t / 200), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); if (!inside(m, x, y)) continue; const i = idx(m, x, y);
      if (used.has(i) || m.road[i] || m.ground[i] === T.ROAD || m.ground[i] === T.BRIDGE || !walk[i] || !standable(m, x, y) || P.some((p) => Math.abs(p.x - x) < 3 && Math.abs(p.y - y) < 3)) continue; used.add(i); m.obj[i] = O.NONE; return { x, y };
    }
    throw new Error(`no spot near ${cx},${cy}`);
  };
  const add = (kind, at, o = {}) => m.entities.push({ kind, ...at, ...o });
  for (const id of ['cinderhold', 'kettle']) add('waystone', spot(EMBER_PLACES[id].x, EMBER_PLACES[id].y, 5), { id: `way_${id}`, place: id });
  [[28, 52], [48, 40], [68, 62], [102, 46], [90, 26]].forEach(([x, y], k) => add('camp', spot(x, y, 4), { id: `ecamp${k}` }));
  [[24, 66, ['megapotion', 2]], [34, 40, ['gold', 1500]], [12, 38, ['hiether', 2]], [64, 14, ['g:sootgoggles']], [66, 30, ['salts', 4]], [44, 14, ['megapotion', 3]], [78, 74, ['gold', 2500]], [110, 72, ['hiether', 3]], [84, 48, ['tent', 3]], [98, 16, ['g:emberheart']], [118, 42, ['megapotion', 4]], [60, 74, ['firecracker', 6]]]
    .forEach(([x, y, loot], k) => add('chest', spot(x, y, 5), { id: `ec${k}`, loot }));
  [[20, 60], [62, 44], [94, 12], [106, 56]].forEach(([x, y], k) => add('shrine', spot(x, y, 5), { id: `eshrine${k}` }));
  [[30, 72, 'emberwolf', 'ashfields', ['g:sword6', 'g:wand6', 'g:bow6']], [68, 10, 'glasscrab', 'glasswood', ['g:plate6', 'g:robe6', 'g:garb6']], [112, 60, 'lavagolem', 'slaglands', ['g:sword7', 'g:wand7', 'g:bow7']], [116, 16, 'ashwraith', 'scorch', ['g:plate7', 'g:robe7', 'g:garb7']]]
    .forEach(([x, y, enemy, zone, loot], k) => add('elite', spot(x, y, 5), { id: `eelite${k}`, enemy, zone, loot }));
  for (let k = 0; k < 26; k++) add('herb', spot(14 + rnd() * 100, 12 + rnd() * 64, 30), { id: `eherb${k}`, item: 'emberbloom' });
  for (const p of PEOPLE.ember) { const at = EMBER_PLACES[p.near]; const q = spot(at.x + p.off[0], at.y + p.off[1], 2); add('npc', q, { npc: p, hx: q.x, hy: q.y }); }
  const sign = (x, y, text) => add('sign', spot(x, y, 2), { text });
  sign(48, 63, 'CINDERHOLD\nWest: the Slagworks. North: the Glasswood.\nEast: the Great Forge. Up: don’t.');
  sign(76, 21, 'KETTLE\nIf you can read this, you’re lost. Good.');
  sign(97, 69, 'THE GREAT FORGE\nWarming Cinderreach since before you were born.\nB. OULE, PROP.');
  return m;
}
