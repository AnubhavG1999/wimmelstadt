// The Main Stand.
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

/** The Main Stand: three tiers, its roof hung from a great truss on lattice towers at each end, and red and glass across its back. */
export function mainStand(k: Build, b: GeoBuilder, f: Frame): void {
  const L = f.length, xa = -L / 2, xb = L / 2;
  // the seats stop where the Anfield Road Stand's corner block begins at the north end (xa), and short of the glazed end wall at the west corner (xb)
  const [lo, mi, up] = SEATING.main;
  const sa = lo.a, sb = lo.b;
  // the tunnel comes out of the lower tier beside the halfway line, 2.5 metres to the Kop's side of it
  const lower = lo.tier, middle = mi.tier, upper = up.tier;
  tierRows(b, lower, sa, sb);
  // the tunnel's mouth at the halfway line, and the dugouts either side of it, are built with the pitch
  boxes(b, sa, sb, 25.6, 11.2, 14.4);
  tierRows(b, middle, sa + 2, sb - 2);
  tierSoffit(b, middle, sa + 2, sb - 2);
  tierRows(b, upper, sa + 2, sb - 2);
  tierSoffit(b, upper, sa + 2, sb - 2);
  // the band of LEDs between the lower and middle tiers
  b.box(m(sa), m(14.4), m(24.9), m(sb), m(15.02), m(25.6), LED_RED, { faces: 'NTB' });
  // the roof: a translucent lip at the front, rising past the truss to a ridge over the upper tier, and falling to the rear
  roof(b, xa + 6, xb - 6, [[-3, 28], [20, 33], [52, 38], [66, 30]], { top: ROOF_TOP, under: ROOF_UNDER, light: 12, fascia: 2.2 });
  // the truss, 20 metres deep, over the front of the roof, end to end between its towers
  truss(b, xa + 2, xb - 2, 8, 30.5, 48.5, { depth: 4, bay: 7, r: 0.55 });
  for (const x of [xa + 2, xb - 2]) {
    for (const dz of [-3, 3]) b.beam([m(x), 0, m(8 + dz)], [m(x), m(30.5), m(8 + dz * 0.6)], m(1), m(0.7), STEEL);
    b.beam([m(x), m(4), m(5)], [m(x), m(26), m(11)], m(0.5), m(0.5), STEEL);
    b.beam([m(x), m(4), m(11)], [m(x), m(26), m(5)], m(0.5), m(0.5), STEEL);
  }
  floods(k, b, xa + 10, xb - 10, -2.6, 26.8, 6, toBoard(f));
  // the back: red-brick ends and stair towers, and in the middle a wall of glass behind tall piers, with red glazing bars
  b.box(m(xa + 4), 0, m(57), m(xb - 4), m(16), m(64), BRICK, { faces: 'NESWT', win: { cell: 3.2, storey: 4, lit: 0.3, kind: 6 } });
  b.box(m(xa + 30), m(4), m(63.9), m(xb - 30), m(25), m(64.3), GLASS, { faces: 'S', win: interior(1.2) });
  for (let x = xa + 30; x <= xb - 30; x += 5) b.box(m(x - 0.6), 0, m(64.2), m(x + 0.6), m(25), m(65.4), BRICK, { faces: 'NESWT' });
  for (let y = 8; y <= 24; y += 4) b.box(m(xa + 30), m(y - 0.2), m(64.25), m(xb - 30), m(y + 0.2), m(64.5), RED_FRAME, { faces: 'S' });
  // the projecting red glass box near the top, and the clad wall between the brick and the roof
  b.box(m(-14), m(19), m(64.3), m(14), m(24.5), m(67), RED_FRAME, { faces: 'NESWTB', win: interior(1.1) });
  b.quad([m(xb - 5), m(16), m(64)], [m(xa + 5), m(16), m(64)], [m(xa + 5), m(30), m(66)], [m(xb - 5), m(30), m(66)], [0, -0.14, 0.99], CLAD);
  // the podium deck at the back, and its broad red stairs
  b.box(m(xa + 8), 0, m(64), m(xb - 8), m(4), m(69), BRICK_DARK, { faces: 'NESWT' });
  b.box(m(-6), 0, m(69), m(6), m(4), m(73), RED_FRAME, { faces: 'ESWT' });
  // the ends: red brick with tall slit windows. At the north end the Anfield Road Stand's corner block runs across in
  // front of it, so the end stands back from the pitch; at the west corner a glazed wall faces the open corner.
  b.box(m(xa + 1), 0, m(28), m(xa + 13), m(27), m(57), BRICK, { faces: 'NESWT', win: { cell: 3, storey: 4.2, lit: 0.3, kind: 6 } });
  b.box(m(xb - 13), 0, m(4), m(xb - 1), m(27), m(57), BRICK, { faces: 'NESWT', win: { cell: 3, storey: 4.2, lit: 0.3, kind: 6 } });
  b.box(m(xb - 13.2), m(3), m(5), m(xb - 13), m(26), m(30), GLASS, { faces: 'W', win: interior(1.2) });
}

/** Every sign this stand hangs with `k.sign`: each id starts with `main-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
const HALF = FRAMES.main.length / 2;

export const MARKS: StandMark[] = [
  // a crest in silver high on the brick at each end
  { crest: 'silver', at: [HALF - 1, 19, 32], n: [1, 0], h: 5 },
  { crest: 'silver', at: [-HALF + 1, 19, 42], n: [-1, 0], h: 5 },
];
