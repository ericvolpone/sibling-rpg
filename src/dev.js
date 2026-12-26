/** Dev-only helpers for testing in the console: dev.party(lvl), dev.go('quarry:0'), dev.boss('gravelmaw', 5). Not in the build. */
import * as state from './core/state.js';
import { field } from './scenes/field.js';
import { scene } from './scenes/battle.js';
import { ui, fade } from './ui/ui.js';
import { newMember, heal, learn, canLearn, followBuild } from './core/party.js';
import { WEBS, BUILDS } from './data/webs.js';
import { makeEnemy, rollGroup } from './core/battle.js';
import { GEAR } from './data/items.js';
import { ENCOUNTERS } from './data/enemies.js';
import { dungeon } from './world/dungeon.js';
import { canStep, canHop, DIRS, idx } from './world/tiles.js';
import { PLACES, ZONES } from './world/overworld.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (code, ms = 40) => { dispatchEvent(new KeyboardEvent('keydown', { code })); await wait(ms); dispatchEvent(new KeyboardEvent('keyup', { code })); await wait(60); };
window.dev = {
  state, field, scene, ui, key, wait,
  async start(hero = 0) { await wait(900); const has = document.querySelector('.titles .item span')?.textContent; if (has !== 'New game') { for (let i = 0; i < 3; i++) localStorage.removeItem(`sibling-rpg:slot${i}`); location.reload(); return 'reloaded'; } await key('Enter'); await wait(200); for (let i = 0; i < hero; i++) await key('ArrowRight'); await key('Enter'); await wait(2200); await this.skip(); return state.g.hero; },
  async skip(n = 40) { for (let i = 0; i < n && ui.busy; i++) await key('Enter'); },
  party(lvl = 10, tier = 2, ids = ['eric', 'shane', 'melissa']) { state.g.party = ids.sort((a, b) => (b === state.g.hero) - (a === state.g.hero)).map((id) => { const m = newMember(id, lvl); for (const [k, v] of Object.entries(GEAR)) if (v.who === id && v.tier === tier) m.gear[v.slot] = k; return m; }); heal(state.g.party); field.sync(); },
  async go(id, x, y) { const d = id.includes(':') ? dungeon(...id.split(':').map((v, i) => (i ? +v : v))) : null; await field.enter(id, x ?? d?.spawn.x ?? 16, y ?? d?.spawn.y ?? 17, 'down'); await fade(false, 10); },
  boss: (id, lvl) => { field.fight([makeEnemy(id, lvl, state.g.party.length)], { boss: true }); }, fight: (z, lvl) => { field.fight(rollGroup(ENCOUNTERS[z], lvl, state.g.party.length)); },
};

/** An autoplayer that walks the real maps with the real movement rules. await dev.play() runs the current hero's home quest and recruits the others. */
const FL = new Set(['place', 'stairs', 'door']);
Object.assign(window.dev, {
  /** Follow build number n for everyone, then spend what's left at random. */
  talents(n = 0) { for (const m of state.g.party) { followBuild(m, BUILDS[m.id][n % 4].name); while (m.tp > 0) { const o = Object.keys(WEBS[m.id].nodes).filter((k) => canLearn(m, k)); learn(m, o[Math.floor(Math.random() * o.length)]); } } heal(state.g.party); field.sync(); },
  log: [], bot(on = true) { clearInterval(this.iv); if (on) this.iv = setInterval(() => { if (scene.on && !scene.B.over) scene.auto = true; if (ui.busy) key('Enter', 20); }, 170); },
  /** Shortest path, going around the high-level zones when there is a way around. */
  route(tx, ty, beside, safe = field.map.id === 'world') {
    const M = field.map, hard = safe ? ['frost', 'mirewood'].map((z) => ZONES.indexOf(z)).filter((z) => z >= 0) : [], g = state.g, from = new Map([[idx(M, g.x, g.y), null]]), q = [[g.x, g.y]];
    for (let k = 0; k < q.length; k++) {
      const [x, y] = q[k]; if (beside ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty) { const p = []; let c = idx(M, x, y); while (from.get(c)) { p.unshift(from.get(c)); c = from.get(c).c; } return p; }
      for (const [d, [dx, dy]] of Object.entries(DIRS)) for (const hop of [0, 1]) {
        const n = hop ? canHop(M, x, y, dx, dy, field.swim) : canStep(M, x, y, dx, dy, field.swim) ? 1 : 0, nx = x + dx * n, ny = y + dy * n; if (!n || from.has(idx(M, nx, ny)) || field.solid(nx, ny) || (safe && hard.includes(M.zone[idx(M, nx, ny)]) && !hard.includes(M.zone[idx(M, x, y)]))) continue;
        if (field.ents.some((e) => FL.has(e.kind) && e.x === nx && e.y === ny) && !(nx === tx && ny === ty)) continue;
        from.set(idx(M, nx, ny), { c: idx(M, x, y), d, hop }); q.push([nx, ny]);
      }
    }
    return safe ? this.route(tx, ty, beside, false) : null;
  },
  idle: async () => { for (let i = 0, n = 0; n < 4 && i < 2400; i++) { n = ui.busy || field.locked || field.move || scene.on ? 0 : n + 1; await wait(50); } },
  async walk(tx, ty, beside = false) {
    const map = state.g.map; let hops = 0;
    for (let i = 0; i < 900; i++) {
      await this.idle(); if (state.g.map !== map) return hops; const p = this.route(tx, ty, beside); if (!p) throw Error(`no route on ${map} from ${state.g.x},${state.g.y} to ${tx},${ty}`); if (!p.length) return hops;
      for (const s of p) { if (field.locked || ui.busy || state.g.map !== map) break; const a = [state.g.x, state.g.y].join(); if (s.hop) { state.g.dir = s.d; field.hop(); hops++; } else field.step(s.d); if (a === [state.g.x, state.g.y].join()) break; for (let k = 0; k < 9 && field.move; k++) field.update(0.1); await wait(2); }
    }
    throw Error('walk never arrived');
  },
  async use(f) { const e = field.ents.find(f); if (!e) throw Error(`nothing to use on ${state.g.map}: ${f}`); await this.walk(e.x, e.y, true); const g = state.g; g.dir = Object.keys(DIRS).find((d) => g.x + DIRS[d][0] === e.x && g.y + DIRS[d][1] === e.y); if (e.kind === 'boss') field.step(g.dir); else field.act(); await wait(300); await this.idle(); return e; },
  async visit(place) { if (state.g.map !== 'world') { const M = field.map; if (M.town) { await this.walk(16, M.h - 1); field.step('down'); } else { const e = field.ents.find((q) => q.kind === 'stairs' && q.to !== 'down'); await this.walk(e.x, e.y); } await wait(900); await this.idle(); if (state.g.map !== 'world') return this.visit(place); } const p = PLACES[place]; await this.walk(p.x, p.y); await wait(900); await this.idle(); this.log.push(`at ${state.g.map}`); },
  async clear(id) { await this.visit(id); const e = field.ents.find((q) => q.kind === 'stairs' && q.to === 'down'); await this.walk(e.x, e.y); await wait(900); await this.idle(); const c = field.ents.find((q) => q.kind === 'crystal'); if (c) await this.use((q) => q.kind === 'crystal'); await this.use((q) => q.kind === 'boss'); this.log.push(`${id} boss: ${state.g.flags[`boss_${id}`] ? 'beaten' : 'NOT beaten'}, now on ${state.g.map}`); },
  async quest(id) {
    const g = state.g, q = { q_eric: ['stonehearth', 'quarry'], q_shane: ['fernveil'], q_melissa: ['bloomhaven', 'thornroot'], q_tide: ['saltwick', 'grotto'], q_king: ['crossways', 'shrine'] }[id], town = q[0];
    const giver = (e) => e.kind === 'npc' && e.npc.quest?.(g) === id; if (g.map !== town) await this.visit(town); await this.use(giver); this.log.push(`${id}: ${g.quests[id]}`);
    if (id === 'q_shane') { await this.visit_out(); for (let i = 0; i < 3; i++) { const e = field.ents.find((k) => k.kind === 'pickup'); await this.walk(e.x, e.y); await wait(100); } } else await this.clear(q[1]);
    await this.visit(town); await this.use(giver); this.log.push(`${id}: ${g.quests[id]}, party ${g.party.map((m) => `${m.id} ${m.lvl}`).join(' ')}`);
  },
  async visit_out() { const M = field.map; await this.walk(16, M.h - 1); field.step('down'); await wait(900); await this.idle(); },
  play(ids = [`q_${state.g.hero}`, ...['q_eric', 'q_shane', 'q_melissa'].filter((q) => q !== `q_${state.g.hero}`)]) { this.log = []; this.bot(); this.done = false; (async () => { try { for (const q of ids) await this.quest(q); this.log.push('FINISHED'); } catch (e) { this.log.push(`FAILED ${e.message}`); } this.bot(false); this.done = true; })(); },
});
