/** Inns and shops. */
import { g, save, takeItem, giveItem } from '../core/state.js';
import { heal, statsOf, worth } from '../core/party.js';
import { ITEMS, GEAR } from '../data/items.js';
import { HEROES, STAT_NAMES } from '../data/heroes.js';
import { list, ask, say, toast, fade, wait, el, root, esc, chips } from '../ui/ui.js';
import { sfx } from '../core/audio.js';
import { EMBER_PLACES } from '../world/ember.js';
import { icon, gearIcon, itemIcon } from '../art/icons.js';

export async function rest(name, price, camp) {
  if (name) {
    if ((await ask(name, `A warm bed and breakfast for ${price} gold. You have ${g.gold}.`, ['Stay the night', 'Not now'])) !== 'Stay the night') return;
    if (g.gold < price) return say(name, 'Oh, dear. You’re a little short. Come back when you’ve found some coins, or try a campfire. Those are free.');
    g.gold -= price;
  }
  await fade(true, 500); sfx('heal'); heal(g.party); if (!camp && !['world', 'ember'].includes(g.map) && !g.map.includes(':')) g.last = g.map; save(); await wait(700); await fade(false, 500); toast('HP and MP fully restored. Game saved.', 'big');
}

export const modText = (mods) => Object.entries(mods).map(([k, v]) => `${{ atk: 'Attack', matk: 'Magic' }[k] || STAT_NAMES[k]} +${v}`).join(', ');
/** Stat changes if member m wore gear id. */
export function diff(m, id) {
  const slot = GEAR[id].slot, a = statsOf(m, g.party), old = m.gear[slot]; m.gear[slot] = id; const b = statsOf(m, g.party); m.gear[slot] = old;
  const d = (n, x, y) => (x === y ? '' : `<span class="${y > x ? 'good' : 'bad'}">${n} ${y > x ? '+' : ''}${y - x}</span>`);
  return [d('Attack', a.str + a.atk, b.str + b.atk), d('Magic', a.mag + a.matk, b.mag + b.matk), d('DEF', a.def, b.def), d('RES', a.res, b.res), d('SPD', a.spd, b.spd), d('HP', a.hp, b.hp), d('MP', a.mp, b.mp), d('LCK', a.lck, b.lck)].filter(Boolean).join(' ') || '<span class="dim">No change</span>';
}
/** One quick number: how much better or worse gear id is than what member m wears in that slot. */
export function delta(m, id) {
  const q = GEAR[id], old = m.gear[q.slot], a = statsOf(m, g.party), b = statsOf({ ...m, gear: { ...m.gear, [q.slot]: id } }, g.party.map((p) => (p === m ? { ...m, gear: { ...m.gear, [q.slot]: id } } : p))), w = worth(m.id, id) - worth(m.id, old);
  const [n, v] = q.slot === 'weapon' ? (m.id === 'shane' ? ['Magic', b.mag + b.matk - a.mag - a.matk] : ['Attack', b.str + b.atk - a.str - a.atk]) : q.slot === 'armor' ? ['DEF', b.def - a.def] : ['', 0], c = w > 0.01 ? 'good' : w < -0.01 ? 'bad' : 'dim';
  return `<b class="${c}">${c === 'good' ? '▲' : c === 'bad' ? '▼' : '='}${n && v ? ` ${v > 0 ? '+' : ''}${v} ${n}` : ''}</b>`;
}
/** Bag order: healing (strongest first), MP, cures, battle items, tents, then quest items. */
const rank = (k) => { const i = ITEMS[k]; return i.key ? 9e3 : i.heal ? 1e3 - i.heal : i.mp ? 1100 : i.revive ? 1200 : i.cure ? 1300 : i.skill ? 1400 : 1500; };
export const itemOrder = (a, b) => rank(a) - rank(b);
/** Best first. */
const gearOrder = (a, b) => GEAR[b].tier - GEAR[a].tier || GEAR[b].price - GEAR[a].price || (GEAR[a].who || 'z').localeCompare(GEAR[b].who || 'z');
const half = (p) => Math.floor(p / 2);
const wearers = (k) => g.party.filter((m) => !GEAR[k].who || m.id === GEAR[k].who);
/** In the bag, and worse than what everyone who could use it already wears. */
const outgrown = () => g.bag.filter((k) => GEAR[k].who && wearers(k).length && wearers(k).every((m) => worth(m.id, k) <= worth(m.id, m.gear[GEAR[k].slot])));
const ember = () => !!EMBER_PLACES[g.map];
const stockTier = () => ember() ? (['egg', 'climb', 'done'].includes(g.tale?.beat) || g.tale?.runs ? 6 : 5) : Math.min(4, g.party.length + (g.flags.swim ? 1 : 0) + (g.flags.boss_shrine ? 1 : 0));

export async function shop(name) {
  const box = el('div', 'full'); const side = el('div', 'side'), main = el('div', 'win main'), purse = el('div', 'win'); box.append(side, main); side.append(purse); root.append(box);
  const gold = () => { purse.innerHTML = `<span class="gold">${g.gold}</span> gold`; }; gold(); let tab = 0;
  for (;;) {
    main.innerHTML = `<h2>${esc(name)}</h2><div class="dim">Take your time. Everything’s priced to move.</div>`;
    const mode = await list([['Buy items', 'bag'], ['Buy gear', 'sword'], ['Sell', 'coin'], ['Leave', 'run']].map(([n, ic], value) => ({ value, html: `${icon(ic, 26)}<span>${n}</span>` })), { parent: side, start: tab, cls: 'nav four' });
    if (mode === null || mode === 3) break; tab = mode; let at = 0, armed, f = 0;
    for (;;) {
      const filters = mode === 0 ? [] : mode === 1 ? ['All', ...g.party.map((m) => HEROES[m.id].name), 'Charms'] : ['Gear', 'Items'], ref = {}, foot = el('div', 'foot'); let items;
      main.innerHTML = `<h2>${['Items', 'Gear', 'Sell'][mode]} <span class="gold" style="float:right;margin-right:44px;font-size:22px">${g.gold}g</span></h2>`; if (filters.length) main.append(chips(filters, f, (i) => { f = i; at = 0; armed = undefined; ref.done('turn'); }));
      if (mode === 0) items = Object.entries(ITEMS).filter(([k, i]) => i.price && !['minnow', 'trout', 'goldfin'].includes(k) && (!i.camp || ember()) && (i.tier || 0) <= stockTier()).sort(([a], [b]) => itemOrder(a, b)).map(([k, i]) => ({ value: k, price: i.price, act: `Buy ${i.price}g`, desc: `<b class="gold">${i.name}</b> ${i.desc}`, html: `${itemIcon(k, 30)}<span>${i.name}<small>${g.items[k] ? `You have ${g.items[k]}` : 'None in your bag'}</small></span><em>${i.price}g</em>` }));
      else if (mode === 1) items = Object.entries(GEAR).filter(([, q]) => q.tier <= stockTier() && q.tier >= Math.max(1, stockTier() - 1) && (q.who ? g.party.some((m) => m.id === q.who) : q.price < 600)).filter(([, q]) => !f || (f === filters.length - 1 ? !q.who : q.who === g.party[f - 1].id)).map(([k]) => k).sort(gearOrder).map((k) => { const q = GEAR[k], w = wearers(k), worn = g.party.some((m) => m.gear[q.slot] === k), own = worn || g.bag.includes(k); return { value: k, price: q.price, act: `Buy ${q.price}g`, desc: gearDesc(k), html: `${gearIcon(k, 32)}<span>${q.name}<small>${q.who ? HEROES[q.who].name : 'Anyone'}${own ? ` · <i class="gold">${worn ? 'worn' : 'in your bag'}</i>` : ''}</small></span><em>${q.who && !worn ? `${delta(w[0], k)}<br>` : ''}${q.price}g</em>` }; });
      else if (f === 0) items = [...new Set(g.bag)].sort(gearOrder).map((k) => { const n = g.bag.filter((x) => x === k).length, q = GEAR[k], w = wearers(k); return { value: `g:${k}`, act: `Sell ${half(q.price)}g`, desc: gearDesc(k), html: `${gearIcon(k, 32)}<span>${q.name}${n > 1 ? ` ×${n}` : ''}<small>${q.who ? HEROES[q.who].name : 'Anyone'}</small></span><em>${q.who && w.length ? `${delta(w[0], k)}<br>` : ''}${half(q.price)}g</em>` }; });
      else items = Object.keys(g.items).filter((k) => ITEMS[k].price).sort(itemOrder).map((k) => ({ value: k, act: `Sell ${half(ITEMS[k].price)}g`, desc: `<b class="gold">${ITEMS[k].name}</b> ${ITEMS[k].desc}`, html: `${itemIcon(k, 30)}<span>${ITEMS[k].name}<small>You have ${g.items[k]}</small></span><em>${half(ITEMS[k].price)}g</em>` }));
      for (const i of items) if (i.price > g.gold) { i.disabled = true; i.why = 'Not enough gold'; }
      const old = mode === 2 && f === 0 ? outgrown() : [], sum = old.reduce((a, k) => a + half(GEAR[k].price), 0); if (old.length) { const b = el('button', 'chip wide', `Sell ${old.length} outgrown piece${old.length > 1 ? 's' : ''} for <b class="gold">${sum}g</b>`); b.type = 'button'; b.onclick = () => ref.done('old'); main.append(b); }
      const p = list(items, { parent: main, start: at, armed, cls: 'closable rows', foot, ref, onMove: (i, n) => { at = n; }, onKey: (a) => { if (!filters.length || (a !== 'left' && a !== 'right')) return false; f = (f + (a === 'left' ? -1 : 1) + filters.length) % filters.length; at = 0; armed = undefined; ref.done('turn'); return true; } }); main.append(foot); const v = await p; if (v === null) break; if (v === 'turn') continue;
      armed = v;
      if (v === 'old') { if ((await ask('', `Sell these for ${sum} gold? ${old.map((k) => GEAR[k].name).join(', ')}. Everyone already wears something as good or better.`, ['Sell them', 'Keep them'])) === 'Sell them') { for (const k of old) g.bag.splice(g.bag.indexOf(k), 1); g.gold += sum; sfx('coin'); } }
      else if (mode === 0) { g.gold -= ITEMS[v].price; giveItem(v); sfx('coin'); }
      else if (mode === 1) {
        g.gold -= GEAR[v].price; sfx('coin'); const who = GEAR[v].who ? g.party.find((m) => m.id === GEAR[v].who) : null; armed = undefined;
        if (who && (await ask('', `Equip the ${GEAR[v].name} on ${HEROES[who.id].name} now?`, ['Equip', 'Keep in bag'])) === 'Equip') equip(who, v, false); else g.bag.push(v);
      } else if (v.startsWith('g:')) { const k = v.slice(2); g.bag.splice(g.bag.indexOf(k), 1); g.gold += half(GEAR[k].price); sfx('coin'); } else { takeItem(v); g.gold += half(ITEMS[v].price); sfx('coin'); }
      gold();
    }
  }
  box.remove(); save();
}
function gearDesc(k) { const q = GEAR[k], who = g.party.filter((m) => !q.who || m.id === q.who); return `<b class="gold">${q.name}</b> ${modText(q.mods)} <span class="dim">${esc(q.desc)}</span>${who.map((m) => `<br>${HEROES[m.id].name}: ${diff(m, k)}`).join('')}`; }

export function equip(m, id, fromBag = true) {
  const slot = GEAR[id].slot; if (fromBag) g.bag.splice(g.bag.indexOf(id), 1); if (m.gear[slot]) g.bag.push(m.gear[slot]); m.gear[slot] = id;
  const s = statsOf(m, g.party); m.hp = Math.min(m.hp, s.hp); m.mp = Math.min(m.mp, s.mp);
}
