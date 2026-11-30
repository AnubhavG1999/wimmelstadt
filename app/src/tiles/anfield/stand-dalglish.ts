// The Sir Kenny Dalglish Stand.
//
// Built in the stand's own frame, in metres: x runs along the stand from one
// end to the other, z runs back from its front wall at the pitch to its back
// wall in the street, and y is up from the pitch. `m` from plan.ts turns
// metres into units as each thing is drawn. The frame is turned onto its side
// of the pitch by stands.ts. The tiers of seats come from SEATING in
// standkit.ts, which the crowd, the banners and the people round the pitch
// read too, and must stay as they are.

import { interior, type GeoBuilder } from '../../engine/geo';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { STANDS, m } from './plan';
import {
  BRICK, BRICK_DARK, CLAD, CLAD_WHITE, CONCRETE, CONCRETE_DARK, FASCIA, GLASS, LED_RED, MEMBRANE, RED_FRAME, ROOF_LIGHT, ROOF_TOP, ROOF_UNDER,
  SEAT_SHADOW, SEAT_WHITE, SEATING, STEEL, STEEL_DARK, VOID, boxes, floods, roof, tierRows, tierSoffit, toBoard, triTruss, truss,
  FRAMES, type Frame, type Spell, type StandMark,
} from './standkit';

/** The Sir Kenny Dalglish Stand: two tiers with boxes between, a long truss over the front of its roof, and a pale clad back. */
export function dalglish(k: Build, b: GeoBuilder, f: Frame): void {
  const L = f.length, xa = -L / 2, xb = L / 2;
  const [lo, up] = SEATING.dalglish;
  const sa = lo.a, sb = lo.b, lower = lo.tier, upper = up.tier;
  tierRows(b, lower, sa, sb);
  boxes(b, sa, sb, 19.6, 8.9, 11.6);
  b.box(m(sa), m(11.6), m(18), m(sb), m(12.2), m(18.5), LED_RED, { faces: 'NTB' });
  tierRows(b, upper, sa, sb);
  tierSoffit(b, upper, sa, sb);
  roof(b, xa + 1, xb - 1, [[-1, 22], [35.5, 23.5]], { top: ROOF_TOP, under: ROOF_UNDER, light: 10, fascia: 3, band: 0xe8e8e8 });
  truss(b, xa + 3, xb - 3, 2, 22.6, 28.5, { depth: 2.2, bay: 6, r: 0.4 });
  floods(k, b, xa + 5, xb - 5, -1.1, 22.4, 5.5, toBoard(f));
  // the back: pale horizontal cladding with ribbon windows, and brick stair towers with the gate letters
  b.box(m(xa + 1), 0, m(34), m(xb - 1), m(22.7), m(36), CLAD_WHITE, { faces: 'NESWT' });
  for (const y of [5, 9.5, 14, 18.5]) b.box(m(xa + 2), m(y), m(36), m(xb - 2), m(y + 1.4), m(36.15), GLASS, { faces: 'S', win: interior(1.3) });
  for (const x of [xa + 6, -20, 0, 20, xb - 6]) b.box(m(x - 3), 0, m(34.5), m(x + 3), m(18), m(38), BRICK, { faces: 'NESWT', win: { cell: 3, storey: 4, lit: 0.25, kind: 6 } });
  // the ends, glazed and clad, closing the corners above the seats
  for (const [x0, x1] of [[xa + 1, sa], [sb, xb - 1]]) b.box(m(x0), 0, m(1), m(x1), m(22), m(34), CLAD, { faces: 'NESWT', win: { cell: 2.4, storey: 3.4, lit: 0.3, kind: 0 } });
}

/** Every sign this stand hangs with `k.sign`: each id starts with `dalglish-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
export const MARKS: StandMark[] = [
  // the stand's name on its end towers in the car park, and along its fascia over the pitch
  { words: ['Sir Kenny', 'Dalglish', 'Stand'], aspect: 1.15, at: [-48, 13, 38], n: [0, 1], h: 5 },
  { words: ['Sir Kenny', 'Dalglish', 'Stand'], aspect: 1.15, at: [48, 13, 38], n: [0, 1], h: 5 },
  { words: ['Sir Kenny Dalglish Stand'], aspect: 16, edge: null, at: [FRAMES.dalglish.mid, 20.4, -1.45], n: [0, -1], h: 1.7 },
];
