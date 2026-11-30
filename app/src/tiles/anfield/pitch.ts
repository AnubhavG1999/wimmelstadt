// The pitch and what stands round it: the grass in stripes, the lines, the
// goals, the corner flags, the boards round the pitch, the dugouts and the
// tunnel in front of the Main Stand, and the scoreboard in the south corner.
//
// Everything here is in the board's own coordinates: the pitch runs north and
// south, the Kop at its south end. Lengths are the Laws of the Game's, in
// metres, turned into units by `m`.

import { interior, type GeoBuilder } from '../../engine/geo';
import type { Build } from '../../engine/tile';
import { PITCH, SPOT, STANDS, m } from './plan';
import { FASCIA, LED_RED, STEEL_DARK, VOID } from './standkit';

const GRASS_A = 0x4f9b40, GRASS_B = 0x5cab4b, LINE = 0xf4f4ee, NET = 0xe9ecef, FLAG = 0xd71920;
/** Heights: the stripes lie on the ground, and the lines a little over them. */
const Y_GRASS = 0.03, Y_LINE = 0.038;

/** Where the grass ends on each side: at the stands' front walls. */
export function grassEdges(): { x0: number; x1: number; z0: number; z1: number } {
  const by = (id: string) => STANDS.find((s) => s.id === id)!;
  return { x0: by('main').x1, x1: by('dalglish').x0, z0: by('anfield-road').z1, z1: by('kop').z0 };
}

/** Where the scoreboard's housing hangs, in the south corner. */
export function scoreboardCorner(): { x: number; z: number } {
  const g = grassEdges();
  return { x: g.x1 - m(3), z: g.z1 - m(3) };
}

/** A white line on the grass from (x0, z0) to (x1, z1), `w` metres wide. */
function line(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, w = 0.2): void {
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, hx = (-dz / l) * m(w) / 2, hz = (dx / l) * m(w) / 2;
  b.quad([x0 - hx, Y_LINE, z0 - hz], [x1 - hx, Y_LINE, z1 - hz], [x1 + hx, Y_LINE, z1 + hz], [x0 + hx, Y_LINE, z0 + hz], [0, 1, 0], LINE);
}

/** An arc of white line round (cx, cz), radius `r` units, from angle a0 to a1. */
function arc(b: GeoBuilder, cx: number, cz: number, r: number, a0: number, a1: number, steps = 24): void {
  for (let i = 0; i < steps; i++) {
    const p = a0 + ((a1 - a0) * i) / steps, q = a0 + ((a1 - a0) * (i + 1)) / steps;
    line(b, cx + Math.cos(p) * r, cz + Math.sin(p) * r, cx + Math.cos(q) * r, cz + Math.sin(q) * r);
  }
}

/** A goal on the goal line at z, its net running back the way `dir` points (-1 north, +1 south). */
function goal(b: GeoBuilder, z: number, dir: number): void {
  const half = m(7.32) / 2, H = m(2.44), D = m(2), r = m(0.12), x = SPOT.x;
  // the posts and the crossbar
  for (const s of [-1, 1]) b.beam([x + s * half, 0, z], [x + s * half, H, z], r, r, LINE);
  b.beam([x - half, H, z], [x + half, H, z], r, r, LINE);
  // the frame of the net: posts at the back, bars along the top and the ground
  const zb = z + dir * D;
  for (const s of [-1, 1]) {
    b.beam([x + s * half, 0, zb], [x + s * half, H * 0.85, zb], r * 0.5, r * 0.5, NET);
    b.beam([x + s * half, H, z], [x + s * half, H * 0.85, zb], r * 0.4, r * 0.4, NET);
    b.beam([x + s * half, 0.02, z], [x + s * half, 0.02, zb], r * 0.4, r * 0.4, NET);
  }
  b.beam([x - half, H * 0.85, zb], [x + half, H * 0.85, zb], r * 0.4, r * 0.4, NET);
  // the net itself, a mesh of thin cords
  for (let i = 1; i < 8; i++) {
    const xi = x - half + (2 * half * i) / 8;
    b.beam([xi, H, z], [xi, H * 0.85, zb], r * 0.15, r * 0.15, NET);
    b.beam([xi, H * 0.85, zb], [xi, 0, zb], r * 0.15, r * 0.15, NET);
  }
  for (let j = 1; j < 4; j++) {
    const y = (H * 0.85 * j) / 4;
    b.beam([x - half, y, zb], [x + half, y, zb], r * 0.15, r * 0.15, NET);
  }
}

/** Builds the pitch, its lines and goals, the boards round it, the dugouts and tunnel, and the scoreboard. */
export function buildPitch(k: Build): void {
  const b = k.b, g = grassEdges(), P = PITCH;

  // --- the grass, mown in stripes across the pitch ---
  const n = 22, step = (g.z1 - g.z0) / n;
  for (let i = 0; i < n; i++) {
    const z0 = g.z0 + i * step, z1 = z0 + step;
    b.quad([g.x0, Y_GRASS, z0], [g.x1, Y_GRASS, z0], [g.x1, Y_GRASS, z1], [g.x0, Y_GRASS, z1], [0, 1, 0], i % 2 ? GRASS_A : GRASS_B);
  }

  // --- the lines: touchlines, goal lines, halfway line, circle, boxes, spots and arcs ---
  line(b, P.x0, P.z0, P.x1, P.z0);
  line(b, P.x0, P.z1, P.x1, P.z1);
  line(b, P.x0, P.z0, P.x0, P.z1);
  line(b, P.x1, P.z0, P.x1, P.z1);
  line(b, P.x0, SPOT.z, P.x1, SPOT.z);
  arc(b, SPOT.x, SPOT.z, m(9.15), 0, Math.PI * 2, 40);
  b.cyl(SPOT.x, SPOT.z, Y_GRASS, Y_LINE + 0.002, m(0.3), m(0.3), 8, LINE);
  for (const [zg, dir] of [[P.z0, 1], [P.z1, -1]] as const) {
    // the penalty area, 16.5 m deep and 40.3 m wide, and the goal area, 5.5 m by 18.32 m
    const pa = m(16.5) * dir, pw = m(40.32) / 2, ga = m(5.5) * dir, gw = m(18.32) / 2;
    line(b, SPOT.x - pw, zg, SPOT.x - pw, zg + pa);
    line(b, SPOT.x + pw, zg, SPOT.x + pw, zg + pa);
    line(b, SPOT.x - pw, zg + pa, SPOT.x + pw, zg + pa);
    line(b, SPOT.x - gw, zg, SPOT.x - gw, zg + ga);
    line(b, SPOT.x + gw, zg, SPOT.x + gw, zg + ga);
    line(b, SPOT.x - gw, zg + ga, SPOT.x + gw, zg + ga);
    // the penalty spot, 11 m out, and the arc of the circle round it that lies outside the area
    const ps = zg + m(11) * dir;
    b.cyl(SPOT.x, ps, Y_GRASS, Y_LINE + 0.002, m(0.22), m(0.22), 8, LINE);
    const half = Math.acos(5.5 / 9.15);
    arc(b, SPOT.x, ps, m(9.15), dir > 0 ? Math.PI / 2 - half : -Math.PI / 2 - half, dir > 0 ? Math.PI / 2 + half : -Math.PI / 2 + half, 12);
    goal(b, zg, -dir);
  }
  // the corner arcs and flags
  for (const [cx, cz, a0] of [[P.x0, P.z0, 0], [P.x1, P.z0, Math.PI / 2], [P.x1, P.z1, Math.PI], [P.x0, P.z1, -Math.PI / 2]] as const) {
    arc(b, cx, cz, m(1), a0, a0 + Math.PI / 2, 6);
    b.beam([cx, 0, cz], [cx, m(1.6), cz], m(0.05), m(0.04), LINE);
    b.box(cx, m(1.15), cz - m(0.02), cx + m(0.55), m(1.55), cz + m(0.02), FLAG, { faces: 'NESWTB' });
  }

  // --- the boards round the pitch, a metre high, lit from within ---
  const bh = m(0.95), inset = m(1.6), t = m(0.25);
  const boardsAlong = (x0: number, z0: number, x1: number, z1: number): void => {
    b.box(Math.min(x0, x1), 0, Math.min(z0, z1), Math.max(x0, x1), bh, Math.max(z0, z1), LED_RED, { faces: 'NESWT', win: interior(1.6) });
  };
  boardsAlong(g.x0 + inset, g.z0 + inset, g.x1 - inset, g.z0 + inset + t);
  boardsAlong(g.x0 + inset, g.z1 - inset - t, g.x1 - inset, g.z1 - inset);
  boardsAlong(g.x1 - inset - t, g.z0 + inset, g.x1 - inset, g.z1 - inset);
  // along the Main Stand the boards leave a gap at the tunnel and the dugouts
  const tz = SPOT.z + m(2.5), gap = m(20);
  boardsAlong(g.x0 + inset, g.z0 + inset, g.x0 + inset + t, tz - gap / 2);
  boardsAlong(g.x0 + inset, tz + gap / 2, g.x0 + inset + t, g.z1 - inset);

  // --- the tunnel, beside the halfway line, and a dugout either side of it ---
  const xf = g.x0;
  // the tunnel's mouth: a dark passage open to the pitch, with the This Is Anfield sign on its back wall (marks.ts)
  {
    const xb = xf - m(5), z0 = tz - m(2.2), z1 = tz + m(2.2), y1 = m(3);
    b.quad([xb, 0, z1], [xb, 0, z0], [xb, y1, z0], [xb, y1, z1], [1, 0, 0], VOID);
    b.quad([xb, 0, z0], [xf + m(0.2), 0, z0], [xf + m(0.2), y1, z0], [xb, y1, z0], [0, 0, 1], VOID);
    b.quad([xf + m(0.2), 0, z1], [xb, 0, z1], [xb, y1, z1], [xf + m(0.2), y1, z1], [0, 0, -1], VOID);
    b.quad([xb, y1, z0], [xf + m(0.2), y1, z0], [xf + m(0.2), y1, z1], [xb, y1, z1], [0, -1, 0], VOID);
    b.quad([xb, 0.02, z0], [xf + m(0.2), 0.02, z0], [xf + m(0.2), 0.02, z1], [xb, 0.02, z1], [0, 1, 0], 0x3a3b3f);
  }
  for (const s of [-1, 1]) b.box(xf - m(5), 0, tz + s * m(2.2) - m(0.2), xf + m(1.5), m(3.2), tz + s * m(2.2) + m(0.2), FASCIA, { faces: 'NESWT' });
  b.box(xf - m(0.5), m(3), tz - m(2.6), xf + m(1.5), m(3.4), tz + m(2.6), FASCIA, { faces: 'NESWTB' });
  for (const s of [-1, 1]) {
    const z0 = tz + s * m(4), z1 = tz + s * m(13);
    // a row of red padded seats, sunk below the stand's front, behind a low pale front and under a clear canopy
    b.box(xf - m(1.6), 0, Math.min(z0, z1), xf + m(0.6), m(0.7), Math.max(z0, z1), FASCIA, { faces: 'NESWT' });
    b.box(xf - m(1.4), m(0.3), Math.min(z0, z1) + m(0.3), xf - m(0.4), m(1.1), Math.max(z0, z1) - m(0.3), LED_RED, { faces: 'NESWT' });
    b.box(xf - m(1.7), m(1.9), Math.min(z0, z1), xf + m(0.9), m(2), Math.max(z0, z1), 0xdfe8ec, { faces: 'TB' });
    // the technical area, marked on the grass in a dashed line
    const ax = xf + m(1), aw = m(2.6);
    for (let z = Math.min(z0, z1); z < Math.max(z0, z1); z += m(1.4)) line(b, ax + aw, z, ax + aw, z + m(0.8), 0.15);
  }

  // --- the scoreboard: long, low and red, hung across the south corner at the upper tier's height ---
  // (its face is a board of the tile's own, which the director keeps up to date: scoreboard.ts)
  const sc = scoreboardCorner(), yaw = -Math.PI / 4;
  b.obox(sc.x, m(15), sc.z, m(6), m(1.4), m(0.5), yaw, 0x1b1b1f, { faces: 'NESWTB' });
  b.beam([sc.x, m(16.4), sc.z], [sc.x + m(2), m(22), sc.z + m(2)], m(0.15), m(0.15), STEEL_DARK);

  // --- the light of the floodlights on the pitch at night ---
  for (const [dx, dz] of [[-0.25, -0.3], [0.25, -0.3], [-0.25, 0.3], [0.25, 0.3], [0, 0]]) {
    k.lights.push({ x: SPOT.x + dx * (P.x1 - P.x0) * 2, z: SPOT.z + dz * (P.z1 - P.z0), r: 34, color: '#f4f7ff', k: 0.55 });
  }
}
