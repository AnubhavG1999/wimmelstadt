// Blackwater Bay, as the page knows it before the tile's code is fetched: see ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'blackwater-bay',
  name: 'Blackwater Bay',
  // On the Westeros tile's own coast, which the map already draws: the inner corner of the bay on its east
  // coast, between Crackclaw Point and Massey's Hook, at [3.4, -2.4] from that tile's place at 139 west, 30 south.
  place: { lon: -135.6, lat: -32.4 },
};

export default meta;
