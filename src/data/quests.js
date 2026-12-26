import { objective } from '../story/ember.js';
import { EMBER_LEVEL } from './heroes.js';
/**
 * Quests. obj types: boss (flag), item (carry n), kill (n of enemy), deliver (talk to an NPC).
 * Each sibling's quest has two versions: `home` (you started as them) and the default (you're recruiting them).
 */
export const QUESTS = {
  q_eric: {
    name: 'The Thing in the Quarry', zone: 'highlands', recruit: 'eric', main: true,
    obj: { type: 'boss', flag: 'boss_quarry', text: 'Defeat Gravelmaw in the quarry' }, marks: ['quarry'],
    reward: { gold: 150, xp: 0.9, items: { potion: 3 } },
    offer: ['Hey! Good timing. There’s a rock with teeth living in our quarry. Name’s Gravelmaw.', 'I held the gate for two days so nobody would wander in. I can’t guard the gate AND go hit it.', 'Go knock some sense into it and I’m with you, wherever you’re headed. Quarry’s northwest of town. Bring something cold, it hates that.'],
    active: ['Quarry’s up the northwest road. Hop the pits, and use the crystal before the big room.'],
    done: ['You actually did it. I heard the crash from here!', 'Alright, a deal’s a deal. I stand in front, you stand behind me. Let’s go.'],
    home: {
      giver: 'Forewoman Hilda',
      offer: ['Eric! Thank goodness. You know the quarry? It’s got a MOUTH now. Big one. We’re calling it Gravelmaw.', 'You’re the only one in Stonehearth who’d walk toward that. Would you?', 'Northwest road, up the stairs. Fight a few wolves on the way, get your arm warm. Around level 4 you’ll be ready.'],
      active: ['Quarry’s up the northwest road. No rush. Actually, some rush.'],
      done: ['It’s quiet! It hasn’t been quiet in weeks! Bless that beard of yours.', 'Letters came while you were gone. Shane’s stuck in Fernveil, far to the east, and Melissa needs help in Bloomhaven, down south.', 'Take the road to Crossways, and pick a direction from there. Go get your people.'],
    },
  },
  q_shane: {
    name: 'Loose Pages', zone: 'fernwood', recruit: 'shane', main: true,
    obj: { type: 'item', item: 'page', n: 3, text: 'Find Spellbook Pages in the Fernwood' }, marks: ['page0', 'page1', 'page2'],
    reward: { gold: 150, xp: 0.9, items: { ether: 3 } },
    offer: ['Oh, thank goodness, a familiar face. Do NOT laugh.', 'A gust of wind took three pages of my spellbook. The three good ones. They’re glowing somewhere out in the ferns.', 'I’d go myself, but without them I can light a candle, and that’s about it. Find them and I’m yours. I’ll even carry the bags. Some of the bags.'],
    active: ['Three pages, somewhere in the Fernwood. They sparkle. Your map marks roughly where I felt them land.'],
    done: ['Creased. CREASED. ...But complete. Thank you, truly.', 'Give me a second to straighten my collar. There. Now we may go blow things up.'],
    home: {
      giver: 'Archivist Thimble',
      offer: ['Shane! Your spellbook! The wind took three pages right off the reading balcony!', 'They’ll be glowing out in the Fernwood. Your map should show roughly where they came down.', 'Mind the wisps, they hate ice. And do try not to scuff those shoes.'],
      active: ['Three pages, out among the ferns. They sparkle, you can’t miss them.'],
      done: ['All three! And hardly a wrinkle. In the pages, I mean. Or the jacket.', 'Oh, letters for you. Eric is holding a quarry gate in Stonehearth, far to the west. Melissa needs a hand in Bloomhaven, to the south.', 'The road west leads to Crossways. Everything is a short walk from Crossways, if you like walking.'],
    },
  },
  q_melissa: {
    name: 'Where’s Pip?', zone: 'meadow', recruit: 'melissa', main: true,
    obj: { type: 'boss', flag: 'boss_thornroot', text: 'Rescue Pip from the Briar Queen' }, marks: ['thornroot'],
    reward: { gold: 150, xp: 0.9, items: { potion: 3 } },
    offer: ['You’re here! Okay. Okay. Pip’s gone. My fox. Orange, opinionated, about this big.', 'The Briar Queen dragged him into Thornroot Hollow, across the river to the east. Her thorns grow back faster than I can cut them alone.', 'I’ll keep the brambles off the village. If you bring Pip home, I’m coming with you. We both are.'],
    active: ['Thornroot Hollow is east, over the bridge. She hates fire. Please hurry.'],
    done: ['PIP! Oh, look at you, you’re all leaves!', 'He says thank you. He also says you smell like a cave. Let me grab my bow.'],
    home: {
      giver: 'Granny Juniper',
      offer: ['Melissa, dear, sit down. No, don’t sit down. It’s Pip.', 'The Briar Queen has him. She’s down in Thornroot Hollow, across the river, being dramatic.', 'Practice on the slimes first. You’ll want to be about level 4. Then go fetch your fox.'],
      active: ['East road, over the bridge. Pip’s a tough little thing. So are you.'],
      done: ['There’s that fox! Straight to my biscuits, I see.', 'Two letters for you, dear. Eric’s in Stonehearth, up in the northwest, and Shane’s in Fernveil, off to the northeast. Both in some kind of trouble. Naturally.', 'North road to Crossways, then follow the signs. Take a scarf.'],
    },
  },

  q_tide: {
    name: 'Sink or Swim', zone: 'saltcoast', main: true, needs: (g) => g.party.length === 3,
    obj: { type: 'boss', flag: 'boss_grotto', text: 'Defeat Old Barnaclejaw in the Drowned Grotto' }, marks: ['grotto'],
    reward: { gold: 500, xp: 0.9, flag: 'swim', items: { hipotion: 3 } },
    locked: ['Captain Marnie. I teach swimming. Deep water, real currents.', 'I don’t take half a crew, though. Come back when all three of you are here.'],
    offer: ['Three of you. Good. That’s a crew. I can teach you to swim deep water, but not without a Tidepearl.', 'Mine got eaten. Old Barnaclejaw, big crab, worse attitude. He’s in the Drowned Grotto, south along the coast.', 'Get it back and there’s no water in the world that’ll stop you.'],
    active: ['South along the coast. Lightning works on crabs. Most things work on crabs, if you’re angry enough.'],
    done: ['That’s her! That’s my pearl! Hold it, take a breath, and stop thinking about your feet.', 'There. You can swim. Deep water’s open to you now. All of it.', 'The mayor in Crossways has been staring at that island in the lake. Might want a word.'],
  },
  q_king: {
    name: 'The Drowned King', zone: 'heartland', main: true, needs: (g) => g.flags.swim,
    obj: { type: 'boss', flag: 'boss_shrine', text: 'Defeat the Drowned King in the Sunken Shrine' }, marks: ['shrine'],
    reward: { gold: 3000, xp: 1.5, gear: ['crownshard'] },
    locked: ['Welcome to Crossways! All roads lead here. We checked.', 'See the island out on the lake? There’s a shrine on it. Lights at night, singing, the works. Shame nobody can swim that deep.'],
    offer: ['You can swim! Then you can reach the shrine. Something under it woke up. It wears a crown and it’s raising the water a little more each night.', 'If the lake rises, Crossways goes first. Please. Swim out east from the shore and put it back to sleep.', 'Be at your best. I’d want to be level 17 or so. I’d also want to be somebody else.'],
    active: ['The shrine’s on the island in the lake. Swim straight out from the eastern shore.'],
    done: ['The lake’s gone still. I can see the bottom! There’s SO much junk down there!', 'You three saved Crossways. And, geographically speaking, everyone. There’ll be a statue. Eric, we’ll do the beard justice.', 'Oh, and somebody’s been asking for you. By the market. Their cloak’s on fire, a bit.'],
  },

  q_wolves: { name: 'Teeth in the Hills', zone: 'highlands', obj: { type: 'kill', enemy: 'wolf', n: 5, text: 'Drive off Greyback Wolves' }, reward: { gold: 100, xp: 0.5, items: { potion: 2 } },
    offer: ['I had nineteen sheep. I have a very nervous eighteen. Wolves! Thin out five of them and I’ll make it worth your while.'], active: ['Any wolves will do. The hills and the Heartland are full of them.'], done: ['Eighteen sheep, all asleep. You’re a hero to the wool community.'] },
  q_ore: { name: 'Bug Iron', zone: 'highlands', obj: { type: 'item', item: 'ore', n: 3, drop: 'beetle', text: 'Collect Iron Ore from Boulderbugs' }, reward: { gold: 60, xp: 0.5, gear: ['shades'] },
    offer: ['With the quarry shut, I’m out of iron. But Boulderbugs EAT iron. Crack some open and bring me three chunks?', 'I’ll trade you these sunglasses. A traveler left them. They’re extremely cool.'], active: ['Boulderbugs, all over the hills. Hard shell, soft on the inside, full of ore.'], done: ['Lovely stuff. Barely chewed. Here, wear them on your head. That’s how it’s done.'] },
  q_spiders: { name: 'Too Many Legs', zone: 'fernwood', obj: { type: 'kill', enemy: 'spider', n: 5, text: 'Squash Hollow Spiders' }, reward: { gold: 100, xp: 0.5, gear: ['lens'] },
    offer: ['I came to Fernveil to paint ferns. FERNS. Nobody mentioned the spiders. Could you make there be five fewer?'], active: ['I can hear them. I can hear their feet. All of their feet.'], done: ['I painted your portrait as thanks, but I got scared and added legs. Take this lens instead.'] },
  q_warden: { name: 'Overdue', zone: 'fernwood', needs: (g) => g.party.length === 3, obj: { type: 'boss', flag: 'boss_inkspire', text: 'Defeat the Paper Warden in the Inkspire' }, marks: ['inkspire'], reward: { gold: 800, xp: 0.9, gear: ['inkstone'] },
    locked: ['The Inkspire? A library, northwest of here. Its Warden has gone feral. Don’t go up there without a full party.'],
    offer: ['The Inkspire’s Warden has stopped lending books and started throwing them. Someone needs to close the matter.', 'It’s strong. Level 13, at least. Everything in there burns nicely, which I say with great pain.'], active: ['Northwest road, deep in the trees. Please return any books you find.'], done: ['It’s over? Then I can finally return this. It’s forty years late.'] },
  q_honey: { name: 'Sticky Business', zone: 'meadow', obj: { type: 'item', item: 'honey', n: 3, drop: 'bee', text: 'Collect Honeycomb from Bumblebrutes' }, reward: { gold: 60, xp: 0.5, gear: ['owlpendant'], items: { potion: 1 } },
    offer: ['Honey cakes! Market day! No honey! The Bumblebrutes have it all. Three combs would save my entire reputation.'], active: ['Big bees. Bigger tempers. Three honeycombs, please!'], done: ['Oh, it’s PERFECT. Take this pendant, a little owl. It watches the oven for me, but you need it more.'] },
  q_bandits: { name: 'Toll Trouble', zone: 'heartland', obj: { type: 'kill', enemy: 'bandit', n: 6, text: 'Rout Road Bandits' }, reward: { gold: 250, xp: 0.5, gear: ['watch'] },
    offer: ['Bandits on the road, charging tolls. They’ve got a little booth and everything. Knock six of them loose.'], active: ['Heartland roads and the Saltcoast. If somebody asks for exact change, that’s them.'], done: ['Traffic’s moving. Here, a watch. One of the bandits had eleven of them.'] },
  q_letter: { name: 'Special Delivery', zone: 'heartland', obj: { type: 'deliver', item: 'letter', npc: 'quill', text: 'Deliver the letter to Harbormaster Quill in Saltwick' }, marks: ['saltwick'], reward: { gold: 180, xp: 0.5, items: { ether: 2 } }, give: { letter: 1 },
    offer: ['Got a letter for Harbormaster Quill, over in Saltwick. Perfumed. I don’t ask. Would you carry it?'], active: ['Saltwick’s on the east coast. Careful, the crabs there are around level 9.'], done: ['For me? From... oh. OH. Ahem. Harbor business. Very official. Here, for your trouble.'] },
  q_wyrm: { name: 'Cold Open', zone: 'heartland', needs: (g) => g.party.length === 3, obj: { type: 'boss', flag: 'boss_frostpeak', text: 'Defeat the Rime Wyrm in Frostpeak Cavern' }, marks: ['frostpeak'], reward: { gold: 1500, xp: 0.9, gear: ['frostheart'] },
    locked: ['I climbed Frostpeak once. Halfway. There’s a wyrm. I climbed down much faster.'],
    offer: ['Three of you, eh? There’s a wyrm under Frostpeak, north of here, and it’s sleeping on a gem that never melts.', 'You’d need to be level 16. And warm.'], active: ['North road, all the way up. Bring fire.'], done: ['You beat it? The WYRM? I’m telling everyone I loosened it up for you.'] },
  q_locket: { name: 'Something Silver', zone: 'mirewood', obj: { type: 'item', item: 'locket', n: 1, text: 'Find the silver locket in the Mirewood' }, marks: ['locket'], reward: { gold: 200, xp: 0.5, gear: ['buckle'] },
    offer: ['I dropped my locket out in the mire, running from a ghost. The ghost was very polite about it, but still.', 'Southwest of here, I think. It glints.'], active: ['Southwest, among the trees. If you see the ghost, tell him no hard feelings.'], done: ['My locket! There’s a picture of my horse in it. Best horse there ever was. Take her buckle.'] },
  q_fish: { name: 'The One That Didn’t Get Away', zone: 'saltcoast', obj: { type: 'item', item: 'trout', n: 2, text: 'Catch Speckled Trout at fishing spots' }, reward: { gold: 150, xp: 0.5, items: { tent: 2 } },
    offer: ['My dad says I can’t catch a trout. Bring me two trout and we’ll SEE what dad says.'], active: ['Look for ripples by the shore and press the action button when the float dips!'], done: ['Hahaha! DAD! DAD, LOOK!'] },
};

export const questText = (id, g) => { const q = QUESTS[id]; return q.recruit && g.hero === q.recruit ? { ...q, ...q.home } : q; };

export function questProgress(id, g) {
  const o = QUESTS[id].obj;
  if (o.type === 'boss') return [g.flags[o.flag] ? 1 : 0, 1];
  if (o.type === 'item') return [Math.min(g.items[o.item] || 0, o.n), o.n];
  if (o.type === 'kill') return [Math.min((g.kills[o.enemy] || 0) - (g.killBase[id] || 0), o.n), o.n];
  return [0, 1];
}
export const questReady = (id, g) => { const [a, b] = questProgress(id, g); return g.quests[id] === 'active' && a >= b; };

/** Campaign two's line in the tracker, once campaign one is won. */
export function taleStep(g) {
  if (g.quests.q_king !== 'done') return null; const s = g.tale, low = Math.min(...g.party.map((m) => m.lvl));
  if (!s?.met) return { main: true, name: 'A Smoking Cloak', text: 'A stranger named Sable is looking for you in Crossways.', mark: 'crossways' };
  if (!s.arrived) return low < EMBER_LEVEL ? { main: true, name: 'The Road to Cinderreach', text: `Get everyone to level ${EMBER_LEVEL} (lowest: ${low}). Sable’s embers can help, in Crossways.`, mark: 'crossways' } : { main: true, name: 'The Road to Cinderreach', text: 'You’re ready. Talk to Sable in Crossways.', mark: 'crossways' };
  const o = objective(s); return o && { main: true, tale: true, name: o.name, text: o.text, marks: o.at };
}
/** What to do next, for the tracker: [{id, text, ready}] with the main thread first. */
export function tracker(g) {
  const out = [];
  for (const id of Object.keys(g.quests)) {
    if (g.quests[id] !== 'active') continue;
    const q = QUESTS[id], [a, b] = questProgress(id, g), ready = questReady(id, g);
    out.push({ id, main: q.main, ready, name: q.name, text: ready ? 'Done! Report back.' : b > 1 ? `${q.obj.text} (${a}/${b})` : q.obj.text });
  }
  const own = `q_${g.hero}`;
  if (!g.quests[own]) out.push({ main: true, name: 'A problem at home', text: 'Talk to the person with the ! in town.' });
  else if (g.quests[own] === 'done') {
    for (const [id, name, where] of [['eric', 'Eric', 'Stonehearth, northwest'], ['shane', 'Shane', 'Fernveil, northeast'], ['melissa', 'Melissa', 'Bloomhaven, south']]) {
      if (!g.party.some((m) => m.id === id) && !g.quests[`q_${id}`]) out.push({ main: true, name: `Find ${name}`, text: where, mark: { eric: 'stonehearth', shane: 'fernveil', melissa: 'bloomhaven' }[id] });
    }
    if (g.party.length === 3 && !g.quests.q_tide) out.push({ main: true, name: 'Learn to swim', text: 'Find Captain Marnie in Saltwick, east.', mark: 'saltwick' });
    if (g.flags.swim && !g.quests.q_king) out.push({ main: true, name: 'The island in the lake', text: 'Talk to Mayor Odalys in Crossways.', mark: 'crossways' });
  }
  const t = taleStep(g); if (t) out.unshift(t);
  return out.sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
}
