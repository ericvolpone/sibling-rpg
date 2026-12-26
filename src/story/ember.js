/**
 * Campaign two: The Long Burn. All of its words, people and consequences.
 *
 * `s` (g.tale) remembers what you decided. Scenes are async functions that talk through `t`
 * (see scenes/tale.js for the real one, scripts/check-story.mjs for one that tries every answer):
 *   t.talk([[who, line, ...more]])   t.pick(who, text, [[key, label]])   t.fight([ids], {lv, boss})
 *   t.give(loot)  t.gold(n)  t.xp(levels)  t.log(text)  t.goto(map)  t.title(a, b)  t.sfx(name)  t.heal()
 * Losing a fight abandons the scene, so a scene only changes `s` once its fights are won.
 */
const L = (skin, hair, hairStyle, top, bottom, o = {}) => ({ skin, hair, hairStyle, top, bottom, ...o });
const A = '#f0c8a0', B = '#c98d63', C = '#8a5a3c', D = '#e8b48c';

export const CAST = {
  sable: { name: 'Sable', look: L(C, '#2a2430', 'hat', '#5a4a52', '#2f2a34') },
  holt: { name: 'Warden Holt', look: L(B, '#8a8a90', 'short', '#8a2f2a', '#3a3a44', { beard: 2 }) },
  kindle: { name: 'Kindle', look: L(A, '#d8542a', 'long', '#4a4048', '#3a3038') },
  oule: { name: 'Brannoch Oule', look: L(D, '#e8dcc0', 'short', '#c8923a', '#3a2a24', { beard: 3 }) },
  marrow: { name: 'Marrow the Steward', look: L(A, '#3a3a3a', 'bald', '#2f2a3a', '#2f2a3a', { glasses: true }) },
  dorrit: { name: 'Foreman Dorrit', look: L(C, '#3a2a24', 'bun', '#c8782a', '#4a4038') },
  renn: { name: 'Private Renn', look: L(D, '#a86a34', 'short', '#8a2f2a', '#3a3a44') },
  wick: { name: 'Wick', kid: true, look: L(B, '#2a1c18', 'short', '#a86a3a', '#4a3a34') },
  tolly: { name: 'Big Tolly', look: L(C, '#1c1816', 'bald', '#5a5048', '#3a3430', { beard: 3 }) },
  wen: { name: 'Wen the Healer', look: L(D, '#d0c8c8', 'bun', '#6a8a6a', '#4a4a44', { skirt: true }) },
  cole: { name: 'Cole', kid: true, look: L(A, '#4a3020', 'short', '#6a7a9a', '#4a4038') },
  nan: { name: 'Nan Ashby', look: L(B, '#e6e0da', 'bun', '#7a4a5a', '#4a3a44', { glasses: true, skirt: true }) },
  fenn: { name: 'Fennimore', look: L(D, '#6a4a2a', 'hat', '#6a3a7a', '#3a3a5a', { beard: 1 }) },
  hask: { name: 'Corporal Hask', look: L(B, '#2a2220', 'short', '#8a2f2a', '#3a3a44', { beard: 1 }) },
  ashmother: { name: 'The Ashmother', art: 'ashmother' },
  choir: { name: 'The Choirmaster', art: 'choirmaster' },
};

export const newTale = () => ({ beat: 'arrive', log: [], runs: 0 });
const sib = { eric: 'Eric', shane: 'Shane', melissa: 'Melissa' };
/** Would the Ashmother stop to listen? She remembers mercy, and promises. */
export const trust = (s) => (s.vow === 'child' ? 1 : 0) + (s.hound === 'spared' ? 1 : 0) + (s.bearer === 'melissa' ? 1 : 0);
/** Holt can be reasoned with if you've shown him you count lives the way he does. */
export const holtListens = (s) => s.side === 'guard' ? s.lift === 'miners' || s.town === 'saved' : s.renn === 'sent' || (s.town === 'saved' && !s.angry);
const act = (s) => ({ arrive: 1, act1: 1, clue: 2, forge: 2, egg: 3, climb: 3, done: 4 })[s.beat];
const caged = (s) => !s.free && s.beat !== 'done' && !(s.beat === 'climb' && s.plan === 'return');

// ------------------------------------------------------------------ what to do next
export function objective(s) {
  switch (s.beat) {
    case 'arrive': return { name: 'Two Voices', text: 'Talk to Warden Holt, or to the prisoner Kindle. Whoever you help first shapes everything after.', at: ['cinderhold'] };
    case 'act1': return s.side === 'guard'
      ? { name: 'The Slagworks', text: 'Get to the bottom of the Slagworks, west of Cinderhold.', at: ['slag'] }
      : { name: 'The Singing Vents', text: 'Follow the song down into the Singing Vents, in the Glasswood.', at: ['vents'] };
    case 'clue': return { name: 'A Stamped Hammer', text: `Someone stole a dragon’s egg. Take the proof to Holt, ${s.free ? 'to Kindle in Kettle' : 'to Kindle in her cage'}, or accept Oule’s invitation from his steward.`, at: s.free ? ['cinderhold', 'kettle'] : ['cinderhold'] };
    case 'forge': return { name: 'The Great Forge', text: { warrant: 'Take Holt’s warrant to the front gate of the Great Forge.', flues: 'Slip into the Great Forge through the old flues.', guest: 'Dine with Brannoch Oule at the Great Forge.' }[s.way], at: ['forge'] };
    case 'egg': return s.plan ? { name: 'Low Street', text: 'Low Street is on fire. Talk to Holt, and decide which way to run.', at: ['cinderhold'] } : { name: 'Something Warm', text: 'Bring the egg back to Cinderhold. The sky is the wrong color.', at: ['cinderhold'] };
    case 'climb': return { name: 'The Long Burn', text: `Climb Mount Sear with ${{ bind: 'Holt and the coldiron chain', return: 'Kindle, and give the egg back', harness: 'Oule, and put the mountain to work' }[s.plan]}.`, at: ['caldera'] };
    default: return null;
  }
}
/** Why a place is shut right now, or null if you can go in. */
export function shut(place, s) {
  if (place === 'slag' && s.side !== 'guard') return s.beat === 'arrive' ? ['The Slagworks. A guardsman waves you off. “Warden’s orders. Talk to him first.”'] : ['The Slagworks have caved in for good. Smoke leaks out between the rocks.'];
  if (place === 'vents' && s.side !== 'ash') return s.beat === 'arrive' ? ['Steam roars out of a crack in the glass. Somewhere below, something is humming. You’d want a guide.'] : ['The Singing Vents have gone silent. The way down has sealed itself with glass.'];
  if (place === 'forge' && !s.way) return ['The Great Forge. The doors are two stories tall, and shut. A guard says Master Oule sees people by appointment.'];
  if (place === 'forge' && act(s) > 2) return ['The Great Forge stands open and cold. There’s nothing left in it that needs you.'];
  if (place === 'caldera' && s.beat !== 'climb') return s.beat === 'done' ? ['Mount Sear breathes out, slow and even. Let it sleep.'] : ['Mount Sear. The road up is a river of fire. Not today.'];
  return null;
}
/** Which map a place opens on. */
export const door = (place, s) => ({ slag: 'slag:yard', vents: 'vents:steam', forge: { warrant: 'forge:gate', flues: 'forge:flues', guest: 'forge:hall' }[s.way], caldera: 'caldera:stair' })[place];

// ------------------------------------------------------------------ Crossways: the call
export async function meetSable(t) {
  const s = t.s;
  if (s.met) return;
  await t.talk([
    ['sable', 'You’re the three who put the Drowned King to sleep. I’ve been looking for you.', 'My cloak is smoking, yes. It’s been doing that for six hundred miles.'],
    ['eric', 'You alright?'],
    ['sable', 'No. I’m a courier from Cinderreach. It’s a hard country, built around a volcano called Mount Sear.', 'The mountain’s been quiet for longer than anyone’s been writing things down. The day you beat your King, it woke up.'],
    ['shane', 'That’s a coincidence. Surely that’s a coincidence.'],
    ['sable', 'All that cold water had to be sitting on top of something. He wasn’t only a monster. He was a lid.'],
    ['melissa', 'So we did this.'],
    ['sable', 'You did a good thing. This is what was under it. I didn’t come to blame you. I came because you’re the only people I’ve heard of who win.'],
  ]);
  s.met = 1; t.log('Sable the courier said that beating the Drowned King woke a volcano.');
}

// ------------------------------------------------------------------ act one: who do you listen to?
async function arrive(t) {
  await t.talk([
    ['', 'The road ends at Cinderhold: black walls, red sky, ash coming down like slow snow. Everyone in the square is shouting.'],
    ['holt', 'BUCKETS on the west wall! If it glows, wet it! If it still glows, RUN!'],
    ['', 'In the middle of the square there’s an iron cage. The woman inside it isn’t shouting. She’s looking straight at you.'],
    ['kindle', '(Quietly.) You three. Before you go and salute somebody. Ask me why the mountain’s crying.'],
    ['sable', 'So. That’s Warden Holt. He’ll give you orders. And that’s Kindle, who’ll give you trouble.', 'Two people in this town know anything, and each thinks the other will get everybody killed. Whoever you help first, the other one will remember it.'],
  ]);
  t.s.seen = 1; t.title('The Long Burn', 'Act One: Smoke');
}
async function holtFirst(t) {
  const s = t.s;
  await t.talk([
    ['holt', 'You’re Sable’s three. Good. Can you lift things? Can you hit things?'],
    ['eric', 'Those are the two things.'],
    ['holt', 'Nine years ago that mountain coughed, and Low Street was gone. Everyone on it. I carried the list of names around for a year. I will not write another one.', 'I’m going to put a chain on it. Coldiron, long as a river. But the coldiron is at the bottom of the Slagworks, my miners are trapped down there with it, and something in the dark is howling.'],
    ['kindle', '(From the cage.) Ask him what’s howling, and why! He won’t like it!'],
    ['holt', 'She’s an Ashwalker. She worships the thing. I caught her climbing the wall with a lamp and a map of my patrols.'],
  ]);
  const v = await t.pick('holt', 'Will you go down into the Slagworks for me?', [['go', 'We’ll get your people out'], ['ask', 'What did Kindle do, exactly?'], ['no', 'Let us think about it']]);
  if (v === 'ask') { await t.talk([['holt', 'So far? Nothing. She was about to. That’s what a cage is for: the about to.'], ['melissa', 'That’s a really awful sentence.'], ['holt', 'It’s been an awful nine years. The offer stands.']]); return; }
  if (v === 'no') { await t.talk([['holt', 'Think fast. The mountain isn’t going to.']]); return; }
  s.side = 'guard'; s.beat = 'act1';
  await t.talk([['holt', 'Good. West road, past the slag heaps. Take this, and take it seriously.'], ['kindle', '(From the cage.) When you find the empty nest, come and tell me I was wrong. I’ll be here.']]);
  await t.give(['megapotion', 3]); t.log('You took Warden Holt’s side first, and left Kindle in her cage.'); t.title('Holt’s Errand', 'Go down into the Slagworks');
}
async function kindleFirst(t) {
  const s = t.s;
  await t.talk([
    ['kindle', 'Took you long enough. Don’t look at me, look at the pigeons. He watches who I talk to.'],
    ['shane', 'There are no pigeons.'],
    ['kindle', 'They left. That’s my point.', 'There’s something alive under Mount Sear. Old, and huge, and she’s never hurt anybody who wasn’t standing where she had to breathe. We call her the Ashmother.', 'Three weeks ago she started screaming. You can hear it in the Singing Vents, if you get deep enough. I know what I think it means. I need someone to go and hear it who isn’t me.'],
    ['holt', '(Across the square.) Step AWAY from the prisoner!'],
  ]);
  const v = await t.pick('kindle', 'Get me out of here, and I’ll show you the way down.', [['bars', 'Eric: bend the bars'], ['magic', 'Shane: pick the lock with magic'], ['talk', 'Melissa: talk to the guard'], ['no', 'Not yet']]);
  if (v === 'no') { await t.talk([['kindle', 'Sure. I’ve got nothing but time and a very small view.']]); return; }
  if (v === 'bars') {
    await t.talk([['eric', 'Stand back a bit.'], ['', 'The bars scream. Then so does everybody else. Two Cinderguards come running, and they aren’t running to help.']]);
    await t.fight(['guardsman', 'guardsman', 'guardsman'], { lv: 30 });
    s.angry = 1; await t.talk([['holt', 'I have a mountain on fire, and you break my JAIL? Get out of my sight! If I see you with her again, I won’t send two!']]);
  } else if (v === 'magic') {
    await t.talk([['shane', 'It’s a four-pin lock with a coldiron plate. Frankly it’s insulting.'], ['', 'He straightens his cuffs. The lock clicks, thinks about it, and falls off in two neat halves.'], ['kindle', 'Oh, I like him.'], ['', 'By the time Holt turns around, there’s nothing in the cage but a very tidy note that says SORRY.']]);
  } else {
    await t.talk([['melissa', 'Hi. What’s your name? Pell? Pell, how long have you been standing here in the hot sun guarding one cold person?'], ['', 'It takes about four minutes. There’s some crying. Pell unlocks the cage, and walks home to see his mother.'], ['kindle', 'I’ve been trying to get out of there for eleven days. You just ASKED him?'], ['melissa', 'Nobody had.']]);
    s.pell = 1;
  }
  s.side = 'ash'; s.free = v; s.beat = 'act1';
  await t.talk([['kindle', 'The Vents are north, in the Glasswood. Listen to what sings, and in what order. My people are in Kettle, just past it. If you’re hurt, tell them I sent you.', 'I’ll be there. I’m bad at walls but I’m very good at leaving.']]);
  await t.give(['hiether', 3]); t.log({ bars: 'You broke Kindle out by bending the bars. Warden Holt was furious.', magic: 'Shane magicked Kindle’s cage open, and nobody saw.', talk: 'Melissa talked a guard into letting Kindle go.' }[v]); t.title('Kindle’s Errand', 'Go down into the Singing Vents');
}

// --- the Slagworks
async function lift(t) {
  const s = t.s;
  await t.talk([
    ['dorrit', 'Lights! Those are LIGHTS! Hey! Over here! Foreman Dorrit, and eleven more, and one of them’s hurt bad!'],
    ['eric', 'We’ve got you. Is that the way up?'],
    ['dorrit', 'That’s the lift. And here’s the ugly part. The cable’s half melted. It’s got one trip left in it. One.', 'It’s loaded with the Warden’s coldiron. Nine years of digging. Everything he needs for that chain. Or it can take my people. It can’t take both.'],
    ['shane', 'We could walk them out.'],
    ['dorrit', 'With his leg? Past what’s down here? You could walk the IRON out, I suppose, if you had a week.'],
  ]);
  const v = await t.pick('dorrit', 'It’s your call. I’m not going to pretend I don’t have a favorite.', [['miners', 'Send up the miners'], ['iron', 'Send up the coldiron']]);
  if (v === 'miners') { await t.talk([['', 'It takes three of you to tip nine years of coldiron off the edge. It falls for a long time. Then twelve people crowd onto a platform built for eight.'], ['dorrit', 'I won’t forget this. I’m going to be very annoying about not forgetting this.']]); s.lift = 'miners'; t.log('In the Slagworks, you sent the miners up the lift and let Holt’s coldiron go.'); }
  else { await t.talk([['', 'The lift groans up into the dark with nine years of coldiron on it. The cable snaps a second after it’s out of sight.'], ['dorrit', '...Right. Right. We’ll take the long way round. Come on, up. Everybody up. We’re walking.'], ['melissa', 'We’ll come back for you.'], ['dorrit', 'Don’t say it if it isn’t so.']]); s.lift = 'iron'; await t.give(['g:coldironband']); t.log('In the Slagworks, you sent up the coldiron. The miners had to walk out through the dark.'); }
}
async function hound(t) {
  const s = t.s;
  await t.talk([
    ['', 'The howling stops. Something the size of a wagon stands up out of the coals. Behind it, in a scoop of warm ash, three pups the size of ponies try to look fierce.'],
    ['shane', 'It isn’t hunting. It’s guarding.'], ['eric', 'Doesn’t change what happens next.'],
  ]);
  await t.fight(['furnacehound'], { lv: 32, boss: true });
  await t.talk([['', 'The Furnace Hound goes down on its front legs. It’s still between you and the pups. It isn’t going to move.']]);
  const v = await t.pick('', 'Holt will ask if it’s dead.', [['spared', 'Lower your weapons and back away'], ['slain', 'Finish it. It’ll kill the next miner it meets']]);
  if (v === 'spared') await t.talk([['', 'Nobody breathes. The hound looks at each of you, one at a time, like it’s learning your names. Then it lies down across its pups and shuts its eyes.'], ['melissa', 'Good girl. Good, enormous girl.']]);
  else { await t.talk([['', 'It’s quick. The pups scatter into cracks too small to follow. One of them looks back.'], ['melissa', 'I’m going to need a minute.']]); await t.give(['g:houndfang']); }
  await t.talk([
    ['', 'Past the hound’s den there’s a chamber as round as a bowl. In the middle is a nest of black glass, wide as a house. It’s empty. There are drag marks.'],
    ['shane', 'Wheel ruts. Winch bolts. And here, look: a stamp in the iron. A hammer in a circle.', 'Somebody took something very big and very heavy out of this nest, and they were organized about it.'],
    ['eric', 'Then Kindle was right about the nest.'],
  ]);
  s.hound = v; s.beat = 'clue'; t.log(v === 'spared' ? 'You beat the Furnace Hound, and let it live.' : 'You killed the Furnace Hound. Its pups got away.');
  await t.xp(1); await t.gold(2500); t.title('An Empty Nest', 'Take the hammer stamp back to town');
}

// --- the Singing Vents
async function renn(t) {
  const s = t.s;
  await t.talk([
    ['', 'A young man in Cinderguard red is propped against the wall, holding his side. He tries to lift his spear. It’s a poor try.'],
    ['renn', 'Halt. Hold. Um. Private Renn, Cinderguard. You’re under arrest. Please don’t make me stand up.'],
    ['melissa', 'You’re burned. Hold still.'],
    ['renn', 'I followed one of the Ashwalkers. I saw where they live. Kettle, in the Glasswood. The Warden’s been hunting for it for years. I just have to get home and tell him.'],
    ['shane', '(Low.) There are children in Kettle.'], ['eric', '(Low.) He’s barely not one himself.'],
  ]);
  const v = await t.pick('renn', 'I can’t feel my hand. Is that bad?', [['carried', 'Carry him to the healers in Kettle'], ['sent', 'Patch him up and send him home']]);
  if (v === 'carried') { await t.talk([['', 'You make a stretcher out of his cloak and two pipes. An Ashwalker lookout meets you at a side tunnel, stares at the uniform for a long time, and takes the other end.'], ['renn', 'Are they going to eat me?'], ['melissa', 'They’re going to give you soup.']]); t.log('You carried Private Renn, a wounded guard, to the healers in Kettle.'); }
  else { await t.talk([['', 'Melissa wraps the burn. Eric walks him up to the daylight and points him at Cinderhold.'], ['renn', 'I have to tell him, you know. About Kettle. I have to.'], ['eric', 'I know. Tell him who patched you up, too.']]); await t.give(['g:guardbadge']); t.log('You patched up Private Renn and sent him home, knowing he’d tell Holt where Kettle is.'); }
  s.renn = v;
}
async function choir(t) {
  const s = t.s;
  await t.talk([
    ['', 'At the bottom of the Vents, the steam stands up. It has a hood, and hands made of pipes, and too many voices.'],
    ['choir', 'WHO HAS COME TO TAKE. WHO HAS COME TO TAKE. WHO HAS COME TO TAKE.'],
    ['shane', 'It’s an echo. It’s repeating the last thing it was upset about.'],
  ]);
  await t.fight(['choirmaster'], { lv: 32, boss: true });
  await t.talk([
    ['', 'The steam thins. The voices drop, one after another, until there’s only one left. It sounds like somebody humming to a baby.'],
    ['choir', 'SHE SLEPT, AND KEPT IT WARM. THEY CAME WITH WHEELS. THEY CAME WITH HAMMERS ON THEIR BOOTS. SHE WOKE, AND IT WAS GONE.'],
    ['melissa', 'An egg. Somebody took her egg.'],
    ['choir', 'WILL YOU CARRY THE SONG?'],
  ]);
  const v = await t.pick('choir', 'WHAT WILL YOU PROMISE HER?', [['child', 'We’ll bring her child home'], ['fire', 'We’ll stop the fire. That’s all we can promise']]);
  if (v === 'child') await t.talk([['choir', 'THEN SHE WILL KNOW YOU WHEN YOU COME.'], ['', 'Something warm settles over all three of you, and stays.']]);
  else { await t.talk([['choir', 'THAT IS HONEST. IT IS NOT ENOUGH.'], ['', 'The last voice stops. On the floor where it stood there’s a little bronze pipe, still warm.']]); await t.give(['g:lastpipe']); }
  s.vow = v; s.beat = 'clue'; t.log(v === 'child' ? 'You promised the voice in the Vents that you’d bring the Ashmother’s child home.' : 'You told the voice in the Vents you could only promise to stop the fire.');
  await t.xp(1); await t.gold(2500); t.title('A Stolen Song', 'Someone took the Ashmother’s egg');
}

// ------------------------------------------------------------------ act two: who gets the proof?
const PROOF = (s) => (s.side === 'guard' ? 'You describe the empty nest, the wheel ruts, and the hammer stamped in the iron.' : 'You tell what the Vents sang: wheels, and hammers on their boots, and an egg.');
async function toHolt(t) {
  const s = t.s;
  await t.talk([['', PROOF(s)]]);
  if (s.side === 'ash') {
    await t.talk([['holt', s.angry ? 'You broke my jail, and now you want my help. You have a very large amount of nerve.' : 'You let my prisoner out. Don’t bother with the face. I know.', s.renn === 'sent' ? 'But Renn walked in last night with a clean bandage and all his fingers. So I’ll listen. Once.' : 'Renn is still missing. If you know anything about that, now’s the time.'], ['holt', 'A hammer in a circle. That’s Brannoch Oule’s mark. He owns the Great Forge. He owns the coal, the bread ovens, half the roofs in this town.', 'I can sign a warrant. But I’ll want something for it. Where are the Ashwalkers hiding?']]);
    const v = await t.pick('holt', s.renn === 'sent' ? 'Renn says Kettle. I want to hear it from you.' : 'Tell me where Kindle is, and the warrant’s yours.', [['refuse', 'No. The warrant, or nothing'], ['sell', 'She’s in Kettle'], ['no', 'Forget it']]);
    if (v === 'no') { await t.talk([['holt', 'Then we’re done talking.']]); return; }
    if (v === 'sell') { s.sold = 1; await t.talk([['holt', 'Thank you. It’ll be clean. Nobody gets hurt.'], ['melissa', 'You believe that?'], ['holt', 'I have to.']]); t.log('You told Holt where Kindle was hiding.'); }
    else await t.talk([['holt', '...Hm.', 'Nine years, and nobody’s said no to me. They say yes, Warden, and then they do something else.', 'Fine. If Oule stole that thing’s egg, then he killed Low Street all over again. Take the warrant.']]);
  } else {
    await t.talk([['holt', s.lift === 'miners' ? 'You threw my coldiron down a hole.' : 'The coldiron came up. Dorrit’s crew came up two days later. She hasn’t said a word to me.', s.lift === 'miners' ? 'Dorrit told me. Then she told me again, slower, with her finger in my chest. Twelve people. I’d have... no. I don’t know what I’d have done. That’s what’s been keeping me up.' : 'We have enough for the chain now. I should feel better than this.'], ['holt', 'A hammer in a circle. That’s Oule. He sat in my office and told me the mountain was “just settling.”', 'Take this warrant. Front gate. Knock hard.']]);
  }
  s.way = 'warrant'; s.beat = 'forge'; await t.give(['megapotion', 3]); t.log('You took the proof to Warden Holt, who signed a warrant to search the Great Forge.'); t.title('By the Front Door', 'Act Two: The Great Forge');
}
async function toKindle(t) {
  const s = t.s;
  if (s.side === 'guard') {
    await t.talk([['kindle', 'You’ve got soot on your knees. You found it.'], ['', PROOF(s)], ['kindle', 'I was his apprentice, you know. Oule’s. Seven years. I built the winch.', 'He told me it was for a boulder.'], ['eric', 'Move over. I’ll get the door.'], ['', 'Holt is watching from the gate. He sees the bars bend. He sees the hammer stamp in your other hand. He turns around, very slowly, and looks at something else.']]);
    s.free = 'late';
  } else await t.talk([['kindle', 'Well? What did she say?'], ['', PROOF(s)], ['kindle', 'I was his apprentice, you know. Brannoch Oule’s, at the Great Forge. Seven years. I built the winch.', 'He told me it was for a boulder.']]);
  await t.talk([['kindle', 'He won’t open the front door to anyone who asks about it. But I cleaned the flues when I was small enough. They still go everywhere.']]);
  const v = await t.pick('kindle', 'It’s a bad climb, and it’s hot, and you’ll be filthy. Are you in?', [['yes', 'Lead the way'], ['no', 'Not yet']]);
  if (v === 'no') { await t.talk([['shane', 'She said FILTHY.'], ['kindle', 'Come back when he’s finished grieving.']]); return; }
  s.way = 'flues'; s.beat = 'forge'; await t.give(['hiether', 3]); t.log('You took the proof to Kindle, once Oule’s apprentice, who showed you the way in through the flues.'); t.title('Up the Chimney', 'Act Two: The Great Forge');
}
async function toMarrow(t) {
  const s = t.s;
  await t.talk([['marrow', 'Ah. The heroes of Crossways. Master Oule has heard you’ve been asking about his hammer. He’d like to save you the trouble.', 'Dinner. Tonight, at the Great Forge. There’ll be a roast. There will also, he says, be answers.'], ['eric', 'It’s a trap.'], ['shane', 'It’s a trap with a ROAST.']]);
  const v = await t.pick('marrow', 'May I tell him you’ll attend?', [['yes', 'Tell him we’re coming'], ['no', 'We’ll think about it']]);
  if (v === 'no') { await t.talk([['marrow', 'Do. The potatoes will keep. I’m told the mountain won’t.']]); return; }
  s.way = 'guest'; s.beat = 'forge'; t.log('You accepted a dinner invitation from Brannoch Oule himself.'); t.title('Guest of Honor', 'Act Two: The Great Forge');
}

// --- the Great Forge
async function dinner(t) {
  const s = t.s;
  await t.talk([
    ['', 'The table is forty feet long and set for four. Brannoch Oule stands up when you walk in, and pulls out the chairs himself.'],
    ['oule', 'Sit, sit. You’re thinner than the stories. Eat something. You’ve come to ask if I’m a villain, and nobody should have to do that on an empty stomach.'],
  ]);
  const a = await t.pick('oule', 'One honest question each, and one honest answer. Who wants to go first?', [['why', 'Shane: “Why did you take it?”'], ['who', 'Melissa: “Do you know what it is?”'], ['how', 'Eric: “Where is it?”']]);
  if (a === 'why') await t.talk([['oule', 'Because of the winter of the two moons. You wouldn’t know it. Four hundred people froze in Cinderhold, on the side of a VOLCANO. All that heat, right under them, and no way to hold it.', 'I was nine. I decided I’d find a way to hold it.']]);
  if (a === 'who') { await t.talk([['oule', 'I do. I didn’t, the day we winched it out. I thought it was a stone that happened to be warm.', 'Then one night it kicked.', 'I should have put it back. I’d already lit six hundred homes.']]); s.kicked = 1; }
  if (a === 'how') { await t.talk([['oule', 'Under your feet, more or less. In the crucible. The casting floor’s in the way: molten iron, floodgates, bad temper. Set the red valve first. Everyone forgets the red valve.']]); s.tip = 1; }
  await t.talk([['oule', 'Now mine. The mother will come for it. She’ll come through this town to do it. I have a harness, nearly done. Help me put it on her, and nobody in Cinderreach is ever cold again. Or poor.', 'You’d be owners. A tenth each. I’m not a bad man. I’m a man with six hundred warm houses.']]);
  const v = await t.pick('oule', 'What do you say?', [['deal', 'Shake his hand'], ['bluff', 'Say yes, and don’t mean it'], ['no', 'Throw the gravy at him']]);
  if (v === 'no') { await t.talk([['', 'Melissa’s arm is very good. The gravy boat goes the length of the table.'], ['oule', '...That was my mother’s tablecloth. MARROW! Show our guests the way OUT!']]); await t.fight(['automaton', 'automaton'], { lv: 34 }); s.dinner = 'gravy'; t.log('Dinner with Oule ended when Melissa threw the gravy at him.'); }
  if (v === 'deal') { await t.talk([['oule', 'Good. GOOD. Come and see it. Mind the casting floor, it’s live.'], ['melissa', '(Low.) Are we really doing this?'], ['eric', '(Low.) Six hundred houses, Mel.']]); s.dinner = 'deal'; await t.gold(3000); t.log('You shook Brannoch Oule’s hand, and took a tenth each.'); }
  if (v === 'bluff') { await t.talk([['shane', 'A tenth EACH? Why, Master Oule. Where do we sign.'], ['oule', 'Ha! Go on down. Mind the casting floor, it’s live. I’ll meet you at the crucible.'], ['', 'Shane keeps smiling until the door shuts. Then he wipes his hand on the curtain.']]); s.dinner = 'bluff'; t.log('You told Oule you’d take his deal. You were lying.'); }
}
async function wick(t) {
  const s = t.s;
  await t.talk([
    ['wick', 'You’re not supposed to be here. Good! Listen! He’s told the furnaces to go all the way up and there are nineteen of us still on the bellows and the doors lock from the OUTSIDE.'],
    ['eric', 'Us?'], ['wick', 'Apprentices! I’m eleven! I’m in CHARGE!'],
    ['shane', 'If we shut the bellows down, every alarm in this building goes off, and the machines come for us instead.'],
  ]);
  const v = await t.pick('wick', 'Please. The little ones are scared. I’m not. I’m in charge.', [['saved', 'Shut it down and get them out'], ['left', 'Give her the key and push on']]);
  if (v === 'saved') { await t.talk([['', 'Eric pulls the lever. Every bell in the Great Forge starts ringing, and two very large shapes unfold from the ceiling.']]); await t.fight(['automaton', 'sootimp', 'automaton'], { lv: 34 }); await t.talk([['', 'Nineteen kids run past you in a line, holding hands. Wick is last. She salutes.'], ['wick', 'I’ll tell EVERYONE.']]); t.log('In the Great Forge, you set off every alarm to get nineteen apprentices out.'); await t.xp(0.3); }
  else { await t.talk([['', 'You push a ring of keys through the bars. Wick looks at the keys, then at you. Then she counts under her breath, and starts trying them.'], ['wick', 'It’s okay. I’m in charge.']]); await t.give(['g:bellowsheart']); t.log('In the Great Forge, you gave Wick the keys and kept moving. She had nineteen kids to get out alone.'); }
  s.wick = v;
}
async function twins(t) {
  await t.talk([['', 'Two iron giants step off their plinths. One holds a hammer. The other holds the tongs. Someone has painted little faces on them.'], ['shane', 'HAMMER and TONGS. That’s actually quite good.']]);
  await t.fight(['ironhammer', 'irontongs'], { lv: 35, boss: true });
  t.s.twins = 1; await t.xp(0.4);
}
async function crucible(t) {
  const s = t.s;
  await t.talk([
    ['', 'The crucible is as big as a church. In the middle, wrapped in chains and pipes, is an egg taller than Eric. It’s the color of a sunset. With every beat, the lamps of Cinderhold get a little brighter.'],
    ['oule', s.dinner === 'deal' ? 'There. You see? Six hundred houses.' : s.dinner === 'bluff' ? 'There she is. Isn’t she a beauty?' : 'You couldn’t knock?'],
    ['melissa', 'It’s got a heartbeat.'],
  ]);
  const o = [];
  if (s.dinner === 'deal') o.push(['partner', 'Keep your word to Oule']);
  if (s.decoy) o.push(['fooled', 'Swap it for Fennimore’s fake egg']);
  o.push(['fight', 'We’re taking it home']);
  const v = o.length > 1 ? await t.pick('', 'The egg turns, slowly, toward the sound of your voices.', o) : 'fight';
  if (v === 'partner') {
    await t.talk([['oule', 'Then help me get it on the cart. She’s close. I can feel her in the pipes.'], ['', 'The crucible boils over. A hand made of fire, big as a barn door, reaches up out of the melt and starts feeling around for its child.']]);
    await t.fight(['mothersreach'], { lv: 36, boss: true });
    s.oule = 'partner'; await t.talk([['oule', 'You held her off. You actually held her off. One hand of her.', 'Bring it up to town. I’ll bring the harness.']]); t.log('You kept your bargain with Oule, and fought the Ashmother’s own hand to do it.');
  } else if (v === 'fooled') {
    await t.talk([['shane', 'Master Oule! Is that pipe supposed to be whistling?'], ['', 'Oule turns around. It takes eleven seconds, a tablecloth, and every muscle Eric has. When Oule turns back, there’s an egg on the plinth. It’s made of plaster. There’s a price tag on it.'], ['oule', 'It seems fine to me.'], ['shane', 'So it does. Lovely evening.']]);
    s.oule = 'fled'; s.fooled = 1; t.log('You swapped the egg for a plaster fake, and walked out past Oule without a fight.');
  } else {
    await t.talk([['oule', s.dinner === 'bluff' ? 'Ah. So that’s what your word is worth. I did wonder.' : 'Home. It lights six hundred homes. Which one did you mean?', 'I’m sorry about this. I really am. I built it for the mother, but it’ll fit.'], ['', 'He steps backward into a suit of black iron, and the furnace in its chest catches light.']]);
    await t.fight(['oule'], { lv: 36, boss: true });
    await t.talk([['', 'The suit falls open. Oule climbs out of it on his hands and knees. Without the iron he’s a small old man with burned sleeves.'], ['oule', 'They’ll freeze. When you take it. You know that. Somebody has to say it.']]);
    const w = await t.pick('oule', 'So. What happens to me?', [['jailed', 'You answer to Cinderhold'], ['amends', 'You help us put it right'], ['fled', 'Go. And don’t come back']]);
    if (w === 'jailed') await t.talk([['oule', 'Holt’s cage. Ha. I paid for that cage.']]);
    if (w === 'amends') await t.talk([['oule', '...You’d let me near it? After this?'], ['eric', 'You know how to hold heat. So hold some. The right way.'], ['', 'He looks at his hands for a while. Then he goes and gets his coat.']]);
    if (w === 'fled') await t.talk([['', 'He goes. At the door he stops and looks at the egg, not at you. It isn’t the look of somebody who’s finished.']]);
    s.oule = w; t.log({ jailed: 'You beat Brannoch Oule and sent him to Holt’s cage.', amends: 'You beat Brannoch Oule, and gave him the chance to make it right.', fled: 'You beat Brannoch Oule and let him walk away.' }[w]);
  }
  const b = await t.pick('', 'The egg’s too hot for gloves and too heavy for one arm. It keeps leaning toward you. Who carries it?', [['eric', 'Eric. He’s built for it'], ['shane', 'Shane. He’ll keep it cool'], ['melissa', 'Melissa. She’ll sing to it']]);
  s.bearer = b;
  await t.talk({ eric: [['eric', 'Come here, you. There. That’s alright.'], ['', 'The egg stops shaking. It’s decided Eric is a wall, and that walls are safe.']], shane: [['shane', 'If it scorches this jacket, I want it noted.'], ['', 'He wraps it in frost and wool, and mutters to it about thermodynamics. It hums back. It has opinions.']], melissa: [['melissa', 'Hey. Hey, little one. I know. I know.'], ['', 'She hums the song from her garden. From inside, very faintly, something hums the next line.']] }[b]);
  s.beat = 'egg'; t.log(`${sib[b]} carried the egg out of the Forge.`); await t.xp(1); await t.gold(4000); await t.goto('ember', 'forge'); t.title('Something Warm', 'Bring the egg back to Cinderhold');
}

// ------------------------------------------------------------------ act three: what do you do with it?
async function council(t) {
  const s = t.s, kind = s.sold ? 'raided' : s.free ? 'here' : 'caged';
  await t.talk([
    ['', 'The top of Mount Sear is gone. Where it was, there’s a red light, and two wings.'],
    ['holt', `She’s awake. She’s looking for it. Bring that thing inside, quick, before she... is it HUMMING?`],
    ['kindle', { raided: '(In chains.) You told him where we live. I want you to know I know. And I want you to know it doesn’t matter right now. LISTEN to me.', here: 'I came as soon as I saw the sky. Nobody arrest me, I’m busy.', caged: '(From the cage.) Is that... You found it. You actually found it. Holt, let me OUT!' }[kind]],
    ['holt', s.lift === 'miners' ? 'We’ve got half a chain. It’ll have to do. She comes for the egg, we close the chain on her, and it’s over. For good.' : 'We’ve got the chain. She comes for the egg, we close the chain on her, and it’s over. For good.'],
    ['kindle', 'Or you give a mother back her BABY, you iron-headed old...'],
  ]);
  const o = [['bind', 'Holt’s plan: chain the mountain'], ['return', 'Kindle’s plan: take the egg home']];
  if (s.oule === 'partner') { await t.talk([['oule', 'Or we stop thinking so small. The harness is done. Nobody dies, nobody freezes, and everyone gets paid.'], ['holt', 'You did this. You stood in my OFFICE...'], ['oule', 'And I’m the only one here who’s brought a plan with a budget.']]); o.push(['harness', 'Oule’s plan: put her to work']); }
  if (s.oule === 'amends') await t.talk([['oule', 'It was me. All of it. I’m saying it in front of everybody so it’s said. Whatever you three decide, I’ll carry the tools.']]);
  const v = await t.pick('', 'Everyone turns and looks at the three of you. And at what you’re holding.', o);
  await t.talk({
    bind: [['holt', 'Thank you. I’ll carry the chain myself.'], ['kindle', 'You’ll hear her, when it closes. I hope you hear her for the rest of your lives.']],
    return: [['kindle', 'Then we’re going UP. I know the old pilgrim stair. Try to keep your feet, it’s glass.'], ['holt', `If you’re wrong, there won’t be a town to say so in. ${holtListens(s) ? 'Don’t be wrong.' : 'I won’t stand here and wait to find out.'}`]],
    harness: [['oule', 'I’ll get the big cart.'], ['kindle', 'You’re putting a LEASH on her?'], ['oule', 'I’m putting a chimney on her.']],
  }[v]);
  s.plan = v; t.log({ bind: 'You chose Holt’s plan: chain the Ashmother for good.', return: 'You chose Kindle’s plan: take the egg home.', harness: 'You chose Oule’s plan: put the mountain to work.' }[v]);
  await attack(t);
}
/** The mountain hits the town. On its own, so losing the fight doesn't mean sitting through the argument again. */
async function attack(t) {
  const s = t.s;
  await t.talk([['', 'The ground jumps. On the low side of town, the street splits open from end to end, and the street behind it starts to glow.'], ['holt', 'The new Low Street. No. No, no. Not AGAIN.'], ['sable', 'If you leave now you’ll be at the top before she’s fully awake. If you stay, you won’t. I’m just the courier. I’m only telling you what it costs.']]);
  const w = await t.pick('', 'Which way do you run?', [['saved', 'Down. Hold Low Street'], ['burnt', 'Up. End this at the mountain']]);
  if (w === 'saved') {
    await t.talk([['eric', 'Down. Come on. DOWN!'], ['', s.lift === 'miners' ? 'Dorrit’s crew is already there with picks and shovels, cutting a firebreak. “Told you I’d be annoying about it!”' : s.wick === 'saved' ? 'Nineteen kids with buckets are already there, in a line, with Wick at the front. “I told EVERYONE!”' : 'Things made of slag are climbing up out of the crack, and nobody else is running toward them.']]);
    await t.fight(['salamander', 'lavagolem', 'salamander'], { lv: 36 });
    if (s.lift === 'miners' || s.wick === 'saved' || s.renn === 'carried') { await t.talk([['', s.renn === 'carried' ? 'Wen and the Kettle healers come over the wall with ladders and salve. Renn is with them, arm in a sling, giving directions.' : 'The firebreak holds. The people you got out are getting other people out.']]); await t.heal(); }
    else await t.fight(['sootimp', 'lavagolem', 'sootimp'], { lv: 37 });
    await t.talk([['', 'It’s nearly morning before the street stops glowing. All of it is still there. So is everyone on it.'], ['holt', 'I had the paper out. For the names.', 'It’s blank.']]);
    await t.give(['g:emberward']); await t.xp(0.5); t.log('You stayed and held Low Street until morning. Nobody was lost.');
  } else {
    await t.talk([['shane', 'If we stop her, all of it stops. That’s the arithmetic.'], ['melissa', 'I hate the arithmetic.'], ['', s.lift === 'miners' || s.wick === 'saved' ? 'You run. Behind you, someone you once pulled out of the dark is shouting for buckets, and people are listening. Low Street burns. Most of it’s empty when it does.' : 'You run. Nobody looks back, and everybody hears it.']]);
    await t.give(['g:ashencloak']); t.log(s.lift === 'miners' || s.wick === 'saved' ? 'You left Low Street to burn and raced for the mountain. The people you’d saved got the street clear.' : 'You left Low Street to burn and raced for the mountain.');
  }
  s.town = w; s.beat = 'climb'; if (s.plan === 'return' && !s.free) s.free = 'late';
  await t.give(['megapotion', 4]); t.title('The Long Burn', 'Act Three: Mount Sear');
}
async function colossus(t) {
  const s = t.s;
  if (s.hound === 'spared') { await t.talk([['', 'A mountain of slag stands up across the stair. It gets as far as raising one fist.', 'Something the size of a wagon hits it from the side. Then three somethings the size of ponies.'], ['melissa', 'GOOD GIRL!'], ['', 'The Furnace Hound shakes the last of it out of her teeth, looks at you, looks at the egg, and lies down to guard the stair.']]); await t.xp(0.4); t.log('The Furnace Hound you spared came back, and cleared the stair for you.'); }
  else { await t.talk([['', s.hound === 'slain' ? 'A mountain of slag stands up across the stair. From somewhere up in the rocks, three small shapes watch, and do nothing.' : 'A mountain of slag stands up across the stair, and it isn’t interested in talking.']]); await t.fight(['clinker'], { lv: 37, boss: true }); await t.xp(0.4); }
  s.stair = 1;
}
async function fork(t) {
  const s = t.s, who = { bind: 'holt', return: 'kindle', harness: 'oule' }[s.plan];
  await t.talk([['', 'The stair splits. To the left, cold air, and the drip of water that has no business being here. To the right, a red glow and a noise like breathing.'],
    [who, { holt: 'Left is lake water. Your King’s. It came down through the cracks when he fell. Right is the old lava road: straight, and stupid.', kindle: 'Pilgrims went right, through the fire, to show they meant it. The left is new. It smells like your lake.', oule: 'Left is flooded. Right is on fire. Speaking as an engineer, I hate both.' }[who]],
    ['sable', '(You left Sable in town. This is just what Sable would say:) Whichever one you take, the other one’s coming down behind you.']]);
  const v = await t.pick('', 'Which road?', [['cold', 'The Cold Road (blocks and plates)'], ['burn', 'The Burning Road (valves and steam)']]);
  s.road = v; await t.talk([['', 'You’re ten steps in when the ceiling behind you lets go. That’s that decided.']]);
  t.log(v === 'cold' ? 'On Mount Sear, you took the Cold Road, where the Drowned King’s water had come through.' : 'On Mount Sear, you took the Burning Road, the way the pilgrims used to.');
}
async function remnant(t) {
  await t.talk([['', 'The water stands up. It’s wearing a crown.'], ['eric', 'Oh, come ON.'], ['', 'It’s only what’s left of him: a memory with the tide in it. It looks up, toward the heat, and then at you. You think it’s trying to tell you it was holding something shut.']]);
  await t.fight(['tideremnant'], { lv: 38, boss: true }); t.s.mid = 1; await t.xp(0.4); await t.give(['g:lidstone']);
}
async function cinders(t) {
  await t.talk([['', 'Two statues of pilgrims stand on either side of the road, hands out. The fire in their eyes is new.'], ['shane', 'One each, and I’ll take whichever’s better dressed.']]);
  await t.fight(['pilgrim', 'pilgrim'], { lv: 37, boss: true }); t.s.mid = 1; await t.xp(0.4); await t.give(['g:pilgrimseye']);
}
/** The top of the mountain. Who is waiting there depends on everything before it. */
async function heart(t) {
  const s = t.s, LV = s.town === 'burnt' ? 38 : 39; // got here fast: she isn't fully awake
  await t.talk([['', 'There’s no roof on the mountain any more. There’s only her. She’s folded around an empty nest like a hand around nothing.'], ['ashmother', 'SMALL ONES. YOU SMELL OF MY CHILD.']]);
  let end;
  if (s.plan === 'return') { await goHome(t, LV); end = 'dawn'; }
  if (s.plan === 'bind') {
    const v = await t.pick('holt', 'Now! While she’s looking at the egg! Now, NOW!', [['chain', 'Throw the chain'], ['speak', 'Lower the chain, and talk to her']]);
    if (v === 'speak' && trust(s) > 0) {
      await t.talk([['melissa', 'We’ve got it. It’s safe. We didn’t come to hurt you.'], ['ashmother', s.vow === 'child' ? 'YOU MADE A PROMISE IN THE DARK. I HEARD IT.' : s.hound === 'spared' ? 'MY HOUND LIVES. SHE SPEAKS OF YOU.' : 'YOU SANG TO IT. I HEARD YOU, UNDER ALL THAT STONE.']]);
      s.turned = 1; t.log('At the top, you put the chain down and spoke to the Ashmother instead.'); await goHome(t, LV); end = 'dawn';
    } else {
      if (v === 'speak') await t.talk([['shane', 'Madam, if we could simply discuss...'], ['ashmother', 'I DO NOT KNOW YOU. I KNOW CHAINS.']]);
      await t.fight(['ashmother'], { lv: LV + (s.lift === 'iron' ? 0 : 1), boss: true });
      await t.talk([['', 'She comes down like a building. The whole mountain leans. Holt has the last link in his hands, and he’s waiting for you to say it.'], ['holt', 'One link. One link and I never have to be afraid again.'], ['ashmother', 'LET ME SEE IT. ONCE.']]);
      const w = await t.pick('holt', 'Say it.', [['close', 'Close the chain'], ['open', 'Give her back her child']]);
      if (w === 'open') { await t.talk([['', 'Nobody moves. Then Holt opens his hands, and nine years of chain goes over the edge.'], ['holt', 'I’m tired. I’m so tired of being afraid of it.']]); s.turned = 1; end = 'dawn'; t.log('You beat the Ashmother, then gave her the egg instead of the chain.'); }
      else { await t.talk([['', 'The link closes with a very small click. The light goes out of the sky, all at once, like a lamp. In the quiet, the egg stops humming.']]); end = 'chain'; t.log('You closed the coldiron chain on the Ashmother.'); }
    }
  }
  if (s.plan === 'harness') {
    await t.talk([['oule', 'Keep her busy! I only need the harness on for a second!']]);
    await t.fight(['ashmother'], { lv: LV, boss: true });
    await t.talk([['', 'The harness slams shut around her wings. The gauges climb. Down in the valley, every lamp in Cinderhold comes on at once.'], ['oule', 'Look at that. LOOK at that. Nobody’s ever going to be cold again. One switch, and it’s forever.'], ['ashmother', 'IT HURTS.']]);
    const v = await t.pick('oule', 'You do the honors. You’ve earned it.', [['switch', 'Throw the switch'], ['break', 'Break the harness']]);
    if (v === 'switch') { await t.talk([['', 'It’s a good switch. It’s heavy, and it goes over with a clunk. The mountain starts to hum on one note, and doesn’t stop.']]); end = 'engine'; t.log('You threw the switch on Oule’s harness.'); }
    else { await t.talk([['oule', 'What are you... no. NO! Do you know how COLD it gets?!']]); await t.fight(['ouleunburnt'], { lv: 39, boss: true }); await t.talk([['', 'The harness comes apart in Eric’s hands. She could burn all four of you. She holds out one claw for the egg instead, very carefully, the way you’d take something from a child.']]); s.turned = 1; s.oule = 'broken'; end = 'dawn'; t.log('You broke Oule’s harness, and Oule with it.'); }
  }
  s.end = end; await epilogue(t);
}
/** Taking the egg home: whoever you left behind you is standing in the way. */
async function goHome(t, lv) {
  const s = t.s;
  if (s.plan === 'return' && s.oule === 'fled') {
    await t.talk([['oule', s.fooled ? 'PLASTER! You left me PLASTER! There was a PRICE TAG on it!' : 'I told you they’d freeze. I came to stop you letting them.'], ['', 'Brannoch Oule walks out of the smoke. The suit has grown. It’s been drinking from the mountain, and there isn’t much of him left inside to say no to it.']]);
    await t.fight(['ouleunburnt'], { lv, boss: true });
    s.oule = 'broken'; await t.talk([['', 'The suit cracks, and cools, and stops. Eric pulls the old man out by the collar before it goes over the edge.']]); t.log('Oule, the man you let go, was waiting for you at the top.');
  } else if (!holtListens(s)) {
    await t.talk([['holt', 'That’s far enough.'], ['', 'Warden Holt has climbed the whole mountain in coldiron plate, with the end of the chain wrapped around both fists.'], ['holt', s.plan === 'bind' ? 'You were going to help me. You LOOKED at me and said you’d help me.' : 'I told you I wouldn’t stand there and wait.', 'Low Street. Say it. Say you’ll be the ones to read the names.']]);
    await t.fight(['holtchain'], { lv, boss: true });
    s.holt = 'beaten'; await t.talk([['', 'He sits down, all at once, like someone who’s been standing for nine years.'], ['melissa', 'Come and see. Just come and see what it was.']]); t.log('Warden Holt tried to stop you at the top, and you had to fight him.');
  } else {
    await t.talk([['', s.plan === 'bind' ? 'Holt looks at you, then at the egg. The chain slides out of his hands.' : 'Holt is there. He climbed up behind you. He has a chain in his hands. He looks at the egg, and lets go of it.'], ['holt', 'Twelve on a lift. A street full of people. You’ve been right too many times for me to be brave about this.'], ['', 'Then the empty nest moves. While the egg was gone, something else moved in. It has no face. It has a great many mouths.'], ['ashmother', 'IT EATS WHAT IS MISSED. IT HAS BEEN EATING ME.']]);
    await t.fight(['hollowflame'], { lv, boss: true });
    s.holt = 'friend'; t.log('Holt laid down his chain, and together you burned out the thing that had been living in the empty nest.');
  }
  await t.talk([['', 'You set the egg down in the nest of black glass. For a moment nothing happens. Then it cracks, all the way round, and something the size of a cat falls out and sneezes fire on Shane.'], ['shane', '...Noted. I want it NOTED.'], ['ashmother', 'OH.', 'OH. THERE YOU ARE.']]);
}
async function epilogue(t) {
  const s = t.s, e = s.end, out = [];
  t.title({ dawn: 'The Mountain Sleeps', chain: 'The Coldiron Peace', engine: 'The Bright Valley' }[e], 'The end of The Long Burn');
  out.push(['', {
    dawn: 'Mount Sear went quiet that night. Not dead quiet. Sleeping quiet, with a smaller snore tucked in under the big one. By spring there were hot springs all down the valley, and nobody in Cinderreach was cold.',
    chain: 'Mount Sear went dark that night, and it never lit again. No more names on Holt’s list. The winters are hard now. People say it’s safe. They say it often, and they don’t look up when they say it.',
    engine: 'Every window in Cinderreach is bright, all night, every night. People are warm. People are rich. If you put your ear to the ground, there’s a note. Everyone’s agreed it’s the pipes.',
  }[e]]);
  out.push(['', s.town === 'saved' ? 'Low Street is still there. They’ve hung lanterns on it. One of them has your names on it, spelled almost right.' : (s.lift === 'miners' || s.wick === 'saved') ? 'Low Street burned to the ground with nobody in it. They’re building it back a little further up the hill.' : 'They’re building Low Street back. There’s a wall at one end of it, with names. You read all of them.']);
  if (s.lift === 'miners') out.push(['dorrit', 'Twelve of us went down and twelve came up. I tell it at the inn every night. I do the voices.']);
  if (s.lift === 'iron') out.push(['dorrit', 'We walked out. It took two days. Tavish limps now. I’m not saying you were wrong. I’m just saying Tavish limps.']);
  if (s.renn) out.push(['renn', s.renn === 'carried' ? 'I live in Kettle now. I’m learning to be a healer. Wen says I’ve got good hands. Well, one.' : s.sold ? 'I was there when we marched on Kettle. I asked to be let go, after. I plant trees now.' : 'I told the Warden where Kettle was. And then I told him who bandaged me. And then he sat there for a long time, and put the map away.']);
  if (s.wick) out.push(['wick', s.wick === 'saved' ? 'All nineteen! I counted at the top AND the bottom! We’re starting our own forge. I’m in charge.' : 'I got them out. All nineteen. I’ve got a scar from the door, and I’m still in charge.']);
  if (s.hound === 'spared') out.push(['', 'Travelers on the west road say there’s a pack of huge, glowing dogs that walks along beside you after dark, and leaves you at the gate.']);
  if (s.oule === 'amends') out.push(['oule', e === 'dawn' ? 'Pipes! From the hot springs! Six hundred houses, and all she has to do is snore! Why didn’t I ever just... well. Because I didn’t ask.' : 'I’ve gone back to stoves. Good ones. Somebody’s going to need them.']);
  if (s.oule === 'jailed') out.push(['oule', 'I have a cell with a window. I’ve been drawing pipes on the wall. Kindle comes on Tuesdays and tells me what’s wrong with them.']);
  if (s.oule === 'broken') out.push(['', 'Brannoch Oule lives very quietly at the end of a lane. He keeps a small fire. He never lets it go out, and he never lets it get big.']);
  if (s.oule === 'partner') out.push(['oule', 'A tenth each, as agreed! They’ve put up a statue of me. I had them put in a small one of you.']);
  if (e === 'dawn') out.push(['kindle', s.sold ? 'We’re rebuilding Kettle. I haven’t forgiven you. She has. She’s bigger than me.' : 'She lets us sit with her in the evenings. She likes gossip. You wouldn’t BELIEVE what that mountain’s heard.']);
  if (e === 'chain') out.push(['kindle', 'I go up sometimes and sit by the chain. I tell it about the weather. It’s somebody’s turn to, that’s all.']);
  if (e === 'engine') out.push(['kindle', 'I can hear it from here. You can too. Everyone can. We just have different names for it.']);
  out.push(['holt', { dawn: s.holt === 'beaten' ? 'I was wrong for nine years. You could have mentioned it more gently. Thank you.' : 'I burned the list. It seemed like the right place for it.', chain: 'It’s over. It’s over. I keep checking that it’s over.', engine: 'I asked them to turn it down at night. They said it doesn’t go down.' }[e]]);
  out.push(['', e === 'dawn' ? { eric: 'The hatchling is about the size of a horse now. Any time Eric visits, it leans on him until he falls over.', shane: 'The hatchling is about the size of a horse now. It’s very particular about its scales. Nobody can think where it gets that.', melissa: 'The hatchling is about the size of a horse now. In the evenings it hums, and if Melissa’s near enough, she hums the next line.' }[s.bearer] : { eric: 'The egg never hatched. Eric kept a piece of the shell. It’s still a little warm. He doesn’t talk about it.', shane: 'The egg never hatched. Shane has read every book there is about why. He’s started writing one.', melissa: 'The egg never hatched. Melissa buried it in her garden, where it’s sunny. Nothing grows there but one red flower.' }[s.bearer]]);
  await t.talk(out);
  await t.give([`g:${{ dawn: 'dawnscale', chain: 'lastlink', engine: 'mastervalve' }[e]}`]); await t.gold(12000); await t.xp(1);
  s.beat = 'done'; s.runs = (s.runs || 0) + 1; s.ends = [...new Set([...(s.ends || []), e])];
  await t.goto('cinderhold'); await t.talk([['sable', 'So that’s how it goes, when it’s you three.', 'I’ve carried a lot of stories. That one could have gone a dozen other ways. If you ever want to hear how, come and ask me.']]);
}

// ------------------------------------------------------------------ on the road
async function fennimore(t) {
  const s = t.s;
  await t.talk([['fenn', 'Friends! Travelers! People with pockets! Fennimore, purveyor of the rare, the wondrous and the slightly singed!', 'Behold: a GENUINE dragon’s egg. Hollow, for easy carrying. Painted by the dragon.'], ['shane', 'That’s plaster. There’s a price tag on it.'], ['fenn', 'So you can see I’m honest!']]);
  const v = await t.pick('fenn', 'Two thousand gold. It’s mostly for the craftsmanship.', [['buy', 'Buy the terrible egg (2000 gold)'], ['no', 'Absolutely not']]);
  if (v === 'no') { await t.talk([['fenn', 'I’ll be here! Nobody ever steals it!']]); return; }
  if (!t.pay(2000)) { await t.talk([['fenn', 'Ah. Pockets, but nothing in them. I know the feeling.']]); return; }
  s.decoy = 1; await t.talk([['fenn', 'SOLD! No refunds! I’m not joking about that!'], ['eric', 'Why?'], ['melissa', 'I liked its little face.']]); t.log('Against all advice, you bought Fennimore’s plaster dragon egg.');
}
async function toll(t) {
  const s = t.s;
  await t.talk([['', 'A rope is stretched across the road. On one side, three Cinderguards. On the other, about forty people with everything they own on their backs.'], ['hask', 'Ash toll. Fifty a head. Warden’s orders.'], ['', 'An old woman says, not very loudly, that they came from Low Street, and that they’ve already paid.']]);
  const o = [['pay', 'Pay for everyone (2000 gold)'], ['fight', 'Cut the rope'], [s.side === 'guard' ? 'order' : 'shame', s.side === 'guard' ? '“We work for the Warden. Does he know?”' : '“Say your names. We’ll tell Holt.”'], ['leave', 'It’s not our business']];
  const v = await t.pick('hask', 'You lot part of this? No? Then move along.', o);
  if (v === 'leave') { await t.talk([['', 'You walk around. Nobody says anything to you. It would be easier if they did.']]); return; }
  if (v === 'pay') { if (!t.pay(2000)) { await t.talk([['hask', 'That’s not two thousand.']]); return; } await t.talk([['', 'Eric counts it out onto a rock, one coin at a time, staring at Hask. It takes a very long time.'], ['hask', '...Go on through. All of you. Go on.']]); }
  if (v === 'fight') { await t.fight(['guardsman', 'guardsman', 'guardsman'], { lv: 32 }); await t.talk([['', 'The rope comes down. Somebody starts clapping, and then thinks better of it, and then does it anyway.']]); }
  if (v === 'order' || v === 'shame') await t.talk([['hask', v === 'order' ? 'The Warden doesn’t... we thought it’d be... Look, my pay’s three months late.' : 'You can’t just TELL him... It’s Hask. H, A... don’t write it down!'], ['melissa', 'Then go home and say so. To him. Not to them.'], ['', 'The rope comes down. Hask can’t look at anybody.']]);
  s.toll = v; s.folk = 1; await t.xp(0.4); await t.give(['g:lowstreetcharm']); t.log({ pay: 'You paid the ash toll for forty refugees.', fight: 'You cut the ash toll’s rope, and fought the guards who’d strung it.', order: 'You used Holt’s name to shut down a crooked toll.', shame: 'You shamed three crooked guards into dropping their toll.' }[v]);
}

// ------------------------------------------------------------------ people: who's where, and what they say
const E = (s) => s.beat === 'done' && s.end;
/** when: is this person here? mark: do they have something to decide? run: a scene. lines: just talk. */
export const PEOPLE = {
  cinderhold: [
    { id: 'sable', x: 14, y: 14, travel: 'home', lines: (s) => (E(s) ? ['The road back to Crossways is open. It always is, for couriers.'] : ['I can take you back to Crossways whenever you like. The road knows me.']) },
    { id: 'holt', x: 18, y: 10, when: (s) => !(s.beat === 'climb' && s.plan === 'bind'), mark: (s) => s.beat === 'arrive' || s.beat === 'clue' || (s.beat === 'egg' && !!s.plan), run: (t) => ({ arrive: holtFirst, clue: toHolt, egg: attack })[t.s.beat](t),
      lines: (s) => (E(s) ? { dawn: ['I go up on Sundays. It threw a rock at me last week. Kindle says that’s affection.'], chain: ['It’s over. Quiet, isn’t it? It’s very quiet.'], engine: ['I can’t sleep with that noise. Can you hear it? I can hear it.'] }[s.end] : s.beat === 'act1' ? (s.side === 'guard' ? ['The Slagworks are west. Bring them home.'] : s.angry ? ['Walk. Away.'] : ['I don’t know how you did it, and I can’t prove it was you. Yet.']) : s.beat === 'forge' ? ['Whatever you find in that Forge, find it fast.'] : s.town === 'saved' ? ['Every door on Low Street has somebody behind it. I went and knocked on all of them.'] : ['Go. If you’re going, go.']) },
    { id: 'kindle', x: 13, y: 12, cage: true, when: caged, mark: (s) => s.beat === 'arrive' || s.beat === 'clue', run: (t) => (t.s.beat === 'arrive' ? kindleFirst(t) : toKindle(t)), lines: () => ['I’ve named all the bars. That one’s Holt. It’s the bent one.'] },
    { id: 'kindle', x: 15, y: 10, when: (s) => E(s) && s.end !== 'chain', lines: (s) => (s.end === 'dawn' ? ['She asked after you. She calls you “the loud ones.”'] : ['Put your ear on the ground. Go on. Then tell me it’s pipes.']) },
    { id: 'marrow', x: 20, y: 13, when: (s) => s.beat === 'clue', mark: () => true, run: toMarrow, lines: () => [''] },
    { id: 'oule', x: 20, y: 13, when: (s) => (s.beat === 'climb' && s.oule === 'amends') || (E(s) && ['amends', 'partner'].includes(s.oule)), lines: (s) => (s.oule === 'partner' ? ['Ah, my partners! Mind the step. It’s heated. All the steps are heated.'] : E(s) ? ['I’m on my fourth stove today. Nobody’s thrown anything at me since noon.'] : ['I’ll keep the pumps running down here. Go on. Before she comes to us.']) },
    { id: 'oule', x: 22, y: 11, cage: true, when: (s) => s.oule === 'jailed', lines: () => ['I specified these bars. Very good bars.'] },
    { id: 'dorrit', x: 10, y: 14, when: (s) => !!s.lift && s.beat !== 'act1', lines: (s) => (s.lift === 'miners' ? (E(s) ? ['Drinks are on me. All of them. Forever. Don’t test it.'] : ['My lot are cutting firebreaks on the low side. If it all goes wrong, we’ll be there.']) : ['Tavish will keep the leg. Probably.', 'It’s fine. I’d just like to not talk to you for a bit.']) },
    { id: 'renn', x: 20, y: 9, when: (s) => s.renn === 'sent' && s.beat !== 'act1', lines: (s) => (s.sold ? ['We marched on Kettle this morning. There was a little girl holding a soup ladle like a sword. I don’t want to talk about it.'] : ['The Warden read my report twice. Then he asked me what kind of bandage it was.']) },
    { id: 'wick', x: 12, y: 17, wander: 2, when: (s) => s.wick && act(s) > 2, lines: (s) => (s.wick === 'saved' ? ['Nineteen. I keep counting them. Still nineteen!'] : ['The third key was the right one. I tried it ninth.']) },
    { id: 'cole', x: 11, y: 20, wander: 3, lines: (s) => (s.beat === 'arrive' ? ['The lady in the cage is nice. She taught me a song. The Warden said not to sing it.'] : ['Want to hear the vent song? “The deep one starts it. The small one’s next. The tall one answers. The bright one’s best!”', 'You have to do them in that order or it gets grumpy.']) },
    { id: 'nan', x: 22, y: 18, wander: 1, lines: (s) => (E(s) ? [{ dawn: 'I’m two hundred and four, and I’ve never slept so well. I may be exaggerating one of those.', chain: 'It’s a cold sort of safe. But I’ve buried enough people to know the other sort.', engine: 'Lovely and bright. I do miss the stars, though.' }[s.end]] : ['Lava’s easy, dear. Shove a rock in it, and walk on the rock.', 'And if you make a mess of a puzzle down there, press your map button. You can always start a room over.']) },
    { id: 'folk', name: 'Low Street Grandmother', x: 24, y: 14, look: L(C, '#d8d0c8', 'bun', '#6a5a7a', '#3a3a4a', { skirt: true }), when: (s) => !!s.folk, lines: (s) => (s.beat !== 'climb' && !E(s) ? ['You’re the ones from the road. Sit. You’re too thin. All of you. Even him. Especially him.'] : s.town === 'saved' ? ['Twice now. You’ve done it twice. I’m running out of soup.'] : ['We were packed already. We’d never unpacked. That’s the only reason I’m here to say so.']) },
  ],
  kettle: [
    { id: 'kindle', x: 18, y: 10, when: (s) => !!s.free && !s.sold && ['act1', 'clue', 'forge'].includes(s.beat), mark: (s) => s.beat === 'clue', run: toKindle, lines: (s) => (s.beat === 'act1' ? ['The Vents are right there. Hear them? Listen for the order.'] : ['Up the flues, down the back stairs. And don’t touch anything that’s glowing. That’s most of it.']) },
    { id: 'kindle', x: 18, y: 10, when: (s) => E(s) && s.end === 'chain', lines: () => ['It’s quiet down there now. You did what you thought you had to. So did everybody. That’s the trouble with it.'] },
    { id: 'tolly', x: 14, y: 17, lines: (s) => (s.sold ? ['You’ve got a nerve, walking in here.', 'They took the doors off. They took the doors OFF. What were they going to do with the doors?'] : s.side === 'guard' && !s.free ? ['We don’t get many visitors. The ones we get have usually lost a bet.'] : ['Kindle says you’re alright. Kindle also says I can sing. So.']) },
    { id: 'wen', x: 11, y: 11, heal: true, lines: (s) => (s.sold ? ['I’d treat the Warden himself if he was hurt. So sit down.'] : ['Burns, is it? It’s always burns. Sit down.']) },
    { id: 'renn', x: 9, y: 14, when: (s) => s.renn === 'carried', lines: (s) => (E(s) ? ['I can do a splint in under a minute. I timed it. Wen says not to time it.'] : ['It WAS soup.', 'They’ve got a school here. Nobody ever told us they had a school.']) },
    { id: 'pip2', name: 'Bramble', kid: true, x: 21, y: 18, wander: 3, look: L(A, '#c8542a', 'long', '#6a8a6a', '#4a4a4a', { skirt: true }), lines: (s) => (E(s) && s.end === 'dawn' ? ['I got to PET it! It’s all bumpy! It burped and now I don’t have eyebrows!'] : ['The Ashmother only sounds scary because she’s big. Tolly’s big, and he cries at songs.']) },
  ],
  ember: [
    { id: 'fenn', near: 'cinderhold', off: [9, 6], when: (s) => !s.decoy && ['arrive', 'act1', 'clue'].includes(s.beat), side: true, mark: () => true, run: fennimore, lines: () => [''] },
    { id: 'hask', near: 'kettle', off: [-12, 9], when: (s) => !s.toll && ['act1', 'clue', 'forge'].includes(s.beat), side: true, mark: () => true, run: toll, lines: () => [''] },
  ],
};
/** Scenes that start by themselves when you arrive somewhere. */
export const AUTO = {
  cinderhold: [{ when: (s) => s.beat === 'arrive' && !s.seen, run: arrive }, { when: (s) => s.beat === 'egg' && !s.plan, run: council }],
};
/** Scenes inside the dungeons, by the id the maps use. need: story progress the way forward waits for. */
export const SCENES = {
  lift: { who: 'dorrit', when: (s) => !s.lift, run: lift },
  hound: { boss: 'furnacehound', when: (s) => !s.hound, run: hound },
  renn: { who: 'renn', when: (s) => !s.renn, run: renn },
  choir: { boss: 'choirmaster', when: (s) => !s.vow, run: choir },
  dinner: { who: 'oule', when: (s) => !s.dinner, run: dinner },
  wick: { who: 'wick', when: (s) => !s.wick, run: wick },
  twins: { boss: 'ironhammer', when: (s) => !s.twins, run: twins },
  crucible: { who: 'oule', egg: true, when: (s) => s.beat === 'forge', run: crucible },
  colossus: { boss: 'clinker', when: (s) => !s.stair, run: colossus },
  fork: { when: (s) => !s.road, run: fork },
  remnant: { boss: 'tideremnant', when: (s) => !s.mid, run: remnant },
  cinders: { boss: 'pilgrim', when: (s) => !s.mid, run: cinders },
  heart: { boss: 'ashmother', when: (s) => s.beat === 'climb', run: heart },
};
/** Fresh start for another telling: keep what you've seen, forget what you chose. */
export const retell = (s) => ({ ...newTale(), met: 1, runs: s.runs, ends: s.ends });
for (const p of Object.values(PEOPLE).flat()) { const c = CAST[p.id]; p.tale = true; p.name ??= c.name; p.look ??= c.look; if (c?.kid) p.kid = true; }
