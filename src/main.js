import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/pixelify-sans/latin-700.css';
import './style.css';
import { fit } from './core/view.js';
import { input, touchControls } from './core/input.js';
import { unlock } from './core/audio.js';
import * as state from './core/state.js';
import { ui, fade, root, skin, say } from './ui/ui.js';
import { field, setBattle } from './scenes/field.js';
import { battle, scene, updateBattle, drawBattle } from './scenes/battle.js';
import { title, runTitle, drawTitle, intro } from './scenes/title.js';
import { openMenu } from './scenes/menu.js';
import { openMap } from './scenes/map.js';
import { autos } from './scenes/tale.js';
import { icon } from './art/icons.js';

fit(); skin(state.opts.style); touchControls(document.body);
document.querySelectorAll('#pad button').forEach((b) => b.insertAdjacentHTML('afterbegin', icon({ menu: 'bag', map: 'map', hop: 'run', ok: 'talk' }[b.dataset.a], 24))); // Retro hides these
 setBattle(battle);
input.onAny = unlock;
input.onPress = (a, rep) => {
  if (ui.handle(a, rep) || rep || !field.on || scene.on || field.locked) return;
  if (a === 'ok') field.act(); else if (a === 'hop') field.hop(); else if (a === 'map' && !field.move) mapKey(); else if ((a === 'menu' || a === 'back') && !field.move) menu();
};
async function mapKey() { if (!field.map.delve || (await field.stuck()) === 'map') openMap(); }
async function menu() { field.locked = true; const r = await openMenu(); field.locked = false; field.sync(); if (r === 'title') { await fade(true); field.on = false; document.getElementById('hud').hidden = true; start(); } }

async function start() {
  fade(false, 500); const fresh = await runTitle(), g = state.g; await fade(true); await field.enter(g.map, g.x, g.y, g.dir); state.save(); await fade(false, 500); if (g.flags.newTalents) { field.locked = true; await say('', ['Talents have changed! Each sibling now has a web of them, and every ability is learned there.', 'All your talent points are back, plus 2 more each. Open the menu, pick Talents, and either choose a ready-made build or make your own.']); delete g.flags.newTalents; state.save(); field.locked = false; } if (fresh) { field.locked = true; await intro(g.hero); field.locked = false; } await autos();
}
let then = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - then) / 1000); then = now; const busy = ui.busy || scene.on || title.on; document.body.classList.toggle('modal', busy);
  if (title.on || !field.on) drawTitle(dt); else if (scene.on) { updateBattle(dt); drawBattle(); } else { field.update(dt); field.draw(); }
  requestAnimationFrame(frame);
}
document.fonts.load("400 20px 'Jersey 15'").finally(() => { requestAnimationFrame(frame); start(); });
addEventListener('pagehide', () => { if (field.on && !scene.on && !field.locked) state.save(); });
if (import.meta.env.DEV) import('./dev.js');
