// The terraced houses round the ground: the row across Walton Breck Road from
// the Kop, with The Park among them, and Skerries Road's long terrace facing
// the Sir Kenny Dalglish Stand, with Homebaked at its south end; the side
// streets between the rows; and murals of the club's people on gable ends.
//
// The houses are copied from the terrace along Skerries Road in the aerial of
// 31 July 2023 (references/anfield/stadium/01): two storeys of red-brown brick
// under one long roof of dark slate, a chimney stack with two pots on every
// other party wall (the one between two front rooms), a white canted bay on
// the ground floor, white-framed windows upstairs, front doors in strong
// colours, and front yards a metre deep behind low walls with pale copings.
// The houses are handed in pairs, so that two bays and then two doors stand
// side by side along the street. Their backs, which the opening view sees,
// have two-storey outriggers in pairs, back windows, and yard walls with a
// gate to each yard.
//
// In life that terrace turns its back to the Dalglish Stand's car park, and
// Skerries Road runs along its far side. On the tile the road runs between the
// car park and the terrace, and the terrace faces it.
//
// Each row is built in a frame of its own: x runs along it from one end to the
// other, z from the front edge of its lot, at the street, to the back, and y
// is up. Sizes are given in metres and turned into units by `m`.

import { interior, rng, type GeoBuilder, type V3 } from '../../engine/geo';
import { FLAG, flat, rect } from '../../engine/ground';
import { face3 } from '../../engine/shapes';
import { EN, fit, type SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';
import { LOTS, STREETS, m, type Lot } from './plan';

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

/** The houses' brick, red-brown and weathered, a shade apart from house to house; and the odd front that has been painted. */
const BRICKS = [0x8e4733, 0x95503a, 0x874431, 0x9b563f, 0x8a4a38, 0x924b34];
const PAINTED = [0xa8342f, 0xe4dac6, 0x7d2a2a];
const WALL = 0x7c4030, COPING = 0x8f8a82, BAND = 0x9c5a44, DENTIL = 0x5e3226;
const SLATE = 0x474950, SLATE_EDGE = 0x3a3c42, RIDGE_TILE = 0x5c5753, SOFFIT = 0x2f3034, FASCIA_BOARD = 0x34363b;
const WHITE = 0xf1efe9, PLINTH = 0xd9d4c8, STONE = 0xd6cdb8, BAY_TOP = 0x3a3d44, FANLIGHT = 0x5a4630;
const GUTTER = 0x2b2d31, STACK = 0x8a4634, STACK_CAP = 0x6c372a, POT = 0xb4643f, POT_TOP = 0x2f2420;
const DOORS = [0x1f4f9a, 0xb21f2b, 0x1c1c1f, 0x1e5a3a, 0xeeeeea, 0x263157, 0x6b1f2a, 0x55595f];
const GATES = [0x4b3a2b, 0x25282c, 0x2a4a35, 0x2b3a5a, 0x5c4a38];
/** Liverpool's wheelie bins: purple for what is thrown away, blue for recycling, green for the garden. */
const BINS = [0x6c3c7c, 0x2d5aa0, 0x3b5d3a, 0x6c3c7c];
const KERB = 0xb9b4a9, PAVE = 0xc9c2b4, ASPHALT = 0x4a4c52;
/** The Park: red brick, a ground floor of dark green glazed tile, and its back gable painted white. */
const PUB_BRICK = 0x9a4630, PUB_TILE = 0x1b4433, PUB_STONE = 0xd9cfb8, PUB_GLASS = 0x4a3220, PUB_DOOR = 0x3a1f17, PUB_WHITE = 0xe9e6de;
/** Homebaked: brighter red brick, and the shopfront painted maroon, as it was in 2014. */
const HB_BRICK = 0xa24a33, SHOP = 0x6a1d28, SHOP_GLASS = 0x4d3a22;

/** How many windows are lit at night: about a third. */
const LIT = 0.32;

// ---------------------------------------------------------------------------
// Sizes, in metres
// ---------------------------------------------------------------------------

/** A house: its front yard, the depth of its main block, its eaves and its ridge. */
const FY = m(1.0), MD = m(6.6), EAVES = m(6.0), RIDGE = m(8.5);
/** How far the roof reaches past the front and back walls, and past a gable. */
const OVER = m(0.3), VERGE = m(0.15);
/** The bay: its width at the wall and at its face, how far it stands out, its sill and its top. */
const BAY_W = m(2.2), BAY_F = m(1.3), BAY_P = m(0.6), BAY_SILL = m(0.7), BAY_TOP_Y = m(2.95);
const DOOR_W = m(0.92), DOOR_H = m(2.1);
/** The windows upstairs at the front: their sills and their height. */
const UP_Y0 = m(3.75), UP_H = m(1.45);
const FRONT_WALL_H = m(0.8), YARD_WALL_H = m(1.8);
/** An outrigger: how wide its half is, behind each house, and its eaves and ridge. */
const OUT_W = m(2.25), OUT_EAVES = m(4.5), OUT_RIDGE = m(5.55);
/** A gate in a front wall, half its width. */
const GATE = m(0.5);

/** A mural on a gable: as wide as the gable allows, and as high as it can go before the gable narrows. */
const MURAL_W = MD - m(0.3), MURAL_Y0 = m(0.45);
const MURAL_Y1 = RIDGE - (MURAL_W * (RIDGE - EAVES)) / MD - 0.03;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const unit = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
const pick = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length) % list.length];
const lot = (id: string): Lot => LOTS.find((l) => l.id === id)!;

/** A row's own frame on the board: where its corner at x = 0, z = 0 stands, how it is turned, and how long and deep its lot is. */
interface Frame { x: number; z: number; yaw: number; len: number; depth: number }

function frameOf(l: Lot, face: 'n' | 'w'): Frame {
  return face === 'n'
    ? { x: l.x0, z: l.z0, yaw: 0, len: l.x1 - l.x0, depth: l.z1 - l.z0 }
    // its fronts face west: x runs north from the lot's south end, z east from its west edge
    : { x: l.x0, z: l.z1, yaw: -Math.PI / 2, len: l.z1 - l.z0, depth: l.x1 - l.x0 };
}

/** Where a point of a frame stands on the board. */
function onBoard(f: Frame, x: number, z: number): [number, number] {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return [f.x + x * c - z * s, f.z + x * s + z * c];
}

/** Which way a direction of a frame points on the board. */
function turned(f: Frame, x: number, z: number): [number, number] {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return [x * c - z * s, x * s + z * c];
}

/**
 * A window between two points on the ground plan, from y0 to y0 + h, facing
 * `n`: a white frame with glass in it, which the city's own window lights at
 * night. It is drawn in a frame raised to its sill, so that its glass sits in
 * the middle of it, one pane to the window.
 */
function pane(b: GeoBuilder, p: [number, number], q: [number, number], y0: number, h: number, n: V3, seed: number, kind = 1): void {
  const w = Math.hypot(q[0] - p[0], q[1] - p[1]);
  b.moved(0, y0, 0, 0, () => b.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], n, WHITE, { win: { cell: w, storey: h, lit: LIT, kind }, L: w, seed }));
}

/** A flat panel between two points on the plan, from y0 to y1, facing `n`: a door, a gate, a strip of tile. */
function panel(b: GeoBuilder, p: [number, number], q: [number, number], y0: number, y1: number, n: V3, color: number, lit = 0): void {
  b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n, color, lit ? { win: interior(lit) } : {});
}

// ---------------------------------------------------------------------------
// A block under a pitched roof
// ---------------------------------------------------------------------------

interface BlockOpts {
  /** It runs along x from 0 to `len`, its front wall at z = zF facing -z and its back wall at z = zB. */
  len: number;
  zF: number;
  zB: number;
  eaves: number;
  ridge: number;
  /** How far the roof reaches past the front and the back wall, and past the gable at x = 0 and at x = len. */
  over: [number, number];
  verge: [number, number];
  /** The colour of each gable, at x = 0 and at x = len, or null where none is drawn. */
  gables: [number | null, number | null];
  /** The colour of the front and back walls, where the block draws them itself. */
  walls?: [number | null, number | null];
}

/**
 * A block whose ridge runs along x: its walls if asked, its gables, and its
 * roof, a slab of slate with its undersides, its edges and a line of ridge
 * tiles. The underside of the roof meets the tops of the walls, and each gable
 * closes right up under it.
 */
function block(b: GeoBuilder, o: BlockOpts): void {
  const { len: L, zF, zB, eaves: E, ridge: R } = o;
  const zR = (zF + zB) / 2, k = (R - E) / (zR - zF), T = m(0.16);
  const [oF, oB] = o.over, [v0, v1] = o.verge;
  const xa = -v0, xb = L + v1, zf = zF - oF, zb = zB + oB;
  const yF = E - k * oF, yB = E - k * oB;
  const nF = unit([0, 1, -k]), nB = unit([0, 1, k]), dF = neg(nF), dB = neg(nB);
  if (o.walls) {
    const [cf, cb] = o.walls;
    if (cf !== null) b.quad([L, 0, zF], [0, 0, zF], [0, E, zF], [L, E, zF], [0, 0, -1], cf);
    if (cb !== null) b.quad([0, 0, zB], [L, 0, zB], [L, E, zB], [0, E, zB], [0, 0, 1], cb);
  }
  o.gables.forEach((col, end) => {
    if (col === null) return;
    const x = end ? L : 0, nx = end ? 1 : -1;
    b.quad([x, 0, zF], [x, 0, zB], [x, E, zB], [x, E, zF], [nx, 0, 0], col);
    face3(b, [x, E, zF], [x, E, zB], [x, R, zR], [nx, 0, 0], col);
  });
  // the two slopes
  b.quad([xb, yF + T, zf], [xa, yF + T, zf], [xa, R + T, zR], [xb, R + T, zR], nF, SLATE);
  b.quad([xa, yB + T, zb], [xb, yB + T, zb], [xb, R + T, zR], [xa, R + T, zR], nB, SLATE);
  // under the eaves, and the board along each eave
  if (oF > 0) {
    b.quad([xa, yF, zf], [xb, yF, zf], [xb, E, zF], [xa, E, zF], dF, SOFFIT);
    b.quad([xb, yF, zf], [xa, yF, zf], [xa, yF + T, zf], [xb, yF + T, zf], [0, 0, -1], FASCIA_BOARD);
  }
  if (oB > 0) {
    b.quad([xb, yB, zb], [xa, yB, zb], [xa, E, zB], [xb, E, zB], dB, SOFFIT);
    b.quad([xa, yB, zb], [xb, yB, zb], [xb, yB + T, zb], [xa, yB + T, zb], [0, 0, 1], FASCIA_BOARD);
  }
  // past each gable: the underside over it, and the edge of the slates
  for (const [xo, xi, nx] of [[xa, 0, -1], [xb, L, 1]] as const) {
    if (Math.abs(xo - xi) < 1e-4) continue;
    b.quad([xo, E, zF], [xi, E, zF], [xi, R, zR], [xo, R, zR], dF, SOFFIT);
    b.quad([xo, E, zB], [xi, E, zB], [xi, R, zR], [xo, R, zR], dB, SOFFIT);
    b.quad([xo, yF, zf], [xo, R, zR], [xo, R + T, zR], [xo, yF + T, zf], [nx, 0, 0], SLATE_EDGE);
    b.quad([xo, yB, zb], [xo, R, zR], [xo, R + T, zR], [xo, yB + T, zb], [nx, 0, 0], SLATE_EDGE);
  }
  b.beam([xa, R + T, zR], [xb, R + T, zR], m(0.11), m(0.11), RIDGE_TILE);
}

// ---------------------------------------------------------------------------
// The terraces
// ---------------------------------------------------------------------------

/** One end of a row: a gable of plain brick, or one with a mural on it, painted `wall` all over. */
type End = { kind: 'brick' } | { kind: 'mural'; sign: string; wall: number };

interface Row {
  lot: string;
  /** Which way its fronts face on the board. */
  face: 'n' | 'w';
  /** Its ends: at x = 0 (the west end of a row along Walton Breck Road, the south end of one along Skerries Road) and at the far end. */
  ends: [End, End];
  seed: number;
}

const BRICK_END: End = { kind: 'brick' };
const MURAL_RED = 0xb3132a, MURAL_CREAM = 0xe6e0d0, MURAL_DARK = 0x1e1e22;

const ROWS: Row[] = [
  // across Walton Breck Road, west to east
  { lot: 'terrace-sw', face: 'n', ends: [BRICK_END, { kind: 'mural', sign: 'terraces-rush', wall: MURAL_DARK }], seed: 11 },
  { lot: 'terrace-s1', face: 'n', ends: [{ kind: 'mural', sign: 'terraces-fowler-van-dijk', wall: MURAL_RED }, { kind: 'mural', sign: 'terraces-st-john-hunt', wall: MURAL_CREAM }], seed: 23 },
  { lot: 'terrace-s2', face: 'n', ends: [BRICK_END, { kind: 'mural', sign: 'terraces-gerrard', wall: MURAL_RED }], seed: 37 },
  { lot: 'terrace-se', face: 'n', ends: [{ kind: 'mural', sign: 'terraces-klopp', wall: MURAL_CREAM }, BRICK_END], seed: 41 },
  // along Skerries Road, each from its south end; terrace-e1's south gable is left bare for a mural of the main builder's
  // terrace-e1's south gable carries Forever 20, for Diogo Jota, as the murals round the ground do (see NOTES.md, "Care")
  { lot: 'terrace-e1', face: 'w', ends: [{ kind: 'mural', sign: 'terraces-forever-20', wall: MURAL_CREAM }, { kind: 'mural', sign: 'terraces-clemence', wall: MURAL_RED }], seed: 53 },
  { lot: 'terrace-e2', face: 'w', ends: [BRICK_END, { kind: 'mural', sign: 'terraces-salah', wall: MURAL_CREAM }], seed: 67 },
];

interface House { x0: number; x1: number; bayLeft: boolean; brick: number; door: number; seed: number }

/** The houses of a row as long as `len`: as many as fit at about five metres each, handed in pairs. */
function housesOf(len: number, seed: number, rand: () => number): House[] {
  const n = Math.max(1, Math.round(len / m(5))), w = len / n;
  return Array.from({ length: n }, (_, i) => {
    const brick = rand() < 0.07 ? pick(rand, PAINTED) : pick(rand, BRICKS);
    return { x0: i * w, x1: (i + 1) * w, bayLeft: i % 2 === 0, brick, door: pick(rand, DOORS), seed: seed * 3.17 + i * 1.31 };
  });
}

const doorAt = (h: House): number => (h.bayLeft ? h.x1 - 0.24 * (h.x1 - h.x0) : h.x0 + 0.24 * (h.x1 - h.x0));
const bayAt = (h: House): number => (h.bayLeft ? h.x0 + 0.29 * (h.x1 - h.x0) : h.x1 - 0.29 * (h.x1 - h.x0));
/** The middle of the half of a house's back that is yard, beside its outrigger. */
const yardAt = (h: House): number => (h.bayLeft ? (h.x0 + h.x1 - OUT_W) / 2 : (h.x0 + OUT_W + h.x1) / 2);

/** A canted bay on the ground floor, its middle at x on the wall at z: white, with a window in each face and a top of lead. */
function bay(b: GeoBuilder, xc: number, zw: number, seed: number): void {
  const a = BAY_W / 2, f = BAY_F / 2, p = BAY_P;
  const plan = (e: number): [number, number][] => [[xc - a - e, zw], [xc - f - e * 0.6, zw - p - e], [xc + f + e * 0.6, zw - p - e], [xc + a + e, zw]];
  const out = (p0: [number, number], p1: [number, number]): V3 => {
    const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    return [(p1[1] - p0[1]) / l, 0, -(p1[0] - p0[0]) / l];
  };
  const body = plan(0);
  for (let i = 0; i < 3; i++) {
    const p0 = body[i], p1 = body[i + 1], n = out(p0, p1);
    panel(b, p0, p1, 0, BAY_SILL, n, PLINTH);
    // the plainer window, with more of its white frame showing, so that the bay reads as white
    pane(b, p0, p1, BAY_SILL, BAY_TOP_Y - BAY_SILL, n, seed + i * 0.07, 0);
  }
  const top = plan(m(0.07)), y0 = BAY_TOP_Y, y1 = BAY_TOP_Y + m(0.2);
  for (let i = 0; i < 3; i++) panel(b, top[i], top[i + 1], y0, y1, out(top[i], top[i + 1]), BAY_TOP);
  const [A, B, C, D] = top.map(([x, z]): V3 => [x, y1, z]);
  b.quad(A, B, C, D, [0, 1, 0], BAY_TOP);
  const [A0, B0, C0, D0] = top.map(([x, z]): V3 => [x, y0, z]);
  b.quad(A0, B0, C0, D0, [0, -1, 0], BAY_TOP);
}

/** A front door at x in the wall at z: a white frame, the door in its colour, and a fanlight lit from the hall. */
function frontDoor(b: GeoBuilder, xc: number, zw: number, color: number): void {
  const s = m(0.56), d = DOOR_W / 2, top = m(2.8);
  panel(b, [xc + s, zw - 0.06], [xc - s, zw - 0.06], 0, top, [0, 0, -1], WHITE);
  panel(b, [xc + d, zw - 0.1], [xc - d, zw - 0.1], m(0.08), DOOR_H, [0, 0, -1], color);
  panel(b, [xc + d, zw - 0.1], [xc - d, zw - 0.1], DOOR_H + m(0.08), top - m(0.1), [0, 0, -1], FANLIGHT, 1.8);
}

/** A chimney stack on the ridge at x: brick, a cap that oversails it, and two pots. */
function stack(b: GeoBuilder, x: number, z: number): void {
  const a = m(0.33), d = m(0.72), y0 = RIDGE - m(0.9), y1 = RIDGE + m(1.0), y2 = y1 + m(0.14);
  b.box(x - a, y0, z - d, x + a, y1, z + d, STACK, { faces: 'NESW' });
  b.box(x - a - m(0.06), y1, z - d - m(0.06), x + a + m(0.06), y2, z + d + m(0.06), STACK_CAP, { faces: 'NESWTB' });
  for (const dz of [-m(0.34), m(0.34)]) b.box(x - m(0.13), y2, z + dz - m(0.13), x + m(0.13), y2 + m(0.42), z + dz + m(0.13), POT, { top: POT_TOP });
}

/**
 * A pair of outriggers at the back, at the party wall x, from the back wall at
 * z0 to z1: two storeys of brick under a small gabled roof, a window in each
 * half on each floor, and on each side a back door to the yard and a window
 * over it. At the end of a row with an odd house, it is one house's alone.
 */
function outrigger(b: GeoBuilder, x: number, z0: number, z1: number, left: House, right: House | null): void {
  const x0 = x - OUT_W, x1 = right ? x + OUT_W : x, xm = (x0 + x1) / 2, run = (x1 - x0) / 2;
  const E = OUT_EAVES, R = E + ((OUT_RIDGE - OUT_EAVES) * run) / OUT_W, k = (R - E) / run, ov = m(0.12), ye = E - k * ov;
  // the walls: the back of each half, the gable over them, and the two sides
  panel(b, [x0, z1], [x, z1], 0, E, [0, 0, 1], left.brick);
  if (right) panel(b, [x, z1], [x1, z1], 0, E, [0, 0, 1], right.brick);
  face3(b, [x0, E, z1], [x1, E, z1], [xm, R, z1], [0, 0, 1], left.brick);
  panel(b, [x0, z1], [x0, z0], 0, E, [-1, 0, 0], left.brick);
  panel(b, [x1, z0], [x1, z1], 0, E, [1, 0, 0], (right ?? left).brick);
  // the roof, and its undersides where it reaches past the walls
  const nW = unit([-k, 1, 0]), nE = unit([k, 1, 0]);
  b.quad([x0 - ov, ye, z0], [x0 - ov, ye, z1 + ov], [xm, R, z1 + ov], [xm, R, z0], nW, SLATE);
  b.quad([x1 + ov, ye, z1 + ov], [x1 + ov, ye, z0], [xm, R, z0], [xm, R, z1 + ov], nE, SLATE);
  b.quad([x0 - ov, ye, z0], [x0, E, z0], [x0, E, z1 + ov], [x0 - ov, ye, z1 + ov], neg(nW), SOFFIT);
  b.quad([x1, E, z0], [x1 + ov, ye, z0], [x1 + ov, ye, z1 + ov], [x1, E, z1 + ov], neg(nE), SOFFIT);
  b.quad([x0, E, z1], [xm, R, z1], [xm, R, z1 + ov], [x0, E, z1 + ov], neg(nW), SOFFIT);
  b.quad([xm, R, z1], [x1, E, z1], [x1, E, z1 + ov], [xm, R, z1 + ov], neg(nE), SOFFIT);
  // windows in the back of each half, downstairs and up
  const halves: [number, number, House][] = [[x0, x, left]];
  if (right) halves.push([x, x1, right]);
  for (const [a, c, h] of halves) {
    const mid = (a + c) / 2;
    pane(b, [mid - m(0.38), z1 + 0.05], [mid + m(0.38), z1 + 0.05], m(0.9), m(1.15), [0, 0, 1], h.seed + 0.5);
    pane(b, [mid - m(0.35), z1 + 0.05], [mid + m(0.35), z1 + 0.05], m(2.95), m(1.05), [0, 0, 1], h.seed + 0.6);
  }
  // on each side that faces a yard: the back door, and a window over it
  const sides: [number, number, House][] = [[x0, -1, left]];
  if (right) sides.push([x1, 1, right]);
  const d = z1 - z0;
  for (const [sx, nx, h] of sides) {
    const xs = sx + nx * 0.04, za = z0 + Math.min(m(0.2), d * 0.12), zc = za + m(0.85);
    panel(b, [xs, nx < 0 ? zc : za], [xs, nx < 0 ? za : zc], 0, m(2.0), [nx, 0, 0], WHITE);
    const zm = (z0 + z1) / 2, hw = Math.min(m(0.3), d * 0.3);
    pane(b, [xs, nx < 0 ? zm + hw : zm - hw], [xs, nx < 0 ? zm - hw : zm + hw], m(3.0), m(0.95), [nx, 0, 0], h.seed + 0.7);
  }
}

/** A row of terraced houses, in its own frame: L long and D deep. */
function terrace(b: GeoBuilder, L: number, D: number, hs: House[], ends: [End, End], rand: () => number): void {
  const zF = FY, zB = FY + MD, zR = (zF + zB) / 2;
  const k = (RIDGE - EAVES) / (zR - zF), ye = EAVES - k * OVER;
  const gableOf = (e: End, h: House): number => (e.kind === 'mural' ? e.wall : h.brick);
  // the walls, front and back, a house at a time, and the roof over them all
  for (const h of hs) {
    panel(b, [h.x1, zF], [h.x0, zF], 0, EAVES, [0, 0, -1], h.brick);
    panel(b, [h.x0, zB], [h.x1, zB], 0, EAVES, [0, 0, 1], h.brick);
  }
  block(b, { len: L, zF, zB, eaves: EAVES, ridge: RIDGE, over: [OVER, OVER], verge: [VERGE, VERGE], gables: [gableOf(ends[0], hs[0]), gableOf(ends[1], hs[hs.length - 1])] });
  // a band of brick a course proud at the first floor, front and back, and a dark course under the front eaves
  b.box(0, m(3.38), zF - m(0.06), L, m(3.5), zF, BAND, { faces: 'NTBEW' });
  b.box(0, m(3.38), zB, L, m(3.5), zB + m(0.06), BAND, { faces: 'STBEW' });
  panel(b, [L, zF - 0.03], [0, zF - 0.03], EAVES - m(0.32), EAVES - m(0.1), [0, 0, -1], DENTIL);
  // gutters along the eaves, and a downpipe at every other party wall, at the front and at the back
  b.box(-VERGE, ye - m(0.13), zF - OVER - m(0.13), L + VERGE, ye, zF - OVER, GUTTER, { faces: 'NBEW' });
  b.box(-VERGE, ye - m(0.13), zB + OVER, L + VERGE, ye, zB + OVER + m(0.13), GUTTER, { faces: 'SBEW' });
  for (let i = 1; i < hs.length; i++) {
    const x = hs[i].x0;
    if (i % 2) b.box(x - m(0.06), 0, zF - m(0.16), x + m(0.06), ye - m(0.1), zF - m(0.04), GUTTER, { faces: 'NEW' });
    else b.box(x - m(0.06), 0, zB + m(0.04), x + m(0.06), ye - m(0.1), zB + m(0.16), GUTTER, { faces: 'SEW' });
  }
  // the chimney stacks, on the party walls between two front rooms
  for (let i = 2; i < hs.length; i += 2) stack(b, hs[i].x0, zR);

  // --- the fronts ---
  for (const h of hs) {
    const xb = bayAt(h), xd = doorAt(h);
    bay(b, xb, zF, h.seed);
    frontDoor(b, xd, zF, h.door);
    for (const [x, half, s] of [[xb, m(0.525), 0.1], [xd, m(0.425), 0.2]]) {
      pane(b, [x + half, zF - 0.05], [x - half, zF - 0.05], UP_Y0, UP_H, [0, 0, -1], h.seed + s);
      b.box(x - half - m(0.06), UP_Y0 - m(0.09), zF - m(0.11), x + half + m(0.06), UP_Y0, zF, STONE, { faces: 'NTB' });
      panel(b, [x + half + m(0.06), zF - 0.03], [x - half - m(0.06), zF - 0.03], UP_Y0 + UP_H, UP_Y0 + UP_H + m(0.17), [0, 0, -1], STONE);
    }
  }
  // the low wall along the front, with a gate to each path, and the walls between the yards
  let x = 0;
  const run = (x0: number, x1: number): void => {
    if (x1 - x0 > 0.05) b.box(x0, 0, m(0.05), x1, FRONT_WALL_H, m(0.27), WALL, { top: STONE });
  };
  for (const g of hs.map(doorAt).sort((p, q) => p - q)) {
    run(x, g - GATE);
    x = g + GATE;
  }
  run(x, L);
  const divider = (x0: number, x1: number): void => b.box(x0, 0, m(0.27), x1, FRONT_WALL_H, zF, WALL, { top: STONE, faces: 'EWT' });
  for (let i = 1; i < hs.length; i++) divider(hs[i].x0 - m(0.1), hs[i].x0 + m(0.1));
  divider(0, m(0.2));
  divider(L - m(0.2), L);
  // wheelie bins in some of the front yards, between the bay and the path
  for (const h of hs) {
    if (rand() > 0.45) continue;
    const xb = bayAt(h), xd = doorAt(h);
    const lo = h.bayLeft ? xb + BAY_W / 2 : xd + GATE, hi = h.bayLeft ? xd - GATE : xb - BAY_W / 2;
    const col = pick(rand, BINS);
    if (hi - lo < m(0.72)) continue;
    const c = (lo + hi) / 2;
    b.box(c - m(0.29), 0, m(0.32), c + m(0.29), m(1.05), m(0.94), col, { top: col === 0x6c3c7c ? 0x55305f : 0x2a2c30 });
  }

  // --- the backs ---
  const OD = Math.min(m(2.4), D - zB - m(0.75)), zY = D - m(0.25);
  for (let i = 1; i <= hs.length; i += 2) outrigger(b, i < hs.length ? hs[i].x0 : L, zB, zB + OD, hs[i - 1], i < hs.length ? hs[i] : null);
  for (const h of hs) {
    const cx = yardAt(h);
    pane(b, [cx - m(0.55), zB + 0.05], [cx + m(0.55), zB + 0.05], m(0.9), m(1.25), [0, 0, 1], h.seed + 0.3);
    pane(b, [cx - m(0.48), zB + 0.05], [cx + m(0.48), zB + 0.05], m(3.65), m(1.3), [0, 0, 1], h.seed + 0.4);
    b.box(cx - m(0.6), m(3.56), zB, cx + m(0.6), m(3.65), zB + m(0.11), STONE, { faces: 'STB' });
    // the gate in the yard wall
    panel(b, [cx - m(0.45), D + 0.03], [cx + m(0.45), D + 0.03], 0, m(1.65), [0, 0, 1], pick(rand, GATES));
  }
  // the yard walls: along the back, between the yards, and at each end of the row
  b.box(0, 0, zY, L, YARD_WALL_H, D, WALL, { top: COPING });
  const yardWall = (x0: number, x1: number, from: number): void => {
    if (zY - from > 0.05) b.box(x0, 0, from, x1, YARD_WALL_H, zY, WALL, { top: COPING, faces: 'EWT' });
  };
  for (let i = 1; i < hs.length; i++) yardWall(hs[i].x0 - m(0.1), hs[i].x0 + m(0.1), i % 2 ? zB + OD : zB);
  yardWall(0, m(0.2), zB);
  yardWall(L - m(0.2), L, hs.length % 2 ? zB + OD : zB);
}

/** A mural on the gable at one end of a row, hung a hair in front of the wall, and a lamp's light on the pavement before it at night. */
function hangMural(k: Build, f: Frame, end: number, id: string): void {
  const [x, z] = onBoard(f, end ? f.len + 0.04 : -0.04, FY + MD / 2);
  const [nx, nz] = turned(f, end ? 1 : -1, 0);
  k.sign(id, x, (MURAL_Y0 + MURAL_Y1) / 2, z, nx, nz, MURAL_Y1 - MURAL_Y0, MURAL_W + 0.01);
  k.lights.push({ x: x + nx * 1.3, z: z + nz * 1.3, r: 4, color: '#ffe6bf', k: 0.35 });
}

function buildRow(k: Build, r: Row): void {
  const f = frameOf(lot(r.lot), r.face);
  const rand = rng(1892 + r.seed);
  const hs = housesOf(f.len, r.seed, rand);
  k.b.moved(f.x, 0, f.z, f.yaw, () => terrace(k.b, f.len, f.depth, hs, r.ends, rand));
  r.ends.forEach((e, end) => {
    if (e.kind === 'mural') hangMural(k, f, end, e.sign);
  });
}

// ---------------------------------------------------------------------------
// The side streets between the rows across Walton Breck Road
// ---------------------------------------------------------------------------

/** Each gap between the rows is a short street running south to the board's edge: a carriageway, a pavement either side, and kerbs. */
function sideStreets(k: Build): void {
  const south = LOTS.filter((l) => l.z0 > STREETS.walton).sort((p, q) => p.x0 - q.x0);
  const kerbZ = STREETS.walton + STREETS.width / 2, walkZ = kerbZ + STREETS.sidewalk, edge = k.board.z1 - 0.1;
  for (let i = 0; i + 1 < south.length; i++) {
    const xa = south[i].x1, xb = south[i + 1].x0, width = xb - xa;
    if (width < 2) continue;
    const road = Math.min(width - 2 * m(1.6), m(7)), walk = (width - road) / 2, ra = xa + walk, rb = xb - walk;
    flat(k.street, rect(ra, kerbZ, rb, edge), 0.04, ASPHALT, { win: { cell: 0, storey: road, lit: 0, kind: 0 } });
    for (const [p, q] of [[xa, ra], [rb, xb]]) flat(k.street, rect(p, walkZ, q, edge), 0.05, PAVE, { win: { cell: FLAG, storey: walk, lit: 0.5, kind: 1 } });
    k.b.box(ra - m(0.15), 0, walkZ, ra, 0.1, edge, KERB);
    k.b.box(rb, 0, walkZ, rb + m(0.15), 0.1, edge, KERB);
  }
}

// ---------------------------------------------------------------------------
// The Park
// ---------------------------------------------------------------------------

/**
 * The Park, on the corner of the side street, across Walton Breck Road from the
 * middle of the Kop. No picture of its front was found, so this is a plain
 * Victorian corner pub of two tall storeys: two ranges side by side, each with
 * a gable to the road and one to the back, a ground floor of dark green glazed
 * tile with big windows under a fascia that runs round the corner, and THE
 * PARK on the fascia. Its west range's back gable is painted white, with Bill
 * Shankly on it, as the aerial of 2023 (photo 05) shows his mural there.
 */
function thePark(k: Build): void {
  const b = k.b, l = lot('park-pub');
  const X0 = l.x0, X1 = l.x1, Z0 = l.z0, Z1 = l.z1, XM = (X0 + X1) / 2;
  const E = m(6.6), R = l.h - m(0.25), GF = m(3.2), CORNICE = m(4.2);
  // the two ranges: their ridges run back from the road, built in frames turned so that x runs south
  for (const west of [true, false]) {
    const x0 = west ? X0 : XM, x1 = west ? XM : X1;
    b.moved(x1, 0, Z0, Math.PI / 2, () => block(b, {
      len: Z1 - Z0, zF: 0, zB: x1 - x0, eaves: E, ridge: R,
      // the frame's front is the range's east side and its back the west side; the valley between them has no eaves
      over: [0, west ? m(0.3) : 0], verge: [m(0.15), m(0.15)],
      gables: [PUB_BRICK, west ? PUB_WHITE : PUB_BRICK],
      walls: [west ? null : PUB_BRICK, west ? PUB_BRICK : null],
    }));
  }
  // --- the ground floor, along the front and round the corner down the side street ---
  const N: V3 = [0, 0, -1], W: V3 = [-1, 0, 0];
  const front = (a: number, c: number): [[number, number], [number, number]] => [[c, Z0 - 0.04], [a, Z0 - 0.04]];
  const side = (a: number, c: number): [[number, number], [number, number]] => [[X0 - 0.04, a], [X0 - 0.04, c]];
  // the tiled stall risers, and windows over them between the pilasters
  const fWins: [number, number][] = [[X0 + 1.65, 8.0], [8.3, XM - 0.3], [XM + 0.3, 13.7], [14.0, X1 - 1.65]];
  const sWins: [number, number][] = [[Z0 + 1.65, 107.6], [107.9, 109.7], [110.0, Z1 - 0.5]];
  for (const [a, c] of fWins) {
    const [p, q] = front(a, c);
    panel(b, p, q, 0, m(0.75), N, PUB_TILE);
    panel(b, p, q, m(0.75), GF - m(0.08), N, PUB_GLASS, 2.4);
  }
  for (const [a, c] of sWins) {
    const [p, q] = side(a, c);
    panel(b, p, q, 0, m(0.75), W, PUB_TILE);
    panel(b, p, q, m(0.75), GF - m(0.08), W, PUB_GLASS, 2.4);
  }
  // doors: one by the corner on each face, and one at the far end of the front
  for (const [a, c] of [[X0 + 0.45, X0 + 1.35], [X1 - 1.35, X1 - 0.45]]) {
    const [p, q] = front(a, c);
    panel(b, [p[0], p[1] - 0.02], [q[0], q[1] - 0.02], 0, m(3.0), N, PUB_DOOR);
  }
  const [sp, sq] = side(Z0 + 0.45, Z0 + 1.35);
  panel(b, [sp[0] - 0.02, sp[1]], [sq[0] - 0.02, sq[1]], 0, m(3.0), W, PUB_DOOR);
  // pilasters of tile between the openings
  for (const x of [X0 + 0.15, X0 + 1.5, 8.15, XM, 13.85, X1 - 1.5, X1 - 0.15]) b.box(x - 0.15, 0, Z0 - 0.12, x + 0.15, GF, Z0, PUB_TILE, { faces: 'NEW' });
  for (const z of [Z0 + 1.5, 107.75, 109.85, Z1 - 0.35]) b.box(X0 - 0.12, 0, z - 0.15, X0, GF, z + 0.15, PUB_TILE, { faces: 'WNS' });
  // the fascia round the corner, and a stone cornice over it
  b.box(X0 - 0.15, GF, Z0 - 0.15, X1, CORNICE, Z0, PUB_TILE, { faces: 'NBW' });
  b.box(X0 - 0.15, GF, Z0, X0, CORNICE, Z1 - 0.35, PUB_TILE, { faces: 'WBS' });
  b.box(X0 - 0.22, CORNICE, Z0 - 0.22, X1, CORNICE + m(0.2), Z0, PUB_STONE, { faces: 'NTBW' });
  b.box(X0 - 0.22, CORNICE, Z0, X0, CORNICE + m(0.2), Z1 - 0.3, PUB_STONE, { faces: 'WTBS' });
  k.sign('terraces-the-park', (X0 + X1) / 2, (GF + CORNICE) / 2, Z0 - 0.18, 0, -1, CORNICE - GF - m(0.12), 6);
  k.sign('terraces-the-park', X0 - 0.18, (GF + CORNICE) / 2, (Z0 + Z1) / 2, -1, 0, CORNICE - GF - m(0.12), 4.5);
  // --- upstairs: sash windows with stone heads and sills, and a window in each front gable ---
  const sash = (p: [number, number], q: [number, number], n: V3, seed: number): void => {
    pane(b, p, q, m(4.75), m(1.4), n, seed);
    const dx = (q[0] - p[0]) * 0.08, dz = (q[1] - p[1]) * 0.08;
    panel(b, [p[0] - dx + n[0] * 0.02, p[1] - dz + n[2] * 0.02], [q[0] + dx + n[0] * 0.02, q[1] + dz + n[2] * 0.02], m(6.15), m(6.35), n, PUB_STONE);
    panel(b, [p[0] - dx + n[0] * 0.02, p[1] - dz + n[2] * 0.02], [q[0] + dx + n[0] * 0.02, q[1] + dz + n[2] * 0.02], m(4.6), m(4.75), n, PUB_STONE);
  };
  for (const [i, x] of [5.9, 9.1, 12.9, 16.1].entries()) sash([x + 0.39, Z0 - 0.05], [x - 0.39, Z0 - 0.05], N, 71 + i);
  for (const [i, z] of [106.0, 108.25, 110.5].entries()) sash([X0 - 0.05, z - 0.39], [X0 - 0.05, z + 0.39], W, 81 + i);
  for (const [i, x] of [(X0 + XM) / 2, (XM + X1) / 2].entries()) pane(b, [x + 0.28, Z0 - 0.05], [x - 0.28, Z0 - 0.05], E + m(0.55), m(1.05), N, 91 + i);
  // the east range's back: a door and windows to the yard behind
  const S: V3 = [0, 0, 1];
  panel(b, [15.4, Z1 + 0.04], [16.3, Z1 + 0.04], 0, m(3.0), S, PUB_DOOR);
  pane(b, [12.2, Z1 + 0.05], [13.4, Z1 + 0.05], m(1.0), m(1.8), S, 95);
  pane(b, [12.4, Z1 + 0.05], [13.2, Z1 + 0.05], m(4.75), m(1.4), S, 96);
  pane(b, [15.5, Z1 + 0.05], [16.3, Z1 + 0.05], m(4.75), m(1.4), S, 97);
  // Bill Shankly on the west range's back gable, as large as it allows
  const muralW = XM - X0 - 0.8, top = R - (muralW * (R - E)) / (XM - X0) - 0.03;
  k.sign('terraces-shankly', (X0 + XM) / 2, (0.35 + top) / 2, Z1 + 0.04, 0, 1, top - 0.35, muralW + 0.01);
  // lamps over the doors, and light on the pavement at night
  for (const [x, z] of [[X0 + 0.9, Z0 - 0.3], [X1 - 0.9, Z0 - 0.3], [X0 - 0.3, Z0 + 0.9]]) k.glows.push({ x, y: m(3.4), z, sx: 0.2, sy: 0.28, sz: 0.2, color: '#ffd9a0' });
  k.lights.push({ x: (X0 + X1) / 2, z: Z0 - 1.6, r: 7, color: '#ffcf8a', k: 0.55 });
  k.lights.push({ x: X0 - 1.6, z: (Z0 + Z1) / 2, r: 5, color: '#ffcf8a', k: 0.45 });
  k.lights.push({ x: (X0 + XM) / 2, z: Z1 + 0.6, r: 4, color: '#ffe6bf', k: 0.35 });
}

// ---------------------------------------------------------------------------
// Homebaked
// ---------------------------------------------------------------------------

/**
 * Homebaked, the community bakery and café, in the old corner bakery at the
 * south end of the terrace, as photo 43 shows it in 2014: two storeys of red
 * brick with a gable to the street, a finial on it, and a shopfront that
 * stands out in front of it under a cornice, here turned round the corner,
 * with HOMEBAKED on the fascia. The next house of the terrace is part of it.
 */
function homebaked(k: Build): void {
  const b = k.b, l = lot('homebaked');
  // the house next door: one more house of the terrace, at the lot's north end
  const zA = l.z0 + m(5);
  const house: Row = { lot: 'homebaked', face: 'w', ends: [BRICK_END, BRICK_END], seed: 79 };
  const fA = frameOf({ ...l, z1: zA }, 'w'), randA = rng(1892 + house.seed);
  const hsA = housesOf(fA.len, house.seed, randA);
  k.b.moved(fA.x, 0, fA.z, fA.yaw, () => terrace(b, fA.len, fA.depth, hsA, house.ends, randA));
  // the bakery: a wing whose ridge runs back from the street, its gable to the street and its side to the corner
  const xF = l.x0 + FY, zS = l.z1 - m(0.5), E = m(5.8), R = m(8.5);
  b.moved(xF, 0, zA, 0, () => block(b, {
    len: l.x1 - xF, zF: 0, zB: zS - zA, eaves: E, ridge: R,
    over: [0, m(0.3)], verge: [m(0.15), m(0.1)],
    gables: [HB_BRICK, HB_BRICK], walls: [HB_BRICK, HB_BRICK],
  }));
  // the shopfront, standing out from the gable and turned round the corner
  const SH = m(3.4), FAS = m(2.65), x0 = l.x0 + 0.12, zN = zA + 0.25, zC = l.z1 - 0.06, xE = xF + 3.5;
  b.box(x0, 0, zN, xF, SH, zC, SHOP, { faces: 'WNS' });
  b.box(xF, 0, zS, xE, SH, zC, SHOP, { faces: 'SE' });
  b.box(x0 - 0.07, SH, zN - 0.07, xF, SH + m(0.16), zC, PUB_STONE, { faces: 'WNSTB' });
  b.box(xF, SH, zS, xE + 0.07, SH + m(0.16), zC, PUB_STONE, { faces: 'SETB' });
  const W: V3 = [-1, 0, 0], S: V3 = [0, 0, 1];
  const wx = x0 - 0.03, sz = zC + 0.03;
  const zMid = (zN + zC) / 2;
  panel(b, [wx, zN + 0.3], [wx, zMid - 0.55], m(0.65), FAS - m(0.1), W, SHOP_GLASS, 2.6);
  panel(b, [wx, zMid + 0.55], [wx, zC - 0.3], m(0.65), FAS - m(0.1), W, SHOP_GLASS, 2.6);
  panel(b, [wx - 0.02, zMid - 0.42], [wx - 0.02, zMid + 0.42], 0, FAS - m(0.1), W, 0x3b1218);
  panel(b, [xF + 0.3, sz], [xE - 0.3, sz], m(0.65), FAS - m(0.1), S, SHOP_GLASS, 2.6);
  k.sign('terraces-homebaked', x0 - 0.06, (FAS + SH) / 2, zMid, -1, 0, m(0.62), zC - zN - 0.4);
  k.sign('terraces-homebaked', (xF + xE) / 2, (FAS + SH) / 2, zC + 0.06, 0, 1, m(0.62), xE - xF - 0.3);
  // upstairs: two windows in the gable to the street and one in its peak, three along the side, and the back
  const gz = (zA + zS) / 2, mid = (E + m(1.0)) / 2;
  for (const [i, z] of [gz - 1.15, gz + 1.15].entries()) pane(b, [xF - 0.05, z + 0.36], [xF - 0.05, z - 0.36], m(3.9), m(1.35), W, 61 + i);
  pane(b, [xF - 0.05, gz + 0.26], [xF - 0.05, gz - 0.26], E + m(0.35), m(0.95), W, 63);
  for (const [i, x] of [xF + 1.0, xF + 3.1, l.x1 - 1.0].entries()) pane(b, [x - 0.36, zS + 0.05], [x + 0.36, zS + 0.05], m(3.9), m(1.35), S, 64 + i);
  panel(b, [l.x1 - 1.55, zS + 0.04], [l.x1 - 0.75, zS + 0.04], 0, m(2.1), S, 0x2a2c30);
  for (const [i, z] of [gz - 1.0, gz + 1.0].entries()) {
    pane(b, [l.x1 + 0.05, z - 0.36], [l.x1 + 0.05, z + 0.36], m(1.0), m(1.25), [1, 0, 0], 67 + i);
    pane(b, [l.x1 + 0.05, z - 0.33], [l.x1 + 0.05, z + 0.33], m(3.9), m(1.3), [1, 0, 0], 69 + i);
  }
  // a finial on the street gable's peak, kept under the lot's ceiling
  b.cyl(xF - 0.06, gz, R + m(0.16), l.h, 0.05, 0.012, 4, 0x2b2d31, { phase: Math.PI / 4 });
  k.lights.push({ x: l.x0 - 1.2, z: zMid, r: 5, color: '#ffd8a0', k: 0.45 });
  k.lights.push({ x: (xF + xE) / 2, z: l.z1 + 1.2, r: 4.5, color: '#ffd8a0', k: 0.4 });
  void mid;
}

// ---------------------------------------------------------------------------
// The murals
// ---------------------------------------------------------------------------
//
// Each is a sign of its own drawing, a figure in a pose the person is known
// for, on a ground of red, white or (for Ian Rush, as his real mural is) near
// black, with his name and his number in big capitals and nothing else
// written. The figures are this file's own, plain and poster-like, so that
// they read from across the tile.

type Ctx = CanvasRenderingContext2D;
type Bend = [number, number];
type Hand = 'fist' | 'open' | 'point';

const RED = '#c8102e', CREAM = '#f3eee2', NEAR_BLACK = '#1d1d21', INK = '#151417', WHITE_INK = '#f7f4ec';
const SKIN = { fair: '#f0c6a2', light: '#e6b48c', olive: '#c48a60', brown: '#9a6440', dark: '#6a4128' };

/** A figure on a mural: where it stands and how tall, its kit and its looks, and how it holds its arms and legs. */
interface Fig {
  x: number;
  feet: number;
  h: number;
  skin: string;
  hair: string;
  shirt: string;
  shorts: string;
  socks: string;
  /** Long sleeves in this colour, for a goalkeeper or a manager. */
  sleeves?: string;
  /** The collar and the cuffs. */
  trim?: string;
  sockTop?: string;
  /** Trousers in the shorts' colour, down to the shoes. */
  trousers?: boolean;
  /** Each arm (upper arm, forearm) and each leg (thigh, shin), in degrees from hanging straight down, outwards positive; the first is the one on the left of the picture. */
  arms: [Bend, Bend];
  legs: [Bend, Bend];
  hands?: [Hand, Hand];
  gloves?: string;
  beard?: string;
  moustache?: string;
  cap?: string;
  glasses?: boolean;
  curls?: boolean;
  /** A captain's armband on this arm. */
  band?: 0 | 1;
  scarf?: [string, string];
  roar?: boolean;
  /** The line round the figure. */
  line?: string;
}

/** Paints a figure, seen from the front: first its whole outline, a little larger, then its colours over it. */
function figure(ctx: Ctx, f: Fig): void {
  const s = f.h, X = f.x, F = f.feet;
  const hipY = F - 0.48 * s, shY = F - 0.775 * s, headY = F - 0.895 * s, headR = 0.072 * s;
  const shX = 0.1 * s, hipX = 0.052 * s;
  const UA = 0.16 * s, FA = 0.15 * s, TH = 0.23 * s, SH = 0.23 * s;
  const armW = 0.056 * s, legW = 0.07 * s, lw = Math.max(1.4, 0.018 * s);
  const line = f.line ?? INK;
  const limb = (x: number, y: number, side: number, [a, c]: Bend, l1: number, l2: number) => {
    const r1 = (a * Math.PI) / 180, r2 = (c * Math.PI) / 180;
    const x1 = x + side * Math.sin(r1) * l1, y1 = y + Math.cos(r1) * l1;
    return { x, y, x1, y1, x2: x1 + side * Math.sin(r2) * l2, y2: y1 + Math.cos(r2) * l2, side };
  };
  const arms = [limb(X - shX, shY + 0.015 * s, -1, f.arms[0], UA, FA), limb(X + shX, shY + 0.015 * s, 1, f.arms[1], UA, FA)];
  const legs = [limb(X - hipX, hipY, -1, f.legs[0], TH, SH), limb(X + hipX, hipY, 1, f.legs[1], TH, SH)];
  const lerp = (a: number, c: number, t: number): number => a + (c - a) * t;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    const grow = pass ? 0 : lw * 2;
    const col = (c: string): string => (pass ? c : line);
    const seg = (x0: number, y0: number, x1: number, y1: number, w: number, c: string): void => {
      ctx.strokeStyle = col(c);
      ctx.lineWidth = w + grow;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    const dot = (x: number, y: number, r: number, c: string): void => {
      ctx.fillStyle = col(c);
      ctx.beginPath();
      ctx.arc(x, y, r + grow / 2, 0, Math.PI * 2);
      ctx.fill();
    };
    const poly = (pts: [number, number][], c: string): void => {
      ctx.fillStyle = col(c);
      ctx.strokeStyle = col(c);
      ctx.lineWidth = grow || 0.5;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    // the legs: shorts, bare knees, socks and boots, or trousers and shoes
    for (const L of legs) {
      const leg = f.trousers ? f.shorts : f.skin;
      seg(L.x, L.y, L.x1, L.y1, legW, leg);
      seg(L.x1, L.y1, L.x2, L.y2, legW * 0.92, f.trousers ? f.shorts : f.socks);
      if (!f.trousers) {
        seg(L.x, L.y, lerp(L.x, L.x1, 0.55), lerp(L.y, L.y1, 0.55), legW * 1.32, f.shorts);
        if (f.sockTop) seg(lerp(L.x1, L.x2, 0.12), lerp(L.y1, L.y2, 0.12), lerp(L.x1, L.x2, 0.24), lerp(L.y1, L.y2, 0.24), legW * 0.95, f.sockTop);
      }
      seg(L.x2, L.y2, L.x2 + L.side * legW * 0.55, L.y2 + legW * 0.15, legW * 0.85, '#1b1b1e');
    }
    // the body, and the shorts' waist over the hips
    poly([[X - shX * 1.12, shY - 0.012 * s], [X + shX * 1.12, shY - 0.012 * s], [X + hipX * 1.6, hipY + 0.03 * s], [X - hipX * 1.6, hipY + 0.03 * s]], f.shirt);
    if (!f.trousers) poly([[X - hipX * 1.65, hipY - 0.005 * s], [X + hipX * 1.65, hipY - 0.005 * s], [X + hipX * 1.85, hipY + 0.06 * s], [X - hipX * 1.85, hipY + 0.06 * s]], f.shorts);
    else poly([[X - hipX * 1.6, hipY], [X + hipX * 1.6, hipY], [X + hipX * 1.7, hipY + 0.05 * s], [X - hipX * 1.7, hipY + 0.05 * s]], f.shorts);
    // the arms: a short sleeve and bare arms, or long sleeves; and the hands
    arms.forEach((A, i) => {
      if (f.sleeves) {
        seg(A.x, A.y, A.x1, A.y1, armW * 1.1, f.sleeves);
        seg(A.x1, A.y1, A.x2, A.y2, armW, f.sleeves);
      } else {
        seg(A.x, A.y, A.x1, A.y1, armW, f.skin);
        seg(A.x1, A.y1, A.x2, A.y2, armW * 0.9, f.skin);
        seg(A.x, A.y, lerp(A.x, A.x1, 0.5), lerp(A.y, A.y1, 0.5), armW * 1.3, f.shirt);
        if (f.trim) seg(lerp(A.x, A.x1, 0.46), lerp(A.y, A.y1, 0.46), lerp(A.x, A.x1, 0.52), lerp(A.y, A.y1, 0.52), armW * 1.32, f.trim);
      }
      if (f.band === i) seg(lerp(A.x, A.x1, 0.28), lerp(A.y, A.y1, 0.28), lerp(A.x, A.x1, 0.42), lerp(A.y, A.y1, 0.42), armW * 1.35, '#f2d12e');
      const hand = f.hands?.[i] ?? 'open', hc = f.gloves ?? f.skin;
      const ex = A.x2 + (A.x2 - A.x1) * 0.12, ey = A.y2 + (A.y2 - A.y1) * 0.12;
      dot(ex, ey, armW * (hand === 'fist' ? 0.62 : f.gloves ? 0.72 : 0.52), hc);
      if (hand === 'point') seg(ex, ey, ex + (A.x2 - A.x1) * 0.55, ey + (A.y2 - A.y1) * 0.55, armW * 0.32, hc);
    });
    // the neck and the head
    seg(X, shY, X, headY + headR * 0.6, 0.055 * s, f.skin);
    if (f.curls) for (const [dx, dy] of [[-0.75, -0.55], [0, -0.85], [0.75, -0.55], [-0.4, -0.85], [0.4, -0.85]]) dot(X + dx * headR, headY + dy * headR, headR * 0.5, f.hair);
    dot(X, headY, headR, f.skin);
    if (f.scarf) {
      seg(X - shX * 0.9, shY - 0.005 * s, X + shX * 0.9, shY - 0.005 * s, 0.045 * s, f.scarf[0]);
      seg(X - shX * 0.35, shY, X - shX * 0.45, shY + 0.2 * s, 0.04 * s, f.scarf[0]);
      seg(X + shX * 0.35, shY, X + shX * 0.5, shY + 0.18 * s, 0.04 * s, f.scarf[0]);
    }
    if (!pass) continue;
    // the hair over the head, then the face
    ctx.fillStyle = f.hair;
    ctx.beginPath();
    ctx.ellipse(X, headY - headR * 0.32, headR * 1.04, headR * (f.curls ? 0.95 : 0.74), 0, Math.PI, Math.PI * 2);
    ctx.fill();
    if (f.curls) for (const [dx, dy] of [[-0.75, -0.55], [0, -0.85], [0.75, -0.55], [-0.4, -0.85], [0.4, -0.85]]) dot(X + dx * headR, headY + dy * headR, headR * 0.45, f.hair);
    if (f.cap) {
      ctx.fillStyle = f.cap;
      ctx.beginPath();
      ctx.ellipse(X, headY - headR * 0.3, headR * 1.08, headR * 0.86, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(X - headR * 1.25, headY - headR * 0.42, headR * 2.5, headR * 0.26);
    }
    if (f.beard) {
      ctx.fillStyle = f.beard;
      ctx.beginPath();
      ctx.ellipse(X, headY + headR * 0.28, headR * 0.98, headR * 0.72, 0, 0.1, Math.PI - 0.1);
      ctx.fill();
    }
    dot(X - headR * 0.36, headY - headR * 0.02, Math.max(0.8, headR * 0.12), '#1a1412');
    dot(X + headR * 0.36, headY - headR * 0.02, Math.max(0.8, headR * 0.12), '#1a1412');
    if (f.glasses) {
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = Math.max(1, headR * 0.13);
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(X + sx * headR * 0.38, headY - headR * 0.02, headR * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (f.moustache) seg(X - headR * 0.4, headY + headR * 0.38, X + headR * 0.4, headY + headR * 0.38, headR * 0.22, f.moustache);
    if (f.roar) {
      ctx.fillStyle = '#3a1416';
      ctx.beginPath();
      ctx.ellipse(X, headY + headR * 0.5, headR * 0.3, headR * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (!f.beard && !f.moustache) {
      seg(X - headR * 0.25, headY + headR * 0.48, X + headR * 0.25, headY + headR * 0.48, headR * 0.12, '#7a3b30');
    }
    if (f.scarf) for (const t of [0.35, 0.7]) {
      seg(X - shX * lerp(0.35, 0.45, t), shY + 0.2 * s * t, X - shX * lerp(0.35, 0.45, t + 0.08), shY + 0.2 * s * (t + 0.08), 0.04 * s, f.scarf[1]);
      seg(X + shX * lerp(0.35, 0.5, t), shY + 0.18 * s * t, X + shX * lerp(0.35, 0.5, t + 0.08), shY + 0.18 * s * (t + 0.08), 0.04 * s, f.scarf[1]);
    }
  }
}

/** A trophy, its foot at (x, y) and `h` tall: a cup with two handles on a stem and a base. */
function trophy(ctx: Ctx, x: number, y: number, h: number, color: string, line = INK): void {
  const draw = (grow: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.strokeStyle = c;
    ctx.lineWidth = h * 0.09 + grow;
    ctx.beginPath();
    ctx.ellipse(x - h * 0.3, y - h * 0.68, h * 0.13, h * 0.16, 0, 0, Math.PI * 2);
    ctx.moveTo(x + h * 0.43, y - h * 0.68);
    ctx.ellipse(x + h * 0.3, y - h * 0.68, h * 0.13, h * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.3 - grow / 2, y - h - grow / 2);
    ctx.lineTo(x + h * 0.3 + grow / 2, y - h - grow / 2);
    ctx.quadraticCurveTo(x + h * 0.3, y - h * 0.45, x + h * 0.06, y - h * 0.38);
    ctx.lineTo(x + h * 0.06, y - h * 0.18);
    ctx.lineTo(x + h * 0.2 + grow / 2, y + grow / 2);
    ctx.lineTo(x - h * 0.2 - grow / 2, y + grow / 2);
    ctx.lineTo(x - h * 0.06, y - h * 0.18);
    ctx.lineTo(x - h * 0.06, y - h * 0.38);
    ctx.quadraticCurveTo(x - h * 0.3, y - h * 0.45, x - h * 0.3 - grow / 2, y - h - grow / 2);
    ctx.fill();
  };
  draw(Math.max(2, h * 0.08), line);
  draw(0, color);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(x - h * 0.17, y - h * 0.92, h * 0.07, h * 0.4);
}

/** Lettering in heavy capitals, centred at (x, y), as large as `size` and no wider than `maxW`. */
function letters(ctx: Ctx, text: string, x: number, y: number, size: number, maxW: number, color: string, outline?: string): void {
  const s = fit(ctx, text, EN, size, maxW);
  ctx.font = `900 ${s}px ${EN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, s * 0.16);
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** The ground of a mural, with a fine line round its edge where the paint stops. */
function muralGround(ctx: Ctx, w: number, h: number, color: string, edge: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}

/** A modern home kit: red all over. */
const KIT = { shirt: RED, shorts: RED, socks: RED };

/** Ian Rush, as on his real mural (photo 41): a near-black ground, a big shadowed head, and him in red with his arms flung up, RUSH and a red 9. */
function paintRush(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, NEAR_BLACK, '#2c2c31');
  // the portrait behind him, in greys: shoulders, a big head, dark hair, the eyes and the moustache
  const ell = (x: number, y: number, rx: number, ry: number, c: string, a0 = 0, a1 = Math.PI * 2): void => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, a0, a1);
    ctx.fill();
  };
  ctx.fillStyle = '#2c2c31';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, h);
  ctx.quadraticCurveTo(w * 0.6, h * 0.7, w * 0.98, h);
  ctx.fill();
  // the head behind him, a silhouette in greys a little lighter than the wall, its dark hair over it
  ell(w * 0.6, h * 0.56, w * 0.19, h * 0.3, '#3b3b42');
  ell(w * 0.6, h * 0.4, w * 0.205, h * 0.15, '#2a2a30', Math.PI, Math.PI * 2);
  figure(ctx, { ...KIT, trim: WHITE_INK, x: w * 0.24, feet: h * 0.95, h: h * 0.78, skin: SKIN.fair, hair: '#3b2a1f', moustache: '#2a1d16', arms: [[148, 168], [140, 160]], legs: [[22, -8], [-6, 30]], line: '#f2efe6' });
  letters(ctx, 'RUSH', w * 0.84, h * 0.1, h * 0.14, w * 0.3, WHITE_INK);
  letters(ctx, '9', w * 0.88, h * 0.31, h * 0.26, w * 0.2, RED, NEAR_BLACK);
}

/** Ian St John and Roger Hunt in the all-red of 1965, holding up the FA Cup between them. */
function paintStJohnHunt(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, CREAM, '#d9d1bd');
  const kit = { ...KIT, trim: WHITE_INK };
  figure(ctx, { ...kit, x: w * 0.28, feet: h * 0.97, h: h * 0.66, skin: SKIN.fair, hair: '#2a2019', arms: [[25, 12], [150, 172]], legs: [[10, 2], [8, 4]], hands: ['open', 'fist'] });
  figure(ctx, { ...kit, x: w * 0.72, feet: h * 0.97, h: h * 0.66, skin: SKIN.light, hair: '#3a2b20', arms: [[150, 172], [25, 12]], legs: [[8, 4], [10, 2]], hands: ['fist', 'open'] });
  trophy(ctx, w * 0.5, h * 0.4, h * 0.2, '#d8dde2');
  letters(ctx, 'ST JOHN 9', w * 0.25, h * 0.1, h * 0.14, w * 0.46, RED);
  letters(ctx, 'HUNT 8', w * 0.75, h * 0.1, h * 0.14, w * 0.42, RED);
}

/** Steven Gerrard, both fists clenched and roaring, the armband on his left arm: GERRARD and 8 in white on red. */
function paintGerrard(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, RED, '#a50d26');
  figure(ctx, { ...KIT, trim: WHITE_INK, x: w * 0.4, feet: h * 0.97, h: h * 0.76, skin: SKIN.fair, hair: '#5a3d26', arms: [[62, 168], [62, 168]], legs: [[12, 0], [12, 0]], hands: ['fist', 'fist'], band: 1, roar: true, line: WHITE_INK });
  letters(ctx, 'GERRARD', w * 0.5, h * 0.11, h * 0.17, w * 0.9, WHITE_INK);
  letters(ctx, '8', w * 0.82, h * 0.56, h * 0.42, w * 0.3, WHITE_INK);
}

/** Jürgen Klopp in his black training top, cap and glasses, pumping a fist: KLOPP in red. */
function paintKlopp(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, CREAM, '#d9d1bd');
  figure(ctx, { x: w * 0.47, feet: h * 0.97, h: h * 0.7, skin: SKIN.fair, hair: '#cbb48a', shirt: '#1f2125', sleeves: '#1f2125', shorts: '#26282d', socks: '#26282d', trousers: true, arms: [[96, 172], [16, 6]], legs: [[8, 2], [8, 2]], hands: ['fist', 'open'], cap: '#17181b', glasses: true, beard: '#cdb78f', roar: true });
  letters(ctx, 'KLOPP', w * 0.5, h * 0.11, h * 0.2, w * 0.86, RED);
}

/** Robbie Fowler with both fists high and Virgil van Dijk lifting the title trophy: FOWLER 9 and VAN DIJK 4 in white on red. */
function paintFowlerVanDijk(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, RED, '#a50d26');
  figure(ctx, { ...KIT, trim: WHITE_INK, x: w * 0.27, feet: h * 0.97, h: h * 0.56, skin: SKIN.fair, hair: '#2f241c', arms: [[140, 172], [140, 172]], legs: [[12, 0], [12, 0]], hands: ['fist', 'fist'], line: WHITE_INK });
  figure(ctx, { ...KIT, x: w * 0.73, feet: h * 0.97, h: h * 0.6, skin: SKIN.dark, hair: '#18120f', beard: '#18120f', arms: [[160, 200], [160, 200]], legs: [[12, 0], [12, 0]], hands: ['fist', 'fist'], band: 1, line: WHITE_INK });
  trophy(ctx, w * 0.73, h * 0.97 - h * 0.6 * 1.13, h * 0.13, '#e2e6ea', WHITE_INK);
  letters(ctx, 'FOWLER 9', w * 0.25, h * 0.075, h * 0.12, w * 0.46, WHITE_INK);
  letters(ctx, 'VAN DIJK 4', w * 0.75, h * 0.075, h * 0.12, w * 0.46, WHITE_INK);
}

/** Mo Salah, one arm pointing to the sky: SALAH and 11 in red. */
function paintSalah(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, CREAM, '#d9d1bd');
  figure(ctx, { ...KIT, x: w * 0.42, feet: h * 0.97, h: h * 0.63, skin: SKIN.olive, hair: '#16110e', beard: '#16110e', curls: true, arms: [[166, 176], [32, 18]], legs: [[12, 0], [12, 0]], hands: ['point', 'open'] });
  letters(ctx, 'SALAH', w * 0.5, h * 0.1, h * 0.17, w * 0.86, RED);
  letters(ctx, '11', w * 0.8, h * 0.58, h * 0.34, w * 0.34, RED);
}

/** Ray Clemence in his green jersey, arms spread to fill the goal: CLEMENCE and 1 in white on red. */
function paintClemence(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, RED, '#a50d26');
  figure(ctx, { x: w * 0.42, feet: h * 0.97, h: h * 0.72, skin: SKIN.fair, hair: '#4a3324', shirt: '#1f7a3a', sleeves: '#1f7a3a', shorts: '#1a1a1c', socks: '#1a1a1c', gloves: '#efe9dc', arms: [[100, 118], [100, 118]], legs: [[20, 8], [20, 8]], line: WHITE_INK });
  letters(ctx, 'CLEMENCE', w * 0.5, h * 0.1, h * 0.17, w * 0.9, WHITE_INK);
  letters(ctx, '1', w * 0.85, h * 0.62, h * 0.4, w * 0.24, WHITE_INK);
}

/** Bill Shankly with his arms flung wide and a supporter's scarf round his neck, as his statue has him: SHANKLY in red on white. */
function paintShankly(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, '#f6f4ee', '#dcd6c8');
  figure(ctx, { x: w * 0.5, feet: h * 0.97, h: h * 0.74, skin: SKIN.light, hair: '#9a9a9a', shirt: '#2e3036', sleeves: '#2e3036', shorts: '#2e3036', socks: '#2e3036', trousers: true, arms: [[132, 150], [132, 150]], legs: [[7, 2], [7, 2]], scarf: [RED, WHITE_INK] });
  letters(ctx, 'SHANKLY', w * 0.5, h * 0.11, h * 0.18, w * 0.8, RED);
}

/**
 * Forever 20, for Diogo Jota, as the murals painted round Anfield in 2025 honour
 * him: drawn quietly, from behind, in the red of the home kit with JOTA and 20
 * on his back, under FOREVER 20, and ringed with supporters' messages, which
 * are left as marks no one can read. No face, and nothing on the tile plays here.
 */
function paintForever20(ctx: Ctx, w: number, h: number): void {
  muralGround(ctx, w, h, CREAM, '#d9d1bd');
  // the messages, in a ring of small hands round him: short runs of marks in ink, red and blue
  let s = 2020;
  const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cx = w * 0.5, cy = h * 0.56;
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = 0.78 + r() * 0.22;
    const x = cx + Math.cos(a) * w * 0.47 * d, y = cy + Math.sin(a) * h * 0.42 * d;
    if (y < h * 0.2 || y > h * 0.98 || x < 4 || x > w - 4) continue;
    ctx.strokeStyle = [INK, INK, RED, '#2a4d8f'][Math.floor(r() * 4)];
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const len = 6 + r() * 12;
    ctx.moveTo(x - len / 2, y);
    for (let q = 0; q <= len; q += 1.5) ctx.lineTo(x - len / 2 + q, y + Math.sin(q * 1.9 + i) * 0.9);
    ctx.stroke();
  }
  // him, from behind: legs in red socks, red shorts, the shirt with his name and number, dark hair
  const X = cx, F = h * 0.95, S = h * 0.64;
  const box = (x0: number, y0: number, x1: number, y1: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(X + x0 * S, F - y1 * S, (x1 - x0) * S, (y1 - y0) * S);
  };
  const skin = SKIN.olive, kit = RED, dark = '#a30d25';
  box(-0.1, 0, -0.02, 0.27, kit);
  box(0.02, 0, 0.1, 0.27, kit);
  box(-0.1, 0.27, -0.02, 0.36, skin);
  box(0.02, 0.27, 0.1, 0.36, skin);
  box(-0.13, 0.36, 0.13, 0.52, kit);
  box(-0.005, 0.36, 0.005, 0.45, dark);
  box(-0.15, 0.5, 0.15, 0.83, kit);
  // arms by his sides, a little out
  ctx.fillStyle = kit;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(X + side * 0.15 * S, F - 0.82 * S);
    ctx.lineTo(X + side * 0.21 * S, F - 0.66 * S);
    ctx.lineTo(X + side * 0.15 * S, F - 0.64 * S);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(X + side * 0.205 * S, F - 0.665 * S);
    ctx.lineTo(X + side * 0.225 * S, F - 0.5 * S);
    ctx.lineTo(X + side * 0.19 * S, F - 0.5 * S);
    ctx.lineTo(X + side * 0.17 * S, F - 0.645 * S);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = kit;
  }
  box(-0.035, 0.83, 0.035, 0.87, skin);
  ctx.fillStyle = '#2b1d14';
  ctx.beginPath();
  ctx.ellipse(X, F - 0.92 * S, 0.068 * S, 0.072 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  letters(ctx, 'JOTA', X, F - 0.77 * S, 0.07 * S, 0.24 * S, WHITE_INK);
  letters(ctx, '20', X, F - 0.65 * S, 0.15 * S, 0.24 * S, WHITE_INK);
  letters(ctx, 'FOREVER 20', w * 0.5, h * 0.1, h * 0.15, w * 0.86, RED);
}

/** A mural as a sign of this file's own drawing. */
function mural(id: string, size: [number, number], paint: (ctx: Ctx, w: number, h: number) => void): SignDef {
  return { id, lines: [], color: '#000000', aspect: size[0] / size[1], kind: 'board', size, real: true, paint: (ctx, _s, w, h) => paint(ctx, w, h) };
}

/** The gables' murals are all one size, as their gables are; The Park's is wider. */
const GABLE_SIZE: [number, number] = [220, Math.round((220 * (MURAL_Y1 - MURAL_Y0)) / MURAL_W)];

const SIGNS: SignDef[] = [
  mural('terraces-rush', GABLE_SIZE, paintRush),
  mural('terraces-st-john-hunt', GABLE_SIZE, paintStJohnHunt),
  mural('terraces-gerrard', GABLE_SIZE, paintGerrard),
  mural('terraces-klopp', GABLE_SIZE, paintKlopp),
  mural('terraces-fowler-van-dijk', GABLE_SIZE, paintFowlerVanDijk),
  mural('terraces-salah', GABLE_SIZE, paintSalah),
  mural('terraces-clemence', GABLE_SIZE, paintClemence),
  mural('terraces-forever-20', GABLE_SIZE, paintForever20),
  mural('terraces-shankly', [236, 172], paintShankly),
  { id: 'terraces-the-park', lines: ['THE PARK'], color: '#173f2e', ink: '#e6c46a', aspect: 5.6, kind: 'board', size: [252, 45], real: true },
  { id: 'terraces-homebaked', lines: ['HOMEBAKED'], color: '#5e1b25', ink: '#f1e6cf', aspect: 6, kind: 'board', size: [276, 46], real: true },
];

export const TERRACES: ModelFile = {
  name: 'terraces',
  lots: ['park-pub', 'terrace-sw', 'terrace-s1', 'terrace-s2', 'terrace-se', 'terrace-e1', 'terrace-e2', 'homebaked'],
  things: [],
  signs: SIGNS,
  build(k: Build): void {
    const before = k.b.triangles;
    for (const r of ROWS) buildRow(k, r);
    thePark(k);
    homebaked(k);
    sideStreets(k);
    console.info(`Anfield: terraces built ${Math.round(k.b.triangles - before)} triangles.`);
  },
};
