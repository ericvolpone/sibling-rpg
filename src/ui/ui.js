/** Windows, menus and dialogue. Everything that takes focus sits on one stack; the top one gets the input. */
import { sfx } from '../core/audio.js';
import { input } from '../core/input.js';

export const root = document.getElementById('ui');
const stack = [];
export const ui = { get busy() { return stack.length > 0; }, push(h) { stack.push(h); return h; }, pop(h) { const i = stack.indexOf(h); if (i >= 0) stack.splice(i, 1); }, handle(a, rep) { const t = stack[stack.length - 1]; if (t) t.key(a, rep); return !!t; } };

export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Copies a sprite canvas so it can live in the DOM. */
export function img(cv, scale = 1, cls = 'px') { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.className = cls; c.style.width = `${cv.width * scale}px`; c.style.height = `${cv.height * scale}px`; return c; }
export const bar = (v, max, cls) => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i></span>`;

/**
 * A selectable list. items: [{label, right, value, disabled, html, cls}]
 * Resolves with the chosen value, or null if cancelled. onMove(item, index) runs whenever the cursor moves.
 * foot: an element that shows the current item's desc, plus a button for its act ("Equip", "Use").
 * read: on touch, the first tap only highlights and describes; tap again (or the button) to do it. armed: a value that counts as already read.
 * ref: gets done(value), so buttons outside the list can close it.
 */
export function list(items, { cols = 1, parent = root, cls = '', title = '', cancel = true, start = 0, onMove, onKey, keep = false, foot = null, read = !!foot, armed, ref = {} } = {}) {
  return new Promise((res) => {
    const box = el('div', `win list ${cls}`); if (title) box.append(el('div', 'title', title));
    const grid = el('div', 'items'); grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`; box.append(grid);
    let at = Math.max(0, Math.min(start, items.length - 1)), shut = null, kind = '', ready = armed !== undefined && items[at]?.value === armed ? at : -1;
    const rows = items.map((it, i) => {
      const b = el('button', `item ${it.disabled ? 'off' : ''} ${it.cls || ''}`, it.html ?? `<span>${esc(it.label)}</span>${it.right !== undefined ? `<em>${esc(it.right)}</em>` : ''}`);
      b.type = 'button'; b.tabIndex = -1; if (it.icon) b.prepend(it.icon); if (it.before) grid.append(el('div', 'sect', it.before)); b.addEventListener('pointerdown', (e) => { kind = e.pointerType; });
      b.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && at !== i && stackTop() === h) move(i); }); // only a mouse that really moved
      b.addEventListener('click', () => { if (stackTop() !== h) return; const first = read && ready !== i && (kind !== 'mouse' || input.touch); if (at !== i || first) move(i); ready = i; if (!first) choose(); });
      grid.append(b); return b;
    });
    if (!items.length) grid.append(el('div', 'item off', 'Nothing here yet.'));
    if (cancel && (input.touch || cls.includes('closable'))) { const x = el('button', 'close', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => stackTop() === h && done(null)); if (parent.classList.contains('main')) { parent.append(x); shut = x; } else box.append(x); }
    const stackTop = () => stack[stack.length - 1];
    const move = (i, quiet) => { rows[at]?.classList.remove('on'); at = i; rows[at]?.classList.add('on'); rows[at]?.scrollIntoView({ block: 'nearest' }); if (!quiet) sfx('move'); if (!items[at]) return;
      if (foot) { const it = items[at]; foot.innerHTML = `<div class="fd">${it.desc || ''}</div>`; if (it.act) { const b = el('button', `gobtn ${it.disabled ? 'off' : ''}`, it.act); b.type = 'button'; b.addEventListener('click', () => stackTop() === h && choose()); foot.append(b); } }
      onMove?.(items[at], at, box); };
    const done = (v) => { sfx(v === null ? 'back' : 'ok'); ui.pop(h); if (!keep) box.remove(); shut?.remove(); res(v); };
    const choose = () => { const it = items[at]; if (!it) return; if (it.idle) return; if (it.disabled) { sfx('no'); if (it.why) toast(it.why); return; } done(it.value ?? it.label); };
    const h = ui.push({ key(a, rep) {
      const n = items.length; if (onKey?.(a, items[at], done)) return;
      if (a === 'ok' || a === 'hop') { if (!rep) choose(); } else if (a === 'back' || a === 'menu') { if (cancel && !rep) done(null); } else if (n) {
        if (a === 'down') move(at + cols < n ? at + cols : at % cols); if (a === 'up') move(at - cols >= 0 ? at - cols : Math.min(n - 1, Math.floor((n - 1 - (at % cols)) / cols) * cols + (at % cols)));
        if (cols > 1 || !onKey) { if (a === 'right') move((at + 1) % n); if (a === 'left') move((at + n - 1) % n); }
      }
    } });
    box.h = h; ref.done = done; parent.append(box); move(Math.max(0, at), true); requestAnimationFrame(() => rows[at]?.scrollIntoView({ block: 'nearest' }));
  });
}

/** Dialogue. text may be a string or a list of pages. */
export async function say(name, text, { face } = {}) {
  const box = el('div', 'win say'); if (face) box.append(img(face, 2, 'px face'));
  const body = el('div', 'body'); if (name) body.append(el('div', 'name', esc(name))); const p = el('p'); body.append(p); box.append(body, el('div', 'next', '▼')); root.append(box);
  for (const page of [].concat(text)) {
    await new Promise((res) => {
      let n = 0, t = setInterval(() => { n += 2; p.textContent = page.slice(0, n); if (n % 6 === 0) sfx('talk'); if (n >= page.length) stop(); }, 24);
      const stop = () => { clearInterval(t); t = null; p.textContent = page; box.classList.add('done'); };
      box.classList.remove('done'); p.textContent = '';
      const go = () => { if (t) return stop(); ui.pop(h); box.onclick = null; sfx('move'); res(); };
      const h = ui.push({ key(a, rep) { if (!rep && ['ok', 'hop', 'back'].includes(a)) go(); } }); box.onclick = go;
    });
  }
  box.remove();
}
export async function ask(name, text, options, o = {}) {
  const pages = [].concat(text), last = pages.pop(); if (pages.length) await say(name, pages, o);
  const box = el('div', 'win say done'); if (o.face) box.append(img(o.face, 2, 'px face'));
  const body = el('div', 'body'); if (name) body.append(el('div', 'name', esc(name))); body.append(el('p', '', esc(last))); box.append(body); root.append(box);
  const v = await list(options.map((x) => (typeof x === 'string' ? { label: x } : x)), { cls: 'choice', cancel: o.cancel ?? true }); box.remove(); return v;
}

const toasts = el('div'); toasts.id = 'toasts'; root.append(toasts);
export function toast(html, cls = '') { if (!cls) for (const t of document.querySelectorAll('.toast')) if (t.dataset.k === html) t.remove(); const t = el('div', `toast ${cls}`, html); t.dataset.k = html; toasts.append(t); while (toasts.children.length > 5) toasts.firstChild.remove(); setTimeout(() => t.classList.add('out'), 2600 + html.length * 18); setTimeout(() => t.remove(), 3100 + html.length * 18); }
let ban; export const bannerUp = () => !!ban?.isConnected;
export function banner(title, sub = '', cls = '') { ban?.remove(); const b = (ban = el('div', `banner ${cls}`, `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`)); root.append(b); setTimeout(() => b.remove(), 3400); }

/** Dress the whole interface as Modern or Retro. */
export const skin = (style) => document.body.classList.toggle('modern', style !== 'retro');

/** A row of small filter buttons. */
export function chips(labels, on, pick) { const d = el('div', 'chips'); labels.forEach((l, i) => { const b = el('button', `chip ${i === on ? 'on' : ''}`, l); b.type = 'button'; b.addEventListener('click', () => pick(i)); d.append(b); }); return d; }

const veil = document.getElementById('veil');
export async function fade(on, ms = 260) { veil.style.transitionDuration = `${ms}ms`; veil.classList.toggle('on', on); await wait(ms + 20); }
export async function battleWipe() { veil.className = 'wipe'; await wait(620); veil.className = 'on'; }
