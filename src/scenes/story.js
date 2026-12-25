/** Conversations and quests. */
import { g, giveItem, takeItem, questXp, partyXp, recruit, has } from '../core/state.js';
import { QUESTS, questText, questReady } from '../data/quests.js';
import { GEAR, ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { HEROES } from '../data/heroes.js';
import { say, ask, toast, banner } from '../ui/ui.js';
import { sfx } from '../core/audio.js';
import { portrait, LOOKS } from '../art/people.js';

const faceOf = (n) => portrait(n.id, n.hero ? LOOKS[n.hero] : (n.L ??= { ...n.look, kid: n.kid }));

export async function talk(npc) {
  const face = faceOf(npc), o = { face };
  // somebody else's delivery
  for (const id of Object.keys(g.quests)) { const q = QUESTS[id]; if (g.quests[id] === 'active' && q.obj.type === 'deliver' && q.obj.npc === npc.id) { await say(npc.name, q.done, o); takeItem(q.obj.item); return finish(id); } }
  const id = npc.quest?.(g), q = id && questText(id, g), st = id && g.quests[id];
  if (q && st !== 'done') {
    if (st === 'active') { if (questReady(id, g)) { await say(npc.name, q.done, o); return finish(id); } return say(npc.name, q.active, o); }
    if (q.needs && !q.needs(g)) return say(npc.name, q.locked || npc.lines(g), o);
    const yes = await ask(npc.name, q.offer, ['I’ll do it', 'Maybe later'], o);
    if (yes !== 'I’ll do it') return say(npc.name, 'Alright. You know where to find me.', o);
    g.quests[id] = 'active'; g.killBase[id] = g.kills[q.obj.enemy] || 0; for (const [i, n] of Object.entries(q.give || {})) giveItem(i, n);
    sfx('quest'); toast(`New quest: <b class="gold">${q.name}</b>`, 'big');
    if (questReady(id, g)) await say(npc.name, 'Hold on. You’ve already done it, haven’t you? Talk to me again!', o);
    return;
  }
  await say(npc.name, npc.lines ? npc.lines(g) : 'Hello there!', o);
}

async function finish(id) {
  const q = questText(id, g), r = q.reward; g.quests[id] = 'done';
  if (q.obj.type === 'item') takeItem(q.obj.item, q.obj.n);
  const got = []; if (r.gold) { g.gold += r.gold; got.push(`${r.gold} gold`); }
  for (const [i, n] of Object.entries(r.items || {})) { giveItem(i, n); got.push(`${ITEMS[i].name}${n > 1 ? ` ×${n}` : ''}`); }
  for (const i of r.gear || []) { g.bag.push(i); got.push(GEAR[i].name); }
  if (r.flag) g.flags[r.flag] = 1;
  const xp = questXp(r.xp || 0); if (xp) got.push(`${xp} XP`);
  sfx('quest'); toast(`<b class="gold">${q.name}</b> complete!<br>${got.join(', ')}`, 'big'); if (xp) announce(partyXp(xp));
  if (r.flag === 'swim') { sfx('level'); banner('You can swim!', 'Deep water is open to you'); }
  if (q.recruit && !has(q.recruit)) {
    const m = recruit(q.recruit), H = HEROES[q.recruit]; sfx('join'); banner(`${H.name} joined the party!`, `${H.role} · Level ${m.lvl}`);
    await say('', [`${H.name}, ${H.title}, joins you at level ${m.lvl}${m.tp ? ` with ${m.tp} talent points to spend` : ''}.`, g.party.length === 3 ? 'All three siblings are back together. The world just got a little less dangerous, and a lot louder.' : 'Two down, one to go.']);
  }
  if (id === 'q_king') await say('', ['The water settles. The bells in Crossways ring until somebody asks them to stop.', 'Eric, Shane and Melissa: thank you for playing. The world is still open. There are fish to catch, and wyrms to bother.']);
}

export function announce(res) {
  for (const { m, ups } of res) { const l = ups[ups.length - 1], sk = ups.flatMap((u) => u.skills); sfx('level'); toast(`${HEROES[m.id].name} reached <b class="gold">level ${l.lvl}</b>!${sk.length ? ` Learned ${sk.map((s) => SKILLS[s].name).join(', ')}!` : ''}`); }
}
