/**
 * Templates are level-1 multipliers; makeEnemy() scales them. `art` names a painter in art/monsters.js,
 * `hue` recolors it. skills: [id, weight].
 */
const e = (name, art, m, o = {}) => ({ name, art, m, xp: 1, gold: 1, weak: [], resist: [], skills: [], ...o });
export const ENEMIES = {
  slime: e('Dewslime', 'slime', { hp: 0.9, atk: 0.85, mag: 0.8, def: 0.8, res: 0.8, spd: 0.8 }, { weak: ['fire', 'bolt'], drop: ['herb', 0.2] }),
  rat: e('Alley Rat', 'rat', { hp: 0.8, atk: 1, mag: 0.6, def: 0.8, res: 0.8, spd: 1.2 }, { gold: 1.5, skills: [['e_steal', 1]], drop: ['potion', 0.12] }),
  bee: e('Bumblebrute', 'bee', { hp: 0.75, atk: 1, mag: 0.7, def: 0.75, res: 0.9, spd: 1.35 }, { weak: ['fire', 'bolt'], skills: [['e_venom', 1]], drop: ['honey', 0] }),
  wolf: e('Greyback Wolf', 'wolf', { hp: 1, atk: 1.12, mag: 0.6, def: 0.9, res: 0.85, spd: 1.2 }, { weak: ['fire'], skills: [['e_bite', 2], ['e_howl', 0.6]], drop: ['herb', 0.15] }),
  beetle: e('Boulderbug', 'beetle', { hp: 1.05, atk: 1, mag: 0.6, def: 1.7, res: 0.75, spd: 0.7 }, { weak: ['ice', 'water'], resist: ['bolt'], skills: [['e_harden', 0.5]], drop: ['ore', 0] }),
  hawk: e('Cliff Hawk', 'hawk', { hp: 0.8, atk: 1.15, mag: 0.7, def: 0.7, res: 0.9, spd: 1.5 }, { weak: ['bolt', 'ice'], skills: [['e_bite', 1]], drop: ['potion', 0.1] }),
  mushroom: e('Grumblecap', 'mushroom', { hp: 1.1, atk: 0.8, mag: 1, def: 0.95, res: 1, spd: 0.75 }, { weak: ['fire'], resist: ['nature', 'water'], skills: [['e_spore', 1.2]], drop: ['antidote', 0.2] }),
  wisp: e('Fernwisp', 'wisp', { hp: 0.7, atk: 0.6, mag: 1.2, def: 1.1, res: 1.2, spd: 1.25 }, { weak: ['ice', 'light'], resist: ['fire'], skills: [['e_ember', 2]], drop: ['ether', 0.1] }),
  spider: e('Hollow Spider', 'spider', { hp: 0.95, atk: 1.1, mag: 0.7, def: 0.95, res: 0.8, spd: 1.15 }, { weak: ['fire', 'ice'], skills: [['e_venom', 1.4]], drop: ['antidote', 0.2] }),
  thornling: e('Thornling', 'thornling', { hp: 1, atk: 1, mag: 0.8, def: 1.05, res: 0.9, spd: 0.95 }, { weak: ['fire', 'ice'], resist: ['water', 'nature'], skills: [['e_bite', 1]], drop: ['herb', 0.3] }),
  bandit: e('Road Bandit', 'bandit', { hp: 1.05, atk: 1.1, mag: 0.7, def: 1, res: 0.9, spd: 1.1 }, { gold: 2.5, weak: [], skills: [['e_steal', 1.5]], drop: ['potion', 0.2] }),
  bat: e('Gloombat', 'bat', { hp: 0.7, atk: 0.95, mag: 0.8, def: 0.7, res: 0.9, spd: 1.5 }, { weak: ['bolt', 'light'], skills: [['e_bite', 1]] }),
  golem: e('Rubble Golem', 'golem', { hp: 1.5, atk: 1.25, mag: 0.5, def: 1.6, res: 0.7, spd: 0.6 }, { xp: 1.5, weak: ['water', 'ice'], resist: ['fire', 'bolt'], skills: [['e_slam', 1.2]], drop: ['hipotion', 0.08] }),
  ghost: e('Lost Shade', 'ghost', { hp: 0.85, atk: 0.7, mag: 1.2, def: 1.4, res: 0.9, spd: 1.1 }, { weak: ['light', 'fire'], skills: [['e_curse', 2]], drop: ['ether', 0.12] }),
  tome: e('Biting Tome', 'tome', { hp: 0.9, atk: 1.05, mag: 1.1, def: 0.9, res: 1.3, spd: 1.1 }, { weak: ['fire'], resist: ['arcane'], skills: [['e_zap', 1], ['e_papercut', 1]], drop: ['ether', 0.15] }),
  crab: e('Pinchcrab', 'crab', { hp: 1.05, atk: 1.15, mag: 0.6, def: 1.6, res: 0.7, spd: 0.8 }, { weak: ['bolt', 'ice'], resist: ['water'], skills: [['e_harden', 0.5], ['e_bite', 1]], drop: ['potion', 0.15] }),
  jelly: e('Lantern Jelly', 'jelly', { hp: 0.9, atk: 0.6, mag: 1.2, def: 0.8, res: 1.2, spd: 1 }, { weak: ['bolt'], resist: ['water'], skills: [['e_zap', 1.5]], drop: ['ether', 0.12] }),
  fishman: e('Brine Raider', 'fishman', { hp: 1.15, atk: 1.2, mag: 0.9, def: 1.05, res: 1, spd: 1.05 }, { gold: 1.6, weak: ['bolt'], resist: ['water', 'ice'], skills: [['e_wave', 0.7], ['e_steal', 1]], drop: ['hipotion', 0.1] }),
  snowwolf: e('Rimefang', 'wolf', { hp: 1.05, atk: 1.2, mag: 0.9, def: 0.95, res: 1, spd: 1.25 }, { hue: 'ice', weak: ['fire'], resist: ['ice'], skills: [['e_bite', 1.5], ['e_howl', 0.5]], drop: ['hipotion', 0.08] }),
  iceling: e('Iceling', 'wisp', { hp: 0.8, atk: 0.6, mag: 1.25, def: 1.1, res: 1.3, spd: 1.2 }, { hue: 'ice', weak: ['fire'], resist: ['ice'], skills: [['e_ice', 2]], drop: ['ether', 0.15] }),
  icegolem: e('Glacier Golem', 'golem', { hp: 1.6, atk: 1.25, mag: 0.8, def: 1.5, res: 0.9, spd: 0.65 }, { hue: 'ice', xp: 1.5, weak: ['fire'], resist: ['ice', 'water'], skills: [['e_slam', 1], ['e_ice', 0.6]], drop: ['hipotion', 0.15] }),
  skeleton: e('Tidebound Knight', 'skeleton', { hp: 1.25, atk: 1.25, mag: 0.8, def: 1.25, res: 0.9, spd: 0.95 }, { xp: 1.2, weak: ['light', 'fire'], resist: ['ice'], skills: [['e_slam', 0.8]], drop: ['salts', 0.08] }),

  // Bosses. `solo` scales how much they soften for a party of one or two.
  gravelmaw: e('Gravelmaw', 'gravelmaw', { hp: 5, atk: 1.1, mag: 0.7, def: 1.25, res: 0.8, spd: 0.8 }, { boss: true, xp: 6, gold: 8, weak: ['ice', 'water'], resist: ['fire', 'bolt'], skills: [['e_slam', 1.2], ['e_quake', 1.2], ['e_harden', 0.4]] }),
  briarqueen: e('Briar Queen', 'briarqueen', { hp: 5, atk: 1.18, mag: 1.18, def: 1, res: 1, spd: 0.95 }, { boss: true, xp: 6, gold: 8, weak: ['fire', 'ice'], resist: ['nature', 'water'], skills: [['e_thorns', 1.3], ['e_spore', 0.8], ['e_regrow', 0.5]] }),
  paperwarden: e('The Paper Warden', 'paperwarden', { hp: 7, atk: 1.38, mag: 1.42, def: 1, res: 1.35, spd: 1.15 }, { boss: true, xp: 8, gold: 10, weak: ['fire'], resist: ['arcane', 'bolt'], skills: [['e_papercut', 1.5], ['e_curse', 1], ['e_zap', 1]] }),
  barnaclejaw: e('Old Barnaclejaw', 'barnaclejaw', { hp: 7, atk: 1.5, mag: 1.3, def: 1.45, res: 0.85, spd: 0.8 }, { boss: true, xp: 8, gold: 10, weak: ['bolt', 'ice'], resist: ['water'], skills: [['e_slam', 1.2], ['e_wave', 1.3], ['e_harden', 0.4]] }),
  rimewyrm: e('Rime Wyrm', 'rimewyrm', { hp: 8, atk: 1.2, mag: 1.2, def: 1.15, res: 1.15, spd: 1.1 }, { boss: true, xp: 10, gold: 12, weak: ['fire'], resist: ['ice', 'water'], skills: [['e_breath', 1.4], ['e_bite', 1.2]] }),
  drownedking: e('The Drowned King', 'drownedking', { hp: 10, atk: 1.25, mag: 1.2, def: 1.2, res: 1.15, spd: 1.05 }, { boss: true, xp: 14, gold: 20, weak: ['light', 'bolt'], resist: ['water', 'ice'], skills: [['e_slam', 1], ['e_doom', 1], ['e_curse', 0.8], ['e_wave', 0.8]] }),
};

export const ENCOUNTERS = {
  highlands: ['wolf', 'beetle', 'hawk', 'rat'],
  fernwood: ['mushroom', 'wisp', 'spider', 'slime'],
  meadow: ['slime', 'bee', 'thornling', 'rat'],
  heartland: ['slime', 'wolf', 'bandit', 'bee'],
  mirewood: ['spider', 'mushroom', 'ghost', 'bat'],
  saltcoast: ['crab', 'bandit', 'hawk', 'jelly'],
  frost: ['snowwolf', 'iceling', 'icegolem'],
  sea: ['jelly', 'fishman', 'crab'],
  quarry: ['bat', 'beetle', 'golem', 'rat'],
  inkspire: ['tome', 'wisp', 'ghost'],
  thornroot: ['thornling', 'spider', 'mushroom'],
  grotto: ['crab', 'jelly', 'bat', 'fishman'],
  frostpeak: ['snowwolf', 'iceling', 'icegolem'],
  shrine: ['fishman', 'ghost', 'skeleton'],
};
