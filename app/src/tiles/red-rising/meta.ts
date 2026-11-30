// The Iron Rain, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

/**
 * Mars for the map on the desk, which is of Earth: a round planet that has
 * rolled onto the map, in the open North Pacific, clear of Hawaii and of what
 * the map draws elsewhere. Its corners are so many degrees east and north of
 * the tile's place, which is Agea's: in the Valles Marineris, a little south of
 * the planet's equator, so a little south of the disc's middle.
 */
const MARS: [number, number][] = Array.from({ length: 28 }, (_, i): [number, number] => {
  const a = (i / 28) * Math.PI * 2;
  return [Math.cos(a) * 3.6, 0.8 + Math.sin(a) * 3.4];
});

const meta: TileMeta = {
  id: 'red-rising',
  name: 'The Iron Rain',
  place: { lon: -166, lat: 34.2, land: MARS, words: 'Mars' },
};

export default meta;
