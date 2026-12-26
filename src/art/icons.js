/** Small 16x16 icons for skills, statuses, items and gear, all drawn in code. */
import { Pix, tone } from './pix.js';
import { GEAR, ITEMS } from '../data/items.js';
import { SKILLS, STATUS } from '../data/skills.js';
import { WEAPONS, OUTFITS } from './outfits.js';

const flask = (c, big) => (p) => { p.rect(6, 1, 4, 2, '#b98a4a').rect(6, 3, 4, 3, '#dff1ff').ell(7.5, 10, big ? 5.4 : 4.4, big ? 4.6 : 4, c).set(5, 8, '#ffffff').set(5, 9, '#ffffff'); };
const fish = (c) => (p) => p.poly([[11, 8], [15, 4], [15, 12]], tone(c, -0.2)).ell(7, 8, 6, 3.6, c).set(4, 7, '#1b1226').line(8, 6, 8, 10, tone(c, -0.3));
const shieldIc = (c) => (p) => p.poly([[2, 2], [13, 2], [13, 8], [8, 14], [7, 14], [2, 8]], c).rect(7, 4, 2, 7, tone(c, 0.5)).rect(4, 6, 8, 2, tone(c, 0.5));
const swordIc = (c, e = '#ffffff') => (p) => p.line(13, 2, 5, 10, c, 3).line(13, 2, 6, 9, e).line(3, 8, 8, 13, '#d8a53a', 2).line(2, 14, 4, 12, '#7a4a2a', 2);
const arrowUp = (c) => (p) => p.poly([[10.5, 6], [15.5, 11], [12, 11], [12, 15], [9, 15], [9, 11], [5.5, 11]], c, true);
const arrowDn = (c) => (p) => p.poly([[9, 6], [12, 6], [12, 10], [15.5, 10], [10.5, 15.5], [5.5, 10], [9, 10]], c, true);
const cross = (c) => (p) => p.rect(5, 1, 5, 13, c).rect(1, 5, 13, 5, c).rect(6, 2, 2, 11, tone(c, 0.5)).rect(2, 6, 11, 2, tone(c, 0.5));
const DRAW = {
  fire: (p) => p.poly([[8, 0], [12, 5], [14, 10], [11, 15], [5, 15], [2, 10], [4, 6], [6, 8]], '#ff7a2c').poly([[8, 7], [11, 11], [10, 15], [6, 15], [5, 11]], '#ffe27a', true),
  ice: (p) => { for (const [a, b, c, d] of [[7, 1, 7, 13], [2, 4, 12, 10], [2, 10, 12, 4]]) p.line(a, b, c, d, '#a8e0ff', 2); p.rect(6, 6, 4, 4, '#ffffff').line(5, 2, 7, 4, '#ffffff').line(10, 2, 8, 4, '#ffffff').line(5, 13, 7, 11, '#ffffff').line(10, 13, 8, 11, '#ffffff'); },
  bolt: (p) => p.poly([[9, 0], [3, 8], [7, 8], [5, 15], [13, 6], [9, 6], [12, 0]], '#ffe066'),
  arcane: (p) => p.poly([[8, 0], [10, 6], [15, 8], [10, 10], [8, 16], [6, 10], [0, 8], [6, 6]], '#c08aff').rect(7, 7, 2, 2, '#ffffff'),
  earth: (p) => p.poly([[1, 14], [5, 4], [8, 8], [11, 2], [15, 14]], '#b98a5a').line(8, 8, 6, 14, '#4a3024').line(6, 14, 9, 11, '#4a3024'),
  poison: (p) => p.poly([[8, 0], [12, 7], [12, 12], [8, 15], [4, 12], [4, 7]], '#a35fd0').set(6, 9, '#ffffff').set(6, 10, '#ffffff'),
  light: (p) => { for (let i = 0; i < 8; i++) p.line(7.5, 7.5, 7.5 + Math.cos(i * 0.785) * 7, 7.5 + Math.sin(i * 0.785) * 7, '#ffd76a'); p.ell(7.5, 7.5, 4, 4, '#fff08a'); },
  sword: swordIc('#c3ccdb'), arrow: (p) => p.line(3, 12, 12, 3, '#d8a05a', 2).poly([[15, 0], [14, 7], [8, 1]], '#dfe6f0').line(1, 11, 4, 14, '#d8574a', 2).line(1, 14, 3, 12, '#d8574a', 2),
  arrows: (p) => { for (const d of [0, 5, 10]) p.line(d + 1, 2, d + 3, 9, '#d8a05a').poly([[d + 1, 9], [d + 5, 8], [d + 4, 14]], '#dfe6f0'); },
  crit: (p) => p.ell(7.5, 7.5, 7, 7, '#e0402f').ell(7.5, 7.5, 4.6, 4.6, '#ffffff', true).ell(7.5, 7.5, 2.2, 2.2, '#e0402f', true),
  cleave: (p) => { for (let a = -0.4; a < 2.2; a += 0.05) p.rect(3 + Math.cos(a) * 10, 2 + Math.sin(a) * 10, 2, 2, a > 0.9 ? '#ffffff' : '#c3ccdb'); p.line(2, 2, 7, 7, '#8f9bb0', 2); },
  bash: (p) => { shieldIc('#6f8fd0')(p); p.line(12, 9, 15, 12, '#ffe066', 2).line(10, 12, 12, 15, '#ffe066', 2); },
  fist: (p) => p.poly([[2, 5], [5, 2], [13, 3], [14, 9], [10, 13], [4, 12]], '#e6b08a').line(6, 3, 6, 7, '#9a6a4a').line(9, 3, 9, 7, '#9a6a4a').line(12, 4, 12, 7, '#9a6a4a').rect(5, 12, 6, 3, '#6a4526'),
  payback: (p) => { swordIc('#ff7a6a', '#ffd0c0')(p); p.ell(12, 12, 2.6, 2.6, '#c8303f'); },
  siphon: (p) => p.ell(7.5, 7.5, 7, 7, '#7a4ad0').ell(7.5, 7.5, 4.4, 4.4, '#5aa8ff').ell(7.5, 7.5, 2, 2, '#ffffff', true),
  meteor: (p) => p.line(14, 1, 7, 8, '#ff8a3c', 4).line(14, 1, 8, 7, '#ffd25a', 2).ell(5.5, 10, 4.6, 4.6, '#8a6a4a').set(4, 9, '#4a3024').set(7, 11, '#4a3024'),
  fox: (p) => p.poly([[1, 1], [6, 5], [10, 5], [15, 1], [14, 9], [8, 15], [2, 9]], '#f08a3c').poly([[4, 10], [8, 12], [12, 10], [8, 15]], '#fff6e6', true).rect(4, 7, 2, 2, '#1b1226').rect(10, 7, 2, 2, '#1b1226'),
  heal: cross('#5fd07a'), revive: (p) => { p.poly([[8, 14], [1, 7], [1, 3], [5, 1], [8, 4], [11, 1], [15, 3], [15, 7]], '#ff7a9a'); p.rect(7, 4, 2, 7, '#ffffff').rect(4, 6, 8, 2, '#ffffff'); },
  leaf: (p) => p.poly([[14, 1], [13, 9], [8, 13], [3, 12], [3, 6], [8, 2]], '#6fc05a').line(2, 14, 11, 4, '#d8f0a0'),
  shield: shieldIc('#6f9fe0'), guard: shieldIc('#8f9bb0'), oath: (p) => p.poly([[8, 14], [1, 7], [1, 3], [5, 1], [8, 4], [11, 1], [15, 3], [15, 7]], '#ffb340').set(4, 4, '#ffffff').set(3, 5, '#ffffff'),
  taunt: (p) => p.poly([[1, 6], [5, 6], [10, 2], [10, 13], [5, 10], [1, 10]], '#ff6b5a').line(12, 4, 14, 2, '#ffe066', 2).rect(12, 7, 3, 2, '#ffe066').line(12, 11, 14, 13, '#ffe066', 2),
  haste: (p) => { for (const d of [0, 6]) p.poly([[d + 1, 2], [d + 5, 2], [d + 9, 8], [d + 5, 14], [d + 1, 14], [d + 4, 8]], '#5fe0a0'); },
  slow: (p) => p.ell(9, 7, 5, 5, '#6fa0f0').ell(9, 7, 2.4, 2.4, '#bfe0ff', true).rect(1, 12, 13, 3, '#8fc0f0').line(2, 12, 1, 8, '#8fc0f0'),
  atkUp: (p) => { swordIc('#c3ccdb')(p); arrowUp('#ff8a5a')(p); }, atkDown: (p) => { swordIc('#8f9bb0')(p); arrowDn('#7f8fe0')(p); },
  defUp: (p) => { shieldIc('#6f9fe0')(p); arrowUp('#8af0a0')(p); }, defDown: (p) => { shieldIc('#8f9bb0')(p); arrowDn('#ff7a6a')(p); },
  regen: (p) => { cross('#5fd07a')(p); arrowUp('#d8ffa0')(p); }, burn: null, stun: (p) => { for (const [x, y] of [[4, 5], [11, 3], [8, 11]]) p.poly([[x, y - 4], [x + 1, y - 1], [x + 4, y], [x + 1, y + 1], [x, y + 4], [x - 1, y + 1], [x - 4, y], [x - 1, y - 1]], '#ffe066', true); },
  focus: (p) => p.ell(3.5, 8, 3.5, 3.5, '#15121c', true).ell(11.5, 8, 3.5, 3.5, '#15121c', true).ell(3.5, 8, 2.2, 2.2, '#bfe6ff', true).ell(11.5, 8, 2.2, 2.2, '#bfe6ff', true).rect(7, 7, 2, 1, '#ffffff').line(12, 1, 14, 3, '#ffe066').line(14, 1, 12, 3, '#ffe066'),
  mark: (p) => { p.ell(7.5, 7.5, 6, 6, '#ff5a5a', true).ell(7.5, 7.5, 4, 4, '#3a1626', true); p.rect(7, 0, 2, 5, '#ffd0d0').rect(7, 11, 2, 5, '#ffd0d0').rect(0, 7, 5, 2, '#ffd0d0').rect(11, 7, 5, 2, '#ffd0d0'); },
  note: (p) => p.rect(5, 2, 2, 10, '#ffb0d0').rect(12, 1, 2, 9, '#ffb0d0').rect(5, 1, 9, 3, '#ffb0d0').ell(4, 12, 2.8, 2.2, '#ff8ab8').ell(11, 10.5, 2.8, 2.2, '#ff8ab8'),
  bag: (p) => p.ell(7.5, 9.5, 6.4, 5.6, '#b9824a').rect(4, 2, 7, 3, '#8a5a30').rect(4, 5, 7, 1, '#ffd76a'), run: (p) => p.poly([[5, 1], [9, 1], [9, 8], [15, 11], [15, 14], [3, 14], [3, 9], [5, 8]], '#a8764a').rect(3, 13, 12, 2, '#4a3024').line(0, 4, 2, 4, '#ffffff').line(0, 7, 2, 7, '#ffffff'),
  auto: (p) => { p.ell(7.5, 7.5, 7, 7, '#8f9bd0').ell(7.5, 7.5, 3, 3, '#2a2f5a', true); for (const [x, y] of [[7, 0], [7, 13], [0, 7], [13, 7]]) p.rect(x, y, 2, 2, '#cfd6ff'); },
  map: (p) => p.poly([[1, 3], [5, 1], [10, 3], [15, 1], [15, 12], [10, 14], [5, 12], [1, 14]], '#e8d6a0').line(5, 2, 5, 12, '#b89a60').line(10, 3, 10, 13, '#b89a60').line(2, 10, 7, 7, '#5aa8ff').line(11, 5, 13, 7, '#e0402f').line(13, 5, 11, 7, '#e0402f'),
  party: (p) => p.ell(3.5, 6, 2.4, 2.6, '#b98a6a').ell(12, 6, 2.4, 2.6, '#b98a6a').rect(1, 9, 5, 5, '#5fb87a').rect(10, 9, 5, 5, '#8a6ad0').ell(7.5, 5, 3.2, 3.4, '#f0c8a0').rect(4, 9, 8, 6, '#4f8fd8'),
  coin: (p) => p.ell(7.5, 7.5, 6.6, 7, '#e0a030').ell(7.5, 7.5, 4.8, 5.2, '#ffd76a').rect(7, 4, 2, 7, '#b87820'),
  star: (p) => p.poly([[8, 0], [10, 5], [16, 6], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 6], [6, 5]], '#ffd76a').ell(7, 6, 1.4, 1.4, '#ffffff'),
  talk: (p) => p.rect(1, 2, 14, 9, '#f4f1ff').poly([[4, 10], [9, 10], [4, 15]], '#f4f1ff').rect(4, 6, 2, 2, '#3a4a8a').rect(7, 6, 2, 2, '#3a4a8a').rect(10, 6, 2, 2, '#3a4a8a'),
  herb: (p) => p.line(7, 15, 7, 7, '#4f9a48', 2).ell(4, 6, 3.4, 2.6, '#6fc05a').ell(11, 6, 3.4, 2.6, '#6fc05a').ell(7.5, 3, 2.6, 3, '#8fd06a'),
  megapotion: flask('#ffd23c', true), hiether: flask('#b06aff', true), emberbloom: (p) => { p.line(7, 8, 7, 15, '#6a5a4a', 2); for (let i = 0; i < 6; i++) p.ell(7.5 + Math.cos(i * 1.047) * 3.6, 5.5 + Math.sin(i * 1.047) * 3.6, 2.2, 2.2, i % 2 ? '#ff6a2c' : '#ffb340'); p.ell(7.5, 5.5, 1.8, 1.8, '#fff2b0', true); },
  potion: flask('#f0607a'), hipotion: flask('#ff9a3c', true), ether: flask('#5a9cf0'), antidote: flask('#7fd06a'),
  salts: (p) => p.rect(4, 4, 8, 11, '#f3efe6').rect(4, 8, 8, 4, '#d86a9a').rect(5, 1, 6, 3, '#8f9bb0'), firecracker: (p) => p.rect(4, 5, 7, 10, '#e0402f').rect(4, 7, 7, 2, '#ffd76a').line(8, 4, 11, 1, '#d8c8a0').ell(12, 1.5, 1.5, 1.5, '#ffe27a', true),
  tent: (p) => p.poly([[8, 1], [15, 14], [1, 14]], '#d8a05a').poly([[8, 6], [11, 14], [5, 14]], '#3a2a30', true), minnow: fish('#b8c8d8'), trout: fish('#9ab06a'), goldfin: fish('#ffc83a'),
  page: (p) => p.rect(3, 1, 10, 14, '#f3e8cc').rect(5, 4, 6, 1, '#8a6ab0').rect(5, 7, 6, 1, '#8a6ab0').rect(5, 10, 4, 1, '#8a6ab0'), honey: flask('#ffb830'), ore: (p) => p.poly([[2, 12], [4, 4], [10, 2], [14, 8], [12, 14]], '#8a90a0').set(6, 7, '#ffb070').set(10, 9, '#ffb070').set(7, 11, '#ffb070'),
  letter: (p) => p.rect(1, 4, 14, 9, '#f3e8cc').line(1, 4, 8, 9, '#a89878').line(14, 4, 8, 9, '#a89878').rect(7, 8, 2, 2, '#e0402f'), locket: (p) => p.line(3, 1, 7, 7, '#c3ccdb').line(12, 1, 8, 7, '#c3ccdb').ell(7.5, 10, 4, 4, '#dfe6f0').set(7, 10, '#ff7a9a'), tidepearl: (p) => p.ell(7.5, 7.5, 6, 6, '#a8e8f0').set(5, 5, '#ffffff').set(6, 5, '#ffffff'),
};
const drop = (c) => (p) => p.poly([[8, 0], [12, 7], [12, 12], [8, 15], [4, 12], [4, 7]], c).set(6, 9, '#ffffff').set(6, 10, '#ffffff');
const cloud = (c) => (p) => p.ell(5, 6, 4, 3.4, c).ell(10, 5, 4.6, 4.2, c).rect(2, 6, 12, 3, c).ell(9, 3.6, 2, 1.2, tone(c, 0.4));
const gem = (p, x, y, c) => p.poly([[x, y - 3], [x + 2, y], [x, y + 3], [x - 2, y]], c, true);
Object.assign(DRAW, {
  bleed: drop('#e0402f'), chill: (p) => { DRAW.ice(p); }, frozen: (p) => p.poly([[2, 5], [8, 1], [14, 5], [14, 12], [8, 15], [2, 12]], '#8fd8ff').poly([[8, 7], [14, 5], [14, 12], [8, 15]], '#5fa8e0', true).line(4, 6, 4, 10, '#ffffff'),
  snare: (p) => { for (const y of [4, 11]) p.line(0, y, 15, y, '#4f9a48', 2); for (const [x, y] of [[2, 1], [7, 1], [12, 1], [4, 7], [9, 7], [13, 8]]) p.line(x, y, x + 1, y + 3, '#c8f08a'); p.line(3, 14, 12, 1, '#6fc05a', 2); },
  charge: (p) => { p.ell(7.5, 7.5, 7, 7, '#5a4ab0'); p.poly([[9, 2], [4, 8], [7, 8], [6, 13], [11, 7], [8, 7], [10, 2]], '#ffe066', true); },
  fury: (p) => p.poly([[8, 0], [10, 4], [15, 3], [12, 8], [15, 13], [10, 11], [8, 15], [6, 11], [1, 13], [4, 8], [1, 3], [6, 4]], '#ff6a3c').ell(7.5, 7.5, 2.4, 2.4, '#ffe27a', true),
  counter: (p) => { swordIc('#c3ccdb')(p); p.line(2, 3, 6, 1, '#ffb35a', 2).line(2, 3, 5, 6, '#ffb35a', 2).line(2, 3, 10, 5, '#ffb35a', 2); },
  fortress: (p) => { p.rect(2, 5, 12, 10, '#8f9bb0'); for (const x of [2, 7, 12]) p.rect(x, 2, 2, 3, '#8f9bb0'); p.rect(6, 9, 4, 6, '#3a2a30').line(2, 7, 13, 7, '#c3ccdb'); },
  cloak: (p) => { p.poly([[1, 5], [5, 1], [10, 1], [14, 5], [13, 15], [2, 15]], '#3a4a8a').line(7, 1, 7, 15, '#ffb35a').ell(11, 11, 2.4, 3, '#ff8a3c').set(11, 11, '#ffe27a'); },
  ward: (p) => { shieldIc('#7cc8ff')(p); p.line(3, 3, 12, 11, '#ffffff').line(12, 3, 4, 11, '#ffffff'); },
  embers: (p) => { for (const [x, y] of [[3, 3], [10, 1], [6, 8], [13, 8], [3, 13], [10, 13]]) p.line(x + 2, y - 2, x, y, '#ff8a3c').rect(x - 1, y, 2, 2, '#ffe27a'); },
  burst: (p) => p.poly([[8, 0], [10, 5], [15, 2], [12, 7], [16, 9], [11, 10], [12, 15], [8, 12], [3, 15], [5, 10], [0, 9], [4, 7], [1, 2], [6, 5]], '#ff7a2c').ell(7.5, 8, 3, 3, '#fff2b0', true),
  frostfire: (p) => { p.poly([[8, 0], [3, 7], [3, 12], [8, 15]], '#7cc8ff').poly([[8, 0], [13, 7], [13, 12], [8, 15]], '#ff7a2c'); p.rect(7, 6, 2, 6, '#ffffff'); },
  lance: (p) => p.poly([[15, 0], [11, 8], [2, 15], [1, 14], [7, 5]], '#8fd8ff').line(13, 2, 3, 13, '#ffffff'),
  blizzard: (p) => { cloud('#cfe0f0')(p); for (const [x, y] of [[4, 11], [8, 13], [12, 11]]) p.rect(x - 1, y, 3, 1, '#a8e0ff').rect(x, y - 1, 1, 3, '#a8e0ff'); },
  zero: (p) => { p.ell(7.5, 7.5, 7, 7, '#2f5fa8'); DRAW.ice(p); }, chain: (p) => p.line(1, 3, 6, 9, '#ffe066', 2).line(6, 9, 9, 4, '#ffe066', 2).line(9, 4, 14, 12, '#ffe066', 2).ell(1.5, 3, 1.6, 1.6, '#ffffff').ell(9, 4, 1.6, 1.6, '#ffffff').ell(14, 12, 1.6, 1.6, '#ffffff'),
  ballbolt: (p) => p.ell(7.5, 7.5, 5.4, 5.4, '#ffe066').ell(7.5, 7.5, 3, 3, '#ffffff', true).line(1, 1, 4, 4, '#b8a0ff').line(14, 1, 11, 4, '#b8a0ff').line(1, 14, 4, 11, '#b8a0ff').line(14, 14, 11, 11, '#b8a0ff'),
  thunderhead: (p) => { cloud('#7f86a8')(p); p.poly([[9, 8], [5, 12], [8, 12], [7, 16], [11, 11], [8, 11], [11, 8]], '#ffe066'); },
  banner: (p) => p.line(3, 0, 3, 15, '#a8764a', 2).poly([[4, 1], [14, 2], [11, 5], [14, 9], [4, 9]], '#e0a13c').ell(7.5, 5, 1.6, 1.6, '#fff2c0', true),
  quick: (p) => { DRAW.arrow(p); p.line(0, 3, 5, 3, '#8affc1').line(0, 6, 4, 6, '#8affc1').line(9, 14, 14, 14, '#8affc1'); },
  heartseek: (p) => { DRAW.revive(p); p.poly([[8, 14], [1, 7], [1, 3], [5, 1], [8, 4], [11, 1], [15, 3], [15, 7]], '#ff5a7a'); p.line(2, 14, 13, 3, '#fff2c0', 2); },
  garden: (p) => { p.line(7, 8, 7, 15, '#4f9a48', 2); for (const [x, y] of [[7, 1], [3, 4], [11, 4], [5, 8], [10, 8]]) p.ell(x, y, 2.2, 2.2, '#ff9ac0'); p.ell(7, 5, 2, 2, '#ffe27a', true); },
  bloom: (p) => { for (let i = 0; i < 6; i++) p.ell(7.5 + Math.cos(i * 1.047) * 4.6, 7.5 + Math.sin(i * 1.047) * 4.6, 2.8, 2.8, i % 2 ? '#8df58f' : '#ff9ac0'); p.ell(7.5, 7.5, 2.6, 2.6, '#fff2b0', true); },
  meteorite: (p) => p.ell(9, 9, 5.6, 5.6, '#ff7a2c').ell(10, 10, 3, 3, '#ffe27a', true).line(1, 1, 5, 5, '#ff8a3c', 3),
  rain: (p) => { for (const [x, y] of [[2, 1], [8, 0], [13, 3], [5, 7], [11, 9]]) p.line(x + 1, y, x, y + 5, '#d8a05a').rect(x - 1, y + 4, 3, 2, '#dfe6f0'); },
  toxic: (p) => { cloud('#a35fd0')(p); for (const x of [3, 7, 11]) p.line(x, 11, x, 14, '#c8f08a', 2); },
});
 DRAW.firestorm = DRAW.embers; DRAW.pip = DRAW.fox;
DRAW.burn = DRAW.fire;
const orb = (c, l) => (p) => p.ell(7.5, 8, 6, 6, c).ell(7.5, 8, 3, 3, l, true).set(5, 5, '#ffffff'), pin = (c, l) => (p) => p.poly([[8, 0], [14, 7], [8, 15], [2, 7]], c).poly([[8, 4], [11, 7], [8, 11], [5, 7]], l, true);
const CHARM = { sootgoggles: (p) => p.rect(0, 6, 16, 3, '#5a3a2a').ell(4, 7.5, 3.8, 3.8, '#d8a24a').ell(11, 7.5, 3.8, 3.8, '#d8a24a').ell(4, 7.5, 2.2, 2.2, '#ff8a3c', true).ell(11, 7.5, 2.2, 2.2, '#ff8a3c', true), emberheart: (p) => p.poly([[8, 14], [1, 7], [1, 3], [5, 1], [8, 4], [11, 1], [15, 3], [15, 7]], '#ff6a2c').ell(8, 7, 2.4, 2.4, '#ffe27a', true), coldironband: (p) => p.ell(7.5, 8, 7, 5.6, '#7a8fb0').ell(7.5, 8, 4.4, 3, null, true).rect(6, 2, 4, 3, '#c8ecff'), houndfang: (p) => p.poly([[3, 1], [12, 2], [10, 9], [5, 15]], '#efe6d0').line(3, 2, 12, 3, '#ff7a2c', 2), guardbadge: (p) => p.poly([[8, 0], [14, 3], [13, 11], [8, 15], [2, 11], [1, 3]], '#8a2f2a').rect(6, 5, 4, 5, '#ffd76a'), lastpipe: (p) => p.rect(5, 1, 6, 14, '#d8a24a').rect(5, 1, 2, 14, '#ffe27a').rect(6, 5, 4, 3, '#2a1a1a'), bellowsheart: (p) => p.poly([[1, 3], [14, 1], [14, 12], [1, 10]], '#8a5a34').line(4, 3, 4, 10, '#5a3420').line(8, 2, 8, 11, '#5a3420').rect(13, 5, 3, 3, '#ff8a3c'), lens2: (p) => p.line(10, 10, 14, 14, '#5a3a2a', 3).ell(6.5, 6.5, 6, 6, '#c8703a').ell(6.5, 6.5, 4, 4, '#ffcf7a', true).set(5, 5, '#ffffff'), lowstreetcharm: (p) => { ['#d8574a', '#6fa8ff', '#7ee787', '#ffd76a', '#d8a6ff'].forEach((c, i) => p.line(3 + i * 2.2, 1, 5 + i * 1.4, 15, c, 2)); p.rect(3, 5, 10, 2, '#efe6d0'); }, emberward: (p) => p.rect(6, 0, 4, 2, '#5a4a44').rect(3, 2, 10, 12, '#5a4a44').rect(5, 4, 6, 8, '#ffb340').rect(6, 6, 4, 5, '#fff2b0').rect(3, 14, 10, 1, '#8a7a70'), ashencloak: pin('#6a5f68', '#ff8a3c'), lidstone: orb('#4f7a92', '#bff4ff'), pilgrimseye: (p) => p.ell(7.5, 8, 7, 4.6, '#efe6d0').ell(7.5, 8, 3, 3, '#ff7a2c').rect(7, 6, 1, 5, '#1b1226'), dawnscale: (p) => p.poly([[8, 0], [14, 5], [12, 12], [8, 15], [3, 12], [1, 5]], '#ff9a5a').poly([[8, 3], [11, 6], [8, 13], [4, 6]], '#ffe9a0', true), lastlink: (p) => p.ell(7.5, 7.5, 5, 7, '#9adcff').ell(7.5, 7.5, 2.4, 4.2, null, true).set(4, 4, '#ffffff'), mastervalve: (p) => { p.ell(7.5, 7.5, 7, 7, '#d8482a').ell(7.5, 7.5, 4.6, 4.6, null, true).line(1, 7, 14, 7, '#d8482a', 2).line(7, 1, 7, 14, '#d8482a', 2).ell(7.5, 7.5, 2, 2, '#ffe27a', true); }, shades: DRAW.focus, owlpendant: (p) => p.ell(7.5, 9, 5, 5.6, '#a8764a').ell(5.5, 7, 2, 2, '#ffffff', true).ell(9.5, 7, 2, 2, '#ffffff', true).set(6, 7, '#1b1226').set(9, 7, '#1b1226').rect(7, 9, 2, 1, '#ffb340'), bracelet: (p) => p.ell(7.5, 8, 7, 5.4, '#d8574a').ell(7.5, 8, 4.4, 2.8, null, true), watch: (p) => p.rect(5, 0, 5, 16, '#6a4526').ell(7.5, 8, 5, 5, '#ffd76a').ell(7.5, 8, 3.2, 3.2, '#ffffff', true).line(7, 8, 7, 6, '#1b1226').line(7, 8, 9, 8, '#1b1226'), lens: (p) => p.line(10, 10, 14, 14, '#b98a4a', 3).ell(6.5, 6.5, 6, 6, '#d8a53a').ell(6.5, 6.5, 4, 4, '#c8f0ff', true).set(5, 5, '#ffffff'), buckle: (p) => p.rect(1, 3, 14, 10, '#ffc83a').rect(4, 6, 8, 4, '#6a4526').rect(7, 5, 2, 6, '#fff2c0'), frostheart: (p) => p.poly([[8, 14], [1, 7], [1, 3], [5, 1], [8, 4], [11, 1], [15, 3], [15, 7]], '#8fd8ff').set(4, 4, '#ffffff'), inkstone: (p) => p.poly([[8, 1], [14, 6], [11, 14], [4, 14], [1, 6]], '#4a3a80').line(5, 5, 8, 11, '#b08aff'), crownshard: (p) => p.poly([[1, 13], [1, 3], [5, 8], [8, 1], [11, 8], [15, 3], [15, 13]], '#ffc83a').rect(7, 9, 2, 3, '#5ad0d0') };
function gearDraw(p, id) {
  const q = GEAR[id], w = WEAPONS[id], o = OUTFITS[id];
  if (q.slot === 'charm') return CHARM[id](p);
  if (q.who === 'eric' && w) return p.line(14, 1, 5, 10, w.blade, w.wide ? 4 : 3).line(14, 1, 6, 9, w.edge, w.wide ? 2 : 1).line(2, 7, 8, 13, w.guard, 2).line(1, 14, 4, 12, '#7a4a2a', 2);
  if (q.who === 'shane' && w) return p.line(2, 14, 10, 6, w.stick, 2).set(5, 10, w.band).set(6, 10, w.band).ell(11.5, 4, w.r + 0.8, w.r + 0.8, w.gem).set(11, 3, '#ffffff');
  if (w) { for (let t = -7; t <= 7; t++) { const b = (t * t) / 49; p.rect(3 + b * 8, 7.5 + t, 2, 1, t % 3 ? w.wood : w.lite); } p.line(11, 1, 11, 14, w.string); if (w.gem) p.rect(2, 7, 3, 2, w.gem); return p; }
  const c = o.top, l = o.sleeve || (o.coat ? c : tone(c, -0.12)); p.poly([[1, 4], [5, 1], [10, 1], [14, 4], [13, 8], [11, 7], [11, 15], [4, 15], [4, 7], [2, 8]], l).poly([[5, 1], [10, 1], [12, 6], [11, 15], [4, 15], [3, 6]], c);
  if (o.trim) p.line(6, 1, 7, 15, o.trim).line(9, 1, 8, 15, o.trim); if (o.pauldron) p.ell(3, 4, 2.6, 2, o.pauldron).ell(12, 4, 2.6, 2, o.pauldron); if (o.gem) p.rect(7, 6, 2, 3, o.gem); if (o.studs) for (const [x, y] of [[5, 5], [9, 5], [7, 8], [5, 11], [9, 11]]) p.set(x, y, o.studs); if (o.floral) [[5, 9], [9, 10], [7, 13], [10, 13]].forEach(([x, y], i) => p.set(x, y, o.floral[i % 3])); return p;
}
const urls = new Map();
const url = (k, draw) => { let u = urls.get(k); if (!u) { const p = new Pix(18, 18).at(1, 1); draw(p); urls.set(k, (u = p.at(0, 0).outline('#120c1e').canvas().toDataURL())); } return u; };
export const iconUrl = (k) => url(k, DRAW[k] || DRAW.arcane);
const tag = (u, px, title) => `<img class="ic" alt="" ${title ? `title="${title}"` : ''} src="${u}" style="width:${px}px;height:${px}px">`;
export const icon = (k, px = 27, title = '') => tag(url(k, DRAW[k] || DRAW.arcane), px, title);
export const gearIcon = (id, px = 36) => tag(url(`g:${id}`, (p) => gearDraw(p, id)), px);
export const itemIcon = (id, px = 27) => icon(DRAW[id] ? id : 'bag', px, ITEMS[id]?.name);

const OWN = { taunt: 'taunt', oath: 'oath', payback: 'payback', cleave: 'cleave', haymaker: 'fist', rally: 'atkUp', secondwind: 'heal', focus: 'focus', siphon: 'siphon', meteor: 'meteor', aimed: 'arrow', mend: 'heal', barkskin: 'leaf', hunters: 'mark', spring: 'revive', tailwind: 'haste', pip: 'fox', lullaby: 'note', defend: 'guard',
  shieldslam: 'bash', bash: 'stun', brace: 'counter', ironwall: 'shield', fortress: 'fortress', rampage: 'fury', raggedcut: 'bleed', gogogo: 'haste', banner: 'banner', peptalk: 'talk', together: 'party', earthbreaker: 'earth', fireball: 'meteorite', combust: 'burst', firestorm: 'embers', cloak: 'cloak', frostfire: 'frostfire', blizzard: 'blizzard', icelance: 'lance', flashfreeze: 'frozen', ward: 'ward', zero: 'zero', chain: 'chain', overload: 'charge', ballbolt: 'ballbolt', quicken: 'haste', thunderhead: 'thunderhead', quickdraw: 'quick', rapidfire: 'arrows', volley: 'rain', heartseeker: 'heartseek', garden: 'garden', bloomburst: 'regen', fullbloom: 'bloom', bramble: 'snare', toxic: 'toxic', dawnshot: 'light' };
const COLOR = { fire: '#ff8a3c', ice: '#7cc8ff', bolt: '#ffe066', arcane: '#c08aff', earth: '#d0a068', nature: '#a878e0', light: '#fff08a' };
/** How a skill looks in a menu: main icon, small effect icons, hits-everyone flag, accent color, offense or support. */
export function skillLook(id, heroId) {
  const s = SKILLS[id], ic = id === 'attack' ? { eric: 'sword', shane: 'arcane', melissa: 'arrow' }[heroId] : OWN[id] || { nature: 'poison' }[s.element] || s.element || 'sword';
  const offense = ['phys', 'shot', 'mag'].includes(s.kind), fx = [...(s.status || []), ...(s.self || []).filter((x) => !STATUS[x.id].field)].map((x) => x.id).filter((x) => x !== ic && !(ic === 'fire' && x === 'burn') && !(ic === 'meteor' && x === 'burn') && x !== 'shield' && x !== 'guard');
  return { icon: ic, fx: [...new Set(fx)], all: ['enemies', 'allies'].includes(s.target) || !!s.bounce, random: s.target === 'random', offense, color: COLOR[s.element] || (s.kind === 'heal' ? '#7ee787' : offense ? '#d8dee9' : s.target.startsWith('enem') ? '#ff8ab0' : '#8fc4ff') };
}
/** Strongest first. What a skill costs is a good stand-in for how strong it is. */
export const byPower = (a, b) => (SKILLS[b].mp || 0) - (SKILLS[a].mp || 0) || (SKILLS[b].power || 0) - (SKILLS[a].power || 0);
