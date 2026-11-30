// The Sir Kenny Dalglish Stand.
//
// Built in the stand's own frame, in metres: x runs along the stand from its
// south end by the Kop (-54) to its north end by the Anfield Road Stand (+54),
// z runs back from its front wall at the pitch to its back wall on the car park,
// and y is up from the pitch. `m` from plan.ts turns metres into units as each
// thing is drawn. The frame is turned onto its side of the pitch by stands.ts.
// The tiers of seats come from SEATING in standkit.ts, which the crowd, the
// banners and the people round the pitch read too, and must stay as they are.
//
// What it is built from: photographs 01 and 02 (the roof's steel and the back
// from the air), 24 (the south end and its brick tower), 07, 08 and 14 (the
// front, the fascia and the soffit), 45 and 46 (the collector's own).
//
// - The roof: a deck rising gently to the back, translucent sheets over its
//   front third and pale sheets behind, with dark rafters under it. On it lies
//   one long lattice girder of trapezoidal section, its ends raking down to
//   the roof, and from it a lattice frame runs across the roof at every post,
//   forward to the fascia and back to the gutter.
// - The ends: clad walls that follow the rake of both tiers down to the
//   ground, with glazing above the rake up to the roof, a clad pier under the
//   girder's end and a clad stair core near the back.
// - The back, on the car park: a grey ground floor with the turnstiles (G, H,
//   J, K) and doors, a white box with two ribbons of windows, a grey band with
//   a dark ribbon, and the white finned box under the roof's edge, carried on
//   the upper tier's concrete rakers. Brick stair towers stand out from it: one
//   at each end with the stand's name, a narrow one by the Anfield Road Stand,
//   and in the middle a brick block with the entrance, two printed banners and
//   the crest.

import { interior, type GeoBuilder, type V3 } from '../../engine/geo';
import { face3 } from '../../engine/shapes';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { BIRD_H, PATH, RULE, W as BIRD_W } from './liverbird';
import { m } from './plan';
import {
  BRICK, BRICK_DARK, CLAD, CLAD_WHITE, CONCRETE, CONCRETE_DARK, FASCIA, GLASS, LED_RED, RED_FRAME, ROOF_TOP, ROOF_UNDER,
  SEATING, STEEL, STEEL_DARK, VOID, boxes, floods, roof, tierRows, tierSoffit, toBoard,
  FRAMES, type Frame, type StandMark,
} from './standkit';

// ---------------------------------------------------------------------------
// The stand's section, in metres
// ---------------------------------------------------------------------------

/** The roof's deck, from its front edge at the fascia to its back edge over the car park: it rises gently to the back. */
const DECK = { z0: -1, y0: 22, z1: 37.2, y1: 24.4, thick: 0.8 };
/** The top of the roof's deck at `z`. */
const roofY = (z: number): number => DECK.y0 + ((z - DECK.z0) * (DECK.y1 - DECK.y0)) / (DECK.z1 - DECK.z0);
/** Its underside. */
const underY = (z: number): number => roofY(z) - DECK.thick;

/** Where the end walls stand: their outer faces, and their inner faces towards the seats. */
const END = 53, END_IN = 52.7;

/**
 * The rake line of the end walls (z, y): clad below it, glazed above it to the roof.
 * It follows the lower tier up from the front, steps up past the boxes, and follows
 * the upper tier to the back, a little above the rows all the way.
 */
const RAKE: [number, number][] = [[1, 2.6], [17.8, 9.4], [18.4, 13.6], [24, 16.3], [30, 19.2], [34, 21.2], [35.4, 21.2]];
const rakeY = (z: number): number => {
  for (let i = 0; i + 1 < RAKE.length; i++) {
    const [za, ya] = RAKE[i], [zb, yb] = RAKE[i + 1];
    if (z >= za && z <= zb) return ya + ((yb - ya) * (z - za)) / (zb - za || 1);
  }
  return RAKE[RAKE.length - 1][1];
};

/** The roof's girder: the z of its two bottom chords and its two top chords, and its top. */
const GIRDER = { zb: [9.3, 12.7], zt: [10.3, 11.7], top: 28.8, half: 42, bay: 6, foot: 51 };

/** The back on the car park: where each band's face stands, and how high each runs. */
const BACK = { x: 53.2, ground: { y: 4.4, z: 35.6 }, box: { y: 12.6, z: 36.2 }, band: { y: 18, z: 35.4 }, eave: { y: 23.55, z0: 34.6, z: 36.9 } };

/** The turnstiles along the back, by their letters, as photograph 01 shows them, and the doors between. */
const GATES: [string, number][] = [['G', -43], ['H', -29], ['J', 16], ['K', 31]];
const DOORS = [-37, -23, 22.5];

// ---------------------------------------------------------------------------
// The stand
// ---------------------------------------------------------------------------

/** The Sir Kenny Dalglish Stand: two tiers with boxes between, a lattice girder over its roof, clad ends and a clad and brick back. */
export function dalglish(k: Build, b: GeoBuilder, f: Frame): void {
  const t0 = b.triangles;
  const L = f.length, xa = -L / 2, xb = L / 2;
  const at = toBoard(f);
  const P = (x: number, y: number, z: number): V3 => [m(x), m(y), m(z)];
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number, faces = 'NESWT', win?: ReturnType<typeof interior>): void =>
    b.box(m(Math.min(x0, x1)), m(y0), m(Math.min(z0, z1)), m(Math.max(x0, x1)), m(y1), m(Math.max(z0, z1)), c, { faces, win });
  const bar = (p: V3, q: V3, r: number, c: number): void => b.beam(P(...p), P(...q), m(r), m(r), c);

  // --- the seats, as they were ---
  const [lo, up] = SEATING.dalglish;
  const sa = lo.a, sb = lo.b, lower = lo.tier, upper = up.tier;
  tierRows(b, lower, sa, sb);
  boxes(b, sa, sb, 19.6, 8.9, 11.6);
  b.box(m(sa), m(11.6), m(18), m(sb), m(12.2), m(18.5), LED_RED, { faces: 'NTB' });
  tierRows(b, upper, sa, sb);
  tierSoffit(b, upper, sa, sb);

  // --- the roof: its deck, the translucent sheets over the front, the rafters under it, and the floodlights on its fascia ---
  roof(b, -END, END, [[DECK.z0, DECK.y0], [DECK.z1, DECK.y1]], { top: ROOF_TOP, under: ROOF_UNDER, light: 14, fascia: 3, band: 0xe8e8e8, thick: DECK.thick });
  {
    // the translucent sheets over the front third, seen from above, laid a hair over the deck
    const zl = 13, n = Math.round((2 * END) / 3.2), lift = 0.08;
    for (let s = 0; s < n; s++) {
      const x0 = -END + (2 * END * s) / n, x1 = -END + (2 * END * (s + 1)) / n;
      b.quad(P(x0, roofY(DECK.z0) + lift, DECK.z0), P(x1, roofY(DECK.z0) + lift, DECK.z0), P(x1, roofY(zl) + lift, zl), P(x0, roofY(zl) + lift, zl), [0, 0.998, -0.063], s % 2 ? 0xc3ccd1 : 0xcfd7db);
    }
  }
  floods(k, b, xa + 5, xb - 5, -1.1, 22.4, 5.5, toBoard(f));

  // --- the girder along the roof: two lattices leaning in, an inverted V in every bay between the posts, its ends raking down to the roof ---
  const G = GIRDER, posts: number[] = [];
  for (let x = -G.half; x <= G.half + 0.01; x += G.bay) posts.push(x);
  const footY = (side: number): number => roofY(G.zb[side]) + 0.5;
  for (const side of [0, 1]) {
    const zb = G.zb[side], zt = G.zt[side], yb = footY(side);
    bar([-G.foot, yb, zb], [G.foot, yb, zb], 0.4, STEEL);
    bar([-G.half, G.top, zt], [G.half, G.top, zt], 0.45, STEEL);
    for (const s of [-1, 1]) {
      // the raking end, with a post and a diagonal in the triangle under it
      bar([s * G.half, G.top, zt], [s * G.foot, yb, zb], 0.45, STEEL);
      const f6 = G.bay / (G.foot - G.half), ym = G.top + (yb - G.top) * f6, zm = zt + (zb - zt) * f6;
      bar([s * (G.half + G.bay), yb, zb], [s * (G.half + G.bay), ym, zm], 0.2, STEEL);
      bar([s * G.half, yb, zb], [s * (G.half + G.bay), ym, zm], 0.18, STEEL);
    }
    for (const x of posts) bar([x, yb, zb], [x, G.top, zt], 0.22, STEEL);
    for (let i = 0; i + 1 < posts.length; i++) {
      const x = posts[i], xm = x + G.bay / 2;
      bar([x, yb, zb], [xm, G.top, zt], 0.18, STEEL);
      bar([xm, G.top, zt], [x + G.bay, yb, zb], 0.18, STEEL);
    }
  }
  // ties across the girder at every post, top and bottom, and a zigzag in its top
  for (let i = 0; i < posts.length; i++) {
    const x = posts[i];
    bar([x, G.top, G.zt[0]], [x, G.top, G.zt[1]], 0.16, STEEL);
    bar([x, footY(0), G.zb[0]], [x, footY(1), G.zb[1]], 0.16, STEEL);
    if (i + 1 < posts.length) bar([x, G.top, G.zt[i % 2]], [posts[i + 1], G.top, G.zt[1 - (i % 2)]], 0.14, STEEL);
  }

  // --- the frames across the roof: from the girder forward to the fascia and back to the gutter, at every post ---
  const frameXs = [...posts, -(G.half + G.bay), G.half + G.bay];
  const frame = (x: number, za: number, zb: number, ha: number, hb: number, panels: number): void => {
    const low = (z: number): number => roofY(z) + 0.3;
    const hi = (z: number): number => roofY(z) + ha + ((hb - ha) * (z - za)) / (zb - za);
    bar([x, low(za), za], [x, low(zb), zb], 0.16, STEEL);
    bar([x, hi(za), za], [x, hi(zb), zb], 0.18, STEEL);
    for (let i = 0; i < panels; i++) {
      const z0 = za + ((zb - za) * i) / panels, z1 = za + ((zb - za) * (i + 1)) / panels;
      if (i > 0 || ha > 1) bar([x, low(z0), z0], [x, hi(z0), z0], 0.15, STEEL);
      // the diagonals lean towards the girder
      if (hb > ha) bar([x, low(z0), z0], [x, hi(z1), z1], 0.15, STEEL);
      else bar([x, hi(z0), z0], [x, low(z1), z1], 0.15, STEEL);
    }
  };
  for (const x of frameXs) {
    frame(x, -0.7, G.zb[0], 0.4, 2.6, 3);
    frame(x, G.zb[1], 36.9, 2.6, 0.4, 5);
    // the rafter under the deck, dark against the translucent sheets
    bar([x, underY(-0.9) - 0.25, -0.9], [x, underY(34.4) - 0.25, 34.4], 0.2, STEEL_DARK);
  }
  // the gutter along the back edge of the roof
  box(-END - 0.3, DECK.y1 - 1.1, DECK.z1 + 0.02, END + 0.3, DECK.y1 + 0.25, DECK.z1 + 0.35, FASCIA, 'NSEWTB');

  // --- the two ends: clad up to the rake of the tiers, glazed above it to the roof, with a pier at the front, a pier under the girder and a stair core ---
  for (const s of [-1, 1]) {
    const X = s * END, Xi = s * END_IN, n: V3 = [s, 0, 0], nIn: V3 = [-s, 0, 0];
    const core = { z0: 24, z1: 30 };
    for (let i = 0; i + 1 < RAKE.length; i++) {
      const [za, ya] = RAKE[i], [zb, yb] = RAKE[i + 1];
      // the clad wall under the rake, outside and in
      b.quad(P(X, 0, za), P(X, 0, zb), P(X, yb, zb), P(X, ya, za), n, CLAD_WHITE);
      b.quad(P(Xi, 0, za), P(Xi, 0, zb), P(Xi, yb, zb), P(Xi, ya, za), nIn, CLAD);
      // the glazing above it, up to the roof's underside
      if (za >= core.z0 && zb <= core.z1) continue;
      b.quad(P(X, ya, za), P(X, yb, zb), P(X, underY(zb), zb), P(X, underY(za), za), n, GLASS, { win: interior(0.5) });
      b.quad(P(Xi, ya, za), P(Xi, yb, zb), P(Xi, underY(zb), zb), P(Xi, underY(za), za), nIn, GLASS, { win: interior(0.5) });
      // the white edge where the cladding is cut on the diagonal
      bar([s * (END + 0.05), ya, za], [s * (END + 0.05), yb, zb], 0.2, CLAD_WHITE);
    }
    // the glazing's mullions
    for (let z = 3.4; z < 34.5; z += 2.4) {
      if ((z > 9.4 && z < 12.6) || (z > core.z0 - 0.4 && z < core.z1 + 0.4)) continue;
      bar([s * (END + 0.04), rakeY(z), z], [s * (END + 0.04), underY(z), z], 0.15, FASCIA);
    }
    // the pier at the front corner, from the ground to the roof
    box(s * 52.4, 0, 0, s * 53.25, underY(0) - 0.02, 1.0, CLAD, 'NESW');
    // the pier under the girder's end, which carries it
    box(s * 52.4, 0, 9.8, s * 53.25, underY(12.2) - 0.02, 12.2, CLAD, 'NESW');
    // the stair core near the back, standing a little proud and up through the roof
    box(s * 52.5, 0, core.z0, s * 53.6, roofY(core.z1) + 1.4, core.z1, CLAD, 'NESWT', { cell: 2.2, storey: 3.6, lit: 0.3, kind: 6 });
  }

  // --- the back on the car park ---
  const X = BACK.x;
  // the ground floor, with its plinth
  box(-X, 0, 33, X, BACK.ground.y, BACK.ground.z, CLAD, 'SEW');
  box(-X, 0, BACK.ground.z, X, 0.6, BACK.ground.z + 0.12, CONCRETE_DARK, 'SEWT');
  // the white box over it, with two ribbons of windows in frames
  box(-X, BACK.ground.y, 33, X, BACK.box.y, BACK.box.z, CLAD_WHITE, 'SEWTB');
  for (const y of [7.0, 10.4]) {
    box(-X + 0.4, y, BACK.box.z, X - 0.4, y + 1.3, BACK.box.z + 0.06, GLASS, 'SEWTB', interior(2.2));
    for (let x = -X + 0.4; x <= X - 0.3; x += 3.6) box(x - 0.1, y, BACK.box.z + 0.06, x + 0.1, y + 1.3, BACK.box.z + 0.16, FASCIA, 'SEW');
  }
  // the grey band over that, with its dark ribbon
  box(-X, BACK.box.y, 33, X, BACK.band.y, BACK.band.z, CLAD, 'SEW');
  box(-X + 0.4, 15.4, BACK.band.z, X - 0.4, 17.3, BACK.band.z + 0.06, GLASS, 'SEWTB', interior(1.4));
  for (let x = -X + 0.4; x <= X - 0.3; x += 3.6) box(x - 0.1, 15.4, BACK.band.z + 0.06, x + 0.1, 17.3, BACK.band.z + 0.16, FASCIA, 'SEW');
  // the white finned box under the roof's edge, on the concrete rakers of the upper tier
  box(-X, BACK.band.y, BACK.eave.z0, X, BACK.eave.y, BACK.eave.z, CLAD_WHITE, 'NSEWB');
  for (let x = -X + 1.8; x < X; x += 3.6) box(x - 0.15, BACK.band.y, BACK.eave.z, x + 0.15, BACK.eave.y, BACK.eave.z + 0.35, CLAD_WHITE, 'SEWB');
  for (let x = -50.4; x <= 50.5; x += 7.2) bar([x, 14.4, BACK.band.z - 0.2], [x, BACK.band.y + 0.05, BACK.eave.z - 0.3], 0.3, CONCRETE);

  // the turnstiles: red steel fronts with three doors each, and the letter on a red board over them
  for (const [, c] of GATES) {
    box(c - 3, 0, BACK.ground.z, c + 3, 3.4, BACK.ground.z + 0.55, RED_FRAME, 'SEWT');
    for (const dx of [-2.2, -0.6, 1.0]) box(c + dx, 0, BACK.ground.z + 0.55, c + dx + 1.2, 2.5, BACK.ground.z + 0.61, VOID, 'SEWT', interior(2.4));
    box(c - 0.9, 4.75, BACK.box.z, c + 0.9, 6.45, BACK.box.z + 0.12, RED_FRAME, 'SEWTB');
  }
  for (const c of DOORS) box(c - 1.2, 0, BACK.ground.z, c + 1.2, 2.6, BACK.ground.z + 0.06, VOID, 'SEWT', interior(2.2));
  // lamps on the wall over the ground floor, and their light on the car park at night
  for (let x = -45; x <= 45; x += 15) {
    if (x > -21 && x < 12) continue;
    box(x - 0.3, 3.9, BACK.box.z, x + 0.3, 4.3, BACK.box.z + 0.5, STEEL_DARK, 'SEWTB');
    const [gx, gy, gz] = at(m(x), m(3.85), m(BACK.box.z + 0.3));
    k.glows.push({ x: gx, y: gy, z: gz, sx: m(0.9), sy: m(0.25), sz: m(0.9), color: '#ffeacc' });
    const [lx, , lz] = at(m(x), 0, m(40));
    k.lights.push({ x: lx, z: lz, r: 5.5, color: '#ffe2bf', k: 0.32 });
  }

  // --- the brick: stair towers with plinths, pilasters, a dark band and a coping, and round windows ---
  const tower = (x0: number, x1: number, z0: number, z1: number, h: number, o: { plinth?: boolean } = {}): void => {
    box(x0, 0, z0, x1, h, z1, BRICK, 'NESW');
    if (o.plinth !== false) box(x0 - 0.12, 0, z0 - 0.12, x1 + 0.12, 1.1, z1 + 0.12, BRICK_DARK, 'NESWT');
    box(x0 - 0.07, h - 2.6, z0 - 0.07, x1 + 0.07, h - 2.2, z1 + 0.07, BRICK_DARK, 'NESWTB');
    for (const [p0, p1] of [[x0, x0 + 0.9], [x1 - 0.9, x1]]) box(p0, 1.1, z1, p1, h - 2.6, z1 + 0.18, BRICK, 'SEWT');
    box(x0 - 0.15, h, z0 - 0.15, x1 + 0.15, h + 0.4, z1 + 0.15, CONCRETE, 'NESWTB');
  };
  /** A round window: dark glass in a ring of dark brick that stands proud. `face` is the side it is on, `u` how far along that side. */
  const porthole = (face: 'W' | 'E' | 'S', plane: number, u: number, y: number, r: number): void => {
    const n: V3 = face === 'S' ? [0, 0, 1] : [face === 'E' ? 1 : -1, 0, 0];
    const pt = (rad: number, a: number, off: number): V3 =>
      face === 'S' ? P(u + rad * Math.cos(a), y + rad * Math.sin(a), plane + off) : P(plane + n[0] * off, y + rad * Math.sin(a), u + rad * Math.cos(a));
    const c = face === 'S' ? P(u, y, plane + 0.03) : P(plane + n[0] * 0.03, y, u);
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4, a1 = ((i + 1) * Math.PI) / 4;
      face3(b, c, pt(r, a0, 0.03), pt(r, a1, 0.03), n, GLASS, { win: interior(1) });
      b.quad(pt(r, a0, 0.1), pt(r, a1, 0.1), pt(r + 0.35, a1, 0.1), pt(r + 0.35, a0, 0.1), n, BRICK_DARK);
    }
  };

  /**
   * An end tower's return along the outside of the end wall, from `za` to where the tower proper begins: the tower
   * stands back from the seats, and only this thin wing of it runs forward past their ends, as photograph 24 shows.
   */
  const wing = (x0: number, x1: number, za: number, zb: number, h: number): void => {
    const out = x0 < 0 ? 'W' : 'E';
    box(x0, 0, za, x1, h, zb, BRICK, `N${out}`);
    box(x0 - (out === 'W' ? 0.12 : 0), 0, za - 0.12, x1 + (out === 'E' ? 0.12 : 0), 1.1, zb - 0.12, BRICK_DARK, `N${out}T`);
    box(x0 - (out === 'W' ? 0.07 : 0), h - 2.6, za - 0.07, x1 + (out === 'E' ? 0.07 : 0), h - 2.2, zb - 0.07, BRICK_DARK, `N${out}TB`);
    box(x0 - (out === 'W' ? 0.15 : 0), h, za - 0.15, x1 + (out === 'E' ? 0.15 : 0), h + 0.4, zb - 0.15, CONCRETE, `N${out}TB`);
  };

  // the south tower, with the stand's name to the car park and four round windows to the Kop's corner
  tower(-54, -46.5, 33.8, 37.8, 18.5);
  wing(-54, -53.1, 29, 33.8, 18.5);
  for (const y of [3.2, 7, 10.8, 14.6]) porthole('W', -54, 33.4, y, 0.75);
  // the north tower, with the name over three round windows to the car park, and the narrow tower by the Anfield Road Stand
  tower(37, 45, 33.8, 37.8, 18.5);
  for (const y of [3.2, 6.8, 10.4]) porthole('S', 37.8, 41, y, 0.7);
  tower(48.6, 53.6, 33.8, 37.6, 20.5);
  wing(53.1, 53.6, 30, 33.8, 20.5);
  for (const y of [4, 8, 12, 16]) porthole('E', 53.6, 33.8, y, 0.7);

  // the block in the middle: brick towers either side, the entrance under the big banner, and the narrow tower with the tall one
  box(-19.62, 0, 33, 10.72, 1.1, 37.72, BRICK_DARK, 'NESWT');
  tower(-19.5, -13.7, 33, 37.6, 18, { plinth: false });
  tower(-2.2, 4.6, 33, 37.6, 18.6, { plinth: false });
  tower(4.6, 10.6, 33, 37.6, 18, { plinth: false });
  for (const y of [4, 8, 12]) porthole('S', 37.78, -16.6, y, 0.65);
  for (const y of [3.6, 7.2]) porthole('S', 37.78, 7.6, y, 0.65);
  box(-13.7, 1.1, 33, -2.2, 17, 37.2, BRICK, 'ST');
  box(-13.85, 17, 33, -2.05, 17.35, 37.35, CONCRETE, 'STB');
  // the entrance: glass doors in a red frame, under a canopy
  box(-12.3, 1.1, 37.2, -3.6, 3.75, 37.26, RED_FRAME, 'SEWT');
  box(-12, 0, 37.26, -3.9, 3.45, 37.33, GLASS, 'SEWT', interior(1.6));
  box(-12.8, 3.75, 37.2, -3.1, 4.05, 38.2, FASCIA, 'NSEWTB');
  // the banners, each on a dark backing
  box(-13.3, 5.0, 37.2, -2.6, 14.8, 37.3, 0x1b1b1f, 'SEWTB');
  box(-1.3, 3.4, 37.6, 3.7, 16.2, 37.7, 0x1b1b1f, 'SEWTB');
  const sign = (id: string, x: number, y: number, z: number, h: number, w: number): void => {
    const [sx, sy, sz] = at(m(x), m(y), m(z));
    k.sign(id, sx, sy, sz, 1, 0, m(h), m(w));
  };
  sign('dalglish-banner-club', -7.95, 9.9, 37.33, 9.4, 10.4);
  sign('dalglish-banner-seven', 1.2, 9.8, 37.73, 12.4, 4.7);
  // the plant on the block's roof
  for (const [x0, x1] of [[-18.8, -15.2], [5.4, 9.8]]) box(x0, 18.45, 34, x1, 19.7, 36.6, STEEL_DARK, 'NESWT');
  box(-1.2, 19.05, 34.2, 3.4, 20.4, 36.4, CONCRETE, 'NESWT');

  console.info(`Anfield: the Sir Kenny Dalglish Stand is ${b.triangles - t0} triangles.`);
}

// ---------------------------------------------------------------------------
// The banners on the block in the middle of the back
// ---------------------------------------------------------------------------

let birdOutline: Path2D | null = null;

/** The Liver bird, `h` high with its top left corner at (x, y). */
function bird(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string): void {
  const s = h / BIRD_H;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.rect(-1, -1, BIRD_W + 2, BIRD_H + 1);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fill((birdOutline ??= new Path2D(PATH)), RULE);
  ctx.restore();
}

const SANS = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

/** Words set to fit a width, centred on (x, y). */
function words(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, fill: string): void {
  let px = Math.max(4, Math.round(size));
  ctx.font = `bold ${px}px ${SANS}`;
  while (ctx.measureText(text).width > maxW && px > 4) ctx.font = `bold ${--px}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** The big banner over the entrance: the Liver bird over WE ARE LIVERPOOL, and THIS MEANS MORE on a darker band under it. */
function clubBanner(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#8f0c20';
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
  const bh = h * 0.34;
  bird(ctx, w / 2 - (bh * BIRD_W) / BIRD_H / 2, h * 0.07, bh, '#ffffff');
  words(ctx, 'WE ARE', w / 2, h * 0.5, w * 0.5, h * 0.09, '#ffffff');
  words(ctx, 'LIVERPOOL', w / 2, h * 0.64, w * 0.86, h * 0.16, '#ffffff');
  words(ctx, 'THIS MEANS MORE', w / 2, h * 0.885, w * 0.8, h * 0.09, '#ffffff');
}

/** The tall banner on the narrow tower: a player seen from behind, arms up, in the red kit with DALGLISH and 7 on his back. */
function sevenBanner(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a1416');
  g.addColorStop(1, '#6b0f1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, RED = '#d0142c', SKIN = '#e6b893', WHITE = '#ffffff';
  // the arms, raised in a V
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.strokeStyle = SKIN;
    ctx.lineWidth = w * 0.09;
    ctx.beginPath();
    ctx.moveTo(cx + s * w * 0.26, h * 0.3);
    ctx.lineTo(cx + s * w * 0.4, h * 0.09);
    ctx.stroke();
    ctx.strokeStyle = RED;
    ctx.lineWidth = w * 0.12;
    ctx.beginPath();
    ctx.moveTo(cx + s * w * 0.2, h * 0.36);
    ctx.lineTo(cx + s * w * 0.3, h * 0.25);
    ctx.stroke();
  }
  // the shirt
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.27, h * 0.33);
  ctx.lineTo(cx + w * 0.27, h * 0.33);
  ctx.lineTo(cx + w * 0.22, h * 0.63);
  ctx.lineTo(cx - w * 0.22, h * 0.63);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.fillRect(cx - w * 0.07, h * 0.318, w * 0.14, h * 0.014);
  // the head, from behind: the neck and sandy hair
  ctx.fillStyle = SKIN;
  ctx.fillRect(cx - w * 0.055, h * 0.29, w * 0.11, h * 0.035);
  ctx.fillStyle = '#a77d4f';
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.255, w * 0.1, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  // the name and number on his back
  words(ctx, 'DALGLISH', cx, h * 0.375, w * 0.4, h * 0.03, WHITE);
  words(ctx, '7', cx, h * 0.48, w * 0.4, h * 0.13, WHITE);
  // the shorts, with a white stripe down each side, and the legs and red socks
  ctx.fillStyle = RED;
  ctx.fillRect(cx - w * 0.22, h * 0.63, w * 0.44, h * 0.1);
  ctx.fillStyle = WHITE;
  for (const s of [-1, 1]) ctx.fillRect(cx + s * w * 0.2 - w * 0.015, h * 0.63, w * 0.03, h * 0.1);
  for (const s of [-1, 1]) {
    ctx.fillStyle = SKIN;
    ctx.fillRect(cx + s * w * 0.11 - w * 0.06, h * 0.73, w * 0.12, h * 0.07);
    ctx.fillStyle = RED;
    ctx.fillRect(cx + s * w * 0.11 - w * 0.06, h * 0.8, w * 0.12, h * 0.07);
  }
  words(ctx, 'LIVERPOOL FC', cx, h * 0.93, w * 0.9, h * 0.04, WHITE);
}

const banner = (id: string, size: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): SignDef =>
  ({ id, lines: [''], color: '#000000', aspect: size[0] / size[1], kind: 'board', real: true, size, paint: (ctx, _s, w, h) => paint(ctx, w, h) });

/** Every sign this stand hangs with `k.sign`: each id starts with `dalglish-`. */
export const SIGNS: SignDef[] = [
  banner('dalglish-banner-club', [140, 127], clubBanner),
  banner('dalglish-banner-seven', [64, 169], sevenBanner),
];

/** The club's crest and lettering on this stand's walls, which marks.ts draws and hangs. */
export const MARKS: StandMark[] = [
  // the stand's name high on the car-park faces of its two end towers (photographs 24, 01 and 02), and along its fascia over the pitch (07, 14)
  { words: ['Sir Kenny', 'Dalglish', 'Stand'], aspect: 1.15, at: [-50.25, 14.4, 37.8], n: [0, 1], h: 4.4 },
  { words: ['Sir Kenny', 'Dalglish', 'Stand'], aspect: 1.15, at: [41, 14.4, 37.8], n: [0, 1], h: 4.4 },
  { words: ['Sir Kenny Dalglish Stand'], aspect: 16, edge: null, at: [FRAMES.dalglish.mid, 20.4, -1.45], n: [0, -1], h: 1.7 },
  // the crest in colour on the brick of the middle block, beside the banners (photograph 46)
  { crest: 'colour', at: [7.6, 12.4, 37.6], n: [0, 1], h: 4.4 },
  // the turnstiles' letters, white on their red boards
  ...GATES.map(([l, c]): StandMark => ({ words: [l], sans: true, ink: '#ffffff', edge: null, aspect: 0.9, at: [c, 5.6, BACK.box.z + 0.12], n: [0, 1], h: 1.3 })),
];
