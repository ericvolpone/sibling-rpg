/**
 * Talent webs. Each sibling has a center, three regions and a bridge between each pair of regions.
 * One point per node; a node opens once a neighbor is learned. Every region uses the same skeleton:
 *
 *   a (skill) - b1, b2 - c1 (skill), n (notable), c2 (skill) - d1..d4 - e1 (skill), e2, e3 (notables), e4 (skill)
 *   and on the rim: k1, k2 (keystones: big, with a catch) and u (the region's ultimate). x bridges d4 to the next region's d1.
 *
 * Node ids are region number + slot, like '0a' or '2k1'. Minor nodes write their own name and text from their mods.
 */
const LINKS = ['a-b1', 'a-b2', 'b1-c1', 'b1-n', 'b2-n', 'b2-c2', 'c1-d1', 'n-d2', 'n-d3', 'c2-d4', 'd1-d2', 'd3-d4', 'd1-e1', 'd2-e2', 'd3-e3', 'd4-e4', 'e1-k1', 'e2-u', 'e3-u', 'e4-k2', 'd4-x'];
const POS = { a: [66, 0], b1: [128, -27], b2: [128, 27], c1: [194, -36], n: [186, 0], c2: [194, 36], d1: [262, -44], d2: [250, -14], d3: [250, 14], d4: [262, 44], x: [280, 60], e1: [330, -38], e2: [318, -13], e3: [318, 13], e4: [330, 38], k1: [396, -30], u: [392, 0], k2: [396, 30] };
const KIND = { a: 'skill', c1: 'skill', c2: 'skill', e1: 'skill', e4: 'skill', u: 'ultimate', n: 'notable', e2: 'notable', e3: 'notable', x: 'notable', k1: 'keystone', k2: 'keystone' };

const LABEL = { hp: 'max HP', mp: 'max MP', str: 'STR', mag: 'MAG', def: 'DEF', res: 'RES', spd: 'SPD', lck: 'LCK', crit: 'crit chance', critDmg: 'crit damage', phys: 'melee damage', shot: 'arrow damage', fire: 'fire damage', ice: 'ice damage', bolt: 'lightning damage', nature: 'nature damage', dot: 'damage over time', heal: 'healing', aoe: 'damage with skills that hit several foes', field: 'damage from lasting effects', pet: 'Pip’s damage', cheap: 'skill MP cost', mpRegen: 'MP back each turn', thorns: 'of damage taken thrown back', partyHp: 'max HP for the whole party', leech: 'of damage dealt returns as HP', taken: 'damage taken', all: 'damage' };
export const modLine = (mods) => Object.entries(mods).filter(([k]) => LABEL[k]).map(([k, v]) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}% ${LABEL[k]}`).join(', ');
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** regions: [{name, desc, color, nodes: {slot: 'skillId' | {mods} | [name, desc, mods]}}] */
function web(regions) {
  const nodes = { s: { id: 's', kind: 'start', x: 0, y: 0, links: [] } };
  regions.forEach((R, r) => {
    for (const [slot, [rad, deg]] of Object.entries(POS)) {
      const d = R.nodes[slot], a = ((-90 + r * 120 + deg) * Math.PI) / 180, n = { id: r + slot, region: r, kind: KIND[slot] || 'minor', x: Math.round(Math.cos(a) * rad), y: Math.round(Math.sin(a) * rad), links: [], mods: {} };
      if (typeof d === 'string') { n.skill = d; if (n.kind === 'notable') n.kind = 'skill'; }
      else if (Array.isArray(d)) [n.name, n.desc, n.mods] = d;
      else { n.mods = d; n.desc = `${modLine(d)}.`; n.name = cap(LABEL[Object.keys(d)[0]].replace('max ', '')); }
      nodes[n.id] = n;
    }
  });
  const tie = (a, b) => { nodes[a].links.push(b); nodes[b].links.push(a); };
  regions.forEach((_, r) => { tie('s', `${r}a`); for (const l of LINKS) { const [a, b] = l.split('-'); tie(r + a, r + b); } tie(`${r}x`, `${(r + 1) % 3}d1`); });
  return { regions, nodes };
}
/** 'r: slots; r: slots' to a list of node ids. */
const path = (s) => s.split(';').flatMap((p) => { const [r, l] = p.split(':'); return l.trim().split(/\s+/).map((x) => r.trim() + x); });
const build = (name, desc, route, load) => ({ name, desc, route: path(route), load: load.split(' ') });

export const WEBS = {
  eric: web([
    { name: 'Bulwark', desc: 'Nothing gets past.', color: '#7fb0ff', nodes: {
      a: 'taunt', b1: { hp: 0.08 }, b2: { def: 0.08 }, c1: 'shieldslam', c2: 'oath',
      n: ['Iron Beard', 'Take 8% less damage, and start every fight with a shield worth 15% of your HP. It’s the beard.', { taken: -0.08, openShield: 0.15 }],
      d1: { def: 0.08, phys: 0.04 }, d2: { hp: 0.08 }, d3: { res: 0.12 }, d4: { hp: 0.06, def: 0.04 }, e1: 'brace', e4: 'ironwall',
      e2: ['Bad Idea', 'Attackers take back 25% of the damage they deal to Eric.', { thorns: 0.25 }],
      e3: ['Not Today', 'Once per fight, survive a killing blow with 25% HP.', { lastStand: 1 }],
      x: ['Stubborn', 'Each point of Fury also cuts the damage Eric takes by 3%. Eric gains Fury when he hits or is hit.', { fury: 1, furyGuard: 0.03 }],
      u: 'fortress',
      k1: ['The Porcupine', 'Damage thrown back is tripled and counters hit 50% harder. Eric’s own attacks deal 20% less.', { thornsX: 2, counter: 0.5, direct: -0.2 }],
      k2: ['Living Wall', 'Take 25% less damage. Deal 20% less damage.', { taken: -0.25, all: -0.2 }] } },
    { name: 'Brawler', desc: 'Hit it until it stops.', color: '#ff8a6a', nodes: {
      a: 'cleave', b1: { str: 0.06 }, b2: { phys: 0.07 }, c1: 'payback', c2: 'haymaker',
      n: ['Slow Burn', 'Eric gains 1 Fury when he hits or is hit, up to 5. Each adds 5% damage.', { fury: 1 }],
      d1: { str: 0.05, hp: 0.04 }, d2: { phys: 0.08 }, d3: { crit: 0.05 }, d4: { str: 0.06 }, e1: 'rampage', e4: 'raggedcut',
      e2: ['Grit', '+30% damage while below half HP.', { grit: 0.3 }],
      e3: ['Finish the Job', '+30% damage to foes below 40% HP.', { execute: 0.3 }],
      x: ['Follow My Lead', 'When Eric takes down a foe, the whole party gets ATK up for 2 turns.', { killRally: 1 }],
      u: 'earthbreaker',
      k1: ['Blood Price', 'Eric’s skills cost HP instead of MP, and he deals 12% more damage.', { blood: 1, all: 0.12 }],
      k2: ['Berserker', 'Deal 35% more damage. Take 25% more damage.', { all: 0.35, taken: 0.25 }] } },
    { name: 'Captain', desc: 'Keep everyone moving.', color: '#ffd76a', nodes: {
      a: 'secondwind', b1: { hp: 0.06, mp: 0.1 }, b2: { spd: 0.05 }, c1: 'rally', c2: 'gogogo',
      n: ['Big Breakfast', 'The whole party gains 8% max HP.', { partyHp: 0.08 }],
      d1: { mp: 0.15 }, d2: { partyHp: 0.03 }, d3: { spd: 0.05 }, d4: { hp: 0.05, res: 0.08 }, e1: 'banner', e4: 'peptalk',
      e2: ['Loud Voice', 'Eric’s shouts, stances and buffs last 1 more turn.', { loud: 1 }],
      e3: ['Second Helping', 'Everyone in the party recovers 3% HP on each of Eric’s turns.', { harmony: 0.03 }],
      x: ['Nobody Touches Them', 'When an ally falls, Eric heals 30% and gets ATK up.', { avenger: 1 }],
      u: 'together',
      k1: ['Lead by Example', 'The whole party deals 12% more damage. Eric deals 20% less.', { partyDmg: 0.12, all: -0.2 }],
      k2: ['First Through the Door', 'Eric always acts first, and his skills cost 30% less. His max HP drops 12%.', { first: 0.95, cheap: -0.3, hp: -0.12 }] } },
  ]),
  shane: web([
    { name: 'Ember', desc: 'Everything is flammable. Burns stack up, then blow up.', color: '#ff8a3c', nodes: {
      a: 'fire', b1: { fire: 0.07 }, b2: { dot: 0.12 }, c1: 'fireball', c2: 'combust',
      n: ['Kindling', 'Burns can stack 2 higher, up to 7.', { burnMax: 2 }],
      d1: { fire: 0.07 }, d2: { dot: 0.14 }, d3: { mag: 0.05 }, d4: { mp: 0.1 }, e1: 'firestorm', e4: 'cloak',
      e2: ['Wildfire', 'When a burning foe falls, its burns leap to every other foe.', { spread: 1 }],
      e3: ['Warm Hands', 'Get back 1.5% MP whenever a burn hurts a foe.', { burnMp: 0.015 }],
      x: 'frostfire', u: 'meteor',
      k1: ['Slow Roast', 'Burns hurt 80% more. Direct fire hits deal 25% less.', { dot: 0.8, fireDirect: -0.25 }],
      k2: ['Glass Cannon', 'Deal 30% more damage. Max HP drops 25%.', { all: 0.3, hp: -0.25 }] } },
    { name: 'Rime', desc: 'Chill them slow, freeze them solid, shatter them.', color: '#7cc8ff', nodes: {
      a: 'frost', b1: { ice: 0.07 }, b2: { def: 0.08, res: 0.06 }, c1: 'blizzard', c2: 'icelance',
      n: ['Bitter Cold', 'Foes freeze at 3 Chill instead of 4, and ice ignores resistance on anyone chilled or frozen.', { freezeAt: 1, icePierce: 1 }],
      d1: { ice: 0.08 }, d2: { mag: 0.05 }, d3: { res: 0.1, hp: 0.05 }, d4: { mp: 0.12 }, e1: 'flashfreeze', e4: 'ward',
      e2: ['Brittle', 'Frozen foes take 30% more damage from everyone.', { vsFrozen: 0.3 }],
      e3: ['Tailored Fit', 'Start every fight with a shield worth 20% of your HP. Take 6% less damage.', { openShield: 0.2, taken: -0.06 }],
      x: 'focus', u: 'zero',
      k1: ['Permafrost', 'Your lasting effects run 2 turns longer. Your single-target spells deal 15% less.', { fieldTurns: 2, single: -0.15 }],
      k2: ['Cold Shoulder', 'Take 22% less damage. You act 12% slower.', { taken: -0.22, spd: -0.12 }] } },
    { name: 'Storm', desc: 'Every bolt leaves a Charge. Spend them all at once.', color: '#ffe066', nodes: {
      a: 'spark', b1: { bolt: 0.07 }, b2: { spd: 0.05 }, c1: 'chain', c2: 'overload',
      n: ['Static Cling', 'Hold up to 3 more Charges, and start each fight with 2.', { chargeMax: 3, openCharge: 2 }],
      d1: { bolt: 0.07 }, d2: { crit: 0.05 }, d3: { spd: 0.05 }, d4: { bolt: 0.05, mp: 0.06 }, e1: 'ballbolt', e4: 'quicken',
      e2: ['Impeccable Timing', '+12% crit chance, +25% crit damage.', { crit: 0.12, critDmg: 0.25 }],
      e3: ['Mana Weave', 'Recover 5% MP at the start of each turn.', { mpRegen: 0.05 }],
      x: ['Plasma', 'Lightning hits 7% harder for each burn on the target.', { boltBurn: 0.07 }],
      u: 'thunderhead',
      k1: ['Encore', '25% chance to act again right after casting. Spells cost 20% more.', { encore: 0.25, cheap: 0.2 }],
      k2: ['Loose Wiring', 'Lightning stuns 20% of the time and deals 10% more. Shane takes 15% more damage.', { boltStun: 0.2, bolt: 0.1, taken: 0.15 }] } },
  ]),
  melissa: web([
    { name: 'Marksman', desc: 'One arrow, one problem. Or many arrows.', color: '#ffb35a', nodes: {
      a: 'volley', b1: { crit: 0.04 }, b2: { shot: 0.07 }, c1: 'quickdraw', c2: 'hunters',
      n: ['Keen Eye', '+8% crit chance, +20% crit damage.', { crit: 0.08, critDmg: 0.2 }],
      d1: { spd: 0.06 }, d2: { shot: 0.07 }, d3: { critDmg: 0.15 }, d4: { str: 0.06 }, e1: 'rapidfire', e4: 'dawnshot',
      e2: ['In the Rhythm', 'After a critical hit, Melissa acts 35% sooner.', { critTempo: 0.35 }],
      e3: ['Opening Shot', '+45% damage to foes at full HP.', { opener: 0.45 }],
      x: ['Sunlit Arrows', 'A quarter of the damage from Melissa’s arrows heals whoever is most hurt.', { shotHeal: 0.25 }],
      u: 'heartseeker',
      k1: ['Never Stop Moving', 'Act 18% faster, and act again at once after a kill. Max HP drops 10%.', { spd: 0.18, killTurn: 1, hp: -0.1 }],
      k2: ['One Shot', 'Crit damage +60%, single arrows +10%. Skills that hit several foes deal 25% less.', { critDmg: 0.6, single: 0.1, aoe: -0.25 }] } },
    { name: 'Bloom', desc: 'Everybody gets back up.', color: '#8fe08a', nodes: {
      a: 'mend', b1: { heal: 0.09 }, b2: { mag: 0.06 }, c1: 'barkskin', c2: 'bloomburst',
      n: ['Evergreen', 'Healing skills also leave Regen for 2 turns.', { healRegen: 2 }],
      d1: { mp: 0.12 }, d2: { heal: 0.1 }, d3: { res: 0.08, hp: 0.05 }, d4: { mag: 0.06 }, e1: 'spring', e4: 'garden',
      e2: ['Overgrowth', 'Healing beyond full HP becomes a shield.', { overheal: 1 }],
      e3: ['Tough Love', 'A third of what Melissa heals also hits a random foe.', { smite: 0.33 }],
      x: ['Circle of Life', 'Half the damage from Melissa’s poison heals whoever is most hurt.', { lifePoison: 0.5 }],
      u: 'fullbloom',
      k1: ['Healer’s Oath', 'Healing +35%, skills cost 15% less. Melissa’s attacks deal 30% less.', { heal: 0.35, cheap: -0.15, all: -0.3 }],
      k2: ['Tea First', 'The party recovers 5% HP on each of Melissa’s turns. She acts 10% slower.', { harmony: 0.05, spd: -0.1 }] } },
    { name: 'Wildsong', desc: 'Pip, poison and thorns do the work.', color: '#c08aff', nodes: {
      a: 'venom', b1: { dot: 0.12 }, b2: { pet: 0.18 }, c1: 'bramble', c2: 'pip',
      n: ['Bad Berries', 'Poison can stack 2 higher, up to 7.', { poisonMax: 2 }],
      d1: { dot: 0.14 }, d2: { nature: 0.1 }, d3: { pet: 0.18, spd: 0.03 }, d4: { spd: 0.05 }, e1: 'toxic', e4: 'tailwind',
      e2: ['Slow Acting', 'Foes with 3 or more Poison hit 18% softer.', { sap: 0.18 }],
      e3: ['Good Boy', 'Pip bites twice.', { petTwice: 1 }],
      x: ['Pack Hunters', '+20% damage to poisoned foes, from Melissa and Pip.', { vsPoison: 0.2 }],
      u: 'lullaby',
      k1: ['Plague Garden', 'Poison hurts 60% more. Direct hits deal 20% less.', { dot: 0.6, direct: -0.2 }],
      k2: ['Alpha Fox', 'Pip fights beside you from the first turn and never leaves. Your own attacks deal 15% less.', { openPip: 1, pet: 0.25, direct: -0.15 }] } },
  ]),
};
WEBS.eric.nodes.s.skill = 'bash'; WEBS.shane.nodes.s.skill = 'siphon'; WEBS.melissa.nodes.s.skill = 'aimed';

/** Ready-made builds: spend points along the route, bring these skills. */
export const BUILDS = {
  eric: [
    build('The Wall', 'Hold everyone’s attention, soak it all, and let them hurt themselves on you.', '0: a b1 c1 b2 c2 n d1 e1 d2 e2 u d3 e3 k1 d4 e4 k2; 0: x; 1: d1; 2: a b1 n', 'taunt oath shieldslam brace ironwall fortress'),
    build('The Wrecking Ball', 'All offense. Build Fury, then spend it on someone’s face.', '1: a b1 n b2 c2 d2 e2 u d1 e1 c1 d3 e3 d4 e4 k2; 2: a; 1: x; 0: a b1', 'cleave haymaker rampage payback raggedcut earthbreaker'),
    build('The Captain', 'Shields, shouts and pep talks. The other two do the damage, better.', '2: a b1 c1 b2 n c2 d2 e2 u d1 e1 d3 e3 k1 d4 e4; 0: a b2 c2 d4 e4', 'secondwind rally gogogo banner ironwall together'),
    build('The Grudge', 'Half tank, half brawler. Gets hit, gets angry, hits back.', '0: a b1 c1 d1 e1; 1: a b1 n b2 c1 d1; 0: x n d2 e2 k1; 1: e1 d2 e2; 0: b2 d3 e3; 1: k1', 'taunt shieldslam brace payback rampage cleave'),
  ],
  shane: [
    build('Pyromancer', 'Stack burns, spread them, then set them all off.', '0: a b1 c1 b2 c2 n d1 e1 d2 e2 u d3 e3 k1 d4 e4 k2; 2: a b1 b2 n', 'fire fireball combust firestorm meteor siphon'),
    build('Frost Mage', 'Slow the whole field, freeze it, and shatter whoever is left.', '1: a b1 c1 b2 c2 n d2 e2 u d1 e1 d3 e3 d4 e4 x k1; 2: a b1 b2', 'siphon blizzard icelance flashfreeze ward zero'),
    build('Stormcaller', 'Quick bolts build Charge. Overload lets it all go.', '2: a b1 c1 b2 c2 n d3 e3 d2 e2 u d1 e1 d4 e4 k1; 1: a b1 c1', 'spark chain overload ballbolt quicken thunderhead'),
    build('Frostfire', 'Two schools at once: lasting fire and lasting ice, all over the place.', '0: a b1 c1 b2 c2 d4 x; 1: d1 c1 d2 e1; 0: n d2 e2 d1 e1; 1: b1 a n e2 k1', 'frostfire fireball blizzard firestorm combust flashfreeze'),
  ],
  melissa: [
    build('Sharpshooter', 'Fast, sharp and all damage. Crits speed her up.', '0: a b1 c1 b2 n d2 e2 d1 e1 u c2 d3 e3 k1 d4 e4; 2: a b2 c2 d4 e4', 'quickdraw volley hunters rapidfire dawnshot heartseeker'),
    build('Field Medic', 'Nobody falls down. If they do, they get back up.', '1: a b1 c1 b2 c2 n d2 e2 u d1 e1 d4 e4 d3 e3 k1; 2: a b2 c2 d4 e4', 'mend barkskin bloomburst garden spring fullbloom'),
    build('Fox and Thorn', 'Poison everything, let Pip loose, and wait.', '2: a b1 c1 b2 c2 n d1 e1 d3 e3 d2 e2 d4 k1 e4 k2; 2: x u; 0: a b2 n', 'venom bramble pip toxic tailwind lullaby'),
    build('Battle Healer', 'Heals by hurting things, hurts things by healing.', '1: a b1 b2 c2 n d3 e3 d4 e4; 0: a b1 c1 b2 c2 d4 x n; 1: d1 d2 e2 u; 0: d2 e2', 'mend bloomburst garden volley quickdraw hunters'),
  ],
};
