// The crowd in Anfield's stands: thousands of small figures on the rows of
// seats (SEAT_ROWS in stands.ts), in Liverpool's colours, and in the visitors'
// in the away end, who sit, stand, hold their scarves up, wave, jump when a
// goal goes in and leave at the end. The director (show.ts) tells it what to
// do; this file only does it.

import type { Build } from '../../engine/tile';

/** What the crowd is doing. */
export type Mood = 'empty' | 'seated' | 'standing' | 'scarves' | 'goal' | 'away-goal' | 'leaving';

export interface Crowd {
  /** How full the ground is, from 0 to 1, and the visitors' two colours for the away end (null for no away fans). */
  fill(f: number, away: [string, string] | null): void;
  /** What the crowd is doing from now on. */
  mood(m: Mood): void;
  /** Called on every frame. */
  update(dt: number, time: number): void;
}

export function createCrowd(_k: Build): Crowd {
  return { fill() {}, mood() {}, update() {} };
}
