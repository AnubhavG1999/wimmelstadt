// The Main Stand.
//
// Built in the stand's own frame, in metres: x runs along the stand from its
// north end at the Anfield Road Stand (-71) to its south end at the Kop (+71),
// z runs back from its front wall at the pitch to its back wall on 97 Avenue
// (69), and y is up from the pitch. `m` from plan.ts turns metres into units as
// each thing is drawn. The frame is turned onto its side of the pitch by
// stands.ts. The tiers of seats come from SEATING in standkit.ts, which the
// crowd, the banners and the people round the pitch read too, and must stay as
// they are.
//
// The shell is built from photographs 45, 46, 01, 03, 04, 05, 12 and 16 to 21:
// - The roof is no tent. From the pitch a strip of translucent sheets rises to
//   the line of the great truss; behind it the white roof is nearly level, and
//   at its back and at both ends it folds down in flat facets, like folded card,
//   over the top of the brick. The end facets carry a row of slit windows.
// - The truss stands on the roof along that line: its top chord arched, deepest
//   at the middle, with posts and W webbing between it and two bottom chords on
//   the roof, and at each end a steep end post down to a lattice tower that
//   stands on the ground just outside the end wall.
// - Below the white is brick. On 97 Avenue a wall of glass behind tall brick
//   piers, a band of red glass along their tops with a red box at each end, and
//   under the eave a dark deck of plant with raking struts. Brick blocks close
//   both corners and run round the ends, their tops falling towards the pitch
//   under the facets; the crest is on the north face (16, 19, 04) and on the 97
//   Avenue face of the south block (17, 05).
// - The podium along the back, with a long red-walled stair down to the avenue
//   and the broad red stair at the south corner down into Paisley Square.

import { interior, type GeoBuilder, type QuadOpts, type V3 } from '../../engine/geo';
import { face3 } from '../../engine/shapes';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { m } from './plan';
import {
  BRICK, BRICK_DARK, CLAD, CLAD_WHITE, CONCRETE, CONCRETE_DARK, FASCIA, GLASS, LED_RED, RED_FRAME, ROOF_LIGHT, ROOF_TOP, ROOF_UNDER,
  SEATING, STEEL, STEEL_DARK, boxes, floods, tierRows, tierSoffit, toBoard,
  FRAMES, type Frame, type StandMark,
} from './standkit';

/** A point in the frame, in metres, as units. */
const P = (x: number, y: number, z: number): V3 => [m(x), m(y), m(z)];

/** A flat face through points given in metres, turned to face `hint`: a quad, or a fan of triangles for more corners. */
function face(b: GeoBuilder, pts: [number, number, number][], hint: V3, col: number, o: QuadOpts = {}): void {
  const p = pts.map(([x, y, z]) => P(x, y, z));
  // Newell's normal, which holds for any flat polygon
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length];
    nx += (a[1] - c[1]) * (a[2] + c[2]);
    ny += (a[2] - c[2]) * (a[0] + c[0]);
    nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1, s = nx * hint[0] + ny * hint[1] + nz * hint[2] < 0 ? -1 / l : 1 / l;
  const n: V3 = [nx * s, ny * s, nz * s];
  if (p.length === 4) b.quad(p[0], p[1], p[2], p[3], n, col, o);
  else for (let i = 1; i + 1 < p.length; i++) face3(b, p[0], p[i], p[i + 1], n, col, o);
}

/** A box between two corners in metres. */
const box = (b: GeoBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: number, faces = 'NESWT', o: { win?: ReturnType<typeof interior>; top?: number } = {}): void =>
  b.box(m(Math.min(x0, x1)), m(y0), m(Math.min(z0, z1)), m(Math.max(x0, x1)), m(y1), m(Math.max(z0, z1)), col, { faces, ...o });

/** A bar between two points in metres, `r` its half-thickness. */
const bar = (b: GeoBuilder, a: [number, number, number], c: [number, number, number], r: number, col: number): void => b.beam(P(...a), P(...c), m(r), m(r), col);

const shade = (c: number, f: number): number => (Math.floor(((c >> 16) & 255) * f) << 16) | (Math.floor(((c >> 8) & 255) * f) << 8) | Math.floor((c & 255) * f);

// ---------------------------------------------------------------------------
// The section of the roof
// ---------------------------------------------------------------------------

/** The roof's top, front to back: the front edge, the line of the truss, where the back fold begins, and the eave over the podium. */
const SECTION: [number, number][] = [[-3, 28], [20, 35.5], [57, 38.5], [65.5, 30]];
const R = (z: number): number => {
  for (let i = 0; i + 1 < SECTION.length; i++) {
    const [za, ya] = SECTION[i], [zb, yb] = SECTION[i + 1];
    if (z <= zb || i + 2 === SECTION.length) return ya + ((yb - ya) * (z - za)) / (zb - za);
  }
  return SECTION[0][1];
};
/** The roof's underside. */
const U = (z: number): number => R(z) - 0.8;

/** Where the level roof ends and each end facet begins, and where the end walls' faces are. */
const FOLD = 63, WALL = 70, EDGE = 70.2;
/** The truss: its line, the height of its bottom chords on the roof, and its top chord, arched from 46 at its ends to 49 at the middle. */
const TZ = 20, TB = 36.1, TX = 60;
const trussTop = (x: number): number => 46 + 3 * (1 - (x / TX) ** 2);
/** The towers stand at each end on the truss's line, their heads 28 m up. */
const TOWER = 69, HEAD = 28;
/** The back: the face of the glass, of the piers, of the corner blocks; the dark wall under the eave; and the podium's face on the avenue. */
const GLAZE = 60, PIER = 61.6, BLOCK = 61.8, RECESS = 57.6, PODIUM = 69, DECK = 4;
/** The corner blocks' inner ends on the back, and the brick's height. */
const CORNER = 48, BRICK_TOP = 26;

/** One sample of an end of the stand: the facet comes down from the fold to (x, w), and below it a wall of brick or of glass, or nothing. */
interface End { z: number; x: number; w: number; wall: 'brick' | 'glass' | null }

/** The north end: in front of z 28 the Anfield Road Stand's corner block is under it, and the facet comes down to that stand's roof; behind, brick. */
const NORTH: End[] = [
  { z: -3, x: EDGE, w: R(-3) - 1, wall: null },
  { z: 4, x: EDGE, w: R(4) - 1, wall: null },
  { z: 8, x: EDGE, w: R(8) - 1, wall: null },
  { z: 12, x: EDGE, w: 31, wall: null },
  { z: 20, x: EDGE, w: 31, wall: null },
  { z: 28, x: EDGE, w: 31, wall: null },
  { z: 28, x: EDGE, w: 18, wall: 'brick' },
  { z: 36, x: EDGE, w: 21, wall: 'brick' },
  { z: 44, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 52, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 57, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: BLOCK, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 65.5, x: EDGE, w: BRICK_TOP, wall: null },
];

/** The south end: over the Kop's west end the roof's edge; then the glazed end facing the open corner, set back for the tower; then brick. */
const SOUTH: End[] = [
  { z: -3, x: EDGE, w: R(-3) - 1, wall: null },
  { z: 4, x: EDGE, w: R(4) - 1, wall: null },
  { z: 4, x: 66.6, w: R(4) - 2.5, wall: 'glass' },
  { z: 12, x: 66.6, w: R(12) - 2.5, wall: 'glass' },
  { z: 20, x: 66.6, w: R(20) - 2.5, wall: 'glass' },
  { z: 24, x: 66.6, w: R(24) - 2.5, wall: 'glass' },
  { z: 24, x: EDGE, w: 15, wall: 'brick' },
  { z: 28, x: EDGE, w: 17.2, wall: 'brick' },
  { z: 36, x: EDGE, w: 21.6, wall: 'brick' },
  { z: 44, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 52, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 57, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: BLOCK, x: EDGE, w: BRICK_TOP, wall: 'brick' },
  { z: 65.5, x: EDGE, w: BRICK_TOP, wall: null },
];

/** Where along an end the facet's bottom is, at any z. */
function endAt(end: End[], z: number): { x: number; w: number } {
  for (let i = 0; i + 1 < end.length; i++) {
    const a = end[i], c = end[i + 1];
    if (z >= a.z && z <= c.z && c.z > a.z) {
      const t = (z - a.z) / (c.z - a.z);
      return { x: a.x + (c.x - a.x) * t, w: a.w + (c.w - a.w) * t };
    }
  }
  return { x: end[end.length - 1].x, w: end[end.length - 1].w };
}

// ---------------------------------------------------------------------------
// The roof
// ---------------------------------------------------------------------------

/** The level roof between the folds, in sheets that catch the light by turns, with its underside, fascia and eave. */
function roofTop(b: GeoBuilder): void {
  const strips: [number, number, number][] = [[-3, 20, ROOF_LIGHT], [20, 57, ROOF_TOP], [57, 65.5, CLAD]];
  const n = 28, w = (2 * FOLD) / n;
  for (const [z0, z1, col] of strips) {
    const hint: V3 = z0 >= 57 ? [0, 1, 1] : [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const x0 = -FOLD + i * w, x1 = x0 + w;
      face(b, [[x0, R(z0), z0], [x1, R(z0), z0], [x1, R(z1), z1], [x0, R(z1), z1]], hint, i % 2 ? shade(col, 0.95) : col, { L: w });
    }
    face(b, [[-FOLD, U(z0), z0], [FOLD, U(z0), z0], [FOLD, U(z1), z1], [-FOLD, U(z1), z1]], [0, -1, 0], z0 < 20 ? ROOF_LIGHT : ROOF_UNDER);
  }
  // the glazing bars along the translucent strip
  for (const z of [3.5, 9, 14.5]) bar(b, [-FOLD, R(z) + 0.15, z], [FOLD, R(z) + 0.15, z], 0.16, STEEL_DARK);
  // the deep grey fascia along the front, the eave over the podium, and a walkway and the gantry's rail along the roof
  box(b, -EDGE, 26.2, -3.35, EDGE, R(-3) + 0.1, -3, FASCIA, 'NESWTB');
  box(b, -EDGE, R(65.5) - 1.1, 65.3, EDGE, R(65.5) + 0.2, 65.7, FASCIA, 'NESWTB');
  box(b, -58, R(46) + 0.05, 45.6, 58, R(46) + 0.3, 46.4, STEEL_DARK, 'NESWT');
  for (let x = -45; x <= 45; x += 18) bar(b, [x, R(52), 52], [x, R(52) + 1.2, 52], 0.15, STEEL_DARK);
  bar(b, [-45, R(52) + 1.2, 52], [45, R(52) + 1.2, 52], 0.2, STEEL);
  // the dark rafters under the roof, which show through the translucent strip from below
  for (let x = -60; x <= 60; x += 8) {
    bar(b, [x, U(-2.6) - 0.3, -2.6], [x, U(TZ) - 0.3, TZ], 0.25, STEEL_DARK);
    bar(b, [x, U(TZ) - 0.3, TZ], [x, U(50) - 0.3, 50], 0.25, STEEL_DARK);
  }
}

/**
 * One end of the roof, folded down: for each stretch between two samples a
 * facet from the fold to the facet's bottom, and under it a wall of brick or
 * glass, or, where nothing stands under it, an underside and an edge.
 */
function roofEnd(b: GeoBuilder, end: End[], s: number): void {
  const X = (x: number): number => x * s;
  for (let i = 0; i + 1 < end.length; i++) {
    const a = end[i], c = end[i + 1];
    if (c.z <= a.z) continue;
    const len = Math.hypot(c.z - a.z, c.w - a.w);
    face(b, [[X(FOLD), R(a.z), a.z], [X(a.x), a.w, a.z], [X(c.x), c.w, c.z], [X(FOLD), R(c.z), c.z]], [s, 1, 0], CLAD_WHITE, { L: len });
    if (a.wall && a.wall === c.wall) {
      const wx = a.wall === 'brick' ? WALL : a.x - 0.1;
      const top = (e: End): number => (a.wall === 'brick' ? e.w : e.w - 0.05);
      face(b, [[X(wx), 0, a.z], [X(wx), 0, c.z], [X(wx), top(c), c.z], [X(wx), top(a), a.z]], [s, 0, 0], a.wall === 'brick' ? BRICK : GLASS,
        a.wall === 'glass' ? { win: { cell: 3.2, storey: 3.6, lit: 0.9, kind: 1 }, L: c.z - a.z } : { L: c.z - a.z });
    } else {
      face(b, [[X(FOLD), U(a.z), a.z], [X(a.x), a.w - 0.6, a.z], [X(c.x), c.w - 0.6, c.z], [X(FOLD), U(c.z), c.z]], [-s * 0.3, -1, 0], ROOF_UNDER);
      face(b, [[X(a.x), a.w - 0.6, a.z], [X(a.x), a.w, a.z], [X(c.x), c.w, c.z], [X(c.x), c.w - 0.6, c.z]], [s, 0, 0], CLAD_WHITE);
    }
  }
  // the facet's end over the eave
  const e = end[end.length - 1];
  face(b, [[X(FOLD), R(e.z), e.z], [X(e.x), e.w, e.z], [X(e.x), e.w - 0.6, e.z], [X(FOLD), U(e.z), e.z]], [0, 0, 1], CLAD_WHITE);
}

/** A row of slit windows in an end facet, from a third of the way down it to near its foot. */
function facetSlits(b: GeoBuilder, end: End[], s: number, zs: number[]): void {
  for (const z of zs) {
    const pts: [number, number, number][] = [];
    for (const [dz, t] of [[-0.55, 0.35], [0.55, 0.35], [0.55, 0.85], [-0.55, 0.85]] as const) {
      const zz = z + dz, e = endAt(end, zz), x0 = FOLD, y0 = R(zz);
      pts.push([(x0 + (e.x - x0) * t) * s, y0 + (e.w - y0) * t, zz]);
    }
    // stand them off the facet along its normal, clear of the bend where its quads are not flat
    const ex = endAt(end, z), dx = ex.x - FOLD, dy = ex.w - R(z), l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * s, ny = dx / l, off = 0.3;
    face(b, pts.map(([x, y, zz]) => [x + nx * off, y + ny * off, zz]), [nx, ny, 0], 0x2b333c, { win: interior(0.9) });
  }
}

/** Where the samples change at one z, the faces that close the step between the two stretches. */
function endSteps(b: GeoBuilder): void {
  // north, at z 28: the corner block's front, brick below, the facet's white above it up to the roof
  const zN = 28, rN = R(zN);
  face(b, [[-WALL, 0, zN], [-54.05, 0, zN], [-54.05, 18, zN], [-WALL, 18, zN]], [0, 0, -1], BRICK, { L: 16 });
  face(b, [[-EDGE, 18, zN], [-54.05, 18, zN], [-54.05, U(zN), zN], [-FOLD, U(zN), zN], [-EDGE, 30.4, zN]], [0, 0, -1], CLAD_WHITE);
  // south, at z 4: the glazed end that faces the open corner over the Kop, and the roof's edge over it
  const z4 = 4, r4 = R(z4);
  face(b, [[58.05, 0, z4], [66.5, 0, z4], [66.5, r4 - 2.5, z4], [FOLD, U(z4), z4], [58.05, U(z4), z4]], [0, 0, -1], GLASS, { win: { cell: 2.8, storey: 3.6, lit: 0.9, kind: 1 }, L: 8.45 });
  face(b, [[FOLD, r4, z4], [EDGE, r4 - 1, z4], [66.6, r4 - 2.5, z4]], [0, 0, 1], CLAD_WHITE);
  // south, at z 24: where the brick comes forward to the glass behind the tower
  const z24 = 24, r24 = R(z24), cut = 15 + ((EDGE - 66.6) / (EDGE - FOLD)) * (r24 - 15);
  face(b, [[66.5, 0, z24], [WALL, 0, z24], [WALL, 15, z24], [66.5, 15, z24]], [0, 0, -1], BRICK, { L: 3.5 });
  face(b, [[66.5, 15, z24], [EDGE, 15, z24], [66.6, cut, z24]], [0, 0, -1], CLAD_WHITE);
  face(b, [[FOLD, r24, z24], [66.6, r24 - 2.5, z24], [66.6, cut, z24]], [0, 0, 1], CLAD_WHITE);
}

// ---------------------------------------------------------------------------
// The truss and its towers
// ---------------------------------------------------------------------------

/** The great truss on the roof: an arched top chord, two bottom chords on the roof, posts and W webbing, and its end posts down to the towers. */
function greatTruss(b: GeoBuilder): void {
  const bays = 16, step = (2 * TX) / bays, zs = [TZ - 1.5, TZ + 1.5];
  const xs = Array.from({ length: bays + 1 }, (_, i) => -TX + i * step);
  b.sweep(xs.map((x) => P(x, trussTop(x), TZ)), xs.map(() => m(0.48)), STEEL);
  for (const z of zs) bar(b, [-TX, TB, z], [TX, TB, z], 0.42, STEEL);
  xs.forEach((x, i) => {
    for (const z of zs) {
      bar(b, [x, TB, z], [x, trussTop(x), TZ], 0.22, STEEL);
      if (i < bays) {
        const xn = xs[i + 1];
        if (i % 2 === 0) bar(b, [x, TB, z], [xn, trussTop(xn), TZ], 0.26, STEEL);
        else bar(b, [x, trussTop(x), TZ], [xn, TB, z], 0.26, STEEL);
      }
    }
    bar(b, [x, TB, zs[0]], [x, TB, zs[1]], 0.18, STEEL);
  });
  for (const s of [-1, 1]) {
    // the steep end post, and the bottom chords dropping to the tower's head
    bar(b, [TX * s, trussTop(TX), TZ], [TOWER * s, HEAD + 1.4, TZ], 0.55, STEEL);
    for (const z of zs) bar(b, [TX * s, TB, z], [TOWER * s, HEAD + 1.2, z], 0.4, STEEL);
    bar(b, [(TX + 4.5) * s, (trussTop(TX) + HEAD + 1.4) / 2, TZ], [TX * s, TB, zs[0]], 0.22, STEEL);
    bar(b, [(TX + 4.5) * s, (trussTop(TX) + HEAD + 1.4) / 2, TZ], [TX * s, TB, zs[1]], 0.22, STEEL);
  }
}

/** A lattice tower of four tubes, braced in X on every face, with a bearing on its head. */
function tower(b: GeoBuilder, s: number): void {
  const cx = TOWER * s, h = 1.8, levels = 6, dy = HEAD / levels;
  const legs: [number, number][] = [[cx - h, TZ - h], [cx + h, TZ - h], [cx + h, TZ + h], [cx - h, TZ + h]];
  box(b, cx - 2.1, 0, TZ - 2.1, cx + 2.1, 0.5, TZ + 2.1, CONCRETE, 'NESWT');
  for (const [x, z] of legs) bar(b, [x, 0.5, z], [x, HEAD, z], 0.36, STEEL);
  for (let k = 1; k <= levels; k++) {
    const y = k * dy, y0 = y - dy;
    for (let j = 0; j < 4; j++) {
      const [xa, za] = legs[j], [xc, zc] = legs[(j + 1) % 4];
      bar(b, [xa, y, za], [xc, y, zc], 0.2, STEEL);
      if ((k + j) % 2) bar(b, [xa, y0, za], [xc, y, zc], 0.17, STEEL);
      else bar(b, [xc, y0, zc], [xa, y, za], 0.17, STEEL);
    }
  }
  box(b, cx - 2.3, HEAD, TZ - 2.3, cx + 2.3, HEAD + 1.6, TZ + 2.3, STEEL_DARK, 'NESWTB');
  // a red downpipe down the tower, as on photograph 17
  bar(b, [cx + h * 0.4, 1, TZ - h - 0.1], [cx + h * 0.4, HEAD, TZ - h - 0.1], 0.14, RED_FRAME);
}

// ---------------------------------------------------------------------------
// The back on 97 Avenue, the corner blocks and the podium
// ---------------------------------------------------------------------------

/** A tall window in a brick face, proud by a hair, with a grey frame round it and a sill under it: on the face x = wx (facing s) or z = wz. */
function slitX(b: GeoBuilder, wx: number, s: number, z: number, y0: number, y1: number, w = 1.1): void {
  box(b, wx, y0 - 0.25, z - w / 2 - 0.2, wx + 0.12 * s, y1 + 0.2, z + w / 2 + 0.2, 0x6c7076, s > 0 ? 'ETNS' : 'WTNS');
  box(b, wx, y0, z - w / 2, wx + 0.16 * s, y1, z + w / 2, 0x2b333c, s > 0 ? 'E' : 'W', { win: interior(0.8) });
}
function slitZ(b: GeoBuilder, wz: number, x: number, y0: number, y1: number, w = 1.1): void {
  box(b, x - w / 2 - 0.2, y0 - 0.25, wz, x + w / 2 + 0.2, y1 + 0.2, wz + 0.12, 0x6c7076, 'SETW');
  box(b, x - w / 2, y0, wz, x + w / 2, y1, wz + 0.16, 0x2b333c, 'S', { win: interior(0.8) });
}

/** A ledge of pale stone along a brick face, `y` its top: a string course, a coping. */
function ledgeX(b: GeoBuilder, wx: number, s: number, z0: number, z1: number, y: number, deep = 0.3, tall = 0.35): void {
  box(b, wx, y - tall, z0, wx + deep * s, y, z1, 0xb4aca0, s > 0 ? 'ETBNS' : 'WTBNS');
}

/** The 97 Avenue front: glass behind tall piers, the red band and its boxes, the dark deck of plant under the eave and its struts. */
function back(k: Build, b: GeoBuilder, at: (x: number, y: number, z: number) => V3): void {
  // the wall of glass from the podium's deck to the red band, with red transoms across it
  box(b, -CORNER, DECK, GLAZE - 0.3, CORNER, 19.5, GLAZE, GLASS, 'S', { win: { cell: 2.4, storey: 3.8, lit: 1.1, kind: 1 } });
  for (const y of [8.2, 12.2, 16.2]) box(b, -CORNER, y - 0.2, GLAZE, CORNER, y + 0.2, GLAZE + 0.12, RED_FRAME, 'STB');
  // the piers: thirteen, of brick, from the deck up to the band, each with a lamp on its face
  const piers = 13, span = (2 * CORNER - 7) / (piers - 1);
  for (let i = 0; i < piers; i++) {
    const x = -CORNER + 3.5 + i * span;
    box(b, x - 0.9, DECK, GLAZE + 0.05, x + 0.9, 19.5, PIER, BRICK, 'ESW');
    box(b, x - 1.05, DECK, GLAZE + 0.05, x + 1.05, DECK + 0.6, PIER + 0.12, 0xb4aca0, 'ESWT');
    box(b, x - 0.2, 14.4, PIER, x + 0.2, 14.9, PIER + 0.35, 0x3b3e44, 'ESWTB');
    const [gx, gy, gz] = at(m(x), m(14.35), m(PIER + 0.2));
    k.glows.push({ x: gx, y: gy, z: gz, sx: m(0.35), sy: 0.03, sz: m(0.35), color: '#fff2da' });
    if (i % 3 === 1) { const [lx, , lz] = at(m(x), 0, m(PIER + 4)); k.lights.push({ x: lx, z: lz, r: 6, color: '#fff0d8', k: 0.4 }); }
  }
  // the band of red glass along the piers' tops, with grey fins, and at each end a red glass box that stands out from it
  box(b, -CORNER, 19.5, 59.8, CORNER, 24.3, 62.2, RED_FRAME, 'SEWTB', { win: { cell: 3.7, storey: 2.4, lit: 0.5, kind: 1 } });
  for (let x = -CORNER + 3.7; x < CORNER - 1; x += 3.7) box(b, x - 0.12, 19.5, 62.2, x + 0.12, 24.3, 62.75, 0x8a9098, 'SEW');
  for (const s of [-1, 1]) box(b, (CORNER - 6) * s, 17.4, 59.8, CORNER * s - 0.05 * s, 25, 64.3, 0xd0142f, 'SEWTB', { win: { cell: 2, storey: 2.5, lit: 0.9, kind: 1 } });
  // the deck of plant on the band's top, behind it, under the eave
  box(b, -CORNER, 24.25, RECESS, CORNER, 24.3, 59.8, 0x8b8f94, 'T');
  for (let x = -44; x <= 44; x += 8.8) box(b, x - 2.4, 24.3, 57.8, x + 1.8, 25.4 + (Math.round(x) % 3 === 0 ? 0.7 : 0), 59.4, 0x9ea3a9, 'NESWT');
  // the dark wall behind the deck, up to the roof's underside
  face(b, [[-WALL, 24.3, RECESS], [WALL, 24.3, RECESS], [WALL, BRICK_TOP, RECESS], [FOLD, U(RECESS), RECESS], [-FOLD, U(RECESS), RECESS], [-WALL, BRICK_TOP, RECESS]], [0, 0, 1], 0x3d4147);
  // the raking struts from the band's top out to the eave
  for (let x = -66; x <= 66; x += 8.25) bar(b, [x, 24.6, 59], [x, U(63.2) - 0.25, 63.2], 0.3, STEEL_DARK);
}

/** A corner block of brick at one end of the back, from the corner's end wall in to the glass. */
function cornerBlock(b: GeoBuilder, s: number): void {
  const x0 = CORNER * s, x1 = WALL * s;
  box(b, x0, 0, RECESS, x1, BRICK_TOP, BLOCK, BRICK, s > 0 ? 'SWT' : 'SET');
  // the coping round its top, and the string course over the podium's deck
  box(b, x0 - 0.1 * s, BRICK_TOP - 0.45, BLOCK, x1 + 0.3 * s, BRICK_TOP + 0.05, BLOCK + 0.3, 0xb4aca0, 'STBEW');
  box(b, x0, 9.2, BLOCK, x1, 9.55, BLOCK + 0.2, 0xb4aca0, 'STB');
  // its tall windows on the avenue: either side of the crest on the south block, two on the north
  for (const x of s > 0 ? [52.5, 66.5] : [-52.5, -59]) slitZ(b, BLOCK, x, 10.2, 23.5);
}

/** The podium along the back, its deck at 4 m, with a long red-walled stair down to the avenue cut into its face. */
function podium(b: GeoBuilder): void {
  const st = { x0: 0, x1: 12, z: 65.4 };
  // the podium either side of the stair, and behind it
  box(b, -63, 0, GLAZE, st.x0, DECK, PODIUM, BRICK_DARK, 'ST');
  box(b, st.x0, 0, GLAZE, st.x1, DECK, st.z, BRICK_DARK, 'ST');
  box(b, st.x1, 0, GLAZE, WALL, DECK, PODIUM, BRICK_DARK, 'STE');
  face(b, [[st.x0, 0, st.z], [st.x0, 0, PODIUM], [st.x0, DECK, PODIUM], [st.x0, DECK, st.z]], [1, 0, 0], BRICK_DARK);
  // the stair: 24 steps up from the north
  const n = 24, run = (st.x1 - st.x0) / n;
  for (let i = 0; i < n; i++) box(b, st.x0 + i * run, 0, st.z, st.x0 + (i + 1) * run, ((i + 1) * DECK) / n, 68.6, 0x9a4a3b, 'TW');
  // its red outer wall on the avenue, a handrail high over the steps, stopping short of the foot
  const top = (x: number): number => ((x - st.x0) / (st.x1 - st.x0)) * DECK + 1.1;
  const wx0 = st.x0 + 2;
  for (const [z, nz] of [[PODIUM, 1], [68.6, -1]] as const) face(b, [[wx0, 0, z], [st.x1, 0, z], [st.x1, top(st.x1), z], [wx0, top(wx0), z]], [0, 0, nz], RED_FRAME);
  face(b, [[wx0, top(wx0), 68.6], [st.x1, top(st.x1), 68.6], [st.x1, top(st.x1), PODIUM], [wx0, top(wx0), PODIUM]], [0, 1, 0], RED_FRAME);
  face(b, [[wx0, 0, 68.6], [wx0, 0, PODIUM], [wx0, top(wx0), PODIUM], [wx0, top(wx0), 68.6]], [-1, 0, 0], RED_FRAME);
  // a low brick wall flush with the podium's face all along its edge (plain, where the Hillsborough Memorial stands against it), red rails over it elsewhere
  box(b, -63, DECK, 68.7, st.x0, DECK + 1.1, PODIUM, BRICK, 'NSTWE');
  box(b, st.x1, DECK, 68.7, WALL, DECK + 1.1, PODIUM, BRICK, 'NSTEW');
  for (const [x0, x1] of [[-63, -37], [-14, st.x0], [st.x1, WALL]]) {
    bar(b, [x0 + 0.5, DECK + 1.95, 68.85], [x1 - 0.5, DECK + 1.95, 68.85], 0.05, RED_FRAME);
    bar(b, [x0 + 0.5, DECK + 1.55, 68.85], [x1 - 0.5, DECK + 1.55, 68.85], 0.04, RED_FRAME);
    for (let x = x0 + 0.5; x <= x1 - 0.4; x += Math.max(3, (x1 - x0 - 1) / Math.ceil((x1 - x0 - 1) / 4))) bar(b, [x, DECK + 1.1, 68.85], [x, DECK + 2, 68.85], 0.05, RED_FRAME);
  }
  // brick pilasters under the piers, and doors between them, all clear of the memorial's stretch, which stays flush and plain
  for (const x of [-59.5, -51, -44.5, -7.4, 14.8, 22.3, 29.7, 37.1, 44.5, 52, 59.5, 66]) box(b, x - 0.6, 0, PODIUM, x + 0.6, DECK - 0.1, PODIUM + 0.25, BRICK, 'SEWT');
  for (const [x0, x1] of [[-63, -37], [-14, st.x0], [st.x1, WALL]]) box(b, x0, DECK + 1.1, 68.62, x1, DECK + 1.22, PODIUM + 0.06, 0xb4aca0, 'NSEWT');
  for (const x of [-55.2, -47.7, 18.5, 33.4, 48.2, 62.8]) {
    box(b, x - 1.1, 0, PODIUM, x + 1.1, 2.6, PODIUM + 0.08, 0x8e1a1f, 'SEWT');
    box(b, x - 1.4, 2.6, PODIUM, x + 1.4, 2.85, PODIUM + 0.14, 0xb4aca0, 'SEWTB');
  }
}

/** The broad stair at the south-west corner, from the podium's deck down into Paisley Square in two flights, between red walls. */
function squareStair(b: GeoBuilder): void {
  const z0 = 60.2, z1 = 68.8, steps = 12, tread = 0.3, rise = DECK / (2 * steps), land = 1.4;
  const xOf = (i: number): number => WALL + i * tread + (i >= steps ? land : 0);
  for (let i = 0; i < 2 * steps; i++) {
    const y = DECK - (i + 1) * rise, xa = xOf(i), xb = i === steps - 1 ? xOf(i) + tread + land : xOf(i) + tread;
    box(b, xa, 0, z0, xb, y, z1, 0x9a4a3b, 'TE');
  }
  const foot = xOf(2 * steps - 1) + tread;
  // the red walls either side, their tops following the flights a metre over the steps
  const prof: [number, number][] = [[WALL, DECK + 1.1], [xOf(steps), DECK / 2 + 1.1], [xOf(steps) - land, DECK / 2 + 1.1], [foot, 1.1]];
  prof.sort((p, q) => p[0] - q[0]);
  for (const [za, zb] of [[z0, z0 + 0.4], [z1 - 0.4, z1]]) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [xa, ya] = prof[i], [xb, yb] = prof[i + 1];
      face(b, [[xa, 0, za], [xb, 0, za], [xb, yb, za], [xa, ya, za]], [0, 0, -1], RED_FRAME);
      face(b, [[xa, 0, zb], [xb, 0, zb], [xb, yb, zb], [xa, ya, zb]], [0, 0, 1], RED_FRAME);
      face(b, [[xa, ya, za], [xb, yb, za], [xb, yb, zb], [xa, ya, zb]], [0, 1, 0], RED_FRAME);
    }
    face(b, [[foot, 0, za], [foot, 0, zb], [foot, 1.1, zb], [foot, 1.1, za]], [1, 0, 0], RED_FRAME);
  }
  // two handrails down its middle
  for (const z of [z0 + 2.9, z1 - 2.9]) {
    const pts = prof.map(([x, y]) => [x, y - 0.1, z] as [number, number, number]);
    for (let i = 0; i + 1 < pts.length; i++) bar(b, pts[i], pts[i + 1], 0.04, 0xd8dadd);
    for (const [x, y] of prof) bar(b, [x, y - 1.1, z], [x, y - 0.1, z], 0.04, 0xd8dadd);
  }
}

/** The faces of the two end walls: plinth, ledges, windows, doors, the tours entrance and the turnstiles. */
function endWalls(b: GeoBuilder): void {
  // north (x -70): the tall windows either side of the crest and small windows stepping up the falling wall
  const N = -WALL;
  ledgeX(b, N, -1, 28, BLOCK, DECK + 0.45, 0.3, 0.4);
  ledgeX(b, N, -1, 40, BLOCK, 9.55, 0.2, 0.35);
  for (const z of [44.5, 57.5]) slitX(b, N, -1, z, 10.2, 23.4);
  for (const [z, y] of [[31, 11], [34, 14], [37, 17]]) slitX(b, N, -1, z, y, y + 1.1, 1.1);
  // downpipes at the corners, and a coping along the top of the brick where it falls under the facet
  for (const z of [28.6, 61.3]) bar(b, [N - 0.2, DECK + 0.5, z], [N - 0.2, z < 40 ? 17.6 : BRICK_TOP - 0.5, z], 0.13, 0x7d8288);
  for (let i = 6; i + 1 < NORTH.length - 1; i++) bar(b, [N - 0.15, NORTH[i].w - 0.15, NORTH[i].z], [N - 0.15, NORTH[i + 1].w - 0.15, NORTH[i + 1].z], 0.22, 0xb4aca0);

  // south (x 70), on Paisley Square: a darker plinth (below the square's sign), the turnstiles of block W, the tours entrance by the tower
  const S = WALL;
  box(b, S, 0, 24, S + 0.2, 3.75, BLOCK, BRICK_DARK, 'ETNS');
  ledgeX(b, S, 1, 24, BLOCK, 3.95, 0.3, 0.2);
  ledgeX(b, S, 1, 40, BLOCK, 9.55, 0.2, 0.35);
  for (const z of [47.5, 56.5]) slitX(b, S, 1, z, 10.2, 23.4);
  for (const [z, y] of [[31.5, 11], [34.5, 14], [37.5, 17]]) slitX(b, S, 1, z, y, y + 1.1, 1.1);
  for (const z of [24.6, 61.3]) bar(b, [S + 0.25, 0.3, z], [S + 0.25, z < 40 ? 14.6 : BRICK_TOP - 0.5, z], 0.13, 0x7d8288);
  for (let i = 6; i + 1 < SOUTH.length - 1; i++) bar(b, [S + 0.15, SOUTH[i].w - 0.15, SOUTH[i].z], [S + 0.15, SOUTH[i + 1].w - 0.15, SOUTH[i + 1].z], 0.22, 0xb4aca0);
  // the turnstiles: a red bay of roller doors
  box(b, S + 0.2, 0, 41, S + 0.32, 3.4, 50.5, RED_FRAME, 'ETNS');
  box(b, S + 0.2, 0, 53.5, S + 0.32, 3.4, 58.5, RED_FRAME, 'ETNS');
  for (const z of [43.4, 45.8, 48.2, 55.9]) box(b, S + 0.32, 0, z - 0.06, S + 0.36, 3.1, z + 0.06, 0x8e1a1f, 'ENS');
  // the stadium tours entrance: two storeys of glass in a grey frame
  box(b, S, 0, 25, S + 0.35, 7.6, 31.5, 0x6c7076, 'ETNS');
  box(b, S + 0.35, 0.1, 25.3, S + 0.4, 7.3, 31.2, GLASS, 'E', { win: { cell: 1.6, storey: 3.6, lit: 1.3, kind: 1 } });
  box(b, S + 0.4, 3.55, 25.3, S + 0.55, 3.85, 31.2, 0x6c7076, 'ETB');
}

/** The walls inside the ends, which face the bowl over the ends of the tiers, up to the roof. */
function innerEnds(b: GeoBuilder): void {
  const win = { cell: 3.2, storey: 3.8, lit: 0.8, kind: 1 };
  face(b, [[-54.05, 0, 28], [-54.05, 0, 56.6], [-54.05, U(56.6), 56.6], [-54.05, U(28), 28]], [1, 0, 0], CLAD, { win, L: 28.6 });
  face(b, [[58.05, 0, 4], [58.05, 0, TZ], [58.05, U(TZ), TZ], [58.05, U(4), 4]], [-1, 0, 0], CLAD, { win, L: 16 });
  face(b, [[58.05, 0, TZ], [58.05, 0, 27.2], [58.05, U(27.2), 27.2], [58.05, U(TZ), TZ]], [-1, 0, 0], CLAD, { win, L: 7.2 });
  face(b, [[56.05, 0, 27.2], [56.05, 0, 56.6], [56.05, U(56.6), 56.6], [56.05, U(27.2), 27.2]], [-1, 0, 0], CLAD, { win, L: 29.4 });
  face(b, [[56.05, 0, 27.2], [58.05, 0, 27.2], [58.05, U(27.2), 27.2], [56.05, U(27.2), 27.2]], [0, 0, -1], CLAD);
  // the wall over the top row of the upper tier, up to the roof
  face(b, [[-54.05, 34, 56.6], [56.05, 34, 56.6], [56.05, U(56.6), 56.6], [-54.05, U(56.6), 56.6]], [0, 0, -1], CONCRETE_DARK);
}

/** The Main Stand: three tiers under a roof folded down over brick at its back and ends, its great truss on lattice towers at each end. */
export function mainStand(k: Build, b: GeoBuilder, f: Frame): void {
  const t0 = b.triangles;
  const L = f.length, xa = -L / 2, xb = L / 2;
  // the seats stop where the Anfield Road Stand's corner block begins at the north end (xa), and short of the glazed end wall at the south (xb)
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

  const at = toBoard(f);
  roofTop(b);
  roofEnd(b, NORTH, -1);
  roofEnd(b, SOUTH, 1);
  facetSlits(b, NORTH, -1, [30.5, 33, 35.5, 38]);
  facetSlits(b, SOUTH, 1, [27, 29.5, 32, 34.5, 37, 39.5]);
  endSteps(b);
  greatTruss(b);
  tower(b, -1);
  tower(b, 1);
  floods(k, b, xa + 10, xb - 10, -2.4, 26.1, 6, at);
  back(k, b, at);
  cornerBlock(b, -1);
  cornerBlock(b, 1);
  endWalls(b);
  innerEnds(b);
  podium(b);
  squareStair(b);
  console.info('Anfield: Main Stand triangles', b.triangles - t0);
}

/** Every sign this stand hangs with `k.sign`: each id starts with `main-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
const MID = FRAMES.main.mid;

export const MARKS: StandMark[] = [
  // the great silver crest on the north face of the north block, facing Anfield Road, between its two tall windows (16, 19, 04)
  { crest: 'silver', at: [-WALL, 16.5, 51], n: [-1, 0], h: 7.5 },
  // and on the avenue face of the south block, between its tall windows (17, 05)
  { crest: 'silver', at: [59.5, 16.5, BLOCK], n: [0, 1], h: 7.5 },
  // small, in colour, at the middle of the fascia over the pitch (12)
  { crest: 'colour', at: [MID, 27.15, -3.36], n: [0, -1], h: 1.6 },
  // the turnstiles of block W on Paisley Square, and the tours entrance by the tower (17)
  { words: ['W'], ink: '#ffffff', edge: null, sans: true, aspect: 1, at: [WALL + 0.33, 2.5, 44.6], n: [1, 0], h: 1.2 },
  { words: ['W'], ink: '#ffffff', edge: null, sans: true, aspect: 1, at: [WALL + 0.33, 2.5, 56], n: [1, 0], h: 1.2 },
  { words: ['STADIUM TOURS'], ink: '#ffffff', edge: null, sans: true, aspect: 8, at: [WALL + 0.01, 8.3, 28.25], n: [1, 0], h: 0.6 },
];
