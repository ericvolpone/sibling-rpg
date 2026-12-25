/** Keyboard and touch, reduced to a handful of named actions. */
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', KeyE: 'ok', KeyZ: 'ok', Escape: 'back', KeyX: 'back', Backspace: 'back', Space: 'hop', KeyM: 'map', Tab: 'menu', KeyC: 'menu', KeyI: 'menu', KeyQ: 'auto', ShiftLeft: 'run', ShiftRight: 'run' };
export const input = { held: new Set(), order: [], touch: matchMedia('(pointer: coarse)').matches, onPress: () => {}, onAny: () => {} };
export const direction = () => input.order[input.order.length - 1] || null;
const DIR = ['up', 'down', 'left', 'right'];

export function press(a, repeat = false) {
  input.onAny();
  if (!repeat) { input.held.add(a); if (DIR.includes(a)) { input.order = input.order.filter((d) => d !== a); input.order.push(a); } }
  input.onPress(a, repeat);
}
export function release(a) { input.held.delete(a); input.order = input.order.filter((d) => d !== a); }
export function releaseAll() { input.held.clear(); input.order = []; }

addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (!a || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); press(a, e.repeat); });
addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) release(a); });
addEventListener('blur', releaseAll);
addEventListener('pointerdown', () => input.onAny());

/** On-screen controls for phones and tablets. */
export function touchControls(root) {
  if (!input.touch) return; document.body.classList.add('touch');
  const el = document.createElement('div'); el.id = 'pad';
  el.innerHTML = '<div class="stick" aria-label="Move"><i></i></div><div class="btns"><button data-a="menu">Menu</button><button data-a="map">Map</button><button data-a="hop">Hop</button><button data-a="ok">Act</button></div>';
  root.append(el);
  const stick = el.querySelector('.stick'), knob = stick.firstChild; let cur = null, id = null;
  const set = (d) => { if (d === cur) return; if (cur) release(cur); cur = d; if (d) press(d); };
  const move = (e) => { if (e.pointerId !== id) return; const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, m = Math.hypot(x, y), k = Math.min(1, 34 / (m || 1)); knob.style.transform = `translate(${x * k}px,${y * k}px)`; set(m < 12 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'); };
  const up = (e) => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; set(null); };
  stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); }); stick.addEventListener('pointermove', move); stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
  el.querySelectorAll('button').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.a); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => release(b.dataset.a)); });
}
