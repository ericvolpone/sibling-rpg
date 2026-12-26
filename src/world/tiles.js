/** Tile and object ids plus the movement rules, shared by every map (and by scripts/check-world.mjs). */
export const T = {
  DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, MEADOW: 4, FERN: 5, ROCK: 6, SNOW: 7, MARSH: 8,
  ROAD: 9, BRIDGE: 10, STAIRS: 11, FACE: 12, CREEK: 13,
  FLOOR: 20, WALL: 21, PIT: 22, PLAZA: 23, VOID: 24, RUG: 25,
  LAVA: 26, ASH: 27, BASALT: 28, GLASS: 29, CRUST: 30,
};
export const O = { NONE: 0, TREE: 1, DENSE: 2, PEAK: 3, BOULDER: 4, LOG: 5, FLOWER: 6, TUFT: 7, FENCE: 8, CRYSTAL: 9, PILLAR: 10, CRATE: 11, LAMP: 12, FOUNTAIN: 13, SOLID: 14, PEBBLE: 15, STATUE: 16, STALL: 17 };

const SOLID_G = new Set([T.FACE, T.CREEK, T.WALL, T.PIT, T.VOID, T.LAVA]);
const SOLID_O = new Set([O.DENSE, O.PEAK, O.BOULDER, O.LOG, O.FENCE, O.CRYSTAL, O.PILLAR, O.CRATE, O.LAMP, O.FOUNTAIN, O.SOLID, O.STATUE, O.STALL]);
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export const inside = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
export const idx = (m, x, y) => y * m.w + x;

export function standable(m, x, y, swim = false) {
  if (!inside(m, x, y)) return false;
  const i = y * m.w + x;
  if (m.ground[i] === T.DEEP) return swim;
  return !SOLID_G.has(m.ground[i]) && !SOLID_O.has(m.obj[i]);
}
const ramp = (g) => g === T.STAIRS || g === T.BRIDGE;
/** Walking one tile: same height, or using stairs. */
export function canStep(m, x, y, dx, dy, swim = false) {
  const nx = x + dx, ny = y + dy;
  if (!standable(m, nx, ny, swim)) return false;
  const a = y * m.w + x, b = ny * m.w + nx;
  return m.height[a] === m.height[b] || ramp(m.ground[a]) || ramp(m.ground[b]);
}
const hoppable = (m, i) => m.ground[i] === T.CREEK || m.ground[i] === T.PIT || m.obj[i] === O.LOG || m.obj[i] === O.FENCE;
/**
 * Small jumps. Returns the number of tiles moved, or 0.
 *  - over a creek, pit, log or fence (2 tiles, both ways)
 *  - down a ledge (one way), only where you can walk back out: m.main marks that ground
 */
export function canHop(m, x, y, dx, dy, swim = false) {
  const ax = x + dx, ay = y + dy, bx = x + 2 * dx, by = y + 2 * dy;
  if (!inside(m, ax, ay)) return 0;
  const c = idx(m, x, y), a = idx(m, ax, ay);
  if (inside(m, bx, by) && standable(m, bx, by, swim)) {
    const b = idx(m, bx, by);
    if (hoppable(m, a) && m.height[c] === m.height[b]) return 2;
    if (m.ground[a] === T.FACE && dy === 1 && m.height[c] > m.height[b] && m.main?.[b]) return 2;
  }
  if (standable(m, ax, ay, swim) && m.height[c] > m.height[a] && m.main?.[a]) return 1;
  return 0;
}

/** Flood fill from a tile. hop: also use two-way hops. */
export function flood(m, sx, sy, { hop = false, swim = false, ledge = false } = {}) {
  const seen = new Uint8Array(m.w * m.h), q = [[sx, sy]];
  seen[idx(m, sx, sy)] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of Object.values(DIRS)) {
      let n = canStep(m, x, y, dx, dy, swim) ? 1 : 0;
      if (!n && hop) {
        const k = canHop(m, x, y, dx, dy, swim);
        if (k === 2 && (ledge || hoppable(m, idx(m, x + dx, y + dy)))) n = 2; else if (k === 1 && ledge) n = 1;
      }
      if (!n) continue;
      const nx = x + dx * n, ny = y + dy * n, i = idx(m, nx, ny);
      if (!seen[i]) { seen[i] = 1; q.push([nx, ny]); }
    }
  }
  return seen;
}
