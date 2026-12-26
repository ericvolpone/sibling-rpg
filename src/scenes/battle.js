/** The battle screen: plays back what core/battle.js decides. */
import { ctx, cv, view, fit } from '../core/view.js';
import { g, opts, partyXp, giveItem } from '../core/state.js';
import { statsOf, skillsOf, clampVitals, breather } from '../core/party.js';
import { Battle } from '../core/battle.js';
import { SKILLS, STATUS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { HEROES, xpNeed } from '../data/heroes.js';
import { QUESTS, questProgress } from '../data/quests.js';
import { fighter, FIGHTER_ANCHOR, LOOKS, portrait } from '../art/people.js';
import { monster } from '../art/monsters.js';
import { tinted, flipped, tone, rgb } from '../art/pix.js';
import { object, prop } from '../art/tiles.js';
import { O } from '../world/tiles.js';
import { ui, el, root, list, img, bar, wait, fade, battleWipe, esc, toast } from '../ui/ui.js';
import { sfx, play, stopMusic } from '../core/audio.js';
import { hash, noise, fbm } from '../core/rng.js';

import { modernTurn, heroCard, statusIcons } from './modern.js';
import { icon, itemIcon, skillLook, byPower } from '../art/icons.js';
import { itemOrder } from './shop.js';

const fx = document.getElementById('fx');
export const scene = { on: false };
const FXC = { fire: ['#ffd25a', '#ff8a3c', '#e0482f'], ice: ['#ffffff', '#a8e0ff', '#6fb0f0'], bolt: ['#ffffff', '#fff08a', '#b8a0ff'], arcane: ['#d8a6ff', '#8a5ae0', '#ffffff'], leaf: ['#8fd06a', '#4f9a48', '#f07a9a'], heal: ['#8df58f', '#ffffff', '#ffd1e0'], water: ['#dff4fb', '#5aa2d6', '#2f5fa8'], shine: ['#ffffff', '#fff08a', '#d8a6ff'], shout: ['#ffb36a', '#ffffff', '#ff6b5a'], guard: ['#cfe8ff', '#8fc0f0', '#ffffff'], wind: ['#ffffff', '#b8f0d8', '#8ad0ff'], note: ['#ffd1e0', '#d8a6ff', '#ffffff'], mark: ['#ff6b6b', '#ffffff', '#ff6b6b'], quake: ['#c8a878', '#8a6a4a', '#e8d8b8'], meteor: ['#ffd25a', '#ff8a3c', '#ffffff'] };
const FXS = { slash: 'hit', claw: 'hit', bash: 'hit', cleave: 'hit', arrow: 'arrow', fire: 'fire', ice: 'ice', bolt: 'bolt', meteor: 'quake', quake: 'quake', heal: 'heal', leaf: 'magic', water: 'splash', arcane: 'magic', shine: 'buff', guard: 'buff', shout: 'buff', wind: 'buff', note: 'buff', mark: 'debuff' };

export async function battle(enemies, env, { boss = false } = {}) {
  const S = scene; stopMusic(); sfx('encounter'); await battleWipe(); play(boss ? 'boss' : 'battle');
  const B = new Battle(g.party, enemies, { items: g.items });
  Object.assign(S, { on: true, modern: opts.style !== 'retro', last: null, B, env, t: 0, parts: [], bolts: [], shake: 0, flash: 0, bg: null, sel: null, auto: false, msg: null });
  B.enemies.forEach((a, i) => { a.v = { i, n: B.enemies.length, x: 0, y: 0, dx: -60, dy: 0, a: 1, hit: 0, ph: i * 1.7 }; a.show = a.hp; });
  B.heroes.forEach((a, i) => { a.v = { i, n: B.heroes.length, x: 0, y: 0, dx: 70, dy: 0, a: 1, hit: 0, pose: null, ph: i * 1.3 }; a.show = a.hp; });
  document.body.classList.add('modal'); buildUI(); layout(); requestAnimationFrame(() => fade(false, 200));
  await tween(380, (k) => { for (const a of B.all()) a.v.dx = (a.enemy ? -60 : 70) * (1 - k); });
  await say(boss ? `${enemies[0].label} attacks!` : enemies.length > 1 ? 'Monsters attack!' : `A ${enemies[0].name} attacks!`, 800);

  while (!B.over && !B.fled) {
    const { actor, events, skip } = B.next(); S.cur = actor; drawOrder(actor); refresh(); if (events.length) await playback(events); if (skip || B.over) { refresh(); continue; }
    let act;
    if (actor.enemy) { await pause(260); act = B.enemyAction(actor); } else if (S.auto) { await pause(200); act = B.autoAction(actor); } else { actor.v.pose = 'ready'; act = S.modern ? await modern(actor) : await command(actor); }
    if (actor.member) actor.v.pose = null; drawOrder(actor); await playback(B.act(actor, act)); refresh(); await pause(140);
  }
  S.sel = null; S.ui.cmd.innerHTML = ''; S.ui.autoBtn?.remove(); let out = B.fled ? 'fled' : B.over; B.commit();
  if (out === 'win') await victory(B, enemies); else if (out === 'lose') { stopMusic(); await say('The party has fallen...', 1900); } else await pause(300);
  if (out !== 'lose') for (const m of g.party) if (m.hp <= 0) m.hp = 1; clampVitals(g.party);
  await fade(true); S.on = false; S.size = null; fit(236, 99); S.ui.box.remove(); fx.innerHTML = ''; document.body.classList.remove('modal'); if (out !== 'lose') setTimeout(() => fade(false), 30);
  return out;
}
async function modern(a) { const x = await modernTurn(scene, a); if (!x.auto) return x; scene.auto = true; autoButton(); return scene.B.autoAction(a); }
const pause = (ms) => wait(ms / opts.speed);
function tween(ms, f) { ms /= opts.speed; return new Promise((r) => { const t0 = performance.now(); const go = () => { const k = Math.min(1, (performance.now() - t0) / ms); f(1 - (1 - k) ** 2); k < 1 ? setTimeout(go, 12) : r(); }; go(); }); }

// ---------------------------------------------------------------- UI
function buildUI() {
  const S = scene, box = el('div'), order = el('div', 'win order'), bot = el('div', 'bot'), cmd = el('div', 'win cmd'), stat = el('div', 'win stat'); box.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  if (S.modern) { cmd.className = 'panel'; stat.className = 'cards'; }
  bot.append(cmd, stat); box.append(order, bot); root.append(box); S.ui = { box, order, bot, cmd, stat };
  S.foes = S.B.enemies.map((a) => { const d = el('div', 'foe'); fx.append(d); return d; }); refresh();
}
function refresh() {
  const S = scene, act = S.win ? null : S.cur, sts = (a) => Object.entries(a.st).map(([k, s]) => `<span style="color:${STATUS[k].color}">${STATUS[k].icon} ${STATUS[k].name}${k === 'shield' ? ` ${s.amount}` : s.stacks ? ` ×${s.stacks}` : ''}</span>`).join('');
  S.ui.stat.innerHTML = ''; S.rows = S.B.heroes.map((a) => { const d = S.modern ? heroCard(a, a === act, portrait(a.id, LOOKS[a.id])) : el('div', `hero ${a === act ? 'act' : ''} ${a.hp <= 0 ? 'ko' : ''}`, `<span>${a.name}</span><span>${bar(a.hp, a.s.hp, `hp ${a.hp < a.s.hp * 0.3 ? 'low' : ''}`)} ${Math.max(0, a.hp)}/${a.s.hp}</span><span>${bar(a.mp, a.s.mp, 'mp')} ${Math.round(a.mp)}/${a.s.mp}</span><div class="st">${sts(a)}</div>`); d.onclick = () => S.pick?.(a); S.ui.stat.append(d); return d; });
  S.B.enemies.forEach((a, i) => { const d = S.foes[i]; d.hidden = a.hp <= 0; d.innerHTML = `<span class="nm">${esc(a.label)} <span class="dim">Lv${a.lvl}</span><br></span>${bar(a.hp, a.s.hp, 'foe')}<div class="fs">${S.modern ? statusIcons(a, 18) : Object.keys(a.st).map((k) => `<span style="color:${STATUS[k].color}">${STATUS[k].icon}${a.st[k].stacks || ''}</span>`).join(' ')}</div>`; });
}
function drawOrder(actor) {
  const S = scene, o = S.ui.order; o.innerHTML = ''; const seq = [actor, ...S.B.order(9).filter((a, i) => i || a !== actor)].slice(0, 8);
  for (const a of seq) { const d = el('div', a.enemy ? '' : 'ally'); d.title = a.label; const c = a.enemy ? monster(a.t) : portrait(a.id, LOOKS[a.id]); d.append(img(c, a.enemy && !a.boss ? 0.8 : a.enemy ? 0.42 : 0.72)); o.append(d); }
}
let mt; function msg(t) { const S = scene; if (!S.msg) { S.msg = el('div', 'win bmsg'); S.ui.box.append(S.msg); } S.msg.hidden = false; S.msg.textContent = t; clearTimeout(mt); mt = setTimeout(() => { if (S.msg) S.msg.hidden = true; }, 1500 / opts.speed); }
async function say(t, ms) { msg(t); await pause(ms); }

// ---------------------------------------------------------------- choosing an action
async function command(a) {
  const S = scene, C = S.ui.cmd, B = S.B; let at = 0;
  const menu = (items, o = {}) => { C.innerHTML = ''; const desc = el('div', 'desc'); const p = list(items, { parent: C, ...o, onMove: (i) => { desc.innerHTML = i.desc || ''; } }); C.append(desc); return p; };
  for (;;) {
    const bosses = B.enemies.some((e) => e.boss || e.elite);
    const v = await menu([{ label: 'Attack', desc: 'A basic weapon attack.' }, { label: 'Skills', desc: 'Magic and techniques. Uses MP.' }, { label: 'Defend', desc: SKILLS.defend.desc }, { label: 'Items', desc: 'Use something from your bag.' }, { label: 'Auto', desc: `Let the party fight on its own. Press ${document.body.classList.contains('touch') ? 'the Auto button' : 'Q or Escape'} to take back control.` }, { label: 'Run', disabled: bosses, why: 'No running from this one!', desc: bosses ? 'No running from this one!' : 'Try to escape. Works better if you’re faster.' }], { cols: 2, cancel: false, start: at, title: `${a.name}’s turn` });
    if (v === 'Defend') return done({ skill: 'defend' }); if (v === 'Run') return done({ flee: true });
    if (v === 'Auto') { S.auto = true; autoButton(); return done(B.autoAction(a)); }
    if (v === 'Attack') { at = 0; const t = await pick(a, B.skill(a, 'attack')); if (t) return done({ skill: 'attack', target: t }); continue; }
    if (v === 'Skills') {
      at = 1; let sk = 0;
      for (;;) {
        const ids = skillsOf(a.member).slice().sort(byPower), id = await menu(ids.map((k) => { const s = SKILLS[k], c = B.cost(a, k); const l = skillLook(k, a.id); return { html: `${icon(l.icon, 20)}<span>${s.name}${l.all ? ' <small class="all">ALL</small>' : ''}</span><em>${c.n}${c.hp ? ' HP' : ''}</em>`, value: k, disabled: !B.usable(a, k), why: B.canPay(a, k) ? 'Nobody needs that' : c.hp ? 'Not enough HP' : 'Not enough MP', desc: s.desc }; }), { title: `Skills <span class="dim">MP ${Math.round(a.mp)}</span>`, start: sk, read: true });
        if (!id) break; sk = ids.indexOf(id); const t = await pick(a, SKILLS[id]); if (t) return done({ skill: id, target: t });
      }
    }
    if (v === 'Items') {
      at = 3; const ids = Object.keys(g.items).filter((k) => !ITEMS[k].key && !ITEMS[k].tent).sort(itemOrder);
      const id = await menu(ids.map((k) => ({ html: `${itemIcon(k, 20)}<span>${ITEMS[k].name}</span><em>×${g.items[k]}</em>`, value: k, desc: ITEMS[k].desc, disabled: ITEMS[k].revive && !B.heroes.some((h) => h.hp <= 0), why: 'Everyone is standing' })), { title: 'Items', read: true });
      if (!id) continue; const it = ITEMS[id], t = it.skill ? B.enemies[0] : await pick(a, { target: it.revive ? 'ko' : 'ally', item: true }); if (t) return done({ item: id, target: t });
    }
  }
  function done(x) { C.innerHTML = ''; C.append(el('div', 'dim', '...')); return x; }
}
function autoButton() {
  const S = scene; S.ui.autoBtn?.remove(); const b = el('button', S.modern ? 'gobtn' : 'win', 'Auto is on. Stop'); S.ui.autoBtn = b; b.style.cssText = `position:absolute;${S.modern ? 'left:50%;bottom:110px;transform:translateX(-50%);z-index:3;font:inherit;font-size:22px;padding:8px 22px' : 'right:12px;top:76px'};cursor:pointer;pointer-events:auto;min-height:44px`; const off = () => { S.auto = false; ui.pop(h); b.remove(); }; b.onclick = off; (S.modern ? S.ui.bot : S.ui.box).append(b);
  const h = ui.push({ key(k) { if (k === 'back' || k === 'auto') off(); } }); const iv = setInterval(() => { if (!S.on || S.B.over || !S.auto) { ui.pop(h); b.remove(); clearInterval(iv); } }, 200);
}
/** Choose a target. Works with arrows, mouse and touch. */
function pick(a, sk) {
  const S = scene, B = S.B; if (sk.target === 'self') return Promise.resolve(a);
  const all = ['enemies', 'allies', 'random'].includes(sk.target), pool = sk.target === 'random' || sk.target.startsWith('enem') ? B.alive(B.enemies) : sk.target === 'ko' ? B.heroes.filter((h) => h.hp <= 0) : B.alive(B.heroes).filter((h) => !sk.notSelf || h !== a);
  return new Promise((res) => {
    let i = sk.target === 'ally' ? pool.indexOf(pool.slice().sort((x, y) => x.hp / x.s.hp - y.hp / y.s.hp)[0]) : Math.max(0, pool.indexOf(S.last)); const C = S.ui.cmd; C.innerHTML = '';
    const info = el('div', 'desc'); info.style.cssText = 'border:0;margin:0;color:inherit;min-height:80px'; const go = el('button', 'item on', '<span>Confirm</span>'), bk = el('button', 'item', '<span>Back</span>'); C.append(info, go, bk); go.onclick = () => end(pool[i]); bk.onclick = () => end(null);
    const show = () => { S.sel = all ? pool : [pool[i]]; S.foes.forEach((d, k) => d.classList.toggle('sel', S.sel.includes(B.enemies[k]))); S.rows.forEach((d, k) => d.classList.toggle('sel', S.sel.includes(B.heroes[k])));
      const t = pool[i]; if (all) info.innerHTML = `<span class="gold">${sk.name}</span><br>${sk.target === 'random' ? `${sk.hits} hits on random foes.` : 'Targets everyone on that side.'}`; else if (t.enemy) { const kn = g.weak[t.id] || {}; const wk = t.t.weak.filter((w) => kn[w]), rs = t.t.resist.filter((w) => kn[w]); const est = sk.power ? B.estimate(a, t, sk).dmg : 0; info.innerHTML = `<span class="gold">${esc(t.label)}</span> Lv${t.lvl}<br>${est ? `About ${Math.round(est)} damage. ` : ''}${wk.length ? `<span class="good">Weak: ${wk.join(', ')}.</span> ` : ''}${rs.length ? `<span class="bad">Resists: ${rs.join(', ')}.</span>` : ''}${!wk.length && !rs.length ? '<span class="dim">Weaknesses unknown.</span>' : ''}`; } else info.innerHTML = `<span class="gold">${t.name}</span><br>HP ${t.hp}/${t.s.hp}`; };
    const end = (t) => { sfx(t ? 'ok' : 'back'); S.sel = null; S.pick = null; S.foes.forEach((d) => d.classList.remove('sel')); S.rows.forEach((d) => d.classList.remove('sel')); if (t?.enemy) S.last = t; ui.pop(h); res(t); };
    const h = ui.push({ key(k, rep) { if (k === 'ok' || k === 'hop') { if (!rep) end(pool[i]); } else if (k === 'back') end(null); else if (['up', 'left'].includes(k)) { i = (i + pool.length - 1) % pool.length; sfx('move'); show(); } else if (['down', 'right'].includes(k)) { i = (i + 1) % pool.length; sfx('move'); show(); } } });
    S.pick = (t) => { const k = pool.indexOf(t); if (k < 0) return; if (all || k === i) end(pool[k]); else { i = k; sfx('move'); show(); } }; show();
  });
}
cv.addEventListener('pointerdown', (e) => { const S = scene; if (!S.on || !S.pick) return; const x = e.clientX / view.css, y = e.clientY / view.css; let b = null, bd = 46; for (const a of S.B.all()) { const d = Math.hypot(a.v.x - x, a.v.y - (a.enemy ? a.v.h / 2 : 26) - y); if (d < bd) { bd = d; b = a; } } if (b) S.pick(b); });

// ---------------------------------------------------------------- playback
async function playback(ev) {
  const S = scene; let use = null, back = null; const lunge = async () => { if (back) { const b = back; back = null; await b(); } };
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    switch (e.t) {
      case 'use': {
        await lunge(); use = e; const a = e.src, sk = e.sk, v = a.v; if (e.tick) { msg(sk.name); if (sk.pet) S.pipT = S.t; await effect(sk, a, e.targets); break; } if (e.skill !== 'attack' || e.item) msg(sk.name); const t = e.targets[0], melee = sk.kind === 'phys' && t && t !== a;
        if (a.enemy) { const far = melee && sk.target === 'enemy'; await tween(130, (k) => { v.dx = -6 * k; }); await tween(150, (k) => { v.dx = -6 + (far ? 34 : 18) * k; v.dy = far && t ? (t.v.y - v.y) * 0.18 * k : 0; }); back = () => tween(170, (k) => { v.dx *= 1 - k; v.dy *= 1 - k; }); }
        else if (melee) { v.pose = 'wind'; const tx = (sk.target === 'enemies' ? view.w * 0.42 : t.v.x + t.v.w / 2 + 26) - v.x, ty = sk.target === 'enemies' ? view.h * 0.5 - v.y + 20 : t.v.y - v.y + 2; await tween(240, (k) => { v.dx = tx * k; v.dy = ty * k; }); v.pose = 'attack'; back = async () => { v.pose = null; await tween(220, (k) => { v.dx = tx * (1 - k); v.dy = ty * (1 - k); }); v.dx = v.dy = 0; }; }
        else { v.pose = sk.kind === 'shot' ? 'wind' : 'cast'; if (sk.kind !== 'shot') burst(v.x, v.y - 30, FXC[sk.fx] || FXC.shine, 12, 30); await tween(200, (k) => { v.dx = -10 * k; }); if (sk.kind === 'shot') { await pause(140); v.pose = 'attack'; } else await pause(110); back = async () => { v.pose = null; await tween(120, (k) => { v.dx = -10 * (1 - k); }); }; }
        await effect(sk, a, e.targets); break;
      }
      case 'hit': {
        const a = e.dst, n = e.blocked ? 'Blocked' : e.amount; a.v.hit = 1; if (!a.enemy) a.v.pose = 'hurt'; if (e.crit || e.amount > a.s.hp * 0.3) S.shake = Math.max(S.shake, e.crit ? 5 : 3);
        sfx(e.blocked ? 'block' : e.crit ? 'crit' : 'hit'); num(a, n, `${e.crit ? 'crit' : ''} ${e.tick || e.shared ? 'small' : ''} ${e.eff > 1 ? 'weak' : e.eff < 1 ? 'resist' : ''}`, e.tick ? STATUS[e.tick].color : e.shared ? '#ffd76a' : '');
        if (a.enemy && e.element && e.eff !== 1) (g.weak[a.id] ??= {})[e.element] = 1; refresh();
        const group = ev[i + 1]?.t === 'hit' && ev[i + 1].dst !== a && use && use.targets.length > 1; await pause(ev[i + 1]?.shared ? 60 : group ? 90 : 300); setTimeout(() => { if (!a.enemy && a.v.pose === 'hurt') a.v.pose = null; }, 260 / opts.speed); break;
      }
      case 'heal': sfx('heal'); num(e.dst, e.amount, `heal ${use ? '' : 'small'}`); burst(e.dst.v.x, e.dst.v.y - 24, FXC.heal, 9, 22, -30); refresh(); await pause(use && use.targets.length > 1 ? 90 : 240); break;
      case 'mp': num(e.dst, `+${e.amount} MP`, 'mp small'); refresh(); await pause(200); break;
      case 'revive': sfx('level'); e.dst.v.a = 1; e.dst.v.pose = null; num(e.dst, 'Revived!', 'heal small'); burst(e.dst.v.x, e.dst.v.y - 24, FXC.heal, 26, 45, -20); refresh(); await pause(400); break;
      case 'status': if (e.on && (e.id === 'fury' || e.id === 'charge')) { num(e.dst, e.text || STATUS[e.id].name, 'small', STATUS[e.id].color, -18); } else if (e.on) { const s = STATUS[e.id]; num(e.dst, e.text || s.name, 'small', s.color, -18); if (i && ev[i - 1].t !== 'status') sfx(s.bad ? 'debuff' : 'buff'); await pause(ev[i + 1]?.t === 'status' ? 60 : 200); } refresh(); break;
      case 'text': num(e.dst, e.text, 'small', '#ffd76a', -30); await pause(320); break;
      case 'skip': num(e.dst, e.id === 'frozen' ? 'Frozen solid' : 'Stunned', 'small', STATUS[e.id || 'stun'].color); await pause(450); break;
      case 'ko': { const a = e.dst; sfx('ko'); if (a.enemy) { burst(a.v.x, a.v.y - a.v.h / 2, ['#ffffff', '#b8a0ff', '#5a4a78'], a.boss ? 70 : 24, a.boss ? 80 : 45); if (a.boss) S.shake = 8; await tween(a.boss ? 900 : 260, (k) => { a.v.a = 1 - k; }); } else { a.v.pose = 'ko'; await pause(300); } refresh(); break; }
      case 'flee': await say(e.ok ? 'Got away safely!' : 'Couldn’t escape!', 700); if (e.ok) await tween(300, (k) => { for (const h of S.B.heroes) h.v.dx = 90 * k; }); break;
    }
  }
  await lunge();
}
function num(a, text, cls = '', color = '', off = 0) { const now = performance.now(); a.v.ns = now - (a.v.nt || 0) < 420 ? (a.v.ns || 0) + 1 : 0; a.v.nt = now; off -= a.v.ns * 14; const d = el('div', `num ${cls}`, esc(text)); d.style.left = `${(a.v.x + a.v.dx + (Math.random() - 0.5) * 8) * view.css}px`; d.style.top = `${(a.v.y - (a.enemy ? a.v.h * 0.6 : 34) + off * 0.6) * view.css}px`; if (color) d.style.color = color; fx.append(d); setTimeout(() => d.remove(), 1000); }
function burst(x, y, cols, n = 14, sp = 40, vy = 0, g0 = 40) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.3 + Math.random()); scene.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + vy, g: g0, t: 0, life: 0.35 + Math.random() * 0.4, c: cols[i % cols.length], s: Math.random() < 0.4 ? 3 : 2 }); } }

async function effect(sk, a, targets) {
  const S = scene, f = sk.fx, C = FXC[f] || ['#ffffff', '#fff0b0', '#ffffff'], mid = (t) => [t.v.x, t.v.y - (t.enemy ? t.v.h / 2 : 24)]; sfx(FXS[f] || 'hit');
  if (f === 'arrow') { await Promise.all(targets.map((t, i) => { const [x1, y1] = mid(t), x0 = a.v.x - 20, y0 = a.v.y - 32, b = { k: 'arrow', x: x0, y: y0, c: sk.element === 'nature' ? '#8fd06a' : sk.element === 'light' ? '#fff08a' : '#e8e2d0' }; return pause(i * 60).then(() => { S.bolts.push(b); return tween(200, (k) => { b.x = x0 + (x1 - x0) * k; b.y = y0 + (y1 - y0) * k - Math.sin(k * 3.14) * (targets.length > 1 ? 40 : 8); }); }).then(() => { b.dead = true; burst(x1, y1, C, 6, 30); }); })); return; }
  if (['fire', 'ice', 'arcane', 'water'].includes(f) && targets.length) { await Promise.all(targets.map((t, i) => { const [x1, y1] = mid(t), dir = a.enemy ? 1 : -1, x0 = a.v.x + dir * 20, y0 = a.v.y - 34, b = { k: 'orb', c: C, x: x0, y: y0, r: sk.power > 2 ? 9 : 5 }; return pause(i * 50).then(() => { S.bolts.push(b); return tween(240, (k) => { b.x = x0 + (x1 - x0) * k; b.y = y0 + (y1 - y0) * k - Math.sin(k * 3.14) * 14; }); }).then(() => { b.dead = true; burst(x1, y1, C, sk.power > 2 ? 40 : 20, 55); }); })); return; }
  if (f === 'bolt') { S.flash = 0.7; for (const t of targets) { const [x, y] = mid(t); S.bolts.push({ k: 'zap', x, y: y + 10, t: 0, life: 0.24, seed: Math.random() * 99 }); burst(x, y, C, 16, 60); } await pause(210); return; }
  if (f === 'meteor') { const b = { k: 'orb', c: C, r: 20, x: view.w * 0.8, y: -30 }; S.bolts.push(b); await tween(480, (k) => { b.x = view.w * (0.8 - 0.5 * k); b.y = -30 + (view.h * 0.5 + 30) * k * k; }); b.dead = true; S.shake = 12; S.flash = 1; for (const t of targets) burst(...mid(t), C, 34, 90); await pause(200); return; }
  if (f === 'quake') { S.shake = 10; for (const t of targets) for (let i = 0; i < 3; i++) burst(t.v.x + (i - 1) * 16, t.v.y, C, 8, 40, -70, 220); await pause(300); return; }
  if (['slash', 'claw', 'cleave', 'bash'].includes(f)) { for (const t of targets) { const [x, y] = mid(t); S.bolts.push({ k: f === 'claw' ? 'claw' : f === 'bash' ? 'star' : 'slash', x, y, t: 0, life: 0.22, flip: a.enemy }); } await pause(70); return; }
  for (const t of targets) { const [x, y] = mid(t); burst(x, y, C, 16, f === 'mark' ? 24 : 36, -24, -20); } await pause(200);
}

// ---------------------------------------------------------------- drawing
function layout() {
  const S = scene, B = S.B, port = innerWidth < innerHeight * 0.95, size = `${innerWidth}x${innerHeight}`, LABEL = 36; // LABEL: page pixels under the front row for names and health bars
  if (S.size !== size) { S.size = size; fit(236, 99); }
  // zoom out until everyone, up to the tallest boss, stands between the turn order and the panel
  const barY = S.ui.bot.getBoundingClientRect().top, sky = port || innerHeight > 520 ? Math.max(48, S.ui.order.getBoundingClientRect().bottom) : 4;
  const tall = Math.max((B.heroes.length - 1) * (76 / B.heroes.length) + 62, ...B.enemies.map((a) => monster(a.t).height * (a.elite ? 1.4 : 1) + (B.enemies.length === 1 ? 24 : B.enemies.length === 2 ? 46 : port ? 66 : 52)));
  const zoom = Math.max(0.75, Math.floor((barY - sky - LABEL) * (devicePixelRatio || 1) / tall * 4) / 4); if (zoom < view.zoom) fit(236, zoom);
  const ground = Math.min((barY - LABEL) / view.css, view.h * 0.86), top = ground - Math.min(port ? 116 : 92, ground * 0.5); S.hor = Math.round(top - 8);
  for (const a of B.enemies) { const v = a.v, c = monster(a.t); v.w = c.width * (a.elite ? 1.4 : 1); v.h = c.height * (a.elite ? 1.4 : 1); const n = v.n, fx0 = n === 1 ? 0.27 : [0.17, 0.38, 0.13, 0.36][v.i] + (port ? 0.02 : 0); v.x = Math.round(Math.max(v.w / 2 + 2, view.w * fx0)); v.y = Math.round(n === 1 ? ground - (a.boss || a.elite ? 14 : 24) : n === 2 ? ground - 46 + v.i * 34 : (port ? [ground - 66, ground - 52, ground - 10, ground] : [ground - 52, ground - 42, ground - 6, ground])[v.i]); }
  for (const a of B.heroes) { const v = a.v, n = v.n; v.x = Math.round(view.w * (port ? 0.8 : 0.72) + (v.i - (n - 1) / 2) * (port ? 13 : 30)); v.y = Math.round(ground - (n === 1 ? 22 : (n - 1 - v.i) * (76 / n) + 4)); }
}
/** Weather and petals for whatever is lingering over the field. */
const AIR = { firestorm: ['#ffd25a', '#ff8a3c', 1, 70], blizzard: ['#ffffff', '#a8e0ff', 1, 46], thunderhead: ['#b8a0ff', '#8a90c0', 1, 120], garden: ['#ff9ac0', '#8df58f', 0, 16] };
function air(dt) { const S = scene; for (const h of S.B.heroes) for (const k of Object.keys(h.st)) { const w = AIR[k]; if (w && Math.random() < dt * 34) S.parts.push({ x: view.w * (w[2] ? Math.random() * 0.6 : 0.58 + Math.random() * 0.4), y: S.hor * (0.3 + Math.random() * 0.6), vx: k === 'blizzard' ? 26 : 6, vy: w[3], g: 0, t: 0, life: 1.1, c: w[Math.random() < 0.5 ? 0 : 1], s: 2 }); } }
/** Pip, sitting by Melissa, or mid-leap. */
function fox(x, y) { const S = scene, k = S.t - (S.pipT ?? -9), d = k < 0.5 ? Math.sin(k * 6.28) : 0, X = Math.round(x + 20 - d * view.w * 0.4), Y = Math.round(y + 6 - d * 18); S.pip ??= prop('pip'); ctx.drawImage(S.pip, X, Y - S.pip.height); }
export function updateBattle(dt) { const S = scene; dt *= opts.speed; S.t += dt; if (!S.win) air(dt); S.shake = Math.max(0, S.shake - dt * 22); S.flash = Math.max(0, S.flash - dt * 4); for (const a of S.B.all()) a.v.hit = Math.max(0, a.v.hit - dt * 5); for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } S.parts = S.parts.filter((p) => p.t < p.life); for (const b of S.bolts) if (b.life) { b.t += dt; if (b.t > b.life) b.dead = true; } S.bolts = S.bolts.filter((b) => !b.dead); }
const white = new Map(); const lit = (c) => { let w = white.get(c); if (!w) white.set(c, (w = tinted(c, '#ffffff', 0.85))); return w; };
export function drawBattle() {
  const S = scene; layout(); const k = `${view.w}x${view.h}:${S.hor}`; if (S.bgk !== k || !S.bg) { S.bg = backdrop(S.env, view.w, view.h, S.hor); S.bgk = k; }
  ctx.save(); if (S.shake > 0.3) ctx.translate(Math.round((Math.random() - 0.5) * S.shake), Math.round((Math.random() - 0.5) * S.shake)); ctx.drawImage(S.bg, 0, 0);
  for (const a of S.B.all().filter((q) => q.v.a > 0).sort((p, q) => p.v.y + p.v.dy - q.v.y - q.v.dy)) {
    const v = a.v, x = Math.round(v.x + v.dx), y = Math.round(v.y + v.dy); ctx.globalAlpha = 0.3 * v.a; ctx.fillStyle = '#100a1e'; ctx.beginPath(); ctx.ellipse(x, y, a.enemy ? v.w * 0.4 : 15, a.enemy ? 5 : 4, 0, 0, 7); ctx.fill(); ctx.globalAlpha = v.a; const br = Math.sin(S.t * 3 + v.ph);
    if (a.enemy) { const c = monster(a.t), fly = ['bee', 'hawk', 'bat', 'wisp', 'ghost', 'jelly', 'tome'].includes(a.t.art), lift = fly ? 8 + br * 3 : 0, h = v.h + (fly ? 0 : Math.round(br)); ctx.drawImage(v.hit > 0.55 ? lit(c) : c, Math.round(x - v.w / 2), Math.round(y - h - lift + 2), Math.round(v.w), h); if (a.st.slow || a.st.chill || a.st.frozen) frostTint(c, x, y, v, h, lift); }
    else { const down = a.hp <= 0, pose = down ? 'weak' : v.pose || (a.hp < a.s.hp * 0.25 ? 'weak' : Math.sin(S.t * 3.4 + v.ph) > 0 ? 'idle0' : 'idle1'), c = fighter(a.id, S.win && !down ? (Math.sin(S.t * 5 + v.ph) > -0.2 ? 'win' : 'idle0') : pose, a.member.gear), d = v.hit > 0.55 ? lit(c) : c; if (down) { ctx.save(); ctx.translate(x + 26, y - 6); ctx.rotate(Math.PI / 2); ctx.drawImage(d, -FIGHTER_ANCHOR[0] + 6, -FIGHTER_ANCHOR[1] + 46); ctx.restore(); } else { if (a.st.shield || a.st.guard || a.st.oath || a.st.fortress) ring(x, y, a.st.oath || a.st.fortress ? '#ffd76a' : '#a8d8ff', S.t); if (a.st.pip) fox(x, y); ctx.drawImage(d, x - FIGHTER_ANCHOR[0], y - FIGHTER_ANCHOR[1]); } }
    ctx.globalAlpha = 1; if (S.sel?.includes(a) && !a.enemy) arrow(x, y - 68 + Math.round(Math.sin(S.t * 8) * 2));
    if (a.enemy) { const d = S.foes[v.i]; d.style.left = `${v.x * view.css}px`; d.style.top = `${(v.y + 4) * view.css}px`; d.style.setProperty('--up', `${-(v.h + 16) * view.css}px`); }
  }
  for (const b of S.bolts) bolt(b); for (const p of S.parts) { ctx.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } ctx.globalAlpha = 1; ctx.restore();
  if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${S.flash * 0.6})`; ctx.fillRect(0, 0, view.w, view.h); }
}
const S0 = (i) => scene.B.enemies[i]?.st;
function frostTint(c, x, y, v, h, lift) { ctx.globalAlpha = (S0(v.i)?.frozen ? 0.6 : 0.25) * v.a; let w = white.get(`i${c.width}${v.i}`); if (!w) white.set(`i${c.width}${v.i}`, (w = tinted(c, '#7fc4ff', 1))); if (w.src !== c) { w = tinted(c, '#7fc4ff', 1); w.src = c; white.set(`i${c.width}${v.i}`, w); } ctx.drawImage(w, Math.round(x - v.w / 2), Math.round(y - h - lift + 2), Math.round(v.w), h); ctx.globalAlpha = v.a; }
function ring(x, y, c, t) { ctx.strokeStyle = c; ctx.globalAlpha = 0.45 + Math.sin(t * 5) * 0.2; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 26, 24, 34, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
function arrow(x, y) { for (let i = 0; i < 6; i++) { ctx.fillStyle = i ? '#ffd76a' : '#1b1226'; ctx.fillRect(x - 6 + i, y + i, 12 - i * 2, 1); } }
function bolt(b) {
  const R = Math.round;
  if (b.k === 'arrow') { ctx.fillStyle = b.c; ctx.fillRect(R(b.x), R(b.y), 14, 2); ctx.fillStyle = '#dfe6f0'; ctx.fillRect(R(b.x) - 4, R(b.y) - 1, 4, 4); ctx.fillStyle = '#d8574a'; ctx.fillRect(R(b.x) + 12, R(b.y) - 1, 3, 4); }
  if (b.k === 'orb') { for (let i = 2; i >= 0; i--) { ctx.fillStyle = b.c[2 - i]; const r = b.r * (0.45 + i * 0.3); ctx.beginPath(); ctx.arc(R(b.x), R(b.y), r, 0, 7); ctx.fill(); } if (Math.random() < 0.8) scene.parts.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, g: 0, t: 0, life: 0.3, c: b.c[1], s: 2 }); }
  if (b.k === 'zap') { let x = b.x + 14, y = -4; for (const [c, w] of [['#b8a0ff', 5], ['#ffffff', 2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); x = b.x + 14; ctx.moveTo(x, -4); for (let i = 1; i <= 7; i++) { y = (b.y * i) / 7; x = b.x + (hash(i, (b.t * 20) | 0, b.seed) - 0.5) * 26 * (1 - i / 7); ctx.lineTo(R(x), R(y)); } ctx.stroke(); } }
  if (b.k === 'slash') { const k = b.t / b.life; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * (1 - k) + 1; const s = b.flip ? -1 : 1; ctx.beginPath(); ctx.moveTo(b.x + 22 * s, b.y - 24); ctx.quadraticCurveTo(b.x + 14 * s, b.y + 6, b.x + (22 - 48 * Math.min(1, k * 1.8)) * s, b.y - 24 + 46 * Math.min(1, k * 1.8)); ctx.stroke(); }
  if (b.k === 'claw') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(b.x + i * 9 + 9, b.y - 18); ctx.lineTo(b.x + i * 9 - 9, b.y + 18 * Math.min(1, (b.t / b.life) * 2)); ctx.stroke(); } }
  if (b.k === 'star') { const r = 8 + (b.t / b.life) * 20; ctx.strokeStyle = '#fff08a'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * 0.785; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * r * 0.5, b.y + Math.sin(a) * r * 0.5); ctx.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); ctx.stroke(); } }
}

const ENV = { // sky top, sky bottom, far hills, near hills, ground, tree style
  heartland: ['#5fa8e0', '#cfeaf2', '#8fb8c0', '#5f9a58', '#6fae4e'], highlands: ['#6a9ad8', '#f0dcc0', '#a89aa8', '#7a7068', '#8f9a58'], fernwood: ['#2f6a78', '#9ad8b8', '#4f8a7a', '#2f6a4a', '#3f8a5a'], meadow: ['#78b8f0', '#fdeef0', '#b8d0b8', '#8fb868', '#8fc25a'], frost: ['#6a8ac0', '#e8f0fa', '#b8cce4', '#9ab4d4', '#e4edf6'],
  mirewood: ['#3f4a58', '#a8b890', '#5f6f60', '#3f4f3a', '#66794a'], saltcoast: ['#58b0e8', '#fdf0d0', '#5aa2d6', '#7ab8d8', '#e6d29a'], sea: ['#4a8ad0', '#d8f0f8', '#3f78b8', '#4f8ac8', '#4a90cc'],
  ashfields: ['#3a1c2c', '#e87a3c', '#6a3438', '#4a2c34', '#7d7078'], glasswood: ['#241c38', '#a85a6a', '#4a3a58', '#332a44', '#554c5c'], slaglands: ['#4a1a1c', '#ff9a3c', '#7a3228', '#4f2628', '#6e5a5c'], scorch: ['#2a0e18', '#ff6a2c', '#5a2024', '#3a161c', '#4f444e'],
};
function backdrop(env, w, h, hor) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); const D = env.dungeon, E = ENV[env.zone] || ENV.heartland, gcol = D ? D.floor : env.sand ? '#e6d29a' : E[4];
  const lerp = (a, b, t) => { const p = rgb(a), q = rgb(b); return p.map((v, i) => v + (q[i] - v) * t); };
  for (let X = 0; X < w; X++) {
    const far = hor - 26 - fbm(X / 60, 2, 5) * (env.zone === 'saltcoast' || env.zone === 'sea' ? 0 : 60) + 26 * 0.5, near = hor - 4 - fbm(X / 34, 7, 8) * 26 + 8;
    for (let Y = 0; Y < h; Y++) {
      let q; const d = ((X + Y) & 1) * 0.5;
      if (D) { if (Y < hor) { const row = (Y + 400) >> 3, a = (X + (row & 1 ? 8 : 0)) % 16, fade2 = Math.max(0, 1 - Y / hor) * 0.55; q = rgb(tone(D.wall, Math.round(((Y + 400) % 8 === 7 || a === 15 ? -0.45 : hash((X + (row & 1 ? 8 : 0)) >> 4, row, 2) > 0.7 ? 0.08 : -0.05) * 20) / 20 || 0.001)).map((v) => v * (1 - fade2)); } }
      else if (Y < hor) { if (Y > near) q = rgb(tone(E[3], (hash(X >> 1, Y >> 1, 3) > 0.8 ? 0.08 : 0.001))); else if (Y > far) q = rgb(tone(E[2], Y - far < 3 ? 0.2 : 0.001)); else { const b = Math.floor((Y / hor) * 9 + d) / 9; q = lerp(E[0], E[1], Math.min(1, b)); const cl = fbm(X / 38, Y / 9, 12); if (cl > 0.66 && Y < hor * 0.7) q = q.map((v) => v + (255 - v) * 0.6); } }
      if (!q) { const p = (Y - hor) / (h - hor), sy = Y / (0.6 + p), n = noise(X / (6 + p * 14), sy / 3, 9), r = hash(X >> 1, Y >> 1, 4); let k = p * -0.12; if (D) { const persp = (X - w / 2) / (0.5 + p * 1.2); if (Math.abs(persp % 26) < 0.8 || Math.abs((Math.sqrt(p) * 9) % 1) < 0.05) k -= 0.2; } else if (n > 0.66) k += 0.1; else if (n < 0.3) k -= 0.1; if (r > 0.97) k += 0.14; if (Y - hor < 3) k -= 0.12; q = rgb(tone(gcol, Math.round(k * 40) / 40 || 0.001)); }
      const i = (Y * w + X) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  if (!D && env.zone !== 'sea') { const n = env.forest || ['fernwood', 'mirewood', 'glasswood'].includes(env.zone) ? w / 13 : env.zone === 'saltcoast' || env.sand ? 0 : w / 46; for (let i = 0; i < n; i++) { const s = object(i % 3 ? O.TREE : O.DENSE, env.zone, i % 2); x.drawImage(s.cv, Math.round(hash(i, 1, 6) * w - 14), hor - s.cv.height + 5 + Math.round(hash(i, 2, 6) * 7)); } }
  if (D) for (let i = 0; i < w / 90; i++) { const X = 40 + i * 90, gr = x.createRadialGradient(X, hor * 0.55, 2, X, hor * 0.55, 46); gr.addColorStop(0, 'rgba(255,190,100,.5)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = gr; x.fillRect(X - 50, 0, 100, hor); x.fillStyle = '#5a3a22'; x.fillRect(X - 1, hor * 0.55, 3, 11); x.fillStyle = '#ffd97a'; x.fillRect(X - 2, hor * 0.55 - 6, 5, 7); x.fillStyle = '#fff6d0'; x.fillRect(X - 1, hor * 0.55 - 4, 3, 4); }
  return c;
}

// ---------------------------------------------------------------- spoils
async function victory(B, enemies) {
  const S = scene; S.win = true; for (const m of g.party) if (m.hp <= 0) m.hp = 1; breather(g.party); S.B.heroes.forEach((h) => { h.mp = h.member.mp; }); refresh(); stopMusic(); sfx('win'); const r = B.rewards(), found = {};
  g.gold += r.gold; for (const e of enemies) { g.kills[e.id] = (g.kills[e.id] || 0) + 1; const [it, ch] = e.t.drop || []; if (it && Math.random() < ch) found[it] = (found[it] || 0) + 1; for (const id of Object.keys(g.quests)) { const o = QUESTS[id].obj; if (g.quests[id] === 'active' && o.drop === e.id && (g.items[o.item] || 0) + (found[o.item] || 0) < o.n && Math.random() < 0.7) found[o.item] = (found[o.item] || 0) + 1; } }
  for (const [k, n] of Object.entries(found)) giveItem(k, n);
  const ups = partyXp(r.xp), box = el('div', 'win spoils', `<h2>Victory!</h2><p>${r.xp} XP &nbsp; <span class="gold">${r.gold} gold</span></p><p class="dim">Everyone catches their breath: +5% MP</p>${Object.entries(found).map(([k, n]) => `<p>Found ${ITEMS[k].name}${n > 1 ? ` ×${n}` : ''}</p>`).join('')}${g.party.map((m) => `<div class="row"><b>${HEROES[m.id].name}</b><span>Lv${m.lvl}</span>${bar(m.xp, xpNeed(m.lvl), 'xp')}</div>`).join('')}${ups.map(({ m, ups: u }) => `<p class="good">${HEROES[m.id].name} is now level ${m.lvl}! +${u.length} talent point${u.length > 1 ? 's' : ''}.</p>`).join('')}`);
  if (ups.length) setTimeout(() => sfx('level'), 1500);
  await pause(350); root.append(box); await new Promise((res) => { const t = performance.now(), go = () => { if (performance.now() - t < 350) return; ui.pop(h); removeEventListener('pointerdown', go); res(); }, h = ui.push({ key(a, rep) { if (!rep && ['ok', 'back', 'hop'].includes(a)) go(); } }); addEventListener('pointerdown', go); }); box.remove(); S.win = false;
  for (const id of Object.keys(g.quests)) { const o = QUESTS[id].obj; if (g.quests[id] === 'active' && ((o.type === 'kill' && enemies.some((e) => e.id === o.enemy)) || (o.drop && found[o.item]))) { const [a, b] = questProgress(id, g); toast(`${QUESTS[id].name}: <b class="gold">${a}/${b}</b>${a >= b ? ' Done!' : ''}`); } }
}
