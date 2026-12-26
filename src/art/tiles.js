/**
 * Terrain. The ground is painted per pixel: each pixel looks up its tile through a small noise offset,
 * so natural edges come out ragged and organic instead of square. Painted in 16x16-tile chunks and cached.
 */
import { Pix, tone, rgb } from './pix.js';
import { hash, noise } from '../core/rng.js';
import { T, O } from '../world/tiles.js';

export const TS = 16, CHUNK = 16;
const PAL = {
  [T.DEEP]: '#2f5fa8', [T.SHALLOW]: '#5aa2d6', [T.SAND]: '#e6d29a', [T.GRASS]: '#6fae4e', [T.MEADOW]: '#8fc25a', [T.FERN]: '#3f8a5a', [T.ROCK]: '#a3917c', [T.SNOW]: '#e9f1f8', [T.MARSH]: '#66794a',
  [T.ROAD]: '#d0ab72', [T.CREEK]: '#5aa2d6', [T.FACE]: '#7d6a5c', [T.STAIRS]: '#c8b088', [T.BRIDGE]: '#9a6a3c', [T.PLAZA]: '#c9bda6', [T.VOID]: '#0c0a14', [T.RUG]: '#8a3040', [T.LAVA]: '#e2521f', [T.ASH]: '#7d7078', [T.BASALT]: '#554c5c', [T.CRUST]: '#5a3a3a', [T.GLASS]: '#241f34',
};
const SOFT = new Set([T.DEEP, T.SHALLOW, T.SAND, T.GRASS, T.MEADOW, T.FERN, T.ROCK, T.SNOW, T.MARSH, T.ROAD, T.LAVA, T.ASH, T.BASALT, T.CRUST]);
const WET = new Set([T.DEEP, T.SHALLOW, T.CREEK]);

export class Ground {
  constructor(map) { this.m = map; this.chunks = new Map(); }
  chunk(cx, cy) {
    const k = cy * 1000 + cx; let c = this.chunks.get(k);
    if (!c) { c = this.paint(cx, cy); this.chunks.set(k, c); }
    return c;
  }
  /** This tile's ground changed: repaint it (and its neighbors' edges) next time. */
  touch(x, y) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.chunks.delete((((y + b) / CHUNK) | 0) * 1000 + (((x + a) / CHUNK) | 0)); }
  has(cx, cy) { return this.chunks.has(cy * 1000 + cx); }
  /** Draws the visible chunks. (ox, oy) is the camera's top left in world pixels. */
  draw(ctx, ox, oy, vw, vh) {
    const S = TS * CHUNK, m = this.m;
    const x0 = Math.max(0, Math.floor(ox / S)), y0 = Math.max(0, Math.floor(oy / S)), x1 = Math.min(Math.ceil((m.w * TS) / S) - 1, Math.floor((ox + vw) / S)), y1 = Math.min(Math.ceil((m.h * TS) / S) - 1, Math.floor((oy + vh) / S));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ctx.drawImage(this.chunk(x, y), x * S - ox, y * S - oy);
    // quietly prepare one neighbor per frame so walking never hitches
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (x >= 0 && y >= 0 && x * CHUNK < m.w && y * CHUNK < m.h && !this.has(x, y)) { this.chunk(x, y); return; }
  }
  paint(cx, cy) {
    const m = this.m, S = TS * CHUNK, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(S, S), th = m.dungeon ? m.theme : null;
    const at = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? (m.id === 'world' ? T.DEEP : m.id === 'ember' ? T.LAVA : -1) : m.ground[y * m.w + x]);
    const hgt = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.height[y * m.w + x]);
    const type = (px, py) => { // jittered lookup for natural ground
      const tx = px >> 4, ty = py >> 4, g = at(tx, ty); if (!SOFT.has(g)) return g;
      const jx = px + (noise(px / 5, py / 5, 1) - 0.5) * 11, jy = py + (noise(px / 5, py / 5, 2) - 0.5) * 11;
      const ax = Math.floor(jx / 16), ay = Math.floor(jy / 16), q = at(ax, ay); return SOFT.has(q) && hgt(ax, ay) === hgt(tx, ty) ? q : g;
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const px = cx * S + x, py = cy * S + y, tx = px >> 4, ty = py >> 4;
      let c = null, g = at(tx, ty); if (g < 0) continue;
      if (th) c = dungeonPixel(g, th, px, py, tx, ty, at);
      else {
        g = type(px, py); c = surface(g, px, py, at, tx, ty);
        if (g === T.CREEK) { // narrow stream with banks
          const u = px & 15, v = py & 15, n = noise(px / 6, py / 6, 5) * 3;
          const open = (dx, dy) => WET.has(at(tx + dx, ty + dy)) || at(tx + dx, ty + dy) === T.BRIDGE;
          const d = Math.min(open(-1, 0) ? 9 : u, open(1, 0) ? 9 : 15 - u, open(0, -1) ? 9 : v, open(0, 1) ? 9 : 15 - v) + n * 0.5;
          if (d < 2.6) c = surface(bank(at, tx, ty), px, py, at, tx, ty); else if (d < 3.8) c = '#5a4a38'; else if (d < 5) c = '#a8dcf2';
        } else if (g === T.SHALLOW || g === T.DEEP) {
          const near = [[0, -3], [0, 3], [-3, 0], [3, 0]].map(([a, b]) => type(px + a, py + b));
          if (g === T.SHALLOW) { if (near.some((q) => !WET.has(q) && q !== T.BRIDGE)) c = hash(px >> 1, py >> 1, 4) > 0.25 ? '#dff4fb' : '#a8dcf2'; else if (near.some((q) => q === T.DEEP)) c = tone(c, -0.12); }
        } else if (g === T.LAVA) { const e = [[0, -2], [0, 2], [-2, 0], [2, 0]].some(([a, b]) => { const q = type(px + a, py + b); return q !== T.LAVA && q !== T.BRIDGE; }); if (e) c = '#3a1a20'; else if ([[0, -4], [0, 4], [-4, 0], [4, 0]].some(([a, b]) => { const q = type(px + a, py + b); return q !== T.LAVA && q !== T.BRIDGE; })) c = '#ffcf5a';
        } else if (g === T.ROAD) { if ([[0, -2], [0, 2], [-2, 0], [2, 0]].some(([a, b]) => { const q = type(px + a, py + b); return q !== T.ROAD && SOFT.has(q); })) c = tone(c, -0.16); }
        // elevation: rims, shadows, and a slight lift in brightness
        if (g !== T.FACE) {
          const h = hgt(tx, ty), u = px & 15, v = py & 15;
          if (h) c = tone(c, 0.05 * h);
          if (at(tx, ty) !== T.STAIRS && at(tx, ty) !== T.BRIDGE) {
            if ((u < 2 && hgt(tx - 1, ty) < h) || (u > 13 && hgt(tx + 1, ty) < h) || (v < 2 && hgt(tx, ty - 1) < h)) c = tone(PAL[T.FACE], -0.25);
            else if ((u < 4 && hgt(tx - 1, ty) < h) || (u > 11 && hgt(tx + 1, ty) < h) || (v < 4 && hgt(tx, ty - 1) < h)) c = tone(c, 0.22);
            else if ((u < 4 && hgt(tx - 1, ty) > h) || (u > 11 && hgt(tx + 1, ty) > h)) c = tone(c, -0.28);
            else if (v < 4 && at(tx, ty - 1) === T.FACE) c = tone(c, -0.3);
          }
        }
      }
      const [r, gg, b] = rgb(c), i = (y * S + x) * 4; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = 255;
    }
    ctx.putImageData(im, 0, 0); return cv;
  }
}
function bank(at, x, y) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = at(x + a, y + b); if (SOFT.has(g) && !WET.has(g)) return g; } return T.GRASS; }

function surface(g, x, y, at, tx, ty) {
  const c = PAL[g] || '#ff00ff', r = hash(x, y, g), big = noise(x / 22, y / 22, 40 + g), u = x & 15, v = y & 15;
  switch (g) {
    case T.LAVA: return lava(x, y);
    case T.ASH: return tone(c, r > 0.975 ? 0.35 : r < 0.03 ? -0.25 : big > 0.6 ? 0.1 : big < 0.36 ? -0.1 : Math.sin(y / 4 + noise(x / 10, y / 10, 3) * 8) > 0.9 ? 0.07 : 0.001);
    case T.BASALT: { const q = noise(x / 5, y / 5, 9); return q > 0.49 && q < 0.515 ? '#2c2434' : tone(c, r > 0.985 ? 0.3 : big > 0.6 ? 0.08 : big < 0.35 ? -0.12 : 0.001); }
    case T.CRUST: { const q = noise(x / 5, y / 5, 9); return q > 0.47 && q < 0.53 ? (q > 0.49 && q < 0.51 ? '#ffb02c' : '#b8401c') : tone(c, r > 0.96 ? 0.15 : r < 0.05 ? -0.2 : 0.001); }
    case T.GRASS: case T.MEADOW: case T.FERN: case T.MARSH: {
      let k = big > 0.62 ? 0.07 : big < 0.36 ? -0.07 : 0;
      const a = hash(x >> 1, y >> 2, 7); if (a > 0.93) k += (y & 3) < 2 ? 0.16 : -0.1; else if (a < 0.05) k -= 0.13; else if (r > 0.97) k += 0.08;
      return tone(c, Math.round(k * 50) / 50 || 0.001);
    }
    case T.SAND: return tone(c, r > 0.95 ? -0.15 : r < 0.04 ? 0.4 : Math.sin(y / 3 + noise(x / 9, y / 9, 3) * 9) > 0.86 ? -0.07 : 0.001);
    case T.SNOW: return tone(c, r > 0.985 ? 0.7 : big > 0.58 ? 0.2 : big < 0.35 ? -0.07 : 0.001);
    case T.ROCK: { const q = noise(x / 6, y / 4, 9); return tone(c, q > 0.72 ? 0.16 : q < 0.27 ? -0.18 : r > 0.96 ? -0.14 : 0.001); }
    case T.ROAD: { const q = hash(x >> 1, y >> 1, 6); return tone(c, q > 0.95 ? 0.25 : q < 0.05 ? -0.16 : big > 0.6 ? 0.06 : 0.001); }
    case T.DEEP: { const q = Math.sin(y / 2.2 + Math.sin(x / 7 + y / 11) * 1.6); return tone(c, q > 0.93 && noise(x / 8, y / 5, 2) > 0.5 ? 0.12 : big > 0.6 ? -0.06 : 0.001); }
    case T.SHALLOW: case T.CREEK: { const q = Math.sin(y / 1.8 + Math.sin(x / 5 + y / 9) * 1.7); return tone(c, q > 0.92 && noise(x / 6, y / 4, 2) > 0.45 ? 0.3 : 0.001); }
    case T.FACE: {
      const top = v < 3 && at(tx, ty - 1) !== T.FACE; if (top) return tone(PAL[T.ROCK], v === 0 ? 0.25 : 0.1);
      const col = Math.floor((x + noise(x / 4, y / 9, 3) * 6) / 5), l = hash(col, ty, 8); const seam = Math.abs(((x + noise(x / 4, y / 9, 3) * 6) % 5)) < 1;
      return tone(c, seam ? -0.45 : v > 12 ? -0.35 : l > 0.6 ? 0.1 : l < 0.3 ? -0.14 : 0.001);
    }
    case T.STAIRS: return tone(c, v % 4 === 3 ? -0.42 : v % 4 === 0 ? 0.3 : u < 1 || u > 14 ? -0.3 : 0.001);
    case T.BRIDGE: { // planks run across the walking direction
      const horiz = at(tx - 1, ty) === T.BRIDGE || at(tx + 1, ty) === T.BRIDGE || at(tx - 1, ty) === T.ROAD || at(tx + 1, ty) === T.ROAD; const a = horiz ? u : v, b = horiz ? v : u;
      if (b < 2 || b > 13) return tone(c, b === 0 || b === 15 ? -0.55 : 0.2); return tone(c, a % 4 === 3 ? -0.45 : hash((horiz ? x : y) >> 2, horiz ? ty : tx, 3) > 0.5 ? 0.08 : -0.05);
    }
    case T.PLAZA: { const row = v >> 2, off = row & 1 ? 4 : 0, a = (x + off) & 7; if ((v & 3) === 3 || a === 7) return tone(c, -0.22); return tone(c, hash((x + off) >> 3, y >> 2, 5) > 0.7 ? 0.14 : hash((x + off) >> 3, y >> 2, 5) < 0.25 ? -0.08 : 0.001); }
    default: return c;
  }
}
/** Molten rock: a slow skin with bright cracks. */
function lava(x, y) { const q = noise(x / 9 + noise(x / 5, y / 5, 21) * 1.6, y / 7, 22), r = Math.abs(q - 0.5); return r < 0.03 ? '#fff0a0' : r < 0.075 ? '#ffb02c' : r < 0.15 ? '#f07a24' : q > 0.72 ? '#a8301a' : '#e2521f'; }
function dungeonPixel(g, th, x, y, tx, ty, at) {
  const u = x & 15, v = y & 15, r = hash(x, y, 3), open = (q) => q !== T.WALL && q !== -1;
  if (g === T.WALL) {
    if (open(at(tx, ty + 1))) { // wall face
      const row = v >> 2, a = (x + (row & 1 ? 4 : 0)) & 7, b = hash((x + (row & 1 ? 4 : 0)) >> 3, y >> 2, 2);
      if (v < 2) return tone(th.wall, 0.35); return tone(th.wall, (v & 3) === 3 || a === 7 ? -0.4 : v > 13 ? -0.35 : b > 0.7 ? 0.16 : 0.06);
    }
    if ((v > 13 && open(at(tx, ty + 1))) || (v < 2 && open(at(tx, ty - 1))) || (u < 2 && open(at(tx - 1, ty))) || (u > 13 && open(at(tx + 1, ty)))) return tone(th.wall, 0.2);
    return tone(th.wall, noise(x / 7, y / 7, 4) > 0.6 ? -0.62 : -0.7);
  }
  const shade = v < 5 && at(tx, ty - 1) === T.WALL ? -0.25 : 0;
  if (g === T.PIT) return v < 4 && at(tx, ty - 1) !== T.PIT ? tone(th.floor, -0.45) : noise(x / 4, y / 4, 2) > 0.7 ? '#141020' : '#0a0812';
  if (g === T.LAVA) { const dry = (a, b) => { const q = at(tx + a, ty + b); return q !== T.LAVA && q !== -1; }, e = Math.min(dry(-1, 0) ? u : 9, dry(1, 0) ? 15 - u : 9, dry(0, -1) ? v : 9, dry(0, 1) ? 15 - v : 9); return e < 1 ? '#2a1018' : e < 3 ? '#ffcf5a' : lava(x, y); }
  if (g === T.CRUST) { const q = noise(x / 5, y / 5, 9); return q > 0.46 && q < 0.54 ? (q > 0.49 && q < 0.51 ? '#ffb02c' : '#a83a1c') : tone('#4a3236', u === 0 || v === 0 ? -0.2 : r > 0.94 ? 0.12 : 0.001); }
  if (g === T.GLASS) { const q = (x * 0.7 + y + Math.floor(noise(x / 20, y / 20, 6) * 18)) % 23; return q < 2 ? '#6a6a9a' : q < 3 ? '#4a466c' : tone(PAL[g], noise(x / 9, y / 9, 7) > 0.6 ? 0.08 : u === 0 || v === 0 ? -0.18 : 0.001); }
  if (g === T.RUG) { const e = (at(tx - 1, ty) !== T.RUG && u < 2) || (at(tx + 1, ty) !== T.RUG && u > 13) || (at(tx, ty - 1) !== T.RUG && v < 2) || (at(tx, ty + 1) !== T.RUG && v > 13); return e ? '#d8b04a' : tone('#7a2a3e', (x + y) % 8 === 0 || (x - y) % 8 === 0 ? 0.14 : 0.001); }
  if (u === 0 || v === 0) return tone(th.floor, -0.2 + shade / 2);
  return tone(th.floor, Math.round((shade + (hash(tx, ty, 5) > 0.6 ? 0.06 : 0) + (r > 0.96 ? -0.12 : r < 0.03 ? 0.12 : 0)) * 50) / 50 || 0.001);
}

// ---------------------------------------------------------------- objects
const objs = new Map();
/** Sprite + how far it hangs above its tile. zone picks the look of trees. */
export function object(o, style, v = 0) {
  const k = `${o}|${style}|${v}`; let s = objs.get(k); if (!s) objs.set(k, (s = makeObj(o, style, v))); return s;
}
const BURNT = new Set(['ashfields', 'slaglands', 'scorch', 'lava']);
const TREES = { ashfields: ['#4a3c44', '#2f262e'], slaglands: ['#4a3438', '#2f2228'], scorch: ['#3a2c34', '#241a22'], glasswood: ['#5a5a8a', '#2a2440'], lava: ['#4a3c44', '#2f262e'], fernwood: ['#2f7a52', '#5a4030'], highlands: ['#4f8a42', '#6a4a30'], heartland: ['#5a9a44', '#6a4a30'], meadow: ['#7ab04a', '#7a5434'], frost: ['#5f8f88', '#5a4438'], mirewood: ['#55693e', '#4a3c34'], saltcoast: ['#6aa04a', '#7a5a3a'], sea: ['#6aa04a', '#7a5a3a'] };
const BLOOM = { meadow: ['#f07a9a', '#fff08a', '#ffffff', '#c98af0'], heartland: ['#fff08a', '#ffffff', '#f0a04a'], fernwood: ['#a8e0ff', '#d8a8ff'], mirewood: ['#b8d07a', '#d87ad0'], highlands: ['#d8a8ff', '#ffffff'], saltcoast: ['#fff08a', '#f07a9a'], frost: ['#a8d4f0'], sea: ['#fff08a'] };
function makeObj(o, z, v) {
  const [leaf, bark] = TREES[z] || TREES.heartland, big = o === O.DENSE; let p;
  switch (o) {
    case O.TREE: case O.DENSE: if (BURNT.has(z) || z === 'glasswood') {
      const w = big ? 28 : 22, h = big ? 36 : 28, c = w / 2 - 0.5; p = new Pix(w, h);
      if (z === 'glasswood') { const sp = big ? [[0, 0, 5], [-7, 10, 4], [7, 7, 4], [-3, 16, 3], [4, 18, 3]] : [[0, 2, 4], [-5, 11, 3], [5, 9, 3]]; for (const [dx, y, r] of sp.reverse()) p.poly([[c + dx, y], [c + dx + r, y + 9], [c + dx + r * 0.7, h - 2], [c + dx - r * 0.7, h - 2], [c + dx - r, y + 9]], tone(leaf, (dx + v * 3) % 2 ? 0.1 : -0.08)).line(c + dx - 1, y + 5, c + dx - 1, h - 8, '#b8b8f0'); return { cv: p.outline('#14101e').canvas(), up: h - 16, dx: (16 - w) / 2 }; }
      p.limb(c, h - 2, c + (v ? 1 : -1), h * 0.42, leaf, big ? 5 : 4); for (const [dx, y, X, Y] of [[0, 0.5, -0.42, 0.18], [0, 0.45, 0.42, 0.12], [0, 0.42, 0.08, 0.02], [-0.22, 0.34, -0.3, 0.06], [0.24, 0.3, 0.45, 0.3]]) p.line(c + dx * w, y * h, c + X * w, Y * h, leaf, big ? 2 : 2); p.line(c - 1, h - 5, c, h * 0.5, '#ff7a2c').set(c + 0.38 * w, h * 0.16, '#ffb02c').set(c - 0.36 * w, h * 0.24, '#ff7a2c'); p.rect(c - 4, h - 2, 9, 1, bark); return { cv: p.outline().canvas(), up: h - 16, dx: (16 - w) / 2 };
    } else {
      const w = big ? 28 : 22, h = big ? 36 : 28, c = w / 2 - 0.5; p = new Pix(w, h); const L = tone(leaf, big ? -0.14 : 0.001);
      if (z === 'fernwood' || z === 'frost') { p.rect(c - 1, h - 7, 3, 6, bark); const n = big ? 5 : 4; for (let i = n - 1; i >= 0; i--) { const y = 2 + i * (big ? 6 : 5), r = 4 + i * (big ? 2.1 : 1.8); p.poly([[c, y - 3], [c + r, y + 7], [c, y + 9], [c - r, y + 7]], tone(L, (v ? 0.05 : -0.02) + (n - i) * 0.02)); if (z === 'frost') p.line(c - r + 2, y + 5, c - 1, y, '#f4faff', 2); } }
      else { p.rect(c - 1, h - 9, 3, 8, bark).rect(c - 2, h - 2, 5, 1, bark); const r = big ? 11 : 8.5; p.ell(c, h - 14 - (big ? 5 : 2), r + 1, r, L); p.ell(c - r * 0.45, h - 12 - (big ? 3 : 1), r * 0.62, r * 0.55, tone(L, 0.06)).ell(c + r * 0.4, h - 17 - (big ? 6 : 2), r * 0.6, r * 0.55, tone(L, 0.1)); for (let i = 0; i < 9; i++) { const x = c + (hash(i, v, 1) - 0.5) * r * 1.6, y = h - 15 - (big ? 5 : 2) + (hash(i, v, 2) - 0.5) * r * 1.4; p.rect(x, y, 2, 1, tone(L, i % 2 ? 0.24 : -0.22)); } if (z === 'meadow' && v) for (let i = 0; i < 5; i++) p.rect(c + (hash(i, 5, 1) - 0.5) * r * 1.5, h - 16 - (big ? 5 : 2) + (hash(i, 6, 2) - 0.5) * r * 1.2, 2, 2, i % 2 ? '#f9a8c0' : '#ffe0ea'); }
      return { cv: p.outline(tone(leaf, -0.72)).canvas(), up: h - 16, dx: (16 - w) / 2 };
    }
    case O.PEAK: { p = new Pix(24, 30); const hot = BURNT.has(z) || z === 'glasswood', c = z === 'frost' ? '#8fa4bc' : hot ? '#4f434e' : '#8a7a70'; p.poly([[11, 1], [19, 12], [23, 29], [1, 29], [4, 14]], c).poly([[11, 1], [14, 12], [10, 20], [13, 29], [1, 29], [4, 14]], tone(c, 0.12)); p.poly([[11, 1], [16, 8], [13, 11], [10, 8], [7, 10]], hot ? '#ff8a3c' : '#f4f8fc'); if (hot) p.line(11, 10, 14, 18, '#ff6a2c').line(14, 18, 11, 25, '#d8481f'); return { cv: p.outline().canvas(), up: 14, dx: -4 }; }
    case O.BOULDER: p = new Pix(16, 14); p.ell(7.5, 8, 6.4, 5, z === 'frost' ? '#a8bccc' : BURNT.has(z) || z === 'glasswood' ? '#5f5460' : '#9a8e84').ell(5, 6, 2, 1, '#d8d0c6', true); return { cv: p.outline().canvas(), up: -1, dx: 0 };
    case O.LOG: p = new Pix(18, 11); p.rect(2, 3, 13, 5, '#8a5a34').rect(2, 3, 13, 1, '#b07a48').rect(2, 7, 13, 1, '#5a3820').ell(15, 5, 1.6, 2.6, '#d8b080', true).rect(6, 2, 3, 1, '#6f9a4a').rect(5, 5, 4, 1, '#6a4426'); return { cv: p.outline().canvas(), up: -4, dx: -1 };
    case O.FENCE: p = new Pix(16, 14); p.rect(0, 4, 16, 2, '#b08050').rect(0, 8, 16, 2, '#a07040').rect(2, 1, 3, 11, '#c8965e').rect(11, 1, 3, 11, '#c8965e'); return { cv: p.outline().canvas(), up: -1, dx: 0 };
    case O.FLOWER: { p = new Pix(16, 16); const B = BLOOM[z] || BLOOM.heartland; for (let i = 0; i < 4; i++) { const x = 2 + hash(i, v, 11) * 11, y = 3 + hash(i, v, 12) * 9, c = B[(i + v) % B.length]; p.rect(x, y + 2, 1, 3, '#3f7a3a').rect(x - 1, y, 3, 1, c).rect(x, y - 1, 1, 3, c).set(x, y, '#ffdf6a'); } return { cv: p.canvas(), up: 0, dx: 0, flat: true }; }
    case O.TUFT: { p = new Pix(16, 16); const c = z === 'frost' ? '#b8cde0' : z === 'sand' ? '#c8b078' : tone(leaf, 0.18); for (let i = 0; i < 2; i++) { const x = 3 + hash(i, v, 13) * 9, y = 7 + hash(i, v, 14) * 6; p.line(x, y, x - 2, y - 3, c).line(x, y, x, y - 4, tone(c, 0.12)).line(x, y, x + 2, y - 3, c); } return { cv: p.canvas(), up: 0, dx: 0, flat: true }; }
    case O.PEBBLE: p = new Pix(16, 16); for (let i = 0; i < 3; i++) p.ell(3 + hash(i, v, 15) * 10, 4 + hash(i, v, 16) * 9, 1.6, 1.1, BURNT.has(z) || z === 'glasswood' ? '#4a404c' : '#8f8780'); return { cv: p.canvas(), up: 0, dx: 0, flat: true };
    case O.CRYSTAL: p = new Pix(16, 22); p.poly([[7, 0], [11, 7], [10, 20], [5, 20], [4, 7]], '#a8e0ff').poly([[2, 10], [5, 13], [5, 20], [1, 20]], '#7fb8f0').poly([[13, 8], [15, 13], [14, 20], [10, 20]], '#8fc8f8').line(7, 3, 7, 15, '#ffffff'); return { cv: p.outline('#24406a').canvas(), up: 6, dx: 0 };
    case O.PILLAR: p = new Pix(16, 28); p.rect(3, 4, 10, 20, '#b8b0c8').rect(3, 4, 2, 20, '#dcd6e8').rect(11, 4, 2, 20, '#8a82a0').rect(6, 5, 1, 18, '#9a92b0').rect(9, 5, 1, 18, '#9a92b0').rect(1, 1, 14, 3, '#cfc8dc').rect(1, 23, 14, 4, '#a8a0bc'); return { cv: p.outline().canvas(), up: 12, dx: 0 };
    case O.CRATE: p = new Pix(16, 16); p.rect(1, 2, 13, 12, '#a87844').rect(1, 2, 13, 2, '#cc9a5e').rect(2, 5, 11, 1, '#7a5430').rect(2, 10, 11, 1, '#7a5430').line(3, 12, 12, 5, '#c08a50'); return { cv: p.outline().canvas(), up: 1, dx: 0 };
    case O.LAMP: p = new Pix(12, 30); p.rect(5, 8, 2, 20, '#4a4658').rect(3, 27, 6, 2, '#4a4658').rect(3, 2, 6, 7, '#ffd97a').rect(4, 3, 2, 4, '#fff6d0').rect(2, 1, 8, 1, '#4a4658').rect(2, 9, 8, 1, '#4a4658'); return { cv: p.outline().canvas(), up: 14, dx: 2, glow: '#ffd97a' };
    case O.FOUNTAIN: p = new Pix(34, 34); p.ell(16.5, 24, 15.5, 8, '#c4bcc8').ell(16.5, 22, 13, 5.6, '#5aa2d6', true).ell(16.5, 21, 9, 3, '#8fd0ee', true).rect(14, 8, 5, 14, '#d4ccd8').ell(16.5, 9, 7, 2.6, '#c4bcc8').ell(16.5, 8, 5.4, 1.6, '#8fd0ee', true); for (const s of [-1, 1]) p.line(16 + s * 5, 9, 16 + s * 8, 19, '#dff4fb'); p.rect(16, 2, 2, 6, '#dff4fb'); return { cv: p.outline().canvas(), up: 18, dx: -1 };
    case O.STATUE: p = new Pix(34, 42); p.rect(6, 28, 22, 10, '#b0a8a0').rect(4, 36, 26, 4, '#988f88').rect(6, 28, 22, 2, '#d0c8c0').rect(11, 32, 12, 3, '#d8b04a'); p.ell(17, 6, 4, 4.5, '#a8b0b0').poly([[11, 11], [23, 11], [22, 28], [12, 28]], '#a8b0b0').line(22, 13, 27, 4, '#a8b0b0', 3).line(27, 6, 28, 0, '#ccd4d4', 2).ell(10, 19, 4.5, 6, '#98a0a0'); return { cv: p.outline().canvas(), up: 25, dx: -1 };
    case O.STALL: p = new Pix(26, 30); p.rect(3, 12, 2, 16, '#8a5a34').rect(20, 12, 2, 16, '#8a5a34').rect(2, 18, 21, 8, '#b07a48').rect(2, 18, 21, 2, '#d8a468'); for (let i = 0; i < 6; i++) p.rect(1 + i * 4, 4, 4, 8, i % 2 ? '#f4ece0' : '#d0485a').rect(1 + i * 4, 11, 4, 2, i % 2 ? '#d8d0c4' : '#a83448'); for (const [x, c] of [[5, '#e8743a'], [9, '#e8743a'], [13, '#8ac04a'], [17, '#d8405a']]) p.ell(x + 0.5, 17, 1.8, 1.6, c); return { cv: p.outline().canvas(), up: 14, dx: -4 };
    default: return null;
  }
}

/** A house sprite; its base covers w x 3 tiles, the roof rises above. */
const houses = new Map();
export function house(H) {
  const k = [H.w, H.kind, H.roof, H.wall].join(); let s = houses.get(k); if (s) return s;
  const w = H.w * 16, h = 64, p = new Pix(w + 8, h + 8).at(4, 4), roof = H.roof, wall = H.wall, dx = (H.w >> 1) * 16;
  p.rect(2, 30, w - 4, 33, wall).rect(2, 30, w - 4, 4, tone(wall, -0.3)).rect(w - 4, 30, 2, 33, tone(wall, -0.25)).rect(2, 58, w - 4, 5, tone(wall, -0.4));
  for (let x = 2; x < w - 4; x += 1) for (let y = 36; y < 58; y++) if (hash(x >> 2, y >> 2, 9) > 0.86) p.set(x, y, tone(wall, -0.09));
  for (const x of [2, w - 5]) p.rect(x, 30, 3, 33, '#7a5434'); p.rect(2, 44, w - 4, 2, '#7a5434');
  for (let y = 0; y < 32; y++) { const ins = Math.max(0, 9 - y * 0.42); for (let x = Math.round(ins) - 3; x < w + 3 - Math.round(ins); x++) { const row = y >> 2, a = (x + (row & 1 ? 3 : 0) + 60) % 6; p.set(x, y, tone(roof, (y & 3) === 3 ? -0.38 : a === 0 ? -0.26 : y < 2 ? 0.36 : hash((x + 60) / 6 | 0, row, 3) > 0.7 ? 0.12 : 0.02)); } }
  p.rect(-3, 31, w + 6, 2, tone(roof, -0.5));
  const win = (x) => { p.rect(x, 36, 10, 9, '#6a4426').rect(x + 1, 37, 8, 7, '#ffe49a').rect(x + 1, 37, 8, 2, '#fff6d0').rect(x + 5, 37, 1, 7, '#6a4426').rect(x + 1, 40, 8, 1, '#6a4426').rect(x - 1, 45, 12, 3, '#8a5a34'); for (let i = 0; i < 5; i++) p.rect(x + i * 2 + (i & 1), 44, 1, 2, ['#f07a9a', '#5a9a44', '#fff08a'][i % 3]); };
  for (let x = 7; x < w - 14; x += 16) if (Math.abs(x + 5 - dx - 8) > 13) win(x);
  p.rect(dx, 45, 16, 18, '#6a4426').rect(dx + 2, 47, 12, 16, '#9a6236').rect(dx + 7, 47, 1, 16, '#6a4426').rect(dx + 11, 55, 2, 2, '#f0d060').rect(dx + 2, 47, 12, 1, '#c08850');
  p.rect(w - 18, -3, 8, 12, '#8a7a70').rect(w - 19, -4, 10, 3, '#a89a90');
  if (H.kind === 'inn' || H.kind === 'shop') { // hanging sign
    p.rect(dx - 3, 26, 22, 14, '#5a3a22').rect(dx - 2, 27, 20, 12, '#e8d4a4'); const c = '#5a3a22', x = dx + 8;
    if (H.kind === 'inn') p.rect(x - 7, 35, 14, 2, c).rect(x - 7, 30, 2, 8, c).rect(x - 5, 32, 4, 3, '#ffffff').rect(x - 1, 32, 8, 3, '#c0504a'); else p.rect(x - 4, 31, 8, 6, '#c8862a').rect(x - 3, 29, 6, 1, c).rect(x - 3, 30, 1, 1, c).rect(x + 2, 30, 1, 1, c).rect(x - 1, 33, 2, 2, '#fff08a');
  }
  s = p.at(0, 0).outline().canvas(); houses.set(k, s); return s;
}

/** Things standing in the world: chests, camps, towns seen from outside, and so on. */
const props = new Map();
export function prop(kind, v = 0) {
  const k = kind + v; let s = props.get(k); if (!s) props.set(k, (s = makeProp(kind, v))); return s;
}
function makeProp(kind, v) {
  let p;
  switch (kind) {
    case 'chest': p = new Pix(16, 15); p.rect(1, v ? 1 : 3, 13, v ? 3 : 5, '#a8642e').rect(1, 7, 13, 6, '#8a4e22').rect(1, v ? 1 : 3, 13, 1, '#cf8a48'); for (const x of [2, 11]) p.rect(x, v ? 1 : 3, 2, v ? 3 : 10, '#e0b048').rect(x, 7, 2, 6, '#e0b048'); if (v) p.rect(2, 4, 11, 3, '#1a1018'); p.rect(6, 7, 3, 3, '#ffe48a').set(7, 8, K); break;
    case 'herb': p = new Pix(14, 14); for (const [x, y] of [[3, 7], [6, 4], [9, 7], [5, 9], [8, 10]]) p.ell(x, y, 2.4, 1.6, '#62c05a'); p.rect(6, 8, 1, 5, '#3f7a3a').rect(5, 3, 3, 3, '#ffffff').set(6, 4, '#ffd34a'); break;
    case 'camp': p = new Pix(22, 20); p.line(4, 17, 16, 13, '#7a4a28', 3).line(4, 13, 16, 17, '#8a5a34', 3); p.poly([[10, v ? 1 : 3], [15, 9], [13, 14], [7, 14], [5, 9]], '#ff8a3a').poly([[10, v ? 7 : 5], [13, 11], [11, 14], [8, 14], [7, 11]], '#ffe27a'); for (const x of [2, 7, 13, 18]) p.ell(x, 18, 2, 1.3, '#9a928c'); break;
    case 'shrine': p = new Pix(18, 32); p.poly([[4, 28], [3, 7], [8, 1], [14, 6], [14, 28]], '#8a86a0').rect(2, 27, 14, 3, '#6a6680'); { const g = v ? '#5a5670' : '#d8a6ff'; p.rect(8, 7, 2, 12, g).rect(5, 11, 8, 2, g).set(6, 8, g).set(11, 8, g).set(6, 16, g).set(11, 16, g).rect(7, 22, 4, 1, g); } break;
    case 'waystone': p = new Pix(20, 32); p.rect(3, 25, 14, 5, '#8a8078').rect(5, 23, 10, 2, '#a89e94'); { const c = v ? '#6fe6ff' : '#7a8a98'; p.poly([[10, 1], [15, 9], [10, 21], [5, 9]], c).line(8, 7, 10, 3, '#ffffff'); } break;
    case 'crystal': p = new Pix(18, 30); p.poly([[9, 0], [15, 9], [9, 25], [3, 9]], '#7ab8ff').poly([[9, 0], [9, 25], [3, 9]], '#c0e4ff').line(6, 8, 9, 3, '#ffffff'); p.rect(4, 26, 10, 3, '#8a86a0'); break;
    case 'sign': p = new Pix(16, 18); p.rect(7, 9, 2, 8, '#7a4a28').rect(1, 2, 14, 8, '#b98550').rect(1, 2, 14, 1, '#dcae78').rect(3, 4, 10, 1, '#5a3820').rect(3, 7, 7, 1, '#5a3820'); break;
    case 'pickup': p = new Pix(14, 14); p.poly([[2, 1], [11, 2], [12, 12], [1, 11]], '#fff6d8').line(4, 4, 9, 5, '#8a6ad0').line(4, 7, 9, 8, '#8a6ad0').line(4, 9, 7, 9, '#8a6ad0'); break;
    case 'locket': p = new Pix(12, 12); p.ell(5.5, 7, 3.6, 3.6, '#d8e0ec').set(4, 6, '#ffffff').line(2, 1, 5, 3, '#aab4c4').line(9, 1, 6, 3, '#aab4c4'); break;
    case 'stairs': p = new Pix(16, 16); for (let i = 0; i < 4; i++) p.rect(1 + (v ? i : 0), i * 4, 14 - (v ? i * 2 : 0), 4, v ? tone('#6a6478', -0.2 * i - 0.05) : tone('#cfc4b0', -0.1 * i)).rect(1 + (v ? i : 0), i * 4, 14 - (v ? i * 2 : 0), 1, tone('#dcd2c0', v ? -0.2 * i : 0)); return p.canvas();
    case 'fish': p = new Pix(16, 12); p.ell(7.5, 6, 6.5 - v, 4 - v * 0.6, '#dff4fb', true).ell(7.5, 6, 5 - v, 2.8 - v * 0.5, '#5aa2d6', true).ell(7.5, 6, 2.6, 1.4, '#dff4fb', true).ell(7.5, 6, 1.4, 0.6, '#3f7ab8', true); return p.canvas();
    case 'pip': p = new Pix(18, 14); p.poly([[11, 7], [17, 2], [16, 10], [11, 11]], '#e87a2e').rect(15, 2, 2, 3, '#fff2e0').ell(9, 8, 4.5, 3, '#e87a2e').ell(4.5, 6, 3.4, 3, '#f08a3c').poly([[1, 4], [2, 0], [5, 3]], '#e87a2e').poly([[5, 3], [7, 0], [8, 4]], '#e87a2e').rect(1, 7, 3, 2, '#fff2e0').rect(0, 7, 1, 1, K).set(3, 5, K).set(6, 5, K).rect(6, 10, 1, 3, '#5a3020').rect(12, 10, 1, 3, '#5a3020'); break;
    // overworld icons
    case 'quarry': p = cave('#8a7a70', '#ffb13c'); p.rect(12, 26, 2, 14, '#7a4a28').rect(30, 26, 2, 14, '#7a4a28').rect(11, 24, 22, 3, '#8a5a34'); break;
    case 'grotto': p = cave('#5f7f8a', '#5aa2d6'); p.rect(14, 37, 17, 3, '#5aa2d6').rect(16, 37, 5, 1, '#dff4fb'); break;
    case 'frostpeak': p = cave('#9ab8d4', '#a8e0ff'); p.poly([[10, 8], [22, 0], [34, 9], [30, 12], [22, 8], [14, 13]], '#ffffff'); for (const x of [16, 20, 25, 28]) p.poly([[x, 24], [x + 3, 24], [x + 1.5, 30]], '#eaf6ff'); break;
    case 'thornroot': p = new Pix(46, 46); p.ell(22, 17, 20, 15, '#4a6a34').ell(12, 14, 9, 8, '#5a7e3e').ell(31, 13, 10, 8, '#567a3a'); p.poly([[8, 42], [13, 18], [31, 18], [37, 42]], '#6a4a34').poly([[15, 42], [17, 28], [22, 24], [27, 28], [30, 42]], '#120c14', true); for (const [a, b, c, d] of [[13, 20, 6, 38], [31, 20, 39, 37], [18, 26, 28, 30]]) p.line(a, b, c, d, '#7a2f4a', 2); for (const [x, y] of [[9, 31], [36, 30], [23, 28], [8, 12], [34, 9], [22, 6]]) p.ell(x, y, 2.4, 2.2, '#e0567f'); break;
    case 'inkspire': p = new Pix(46, 74); p.poly([[12, 70], [14, 22], [32, 22], [34, 70]], '#6a6490').poly([[9, 24], [23, 0], [37, 24]], '#3a2f6a'); for (const y of [30, 42, 54]) p.rect(14, y + 8, 18, 1, '#4a4470').ell(23, y + 2, 2.4, 3.4, '#c89aff', true); p.rect(18, 58, 10, 13, '#1a1228').rect(17, 57, 12, 1, '#d8b04a').rect(22, -2, 2, 5, '#d8b04a'); for (const x of [4, 38]) p.poly([[x, 70], [x + 1, 48], [x + 5, 48], [x + 6, 70]], '#5a5480').poly([[x - 2, 49], [x + 3, 38], [x + 8, 49]], '#3a2f6a'); break;
    case 'shrineisle': p = new Pix(50, 46); p.rect(3, 38, 42, 5, '#7a8f98').rect(6, 34, 36, 4, '#98aeb6'); for (const x of [8, 17, 28, 37]) p.rect(x, 14, 4, 20, '#b4c8ce').rect(x, 14, 1, 20, '#e0eef0'); p.poly([[3, 14], [24, 1], [45, 14]], '#98aeb6').rect(3, 13, 42, 2, '#b4c8ce').rect(21, 20, 8, 14, '#0e1a26').ell(24.5, 9, 2.5, 2.5, '#6fe0ff', true).line(8, 14, 10, 30, '#4f8a5a').line(39, 13, 38, 26, '#4f8a5a'); break;
    default: p = hotProp(kind, v); if (p instanceof HTMLCanvasElement) return p; if (!p) { p = new Pix(8, 8); p.rect(0, 0, 8, 8, '#ff00ff'); }
  }
  return p.outline().canvas();
}
const K = '#1b1226';
function cave(c, glow) { const p = new Pix(46, 44); p.poly([[2, 41], [6, 18], [16, 5], [28, 3], [38, 14], [43, 41]], c).ell(12, 20, 5, 4, tone(c, 0.12)).ell(34, 18, 6, 4, tone(c, 0.1)); p.poly([[13, 41], [14, 28], [22, 21], [30, 28], [31, 41]], '#120c14', true).ell(22, 36, 3, 2, glow, true); return p; }

// Cinderreach's own things
function hotProp(kind, v) {
  let p; const S = '#6f6674', B = '#d8a24a';
  switch (kind) {
    case 'emberbloom': p = new Pix(14, 14); p.line(6, 7, 6, 13, '#5a4a44'); for (let i = 0; i < 6; i++) p.ell(6.5 + Math.cos(i * 1.047) * 3.2, 5 + Math.sin(i * 1.047) * 3.2, 1.9, 1.9, i % 2 ? '#ff6a2c' : '#ffb340'); p.ell(6.5, 5, 1.4, 1.4, '#fff2b0', true); break;
    case 'plate': p = new Pix(16, 16); p.rect(1, 1, 14, 14, v ? '#ffcf5a' : '#8a7a70').rect(2, 2, 12, 12, v ? '#b8642c' : '#4a3f48').rect(5, 5, 6, 6, v ? '#ffcf5a' : '#6f6674').rect(7, 7, 2, 2, v ? '#ffffff' : '#4a3f48'); return p.canvas();
    case 'block': p = new Pix(16, 20); p.rect(0, 0, 16, 20, '#5f5460').rect(1, 1, 14, 11, '#a0929c').rect(1, 1, 14, 1, '#cfc2c8').rect(1, 1, 1, 11, '#cfc2c8').rect(1, 13, 14, 6, '#6f6270').rect(4, 4, 8, 5, '#8a7c88').rect(7, 3, 2, 7, '#cfc2c8').rect(4, 6, 8, 1, '#cfc2c8'); break;
    case 'lever': p = new Pix(16, 20); p.rect(3, 13, 10, 6, S).rect(3, 13, 10, 1, '#a89eac').line(7.5, 13, v ? 12 : 3, 5, '#a87844', 2).ell(v ? 12 : 3, 4, 2.6, 2.6, v ? '#7ee787' : '#e04a3a'); break;
    case 'gate': p = new Pix(16, 24); p.rect(0, 0, 16, 3, '#8a7a70').rect(0, 20, 16, 3, '#5f5460'); for (const x of [1, 5, 9, 13]) p.rect(x, 2, 2, 19, '#7a7084').rect(x, 2, 1, 19, '#b8aec4'); p.rect(0, 10, 16, 2, B); break;
    case 'jet': p = new Pix(16, 16); p.ell(7.5, 7.5, 6, 5, '#3a3240', true).ell(7.5, 7.5, 5, 4, '#6f6674', true).ell(7.5, 7.5, 3.4, 2.6, '#17101f', true).rect(4, 7, 8, 1, '#6f6674').rect(7, 5, 1, 5, '#6f6674'); return p.canvas();
    case 'cage': p = new Pix(26, 38); p.rect(1, 2, 24, 3, '#7a7084').rect(1, 33, 24, 3, '#5f5460'); for (const x of [2, 7, 12, 17, 22]) p.rect(x, 3, 1, 31, '#b8aec4').rect(x + 1, 3, 1, 31, '#5f5460'); p.rect(1, 18, 24, 1, '#7a7084'); return p.canvas();
    case 'egg': p = new Pix(38, 44); p.ell(18.5, 40, 16, 3, '#2a1a1e', true).ell(18.5, 22, 14, 19, '#ff8a3c').ell(18.5, 24, 11, 14, '#ffae5a'); for (const [x, y] of [[12, 14], [23, 11], [27, 22], [10, 27], [19, 21], [24, 32], [15, 35]]) p.ell(x, y, 2.4, 1.8, '#d8482a', true); p.ell(13, 12, 3, 4, '#fff2c0', true); for (const y of [16, 30]) p.line(4, y, 33, y + 2, '#5a5460', 2); break;
    case 'chime_t': case 'chime_u': case 'chime_v': case 'chime_w': { const [w, h, c] = { t: [12, 16, '#8a6a4a'], u: [5, 13, '#c8923a'], v: [7, 30, '#a8a2b6'], w: [6, 21, '#ffe27a'] }[kind.at(-1)], x = 8 - w / 2; p = new Pix(18, 34); p.rect(x, 32 - h, w, h, c).rect(x, 32 - h, Math.max(1, w >> 2), h, tone(c, 0.35)).rect(x + w - 1, 32 - h, 1, h, tone(c, -0.35)).rect(x - 1, 32 - h, w + 2, 2, tone(c, 0.2)).rect(x + 1, 38 - h, w - 2, 3, '#17101f').rect(x - 2, 31, w + 4, 2, '#5f5460'); break; }
    case 'slag': p = cave('#5f5058', '#ff8a3c'); p.rect(11, 26, 2, 15, '#7a4a28').rect(31, 26, 2, 15, '#7a4a28').rect(9, 24, 26, 3, '#8a5a34').poly([[34, 41], [39, 31], [45, 41]], '#8a7a70'); break;
    case 'vents': p = cave('#5a5a80', '#ffcf7a'); for (const [x, h] of [[6, 16], [11, 24], [33, 20], [38, 13]]) p.rect(x, 40 - h, 4, h, '#a8783a').rect(x, 40 - h, 1, h, '#ffcf7a').rect(x - 1, 39 - h, 6, 2, '#d8a24a'); break;
    case 'forge': p = new Pix(62, 60); p.rect(6, 26, 50, 31, '#5f4a48').rect(6, 26, 50, 3, '#8a6a5a').rect(6, 52, 50, 5, '#3a2c30'); for (const [x, h] of [[9, 24], [21, 17], [45, 22]]) p.rect(x, 26 - h, 8, h + 2, '#6f5a58').rect(x, 26 - h, 2, h, '#9a7a70').rect(x - 1, 25 - h, 10, 3, '#8a6a5a').ell(x + 4, 22 - h, 4, 2.6, '#c8bcc0'); p.rect(24, 36, 15, 21, '#2a1618').rect(26, 38, 11, 19, '#ff8a3c').rect(28, 42, 7, 15, '#ffe27a').rect(30, 36, 2, 21, '#2a1618').ell(31, 31, 4, 3.4, '#d8a24a'); for (const x of [11, 17, 44, 50]) p.rect(x, 36, 4, 7, '#ffb340').rect(x, 39, 4, 1, '#5f4a48'); break;
    case 'caldera': p = new Pix(76, 66); p.poly([[2, 63], [18, 30], [28, 10], [46, 10], [58, 32], [73, 63]], '#4a3a44').poly([[28, 10], [33, 14], [38, 9], [42, 14], [46, 10], [44, 18], [31, 18]], '#ffb340', true); for (const [a, b, c, d] of [[34, 16, 30, 32], [30, 32, 34, 46], [42, 16, 47, 34], [47, 34, 44, 50]]) p.line(a, b, c, d, '#ff6a2c', 3).line(a, b, c, d, '#ffcf5a'); p.poly([[29, 63], [30, 50], [37, 44], [44, 50], [45, 63]], '#170c12', true).ell(37, 59, 5, 2, '#ff8a3c', true); for (const [x, y, r] of [[34, 5, 5], [42, 3, 6], [38, 7, 4]]) p.ell(x, y, r, r * 0.6, '#6f6070'); break;
  }
  return p;
}

const icons = new Map();
/** A little cluster of houses for a town on the world map. */
export function townIcon(id, t) {
  let s = icons.get(id); if (s) return s;
  const p = new Pix(58, 46), hut = (x, y, w, h) => { p.rect(x + 1, y + h * 0.5, w - 2, h * 0.5, t.wall).rect(x + w - 3, y + h * 0.5, 2, h * 0.5, tone(t.wall, -0.25)); p.poly([[x - 1, y + h * 0.55], [x + w * 0.2, y], [x + w * 0.8, y], [x + w + 1, y + h * 0.55]], t.roof); p.rect(x + w / 2 - 2, y + h - 6, 4, 6, '#5a3820').rect(x + 3, y + h * 0.65, 3, 3, '#ffe49a').rect(x + w - 6, y + h * 0.65, 3, 3, '#ffe49a'); };
  hut(17, 1, 22, 24); hut(3, 13, 19, 22); hut(35, 12, 19, 23); p.rect(4, 37, 17, 5, '#a89a86').rect(36, 37, 17, 5, '#a89a86'); for (let x = 4; x < 53; x += 4) if (x < 20 || x > 35) p.rect(x, 35, 2, 3, '#c4b8a4'); p.rect(22, 26, 13, 16, tone('#a89a86', -0.1)).rect(25, 31, 7, 11, '#2a1a20').rect(27, 18, 1, 9, '#5a3820').poly([[28, 18], [35, 20], [28, 23]], '#e04a5a');
  s = p.outline().canvas(); icons.set(id, s); return s;
}
