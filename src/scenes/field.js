/** Walking around: the overworld, towns and dungeons. */
import { ctx, view } from '../core/view.js';
import { g, save, zoneLevel, giveLoot, giveItem, reveal, has, avgLevel } from '../core/state.js';
import { heal } from '../core/party.js';
import { input, direction, releaseAll } from '../core/input.js';
import { sfx, play } from '../core/audio.js';
import { ui, el, root, say, ask, toast, banner, bannerUp, fade, bar } from '../ui/ui.js';
import { statsOf } from '../core/party.js';
import { Ground, object, prop, house, townIcon, TS } from '../art/tiles.js';
import { walker, portrait, outfit, LOOKS } from '../art/people.js';
import { monster } from '../art/monsters.js';
import { PLACES, ZONES } from '../world/overworld.js';
import { WORLDS, ALL_PLACES, worldOf } from '../world/worlds.js';
import { delve, isDelve, DELVES, CHIMES, freshState, settle, push, blockAt, lever, ring, slides } from '../world/delves.js';
import { SCENES, CAST, shut, door as doorOf } from '../story/ember.js';
import { runScene, autos, sceneOn, face as confront, sable } from './tale.js';
import { dungeon, DUNGEONS } from '../world/dungeon.js';
import { town, TOWNS } from '../world/town.js';
import { T, O, DIRS, canStep, canHop, standable, idx, inside } from '../world/tiles.js';
import { ENEMIES, ENCOUNTERS } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { QUESTS, questReady, tracker } from '../data/quests.js';
import { rollGroup, makeEnemy } from '../core/battle.js';
import { talk } from './story.js';
import { shop, rest } from './shop.js';
import { drawMini } from './map.js';
import { hash } from '../core/rng.js';

const FLAT = new Set(['herb', 'pickup', 'stairs', 'fish', 'door', 'plate', 'jet', 'trig']);
const HOT = new Set(['ashfields', 'glasswood', 'slaglands', 'scorch']);
const hud = document.getElementById('hud');
const game = { battle: null }; // set by main: runs a fight and returns 'win' | 'lose' | 'fled'
export const setBattle = (f) => { game.battle = f; };

export const field = {
  on: false, map: null, ground: null, t: 0, move: null, ents: [], trail: [], zone: null, danger: 0, next: 20, parts: [], tags: [],

  async enter(id, x, y, dir = g.dir) {
    g.map = id; this.map = WORLDS[id] ? WORLDS[id].map() : isDelve(id) ? delve(id) : id.includes(':') ? dungeon(...id.split(':').map((v, i) => (i ? +v : v))) : town(id);
    this.map.gnd ??= new Ground(this.map); this.ground = this.map.gnd;
    this.puz = this.map.delve ? (g.puz[id] ??= freshState(this.map)) : null; this.resettle();
    this.ents = this.map.entities.filter((e) => this.present(e)).map((e) => ({ ...e, src: e })); this.blocks();
    this.move = null; this.place(x, y, dir); this.zone = null; this.next = 14 + Math.random() * 14; this.danger = 0; this.on = true; hud.hidden = false; releaseAll();
    this.music(); this.zoneCheck(true); this.refresh();
  },
  place(x, y, dir) { g.x = x; g.y = y; g.dir = dir; this.trail = Array.from({ length: 4 }, () => ({ x, y, dir })); if (WORLDS[this.map.id]) reveal(x, y); this.safe = { x, y }; },
  /** Re-work gates and lava channels after a puzzle or the story changes something. */
  resettle() { const M = this.map; if (!M.delve) return; for (const i of settle(M, this.puz, (k) => !sceneOn(k), g.tale?.road)) this.ground.touch(i % M.w, (i / M.w) | 0); },
  blocks() { if (this.puz) for (const [k, [x, y]] of this.puz.bl.entries()) this.ents.push({ kind: 'block', k, x, y, src: `block${k}` }); },
  music() { const M = this.map, hot = worldOf(M.id).id === 'ember'; play(M.delve ? 'delve' : M.dungeon ? 'dungeon' : M.town ? (hot ? 'cinderhold' : 'town') : hot ? 'ember' : 'world'); },
  get swim() { return !!g.flags.swim; },

  present(e) {
    if (['chest', 'shrine'].includes(e.kind)) return true;
    if (e.kind === 'scene' || e.kind === 'trig') return sceneOn(e.scene);
    if (e.kind === 'gate') return this.map.shut.has(e.gate);
    if (e.npc?.when) return !!e.npc.when(e.npc.tale ? g.tale || {} : g);
    if (e.kind === 'pickup') return g.quests[e.quest] === 'active' && !g.flags[e.id];
    if (e.kind === 'boss' || e.kind === 'elite') return !g.flags[e.id];
    if (e.kind === 'herb') return !((g.picked[e.id] || 0) > g.time);
    if (e.npc?.hero) return !has(e.npc.hero);
    return true;
  },
  /** Re-read what should be on the map after a quest or fight changes something. */
  sync() { const old = new Map(this.ents.map((e) => [e.src, e])); this.ents = this.map.entities.filter((e) => this.present(e)).map((e) => old.get(e) || { ...e, src: e }); this.blocks(); this.refresh(); },
  solid(x, y) { return this.ents.find((e) => !FLAT.has(e.kind) && e.kind !== 'place' && (e.x === x && e.y === y || e.mv && e.mv.x === x && e.mv.y === y)); },
  near(x, y) { return this.ents.find((e) => e.x === x && e.y === y); },

  // ------------------------------------------------------------ update
  update(dt) {
    this.t += dt; if (!ui.busy) g.time += dt;
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.parts = this.parts.filter((p) => p.t < p.life);
    if (this.move) { const m = this.move; m.t += dt / m.dur; if (m.t >= 1) { this.move = null; this.arrive(m); } }
    if (ui.busy || this.locked) return;
    for (const e of this.ents) if (e.kind === 'block' && e.mv) { e.mv.t += dt * 7; if (e.mv.t >= 1) e.mv = null; }
    if (this.map.delve && !this.move) { const j = this.near(g.x, g.y); if (j?.kind === 'jet') { if (this.jetOn(j)) this.scald(); } else this.safe = { x: g.x, y: g.y }; }
    this.wander(dt);
    if (!this.move) { const d = direction(); if (d) this.step(d); }
  },
  wander(dt) {
    for (const e of this.ents) {
      if (e.kind !== 'npc') continue;
      if (e.mv) { e.mv.t += dt * 2.6; if (e.mv.t >= 1) { e.x = e.mv.x; e.y = e.mv.y; e.mv = null; } continue; }
      if (!e.npc.wander || Math.random() > dt * 0.5) continue;
      const k = Object.keys(DIRS)[Math.floor(Math.random() * 4)], [dx, dy] = DIRS[k], x = e.x + dx, y = e.y + dy; e.dir = k;
      if (Math.abs(x - e.hx) + Math.abs(y - e.hy) <= e.npc.wander && canStep(this.map, e.x, e.y, dx, dy) && !this.solid(x, y) && !(x === g.x && y === g.y) && !this.near(x, y)) e.mv = { x, y, t: 0 };
    }
  },
  jetOn(e) { return ((this.t / 3 + e.phase) % 1) < 0.28; },
  /** Caught by a steam jet: a little damage, and back to the last safe tile. */
  scald() { sfx('fire'); this.burst('#ffffff'); for (const m of g.party) if (m.hp > 0) m.hp = Math.max(1, m.hp - Math.round(statsOf(m, g.party).hp * 0.07)); toast('Scalded! Wait for the jet to stop.'); const { x, y } = this.safe; this.trail = Array.from({ length: 4 }, () => ({ x, y, dir: g.dir })); this.move = { fx: g.x, fy: g.y, x, y, t: 0, dur: 0.25, hop: 1, still: true }; g.x = x; g.y = y; this.refresh(); },
  shove(e, d) {
    const [dx, dy] = DIRS[d], x = e.x, y = e.y, r = push(this.map, this.puz, x, y, dx, dy); if (!r) { if (this.t - (this.thud || 0) > 0.5) { this.thud = this.t; sfx('no'); } return; }
    this.resettle(); if (r === 'sink') { sfx('splash'); sfx('quake'); for (let k = 0; k < 14; k++) this.parts.push({ x: (x + dx) * TS + 8, y: (y + dy) * TS + 8, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, t: 0, life: 0.6, c: k % 2 ? '#ffb02c' : '#8a8088' }); toast('The block sinks, and cools into a stepping stone.'); this.move = { fx: g.x, fy: g.y, x: g.x, y: g.y, t: 0, dur: 0.25, hop: 0, still: true }; this.sync(); return; }
    const open = this.map.P.plates.filter((i) => this.puz.bl.some(([a, b]) => idx(this.map, a, b) === i)).length; sfx(this.map.P.plates.includes(idx(this.map, x + dx, y + dy)) ? 'ok' : 'hop'); this.sync();
    const b = this.ents.find((q) => q.kind === 'block' && q.x === x + dx && q.y === y + dy); if (b) b.mv = { fx: x, fy: y, t: 0 }; if (open && open === this.map.P.plates.length && this.map.P.plates.includes(idx(this.map, x + dx, y + dy))) { sfx('quest'); toast('Something heavy unlocks.', 'big'); }
    this.go(x, y, d, 0.24);
  },
  step(d) {
    const [dx, dy] = DIRS[d]; g.dir = d; const x = g.x + dx, y = g.y + dy;
    if (this.map.town && !inside(this.map, x, y)) return this.leaveTown();
    const e = this.solid(x, y); if (e && (e.kind === 'boss' || e.kind === 'elite')) { this.touch(e); return; }
    if (e?.kind === 'block') return this.shove(e, d);
    if (e?.kind === 'scene' && SCENES[e.scene].boss) { this.locked = true; releaseAll(); confront(e.scene).finally(() => { this.locked = false; }); return; }
    if (e || !canStep(this.map, g.x, g.y, dx, dy, this.swim)) return;
    const gr = this.map.ground[idx(this.map, x, y)], slow = gr === T.DEEP ? 1.5 : gr === T.SHALLOW ? 1.3 : 1;
    this.go(x, y, d, (input.held.has('run') ? 0.105 : 0.17) * slow);
  },
  hop() {
    if (this.move || ui.busy || this.locked) return;
    const [dx, dy] = DIRS[g.dir], n = canHop(this.map, g.x, g.y, dx, dy, this.swim);
    sfx('hop');
    if (n && !this.solid(g.x + dx * n, g.y + dy * n)) this.go(g.x + dx * n, g.y + dy * n, g.dir, 0.17 + n * 0.09, n);
    else this.move = { fx: g.x, fy: g.y, x: g.x, y: g.y, t: 0, dur: 0.24, hop: 1, still: true };
  },
  go(x, y, dir, dur, hop = 0) { this.trail.unshift({ x: g.x, y: g.y, dir }); this.trail.length = 4; this.move = { fx: g.x, fy: g.y, x, y, t: 0, dur, hop }; g.x = x; g.y = y; },

  async arrive(m) {
    if (m.still) return; const M = this.map, i = idx(M, g.x, g.y), gr = M.ground[i];
    if (gr <= T.SHALLOW) { this.ripple(); if (m.hop) sfx('splash'); }
    if (WORLDS[M.id]) reveal(g.x, g.y); this.miniDirty = true;
    const e = this.ents.find((q) => q.x === g.x && q.y === g.y && q.kind !== 'plate');
    if (slides(M, g.x, g.y)) { const [dx, dy] = DIRS[g.dir], x = g.x + dx, y = g.y + dy; if (canStep(M, g.x, g.y, dx, dy) && !this.solid(x, y)) { if (!m.slid) sfx('hop'); this.go(x, y, g.dir, 0.085); this.move.slid = 1; return; } if (m.slid) sfx('block'); }
    if (e) {
      if (e.kind === 'place') return this.enterPlace(e);
      if (e.kind === 'door') return this.door(e);
      if (e.kind === 'stairs') return this.stairs(e);
      if (e.kind === 'trig') return runScene(SCENES[e.scene].run);
      if (e.kind === 'herb') { const h = e.item || 'herb'; g.picked[e.id] = g.time + 420; giveItem(h); sfx('coin'); toast(`Picked ${h === 'herb' ? 'a Wild Herb' : 'an Emberbloom'}`); this.sync(); }
      if (e.kind === 'pickup') { g.flags[e.id] = 1; giveItem(e.item); sfx('quest'); toast(`Found: <b class="gold">${ITEMS[e.item].name}</b>`, 'big'); this.sync(); return; }
    }
    this.zoneCheck(); this.hint(); this.encounter(i, gr);
  },
  ripple() { const c = this.px(); this.parts.push({ x: c.x + 8, y: c.y + 14, vx: 0, vy: 0, t: 0, life: 0.5, ring: 1 }); },

  // ------------------------------------------------------------ danger
  zoneAt() { const M = this.map; if (M.town) return null; if (M.dungeon) return M.dungeon; const i = idx(M, g.x, g.y); if (M.id === 'ember') return worldOf('ember').zones[M.zone[i]] === 'lava' ? 'ashfields' : worldOf('ember').zones[M.zone[i]]; return M.ground[i] === T.DEEP ? 'sea' : ZONES[M.zone[i]] === 'sea' ? 'heartland' : ZONES[M.zone[i]]; },
  level(commit) {
    const M = this.map, z = this.zoneAt(); if (!z) return 0;
    if (M.delve) return M.lv + Math.min(2, Object.keys(DELVES[M.dungeon].zones).indexOf(M.zoneId));
    if (M.dungeon) { const D = DUNGEONS[z]; return D.fixed ? D.lv + M.floor : zoneLevel({ quarry: 'highlands', thornroot: 'meadow' }[z], commit) + D.lv; }
    const home = { highlands: 'stonehearth', fernwood: 'fernveil', meadow: 'bloomhaven' }[z], p = PLACES[home];
    return zoneLevel(z, commit) + (p ? Math.min(2, Math.floor(Math.hypot(g.x - p.x, g.y - p.y) / 17)) : 0);
  },
  zoneCheck(first) {
    const z = this.zoneAt(); if (this.map.town) { banner(this.map.theme.name, 'Safe haven'); this.zone = null; return; }
    if (z === this.zone) return;
    if (!first && this.pend === z) { if (++this.pendN < 5) return; } else if (!first) { this.pend = z; this.pendN = 0; return; } // ignore ragged borders
    if (this.map.delve) { this.zone = z; banner(this.map.theme.title, `${this.map.theme.name} · Level ${this.level()}`); return; }
    this.zone = z; const lv = this.level(true), hard = lv > avgLevel() + 2;
    banner(this.map.dungeon ? `${this.map.theme.name}${this.map.floor ? ' · Depths' : ''}` : worldOf(this.map.id).names[z], `Level ${lv}${hard ? ' · Dangerous!' : ''}`, hard ? 'warn' : '');
  },
  encounter(i, gr) {
    const M = this.map; if (M.town || this.noFights || M.def?.calm) return;
    if (WORLDS[M.id]) { for (const p of Object.values(worldOf(M.id).places)) if (Math.abs(p.x - g.x) < 5 && Math.abs(p.y - g.y) < 5) return; }
    this.danger += M.delve ? 0.45 : gr === T.ROAD || gr === T.BRIDGE || gr === T.STAIRS ? 0.35 : M.obj[i] === O.TREE ? 1.35 : 1;
    if (this.danger < this.next) return;
    this.danger = 0; this.next = 16 + Math.random() * 20;
    const z = this.zoneAt(); this.fight(rollGroup(ENCOUNTERS[z], this.level(true), g.party.length));
  },
  async fight(enemies, o = {}) {
    this.locked = true; releaseAll(); document.querySelector('.banner')?.remove(); const M = this.map, i = idx(M, g.x, g.y);
    const env = M.dungeon ? { dungeon: M.theme } : { zone: M.ground[i] === T.DEEP ? 'sea' : this.zoneAt(), forest: M.obj[i] === O.TREE, sand: M.ground[i] === T.SAND };
    this.hideHud(true); const r = await game.battle(enemies, env, o); this.hideHud(false); this.locked = false;
    if (r === 'lose') { await this.defeat(); return r; }
    this.music(); this.sync(); save(); return r;
  },
  hideHud(h) { hud.hidden = h; },
  async defeat() {
    const lost = Math.floor(g.gold * 0.1); g.gold -= lost; heal(g.party); const t = g.last; await this.enter(t, 16, 17, 'down'); save(); await fade(false); this.locked = true;
    await say('', [`Everything went dark... You wake up in ${TOWNS[t].name}, patched up by kind strangers.${lost ? ` You’re ${lost} gold lighter.` : ''}`]); this.locked = false;
  },

  // ------------------------------------------------------------ going places
  async warp(id, x, y, dir) { this.locked = true; sfx('door'); await fade(true); await this.enter(id, x, y, dir); this.locked = !!this.scripted; save(); await fade(false); await autos(); },
  enterPlace(e) {
    if (DELVES[e.place]) { const no = shut(e.place, g.tale); if (no) { this.locked = true; releaseAll(); say('', no).then(() => { this.locked = false; this.go(g.x, g.y + 1, 'down', 0.17); }); return; } const id = doorOf(e.place, g.tale), d = delve(id); return this.warp(id, d.spawn.x, d.spawn.y, 'up'); }
    if (e.town) { g.last = e.place; const t = town(e.place); return this.warp(e.place, t.spawn.x, t.spawn.y, 'up'); }
    const d = dungeon(e.place, 0); return this.warp(`${e.place}:0`, d.spawn.x, d.spawn.y, 'down');
  },
  leaveTown() { return this.outside(this.map.town); },
  /** Out onto the overworld, just below a place. */
  outside(place) { const p = ALL_PLACES[place]; return this.warp(worldOf(place).id, p.x, p.y + 1, 'down'); },
  stairs(e) {
    const id = this.map.dungeon;
    if (this.map.delve) {
      if (e.to === 'on') { if (e.go === 'out') return this.outside(id); const d = delve(e.go); return this.warp(e.go, d.spawn.x, d.spawn.y, 'up'); }
      const zs = DELVES[id].zones, first = doorOf(id, g.tale), here = `${id}:${this.map.zoneId}`, back = here === first ? null : Object.keys(zs).filter((k) => Object.values(zs[k].to).includes(here)).map((k) => `${id}:${k}`).find((k, _, a) => a.length === 1 || k === first || k.endsWith(g.tale.road));
      if (!back) return this.outside(id); const d = delve(back), key = Object.entries(d.def.to).find(([, v]) => v === here)[0]; return this.warp(back, d.at[key].x, d.at[key].y, 'down');
    }
    if (e.to === 'out') { const p = PLACES[id]; return this.warp('world', p.x, p.y + 1, 'down'); }
    if (e.to === 'down') { const d = dungeon(id, 1); return this.warp(`${id}:1`, d.spawn.x, d.spawn.y, 'down'); }
    const d = dungeon(id, 0); return this.warp(`${id}:0`, d.exit.x, d.exit.y, 'down');
  },
  async door(e) {
    const H = e.house; sfx('door'); this.locked = true;
    if (H.kind === 'inn') await rest(H.label, 8 + avgLevel() * 4); else if (H.kind === 'shop') await shop(H.label);
    else if (H.own && has(H.own)) { await say(H.label, H.lines); if ((await ask(H.label, 'Rest here for free?', ['Rest', 'Not now'])) === 'Rest') await rest(null, 0); }
    else await say(H.label || 'A tidy house', H.lines);
    this.locked = false; releaseAll(); g.dir = 'down'; this.go(g.x, g.y + 1, 'down', 0.17); this.refresh();
  },
  async touch(e) {
    this.locked = true; releaseAll(); const E = ENEMIES[e.enemy], D = this.map.theme, boss = e.kind === 'boss';
    const lv = boss ? (D.fixed ? D.bossLv : zoneLevel({ quarry: 'highlands', thornroot: 'meadow' }[this.map.dungeon], true) + D.bossLv) : this.level(true) + 2;
    const v = await ask('', boss ? `${E.name} is right in front of you. Level ${lv}. Your party is level ${avgLevel()}.` : `A huge ${E.name} guards something shiny. Level ${lv}.`, ['Fight!', 'Back away']);
    if (v !== 'Fight!') { this.locked = false; return; }
    const m = boss ? makeEnemy(e.enemy, lv, g.party.length) : Object.assign(makeEnemy(e.enemy, lv, g.party.length), { elite: true });
    if (!boss) { m.s.hp = m.hp = Math.round(m.hp * 2.6); m.name = m.label = `Elite ${E.name}`; m.xp *= 3; m.gold *= 3; }
    const r = await this.fight([m], { boss: true });
    if (r === 'win') { g.flags[e.id] = 1; if (e.loot) { sfx('chest'); toast(`It was guarding: <b class="gold">${giveLoot(e.loot)}</b>`, 'big'); } this.sync(); save(); if (boss) await this.bossDown(this.map.dungeon); }
  },
  async bossDown(id) {
    if (id === 'thornroot' && g.quests.q_melissa !== 'done') { await say('Pip', ['Yip! Yip yip!', '(Pip the fox bounds out of the brambles and does three laps around you.)'], {}); }
    const q = Object.keys(QUESTS).find((k) => QUESTS[k].obj.flag === `boss_${id}`); if (q && g.quests[q] === 'active') { sfx('quest'); toast(`Quest ready: <b class="gold">${QUESTS[q].name}</b>`, 'big'); }
    if ((await ask('', 'A way out opens behind the fallen boss. Leave now?', ['Leave', 'Stay a while'])) === 'Leave') { const p = PLACES[id]; await this.warp('world', p.x, p.y + 1, 'down'); }
  },

  // ------------------------------------------------------------ interaction
  target() {
    const [dx, dy] = DIRS[g.dir], x = g.x + dx, y = g.y + dy;
    const e = this.solid(x, y); if (e) return e; const f = this.ents.find((q) => q.kind === 'fish' && ((q.x === g.x && q.y === g.y) || (q.x === x && q.y === y))); if (f) return f;
    if (this.map.town && this.map.obj[idx(this.map, x, y)] === O.STALL) return { kind: 'stall' }; return null;
  },
  async act() {
    if (this.move || this.locked) return; const e = this.target(); if (!e) return; this.locked = true; releaseAll();
    try { await this.use(e); } finally { this.locked = false; this.refresh(); }
  },
  async use(e) {
    switch (e.kind) {
      case 'npc': e.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[g.dir]; if (e.npc.sable || e.npc.travel) await sable(); else if (e.npc.tale) await this.chat(e.npc); else await talk(e.npc); this.sync(); save(); break;
      case 'sign': await say(e.title || 'Signpost', e.text); break;
      case 'scene': await confront(e.scene); break;
      case 'lever': lever(this.puz, e.id); sfx('door'); this.resettle(); this.sync(); sfx('quake'); break;
      case 'chime': { const was = this.puz.song, n = ring(this.puz, e.id); sfx(`pipe_${e.id}`); this.burst('#ffcf7a'); if (was >= 4) { await say('', `You play ${CHIMES[e.id]}. The song’s already finished. It’s still nice.`); break; } this.resettle(); this.sync(); if (n >= 4) { sfx('quest'); toast('The whole room sings back. Something opens.', 'big'); } else if (n <= was) toast(n ? `You play ${CHIMES[e.id]}. The song starts over from here.` : `You play ${CHIMES[e.id]}. It sounds wrong. The song starts over.`); else toast(`You play ${CHIMES[e.id]}. ${['', 'One', 'Two', 'Three'][n]} of four. It sounds right.`); break; }
      case 'gate': await say('', this.map.def.gates && 'It’s shut tight. Something nearby must open it.'); break;
      case 'stall': await say('Fruit Stand', 'Oranges, apples, one suspicious turnip. The owner is on a break. The owner is always on a break.'); break;
      case 'chest': { const k = `c_${e.id}`; if (g.flags[k]) return; g.flags[k] = 1; sfx('chest'); toast(`Found: <b class="gold">${giveLoot(e.loot)}</b>`, 'big'); save(); break; }
      case 'shrine': if (g.flags[e.id]) return say('', 'The stone is quiet now.'); g.flags[e.id] = 1; for (const m of g.party) m.tp++; sfx('level'); this.burst('#d8a6ff'); await say('Standing Stone', ['The carvings glow, and something clicks into place.', `Everyone in the party gains 1 talent point!`]); save(); break;
      case 'waystone': { if (!g.way.includes(e.place)) { g.way.push(e.place); sfx('level'); this.burst('#6fe6ff'); await say('Waystone', `The ${e.place === g.map ? '' : TOWNS[e.place].name + ' '}waystone hums awake. You can travel here from any other waystone.`); save(); }
        const o = g.way.filter((w) => w !== e.place && worldOf(w) === worldOf(e.place)).map((w) => ({ label: TOWNS[w].name, value: w })); if (!o.length) { if (g.flags.wayhint) await say('Waystone', 'It hums. Wake another waystone and you can travel between them.'); g.flags.wayhint = 1; return; }
        const w = await ask('Waystone', 'Travel where?', o); if (w) { await this.outside(w); } break; }
      case 'camp': if ((await ask('Campfire', 'A ring of stones and dry wood. Rest a while?', ['Rest', 'Not now'])) === 'Rest') { await rest(null, 0, true); } break;
      case 'crystal': heal(g.party); sfx('heal'); this.burst('#a8e0ff'); save(); toast('The crystal restores the party. Game saved.', 'big'); break;
      case 'fish': await this.fish(e); break;
    }
  },
  async chat(n) {
    const s = g.tale; if (n.mark?.(s)) return runScene(n.run);
    await say(n.name, n.lines(s), { face: face(n) }); if (n.heal) { heal(g.party); sfx('heal'); toast('HP and MP fully restored.', 'big'); }
  },
  /** The map button inside a puzzle dungeon: a hint, or a fresh start. */
  async stuck() {
    this.locked = true; const D = this.map.def, moved = JSON.stringify(this.puz) !== JSON.stringify(freshState(this.map));
    const v = await ask(D.title, 'What do you need?', [{ label: 'Keep going', value: 0 }, ...(D.hint ? [{ label: 'Give me a hint', value: 'hint' }] : []), ...(moved ? [{ label: 'Start this area over', value: 'reset' }] : []), { label: 'World map', value: 'map' }]);
    if (v === 'hint') await say('Hint', D.hint); if (v === 'reset') { delete g.puz[this.map.id]; await this.warp(this.map.id, this.map.spawn.x, this.map.spawn.y, 'up'); toast('Blocks, levers and pipes are back where they started.', 'big'); }
    this.locked = false; return v;
  },
  async fish(e) {
    if ((g.picked[e.id] || 0) > g.time) return say('', 'The water’s gone still. Give the fish a little while.');
    if ((await ask('Fishing spot', 'Fat ripples. Cast a line?', ['Cast', 'Not now'])) !== 'Cast') return;
    const box = el('div', 'win bmsg', 'Wait for it...'); root.append(box);
    const got = await new Promise((res) => {
      let bite = false; const h = ui.push({ key(a, rep) { if (rep || !['ok', 'hop'].includes(a)) return; end(bite); } }); box.style.pointerEvents = 'auto';
      const tap = () => end(bite); setTimeout(() => addEventListener('pointerdown', tap), 50);
      const t1 = setTimeout(() => { bite = true; sfx('splash'); this.splash(e); box.innerHTML = `<b class="gold">Now! ${input.touch ? 'Tap!' : 'Press E!'}</b>`; t2 = setTimeout(() => end(false), 750); }, 1200 + Math.random() * 2600); let t2;
      const end = (v) => { clearTimeout(t1); clearTimeout(t2); removeEventListener('pointerdown', tap); ui.pop(h); box.remove(); res(v); };
    });
    if (!got) { sfx('no'); toast('It got away...'); return; }
    const r = Math.random(), id = r > 0.94 ? 'goldfin' : r > 0.48 ? 'trout' : 'minnow'; giveItem(id); sfx('chest'); toast(`Caught a <b class="gold">${ITEMS[id].name}</b>!`, 'big');
    g.catches = (g.catches || 0) + 1; if (g.catches % 3 === 0) g.picked[e.id] = g.time + 180;
  },
  splash(e) { for (let k = 0; k < 10; k++) this.parts.push({ x: e.x * TS + 8, y: e.y * TS + 6, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 30, t: 0, life: 0.5, c: '#dff4fb' }); },
  burst(c) { const p = this.px(); for (let k = 0; k < 26; k++) { const a = Math.random() * 6.28, s = 20 + Math.random() * 50; this.parts.push({ x: p.x + 8, y: p.y + 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 15, t: 0, life: 0.5 + Math.random() * 0.5, c }); } },

  // ------------------------------------------------------------ draw
  px() { const m = this.move; if (!m) return { x: g.x * TS, y: g.y * TS, z: 0 }; const t = Math.min(1, m.t); return { x: (m.fx + (m.x - m.fx) * t) * TS, y: (m.fy + (m.y - m.fy) * t) * TS, z: m.hop ? Math.sin(t * Math.PI) * (6 + m.hop * 4) : 0 }; },
  style(i) { const M = this.map; if (M.id === 'ember') return worldOf('ember').zones[M.zone[i]]; if (M.town === 'cinderhold') return 'ashfields'; if (M.town === 'kettle') return 'glasswood'; if (M.id === 'world') return M.ground[i] === T.SAND ? 'saltcoast' : M.ground[i] === T.SNOW ? 'frost' : ZONES[M.zone[i]]; if (M.dungeon) return M.dungeon === 'frostpeak' ? 'frost' : 'mirewood'; return { [T.FERN]: 'fernwood', [T.MEADOW]: 'meadow', [T.MARSH]: 'mirewood', [T.SAND]: 'saltcoast' }[M.theme.ground] || (M.town === 'stonehearth' ? 'highlands' : 'heartland'); },
  draw() {
    const M = this.map, me = this.px(), vw = view.w, vh = view.h, W = M.w * TS, H = M.h * TS;
    const cam = (p, v, s) => (s <= v ? Math.round((s - v) / 2) : Math.round(Math.max(0, Math.min(s - v, p - v / 2))));
    const ox = cam(me.x + 8, vw, W), oy = cam(me.y + 4, vh, H); this.ox = ox; this.oy = oy;
    ctx.fillStyle = M.dungeon ? '#0c0a14' : '#101420'; ctx.fillRect(0, 0, vw, vh); this.ground.draw(ctx, ox, oy, vw, vh);
    const x0 = Math.max(0, (ox >> 4) - 2), x1 = Math.min(M.w - 1, ((ox + vw) >> 4) + 2), y0 = Math.max(0, (oy >> 4) - 1), y1 = Math.min(M.h - 1, ((oy + vh) >> 4) + 3), tall = [];
    const tick = Math.floor(this.t * 3);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * M.w + x, gr = M.ground[i], o = M.obj[i];
      if ((gr === T.DEEP || gr === T.SHALLOW || gr === T.CREEK) && hash(x, y, tick >> 1) > 0.9) { const r = hash(x, y, 77 + (tick >> 1)); ctx.fillStyle = gr === T.DEEP ? '#6f9ad8' : '#cfeefb'; ctx.fillRect(x * TS - ox + ((r * 10) | 0) + (tick & 1), y * TS - oy + 3 + ((r * 97) % 9 | 0), 4, 1); }
      if (gr === T.LAVA) { const r = hash(x, y, 77 + (tick >> 2)); if (r > 0.6) { ctx.fillStyle = r > 0.86 ? '#fff2a8' : '#ffb84a'; ctx.fillRect(x * TS - ox + ((r * 97) % 11 | 0) + (tick & 1), y * TS - oy + ((r * 61) % 12 | 0) + 2, r > 0.9 ? 3 : 4, r > 0.9 ? 2 : 1); } if (hash(x, y, 5) > 0.72) tall.push({ y: 1e6, f: () => this.glow(x * TS + 8 - ox, y * TS + 8 - oy, 34, '255,120,40', 0.1 + Math.sin(this.t * 2 + x) * 0.03) }); }
      if (!o || o === O.SOLID) continue;
      const s = object(o, this.style(i), hash(x, y, 31) > 0.5 ? 1 : 0); if (!s) continue;
      const wild = WORLDS[M.id] && (o === O.TREE || o === O.DENSE || o === O.PEAK), X = x * TS - ox + s.dx + (wild ? Math.round((hash(x, y, 41) - 0.5) * 7) : 0), Y = y * TS - oy - s.up + (wild ? Math.round((hash(x, y, 42) - 0.5) * 6) : 0);
      if (s.flat) ctx.drawImage(s.cv, X, Y); else tall.push({ y: y * TS + 15.5, f: () => { const cover = (o === O.TREE || o === O.DENSE) && Math.abs(x * TS - me.x) < 15 && y * TS - me.y > -9 && y * TS - me.y < 27; if (cover) ctx.globalAlpha = 0.5; ctx.drawImage(s.cv, X, Y); ctx.globalAlpha = 1; } });
      if (s.glow) tall.push({ y: 1e6, f: () => this.glow(x * TS + 8 - ox, y * TS - 8 - oy, 26, '255,210,110', 0.2) });
    }
    if (M.houses) for (const h of M.houses) tall.push({ y: (h.y + 3) * TS - 1, f: () => ctx.drawImage(house(h), h.x * TS - ox - 4, (h.y + 3) * TS - oy - 68) });
    for (const e of this.ents) { if (e.x < x0 - 2 || e.x > x1 + 2 || e.y < y0 - 2 || e.y > y1 + 3) continue; this.drawEnt(e, ox, oy, tall); }
    // the party, leader last so they stay on top when bunched up
    const t = this.move && !this.move.still ? Math.min(1, this.move.t) : 1, frame = this.move && !this.move.still ? 1 + (Math.floor(this.t * 8) % 4) : 0;
    for (let k = Math.min(2, g.party.length - 1); k > 0; k--) {
      const b = this.trail[k - 1], a = this.trail[k] || b; if (!b) continue; const moving = t < 1 && (a.x !== b.x || a.y !== b.y), dist = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      const x = (a.x + (b.x - a.x) * t) * TS, y = (a.y + (b.y - a.y) * t) * TS; if (Math.abs(x - me.x) + Math.abs(y - me.y) < 3) continue;
      this.person(tall, `${g.party[k].id}:${g.party[k].gear.armor}`, outfit(g.party[k].id, g.party[k].gear), b.dir, moving ? frame : 0, x, y, dist === 2 && t < 1 ? Math.sin(t * Math.PI) * 12 : 0, ox, oy, true);
    }
    this.person(tall, `${g.party[0].id}:${g.party[0].gear.armor}`, outfit(g.party[0].id, g.party[0].gear), g.dir, frame, me.x, me.y, me.z, ox, oy, true);
    tall.sort((a, b) => a.y - b.y); for (const q of tall) q.f();
    for (const p of this.parts) { if (p.ring) { ctx.strokeStyle = `rgba(230,246,255,${0.7 * (1 - p.t / p.life)})`; ctx.beginPath(); ctx.ellipse(p.x - ox, p.y - oy, 4 + p.t * 14, 2 + p.t * 6, 0, 0, 7); ctx.stroke(); } else { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - ox), Math.round(p.y - oy), 2, 2); } }
    this.weather(ox, oy, vw, vh);
    if (M.dungeon) { const x = me.x + 8 - ox, y = me.y - oy, r = ctx.createRadialGradient(x, y, 40, x, y, Math.max(vw, vh) * 0.62); r.addColorStop(0, 'rgba(8,5,20,0)'); r.addColorStop(1, M.delve ? 'rgba(20,6,12,.62)' : 'rgba(8,5,20,.86)'); ctx.fillStyle = r; ctx.fillRect(0, 0, vw, vh); }
    this.drawTags(ox, oy); if (this.miniDirty) { this.miniDirty = false; if (WORLDS[M.id]) drawMini(this.mini); }
  },
  glow(x, y, r, rgb, a) { const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); },
  person(tall, key, look, dir, f, x, y, z, ox, oy, party) {
    const cv = walker(key, look)[dir || 'down'][f % 4], M = this.map, cx = Math.round(x / TS), cy = Math.round(y / TS), gr = inside(M, cx, cy) ? M.ground[idx(M, cx, cy)] : 0;
    const sink = !party || z ? 0 : gr === T.DEEP ? 11 : gr === T.SHALLOW ? 5 : 0, X = Math.round(x) - ox - 1, Y = Math.round(y - z) - oy - 11;
    tall.push({ y: y + 14, f: () => { if (!sink) { ctx.fillStyle = 'rgba(16,10,30,.28)'; ctx.fillRect(X + 4, Math.round(y) - oy + 13, 10, 2); ctx.fillRect(X + 3, Math.round(y) - oy + 13, 12, 1); } const bob = sink > 6 ? Math.round(Math.sin(this.t * 4 + x)) : 0; ctx.drawImage(cv, 0, 0, 18, 26 - sink, X, Y + sink + bob, 18, 26 - sink); if (sink) { ctx.fillStyle = '#dff4fb'; ctx.fillRect(X + 2, Y + 26, 14, 1); } } });
  },
  drawEnt(e, ox, oy, tall) {
    const X = e.x * TS - ox, Y = e.y * TS - oy, base = e.y * TS + 14, put = (cv, dx, dy, y = base) => tall.push({ y, f: () => ctx.drawImage(cv, Math.round(X + dx), Math.round(Y + dy)) }), std = (cv, y) => put(cv, 8 - cv.width / 2, 16 - cv.height, y);
    switch (e.kind) {
      case 'place': if (e.town) std(townIcon(e.place, TOWNS[e.place]), base + 1); else { std(prop(e.place === 'shrine' ? 'shrineisle' : e.place), base + 1); if (DELVES[e.place]) tall.push({ y: 1e6, f: () => this.glow(X + 8, Y - 6, 40, '255,130,50', 0.2 + Math.sin(this.t * 2) * 0.06) }); } break;
      case 'npc': { const p = e.npc, L = p.hero ? LOOKS[p.hero] : (p.L ??= { ...p.look, kid: p.kid }), m = e.mv, x = (e.x + (m ? (m.x - e.x) * m.t : 0)) * TS, y = (e.y + (m ? (m.y - e.y) * m.t : 0)) * TS;
        this.person(tall, p.id, L, m || e.dir ? e.dir : 'down', m ? 1 + (Math.floor(this.t * 6) % 4) : 0, x, y, 0, ox, oy); if (p.cage) tall.push({ y: base + 2, f: () => ctx.drawImage(prop('cage'), X - 5, Y - 20) }); const k = this.mark(p); if (k) tall.push({ y: 1e6, f: () => this.bang(x - ox + 8, y - oy - 16 + Math.round(Math.sin(this.t * 5)), k) }); break; }
      case 'scene': { const S = SCENES[e.scene]; if (S.egg) { put(prop('egg'), -11, -44, base - 20); tall.push({ y: base - 19, f: () => this.glow(X + 8, Y - 28, 46, '255,140,60', 0.32 + Math.sin(this.t * 4) * 0.12) }); }
        if (S.boss) { const cv = monster(ENEMIES[S.boss]), k = 0.72, b = Math.sin(this.t * 2.5) * 1.5, w = cv.width * k, h = cv.height * k; tall.push({ y: base, f: () => { ctx.fillStyle = 'rgba(16,10,30,.35)'; ctx.beginPath(); ctx.ellipse(X + 8, Y + 14, w * 0.42, 4, 0, 0, 7); ctx.fill(); ctx.drawImage(cv, X + 8 - w / 2, Y + 16 - h - b, w, h + b); } }); }
        else if (S.who) { const c = CAST[S.who]; this.person(tall, S.who, (c.L ??= { ...c.look, kid: c.kid }), 'down', 0, e.x * TS, e.y * TS, 0, ox, oy); tall.push({ y: 1e6, f: () => this.bang(X + 8, Y - 16 + Math.round(Math.sin(this.t * 5)), '!') }); } break; }
      case 'plate': ctx.drawImage(prop('plate', this.puz.bl.some(([a, b]) => a === e.x && b === e.y) ? 1 : 0), X, Y); break;
      case 'block': { const m = e.mv, x = m ? (m.fx - e.x) * TS * (1 - m.t) : 0, y = m ? (m.fy - e.y) * TS * (1 - m.t) : 0; put(prop('block'), x, y - 4); break; }
      case 'lever': std(prop('lever', this.puz.lv.includes(e.id) ? 1 : 0)); break;
      case 'gate': put(prop('gate'), 0, -8); break;
      case 'chime': std(prop(`chime_${e.id}`)); tall.push({ y: 1e6, f: () => this.glow(X + 8, Y, 22, '255,200,120', 0.16 + Math.sin(this.t * 3 + e.x) * 0.06) }); break;
      case 'jet': { ctx.drawImage(prop('jet'), X, Y); const p = (this.t / 3 + e.phase) % 1; if (this.jetOn(e)) tall.push({ y: base + 1, f: () => { for (let k = 0; k < 9; k++) { const q = (this.t * 3 + k / 9) % 1; ctx.fillStyle = `rgba(240,240,255,${0.75 * (1 - q)})`; const r = 2 + q * 5; ctx.beginPath(); ctx.arc(X + 8 + Math.sin(k * 2.4 + this.t * 9) * 3, Y + 8 - q * 26, r, 0, 7); ctx.fill(); } } }); else if (p > 0.86) tall.push({ y: base + 1, f: () => { ctx.fillStyle = 'rgba(240,240,255,.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(X + 5 + k * 3, Y + 5 - ((this.t * 14 + k * 3) % 7), 1, 2); } }); break; }
      case 'chest': std(prop('chest', g.flags[`c_${e.id}`] ? 1 : 0)); break;
      case 'shrine': std(prop('shrine', g.flags[e.id] ? 1 : 0)); if (!g.flags[e.id]) tall.push({ y: 1e6, f: () => this.glow(X + 8, Y, 24, '200,150,255', 0.22 + Math.sin(this.t * 3) * 0.08) }); break;
      case 'waystone': std(prop('waystone', g.way.includes(e.place) ? 1 : 0)); if (g.way.includes(e.place)) tall.push({ y: 1e6, f: () => this.glow(X + 8, Y - 4, 24, '110,230,255', 0.2 + Math.sin(this.t * 3) * 0.08) }); break;
      case 'crystal': std(prop('crystal')); tall.push({ y: 1e6, f: () => this.glow(X + 8, Y - 2, 34, '140,200,255', 0.3 + Math.sin(this.t * 3) * 0.08) }); break;
      case 'camp': std(prop('camp', Math.floor(this.t * 5) % 2)); tall.push({ y: 1e6, f: () => this.glow(X + 8, Y + 6, 34, '255,160,70', 0.22) }); break;
      case 'pickup': put(prop(e.item === 'locket' ? 'locket' : 'pickup'), 1, Math.round(Math.sin(this.t * 3) * 2) - 2); tall.push({ y: 1e6, f: () => { this.glow(X + 8, Y + 4, 30, '255,245,190', 0.35); for (let k = 0; k < 3; k++) { const a = this.t * 2 + k * 2.1; ctx.fillStyle = '#fff'; ctx.fillRect(X + 8 + Math.cos(a) * 10, Y + 4 + Math.sin(a * 1.3) * 8, 1, 1); } } }); break;
      case 'herb': std(prop(e.item || 'herb')); break; case 'sign': std(prop('sign')); break;
      case 'fish': { const p = prop('fish', Math.floor(this.t * 2) % 2), w = Object.values(DIRS).find(([a, b]) => inside(this.map, e.x + a, e.y + b) && this.map.ground[idx(this.map, e.x + a, e.y + b)] <= T.SHALLOW) || [0, 0]; ctx.drawImage(p, X + w[0] * TS, Y + w[1] * TS + 2); break; }
      case 'stairs': ctx.drawImage(prop('stairs', e.to === 'down' ? 1 : 0), X, Y); break;
      case 'boss': case 'elite': { const cv = monster(ENEMIES[e.enemy]), k = e.kind === 'boss' ? 0.72 : 0.86, b = Math.sin(this.t * 2.5) * 1.5, w = cv.width * k, h = cv.height * k; tall.push({ y: base, f: () => { ctx.fillStyle = 'rgba(16,10,30,.35)'; ctx.beginPath(); ctx.ellipse(X + 8, Y + 14, w * 0.42, 4, 0, 0, 7); ctx.fill(); ctx.drawImage(cv, X + 8 - w / 2, Y + 16 - h - b, w, h + b); } }); break; }
    }
  },
  mark(p) {
    if (p.sable) return !g.tale?.arrived || !g.tale.met ? '!' : null; if (p.tale) return p.mark?.(g.tale) ? '!' : null;
    const q = p.quest?.(g); for (const id of Object.keys(g.quests)) { const o = QUESTS[id].obj; if (g.quests[id] === 'active' && o.type === 'deliver' && o.npc === p.id) return '?'; }
    if (!q || g.quests[q] === 'done') return null; if (g.quests[q] === 'active') return questReady(q, g) ? '?' : null; return QUESTS[q].needs && !QUESTS[q].needs(g) ? null : '!';
  },
  bang(x, y, k) { // the quest marker: a speech bubble with a red ! or a green ?
    x = Math.round(x); y = Math.round(y) - 5; const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    r(-5, -7, 10, 13, '#1b1226'); r(-6, -6, 12, 11, '#1b1226'); r(-2, 6, 4, 2, '#1b1226'); r(-1, 8, 2, 1, '#1b1226'); r(-5, -6, 10, 11, '#ffffff'); r(-1, 5, 2, 2, '#ffffff');
    if (k === '!') { r(-1, -5, 2, 6, '#e0402f'); r(-1, 2, 2, 2, '#e0402f'); } else { r(-2, -5, 4, 2, '#2f9a4a'); r(1, -4, 2, 3, '#2f9a4a'); r(-1, -2, 2, 3, '#2f9a4a'); r(-1, 2, 2, 2, '#2f9a4a'); }
  },
  weather(ox, oy, vw, vh) {
    const z = HOT.has(this.zone) || ['cinderhold', 'kettle'].includes(this.map.town) || this.map.delve ? 'ash' : this.zone || (this.map.town && { bloomhaven: 'meadow', fernveil: 'fernwood' }[this.map.town]), k = { frost: ['#ffffff', 60, 26, 10], frostpeak: ['#dff0ff', 24, 14, 5], meadow: ['#f9b8d0', 16, 12, 16], fernwood: ['#d8ffb0', 18, -5, 6], mirewood: ['#c8e08a', 14, -4, 5], ash: ['#ff9a4a', 26, -14, 7] }[z]; if (!k) return;
    ctx.fillStyle = k[0]; for (let i = 0; i < k[1]; i++) { const x = (((hash(i, 1, 9) * 997 + this.t * k[3] * (0.6 + hash(i, 2, 9)) + Math.sin(this.t + i) * 6 - ox) % vw) + vw) % vw, y = (((hash(i, 3, 9) * 883 + this.t * k[2] * (0.6 + hash(i, 4, 9)) - oy) % vh) + vh) % vh; ctx.globalAlpha = z === 'fernwood' || z === 'mirewood' ? 0.35 + 0.35 * Math.sin(this.t * 2 + i) : 0.75; ctx.fillRect(x | 0, y | 0, i % 3 ? 1 : 2, i % 3 ? 1 : 2); } ctx.globalAlpha = 1;
  },
  drawTags(ox, oy) { // place names on the world map, shop names in town
    const want = []; if (!ui.busy && !bannerUp()) for (const e of this.ents) { const d = Math.max(Math.abs(e.x - g.x), Math.abs(e.y - g.y)); if (e.kind === 'place' && d < 13) want.push([e.name, e.x, e.y - (e.town ? 1.7 : e.place === 'inkspire' ? 3.6 : e.place === 'caldera' ? 3.4 : 1.9)]); if (e.kind === 'door' && e.house.label && d < 6) want.push([e.house.label, e.x, e.y - 2.9]); if (e.kind === 'scene' && SCENES[e.scene].who && d < 4) want.push([CAST[SCENES[e.scene].who].name, e.x, e.y - 1.5]); if (e.kind === 'npc' && d < 3) want.push([e.npc.name, e.x, e.y - (this.mark(e.npc) ? 1.5 : 0.75)]); }
    while (this.tags.length < want.length) { const t = el('div', 'tag'); hud.append(t); this.tags.push(t); }
    this.tags.forEach((t, i) => { const w = want[i]; t.hidden = !w; if (!w) return; if (t.textContent !== w[0]) t.textContent = w[0]; t.style.left = `${(w[1] * TS + 8 - ox) * view.css}px`; t.style.top = `${(w[2] * TS - oy) * view.css}px`; });
  },

  // ------------------------------------------------------------ HUD
  refresh() {
    if (!this.track) { hud.innerHTML = ''; this.tags = []; this.track = el('div', 'track'); this.miniBox = el('div', 'mini'); this.mini = el('canvas'); this.mini.width = 56; this.mini.height = 42; this.miniBox.append(this.mini, (this.miniLbl = el('span'))); this.vit = el('div', 'vit'); this.hintEl = el('div', 'hint'); hud.append(this.track, this.miniBox, this.vit, this.hintEl); }
    const q = tracker(g).slice(0, input.touch || innerWidth < 1000 ? 2 : 3); this.track.hidden = !q.length;
    this.track.innerHTML = q.map((t) => `<div class="${t.main ? '' : 'side'}"><b>${t.name}</b><span class="${t.ready ? 'ready' : ''}">${t.text}</span></div>`).join('');
    this.miniBox.hidden = !WORLDS[this.map.id]; this.miniDirty = true;
    this.vit.innerHTML = g.party.map((m) => { const s = statsOf(m, g.party); return `<div>${m.id[0].toUpperCase() + m.id.slice(1)} <span class="dim">Lv${m.lvl}</span>${m.tp ? ' <span class="good">+</span>' : ''}${bar(m.hp, s.hp, `hp ${m.hp < s.hp * 0.3 ? 'low' : ''}`)}${bar(m.mp, s.mp, 'mp')}</div>`; }).join('');
    this.hint();
  },
  hint() {
    if (!this.hintEl) return; const e = this.map && !this.move ? this.target() : null, [dx, dy] = DIRS[g.dir]; const k = (a, b) => (input.touch ? b : `<kbd>${a}</kbd>${b}`);
    const verb = { npc: 'Talk', chest: 'Open', sign: 'Read', camp: 'Rest', shrine: 'Touch', waystone: 'Touch', crystal: 'Touch', fish: 'Fish', stall: 'Look', lever: 'Pull', chime: 'Play', gate: 'Look', scene: e && SCENES[e.scene]?.boss ? 'Face it' : 'Talk' }[e?.kind]; let h = '';
    if (verb && !(e.kind === 'chest' && g.flags[`c_${e.id}`])) h = k('E', input.touch ? `Act: ${verb}` : verb); else if (canHop(this.map, g.x, g.y, dx, dy, this.swim) && !canStep(this.map, g.x, g.y, dx, dy, this.swim)) h = k('Space', input.touch ? 'Hop over it' : 'Hop');
    else if (!input.touch && !this.map.town && g.time < 240) h = '<kbd>Shift</kbd>Run &nbsp;<kbd>Tab</kbd>Menu &nbsp;<kbd>M</kbd>Map'; else if (!input.touch && g.time < 90) h = '<kbd>WASD</kbd>Move &nbsp;<kbd>E</kbd>Talk &nbsp;<kbd>Tab</kbd>Menu';
    if ((!h || h.includes('Shift<')) && this.map?.delve && !this.map.def.calm && this.map.def.hint) h = input.touch ? 'Stuck? Tap Map' : '<kbd>M</kbd>Stuck?';
    if (h !== this.hintH) { this.hintH = h; this.hintEl.innerHTML = h; this.hintEl.hidden = !h; }
  },
};
export const face = (npc) => portrait(npc.id, npc.hero ? LOOKS[npc.hero] : (npc.L ??= { ...npc.look, kid: npc.kid }));
