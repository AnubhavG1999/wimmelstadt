// Gotham City, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'gotham',
  name: 'Gotham City',
  // the comics put Gotham in New Jersey, and the Atlas of the DC Universe (1990) at about Atlantic City
  place: { lon: -74.42, lat: 39.36 },
};

export default meta;
