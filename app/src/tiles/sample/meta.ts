// The sample tile, as the page knows it before the tile's code is fetched.
// Every tile has a file like this beside its index.ts: the page deals the
// board, shows the picker and pins the map on the desk from these alone, and
// fetches a tile's index.ts, with everything that it builds, only once the
// tile is dealt. See ../index.ts.

import type { TileMeta } from '../../engine/tile';

const meta: TileMeta = {
  id: 'sample',
  name: 'The sample tile',
  hidden: true,
};

export default meta;
