/** Towns: layout, buildings and the people in them. */
import { T, O, idx } from './tiles.js';
import { mulberry } from '../core/rng.js';
import { PEOPLE } from '../story/ember.js';

const L = (skin, hair, hairStyle, top, bottom, o = {}) => ({ skin, hair, hairStyle, top, bottom, ...o });
const A = '#f0c8a0', B = '#c98d63', C = '#8a5a3c', D = '#e8b48c';
const inn = (x, y, o) => ({ x, y, w: 5, kind: 'inn', ...o }), shop = (x, y, o) => ({ x, y, w: 5, kind: 'shop', ...o }), home = (x, y, o) => ({ x, y, w: 4, kind: 'home', ...o });

export const TOWNS = {
  stonehearth: {
    name: 'Stonehearth', ground: T.GRASS, tree: O.DENSE, roof: '#a2543c', wall: '#b9a88c', center: O.STATUE, seed: 1, hero: 'eric',
    houses: [inn(4, 5, { label: 'The Warm Boot Inn' }), shop(24, 5, { label: 'Dagna’s Forge & Goods' }), home(12, 4, { label: 'Eric’s Place', own: 'eric', lines: ['Eric’s place. A rack of swords, a rack of black t-shirts, and one very good chair.'] }), home(4, 17, { lines: ['Someone has carved “NO WOLVES” into the door.'] }), home(25, 17, { lines: ['It smells like stew. You are not invited to the stew.'] })],
    npcs: [
      { id: 'hilda', name: 'Forewoman Hilda', x: 18, y: 10, look: L(B, '#5a3320', 'bun', '#c97b2c', '#4a4038'), quest: (g) => (g.hero === 'eric' ? 'q_eric' : null), lines: (g) => (g.quests.q_eric === 'done' ? ['Quarry’s back to work. We named a rock after you. It’s a good rock.'] : ['Quarry’s closed. On account of the teeth.', 'Talk to Eric, if you want to help. He’s by the statue, being tall.']) },
      { id: 'eric', name: 'Eric', x: 15, y: 11, hero: 'eric', quest: () => 'q_eric' },
      { id: 'bram', name: 'Shepherd Bram', x: 8, y: 15, wander: 2, look: L(A, '#b8b2a6', 'hat', '#6b7a4a', '#5b4a35', { beard: 2 }), quest: () => 'q_wolves', lines: () => ['Eighteen sheep. I count them to stay AWAKE.'] },
      { id: 'dagna', name: 'Smith Dagna', x: 23, y: 11, look: L(C, '#2a1c18', 'short', '#7a3b2e', '#3a3a44'), quest: () => 'q_ore', lines: () => ['New stock comes in whenever your party grows. Funny how that works.'] },
      { id: 'pebble', name: 'Pebble', x: 11, y: 19, wander: 3, kid: true, look: L(D, '#8a4a22', 'short', '#4a90a4', '#6b5a48'), lines: () => ['Did you know you can HOP? Creeks, fences, logs, little pits. Even off ledges!', 'My mom says stop hopping off ledges.'] },
      { id: 'orrin', name: 'Old Orrin', x: 20, y: 18, wander: 1, look: L(A, '#dcdcdc', 'bald', '#6a5a7a', '#4a4a4a', { beard: 3 }), lines: () => ['A Taunt keeps the beasts looking at you. An Oath lets you take the hurt for your friends.', 'Use both, and you’ll be sore, but nobody else will be.'] },
    ],
  },
  fernveil: {
    name: 'Fernveil', ground: T.FERN, tree: O.DENSE, roof: '#4b5fa8', wall: '#cfc7dc', center: O.FOUNTAIN, seed: 2, hero: 'shane',
    houses: [inn(24, 4, { label: 'The Dewdrop Inn' }), shop(4, 5, { label: 'Wands, Robes & Sundries' }), home(12, 5, { label: 'Shane’s Studio', own: 'shane', lines: ['Shane’s studio. Everything is at a right angle. The lamp is imported.'] }), home(5, 17, { lines: ['The door is painted with ferns. The mat is a fern. The knocker is a fern.'] }), home(24, 17, { label: 'Fernveil Library', lines: ['A sign: “Quiet please. The books are listening.”'] })],
    npcs: [
      { id: 'thimble', name: 'Archivist Thimble', x: 18, y: 10, look: L(A, '#d8d2c8', 'long', '#5a3f7a', '#3a2f4a', { glasses: true, skirt: true }), quest: (g) => (g.hero === 'shane' && g.quests.q_shane !== 'done' ? 'q_shane' : 'q_warden'), lines: () => ['Do return your books.'] },
      { id: 'shane', name: 'Shane', x: 15, y: 11, hero: 'shane', quest: () => 'q_shane' },
      { id: 'moth', name: 'Moth the Painter', x: 9, y: 15, wander: 1, look: L(D, '#c04a6a', 'long', '#e8e2d0', '#5a6a8a'), quest: () => 'q_spiders', lines: () => ['Ferns are very forgiving subjects. They never ask how it’s going.'] },
      { id: 'sorrel', name: 'Sorrel', x: 21, y: 16, wander: 3, look: L(C, '#1f1a18', 'short', '#3f7a5a', '#2f3a3a'), lines: () => ['Fire on the plants, ice on the wisps, lightning on anything with wings or fins.', 'Watch for the word WEAK. That’s the good word.'] },
      { id: 'tansy', name: 'Tansy', x: 11, y: 19, wander: 3, kid: true, look: L(B, '#3a2418', 'long', '#d8a53a', '#7a4a6a', { skirt: true }), lines: () => ['The glowing stones on the roads? Touch one and you can always come back to it!'] },
      { id: 'elm', name: 'Professor Elm', x: 27, y: 14, look: L(A, '#8a8a8a', 'bald', '#7a5a3a', '#4a3a2a', { glasses: true, beard: 2 }), lines: () => ['Standing stones out in the wild give a talent point to whoever finds them. Seven, by my count.', 'My count may be off. I was running at the time.'] },
    ],
  },
  bloomhaven: {
    name: 'Bloomhaven', ground: T.MEADOW, tree: O.DENSE, roof: '#c2566b', wall: '#efe2c8', center: O.FOUNTAIN, seed: 3, hero: 'melissa',
    houses: [inn(4, 4, { label: 'The Napping Hare Inn' }), shop(24, 5, { label: 'Bows, Blooms & Bandages' }), home(12, 5, { label: 'Melissa’s Cottage', own: 'melissa', lines: ['Melissa’s cottage. Dried flowers on every beam, and a small dent in the cushion shaped like a fox.'] }), home(4, 17, { label: 'Odette’s Bakery', lines: ['It smells unbelievable in here.'] }), home(25, 17, { lines: ['The flower boxes have flower boxes.'] })],
    npcs: [
      { id: 'juniper', name: 'Granny Juniper', x: 18, y: 10, look: L(D, '#e6e0da', 'bun', '#8a4a7a', '#5a4a6a', { glasses: true, skirt: true }), quest: (g) => (g.hero === 'melissa' ? 'q_melissa' : null), lines: (g) => (g.quests.q_melissa === 'done' ? ['Pip ate eleven biscuits. I’ve never been prouder.'] : ['Melissa’s by the fountain, poor dear. Her fox has gone missing.']) },
      { id: 'melissa', name: 'Melissa', x: 15, y: 11, hero: 'melissa', quest: () => 'q_melissa' },
      { id: 'odette', name: 'Odette the Baker', x: 9, y: 21, look: L(A, '#c9862c', 'bun', '#f0ead8', '#b05a5a', { skirt: true }), quest: () => 'q_honey', lines: () => ['Honey cakes! Fresh! Suspiciously fresh!'] },
      { id: 'linden', name: 'Linden', x: 22, y: 15, wander: 3, look: L(B, '#4a2f1c', 'short', '#7a9a4a', '#5a4a3a', { beard: 1 }), lines: () => ['Herbs grow all over the open country. Pick them as you go and you’ll hardly need potions.'] },
      { id: 'clover', name: 'Clover', x: 12, y: 18, wander: 3, kid: true, look: L(A, '#d8a03a', 'long', '#e07a9a', '#e8e0d0', { skirt: true }), lines: () => ['Melissa can shoot an apple off a fence from REALLY far. She said not to ask her to do people.'] },
      { id: 'reed', name: 'Ferrier Reed', x: 26, y: 13, look: L(C, '#2a2220', 'hat', '#4a7a9a', '#3a3a3a'), lines: () => ['River’s shallow near the banks. You can wade that much. The dark water’s deep, though. You’d need to really swim.'] },
    ],
  },
  crossways: {
    name: 'Crossways', ground: T.GRASS, tree: O.DENSE, roof: '#5f7f4a', wall: '#d9c8a4', center: O.STATUE, seed: 4,
    houses: [inn(4, 5, { label: 'The Fourth Road Inn' }), shop(25, 5, { label: 'Crossways Market' }), home(14, 4, { w: 6, label: 'Town Hall', lines: ['A map of the world covers one wall. Someone has drawn a sea serpent wherever they got bored.'] }), home(4, 17, { label: 'Post Office', lines: ['Sacks of letters. Most are addressed to “Mom”.'] }), home(25, 17, { label: 'Guardhouse', lines: ['Wanted posters. All the bandits drew their own.'] })],
    npcs: [
      { id: 'odalys', name: 'Mayor Odalys', x: 18, y: 10, look: L(C, '#1c1614', 'bun', '#a83a4a', '#2a2a3a', { skirt: true }), quest: () => 'q_king', lines: (g) => (g.quests.q_king === 'done' ? ['The sculptor wants to know: beard, glasses, fox. Did she miss anything?'] : ['Welcome to Crossways!']) },
      { id: 'pim', name: 'Postmaster Pim', x: 9, y: 21, look: L(D, '#7a4a2a', 'hat', '#3a5a9a', '#2a3a5a', { glasses: true }), quest: () => 'q_letter', lines: () => ['Neither snow nor rain nor wolves. Well. Sometimes wolves.'] },
      { id: 'vex', name: 'Captain Vex', x: 24, y: 15, look: L(B, '#3a2a22', 'short', '#4a5a7a', '#3a3a44'), quest: () => 'q_bandits', lines: () => ['Roads are safer than the brush. Stick to them when you’re hurting.'] },
      { id: 'tobias', name: 'Tobias the Climber', x: 10, y: 14, look: L(A, '#a85a2a', 'short', '#c8702a', '#4a4a3a', { beard: 2 }), quest: () => 'q_wyrm', lines: () => ['One day I’ll go all the way up. Or halfway again.'] },
      { id: 'nell', name: 'Nell', x: 21, y: 19, wander: 3, kid: true, look: L(D, '#2a1a14', 'long', '#8a6ac0', '#4a4a6a', { skirt: true }), lines: () => ['If a monster is standing still by a treasure, it’s a TOUGH one. I counted six in the whole world!'] },
      { id: 'garrow', name: 'Garrow', x: 13, y: 16, wander: 2, look: L(B, '#6a6a6a', 'short', '#6a5a4a', '#3a3230', { beard: 3 }), lines: () => ['Defend isn’t just for cowards. You take half and your next turn comes sooner.', 'Watch the order bar at the top. It tells you who’s next.'] },
      { id: 'sable', name: 'Sable', x: 22, y: 11, sable: true, when: (g) => g.quests.q_king === 'done', look: L(C, '#2a2430', 'hat', '#5a4a52', '#2f2a34') },
    ],
  },
  saltwick: {
    name: 'Saltwick', ground: T.SAND, tree: O.BOULDER, roof: '#3f8a92', wall: '#e6dcc6', center: O.LAMP, seed: 5, dock: true,
    houses: [inn(4, 5, { label: 'The Rusty Anchor Inn' }), shop(24, 5, { label: 'Saltwick Outfitters' }), home(13, 4, { label: 'Harbor Office', lines: ['Tide tables, and a drawer full of perfumed letters.'] }), home(4, 16, { lines: ['Nets, buoys, and a cat who owns the place.'] })],
    npcs: [
      { id: 'marnie', name: 'Captain Marnie', x: 18, y: 10, look: L(C, '#d0c8c0', 'long', '#2a4a7a', '#e0d8c8', { beard: 0 }), quest: () => 'q_tide', lines: () => ['Swim anywhere there’s water. The things in deep water are around level 13, mind.'] },
      { id: 'quill', name: 'Harbormaster Quill', x: 14, y: 10, look: L(A, '#4a3a2a', 'hat', '#7a2a3a', '#2a2a3a', { beard: 2 }), lines: (g) => (g.quests.q_letter === 'done' ? ['(He is humming.)'] : ['Harbor’s closed to ships. The tide’s been wrong for weeks.']) },
      { id: 'finn', name: 'Finn', x: 11, y: 16, wander: 1, kid: true, look: L(D, '#c8782a', 'short', '#e8e0d0', '#3a6a8a'), quest: () => 'q_fish', lines: () => ['I’m going to catch the GOLDFIN. It’s real. Dad’s cousin saw it.'] },
      { id: 'isla', name: 'Isla', x: 24, y: 13, wander: 2, look: L(B, '#2a1a1a', 'long', '#d87a4a', '#e8d8b8', { skirt: true }), lines: () => ['There are islands out there with nobody on them. And treasure. My aunt wouldn’t lie. About that.'] },
    ],
  },
  mossgrave: {
    name: 'Mossgrave', ground: T.MARSH, tree: O.DENSE, roof: '#6b5a7a', wall: '#a89f86', center: O.LAMP, seed: 6,
    houses: [inn(5, 5, { label: 'The Lantern Inn' }), shop(23, 5, { label: 'Things Found in the Mire' }), home(13, 4, { lines: ['Dozens of candles, all lit. Nobody home.'] })],
    npcs: [
      { id: 'wren', name: 'Old Wren', x: 18, y: 10, look: L(A, '#c8c8d0', 'long', '#4a5a4a', '#3a3a3a', { skirt: true }), quest: () => 'q_locket', lines: () => ['Few find Mossgrave. Fewer find the bathroom.'] },
      { id: 'hob', name: 'Hob', x: 10, y: 14, wander: 2, look: L(C, '#1a1a1a', 'bald', '#7a6a3a', '#3a3a2a', { beard: 3 }), lines: () => ['Shades hate fire and daylight. Melissa’s kind of arrow, the bright one, goes right through them.'] },
      { id: 'dilly', name: 'Dilly', x: 23, y: 16, wander: 3, kid: true, look: L(D, '#5a2a4a', 'long', '#5a8a6a', '#4a4a4a', { skirt: true }), lines: () => ['We’re a SECRET village. Did you see the sign?'] },
    ],
  },
  cinderhold: {
    name: 'Cinderhold', ground: T.ASH, tree: O.PEAK, roof: '#7a3a34', wall: '#8a7a78', center: O.STATUE, seed: 31,
    houses: [inn(4, 5, { label: 'The Damp Blanket Inn' }), shop(24, 5, { label: 'Ash & Iron Outfitters' }), home(14, 4, { w: 6, label: 'The Cinderguard', lines: ['A map of the valley, bristling with pins. In a drawer there’s a list of names. It’s been unfolded and folded so often it’s come apart in four.'] }), home(4, 17, { label: 'Low Street', lines: ['A row of small doors, with new paint over old scorch marks. Somebody’s planted a window box. It’s doing its best.'] }), home(25, 17, { label: 'Bucket House', lines: ['Three hundred buckets. Every one has a name on it.'] })],
    npcs: PEOPLE.cinderhold,
  },
  kettle: {
    name: 'Kettle', ground: T.BASALT, tree: O.DENSE, roof: '#4a5a7a', wall: '#6f6a80', center: O.LAMP, seed: 32,
    houses: [inn(4, 5, { label: 'The Warm Stone' }), shop(24, 5, { label: 'Whatever Tolly Found' }), home(13, 4, { label: 'The Schoolroom', lines: ['Eleven small chairs. On the board: “HOW BIG IS THE ASHMOTHER?” Under it, in many different hands: “VERY.”'] })],
    npcs: PEOPLE.kettle,
  },
};

const cache = {};
export function town(id) { return (cache[id] ??= build(id)); }

function build(id) {
  const D0 = TOWNS[id], w = 34, h = 26, n = w * h, rnd = mulberry(900 + D0.seed);
  const m = { id, town: id, w, h, ground: new Uint8Array(n).fill(D0.ground), obj: new Uint8Array(n), height: new Uint8Array(n), entities: [], houses: [], theme: D0 };
  const put = (x, y, g) => { m.ground[idx(m, x, y)] = g; m.obj[idx(m, x, y)] = 0; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = Math.min(x, y, w - 1 - x, h - 1 - y), r = rnd();
    if (e < 2 || (e === 2 && r < 0.45)) m.obj[idx(m, x, y)] = D0.tree;
    else if (r > 0.9) m.obj[idx(m, x, y)] = [T.SAND, T.ASH, T.BASALT].includes(D0.ground) ? O.PEBBLE : O.FLOWER; else if (r > 0.65) m.obj[idx(m, x, y)] = O.TUFT;
  }
  for (let y = 11; y < h; y++) { put(16, y, T.PLAZA); put(17, y, T.PLAZA); }          // main street to the south gate
  for (let y = 9; y <= 15; y++) for (let x = 13; x <= 20; x++) put(x, y, T.PLAZA);     // square
  for (let x = 6; x <= 27; x++) put(x, 12, T.PLAZA);
  for (const H of D0.houses) {
    const dx = H.x + (H.w >> 1), dy = H.y + 2;
    for (let y = H.y; y < H.y + 3; y++) for (let x = H.x; x < H.x + H.w; x++) { put(x, y, D0.ground); m.obj[idx(m, x, y)] = O.SOLID; }
    m.obj[idx(m, dx, dy)] = O.NONE; m.obj[idx(m, H.x - 1, dy)] = O.NONE;
    if (dy < 12) for (let y = dy + 1; y <= 12; y++) put(dx, y, T.PLAZA);
    else { put(dx, dy + 1, T.PLAZA); const tx = dx < 16 ? 16 : 17; for (let x = Math.min(dx, tx); x <= Math.max(dx, tx); x++) put(x, dy + 1, T.PLAZA); }
    m.houses.push({ ...H, roof: D0.roof, wall: D0.wall });
    m.entities.push({ kind: 'door', x: dx, y: dy, house: H });
    if (H.kind !== 'home' || H.label) for (const lx of [H.x - 1]) if (lx > 2) m.obj[idx(m, lx, dy + 1)] = O.CRATE;
  }
  if (D0.dock) { for (let y = 14; y < h; y++) for (let x = 25; x < w; x++) put(x, y, x < 27 || y < 16 ? T.SHALLOW : T.DEEP); for (let x = 18; x < 31; x++) put(x, 19, T.BRIDGE); }
  m.obj[idx(m, 16, 13)] = D0.center; m.obj[idx(m, 17, 13)] = O.SOLID; // two-tile centerpiece
  for (const [x, y] of [[13, 9], [20, 9], [13, 15], [20, 15], [15, 21], [18, 21]]) m.obj[idx(m, x, y)] = O.LAMP;
  if (!['mossgrave', 'cinderhold', 'kettle'].includes(id)) m.obj[idx(m, 21, 14)] = O.STALL;
  for (const x of [13, 14, 19, 20]) m.obj[idx(m, x, h - 5)] = O.FENCE;
  for (const p of D0.npcs) { const i = idx(m, p.x, p.y); m.obj[i] = O.NONE; m.entities.push({ kind: 'npc', npc: p, x: p.x, y: p.y, hx: p.x, hy: p.y }); }
  m.spawn = { x: 16, y: h - 2 };
  return m;
}
