/** Party members: stats, leveling, talents, gear. No DOM. */
import { HEROES, MAX_LEVEL, xpNeed, TRAIN, TRAIN_MAX, LOADOUT, START_POINTS } from '../data/heroes.js';
import { WEBS, BUILDS } from '../data/webs.js';
import { GEAR } from '../data/items.js';

export const START = 's'; // the middle of every web, always learned
/** nodes: learned node ids. load: up to six skill ids to bring into battle. plan: a ready-made build being followed. */
export function newMember(id, lvl = 1) {
  return { id, lvl, xp: 0, hp: 1, mp: 1, gear: { ...HEROES[id].gear }, nodes: [START], load: [WEBS[id].nodes[START].skill], tp: START_POINTS + lvl - 1 };
}
export const webOf = (m) => WEBS[m.id];

/** Every talent modifier, added up. */
export function modsOf(m) {
  const out = {}, W = WEBS[m.id].nodes;
  for (const id of m.nodes) for (const [k, v] of Object.entries(W[id]?.mods || {})) out[k] = (out[k] || 0) + v;
  return out;
}

export function statsOf(m, party = [m]) {
  const h = HEROES[m.id], s = {}, mods = modsOf(m);
  for (const k of Object.keys(h.base)) s[k] = h.base[k] + h.grow[k] * (m.lvl - 1);
  s.atk = 0; s.matk = 0;
  for (const gid of Object.values(m.gear)) {
    if (!gid) continue;
    for (const [k, v] of Object.entries(GEAR[gid].mods)) s[k] = (s[k] || 0) + v;
  }
  for (const k of Object.keys(h.base)) s[k] *= 1 + (mods[k] || 0);
  for (const [k, n] of Object.entries(m.train || {})) s[k] += TRAIN[k] * n; // flat, on top of everything
  const breakfast = party.reduce((a, p) => a + (modsOf(p).partyHp || 0), 0);
  s.hp *= 1 + breakfast;
  for (const k of Object.keys(s)) s[k] = Math.round(s[k]);
  s.crit = 0.04 + s.lck * 0.004 + (mods.crit || 0);
  return s;
}

/** Every skill learned, and the ones equipped for battle. */
export const knownSkills = (m) => m.nodes.map((id) => WEBS[m.id].nodes[id]?.skill).filter(Boolean);
export const skillsOf = (m) => m.load;
export function toggleSkill(m, id) {
  if (m.load.includes(id)) { if (m.load.length < 2) return false; m.load = m.load.filter((s) => s !== id); return true; }
  if (m.load.length >= LOADOUT || !knownSkills(m).includes(id)) return false;
  m.load = [...m.load, id]; return true;
}

export function heal(party) { for (const m of party) { const s = statsOf(m, party); m.hp = s.hp; m.mp = s.mp; } }
export function clampVitals(party) { for (const m of party) { const s = statsOf(m, party); m.hp = Math.min(m.hp, s.hp); m.mp = Math.min(m.mp, s.mp); } }

/** Adds XP; returns [{lvl}] for each level gained. */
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
    ups.push({ lvl: m.lvl });
  }
  return ups;
}

const has = (m, id) => m.nodes.includes(id);
export const reachable = (m, id) => !has(m, id) && WEBS[m.id].nodes[id].links.some((l) => has(m, l));
export const canLearn = (m, id) => m.tp > 0 && reachable(m, id);
export function learn(m, id) {
  if (!canLearn(m, id)) return false;
  m.nodes.push(id); m.tp--; const s = WEBS[m.id].nodes[id].skill; if (s && m.load.length < LOADOUT) m.load = [...m.load, s];
  return true;
}
/** A point can come back out as long as everything else stays connected to the middle. */
export function canForget(m, id) {
  if (id === START || !has(m, id)) return false;
  const seen = new Set([START]), q = [START];
  for (const x of q) for (const l of WEBS[m.id].nodes[x].links) if (l !== id && has(m, l) && !seen.has(l)) { seen.add(l); q.push(l); }
  return seen.size === m.nodes.length - 1;
}
export function forget(m, id) {
  if (!canForget(m, id)) return false;
  m.nodes = m.nodes.filter((n) => n !== id); m.tp++; const s = WEBS[m.id].nodes[id].skill; if (s) m.load = m.load.filter((x) => x !== s);
  if (!m.load.length) m.load = [WEBS[m.id].nodes[START].skill]; return true;
}
export const spent = (m) => m.nodes.length - 1 + Object.values(m.train || {}).reduce((a, b) => a + b, 0);
export function respec(m) { m.tp += spent(m); m.nodes = [START]; m.load = [WEBS[m.id].nodes[START].skill]; m.train = {}; delete m.plan; }

/** Ready-made builds: spend whatever points there are along the route, and equip its skills as they come. */
export const buildOf = (m, name = m.plan) => BUILDS[m.id].find((b) => b.name === name);
export function followBuild(m, name) {
  const b = buildOf(m, name); if (!b) return 0; let n = 0; m.plan = b.name;
  for (const id of b.route) { if (!m.tp) break; if (learn(m, id)) n++; }
  const known = knownSkills(m), want = b.load.filter((s) => known.includes(s)); m.load = [...new Set([...want, ...m.load, ...known])].slice(0, LOADOUT); return n;
}
/** Would following this build waste points already spent off its route? */
export const offRoute = (m, name) => { const b = buildOf(m, name); return m.nodes.some((n) => n !== START && !b.route.includes(n)); };

/** Saves from before the talent webs: hand every talent point back. Stat training stays. */
export function upgrade(m) {
  if (m.nodes) return false;
  const old = Object.values(m.talents || {}).reduce((a, b) => a + b, 0); delete m.talents;
  m.tp = (m.tp || 0) + old + START_POINTS; m.nodes = [START]; m.load = [WEBS[m.id].nodes[START].skill]; return true;
}
export const canTrain = (m, k) => m.tp > 0 && (m.train?.[k] || 0) < TRAIN_MAX;
export function train(m, k) { if (!canTrain(m, k)) return false; (m.train ??= {})[k] = (m.train[k] || 0) + 1; m.tp--; return true; }

/** Catching their breath: everyone gets a little MP back after a won fight. */
export const BREATHER = 0.05;
export function breather(party) { for (const m of party) { const s = statsOf(m, party); m.mp = Math.min(s.mp, m.mp + Math.ceil(s.mp * BREATHER)); } }

// what each sibling cares about, for sorting gear best to worst
const WORTH = { eric: { atk: 1, str: 1, def: 1, res: 0.8, hp: 0.25 }, shane: { matk: 1, mag: 1, mp: 0.3, def: 0.7, res: 0.7, hp: 0.2 }, melissa: { atk: 0.8, str: 0.8, matk: 0.7, mag: 0.7, mp: 0.2, def: 0.8, res: 0.8, hp: 0.25 } };
export function worth(heroId, gearId) { const w = WORTH[heroId]; return gearId ? Object.entries(GEAR[gearId].mods).reduce((a, [k, v]) => a + v * (w[k] ?? { spd: 1.5, lck: 0.5 }[k] ?? 0.05), 0) : 0; }
