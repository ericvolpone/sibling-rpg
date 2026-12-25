/**
 * Every ability in the game.
 * target: enemy | enemies | ally | allies | self | ko
 * kind:   phys (STR vs DEF) | shot (DEX-ish: STR vs DEF, bow) | mag (MAG vs RES) | heal | buff
 * status: applied to each target; self: applied to the user
 */
export const SKILLS = {
  attack: { name: 'Attack', kind: 'phys', target: 'enemy', power: 1, mp: 0, fx: 'slash', desc: 'A basic weapon attack.' },
  defend: { name: 'Defend', kind: 'buff', target: 'self', mp: 0, fx: 'guard', self: [{ id: 'guard', turns: 1 }], delay: 0.7, desc: 'Halve damage until your next turn, and act sooner.' },

  // Eric
  bash: { name: 'Shield Bash', kind: 'phys', target: 'enemy', power: 1.25, mp: 4, fx: 'bash', status: [{ id: 'stun', chance: 0.4, turns: 1 }], desc: 'Slam a foe. 40% chance to stun.' },
  taunt: { name: 'Taunt', kind: 'buff', target: 'self', mp: 3, fx: 'shout', self: [{ id: 'taunt', turns: 3 }, { id: 'defUp', turns: 3 }], delay: 0.6, desc: 'Foes must target Eric for 3 turns. Raises his defenses. Quick.' },
  oath: { name: "Guardian's Oath", kind: 'buff', target: 'self', mp: 6, fx: 'guard', self: [{ id: 'oath', turns: 4 }], delay: 0.6, desc: 'For 4 turns, Eric soaks half of all damage dealt to his allies. Quick.' },
  ironwall: { name: 'Iron Wall', kind: 'buff', target: 'allies', mp: 12, fx: 'guard', status: [{ id: 'shield', turns: 3, scale: 'def', amount: 1.1 }], desc: 'Shield the whole party. Scales with DEF.' },
  payback: { name: 'Payback', kind: 'phys', target: 'enemy', power: 1.4, mp: 9, fx: 'slash', special: 'payback', desc: 'Hits up to twice as hard the more HP Eric is missing.' },
  cleave: { name: 'Cleave', kind: 'phys', target: 'enemies', power: 0.85, mp: 7, fx: 'cleave', desc: 'One wide swing through every foe.' },
  haymaker: { name: 'Good Old Haymaker', kind: 'phys', target: 'enemy', power: 2.3, mp: 11, fx: 'bash', delay: 1.3, status: [{ id: 'defDown', chance: 1, turns: 3 }], desc: 'A huge, slow hit that breaks defenses.' },
  earthbreaker: { name: 'Earthbreaker', kind: 'phys', target: 'enemies', power: 1.7, mp: 20, fx: 'quake', element: 'earth', status: [{ id: 'stun', chance: 0.35, turns: 1 }], desc: 'Split the ground. Damages and may stun all foes.' },
  rally: { name: 'Rally', kind: 'buff', target: 'allies', mp: 8, fx: 'shout', status: [{ id: 'atkUp', turns: 3 }], desc: 'Raise the attack power of the whole party.' },
  secondwind: { name: 'Second Wind', kind: 'heal', target: 'self', mp: 7, fx: 'heal', percent: 0.4, desc: 'Eric recovers 40% of his max HP.' },

  // Shane
  fire: { name: 'Ember', kind: 'mag', target: 'enemy', power: 1.35, mp: 4, element: 'fire', fx: 'fire', status: [{ id: 'burn', chance: 0.25, turns: 3 }], desc: 'A flick of flame. May burn.' },
  frost: { name: 'Frostbite', kind: 'mag', target: 'enemy', power: 1.25, mp: 4, element: 'ice', fx: 'ice', status: [{ id: 'slow', chance: 0.4, turns: 3 }], desc: 'A shard of ice. May slow.' },
  spark: { name: 'Spark', kind: 'mag', target: 'enemy', power: 1.4, mp: 5, element: 'bolt', fx: 'bolt', desc: 'Snappy lightning. Stings flyers and swimmers.' },
  focus: { name: 'Adjust Glasses', kind: 'buff', target: 'self', mp: 3, fx: 'shine', self: [{ id: 'focus', turns: 4 }], delay: 0.6, desc: "Quick. Shane's next spell hits for 80% more." },
  siphon: { name: 'Siphon', kind: 'mag', target: 'enemy', power: 1.2, mp: 0, element: 'arcane', fx: 'arcane', special: 'siphon', delay: 1.2, desc: 'Free to cast. Restores MP from the damage dealt.' },
  fireball: { name: 'Fireball', kind: 'mag', target: 'enemies', power: 1.05, mp: 10, element: 'fire', fx: 'fire', status: [{ id: 'burn', chance: 0.3, turns: 3 }], desc: 'Explosive fire on every foe.' },
  meteor: { name: 'Meteor', kind: 'mag', target: 'enemies', power: 2.1, mp: 26, element: 'fire', fx: 'meteor', delay: 1.4, desc: 'Drops a rock from space on everyone involved.' },
  blizzard: { name: 'Blizzard', kind: 'mag', target: 'enemies', power: 0.95, mp: 10, element: 'ice', fx: 'ice', status: [{ id: 'slow', chance: 0.5, turns: 3 }], desc: 'A howling storm that slows every foe.' },
  chain: { name: 'Chain Lightning', kind: 'mag', target: 'enemies', power: 1.3, mp: 14, element: 'bolt', fx: 'bolt', desc: 'Lightning leaps between all foes.' },
  zero: { name: 'Absolute Zero', kind: 'mag', target: 'enemy', power: 3, mp: 22, element: 'ice', fx: 'ice', status: [{ id: 'stun', chance: 0.5, turns: 1 }], desc: 'Devastating cold on one foe. May stun.' },

  // Melissa
  aimed: { name: 'Aimed Shot', kind: 'shot', target: 'enemy', power: 1.5, mp: 4, fx: 'arrow', critBonus: 0.2, desc: 'A careful arrow with a high crit chance.' },
  mend: { name: 'Mend', kind: 'heal', target: 'ally', power: 2.2, mp: 5, fx: 'heal', desc: 'Heal one ally. Scales with MAG.' },
  venom: { name: 'Venom Arrow', kind: 'shot', target: 'enemy', power: 1.1, mp: 5, fx: 'arrow', element: 'nature', status: [{ id: 'poison', chance: 0.85, turns: 4 }], desc: 'Poisons the target over time.' },
  barkskin: { name: 'Barkskin', kind: 'buff', target: 'ally', mp: 6, fx: 'leaf', status: [{ id: 'defUp', turns: 4 }, { id: 'regen', turns: 4 }], desc: 'Raise an ally’s defenses and regenerate them.' },
  dawnshot: { name: 'Dawnshot', kind: 'shot', target: 'enemy', power: 2.1, mp: 12, fx: 'arrow', element: 'light', desc: 'An arrow of pure sunrise.' },
  volley: { name: 'Volley', kind: 'shot', target: 'enemies', power: 0.85, mp: 8, fx: 'arrow', desc: 'Rain arrows on every foe.' },
  hunters: { name: "Hunter's Mark", kind: 'buff', target: 'enemy', mp: 5, fx: 'mark', status: [{ id: 'mark', chance: 1, turns: 4 }], delay: 0.6, desc: 'Quick. The target takes 25% more damage from everyone.' },
  heartseeker: { name: 'Heartseeker', kind: 'shot', target: 'enemy', power: 2.6, mp: 18, fx: 'arrow', critBonus: 0.5, desc: 'It knows where to go. Very high crit chance.' },
  bloomburst: { name: 'Bloomburst', kind: 'heal', target: 'allies', power: 1.6, mp: 13, fx: 'heal', desc: 'Petals heal the whole party.' },
  spring: { name: 'Second Spring', kind: 'heal', target: 'ko', percent: 0.5, mp: 16, fx: 'heal', desc: 'Revive a fallen ally with half their HP.' },
  tailwind: { name: 'Tailwind', kind: 'buff', target: 'allies', mp: 11, fx: 'wind', status: [{ id: 'haste', turns: 3 }], desc: 'The whole party acts faster.' },
  pip: { name: 'Sic ’em, Pip!', kind: 'shot', target: 'enemy', power: 1.3, mp: 7, fx: 'claw', status: [{ id: 'atkDown', chance: 1, turns: 3 }], desc: 'Pip the fox bites, weakening the target’s attacks.' },
  lullaby: { name: 'Lullaby', kind: 'buff', target: 'enemies', mp: 12, fx: 'note', status: [{ id: 'stun', chance: 0.55, turns: 1 }, { id: 'slow', chance: 0.6, turns: 3 }], desc: 'A drowsy song. May stun and slow every foe.' },

  // Enemies
  e_bite: { name: 'Bite', kind: 'phys', target: 'enemy', power: 1.3, fx: 'claw' },
  e_venom: { name: 'Venom Bite', kind: 'phys', target: 'enemy', power: 0.9, fx: 'claw', status: [{ id: 'poison', chance: 0.5, turns: 3 }] },
  e_spore: { name: 'Spore Cloud', kind: 'mag', target: 'enemies', power: 0.55, fx: 'leaf', element: 'nature', status: [{ id: 'poison', chance: 0.25, turns: 3 }] },
  e_ember: { name: 'Cinder', kind: 'mag', target: 'enemy', power: 1.2, fx: 'fire', element: 'fire' },
  e_ice: { name: 'Icicle', kind: 'mag', target: 'enemy', power: 1.2, fx: 'ice', element: 'ice', status: [{ id: 'slow', chance: 0.25, turns: 2 }] },
  e_zap: { name: 'Zap', kind: 'mag', target: 'enemy', power: 1.25, fx: 'bolt', element: 'bolt' },
  e_curse: { name: 'Hex', kind: 'mag', target: 'enemy', power: 0.9, fx: 'arcane', element: 'arcane', status: [{ id: 'atkDown', chance: 0.6, turns: 3 }] },
  e_steal: { name: 'Cheap Shot', kind: 'phys', target: 'enemy', power: 1.35, fx: 'slash' },
  e_harden: { name: 'Harden', kind: 'buff', target: 'self', fx: 'guard', self: [{ id: 'defUp', turns: 3 }] },
  e_slam: { name: 'Slam', kind: 'phys', target: 'enemy', power: 1.6, fx: 'bash', delay: 1.3 },
  e_howl: { name: 'Howl', kind: 'buff', target: 'allies', fx: 'shout', status: [{ id: 'atkUp', turns: 2 }] },
  e_wave: { name: 'Crashing Wave', kind: 'mag', target: 'enemies', power: 0.85, fx: 'water', element: 'water' },
  e_quake: { name: 'Rockslide', kind: 'phys', target: 'enemies', power: 0.8, fx: 'quake', element: 'earth' },
  e_thorns: { name: 'Thornlash', kind: 'phys', target: 'enemies', power: 0.75, fx: 'leaf', element: 'nature' },
  e_regrow: { name: 'Regrow', kind: 'heal', target: 'self', percent: 0.08, fx: 'heal' },
  e_papercut: { name: 'Thousand Papercuts', kind: 'phys', target: 'enemy', power: 0.6, hits: 3, fx: 'slash' },
  e_breath: { name: 'Frost Breath', kind: 'mag', target: 'enemies', power: 0.95, fx: 'ice', element: 'ice', status: [{ id: 'slow', chance: 0.3, turns: 2 }] },
  e_doom: { name: 'Undertow', kind: 'mag', target: 'enemies', power: 1.1, fx: 'water', element: 'water', delay: 1.3 },

  // Items used in battle reuse the skill pipeline
  i_firecracker: { name: 'Firecracker', kind: 'item', target: 'enemies', flat: 45, element: 'fire', fx: 'fire' },
};

export const STATUS = {
  poison: { name: 'Poison', icon: '☠', color: '#a35fd0', bad: true },
  burn: { name: 'Burn', icon: '♨', color: '#ff8a3c', bad: true },
  stun: { name: 'Stun', icon: '✶', color: '#ffe066', bad: true },
  slow: { name: 'Slow', icon: '▼', color: '#7fb4ff', bad: true },
  haste: { name: 'Haste', icon: '»', color: '#8affc1' },
  atkUp: { name: 'ATK up', icon: '⚔', color: '#ff9d7a' },
  atkDown: { name: 'ATK down', icon: '⚔', color: '#8892a6', bad: true },
  defUp: { name: 'DEF up', icon: '⛨', color: '#9ad1ff' },
  defDown: { name: 'DEF down', icon: '⛨', color: '#8892a6', bad: true },
  regen: { name: 'Regen', icon: '✚', color: '#7ee787' },
  shield: { name: 'Shield', icon: '◈', color: '#cfe8ff' },
  taunt: { name: 'Taunting', icon: '!', color: '#ff6b6b' },
  oath: { name: 'Oath', icon: '♥', color: '#ffc857' },
  guard: { name: 'Guarding', icon: '◆', color: '#cfe8ff' },
  focus: { name: 'Focused', icon: '◎', color: '#d8a6ff' },
  mark: { name: 'Marked', icon: '⌖', color: '#ff6b6b', bad: true },
};
