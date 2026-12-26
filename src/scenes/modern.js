/**
 * The Modern battle panel. Everything is on one screen: skills in an Offense and a Support column, commands below,
 * and a strip that explains whatever is picked. First tap picks, second tap (or the gold button, or the target) does it.
 */
import { g } from '../core/state.js';
import { skillsOf } from '../core/party.js';
import { SKILLS, STATUS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { ui, el, bar, esc, toast } from '../ui/ui.js';
import { sfx } from '../core/audio.js';
import { icon, itemIcon, skillLook, byPower } from '../art/icons.js';
import { itemOrder } from './shop.js';

const faces = new Map();
/** One party member's card. face: their portrait canvas. */
export function heroCard(a, active, face) {
  let u = faces.get(a.id); if (!u) faces.set(a.id, (u = face.toDataURL()));
  return el('div', `hero ${active ? 'act' : ''} ${a.hp <= 0 ? 'ko' : ''}`, `<img class="ic pt" alt="" src="${u}"><div class="hb"><div class="nm">${a.name}</div>${bar(a.hp, a.s.hp, `hp ${a.hp < a.s.hp * 0.3 ? 'low' : ''}`)}<div class="nu"><b>${Math.max(0, a.hp)}</b><i>/${a.s.hp}</i></div>${bar(a.mp, a.s.mp, 'mp')}<div class="nu mpn"><b>${Math.round(a.mp)}</b><i>/${a.s.mp}</i></div></div><div class="st">${statusIcons(a, 18)}</div>`);
}
export const statusIcons = (a, px) => Object.entries(a.st).map(([k, s]) => `<span title="${STATUS[k].name}">${icon(k, px, STATUS[k].name)}${s.stacks ? `<sub class="n">${s.stacks}</sub>` : s.turns > 1 && s.turns < 20 ? `<sub>${s.turns}</sub>` : ''}</span>`).join('');

export function modernTurn(S, a) {
  const B = S.B, P = S.ui.cmd; let view = 'skills', cur = null, target = null, aiming = false, btns = [];
  const bosses = B.enemies.some((e) => e.boss || e.elite);
  const pool = (o) => { const t = o.sk?.target; return !t || t === 'self' ? [a] : t === 'random' || t.startsWith('enem') ? B.alive(B.enemies) : t === 'ko' ? B.heroes.filter((h) => h.hp <= 0) : B.alive(B.heroes).filter((h) => !o.sk.notSelf || h !== a); };
  const wide = (o) => ['enemies', 'allies', 'random'].includes(o.sk?.target);
  return new Promise((res) => {
    const cmd = {
      attack: { key: 'attack', label: 'Attack', go: 'Attack', sk: B.skill(a, 'attack'), icon: skillLook('attack', a.id).icon, ok: true, act: (t) => ({ skill: 'attack', target: t }) },
      items: { key: 'items', label: 'Items', icon: 'bag', ok: true, open: 1 },
      defend: { key: 'defend', label: 'Defend', go: 'Defend', sk: SKILLS.defend, icon: 'guard', ok: true, act: () => ({ skill: 'defend' }) },
      auto: { key: 'auto', label: 'Auto', go: 'Start', icon: 'auto', ok: true, desc: 'Let the party fight on its own. You can take back control any time.', act: () => ({ auto: true }) },
      run: { key: 'run', label: 'Run', go: 'Run', icon: 'run', ok: !bosses, why: 'No running from this one!', desc: 'Try to escape. Works better if you’re faster than they are.', act: () => ({ flee: true }) },
    };
    const skillOpt = (id) => { const sk = SKILLS[id], l = skillLook(id, a.id), ok = B.usable(a, id), c = B.cost(a, id); return { key: id, label: sk.name, sk, look: l, icon: l.icon, price: c.n ? `${c.n} ${c.hp ? 'HP' : 'MP'}` : 'Free', ok, why: !B.canPay(a, id) ? (c.hp ? 'Not enough HP' : `Needs ${Math.ceil(c.n - a.mp)} more MP`) : sk.notSelf ? 'Nobody else is standing' : 'Nobody has fallen', go: l.offense ? 'Cast' : 'Use', act: (t) => ({ skill: id, target: t }) }; };
    const itemOpt = (id) => { const it = ITEMS[id], sk = it.skill ? SKILLS[it.skill] : { name: it.name, target: it.revive ? 'ko' : 'ally', desc: it.desc }, down = B.heroes.some((h) => h.hp <= 0); return { key: `i:${id}`, label: it.name, item: id, sk, n: g.items[id], ok: !it.revive || down, why: 'Nobody has fallen', go: 'Use', look: { color: it.skill ? '#ff8a3c' : it.mp ? '#7cc8ff' : '#7ee787', fx: [], all: !!it.skill, offense: !!it.skill }, act: (t) => ({ item: id, target: t }) }; };

    const button = (o, cls) => {
      const b = el('button', `opt ${cls} ${o.ok ? '' : 'off'}`); b.type = 'button'; b.tabIndex = -1; o.el = b; if (o.look) b.style.setProperty('--c', o.look.color);
      b.innerHTML = cls === 'cmd1' ? `${icon(o.icon, 27)}<span>${o.label}</span>` : `${o.item ? itemIcon(o.item, 27) : icon(o.icon, 27)}<span class="tx"><span>${o.label}</span><small>${o.item ? `×${o.n}` : o.price}${o.look.all ? ' <i class="all">ALL</i>' : ''}${o.look.fx.map((f) => icon(f, 16)).join('')}<i class="wk">WEAK</i></small></span>`;
      b.addEventListener('click', () => { if (o === cur && !o.open) return fire(); pick(o); }); btns.push(o); return b;
    };
    const build = () => {
      P.innerHTML = ''; btns = []; const info = el('div', 'info'), tab = el('div', 'table'), row = el('div', 'cmds'); P.append(info, tab, row); P.info = info;
      const opts = view === 'items' ? Object.keys(g.items).filter((k) => !ITEMS[k].key && !ITEMS[k].tent).sort(itemOrder).map(itemOpt) : skillsOf(a.member).slice().sort(byPower).map(skillOpt);
      const sets = view === 'items' ? [['Healing', opts.filter((o) => ITEMS[o.item].heal)], ['Other', opts.filter((o) => !ITEMS[o.item].heal)]] : [['Offense', opts.filter((o) => o.look.offense)], ['Support', opts.filter((o) => !o.look.offense)]], full = sets.filter(([, l]) => l.length);
      const flat = innerWidth <= 640 && view === 'skills' && full.length === 2 && Math.max(...full.map(([, l]) => l.length)) > 3;
      if (flat) { // too narrow for lanes of different sizes: one grid, offense first
        tab.style.gridTemplateColumns = 'minmax(0, 1fr)'; const c = el('div', 'col offense', `<div class="ch">Offense <span class="sup">+ Support</span></div>`), grid = el('div', 'tiles'); grid.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        for (const [, l] of full) for (const o of l) grid.append(button(o, 'tile')); c.append(grid); tab.append(c); full.length = 0; tab.dataset.flat = 1;
      }
      // a long column next to a short one gets two lanes, so everything fits with less scrolling
      const lanes = full.map(([, l], i) => { const other = full[1 - i]?.[1].length ?? 0; return !other ? 2 : l.length > 3 && other <= 2 ? 2 : 1; });
      tab.style.gridTemplateColumns = lanes.map((n) => `minmax(0, ${n}fr)`).join(' ');
      full.forEach(([name, l], i) => { const c = el('div', `col ${name.toLowerCase()}`, `<div class="ch">${name}</div>`), grid = el('div', 'tiles'); grid.style.gridTemplateColumns = `repeat(${lanes[i]}, minmax(0, 1fr))`; for (const o of l) grid.append(button(o, 'tile')); c.append(grid); tab.append(c); });
      if (!full.length && !flat) tab.append(el('div', 'dim', view === 'items' ? 'Your bag has nothing for battle.' : 'No skills yet.'));
      for (const o of [cmd.attack, { ...cmd.items, label: view === 'items' ? 'Skills' : 'Items', icon: view === 'items' ? skillLook(skillsOf(a.member).slice().sort(byPower)[0], a.id).icon : 'bag' }, cmd.defend, cmd.auto, cmd.run]) row.append(button(o, 'cmd1'));
    };
    const pick = (o, quiet) => {
      if (o.open) { view = view === 'items' ? 'skills' : 'items'; sfx('ok'); build(); return pick(view === 'items' && btns[0].item ? btns[0] : btns.find((x) => x.key === (view === 'items' ? 'items' : 'attack')), true); }
      cur = o; aiming = false; const l = pool(o); if (!l.includes(target)) target = l[0]?.enemy ? (l.includes(S.last) ? S.last : l[0]) : l.slice().sort((x, y) => x.hp / x.s.hp - y.hp / y.s.hp)[0];
      if ((o.item && ITEMS[o.item].mp) || o.sk?.special === 'pep') target = l.slice().sort((x, y) => x.mp / x.s.mp - y.mp / y.s.mp)[0]; if (!quiet) sfx('move'); o.el.scrollIntoView({ block: 'nearest' }); show();
    };
    const show = () => {
      const l = pool(cur), all = wide(cur); for (const o of btns) { o.el.classList.toggle('on', o === cur); const foe = o.look?.offense && o.sk.element && B.alive(B.enemies).some((e) => (o.look.all || e === (target?.enemy ? target : S.last || e)) && e.t.weak.includes(o.sk.element) && g.weak[e.id]?.[o.sk.element]); o.el.classList.toggle('weak', !!foe); }
      S.sel = !cur.sk || !cur.ok ? [] : all ? l : [target]; S.foes.forEach((d, k) => d.classList.toggle('sel', S.sel.includes(B.enemies[k]))); S.rows.forEach((d, k) => d.classList.toggle('sel', S.sel.includes(B.heroes[k]) && cur.sk.target !== 'self'));
      const go = el('button', `gobtn ${cur.ok ? '' : 'off'}`, cur.go || 'Open'); go.type = 'button'; go.onclick = () => (cur.open ? pick(cur) : fire());
      P.info.innerHTML = `<div class="fd"><b style="color:${cur.look?.color || 'var(--gold)'}">${cur.label}</b> ${cur.item ? ITEMS[cur.item].desc : cur.desc || cur.sk?.desc || ''}<div class="tg">${cur.ok ? aim(l, all) : `<span class="bad">${cur.why}</span>`}</div></div>`; P.info.append(go); P.classList.toggle('aiming', aiming);
    };
    const aim = (l, all) => {
      const sk = cur.sk; if (!sk || sk.target === 'self') return ''; const who = all ? (sk.target === 'enemies' ? 'All foes' : sk.target === 'random' ? `${sk.hits} random hits` : 'Whole party') : esc(target.label), hint = aiming && l.length > 1 ? ' <span class="good">◄ ► to change</span>' : '';
      if (sk.power && sk.kind !== 'heal') { const est = l.filter((t) => all || t === target).map((t) => { const e = B.estimate(a, t, sk); return { d: Math.round(e.dmg), eff: known(t, sk.element) }; }), lo = Math.min(...est.map((e) => e.d)), hi = Math.max(...est.map((e) => e.d)); const t = est[0]; return `▸ ${who}: ~<b>${lo === hi ? lo : `${lo}–${hi}`}</b> damage${sk.target === 'random' ? ' each' : sk.bounce ? ', then leaps' : ''}${!all && t.eff > 1 ? ' <span class="good">weak!</span>' : !all && t.eff < 1 ? ' <span class="bad">resists</span>' : ''}${hint}`; }
      if (sk.kind === 'heal' && sk.power) return `▸ ${who}: heals about <b>${Math.round((a.s.mag + a.s.matk) * sk.power * (1 + a.m.heal))}</b>${hint}`;
      return `▸ ${who}${target && !target.enemy && !all ? ` <span class="dim">HP ${target.hp}/${target.s.hp} · MP ${Math.round(target.mp)}/${target.s.mp}</span>` : ''}${hint}`;
    };
    const known = (t, e) => (e && g.weak[t.id]?.[e] ? B.elem(t, e) : 1);
    const fire = () => { if (!cur.ok) { sfx('no'); toast(cur.why); return; } sfx('ok'); if (target?.enemy) S.last = target; ui.pop(h); S.pick = null; S.sel = null; S.foes.forEach((d) => d.classList.remove('sel')); S.rows.forEach((d) => d.classList.remove('sel')); P.classList.remove('live', 'aiming'); res(cur.act(target)); };
    const nav = (d) => { // move to the nearest button that way
      const c = cur.el.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2; let b = null, bs = 1e9;
      for (const o of btns) { if (o === cur) continue; const r = o.el.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, f = { left: -dx, right: dx, up: -dy, down: dy }[d], s = Math.abs(d === 'left' || d === 'right' ? dy : dx); if (f > 6 && f + s * 2.5 < bs) { bs = f + s * 2.5; b = o; } }
      if (b) { cur = b; if (b.open) { sfx('move'); target = null; show(); } else pick(b); }
    };
    const h = ui.push({ key(k, rep) {
      if (k === 'auto') { cur = btns.find((o) => o.key === 'auto'); return fire(); }
      if (aiming && k !== 'ok' && k !== 'hop') { const l = pool(cur), i = l.indexOf(target); if (k === 'back') aiming = false; else if (['left', 'up'].includes(k)) target = l[(i + l.length - 1) % l.length]; else if (['right', 'down'].includes(k)) target = l[(i + 1) % l.length]; sfx('move'); return show(); }
      if (k === 'ok' || k === 'hop') { if (rep) return; if (cur.open) return pick(cur); if (!aiming && cur.ok && cur.sk && !wide(cur) && pool(cur).length > 1) { aiming = true; sfx('move'); return show(); } return fire(); }
      if (k === 'back') { if (rep) return; if (view === 'items') return pick(cmd.items); return pick(btns.find((o) => o.key === 'attack')); }
      if (['left', 'right', 'up', 'down'].includes(k)) nav(k);
    } });
    S.pick = (t) => { if (!cur.sk || !cur.ok) return; const l = pool(cur); if (!l.includes(t)) return; if (t === target || wide(cur)) return fire(); target = t; sfx('move'); show(); };
    P.classList.add('live'); build(); pick(btns.find((o) => o.key === 'attack'), true);
  });
}
