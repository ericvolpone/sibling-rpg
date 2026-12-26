/** Title screen, save slots and choosing a sibling. */
import { newGame, slots, load, erase } from '../core/state.js';
import { HEROES, HERO_IDS } from '../data/heroes.js';
import { el, root, list, img, ask, say } from '../ui/ui.js';
import { portrait, fighter, FIGHTER_ANCHOR, LOOKS } from '../art/people.js';
import { ctx, view } from '../core/view.js';
import { object, townIcon } from '../art/tiles.js';
import { TOWNS } from '../world/town.js';
import { O } from '../world/tiles.js';
import { play } from '../core/audio.js';
import { settings } from './menu.js';
import { fbm, hash } from '../core/rng.js';
import { rgb, tone } from '../art/pix.js';
import { input } from '../core/input.js';

export const title = { on: false, t: 0 };
/** Resolves once a game is ready in state.g. Returns true for a brand new game. */
export async function runTitle() {
  title.on = true; play('title');
  for (;;) {
    const box = el('div', 'titles'); box.append(el('div', '', '<h1>Sibling<br>RPG</h1><p>Three siblings. Two campaigns. One very smug wizard.</p>')); const mid = el('div'); mid.style.cssText = 'width:min(420px,100%)'; box.append(mid, el('div', 'foot', input.touch ? 'Tap to choose' : 'Arrows and Enter, or the mouse')); root.append(box);
    const S = slots(), any = S.some(Boolean), latest = S.reduce((b, s, i) => (s && (b < 0 || s.at > S[b].at) ? i : b), -1);
    const v = await list([...(any ? [{ label: 'Continue', value: 'cont', right: `${HEROES[S[latest].hero].name} Lv${S[latest].party[0].lvl}` }, { label: 'Load game', value: 'load' }] : []), { label: 'New game', value: 'new' }, { label: 'Settings', value: 'set' }], { parent: mid, cancel: false }); box.remove();
    if (v === 'cont') { load(latest); return end(false); }
    if (v === 'set') { const f = el('div', 'full'); f.style.gridTemplateColumns = '1fr'; f.style.maxWidth = '560px'; const m = el('div', 'win main'); f.append(m); root.append(f); await settings(m, true); f.remove(); continue; }
    const desc = (s) => (s ? `${s.party.map((m) => HEROES[m.id].name).join(', ')} · Lv${s.party[0].lvl} · ${Math.floor(s.time / 3600)}h ${Math.floor(s.time / 60) % 60}m` : 'Empty');
    if (v === 'load') { const i = await pickSlot('Load which game?', S.map((s, k) => ({ label: `Slot ${k + 1}`, right: desc(s), value: k, disabled: !s }))); if (i === null) continue; load(i); return end(false); }
    let i = S.findIndex((s) => !s); if (i < 0) { i = await pickSlot('All slots are full. Replace which one?', S.map((s, k) => ({ label: `Slot ${k + 1}`, right: desc(s), value: k }))); if (i === null) continue; if ((await ask('', `Replace slot ${i + 1}? ${desc(S[i])} will be gone for good.`, ['Keep it', 'Replace it'])) !== 'Replace it') continue; }
    const hero = await choose(); if (!hero) continue; erase(i); newGame(hero, i); return end(true);
  }
}
const end = (fresh) => { title.on = false; return fresh; };
async function pickSlot(t, items) { return list(items, { title: t, cls: 'spoils closable' }); }
async function choose() {
  const box = el('div', 'pick'); box.append(el('h2', '', 'Who are you?')); root.append(box);
  const v = await list(HERO_IDS.map((id) => { const H = HEROES[id]; return { value: id, icon: img(portrait(id, LOOKS[id]), 3), html: `<b>${H.name}</b><em>${H.role}</em><span>${H.blurb}</span><small>Starts in ${TOWNS[H.home].name}</small>` }; }), { cols: innerWidth <= 640 ? 1 : 3, parent: box, cls: 'closable' }); box.remove(); return v;
}

let bg;
export function drawTitle(dt) {
  title.t += dt; const { w, h } = view, hor = Math.round(h * 0.7), k = `${w}x${h}`;
  if (bg?.k !== k) {
    bg = document.createElement('canvas'); bg.k = k; bg.width = w; bg.height = h; const x = bg.getContext('2d'), im = x.createImageData(w, h), stops = ['#2a2358', '#6a3f7a', '#d8687a', '#ffb87a', '#ffe6a8'].map(rgb);
    for (let X = 0; X < w; X++) { const m1 = hor - 14 - fbm(X / 50, 3, 41) * 90, m2 = hor + 2 - fbm(X / 30, 9, 42) * 36, sx = X - w * 0.5; for (let Y = 0; Y < h; Y++) { let c; if (Y > hor) c = rgb(tone('#4a6a48', Math.round((-((Y - hor) / (h - hor)) * 0.35 + (hash(X >> 1, Y >> 2, 3) > 0.88 ? 0.12 : 0)) * 20) / 20 || 0.001)); else if (Y > m2) c = rgb(tone('#4a4a6a', Y - m2 < 2 ? 0.25 : 0.001)); else if (Y > m1) c = rgb(tone('#7a5a8a', Y - m1 < 2 ? 0.4 : Y - m1 < 14 && fbm(X / 6, Y / 6, 4) > 0.5 ? 0.3 : 0.001)); else if (Math.hypot(sx, Y - hor + 34) < 30) c = rgb('#fff4c8'); else { const p = Math.min(3.99, Math.floor((Y / hor) * 16 + ((X + Y) & 1) * 0.6) / 4), i = p | 0; c = stops[i].map((v, q) => v + (stops[i + 1][q] - v) * (p - i)); if (Y < hor * 0.4 && hash(X, Y, 5) > 0.997) c = [255, 246, 220]; } im.data.set([...c, 255], (Y * w + X) * 4); } }
    x.putImageData(im, 0, 0); const T = townIcon('crossways', TOWNS.crossways); x.drawImage(T, Math.round(w * 0.74), hor - 38); for (let i = 0; i < w / 14; i++) { const s = object(i % 3 ? O.TREE : O.DENSE, 'heartland', i % 2), X = hash(i, 4, 4) * w; if (Math.abs(X - w / 2) > 70 && Math.abs(X - w * 0.82) > 44) x.drawImage(s.cv, X | 0, (hor - s.cv.height + 6 + hash(i, 5, 4) * 20) | 0); }
  }
  ctx.drawImage(bg, 0, 0); const y = Math.round(h * 0.93);
  ['shane', 'eric', 'melissa'].forEach((id, i) => { const c = fighter(id, Math.sin(title.t * 2.4 + i) > 0 ? 'idle0' : 'idle1'), x = Math.round(w / 2 + (i - 1) * 50); ctx.fillStyle = 'rgba(16,10,30,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 16, 4, 0, 0, 7); ctx.fill(); ctx.drawImage(c, x - FIGHTER_ANCHOR[0], y - FIGHTER_ANCHOR[1] + (i === 1 ? 0 : 2)); });
}
export async function intro(hero) {
  const L = { eric: ['Stonehearth, up in the highlands. The morning is quiet. Too quiet. There’s usually a lot more hammering.', 'You are Eric. People come to you when something needs lifting, or hitting. Today it’s probably hitting.'], shane: ['Fernveil, deep in the Fernwood. A breeze. An open window. An empty space where three pages used to be.', 'You are Shane. Your jacket is perfect. Your day is not.'], melissa: ['Bloomhaven, down in the meadows. The flowers are up, the bread is baking, and there’s no fox on the end of your bed.', 'You are Melissa. You never misplace a fox.'] }[hero];
  await say('', [...L, 'Someone in the square has a <!> over their head. They might know more.'.replace('<!>', 'golden !'), 'You also have 2 talent points to spend. Open the menu and pick Talents whenever you like.']);
}
