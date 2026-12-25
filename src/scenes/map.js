/** The world map: minimap in the corner and the full map on M. Both only show where you've been. */
import { g } from '../core/state.js';
import { overworld, PLACES, W, H } from '../world/overworld.js';
import { T, O } from '../world/tiles.js';
import { QUESTS, questReady, tracker } from '../data/quests.js';
import { TOWNS } from '../world/town.js';
import { rgb, tone } from '../art/pix.js';
import { ui, el, root } from '../ui/ui.js';
import { sfx } from '../core/audio.js';

const COL = { [T.DEEP]: '#2f5fa8', [T.SHALLOW]: '#5aa2d6', [T.SAND]: '#e6d29a', [T.GRASS]: '#6fae4e', [T.MEADOW]: '#8fc25a', [T.FERN]: '#3f8a5a', [T.ROCK]: '#a3917c', [T.SNOW]: '#e9f1f8', [T.MARSH]: '#66794a', [T.ROAD]: '#d8b57c', [T.CREEK]: '#5aa2d6', [T.FACE]: '#6a584c', [T.STAIRS]: '#d8b57c', [T.BRIDGE]: '#9a6a3c' };
let base;
function terrain() {
  if (base) return base; const m = overworld(); base = document.createElement('canvas'); base.width = W; base.height = H; const x = base.getContext('2d'), im = x.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const o = m.obj[i]; let c = COL[m.ground[i]]; if (o === O.TREE) c = tone(c, -0.2); else if (o === O.DENSE) c = tone(c, -0.38); else if (o === O.PEAK) c = '#6e625c'; else if (m.height[i]) c = tone(c, 0.08 * m.height[i]); im.data.set([...rgb(c), 255], i * 4); }
  x.putImageData(im, 0, 0); return base;
}
/** Quest markers: ready quests point at whoever gave them, others at their goal. */
function marks() {
  const m = overworld(), out = [], at = (k) => { const p = PLACES[k] || m.entities.find((e) => e.id === k); return p && [p.x, p.y]; };
  for (const id of Object.keys(g.quests)) {
    if (g.quests[id] !== 'active') continue; const q = QUESTS[id];
    if (questReady(id, g)) { const t = Object.keys(TOWNS).find((k) => TOWNS[k].npcs.some((n) => n.quest?.(g) === id)); if (t) out.push([...at(t), '#7ee787']); } else for (const k of q.marks || []) if (!g.flags[k]) out.push([...at(k), q.main ? '#ffd76a' : '#a9d0ff']);
  }
  for (const t of tracker(g)) if (t.mark) out.push([...at(t.mark), '#ffd76a']); return out;
}
const pos = () => { const p = g.map === 'world' ? g : PLACES[g.map.split(':')[0]]; return [p.x, p.y]; };

export function drawMini(c) {
  const x = c.getContext('2d'), w = c.width, h = c.height, [px, py] = pos(), ox = Math.max(0, Math.min(W - w, px - (w >> 1))), oy = Math.max(0, Math.min(H - h, py - (h >> 1)));
  x.fillStyle = '#12162e'; x.fillRect(0, 0, w, h); x.drawImage(terrain(), -ox, -oy); x.fillStyle = '#12162e';
  for (let j = oy >> 2; j <= (oy + h) >> 2; j++) for (let i = ox >> 2; i <= (ox + w) >> 2; i++) if (g.seen[j * 60 + i] === '0') x.fillRect(i * 4 - ox, j * 4 - oy, 4, 4);
  for (const p of Object.values(PLACES)) if (seen(p.x, p.y)) { x.fillStyle = '#1b1226'; x.fillRect(p.x - ox - 2, p.y - oy - 2, 4, 4); x.fillStyle = p.kind === 'town' ? '#ffffff' : '#ff6b7a'; x.fillRect(p.x - ox - 1, p.y - oy - 1, 2, 2); }
  for (const [mx, my, col] of marks()) { const X = Math.max(2, Math.min(w - 3, mx - ox)), Y = Math.max(2, Math.min(h - 3, my - oy)); x.fillStyle = '#1b1226'; x.fillRect(X - 2, Y - 2, 5, 5); x.fillStyle = col; x.fillRect(X - 1, Y - 1, 3, 3); }
  x.fillStyle = '#1b1226'; x.fillRect(px - ox - 2, py - oy - 2, 5, 5); x.fillStyle = '#ff4fd0'; x.fillRect(px - ox - 1, py - oy - 1, 3, 3);
}
const seen = (x, y) => g.seen[(y >> 2) * 60 + (x >> 2)] === '1';

export function openMap() {
  return new Promise((res) => {
    const box = el('div', 'win map'), wrap = el('div', 'wrap'), c = el('canvas'), S = 4; c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(terrain(), 0, 0, W * S, H * S); x.fillStyle = '#12162e'; for (let j = 0; j < 40; j++) for (let i = 0; i < 60; i++) if (g.seen[j * 60 + i] === '0') x.fillRect(i * 4 * S, j * 4 * S, 4 * S, 4 * S);
    const dot = (X, Y, r, col) => { x.fillStyle = '#1b1226'; x.fillRect((X + 0.5) * S - r - 3, (Y + 0.5) * S - r - 3, r * 2 + 6, r * 2 + 6); x.fillStyle = col; x.fillRect((X + 0.5) * S - r, (Y + 0.5) * S - r, r * 2, r * 2); };
    for (const e of overworld().entities) if (seen(e.x, e.y)) { if (e.kind === 'waystone' && g.way.includes(e.place)) dot(e.x, e.y, 3, '#6fe6ff'); if (e.kind === 'camp') dot(e.x, e.y, 3, '#ff9a4a'); if (e.kind === 'shrine' && !g.flags[e.id]) dot(e.x, e.y, 3, '#d8a6ff'); if (e.kind === 'chest' && !g.flags[`c_${e.id}`] && Math.hypot(e.x - pos()[0], e.y - pos()[1]) < 14) dot(e.x, e.y, 3, '#ffe48a'); }
    for (const p of Object.values(PLACES)) if (seen(p.x, p.y)) { dot(p.x, p.y, 6, p.kind === 'town' ? '#ffffff' : '#ff6b7a'); const l = el('div', 'lbl', innerWidth <= 640 ? p.name.replace(/^The |Gravelmaw |Sunken |Drowned | Hollow| Cavern/g, '') : p.name); l.style.left = `${((p.x + 0.5) / W) * 100}%`; l.style.top = `${((p.y + (p.name === 'Crossways' ? -10 : 1)) / H) * 100}%`; wrap.append(l); }
    for (const [mx, my, col] of marks()) { x.strokeStyle = '#1b1226'; x.lineWidth = 9; x.strokeRect(mx * S - 12, my * S - 12, 28, 28); x.strokeStyle = col; x.lineWidth = 4; x.strokeRect(mx * S - 12, my * S - 12, 28, 28); }
    dot(...pos(), 5, '#ff4fd0'); wrap.prepend(c); box.append(wrap, el('div', 'key', '<span>Pink: you</span><span>White: town</span><span>Red: dungeon</span><span>Gold box: main quest</span><span>Blue box: side quest</span><span>Green box: turn in</span><span>Orange: campfire</span><span>Violet: standing stone</span>'));
    root.append(box); sfx('ok'); const close = () => { ui.pop(h); box.remove(); sfx('back'); res(); }, h = ui.push({ key(a, rep) { if (!rep && ['ok', 'back', 'map', 'menu', 'hop'].includes(a)) close(); } }); box.onclick = close;
  });
}
