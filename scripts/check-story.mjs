/** Campaign two, proven: every puzzle can be solved, every choice leads to an ending, and the tracker never lies about what's next. Run: npm test */
import { DELVES, build, delve, freshState, settle, push, lever, ring, slides, isDelve } from '../src/world/delves.js';
import { T, idx, inside, standable, canStep, canHop, DIRS } from '../src/world/tiles.js';
import { newTale, objective, shut, door, PEOPLE, AUTO, SCENES, CAST, retell } from '../src/story/ember.js';
import { ENEMIES, ENCOUNTERS } from '../src/data/enemies.js';
import { ITEMS, GEAR } from '../src/data/items.js';

let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; if (bad < 40) console.log('BAD ', typeof msg === 'function' ? msg() : msg); } return ok; };
const loot = (l, w) => { if (l[0].startsWith('g:')) l.forEach((k) => check(GEAR[k.slice(2)], `unknown gear ${k} in ${w}`)); else check(l[0] === 'gold' || ITEMS[l[0]], `unknown item ${l[0]} in ${w}`); };

// ------------------------------------------------------------------ puzzles: search every position and every arrangement
function solve(id, road) {
  const m = build(id), st0 = freshState(m), solid = new Map(), flat = new Map(); for (const e of m.entities) (['chest', 'crystal', 'lever', 'chime', 'sign'].includes(e.kind) ? solid : flat).set(idx(m, e.x, e.y), e);
  const seen = new Set(), found = new Map(), touch = new Set(), trails = {}, N = m.w; let left = 0;
  const heap = [], later = (score, job) => { const k = Math.max(0, Math.round(score) + 200); (heap[k] ??= []).push(job); left++; };
  /** Everywhere you can walk without changing anything, starting from (x, y); then every change you could make from there. */
  const visit = (x0, y0, st, d, n, trail) => {
    const done = (k) => d.includes(k); settle(m, st, done, road); const blocks = new Set(st.bl.map(([a, b]) => b * N + a));
    const free = (x, y) => { const i = y * N + x, f = flat.get(i); return standable(m, x, y) && !m.shut.has(i) && !solid.has(i) && !blocks.has(i) && !(f?.kind === 'scene' && !done(f.scene)); };
    const from = new Map(), path = (c) => { const p = []; while (from.has(c)) { const [q, mv] = from.get(c); p.unshift(mv); c = q; } return trail.concat(p); }; const DN = Object.keys(DIRS), nm = (dx, dy) => DN.find((k) => DIRS[k][0] === dx && DIRS[k][1] === dy);
    const reach = new Set([y0 * N + x0]), walk = [y0 * N + x0], acts = new Map(), act = (k, f) => acts.has(k) || acts.set(k, f); let low = Infinity;
    for (const c of walk) {
      const x = c % N, y = (c / N) | 0, here = flat.get(c); low = Math.min(low, c); if (here?.kind === 'stairs' && !found.has(here.go || 'back')) { found.set(here.go || 'back', n); trails[here.go || 'back'] = path(c); }
      if (here?.kind === 'trig' && !done(here.scene)) { act(`s${here.scene}`, () => [x, y, st, [...d, here.scene], path(c)]); continue; }
      const go = (X, Y, mv) => { const i = Y * N + X; if (!reach.has(i)) { reach.add(i); from.set(i, [c, mv]); walk.push(i); } };
      for (const [dx, dy] of Object.values(DIRS)) {
        let nx = x + dx, ny = y + dy; if (!inside(m, nx, ny)) continue; const i = ny * N + nx, s = solid.get(i), f = flat.get(i);
        if (s) { touch.add(i); if (s.kind === 'lever') act(`l${s.id}`, () => { const S = structuredClone(st); lever(S, s.id); return [x, y, S, d, [...path(c), `act ${nm(dx, dy)}`]]; }); if (s.kind === 'chime') act(`c${s.id}`, () => { const S = structuredClone(st); ring(S, s.id); return [x, y, S, d, [...path(c), `act ${nm(dx, dy)}`]]; }); continue; }
        if (f?.kind === 'scene' && !done(f.scene)) { act(`s${f.scene}`, () => [x, y, st, [...d, f.scene], [...path(c), `scene ${f.scene}`]]); continue; }
        if (blocks.has(i)) { act(`b${i}.${dx}.${dy}`, () => { const S = structuredClone(st); settle(m, S, done, road); const r = push(m, S, nx, ny, dx, dy); return r && [r === 'sink' ? x : nx, r === 'sink' ? y : ny, S, d, [...path(c), `push ${nm(dx, dy)}`]]; }); continue; }
        if (canStep(m, x, y, dx, dy) && free(nx, ny)) { while (slides(m, nx, ny) && canStep(m, nx, ny, dx, dy) && free(nx + dx, ny + dy)) { nx += dx; ny += dy; } go(nx, ny, `step ${nm(dx, dy)}`); }
        const h = canHop(m, x, y, dx, dy); if (h && free(x + dx * h, y + dy * h)) go(x + dx * h, y + dy * h, `hop ${nm(dx, dy)}`);
      }
    }
    const key = `${st.lv}|${st.bl.map((b) => b.join('.')).sort()}|${[...st.fill].sort()}|${st.song}|${[...d].sort()}|${low}.${reach.size}`; if (seen.has(key)) return; seen.add(key);
    for (const f of acts.values()) { const r = f(); if (r) later(reach.size + 60 * m.P.plates.filter((i) => r[2].bl.some(([a, b]) => b * N + a === i)).length - n * 0.5, [...r.slice(0, 4), n + 1, r[4]]); }
  };
  // most promising first; stop as soon as every way out, chest and lever has been reached
  const all = Object.keys(m.def.to).length - (road ? 1 : 0), enough = () => found.size - found.has('back') >= all && [...solid.keys()].every((i) => touch.has(i));
  later(0, [m.spawn.x, m.spawn.y, st0, [], 0, []]);
  while (left && !enough() && seen.size < 60000) { let k = heap.length - 1; while (!heap[k]?.length) k--; left--; visit(...heap[k].pop()); }
  return { m, trails, found, touch, solid, states: seen.size };
}
const part = process.argv[2] || 'all', solutions = {};
if (part !== 'story') for (const [place, D] of Object.entries(DELVES)) for (const [zone, Z] of Object.entries(D.zones)) {
  const id = `${place}:${zone}`, w = new Set(Z.map.map((r) => r.length)); check(w.size === 1, `${id} rows differ in length: ${[...w]}`);
  Z.map.forEach((r, y) => check(r[0] === '#' && r.at(-1) === '#', `${id} row ${y} is open at the edge`)); Z.loot.forEach((l) => loot(l, id));
  const outs = Object.values(Z.to), roads = id === 'caldera:stair' ? ['cold', 'burn'] : [undefined], hit = new Set();
  for (const road of roads) {
    const r = solve(id, road); solutions[road ? `${id}|${road}` : id] = r.trails; r.touch.forEach((i) => hit.add(i)); const want = road ? outs.filter((o) => o.endsWith(road)) : outs;
    for (const o of want) check(o === 'out' || isDelve(o), `${id} leads nowhere: ${o}`) && check(r.found.has(o), `${id} cannot be solved (${o})`);
    if (road) check(![...r.found.keys()].some((k) => outs.includes(k) && !want.includes(k)), `${id} lets you take both roads`);
    for (const [i, e] of r.solid) if (!hit.has(i) && road !== 'cold') check(false, `${id} ${e.kind} ${e.id} at ${e.x},${e.y} can't be reached`);
    console.log(`${id}${road ? ` (${road})` : ''}`.padEnd(24), `solved in ${[...r.found].filter(([k]) => k !== 'back').map(([, v]) => v)} actions, ${r.states} arrangements searched`);
  }
}

// `node scripts/check-story.mjs puzzles out.json` writes the moves down, for playing them in the real game (dev.solve)
if (process.argv[3]) (await import('node:fs')).writeFileSync(process.argv[3], JSON.stringify(solutions));

// ------------------------------------------------------------------ story: take every branch there is
class Lost extends Error {}
let scenesRun = 0; const seenPick = new Map(), ends = {}, lines = new Set();
/** Runs a scene once with a list of answers; returns how many answers were possible at the first unanswered question. */
async function run(scene, s, answers) {
  let k = 0; const log = [];
  const speaker = (w) => check(w === '' || CAST[w] || ['eric', 'shane', 'melissa'].includes(w), () => `unknown speaker ${w}`);
  const t = {
    s, talk: async (l) => l.forEach(([w, ...p]) => { speaker(w); check(p.length && p.every((x) => typeof x === 'string' && x && !x.includes('undefined')), () => `empty line from ${w}: ${p}`); p.forEach((x) => { lines.add(x); check(x.length <= 330, () => `too long for a phone (${x.length}): ${x.slice(0, 60)}`); }); }),
    pick: async (w, text, o) => { speaker(w); check(typeof text === 'string' && text && o.length > 1, () => `bad question from ${w}`); if (k >= answers.length) throw { fork: o.length }; const a = o[answers[k++]]; seenPick.set(`${text}|${a[0]}`, 1); return a[0]; },
    fight: async (ids) => { ids.forEach((e) => check(ENEMIES[e], () => `unknown enemy ${e}`)); }, give: async (l) => loot(l, 'story'), gold: async () => {}, xp: async () => {}, pay: () => true, log: (x) => log.push(x), goto: async () => {}, title: () => {}, sfx: () => {}, heal: async () => {},
  };
  await scene(t); scenesRun++; return s;
}
async function branches(scene, s) {
  const out = [], q = [[]]; while (q.length) { const a = q.pop(), c = { ...s, log: [], ends: s.ends && [...s.ends] }; try { await run(scene, c, a); out.push(c); } catch (e) { if (e.fork) for (let i = 0; i < e.fork; i++) q.push([...a, i]); else throw e; } } return out;
}
/** Everything that can happen next, wherever you can get to. */
function open(s) {
  const out = [], town = (p) => { const a = (AUTO[p] || []).find((x) => x.when(s)); if (a) { out.push([p, a.run]); return; } for (const n of PEOPLE[p]) if ((!n.when || n.when(s)) && n.mark?.(s)) out.push([p, n.run, n.side]); };
  town('cinderhold'); town('kettle'); for (const n of PEOPLE.ember) if ((!n.when || n.when(s)) && n.mark?.(s)) out.push(['ember', n.run, true]);
  for (const place of Object.keys(DELVES)) if (!shut(place, s)) {
    const z0 = door(place, s); if (!check(z0 && isDelve(z0), () => `${place} opens on nothing`)) continue; const zs = [z0], seen = new Set(zs);
    for (const z of zs) { const m = delve(z), pend = m.entities.filter((e) => ['scene', 'trig'].includes(e.kind) && SCENES[e.scene].when(s)).map((e) => e.scene); if (pend.length) { const first = z === 'forge:cast' || z === 'vents:choir' || z === 'caldera:stair' ? ['wick', 'renn', 'colossus', 'fork', 'twins'].find((k) => pend.includes(k)) : pend[0]; out.push([place, SCENES[first].run]); break; } for (const e of m.entities) if (e.go && e.go !== 'out' && (!s.road || !['caldera:cold', 'caldera:burn'].includes(e.go) || e.go.endsWith(s.road)) && !seen.has(e.go)) { seen.add(e.go); zs.push(e.go); } }
  }
  return out;
}
const pub = ({ log, seen, ...s }) => JSON.stringify(Object.fromEntries(Object.entries({ ...s, seen }).sort())), start = newTale(), visited = new Set([pub(start)]), q = part === 'puzzles' ? [] : [start];
while (q.length) {
  const s = q.pop();
  for (const p of Object.values(PEOPLE).flat()) if (!p.when || p.when(s)) { check(p.name || CAST[p.id], () => `${p.id} has no name`); const l = p.lines(s); check(Array.isArray(l) && l.every((x) => typeof x === 'string'), () => `${p.id} has nothing to say in ${pub(s)}`); }
  const here = Object.entries(PEOPLE).map(([map, l]) => [map, l.filter((p) => !p.when || p.when(s))]); for (const [map, l] of here) check(new Set(l.map((p) => `${p.x},${p.y}`)).size === l.length || map === 'ember', () => `two people on one tile in ${map}: ${pub(s)}`), check(new Set(l.map((p) => p.id)).size === l.length, () => `someone is in ${map} twice: ${pub(s)}`);
  if (s.beat === 'done') { ends[s.end] = (ends[s.end] || 0) + 1; check(!objective(s), 'objective after the end'); check(newTale().beat === retell(s).beat, 'retelling'); continue; }
  const o = objective(s), next = open(s), main = next.filter((x) => !x[2]); if (!check(main.length, () => `stuck: nothing to do in ${pub(s)}`)) continue;
  check(o?.text && !o.text.includes('undefined'), () => `no objective in ${pub(s)}`); check(o.at.every((p) => main.some(([w]) => w === p)) && main.every(([w]) => o.at.includes(w)), () => `the tracker says ${o.at} but the story is at ${main.map((x) => x[0])} in ${pub(s)}`);
  for (const [, scene] of next) for (const c of await branches(scene, s)) { const k = pub(c); if (!visited.has(k)) { visited.add(k); q.push(c); } }
}
if (part !== 'puzzles') {
const total = Object.values(ends).reduce((a, b) => a + b, 0);
console.log(`story: ${visited.size} situations, ${seenPick.size} different answers, ${total} distinct ways to finish (${Object.entries(ends).map(([k, v]) => `${k} ${v}`).join(', ')}), ${lines.size} lines of writing`);
for (const e of ['dawn', 'chain', 'engine']) check(ends[e], () => `ending ${e} can't be reached`);
}
for (const k of ['slag', 'vents', 'forge', 'caldera']) check(ENCOUNTERS[k]?.every((e) => ENEMIES[e]), () => `${k} has no monsters`);
console.log(bad ? `${bad} story checks failed` : 'ok   every puzzle and every path holds up'); if (bad) process.exit(1);
