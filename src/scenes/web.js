/** The talent web: drag to look around, pinch or wheel to zoom, tap a node to read it, tap again to learn it. */
import { g } from '../core/state.js';
import { statsOf, learn, canLearn, reachable, canForget, forget, webOf, buildOf, START } from '../core/party.js';
import { SKILLS } from '../data/skills.js';
import { el, ui, toast } from '../ui/ui.js';
import { sfx } from '../core/audio.js';
import { iconUrl, skillLook } from '../art/icons.js';

const NS = 'http://www.w3.org/2000/svg', R = { start: 27, minor: 15, skill: 23, notable: 22, ultimate: 30, keystone: 26 };
const KIND = { start: 'Where it all starts', minor: '', skill: 'Skill', notable: 'Notable', ultimate: 'Ultimate skill', keystone: 'Keystone' };
const ICON = { hp: 'regen', mp: 'ether', str: 'sword', mag: 'arcane', def: 'shield', res: 'ward', spd: 'haste', lck: 'star', crit: 'crit', critDmg: 'crit', phys: 'fist', shot: 'arrow', fire: 'fire', ice: 'ice', bolt: 'bolt', nature: 'leaf', dot: 'poison', heal: 'heal', pet: 'fox', partyHp: 'party',
  taken: 'guard', openShield: 'guard', thorns: 'snare', thornsX: 'snare', lastStand: 'revive', fury: 'fury', grit: 'payback', execute: 'cleave', killRally: 'atkUp', blood: 'bleed', all: 'atkUp', loud: 'taunt', harmony: 'regen', avenger: 'oath', partyDmg: 'party', first: 'run', burnMax: 'burn', spread: 'embers', burnMp: 'ether', freezeAt: 'chill', vsFrozen: 'frozen', fieldTurns: 'blizzard', chargeMax: 'charge', mpRegen: 'ether', boltBurn: 'burst', encore: 'note', boltStun: 'stun', critTempo: 'haste', opener: 'mark', shotHeal: 'light', killTurn: 'run', healRegen: 'regen', overheal: 'shield', smite: 'light', lifePoison: 'toxic', poisonMax: 'poison', sap: 'atkDown', petTwice: 'fox', vsPoison: 'fox', openPip: 'fox' };
const SPECIAL = { 'eric.0k2': 'fortress', 'shane.0k1': 'burn', 'shane.0k2': 'burst', 'shane.1k2': 'ward', 'melissa.0k2': 'crit', 'melissa.1k2': 'herb', 'melissa.2k1': 'toxic' };
const iconOf = (m, n) => (n.skill ? skillLook(n.skill, m.id).icon : SPECIAL[`${m.id}.${n.id}`] || ICON[Object.keys(n.mods)[0]] || 'star');
const views = {}; // where each sibling's web was left: {x, y, z, at}

/** Shows m's web in `main`. Resolves 'turn' when something changed and the page should redraw, a string from onKey, or null to close. */
export function webView(main, m, { foot, ref, onKey, changed }) {
  const W = webOf(m), v = (views[m.id] ??= { x: 0, y: 0, z: 0, at: START }), box = el('div', 'web'), svg = document.createElementNS(NS, 'svg'), world = document.createElementNS(NS, 'g'), els = {}, lines = []; svg.append(world); box.append(svg);
  const add = (tag, at, to = world) => { const e = document.createElementNS(NS, tag); for (const [k, x] of Object.entries(at)) e.setAttribute(k, x); to.append(e); return e; };
  W.regions.forEach((r, i) => { const a = ((-90 + i * 120) * Math.PI) / 180, x = Math.cos(a) * 226, y = Math.sin(a) * 226; add('circle', { cx: x, cy: y, r: 215, fill: r.color, opacity: 0.07 }); add('text', { x: Math.cos(a) * 442, y: Math.sin(a) * 442 + 8, fill: r.color, class: 'wname' }).textContent = r.name; });
  for (const n of Object.values(W.nodes)) for (const l of n.links) if (n.id < l) lines.push([add('line', { x1: n.x, y1: n.y, x2: W.nodes[l].x, y2: W.nodes[l].y }), n.id, l]);
  for (const n of Object.values(W.nodes)) {
    const r = R[n.kind], e = add('g', { transform: `translate(${n.x} ${n.y})` }), c = n.kind === 'start' ? '#ffd76a' : W.regions[n.region].color; e.style.setProperty('--c', c);
    if (n.kind === 'keystone') add('path', { d: `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`, class: 'sh' }, e); else if (n.kind === 'skill' || n.kind === 'ultimate' || n.kind === 'start') add('rect', { x: -r, y: -r, width: r * 2, height: r * 2, rx: 7, class: 'sh' }, e); else add('circle', { r, class: 'sh' }, e);
    const s = r * (n.kind === 'keystone' ? 1.05 : 1.3); add('image', { href: iconUrl(iconOf(m, n)), x: -s / 2, y: -s / 2, width: s, height: s }, e); els[n.id] = e;
  }
  const place = () => { const w = box.clientWidth, h = box.clientHeight; if (!w) return; if (!v.z) v.z = Math.max(0.62, Math.min(1, Math.min(w, h) / 560)); v.x = Math.max(-430, Math.min(430, v.x)); v.y = Math.max(-450, Math.min(450, v.y)); world.setAttribute('transform', `translate(${w / 2 - v.x * v.z} ${h / 2 - v.y * v.z}) scale(${v.z})`); };
  const paint = () => {
    const plan = buildOf(m), next = plan?.route.find((id) => !m.nodes.includes(id));
    for (const [id, e] of Object.entries(els)) e.setAttribute('class', `node ${W.nodes[id].kind} ${m.nodes.includes(id) ? 'have' : reachable(m, id) ? (m.tp ? 'can' : 'near') : ''} ${id === v.at ? 'on' : ''} ${plan?.route.includes(id) ? 'plan' : ''} ${id === next ? 'next' : ''}`);
    for (const [e, a, b] of lines) { const k = m.nodes.includes(a) + m.nodes.includes(b); e.setAttribute('class', k === 2 ? 'have' : k ? 'near' : ''); }
  };
  let ready = null; // the node that has already been read once
  const show = () => {
    const n = W.nodes[v.at], own = m.nodes.includes(n.id), sk = n.skill && SKILLS[n.skill], cost = sk ? `<span class="dim">${sk.mp || 0} MP.</span> ` : '', back = canForget(m, n.id);
    const what = [KIND[n.kind], n.region === undefined ? '' : W.regions[n.region].name].filter(Boolean).join(' · ');
    foot.innerHTML = `<div class="fd"><b class="gold">${sk ? sk.name : n.name}</b> <small class="dim">${what}</small><br>${cost}${sk ? sk.desc : n.desc}</div>`;
    const b = el('button', `gobtn ${own ? (back ? 'undo' : 'off') : canLearn(m, n.id) ? '' : 'off'}`, own ? (back ? 'Take back' : 'Learned') : 'Learn'); b.type = 'button'; b.onclick = act; foot.append(b); paint();
  };
  const select = (id, look) => { v.at = id; if (look) { const n = W.nodes[id], w = box.clientWidth / 2 / v.z - 46, h = box.clientHeight / 2 / v.z - 46; v.x = Math.min(Math.max(v.x, n.x - w), n.x + w); v.y = Math.min(Math.max(v.y, n.y - h), n.y + h); place(); } show(); };
  const act = () => {
    const id = v.at;
    if (m.nodes.includes(id)) { if (!canForget(m, id)) { if (id !== START) { sfx('no'); toast('Other talents are only reachable through this one'); } return; } forget(m, id); sfx('back'); }
    else if (!learn(m, id)) { sfx('no'); return toast(reachable(m, id) ? 'No talent points left' : 'Learn a talent next to it first'); }
    else { sfx('level'); const s = W.nodes[id].skill; if (s) toast(m.load.includes(s) ? `<b class="gold">${SKILLS[s].name}</b> is ready for battle` : `Learned <b class="gold">${SKILLS[s].name}</b>. All six slots are full: swap it in under Skills.`); }
    const st = statsOf(m, g.party); m.hp = Math.min(m.hp, st.hp); m.mp = Math.min(m.mp, st.mp); changed(); show();
  };
  // pointers: one drags, two pinch, a still one taps
  const pts = new Map(); let moved = 0, gap = 0;
  const at = (e) => { const r = box.getBoundingClientRect(); return [v.x + (e.clientX - r.left - r.width / 2) / v.z, v.y + (e.clientY - r.top - r.height / 2) / v.z]; };
  const zoom = (k, e) => { const [x, y] = e ? at(e) : [v.x, v.y], z = Math.max(0.38, Math.min(1.7, v.z * k)); v.x = x + (v.x - x) * (v.z / z); v.y = y + (v.y - y) * (v.z / z); v.z = z; place(); };
  box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; box.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; gap = 0; });
  box.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) { if (moved > 8) { v.x -= dx / v.z; v.y -= dy / v.z; place(); } } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; if (gap) zoom(d / gap, { clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }); gap = d; }
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointercancel' || moved > 8 || pts.size) return;
    const [x, y] = at(e); let best = null, bd = 30 / Math.min(1, v.z); for (const n of Object.values(W.nodes)) { const d = Math.hypot(n.x - x, n.y - y) - R[n.kind] * 0.5; if (d < bd) { bd = d; best = n.id; } }
    if (!best) return; if (best === v.at && ready === best && !m.nodes.includes(best)) return act(); ready = best; sfx('move'); select(best);
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), e); }, { passive: false });
  const zb = el('div', 'zooms'); for (const [t, k, l] of [['+', 1.3, 'Zoom in'], ['−', 1 / 1.3, 'Zoom out']]) { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', l); b.onclick = () => zoom(k); zb.append(b); } box.append(zb);
  return new Promise((res) => {
    const ro = new ResizeObserver(place); ro.observe(box);
    const done = (x) => { sfx(x === null ? 'back' : 'ok'); ui.pop(h); ro.disconnect(); res(x); }; ref.done = done;
    const h = ui.push({ key(a, rep) {
      if (onKey?.(a, null, done)) return; if (a === 'back' || a === 'menu') { if (!rep) done(null); return; } if (a === 'ok') { if (!rep) act(); return; }
      const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[a]; if (!d) return; const c = W.nodes[v.at]; let b = null, bs = 1e9;
      for (const n of Object.values(W.nodes)) { const x = n.x - c.x, y = n.y - c.y, f = x * d[0] + y * d[1], s = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (n === c || f < 8 || s > f * 1.8) continue; const k = (f + s * 1.6) * (c.links.includes(n.id) ? 0.7 : 1); if (k < bs) { bs = k; b = n.id; } }
      if (b) { sfx('move'); select(b, true); }
    } });
    const x = el('button', 'close', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => done(null); main.append(box, foot, x); place(); show();
  });
}
