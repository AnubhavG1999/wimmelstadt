// North America, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'north-america',
  name: 'North America',
  // the middle of the United States
  place: { lon: -96, lat: 39 },
};

export default meta;
