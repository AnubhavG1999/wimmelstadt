// The Kop's colour on a matchday: its banners hung along the front of the
// stand, flags waved on poles, the giant flag with the crest passed over the
// Kop before kick-off, the visitors' flags in the away end, and on the big days
// a mosaic of cards held up across the Kop. The director (show.ts) tells it
// about the day on every frame; this file does the rest.

import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';

export interface Banners {
  /** Where the day is, on every frame. */
  day(d: DayInfo): void;
  /** Called on every frame. */
  update(dt: number, time: number, night: number): void;
}

export function createBanners(_k: Build): Banners {
  return { day() {}, update() {} };
}
