/** The save game. `g` is everything that persists; the rest of the code reads and writes it directly. */
import { newMember, heal, gainXp, statsOf, clampVitals, upgrade } from './party.js';
import { HEROES, xpNeed } from '../data/heroes.js';
import { GEAR, ITEMS } from '../data/items.js';
import { audio } from './audio.js';
import { EMBER_LV } from '../world/ember.js';

const KEY = 'sibling-rpg:', V = 1;
export let g = null;
export const opts = { speed: 1, style: 'modern', ...read('opts') };
Object.assign(audio, { music: opts.music ?? audio.music, sfx: opts.sfx ?? audio.sfx });
function read(k) { try { return JSON.parse(localStorage.getItem(KEY + k)) || null; } catch { return null; } }
function write(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } }
export const saveOpts = () => write('opts', { ...opts, music: audio.music, sfx: audio.sfx });

export function newGame(hero, slot) {
  g = { v: V, slot, hero, party: [newMember(hero)], gold: 60, items: { potion: 3, herb: 2 }, bag: [], quests: {}, kills: {}, killBase: {}, flags: {}, zoneLv: {}, seen: '0'.repeat(2400), way: [], puz: {}, map: HEROES[hero].home, x: 16, y: 17, dir: 'down', last: HEROES[hero].home, time: 0, weak: {}, picked: {} };
  g.seen2 = '0'.repeat(32 * 22); heal(g.party); return g;
}
export const slots = () => [0, 1, 2].map((i) => read(`slot${i}`));
export function load(i) {
  g = read(`slot${i}`); if (!g) return g;
  if (g.party.map(upgrade).some(Boolean)) { clampVitals(g.party); g.flags.newTalents = 1; }
  g.puz ??= {}; g.seen2 ??= '0'.repeat(32 * 22);
  return g;
}
export function save() { g.at = Date.now(); return write(`slot${g.slot}`, g); }
export function erase(i) { try { localStorage.removeItem(`${KEY}slot${i}`); } catch { /* storage blocked */ } }

export const has = (id) => g.party.some((m) => m.id === id);
export const avgLevel = () => Math.round(g.party.reduce((a, m) => a + m.lvl, 0) / g.party.length);

/** Danger level of a zone. Sibling home zones settle on a level the first time you arrive. */
export function zoneLevel(zone, commit = false) {
  const n = g.party.length, home = { highlands: 'eric', fernwood: 'shane', meadow: 'melissa' }[zone];
  if (home) { if (home === g.hero) return 1; const lv = g.zoneLv[zone] ?? [0, 3, 6, 8][n]; if (commit) g.zoneLv[zone] = lv; return lv; }
  return { heartland: [0, 3, 6, 8][n], mirewood: 8, saltcoast: 9, frost: 13, sea: 13, ...EMBER_LV }[zone] ?? 1;
}

export function giveItem(id, n = 1) { g.items[id] = (g.items[id] || 0) + n; }
export function takeItem(id, n = 1) { g.items[id] = (g.items[id] || 0) - n; if (g.items[id] <= 0) delete g.items[id]; }
/** Loot is ['itemId', n], ['gold', n], or ['g:gear', ...one per sibling]. Returns display text. */
export function giveLoot(l) {
  if (l[0] === 'gold') { g.gold += l[1]; return `${l[1]} gold`; }
  if (l[0].startsWith('g:')) {
    let ids = l.map((x) => x.slice(2));
    if (ids.length > 1) { // whoever in the party is furthest behind on that slot
      const worst = g.party.slice().sort((a, b) => tierIn(a, ids) - tierIn(b, ids))[0]; ids = ids.filter((i) => GEAR[i].who === worst.id);
    }
    g.bag.push(ids[0]); return GEAR[ids[0]].name;
  }
  giveItem(l[0], l[1]); return `${ITEMS[l[0]].name}${l[1] > 1 ? ` ×${l[1]}` : ''}`;
}
const tierIn = (m, ids) => GEAR[m.gear[GEAR[ids[0]].slot]]?.tier ?? -1;

export function recruit(id) {
  const m = newMember(id, Math.max(3, avgLevel())), tier = m.lvl >= 6 ? 1 : 0;
  if (tier) for (const [k, v] of Object.entries(GEAR)) if (v.who === id && v.tier === 1) m.gear[v.slot] = k;
  g.party.push(m); const s = statsOf(m, g.party); m.hp = s.hp; m.mp = s.mp; return m;
}
export const questXp = (k) => Math.round(xpNeed(Math.max(...g.party.map((m) => m.lvl))) * k);
export const partyXp = (n) => g.party.map((m) => ({ m, ups: gainXp(m, n, g.party) })).filter((r) => r.ups.length);

/** Lifts the fog around a spot on whichever overworld you're on. The fog is a string of 0s and 1s, one per 4x4 tiles. */
export function reveal(x, y) {
  const [k, W, H] = g.map === 'ember' ? ['seen2', 32, 22] : ['seen', 60, 40], cx = (x / 4) | 0, cy = (y / 4) | 0; let s = null;
  for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const X = cx + i, Y = cy + j; if (i * i * 0.6 + j * j > 11 || X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (g[k][q] !== '1') { s ??= [...g[k]]; s[q] = '1'; } }
  if (s) { g[k] = s.join(''); return true; } return false;
}
