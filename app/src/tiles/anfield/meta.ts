// Anfield, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'anfield',
  name: 'Anfield',
  // the centre spot of Liverpool Football Club's ground
  place: { lon: -2.9608, lat: 53.4309 },
};

export default meta;
