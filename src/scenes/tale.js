/** Plays the story scenes in story/ember.js: puts their words on screen, runs their fights, and remembers. */
import { g, save, giveLoot, questXp, partyXp, avgLevel } from '../core/state.js';
import { heal, gainXp } from '../core/party.js';
import { xpNeed, EMBER_LEVEL } from '../data/heroes.js';
import { CAST, SCENES, AUTO, newTale, retell, meetSable } from '../story/ember.js';
import { say, ask, toast, banner } from '../ui/ui.js';
import { sfx } from '../core/audio.js';
import { portrait, LOOKS } from '../art/people.js';
import { ENEMIES, ENCOUNTERS } from '../data/enemies.js';
import { makeEnemy, rollGroup } from '../core/battle.js';
import { EMBER_PLACES } from '../world/ember.js';
import { announce } from './story.js';
import { field } from './field.js';

const SIBS = { eric: 'Eric', shane: 'Shane', melissa: 'Melissa' };
const nameOf = (w) => SIBS[w] || CAST[w]?.name || '';
const faceOf = (w) => (LOOKS[w] ? portrait(w, LOOKS[w]) : CAST[w]?.look ? portrait(w, (CAST[w].L ??= { ...CAST[w].look, kid: CAST[w].kid })) : undefined);
export const tale = () => (g.tale ??= newTale());
export const minLevel = () => Math.min(...g.party.map((m) => m.lvl));

class Lost extends Error {}
let again = null, running = 0; // a scene that ended in a lost fight: { scene, picks, won }
/** Runs a scene from start to finish. If a fight in it is lost, the next try can pick up at that fight. */
export async function runScene(scene) {
  const s = tale(); let skip = null; const picks = [], from = again?.scene === scene ? again : null; let won = 0; field.locked = true;
  if (from) { const v = await ask('', 'You’ve been here before. Pick up where the fight went wrong?', ['Back to the fight', 'From the beginning'], { cancel: false }); if (v === 'Back to the fight') skip = { picks: [...from.picks], won: from.won }; }
  again = null; running++; field.scripted = true; const quiet = () => skip !== null;
  const t = {
    s,
    async talk(lines) { if (quiet()) return; for (const [w, ...pages] of lines) await say(nameOf(w), pages, { face: faceOf(w) }); },
    async pick(w, text, options) {
      const k = quiet() ? skip.picks.shift() : undefined, o = options.find((x) => x[0] === k); if (o) { picks.push(k); return k; } skip = null;
      const v = await ask(nameOf(w), text, options.map(([value, label]) => ({ value, label })), { face: faceOf(w), cancel: false }); picks.push(v); return v;
    },
    async fight(ids, { lv, boss = false }) {
      if (quiet() && skip.won > 0) { skip.won--; won++; return; } skip = null;
      const r = await field.fight(ids.map((e) => makeEnemy(e, lv, g.party.length)), { boss }); field.locked = true;
      if (r !== 'win') { again = { scene, picks, won }; throw new Lost(); } won++;
    },
    async give(loot) { if (quiet()) return; sfx('chest'); toast(`You got: <b class="gold">${giveLoot(loot)}</b>`, 'big'); },
    async gold(n) { if (quiet()) return; g.gold += n; sfx('coin'); toast(`<b class="gold">${n} gold</b>`, 'big'); },
    pay(n) { if (quiet()) return true; if (g.gold < n) return false; g.gold -= n; sfx('coin'); return true; },
    async xp(k) { if (quiet()) return; const n = questXp(k); toast(`${n} XP`, 'big'); announce(partyXp(n)); field.refresh(); },
    async heal() { if (quiet()) return; heal(g.party); sfx('heal'); toast('HP and MP fully restored.', 'big'); field.refresh(); },
    log(x) { if (!quiet()) s.log.push(x); }, title(a, b) { sfx('quest'); banner(a, b); }, sfx,
    async goto(map, by) { const p = EMBER_PLACES[by]; await field.warp(map, p ? p.x : 16, p ? p.y + 1 : 17, 'down'); field.locked = true; },
  };
  try { await scene(t); return true; } catch (e) { if (!(e instanceof Lost)) throw e; return false; } finally { running--; field.scripted = field.locked = false; if (field.map.delve) field.resettle(); field.sync(); save(); }
}
/** Scenes that begin on their own when you walk in. */
export async function autos() { const a = !running && g.tale && (AUTO[g.map] || []).find((x) => x.when(g.tale)); if (a) await runScene(a.run); }
export const sceneOn = (id) => !!g.tale && SCENES[id].when(g.tale);
/** Bosses get a chance to be backed away from. */
export async function face(id) {
  const S = SCENES[id]; if (S.boss && again?.scene !== S.run) { const v = await ask('', `${ENEMIES[S.boss].name.replace(/^Hammer$/, 'Hammer and Tongs').replace(/^Burning Pilgrim$/, 'Something in pilgrim’s robes')} is right in front of you. Your party is level ${avgLevel()}. Ready?`, ['Step forward', 'Back away']); if (v !== 'Step forward') return; }
  await runScene(S.run);
}

// ------------------------------------------------------------------ Sable: the way between worlds
const TRIALS = ['quarry', 'frost', 'gravelmaw', 'sea', 'thornroot', 'briarqueen', 'inkspire', 'shrine', 'paperwarden', 'frostpeak', 'grotto', 'barnaclejaw', 'sea', 'rimewyrm', 'shrine', 'drownedking'];
export async function sable() {
  const s = tale(), o = { face: faceOf('sable') }, here = field.map.id === 'crossways', name = CAST.sable.name;
  if (here && !s.met) await runScene(meetSable);
  if (!here) {
    if (s.beat === 'done') { const v = await ask(name, `The road back to Crossways is open. Or I could tell it again from the beginning, and you could choose differently.${s.ends?.length ? ` You’ve seen ${s.ends.length} of 3 endings.` : ''}`, [{ label: 'Take us to Crossways', value: 'go' }, { label: 'Tell it again', value: 'again' }, { label: 'Not now', value: 0 }], o);
      if (v === 'again') { if ((await ask(name, 'You’ll keep your levels, your gear and your gold. Everything you chose here starts over.', ['Start the story over', 'Leave it as it is'], o)) === 'Start the story over') { g.tale = retell(s); g.tale.arrived = 1; g.puz = {}; await field.warp('cinderhold', 16, 23, 'up'); } return; }
      if (v === 'go') await home(); return; }
    if ((await ask(name, 'Need to get back to Crossways for a while? The story will keep. Mostly.', ['Take us to Crossways', 'Stay here'], o)) === 'Take us to Crossways') await home(); return;
  }
  const low = minLevel();
  if (s.arrived || low >= EMBER_LEVEL) {
    const v = await ask(name, s.arrived ? 'Back to the heat?' : 'You’re ready. You can come home any time you like: find me in Cinderhold. Shall we?', ['Go to Cinderreach', 'Not yet'], o);
    if (v === 'Go to Cinderreach') { s.arrived = 1; g.last = 'cinderhold'; await field.warp('cinderhold', 16, 23, 'up'); }
    return;
  }
  for (;;) {
    const v = await ask(name, [...(s.trials ? [] : ['Cinderreach would eat you alive right now. You need to be level 30, all three of you.', 'I carry embers from home. They remember things. Walk through one, and it’ll put you up against something you’ve met before, only meaner. Win, and you’ll each come out a level stronger.']), `Your lowest is level ${minLevel()}. You need ${EMBER_LEVEL}. Ready for an ember?`], ['Walk through an ember', 'Not now'], o);
    if (v !== 'Walk through an ember') return;
    const k = TRIALS[(s.trials || 0) % TRIALS.length], lv = Math.max(18, Math.min(30, avgLevel())), foes = ENEMIES[k] ? [makeEnemy(k, lv, 3)] : rollGroup(ENCOUNTERS[k], lv, 3);
    heal(g.party); const r = await field.fight(foes, { boss: !!ENEMIES[k] }); if (r === 'lose') return; field.locked = true; if (r !== 'win') continue;
    s.trials = (s.trials || 0) + 1; const ups = []; for (const m of g.party) if (m.lvl < EMBER_LEVEL) ups.push(...partyXpFor(m)); heal(g.party); announce(ups); field.refresh(); save();
    if (minLevel() >= EMBER_LEVEL) { await say(name, ['That’s it. Thirty, all of you. There’s nothing left in my embers that’ll slow you down.', 'Buy what you need. Then come and tell me you’re ready to go.'], o); return; }
  }
}
const partyXpFor = (m) => [{ m, ups: gainXp(m, xpNeed(m.lvl) - m.xp, g.party) }];
async function home() { g.last = 'crossways'; await field.warp('crossways', 16, 17, 'up'); }
