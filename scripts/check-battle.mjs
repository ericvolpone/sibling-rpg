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
const [part = 'all'] = [process.argv[2]], N = 250; let bad = 0;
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
function boss(label, ids, lvl, tier, id, bl, lo, hi = 0.99, plan = undefined) {
  let w = 0, t = 0;
  for (let i = 0; i < N; i++) { const b = fight(build(ids, lvl, tier, plan), [makeEnemy(id, bl, ids.length)], { potion: 4, ...(ids.length > 1 ? { salts: 2, hipotion: lvl > 8 ? 4 : 0 } : {}) }); if (b.over === 'win') w++; t += b.turns; }
  const r = w / N, ok = r >= lo && r <= hi; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'BAD '} ${label.padEnd(34)} win ${(r * 100).toFixed(0)}%  turns ${(t / N).toFixed(1)}`);
}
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
if (part !== 'builds') story(); if (part !== 'story') builds();
if (bad) { console.log(`${bad} balance checks out of range`); process.exit(1); }
