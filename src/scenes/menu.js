/** The pause menu: party, talents, gear, items, quests, settings. */
import { g, save, opts, saveOpts, takeItem } from '../core/state.js';
import { statsOf, skillsOf, knownSkills, toggleSkill, heal, respec, spent, train, canTrain, worth, followBuild, offRoute } from '../core/party.js';
import { BUILDS } from '../data/webs.js';
import { webView } from './web.js';
import { HEROES, xpNeed, STAT_NAMES, TRAIN, TRAIN_MAX, LOADOUT } from '../data/heroes.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS, GEAR } from '../data/items.js';
import { QUESTS, questText, tracker } from '../data/quests.js';
import { el, root, list, img, bar, esc, toast, ask, ui, chips, skin } from '../ui/ui.js';
import { audio, sfx, setVolumes } from '../core/audio.js';
import { portrait, fighter, LOOKS } from '../art/people.js';
import { icon, gearIcon, itemIcon, skillLook, byPower } from '../art/icons.js';
import { equip, modText, delta, itemOrder } from './shop.js';
import { openMap } from './map.js';
import { input } from '../core/input.js';

const nm = (m) => HEROES[m.id].name, pic = (m, s = 1.6) => img(portrait(m.id, LOOKS[m.id]), s);
let last = 0;
export async function openMenu() {
  const box = el('div', 'full'), side = el('div', 'side'), main = el('div', 'win main'), purse = el('div', 'win purse'); side.append(purse); box.append(side, main); root.append(box); sfx('ok'); let out = null;
  const tabs = [['Party', party, 'party'], ['Talents', talents, 'star'], ['Gear', gear, 'sword'], ['Items', items, 'bag'], ['Quests', quests, 'page'], ['Map', () => openMap(), 'map'], ['Settings', settings, 'auto']];
  for (;;) {
    const t = Math.floor(g.time / 60); purse.innerHTML = `<span class="gold">${g.gold}</span> gold<br><span class="dim">${Math.floor(t / 60)}h ${t % 60}m played</span>`;
    const tp = g.party.reduce((a, m) => a + m.tp, 0);
    const i = await list(tabs.map(([n, , ic], k) => ({ html: `${icon(ic, 26)}<span>${n}</span>${n === 'Talents' && tp ? `<em>+${tp}</em>` : ''}`, value: k })), { parent: side, start: last, cls: 'closable nav', onMove: (it) => { main.innerHTML = ''; preview(it.value, main); } });
    if (i === null) break; last = i; main.innerHTML = ''; out = await tabs[i][1](main); if (out === 'title') break;
  }
  box.remove(); save(); return out;
}
function preview(k, main) { if (k === 4) return questView(main); if (k === 3) { main.innerHTML = `<h2>Items</h2>`; const s = el('div', 'scroll', Object.entries(g.items).sort(([a], [b]) => itemOrder(a, b)).map(([i, n]) => `<div>${itemIcon(i, 22)} ${ITEMS[i].name} <span class="dim">×${n}</span></div>`).join('') || '<span class="dim">Your bag is empty.</span>'); main.append(s); return; } if (k === 6) { main.innerHTML = help(); return; } partyView(main); }
function partyView(main) { main.innerHTML = '<h2>Party</h2>'; const sc = el('div', 'scroll'); for (const m of g.party) { const s = statsOf(m, g.party), c = el('div', 'card'); c.append(pic(m)); c.append(el('div', '', `<h3>${nm(m)} <span class="dim">Lv${m.lvl}</span></h3><div class="dim">${HEROES[m.id].role}</div><div class="stats"><span>HP ${m.hp}/${s.hp}</span><span>MP ${m.mp}/${s.mp}</span></div>${bar(m.hp, s.hp, 'hp')}${bar(m.mp, s.mp, 'mp')}${bar(m.xp, xpNeed(m.lvl), 'xp')}<div class="dim">Next level in ${xpNeed(m.lvl) - m.xp} XP${m.tp ? ` · <span class="good">${m.tp} talent point${m.tp > 1 ? 's' : ''} to spend</span>` : ''}</div>`)); sc.append(c); } main.append(sc); }
/** The campaigns, and everything you've decided in the second one. */
function campaigns() {
  const one = g.quests.q_king === 'done', s = g.tale, two = s?.arrived, act = { arrive: 'Act One', act1: 'Act One', clue: 'Act Two', forge: 'Act Two', egg: 'Act Three', climb: 'Act Three', done: 'Finished' }[s?.beat];
  return `<div class="card" style="display:block"><h3>Campaigns</h3><div>1. The Drowned King <span class="${one ? 'good' : 'dim'}">${one ? 'Finished' : 'In progress'}</span></div><div>2. The Long Burn <span class="${two && s.beat === 'done' ? 'good' : 'dim'}">${two ? act : one ? 'Talk to Sable in Crossways' : 'Unlocks when you finish the first one'}</span></div></div>${two && s.log.length ? `<div class="card" style="display:block"><h3>What you’ve done</h3>${s.log.slice().reverse().map((l) => `<div class="dim" style="margin-top:4px">${esc(l)}</div>`).join('')}</div>` : ''}`;
}
function questView(main) { main.innerHTML = '<h2>Quests</h2>'; const t = tracker(g), done = Object.keys(g.quests).filter((q) => g.quests[q] === 'done'); main.append(el('div', 'scroll', `${t.map((q) => `<div class="card" style="display:block"><h3 style="color:${q.main ? '' : '#a9d0ff'}">${q.name}</h3><div class="${q.ready ? 'good' : ''}">${q.text}</div>${q.id ? `<div class="dim">${esc([].concat(questText(q.id, g).active)[0])}</div>` : ''}</div>`).join('')}${campaigns()}${done.length ? `<p class="dim">Finished: ${done.map((q) => QUESTS[q].name).join(', ')}</p>` : ''}`)); }

const heroChips = (on, pick, extra = () => '') => chips(g.party.map((m) => `${nm(m)}${extra(m)}`), on, pick);
let hero = 0; // which sibling the menus are looking at; shared between tabs
const cur = () => g.party[(hero = Math.min(hero, g.party.length - 1))];
const turn = (d) => { hero = (hero + d + g.party.length) % g.party.length; };

async function party(main) {
  for (;;) {
    const m = cur(), s = statsOf(m, g.party), ref = {}; main.innerHTML = ''; if (g.party.length > 1) main.append(heroChips(hero, (i) => { hero = i; ref.done('turn'); }));
    const c = el('div', 'card keep'); c.append(img(fighter(m.id, 'idle0', m.gear), 1.5)); c.append(el('div', '', `<h3>${nm(m)}</h3><div class="gold">${HEROES[m.id].title}</div><div class="dim">Level ${m.lvl} · ${HEROES[m.id].role}</div><div class="stats">${sheet(s).map(([n, v]) => `<span><i>${n}</i>${v}</span>`).join('')}<span><i>Crit</i>${Math.round(s.crit * 100)}%</span></div>`)); main.append(c);
    main.append(el('div', 'dim', `${m.plan ? `<span class="gold">${m.plan}</span> · ` : ''}In battle: ${m.load.length} of ${LOADOUT} skills. Change them under Talents.`));
    const foot = el('div', 'foot'), ids = split(skillsOf(m)), p = list(ids.map((k) => ({ value: k, idle: true, desc: `<b class="gold">${SKILLS[k].name}</b> ${SKILLS[k].desc}`, ...skillRow(k, m.id) })), { parent: main, cls: 'closable rows', foot, ref, onKey: heroKeys }); main.append(foot);
    if ((await p) !== 'turn') return;
  }
}
const split = (ids) => { const o = ids.filter((k) => skillLook(k).offense).sort(byPower), u = ids.filter((k) => !skillLook(k).offense).sort(byPower); return [...o, ...u]; };
const skillRow = (k, id) => { const l = skillLook(k, id); return { html: `${icon(l.icon)}<span style="color:${l.color}">${SKILLS[k].name} ${l.all ? '<small class="all">ALL</small>' : ''} ${l.fx.map((f) => icon(f, 18)).join('')}</span><em>${SKILLS[k].mp || 0} MP</em>` }; };
function heroKeys(a, it, done) { if ((a === 'left' || a === 'right') && g.party.length > 1) { turn(a === 'left' ? -1 : 1); done('turn'); return true; } return false; }
const sheet = (s) => [['Attack', s.str + s.atk], ['Magic', s.mag + s.matk], ['DEF', s.def], ['RES', s.res], ['SPD', s.spd], ['LCK', s.lck], ['HP', s.hp], ['MP', s.mp]];

const GROWS = { hp: 'Take more hits.', mp: 'Cast more often.', str: 'Weapon damage.', mag: 'Spell damage and healing.', def: 'Less damage from weapons and claws.', res: 'Less damage from magic.', spd: 'Act more often.', lck: 'More critical hits.' };
const PAGES = ['Web', 'Skills', 'Builds', 'Stats'];
let page = 0;
async function talents(main) {
  let at = 0, armed;
  for (;;) {
    const m = cur(), ref = {}, foot = el('div', 'foot'); main.innerHTML = '';
    if (g.party.length > 1) main.append(heroChips(hero, (i) => { hero = i; at = 0; armed = undefined; ref.done('turn'); }, (q) => (q.tp ? ` <i class="good">+${q.tp}</i>` : '')));
    const flip = (i) => { page = i; at = 0; armed = undefined; ref.done('turn'); }, head = el('div', 'thead'), pts = el('span'), tools = () => { pts.className = m.tp ? 'good' : 'dim'; pts.innerHTML = `${m.tp} pt${m.tp === 1 ? '' : 's'}`; rb.hidden = !spent(m); };
    const rb = el('button', 'chip', 'Reset'); rb.type = 'button'; rb.onclick = async () => { if ((await ask('', `Take back all ${spent(m)} points ${nm(m)} has spent? It’s free.`, ['Reset', 'Keep them'])) === 'Reset') { respec(m); sfx('magic'); settle(m); ref.done('turn'); } };
    head.append(chips(PAGES, page, flip), pts, rb); main.append(head); tools();
    if (innerHeight <= 520 && main.firstChild !== head) head.prepend(main.firstChild); // short screens: everything on one line
    const keys = (a) => { if (a === 'hop') { flip((page + 1) % PAGES.length); return true; } if (a === 'auto' && g.party.length > 1) { turn(1); at = 0; ref.done('turn'); return true; } return false; };
    if (!page) { const v = await webView(main, m, { foot, ref, onKey: keys, changed: tools }); if (v === null) return; continue; }
    const v = await [null, loadout, builds, stats][page](main, m, { foot, ref, armed, start: at, onMove: (i, k) => { at = k; }, onKey: keys });
    if (v === null) return; if (v === 'turn') continue; armed = v;
    if (page === 1) { if (toggleSkill(m, v)) sfx('equip'); }
    else if (page === 3) { train(m, v); sfx('level'); }
    else await follow(m, v);
  }
}
/** Losing talents can lower max HP and MP. */
const settle = (m) => { const s = statsOf(m, g.party); m.hp = Math.min(m.hp, s.hp); m.mp = Math.min(m.mp, s.mp); };

/** The six skills to bring into battle. */
function loadout(main, m, o) {
  const known = split(knownSkills(m)), full = m.load.length >= LOADOUT;
  main.append(el('div', 'slots', Array.from({ length: LOADOUT }, (_, i) => { const k = m.load[i]; return `<div class="${k ? 'in' : ''}">${k ? icon(skillLook(k, m.id).icon, 30, SKILLS[k].name) : ''}</div>`; }).join('')));
  main.append(el('div', 'dim', `${m.load.length} of ${LOADOUT} slots in use. Learn more skills in the web.`));
  const p = list(known.map((k) => { const on = m.load.includes(k), last = on && m.load.length < 2, r = skillRow(k, m.id); return { value: k, cls: on ? 'worn' : '', disabled: last || (!on && full), act: on ? 'Take out' : 'Bring', why: last ? 'Bring at least one skill' : 'All six slots are full. Take one out first.', desc: `<b class="gold">${SKILLS[k].name}</b> ${SKILLS[k].desc}`, html: r.html.replace('<em>', `<em>${on ? '<b class="gold">✓</b> ' : ''}`) }; }), { parent: main, cls: 'closable rows', ...o });
  main.append(o.foot); return p;
}
/** Ready-made builds to follow, for anyone who'd rather not plan a web. */
function builds(main, m, o) {
  main.append(el('div', 'dim', 'Pick a style. Its route is outlined in the web, so you can wander off it any time.'));
  const p = list(BUILDS[m.id].map((b) => { const n = b.route.filter((x) => m.nodes.includes(x)).length, on = m.plan === b.name, done = n === b.route.length; return { value: b.name, cls: on ? 'worn' : '', disabled: on && (done || !m.tp), act: on ? `Spend ${m.tp}` : 'Follow', why: done ? 'You have all of it. The rest is up to you.' : 'No talent points left. Level up for more.', desc: `<b class="gold">${b.name}</b> ${b.desc}<br><span class="dim">Skills: ${b.load.map((k) => SKILLS[k].name).join(', ')}</span>`, html: `<span>${b.name}<small>${b.load.map((k) => icon(skillLook(k, m.id).icon, 22, SKILLS[k].name)).join(' ')}</small></span><em>${on ? '<b class="gold">✓</b> ' : ''}${n}/${b.route.length}</em>` }; }), { parent: main, cls: 'closable rows', ...o });
  main.append(o.foot); return p;
}
async function follow(m, name) {
  if (offRoute(m, name)) {
    const v = await ask('', `${nm(m)} already has points in other talents. Start over and put them all into ${name}? Points spent on stats stay put.`, ['Start over', 'Keep them and add to it', 'Never mind']);
    if (v === 'Start over') { const t = m.train; respec(m); m.train = t || {}; m.tp -= Object.values(m.train).reduce((a, b) => a + b, 0); } else if (v !== 'Keep them and add to it') return;
  }
  const n = followBuild(m, name); settle(m); sfx('level'); toast(n ? `<b class="gold">${name}</b>: ${n} talent${n > 1 ? 's' : ''} learned` : `Following <b class="gold">${name}</b>`);
}
function stats(main, m, o) {
  main.append(el('div', 'dim', 'Put spare talent points straight into a stat.'));
  const st = statsOf(m, g.party), p = list(Object.keys(TRAIN).map((k) => { const n = m.train?.[k] || 0, can = canTrain(m, k); return { value: k, cls: n ? 'have' : can ? 'can' : '', disabled: !can, act: n >= TRAIN_MAX ? 'Maxed' : `Train +${TRAIN[k]}`, why: n >= TRAIN_MAX ? 'Trained as far as it goes' : 'No talent points left', desc: `<b class="gold">${STAT_NAMES[k]} +${TRAIN[k]}</b> per point. ${GROWS[k]} <span class="dim">Now ${st[k]}.</span>`, html: `<span>${{ str: 'Strength', mag: 'Magic', def: 'Defense', res: 'Resistance', spd: 'Speed', lck: 'Luck' }[k] || STAT_NAMES[k]} <b class="gold">${st[k]}</b></span><small>+${TRAIN[k]} per point</small><span class="pips">${Array.from({ length: TRAIN_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>` }; }), { cols: 2, parent: main, cls: 'tree closable', ...o });
  main.append(o.foot); return p;
}

const SLOTS = ['weapon', 'armor', 'charm'], cap = (s) => s[0].toUpperCase() + s.slice(1);
const options = (m, s) => [...new Set(g.bag)].filter((k) => GEAR[k].slot === s && (!GEAR[k].who || GEAR[k].who === m.id)).sort((a, b) => worth(m.id, b) - worth(m.id, a));
const best = (m, s) => { const o = options(m, s)[0]; return o && worth(m.id, o) > worth(m.id, m.gear[s]) ? o : null; };
async function gear(main) {
  let slot = 0;
  for (;;) {
    const m = cur(), s = SLOTS[slot], on = m.gear[s], ref = {}; main.innerHTML = ''; if (g.party.length > 1) main.append(heroChips(hero, (i) => { hero = i; ref.done('turn'); }, (q) => (SLOTS.some((x) => best(q, x)) ? ' <i class="good">▲</i>' : '')));
    const top = el('div', 'fit'), pic2 = el('div', 'doll'), nums = el('div', 'nums'); top.append(pic2, nums); main.append(top);
    const tabs = el('div', 'slots'); SLOTS.forEach((x, i) => { const b = el('button', `slot ${i === slot ? 'on' : ''}`, `${m.gear[x] ? gearIcon(m.gear[x], 32) : '<i class="none"></i>'}<span>${cap(x)}${best(m, x) ? ' <i class="good">▲</i>' : ''}<small>${m.gear[x] ? GEAR[m.gear[x]].name : 'Empty'}</small></span>`); b.type = 'button'; b.onclick = () => { slot = i; ref.done('turn'); }; tabs.append(b); }); main.append(tabs);
    const up = SLOTS.map((x) => best(m, x)).filter(Boolean); if (up.length) { const b = el('button', 'chip wide good', `Wear the best (${up.length} upgrade${up.length > 1 ? 's' : ''})`); b.type = 'button'; b.onclick = () => ref.done('best'); main.append(b); }
    const ids = [...(on ? [on] : []), ...options(m, s)].sort((a, b) => worth(m.id, b) - worth(m.id, a)), foot = el('div', 'foot'), base = sheet(statsOf(m, g.party));
    const rows = ids.map((k) => ({ value: k, disabled: k === on, why: 'Already wearing it', act: k === on ? 'Worn' : 'Equip', cls: k === on ? 'worn' : '', desc: `<b class="gold">${GEAR[k].name}</b> ${modText(GEAR[k].mods)}<br><span class="dim">${GEAR[k].desc}</span>`, html: `${gearIcon(k, 32)}<span>${GEAR[k].name}<small>${modText(GEAR[k].mods)}</small></span><em>${k === on ? '<b class="gold">Worn</b>' : delta(m, k)}</em>` }));
    const p = list(rows, { parent: main, cls: 'closable rows', start: Math.max(0, up.length ? 0 : ids.indexOf(on)), foot, ref, onMove: (i) => {
      const gs = { ...m.gear, [s]: i.value }, now = sheet(statsOf({ ...m, gear: gs }, g.party.map((q) => (q === m ? { ...m, gear: gs } : q)))); pic2.innerHTML = ''; pic2.append(img(fighter(m.id, 'idle0', gs), 1.35));
      nums.innerHTML = now.map(([n, v], j) => `<div><i>${n}</i><b class="${v > base[j][1] ? 'good' : v < base[j][1] ? 'bad' : ''}">${v}${v === base[j][1] ? '' : ` <small>${v > base[j][1] ? '+' : ''}${v - base[j][1]}</small>`}</b></div>`).join(''); },
    onKey: (a) => { if (a === 'auto' && up.length) { ref.done('best'); return true; } if (a !== 'left' && a !== 'right') return false; slot += a === 'left' ? -1 : 1; if (slot < 0) { slot = 2; turn(-1); } if (slot > 2) { slot = 0; turn(1); } ref.done('turn'); return true; } });
    if (!rows.length) { pic2.append(img(fighter(m.id, 'idle0', m.gear), 1.35)); nums.innerHTML = base.map(([n, v]) => `<div><i>${n}</i><b>${v}</b></div>`).join(''); foot.innerHTML = `<div class="fd dim">No ${s}s in your bag. Shops and treasure chests have some.</div>`; }
    main.append(foot); const v = await p; if (v === null) return; if (v === 'turn') continue;
    if (v === 'best') { up.forEach((k) => equip(m, k)); sfx('level'); toast(`${nm(m)} puts on ${up.map((k) => GEAR[k].name).join(', ')}.`); } else { equip(m, v); toast(`${nm(m)} equips the ${GEAR[v].name}.`); }
  }
}
async function items(main) {
  let at = 0, armed;
  for (;;) {
    main.innerHTML = '<h2>Items</h2>'; const foot = el('div', 'foot'), ids = Object.keys(g.items).sort(itemOrder); const p = list(ids.map((k) => { const i = ITEMS[k], use = i.heal || i.mp || i.tent; return { value: k, disabled: !use, act: use ? 'Use' : undefined, why: i.key ? 'Hold on to this' : 'Only useful in battle', desc: `<b class="gold">${i.name}</b> ${i.desc}`, html: `${itemIcon(k, 30)}<span>${i.name}<small>${i.key ? 'Quest item' : i.heal ? `Restores ${i.heal} HP` : i.mp ? `Restores ${i.mp} MP` : i.tent ? 'Full rest, outdoors' : 'For battle'}</small></span><em>×${g.items[k]}</em>` }; }), { parent: main, cls: 'closable rows', start: at, armed, foot, onMove: (i, n) => { at = n; } }); main.append(foot);
    const id = await p; if (!id) return; armed = id; const it = ITEMS[id];
    if (it.tent) { if (g.map !== 'world') { toast('Tents only work out in the open.'); continue; } if ((await ask('Tent', 'Set up camp? The whole party rests and the game is saved.', ['Rest', 'Not now'])) !== 'Rest') continue; takeItem(id); heal(g.party); save(); sfx('heal'); toast('The party rests. HP and MP restored. Game saved.', 'big'); continue; }
    let w = 0;
    for (;;) {
      const v = await list(g.party.map((m, i) => { const s = statsOf(m, g.party), k = it.mp ? 'mp' : 'hp'; return { value: i, icon: pic(m, 0.7), html: `<span>${nm(m)}${bar(m[k], s[k], k)}</span><em>${m[k]}/${s[k]}</em>` }; }), { cls: 'choice closable', start: w, title: `${it.name} ×${g.items[id]}: who gets it?` }); if (v === null) break; w = v;
      const m = g.party[v], s = statsOf(m, g.party); if ((it.heal && m.hp >= s.hp) || (it.mp && m.mp >= s.mp)) { toast(`${nm(m)} is already full.`); sfx('no'); continue; } takeItem(id); if (it.heal) m.hp = Math.min(s.hp, m.hp + it.heal); if (it.mp) m.mp = Math.min(s.mp, m.mp + it.mp); sfx('heal'); toast(`${nm(m)}: ${it.mp ? `MP ${m.mp}/${s.mp}` : `HP ${m.hp}/${s.hp}`}`); if (!g.items[id]) break;
    }
  }
}
async function quests(main) { questView(main); await new Promise((r) => { const h = ui.push({ key(a, rep) { if (!rep) { ui.pop(h); sfx('back'); r(); } } }); main.onclick = () => { main.onclick = null; ui.pop(h); r(); }; }); }
const help = () => `<h2>Settings</h2><div class="help scroll">${input.touch ? '<div>Left stick to move. Act talks, opens and confirms. Hop jumps creeks, fences, logs, pits and ledges.</div>' : '<div><kbd>WASD</kbd> or arrows: move</div><div><kbd>Shift</kbd> run</div><div><kbd>E</kbd> or <kbd>Enter</kbd> talk, open, confirm</div><div><kbd>Space</kbd> hop creeks, fences, logs, pits and ledges</div><div><kbd>Esc</kbd> back</div><div><kbd>Tab</kbd> menu, <kbd>M</kbd> map</div>'}</div>`;
export async function settings(main, title = false) {
  let at = 0; const pct = (v) => `${Math.round(v * 100)}%`;
  for (;;) {
    main.innerHTML = help(); const rows = [{ label: 'Music', right: pct(audio.music), value: 'music' }, { label: 'Sound', right: pct(audio.sfx), value: 'sfx' }, { label: 'Interface', right: opts.style === 'retro' ? 'Retro' : 'Modern', value: 'style' }, { label: 'Battle speed', right: `${opts.speed}x`, value: 'speed' }, { label: 'Fullscreen', value: 'full', right: document.fullscreenElement ? 'On' : 'Off' }]; if (!title) rows.push({ label: 'Save game', value: 'save' }, { label: 'Save and quit to title', value: 'title' });
    const v = await list(rows, { parent: main, cls: 'closable', start: at }); if (v === null) return; at = rows.findIndex((r) => r.value === v);
    if (v === 'music' || v === 'sfx') { audio[v] = audio[v] >= 1 ? 0 : Math.min(1, Math.round((audio[v] + 0.2) * 5) / 5); setVolumes(); } if (v === 'style') { opts.style = opts.style === 'retro' ? 'modern' : 'retro'; toast(opts.style === 'retro' ? 'Retro interface' : 'Modern interface'); skin(opts.style); } if (v === 'speed') opts.speed = opts.speed === 1 ? 1.5 : opts.speed === 1.5 ? 2.5 : 1; if (v === 'full') { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { toast('Fullscreen isn’t available here.'); } } saveOpts();
    if (v === 'save') toast(save() ? 'Game saved.' : 'Couldn’t save: this browser is blocking storage.'); if (v === 'title') { save(); return 'title'; }
  }
}
