/** The low-res canvas. One art pixel is `zoom` device pixels; css() converts canvas pixels to page pixels. */
export const cv = document.getElementById('game'), ctx = cv.getContext('2d');
export const view = { w: 0, h: 0, zoom: 1, css: 1, target: 236 };
export function fit(target = view.target) {
  view.target = target; const d = devicePixelRatio || 1, W = innerWidth * d, H = innerHeight * d;
  view.zoom = Math.max(1, Math.round(Math.min(H / target, W / (target * 0.92))));
  view.w = Math.ceil(W / view.zoom); view.h = Math.ceil(H / view.zoom); view.css = view.zoom / d;
  cv.width = view.w; cv.height = view.h; cv.style.width = `${view.w * view.css}px`; cv.style.height = `${view.h * view.css}px`; ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', () => fit());
