/** Proves the world is playable: everything you need can be walked to, nothing traps you. Run: npm test */
import { overworld, PLACES, W, H } from '../src/world/overworld.js';
import { dungeon, DUNGEONS } from '../src/world/dungeon.js';
import { town, TOWNS } from '../src/world/town.js';
import { flood, idx, inside, canHop, DIRS, T, O, standable } from '../src/world/tiles.js';
import { QUESTS } from '../src/data/quests.js';
import { SKILLS, STATUS } from '../src/data/skills.js';
import { LOADOUT } from '../src/data/heroes.js';
import { WEBS, BUILDS } from '../src/data/webs.js';
import { ENEMIES, ENCOUNTERS } from '../src/data/enemies.js';
import { ITEMS, GEAR } from '../src/data/items.js';
import { ember, EMBER_PLACES, EMBER_ZONES } from '../src/world/ember.js';
import { PEOPLE } from '../src/story/ember.js';

let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('BAD ', msg); } };
const t0 = performance.now(), m = overworld(); console.log(`world generated in ${(performance.now() - t0).toFixed(0)}ms`);
const c = PLACES.crossways;
const walk = flood(m, c.x, c.y + 1), hop = flood(m, c.x, c.y + 1, { hop: true, ledge: true }), swim = flood(m, c.x, c.y + 1, { hop: true, swim: true });
for (const [id, p] of Object.entries(PLACES)) {
  const on = walk[idx(m, p.x, p.y)];
  if (id === 'shrine') { check(!hop[idx(m, p.x, p.y)], 'shrine reachable without swimming'); check(swim[idx(m, p.x, p.y)], 'shrine unreachable by swimming'); } else check(on, `${id} not walkable`);
}
for (const e of m.entities) {
  const i = idx(m, e.x, e.y);
  if (e.swim) { check(swim[i], `${e.id} unreachable`); check(!hop[i], `${e.id} reachable without swimming`); } else if (e.place !== 'shrine') check(walk[i], `${e.kind} ${e.id} unreachable`);
}
// chests, signs and the like block their own tile: every place and pickup must still be reachable around them
{
  const o = m.obj.slice(), flat = new Set(['herb', 'pickup', 'fish', 'place']); for (const e of m.entities) if (!flat.has(e.kind)) m.obj[idx(m, e.x, e.y)] = O.SOLID;
  const s = flood(m, c.x, c.y + 1, { hop: true }), sw = flood(m, c.x, c.y + 1, { hop: true, swim: true }); for (const e of m.entities) { const f = e.swim || e.place === 'shrine' ? sw : s; check(f[idx(m, e.x, e.y)] || Object.values(DIRS).some(([dx, dy]) => inside(m, e.x + dx, e.y + dy) && f[idx(m, e.x + dx, e.y + dy)]), `${e.kind} ${e.id ?? e.place} blocked by another object`); }
  m.obj = o;
}
// anywhere a hop can take you, you can walk or hop back from
for (let i = 0; i < W * H; i++) if (hop[i]) check(m.main[i], `one-way trap at ${i % W},${(i / W) | 0}`);
const land = [...m.ground].filter((g) => g !== T.DEEP).length, reach = hop.reduce((a, b) => a + b, 0);
console.log(`land ${land} tiles, reachable on foot ${reach} (${(reach / land * 100).toFixed(0)}%), roads ${m.road.reduce((a, b) => a + b, 0)}`);
check(reach / land > 0.5, 'too much unreachable land');

// Cinderreach: the same promises
{
  const e = ember(), p = EMBER_PLACES.cinderhold, o = e.obj.slice(), flat = new Set(['herb', 'pickup', 'fish', 'place']); const free = flood(e, p.x, p.y + 1), hops = flood(e, p.x, p.y + 1, { hop: true, ledge: true });
  for (const [id, q] of Object.entries(EMBER_PLACES)) check(free[idx(e, q.x, q.y)], `ember: ${id} not walkable`);
  for (const k of e.entities) if (!flat.has(k.kind)) e.obj[idx(e, k.x, k.y)] = O.SOLID; const s = flood(e, p.x, p.y + 1, { hop: true });
  for (const k of e.entities) { check(s[idx(e, k.x, k.y)] || Object.values(DIRS).some(([dx, dy]) => inside(e, k.x + dx, k.y + dy) && s[idx(e, k.x + dx, k.y + dy)]), `ember: ${k.kind} ${k.id ?? k.place} blocked`); if (k.loot) check(k.loot[0].startsWith('g:') ? k.loot.every((g) => GEAR[g.slice(2)]) : k.loot[0] === 'gold' || ITEMS[k.loot[0]], `ember: loot ${k.loot}`); if (k.item) check(ITEMS[k.item], `ember: ${k.item}`); }
  e.obj = o; check(e.entities.length === new Set(e.entities.map((k) => idx(e, k.x, k.y))).size, 'ember: two things on one tile');
  for (let i = 0; i < e.w * e.h; i++) if (hops[i]) check(free[i] || flood(e, i % e.w, (i / e.w) | 0, { hop: true })[idx(e, p.x, p.y + 1)], `ember: one-way trap at ${i % e.w},${(i / e.w) | 0}`);
  const dry = [...e.ground].filter((g) => g !== T.LAVA).length, got = hops.reduce((a, b) => a + b, 0); console.log(`Cinderreach: ${e.w}x${e.h}, ${dry} tiles of land, ${(got / dry * 100).toFixed(0)}% reachable, ${e.entities.length} things to find`); check(got / dry > 0.6, 'ember: too much unreachable land');
  for (const z of EMBER_ZONES.slice(1)) check(ENCOUNTERS[z] && [...e.zone].filter((q, i) => EMBER_ZONES[q] === z && hops[i]).length > 300, `ember: ${z} is tiny or has no monsters`);
  for (const n of PEOPLE.ember) check(e.entities.some((k) => k.kind === 'npc' && k.npc === n), `ember: ${n.id} was not placed`);
}
for (const id of Object.keys(DUNGEONS)) for (const f of [0, 1]) {
  const d = dungeon(id, f), s = flood(d, d.spawn.x, d.spawn.y, { hop: true });
  for (const e of d.entities) check(s[idx(d, e.x, e.y)], `${id}:${f} ${e.kind} unreachable`);
  check(d.entities.length === new Set(d.entities.map((e) => idx(d, e.x, e.y))).size, `${id}:${f} overlapping entities`);
  // chests and crystals block their tile: the way forward must still work
  const o = d.obj.slice(); for (const e of d.entities) if (['chest', 'crystal'].includes(e.kind)) d.obj[idx(d, e.x, e.y)] = O.SOLID;
  check(flood(d, d.spawn.x, d.spawn.y, { hop: true })[idx(d, d.exit.x, d.exit.y)], `${id}:${f} blocked by a chest`); d.obj = o;
}
for (const id of Object.keys(TOWNS)) {
  const t = town(id), o = t.obj.slice();
  for (const e of t.entities) if (e.kind === 'npc') t.obj[idx(t, e.x, e.y)] = O.SOLID;
  const s = flood(t, t.spawn.x, t.spawn.y);
  for (const e of t.entities) {
    if (e.kind === 'door') check(s[idx(t, e.x, e.y)], `${id} door ${e.house.label || e.house.kind} unreachable`);
    else check(Object.values(DIRS).some(([dx, dy]) => inside(t, e.x + dx, e.y + dy) && s[idx(t, e.x + dx, e.y + dy)]), `${id} npc ${e.npc.id} unreachable`);
  }
  check(s[idx(t, 16, t.h - 1)], `${id} gate blocked`); t.obj = o;
}
// data cross references
const sk = (id, w) => check(SKILLS[id], `unknown skill ${id} in ${w}`);
const loot = (l, w) => { if (l[0].startsWith('g:')) l.forEach((g) => check(GEAR[g.slice(2)], `unknown gear ${g} in ${w}`)); else check(l[0] === 'gold' || ITEMS[l[0]], `unknown item ${l[0]} in ${w}`); };
for (const [id, w] of Object.entries(WEBS)) {
  for (const n of Object.values(w.nodes)) { if (n.skill) sk(n.skill, id); else check(n.name && n.desc && Object.keys(n.mods).length, `${id} ${n.id} is blank`); n.links.forEach((l) => check(w.nodes[l], `${id} ${n.id} links to ${l}`)); }
  for (const b of BUILDS[id]) { const own = new Set(['s']); for (const k of b.route) { check(w.nodes[k] && !own.has(k) && w.nodes[k].links.some((l) => own.has(l)), `${b.name} can't reach ${k}`); own.add(k); } check(b.load.length <= LOADOUT && b.load.every((k) => [...own].some((n) => w.nodes[n]?.skill === k)), `${b.name} equips a skill it never learns`); }
}
for (const [id, s] of Object.entries(STATUS)) if (s.field) sk(s.field, id);
for (const [id, e] of Object.entries(ENEMIES)) { e.skills.forEach(([s]) => sk(s, id)); if (e.drop) check(ITEMS[e.drop[0]], `${id} drop`); }
for (const s of Object.values(SKILLS)) for (const x of [...(s.status || []), ...(s.self || [])]) check(STATUS[x.id], `unknown status ${x.id}`);
for (const [z, l] of Object.entries(ENCOUNTERS)) l.forEach((e) => check(ENEMIES[e], `${z} ${e}`));
for (const e of m.entities) if (e.loot) loot(e.loot, e.id);
for (const d of Object.values(DUNGEONS)) { d.loot.forEach((l) => loot(l, d.name)); check(ENEMIES[d.boss], d.boss); }
for (const [id, q] of Object.entries(QUESTS)) { (q.reward.gear || []).forEach((g) => check(GEAR[g], `${id} ${g}`)); Object.keys(q.reward.items || {}).forEach((i) => check(ITEMS[i], `${id} ${i}`)); (q.marks || []).forEach((k) => check(PLACES[k] || m.entities.some((e) => e.id === k), `${id} mark ${k}`)); check(Object.values(TOWNS).some((t) => t.npcs.some((p) => [{ hero: 'eric', quests: {} }, { hero: 'shane', quests: {} }, { hero: 'shane', quests: { q_shane: 'done' } }].some((g) => p.quest?.(g) === id))), `${id} has no giver`); }

if (process.argv.includes('--map')) {
  const ch = { [T.DEEP]: ' ', [T.SHALLOW]: '~', [T.SAND]: '.', [T.ROAD]: '#', [T.BRIDGE]: '=', [T.STAIRS]: 'H', [T.FACE]: '|', [T.CREEK]: '-' };
  for (let y = 0; y < H; y += 2) { let s = ''; for (let x = 0; x < W; x += 1) { const i = y * W + x; const p = Object.values(PLACES).find((p) => Math.abs(p.x - x) < 1 && Math.abs(p.y - y) < 2); s += p ? '@' : ch[m.ground[i]] ?? (m.obj[i] === O.TREE ? 't' : m.obj[i] === O.DENSE ? 'T' : m.obj[i] === O.PEAK ? '^' : ',:;;+*'[m.height[i]]); } console.log(s); }
}
console.log(bad ? `${bad} world checks failed` : 'ok   world, towns, dungeons and data all check out'); if (bad) process.exit(1);
