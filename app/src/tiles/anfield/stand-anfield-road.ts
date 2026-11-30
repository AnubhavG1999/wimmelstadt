// The Anfield Road Stand, and its corner tower by the Shankly Gates.
//
// Built in the stand's own frame, in metres: x runs along the stand from one
// end to the other, z runs back from its front wall at the pitch to its back
// wall in the street, and y is up from the pitch. `m` from plan.ts turns
// metres into units as each thing is drawn. The frame is turned onto its side
// of the pitch by stands.ts. The tiers of seats come from SEATING in
// standkit.ts, which the crowd, the banners and the people round the pitch
// read too, and must stay as they are.
//
// x = -68.5 is the east end, by the Dalglish Stand and the Shankly Gates;
// x = +68.5 the west end, by the Main Stand, where the away supporters sit.
// z = 0 is the pitch, z = 63 Anfield Road.
//
// What the photographs show (25, 02, 04, 01, 03, 09, 08): a white roof with
// its truss hidden inside it, its top a flat plane that folds down at the
// back and at both ends; a strip of translucent sheets along its front, and
// under it dark rafters. At the back a red-brick base with brick piers, the
// middle glazed between red fins, red turnstile bays at the street, and over
// the brick a glass rail before an open concourse, above which the underside
// of the upper tier leans out to the roof's eave on raking struts. At each
// end white cladding falls from the roof in two facets onto the brick, with
// a group of tall slit windows; at the east end a white corner tower stands
// proud of it, and the crest is on the brick near the back corner.

import { interior, type GeoBuilder, type QuadOpts, type V3 } from '../../engine/geo';
import { face3 } from '../../engine/shapes';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { m } from './plan';
import {
  BRICK, BRICK_DARK, CLAD, CLAD_WHITE, CONCRETE, CONCRETE_DARK, FASCIA, GLASS, LED_RED, MEMBRANE, RED_FRAME, ROOF_LIGHT, ROOF_UNDER,
  SEATING, STEEL, STEEL_DARK, VOID, boxes, floods, tierRows, tierSoffit, toBoard,
  FRAMES, type Frame, type StandMark,
} from './standkit';

// ---------------------------------------------------------------------------
// The stand's shape, in metres in its own frame
// ---------------------------------------------------------------------------

/** The roof: flat over x within ±XF and z up to ZH; it folds down to the ends (±XE) and to the eave at the back (ZE). */
const XF = 63.5, XE = 68.5, ZF = -3, ZH = 57, ZE = 64.5, TH = 0.9, FOLD = 4.5;
/** The height of the roof's flat top: rising gently from the front edge to the back. */
const H = (z: number): number => 30.5 + 0.118 * (z - ZF);
const EAVE = H(ZE) - FOLD;
/** The top of the roof anywhere over the stand: the least of its flat top, its end folds and its back fold, which meet in hips at the corners. */
const roofY = (x: number, z: number): number => {
  const end = H(z) - (FOLD * Math.max(0, Math.abs(x) - XF)) / (XE - XF);
  const back = z <= ZH ? Infinity : H(ZH) - ((z - ZH) * (H(ZH) - EAVE)) / (ZE - ZH);
  return Math.min(end, back);
};
/** The underside of the roof. */
const under = (x: number, z: number): number => roofY(x, z) - TH;

/** The end walls stand at ±XW, the back wall's street face at ZB; the brick base is BR high. */
const XW = 68, ZB = 62.5, BR = 14, COPE = 14.5;
/** The concourse behind the glass rail on the brick, and the underside of the upper tier that leans out over it to the eave. */
const ZC = 58.5, YC = 17, ZS = 64.3;
const soffitTop = (): number => under(0, ZS) - 0.03;
const soffitY = (z: number): number => YC + ((z - ZC) * (soffitTop() - YC)) / (ZS - ZC);

type Pt = [number, number, number];
const P = (p: Pt): V3 => [m(p[0]), m(p[1]), m(p[2])];

/** A flat polygon, given in metres, facing the side `hint` points to: a quad, or a fan of triangles. */
function poly(b: GeoBuilder, pts: Pt[], hint: Pt, color: number, o: QuadOpts = {}): void {
  const [a, c, d] = pts;
  const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  n = [n[0] / l, n[1] / l, n[2] / l];
  if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
  if (pts.length === 4) b.quad(P(pts[0]), P(pts[1]), P(pts[2]), P(pts[3]), n, color, o);
  else for (let i = 1; i + 1 < pts.length; i++) face3(b, P(pts[0]), P(pts[i]), P(pts[i + 1]), n, color, o);
}

/** A box given in metres. */
const bx = (b: GeoBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number, faces = 'NESWT', win?: QuadOpts['win']): void =>
  b.box(m(Math.min(x0, x1)), m(y0), m(Math.min(z0, z1)), m(Math.max(x0, x1)), m(y1), m(Math.max(z0, z1)), c, { faces, win });

const shade = (c: number, f: number): number => (Math.floor(((c >> 16) & 255) * f) << 16) | (Math.floor(((c >> 8) & 255) * f) << 8) | Math.floor((c & 255) * f);

/** The pieces of the run from a to c that are left when the gap (if any) is taken out of it. */
const spans = (a: number, c: number, gap: [number, number] | null): [number, number][] =>
  (gap && gap[0] < c && gap[1] > a ? [[a, gap[0]], [gap[1], c]] : [[a, c]]).filter(([p, q]) => q - p > 0.01) as [number, number][];

// ---------------------------------------------------------------------------
// The two corners that are not square
// ---------------------------------------------------------------------------

/**
 * The north-east corner, between Anfield Road and the east end: the brick base
 * sweeps round it in a curve of radius RC about (CXC, CZC), in flat facets,
 * the middle one wide enough to carry the silver crest (25, 02). The roof and
 * the cladding above stay square, carried over the curve as the photographs show.
 */
const RC = 9, CXC = -XW + RC, CZC = ZB - RC;
/** The facets' corners, in degrees round the curve's middle: from the east end (180) to the back (90), with the crest's panel 5.2 m wide in the middle. */
const ARC: number[] = (() => {
  const half = (Math.asin(2.6 / RC) * 180) / Math.PI, step = (45 - half) / 4;
  return [0, 1, 2, 3, 4].map((i) => 180 - i * step).concat([4, 3, 2, 1, 0].map((i) => 90 + i * step));
})();
const arcAt = (r: number, deg: number): [number, number] => [CXC + r * Math.cos((deg * Math.PI) / 180), CZC + r * Math.sin((deg * Math.PI) / 180)];

/** The recess in the west end block where the Main Stand's north tower stands free: from the wall beside the seats to the open west end, between RZ0 and RZ1. */
const RX0 = 59.6, RZ0 = 9.5, RZ1 = 17;

// ---------------------------------------------------------------------------
// The roof
// ---------------------------------------------------------------------------

/** The translucent sheets along the front of the roof, as they look from above, and how far back they run. */
const LIGHT_TOP = 0xaeb7bf, ZL = 12;

function roofShell(b: GeoBuilder): void {
  const up: Pt = [0, 1, 0], down: Pt = [0, -1, 0];
  const N = 40, k = XE / XF;
  const top = (x: number, z: number): Pt => [x, roofY(x, z), z];
  const low = (x: number, z: number): Pt => [x, under(x, z), z];
  // the roof is open over the recess at the west end where the Main Stand's north tower stands, so that its truss comes down into the open:
  // each rectangle of the roof, given as [x0, x1] by [z0, z1], loses what lies over the recess
  const cut = (x0: number, x1: number, z0: number, z1: number): [number, number, number, number][] => {
    if (x1 <= RX0 || z1 <= RZ0 || z0 >= RZ1) return [[x0, x1, z0, z1]];
    const out: [number, number, number, number][] = [];
    if (z0 < RZ0) out.push([x0, x1, z0, RZ0]);
    if (x0 < RX0) out.push([x0, RX0, Math.max(z0, RZ0), Math.min(z1, RZ1)]);
    if (z1 > RZ1) out.push([x0, x1, RZ1, z1]);
    return out;
  };
  const sheet = (x0: number, x1: number, z0: number, z1: number, at: (x: number, z: number) => Pt, hint: Pt, c: number): void => {
    for (const [a, c1, p, q] of cut(x0, x1, z0, z1)) poly(b, [at(a, p), at(c1, p), at(c1, q), at(a, q)], hint, c);
  };
  // the flat top, in standing-seam sheets that run front to back; the front strip translucent
  for (let i = 0; i < N; i++) {
    const x0 = -XF + (2 * XF * i) / N, x1 = -XF + (2 * XF * (i + 1)) / N, odd = i % 2 === 1;
    sheet(x0, x1, ZF, ZL, top, up, odd ? shade(LIGHT_TOP, 0.95) : LIGHT_TOP);
    sheet(x0, x1, ZL, ZH, top, up, odd ? shade(MEMBRANE, 0.95) : MEMBRANE);
    // and the fold down to the eave at the back
    poly(b, [top(x0, ZH), top(x1, ZH), top(x1 * k, ZE), top(x0 * k, ZE)], up, odd ? shade(MEMBRANE, 0.9) : shade(MEMBRANE, 0.94));
  }
  // the folds down to the two ends, sheet by sheet along them, with the hip at the back corner
  const zs = [ZF, 5, 13, 21, 29, 37, 45, ZH];
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < zs.length; i++) sheet(Math.min(s * XF, s * XE), Math.max(s * XF, s * XE), zs[i], zs[i + 1], top, up, i % 2 ? shade(MEMBRANE, 0.9) : shade(MEMBRANE, 0.94));
    poly(b, [top(s * XF, ZH), top(s * XE, ZE), top(s * XE, ZH)], up, shade(MEMBRANE, 0.9));
  }
  // the underside: translucent at the front, dark grey behind
  sheet(-XF, XF, ZF, ZL, low, down, ROOF_LIGHT);
  sheet(-XF, XF, ZL, ZH, low, down, ROOF_UNDER);
  poly(b, [low(-XF, ZH), low(XF, ZH), low(XE, ZE), low(-XE, ZE)], down, ROOF_UNDER);
  for (const s of [-1, 1]) {
    sheet(Math.min(s * XF, s * XE), Math.max(s * XF, s * XE), ZF, ZL, low, down, ROOF_LIGHT);
    const z0 = s > 0 ? RZ1 : ZL;
    poly(b, [low(s * XF, z0), low(s * XF, ZH), low(s * XE, ZE), low(s * XE, z0)], down, ROOF_UNDER);
  }
  // the edges: the ends and the eave at the back
  for (const s of [-1, 1]) for (const [p, q] of spans(ZF, ZE, s > 0 ? [RZ0, RZ1] : null)) poly(b, [low(s * XE, p), low(s * XE, q), top(s * XE, q), top(s * XE, p)], [s, 0, 0], MEMBRANE);
  poly(b, [low(-XE, ZE), low(XE, ZE), top(XE, ZE), top(-XE, ZE)], [0, 0, 1], MEMBRANE);
  // the fascia along the front: a grey band a metre deep, following the folds at its ends
  const FD = 1.05, zf = ZF - 0.3, xs = [-XE, -XF, XF, XE];
  for (let i = 0; i < 3; i++) {
    const xa = xs[i], xb = xs[i + 1], ya = roofY(xa, ZF) + 0.05, yb = roofY(xb, ZF) + 0.05;
    poly(b, [[xa, ya - FD, zf], [xb, yb - FD, zf], [xb, yb, zf], [xa, ya, zf]], [0, 0, -1], FASCIA);
    poly(b, [[xa, ya - FD, zf], [xb, yb - FD, zf], [xb, yb - FD, ZF], [xa, ya - FD, ZF]], [0, -1, 0], STEEL_DARK);
    poly(b, [[xa, ya, zf], [xb, yb, zf], [xb, yb, ZF], [xa, ya, ZF]], [0, 1, 0], FASCIA);
    poly(b, [[xa, ya - FD, ZF], [xb, yb - FD, ZF], [xb, under(xb, ZF), ZF], [xa, under(xa, ZF), ZF]], [0, 0, 1], STEEL_DARK);
  }
  for (const s of [-1, 1]) poly(b, [[s * XE, roofY(XE, ZF) + 0.05 - FD, zf], [s * XE, roofY(XE, ZF) + 0.05 - FD, ZF], [s * XE, roofY(XE, ZF) + 0.05, ZF], [s * XE, roofY(XE, ZF) + 0.05, zf]], [s, 0, 0], FASCIA);

  // under the roof: dark rafters from the front edge back over the upper tier, as from the pitch (09)
  for (let x = -61.5; x <= 61.6; x += 9.46) {
    const r = m(0.32);
    for (const [za, zb] of x > RX0 - 0.5 ? [[ZF + 0.3, RZ0 - 0.4], [RZ1 + 0.4, 48.5]] : [[ZF + 0.3, 48.5]]) {
      b.beam(P([x, under(x, za) - 0.32, za]), P([x, under(x, zb) - 0.32, zb]), r, r, 0x3f4349);
    }
  }
  // the gantry for the floodlights and the cameras, hung under the front of the roof
  const gy = under(0, 0) - 0.95;
  bx(b, -60, gy, -0.9, 60, gy + 0.4, 0.7, STEEL_DARK, 'NESWTB');
  for (let x = -60; x <= 60.1; x += 12) b.beam(P([x, gy + 0.4, -0.1]), P([x, under(x, -0.1) + 0.1, -0.1]), m(0.15), m(0.15), STEEL_DARK);

  // plant on the roof, back towards the eave: vents and housings (01, 03)
  for (const [x, z, w, d, h] of [[-46, 44, 5, 3, 1.4], [-22, 48, 3, 3, 1.1], [6, 46, 6, 2.5, 1.5], [31, 49, 3, 3, 1.1], [49, 43, 4, 3, 1.3], [-6, 30, 2, 2, 0.8], [22, 32, 2, 2, 0.8]]) {
    bx(b, x - w / 2, H(z - d / 2) - 0.1, z - d / 2, x + w / 2, H(z + d / 2) + h, z + d / 2, 0xc9cccf);
  }
}

// ---------------------------------------------------------------------------
// The back, on Anfield Road
// ---------------------------------------------------------------------------

/** The piers of the back wall, every eight metres, and wider ones at the two corners. */
const PIERS = Array.from({ length: 17 }, (_, i) => -64 + 8 * i);
/** Gate letters over the turnstiles, at the middles of their bays (25 shows M and N); L is in the narrow bay where the curve of the north-east corner ends. */
const GATES: [number, string][] = [[CXC + 1.2, 'L'], [-44, 'M'], [-28, 'N'], [20, 'P'], [44, 'Q']];

function backWall(k: Build, b: GeoBuilder, f: Frame): void {
  const at = toBoard(f);
  const out: Pt = [0, 0, 1];
  // the plinth of dark brick, the stone band over the ground floor, and the coping under the glass rail; at the east they go on round the curve (roundCorner)
  bx(b, CXC, 0, ZB, XW, 0.75, ZB + 0.12, BRICK_DARK, 'SET');
  bx(b, CXC, 4.6, ZB - 0.5, XW, 5, ZB + 0.18, CONCRETE, 'SETB');
  bx(b, CXC, BR, ZB - 0.6, XW + 0.3, COPE, ZB + 0.3, CONCRETE, 'SETB');
  // the piers: brick standing proud from the ground to the coping, the west corner wider
  const piers = PIERS.filter((x) => x - 0.6 > CXC);
  for (const x of piers) bx(b, x - 0.6, 0, ZB - 0.45, x + 0.6, BR, ZB + 0.25, BRICK, 'ESW');
  bx(b, XW, 0, ZB - 0.45, XW - 2.2, BR, ZB + 0.25, BRICK, 'ESW');
  // the bays between them
  const edges = [CXC, ...piers.flatMap((x) => [x - 0.6, x + 0.6]), XW - 2.2];
  for (let i = 0; i + 1 < edges.length; i += 2) {
    const x0 = edges[i], x1 = edges[i + 1], xc = (x0 + x1) / 2, w = x1 - x0;
    // the ground floor: red turnstile bays with their dark gates, and here and there an exit of glass
    const exit = Math.abs(Math.round((xc - 4) / 8)) % 3 === 1;
    poly(b, [[x0, 0, ZB], [x1, 0, ZB], [x1, 4.6, ZB], [x0, 4.6, ZB]], out, exit ? GLASS : RED_FRAME, exit ? { win: interior(1.4) } : {});
    if (!exit) for (const d of w < 4 ? [0] : [-2.2, 0, 2.2]) bx(b, xc + d - 0.45, 0, ZB, xc + d + 0.45, 2.3, ZB + 0.03, VOID, 'S');
    else bx(b, x0, 3.9, ZB, x1, 4.6, ZB + 0.06, CONCRETE_DARK, 'S');
    // above it, glazing between red fins in the middle, and plain brick with slit windows towards the corners
    if (Math.abs(xc) < 44) {
      poly(b, [[x0, 5, ZB - 0.4], [x1, 5, ZB - 0.4], [x1, BR, ZB - 0.4], [x0, BR, ZB - 0.4]], out, GLASS, { win: interior(1.2) });
      for (const d of [-w / 4, 0, w / 4]) bx(b, xc + d - 0.18, 5, ZB - 0.4, xc + d + 0.18, BR, ZB - 0.05, RED_FRAME, 'SEW');
      bx(b, x0, 9.3, ZB - 0.4, x1, 9.7, ZB - 0.1, FASCIA, 'STB');
    } else {
      poly(b, [[x0, 5, ZB], [x1, 5, ZB], [x1, BR, ZB], [x0, BR, ZB]], out, BRICK, { win: { cell: 2.4, storey: 4.4, lit: 0.3, kind: 6 }, L: m(w) });
    }
  }
  for (const [x] of GATES) {
    const hw = x < CXC + 3 ? 1.05 : 1.2;
    bx(b, x - hw, 2.55, ZB, x + hw, 4.35, ZB + 0.05, RED_FRAME, 'SEWTB');
  }
  // lamps on the piers over the gates, which light the pavement at night
  for (const x of [-56, -40, -24, 8, 24, 40, 56]) {
    bx(b, x - 0.25, 5.4, ZB + 0.25, x + 0.25, 5.8, ZB + 0.7, STEEL_DARK, 'NESWTB');
    const [gx, gy, gz] = at(m(x), m(5.35), m(ZB + 0.5));
    k.glows.push({ x: gx, y: gy, z: gz, sx: m(0.45), sy: m(0.12), sz: m(0.4), color: '#ffe9c8' });
    k.lights.push({ x: gx, z: at(m(x), 0, m(ZB + 3))[2], r: 3.2, color: '#ffe6c4', k: 0.3 });
  }

  // over the brick: the concourse behind a glass rail, its back wall glazed and lit
  // (at the east they go on round the curve: roundCorner)
  const xq = CXC - Math.sqrt((RC - 0.7) ** 2 - (ZC - CZC) ** 2);
  poly(b, [[CXC, COPE - 0.05, ZC], [XW, COPE - 0.05, ZC], [XW, COPE - 0.05, ZB - 0.6], [CXC, COPE - 0.05, ZB - 0.6]], [0, 1, 0], CONCRETE);
  bx(b, CXC, COPE, ZB - 0.25, XW, COPE + 1.1, ZB - 0.15, GLASS, 'NST');
  bx(b, CXC, COPE + 1.1, ZB - 0.3, XW, COPE + 1.25, ZB - 0.1, STEEL, 'NSTB');
  poly(b, [[xq, COPE - 0.05, ZC], [XW, COPE - 0.05, ZC], [XW, YC, ZC], [xq, YC, ZC]], out, GLASS, { win: interior(1.3) });
  // the underside of the upper tier, leaning out to the eave in bands as its rows step back
  const st = soffitTop(), bands = 7;
  const lean: Pt = [0, -(ZS - ZC), st - YC];
  for (let i = 0; i < bands; i++) {
    const z0 = ZC + ((ZS - ZC) * i) / bands, z1 = ZC + ((ZS - ZC) * (i + 1)) / bands;
    poly(b, [[-XW, soffitY(z0), z0], [XW, soffitY(z0), z0], [XW, soffitY(z1), z1], [-XW, soffitY(z1), z1]], lean, i % 2 ? 0x777b82 : 0x83878d);
  }
  // the raking struts that carry it, standing on the coping at each pier, and two ties across them
  for (const x of [...piers, XW - 1.1]) b.beam(P([x, COPE + 0.1, ZB - 0.5]), P([x, st - 0.2, ZS - 0.15]), m(0.34), m(0.3), STEEL);
  // over the curve of the north-east corner the two easternmost stand on its facets' corners and lean out to where they stood
  for (const [x, deg] of [[PIERS[0], ARC[5]], [-XW + 1.1, ARC[4]]]) {
    const [fx, fz] = arcAt(RC - 0.5, deg);
    b.beam(P([fx, COPE + 0.1, fz]), P([x, st - 0.2, ZS - 0.15]), m(0.34), m(0.3), STEEL);
  }
  for (const y of [21.5, 27.5]) {
    const z = ZC + ((y - YC) * (ZS - ZC)) / (st - YC) + 0.45;
    b.beam(P([-XW, y, z]), P([XW, y, z]), m(0.2), m(0.2), STEEL_DARK);
  }
}

// ---------------------------------------------------------------------------
// The ends
// ---------------------------------------------------------------------------

/**
 * One end of the stand, closed from the ground to the roof: brick to the
 * coping, a band of lit glazing, then white cladding in two facets, the upper
 * leaning in to meet the roof's fold, with a group of slit windows; inside,
 * the cheek beside the seats; in front, the face towards the corner of the pitch.
 */
function endWall(b: GeoBuilder, s: -1 | 1, xc: number, zf: number, fold: (z: number) => number, slits: { z0: number; n: number; y0: number; y1: number }, skip: [number, number] | null, gap: [number, number] | null = null): void {
  const xo = s * XW, xi = s * (XW - 1.5), out: Pt = [s, 0, 0];
  const topIn = (z: number): number => under(xi, z) - 0.05;
  // at the east the brick stops where the curve of the north-east corner takes it round (roundCorner); at the west it is open where the tower stands (towerRecess)
  const round = s < 0, zb = round ? CZC : ZB;
  const ends = (p: number, q: number, f: string): string => f + (gap && Math.abs(q - gap[0]) < 0.01 ? 'S' : '');
  // the brick base, with a plinth, a band and piers, and a coping
  for (const [p, q] of spans(zf, zb, gap)) poly(b, [[xo, 0, p], [xo, 0, q], [xo, BR, q], [xo, BR, p]], out, BRICK, { win: { cell: 2.4, storey: 4.4, lit: 0.3, kind: 6 }, L: m(q - p) });
  for (const [p, q] of spans(zf, zb, gap)) bx(b, xo, 0, p, xo + s * 0.12, 0.75, q, BRICK_DARK, ends(p, q, s < 0 ? 'WTN' : 'ETN'));
  for (const [p, q] of spans(zf, round ? zb : ZB - 0.5, gap)) bx(b, xo - s * 0.5, 4.6, p, xo + s * 0.18, 5, q, CONCRETE, ends(p, q, 'NEWTB'));
  for (const [p, q] of spans(zf, round ? zb : ZB - 0.6, gap)) bx(b, xo - s * 0.6, BR, p, xo + s * 0.3, COPE, q, CONCRETE, ends(p, q, 'NEWTB'));
  for (let z = zf + 5; z < ZB - 3; z += 6) {
    if (skip && z > skip[0] - 0.7 && z < skip[1] + 0.7) continue;
    if (gap && z > gap[0] - 0.7 && z < gap[1] + 0.7) continue;
    if (round && z + 0.35 > zb) continue; // where the curve begins
    bx(b, xo - s * 0.4, 0, z - 0.35, xo + s * 0.3, BR, z + 0.35, BRICK, 'NESW');
  }
  // the band of glazing, set back under the cladding
  const xg = s * (XW - 0.7);
  for (const [p, q] of spans(zf, zb, gap)) poly(b, [[xg, COPE - 0.05, p], [xg, COPE - 0.05, q], [xg, YC, q], [xg, YC, p]], out, GLASS, { win: interior(1.2) });
  for (const [p, q] of spans(zf, ZB, gap)) poly(b, [[xo, YC, p], [xo, YC, q], [xg, YC, q], [xg, YC, p]], [0, -1, 0], CLAD);
  // the cladding: upright to the fold, then leaning in to the roof; the fold falls from front to back
  for (const [p, q] of spans(zf, ZB, gap)) poly(b, [[xo, YC, p], [xo, YC, q], [xo, fold(q), q], [xo, fold(p), p]], out, CLAD_WHITE);
  const lean = (a: Pt, c: Pt, d: Pt): void => poly(b, [a, c, d], [s, 0.4, 0], CLAD_WHITE);
  const zs = [zf, 20, 40, ZB];
  for (let i = 0; i + 1 < zs.length; i++) {
    for (const [z0, z1] of spans(zs[i], zs[i + 1], gap)) {
      lean([xo, fold(z0), z0], [xo, fold(z1), z1], [xi, topIn(z1), z1]);
      lean([xo, fold(z0), z0], [xi, topIn(z1), z1], [xi, topIn(z0), z0]);
    }
  }
  // the slit windows, lit at night
  for (let i = 0; i < slits.n; i++) {
    const z = slits.z0 + i * 2.1;
    bx(b, xo + s * 0.06, slits.y0, z - 0.4, xo, slits.y1, z + 0.4, GLASS, s < 0 ? 'W' : 'E', interior(1.1));
  }
  // the face towards the corner of the pitch, from the ground to the roof
  poly(b, [[xo, 0, zf], [xc, 0, zf], [xc, under(xc, zf) - 0.05, zf], [xi, topIn(zf), zf], [xo, fold(zf), zf]], [0, 0, -1], CLAD);
  // the cheek beside the seats, from the front to the back, with an opening onto the concourse between the tiers
  poly(b, [[xc, 0, zf], [xc, 0, ZB], [xc, under(xc, ZB) - 0.05, ZB], [xc, under(xc, ZH) - 0.05, ZH], [xc, under(xc, zf) - 0.05, zf]], [-s, 0, 0], CLAD);
  bx(b, xc - s * 0.04, 9.4, 21, xc, 12.2, 34, GLASS, s < 0 ? 'E' : 'W', interior(1.2));
  // behind the back's concourse: the end's return, and the triangle up to the eave
  // (at the east the concourse runs on round the curve, so there the return only closes the cladding down to the underside of the upper tier)
  if (round) poly(b, [[xo, YC, ZC], [xo, YC, ZB], [xo, soffitY(ZB), ZB]], [-s, 0, 0], CLAD);
  else poly(b, [[xo, COPE - 0.05, ZC], [xo, COPE - 0.05, ZB], [xo, soffitY(ZB), ZB], [xo, YC, ZC]], [-s, 0, 0], CLAD);
  poly(b, [[xo, soffitY(ZB), ZB], [xo, soffitTop(), ZS], [xo, topIn(ZB) - 0.3, ZB]], [s, 0, 0], CLAD_WHITE);
  poly(b, [[xo, soffitY(ZB), ZB], [xo, soffitTop(), ZS], [xo, topIn(ZB) - 0.3, ZB]], [-s, 0, 0], CLAD);
}

/** A band round the curve of the north-east corner, between radii r0 and r1 and heights y0 and y1, with the faces asked for: o(uter), i(nner), t(op), b(ottom). */
function arcBand(b: GeoBuilder, r0: number, r1: number, y0: number, y1: number, c: number, faces: string, o: QuadOpts = {}): void {
  for (let i = 0; i + 1 < ARC.length; i++) {
    const [ax, az] = arcAt(r1, ARC[i]), [cx, cz] = arcAt(r1, ARC[i + 1]), [dx, dz] = arcAt(r0, ARC[i + 1]), [ex, ez] = arcAt(r0, ARC[i]);
    const mid = ((ARC[i] + ARC[i + 1]) / 2) * (Math.PI / 180), rad: Pt = [Math.cos(mid), 0, Math.sin(mid)];
    if (faces.includes('o')) poly(b, [[ax, y0, az], [cx, y0, cz], [cx, y1, cz], [ax, y1, az]], rad, c, o);
    if (faces.includes('i')) poly(b, [[ex, y0, ez], [dx, y0, dz], [dx, y1, dz], [ex, y1, ez]], [-rad[0], 0, -rad[2]], c, o);
    if (faces.includes('t')) poly(b, [[ax, y1, az], [cx, y1, cz], [dx, y1, dz], [ex, y1, ez]], [0, 1, 0], c);
    if (faces.includes('b')) poly(b, [[ax, y0, az], [cx, y0, cz], [dx, y0, dz], [ex, y0, ez]], [0, -1, 0], c);
  }
}

/**
 * The north-east corner (25, 02): the brick base sweeps round from the east end
 * to the back in plain brick, its plinth, band and coping following it, and the
 * glass rail and the concourse behind it go round with it. The cladding of the
 * east end, the underside of the upper tier and the roof stay square over it,
 * closed underneath, and two raking struts on the curve carry them.
 */
function roundCorner(b: GeoBuilder): void {
  const up: Pt = [0, 1, 0];
  // the brick, its dark plinth, the stone band over the ground floor, and the coping
  arcBand(b, RC - 0.1, RC, 0, BR, BRICK, 'o');
  arcBand(b, RC, RC + 0.12, 0, 0.75, BRICK_DARK, 'ot');
  arcBand(b, RC - 0.5, RC + 0.18, 4.6, 5, CONCRETE, 'otb');
  arcBand(b, RC - 0.6, RC + 0.3, BR, COPE, CONCRETE, 'otb');
  // the glass rail on the coping, with its steel cap
  arcBand(b, RC - 0.25, RC - 0.15, COPE, COPE + 1.1, GLASS, 'oit');
  arcBand(b, RC - 0.3, RC - 0.1, COPE + 1.1, COPE + 1.25, STEEL, 'oitb');
  // the glazed wall behind the concourse: on from the east end's band of glazing round the curve, and across to the back's
  const rg = RC - 0.7, ro = RC - 0.6;
  const g = ARC.slice(0, 5).map((d) => arcAt(rg, d));
  const gq: [number, number] = [CXC - Math.sqrt(rg * rg - (ZC - CZC) ** 2), ZC];
  const glazed = [...g, gq];
  for (let i = 0; i + 1 < glazed.length; i++) {
    const [ax, az] = glazed[i], [cx, cz] = glazed[i + 1];
    poly(b, [[ax, COPE - 0.05, az], [cx, COPE - 0.05, cz], [cx, YC, cz], [ax, YC, az]], [(ax + cx) / 2 - CXC, 0, (az + cz) / 2 - CZC], GLASS, { win: interior(1.2) });
  }
  // the concourse's floor, from that wall out to the coping
  const o = ARC.map((d) => arcAt(ro, d)), gc: [number, number] = [CXC, ZC];
  const fl = (pts: [number, number][]): void => poly(b, pts.map(([x, z]): Pt => [x, COPE - 0.05, z]), up, CONCRETE);
  for (let i = 0; i < 4; i++) fl([g[i], g[i + 1], o[i + 1], o[i]]);
  for (let i = 5; i < 9; i++) fl([gc, o[i], o[i + 1]]);
  fl([gq, gc, o[5]]);
  fl([gq, o[5], o[4]]);
  fl([gq, o[4], g[4]]);
  // and its ceiling, where the cladding's underside and the upper tier's do not reach
  poly(b, [[-XW + 0.7, YC, ZC], ...glazed.map(([x, z]): Pt => [x, YC, z])], [0, -1, 0], CLAD);
}

/**
 * The recess at the west end where the Main Stand's north tower (stand-main.ts)
 * stands free (04): cut into the end block from the open west end, with brick
 * walls to the coping, white cladding above, and the roof open over it, so that
 * the Main Stand's truss comes down to its tower in the open.
 */
function towerRecess(b: GeoBuilder): void {
  // the two walls across the end block, south and north of the tower, facing into the recess
  for (const [zw, n] of [[RZ0, 1], [RZ1, -1]] as [number, number][]) {
    const hint: Pt = [0, 0, n];
    for (const [xa, xb] of [[RX0, XF], [XF, XW]]) {
      const band = (ya: (x: number) => number, yb: (x: number) => number, c: number): void => poly(b, [[xa, ya(xa), zw], [xb, ya(xb), zw], [xb, yb(xb), zw], [xa, yb(xa), zw]], hint, c);
      band(() => 0, () => BR, BRICK);
      band(() => BR, () => COPE, CONCRETE);
      band(() => COPE, (x) => under(x, zw), CLAD_WHITE);
      band((x) => under(x, zw), (x) => roofY(x, zw), MEMBRANE);
    }
    poly(b, [[XW, under(XW, zw), zw], [XE, under(XE, zw), zw], [XE, roofY(XE, zw), zw], [XW, roofY(XW, zw), zw]], hint, MEMBRANE);
  }
  // the wall behind the wall beside the seats, facing west into the recess
  const side = (ya: (z: number) => number, yb: (z: number) => number, c: number): void => poly(b, [[RX0, ya(RZ0), RZ0], [RX0, ya(RZ1), RZ1], [RX0, yb(RZ1), RZ1], [RX0, yb(RZ0), RZ0]], [1, 0, 0], c);
  side(() => 0, () => BR, BRICK);
  side(() => BR, () => COPE, CONCRETE);
  side(() => COPE, (z) => under(RX0, z), CLAD_WHITE);
  side((z) => under(RX0, z), (z) => roofY(RX0, z), MEMBRANE);
}

// ---------------------------------------------------------------------------
// The stand
// ---------------------------------------------------------------------------

/** The Anfield Road Stand: the 1998 lower tier, with the new upper tier over it, under a white roof whose truss is inside it. */
export function anfieldRoad(k: Build, b: GeoBuilder, f: Frame): void {
  const t0 = b.triangles;
  const L = f.length, xa = -L / 2, xb = L / 2;
  // the east end (xa) stops at the corner tower; the west end (xb) runs on as the corner block across the north corner
  const [lo, up] = SEATING['anfield-road'];
  const sa = lo.a, sb = lo.b, lower = lo.tier, upper = up.tier;
  tierRows(b, lower, sa, sb);
  tierRows(b, upper, sa, sb);
  tierSoffit(b, upper, sa, sb);
  b.box(m(sa), m(10.4), m(17.6), m(sb), m(11.1), m(18), LED_RED, { faces: 'NTB' });
  // the back of the concourse under the upper tier, behind the lower tier's last row
  const zl = lower.z0 + lower.rows * lower.depth;
  bx(b, sa, lower.y0 + (lower.rows - 1) * lower.rise - 0.2, zl, sb, 13.2, zl + 0.3, CONCRETE_DARK, 'N');
  // hospitality at the top, behind glass
  boxes(b, sa, sb, 50.4, 32.2, 35.5);
  roofShell(b);
  floods(k, b, xa + 8, xb - 8, -1.6, 29.7, 6, toBoard(f));
  backWall(k, b, f);
  // the east end, by the Dalglish Stand: its tower (eastTower) stands proud of it; the west end by the Main Stand and the players' yard
  endWall(b, -1, sa - 0.05, 0.3, (z) => 25 - 0.06 * z, { z0: 30, n: 0, y0: 0, y1: 0 }, [4, 16]);
  endWall(b, 1, sb + 0.05, 1.1, (z) => 28.5 - 0.05 * z, { z0: 31, n: 6, y0: 18, y1: 25.4 }, null, [RZ0, RZ1]);
  // the curve of the north-east corner, and the recess at the west end for the Main Stand's north tower
  roundCorner(b);
  towerRecess(b);
  console.info(`Anfield: Anfield Road Stand, ${b.triangles - t0} triangles`);
}

/** Outside the east corner, where the Anfield Road Stand meets the Dalglish Stand: the new stand's white-clad corner tower, rising through the roof's fold. */
export function eastTower(b: GeoBuilder): void {
  const f = FRAMES['anfield-road'];
  const t0 = b.triangles;
  b.moved(f.x, 0, f.z, f.yaw, () => {
    const x0 = -XE, x1 = -XE + 8, z0 = 4, z1 = 16, top = 31.2;
    bx(b, x0, 0, z0, x1, top, z1, CLAD_WHITE, 'NSWT');
    // a plinth of brick at its foot, and a coping
    bx(b, x0 - 0.12, 0, z0 - 0.12, x1, 0.75, z1 + 0.12, BRICK_DARK, 'NSWT');
    bx(b, x0 - 0.15, top, z0 - 0.15, x1, top + 0.4, z1 + 0.15, FASCIA, 'NSWTB');
    // a recessed band of glazing at the concourse, and five tall slit windows over it (02)
    bx(b, x0 - 0.04, COPE, z0 + 0.8, x0, YC, z1 - 0.8, GLASS, 'W', interior(1.2));
    for (let i = 0; i < 5; i++) {
      const z = z0 + 1.8 + i * 2.1;
      bx(b, x0 - 0.06, 18.5, z - 0.4, x0, 28.5, z + 0.4, GLASS, 'W', interior(1.1));
    }
  });
  console.info(`Anfield: Anfield Road Stand's tower, ${b.triangles - t0} triangles`);
}

/** Every sign this stand hangs with `k.sign`: each id starts with `anfield-road-`. */
export const SIGNS: SignDef[] = [];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
export const MARKS: StandMark[] = [
  // the crest in silver relief on the curve of the north-east corner, on its middle panel, facing out along the corner's diagonal (02, 25)
  { crest: 'silver', at: [CXC - RC * Math.cos(Math.asin(2.6 / RC)) * Math.SQRT1_2, 9.6, CZC + RC * Math.cos(Math.asin(2.6 / RC)) * Math.SQRT1_2], n: [-Math.SQRT1_2, Math.SQRT1_2], h: 7 },
  // the gate letters over the turnstiles on Anfield Road, white on red
  ...GATES.map(([x, l]): StandMark => ({ words: [l], ink: '#ffffff', edge: null, sans: true, aspect: 0.9, at: [x, 3.45, ZB + 0.05], n: [0, 1], h: 1.5 })),
];

