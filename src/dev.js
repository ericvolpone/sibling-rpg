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
import { delve, isDelve } from './world/delves.js';
import * as tale from './scenes/tale.js';
import { SCENES, PEOPLE, objective } from './story/ember.js';
import { ALL_PLACES } from './world/worlds.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (code, ms = 40) => { dispatchEvent(new KeyboardEvent('keydown', { code })); await wait(ms); dispatchEvent(new KeyboardEvent('keyup', { code })); await wait(60); };
window.dev = {
  state, field, scene, ui, key, wait,
  async start(hero = 0) { await wait(900); const has = document.querySelector('.titles .item span')?.textContent; if (has !== 'New game') { for (let i = 0; i < 3; i++) localStorage.removeItem(`sibling-rpg:slot${i}`); location.reload(); return 'reloaded'; } await key('Enter'); await wait(200); for (let i = 0; i < hero; i++) await key('ArrowRight'); await key('Enter'); await wait(2200); await this.skip(); return state.g.hero; },
  async skip(n = 40) { for (let i = 0; i < n && ui.busy; i++) await key('Enter'); },
  party(lvl = 10, tier = 2, ids = ['eric', 'shane', 'melissa']) { state.g.party = ids.sort((a, b) => (b === state.g.hero) - (a === state.g.hero)).map((id) => { const m = newMember(id, lvl); for (const [k, v] of Object.entries(GEAR)) if (v.who === id && v.tier === tier) m.gear[v.slot] = k; return m; }); heal(state.g.party); field.sync(); },
  async go(id, x, y) { const d = isDelve(id) ? delve(id) : id.includes(':') ? dungeon(...id.split(':').map((v, i) => (i ? +v : v))) : null; await field.enter(id, x ?? d?.spawn.x ?? 16, y ?? d?.spawn.y ?? 17, 'down'); await fade(false, 10); },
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

/** Campaign two. dev.won(18) makes a finished campaign-one save; await dev.burn({ pick, real }) plays the whole story through the real screens.
 *  pick: { 'part of a question': 'part of an answer' }; anything else takes the first answer. Puzzles are skipped by standing next to the next scene. */
Object.assign(window.dev, {
  async won(lvl = 18, tier = 3) { const g = state.g; for (const q of ['q_eric', 'q_shane', 'q_melissa', 'q_tide', 'q_king']) g.quests[q] = 'done'; g.gold = 9000; this.party(lvl, tier); await this.go('crossways', 21, 12); },
  answers: {}, asked: [],
  talker(on = true) {
    clearInterval(this.tv); if (!on) return;
    this.tv = setInterval(() => {
      if (scene.on) { if (!scene.B?.over) scene.auto = true; if (ui.busy) key('Enter', 10); return; } if (!ui.busy) return; const w = [...document.querySelectorAll('.item')].filter((e) => e.offsetParent), q = [...document.querySelectorAll('.say, .talk, .dlg, .win')].map((e) => e.textContent).join(' '); if (!w.length) return key('Enter', 10);
      const want = Object.entries(this.answers).find(([k]) => q.includes(k))?.[1], hit = want && w.find((e) => e.textContent.includes(want)); const t = hit || w[0]; this.asked.push(t.textContent.slice(0, 60)); t.click();
    }, 60);
  },
  /** One step of the story: finds whoever or whatever moves it on, stands beside it, and starts it. */
  async step1() {
    const s = state.g.tale, o = objective(s); if (!o) return false;
    const on = Object.keys(SCENES).filter((k) => SCENES[k].when(s)), spots = [];
    const { DELVES } = await import('./world/delves.js'); for (const [d, D] of Object.entries(DELVES)) for (const z of Object.keys(D.zones)) for (const e of delve(`${d}:${z}`).entities) if ((e.kind === 'scene' || e.kind === 'trig') && on.includes(e.scene)) spots.push([`${d}:${z}`, e]);
    const people = Object.entries(PEOPLE).flatMap(([m, l]) => l.filter((n) => (!n.when || n.when(s)) && n.mark?.(s)).map((n) => [m, n]));
    const pick = spots.filter(([m]) => o.at.includes(m.split(':')[0])).sort((a, b) => (SCENES[a[1].scene].boss ? 1 : 0) - (SCENES[b[1].scene].boss ? 1 : 0))[0], who = people.find(([, n]) => (this.prefer || []).includes(n.id)) || people.find(([m]) => o.at.includes(m)) || people[0];
    if (who && (!pick || o.at.includes(who[0]))) { this.log.push(`${o.name}: talk to ${who[1].id} in ${who[0]}`); await field.warp(who[0], who[0] === 'ember' ? ALL_PLACES[who[1].near].x : 16, who[0] === 'ember' ? ALL_PLACES[who[1].near].y + 1 : 17, 'down'); await wait(100); await this.idle(); if (JSON.stringify(s) === this.snap && (!who[1].when || who[1].when(s)) && who[1].mark(s)) await field.chat(who[1]); }
    else if (pick) { this.log.push(`${o.name}: ${pick[1].scene} in ${pick[0]}`); await field.warp(pick[0], delve(pick[0]).spawn.x, delve(pick[0]).spawn.y, 'up'); await wait(50); await tale.face(pick[1].scene); }
    else if (JSON.stringify(s) !== this.auto) { this.auto = JSON.stringify(s); this.log.push(`${o.name}: walk into ${o.at[0]}`); await field.warp(o.at[0], 16, 17, 'down'); await wait(200); }
    else { this.log.push(`${o.name}: nothing to do! ${o.at}`); return false; }
    await this.idle(); return true;
  },
  /** Back to the start of the story at level 30, in Cinderhold. */
  async reset(lvl = 30, tier = 4) { const { newTale } = await import('./story/ember.js'); state.g.tale = { ...newTale(), met: 1, arrived: 1 }; state.g.puz = {}; state.g.gold = 9000; for (const k of Object.keys(state.g.flags)) if (k.startsWith('c_')) delete state.g.flags[k]; this.party(lvl, tier); await this.go('cinderhold', 16, 20); this.same = 0; this.auto = ''; },
  async burn({ pick = {}, prefer = [], real = false, max = 60 } = {}) {
    this.prefer = prefer;    this.log = []; this.asked = []; this.answers = pick; this.done = false; const f = field.fight; if (!real) field.fight = async (l) => { this.log.push(`  fight ${l.map((e) => e.id).join('+')} L${l[0].lvl}`); return 'win'; };
    this.talker(); field.noFights = true;
    try { for (let i = 0; i < max && state.g.tale.beat !== 'done'; i++) { const a = JSON.stringify(state.g.tale); this.snap = a; if (!(await this.step1())) break; if (JSON.stringify(state.g.tale) === a && ++this.same > 3) { this.log.push('STUCK'); break; } if (JSON.stringify(state.g.tale) !== a) this.same = 0; } this.log.push(`ended at ${state.g.tale.beat}/${state.g.tale.end}`); } catch (e) { this.log.push(`FAILED ${e.stack?.slice(0, 400)}`); }
    field.fight = f; this.talker(false); field.noFights = false; this.done = true; return this.log;
  }, same: 0,
  /** Plays a written-down puzzle solution with the real movement: dev.solve('slag:drifts', ['step up', 'push left', 'act up', ...]). */
  async solve(id, moves) {
    const g = state.g, jet = field.jetOn; delete g.puz[id]; await this.go(id); field.noFights = true; field.jetOn = () => false; this.talker(); this.answers = {}; const ff = field.fight; field.fight = async () => 'win'; let i = 0, why = '';
    const settleDown = async () => { for (let k = 0; k < 400 && (field.move || ui.busy || field.locked); k++) { if (field.move) field.update(0.1); else await wait(15); } };
    for (; i < moves.length; i++) {
      const [what, d] = moves[i].split(' '), at = [g.x, g.y, g.map, JSON.stringify(field.puz)].join(); if (what === 'scene') { const e = field.ents.find((q) => q.scene === d); if (!e) { why = `no scene ${d}`; break; } await tale.face(d); await settleDown(); continue; }
      if (what === 'step' || what === 'push') field.step(d); else { g.dir = d; if (what === 'hop') field.hop(); else field.act(); }
      await settleDown(); if (g.map === at.split(',')[2] && [g.x, g.y, g.map, JSON.stringify(field.puz)].join() === at) { why = `stuck at ${g.x},${g.y} on move ${i} (${moves[i]})`; break; }
    }
    this.talker(false); field.jetOn = jet; field.fight = ff; await wait(700); return `${id}: ${why || `done in ${moves.length} moves, now on ${g.map}`}`;
  },
});
