// Urbana-Champaign, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'uiuc',
  name: 'Urbana-Champaign',
  // the campus, in the middle of Illinois
  place: { lon: -88.2, lat: 40.1 },
};

export default meta;
