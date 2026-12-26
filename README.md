# Sibling RPG

A classic turn-based RPG starring three siblings. Play it at https://ericvolpone.github.io/sibling-rpg/

Pick Eric (melee and tank), Shane (wand and offensive magic) or Melissa (bow and support magic). You start in that sibling's home town, then travel the map to find and recruit the other two.

## Controls

| Key | Does |
| --- | --- |
| WASD / arrows | Move |
| Shift | Run |
| E / Enter | Talk, open, confirm |
| Space | Hop over creeks, pits, logs and fences, or down a ledge |
| Tab | Party menu: talents, gear, items, quests, settings |
| M | Map |
| Esc | Back |
| Q | Start or stop auto-battle; equip the best gear in the gear screen |

Phones and tablets get an on-screen stick and buttons. The game saves by itself, in the browser you play in.

## Talents and builds

Each sibling has a web of over 50 talents in three regions. Points come from levels and standing stones. All abilities are learned in the web, and each sibling brings up to six into battle. There are four ready-made builds per sibling to follow, and resetting is free.

On touch, tap something once to read about it and tap it again to use it. The whole interface comes in two styles, Modern (dark panels, every skill on one screen) and Retro (classic blue windows); switch in Settings.

## Working on it

```bash
npm install
npm run dev     # play locally
npm test        # checks the worlds are walkable, the fights are fair, every puzzle can be solved and every story choice leads to an ending
npm run build
```

Pushing to `main` deploys to GitHub Pages.

- `src/data/` heroes, talent webs and builds (`webs.js`), skills, enemies, items, quests: most tweaks happen here
- `src/world/` the overworlds, towns, dungeons (`dungeon.js`) and puzzle dungeons (`delves.js`)
- `src/story/` campaign two, "The Long Burn": its people, scenes, choices and endings. `src/scenes/tale.js` plays them
- `src/core/` combat, party and save logic
- `src/art/` all the pixel art, drawn in code
- `src/scenes/`, `src/ui/` screens and menus

In `npm run dev` the browser console has `dev.*` helpers, for example `dev.party(12, 3)`, `dev.go('grotto:0')`, `dev.boss('gravelmaw', 5)` and `dev.play()`, which plays through the recruiting quests by itself.
