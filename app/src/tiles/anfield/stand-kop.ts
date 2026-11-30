// The Kop.
//
// Built in the stand's own frame, in metres: x runs along the stand from its
// west end by the Main Stand (-58.5) to its east end by the Sir Kenny Dalglish
// Stand (+58.5), z runs back from its front wall at the pitch (0) to Walton
// Breck Road (54), and y is up from the pitch. `m` from plan.ts turns metres
// into units as each thing is drawn. The frame is turned onto its side of the
// pitch by stands.ts. The tiers of seats come from SEATING in standkit.ts,
// which the crowd, the banners and the people round the pitch read too, and
// must stay as they are.
//
// How it looks is from the photographs in references/anfield/stadium/: 01 and
// 05 from the air over each end, 46 and 45 the collector's own, 06, 10 and 11
// from inside, 22 and 23 on the forecourt. What they show:
//
// - The roof is low and nearly level, pale, with strips of rooflights, its
//   front third translucent. Over it stands the steel: a deep lattice truss of
//   triangular section along the stand, a third of the way back, carried at
//   each end on a lattice leg that comes down to the ground in the corner
//   beside the end wall; lighter lattice frames from it back to the rear edge
//   and forward to the fascia; a lighter truss along the back half; and a net
//   of bracing on the roof.
// - At the front, a deep grey ribbed fascia with a red band under it and a
//   small crest, a walkway along its top with the floodlights on it.
// - At the back, on Walton Breck Road, the top of the terrace overhangs the
//   street: a pale ribbed fascia box at the roof's edge, under it the rake's
//   dark ribbed underside on raking beams, propped by struts from the top of
//   the lower wall. The lower wall is brick below, with piers, the red fronts
//   of the turnstiles and a soldier course, and pale cladding above hung with
//   great printed banners; the brick tower with the crest and "The Kop", and a
//   second, flatter one east of the Paisley Gateway.
// - The ends are closed buildings clad in white: the cladding comes down the
//   rake of the terrace, with a darker band above it under the fascia that
//   turns the corner from the back, on a brick plinth and a red base with the
//   turnstiles' doors.

import { interior, type GeoBuilder, type V3 } from '../../engine/geo';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { crest, fitText } from './marks';
import { m } from './plan';
import {
  BRICK, BRICK_DARK, CLAD, CLAD_WHITE, CONCRETE_DARK, FASCIA, GLASS, LED_RED, RED_FRAME, ROOF_LIGHT, ROOF_TOP, ROOF_UNDER,
  SEAT_SHADOW, SEAT_WHITE, SEATING, STEEL, STEEL_DARK, VOID, floods, tierRows, toBoard,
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

// --- the shell's measurements, in the stand's frame and in metres ------------

/** The faces of the two end walls, and the west edge of the roof's front part, short of the Main Stand's end block (which stands in the Kop's frame from x -48.5 westwards, z 3 to 15.7). */
const X_W = -58.0, X_E = 58.2, X_WF = -48.2;
/** The face of the lower back wall on Walton Breck Road, which walton.ts builds the museum's door against, and the street face of the crest tower. */
const Z_BACK = 51.5, Z_TOWER = 53;
/** The crest tower, as walton.ts finds it (FRAMES.kop.mid - 13 to mid - 3), and the second tower east of the gateway. */
const MID = FRAMES.kop.mid;
const TOWER = { x0: MID - 13, x1: MID - 3 }, TOWER2 = { x0: 9.8, x1: 16.8, z: Z_BACK + 0.25 };
/** The museum's door in the back wall, which walton.ts builds (just east of the tower). */
const MUSEUM = { x0: TOWER.x1 + 0.3, x1: TOWER.x1 + 6.3 };
/** The main truss: its two bottom chords and its top chord, and the legs at each end that carry it. */
const ZF = 16.4, ZB = 23.2, ZT = 19.8, YT = 27.2, LEG_W = -55.3, LEG_E = 56.1;
/** The open bay at each end where the leg stands, between the Main Stand's block (or the closed corner) and the end block. */
const Z_RECESS = 15.9, Z_BLOCK = 23.9;
/** The overhang at the back: the rake's underside from the top of the lower wall out to the fascia box at the roof's edge. */
const Z_SOFF = 47, Y_SOFF = 13.0, Z_FAS = 54.6, Z_FAS1 = 55.4, Y_WALL = 13.1;

/** The roof's top: 20.4 m at the front, rising gently to 23.4 m at 44 m back, so that the back rows keep their headroom, then level to the back. */
const top = (z: number): number => 20.4 + 3 * Math.min(1, Math.max(0, (z + 1.2) / 45.2));
const under = (z: number): number => top(z) - 0.8;
/** The bottom of the fascia band that runs round the roof's edge at the ends and the back. */
const band = (z: number): number => top(z) - 3.7;
/** The rake: the line along the top of the tier's end, and the top of the white cladding that follows it down each end wall. */
const rake = (z: number): number => 1.3 + (z - 2) * (18.62 / 40);
const cladTop = (z: number): number => rake(z) + 1.2;
/** The underside of the overhang at the back. */
const soffit = (z: number): number => Y_SOFF + ((band(Z_FAS) - Y_SOFF) * (z - Z_SOFF)) / (Z_FAS - Z_SOFF);

/** Where the white cladding's top meets the fascia band on the end walls. */
const Z_MEET = (() => {
  let a = Z_BLOCK, c = 44;
  for (let i = 0; i < 40; i++) {
    const h = (a + c) / 2;
    if (cladTop(h) < band(h)) a = h;
    else c = h;
  }
  return (a + c) / 2;
})();

/** The lattice frames across the roof stand over every other node of the main truss, from leg to leg. */
const FRAME_N = 12;
const frameX = (i: number): number => LEG_W + ((LEG_E - LEG_W) * i) / FRAME_N;

const END_BAND = 0x8f959c, TRANSLUCENT = 0xb0b6b9, ROOFLIGHT = 0x7c7a70, SOFFIT = 0x5f6166, LOUVRE = 0x55595f;

// --- small helpers ----------------------------------------------------------

type B = GeoBuilder;
const P = (x: number, y: number, z: number): V3 => [m(x), m(y), m(z)];

/** A bar from one point to another, `t` metres thick. */
const bar = (b: B, a: V3, c: V3, t: number, col = STEEL): void => b.beam(P(...a), P(...c), m(t / 2), m(t / 2), col);

/** A wall across x at `x`, facing `nx`, between z0 and z1, from `yb(z)` to `yt(z)` (both straight between the two). */
function xWall(b: B, x: number, nx: number, z0: number, z1: number, yb: (z: number) => number, yt: (z: number) => number, col: number, o: { win?: ReturnType<typeof interior> } = {}): void {
  const b0 = yb(z0), b1 = yb(z1), t0 = yt(z0), t1 = yt(z1);
  if (t0 - b0 < 0.02 && t1 - b1 < 0.02) return;
  b.quad(P(x, b0, z0), P(x, b1, z1), P(x, t1, z1), P(x, t0, z0), [nx, 0, 0], col, { win: o.win, L: m(z1 - z0) });
}

/** A strip along z between x0 and x1 at height y(z), facing up (or down if `down`). */
function zStrip(b: B, x0: number, x1: number, z0: number, z1: number, y: (z: number) => number, col: number, down = false): void {
  const y0 = y(z0), y1 = y(z1), dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy) || 1, s = down ? -1 : 1;
  b.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1), [0, (s * dz) / l, (-s * dy) / l], col);
}

/** The breaks of the roof's slope within a stretch, so that every piece between them is straight. */
const breaks = (z0: number, z1: number, more: number[] = []): number[] => [...new Set([z0, ...[-1.2, 44, ...more].filter((z) => z > z0 && z < z1), z1])].sort((a, c) => a - c);

// --- the roof -----------------------------------------------------------------

/** The roof: its top in standing-seam panels, the front third translucent, rooflights in two rows; its underside, and the rafters under the front. */
function kopRoof(b: B): void {
  // [z0, z1, west edge, colour]: the front part stops short of the Main Stand's block, the rest runs to the west end wall
  const zones: [number, number, number, number][] = [[-0.9, 14, X_WF, TRANSLUCENT], [14, 16, X_WF, ROOF_TOP], [16, 44, X_W, ROOF_TOP], [44, Z_FAS, X_W, ROOF_TOP]];
  const shade = (c: number, f: number): number => (Math.floor(((c >> 16) & 255) * f) << 16) | (Math.floor(((c >> 8) & 255) * f) << 8) | Math.floor((c & 255) * f);
  for (const [z0, z1, xa, col] of zones) {
    const n = Math.max(1, Math.round((X_E - xa) / 4.64));
    for (let s = 0; s < n; s++) {
      const x0 = xa + ((X_E - xa) * s) / n, x1 = xa + ((X_E - xa) * (s + 1)) / n;
      zStrip(b, x0, x1, z0, z1, top, s % 2 ? shade(col, 0.95) : col);
    }
    zStrip(b, xa, X_E, z0, z1, under, z0 < 0 ? ROOF_LIGHT : ROOF_UNDER, true);
  }
  // the west edge of the front part, and the step where the roof runs on to the west end behind the Main Stand's block
  for (const [z0, z1] of [[-0.9, 14], [14, 16]] as const) xWall(b, X_WF, -1, z0, z1, under, top, ROOF_TOP);
  b.quad(P(X_WF, under(16), 16), P(X_W, under(16), 16), P(X_W, top(16), 16), P(X_WF, top(16), 16), [0, 0, -1], ROOF_TOP);
  // rooflights, two rows across the back of the roof, one in each bay between the frames, lit a little from below at night
  for (let i = 0; i < FRAME_N; i++) {
    const x0 = frameX(i) + 1.1, x1 = frameX(i + 1) - 1.1;
    for (const [z0, z1] of [[30.5, 33.5], [45.5, 48.5]]) zStrip(b, x0, x1, z0, z1, (z) => top(z) + 0.05, ROOFLIGHT);
  }
  // under the translucent front: rafters at every frame, and two purlins along, dark against the light
  for (let i = 0; i <= FRAME_N; i++) {
    const x = frameX(i), z0 = x < X_WF + 0.5 ? 16.3 : -0.8;
    bar(b, [x, under(z0) - 0.3, z0], [x, under(30) - 0.3, 30], 0.6, STEEL_DARK);
  }
  for (const z of [4.5, 9.5]) bar(b, [X_WF + 0.3, under(z) - 0.25, z], [X_E - 0.3, under(z) - 0.25, z], 0.5, STEEL_DARK);
  // the back closed behind the top row of seats, up to the roof
  b.quad(P(SEATING.kop[0].b, 19.9, 42), P(SEATING.kop[0].a, 19.9, 42), P(SEATING.kop[0].a, under(42), 42), P(SEATING.kop[0].b, under(42), 42), [0, 0, -1], CONCRETE_DARK);
}

/** The fascia over the pitch: grey ribbed cladding with the red band under it, and the walkway along its top that carries the floodlights. */
function kopFascia(k: Build, b: B, f: Frame): void {
  b.box(m(X_WF), m(16.4), m(-1.5), m(X_E + 0.3), m(20.75), m(-0.9), CLAD, { faces: 'NESWTB' });
  b.box(m(X_WF), m(15.1), m(-1.45), m(X_E + 0.3), m(16.4), m(-0.95), LED_RED, { faces: 'NEWB', win: interior(1.2) });
  // the walkway, on posts from the fascia's top (the scoreboard's corner block runs in under this fascia at its east end: scoreboard.ts)
  b.box(m(X_WF + 0.6), m(21.9), m(-1.4), m(X_E), m(22.15), m(0.25), STEEL_DARK, { faces: 'NESWTB' });
  for (let x = X_WF + 2.4; x < X_E; x += 5.5) bar(b, [x, 20.75, -0.9], [x, 21.9, -0.9], 0.3, STEEL_DARK);
  floods(k, b, X_WF + 2, X_E - 1, -0.7, 22.95, 5.5, toBoard(f));
}

// --- the steel ----------------------------------------------------------------

/** One lattice leg, from the ground to the main truss: four posts, ties at five levels and a diagonal in every face of every level. */
function leg(b: B, xc: number): void {
  const xs = [xc - 1.5, xc + 1.5], zs = [ZF, ZB], y1 = top(ZF) + 0.45, lv = 5;
  for (const x of xs) for (const z of zs) {
    bar(b, [x, 0, z], [x, y1, z], 0.75);
    b.box(m(x - 0.6), 0, m(z - 0.6), m(x + 0.6), m(0.35), m(z + 0.6), CONCRETE_DARK, { faces: 'NESWT' });
  }
  for (let i = 1; i <= lv; i++) {
    const y0 = (y1 * (i - 1)) / lv, y = (y1 * i) / lv;
    for (const x of xs) bar(b, [x, y, ZF], [x, y, ZB], 0.45);
    for (const z of zs) bar(b, [xs[0], y, z], [xs[1], y, z], 0.45);
    // the diagonals turn one way on one level and the other on the next, as the photographs show them
    const flip = i % 2 === 0;
    for (const x of xs) bar(b, [x, y0, flip ? ZF : ZB], [x, y, flip ? ZB : ZF], 0.38);
    for (const z of zs) bar(b, [flip ? xs[0] : xs[1], y0, z], [flip ? xs[1] : xs[0], y, z], 0.38);
  }
}

/** The main truss along the stand: triangular in section, two bottom chords on the roof and one at the top, a Warren lattice in each sloping face. */
function mainTruss(b: B): void {
  const yf = top(ZF) + 0.45, yb = top(ZB) + 0.45, n = FRAME_N * 2, step = (LEG_E - LEG_W) / n;
  bar(b, [LEG_W, yf, ZF], [LEG_E, yf, ZF], 0.9);
  bar(b, [LEG_W, yb, ZB], [LEG_E, yb, ZB], 0.9);
  bar(b, [LEG_W, YT, ZT], [LEG_E, YT, ZT], 1.0);
  for (let i = 0; i < n; i++) {
    const x = LEG_W + i * step, xm = x + step / 2, xn = x + step;
    // the V's of each face, meeting at the top chord between the nodes of the bottom chords
    bar(b, [x, yf, ZF], [xm, YT, ZT], 0.5);
    bar(b, [xm, YT, ZT], [xn, yf, ZF], 0.5);
    bar(b, [x, yb, ZB], [xm, YT, ZT], 0.5);
    bar(b, [xm, YT, ZT], [xn, yb, ZB], 0.5);
    // ties across the bottom, and a diagonal in each bay of it
    bar(b, [x, yf, ZF], [x, yb, ZB], 0.4);
    bar(b, [x, yf, ZF], [xn, yb, ZB], 0.32);
  }
  bar(b, [LEG_E, yf, ZF], [LEG_E, yb, ZB], 0.4);
  // the end frames over the legs
  for (const x of [LEG_W, LEG_E]) {
    bar(b, [x, yf, ZF], [x, YT, ZT], 0.55);
    bar(b, [x, yb, ZB], [x, YT, ZT], 0.55);
  }
}

/** The lattice frames across the roof: back from the main truss to the rear edge, falling as they go, and forward to the fascia, low over the translucent roof. */
function crossFrames(b: B): void {
  const zr = Z_FAS - 0.2, ytr = top(zr) + 1.3, ybr = top(zr) + 0.4;
  const topAt = (z: number): number => YT + ((ytr - YT) * (z - ZT)) / (zr - ZT);
  const panels = 6, pz = (zr - ZB) / panels;
  for (let i = 0; i <= FRAME_N; i++) {
    const x = frameX(i);
    // back: the top chord from the main truss's top, the bottom chord on the roof, and a Warren web between
    bar(b, [x, YT, ZT], [x, ytr, zr], 0.55);
    bar(b, [x, top(ZB) + 0.4, ZB], [x, ybr, zr], 0.45);
    bar(b, [x, ybr, zr], [x, ytr, zr], 0.4);
    for (let p = 0; p < panels; p++) {
      const z0 = ZB + p * pz, z1 = z0 + pz;
      if (p % 2 === 0) bar(b, [x, top(z0) + 0.4, z0], [x, topAt(z1), z1], 0.34);
      else bar(b, [x, topAt(z0), z0], [x, top(z1) + 0.4, z1], 0.34);
    }
    // front: a low lattice from the truss's front face down to the walkway at the fascia
    if (x < X_WF + 0.5) continue;
    const zs = ZF + 1.5, ys = top(ZF) + 0.45 + (1.5 / (ZT - ZF)) * (YT - top(ZF) - 0.45);
    const zfr = 0, yft = top(zfr) + 1.6, yfb = top(zfr) + 0.35;
    bar(b, [x, ys, zs], [x, yft, zfr], 0.45);
    bar(b, [x, top(ZF) + 0.35, ZF], [x, yfb, zfr], 0.4);
    bar(b, [x, yfb, zfr], [x, yft, zfr], 0.34);
    const fp = 3, fz = (zs - zfr) / fp, ftop = (z: number): number => yft + ((ys - yft) * (z - zfr)) / (zs - zfr);
    for (let p = 0; p < fp; p++) {
      const z0 = zfr + p * fz, z1 = z0 + fz;
      if (p % 2 === 0) bar(b, [x, ftop(z0), z0], [x, top(z1) + 0.35, z1], 0.3);
      else bar(b, [x, top(z0) + 0.35, z0], [x, ftop(z1), z1], 0.3);
    }
  }
  // the lighter truss along the back half, a V in every bay between the frames
  const zl = 38, ylb = top(zl) + 0.4, ylt = topAt(zl);
  bar(b, [LEG_W, ylb, zl], [LEG_E, ylb, zl], 0.45);
  bar(b, [LEG_W, ylt, zl], [LEG_E, ylt, zl], 0.45);
  bar(b, [LEG_W, ytr, zr], [LEG_E, ytr, zr], 0.45);
  for (let i = 0; i < FRAME_N; i++) {
    const x0 = frameX(i), x1 = frameX(i + 1), xm = (x0 + x1) / 2;
    bar(b, [x0, ylb, zl], [xm, ylt, zl], 0.32);
    bar(b, [xm, ylt, zl], [x1, ylb, zl], 0.32);
    // the net of bracing on the roof: a zigzag in every bay behind the truss, and one diagonal in front of it
    const flip = i % 2 === 0;
    bar(b, [flip ? x0 : x1, top(ZB) + 0.25, ZB], [flip ? x1 : x0, top(zl) + 0.25, zl], 0.3);
    bar(b, [flip ? x1 : x0, top(zl) + 0.25, zl], [flip ? x0 : x1, top(zr) + 0.25, zr], 0.3);
    if (x0 > X_WF) bar(b, [flip ? x0 : x1, top(1) + 0.25, 1], [flip ? x1 : x0, top(ZF - 0.6) + 0.25, ZF - 0.6], 0.3);
  }
}

// --- the ends -----------------------------------------------------------------

/**
 * One end of the stand, closed as a building: an end block clad in white
 * from the open bay where the leg stands back to Walton Breck Road, its
 * cladding following the rake down from the back, a darker band above it, the
 * fascia band round the roof's edge, a brick plinth, and a red base with the
 * turnstiles' doors; the bay itself walled at the back; and at the east, the
 * corner towards the Dalglish Stand closed too.
 */
function endOf(b: B, side: -1 | 1): void {
  const s = side, X = s < 0 ? X_W : X_E, inner = s < 0 ? -48.6 : 53.6, out = s < 0 ? 'W' : 'E', lo = (v: number, w: number): number => Math.min(v, w), hi = (v: number, w: number): number => Math.max(v, w);
  const zero = (): number => 0;
  // the white cladding up to the rake, then up to the fascia band where the rake has met it, then over the overhang
  for (const [z0, z1] of [[Z_BLOCK, 30], [30, Z_MEET]] as const) {
    xWall(b, X, s, z0, z1, zero, cladTop, CLAD_WHITE);
    // the darker band, set back, between the rake and the fascia band; and the sill along the cladding's top
    xWall(b, X - s * 0.35, s, z0, z1, cladTop, band, END_BAND);
    b.quad(P(X - s * 0.35, cladTop(z0), z0), P(X, cladTop(z0), z0), P(X, cladTop(z1), z1), P(X - s * 0.35, cladTop(z1), z1), [0, z1 - z0, -(cladTop(z1) - cladTop(z0))].map((v, _i, a) => v / Math.hypot(...a)) as V3, FASCIA);
  }
  for (const [z0, z1] of [[Z_MEET, 44], [44, Z_BACK]] as const) xWall(b, X, s, z0, z1, zero, band, CLAD_WHITE);
  xWall(b, X, s, Z_BACK, Z_FAS, soffit, band, CLAD_WHITE);
  // its front, facing the bay where the leg stands, and its inside face over the seats
  b.quad(P(inner, 0, Z_BLOCK), P(X, 0, Z_BLOCK), P(X, under(Z_BLOCK), Z_BLOCK), P(inner, under(Z_BLOCK), Z_BLOCK), [0, 0, -1], CLAD_WHITE);
  xWall(b, inner, -s, Z_BLOCK, 42, rake, under, CLAD);
  // the plinth, the red base with its doors, and a downpipe at the back corner
  b.box(m(lo(X, X + s * 0.15)), 0, m(Z_BLOCK - 0.15), m(hi(X, X + s * 0.15)), m(0.9), m(Z_BACK), BRICK_DARK, { faces: `${out}NT` });
  b.box(m(lo(X, X + s * 0.08)), m(0.9), m(Z_BLOCK + 1.2), m(hi(X, X + s * 0.08)), m(3.9), m(Z_BACK - 1.5), RED_FRAME, { faces: `${out}NSTB` });
  for (const z of [30, 37, 44]) b.box(m(lo(X, X + s * 0.11)), m(0.9), m(z - 0.75), m(hi(X, X + s * 0.11)), m(3.0), m(z + 0.75), VOID, { faces: `${out}NS`, win: interior(0.6) });
  bar(b, [X + s * 0.25, band(Z_BACK - 0.8), Z_BACK - 0.8], [X + s * 0.25, 0.9, Z_BACK - 0.8], 0.3, STEEL_DARK);
  // the joints of the cladding's great panels, standing proud between the doors, up to the rake
  for (const z of [27, 33.5, 40.5, 47.5]) {
    const yt = Math.min(cladTop(z - 0.2), band(z - 0.2));
    b.box(m(lo(X, X + s * 0.12)), m(3.9), m(z - 0.2), m(hi(X, X + s * 0.12)), m(yt), m(z + 0.2), FASCIA, { faces: `${out}NS` });
  }
  // the fascia band that runs round the roof's edge from the back: its face, top, bottom, the upstand over the roof, and its front end
  const z0 = s < 0 ? 16.0 : -0.85, xo = X + s * 0.3, xi = X - s * 0.2, top3 = (z: number): number => top(z) + 0.3;
  const zs = breaks(z0, Z_FAS);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i], zb = zs[i + 1];
    xWall(b, xo, s, za, zb, band, top3, CLAD);
    xWall(b, xi, -s, za, zb, top, top3, CLAD);
    zStrip(b, lo(xi, xo), hi(xi, xo), za, zb, top3, FASCIA);
    zStrip(b, lo(X, xo), hi(X, xo), za, zb, band, CLAD, true);
  }
  b.quad(P(xi, band(z0), z0), P(xo, band(z0), z0), P(xo, top3(z0), z0), P(xi, top3(z0), z0), [0, 0, -1], CLAD);
  // the back of the bay where the leg stands, from the ground up to the roof
  const bx = s < 0 ? -48.75 : 54.05;
  for (const nx of [-1, 1]) xWall(b, bx + nx * 0.15, nx, Z_RECESS, Z_BLOCK, zero, under, CLAD);
  if (s < 0) return;
  // the east corner, towards the Dalglish Stand, closed from the pitch's edge to the bay: clad below, a band of glass
  // (lit at night), a pitch-level opening by the corner seats, and the partition at the back of the corner
  const x0 = X - 0.3;
  xWall(b, X, 1, -0.6, Z_RECESS, zero, band, CLAD_WHITE);
  xWall(b, x0, -1, -0.6, Z_RECESS, zero, under, CLAD_WHITE);
  b.quad(P(x0, 0, -0.6), P(X, 0, -0.6), P(X, under(-0.6), -0.6), P(x0, under(-0.6), -0.6), [0, 0, -1], CLAD_WHITE);
  b.box(m(54.2), 0, m(Z_RECESS - 0.15), m(x0), m(under(Z_RECESS) - 0.05), m(Z_RECESS), CLAD, { faces: 'NS' });
  b.box(m(X), m(9.6), m(1.2), m(X + 0.06), m(14.6), m(14.6), GLASS, { faces: 'ENSTB', win: interior(1.3) });
  for (let z = 1.2; z <= 14.7; z += 2.68) b.box(m(X + 0.06), m(9.6), m(z - 0.1), m(X + 0.16), m(14.6), m(z + 0.1), FASCIA, { faces: 'ENS' });
  b.box(m(X), 0, m(1.6), m(X + 0.06), m(4.4), m(6.0), VOID, { faces: 'ENST', win: interior(0.5) });
  b.box(m(X), m(4.4), m(1.3), m(X + 0.14), m(4.8), m(6.3), RED_FRAME, { faces: 'ENSTB' });
  b.box(m(X), 0, m(-0.6), m(X + 0.15), m(0.9), m(1.6), BRICK_DARK, { faces: 'ENST' });
  b.box(m(X), 0, m(6.0), m(X + 0.15), m(0.9), m(Z_RECESS), BRICK_DARK, { faces: 'ENST' });
}

// --- the back on Walton Breck Road -----------------------------------------

/** The banners on the back wall: where each hangs along it, from x0 to x1. */
const BANNERS: { id: string; x0: number; x1: number }[] = [
  { id: 'kop-banner-captain', x0: -55.4, x1: -38.6 },
  { id: 'kop-banner-means-more', x0: -35.6, x1: -21.0 },
  { id: 'kop-banner-ynwa', x0: -2.4, x1: 8.8 },
  { id: 'kop-banner-club', x0: 17.8, x1: 35.8 },
  { id: 'kop-banner-midfield', x0: 38.4, x1: 56.0 },
];
const BANNER_Y0 = 5.0, BANNER_Y1 = 11.9;

/** The piers that stand proud of the back wall between the banners, the two at the corners wrapping round them. */
const PIERS: [number, number][] = [[X_W - 0.3, X_W + 1.4], [-38.1, -36.6], [36.3, 37.9], [56.6, X_E + 0.3]];

function kopBack(k: Build, b: B, f: Frame): void {
  const at = toBoard(f);
  // the lower wall: brick to the soldier course, pale ribbed cladding above it, its top dark under the overhang
  b.box(m(X_W), 0, m(Z_SOFF), m(X_E), m(4.8), m(Z_BACK), BRICK, { faces: 'S' });
  b.box(m(X_W), m(4.8), m(Z_SOFF), m(X_E), m(Y_WALL), m(Z_BACK), CLAD_WHITE, { faces: 'ST', top: 0x3b3d41 });
  // the plinth, left out where the crest tower and the museum's door stand
  b.box(m(X_W - 0.15), 0, m(Z_BACK), m(TOWER.x0), m(0.9), m(Z_BACK + 0.15), BRICK_DARK, { faces: 'SWT' });
  b.box(m(MUSEUM.x1), 0, m(Z_BACK), m(X_E + 0.15), m(0.9), m(Z_BACK + 0.15), BRICK_DARK, { faces: 'SET' });
  // the soldier course over the ground storey
  b.box(m(X_W), m(4.4), m(Z_BACK), m(X_E), m(4.8), m(Z_BACK + 0.12), BRICK_DARK, { faces: 'STB' });
  // the piers
  for (const [x0, x1] of PIERS) {
    const corner = x0 < X_W || x1 > X_E;
    b.box(m(x0), 0, m(corner ? Z_BACK - 0.3 : Z_BACK), m(x1), m(Y_WALL), m(Z_BACK + 0.3), BRICK, { faces: corner ? 'NSEW' : 'SEW' });
    // a lamp on each, lit at night
    const xm = (x0 + x1) / 2;
    b.box(m(xm - 0.3), m(5.6), m(Z_BACK + 0.3), m(xm + 0.3), m(6.1), m(Z_BACK + 0.75), STEEL_DARK, { faces: 'NESWTB' });
    const [gx, gy, gz] = at(m(xm), m(5.5), m(Z_BACK + 0.55));
    k.glows.push({ x: gx, y: gy, z: gz, sx: m(0.5), sy: m(0.25), sz: m(0.4), color: '#ffe6bf' });
  }
  for (const xm of [-46, 27]) {
    const [lx, , lz] = at(m(xm), 0, m(Z_BACK + 4));
    k.lights.push({ x: lx, z: lz, r: 6, color: '#ffe3b8', k: 0.35 });
  }
  // the red fronts of the turnstiles under the banners, each with its doors
  for (const { x0, x1 } of BANNERS) {
    b.box(m(x0), m(0.9), m(Z_BACK), m(x1), m(4.0), m(Z_BACK + 0.1), RED_FRAME, { faces: 'SEWT' });
    const n = Math.max(1, Math.floor((x1 - x0) / 3.2));
    for (let i = 0; i < n; i++) {
      const xc = x0 + ((x1 - x0) * (i + 0.5)) / n;
      b.box(m(xc - 0.6), m(0.9), m(Z_BACK + 0.1), m(xc + 0.6), m(3.1), m(Z_BACK + 0.13), VOID, { faces: 'S', win: interior(0.5) });
    }
    // the banner's dark frame, and the banner on it (SIGNS)
    b.box(m(x0), m(BANNER_Y0), m(Z_BACK), m(x1), m(BANNER_Y1), m(Z_BACK) + 0.1, VOID, { faces: 'SEWTB' });
  }
  BANNERS.forEach(({ id, x0, x1 }) => {
    const [sx, sy, sz] = at(m((x0 + x1) / 2), m((BANNER_Y0 + BANNER_Y1) / 2), m(Z_BACK) + 0.13);
    k.sign(id, sx, sy, sz, 0, 1, m(BANNER_Y1 - BANNER_Y0 - 0.25), m(x1 - x0 - 0.25));
  });
  // the coping along the wall's top, broken by the two towers
  const cope: [number, number, string][] = [[X_W - 0.3, TOWER.x0, 'STBW'], [TOWER.x1, TOWER2.x0, 'STB'], [TOWER2.x1, X_E + 0.3, 'STBE']];
  for (const [x0, x1, faces] of cope) b.box(m(x0), m(Y_WALL), m(Z_BACK - 0.05), m(x1), m(Y_WALL + 0.45), m(Z_BACK + 0.32), FASCIA, { faces });

  // the crest tower, its street face where walton.ts hangs the picture of the Kop, with a plinth below the picture and
  // a band of soldier courses above the crest; it rises into the overhang
  b.box(m(TOWER.x0), 0, m(49), m(TOWER.x1), m(18.9), m(Z_TOWER), BRICK, { faces: 'ESWT' });
  b.box(m(TOWER.x0 - 0.12), 0, m(Z_TOWER - 1), m(TOWER.x1 + 0.12), m(0.85), m(Z_TOWER + 0.12), BRICK_DARK, { faces: 'ESWT' });
  b.box(m(TOWER.x0 - 0.12), m(16.0), m(Z_TOWER - 1), m(TOWER.x1 + 0.12), m(16.5), m(Z_TOWER + 0.12), BRICK_DARK, { faces: 'ESWTB' });
  // the second tower east of the Paisley Gateway, flatter, with its own crest and name (MARKS)
  b.box(m(TOWER2.x0), 0, m(Z_BACK), m(TOWER2.x1), m(17.7), m(TOWER2.z), BRICK, { faces: 'NESWT' });
  b.box(m(TOWER2.x0 - 0.1), 0, m(Z_BACK), m(TOWER2.x1 + 0.1), m(0.85), m(TOWER2.z + 0.08), BRICK_DARK, { faces: 'ESWT' });
  b.box(m(TOWER2.x0 - 0.1), m(15.6), m(Z_BACK), m(TOWER2.x1 + 0.1), m(16.1), m(TOWER2.z + 0.08), BRICK_DARK, { faces: 'ESWTB' });

  // the overhang: dark louvres over the wall's top, the rake's ribbed underside, raking beams under it and the struts that prop it
  b.quad(P(X_W, Y_WALL, 50.5), P(X_E, Y_WALL, 50.5), P(X_E, soffit(50.5), 50.5), P(X_W, soffit(50.5), 50.5), [0, 0, 1], LOUVRE);
  const sl = Math.hypot(Z_FAS - Z_SOFF, band(Z_FAS) - Y_SOFF);
  b.quad(P(X_W, Y_SOFF, Z_SOFF), P(X_E, Y_SOFF, Z_SOFF), P(X_E, band(Z_FAS), Z_FAS), P(X_W, band(Z_FAS), Z_FAS), [0, -(Z_FAS - Z_SOFF) / sl, (band(Z_FAS) - Y_SOFF) / sl], SOFFIT);
  for (let x = -54.6; x < X_E; x += 7.8) {
    bar(b, [x, soffit(Z_SOFF + 0.8) - 0.3, Z_SOFF + 0.8], [x, soffit(Z_FAS - 0.2) - 0.3, Z_FAS - 0.2], 0.5, STEEL_DARK);
    if ((x > TOWER.x0 - 1 && x < TOWER.x1 + 1) || (x > TOWER2.x0 - 1 && x < TOWER2.x1 + 1)) continue;
    bar(b, [x, Y_WALL + 0.45, Z_BACK + 0.15], [x, soffit(54.2) - 0.35, 54.2], 0.55, STEEL_DARK);
  }
  // the fascia box along the roof's back edge, in panels between fins
  b.box(m(X_W - 0.3), m(band(Z_FAS)), m(Z_FAS), m(X_E + 0.3), m(top(Z_FAS) + 0.35), m(Z_FAS1), CLAD, { faces: 'NESWTB' });
  for (let x = -54.6; x < X_E; x += 7.8) b.box(m(x - 0.25), m(band(Z_FAS) - 0.1), m(Z_FAS1), m(x + 0.25), m(top(Z_FAS) + 0.45), m(Z_FAS1 + 0.3), FASCIA, { faces: 'SEWTB' });
}

// --- the stand ----------------------------------------------------------------

/** The Kop: one steep tier under a low roof, its steel over the roof on legs at the corners, closed at both ends and overhanging Walton Breck Road. */
export function kop(k: Build, b: GeoBuilder, f: Frame): void {
  const t0 = b.triangles;
  // the seats stop at the Main Stand's end block at the west and wrap into the south corner at the east
  const { tier: t, a: sa, b: sb } = SEATING.kop[0];
  // L·F·C fills the middle of the lower rows, where the roof does not hide it from above
  tierRows(b, t, sa, sb, lfc(f.mid, 80, 4, 29));
  kopRoof(b);
  kopFascia(k, b, f);
  leg(b, LEG_W);
  leg(b, LEG_E);
  mainTruss(b);
  crossFrames(b);
  endOf(b, -1);
  endOf(b, 1);
  kopBack(k, b, f);
  console.info('Anfield: Kop', b.triangles - t0, 'triangles');
}

// --- the banners --------------------------------------------------------------

const RED = '#c8102e', DEEP = '#6e0a18', SHIRT = '#a41d34', WHITE = '#ffffff', SANS = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

/** The club's red, darkening across, with a thin white rule inside the edge. */
function ground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, RED);
  g.addColorStop(1, DEEP);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(2, h * 0.012);
  ctx.strokeRect(h * 0.045, h * 0.045, w - h * 0.09, h - h * 0.09);
}

/** The crest in colour, `h` high, its top left corner at (x, y). */
function crestAt(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  const w = (h * 244) / 333;
  ctx.save();
  ctx.translate(x, y);
  crest(ctx, w, h, 'colour');
  ctx.restore();
}

/**
 * A player seen from behind, as the banners show them walking out: the back of
 * the head, the shirt with the name across the shoulders and the number under
 * it, shorts, socks and boots. No face. `h` is the whole figure, standing on y.
 */
function fromBehind(ctx: CanvasRenderingContext2D, cx: number, y: number, h: number, name: string, num: number, skin: string, hair: string, armband = false): void {
  const u = h / 7.6;
  const box = (x0: number, y0: number, x1: number, y1: number, c: string): void => { ctx.fillStyle = c; ctx.fillRect(cx + x0 * u, y - y1 * u, (x1 - x0) * u, (y1 - y0) * u); };
  // boots, socks with their white tops, legs, shorts
  box(-0.95, 0, -0.25, 0.25, '#151515'); box(0.25, 0, 0.95, 0.25, '#151515');
  box(-0.9, 0.25, -0.3, 1.7, SHIRT); box(0.3, 0.25, 0.9, 1.7, SHIRT);
  box(-0.9, 1.55, -0.3, 1.7, WHITE); box(0.3, 1.55, 0.9, 1.7, WHITE);
  box(-0.88, 1.7, -0.32, 2.7, skin); box(0.32, 1.7, 0.88, 2.7, skin);
  box(-1.05, 2.6, 1.05, 3.6, SHIRT);
  box(-0.05, 2.6, 0.05, 3.1, DEEP);
  // the shirt, broad at the shoulders, and the arms hanging by it
  ctx.fillStyle = SHIRT;
  ctx.beginPath();
  ctx.moveTo(cx - 1.05 * u, y - 3.5 * u);
  ctx.lineTo(cx + 1.05 * u, y - 3.5 * u);
  ctx.lineTo(cx + 1.35 * u, y - 6.1 * u);
  ctx.quadraticCurveTo(cx, y - 6.45 * u, cx - 1.35 * u, y - 6.1 * u);
  ctx.closePath();
  ctx.fill();
  for (const sd of [-1, 1]) {
    ctx.fillStyle = SHIRT;
    ctx.beginPath();
    ctx.moveTo(cx + sd * 1.3 * u, y - 6.1 * u);
    ctx.lineTo(cx + sd * 1.75 * u, y - 5.0 * u);
    ctx.lineTo(cx + sd * 1.45 * u, y - 4.85 * u);
    ctx.lineTo(cx + sd * 1.15 * u, y - 5.6 * u);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx + sd * 1.75 * u, y - 5.0 * u);
    ctx.lineTo(cx + sd * 1.62 * u, y - 3.4 * u);
    ctx.lineTo(cx + sd * 1.36 * u, y - 3.4 * u);
    ctx.lineTo(cx + sd * 1.45 * u, y - 4.85 * u);
    ctx.fill();
    if (armband && sd < 0) { ctx.fillStyle = '#f2c21b'; ctx.fillRect(cx - 1.76 * u, y - 5.05 * u, 0.36 * u, 0.22 * u); }
  }
  // the neck and the back of the head, all hair
  box(-0.28, 6.1, 0.28, 6.5, skin);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.ellipse(cx, y - 7.0 * u, 0.52 * u, 0.62 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  for (const sd of [-1, 1]) ctx.fillRect(cx + sd * 0.56 * u - 0.07 * u, y - 7.05 * u, 0.14 * u, 0.26 * u);
  // the name across the shoulders and the number under it
  fitText(ctx, name, cx, y - 5.75 * u, 2.0 * u, 0.42 * u, SANS, WHITE);
  fitText(ctx, String(num), cx, y - 4.65 * u, 1.9 * u, 1.45 * u, SANS, WHITE);
}

/** Words in white, bold, as many lines as given, centred in a box. */
function lines(ctx: CanvasRenderingContext2D, ls: string[], cx: number, cy: number, w: number, lh: number): void {
  ls.forEach((l, i) => fitText(ctx, l, cx, cy + (i - (ls.length - 1) / 2) * lh, w, lh * 0.86, SANS, WHITE));
}

const banner = (id: string, size: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): SignDef =>
  ({ id, lines: [''], color: '#000000', aspect: size[0] / size[1], kind: 'board', real: true, size, paint: (ctx, _s, w, h) => paint(ctx, w, h) });

const VAN_DIJK = { skin: '#7a4a2e', hair: '#1b1410' }, SZOBOSZLAI = { skin: '#e2b896', hair: '#3a2a1e' }, WIRTZ = { skin: '#e8c0a0', hair: '#7a5a3a' };

/** Every sign this stand hangs with `k.sign`: each id starts with `kop-`. */
export const SIGNS: SignDef[] = [
  // the captain walking out, from behind, and WE ARE LIVERPOOL
  banner('kop-banner-captain', [400, 166], (c, w, h) => {
    ground(c, w, h);
    fromBehind(c, w * 0.26, h * 0.94, h * 0.84, 'VAN DIJK', 4, VAN_DIJK.skin, VAN_DIJK.hair, true);
    lines(c, ['WE ARE', 'LIVERPOOL'], w * 0.68, h * 0.5, w * 0.5, h * 0.26);
  }),
  // the crest and THIS MEANS MORE
  banner('kop-banner-means-more', [352, 176], (c, w, h) => {
    ground(c, w, h);
    crestAt(c, w * 0.07, h * 0.12, h * 0.76);
    lines(c, ['THIS', 'MEANS', 'MORE'], w * 0.66, h * 0.5, w * 0.56, h * 0.25);
  }),
  // the anthem's title under the crest, by the Paisley Gateway
  banner('kop-banner-ynwa', [272, 166], (c, w, h) => {
    ground(c, w, h);
    crestAt(c, w / 2 - (h * 0.5 * 244) / 333 / 2, h * 0.08, h * 0.5);
    lines(c, ["YOU'LL NEVER", 'WALK ALONE'], w / 2, h * 0.76, w * 0.86, h * 0.15);
  }),
  // the club's name and its year, with the crest
  banner('kop-banner-club', [432, 158], (c, w, h) => {
    ground(c, w, h);
    crestAt(c, w * 0.05, h * 0.12, h * 0.76);
    lines(c, ['LIVERPOOL', 'FOOTBALL CLUB'], w * 0.6, h * 0.4, w * 0.66, h * 0.27);
    fitText(c, 'EST. 1892', w * 0.6, h * 0.8, w * 0.4, h * 0.13, SANS, '#f6d7a0');
  }),
  // two of the midfield walking out together, and the year the club was founded
  banner('kop-banner-midfield', [424, 162], (c, w, h) => {
    ground(c, w, h);
    fromBehind(c, w * 0.2, h * 0.94, h * 0.82, 'SZOBOSZLAI', 8, SZOBOSZLAI.skin, SZOBOSZLAI.hair);
    fromBehind(c, w * 0.42, h * 0.94, h * 0.8, 'WIRTZ', 7, WIRTZ.skin, WIRTZ.hair);
    lines(c, ['EST.', '1892'], w * 0.76, h * 0.5, w * 0.34, h * 0.3);
  }),
];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
export const MARKS: StandMark[] = [
  // on the brick tower on Walton Breck Road: the crest in colour, and The Kop under it (photos 22 and 23)
  { crest: 'colour', at: [MID - 8, 12.8, Z_TOWER], n: [0, 1], h: 5 },
  { words: ['The Kop'], aspect: 3.2, at: [MID - 8, 8.6, Z_TOWER], n: [0, 1], h: 1.9 },
  // the second tower, east of the Paisley Gateway, with a smaller crest and the name again (photo 22)
  { crest: 'colour', at: [(TOWER2.x0 + TOWER2.x1) / 2, 12.6, TOWER2.z], n: [0, 1], h: 3.4 },
  { words: ['The Kop'], aspect: 3.2, at: [(TOWER2.x0 + TOWER2.x1) / 2, 9.7, TOWER2.z], n: [0, 1], h: 1.4 },
  // small, at the middle of the grey fascia over the pitch, the height of the fascia (photos 06, 10 and 11)
  { crest: 'colour', at: [MID, 18.55, -1.5], n: [0, -1], h: 3.4 },
  // the turnstiles' letter over the doors in the red base of the east end (photo 01)
  ...[30, 37, 44].map((z): StandMark => ({ words: ['E'], ink: '#ffffff', edge: null, sans: true, aspect: 0.8, at: [X_E + 0.09, 3.45, z], n: [1, 0], h: 0.75 })),
];
