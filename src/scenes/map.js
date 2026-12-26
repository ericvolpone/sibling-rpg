/** The world map: minimap in the corner and the full map on M. Both only show where you've been. */
import { g } from '../core/state.js';
import { worldOf, ALL_PLACES } from '../world/worlds.js';
import { T, O } from '../world/tiles.js';
import { QUESTS, questReady, tracker } from '../data/quests.js';
import { TOWNS } from '../world/town.js';
import { rgb, tone } from '../art/pix.js';
import { ui, el, root } from '../ui/ui.js';
import { sfx } from '../core/audio.js';

const COL = { [T.DEEP]: '#2f5fa8', [T.SHALLOW]: '#5aa2d6', [T.SAND]: '#e6d29a', [T.GRASS]: '#6fae4e', [T.MEADOW]: '#8fc25a', [T.FERN]: '#3f8a5a', [T.ROCK]: '#a3917c', [T.SNOW]: '#e9f1f8', [T.MARSH]: '#66794a', [T.ROAD]: '#d8b57c', [T.CREEK]: '#5aa2d6', [T.FACE]: '#6a584c', [T.STAIRS]: '#d8b57c', [T.BRIDGE]: '#9a6a3c', [T.LAVA]: '#e8622a', [T.ASH]: '#7d7078', [T.BASALT]: '#554c5c', [T.CRUST]: '#6e3a34' };
const bases = {};
function terrain(w) {
  if (bases[w.id]) return bases[w.id]; const m = w.map(), base = (bases[w.id] = document.createElement('canvas')); base.width = w.w; base.height = w.h; const x = base.getContext('2d'), im = x.createImageData(w.w, w.h);
  for (let i = 0; i < w.w * w.h; i++) { const o = m.obj[i]; let c = COL[m.ground[i]]; if (o === O.TREE) c = tone(c, -0.2); else if (o === O.DENSE) c = tone(c, -0.38); else if (o === O.PEAK) c = w.id === 'ember' ? '#3a3040' : '#6e625c'; else if (m.height[i]) c = tone(c, 0.08 * m.height[i]); im.data.set([...rgb(c), 255], i * 4); }
  x.putImageData(im, 0, 0); return base;
}
/** Quest markers: ready quests point at whoever gave them, others at their goal. Only the ones on this map. */
function marks(w) {
  const m = w.map(), out = [], at = (k) => { const p = w.places[k] || m.entities.find((e) => e.id === k); return p && [p.x, p.y]; }, add = (k, c) => { const p = k && at(k); if (p) out.push([...p, c]); };
  for (const id of Object.keys(g.quests)) {
    if (g.quests[id] !== 'active') continue; const q = QUESTS[id];
    if (questReady(id, g)) add(Object.keys(TOWNS).find((k) => TOWNS[k].npcs.some((n) => !n.tale && n.quest?.(g) === id)), '#7ee787'); else for (const k of q.marks || []) if (!g.flags[k]) add(k, q.main ? '#ffd76a' : '#a9d0ff');
  }
  for (const t of tracker(g)) for (const k of t.marks || [t.mark]) add(k, '#ffd76a'); return out;
}
const pos = (w) => { const p = g.map === w.id ? g : ALL_PLACES[g.map.split(':')[0]]; return [p.x, p.y]; };
const seen = (w, x, y) => g[w.fog][(y >> 2) * w.cols + (x >> 2)] === '1';

export function drawMini(c) {
  const W = worldOf(g.map), x = c.getContext('2d'), w = c.width, h = c.height, [px, py] = pos(W), ox = Math.max(0, Math.min(W.w - w, px - (w >> 1))), oy = Math.max(0, Math.min(W.h - h, py - (h >> 1)));
  x.fillStyle = '#12162e'; x.fillRect(0, 0, w, h); x.drawImage(terrain(W), -ox, -oy); x.fillStyle = '#12162e';
  for (let j = oy >> 2; j <= (oy + h) >> 2; j++) for (let i = ox >> 2; i <= (ox + w) >> 2; i++) if (g[W.fog][j * W.cols + i] === '0') x.fillRect(i * 4 - ox, j * 4 - oy, 4, 4);
  for (const p of Object.values(W.places)) if (seen(W, p.x, p.y)) { x.fillStyle = '#1b1226'; x.fillRect(p.x - ox - 2, p.y - oy - 2, 4, 4); x.fillStyle = p.kind === 'town' ? '#ffffff' : '#ff6b7a'; x.fillRect(p.x - ox - 1, p.y - oy - 1, 2, 2); }
  for (const [mx, my, col] of marks(W)) { const X = Math.max(2, Math.min(w - 3, mx - ox)), Y = Math.max(2, Math.min(h - 3, my - oy)); x.fillStyle = '#1b1226'; x.fillRect(X - 2, Y - 2, 5, 5); x.fillStyle = col; x.fillRect(X - 1, Y - 1, 3, 3); }
  x.fillStyle = '#1b1226'; x.fillRect(px - ox - 2, py - oy - 2, 5, 5); x.fillStyle = '#ff4fd0'; x.fillRect(px - ox - 1, py - oy - 1, 3, 3);
}

export function openMap() {
  return new Promise((res) => {
    const V = worldOf(g.map), { w: W, h: H } = V, [px, py] = pos(V);
    const box = el('div', 'win map'), wrap = el('div', 'wrap'), c = el('canvas'), S = Math.round(960 / W); c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(terrain(V), 0, 0, W * S, H * S); x.fillStyle = '#12162e'; for (let j = 0; j < V.rows; j++) for (let i = 0; i < V.cols; i++) if (g[V.fog][j * V.cols + i] === '0') x.fillRect(i * 4 * S, j * 4 * S, 4 * S, 4 * S);
    const dot = (X, Y, r, col) => { x.fillStyle = '#1b1226'; x.fillRect((X + 0.5) * S - r - 3, (Y + 0.5) * S - r - 3, r * 2 + 6, r * 2 + 6); x.fillStyle = col; x.fillRect((X + 0.5) * S - r, (Y + 0.5) * S - r, r * 2, r * 2); };
    for (const e of V.map().entities) if (seen(V, e.x, e.y)) { if (e.kind === 'waystone' && g.way.includes(e.place)) dot(e.x, e.y, 3, '#6fe6ff'); if (e.kind === 'camp') dot(e.x, e.y, 3, '#ff9a4a'); if (e.kind === 'shrine' && !g.flags[e.id]) dot(e.x, e.y, 3, '#d8a6ff'); if (e.kind === 'npc' && e.npc.tale && e.npc.when(g.tale)) dot(e.x, e.y, 3, '#a9d0ff'); if (e.kind === 'chest' && !g.flags[`c_${e.id}`] && Math.hypot(e.x - px, e.y - py) < 14) dot(e.x, e.y, 3, '#ffe48a'); }
    for (const p of Object.values(V.places)) if (seen(V, p.x, p.y)) { dot(p.x, p.y, 6, p.kind === 'town' ? '#ffffff' : '#ff6b7a'); const l = el('div', 'lbl', innerWidth <= 640 ? p.name.replace(/^The |Gravelmaw |Sunken |Drowned | Hollow| Cavern/g, '') : p.name); l.style.left = `${((p.x + 0.5) / W) * 100}%`; l.style.top = `${((p.y + (p.name === 'Crossways' ? -10 : 1)) / H) * 100}%`; wrap.append(l); }
    for (const [mx, my, col] of marks(V)) { x.strokeStyle = '#1b1226'; x.lineWidth = 9; x.strokeRect((mx + 0.5) * S - 14, (my + 0.5) * S - 14, 28, 28); x.strokeStyle = col; x.lineWidth = 4; x.strokeRect((mx + 0.5) * S - 14, (my + 0.5) * S - 14, 28, 28); }
    dot(px, py, 5, '#ff4fd0'); wrap.prepend(c); box.append(wrap, el('div', 'key', '<span>Pink: you</span><span>White: town</span><span>Red: dungeon</span><span>Gold box: main quest</span><span>Blue: side quest</span><span>Green box: turn in</span><span>Orange: campfire</span><span>Violet: standing stone</span>'));
    root.append(box); sfx('ok'); const close = () => { ui.pop(h); box.remove(); sfx('back'); res(); }, h = ui.push({ key(a, rep) { if (!rep && ['ok', 'back', 'map', 'menu', 'hop'].includes(a)) close(); } }); box.onclick = close;
  });
}
