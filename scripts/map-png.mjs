/** Writes the overworld as a PNG for eyeballing the layout: node scripts/map-png.mjs out.png */
import fs from 'node:fs'; import zlib from 'node:zlib';
import { overworld, PLACES, W, H } from '../src/world/overworld.js';
import { T, O } from '../src/world/tiles.js';
const m = overworld(), S = 5, w = W * S, h = H * S, buf = Buffer.alloc((w * 3 + 1) * h);
const C = { 0: [38, 74, 140], 1: [92, 158, 210], 2: [226, 208, 150], 3: [112, 172, 82], 4: [150, 196, 96], 5: [66, 132, 88], 6: [150, 136, 118], 7: [232, 240, 248], 8: [108, 124, 78], 9: [206, 170, 112], 10: [140, 92, 52], 11: [240, 220, 170], 12: [84, 70, 62], 13: [70, 140, 220] };
const E = { place: [255, 0, 60], chest: [255, 220, 0], shrine: [200, 120, 255], waystone: [0, 255, 255], camp: [255, 120, 0], pickup: [255, 255, 255], elite: [0, 0, 0], fish: [0, 0, 160] };
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = ((y / S) | 0) * W + ((x / S) | 0); let c = C[m.ground[i]]; const o = m.obj[i], k = 0.86 + m.height[i] * 0.09;
  if (o === O.TREE) c = c.map((v) => v * 0.72); if (o === O.DENSE) c = c.map((v) => v * 0.5); if (o === O.PEAK) c = [96, 90, 96];
  c.forEach((v, q) => { buf[y * (w * 3 + 1) + 1 + x * 3 + q] = Math.min(255, v * k); });
}
for (const e of m.entities) if (E[e.kind]) { const r = e.kind === 'place' ? 2 : 1; for (let yy = -r * S; yy < (r + 1) * S; yy++) for (let xx = -r * S; xx < (r + 1) * S; xx++) if (r === 2 || Math.abs(xx - 2) + Math.abs(yy - 2) < 7) E[e.kind].forEach((v, q) => { buf[(e.y * S + yy) * (w * 3 + 1) + 1 + (e.x * S + xx) * 3 + q] = v; }); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd.set([8, 2, 0, 0, 0], 8);
fs.writeFileSync(process.argv[2] || 'map.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(buf)), chunk('IEND', Buffer.alloc(0))]));
