/** The pause menu: party, talents, gear, items, quests, settings. */
import { g, save, opts, saveOpts, takeItem } from '../core/state.js';
import { statsOf, skillsOf, heal, learn, canLearn, branchPoints, respec } from '../core/party.js';
import { HEROES, xpNeed, STAT_NAMES } from '../data/heroes.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS, GEAR } from '../data/items.js';
import { QUESTS, questText, tracker } from '../data/quests.js';
import { el, root, list, img, bar, esc, toast, ask, ui } from '../ui/ui.js';
import { audio, sfx, setVolumes } from '../core/audio.js';
import { portrait, LOOKS } from '../art/people.js';
import { equip, diff, modText } from './shop.js';
import { openMap } from './map.js';
import { input } from '../core/input.js';

const nm = (m) => HEROES[m.id].name, pic = (m, s = 1.6) => img(portrait(m.id, LOOKS[m.id]), s);
let last = 0;
export async function openMenu() {
  const box = el('div', 'full'), side = el('div', 'side'), main = el('div', 'win main'), purse = el('div', 'win purse'); side.append(purse); box.append(side, main); root.append(box); sfx('ok'); let out = null;
  const tabs = [['Party', party], ['Talents', talents], ['Gear', gear], ['Items', items], ['Quests', quests], ['Map', () => openMap()], ['Settings', settings]];
  for (;;) {
    const t = Math.floor(g.time / 60); purse.innerHTML = `<span class="gold">${g.gold}</span> gold<br><span class="dim">${Math.floor(t / 60)}h ${t % 60}m played</span>`;
    const tp = g.party.reduce((a, m) => a + m.tp, 0);
    const i = await list(tabs.map(([n], k) => ({ label: n, value: k, right: n === 'Talents' && tp ? `+${tp}` : undefined })), { parent: side, start: last, cls: 'closable', onMove: (it) => { main.innerHTML = ''; preview(it.value, main); } });
    if (i === null) break; last = i; main.innerHTML = ''; out = await tabs[i][1](main); if (out === 'title') break;
  }
  box.remove(); save(); return out;
}
function preview(k, main) { if (k === 4) return questView(main); if (k === 3) { main.innerHTML = `<h2>Items</h2>`; const s = el('div', 'scroll', Object.entries(g.items).map(([i, n]) => `<div>${ITEMS[i].name} <span class="dim">×${n}</span></div>`).join('') || '<span class="dim">Your bag is empty.</span>'); main.append(s); return; } if (k === 6) { main.innerHTML = help(); return; } partyView(main); }
function partyView(main) { main.innerHTML = '<h2>Party</h2>'; const sc = el('div', 'scroll'); for (const m of g.party) { const s = statsOf(m, g.party), c = el('div', 'card'); c.append(pic(m)); c.append(el('div', '', `<h3>${nm(m)} <span class="dim">Lv${m.lvl}</span></h3><div class="dim">${HEROES[m.id].role}</div><div class="stats"><span>HP ${m.hp}/${s.hp}</span><span>MP ${m.mp}/${s.mp}</span></div>${bar(m.hp, s.hp, 'hp')}${bar(m.mp, s.mp, 'mp')}${bar(m.xp, xpNeed(m.lvl), 'xp')}<div class="dim">Next level in ${xpNeed(m.lvl) - m.xp} XP${m.tp ? ` · <span class="good">${m.tp} talent point${m.tp > 1 ? 's' : ''} to spend</span>` : ''}</div>`)); sc.append(c); } main.append(sc); }
function questView(main) { main.innerHTML = '<h2>Quests</h2>'; const t = tracker(g), done = Object.keys(g.quests).filter((q) => g.quests[q] === 'done'); main.append(el('div', 'scroll', `${t.map((q) => `<div class="card" style="display:block"><h3 style="color:${q.main ? '' : '#a9d0ff'}">${q.name}</h3><div class="${q.ready ? 'good' : ''}">${q.text}</div>${q.id ? `<div class="dim">${esc([].concat(questText(q.id, g).active)[0])}</div>` : ''}</div>`).join('')}${done.length ? `<p class="dim">Finished: ${done.map((q) => QUESTS[q].name).join(', ')}</p>` : ''}`)); }

async function who(main, title) { if (g.party.length === 1) return g.party[0]; main.innerHTML = `<h2>${title}</h2>`; const v = await list(g.party.map((m, i) => ({ label: nm(m), right: `Lv${m.lvl}${title === 'Talents' && m.tp ? ` · ${m.tp} points` : ''}`, value: i, icon: pic(m, 0.8) })), { parent: main, cls: 'closable' }); return v === null ? null : g.party[v]; }
async function party(main) {
  for (;;) {
    const m = await who(main, 'Party'); if (!m) return; const s = statsOf(m, g.party); main.innerHTML = ''; const c = el('div', 'card'); c.append(pic(m, 2)); c.append(el('div', '', `<h3>${nm(m)}, ${HEROES[m.id].title}</h3><div class="dim">Level ${m.lvl} · ${HEROES[m.id].role}</div><div class="stats"><span><i>Attack</i>${s.str + s.atk}</span><span><i>Magic</i>${s.mag + s.matk}</span>${['def', 'res', 'spd', 'lck', 'hp', 'mp'].map((k) => `<span><i>${STAT_NAMES[k]}</i>${s[k]}</span>`).join('')}<span><i>Crit</i>${Math.round(s.crit * 100)}%</span></div>`)); main.append(c, el('div', 'title', 'Skills')); const foot = el('div', 'foot');
    const next = HEROES[m.id].learns.find(([l]) => l > m.lvl); const p = list(skillsOf(m).map((k) => ({ label: SKILLS[k].name, right: `${SKILLS[k].mp || 0} MP`, value: k, d: SKILLS[k].desc })), { parent: main, cols: 2, cls: 'closable', onMove: (i) => { foot.innerHTML = `${i.d}${next ? `<br><span class="dim">Next: ${SKILLS[next[1]].name} at level ${next[0]}</span>` : ''}`; } }); main.append(foot);
    if ((await p) === null && g.party.length === 1) return;
  }
}
async function talents(main) {
  for (;;) {
    const m = await who(main, 'Talents'); if (!m) return; const T = HEROES[m.id].tree; let at = 0;
    for (;;) {
      main.innerHTML = ''; main.append(el('div', '', `<h2>${nm(m)}’s talents <span class="${m.tp ? 'good' : 'dim'}" style="font-size:19px">${m.tp} point${m.tp === 1 ? '' : 's'}</span></h2><div class="heads">${T.map((b, i) => `<div><span class="gold">${b.name}</span> <span class="dim">${branchPoints(m, i)}</span><small>${b.desc}</small></div>`).join('')}</div>`)); const foot = el('div', 'foot'), rows = [];
      for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) { const n = T[b].nodes[r], k = m.talents[n.id] || 0, can = canLearn(m, b, n), locked = branchPoints(m, b) < n.req; rows.push({ value: { b, n }, confirm: true, cls: k ? 'have' : can ? 'can' : '', disabled: !can, why: k >= n.max ? 'Already maxed' : locked ? `Needs ${n.req} points in ${T[b].name}` : 'No talent points left', html: `<span>${n.name}</span><small>${n.skill ? 'Skill' : `Rank ${k}/${n.max}`}${n.skill && k ? ' learned' : ''}${locked ? ` · needs ${n.req}` : ''}</small>`, n, b }); }
      const p = list(rows, { cols: 3, parent: main, cls: 'tree closable', start: at, onMove: (i, k) => { at = k; const sk = i.n.skill && SKILLS[i.n.skill]; foot.innerHTML = `<span class="gold">${i.n.name}</span> ${i.n.desc}${sk ? ` <span class="dim">${sk.mp} MP. ${sk.desc}</span>` : ''}`; }, onKey: (a) => { if (a === 'auto') { h.reset = true; } } });
      main.append(foot); const h = {}; const rb = el('button', 'item', '<span class="dim">Reset all points (free)</span>'); rb.type = 'button'; if (Object.keys(m.talents).length) { rb.onclick = async () => { const top = main.querySelector('.list').h; if ((await ask('', `Take back all of ${nm(m)}’s talent points?`, ['Reset', 'Keep them'])) === 'Reset') { respec(m); sfx('magic'); h.redo = true; top.key('back'); } }; foot.after(rb); }
      const v = await p; if (h.redo) continue; if (!v) break; learn(m, v.b, v.n); sfx('level');
    }
    if (g.party.length === 1) return;
  }
}
async function gear(main) {
  for (;;) {
    const m = await who(main, 'Gear'); if (!m) return; let at = 0;
    for (;;) {
      main.innerHTML = `<h2>${nm(m)}’s gear</h2>`; const foot = el('div', 'foot'); const p = list(['weapon', 'armor', 'charm'].map((s) => ({ label: `${s[0].toUpperCase() + s.slice(1)}: ${m.gear[s] ? GEAR[m.gear[s]].name : 'none'}`, value: s, right: options(m, s).length ? `${options(m, s).length} to try` : '' })), { parent: main, cls: 'closable', start: at, onMove: (i, k) => { at = k; const q = GEAR[m.gear[i.value]]; foot.innerHTML = q ? `${q.desc} <span class="gold">${modText(q.mods)}</span>` : 'Nothing equipped.'; } }); main.append(foot);
      const s = await p; if (!s) break; const o = options(m, s); main.innerHTML = `<h2>Choose a ${s}</h2>`; const f2 = el('div', 'foot');
      const q = list(o.map((k) => ({ label: GEAR[k].name, value: k })), { parent: main, cls: 'closable', onMove: (i) => { f2.innerHTML = `${GEAR[i.value].desc} <span class="gold">${modText(GEAR[i.value].mods)}</span><br>${diff(m, i.value)}`; } }); main.append(f2); const v = await q; if (v) equip(m, v);
    }
    if (g.party.length === 1) return;
  }
}
const options = (m, s) => [...new Set(g.bag)].filter((k) => GEAR[k].slot === s && (!GEAR[k].who || GEAR[k].who === m.id));
async function items(main) {
  let at = 0;
  for (;;) {
    main.innerHTML = '<h2>Items</h2>'; const foot = el('div', 'foot'), ids = Object.keys(g.items); const p = list(ids.map((k) => { const i = ITEMS[k], use = i.heal || i.mp || i.revive || i.tent; return { label: i.name, right: `×${g.items[k]}`, value: k, disabled: !use, why: i.key ? 'Hold on to this' : 'Only useful in battle' }; }), { parent: main, cls: 'closable', start: at, onMove: (i, n) => { at = n; foot.innerHTML = ITEMS[i.value].desc; } }); main.append(foot);
    const id = await p; if (!id) return; const it = ITEMS[id];
    if (it.tent) { if (g.map !== 'world') { toast('Tents only work out in the open.'); continue; } takeItem(id); heal(g.party); save(); sfx('heal'); toast('The party rests. HP and MP restored. Game saved.', 'big'); continue; }
    for (;;) {
      const v = g.party.length === 1 ? 0 : await list(g.party.map((m, i) => { const s = statsOf(m, g.party); return { label: nm(m), right: it.mp ? `MP ${m.mp}/${s.mp}` : `HP ${m.hp}/${s.hp}`, value: i }; }), { cls: 'choice closable', title: it.name }); if (v === null) break;
      const m = g.party[v], s = statsOf(m, g.party); if (it.revive || (it.heal && m.hp >= s.hp) || (it.mp && m.mp >= s.mp)) { toast('It would have no effect.'); sfx('no'); break; } takeItem(id); if (it.heal) m.hp = Math.min(s.hp, m.hp + it.heal); if (it.mp) m.mp = Math.min(s.mp, m.mp + it.mp); sfx('heal'); toast(`${nm(m)}: ${it.mp ? `MP ${m.mp}/${s.mp}` : `HP ${m.hp}/${s.hp}`}`); if (g.party.length === 1 || !g.items[id]) break;
    }
  }
}
async function quests(main) { questView(main); await new Promise((r) => { const h = ui.push({ key(a, rep) { if (!rep) { ui.pop(h); sfx('back'); r(); } } }); main.onclick = () => { main.onclick = null; ui.pop(h); r(); }; }); }
const help = () => `<h2>Settings</h2><div class="help scroll">${input.touch ? '<div>Left stick to move. Act talks, opens and confirms. Hop jumps creeks, fences, logs, pits and ledges.</div>' : '<div><kbd>WASD</kbd> or arrows: move</div><div><kbd>Shift</kbd> run</div><div><kbd>E</kbd> or <kbd>Enter</kbd> talk, open, confirm</div><div><kbd>Space</kbd> hop creeks, fences, logs, pits and ledges</div><div><kbd>Esc</kbd> back</div><div><kbd>Tab</kbd> menu, <kbd>M</kbd> map</div>'}</div>`;
export async function settings(main, title = false) {
  let at = 0; const pct = (v) => `${Math.round(v * 100)}%`;
  for (;;) {
    main.innerHTML = help(); const rows = [{ label: 'Music', right: pct(audio.music), value: 'music' }, { label: 'Sound', right: pct(audio.sfx), value: 'sfx' }, { label: 'Battle speed', right: `${opts.speed}x`, value: 'speed' }, { label: 'Fullscreen', value: 'full', right: document.fullscreenElement ? 'On' : 'Off' }]; if (!title) rows.push({ label: 'Save game', value: 'save' }, { label: 'Save and quit to title', value: 'title' });
    const v = await list(rows, { parent: main, cls: 'closable', start: at }); if (v === null) return; at = rows.findIndex((r) => r.value === v);
    if (v === 'music' || v === 'sfx') { audio[v] = audio[v] >= 1 ? 0 : Math.min(1, Math.round((audio[v] + 0.2) * 5) / 5); setVolumes(); } if (v === 'speed') opts.speed = opts.speed === 1 ? 1.5 : opts.speed === 1.5 ? 2.5 : 1; if (v === 'full') { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { toast('Fullscreen isn’t available here.'); } } saveOpts();
    if (v === 'save') toast(save() ? 'Game saved.' : 'Couldn’t save: this browser is blocking storage.'); if (v === 'title') { save(); return 'title'; }
  }
}
