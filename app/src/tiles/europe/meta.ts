// Europe, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'europe',
  name: 'Europe',
  // its pin stands at Paris, the middle one of its three quarters
  place: { lon: 2.35, lat: 48.86 },
};

export default meta;
