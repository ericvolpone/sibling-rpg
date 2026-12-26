/**
 * The combat engine. Pure logic: no canvas, no DOM, so scripts/check-battle.mjs can run thousands of fights.
 * Turn order is speed based: everyone has a countdown, lowest goes next, and quick or slow skills
 * change how long you wait. act() returns a list of events for the battle screen to play back.
 */
import { SKILLS, STATUS } from '../data/skills.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { statsOf, skillsOf, modsOf } from './party.js';
import { clamp } from './rng.js';

/** Past level 20 heroes' gear and talents compound, so monsters grow a little faster too. Values are the extra at level 40. */
export const TUNE = { hp: 0.15, atk: 1.3, bhp: 0.15, batk: 0.7 };
export function makeEnemy(id, lvl, partySize = 1) {
  const t = ENEMIES[id], g = lvl - 1;
  // bosses are built for a full party: soften for one or two heroes
  const hpk = t.boss ? [0, 1.05, 1.35, 1.95][partySize] : [0, 0.85, 1, 1.12][partySize];
  const atkk = (t.boss ? [0, 1.55, 2.6, 2.5] : [0, 0.86, 0.98, 1.1])[partySize];
  const late = Math.max(0, lvl - 20) / 20, hl = 1 + late * (t.boss ? TUNE.bhp : TUNE.hp), al = 1 + late * (t.boss ? TUNE.batk : TUNE.atk);
  const s = {
    hp: Math.round((21 + 10.5 * g) * t.m.hp * hpk * hl), mp: 999,
    str: Math.round((11 + 2.7 * g) * t.m.atk * atkk * al), mag: Math.round((11 + 2.7 * g) * t.m.mag * atkk * al),
    def: Math.round((8 + 2 * g) * t.m.def), res: Math.round((8 + 2 * g) * t.m.res),
    spd: Math.round((8.5 + 0.55 * g) * t.m.spd), atk: 0, matk: 0, crit: 0.04,
  };
  return { id, lvl, name: t.name, enemy: true, boss: !!t.boss, t, s, hp: s.hp, mp: 999, st: {}, ct: 0,
    xp: Math.round((6 + 4.2 * lvl) * t.xp), gold: Math.round((5 + 3.2 * lvl) * t.gold) };
}

/** Missing talent modifiers read as 0. */
const withDefaults = (o) => new Proxy(o, { get: (t, k) => t[k] ?? 0 });
const DOTS = ['burn', 'poison', 'bleed'], DOT_POWER = 0.17, HIT = ['phys', 'shot', 'mag', 'item'];
const MAX_MOD = { burn: 'burnMax', poison: 'poisonMax', charge: 'chargeMax' };

export class Battle {
  constructor(party, enemies, { rng = Math.random, items = {} } = {}) {
    this.rng = rng; this.items = items;
    this.heroes = party.map((m) => ({ id: m.id, name: m.id[0].toUpperCase() + m.id.slice(1), member: m, s: statsOf(m, party), m: withDefaults(modsOf(m)), hp: m.hp, mp: m.mp, st: {}, ct: 0, used: {} }));
    this.enemies = enemies;
    const seen = {};
    for (const e of enemies) { seen[e.name] = (seen[e.name] || 0) + 1; }
    const n = {};
    for (const e of enemies) if (seen[e.name] > 1) { n[e.name] = (n[e.name] || 0) + 1; e.label = `${e.name} ${'ABCD'[n[e.name] - 1]}`; } else e.label = e.name;
    for (const h of this.heroes) h.label = h.name;
    for (const a of this.all()) a.ct = (100 / a.s.spd) * (0.55 + rng() * 0.5) * (a.enemy ? 1.1 : 1);
    this.turns = 0;
    for (const h of this.alive(this.heroes)) {
      const M = h.m;
      if (M.openShield) h.st.shield = { turns: 4, amount: Math.round(h.s.hp * M.openShield) };
      if (M.openCharge) h.st.charge = { turns: 99, stacks: M.openCharge };
      if (M.openPip) h.st.pip = { turns: 99 };
      if (M.first) h.ct = 0;
    }
  }
  /** Does anyone standing have this talent? The strongest one counts. */
  team(k) { return this.heroes.reduce((v, h) => (h.hp > 0 ? Math.max(v, h.m[k]) : v), 0); }
  /** The skill behind an id: Melissa's basic attack is an arrow and Shane's is a zap. */
  skill(a, id) { return SKILLS[(id === 'attack' && { melissa: 'shoot', shane: 'wand' }[a.id]) || id]; }
  /** What a skill costs this fighter: {n, hp} where hp means it is paid in blood. */
  cost(a, id) {
    const n = SKILLS[id].mp || 0; if (!n || !a.m) return { n, hp: false };
    const c = Math.max(1, Math.round(n * (1 + a.m.cheap)));
    return a.m.blood ? { n: Math.max(1, Math.round(a.s.hp * 0.006 * c)), hp: true } : { n: c, hp: false };
  }
  all() { return [...this.heroes, ...this.enemies]; }
  alive(list) { return list.filter((a) => a.hp > 0); }
  foes(a) { return a.enemy ? this.heroes : this.enemies; }
  friends(a) { return a.enemy ? this.enemies : this.heroes; }
  get over() { return !this.alive(this.enemies).length ? 'win' : !this.alive(this.heroes).length ? 'lose' : null; }

  spd(a) { return a.s.spd * (a.st.haste ? 1.4 : 1) * (a.st.slow ? 0.65 : 1) * (1 - 0.07 * (a.st.chill?.stacks || 0)); }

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
    for (const id of DOTS) {
      const x = a.st[id]; if (!x || a.hp <= 0) continue;
      const base = id === 'burn' ? (a.boss ? 0.02 : 0.055) : a.boss ? 0.025 : 0.07, d = this.tick(a, x.amount ? x.amount * x.stacks : a.s.hp * base, id, ev, x.src);
      if (id === 'burn' && x.src?.m?.burnMp && x.src.hp > 0) x.src.mp = Math.min(x.src.s.mp, x.src.mp + x.src.s.mp * x.src.m.burnMp);
      if (id === 'poison' && x.src?.m?.lifePoison) this.healWorst(d * x.src.m.lifePoison, ev, x.src);
    }
    if (a.hp > 0 && a.st.regen) this.healBy(a, a.s.hp * 0.08, ev, a);
    if (a.hp > 0 && a.member) {
      if (a.m.mpRegen) a.mp = Math.min(a.s.mp, a.mp + Math.ceil(a.s.mp * a.m.mpRegen));
      if (a.m.harmony) for (const f of this.alive(this.heroes)) if (f.hp < f.s.hp) this.healBy(f, f.s.hp * a.m.harmony, ev, a);
      for (const id of Object.keys(a.st)) if (STATUS[id].field && !this.over) this.linger(a, id, ev);
    }
    let skip = a.hp <= 0;
    if (!skip && (a.st.stun || (a.st.frozen && !a.boss))) { ev.push({ t: 'skip', dst: a, id: a.st.frozen ? 'frozen' : 'stun' }); skip = true; }
    if (skip) this.endTurn(a, 1, ev);
    return { actor: a, events: ev, skip };
  }

  tick(a, dmg, id, ev, by) { return this.hurt(a, Math.max(1, Math.round(dmg)), ev, { tick: id, by }); }
  healWorst(amt, ev, src) { const w = this.alive(this.heroes).sort((x, y) => x.hp / x.s.hp - y.hp / y.s.hp)[0]; if (w && w.hp < w.s.hp && amt >= 1) this.healBy(w, amt, ev, src); }

  /** A lingering effect goes off at the start of its owner's turn. */
  linger(a, id, ev) {
    let sk = SKILLS[STATUS[id].field]; const x = a.st[id];
    if (sk.grows) { sk = { ...sk, power: sk.power * (1 + sk.grows * (x.n || 0)) }; x.n = (x.n || 0) + 1; }
    if (sk.pet && a.m.petTwice) sk = { ...sk, hits: 2 };
    sk = { ...sk, tick: true }; const targets = this.targetsFor(a, sk); if (!targets.length) return;
    ev.push({ t: 'use', src: a, skill: STATUS[id].field, sk, targets, tick: true }); this.resolve(a, sk, targets, ev);
  }

  endTurn(a, delay, ev) {
    a.ct = (100 / this.spd(a)) * delay;
    for (const [id, s] of Object.entries(a.st)) {
      if (id === 'guard') continue;
      if (s.fresh) { s.fresh = false; continue; }
      if (s.turns >= 99) continue;
      if (--s.turns <= 0) { delete a.st[id]; ev.push({ t: 'status', dst: a, id, on: false }); }
    }
  }

  addStatus(dst, id, turns, ev, { amount = 0, src = null, self = false, stacks = 1 } = {}) {
    if (dst.hp <= 0) return;
    if (dst.boss && id === 'stun') { // bosses shrug off stuns but lose some tempo
      dst.ct += (100 / this.spd(dst)) * 0.3; ev.push({ t: 'status', dst, id: 'slow', on: true, text: 'Staggered' }); return;
    }
    if (id === 'chill' && dst.st.frozen) return;
    if (id === 'defUp') delete dst.st.defDown; if (id === 'defDown') delete dst.st.defUp;
    if (id === 'atkUp') delete dst.st.atkDown; if (id === 'atkDown') delete dst.st.atkUp;
    if (id === 'haste') delete dst.st.slow; if (id === 'slow') delete dst.st.haste;
    const S = STATUS[id];
    if (src?.m?.loud && !S.bad && turns < 99) turns += 1;
    if (src?.m?.fieldTurns && S.field && id !== 'meteor') turns += src.m.fieldTurns;
    const cur = dst.st[id], st = { turns: Math.max(turns, cur?.turns || 0), amount: Math.max(amount, cur?.amount || 0), fresh: self || src === dst };
    if (S.max) { st.stacks = Math.min(S.max + (src?.m?.[MAX_MOD[id]] || 0), (cur?.stacks || 0) + stacks); st.src = src; } else if (src) st.src = src;
    dst.st[id] = st;
    if (id === 'chill' && st.stacks >= this.freezeAt(dst)) return this.freeze(dst, ev, src);
    if (cur && st.stacks === cur.stacks && S.max && turns >= 99) return; // already full
    ev.push({ t: 'status', dst, id, on: true, text: st.stacks > 1 ? `${S.name} ×${st.stacks}` : '' });
  }
  /** Each freeze makes the next one harder to land. */
  freezeAt(dst) { return 4 - this.team('freezeAt') + (dst.frozenN || 0) * (dst.boss ? 2 : 1); }
  freeze(dst, ev, src) {
    if (dst.hp <= 0 || dst.st.frozen) return;
    delete dst.st.chill; dst.frozenN = (dst.frozenN || 0) + 1; dst.st.frozen = { turns: 1, amount: 0, src };
    if (dst.boss) dst.ct += (100 / this.spd(dst)) * 0.6;
    ev.push({ t: 'status', dst, id: 'frozen', on: true, text: 'Frozen!' });
  }
  /** Damage of one stack of Burn, Poison or Bleed. */
  dot(src, dst, id, sk) {
    if (!src.member) return 0;
    const atk = Math.max(src.s.mag + src.s.matk, src.s.str + src.s.atk), def = id === 'bleed' ? dst.s.def : dst.s.res, el = { burn: 'fire', poison: 'nature' }[id];
    return Math.max(1, (atk * atk) / (atk + def) * 1.12 * DOT_POWER * (1 + src.m.dot + (el ? src.m[el] : src.m.phys)) * (1 + src.m.all) * (1 + this.team('partyDmg')) * Math.max(0.75, this.elem(dst, el)));
  }

  healBy(dst, amt, ev, src) {
    amt = Math.round(amt);
    const room = dst.s.hp - dst.hp, over = amt - room;
    dst.hp = Math.min(dst.s.hp, dst.hp + amt);
    ev.push({ t: 'heal', dst, amount: amt, hp: dst.hp });
    if (over > 0 && src?.m?.overheal) this.addStatus(dst, 'shield', 3, ev, { amount: Math.round(Math.min(over, dst.s.hp * 0.25)), src });
    return amt - Math.max(0, over);
  }

  hurt(dst, dmg, ev, info = {}) {
    if (dst.st.shield && !info.tick) {
      const eat = Math.min(dst.st.shield.amount, dmg);
      dst.st.shield.amount -= eat; dmg -= eat;
      if (dst.st.shield.amount <= 0) { delete dst.st.shield; ev.push({ t: 'status', dst, id: 'shield', on: false }); }
      if (dmg <= 0) { ev.push({ t: 'hit', dst, amount: 0, hp: dst.hp, ...info, blocked: true }); return 0; }
    }
    dst.hp -= dmg;
    if (dst.hp <= 0 && dst.m?.lastStand && !dst.used.lastStand) {
      dst.used.lastStand = true; dst.hp = Math.round(dst.s.hp * 0.25);
      ev.push({ t: 'hit', dst, amount: dmg, hp: dst.hp, ...info }, { t: 'text', dst, text: 'Not today!' });
      return dmg;
    }
    dst.hp = Math.max(0, dst.hp);
    ev.push({ t: 'hit', dst, amount: dmg, hp: dst.hp, ...info });
    if (dst.hp === 0) {
      const { burn } = dst.st, by = info.src || info.by; dst.st = {}; ev.push({ t: 'ko', dst });
      if (dst.enemy) {
        const left = this.alive(this.enemies);
        if (burn && this.team('spread')) for (const f of left) this.addStatus(f, 'burn', 4, ev, { amount: burn.amount, src: burn.src, stacks: burn.stacks });
        if (by?.m?.killRally && left.length) for (const h of this.alive(this.heroes)) this.addStatus(h, 'atkUp', 2, ev, { src: by });
        if (by && by === info.src) by.killed = true;
      }
      if (dst.member) for (const h of this.alive(this.heroes)) if (h.m.avenger) { this.healBy(h, h.s.hp * 0.3, ev, h); this.addStatus(h, 'atkUp', 3, ev); }
    }
    return dmg;
  }

  /** Expected damage before randomness. Also used by the AI and by target previews. */
  estimate(src, dst, sk) {
    if (sk.flat) return { dmg: sk.flat * this.elem(dst, sk.element), eff: this.elem(dst, sk.element) };
    if (sk.special === 'together' && src.member) {
      let dmg = 0; for (const h of this.alive(this.heroes)) dmg += this.estimate(h, dst, { ...sk, special: null, kind: h.id === 'shane' ? 'mag' : 'phys' }).dmg * (h === src ? 1 : 0.8);
      return { dmg, eff: 1 };
    }
    const magic = sk.kind === 'mag', ds = dst.st, ss = src.st;
    const atk = sk.stat === 'def' ? src.s.def * 1.15 + src.s.atk * 0.5 : magic ? src.s.mag + src.s.matk : src.s.str + src.s.atk;
    let def = magic ? dst.s.res : dst.s.def, eff = this.elem(dst, sk.element);
    if (sk.element2) eff = Math.max(eff, this.elem(dst, sk.element2));
    if (eff < 1 && sk.element === 'ice' && src.m?.icePierce && (ds.chill || ds.frozen)) eff = 1;
    if (ds.defUp) def *= 1.45; if (ds.defDown) def *= 0.6;
    let d = (atk * atk) / (atk + def) * (sk.power || 0) * 1.12;
    if (ss.atkUp) d *= 1.3; if (ss.atkDown) d *= 0.72;
    if (magic && ss.focus && !sk.tick) d *= 1.8;
    if (ds.mark) d *= 1.25; if (ds.guard) d *= 0.5;
    if (src.member) {
      const M = src.m, el = sk.element, own = !sk.tick && !sk.pet;
      d *= 1 + (el ? M[el] : 0) + (sk.element2 ? M[sk.element2] : 0) + (sk.kind === 'phys' ? M.phys : 0) + (sk.kind === 'shot' && !sk.pet ? M.shot : 0) + (sk.pet ? M.pet : 0) + (sk.target === 'enemies' && own ? M.aoe : 0) + (sk.target === 'enemy' && own ? M.single : 0);
      d *= (1 + M.all) * (1 + this.team('partyDmg'));
      if (own) d *= 1 + M.direct;
      if (own && el === 'fire') d *= 1 + M.fireDirect;
      if (M.grit && src.hp < src.s.hp / 2) d *= 1 + M.grit;
      if (M.execute && dst.hp < dst.s.hp * 0.4) d *= 1 + M.execute;
      if (M.opener && dst.hp >= dst.s.hp) d *= 1 + M.opener;
      if (M.boltBurn && el === 'bolt') d *= 1 + M.boltBurn * (ds.burn?.stacks || 0);
      if (M.vsPoison && ds.poison) d *= 1 + M.vsPoison;
      if (ds.frozen) d *= 1 + this.team('vsFrozen');
      if (ss.fury) d *= 1 + 0.05 * ss.fury.stacks;
      if (ss.cloak && el === 'fire') d *= 1.15;
      if (this.heroes.some((h) => h.hp > 0 && h.st.banner)) d *= 1.15;
    } else if (ds && dst.member) {
      d *= Math.max(0.3, 1 + dst.m.taken) * (1 - dst.m.furyGuard * (ds.fury?.stacks || 0));
      if (ds.fortress) d *= 0.55;
      if (ss.poison?.stacks > 2) d *= 1 - this.team('sap');
    }
    if (sk.special === 'payback') d *= 1 + (1 - src.hp / src.s.hp);
    if (sk.special === 'spendFury') d *= 1 + 0.18 * (ss.fury?.stacks || 0);
    if (sk.special === 'overload') d *= 1 + 0.5 * (ss.charge?.stacks || 0);
    if (sk.special === 'lance') d *= ds.frozen ? 2 : 1 + 0.15 * (ds.chill?.stacks || 0);
    d *= eff;
    if (sk.special === 'combust' && ds.burn) d += ds.burn.amount * ds.burn.stacks * 2.6;
    return { dmg: d, eff };
  }
  elem(dst, el) { if (!el || !dst.t) return 1; return dst.t.weak.includes(el) ? 1.5 : dst.t.resist.includes(el) ? 0.55 : 1; }

  targetsFor(a, sk, target) {
    switch (sk.target) {
      case 'enemies': return this.alive(this.foes(a));
      case 'allies': return this.alive(this.friends(a));
      case 'self': return [a];
      case 'random': { const l = this.alive(this.foes(a)); return l.length ? Array.from({ length: sk.hits || 1 }, () => this.any(l)) : []; }
      default: {
        if (!target || !sk.bounce) return target ? [target] : [];
        const out = [target], l = this.alive(this.foes(a)); if (l.length < 2) return [target, target];
        while (out.length < sk.bounce) out.push(this.any(l.filter((x) => x !== out[out.length - 1]))); return out;
      }
    }
  }

  any(l) { return l[Math.floor(this.rng() * l.length)]; }

  canPay(a, id) { const c = this.cost(a, id); return c.hp ? a.hp > c.n : a.mp >= c.n; }
  usable(a, id) { const sk = SKILLS[id]; return this.canPay(a, id) && (!sk.notSelf || this.alive(this.friends(a)).length > 1) && (sk.target !== 'ko' || this.friends(a).some((f) => f.hp <= 0)); }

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
    const sk = this.skill(a, action.skill), pay = this.cost(a, action.skill);
    if (pay.hp) a.hp = Math.max(1, a.hp - pay.n); else a.mp -= pay.n;
    a.killed = a.critted = false;
    const targets = this.targetsFor(a, sk, action.target);
    ev.push({ t: 'use', src: a, skill: action.skill, sk, targets });
    this.resolve(a, sk, targets, ev);
    if (a.enemy && a.st.snare && a.hp > 0 && HIT.includes(sk.kind)) {
      const x = a.st.snare; this.hurt(a, Math.max(1, Math.round(x.amount)), ev, { by: x.src, shared: true });
      if (a.hp > 0 && x.src) this.addStatus(a, 'poison', 4, ev, { src: x.src, amount: this.dot(x.src, a, 'poison') });
    }
    let delay = sk.delay || 1;
    if (a.m?.critTempo && a.critted) delay *= 1 - a.m.critTempo;
    if (a.m?.killTurn && a.killed && !this.over) { delay = 0.02; ev.push({ t: 'text', dst: a, text: 'Next!' }); }
    if (sk.kind === 'mag' && a.m && this.rng() < a.m.encore) { delay = 0.02; ev.push({ t: 'text', dst: a, text: 'Encore!' }); }
    if (a.hp > 0) this.endTurn(a, delay, ev);
    return ev;
  }

  resolve(a, sk, targets, ev) {
    let dealt = 0;
    if (HIT.includes(sk.kind)) {
      if (sk.power || sk.flat) targets.forEach((first, i) => {
        for (let h = 0; h < (sk.target === 'random' ? 1 : sk.hits || 1); h++) {
          let dst = first;
          if (dst.hp <= 0 && (sk.target === 'random' || sk.bounce)) dst = this.any(this.alive(this.foes(a)));
          if (!dst || dst.hp <= 0 || a.hp <= 0) break;
          dealt += this.strike(a, dst, sk.bounce ? { ...sk, power: sk.power * 0.85 ** i } : sk, ev);
        }
      });
      if (sk.special === 'flash') for (const dst of targets) if ((dst.st.chill?.stacks || 0) >= 2) this.freeze(dst, ev, a); else this.addStatus(dst, 'chill', 4, ev, { src: a, stacks: 2 });
      if (sk.special === 'toxic') { const n = Math.max(0, ...targets.map((t) => t.st.poison?.stacks || 0)) + 1; for (const dst of targets) if (dst.hp > 0) this.addStatus(dst, 'poison', 4, ev, { src: a, amount: this.dot(a, dst, 'poison'), stacks: Math.max(1, n - (dst.st.poison?.stacks || 0)) }); }
      if (sk.kind === 'mag' && sk.power && !sk.tick) delete a.st.focus;
      if (sk.special === 'siphon') { const g = Math.round(Math.min(a.s.mp * 0.35, dealt * 0.35)); a.mp = Math.min(a.s.mp, a.mp + g); ev.push({ t: 'mp', dst: a, amount: g }); }
      if (sk.special === 'dawn') for (const h of this.alive(this.heroes)) if (h.hp < h.s.hp) this.healBy(h, dealt * 0.15, ev, a);
      if (sk.special === 'overload') delete a.st.charge;
      if (sk.special === 'spendFury') delete a.st.fury;
      if (a.m?.shotHeal && sk.kind === 'shot' && !sk.pet && dealt) this.healWorst(dealt * a.m.shotHeal, ev, a);
      if (a.m?.fury && dealt && a.hp > 0 && sk.special !== 'spendFury') this.addStatus(a, 'fury', 99, ev, { src: a, stacks: sk.target === 'random' ? 2 : 1 });
    } else if (sk.kind === 'heal') {
      let healed = 0;
      if (sk.special === 'bloom') for (const dst of this.heroes) if (dst.hp <= 0) { dst.hp = Math.round(dst.s.hp * 0.3); dst.ct = 100 / this.spd(dst); ev.push({ t: 'revive', dst, hp: dst.hp }); targets.push(dst); }
      for (const dst of targets) {
        if (sk.target === 'ko') { dst.hp = Math.round(dst.s.hp * sk.percent); dst.ct = 100 / this.spd(dst); ev.push({ t: 'revive', dst, hp: dst.hp }); continue; }
        if (sk.special === 'bloom') this.cleanse(dst, ev);
        if (sk.mpBack) dst.mp = Math.min(dst.s.mp, dst.mp + dst.s.mp * sk.mpBack);
        if (sk.tick && dst.hp >= dst.s.hp && !a.m?.overheal) continue;
        const amt = sk.percent ? dst.s.hp * sk.percent : (a.s.mag + a.s.matk) * sk.power * (1 + (a.m?.heal || 0)) * (0.95 + this.rng() * 0.1);
        healed += this.healBy(dst, amt, ev, a);
        if (a.m?.healRegen && !sk.tick) this.addStatus(dst, 'regen', a.m.healRegen, ev, { src: a });
      }
      if (a.m?.smite && healed) { const f = this.alive(this.foes(a)); if (f.length) this.hurt(this.any(f), Math.max(1, Math.round(healed * a.m.smite)), ev, { src: a, element: 'light', eff: 1, shared: true }); }
    } else for (const dst of targets) {
      this.applyStatuses(a, dst, sk, ev);
      if (sk.special === 'goNow') dst.ct = 0;
      if (sk.special === 'pep') { this.cleanse(dst, ev); const n = Math.round(dst.s.mp * 0.25); dst.mp = Math.min(dst.s.mp, dst.mp + n); ev.push({ t: 'mp', dst, amount: n }); }
    }
    for (const s of sk.self || []) this.addStatus(a, s.id, s.turns, ev, { self: true, src: a, amount: s.scale ? Math.round(a.s[s.scale] * s.amount) : 0 });
    if (sk.charge && a.hp > 0) this.addStatus(a, 'charge', 99, ev, { src: a, stacks: sk.charge });
  }
  cleanse(dst, ev) { for (const id of Object.keys(dst.st)) if (STATUS[id].bad) { delete dst.st[id]; ev.push({ t: 'status', dst, id, on: false }); } }

  /** One blow landing on one target, with everything it sets off. Returns the damage dealt. */
  strike(a, dst, sk, ev) {
    const { dmg, eff } = this.estimate(a, dst, sk), crit = this.rng() < a.s.crit + (sk.critBonus || 0), M = a.m;
    let d = Math.max(1, Math.round(dmg * (0.9 + this.rng() * 0.2) * (crit ? 1.6 + (M ? M.critDmg : 0) : 1))), dealt = 0;
    const info = { src: a, crit, eff, element: sk.element, fx: sk.fx }, others = () => this.alive(this.foes(a)).filter((f) => f !== dst), shatter = sk.special === 'lance' && dst.st.frozen;
    if (crit) a.critted = true;
    // Guardian's Oath: half the damage goes to Eric instead
    const guard = !a.enemy ? null : this.heroes.find((x) => x !== dst && x.hp > 0 && x.st.oath);
    if (guard) {
      const share = Math.round(d * 0.5); d = Math.max(1, d - share);
      dealt += this.hurt(dst, d, ev, info); this.hurt(guard, Math.max(1, share), ev, { src: a, shared: true });
    } else dealt += this.hurt(dst, d, ev, info);
    const splash = shatter ? 0.45 : sk.special === 'combust' ? 0.5 : 0;
    if (splash) for (const f of others()) dealt += this.hurt(f, Math.max(1, Math.round(d * splash)), ev, { src: a, element: sk.element, eff: 1 });
    if (shatter) { delete dst.st.frozen; ev.push({ t: 'text', dst, text: 'Shatter!' }); }
    if (sk.special === 'combust') delete dst.st.burn;
    if (dst.hp > 0) this.applyStatuses(a, dst, sk, ev);
    if (dst.hp > 0 && dst.member && a.enemy) this.answer(dst, a, d, sk, ev);
    return dealt;
  }
  /** What a sibling does about being hit. */
  answer(h, foe, d, sk, ev) {
    const M = h.m;
    if (M.fury) this.addStatus(h, 'fury', 99, ev, { src: h });
    if (M.thorns && foe.hp > 0) this.hurt(foe, Math.max(1, Math.round(d * M.thorns * (1 + M.thornsX))), ev, { src: h, shared: true });
    if (h.st.counter && foe.hp > 0) this.hurt(foe, Math.max(1, Math.round(this.estimate(h, foe, { kind: 'phys', power: 0.75, tick: true }).dmg * (1 + M.counter) * (0.9 + this.rng() * 0.2))), ev, { src: h, fx: 'slash' });
    if (h.st.cloak && foe.hp > 0) this.addStatus(foe, 'burn', 4, ev, { src: h, amount: this.dot(h, foe, 'burn'), stacks: 2 });
    if (h.st.ward?.src && foe.hp > 0) this.addStatus(foe, 'chill', 4, ev, { src: h.st.ward.src });
  }

  applyStatuses(a, dst, sk, ev) {
    for (const s of sk.status || []) {
      if (this.rng() >= (s.chance ?? 1)) continue;
      const amount = s.scale ? Math.round((a.s[s.scale] + (s.scale === 'mag' ? a.s.matk : 0)) * s.amount) : DOTS.includes(s.id) ? this.dot(a, dst, s.id, sk) : s.id === 'snare' && a.member ? this.dot(a, dst, 'poison', sk) * 2.5 : 0;
      this.addStatus(dst, s.id, s.turns, ev, { src: a, amount, stacks: s.stacks || 1 });
    }
    if (a.m?.boltStun && sk.element === 'bolt' && this.rng() < a.m.boltStun) this.addStatus(dst, 'stun', 1, ev, { src: a });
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
    const taunter = foes.find((h) => h.st.taunt || h.st.fortress);
    // front-liners draw a bit more attention
    const weights = foes.map((h) => (h.id === 'eric' ? 1.5 : 1));
    let q = this.rng() * weights.reduce((x, y) => x + y, 0), target = foes[0];
    for (let i = 0; i < foes.length; i++) { q -= weights[i]; if (q <= 0) { target = foes[i]; break; } }
    return { skill: id, target: taunter || target };
  }

  /** Sensible hero play with whatever is equipped: drives Auto battle and the balance check. */
  autoAction(a) {
    const foes = this.alive(this.enemies), pals = this.alive(this.heroes), down = this.heroes.filter((h) => h.hp <= 0);
    const known = skillsOf(a.member).filter((id) => this.usable(a, id)), heals = known.filter((id) => SKILLS[id].kind === 'heal');
    const hurt = pals.slice().sort((x, y) => x.hp / x.s.hp - y.hp / y.s.hp)[0], hr = hurt.hp / hurt.s.hp, foeHp = foes.reduce((s, f) => s + f.hp, 0);
    const boss = foes.find((f) => f.boss), tough = !!boss || foes.length > 2 || foeHp > pals.reduce((s, h) => s + h.s.hp, 0) * 0.8;
    const heal = (t) => heals.find((id) => SKILLS[id].target === t), many = pals.filter((h) => h.hp < h.s.hp * 0.6).length > 1;
    if (down.length) {
      if (known.includes('fullbloom') && (down.length > 1 || hr < 0.5)) return { skill: 'fullbloom' };
      if (heal('ko')) return { skill: heal('ko'), target: down[0] };
      if (tough && this.items.salts) return { item: 'salts', target: down[0] };
    }
    if (many) { const id = heals.filter((x) => SKILLS[x].target === 'allies' && !(x === 'garden' && a.st.garden)).sort((x, y) => (hr < 0.4 ? 1 : -1) * (SKILLS[y].power - SKILLS[x].power))[0]; if (id) return { skill: id }; }
    if (hr < 0.5 && heal('ally')) return { skill: heal('ally'), target: hurt };
    if (a.hp < a.s.hp * 0.4 && heal('self')) return { skill: heal('self'), target: a };
    if (hr < 0.35) { const p = ['hipotion', 'potion', 'herb', 'trout'].find((i) => this.items[i]); if (p) return { item: p, target: hurt }; }
    if (tough) for (const id of known) {
      const sk = SKILLS[id], first = (sk.self || sk.status || [])[0]?.id, strong = pals.filter((h) => h !== a).sort((x, y) => Math.max(y.s.mag + y.s.matk, y.s.str + y.s.atk) - Math.max(x.s.mag + x.s.matk, x.s.str + x.s.atk))[0];
      if (sk.ai === 'guard' && pals.length > 1 && a.hp > a.s.hp * 0.45 && !a.st[first]) return { skill: id, target: a };
      if (sk.ai === 'mana') { const low = pals.find((h) => h !== a && h.mp < h.s.mp * 0.35); if (low) return { skill: id, target: low }; }
      if (sk.ai === 'go' && strong && strong.ct > (100 / this.spd(strong)) * 0.45 && this.rng() < 0.45) return { skill: id, target: strong };
      if (sk.ai === 'flash' && foes.filter((f) => f.st.chill?.stacks > 1).length * 2 >= foes.length) return { skill: id };
      if (sk.ai === 'sing' && this.rng() < 0.4 && !foes.some((f) => f.st.slow)) return { skill: id };
      if (sk.ai === 'open') {
        const pool = sk.target === 'self' ? [a] : sk.target.startsWith('enem') ? [boss || foes.slice().sort((x, y) => y.hp - x.hp)[0]] : [sk.target === 'allies' ? a : hr < 0.9 ? hurt : pals.find((h) => h.id === 'eric') || a];
        if (!pool[0].st[first] && !(sk.self && a.st.fortress && first === 'counter') && (sk.delay < 0.7 || this.rng() < 0.65)) return { skill: id, target: pool[0] };
      }
    }
    // otherwise, whatever adds up to the most damage, counting what it leaves behind
    let best = { skill: 'attack', target: foes[0] }, bv = -1;
    for (const id of ['attack', ...known]) {
      const sk = this.skill(a, id); if (!HIT.includes(sk.kind)) continue;
      const cap = (f, d) => Math.min(d, f.hp) + (d >= f.hp ? f.s.hp * 0.25 : 0), lingers = (sk.self || []).find((x) => STATUS[x.id].field);
      if (lingers && a.st[lingers.id]) continue;
      for (const t of ['enemies', 'random'].includes(sk.target) ? [null] : foes) {
        let v = 0;
        if (sk.power) for (const f of t ? [t] : foes) {
          const n = sk.target === 'random' ? sk.hits / foes.length : sk.bounce ? (foes.length > 1 ? 1.6 : 1.85) : 1; v += cap(f, this.estimate(a, f, sk).dmg * n * (1 + Math.min(1, a.s.crit + (sk.critBonus || 0)) * (0.6 + a.m.critDmg)));
          for (const s of sk.status || []) if (DOTS.includes(s.id)) v += Math.min(f.hp, this.dot(a, f, s.id) * Math.min(s.stacks || 1, Math.max(0, STATUS[s.id].max + a.m[MAX_MOD[s.id]] - (f.st[s.id]?.stacks || 0))) * 3); else if (s.id === 'chill') v *= 1.12;
          if (sk.special === 'combust') v -= f.st.burn ? f.st.burn.amount * f.st.burn.stacks * 1.4 : 0;
        }
        if (sk.special === 'dawn') v *= 1 + (1 - hr) * 0.8;
        if (sk.special === 'overload' && (a.st.charge?.stacks || 0) < 3) v *= 0.7;
        if (sk.special === 'spendFury' && a.m.fury && (a.st.fury?.stacks || 0) < 4) v *= 0.8;
        if (sk.special === 'toxic') v += foes.reduce((s, f) => s + this.dot(a, f, 'poison'), 0) * 3;
        if (lingers) { const k = SKILLS[STATUS[lingers.id].field], n = Math.min(lingers.turns, foeHp / pals.reduce((s, h) => s + Math.max(h.s.str + h.s.atk, h.s.mag + h.s.matk) * 0.8, 1)); v += Math.min(foeHp, foes.reduce((s, f) => s + this.estimate(a, f, { ...k, tick: true }).dmg, 0) * (k.target === 'random' ? (k.hits * (1 + (k.grows || 0) * 1.5)) / foes.length : 1) * n) * 0.85; }
        const c = this.cost(a, id); v = v / (sk.delay || 1) * (1 - 0.25 * c.n / Math.max(1, c.hp ? a.hp : a.mp)) * (id === 'siphon' && a.mp < a.s.mp * 0.3 ? 1.6 : 1);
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
