// Blackwater Bay in 129 AC: King's Landing with the Dragonpit whole, the
// north shore, Dragonstone and the lairs of the Dragonmont, Driftmark and High
// Tide across the Gullet from Massey's Hook, and ten of the great Targaryen
// dragons. Traffic keeps left.

import type { TileDef } from '../../engine/tile';
import { buildBlackwaterBay } from './city';
import { buildDragons } from './dragons';
import meta from './meta';
import { SIGNS } from './signs';

export const blackwaterBay: TileDef = {
  ...meta,
  // the year of the tile, 129 AC
  seed: 129,
  signs: SIGNS,
  build: (k) => {
    const parts = buildBlackwaterBay(k);
    // the dragons last, once the ground and everything built stand: the dragons' show is the main session's (dragons.ts)
    buildDragons(k);
    return parts;
  },
};

// the default export is what puts a tile on the board: see ../index.ts
export default blackwaterBay;
