/** People: field walkers (16x24), battle fighters (64x60) and portraits (56x56), all from one "look". */
import { Pix, tone, flipped } from './pix.js';
import { WEAPONS, OUTFITS } from './outfits.js';

export const LOOKS = {
  eric: { skin: '#e6b08a', hair: '#3b2519', hairStyle: 'short', beard: 1, shades: true, top: '#2c2b36', bottom: '#3c5688', print: '#d8d4c8', pauldron: '#b98a4a', belt: '#6a4526', broad: 1 },
  shane: { skin: '#e8b892', hair: '#6a4a38', hairStyle: 'bald', stubble: true, glasses: true, top: '#2b3a6b', shirt: '#eceaf2', trim: '#e0b354', bottom: '#8a6b4c', coat: true, belt: '#2a2026' },
  melissa: { skin: '#eab892', hair: '#5a3522', hairStyle: 'long', top: '#8d2546', bottom: '#2a2433', skirt: true, floral: ['#e8697e', '#c79ae0', '#f3efe6'], necklace: '#f0c64a', topGlasses: true, bracelet: '#d8574a' },
};
/** A sibling's look with their armor on. */
const worn = new Map();
export function outfit(id, gear) { const a = gear?.armor; if (!a || !OUTFITS[a]) return LOOKS[id]; let L = worn.get(a); if (!L) worn.set(a, (L = { ...LOOKS[id], ...OUTFITS[a] })); return L; }
const EYE = '#241a2c';

// ---------------------------------------------------------------- field walkers
const walkers = new Map();
/** Returns {down:[4], up:[4], left:[4], right:[4]} canvases. */
export function walker(key, look) {
  let w = walkers.get(key); if (w) return w;
  const side = [0, 1, 0, 2].map((f) => walk(look, 'side', f).outline().canvas());
  w = { down: [0, 1, 0, 2].map((f) => walk(look, 'down', f).outline().canvas()), up: [0, 1, 0, 2].map((f) => walk(look, 'up', f).outline().canvas()), left: side, right: side.map(flipped) };
  walkers.set(key, w); return w;
}
function walk(L, dir, f) {
  const p = new Pix(18, 26), kid = L.kid ? 3 : 0, bob = f ? 1 : 0, S = L.skin, H = L.hair, sd = tone(S, -0.2);
  p.at(1, 1 + kid);
  const legs = (x, lift) => { p.rect(x, 19, 3, 4 - lift - kid / 3, tone(L.bottom, -0.05)).rect(x, 22 - lift - (kid ? 1 : 0), 3, 1, '#3a2a24'); };
  const ty = 11 + (f ? 0 : 0);
  // legs
  if (L.skirt) { legs(5, f === 1 ? 1 : 0); legs(8, f === 2 ? 1 : 0); }
  else if (dir === 'side') { if (f === 0) { legs(6, 0); legs(7, 0); } else { legs(4, f === 1 ? 0 : 1); legs(9, f === 1 ? 1 : 0); } } else { legs(4, f === 1 ? 1 : 0); legs(9, f === 2 ? 1 : 0); }
  p.at(1, 1 + kid + (f ? -1 : 0));
  // torso
  const bw = dir === 'side' ? 6 : L.broad ? 10 : 8, bx = 8 - bw / 2;
  p.rect(bx, ty, bw, 8, L.top); p.rect(bx + bw - 1, ty, 1, 8, tone(L.top, -0.25)); p.rect(bx, ty, 1, 4, tone(L.top, 0.16));
  if (L.coat) { p.rect(bx, ty + 7, bw, 4, L.top); p.rect(bx + bw - 1, ty + 7, 1, 4, tone(L.top, -0.25)); if (dir === 'down') { p.rect(7, ty, 2, 6, L.shirt).rect(6, ty, 1, 9, L.trim).rect(9, ty, 1, 9, L.trim); } else if (dir === 'side') p.rect(bx, ty, 1, 10, L.trim); else p.rect(8, ty + 6, 1, 5, tone(L.top, -0.3)); } else if (L.belt) p.rect(bx, ty + 7, bw, 1, L.belt);
  if (L.skirt) { for (let j = 0; j < 5; j++) p.rect(bx - (j > 2 ? 1 : 0), ty + 6 + j, bw + (j > 2 ? 2 : 0), 1, j === 4 ? tone(L.bottom, -0.2) : L.bottom); if (L.floral) [[4, 7], [7, 9], [10, 7], [5, 10], [9, 10]].forEach(([x, y], k) => { if (x >= bx && x <= bx + bw) p.set(x, ty + y, L.floral[k % 3]); }); }
  if (L.print && dir === 'down') p.rect(6, ty + 2, 4, 1, L.print).rect(6, ty + 4, 4, 1, tone(L.print, -0.2));
  if (L.pauldron) { if (dir !== 'side') p.rect(bx - 1, ty, 2, 2, L.pauldron).rect(bx + bw - 1, ty, 2, 2, L.pauldron); else p.rect(6, ty, 4, 2, L.pauldron); }
  if (L.necklace && dir === 'down') p.set(7, ty, L.necklace).set(8, ty + 1, L.necklace);
  // arms
  if (L.cape && dir === 'up') p.rect(bx, ty + 1, bw, 9, L.cape).rect(bx + bw - 1, ty + 1, 1, 9, tone(L.cape, -0.25)); if (L.gem && dir === 'down') p.rect(7, ty + 3, 2, 2, L.gem); if (L.fur) p.rect(bx - 1, ty, bw + 2, 2, L.fur); if (L.tie && dir === 'down') p.rect(7, ty, 2, 6, L.tie);
  const sleeve = L.sleeve ? L.sleeve : L.coat ? L.top : L.skirt || L.broad ? S : tone(L.top, -0.1), sw = f === 1 ? 1 : f === 2 ? -1 : 0;
  if (dir === 'side') { p.rect(7 + sw, ty + 2, 2, 5, tone(sleeve, -0.12)).rect(7 + sw, ty + 6, 2, 2, S); }
  else { p.rect(bx - 1, ty + 2, 1, 5 + (sw > 0 ? 1 : 0), sleeve).rect(bx + bw, ty + 2, 1, 5 + (sw < 0 ? 1 : 0), tone(sleeve, -0.15)); p.set(bx - 1, ty + 7, S).set(bx + bw, ty + 7, sd); }
  // head
  if (L.hairStyle === 'long' && dir === 'down') p.rect(3, 5, 10, 10, tone(H, -0.2));
  p.ell(7.5, 6.5, 4.6, 5, S);
  hairField(p, L, dir);
  if (dir === 'down') {
    p.rect(5, 7, 1, 2, EYE).rect(10, 7, 1, 2, EYE);
    if (L.glasses) p.rect(4, 6, 3, 1, EYE).rect(9, 6, 3, 1, EYE).rect(4, 9, 3, 1, EYE).rect(9, 9, 3, 1, EYE).set(4, 7, EYE).set(4, 8, EYE).set(6, 7, '#dff1ff').set(9, 7, '#dff1ff').set(11, 7, EYE).set(11, 8, EYE).rect(7, 7, 2, 1, EYE).set(5, 7, '#dff1ff').set(10, 7, '#dff1ff').set(5, 8, EYE).set(10, 8, EYE);
    if (L.beard) { p.rect(4, 9, 1, 2, H).rect(11, 9, 1, 2, H).rect(5, 10, 6, 2, H).rect(7, 10, 2, 1, tone(S, -0.35)); if (L.beard > 1) p.rect(5, 12, 6, L.beard - 1, H); }
    if (L.stubble) p.rect(5, 11, 6, 1, tone(S, -0.28));
  } else if (dir === 'side') {
    p.rect(4, 7, 1, 2, EYE); p.set(2, 8, S);
    if (L.glasses) p.rect(3, 6, 3, 1, EYE).rect(3, 9, 3, 1, EYE).set(3, 7, '#dff1ff').set(3, 8, EYE).set(5, 7, '#dff1ff').set(5, 8, EYE).rect(6, 7, 3, 1, EYE);
    if (L.beard) { p.rect(3, 10, 6, 2, H).rect(8, 8, 1, 3, H); if (L.beard > 1) p.rect(3, 12, 4, L.beard - 1, H); }
    if (L.stubble) p.rect(4, 11, 4, 1, tone(S, -0.28));
  }
  if (L.shades) dir === 'up' ? p.rect(4, 2, 8, 1, '#15131c') : dir === 'side' ? p.rect(3, 2, 6, 2, '#15131c').set(4, 2, '#8fc6e8') : p.rect(4, 2, 3, 2, '#15131c').rect(9, 2, 3, 2, '#15131c').rect(7, 2, 2, 1, '#15131c').set(5, 2, '#8fc6e8').set(10, 2, '#8fc6e8');
  if (L.topGlasses && dir !== 'up') p.rect(5, 1, 6, 1, '#1d1822').set(6, 1, '#cfe3ee').set(9, 1, '#cfe3ee');
  p.at(0, 0); return p;
}
function hairField(p, L, dir) {
  const H = L.hair, h2 = tone(H, 0.2), hd = tone(H, -0.25), st = L.hairStyle;
  if (st === 'bald') { p.rect(6, 2, 2, 1, tone(L.skin, 0.4)); if (dir !== 'down') p.rect(dir === 'up' ? 4 : 9, 8, dir === 'up' ? 8 : 3, 2, tone(L.skin, -0.18)); if (L.beard) return; return; }
  if (st === 'hat') { p.rect(3, 4, 10, 1, hd).rect(1, 4, 14, 1, tone(L.top, -0.3)).rect(4, 0, 8, 4, L.top).rect(4, 0, 8, 1, tone(L.top, 0.2)).rect(4, 3, 8, 1, tone(L.top, -0.4)); if (dir === 'up') p.rect(3, 5, 10, 5, H); else p.rect(3, 5, 1, 4, H).rect(12, 5, 1, 4, H); return; }
  if (dir === 'up') { p.ell(7.5, 6, 5, 5.2, H); if (st === 'long') { p.rect(3, 6, 10, 9, H).rect(4, 15, 8, 1, hd).rect(6, 7, 1, 7, h2).rect(10, 7, 1, 7, hd); } if (st === 'bun') p.ell(7.5, 1.5, 2.6, 2.2, H); return; }
  p.rect(4, 1, 8, 3, H).rect(3, 3, 10, 2, H).rect(5, 1, 4, 1, h2);
  if (dir === 'down') { p.set(3, 5, H).set(12, 5, H).set(3, 6, H).set(12, 6, H); if (st === 'long') p.rect(2, 5, 2, 9, H).rect(12, 5, 2, 9, H).rect(2, 6, 1, 6, h2).rect(5, 5, 2, 1, H); if (st === 'short') p.set(4, 5, H).set(11, 5, H); }
  else { p.rect(8, 3, 5, 5, H).rect(9, 8, 3, 1, H); if (st === 'long') p.rect(9, 5, 5, 10, H).rect(10, 15, 3, 1, hd).rect(12, 6, 1, 8, hd).rect(10, 6, 1, 6, h2); }
  if (st === 'bun') p.ell(dir === 'side' ? 11.5 : 7.5, 0.8, 2.6, 2.2, H);
}

// ---------------------------------------------------------------- battle fighters (face left)
const fighters = new Map();
export function fighter(id, pose, gear) {
  const k = `${id}${pose}${gear?.weapon}${gear?.armor}`; let c = fighters.get(k); if (!c) fighters.set(k, (c = fight(id, pose, gear).outline().canvas())); return c;
}
const POSE = { // body lean, bob, weapon hand, off hand
  idle0: [0, 0, 17, 36, 41, 36], idle1: [0, 1, 17, 37, 41, 37], ready: [-1, 0, 15, 32, 40, 34],
  wind: [3, 0, 40, 20, 38, 34], attack: [-5, 1, 7, 33, 36, 36], cast: [-1, -1, 12, 18, 40, 24],
  hurt: [5, 2, 24, 38, 42, 30], win: [0, -1, 17, 9, 41, 36], weak: [2, 6, 18, 44, 40, 45],
};
function fight(id, pose, gear) {
  const L = outfit(id, gear), W = WEAPONS[gear?.weapon] || WEAPONS[{ eric: 'sword1', shane: 'wand3', melissa: 'bow1' }[id]], p = new Pix(88, 76).at(16, 14), [lean, bob, hx, hy, ox, oy] = POSE[pose] || POSE.idle0;
  const S = L.skin, b = L.broad || 0, sit = pose === 'weak' ? 4 : 0;
  const bx = 29 + lean, by = 28 + bob; // chest center
  const sleeve = L.sleeve || (L.coat ? L.top : S);
  const shL = [bx - 6 - b, by - 4], shR = [bx + 6 + b, by - 4];
  // behind: cape, hair, coat tails, quiver
  if (L.cape) { const sw = pose === 'attack' ? 7 : pose === 'wind' ? -2 : 0; p.poly([[bx - 5, by - 7], [bx + 8, by - 8], [bx + 15 + sw, by + 8], [bx + 17 + sw, 54], [bx + 6, 56], [bx - 4, 52]], tone(L.cape, -0.1)).line(bx + 12 + sw / 2, by + 2, bx + 13 + sw, 53, tone(L.cape, -0.35)); }
  if (id === 'melissa') { p.poly([[bx - 2, by - 20], [bx + 9, by - 18], [bx + 13, by - 6], [bx + 12 + (pose === 'attack' ? 4 : 0), by + 5], [bx + 5, by + 3], [bx, by - 8]], L.hair); p.limb(bx + 9, by - 9, bx + 5, by + 8, '#7a4a2a', 4); for (const d of [0, 2, 4]) p.line(bx + 8 + d, by - 11, bx + 9 + d, by - 15, ['#e8e2d0', '#d8574a', '#e8e2d0'][d / 2], 1); }
  if (L.coat) p.poly([[bx - 6, by + 6], [bx + 8, by + 4], [bx + 12 - lean, 52], [bx + 3, 54], [bx - 8, 52]], tone(L.top, -0.12));
  // legs
  const foot = 57, hipY = by + 13;
  const leg = (x0, x1, c) => { p.limb(x0, hipY, x1, foot - 3, c, 5); p.rect(x1 - 5, foot - 2, 7, 3, '#4a3024').rect(x1 - 5, foot - 2, 6, 1, '#6d4a34'); };
  if (L.skirt) { leg(bx + 3, 33, tone(S, -0.12)); leg(bx - 3, 25, S); p.rect(21, foot - 7, 5, 5, '#5a3826').rect(30, foot - 7, 5, 5, '#4a2e20'); const hem = L.gown ? 27 : 21, hw = L.gown ? 13 : 11; p.poly([[bx - 6, by + 7], [bx + 6, by + 7], [bx + hw, by + hem], [bx - hw, by + hem]], L.bottom); if (L.trimHem) p.line(bx - hw + 1, by + hem - 1, bx + hw - 1, by + hem - 1, L.trimHem, 2); for (let k = 0; k < (L.gown ? 20 : 15); k++) { const fx = bx - 8 + ((k * 7) % 17), fy = by + 9 + ((k * 5) % (hem - 10)); if (p.get(fx, fy)) { p.set(fx, fy, L.floral[k % 3]).set(fx + 1, fy, L.floral[k % 3]); if (k % 2) p.set(fx, fy + 1, tone(L.floral[k % 3], -0.2)); } } }
  else { leg(bx + 4, 35 + sit, tone(L.bottom, -0.18)); leg(bx - 4, 23 - (pose === 'attack' ? 4 : 0), L.bottom); }
  // off arm behind torso (shield for Eric)
  p.limb(shR[0], shR[1] + 1, ox - 3 + lean, oy, tone(sleeve, -0.15), 4 + b); p.ell(ox - 3 + lean, oy + 1, 2, 2, S);
  // torso
  p.poly([[bx - 7 - b, by - 7], [bx + 7 + b, by - 7], [bx + 7, by + 9], [bx - 7, by + 9]], L.top);
  p.ell(shL[0] + 1, by - 5, 3 + b, 3, L.top).ell(shR[0] - 1, by - 5, 3 + b, 3, tone(L.top, -0.15));
  if (L.belt) p.rect(bx - 7, by + 8, 14, 2, L.belt).rect(bx - 4, by + 8, 3, 2, '#e6c65a');
  if (L.print) { for (const [y, w] of [[-3, 7], [0, 8], [3, 7]]) for (let x = 0; x < w; x++) if ((x + y) % 4) p.rect(bx - 5 + x, by + y - 1, 1, 2, x % 3 ? L.print : tone(L.print, -0.2)); }
  if (L.coat) { p.poly([[bx - 4, by - 7], [bx + 2, by - 7], [bx - 1, by + 8], [bx - 3, by + 8]], L.shirt); p.line(bx - 5, by - 7, bx - 4, by + 9, L.trim, 1).line(bx + 3, by - 7, bx, by + 9, L.trim, 1).rect(bx - 2, by - 5, 1, 9, '#3f6fb0').rect(bx + 4, by - 2, 2, 1, L.trim); p.poly([[bx - 7, by + 8], [bx - 3, by + 8], [bx - 6, 51], [bx - 11, 50]], L.top).line(bx - 3, by + 9, bx - 6, 50, L.trim); }
  if (L.studs) for (const [x, y] of [[-5, -4], [-1, -4], [3, -4], [-4, 0], [0, 0], [4, 0], [-5, 4], [-1, 4], [3, 4]]) p.rect(bx + x, by + y, 2, 1, L.studs).set(bx + x, by + y + 1, tone(L.studs, -0.4));
  if (L.mail) for (let y = -6; y < 8; y++) for (let x = -8; x < 9; x++) if ((x + (y & 1) * 2) % 4 === 0 && p.get(bx + x, by + y)) p.set(bx + x, by + y, L.mail);
  if (L.plate) { p.poly([[bx - 7, by - 6], [bx, by - 4], [bx - 1, by + 4], [bx - 6, by + 2]], L.plate).poly([[bx + 1, by - 4], [bx + 7, by - 6], [bx + 6, by + 2], [bx, by + 4]], tone(L.plate, -0.15)).rect(bx - 6, by + 5, 12, 1, tone(L.plate, 0.3)); }
  if (L.sash) p.line(bx - 6, by - 6, bx + 5, by + 7, L.sash, 3).line(bx - 5, by - 5, bx + 4, by + 6, '#d8b84a', 1);
  if (L.gem) p.ell(bx - 1, by - 1, 2.6, 3, L.gem).set(bx - 2, by - 2, '#fff6c8').line(bx - 6, by + 3, bx - 3, by + 1, L.gem).line(bx + 4, by + 3, bx + 1, by + 1, L.gem);
  if (L.vest) p.poly([[bx - 4, by - 7], [bx + 2, by - 7], [bx - 1, by - 1]], L.vest);
  if (L.tie) p.poly([[bx - 5, by - 8], [bx - 1, by - 6], [bx - 4, by - 4]], '#ffffff', true).poly([[bx + 3, by - 8], [bx - 1, by - 6], [bx + 2, by - 4]], '#e3e1ee', true).rect(bx - 2, by - 6, 2, L.vest ? 5 : 11, L.tie);
  if (L.buttons) p.set(bx - 1, by + 1, L.buttons).set(bx - 1, by + 4, L.buttons).set(bx - 1, by + 7, L.buttons).line(bx + 1, by + 3, bx + 5, by + 2, L.buttons);
  if (L.runes) for (const [x, y] of [[-6, -2], [-6, 3], [5, 0], [5, 5], [-7, 12], [-8, 17]]) p.rect(bx + x, by + y, 1, 3, L.runes).set(bx + x + 1, by + y + 1, L.runes);
  if (L.leaves) for (const [x, y] of [[-6, -6], [-2, -5], [3, -6], [6, -5], [-5, 6], [0, 7], [4, 6]]) p.rect(bx + x, by + y, 2, 2, L.leaves).set(bx + x + 1, by + y + 1, tone(L.leaves, -0.3));
  if (L.necklace) p.line(bx - 4, by - 7, bx - 1, by - 2, L.necklace).line(bx + 3, by - 7, bx - 1, by - 2, L.necklace).rect(bx - 2, by - 2, 2, 2, '#3fae9a');
  if (id === 'melissa') p.rect(bx - 5, by - 8, 3, 2, S).rect(bx + 1, by - 8, 4, 2, S);
  // head
  const cx = bx - 1 + (pose === 'hurt' ? 1 : 0), cy = by - 17;
  p.rect(cx - 2, cy + 7, 5, 4, tone(S, -0.2)); p.ell(cx, cy, 8, 9, S); p.ell(cx + 5, cy + 1, 1.6, 2.2, tone(S, -0.1));
  head(p, L, cx, cy, pose === 'hurt' || pose === 'weak', pose === 'win');
  // front arm + weapon
  const wx = hx + lean, wy = hy;
  if (id === 'eric') { shield(p, ox - 1 + lean, oy + 1, L.shield); weapon(p, id, pose, wx, wy, W); }
  else weapon(p, id, pose, wx, wy, W);
  p.limb(shL[0], shL[1] + 1, wx, wy, sleeve, 4 + b); p.ell(wx, wy, 2.2, 2.2, S);
  if (L.coat) p.limb(shL[0] + (wx - shL[0]) * 0.72, shL[1] + 1 + (wy - shL[1]) * 0.72, shL[0] + (wx - shL[0]) * 0.8, shL[1] + 1 + (wy - shL[1]) * 0.8, L.trim, 4);
  if (L.pauldron) p.ell(shL[0], shL[1], 5, 4, L.pauldron).ell(shR[0], shR[1], 4, 3.4, tone(L.pauldron, -0.15)).set(shL[0] - 1, shL[1] - 1, '#fff2c0');
  if (L.collar) p.ell(bx, by - 7, 8, 2.6, L.collar); if (L.fur) for (let k = -8; k < 9; k += 2) p.ell(bx + k, by - 6 + (k % 4 ? 1 : 0), 2, 2.2, L.fur);
  if (L.bracelet) p.rect(Math.round(wx) - 1, Math.round(wy) - 2, 3, 1, L.bracelet);
  return p.at(0, 0);
}
export const FIGHTER_ANCHOR = [45, 74]; // feet
function shield(p, x, y, [rim, face, mark] = ['#a8763e', '#3c5688', '#e6c65a']) { p.ell(x + 3, y, 7, 9, rim).ell(x + 3, y, 5, 7, face).rect(x + 2, y - 6, 2, 12, mark).rect(x - 2, y - 1, 10, 2, mark).ell(x + 3, y, 1.6, 1.6, tone(mark, 0.5), true); }
function weapon(p, id, pose, x, y, W) {
  if (id === 'eric') {
    const a = ({ idle0: [-6, -15], idle1: [-6, -15], ready: [-9, -14], wind: [10, -15], attack: [-9, 4], cast: [-3, -17], hurt: [-12, 8], win: [-2, -11], weak: [-9, 12] }[pose] || [-6, -15]).map((v) => v * W.len);
    const ex = x + a[0], ey = y + a[1], n = Math.hypot(...a), px = -a[1] / n, py = a[0] / n, t = W.wide ? 5 : 4, bend = W.curve ? 3 : 0, mx = (x + ex) / 2 + px * bend, my = (y + ey) / 2 + py * bend;
    if (W.glow) p.line(x + a[0] * 0.3, y + a[1] * 0.3, ex, ey, W.glow, t + 2);
    p.line(x, y, mx, my, W.blade, t).line(mx, my, ex, ey, W.blade, t).line(x + px * 0.6, y + py * 0.6, mx + px * 0.6, my + py * 0.6, W.edge, W.wide ? 3 : 2).line(mx + px * 0.6, my + py * 0.6, ex, ey, W.edge, 2).set(ex, ey, '#ffffff');
    const gx = x + (a[0] / n) * 3, gy = y + (a[1] / n) * 3, gw = W.wide ? 5 : 4; p.line(gx - px * gw, gy - py * gw, gx + px * gw, gy + py * gw, W.guard, 2);
  } else if (id === 'shane') {
    const a = ({ attack: [-7, -3], cast: [-5, -10], wind: [6, -9], win: [-3, -8], hurt: [-6, 6], weak: [-8, 4] }[pose] || [-6, -8]).map((v) => v * W.len), ex = x + a[0], ey = y + a[1];
    p.line(x, y, ex, ey, W.stick, 2).set(x + a[0] * 0.4, y + a[1] * 0.4, W.band).set(x + a[0] * 0.4 + 1, y + a[1] * 0.4, W.band); const hot = pose === 'cast' || pose === 'attack', r = W.r + (hot ? 1.3 : 0);
    if (W.claw) p.ell(ex, ey, r + 1.2, r + 1.2, W.claw); p.ell(ex, ey, r, r, W.gem).set(ex, ey, '#ffffff').set(ex - 1, ey - 1, '#ffffff'); if (W.sparks) for (const [i, j] of [[-5, -2], [3, -5], [4, 3]]) p.set(ex + i, ey + j, W.sparks);
  } else {
    const draw = pose === 'attack' || pose === 'wind' || pose === 'ready' ? 1 : 0, h = W.h; if (pose === 'wind') { x = 14; y = 28; }
    for (let t = -h; t <= h; t++) { const bend = (t * t) / (h * h); if (W.glow) p.set(x - 6 + bend * 7, y + t, W.glow); p.set(x - 5 + bend * 7, y + t, t % 5 ? W.wood : W.lite).set(x - 4 + bend * 7, y + t, W.dark); if (W.thorns && t % 6 === 3) p.set(x - 6 + bend * 7, y + t, W.thorns).set(x - 7 + bend * 7, y + t, W.thorns); }
    if (W.feather) for (const s of [-1, 1]) p.line(x + 2, y + s * h, x + 5, y + s * (h - 5), W.feather, 2); if (W.gem) p.rect(x - 6, y - 3, 3, 2, W.gem).rect(x - 6, y + 2, 3, 2, W.gem);
    const sx = x + 2 + draw * 8; p.line(x + 2, y - h, sx, y, W.string).line(sx, y, x + 2, y + h, W.string);
    if (pose === 'wind' || pose === 'ready') p.line(x - 9, y, sx, y, '#e8e2d0').rect(x - 11, y - 1, 3, 3, W.gem || '#c8d4e0').rect(sx - 2, y - 1, 3, 1, '#d8574a');
  }
}
function head(p, L, cx, cy, shut, happy) {
  const H = L.hair, S = L.skin, dk = tone(S, -0.35);
  if (L.hairStyle === 'bald') { p.ell(cx - 2, cy - 6, 2.4, 1.2, tone(S, 0.45), true); for (let y = -2; y < 5; y++) for (let x = 4; x < 8; x++) if (p.get(cx + x, cy + y) && (x + y) % 2) p.set(cx + x, cy + y, tone(S, -0.14)); }
  if (L.hairStyle === 'short') { p.poly([[cx - 8, cy - 3], [cx - 7, cy - 9], [cx - 1, cy - 11], [cx + 6, cy - 9], [cx + 9, cy - 3], [cx + 8, cy + 2], [cx + 5, cy + 1], [cx + 4, cy - 3], [cx - 4, cy - 5]], H); }
  if (L.hairStyle === 'long') { p.poly([[cx - 9, cy + 1], [cx - 8, cy - 8], [cx - 1, cy - 11], [cx + 7, cy - 9], [cx + 10, cy], [cx + 11, cy + 13], [cx + 5, cy + 12], [cx + 5, cy - 2], [cx + 1, cy - 6], [cx - 5, cy - 4], [cx - 7, cy + 2]], H); p.line(cx + 7, cy - 4, cx + 8, cy + 10, tone(H, 0.25)).line(cx - 6, cy - 7, cx + 2, cy - 9, tone(H, 0.3)); }
  // eyes look left
  const ex = [cx - 5, cx + 1];
  for (const x of ex) { if (shut) p.rect(x - 1, cy + 1, 3, 1, EYE); else if (happy) p.set(x - 1, cy + 1, EYE).set(x, cy, EYE).set(x + 1, cy + 1, EYE); else p.rect(x, cy - 1, 2, 3, EYE).set(x, cy - 1, '#ffffff'); }
  if (!L.glasses) for (const x of ex) p.rect(x - 1, cy - 3, 3, 1, tone(H, -0.1));
  if (L.glasses) { for (const x of ex) { for (let i = -2; i <= 3; i++) p.set(x + i, cy - 3, '#15121c').set(x + i, cy + 3, '#15121c'); for (let j = -2; j <= 2; j++) p.set(x - 2, cy + j, '#15121c').set(x + 3, cy + j, '#15121c'); p.set(x + 2, cy - 2, '#e8f6ff').set(x - 1, cy + 2, '#cfe9fa'); } p.rect(cx + 5, cy - 1, 3, 1, '#15121c'); }
  p.set(cx - 3, cy + 3, dk).set(cx - 2, cy + 3, dk);
  if (L.beard) { p.poly([[cx - 7, cy + 2], [cx - 5, cy + 5], [cx + 2, cy + 5], [cx + 5, cy + 1], [cx + 7, cy + 2], [cx + 5, cy + 7], [cx, cy + 10], [cx - 5, cy + 8], [cx - 7, cy + 5]], H); p.rect(cx - 4, cy + 6, 4, 1, happy ? '#ffffff' : tone(S, -0.4)); } else p.rect(cx - 4, cy + 5 + (happy ? 0 : 1), 4, 1, happy ? '#ffffff' : dk);
  if (L.stubble) for (let y = 5; y < 9; y++) for (let x = -5; x < 6; x++) if ((x + y) % 2 && p.get(cx + x, cy + y) && y !== 6) p.set(cx + x, cy + y, tone(S, -0.22));
  if (L.shades) { p.rect(cx - 7, cy - 10, 6, 4, '#15131c').rect(cx + 1, cy - 10, 6, 4, '#15131c').rect(cx - 1, cy - 9, 2, 1, '#15131c').rect(cx - 6, cy - 9, 2, 1, '#8fc6e8').rect(cx + 2, cy - 9, 2, 1, '#8fc6e8').set(cx - 5, cy - 8, '#5a9ac8'); }
  if (L.topGlasses) { p.rect(cx - 6, cy - 9, 5, 1, '#1d1822').rect(cx + 1, cy - 9, 5, 1, '#1d1822').rect(cx - 6, cy - 7, 5, 1, '#1d1822').rect(cx + 1, cy - 7, 5, 1, '#1d1822').rect(cx - 5, cy - 8, 3, 1, '#cfe3ee').rect(cx + 2, cy - 8, 3, 1, '#cfe3ee').set(cx - 1, cy - 9, '#1d1822').set(cx, cy - 9, '#1d1822'); }
}

// ---------------------------------------------------------------- portraits (front view)
const portraits = new Map();
export function portrait(key, L) {
  let c = portraits.get(key); if (c) return c;
  const p = new Pix(56, 56), S = L.skin, H = L.hair, x = 28, y = L.kid ? 28 : 25, hd = tone(H, -0.2), st = L.hairStyle, k = L.kid ? 0.9 : 1;
  if (st === 'long') { p.ell(x, y + 6, 17 * k, 21 * k, H); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) p.ell(x + s * (14 + (j % 2) * 1.5), y + 2 + j * 5, 4, 4, j % 2 ? H : tone(H, 0.08)); }
  if (st === 'bun') p.ell(x, y - 17, 7, 6, H);
  // shoulders
  const sw = (L.broad ? 23 : 19) * k; p.poly([[x - sw, 57], [x - sw + 2, 47], [x - 9, 42], [x + 9, 42], [x + sw - 2, 47], [x + sw, 57]], L.skirt && L.necklace ? S : L.top);
  if (L.necklace) p.poly([[x - 14, 57], [x - 13, 49], [x - 8, 52], [x + 8, 52], [x + 13, 49], [x + 14, 57]], L.top);
  p.rect(x - 5, y + 10, 10, 10, tone(S, -0.22));
  if (L.coat) { p.poly([[x - 8, 42], [x + 8, 42], [x + 4, 57], [x - 4, 57]], L.shirt).line(x - 9, 42, x - 4, 56, L.trim, 2).line(x + 9, 42, x + 4, 56, L.trim, 2).poly([[x - 2, 45], [x + 2, 45], [x + 3, 57], [x - 3, 57]], '#3f6fb0').poly([[x - 9, 41], [x - 2, 46], [x - 7, 49]], '#ffffff', true).poly([[x + 9, 41], [x + 2, 46], [x + 7, 49]], '#e3e1ee', true); p.rect(x - 5, y + 10, 10, 7, tone(S, -0.22)); }
  if (L.print) { for (let i = 0; i < 16; i++) if (i % 5 !== 4) p.rect(x - 8 + i, 51, 1, 4, i % 3 ? L.print : tone(L.print, -0.2)); }
  if (L.pauldron) p.ell(x - 19, 49, 7, 5, L.pauldron).ell(x + 19, 49, 7, 5, tone(L.pauldron, -0.12)).set(x - 21, 47, '#fff2c0').set(x + 17, 47, '#fff2c0');
  if (L.necklace) p.line(x - 7, 43, x, 50, L.necklace).line(x + 7, 43, x, 50, L.necklace).rect(x - 1, 50, 3, 3, '#3fae9a').set(x, 49, '#e88a3a');
  // head
  p.ell(x - 13 * k, y + 1, 2.5, 4, tone(S, -0.1)).ell(x + 13 * k, y + 1, 2.5, 4, tone(S, -0.2)); p.ell(x, y, 13 * k, 16 * k, S);
  for (const s of [-1, 1]) p.ell(x + s * 8, y + 6, 2.5, 1.5, tone(S, 0.08), true);
  // beard under features
  if (L.beard) { const len = [0, 13, 18, 23][L.beard]; p.poly([[x - 13, y + 1], [x - 10, y + 6], [x - 5, y + 7], [x, y + 6], [x + 5, y + 7], [x + 10, y + 6], [x + 13, y + 1], [x + 12, y + 11], [x + 6, y + len], [x, y + len + 2], [x - 6, y + len], [x - 12, y + 11]], H); p.rect(x - 4, y + 9, 8, 2, tone(S, -0.38)).rect(x - 3, y + 9, 6, 1, L.beard === 1 ? '#f6efe4' : tone(S, -0.38)); } else { p.rect(x - 4, y + 9, 8, 1, tone(S, -0.5)).set(x - 5, y + 8, tone(S, -0.4)).set(x + 4, y + 8, tone(S, -0.4)).rect(x - 2, y + 11, 4, 1, tone(S, -0.18)); }
  if (L.stubble) for (let j = 6; j < 16; j++) for (let i = -11; i < 12; i++) if ((i + j) % 2 && p.get(x + i, y + j) && Math.hypot(i / 12, j / 15) > 0.62 && Math.hypot(i / 13, j / 16) < 1 && !(j > 7 && j < 11 && Math.abs(i) < 6)) p.set(x + i, y + j, tone(S, -0.22));
  // eyes, brows, nose
  for (const s of [-1, 1]) { const e = x + s * 6 - 1; p.rect(e - 1, y - 1, 5, 3, '#f8f4ee').rect(e, y - 1, 2, 3, L.kid ? '#3a5a7a' : '#4a3226').set(e, y - 1, '#ffffff').rect(e - 1, y - 2, 5, 1, EYE).rect(e - 1, y - 5, 5, L.skirt ? 1 : 2, st === 'bald' ? tone(H, 0) : hd); }
  p.rect(x, y + 1, 1, 4, tone(S, -0.18)).rect(x - 1, y + 5, 3, 1, tone(S, -0.3));
  // hair
  if (st === 'short') { p.poly([[x - 14, y + 1], [x - 14, y - 9], [x - 8, y - 17], [x + 2, y - 19], [x + 10, y - 16], [x + 14, y - 8], [x + 14, y + 1], [x + 11, y - 6], [x + 5, y - 9], [x - 5, y - 8], [x - 11, y - 6]], H); p.line(x - 7, y - 14, x + 3, y - 16, tone(H, 0.25)); }
  if (st === 'long' || st === 'bun') { p.poly([[x - 15, y + 6], [x - 15, y - 8], [x - 8, y - 17], [x + 2, y - 19], [x + 11, y - 15], [x + 15, y - 7], [x + 15, y + 6], [x + 11, y - 4], [x + 3, y - 11], [x - 4, y - 7], [x - 11, y - 3]], H); p.line(x - 9, y - 12, x + 1, y - 16, tone(H, 0.28)).line(x + 5, y - 14, x + 12, y - 6, tone(H, 0.18)); }
  if (st === 'bald') { p.ell(x - 4, y - 11, 4, 2, tone(S, 0.5), true); for (const s of [-1, 1]) for (let j = -7; j < 1; j++) for (let i = 10; i < 13; i++) if ((i + j) % 2) { if (p.get(x + s * i, y + j)) p.set(x + s * i, y + j, tone(S, -0.2)); } }
  if (st === 'hat') { p.poly([[x - 21, y - 6], [x + 21, y - 6], [x + 17, y - 10], [x - 17, y - 10]], tone(L.top, -0.15)).poly([[x - 12, y - 9], [x - 10, y - 21], [x + 10, y - 21], [x + 12, y - 9]], L.top).rect(x - 12, y - 11, 24, 2, tone(L.top, -0.45)); for (const s of [-1, 1]) p.rect(x + s * 13 - 1, y - 5, 2, 6, H); }
  // eyewear
  if (L.glasses) { const g = '#14111b'; for (const s of [-1, 1]) { const a = x + s * 6 - 5; p.rect(a, y - 4, 10, 2, g).rect(a, y + 3, 10, 1, g).rect(a, y - 3, 1, 7, g).rect(a + 9, y - 3, 1, 7, g).line(a + 6, y - 2, a + 8, y, '#dff1ff'); } p.rect(x - 1, y - 2, 2, 1, g).rect(x - 13, y - 3, 2, 1, g).rect(x + 11, y - 3, 2, 1, g); }
  if (L.shades) { const g = '#15131c'; for (const s of [-1, 1]) { const a = x + s * 7 - 5; p.rect(a, y - 18, 10, 7, g).rect(a + 1, y - 17, 8, 5, '#2a3a52').line(a + 2, y - 14, a + 5, y - 17, '#8fc6e8').line(a + 3, y - 14, a + 6, y - 17, '#5a9ac8'); } p.rect(x - 2, y - 17, 4, 2, g); }
  if (L.topGlasses) { const g = '#1d1822'; for (const s of [-1, 1]) { const a = x + s * 7 - 5; p.rect(a, y - 17, 10, 1, g).rect(a, y - 13, 10, 1, g).rect(a, y - 17, 1, 5, g).rect(a + 9, y - 17, 1, 5, g).line(a + 2, y - 14, a + 4, y - 16, '#dfeaf2'); } p.rect(x - 2, y - 16, 4, 1, g); }
  c = p.outline().canvas(); portraits.set(key, c); return c;
}
