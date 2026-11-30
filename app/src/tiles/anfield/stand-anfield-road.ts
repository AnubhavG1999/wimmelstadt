// The Anfield Road Stand, and its corner tower by the Shankly Gates.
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

/** Outside the east corner, where the Anfield Road Stand meets the Dalglish Stand: the new stand's white-clad corner tower. */
export function eastTower(b: GeoBuilder): void {
  const ar = STANDS.find((s) => s.id === 'anfield-road')!;
  // it stands under the roof's edge, which is about 31 metres up there
  const x0 = ar.x1 - m(8), x1 = ar.x1, z0 = ar.z1 - m(16), z1 = ar.z1 - m(4);
  b.box(x0, 0, z0, x1, m(30), z1, CLAD_WHITE, { faces: 'NESWT', win: { cell: 2.6, storey: 3.8, lit: 0.3, kind: 0 } });
  b.box(x0 + m(0.5), 0, z1, x1 - m(0.5), m(9), z1 + m(1.5), BRICK, { faces: 'NESWT' });
}

/** The Anfield Road Stand: the 1998 lower tier, with the new upper tier over it, under a white roof whose truss is inside it. */
export function anfieldRoad(k: Build, b: GeoBuilder, f: Frame): void {
  const L = f.length, xa = -L / 2, xb = L / 2;
  // the east end (xa) stops at the corner tower; the west end (xb) runs on as the corner block across the north corner
  const [lo, up] = SEATING['anfield-road'];
  const sa = lo.a, sb = lo.b, lower = lo.tier, upper = up.tier;
  tierRows(b, lower, sa, sb);
  tierRows(b, upper, sa, sb);
  tierSoffit(b, upper, sa, sb);
  b.box(m(sa), m(10.4), m(17.6), m(sb), m(11.1), m(18), LED_RED, { faces: 'NTB' });
  // hospitality at the top, behind glass
  boxes(b, sa, sb, 50.4, 32.2, 35.5);
  roof(b, xa + 1, xb - 1, [[-3, 30], [62, 38.5]], { top: MEMBRANE, under: ROOF_UNDER, light: 16, fascia: 2.5 });
  floods(k, b, xa + 8, xb - 8, -2.6, 29, 6, toBoard(f));
  // the back: a brick base with tall narrow windows, and pale cladding in angled planes up to the roof
  b.box(m(xa + 1), 0, m(56), m(xb - 1), m(9), m(62.5), BRICK, { faces: 'NESWT', win: { cell: 2.6, storey: 4.5, lit: 0.3, kind: 6 } });
  b.quad([m(xb - 1), m(9), m(60)], [m(xa + 1), m(9), m(60)], [m(xa + 1), m(24), m(62.5)], [m(xb - 1), m(24), m(62.5)], [0, -0.16, 0.99], CLAD_WHITE, { win: { cell: 2.6, storey: 3.6, lit: 0.3, kind: 1 } });
  b.quad([m(xb - 1), m(24), m(62.5)], [m(xa + 1), m(24), m(62.5)], [m(xa + 1), m(37.7), m(62)], [m(xb - 1), m(37.7), m(62)], [0, 0.04, 1], CLAD_WHITE);
}

/** Every sign this stand hangs with `k.sign`: each id starts with `anfield-road-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
export const MARKS: StandMark[] = [
  // the crest on the corner tower by the Shankly Gates, facing the car park
  { crest: 'colour', at: [-FRAMES['anfield-road'].length / 2, 9, 10], n: [-1, 0], h: 5 },
];
