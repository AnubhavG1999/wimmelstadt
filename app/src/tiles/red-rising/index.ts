// The Iron Rain: the Lion's Rain over Agea, from Pierce Brown's Golden Son. A
// slice of terraformed Mars as a dome, the city of Agea in a trench of the
// Valles Marineris across its crown, the Augustan and Bellona fleets in the
// sky, and the Rain falling from them. Traffic keeps right.

import type { TileDef } from '../../engine/tile';
import { buildIronRain } from './city';
import meta from './meta';
import { buildShow } from './show';
import { SIGNS } from './signs';

export const ironRain: TileDef = {
  ...meta,
  // the year of the Lion's Rain, after the Conquering
  seed: 742,
  signs: SIGNS,
  build: (k) => {
    const parts = buildIronRain(k);
    // what moves over the tile and on it, once everything that stands still is built. On the development server
    // `?rr=still` leaves it out, so that the traffic can be run for hours by itself and the still tile's cost measured.
    if (!(import.meta.env.DEV && new URLSearchParams(location.search).get('rr') === 'still')) buildShow(k);
    return parts;
  },
};

// the default export is what puts a tile on the board: see ../index.ts
export default ironRain;
