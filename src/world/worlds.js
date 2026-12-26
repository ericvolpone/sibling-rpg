/** Every overworld, so the field and the map screen don't care which one you're standing on. */
import { overworld, PLACES, ZONES, ZONE_NAMES, W, H } from './overworld.js';
import { ember, EMBER_PLACES, EMBER_ZONES, EMBER_NAMES, EW, EH } from './ember.js';

export const WORLDS = {
  world: { id: 'world', name: 'The Heartland', map: overworld, places: PLACES, zones: ZONES, names: ZONE_NAMES, w: W, h: H, fog: 'seen', cols: 60, rows: 40 },
  ember: { id: 'ember', name: 'Cinderreach', map: ember, places: EMBER_PLACES, zones: EMBER_ZONES, names: EMBER_NAMES, w: EW, h: EH, fog: 'seen2', cols: 32, rows: 22 },
};
export const ALL_PLACES = { ...PLACES, ...EMBER_PLACES };
/** The overworld a map belongs to: 'ember', 'cinderhold' and 'slag:yard' are all in Cinderreach. */
export const worldOf = (mapId) => (mapId === 'ember' || EMBER_PLACES[mapId.split(':')[0]] ? WORLDS.ember : WORLDS.world);
