// The terraced houses round the ground: the row across Walton Breck Road from
// the Kop, with The Park among them, and Skerries Road's long terrace facing
// the Sir Kenny Dalglish Stand, with Homebaked at its south end. The murals of
// the club's people on their gable ends.

import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';

export const TERRACES: ModelFile = {
  name: 'terraces',
  lots: ['park-pub', 'terrace-sw', 'terrace-s1', 'terrace-s2', 'terrace-se', 'terrace-e1', 'terrace-e2', 'homebaked'],
  things: [],
  signs: [] as SignDef[],
  build(_k: Build): void {
    // to be built
  },
};
