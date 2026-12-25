/** A tiny pixel-art canvas: shapes with banded, dithered shading and automatic outlines. */
const cache = new Map();
export function rgb(hex) {
  let c = cache.get(hex);
  if (!c) { const n = parseInt(hex.slice(1), 16); c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; cache.set(hex, c); }
  return c;
}
const tones = new Map();
/** Lighter (k>0, toward warm) or darker (k<0, toward violet) version of a color. */
export function tone(hex, k) {
  const key = hex + k; let t = tones.get(key); if (t) return t;
  const [r, g, b] = rgb(hex), to = k > 0 ? [255, 246, 214] : [28, 16, 48], a = Math.abs(k);
  t = '#' + [r, g, b].map((v, i) => Math.round(v + (to[i] - v) * a).toString(16).padStart(2, '0')).join('');
  tones.set(key, t); return t;
}
const BANDS = [0.34, 0.16, 0, -0.2, -0.4];
const bayer = [[0, 0.5], [0.75, 0.25]];

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.ox = 0; this.oy = 0; }
  at(dx, dy) { this.ox = dx; this.oy = dy; return this; }
  set(x, y, c) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
  band(x, y, l, c) { // l: 1 lit .. -1 dark
    const v = (1 - l) * 2 + (bayer[(y + this.oy) & 1][(x + this.ox) & 1] - 0.4) * 0.55;
    return tone(c, BANDS[Math.max(0, Math.min(4, Math.round(v)))]);
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  /** Shaded ellipse, lit from the upper left. flat: single color */
  ell(cx, cy, rx, ry, c, flat = false) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / (rx + 0.3), ny = (y - cy) / (ry + 0.3), r = nx * nx + ny * ny; if (r > 1) continue;
      this.set(x, y, flat ? c : this.band(x, y, 0.32 - nx * 0.42 - ny * 0.72 - r * 0.25, c));
    }
    return this;
  }
  /** Shaded polygon. */
  poly(pts, c, flat = false) {
    const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      let inn = false; const px = x + 0.01, py = y + 0.01;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inn = !inn; }
      if (inn) this.set(x, y, flat ? c : this.band(x, y, 0.55 - ((x - x0) / (x1 - x0 + 1)) * 0.6 - ((y - y0) / (y1 - y0 + 1)) * 0.7, c));
    }
    return this;
  }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (t === 1) this.set(x, y, c); else this.rect(Math.round(x - (t - 1) / 2), Math.round(y - (t - 1) / 2), t, t, c); }
    return this;
  }
  /** Limb: thick line, lit on one side. */
  limb(x0, y0, x1, y1, c, t = 3) { this.line(x0, y0, x1, y1, tone(c, -0.2), t); this.line(x0 - 0.5, y0 - 0.5, x1 - 0.5, y1 - 0.5, c, Math.max(1, t - 1)); return this; }
  outline(c = '#1b1226') {
    const s = this.d.slice(), { w, h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!s[y * w + x]) { if ((x && s[y * w + x - 1]) || (x < w - 1 && s[y * w + x + 1]) || (y && s[(y - 1) * w + x]) || (y < h - 1 && s[(y + 1) * w + x])) this.d[y * w + x] = c; }
    return this;
  }
  flip() { for (let y = 0; y < this.h; y++) { const r = this.d.slice(y * this.w, (y + 1) * this.w).reverse(); for (let x = 0; x < this.w; x++) this.d[y * this.w + x] = r[x]; } return this; }
  recolor(fn) { this.d = this.d.map((c) => (c ? fn(c) : c)); return this; }
  canvas() {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h; const x = cv.getContext('2d'), im = x.createImageData(this.w, this.h);
    this.d.forEach((c, i) => { if (!c) return; const [r, g, b] = rgb(c); im.data.set([r, g, b, 255], i * 4); });
    x.putImageData(im, 0, 0); return cv;
  }
}
export function tinted(cv, color, alpha = 1) {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d');
  x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = alpha; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c;
}
export function flipped(cv) { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(cv, 0, 0); return c; }
