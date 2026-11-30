// The four stands of Anfield, and the parts they share.
//
// Each stand is built in a frame of its own and then turned onto its side of
// the pitch: x runs along its length, from one end to the other; z runs back
// from its front wall at the pitch to its back wall in the street; y is up from
// the pitch. Everything is given in metres, as the research has it, and turned
// into units by `m` from plan.ts as it is drawn.
//
// What the research says of each stand is in anfield-the-stadium.md, section 3,
// and the photographs it names are in references/anfield/stadium/. Heights are
// from "Heights side by side" there; the rows of the tiers are not published,
// and are worked out here from the capacities, at half a metre a seat.

import { interior, type GeoBuilder, type V3 } from '../../engine/geo';
import type { Build } from '../../engine/tile';
import { S, SPOT, STANDS, m, type Stand } from './plan';

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

export const SEAT = 0xc4161c, SEAT_DEEP = 0xa8121a, SEAT_WHITE = 0xf3f2ee, SEAT_SHADOW = 0x2b2a2d;
export const CONCRETE = 0xa9a59e, CONCRETE_DARK = 0x77736d, STEEL = 0xd7dadf, STEEL_DARK = 0x9aa0a8;
export const ROOF_TOP = 0xdcdee1, ROOF_UNDER = 0x6f747b, ROOF_LIGHT = 0xe9eef0, MEMBRANE = 0xf4f5f3;
export const FASCIA = 0xc9ccd0, LED_RED = 0xd71920, BRICK = 0xa5513b, BRICK_DARK = 0x8c4232;
export const CLAD = 0xd8d9d7, CLAD_WHITE = 0xeeefec, GLASS = 0x34424d, RED_FRAME = 0xc8102e, VOID = 0x26272b;

// ---------------------------------------------------------------------------
// The shared parts
// ---------------------------------------------------------------------------

/** One tier of seats: where its first row stands, how many rows it has, how deep each is and how much each rises. */
export interface Tier {
  z0: number;
  y0: number;
  rows: number;
  depth: number;
  rise: number;
  /** How tall the wall in front of its first row stands above the row: a balcony front for a tier that hangs over another. */
  front: number;
  /** Rows (counted from 0) where a mouth opens in the tier, how many rows it spans (three unless `n` says), and how wide each is, at these places along it. */
  mouths?: { row: number; at: number[]; w: number; n?: number }[];
}

/** Seats in a tier, a colour for each stretch of a row: white or dark where something is spelled in seats, red elsewhere. */
export type Spell = (row: number, x: number) => number | null;

/** Where along a stand the gangways run, every `every` metres from its middle, `w` wide. */
const gangwaysFor = (half: number, every: number): number[] => {
  const out: number[] = [];
  for (let x = -Math.floor(half / every) * every; x <= half; x += every) if (Math.abs(x) < half - 2) out.push(x);
  return out;
};

/**
 * The rows of a tier, from `xa` to `xb` along the stand. Each row is the riser in
 * front of it and its tread, and both are drawn only where they show: a
 * stretch of seats, a gangway of grey steps, or a dark mouth. Lettering spelled
 * in seats is drawn as stretches of its own colour.
 */
export function tierRows(b: GeoBuilder, t: Tier, xa: number, xb: number, spell?: Spell, gw = 11): void {
  const half = (xb - xa) / 2, mid = (xa + xb) / 2;
  const ways = gangwaysFor(half, gw).map((x) => x + mid);
  const W = 1.2;
  for (let i = 0; i < t.rows; i++) {
    const z = t.z0 + i * t.depth, y = t.y0 + i * t.rise, yLow = y - t.rise;
    const mouth = t.mouths?.find((mo) => i >= mo.row && i < mo.row + (mo.n ?? 3));
    // the cuts along the row: gangways, mouths, and the edges of whatever is spelled
    const cuts = new Set<number>([xa, xb]);
    for (const g of ways) { cuts.add(g - W / 2); cuts.add(g + W / 2); }
    if (mouth) for (const a of mouth.at) { cuts.add(a - mouth.w / 2); cuts.add(a + mouth.w / 2); }
    if (spell) for (let x = xa; x <= xb; x += 0.5) { const c = spell(i, x), d = spell(i, x + 0.5); if (c !== d) cuts.add(x + 0.5); }
    const xs = [...cuts].filter((x) => x >= xa && x <= xb).sort((p, q) => p - q);
    for (let s = 0; s + 1 < xs.length; s++) {
      const x0 = xs[s], x1 = xs[s + 1], xm = (x0 + x1) / 2;
      if (x1 - x0 < 0.05) continue;
      const isWay = ways.some((g) => Math.abs(xm - g) < W / 2);
      const isMouth = mouth?.at.some((a) => Math.abs(xm - a) < mouth.w / 2) ?? false;
      const seat = spell?.(i, xm) ?? (i % 2 ? SEAT : SEAT_DEEP);
      const riser = isMouth ? VOID : isWay ? CONCRETE_DARK : seat;
      const tread = isMouth ? VOID : isWay ? CONCRETE : seat;
      const X0 = m(x0), X1 = m(x1), Z = m(z), Z1 = m(z + t.depth), Y = m(y), YL = m(yLow);
      if (i > 0 || t.front <= 0) b.quad([X0, YL, Z], [X1, YL, Z], [X1, Y, Z], [X0, Y, Z], [0, 0, -1], riser);
      b.quad([X0, Y, Z], [X1, Y, Z], [X1, Y, Z1], [X0, Y, Z1], [0, 1, 0], tread);
    }
  }
  // the wall in front of the first row: low on the lowest tier, a balcony front on one that hangs over another
  const yTop = t.y0 + 0.1;
  const yBot = t.front > 0 ? t.y0 - t.front : 0;
  b.box(m(xa), m(yBot), m(t.z0 - 0.25), m(xb), m(yTop), m(t.z0), t.front > 0 ? FASCIA : CONCRETE, { faces: 'NESWTB' });
  // the ends of the tier, as plain walls under the rake
  const zEnd = t.z0 + t.rows * t.depth, yEnd = t.y0 + (t.rows - 1) * t.rise;
  for (const x of [xa, xb]) {
    const X = m(x), n: V3 = [x === xa ? -1 : 1, 0, 0];
    b.quad([X, m(yBot), m(t.z0)], [X, m(yBot), m(zEnd)], [X, m(yEnd), m(zEnd)], [X, m(t.y0), m(t.z0)], n, CONCRETE);
  }
}

/** The underside of a tier, where it hangs over the one below: a slope from its front down to the floor it rests on. */
export function tierSoffit(b: GeoBuilder, t: Tier, xa: number, xb: number): void {
  const zEnd = t.z0 + t.rows * t.depth, yEnd = t.y0 + (t.rows - 1) * t.rise;
  b.quad([m(xa), m(t.y0 - t.front), m(t.z0)], [m(xb), m(t.y0 - t.front), m(t.z0)], [m(xb), m(yEnd - 3), m(zEnd)], [m(xa), m(yEnd - 3), m(zEnd)], [0, -0.9, -0.4], CONCRETE_DARK);
}

/**
 * A roof, from its section: points (z, y) from its front edge to its back,
 * along the whole stand from `xa` to `xb`. Its top is `top`, laid in panels
 * `panels` metres wide that run from front to back, every other one a shade
 * darker, as the sheets of a standing-seam roof catch the light; its underside
 * `under`, and the first `light` metres of the underside are translucent panels.
 */
export function roof(b: GeoBuilder, xa: number, xb: number, pts: [number, number][], o: { top: number; under: number; light?: number; thick?: number; fascia?: number; band?: number; panels?: number }): void {
  const th = o.thick ?? 0.8;
  const X0 = m(xa), X1 = m(xb);
  const panels = Math.max(1, Math.round((xb - xa) / (o.panels ?? 3.2)));
  const shade = (c: number, f: number): number => (Math.floor(((c >> 16) & 255) * f) << 16) | (Math.floor(((c >> 8) & 255) * f) << 8) | Math.floor((c & 255) * f);
  const dark = shade(o.top, 0.94);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [za, ya] = pts[i], [zb, yb] = pts[i + 1];
    const dz = zb - za, dy = yb - ya, l = Math.hypot(dz, dy) || 1;
    const up: V3 = [0, dz / l, -dy / l], down: V3 = [0, -dz / l, dy / l];
    for (let s = 0; s < panels; s++) {
      const x0 = m(xa + ((xb - xa) * s) / panels), x1 = m(xa + ((xb - xa) * (s + 1)) / panels);
      b.quad([x0, m(ya), m(za)], [x1, m(ya), m(za)], [x1, m(yb), m(zb)], [x0, m(yb), m(zb)], up, s % 2 ? dark : o.top);
    }
    // the underside, with its translucent panels near the front
    const light = o.light ?? 0;
    if (i === 0 && light > 0 && light < dz) {
      const zl = za + light, yl = ya + (dy * light) / dz;
      b.quad([X0, m(ya - th), m(za)], [X1, m(ya - th), m(za)], [X1, m(yl - th), m(zl)], [X0, m(yl - th), m(zl)], down, ROOF_LIGHT);
      b.quad([X0, m(yl - th), m(zl)], [X1, m(yl - th), m(zl)], [X1, m(yb - th), m(zb)], [X0, m(yb - th), m(zb)], down, o.under);
    } else {
      b.quad([X0, m(ya - th), m(za)], [X1, m(ya - th), m(za)], [X1, m(yb - th), m(zb)], [X0, m(yb - th), m(zb)], down, o.under);
    }
    // the ends of the roof
    for (const [X, nx] of [[X0, -1], [X1, 1]] as const) b.quad([X, m(ya - th), m(za)], [X, m(yb - th), m(zb)], [X, m(yb), m(zb)], [X, m(ya), m(za)], [nx, 0, 0], o.top);
  }
  // the fascia along the front edge, with a red band across it, and the back edge
  const [zf, yf] = pts[0], [zl, yl] = pts[pts.length - 1];
  const fd = o.fascia ?? 2;
  b.box(X0, m(yf - fd), m(zf - 0.3), X1, m(yf + 0.05), m(zf), FASCIA, { faces: 'NESWTB' });
  if (o.band) b.box(X0, m(yf - fd * 0.75), m(zf - 0.36), X1, m(yf - fd * 0.35), m(zf - 0.3), o.band, { faces: 'N' });
  b.quad([X0, m(yl - th), m(zl)], [X1, m(yl - th), m(zl)], [X1, m(yl), m(zl)], [X0, m(yl), m(zl)], [0, 0, 1], o.top);
}

/**
 * A lattice truss along a stand, from `xa` to `xb`: two flat lattices `depth`
 * apart, centred on `z`, from `y0` to `y1`, with posts every `bay` metres,
 * diagonals between them, and ties across. Bars are `r` thick.
 */
export function truss(b: GeoBuilder, xa: number, xb: number, z: number, y0: number, y1: number, o: { depth: number; bay: number; r?: number; color?: number }): void {
  const r = m(o.r ?? 0.45), col = o.color ?? STEEL;
  const n = Math.max(2, Math.round((xb - xa) / o.bay)), step = (xb - xa) / n;
  for (const dz of o.depth > 0 ? [-o.depth / 2, o.depth / 2] : [0]) {
    const Z = m(z + dz);
    b.beam([m(xa), m(y0), Z], [m(xb), m(y0), Z], r, r, col);
    b.beam([m(xa), m(y1), Z], [m(xb), m(y1), Z], r * 1.2, r * 1.2, col);
    for (let i = 0; i <= n; i++) {
      const x = xa + i * step;
      b.beam([m(x), m(y0), Z], [m(x), m(y1), Z], r * 0.8, r * 0.8, col);
      if (i < n) {
        const xn = x + step;
        if (i % 2 === 0) b.beam([m(x), m(y0), Z], [m(xn), m(y1), Z], r * 0.7, r * 0.7, col);
        else b.beam([m(x), m(y1), Z], [m(xn), m(y0), Z], r * 0.7, r * 0.7, col);
      }
    }
  }
  if (o.depth > 0) {
    for (let i = 0; i <= n; i += 2) {
      const x = m(xa + i * step);
      b.beam([x, m(y1), m(z - o.depth / 2)], [x, m(y1), m(z + o.depth / 2)], r * 0.7, r * 0.7, col);
      b.beam([x, m(y0), m(z - o.depth / 2)], [x, m(y0), m(z + o.depth / 2)], r * 0.7, r * 0.7, col);
    }
  }
}

/**
 * A lattice of triangular section, as along the front of the Kop's roof: two
 * chords at the bottom, front and back, and one on top, with diagonals.
 */
export function triTruss(b: GeoBuilder, xa: number, xb: number, zf: number, zb: number, y0: number, y1: number, bay: number): void {
  const r = m(0.4), zt = (zf + zb) / 2, n = Math.max(2, Math.round((xb - xa) / bay)), step = (xb - xa) / n;
  const chords: [number, number][] = [[zf, y0], [zb, y0], [zt, y1]];
  for (const [z, y] of chords) b.beam([m(xa), m(y), m(z)], [m(xb), m(y), m(z)], r * 1.2, r * 1.2, STEEL);
  for (let i = 0; i < n; i++) {
    const x = xa + i * step, xn = x + step;
    b.beam([m(x), m(y0), m(zf)], [m(xn), m(y1), m(zt)], r * 0.7, r * 0.7, STEEL);
    b.beam([m(x), m(y0), m(zb)], [m(xn), m(y1), m(zt)], r * 0.7, r * 0.7, STEEL);
    b.beam([m(x), m(y0), m(zf)], [m(x), m(y0), m(zb)], r * 0.6, r * 0.6, STEEL);
  }
}

/** A row of floodlights along a roof's front edge, at height `y` and `z`: lamp heads every `every` metres, lit at night. */
export function floods(k: Build, b: GeoBuilder, xa: number, xb: number, z: number, y: number, every: number, local: (x: number, y: number, z: number) => V3): void {
  for (let x = xa + every / 2; x < xb; x += every) {
    b.box(m(x - 0.6), m(y - 0.7), m(z - 0.5), m(x + 0.6), m(y), m(z + 0.3), STEEL_DARK, { faces: 'NESWTB' });
    b.box(m(x - 0.5), m(y - 0.6), m(z - 0.56), m(x + 0.5), m(y - 0.1), m(z - 0.5), 0xfdf6d8, { faces: 'N', win: interior(3) });
    const [wx, wy, wz] = local(m(x), m(y - 0.35), m(z - 0.6));
    k.glows.push({ x: wx, y: wy, z: wz, sx: m(1.1), sy: m(0.6), sz: m(1.1), color: '#fff8e6' });
  }
}

/** A band of hospitality boxes: dark glass behind thin frames, lit from within at night. */
export function boxes(b: GeoBuilder, xa: number, xb: number, z: number, y0: number, y1: number): void {
  b.box(m(xa), m(y0), m(z - 0.2), m(xb), m(y1), m(z), GLASS, { faces: 'N', win: interior(1.4) });
  for (let x = xa; x <= xb; x += 4) b.box(m(x - 0.12), m(y0), m(z - 0.32), m(x + 0.12), m(y1), m(z - 0.2), FASCIA, { faces: 'NEW' });
  b.box(m(xa), m(y1), m(z - 0.5), m(xb), m(y1 + 0.5), m(z), FASCIA, { faces: 'NTB' });
}

// ---------------------------------------------------------------------------
// The stands
// ---------------------------------------------------------------------------

/** Where each stand's frame stands on the board, and how it is turned: its back faces away from the pitch. */
export interface Frame { stand: Stand; x: number; z: number; yaw: number; length: number; mid: number }

/** Each stand's frame: its origin at the middle of its front wall, `length` its outline's length, `mid` where the pitch's middle is along it (in metres). */
function frames(): Record<string, Frame> {
  const by = (id: string): Stand => STANDS.find((s) => s.id === id)!;
  const kop = by('kop'), main = by('main'), dal = by('dalglish'), ar = by('anfield-road');
  return {
    kop: { stand: kop, x: (kop.x0 + kop.x1) / 2, z: kop.z0, yaw: 0, length: (kop.x1 - kop.x0) / S, mid: (SPOT.x - (kop.x0 + kop.x1) / 2) / S },
    'anfield-road': { stand: ar, x: (ar.x0 + ar.x1) / 2, z: ar.z1, yaw: Math.PI, length: (ar.x1 - ar.x0) / S, mid: -(SPOT.x - (ar.x0 + ar.x1) / 2) / S },
    main: { stand: main, x: main.x1, z: (main.z0 + main.z1) / 2, yaw: Math.PI / 2, length: (main.z1 - main.z0) / S, mid: (SPOT.z - (main.z0 + main.z1) / 2) / S },
    dalglish: { stand: dal, x: dal.x0, z: (dal.z0 + dal.z1) / 2, yaw: -Math.PI / 2, length: (dal.z1 - dal.z0) / S, mid: -(SPOT.z - (dal.z0 + dal.z1) / 2) / S },
  };
}

/** Each stand's frame, worked out once from the plan. */
export const FRAMES = frames();

/** One tier of a stand, and where along the stand its seats run, in metres from the stand's middle. */
export interface Seating { tier: Tier; a: number; b: number }

const halfOf = (id: string): number => FRAMES[id].length / 2;
const midOf = (id: string): number => FRAMES[id].mid;

/**
 * The tiers of every stand. The rows are not published: they are worked out
 * from the capacities, at half a metre a seat. The drawing below and the crowd
 * both read this table.
 */
export const SEATING: Record<string, Seating[]> = {
  // one steep tier; its seats stop at the Main Stand's glazed end wall at the west and wrap into the south corner at the east
  kop: [{
    tier: { z0: 2, y0: 1.3, rows: 50, depth: 0.8, rise: 0.38, front: 0, mouths: [{ row: 13, at: [-30, -8, 14, 36].map((x) => x + midOf('kop')), w: 3 }, { row: 30, at: [-41, -19, 3, 25].map((x) => x + midOf('kop')), w: 3 }] },
    a: -halfOf('kop') + 10, b: halfOf('kop') - 5,
  }],
  // the lower tier, with the tunnel coming out of it beside the halfway line, the hospitality tier and the new upper tier;
  // the seats stop where the Anfield Road Stand's corner block begins at the north end, and short of the glazed end wall at the west corner
  main: [
    { tier: { z0: 1.5, y0: 1.1, rows: 32, depth: 0.8, rise: 0.3, front: 0, mouths: [{ row: 0, at: [midOf('main') + 2.5], w: 6.4, n: 9 }] }, a: -halfOf('main') + 15, b: halfOf('main') - 13 },
    { tier: { z0: 25, y0: 15, rows: 10, depth: 0.85, rise: 0.42, front: 3.2 }, a: -halfOf('main') + 17, b: halfOf('main') - 15 },
    { tier: { z0: 32.5, y0: 21.5, rows: 30, depth: 0.8, rise: 0.45, front: 2.6 }, a: -halfOf('main') + 17, b: halfOf('main') - 15 },
  ],
  dalglish: [
    { tier: { z0: 1.2, y0: 1.0, rows: 24, depth: 0.8, rise: 0.32, front: 0 }, a: -halfOf('dalglish') + 3, b: halfOf('dalglish') - 3 },
    { tier: { z0: 18.5, y0: 12.8, rows: 19, depth: 0.8, rise: 0.42, front: 2.4 }, a: -halfOf('dalglish') + 3, b: halfOf('dalglish') - 3 },
  ],
  // the east end stops at the corner tower; the west end runs on as the corner block across the north corner
  'anfield-road': [
    { tier: { z0: 1.5, y0: 1.1, rows: 26, depth: 0.8, rise: 0.32, front: 0 }, a: -halfOf('anfield-road') + 10, b: halfOf('anfield-road') - 9 },
    { tier: { z0: 18, y0: 13.2, rows: 40, depth: 0.8, rise: 0.47, front: 2.8 }, a: -halfOf('anfield-road') + 10, b: halfOf('anfield-road') - 9 },
  ],
};

/** About 3,000 away supporters sit in the Anfield Road Stand's lower tier, at its end by the Main Stand: the last 57 metres of it. */
const AWAY_LENGTH = 57;

/** A row of seats on the board, for whoever puts people on them. */
export interface SeatRow {
  stand: string;
  tier: number;
  row: number;
  /** The row's two ends on the board, and the height of its seats there. */
  a: [number, number];
  b: [number, number];
  y: number;
  /** The way its seats face: towards the pitch. */
  facing: [number, number];
  /** How deep a row is, front to back, in units. */
  depth: number;
  /** The stretches of the row that have seats, from 0 at `a` to 1 at `b`: not the gangways, nor the mouths. */
  runs: [number, number][];
  /** The stretch of the row that is the away end, from 0 at `a` to 1 at `b`, if any of it is. */
  away: [number, number] | null;
}

/** Every row of seats in the ground. */
export const SEAT_ROWS: SeatRow[] = (() => {
  const out: SeatRow[] = [];
  for (const [id, tiers] of Object.entries(SEATING)) {
    const f = FRAMES[id], at = toBoard(f), facing: [number, number] = [Math.sin(f.yaw), -Math.cos(f.yaw)];
    tiers.forEach(({ tier: t, a, b }, ti) => {
      const len = b - a, mid = (a + b) / 2;
      const ways = gangwaysFor(len / 2, 11).map((x) => x + mid);
      for (let i = 0; i < t.rows; i++) {
        // where the gaps are along the row: gangways, and any mouth that opens in it
        const gaps: [number, number][] = ways.map((g) => [g - 0.6, g + 0.6]);
        const mouth = t.mouths?.find((mo) => i >= mo.row && i < mo.row + (mo.n ?? 3));
        if (mouth) for (const c of mouth.at) gaps.push([c - mouth.w / 2, c + mouth.w / 2]);
        gaps.sort((p, q) => p[0] - q[0]);
        const runs: [number, number][] = [];
        let from = a;
        for (const [g0, g1] of gaps) {
          if (g0 > from + 0.5) runs.push([(from - a) / len, (Math.min(g0, b) - a) / len]);
          from = Math.max(from, g1);
        }
        if (b > from + 0.5) runs.push([(from - a) / len, 1]);
        const z = t.z0 + (i + 0.55) * t.depth, y = t.y0 + i * t.rise;
        const pa = at(m(a), m(y), m(z)), pb = at(m(b), m(y), m(z));
        const away = id === 'anfield-road' && ti === 0 ? ([(len - AWAY_LENGTH) / len, 1] as [number, number]) : null;
        out.push({ stand: id, tier: ti, row: i, a: [pa[0], pa[2]], b: [pb[0], pb[2]], y: m(y), facing, depth: m(t.depth), runs, away });
      }
    });
  }
  return out;
})();

/** Where a point in a stand's frame stands on the board. */
export function toBoard(f: Frame): (x: number, y: number, z: number) => V3 {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return (x, y, z) => [f.x + x * c - z * s, y, f.z + x * s + z * c];
}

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
function kop(k: Build, b: GeoBuilder, f: Frame): void {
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

/** The Main Stand: three tiers, its roof hung from a great truss on lattice towers at each end, and red and glass across its back. */
function mainStand(k: Build, b: GeoBuilder, f: Frame): void {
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

/** The Sir Kenny Dalglish Stand: two tiers with boxes between, a long truss over the front of its roof, and a pale clad back. */
function dalglish(k: Build, b: GeoBuilder, f: Frame): void {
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

/** Outside the east corner, where the Anfield Road Stand meets the Dalglish Stand: the new stand's white-clad corner tower. */
function eastTower(b: GeoBuilder): void {
  const ar = STANDS.find((s) => s.id === 'anfield-road')!;
  // it stands under the roof's edge, which is about 31 metres up there
  const x0 = ar.x1 - m(8), x1 = ar.x1, z0 = ar.z1 - m(16), z1 = ar.z1 - m(4);
  b.box(x0, 0, z0, x1, m(30), z1, CLAD_WHITE, { faces: 'NESWT', win: { cell: 2.6, storey: 3.8, lit: 0.3, kind: 0 } });
  b.box(x0 + m(0.5), 0, z1, x1 - m(0.5), m(9), z1 + m(1.5), BRICK, { faces: 'NESWT' });
}

/** The Anfield Road Stand: the 1998 lower tier, with the new upper tier over it, under a white roof whose truss is inside it. */
function anfieldRoad(k: Build, b: GeoBuilder, f: Frame): void {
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

/** Builds the four stands, each in its own frame turned onto its side of the pitch. */
export function buildStands(k: Build): void {
  const f = FRAMES;
  const each: [Frame, (k: Build, b: GeoBuilder, f: Frame) => void][] = [
    [f.kop, kop],
    [f.main, mainStand],
    [f.dalglish, dalglish],
    [f['anfield-road'], anfieldRoad],
  ];
  for (const [fr, fn] of each) k.b.moved(fr.x, 0, fr.z, fr.yaw, () => fn(k, k.b, fr));
  eastTower(k.b);
}
