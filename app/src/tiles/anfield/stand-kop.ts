// The Kop.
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

// --- the letters spelled in white seats across the Kop -----------------------

/** L·F·C across the Kop: three great letters with a dot between each, white seats with a line of dark seats under and beside them. */
function lfc(x0: number, width: number, rowA: number, rowB: number): Spell {
  // the letters' outlines in a box one wide and one high, read from the pitch: L on the left, which on the Kop is the east
  const L = (u: number, v: number): boolean => u < 0.34 || v < 0.28;
  const F = (u: number, v: number): boolean => u < 0.34 || v > 0.72 || (v > 0.4 && v < 0.62 && u < 0.8);
  const C = (u: number, v: number): boolean => {
    const dx = (u - 0.55) / 0.55, dy = (v - 0.5) / 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    return r < 1 && r > 0.42 && Math.abs(a) > 0.7;
  };
  // the dots sit low, between the letters' feet, as the real ones do
  const dot = (u: number, v: number): boolean => Math.hypot((u - 0.5) * 1.3, (v - 0.3) * 1.1) < 0.36;
  // widths of the letters, the dots and the gaps, left to right as seen from the pitch
  const parts: [((u: number, v: number) => boolean) | null, number][] = [[L, 14], [null, 2.5], [dot, 6], [null, 2.5], [F, 14], [null, 2.5], [dot, 6], [null, 2.5], [C, 16]];
  const total = parts.reduce((a, [, w]) => a + w, 0), k = width / total;
  const inside = (row: number, x: number): boolean => {
    if (row < rowA || row > rowB) return false;
    const v = (row - rowA) / (rowB - rowA);
    // the pitch looks at the Kop from the north, so its left is the stand's +x
    let s = x0 + width / 2 - x;
    if (s < 0) return false;
    for (const [shape, w] of parts) {
      if (s < w * k) return shape ? shape(s / (w * k), v) : false;
      s -= w * k;
    }
    return false;
  };
  return (row, x) => (inside(row, x) ? SEAT_WHITE : inside(row + 1, x - 0.5) ? SEAT_SHADOW : null);
}

/** The Kop: one steep tier, its roof nearly level, a lattice along its front and floodlights on top of its fascia. */
export function kop(k: Build, b: GeoBuilder, f: Frame): void {
  const L = f.length, xa = -L / 2, xb = L / 2;
  // the seats stop at the Main Stand's glazed end wall at the west (xa), and wrap into the south corner at the east (xb)
  const { tier: t, a: sa, b: sb } = SEATING.kop[0];
  // L·F·C fills the middle of the lower rows, where the roof does not hide it from above
  tierRows(b, t, sa, sb, lfc(f.mid, 80, 4, 29));
  // the roof: nearly level, from a fascia 15 to 19 metres up at the front to the top of the back wall
  roof(b, xa + 2, xb - 2, [[-1.5, 19], [46, 22.5]], { top: ROOF_TOP, under: ROOF_UNDER, light: 14, fascia: 4, band: LED_RED });
  triTruss(b, xa + 1, xb - 1, -1.8, 2.6, 19.2, 24, 6.5);
  // the lattice columns at the corners that carry the front truss
  for (const x of [xa + 1, xb - 1]) b.beam([m(x), 0, m(0.4)], [m(x), m(24), m(0.4)], m(0.9), m(0.6), STEEL);
  floods(k, b, xa + 6, xb - 6, -1.6, 19.9, 5.5, toBoard(f));
  // the back: a brick base, and over it the rake's underside clad in grey, jutting out over the street
  b.box(m(xa + 1), 0, m(44), m(xb - 1), m(11), m(51.5), BRICK, { faces: 'NESWT', win: { cell: 3.4, storey: 4.2, lit: 0.25, kind: 6 } });
  b.quad([m(xb - 2), m(11), m(44)], [m(xa + 2), m(11), m(44)], [m(xa + 2), m(22.5), m(46)], [m(xb - 2), m(22.5), m(46)], [0, -0.17, 0.98], CLAD);
  // the brick tower near the middle that carries the crest and the words "The Kop", and the stair towers at each end
  b.box(m(f.mid - 13), 0, m(49), m(f.mid - 3), m(17), m(53), BRICK, { faces: 'NESWT' });
  for (const x of [xa + 4, xb - 6]) b.box(m(x - 3.5), 0, m(46), m(x + 3.5), m(15), m(52.5), BRICK_DARK, { faces: 'NESWT', win: { cell: 3.4, storey: 4.2, lit: 0.3, kind: 6 } });
}

/** Every sign this stand hangs with `k.sign`: each id starts with `kop-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
const FRAME = FRAMES.kop;

export const MARKS: StandMark[] = [
  // on the brick tower on Walton Breck Road: the crest in colour, and The Kop under it
  { crest: 'colour', at: [FRAME.mid - 8, 12, 53], n: [0, 1], h: 5 },
  { words: ['The Kop'], aspect: 3.2, at: [FRAME.mid - 8, 7.6, 53], n: [0, 1], h: 1.9 },
  // small, at the middle of the fascia, over the pitch
  { crest: 'colour', at: [FRAME.mid, 18, -1.92], n: [0, -1], h: 1.8 },
];
