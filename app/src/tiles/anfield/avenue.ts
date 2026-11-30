// 97 Avenue behind the Main Stand, with the Men Who Built Anfield and the
// Houlding bust; the players' entrance; Anfield Road and the strip of Stanley
// Park beyond it; the Shankly Gates; and the Great Eastern flagpole in the
// south corner. The memorials along these places are built elsewhere.

import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';

export const AVENUE: ModelFile = {
  name: 'avenue',
  lots: [],
  things: ['houlding', 'men-who-built', 'flagpole', 'shankly-gates', 'players-entrance'],
  signs: [] as SignDef[],
  build(_k: Build): void {
    // to be built
  },
};
