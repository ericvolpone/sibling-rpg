/**
 * The combat engine. Pure logic: no canvas, no DOM, so scripts/check-battle.mjs can run thousands of fights.
 * Turn order is speed based: everyone has a countdown, lowest goes next, and quick or slow skills
 * change how long you wait. act() returns a list of events for the battle screen to play back.
 */
import { SKILLS, STATUS } from '../data/skills.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { statsOf, skillsOf, mod } from './party.js';
import { clamp } from './rng.js';

export function makeEnemy(id, lvl, partySize = 1) {
  const t = ENEMIES[id], g = lvl - 1;
  // bosses are built for a full party: soften for one or two heroes
  const hpk = t.boss ? [0, 1, 1.25, 1.55][partySize] : [0, 0.85, 1, 1.12][partySize];
  const atkk = (t.boss ? [0, 1.5, 2.55, 2.25] : [0, 0.86, 0.98, 1.1])[partySize];
  const s = {
    hp: Math.round((21 + 10.5 * g) * t.m.hp * hpk), mp: 999,
    str: Math.round((11 + 2.7 * g) * t.m.atk * atkk), mag: Math.round((11 + 2.7 * g) * t.m.mag * atkk),
    def: Math.round((8 + 2 * g) * t.m.def), res: Math.round((8 + 2 * g) * t.m.res),
    spd: Math.round((8.5 + 0.55 * g) * t.m.spd), atk: 0, matk: 0, crit: 0.04,
  };
  return { id, lvl, name: t.name, enemy: true, boss: !!t.boss, t, s, hp: s.hp, mp: 999, st: {}, ct: 0,
    xp: Math.round((6 + 4.2 * lvl) * t.xp), gold: Math.round((5 + 3.2 * lvl) * t.gold) };
}

export class Battle {
  constructor(party, enemies, { rng = Math.random, items = {} } = {}) {
    this.rng = rng; this.items = items;
    this.heroes = party.map((m) => ({ id: m.id, name: m.id[0].toUpperCase() + m.id.slice(1), member: m, s: statsOf(m, party), hp: m.hp, mp: m.mp, st: {}, ct: 0, used: {} }));
    this.enemies = enemies;
    const seen = {};
    for (const e of enemies) { seen[e.name] = (seen[e.name] || 0) + 1; }
    const n = {};
    for (const e of enemies) if (seen[e.name] > 1) { n[e.name] = (n[e.name] || 0) + 1; e.label = `${e.name} ${'ABCD'[n[e.name] - 1]}`; } else e.label = e.name;
    for (const h of this.heroes) h.label = h.name;
    for (const a of this.all()) a.ct = (100 / a.s.spd) * (0.55 + rng() * 0.5) * (a.enemy ? 1.1 : 1);
    this.turns = 0;
  }
  all() { return [...this.heroes, ...this.enemies]; }
  alive(list) { return list.filter((a) => a.hp > 0); }
  foes(a) { return a.enemy ? this.heroes : this.enemies; }
  friends(a) { return a.enemy ? this.enemies : this.heroes; }
  get over() { return !this.alive(this.enemies).length ? 'win' : !this.alive(this.heroes).length ? 'lose' : null; }

  spd(a) { return a.s.spd * (a.st.haste ? 1.4 : 1) * (a.st.slow ? 0.65 : 1); }

  /** The next n actors, for the turn-order bar. */
  order(n = 8) {
    const c = this.alive(this.all()).map((a) => ({ a, ct: a.ct }));
    const out = [];
    while (out.length < n && c.length) {
      c.sort((x, y) => x.ct - y.ct);
      out.push(c[0].a); c[0].ct += 100 / this.spd(c[0].a);
    }
    return out;
  }

  /** Advance the clock. Returns {actor, events, skip}. */
  next() {
    const live = this.alive(this.all()).sort((a, b) => a.ct - b.ct);
    const a = live[0], dt = a.ct;
    for (const x of live) x.ct -= dt;
    this.turns++;
    const ev = [];
    delete a.st.guard;
    if (a.st.poison) this.tick(a, a.s.hp * (a.boss ? 0.025 : 0.07), 'poison', ev);
    if (a.hp > 0 && a.st.burn) this.tick(a, a.s.hp * (a.boss ? 0.02 : 0.055), 'burn', ev);
    if (a.hp > 0 && a.st.regen) this.healBy(a, a.s.hp * 0.08, ev, a);
    if (a.hp > 0 && a.member) {
      const w = mod(a.member, 'mpRegen'); if (w) a.mp = Math.min(a.s.mp, a.mp + Math.ceil(a.s.mp * w));
      const h = mod(a.member, 'harmony'); if (h) for (const f of this.alive(this.heroes)) if (f.hp < f.s.hp) this.healBy(f, f.s.hp * h, ev, a);
    }
    let skip = a.hp <= 0;
    if (!skip && a.st.stun) { ev.push({ t: 'skip', dst: a }); skip = true; }
    if (skip) this.endTurn(a, 1, ev);
    return { actor: a, events: ev, skip };
  }

  tick(a, dmg, id, ev) { this.hurt(a, Math.max(1, Math.round(dmg)), ev, { tick: id }); }

  endTurn(a, delay, ev) {
    a.ct = (100 / this.spd(a)) * delay;
    for (const [id, s] of Object.entries(a.st)) {
      if (id === 'guard') continue;
      if (s.fresh) { s.fresh = false; continue; }
      if (--s.turns <= 0) { delete a.st[id]; ev.push({ t: 'status', dst: a, id, on: false }); }
    }
  }

  addStatus(dst, id, turns, ev, { amount = 0, src = null, self = false } = {}) {
    if (dst.hp <= 0) return;
    if (dst.boss && id === 'stun') { // bosses shrug off stuns but lose some tempo
      dst.ct += (100 / this.spd(dst)) * 0.3; ev.push({ t: 'status', dst, id: 'slow', on: true, text: 'Staggered' }); return;
    }
    if (id === 'defUp') delete dst.st.defDown; if (id === 'defDown') delete dst.st.defUp;
    if (id === 'atkUp') delete dst.st.atkDown; if (id === 'atkDown') delete dst.st.atkUp;
    if (id === 'haste') delete dst.st.slow; if (id === 'slow') delete dst.st.haste;
    if ((id === 'taunt' || id === 'oath') && dst.member) turns += mod(dst.member, 'loud');
    const cur = dst.st[id];
    dst.st[id] = { turns: Math.max(turns, cur?.turns || 0), amount: Math.max(amount, cur?.amount || 0), fresh: self || src === dst };
    ev.push({ t: 'status', dst, id, on: true });
  }

  healBy(dst, amt, ev, src) {
    amt = Math.round(amt);
    const room = dst.s.hp - dst.hp, over = amt - room;
    dst.hp = Math.min(dst.s.hp, dst.hp + amt);
    ev.push({ t: 'heal', dst, amount: amt, hp: dst.hp });
    if (over > 0 && src?.member && mod(src.member, 'overheal')) this.addStatus(dst, 'shield', 3, ev, { amount: Math.round(Math.min(over, dst.s.hp * 0.25)) });
  }

  hurt(dst, dmg, ev, info = {}) {
    if (dst.st.shield && !info.tick) {
      const eat = Math.min(dst.st.shield.amount, dmg);
      dst.st.shield.amount -= eat; dmg -= eat;
      if (dst.st.shield.amount <= 0) { delete dst.st.shield; ev.push({ t: 'status', dst, id: 'shield', on: false }); }
      if (dmg <= 0) { ev.push({ t: 'hit', dst, amount: 0, hp: dst.hp, ...info, blocked: true }); return 0; }
    }
    dst.hp -= dmg;
    if (dst.hp <= 0 && dst.member && mod(dst.member, 'lastStand') && !dst.used.lastStand) {
      dst.used.lastStand = true; dst.hp = Math.round(dst.s.hp * 0.25);
      ev.push({ t: 'hit', dst, amount: dmg, hp: dst.hp, ...info }, { t: 'text', dst, text: 'Not today!' });
      return dmg;
    }
    dst.hp = Math.max(0, dst.hp);
    ev.push({ t: 'hit', dst, amount: dmg, hp: dst.hp, ...info });
    if (dst.hp === 0) {
      dst.st = {}; ev.push({ t: 'ko', dst });
      if (dst.member) for (const h of this.alive(this.heroes)) if (mod(h.member, 'avenger')) { this.healBy(h, h.s.hp * 0.3, ev, h); this.addStatus(h, 'atkUp', 3, ev); }
    }
    return dmg;
  }

  /** Expected damage before randomness. Also used by the AI and by target previews. */
  estimate(src, dst, sk) {
    if (sk.flat) return { dmg: sk.flat * this.elem(dst, sk.element), eff: this.elem(dst, sk.element) };
    const magic = sk.kind === 'mag';
    const atk = magic ? src.s.mag + src.s.matk : src.s.str + src.s.atk;
    let def = magic ? dst.s.res : dst.s.def;
    if (dst.st.defUp) def *= 1.45; if (dst.st.defDown) def *= 0.6;
    let d = (atk * atk) / (atk + def) * sk.power * 1.12;
    if (src.st.atkUp) d *= 1.3; if (src.st.atkDown) d *= 0.72;
    if (magic && src.st.focus) d *= 1.8;
    if (dst.st.mark) d *= 1.25; if (dst.st.guard) d *= 0.5;
    if (src.member) {
      if (sk.element) d *= 1 + mod(src.member, sk.element);
      if (sk.kind === 'shot') d *= 1 + mod(src.member, 'shot');
      if (dst.st.burn) d *= 1 + mod(src.member, 'vsBurn');
      if (src.hp < src.s.hp / 2) d *= 1 + mod(src.member, 'grit');
    }
    if (sk.special === 'payback') d *= 1 + (1 - src.hp / src.s.hp);
    const eff = this.elem(dst, sk.element);
    return { dmg: d * eff, eff };
  }
  elem(dst, el) { if (!el || !dst.t) return 1; return dst.t.weak.includes(el) ? 1.5 : dst.t.resist.includes(el) ? 0.55 : 1; }

  targetsFor(a, sk, target) {
    switch (sk.target) {
      case 'enemies': return this.alive(this.foes(a));
      case 'allies': return this.alive(this.friends(a));
      case 'self': return [a];
      default: return target ? [target] : [];
    }
  }

  usable(a, id) { const sk = SKILLS[id]; return a.mp >= (sk.mp || 0) && (sk.target !== 'ko' || this.friends(a).some((f) => f.hp <= 0)); }

  /** action: {skill, target} | {item, target} | {flee:true} */
  act(a, action) {
    const ev = [];
    if (action.flee) {
      const avg = (l) => l.reduce((s, x) => s + this.spd(x), 0) / l.length;
      const ok = !this.enemies.some((e) => e.boss) && this.rng() < clamp(0.6 + (avg(this.alive(this.heroes)) - avg(this.alive(this.enemies))) * 0.03, 0.35, 0.95);
      ev.push({ t: 'flee', ok, src: a }); if (ok) this.fled = true;
      this.endTurn(a, 0.8, ev); return ev;
    }
    if (action.item) return this.useItem(a, action, ev);
    const sk = SKILLS[action.skill];
    a.mp -= sk.mp || 0;
    const targets = this.targetsFor(a, sk, action.target);
    ev.push({ t: 'use', src: a, skill: action.skill, sk, targets });
    this.resolve(a, sk, targets, ev);
    let delay = sk.delay || 1;
    if (sk.kind === 'mag' && a.member && this.rng() < mod(a.member, 'encore')) { delay = 0.02; ev.push({ t: 'text', dst: a, text: 'Encore!' }); }
    if (a.hp > 0) this.endTurn(a, delay, ev);
    return ev;
  }

  resolve(a, sk, targets, ev) {
    let dealt = 0;
    if (['phys', 'shot', 'mag', 'item'].includes(sk.kind)) {
      for (const dst of targets) for (let h = 0; h < (sk.hits || 1); h++) {
        if (dst.hp <= 0 || a.hp <= 0) break;
        const { dmg, eff } = this.estimate(a, dst, sk);
        const crit = this.rng() < a.s.crit + (sk.critBonus || 0);
        let d = Math.max(1, Math.round(dmg * (0.9 + this.rng() * 0.2) * (crit ? 1.6 : 1)));
        const info = { src: a, crit, eff, element: sk.element, fx: sk.fx };
        // Guardian's Oath: half the damage goes to Eric instead
        const guard = !a.enemy ? null : this.heroes.find((x) => x !== dst && x.hp > 0 && x.st.oath);
        if (guard) {
          const share = Math.round(d * 0.5);
          d = Math.max(1, d - share);
          dealt += this.hurt(dst, d, ev, info);
          this.hurt(guard, Math.max(1, Math.round(share * (1 - mod(guard.member, 'oathCut')))), ev, { src: a, shared: true });
        } else dealt += this.hurt(dst, d, ev, info);
        if (dst.hp > 0 && dst.member && a.enemy && a.hp > 0) {
          const th = mod(dst.member, 'thorns'); if (th) this.hurt(a, Math.max(1, Math.round(d * th)), ev, { src: dst, shared: true });
        }
        if (dst.hp > 0) this.applyStatuses(a, dst, sk, ev);
      }
      if (sk.kind === 'mag') delete a.st.focus;
      if (sk.special === 'siphon') { const g = Math.round(Math.min(a.s.mp * 0.35, dealt * 0.35)); a.mp = Math.min(a.s.mp, a.mp + g); ev.push({ t: 'mp', dst: a, amount: g }); }
    } else if (sk.kind === 'heal') {
      for (const dst of targets) {
        if (sk.target === 'ko') { dst.hp = Math.round(dst.s.hp * sk.percent); dst.ct = 100 / this.spd(dst); ev.push({ t: 'revive', dst, hp: dst.hp }); continue; }
        const boost = a.member ? 1 + mod(a.member, 'heal') : 1;
        const amt = sk.percent ? dst.s.hp * sk.percent : (a.s.mag + a.s.matk) * sk.power * boost * (0.95 + this.rng() * 0.1);
        this.healBy(dst, amt, ev, a);
        const r = a.member ? mod(a.member, 'healRegen') : 0; if (r) this.addStatus(dst, 'regen', r, ev, { src: a });
      }
    } else for (const dst of targets) this.applyStatuses(a, dst, sk, ev);
    for (const s of sk.self || []) this.addStatus(a, s.id, s.turns, ev, { self: true });
  }

  applyStatuses(a, dst, sk, ev) {
    for (const s of sk.status || []) {
      let c = s.chance ?? 1;
      if (a.member && s.id === 'burn') c += mod(a.member, 'burnChance');
      if (this.rng() < c) this.addStatus(dst, s.id, s.turns, ev, { src: a, amount: s.scale ? Math.round(a.s[s.scale] * s.amount) : 0 });
    }
    if (a.member && sk.element === 'bolt' && this.rng() < mod(a.member, 'boltStun')) this.addStatus(dst, 'stun', 1, ev, { src: a });
  }

  useItem(a, { item, target }, ev) {
    const it = ITEMS[item];
    this.items[item]--; if (!this.items[item]) delete this.items[item];
    if (it.skill) {
      const sk = SKILLS[it.skill], targets = this.targetsFor(a, sk);
      ev.push({ t: 'use', src: a, skill: it.skill, sk, targets, item });
      this.resolve(a, { ...sk, flat: sk.flat + a.s.str }, targets, ev);
    } else {
      ev.push({ t: 'use', src: a, sk: { name: it.name, kind: 'item', fx: 'heal' }, targets: [target], item });
      if (it.revive) { target.hp = Math.round(target.s.hp * it.revive); target.ct = 100 / this.spd(target); ev.push({ t: 'revive', dst: target, hp: target.hp }); }
      if (it.heal) this.healBy(target, it.heal, ev, a);
      if (it.mp) { target.mp = Math.min(target.s.mp, target.mp + it.mp); ev.push({ t: 'mp', dst: target, amount: it.mp }); }
      if (it.cure) for (const id of Object.keys(target.st)) if (STATUS[id].bad) { delete target.st[id]; ev.push({ t: 'status', dst: target, id, on: false }); }
    }
    this.endTurn(a, 0.8, ev);
    return ev;
  }

  /** Enemy decision. */
  enemyAction(a) {
    const foes = this.alive(this.heroes);
    const opts = [['attack', 1.6], ...a.t.skills].filter(([id]) => {
      const sk = SKILLS[id];
      if (sk.self && a.st[sk.self[0].id]) return false;
      if (sk.kind === 'heal' && a.hp > a.s.hp * 0.6) return false;
      if (id === 'e_howl' && (a.st.atkUp || this.alive(this.enemies).length < 2)) return false;
      return true;
    });
    let r = this.rng() * opts.reduce((s, o) => s + o[1], 0), id = 'attack';
    for (const [k, w] of opts) { r -= w; if (r <= 0) { id = k; break; } }
    const taunter = foes.find((h) => h.st.taunt);
    // front-liners draw a bit more attention
    const weights = foes.map((h) => (h.id === 'eric' ? 1.5 : 1));
    let q = this.rng() * weights.reduce((x, y) => x + y, 0), target = foes[0];
    for (let i = 0; i < foes.length; i++) { q -= weights[i]; if (q <= 0) { target = foes[i]; break; } }
    return { skill: id, target: taunter || target };
  }

  /** Sensible hero play: drives Auto battle and the balance check. */
  autoAction(a) {
    const foes = this.alive(this.enemies), pals = this.alive(this.heroes), down = this.heroes.filter((h) => h.hp <= 0);
    const known = skillsOf(a.member).filter((id) => this.usable(a, id)), has = (id) => known.includes(id);
    const hurt = pals.slice().sort((x, y) => x.hp / x.s.hp - y.hp / y.s.hp)[0], hr = hurt.hp / hurt.s.hp;
    const tough = foes.some((f) => f.boss) || foes.length > 2 || foes.reduce((s, f) => s + f.hp, 0) > pals.reduce((s, h) => s + h.s.hp, 0) * 0.8;
    if (down.length && has('spring')) return { skill: 'spring', target: down[0] };
    if (down.length && tough && this.items.salts) return { item: 'salts', target: down[0] };
    if (has('bloomburst') && pals.filter((h) => h.hp < h.s.hp * 0.6).length > 1) return { skill: 'bloomburst' };
    if (hr < 0.5 && has('mend')) return { skill: 'mend', target: hurt };
    if (a.hp < a.s.hp * 0.4 && has('secondwind')) return { skill: 'secondwind', target: a };
    if (hr < 0.35) { const p = ['hipotion', 'potion', 'herb', 'trout'].find((i) => this.items[i]); if (p) return { item: p, target: hurt }; }
    if (tough) {
      if (pals.length > 1 && a.hp > a.s.hp * 0.45) {
        if (has('oath') && !a.st.oath) return { skill: 'oath' };
        if (has('taunt') && !a.st.taunt) return { skill: 'taunt' };
      }
      for (const [id, st] of [['rally', 'atkUp'], ['tailwind', 'haste'], ['ironwall', 'shield']]) if (has(id) && !a.st[st] && this.rng() < 0.6) return { skill: id };
      const boss = foes.find((f) => f.boss);
      if (boss && has('hunters') && !boss.st.mark) return { skill: 'hunters', target: boss };
      if (has('focus') && !a.st.focus && a.mp > a.s.mp * 0.4) return { skill: 'focus' };
    }
    let best = null, bv = -1;
    for (const id of ['attack', ...known]) {
      const sk = SKILLS[id];
      if (!['phys', 'shot', 'mag'].includes(sk.kind)) continue;
      const list = sk.target === 'enemies' ? [null] : foes;
      for (const t of list) {
        const hit = (t ? [t] : foes).map((f) => { const d = this.estimate(a, f, sk).dmg; return Math.min(d, f.hp) + (d >= f.hp ? f.s.hp * 0.25 : 0); }).reduce((x, y) => x + y, 0);
        const v = hit / (sk.delay || 1) * (1 - 0.25 * (sk.mp || 0) / Math.max(1, a.mp)) * (id === 'siphon' && a.mp < a.s.mp * 0.3 ? 1.6 : 1);
        if (v > bv) { bv = v; best = { skill: id, target: t || foes[0] }; }
      }
    }
    return best;
  }

  /** Copy results back to the party after the fight. */
  commit() { for (const h of this.heroes) { h.member.hp = Math.max(h.hp, 0); h.member.mp = Math.max(0, Math.round(h.mp)); } }
  rewards() { return { xp: this.enemies.reduce((s, e) => s + e.xp, 0), gold: this.enemies.reduce((s, e) => s + e.gold, 0) }; }
}

/** Random encounter group for a table, level and party size. */
export function rollGroup(table, lvl, size, rng = Math.random) {
  const n = size === 1 ? 1 + (rng() < (lvl > 1 ? 0.42 : 0.2) ? 1 : 0) : size === 2 ? 2 + (rng() < 0.35 ? 1 : 0) : 2 + (rng() < 0.65 ? 1 : 0) + (rng() < 0.2 ? 1 : 0);
  const kinds = [table[Math.floor(rng() * table.length)], table[Math.floor(rng() * table.length)]];
  return Array.from({ length: n }, () => makeEnemy(kinds[Math.floor(rng() * 2)], Math.max(1, lvl + (rng() < 0.3 ? -1 : 0)), size));
}
