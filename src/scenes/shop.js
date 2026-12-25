/** Inns and shops. */
import { g, save, takeItem, giveItem } from '../core/state.js';
import { heal, statsOf } from '../core/party.js';
import { ITEMS, GEAR } from '../data/items.js';
import { HEROES, STAT_NAMES } from '../data/heroes.js';
import { list, ask, say, toast, fade, wait, el, root, esc } from '../ui/ui.js';
import { sfx } from '../core/audio.js';

export async function rest(name, price, camp) {
  if (name) {
    if ((await ask(name, `A warm bed and breakfast for ${price} gold. You have ${g.gold}.`, ['Stay the night', 'Not now'])) !== 'Stay the night') return;
    if (g.gold < price) return say(name, 'Oh, dear. You’re a little short. Come back when you’ve found some coins, or try a campfire. Those are free.');
    g.gold -= price;
  }
  await fade(true, 500); sfx('heal'); heal(g.party); if (!camp && g.map !== 'world') g.last = g.map; save(); await wait(700); await fade(false, 500); toast('HP and MP fully restored. Game saved.', 'big');
}

export const modText = (mods) => Object.entries(mods).map(([k, v]) => `${{ atk: 'Attack', matk: 'Magic' }[k] || STAT_NAMES[k]} +${v}`).join(', ');
/** Stat changes if member m wore gear id. */
export function diff(m, id) {
  const slot = GEAR[id].slot, a = statsOf(m, g.party), old = m.gear[slot]; m.gear[slot] = id; const b = statsOf(m, g.party); m.gear[slot] = old;
  const d = (n, x, y) => (x === y ? '' : `<span class="${y > x ? 'good' : 'bad'}">${n} ${y > x ? '+' : ''}${y - x}</span>`);
  return [d('Attack', a.str + a.atk, b.str + b.atk), d('Magic', a.mag + a.matk, b.mag + b.matk), d('DEF', a.def, b.def), d('RES', a.res, b.res), d('SPD', a.spd, b.spd), d('HP', a.hp, b.hp), d('MP', a.mp, b.mp), d('LCK', a.lck, b.lck)].filter(Boolean).join(' ') || '<span class="dim">No change</span>';
}
const stockTier = () => Math.min(4, g.party.length + (g.flags.swim ? 1 : 0) + (g.flags.boss_shrine ? 1 : 0));

export async function shop(name) {
  const box = el('div', 'full'); const side = el('div', 'side'), main = el('div', 'win main'), purse = el('div', 'win'); box.append(side, main); side.append(purse); root.append(box);
  const gold = () => { purse.innerHTML = `<span class="gold">${g.gold}</span> gold`; }; gold(); let tab = 0;
  for (;;) {
    main.innerHTML = `<h2>${esc(name)}</h2><div class="dim">Take your time. Everything’s priced to move.</div>`;
    const mode = await list([{ label: 'Buy items', value: 0 }, { label: 'Buy gear', value: 1 }, { label: 'Sell', value: 2 }, { label: 'Leave', value: 3 }], { parent: side, start: tab });
    if (mode === null || mode === 3) break; tab = mode; let at = 0;
    for (;;) {
      main.innerHTML = `<h2>${['Items', 'Gear', 'Sell'][mode]}</h2>`; const foot = el('div', 'foot'); let items;
      if (mode === 0) items = Object.entries(ITEMS).filter(([k, i]) => i.price && !['minnow', 'trout', 'goldfin'].includes(k) && (i.tier || 0) <= stockTier()).map(([k, i]) => ({ label: `${i.name}${g.items[k] ? `  (have ${g.items[k]})` : ''}`, right: `${i.price}g`, value: k, desc: i.desc, price: i.price }));
      else if (mode === 1) items = Object.entries(GEAR).filter(([, q]) => q.tier <= stockTier() && q.tier >= Math.max(1, stockTier() - 1) && (q.who ? g.party.some((m) => m.id === q.who) : q.price < 600)).map(([k, q]) => ({ label: `${q.name}${g.bag.includes(k) || g.party.some((m) => Object.values(m.gear).includes(k)) ? '  (owned)' : ''}`, right: `${q.price}g`, value: k, desc: gearDesc(k), price: q.price }));
      else items = [...Object.entries(g.items).filter(([k]) => ITEMS[k].price).map(([k, n]) => ({ label: `${ITEMS[k].name} ×${n}`, right: `${Math.floor(ITEMS[k].price / 2)}g`, value: k, desc: ITEMS[k].desc })), ...g.bag.map((k, i) => ({ label: GEAR[k].name, right: `${Math.floor(GEAR[k].price / 2)}g`, value: { bag: i, k }, desc: gearDesc(k) }))];
      for (const i of items) if (i.price > g.gold) { i.disabled = true; i.why = 'Not enough gold'; }
      const p = list(items, { parent: main, start: at, cls: 'closable', onMove: (i, n) => { at = n; foot.innerHTML = i.desc; } }); main.append(foot); const v = await p; if (v === null) break;
      if (mode === 0) { g.gold -= ITEMS[v].price; giveItem(v); sfx('coin'); }
      else if (mode === 1) {
        g.gold -= GEAR[v].price; sfx('coin'); const who = GEAR[v].who ? g.party.find((m) => m.id === GEAR[v].who) : null;
        if (who && (await ask('', `Equip the ${GEAR[v].name} on ${HEROES[who.id].name} now?`, ['Equip', 'Keep in bag'])) === 'Equip') equip(who, v, false); else g.bag.push(v);
      } else if (v.k) { g.bag.splice(v.bag, 1); g.gold += Math.floor(GEAR[v.k].price / 2); sfx('coin'); } else { takeItem(v); g.gold += Math.floor(ITEMS[v].price / 2); sfx('coin'); }
      gold();
    }
  }
  box.remove(); save();
}
function gearDesc(k) { const q = GEAR[k], who = g.party.filter((m) => !q.who || m.id === q.who); return `${esc(q.desc)} <span class="gold">${modText(q.mods)}</span>${who.map((m) => `<br>${HEROES[m.id].name}: ${diff(m, k)}`).join('')}`; }

export function equip(m, id, fromBag = true) {
  const slot = GEAR[id].slot; if (fromBag) g.bag.splice(g.bag.indexOf(id), 1); if (m.gear[slot]) g.bag.push(m.gear[slot]); m.gear[slot] = id;
  const s = statsOf(m, g.party); m.hp = Math.min(m.hp, s.hp); m.mp = Math.min(m.mp, s.mp);
}
