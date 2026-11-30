// The life of the streets round Anfield: fans coming in and going home on a
// matchday, the stalls and vans, the police and stewards, visitors at the
// statues on a quiet day, gulls on the roofs, and the team coach arriving
// down Anfield Road to its welcome. The director (show.ts) tells it about the
// day on every frame; this file does the rest.

import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';

export interface Life {
  /** Where the day is, on every frame. */
  day(d: DayInfo): void;
  /** Called on every frame. */
  update(dt: number, time: number, night: number): void;
}

export function createLife(_k: Build): Life {
  return { day() {}, update() {} };
}
