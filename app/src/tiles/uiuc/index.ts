// Urbana-Champaign: the campus of the University of Illinois, with Campustown
// to its west and a strip of Urbana to its east.

import type { TileDef } from '../../engine/tile';
import { buildCity } from './city';
import meta from './meta';
import { SIGNS } from './models';

export const uiuc: TileDef = {
  ...meta,
  // the dialling code, not a date
  seed: 217,
  signs: SIGNS,
  build: buildCity,
};

export default uiuc;
