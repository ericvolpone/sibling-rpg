/**
 * Hand-built dungeons with puzzles, and the rules of those puzzles. No drawing here: the field plays these,
 * and scripts/check-story.mjs solves every one of them to prove it can be done.
 *
 * Map letters:  # wall   . floor   , pit (hop)   ~ lava   " slick glass (you slide)   r rug
 *   S way in   E, F ways out   @ crystal   $ chest   o block   _ plate   1-9 lever   A-D gate   a-e lava channel
 *   t u v w chimes, in song order   j k steam jets, taking turns   i pillar   x crate   ? sign   ! a scene starts here   N M someone (or something)
 *
 * Conditions (gates open, channels cool, when all of these hold):
 *   on/off: levers   xor: [levers, 0|1]   plates: every plate covered   song: chimes rung in order   scene: that scene is over   road: the road you chose
 */
import { T, O, idx, inside, standable, canStep, canHop, DIRS } from './tiles.js';

const COOL = { floor: '#4d4048', wall: '#2c2330' }, HOT = { floor: '#5a3a36', wall: '#33201f' }, GREY = { floor: '#565058', wall: '#2b2730' }, DAMP = { floor: '#46596a', wall: '#1f3040' }, FINE = { floor: '#6a4a3a', wall: '#3a2226' };
/** A boss room with a quiet place to heal in front of it. */
const arena = (o) => ({ ...o, map: ['######################', '####..............####', '###......E.........###', '###................###', '###~~~..rrrrrr..~~~###', '###~~~..rrNrrr..~~~###', '###~~~..rrrrrr..~~~###', '###................###', '####..............####', '##########..##########', '#######........#######', '#######.@....$.#######', '#######........#######', '#######...S....#######', '######################'] });

export const DELVES = {
  slag: { name: 'The Slagworks', lv: 30, table: 'slag', zones: {
    yard: { title: 'The Loading Yard', ...COOL, to: { E: 'slag:drifts' }, loot: [['megapotion', 2], ['g:sword6', 'g:wand6', 'g:bow6']],
      sign: 'YARD RULES: Every lever moves more than one gate. If you’re stuck, go back and pull the first one again.',
      hint: 'Each lever moves more than one gate. Watch which ones swing. A lever you’ve already pulled may need pulling back.',
      gates: { A: { on: '1' }, B: { xor: ['12', 0] }, C: { xor: ['23', 0] }, D: { off: '1', on: '3' } },
      map: [
        '################################',
        '###......#############.......###',
        '###..$...#############...E...###',
        '###......#############.......###',
        '###......#############.......###',
        '#####D#########.$.#######C######',
        '#####.#########...#######.######',
        '##.........###.......##........#',
        '##.........###.......##........#',
        '##..1......###..2....##..3.....#',
        '##.........A.........B.........#',
        '##........x###.......##........#',
        '##.........###.......##........#',
        '##.........###x.....x##x.......#',
        '######.#########################',
        '######.#########################',
        '###.......######################',
        '###...?...######################',
        '###.......######################',
        '###...S...######################',
        '################################'] },
    drifts: { title: 'The Drifts', ...HOT, to: { E: 'slag:den' }, loot: [['hiether', 2], ['gold', 1200]], N: 'lift',
      sign: 'Nan Ashby’s law: shove a rock in it, and walk on the rock.',
      hint: 'Push a block into lava and it cools into a stepping stone. Where the lava is two wide, you’ll need two in the same column. Blocks can’t be pulled.',
      gates: { A: { scene: 'lift' } },
      map: [
        '##########################',
        '##########.....###########',
        '##########..E..###########',
        '##########.....###########',
        '############A#############',
        '########.........#########',
        '########...N.....###...###',
        '########.........###.$.###',
        '########..............####',
        '####~~~~~~~~~~~~~#########',
        '####~~~~~~~~~~~~~#########',
        '####.............#########',
        '####..o..o.......##...####',
        '####.................$.###',
        '####......o......##...####',
        '####.............#########',
        '########.#################',
        '###~~~~~~~~~~#############',
        '####.........#############',
        '####...o..o..#############',
        '####..?......#############',
        '####....S....#############',
        '##########################'] },
    den: arena({ title: 'The Hound’s Den', ...HOT, N: 'hound', to: { E: 'out' }, loot: [['megapotion', 2]] }),
  } },

  vents: { name: 'The Singing Vents', lv: 30, table: 'vents', zones: {
    steam: { title: 'The Steamway', ...GREY, to: { E: 'vents:choir' }, loot: [['g:sword6', 'g:wand6', 'g:bow6']],
      sign: 'Scratched into the wall: “They take turns. Go when the first one stops. RUN.”',
      hint: 'The jets take turns. Wait beside the first one, go the moment it stops, and hold run (or keep the stick pushed).',
      map: [
        '############################',
        '####.......########......###',
        '####...E...########..$...###',
        '####.......########......###',
        '#######.#############k######',
        '#######j#############j######',
        '#######.#############k######',
        '###.......jkj.kjk.........##',
        '###.......#######.........##',
        '###.......#######.........##',
        '####################j#######',
        '####################k#######',
        '####################.#######',
        '###......................###',
        '###..?...~~~~~~~~~~......###',
        '###......~~~~~~~~~~......###',
        '######S#####################',
        '############################'] },
    choir: { title: 'The Choir', ...COOL, to: { E: 'vents:throat' }, loot: [['megapotion', 2]], N: 'renn', '!': 'renn',
      sign: 'Four pipes, and a verse worn almost smooth: “The deep one starts it. The small one’s next. The tall one answers. The bright one’s best.”',
      hint: 'Play the four pipes in order: deep, small, tall, bright. A wrong note starts the song over.',
      gates: { A: { song: true } },
      map: [
        '##########################',
        '#########.......##########',
        '#########...E...##########',
        '#########.......##########',
        '############A#############',
        '####..................####',
        '####..t............v..####',
        '####........?.........####',
        '####...~~~~~..~~~~~...####',
        '####...~~~~~..~~~~~...####',
        '####.......j..k.......####',
        '####..w............u..####',
        '####..................####',
        '############.#############',
        '############!#############',
        '###....$##.....###########',
        '###........N...###########',
        '#########......###########',
        '############S#############',
        '##########################'] },
    throat: arena({ title: 'The Throat', ...COOL, N: 'choir', to: { E: 'out' }, loot: [['hiether', 2]] }),
  } },

  forge: { name: 'The Great Forge', lv: 33, table: 'forge', zones: {
    gate: { title: 'The Gatehouse', ...FINE, to: { E: 'forge:cast' }, loot: [['g:plate6', 'g:robe6', 'g:garb6']],
      sign: 'DELIVERIES: Set crates on the floor plates. Both plates. BOTH. This means you, Tavish.',
      hint: 'Slide a block onto each floor plate to open the first gate. Upstairs, one lever opens the side hall and the other needs the first one put back.',
      gates: { A: { plates: true }, B: { off: '1', on: '2' }, C: { on: '1' } },
      map: [
        '##############################',
        '####.......###################',
        '####...E...###################',
        '####.......#######........####',
        '#######B##########..$.....####',
        '####.......#######........####',
        '####.......C..............####',
        '####..1....#######...2....####',
        '####.......#######........####',
        '#######A######################',
        '###............###############',
        '###..o....o....###############',
        '###......#.....###############',
        '###.._......_..###############',
        '###..#..o......###############',
        '###...?........###############',
        '#######S######################',
        '##############################'] },
    flues: { title: 'The Old Flues', ...GREY, to: { E: 'forge:cast' }, loot: [['g:plate6', 'g:robe6', 'g:garb6']], slides: [[5, 9, 11, 9, 4101]],
      sign: 'Kindle’s handwriting, from when she was small: “SOOT IS SLIPERY. aim for the piller.”',
      hint: 'You slide on the shiny soot until something stops you. Aim for the pillars, and work backward from the way out.',
      map: [
        '#######################',
        '######.........########',
        '######....E..$.########',
        '######.........########',
        '##########j############',
        '##########k############',
        '##########.############',
        '#####...........#######',
        '##########.############',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#####"""""""""""#######',
        '#########.#############',
        '#####...........#######',
        '#####..?........#######',
        '#########S#############',
        '#######################'] },
    hall: { title: 'Oule’s Dining Hall', ...FINE, to: { E: 'forge:cast' }, loot: [['g:plate6', 'g:robe6', 'g:garb6']], N: 'dinner', calm: true, hint: 'Talk to Oule at the head of the table.',
      gates: { A: { scene: 'dinner' } },
      map: [
        '#########################',
        '#########.......#########',
        '#########...E.$.#########',
        '#########.......#########',
        '############A############',
        '####.................####',
        '####.i....rrrrr....i.####',
        '####......rrNrr......####',
        '####......rrrrr......####',
        '####.i....rrrrr....i.####',
        '####......rrrrr......####',
        '####.i....rrrrr....i.####',
        '####.................####',
        '############S############',
        '#########################'] },
    cast: { title: 'The Casting Floor', ...HOT, to: { E: 'forge:crucible' }, loot: [['g:lens2'], ['megapotion', 3]], N: 'twins', M: 'wick', '!': 'wick',
      hint: 'Each valve cools one channel and heats another. The way you came isn’t always the way back. Try leaving the second valve as you found it once the third is open.',
      gates: { A: { scene: 'twins' } }, chans: { a: { on: '1' }, b: { on: '2' }, c: { on: '3', off: '2' }, d: { on: '3' }, e: { on: '1', off: '2' } },
      map: [
        '################################',
        '###.....~~~~~~~~~~~~~~~#.....###',
        '###..$..~~~~~~~~~~~~~~~#..E..###',
        '###.....~~~~~~~~~~~~~~~#.....###',
        '#####e~~~~~~~~~~~~~~~~~####A####',
        '#####e~~~~~~~~~~~~~~~~~~~~....##',
        '#####e~~~~~~~~~~~~~~~~~~~~....##',
        '###.......~~~~~~......~~~~....##',
        '###.......~~~~~~......~~~~..N.##',
        '###..2....bbbbbb..3...cccc....##',
        '###.......~~~~~~......~~~~....##',
        '###.......~~~~~~......~~~~....##',
        '#####a~~~~~~~~~~~~~d~~~~~~~~~~##',
        '#####a~~~~~~~~~~~~~d~~~~~~~~~~##',
        '#####a~~~~~~~~~~~~~d~~~~~~~~~~##',
        '###....................~~~~~~~##',
        '###..1................$~~~~~~~##',
        '###....................~~~~~~~##',
        '###########.####################',
        '###########!####################',
        '#######.........################',
        '#######....M....################',
        '#######...S.....################',
        '################################'] },
    crucible: arena({ title: 'The Crucible', ...HOT, N: 'crucible', to: { E: 'out' }, loot: [['megapotion', 3]] }),
  } },

  caldera: { name: 'Mount Sear', lv: 36, table: 'caldera', zones: {
    stair: { title: 'The Obsidian Stair', ...COOL, to: { E: 'caldera:cold', F: 'caldera:burn' }, loot: [['g:plate7', 'g:robe7', 'g:garb7'], ['hiether', 3]], N: 'colossus', '!': 'fork', slides: [[4, 22, 13, 10, 777], [4, 35, 13, 10, 5150]],
      sign: 'Carved by pilgrims: “The glass does not want you to fall. It only wants you to keep going.”',
      hint: 'You slide on black glass until something stops you. Aim for the pillars, and work backward from the way out.',
      gates: { A: { road: 'cold' }, B: { road: 'burn' }, C: { scene: 'colossus' } },
      map: [
        '#######################',
        '##.....#######.....####',
        '##..E..#######..F..####',
        '##.....#######.....####',
        '####A############B#####',
        '####...............####',
        '####...............####',
        '##########!############',
        '##########.############',
        '##########C############',
        '####.............######',
        '####.............######',
        '####......N......######',
        '####.............######',
        '####.@...........######',
        '##########.############',
        '##########.############',
        '#####...........#######',
        '#####.....$.....#######',
        '#####...........#######',
        '#########.#############',
        '#########.#############',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '############.##########',
        '######..............$##',
        '###########.###########',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '####"""""""""""""######',
        '########.##############',
        '####.........##########',
        '####...?.....##########',
        '########S##############',
        '#######################'] },
    cold: { title: 'The Cold Road', ...DAMP, to: { E: 'caldera:heart' }, loot: [['g:sword7', 'g:wand7', 'g:bow7'], ['megapotion', 4]], N: 'remnant',
      hint: 'First, a block into the lava. Then a block on each of the three plates. Think about which side you’ll need to stand on for the last push.',
      gates: { A: { plates: true }, B: { scene: 'remnant' } },
      map: [
        '############################',
        '##########.......###########',
        '##########...E...###########',
        '##########.......###########',
        '#############B##############',
        '########...........#########',
        '########.....N.....#########',
        '########..@........#########',
        '#############A##############',
        '####....................####',
        '####.._....#....#...._..####',
        '####.......o....o.......####',
        '####....#..........#....####',
        '####.......o............####',
        '####..$..#....._...#..$.####',
        '####....................####',
        '############~~##############',
        '####....................####',
        '####......o.....x.......####',
        '####....................####',
        '############S###############',
        '############################'] },
    burn: { title: 'The Burning Road', ...HOT, to: { E: 'caldera:heart' }, loot: [['g:sword7', 'g:wand7', 'g:bow7'], ['megapotion', 4]], N: 'cinders',
      sign: 'Three valves. The left one opens the right-hand road. The right one opens the left-hand road. The middle one opens the mountain, but only while the right one is open and the left one sleeps.',
      hint: 'Run the steam to the right valve and open it. Then run back around to the left side, cross the bridge, and pull the middle one. Leave the left valve alone.',
      gates: { B: { scene: 'cinders' } }, chans: { a: { on: '23', off: '1' }, b: { on: '2' }, c: { on: '1' }, d: { on: '3' } },
      map: [
        '##############################',
        '###########.......############',
        '###########...E...############',
        '###########.......############',
        '##############B###############',
        '########............##########',
        '########......N.....##########',
        '########..@.........##########',
        '##############a###############',
        '##############a###############',
        '###.....~~~~.....~~~~.....####',
        '###..1..bbbb.....cccc..2..####',
        '###.....~~~~.....~~~~.....####',
        '###$....~~~~..3..~~~~....$####',
        '#####j########.########j######',
        '#####k########d########k######',
        '#####j########d########j######',
        '###.......................####',
        '###....?..................####',
        '###.......................####',
        '##############S###############',
        '##############################'] },
    heart: arena({ title: 'The Heart of the Mountain', ...HOT, N: 'heart', to: { E: 'out' }, loot: [['salts', 5]] }),
  } },
};
export const CHIMES = { t: 'the deep pipe', u: 'the small pipe', v: 'the tall pipe', w: 'the bright pipe' };
/** Pillars for the sliding rooms: found by scripts/find-slides.mjs, which looks for rooms that need the most thought. */
const PILLARS = {"777":[[10,2],[2,6],[3,0],[2,2],[6,1],[7,3],[12,2]],"4101":[[4,3],[7,3],[5,7],[0,2],[8,1],[3,0],[6,1]],"5150":[[3,9],[6,0],[9,4],[3,8],[3,2],[0,7],[12,6]]};
export const pillars = PILLARS;

const cache = {};
export const isDelve = (id) => !!DELVES[id.split(':')[0]]?.zones[id.split(':')[1]];
export function delve(id) { return (cache[id] ??= build(id)); }
export function build(id) {
  const [place, zone] = id.split(':'), D = DELVES[place], Z = D.zones[zone], h = Z.map.length, w = Math.max(...Z.map.map((r) => r.length)), n = w * h;
  const m = { id, dungeon: place, delve: true, zoneId: zone, w, h, ground: new Uint8Array(n).fill(T.WALL), obj: new Uint8Array(n), height: new Uint8Array(n), entities: [], theme: { name: D.name, floor: Z.floor, wall: Z.wall, title: Z.title }, def: Z, lv: D.lv, table: D.table, at: {} };
  const P = (m.P = { gates: [], chans: [], plates: [], blocks: [], jets: [], fixed: new Set() }); let chest = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = Z.map[y][x] ?? '#', i = y * w + x; if (c === '#') continue; m.ground[i] = T.FLOOR;
    const put = (kind, o = {}, solid = true) => { m.entities.push({ kind, x, y, ...o }); if (solid) P.fixed.add(i); };
    if (c === '~') m.ground[i] = T.LAVA; else if (c === ',') m.ground[i] = T.PIT; else if (c === '"') m.ground[i] = T.GLASS; else if (c === 'r') m.ground[i] = T.RUG;
    else if (c === 'S') { m.at.S = m.spawn = { x, y }; put('stairs', { to: 'back' }); } else if (c === 'E' || c === 'F') { m.at[c] = { x, y }; m.exit ??= { x, y }; put('stairs', { to: 'on', go: Z.to[c] }); }
    else if (c === '@') put('crystal', { id: 'crystal' }); else if (c === '$') put('chest', { id: `${place}_${zone}_${chest}`, loot: Z.loot[chest++ % Z.loot.length] });
    else if (c === 'o') { P.blocks.push([x, y]); } else if (c === '_') { P.plates.push(i); put('plate', {}, false); }
    else if (/[1-9]/.test(c)) put('lever', { id: c }); else if (/[A-D]/.test(c)) { P.gates.push({ i, c: Z.gates[c] }); P.fixed.add(i); put('gate', { gate: i }, false); }
    else if (/[a-e]/.test(c)) { P.chans.push({ i, c: Z.chans[c] }); m.ground[i] = T.LAVA; }
    else if (/[t-w]/.test(c)) put('chime', { id: c }); else if (c === 'j' || c === 'k') { P.jets.push(i); put('jet', { phase: c === 'j' ? 0 : 0.5 }, false); P.fixed.add(i); }
    else if (c === 'i') m.obj[i] = O.PILLAR; else if (c === 'x') m.obj[i] = O.CRATE; else if (c === '?') put('sign', { text: Z.sign, title: 'Sign' });
    else if (c === '!') { put('trig', { scene: Z['!'] }, false); P.fixed.add(i); } else if (c === 'N' || c === 'M') { m.ground[i] = Z.map[y][x - 1] === 'r' ? T.RUG : T.FLOOR; put('scene', { scene: Z[c] }, false); P.fixed.add(i); }
  }
  for (const [x0, y0, sw, , seed] of Z.slides || []) for (const [px, py] of PILLARS[seed] || []) m.obj[(y0 + py) * w + x0 + px] = O.PILLAR, void sw;
  m.base = m.ground.slice(); return m;
}

// ------------------------------------------------------------------ puzzle state: plain data, saved with the game
export const freshState = (m) => ({ lv: '', bl: m.P.blocks.map((b) => [...b]), fill: [], song: 0 });
const SONG = 'tuvw', isOn = (st, l) => st.lv.includes(l);
/** done(sceneId): is that scene over?  road: which way the story went. */
export function holds(m, st, c, done, road) {
  if (c.on && ![...c.on].every((l) => isOn(st, l))) return false;
  if (c.off && [...c.off].some((l) => isOn(st, l))) return false;
  if (c.xor && [...c.xor[0]].filter((l) => isOn(st, l)).length % 2 !== c.xor[1]) return false;
  if (c.plates && !m.P.plates.every((i) => st.bl.some(([x, y]) => idx(m, x, y) === i))) return false;
  if (c.song && st.song < SONG.length) return false;
  if (c.scene && !done(c.scene)) return false;
  if (c.road && road !== c.road) return false;
  return true;
}
/** Work out the floor and which gates are shut. Returns the tiles whose ground changed. */
export function settle(m, st, done, road) {
  const changed = [], set = (i, g) => { if (m.ground[i] !== g) { m.ground[i] = g; changed.push(i); } };
  for (const { i, c } of m.P.chans) set(i, holds(m, st, c, done, road) ? T.CRUST : T.LAVA);
  for (let i = 0; i < m.ground.length; i++) if (m.base[i] === T.LAVA && !m.P.chans.some((q) => q.i === i) || m.base[i] === T.PIT) set(i, st.fill.includes(i) ? T.CRUST : m.base[i]);
  m.shut = new Set(m.P.gates.filter((q) => !holds(m, st, q.c, done, road)).map((q) => q.i)); return changed;
}
export const blockAt = (st, x, y) => st.bl.findIndex(([a, b]) => a === x && b === y);
/** Shove the block at (x, y). Returns 'move', 'sink' or null, and changes st. */
export function push(m, st, x, y, dx, dy) {
  const k = blockAt(st, x, y), nx = x + dx, ny = y + dy; if (k < 0 || !inside(m, nx, ny)) return null;
  const i = idx(m, nx, ny), g = m.ground[i]; if (m.P.fixed.has(i) || m.obj[i] || blockAt(st, nx, ny) >= 0) return null;
  if (g === T.LAVA || g === T.PIT) { st.bl.splice(k, 1); st.fill.push(i); return 'sink'; }
  if (![T.FLOOR, T.CRUST, T.RUG].includes(g)) return null; st.bl[k] = [nx, ny]; return 'move';
}
export function lever(st, id) { st.lv = isOn(st, id) ? st.lv.replace(id, '') : [...st.lv, id].sort().join(''); }
/** Ring a chime. Returns how far into the song we are (0: wrong note). */
export function ring(st, id) { if (st.song >= SONG.length) return st.song; st.song = SONG[st.song] === id ? st.song + 1 : SONG[0] === id ? 1 : 0; return st.song; }
/** Would standing on this slick tile carry you onward in this direction? */
export const slides = (m, x, y) => !!m.delve && m.ground[idx(m, x, y)] === T.GLASS;
export { standable, canStep, canHop, DIRS };
