/** Party members: stats, leveling, talents, gear. No DOM. */
import { HEROES, MAX_LEVEL, xpNeed, TRAIN, TRAIN_MAX } from '../data/heroes.js';
import { GEAR } from '../data/items.js';

export function newMember(id, lvl = 1) {
  const m = { id, lvl, xp: 0, hp: 1, mp: 1, gear: { ...HEROES[id].gear }, talents: {}, tp: lvl - 1 };
  return m;
}

export function nodeOf(id, nodeId) {
  for (const b of HEROES[id].tree) for (const n of b.nodes) if (n.id === nodeId) return n;
  return null;
}

/** Sum of a talent modifier across ranks. */
export function mod(m, key) {
  let v = 0;
  for (const [nid, rank] of Object.entries(m.talents)) {
    const n = nodeOf(m.id, nid);
    if (n?.mods?.[key]) v += n.mods[key] * rank;
  }
  return v;
}

export function statsOf(m, party = [m]) {
  const h = HEROES[m.id], s = {};
  for (const k of Object.keys(h.base)) s[k] = h.base[k] + h.grow[k] * (m.lvl - 1);
  s.atk = 0; s.matk = 0;
  for (const gid of Object.values(m.gear)) {
    if (!gid) continue;
    for (const [k, v] of Object.entries(GEAR[gid].mods)) s[k] = (s[k] || 0) + v;
  }
  for (const k of Object.keys(h.base)) s[k] *= 1 + mod(m, k);
  for (const [k, n] of Object.entries(m.train || {})) s[k] += TRAIN[k] * n; // flat, on top of everything
  const breakfast = party.reduce((a, p) => a + mod(p, 'partyHp'), 0);
  s.hp *= 1 + breakfast;
  for (const k of Object.keys(s)) s[k] = Math.round(s[k]);
  s.crit = 0.04 + s.lck * 0.004 + mod(m, 'crit');
  return s;
}

export function skillsOf(m) {
  const out = HEROES[m.id].learns.filter(([l]) => l <= m.lvl).map(([, s]) => s);
  for (const nid of Object.keys(m.talents)) { const n = nodeOf(m.id, nid); if (n?.skill) out.push(n.skill); }
  return out;
}

export function heal(party) { for (const m of party) { const s = statsOf(m, party); m.hp = s.hp; m.mp = s.mp; } }
export function clampVitals(party) { for (const m of party) { const s = statsOf(m, party); m.hp = Math.min(m.hp, s.hp); m.mp = Math.min(m.mp, s.mp); } }

/** Adds XP; returns [{lvl, skills}] for each level gained. */
export function gainXp(m, amount, party) {
  const ups = [];
  if (m.lvl >= MAX_LEVEL) return ups;
  m.xp += amount;
  while (m.lvl < MAX_LEVEL && m.xp >= xpNeed(m.lvl)) {
    m.xp -= xpNeed(m.lvl);
    const before = statsOf(m, party);
    m.lvl++; m.tp++;
    const after = statsOf(m, party);
    if (m.hp > 0) m.hp += after.hp - before.hp;
    m.mp += after.mp - before.mp;
    ups.push({ lvl: m.lvl, skills: HEROES[m.id].learns.filter(([l]) => l === m.lvl).map(([, s]) => s) });
  }
  return ups;
}

export const branchPoints = (m, b) => HEROES[m.id].tree[b].nodes.reduce((a, n) => a + (m.talents[n.id] || 0), 0);
export function canLearn(m, b, n) {
  return m.tp > 0 && (m.talents[n.id] || 0) < n.max && branchPoints(m, b) >= n.req;
}
export function learn(m, b, n) { if (!canLearn(m, b, n)) return false; m.talents[n.id] = (m.talents[n.id] || 0) + 1; m.tp--; return true; }
export const spent = (m) => [...Object.values(m.talents), ...Object.values(m.train || {})].reduce((a, b) => a + b, 0);
export function respec(m) { m.tp += spent(m); m.talents = {}; m.train = {}; }
export const canTrain = (m, k) => m.tp > 0 && (m.train?.[k] || 0) < TRAIN_MAX;
export function train(m, k) { if (!canTrain(m, k)) return false; (m.train ??= {})[k] = (m.train[k] || 0) + 1; m.tp--; return true; }

/** Catching their breath: everyone gets a little MP back after a won fight. */
export const BREATHER = 0.05;
export function breather(party) { for (const m of party) { const s = statsOf(m, party); m.mp = Math.min(s.mp, m.mp + Math.ceil(s.mp * BREATHER)); } }

// what each sibling cares about, for sorting gear best to worst
const WORTH = { eric: { atk: 1, str: 1, def: 1, res: 0.8, hp: 0.25 }, shane: { matk: 1, mag: 1, mp: 0.3, def: 0.7, res: 0.7, hp: 0.2 }, melissa: { atk: 0.8, str: 0.8, matk: 0.7, mag: 0.7, mp: 0.2, def: 0.8, res: 0.8, hp: 0.25 } };
export function worth(heroId, gearId) { const w = WORTH[heroId]; return gearId ? Object.entries(GEAR[gearId].mods).reduce((a, [k, v]) => a + v * (w[k] ?? { spd: 1.5, lck: 0.5 }[k] ?? 0.05), 0) : 0; }
