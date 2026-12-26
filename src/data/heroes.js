/** The three siblings: base stats and per-level growth. Talents and skills are in webs.js. */
export const LOADOUT = 6; // skills each sibling can bring into a fight
export const START_POINTS = 2;

export const HEROES = {
  eric: {
    name: 'Eric', title: 'The Good Old Warrior', role: 'Melee · Tank', home: 'stonehearth', color: '#e0a13c',
    blurb: 'Stands in front, swings hard, and takes the hit so nobody else has to.',
    base: { hp: 64, mp: 16, str: 11, mag: 4, def: 11, res: 7, spd: 9, lck: 5 },
    grow: { hp: 11, mp: 2, str: 2.2, mag: 0.6, def: 2.2, res: 1.4, spd: 0.55, lck: 0.4 },
    gear: { weapon: 'sword1', armor: 'plate1', charm: null },
  },
  shane: {
    name: 'Shane', title: 'The Well-Dressed Wizard', role: 'Wand · Offensive magic', home: 'fernveil', color: '#6fa8ff',
    blurb: 'Impeccable jacket, spotless glasses, and a wand that levels buildings.',
    base: { hp: 46, mp: 34, str: 5, mag: 13, def: 7, res: 10, spd: 10, lck: 6 },
    grow: { hp: 7, mp: 4.6, str: 0.7, mag: 2.5, def: 1.3, res: 1.9, spd: 0.65, lck: 0.5 },
    gear: { weapon: 'wand1', armor: 'robe1', charm: null },
  },
  melissa: {
    name: 'Melissa', title: 'The Wildflower Archer', role: 'Bow · Support magic', home: 'bloomhaven', color: '#e0567f',
    blurb: 'Never misses twice. Patches everyone up between arrows.',
    base: { hp: 50, mp: 26, str: 10, mag: 10, def: 8, res: 9, spd: 11, lck: 8 },
    grow: { hp: 8, mp: 3.5, str: 1.9, mag: 1.9, def: 1.5, res: 1.7, spd: 0.75, lck: 0.7 },
    gear: { weapon: 'bow1', armor: 'garb1', charm: null },
  },
};

export const HERO_IDS = Object.keys(HEROES);
export const MAX_LEVEL = 40, EMBER_LEVEL = 30; // Cinderreach opens at 30
export const xpNeed = (lvl) => Math.round(14 + 17 * Math.pow(lvl, 1.65));

/** Talent points can also train a stat: flat gain per point, up to TRAIN_MAX points each. */
export const TRAIN = { hp: 10, mp: 5, str: 2, mag: 2, def: 2, res: 2, spd: 1, lck: 2 }, TRAIN_MAX = 10;

export const STAT_NAMES = { hp: 'HP', mp: 'MP', str: 'STR', mag: 'MAG', def: 'DEF', res: 'RES', spd: 'SPD', lck: 'LCK' };
