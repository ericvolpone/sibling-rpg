/** Dungeons: rooms on a grid joined by a random maze, two floors, boss at the far end. Seeded, so always the same. */
import { mulberry } from '../core/rng.js';
import { T, O, idx } from './tiles.js';

export const DUNGEONS = {
  quarry: { name: 'Gravelmaw Quarry', seed: 11, floor: '#6e6257', wall: '#4a3f3a', cols: 3, rows: 2, boss: 'gravelmaw', bossLv: 2, lv: 1, table: 'quarry', loot: [['potion', 2], ['g:sword2', 'g:wand2', 'g:bow2'], ['gold', 80], ['ether', 1], ['salts', 1]], deco: O.CRATE },
  thornroot: { name: 'Thornroot Hollow', seed: 23, floor: '#5a6240', wall: '#33402c', cols: 3, rows: 2, boss: 'briarqueen', bossLv: 2, lv: 1, table: 'thornroot', loot: [['potion', 2], ['g:plate2', 'g:robe2', 'g:garb2'], ['gold', 80], ['antidote', 2], ['salts', 1]], deco: O.DENSE },
  inkspire: { name: 'The Inkspire', seed: 37, floor: '#565175', wall: '#2f2a4d', cols: 4, rows: 2, boss: 'paperwarden', bossLv: 14, lv: 12, fixed: true, table: 'inkspire', loot: [['ether', 3], ['g:sword4', 'g:wand4', 'g:bow4'], ['gold', 600], ['hipotion', 3], ['g:lens']], deco: O.PILLAR },
  grotto: { name: 'Drowned Grotto', seed: 41, floor: '#4f6e74', wall: '#28454f', cols: 4, rows: 2, boss: 'barnaclejaw', bossLv: 12, lv: 10, fixed: true, table: 'grotto', loot: [['hipotion', 2], ['g:sword3', 'g:wand3', 'g:bow3'], ['gold', 400], ['g:plate3', 'g:robe3', 'g:garb3'], ['ether', 2]], deco: O.BOULDER },
  frostpeak: { name: 'Frostpeak Cavern', seed: 53, floor: '#8fb0cc', wall: '#4c6c92', cols: 4, rows: 2, boss: 'rimewyrm', bossLv: 17, lv: 14, fixed: true, table: 'frostpeak', loot: [['hipotion', 3], ['g:plate4', 'g:robe4', 'g:garb4'], ['gold', 900], ['ether', 3], ['salts', 3]], deco: O.CRYSTAL },
  shrine: { name: 'The Sunken Shrine', seed: 67, floor: '#5b7a86', wall: '#24394f', cols: 4, rows: 2, boss: 'drownedking', bossLv: 19, lv: 16, fixed: true, table: 'shrine', loot: [['hipotion', 4], ['g:sword5', 'g:wand5', 'g:bow5'], ['gold', 1200], ['g:plate5', 'g:robe5', 'g:garb5'], ['salts', 3]], deco: O.PILLAR },
};

const CW = 13, CH = 12;
const cache = {};
export function dungeon(id, floor) { return (cache[`${id}:${floor}`] ??= build(id, floor)); }

function build(id, floor) {
  const D = DUNGEONS[id], rnd = mulberry(D.seed * 101 + floor * 7), { cols, rows } = D;
  const w = cols * CW + 2, h = rows * CH + 4, n = w * h;
  const m = { id: `${id}:${floor}`, dungeon: id, floor, w, h, ground: new Uint8Array(n).fill(T.WALL), obj: new Uint8Array(n), height: new Uint8Array(n), entities: [], theme: D };
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const rw = 6 + Math.floor(rnd() * 4), rh = 5 + Math.floor(rnd() * 3);
    const x = 1 + c * CW + 1 + Math.floor(rnd() * (CW - rw - 2)), y = 3 + r * CH + Math.floor(rnd() * (CH - rh - 2));
    cells.push({ c, r, x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1), links: [] });
  }
  // maze over the cells
  const start = floor === 0 ? cols * (rows - 1) + Math.floor(rnd() * cols) : Math.floor(rnd() * cols);
  const seen = new Set([start]), stack = [start], par = { [start]: -1 }, dep = { [start]: 0 };
  while (stack.length) {
    const k = stack[stack.length - 1], { c, r } = cells[k];
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([cc, rr]) => cc >= 0 && rr >= 0 && cc < cols && rr < rows).map(([cc, rr]) => rr * cols + cc).filter((q) => !seen.has(q));
    if (!opts.length) { stack.pop(); continue; }
    const q = opts[Math.floor(rnd() * opts.length)]; seen.add(q); par[q] = k; dep[q] = dep[k] + 1; cells[k].links.push(q); cells[q].links.push(k); stack.push(q);
  }
  const end = Object.keys(dep).map(Number).sort((a, b) => dep[b] - dep[a])[0];
  const set = (x, y, g) => { m.ground[idx(m, x, y)] = g; };
  for (const a of cells) for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) set(x, y, T.FLOOR);
  // corridors: L-shaped, some with a pit to hop
  const corridor = new Set();
  const carve = (x, y, list) => { if (m.ground[idx(m, x, y)] === T.WALL) { set(x, y, T.FLOOR); list.push([x, y]); corridor.add(idx(m, x, y)); } };
  let pits = 0;
  for (const q of seen) if (par[q] >= 0) {
    const a = cells[par[q]], b = cells[q], list = [];
    let x = a.cx, y = a.cy;
    const horiz = a.r === b.r;
    const go = (tx, ty, h1) => { if (h1) while (x !== tx) { x += Math.sign(tx - x); carve(x, y, list); } else while (y !== ty) { y += Math.sign(ty - y); carve(x, y, list); } };
    go(b.cx, b.cy, horiz); go(b.cx, b.cy, !horiz);
    // a pit needs straight corridor on both sides and walls beside it
    const okPit = list.filter(([px, py]) => {
      const wall = (xx, yy) => m.ground[idx(m, xx, yy)] === T.WALL, fl = (xx, yy) => m.ground[idx(m, xx, yy)] === T.FLOOR;
      return (wall(px, py - 1) && wall(px, py + 1) && fl(px - 1, py) && fl(px + 1, py)) || (wall(px - 1, py) && wall(px + 1, py) && fl(px, py - 1) && fl(px, py + 1));
    });
    if (okPit.length && (pits === 0 || rnd() < 0.4)) { const [px, py] = okPit[okPit.length >> 1]; set(px, py, T.PIT); pits++; }
  }
  const S = cells[start], E = cells[end], last = floor === 1;
  m.spawn = { x: S.cx, y: S.cy };
  m.entities.push({ kind: 'stairs', x: S.cx, y: S.cy, to: floor === 0 ? 'out' : 'up' });
  if (last) {
    // open up the boss room
    for (let y = E.y; y < E.y + E.h; y++) for (let x = E.x; x < E.x + E.w; x++) if (Math.abs(x - E.cx) <= 1 && Math.abs(y - E.cy) <= 1) set(x, y, T.RUG);
    m.entities.push({ kind: 'boss', id: `boss_${id}`, enemy: D.boss, x: E.cx, y: E.cy });
    const pre = cells[par[end]];
    m.entities.push({ kind: 'crystal', id: 'crystal', x: pre.cx === pre.x + 1 ? pre.cx + 2 : pre.x + 1, y: pre.y + 1 });
  } else m.entities.push({ kind: 'stairs', x: E.cx, y: E.cy, to: 'down' });
  m.exit = { x: E.cx, y: E.cy };
  // chests in the rooms off the main path first
  const main = new Set(); for (let k = end; k >= 0; k = par[k]) main.add(k);
  const spots = [...cells.keys()].filter((k) => k !== start && k !== end).sort((a, b) => main.has(a) - main.has(b));
  const loot = floor === 0 ? D.loot.slice(0, 2) : D.loot.slice(2);
  loot.forEach((l, k) => {
    const c = cells[spots[k % spots.length]];
    m.entities.push({ kind: 'chest', id: `${id}${floor}c${k}`, x: k < spots.length ? c.x + c.w - 2 : c.x + 1, y: k < spots.length ? c.y + 1 : c.y + c.h - 1, loot: l });
  });
  // decoration in corners, never beside a doorway or blocking a corridor line
  const taken = new Set(m.entities.map((e) => idx(m, e.x, e.y)));
  for (const c of cells) for (const [x, y] of [[c.x, c.y], [c.x + c.w - 1, c.y], [c.x, c.y + c.h - 1], [c.x + c.w - 1, c.y + c.h - 1]]) {
    const i = idx(m, x, y), nb = [i - 1, i + 1, i - w, i + w];
    if (x !== c.cx && y !== c.cy && !taken.has(i) && m.ground[i] === T.FLOOR && rnd() < 0.7 && !nb.some((j) => corridor.has(j) || taken.has(j))) m.obj[i] = D.deco;
  }
  for (let i = 0; i < n; i++) if (m.ground[i] === T.FLOOR && !m.obj[i] && !taken.has(i) && rnd() < 0.07) m.obj[i] = O.PEBBLE;
  return m;
}
