/** What each weapon and armor looks like when worn. People.js draws from this; so do the gear icons. */
const sword = (len, blade, edge, guard, o = {}) => ({ len, blade, edge, guard, ...o });
const wand = (len, stick, band, gem, r, o = {}) => ({ len, stick, band, gem, r, ...o });
const bow = (h, wood, lite, dark, string, o = {}) => ({ h, wood, lite, dark, string, ...o });
export const WEAPONS = {
  sword1: sword(0.85, '#8f9bb0', '#e8eef8', '#8a5a30'),
  sword2: sword(1, '#7a6a5a', '#d8c8a8', '#5a4030', { wide: 1 }),
  sword3: sword(1.18, '#7fa8c8', '#e0f8ff', '#3fae9a', { curve: 1 }),
  sword4: sword(1.25, '#8a94b0', '#f4f8ff', '#d8a53a', { wide: 1 }),
  sword5: sword(1.5, '#d89a2c', '#fff6c8', '#c8303f', { wide: 1, glow: '#ffd76a' }),
  wand1: wand(0.9, '#7a5230', '#5a8a40', '#9ae07a', 1.6),
  wand2: wand(1, '#5b3a22', '#ffc83a', '#ffd76a', 2),
  wand3: wand(1.15, '#3a4a70', '#ffe066', '#6fe0ff', 2.4, { sparks: '#ffe066' }),
  wand4: wand(1.3, '#1d1826', '#a86ae0', '#c04aff', 2.6, { claw: '#4a3a60' }),
  wand5: wand(1.5, '#f3efe6', '#ffc83a', '#ff4a6a', 3.2, { sparks: '#ffffff', claw: '#ffc83a' }),
  bow1: bow(14, '#a86a34', '#d8a05a', '#7a4520', '#efe6d0'),
  bow2: bow(15, '#5a7a3a', '#8fb05a', '#3a5028', '#efe6d0', { thorns: '#c8405a' }),
  bow3: bow(17, '#8a5a40', '#f3e8d0', '#4a3024', '#ffffff', { feather: '#e8e2d0' }),
  bow4: bow(17, '#7a6ad0', '#d8c8ff', '#4a3a90', '#d8f0ff', { gem: '#c8a8ff', feather: '#e8a8e0' }),
  bow5: bow(18, '#e0a02c', '#fff2b0', '#a85a1c', '#fff6c8', { gem: '#ff7a3c', glow: '#ffe066' }),
};
/** Merged over the sibling's own look. sleeve: arm color. */
export const OUTFITS = {
  plate1: { top: '#2c2b36', print: '#d8d4c8', pauldron: null, shield: ['#8a6238', '#a8763e', '#d8c8a8'] },
  plate2: { top: '#7a4f2c', print: null, studs: '#ffd98a', pauldron: '#8a5a34', shield: ['#a8763e', '#7a4f2c', '#e6c65a'] },
  plate3: { top: '#8a94a6', print: null, mail: '#c8d0de', sleeve: '#8a94a6', pauldron: '#6a7488', bottom: '#4a4a5c', shield: ['#8f9bb0', '#3c5688', '#dfe6f0'] },
  plate4: { top: '#b8c4d8', print: null, plate: '#eef4ff', sleeve: '#9aa6bc', pauldron: '#dfe8f6', sash: '#2f7a4a', bottom: '#6a7488', cape: '#2f6a44', shield: ['#dfe8f6', '#2f7a4a', '#ffd76a'] },
  plate5: { top: '#4a5470', print: null, plate: '#7a88b0', sleeve: '#3c4560', pauldron: '#ffb340', gem: '#ff9a2c', bottom: '#363e58', cape: '#a8283c', belt: '#c8862c', shield: ['#ffb340', '#363e58', '#ff9a2c'] },
  robe1: { coat: false, top: '#f0eef8', sleeve: '#f0eef8', tie: '#3f6fb0', bottom: '#8a6b4c' },
  robe2: { coat: false, top: '#8a2448', sleeve: '#f0eef8', tie: '#ffc83a', vest: '#f0eef8', buttons: '#ffd76a', bottom: '#3a3444' },
  robe3: { top: '#2b3a6b', shirt: '#eceaf2', trim: '#e0b354' },
  robe4: { top: '#2a2a38', shirt: '#3a4a60', trim: '#4ae0e0', runes: '#6ffcf0', bottom: '#24242f' },
  robe5: { top: '#f3ead8', shirt: '#6a2a8a', trim: '#ffb82c', runes: '#d88aff', bottom: '#4a2468', cape: '#6a2a8a' },
  garb1: { top: '#8d2546', bottom: '#2a2433', floral: ['#e8697e', '#c79ae0', '#f3efe6'] },
  garb2: { top: '#6a5a34', bottom: '#4a3a28', floral: ['#8fb05a', '#c8a860', '#8fb05a'], cape: '#4f7a3c', collar: '#6f9a4c' },
  garb3: { top: '#3f7a4a', bottom: '#5a4028', floral: ['#8fd06a', '#6fae4a', '#c8e88a'], leaves: '#8fd06a', sleeve: '#3a6a40' },
  garb4: { top: '#2a5a6a', bottom: '#24405a', floral: ['#ffc83a', '#ff8a5a', '#ffe6a0'], fur: '#e8dcc8', cape: '#8a4a30', sleeve: '#2a5a6a' },
  garb5: { top: '#d8f0c8', bottom: '#b8e0b0', floral: ['#ff9ac0', '#ffe066', '#ffffff'], gown: true, leaves: '#ffd76a', trimHem: '#ffd76a', cape: '#f0b8d8' },
};
