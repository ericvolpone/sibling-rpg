/** Plays thousands of auto-battles to keep the difficulty curve honest. Run: npm test */
import { Battle, makeEnemy, rollGroup } from '../src/core/battle.js';
import { newMember, heal, learn, canLearn, breather, followBuild } from '../src/core/party.js';
import { WEBS, BUILDS } from '../src/data/webs.js';
import { GEAR } from '../src/data/items.js';
import { ENCOUNTERS } from '../src/data/enemies.js';
import { mulberry } from '../src/core/rng.js';

const rng = mulberry(7);
/** plan: {eric: 'The Wall', ...} follows those builds; anyone else spends points at random. */
function build(ids, lvl, tier, plan = {}) {
  const party = ids.map((id) => {
    const m = newMember(id, lvl);
    for (const [k, v] of Object.entries(GEAR)) if (v.who === id && v.tier === tier) m.gear[v.slot] = k;
    if (plan[id]) followBuild(m, plan[id]);
    while (m.tp > 0) { const open = Object.keys(WEBS[id].nodes).filter((n) => canLearn(m, n)); learn(m, open[Math.floor(rng() * open.length)]); }
    return m;
  });
  heal(party); return party;
}
function fight(party, enemies, items) {
  const b = new Battle(party, enemies, { rng, items });
  while (!b.over && b.turns < 500) {
    const { actor, skip } = b.next(); if (skip || b.over) continue;
    b.act(actor, actor.enemy ? b.enemyAction(actor) : b.autoAction(actor));
  }
  b.commit(); return b;
}
const [part = 'all'] = [process.argv[2]], N = part.startsWith('ember') ? 120 : 250; let bad = 0;
/** Random fights: how many in a row can a party survive on MP and herbs alone? */
function gauntlet(label, ids, lvl, tier, zone, zl, min, plan) {
  let runs = 0, first = 0, turns = 0, fights = 0;
  for (let i = 0; i < N; i++) {
    const party = build(ids, lvl, tier, plan); let k = 0;
    while (k < 15) { const b = fight(party, rollGroup(ENCOUNTERS[zone], zl, ids.length, rng), {}); turns += b.turns; fights++; if (b.over !== 'win') break; if (!k) first++; k++; for (const m of party) if (m.hp <= 0) m.hp = 1; breather(party); }
    runs += k;
  }
  const avg = runs / N, w = first / N, ok = w >= 0.95 && avg >= min; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'BAD '} ${label.padEnd(34)} first fight ${(w * 100).toFixed(0)}%  avg streak ${avg.toFixed(1)}  turns/fight ${(turns / fights).toFixed(1)}`);
}
function boss(label, ids, lvl, tier, id, bl, lo, hi = 0.99, plan = undefined, bag = undefined) {
  let w = 0, t = 0;
  for (let i = 0; i < N; i++) { const b = fight(build(ids, lvl, tier, plan), [id].flat().map((k) => makeEnemy(k, bl, ids.length)), bag ? { ...bag } : { potion: 4, ...(ids.length > 1 ? { salts: 2, hipotion: lvl > 8 ? 4 : 0 } : {}) }); if (b.over === 'win') w++; t += b.turns; }
  const r = w / N, ok = r >= lo && r <= hi; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'BAD '} ${label.padEnd(34)} win ${(r * 100).toFixed(0)}%  turns ${(t / N).toFixed(1)}`);
}
if (process.env.TUNE) { const { TUNE } = await import('../src/core/battle.js'); Object.assign(TUNE, JSON.parse(process.env.TUNE)); }
const E = ['eric'], S = ['shane'], M = ['melissa'], ALL = ['eric', 'shane', 'melissa'];
const story = () => {
gauntlet('Eric L1 home', E, 1, 0, 'highlands', 1, 3);
gauntlet('Shane L1 home', S, 1, 0, 'fernwood', 1, 3);
gauntlet('Melissa L1 home', M, 1, 0, 'meadow', 1, 3);
gauntlet('Eric L4 second zone', E, 4, 1, 'heartland', 3, 3);
gauntlet('Shane L4 second zone', S, 4, 1, 'heartland', 3, 3);
gauntlet('Melissa L4 second zone', M, 4, 1, 'heartland', 3, 3);
gauntlet('Eric+Shane L7', ['eric', 'shane'], 7, 1, 'meadow', 6, 3);
gauntlet('Eric+Melissa L7', ['eric', 'melissa'], 7, 1, 'fernwood', 6, 3);
gauntlet('Shane+Melissa L7', ['shane', 'melissa'], 7, 1, 'highlands', 6, 3);
gauntlet('Trio L10 coast', ALL, 10, 2, 'saltcoast', 9, 3);
gauntlet('Trio L14 frost', ALL, 14, 3, 'frost', 13, 3);
gauntlet('Trio L17 shrine', ALL, 17, 3, 'shrine', 16, 3);
boss('Eric L4 vs Gravelmaw 3', E, 4, 1, 'gravelmaw', 3, 0.7, 1);
boss('Melissa L4 vs Briar Queen 3', M, 4, 1, 'briarqueen', 3, 0.7, 1);
boss('Shane L6 vs Gravelmaw 5', S, 6, 1, 'gravelmaw', 5, 0.6);
boss('Melissa L6 vs Gravelmaw 5', M, 6, 1, 'gravelmaw', 5, 0.6);
boss('Shane L6 vs Briar Queen 5', S, 6, 1, 'briarqueen', 5, 0.6, 1);
boss('Eric L6 vs Briar Queen 5', E, 6, 1, 'briarqueen', 5, 0.6, 1);
boss('Shane+Melissa L8 vs Gravelmaw 8', ['shane', 'melissa'], 8, 1, 'gravelmaw', 8, 0.6);
boss('Eric+Shane L8 vs Briar Queen 8', ['eric', 'shane'], 8, 1, 'briarqueen', 8, 0.6);
boss('Trio L11 vs Barnaclejaw 12', ALL, 11, 2, 'barnaclejaw', 12, 0.65);
boss('Trio L13 vs Paper Warden 14', ALL, 13, 3, 'paperwarden', 14, 0.65);
boss('Trio L16 vs Rime Wyrm 17', ALL, 16, 3, 'rimewyrm', 17, 0.6);
boss('Trio L18 vs Drowned King 19', ALL, 18, 3, 'drownedking', 19, 0.6);
};
/** Every build, alone at its home boss, then late with two siblings on default builds. No build should be a trap or a free win. */
const builds = () => {
  const mates = { eric: 'The Captain', shane: 'Pyromancer', melissa: 'Field Medic' }, home = { eric: 'gravelmaw', shane: 'briarqueen', melissa: 'briarqueen' }, zone = { eric: 'highlands', shane: 'fernwood', melissa: 'meadow' };
  for (const [id, list] of Object.entries(BUILDS)) for (const b of list) {
    gauntlet(`${b.name}: L2 alone`, [id], 2, 0, zone[id], 1, 3, { [id]: b.name });
    boss(`${b.name}: L6 alone vs boss`, [id], 6, 1, home[id], 5, 0.55, 1, { [id]: b.name });
    boss(`${b.name}: L16 vs Wyrm`, ALL, 16, 3, 'rimewyrm', 17, 0.6, 1, { ...mates, [id]: b.name });
    boss(`${b.name}: L18 vs King`, ALL, 18, 3, 'drownedking', 19, 0.5, 1, { ...mates, [id]: b.name });
  }
};
/** Cinderreach, 30 to 40. `half` runs the odd or even lines so two copies can share the work. */
const ember = (half) => {
  const bag = { megapotion: 5, salts: 3, hiether: 2 }, plans = [undefined, { eric: 'The Captain', shane: 'Pyromancer', melissa: 'Field Medic' }]; let k = 0; const turn = () => half === undefined || k++ % 2 === half;
  for (const [l, tier, z, zl] of [[30, 4, 'ashfields', 30], [30, 4, 'slag', 31], [32, 5, 'glasswood', 31], [33, 5, 'vents', 33], [35, 5, 'forge', 35], [36, 5, 'slaglands', 34], [38, 6, 'scorch', 37], [38, 6, 'caldera', 38]]) if (turn()) gauntlet(`Trio L${l} ${z}`, ALL, l, tier, z, zl, 3, plans[1]);
  for (const [l, tier, id, bl] of [[31, 4, 'furnacehound', 32], [33, 5, 'choirmaster', 34], [35, 5, ['ironhammer', 'irontongs'], 35], [36, 5, 'oule', 36], [36, 5, 'mothersreach', 36], [38, 6, 'clinker', 38], [38, 6, 'tideremnant', 38], [38, 6, ['pilgrim', 'pilgrim'], 38], [39, 6, 'holtchain', 40], [39, 6, 'ouleunburnt', 40], [39, 6, 'hollowflame', 40], [39, 6, 'ashmother', 40]]) for (const [n, p] of [['random', plans[0]], ['builds', plans[1]]]) if (turn()) boss(`L${l} vs ${[id].flat()[0]} ${bl} (${n})`, ALL, l, tier, id, bl, 0.55, 0.99, p, bag);
};
/** All twelve builds against the last boss. */
const emberBuilds = () => { const mates = { eric: 'The Captain', shane: 'Pyromancer', melissa: 'Field Medic' }; for (const [id, list] of Object.entries(BUILDS)) for (const b of list) boss(`${b.name}: L39 vs Ashmother`, ALL, 39, 6, 'ashmother', 40, 0.5, 1, { ...mates, [id]: b.name }, { megapotion: 5, salts: 3, hiether: 2 }); };
/** Sable's embers: the catch-up fights that carry a finished save from about 18 to 30, in the gear campaign one leaves you with. */
const trials = () => { for (const [l, id] of [[18, 'gravelmaw'], [20, 'briarqueen'], [22, 'paperwarden'], [24, 'barnaclejaw'], [27, 'rimewyrm'], [29, 'drownedking']]) boss(`Ember L${l} vs ${id}`, ALL, l, l < 22 ? 3 : 4, id, l, 0.6, 1); for (const [l, z] of [[19, 'quarry'], [22, 'sea'], [25, 'thornroot'], [29, 'shrine']]) gauntlet(`Ember L${l} ${z}`, ALL, l, l < 22 ? 3 : 4, z, l, 2); };
const parts = { trials, story, builds, ember0: () => ember(0), ember1: () => ember(1), ember2: emberBuilds };
for (const [k, f] of Object.entries(parts)) if (part === 'all' || part === k) f();
if (bad) { console.log(`${bad} balance checks out of range`); process.exit(1); }
