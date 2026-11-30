// The files that build what stands round the ground, one builder to a file.
// Each says which of the plan's lots and things it builds, so that the
// blockout leaves their boxes out, and builds them in `build`. A file that
// fails says so in the console, and the rest of the tile is still built.

import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { AVENUE } from './avenue';
import { TERRACES } from './terraces';
import { WALTON } from './walton';

export interface ModelFile {
  /** Its name, for the console. */
  name: string;
  /** The ids of the plan's LOTS it builds. */
  lots: string[];
  /** The ids of the plan's THINGS it builds. */
  things: string[];
  /** The signs it hangs: names over doors, lettering, murals. Each id starts with the file's name, so that no two files' ids meet. */
  signs: SignDef[];
  build(k: Build): void;
}

export const MODEL_FILES: ModelFile[] = [WALTON, TERRACES, AVENUE];
