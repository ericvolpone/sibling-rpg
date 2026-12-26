/** The three siblings: base stats, per-level growth, skills learned by level, and talent trees. */
const stat = (id, name, max, req, desc, mods) => ({ id, name, max, req, desc, mods });
const skill = (id, name, req, desc) => ({ id, name, max: 1, req, desc, skill: id });

export const HEROES = {
  eric: {
    name: 'Eric', title: 'The Good Old Warrior', role: 'Melee · Tank', home: 'stonehearth', color: '#e0a13c',
    blurb: 'Stands in front, swings hard, and takes the hit so nobody else has to.',
    base: { hp: 64, mp: 16, str: 11, mag: 4, def: 11, res: 7, spd: 9, lck: 5 },
    grow: { hp: 11, mp: 2, str: 2.2, mag: 0.6, def: 2.2, res: 1.4, spd: 0.55, lck: 0.4 },
    learns: [[1, 'bash'], [1, 'taunt'], [4, 'oath'], [8, 'ironwall'], [12, 'payback']],
    gear: { weapon: 'sword1', armor: 'plate1', charm: null },
    tree: [
      { name: 'Bulwark', desc: 'Nothing gets past.', nodes: [
        stat('thickskin', 'Thick Skin', 3, 0, '+7% max HP per rank.', { hp: 0.07 }),
        stat('ironbeard', 'Iron Beard', 3, 2, '+8% DEF per rank. It’s the beard.', { def: 0.08 }),
        stat('burden', 'Shared Burden', 2, 4, 'Damage taken through Guardian’s Oath is cut by 20% per rank.', { oathCut: 0.2 }),
        stat('spikes', 'Bad Idea', 2, 5, 'Attackers take back 12% of the damage they deal Eric, per rank.', { thorns: 0.12 }),
        stat('laststand', 'Not Today', 1, 8, 'Once per battle, survive a killing blow with 25% HP.', { lastStand: 1 }),
      ] },
      { name: 'Brawler', desc: 'Hit it until it stops.', nodes: [
        stat('heavyhands', 'Heavy Hands', 3, 0, '+6% STR per rank.', { str: 0.06 }),
        skill('cleave', 'Cleave', 2, 'Learn Cleave: hit all foes.'),
        stat('grit', 'Grit', 2, 3, '+15% damage per rank while below half HP.', { grit: 0.15 }),
        skill('haymaker', 'Good Old Haymaker', 5, 'Learn a huge, armor-breaking punch.'),
        skill('earthbreaker', 'Earthbreaker', 7, 'Learn Earthbreaker: heavy damage to all foes.'),
      ] },
      { name: 'Captain', desc: 'Keep everyone moving.', nodes: [
        stat('breakfast', 'Big Breakfast', 3, 0, 'The whole party gains +4% max HP per rank.', { partyHp: 0.04 }),
        skill('secondwind', 'Second Wind', 2, 'Learn Second Wind: a big self heal.'),
        stat('loud', 'Loud Voice', 2, 3, 'Taunt and Oath last 1 more turn per rank.', { loud: 1 }),
        skill('rally', 'Rally', 5, 'Learn Rally: party-wide attack boost.'),
        stat('nobody', 'Nobody Touches Them', 1, 7, 'When an ally falls, Eric heals 30% and gains ATK up.', { avenger: 1 }),
      ] },
    ],
  },
  shane: {
    name: 'Shane', title: 'The Well-Dressed Wizard', role: 'Wand · Offensive magic', home: 'fernveil', color: '#6fa8ff',
    blurb: 'Impeccable jacket, spotless glasses, and a wand that levels buildings.',
    base: { hp: 46, mp: 34, str: 5, mag: 13, def: 7, res: 10, spd: 10, lck: 6 },
    grow: { hp: 7, mp: 4.6, str: 0.7, mag: 2.5, def: 1.3, res: 1.9, spd: 0.65, lck: 0.5 },
    learns: [[1, 'fire'], [1, 'frost'], [3, 'spark'], [6, 'focus'], [9, 'siphon']],
    gear: { weapon: 'wand1', armor: 'robe1', charm: null },
    tree: [
      { name: 'Ember', desc: 'Everything is flammable.', nodes: [
        stat('kindling', 'Kindling', 3, 0, '+8% fire damage per rank.', { fire: 0.08 }),
        skill('fireball', 'Fireball', 2, 'Learn Fireball: burn all foes.'),
        stat('linger', 'Lingering Flame', 2, 3, '+25% burn chance per rank.', { burnChance: 0.25 }),
        stat('combust', 'Combustion', 2, 5, '+12% damage to burning foes per rank.', { vsBurn: 0.12 }),
        skill('meteor', 'Meteor', 7, 'Learn Meteor: enormous damage to all foes.'),
      ] },
      { name: 'Tempest', desc: 'Cold hands, fast bolts.', nodes: [
        stat('coldsnap', 'Cold Snap', 3, 0, '+8% ice and lightning damage per rank.', { ice: 0.08, bolt: 0.08 }),
        skill('blizzard', 'Blizzard', 2, 'Learn Blizzard: chill and slow all foes.'),
        stat('static', 'Static Cling', 2, 3, 'Lightning gains +15% stun chance per rank.', { boltStun: 0.15 }),
        skill('chain', 'Chain Lightning', 5, 'Learn Chain Lightning: strike all foes.'),
        skill('zero', 'Absolute Zero', 7, 'Learn Absolute Zero: devastate one foe.'),
      ] },
      { name: 'Style', desc: 'Presentation matters.', nodes: [
        stat('tailored', 'Tailored Fit', 3, 0, '+8% DEF and RES per rank.', { def: 0.08, res: 0.08 }),
        stat('pockets', 'Deep Pockets', 2, 2, '+12% max MP per rank.', { mp: 0.12 }),
        stat('weave', 'Mana Weave', 2, 3, 'Recover 3% MP at the start of each turn, per rank.', { mpRegen: 0.03 }),
        stat('timing', 'Impeccable Timing', 2, 5, '+8% crit chance per rank.', { crit: 0.08 }),
        stat('encore', 'Encore', 1, 7, '25% chance to act again right after casting.', { encore: 0.25 }),
      ] },
    ],
  },
  melissa: {
    name: 'Melissa', title: 'The Wildflower Archer', role: 'Bow · Support magic', home: 'bloomhaven', color: '#e0567f',
    blurb: 'Never misses twice. Patches everyone up between arrows.',
    base: { hp: 50, mp: 26, str: 10, mag: 10, def: 8, res: 9, spd: 11, lck: 8 },
    grow: { hp: 8, mp: 3.5, str: 1.9, mag: 1.9, def: 1.5, res: 1.7, spd: 0.75, lck: 0.7 },
    learns: [[1, 'aimed'], [1, 'mend'], [3, 'venom'], [6, 'barkskin'], [10, 'dawnshot']],
    gear: { weapon: 'bow1', armor: 'garb1', charm: null },
    tree: [
      { name: 'Marksman', desc: 'One arrow, one problem.', nodes: [
        stat('keeneye', 'Keen Eye', 3, 0, '+5% crit chance per rank.', { crit: 0.05 }),
        skill('volley', 'Volley', 2, 'Learn Volley: arrows for all foes.'),
        stat('broadhead', 'Broadheads', 2, 3, '+8% arrow damage per rank.', { shot: 0.08 }),
        skill('hunters', "Hunter's Mark", 5, 'Learn Hunter’s Mark: +25% damage to a target.'),
        skill('heartseeker', 'Heartseeker', 7, 'Learn Heartseeker: huge crit-prone shot.'),
      ] },
      { name: 'Bloom', desc: 'Everybody gets back up.', nodes: [
        stat('greenthumb', 'Green Thumb', 3, 0, '+10% healing per rank.', { heal: 0.1 }),
        skill('bloomburst', 'Bloomburst', 2, 'Learn Bloomburst: heal the party.'),
        stat('evergreen', 'Evergreen', 2, 3, 'Healing spells also grant Regen for 1 turn per rank.', { healRegen: 1 }),
        skill('spring', 'Second Spring', 5, 'Learn Second Spring: revive an ally.'),
        stat('overgrowth', 'Overgrowth', 1, 7, 'Healing beyond full HP becomes a shield.', { overheal: 1 }),
      ] },
      { name: 'Wildsong', desc: 'The forest hums along.', nodes: [
        stat('lightstep', 'Light Step', 3, 0, '+5% SPD per rank.', { spd: 0.05 }),
        skill('pip', 'Sic ’em, Pip!', 2, 'Pip the fox joins the fight.'),
        skill('tailwind', 'Tailwind', 3, 'Learn Tailwind: haste the party.'),
        skill('lullaby', 'Lullaby', 4, 'Learn Lullaby: stun and slow foes.'),
        stat('harmony', 'Harmony', 2, 5, 'Each of Melissa’s turns heals the party for 3% HP per rank.', { harmony: 0.03 }),
      ] },
    ],
  },
};

export const HERO_IDS = Object.keys(HEROES);
export const MAX_LEVEL = 30;
export const xpNeed = (lvl) => Math.round(14 + 17 * Math.pow(lvl, 1.65));

/** Spare talent points can train a stat instead: flat gain per point, up to TRAIN_MAX points each. */
export const TRAIN = { hp: 10, mp: 5, str: 2, mag: 2, def: 2, res: 2, spd: 1, lck: 2 }, TRAIN_MAX = 10;

export const STAT_NAMES = { hp: 'HP', mp: 'MP', str: 'STR', mag: 'MAG', def: 'DEF', res: 'RES', spd: 'SPD', lck: 'LCK' };
