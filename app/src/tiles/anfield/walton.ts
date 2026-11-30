// Walton Breck Road's side of the ground: the Kop's forecourt with its
// railings, flagpoles, the Paisley Gateway, the Shankly statue and the
// museum's door; The Albert; the club store with its canopy, the Paisley
// statue and the Champions Wall; and Paisley Square.

import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';

export const WALTON: ModelFile = {
  name: 'walton',
  lots: ['store', 'albert'],
  things: ['shankly-statue', 'paisley-gateway', 'museum', 'paisley-statue', 'champions-wall'],
  signs: [] as SignDef[],
  build(_k: Build): void {
    // to be built
  },
};
