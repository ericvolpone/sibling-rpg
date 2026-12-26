/** Finds pillar layouts for the sliding rooms that take real thought but can never trap you. Prints PILLARS for src/world/delves.js. */
import { DELVES } from '../src/world/delves.js';
import { mulberry } from '../src/core/rng.js';
const D = [[0, -1], [0, 1], [-1, 0], [1, 0]], out = {};
for (const d of Object.values(DELVES)) for (const Z of Object.values(d.zones)) for (const [x0, y0, w, h, seed] of Z.slides || []) {
  if (![...Array(h).keys()].every((y) => Z.map[y0 + y].slice(x0, x0 + w) === '"'.repeat(w))) throw Error(`slide room ${seed} is off: ${Z.map[y0]}`);
  const inCol = [...Array(w).keys()].find((x) => Z.map[y0 + h][x0 + x] !== '#'), outCol = [...Array(w).keys()].filter((x) => Z.map[y0 - 1][x0 + x] !== '#');
  const goal = outCol.length > 1 ? null : outCol[0]; if (goal === null || goal === undefined) throw Error(`exit of ${seed}`);
  const rnd = mulberry(seed); let best = null;
  for (let t = 0; t < 60000; t++) {
    const N = 7 + Math.floor(rnd() * 7), p = new Set(); while (p.size < N) p.add(Math.floor(rnd() * w * h));
    if (p.has((h - 1) * w + inCol)) continue;
    const slide = (x, y, [dx, dy]) => { for (;;) { const X = x + dx, Y = y + dy; if (Y < 0 && X === goal) return 'out'; if (Y >= h && X === inCol) return 'in'; if (X < 0 || Y < 0 || X >= w || Y >= h || p.has(Y * w + X)) return y * w + x; x = X; y = Y; } };
    const s = slide(inCol, h, D[0]), dist = new Map([[s, 1]]), q = [s], back = new Map(); let win = 0; if (s === 'out') continue;
    for (const c of q) for (const d of D) { const r = slide(c % w, (c / w) | 0, d); if (r === 'in') continue; (back.get(r) || back.set(r, []).get(r)).push(c); if (r === 'out') { win ||= dist.get(c) + 1; continue; } if (!dist.has(r)) { dist.set(r, dist.get(c) + 1); q.push(r); } }
    if (!win) continue; const ok = new Set(['out']), z = ['out']; for (const c of z) for (const b of back.get(c) || []) if (!ok.has(b)) { ok.add(b); z.push(b); }
    if (![...dist.keys()].every((k) => ok.has(k))) continue; // somewhere you could get stuck
    const score = -Math.abs(win - (seed === 4101 ? 6 : seed === 5150 ? 7 : 9)) * 10 + Math.min(dist.size, 24) - N * 0.5; if (!best || score > best.score) best = { score, win, n: dist.size, p: [...p].map((i) => [i % w, (i / w) | 0]) };
  }
  out[seed] = best.p; console.error(seed, `${best.win} slides, ${best.n} stops`);
}
console.log(`const PILLARS = ${JSON.stringify(out)};`);
