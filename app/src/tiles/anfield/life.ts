// The life of the streets round Anfield. On a matchday the fans come onto the
// tile from its edges, down the side streets between the terraces opposite the
// Kop, along both ends of Walton Breck Road, down Alroy and Skerries Roads and
// across Stanley Park, and pour along the pavements, over the zebra crossings
// and, while the police have it closed, across the whole of Walton Breck Road
// to their stands, where they go in at the turnstiles in the stands' back
// walls; after the final whistle they come out of the same walls and stream
// away the way they came. Round them: burger vans with their hatches lit and a
// queue, scarf stalls, programme kiosks, drinkers outside The Albert, people
// meeting at the Shankly statue, stewards in orange and lime, police in yellow,
// mounted police, a police line with its barriers at each end of the closed
// road, the visitors brought across the park under escort, the team coach
// coming along Anfield Road to its welcome, a fan zone, and the police
// helicopter circling overhead. On a quiet day: visitors photographing the
// statues, a queue at the club store, a stadium tour behind a raised flag, dog
// walkers, children with a ball and a jogger in the park, someone at the bus
// stop, and always the gulls on the roofs.
//
// Every figure is one instance of one mesh of forty triangles, drawn at the
// ground's own scale (PERSON in plan.ts) and dressed from the crowd's own
// palette (crowd.ts), so that the people in the streets are the people in the
// stands. Legs and arms swing in the shader, from a phase, a stride, how far
// the arms are up and how far the figure sits, written for each instance on
// every frame with where it stands and which way it faces.
//
// Where people may walk is found once the tile stands, on the first frame:
// everything built is laid onto a grid of half units at the height of a
// person, with the street lamps, the trees, the carriageways, the places for
// heroes and every place a car may be parked. A field of how far it is to each
// stand's turnstiles, and to each place people stop at, gives every walk from
// the tile's edge, smoothed into a line with the room it has on either side,
// as the road is open and as it is closed. So whatever the other files build,
// nobody walks through it, and when Walton Breck Road closes the same streams
// spread across it from kerb to kerb.
//
// The director (show.ts) says where the day is; this file does the rest. At a
// zebra crossing nobody steps out unless the cordon's own stops say the cars
// are held there (cordon.ts holds them only while the road is open). On the
// development server, `anfieldLife.state()` in the console says how many are
// walking and where to, and how long a frame of it takes; `anfieldLife.slow()`
// lists the slowest frames and what took the time.

import * as THREE from 'three';
import { Smoke } from '../../engine/effects';
import { GeoBuilder, interior, rng, type V3 } from '../../engine/geo';
import { patch, toon } from '../../engine/look/materials';
import type { Build } from '../../engine/tile';
import { CROSSINGS, LEAVE, stops, type Crossing } from './cordon';
import type { DayInfo } from './day';
import { bird, crest } from './marks';
import { AREAS, HERO_SPOTS, LOTS, PARKING as PARKED_AT, STREETS, THINGS, m } from './plan';
import { FRAMES } from './standkit';

export interface Life {
  /** Where the day is, on every frame. */
  day(d: DayInfo): void;
  /** Called on every frame. */
  update(dt: number, time: number, night: number): void;
}

// ---------------------------------------------------------------------------
// How many, how fast
// ---------------------------------------------------------------------------

/** A phone or a tablet, which the page asks less of, as main.ts does for its shadows and smoothing. */
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** The most figures the streets hold at once: fans, stewards, police, sellers and visitors. */
const MAX = COARSE ? 2000 : 2800;
/** How much heavier the matchday's flows are than the rates below: the collector asked for the streets dense and full of life. */
const DENSITY = COARSE ? 1.0 : 1.35;
/** People walk briskly on a matchday, since the day is short: units a second. */
const PACE = { arrive: 1.6, leave: 1.6, quiet: 1.0, cross: 3.2, run: 2.3 };
/** One stride, both feet, in units: it sets how fast the legs swing for a pace. */
const STRIDE = 0.95;
/** How fast people step sideways in their stream, and when they must get off the road. */
const SIDLE = 0.9, HURRY = 1.9;
/** The zebra crossings: how long from the start of one hold to the start of the next, the wait for a car too near to stop, and the longest hold. */
const HOLD_GAP = 9, HOLD_WAIT = 2, HOLD_MAX = 6;

// ---------------------------------------------------------------------------
// Places, all from the plan and from the stands as stands.ts builds them
// ---------------------------------------------------------------------------

const W = STREETS;
const thing = (id: string) => THINGS.find((t) => t.id === id)!;
const areaOf = (id: string) => AREAS.find((a) => a.id === id)!;
const lotOf = (id: string) => LOTS.find((l) => l.id === id)!;

/** The stands' back walls, where the turnstiles are. */
const KOP_BACK = FRAMES.kop.z + m(51.5);
const PODIUM = FRAMES.main.x - m(69);
const STAIRS = FRAMES.main.x - m(73);
const MAIN_END = FRAMES.main.z + m(FRAMES.main.length / 2 - 1);
const DAL_BACK = FRAMES.dalglish.x + m(36);
const ARS_BACK = FRAMES['anfield-road'].z - m(62.5);

const SHANKLY = thing('shankly-statue'), PAISLEY = thing('paisley-statue'), CHAMPIONS = thing('champions-wall'), ENTRANCE = thing('players-entrance');
const MEMORIALS = ['hillsborough', 'forever-20', 'forever-bound'].map(thing);
const ALBERT = lotOf('albert'), STORE = lotOf('store');
const ROAD_AREA = areaOf('anfield-road'), PARK = areaOf('stanley-park'), CARPARK = areaOf('car-park'), SQUARE = areaOf('paisley-square'), AVENUE = areaOf('avenue');

/** The store's door on Paisley Square, east of the Champions Wall, and the museum's door in the Kop's back, as walton.ts builds them. */
const STORE_DOOR = { x: CHAMPIONS.x + m(6.5) + 4.95 + 1.3, z: STORE.z0 - 1.0 };
const MUSEUM = { x: FRAMES.kop.x + m(FRAMES.kop.mid - 3) + 0.25 + m(2.8), z: KOP_BACK + m(0.6) };
/** Where the police close Walton Breck Road: on the two side streets, short of their corners into it (cordon.ts). */
const POLICE_Z = W.walton - W.corner - 14;
/** Anfield Road's middle, which the team coach drives along. */
const COACH_Z = (ROAD_AREA.z0 + ROAD_AREA.z1) / 2;

/** The places index.ts may park a car in the Dalglish Stand's car park. Which are taken is chosen as the tile is built, so every one is kept clear. */
const PARKING: [number, number][] = PARKED_AT.map((p): [number, number] => [p.x, p.z]);

// ---------------------------------------------------------------------------
// What people wear: the crowd's own palette (crowd.ts), and a few colours more
// ---------------------------------------------------------------------------

const TOPS = ['#c8102e', '#e31b23', '#a50f22', '#d63a3f', '#1b1b1f', '#2f3137', '#1f2b45', '#474a52', '#f3f2ee', '#e3dccd', '#8d9198', '#a8957a', '#5577a0', '#2f4a3c', '#6b1a24', '#e9c43a', '#2a6f6b', '#b5b8bd'];
const HOME_TOPS = [17, 12, 8, 4, 10, 7, 8, 5, 6, 3, 4, 3, 3, 2, 4, 1, 1, 2];
/** The Kop's odds (crowd.ts), the reddest: a matchday's fans in the streets wear them. */
const KOP_TOPS = [23, 16, 10, 5, 8, 6, 6, 4, 6, 3, 3, 2, 2, 1, 3, 0.5, 0.5, 1];
const SKINS = ['#f2cfb3', '#e6b893', '#d19a72', '#a86f4c', '#7a4c33', '#5a3726'];
const SKIN_ODDS = [30, 28, 18, 10, 8, 6];
const HAIRS = ['#1a1410', '#3a2618', '#6b4528', '#a77d4f', '#d9b878', '#9c9c9c', '#d6d6d6', '#a8502a'];
const HAIR_ODDS = [16, 26, 22, 10, 9, 8, 3, 6];
const TROUSERS = ['#232a3a', '#1f1f23', '#3f5878', '#5a5d64', '#7a6d57', '#2e3136'];
const TROUSER_ODDS = [28, 26, 26, 10, 5, 5];
/** Beanies, as tops: red, black, navy, white, grey and deep red. */
const HATS = [0, 4, 6, 8, 10, 2], HAT_ODDS = [45, 20, 12, 10, 8, 5];
const SKIN0 = 18, HAIR0 = 24, TROUSER0 = 32;
const EXTRA = [
  '#f2f1ec', '#c8102e', '#8a8a8a', '#dedede', '#e4ef2f', '#ff7b1f', '#b2ea33', '#16181d', '#efeee8', '#141416',
  '#7a5232', '#262626', '#dcc7a0', '#5e3b22', '#3a2415', '#9e978d', '#f5f5f2', '#a3a9b0', '#f7f7f7', '#e58fb0',
  '#7b4fa0', '#f2cf3a', '#3a7bd5', '#47a84b', '#5b5f66', '#d4a93c',
];
/** Palette places past the crowd's: a scarf's white bars, Liverpool red, the visitors' two colours, hi-vis, and the rest. */
const P = {
  white: 38, red: 39, awayA: 40, awayB: 41, hiYellow: 42, hiOrange: 43, hiLime: 44, police: 45, chef: 46, black: 47,
  dogBrown: 48, dogBlack: 49, dogGold: 50, bay: 51, darkBay: 52, greyHorse: 53, gull: 54, gullWing: 55, ball: 56,
  pink: 57, purple: 58, yellow: 59, blue: 60, green: 61, pole: 62, gold: 63,
};
const PALETTE = [...TOPS, ...SKINS, ...HAIRS, ...TROUSERS, ...EXTRA];
/** What the visitors wear when not in their own colours. */
const DARKS = [4, 5, 6, 7, 10, 17];
/** What anyone on a quiet day might wear. */
const CASUAL = [0, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 57, 58, 59, 60, 61];

/** Packs a figure's six colours into the two numbers its instance carries: top, legs and skin; hair or hat, and the two of its scarf. */
const pack = (top: number, legs: number, skin: number, hair: number, a1: number, a2: number): [number, number] => [top + 64 * legs + 4096 * skin, hair + 64 * a1 + 4096 * a2];

// ---------------------------------------------------------------------------
// The shapes of the people and animals, and the material that moves them
// ---------------------------------------------------------------------------
//
// Every corner carries which of the instance's colours it takes (`aSlot`: 0
// top, 1 legs, 2 skin, 3 hair, 4 and 5 the scarf, 6 its own colour), which
// limb it belongs to (`aBone`) and where that limb turns (`aPivot`). Bones: 1
// and 2 the legs, 3 and 4 the left and right arms, 5 a scarf held up in both
// hands, 6 and 7 a bird's wings, 8 a flag's cloth.

class Shape {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly slot: number[] = [];
  readonly bone: number[] = [];
  readonly piv: number[] = [];
  private s = 0;
  private b = 0;
  private p: V3 = [0, 0, 0];
  private readonly c = new THREE.Color(1, 1, 1);

  set(slot: number, bone = 0, pivot: V3 = [0, 0, 0], color = 0xffffff): this {
    this.s = slot;
    this.b = bone;
    this.p = pivot;
    this.c.set(color);
    return this;
  }

  /** A triangle facing away from `out`, or the way its corners turn if no `out` is given. */
  tri(a: V3, b: V3, c: V3, out?: V3): void {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-12) return;
    nx /= l;
    ny /= l;
    nz /= l;
    let q = b, r = c;
    if (out) {
      const mx = (a[0] + b[0] + c[0]) / 3 - out[0], my = (a[1] + b[1] + c[1]) / 3 - out[1], mz = (a[2] + b[2] + c[2]) / 3 - out[2];
      if (mx * nx + my * ny + mz * nz < 0) {
        q = c;
        r = b;
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
    }
    for (const v of [a, q, r]) {
      this.pos.push(v[0], v[1], v[2]);
      this.nor.push(nx, ny, nz);
      this.col.push(this.c.r, this.c.g, this.c.b);
      this.slot.push(this.s);
      this.bone.push(this.b);
      this.piv.push(this.p[0], this.p[1], this.p[2]);
    }
  }

  quad(a: V3, b: V3, c: V3, d: V3, out?: V3): void {
    this.tri(a, b, c, out);
    this.tri(a, c, d, out);
  }

  /** A box from its corners, with the faces named (N E S W T B: -z, +x, +z, -x, top, bottom), facing out. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, faces = 'NESWT'): void {
    const c: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    if (faces.includes('S')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
    if (faces.includes('N')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
    if (faces.includes('E')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c);
    if (faces.includes('W')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
    if (faces.includes('T')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c);
    if (faces.includes('B')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c);
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aSlot', new THREE.Float32BufferAttribute(this.slot, 1));
    g.setAttribute('aBone', new THREE.Float32BufferAttribute(this.bone, 1));
    g.setAttribute('aPivot', new THREE.Float32BufferAttribute(this.piv, 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** The measures of a figure, in metres as the crowd's (crowd.ts): hips, shoulders, head. */
const FIG = { hip: 0.9, shoulder: 1.42, armX: 0.25, arm: 0.62, headY: 1.5, headTop: 1.76 };

/**
 * A figure of forty triangles, facing +z: legs and arms as two crossed planes
 * each, so that they read from every side, a tapered body whose shoulders take
 * the scarf's colour, a head with its hair on top and at the back, and a scarf
 * held up in both hands that unfurls only when the arms go up.
 */
function figureShape(): Shape {
  const s = new Shape();
  const hip = m(FIG.hip), lx = m(0.1), lh = m(0.075);
  for (const [side, bone] of [[1, 1], [-1, 2]] as const) {
    const x = side * lx;
    s.set(1, bone, [x, hip, 0]);
    s.quad([x - lh, 0, 0], [x + lh, 0, 0], [x + lh, hip, 0], [x - lh, hip, 0], [x, hip / 2, -1]);
    s.quad([x, 0, -lh], [x, 0, lh], [x, hip, lh], [x, hip, -lh], [0, hip / 2, 0]);
  }
  const tb = m(0.86), tt = m(1.47), w0 = m(0.17), w1 = m(0.205), d0 = m(0.11), d1 = m(0.12);
  const cT: V3 = [0, (tb + tt) / 2, 0];
  const B = (sx: number, sz: number): V3 => [sx * w0, tb, sz * d0], T = (sx: number, sz: number): V3 => [sx * w1, tt, sz * d1];
  s.set(0);
  s.quad(B(-1, 1), B(1, 1), T(1, 1), T(-1, 1), cT);
  s.quad(B(1, -1), B(-1, -1), T(-1, -1), T(1, -1), cT);
  s.quad(B(1, 1), B(1, -1), T(1, -1), T(1, 1), cT);
  s.quad(B(-1, -1), B(-1, 1), T(-1, 1), T(-1, -1), cT);
  s.set(4);
  s.quad(T(-1, 1), T(1, 1), T(1, -1), T(-1, -1), cT);
  const sy = m(FIG.shoulder), ah = m(0.045), ax = m(FIG.armX), al = m(FIG.arm);
  for (const [side, bone] of [[1, 3], [-1, 4]] as const) {
    const x = side * ax;
    s.set(0, bone, [x, sy, 0]);
    s.quad([x - ah, sy - al, 0], [x + ah, sy - al, 0], [x + ah, sy + ah, 0], [x - ah, sy + ah, 0], [x, sy, -1]);
    s.quad([x, sy - al, -ah], [x, sy - al, ah], [x, sy + ah, ah], [x, sy + ah, -ah], [0, sy, 0]);
  }
  const hb = m(FIG.headY), ht = m(FIG.headTop), hw = m(0.115), hd = m(0.12), cH: V3 = [0, (hb + ht) / 2, 0];
  s.set(2);
  s.quad([-hw, hb, hd], [hw, hb, hd], [hw, ht, hd], [-hw, ht, hd], cH);
  s.quad([hw, hb, hd], [hw, hb, -hd], [hw, ht, -hd], [hw, ht, hd], cH);
  s.quad([-hw, hb, -hd], [-hw, hb, hd], [-hw, ht, hd], [-hw, ht, -hd], cH);
  s.set(3);
  s.quad([hw, hb, -hd], [-hw, hb, -hd], [-hw, ht, -hd], [hw, ht, -hd], cH);
  s.quad([-hw, ht, hd], [hw, ht, hd], [hw, ht, -hd], [-hw, ht, -hd], cH);
  const fy0 = m(1.9), fy1 = m(2.06), fx = m(0.34), fz = m(0.06), cS: V3 = [0, (fy0 + fy1) / 2, 0];
  s.set(4, 5, [0, sy, 0]);
  s.quad([-fx, fy0, fz], [0, fy0, fz], [0, fy1, fz], [-fx, fy1, fz], cS);
  s.set(5, 5, [0, sy, 0]);
  s.quad([0, fy0, fz], [fx, fy0, fz], [fx, fy1, fz], [0, fy1, fz], cS);
  return s;
}

/** Where a figure's right hand is, in its own frame, with its right arm straight up: for whatever it holds up. */
const HAND_UP: V3 = (() => {
  const a = -2.85, y = -m(FIG.arm);
  return [-m(FIG.armX), m(FIG.shoulder) + y * Math.cos(a), y * Math.sin(a)];
})();

/** A police horse, facing +z: its coat, a hi-vis sheet over its back, a dark tail, and legs that swing in diagonal pairs. */
function horseShape(): Shape {
  const s = new Shape();
  const bw = m(0.24), by0 = m(1.0), by1 = m(1.52), bz = m(0.82), cB: V3 = [0, (by0 + by1) / 2, 0];
  // the sheet over its back and down its flanks, short of the coat below it and of its shoulders and quarters
  const sh = by0 + (by1 - by0) * 0.45, sz0 = -bz * 0.62, sz1 = bz * 0.55;
  s.set(0);
  for (const sx of [1, -1]) {
    const x = sx * bw;
    s.quad([x, by0, -bz], [x, by0, bz], [x, sh, bz], [x, sh, -bz], cB);
    s.quad([x, sh, sz1], [x, sh, bz], [x, by1, bz], [x, by1, sz1], cB);
    s.quad([x, sh, -bz], [x, sh, sz0], [x, by1, sz0], [x, by1, -bz], cB);
    s.set(4);
    s.quad([x, sh, sz0], [x, sh, sz1], [x, by1, sz1], [x, by1, sz0], cB);
    s.set(0);
  }
  s.set(4);
  s.quad([-bw, by1, sz1], [bw, by1, sz1], [bw, by1, sz0], [-bw, by1, sz0], cB);
  s.set(0);
  s.quad([-bw, by1, bz], [bw, by1, bz], [bw, by1, sz1], [-bw, by1, sz1], cB);
  s.quad([-bw, by1, sz0], [bw, by1, sz0], [bw, by1, -bz], [-bw, by1, -bz], cB);
  s.quad([-bw, by0, bz], [bw, by0, bz], [bw, by1, bz], [-bw, by1, bz], cB);
  s.quad([bw, by0, -bz], [-bw, by0, -bz], [-bw, by1, -bz], [bw, by1, -bz], cB);
  s.quad([-bw, by0, -bz], [bw, by0, -bz], [bw, by0, bz], [-bw, by0, bz], cB);
  // the neck, rising forward from the shoulders to the head
  const nw = m(0.11), n0: V3 = [0, m(1.18), m(0.6)], n1: V3 = [0, m(1.52), m(0.55)], n2: V3 = [0, m(1.98), m(1.02)], n3: V3 = [0, m(1.72), m(1.12)];
  const cN: V3 = [0, m(1.6), m(0.85)];
  const nx = (p: V3, sx: number): V3 => [sx * nw, p[1], p[2]];
  s.quad(nx(n0, 1), nx(n3, 1), nx(n2, 1), nx(n1, 1), cN);
  s.quad(nx(n0, -1), nx(n1, -1), nx(n2, -1), nx(n3, -1), cN);
  s.quad(nx(n1, -1), nx(n1, 1), nx(n2, 1), nx(n2, -1), cN);
  s.quad(nx(n0, 1), nx(n0, -1), nx(n3, -1), nx(n3, 1), cN);
  s.box(-m(0.1), m(1.62), m(0.98), m(0.1), m(1.94), m(1.48), 'NESWT');
  s.set(3);
  s.quad([-m(0.05), m(1.45), -bz], [m(0.05), m(1.45), -bz], [m(0.07), m(0.85), -bz - m(0.14)], [-m(0.07), m(0.85), -bz - m(0.14)], [0, m(1.2), 0]);
  const legY = m(1.05), lw = m(0.07);
  for (const [lx, lz, bone] of [[1, 1, 1], [-1, -1, 1], [-1, 1, 2], [1, -1, 2]] as const) {
    const x = lx * m(0.15), z = lz * m(0.62);
    s.set(0, bone, [x, legY, z]);
    s.quad([x, 0, z - lw], [x, 0, z + lw], [x, legY, z + lw], [x, legY, z - lw], [0, legY / 2, z]);
    s.quad([x - lw, 0, z], [x + lw, 0, z], [x + lw, legY, z], [x - lw, legY, z], [x, legY / 2, z - lz]);
  }
  return s;
}

/** A dog on a lead, facing +z. */
function dogShape(): Shape {
  const s = new Shape();
  s.set(0);
  s.box(-m(0.11), m(0.32), -m(0.32), m(0.11), m(0.56), m(0.32), 'NESWT');
  s.box(-m(0.08), m(0.46), m(0.3), m(0.08), m(0.66), m(0.52), 'NESWT');
  s.quad([-m(0.025), m(0.52), -m(0.32)], [m(0.025), m(0.52), -m(0.32)], [m(0.025), m(0.68), -m(0.48)], [-m(0.025), m(0.68), -m(0.48)], [0, m(0.5), 0]);
  for (const [lx, lz, bone] of [[1, 1, 1], [-1, -1, 1], [-1, 1, 2], [1, -1, 2]] as const) {
    const x = lx * m(0.085), z = lz * m(0.22), top = m(0.36);
    s.set(0, bone, [x, top, z]);
    s.quad([x, 0, z - m(0.035)], [x, 0, z + m(0.035)], [x, top, z + m(0.035)], [x, top, z - m(0.035)], [0, top / 2, z]);
  }
  return s;
}

/** A herring gull, facing +z, its wings out level. */
function gullShape(): Shape {
  const s = new Shape();
  const k = 1.5;
  const nose: V3 = [0, 0, m(0.26 * k)], tail: V3 = [0, 0, -m(0.24 * k)], lft: V3 = [m(0.07 * k), 0, 0], rgt: V3 = [-m(0.07 * k), 0, 0], top: V3 = [0, m(0.07 * k), 0];
  s.set(0);
  s.tri(nose, lft, top, [0, -1, 0]);
  s.tri(nose, top, rgt, [0, -1, 0]);
  s.tri(tail, top, lft, [0, -1, 0]);
  s.tri(tail, rgt, top, [0, -1, 0]);
  for (const [sx, bone] of [[1, 6], [-1, 7]] as const) {
    s.set(4, bone, [0, 0, 0]);
    s.quad([sx * m(0.05 * k), 0, m(0.09 * k)], [sx * m(0.05 * k), 0, -m(0.08 * k)], [sx * m(0.68 * k), 0, -m(0.06 * k)], [sx * m(0.68 * k), 0, m(0.03 * k)], [0, -1, 0]);
  }
  return s;
}

/** A flag on a short pole, from the hand that holds it up: its cloth in the carrier's two colours, waving. */
function flagShape(): Shape {
  const s = new Shape();
  s.set(6, 0, [0, 0, 0], 0x5b5f66);
  s.quad([-0.012, 0, 0], [0.012, 0, 0], [0.012, 1.15, 0], [-0.012, 1.15, 0], [0, 0.5, -1]);
  s.set(4, 8, [0, 0.95, 0]);
  s.quad([0, 0.75, 0], [0.38, 0.75, 0], [0.38, 1.15, 0], [0, 1.15, 0], [0.2, 0.95, -1]);
  s.set(5, 8, [0, 0.95, 0]);
  s.quad([0.38, 0.75, 0], [0.76, 0.75, 0], [0.76, 1.15, 0], [0.38, 1.15, 0], [0.55, 0.95, -1]);
  return s;
}

/** The scarves a stall has for sale: hanging from its front bar, and folded on its table, in the two colours of its instance's scarf. */
function rackShape(): Shape {
  const s = new Shape();
  const bar = m(2.0), front = m(0.47);
  for (let i = 0; i < 8; i++) {
    const x = -m(1.12) + i * m(0.32), w = m(0.08);
    s.set(4);
    s.quad([x - w, bar - m(0.45), front], [x + w, bar - m(0.45), front], [x + w, bar, front], [x - w, bar, front], [x, bar, front - 1]);
    s.set(5);
    s.quad([x - w, bar - m(0.9), front], [x + w, bar - m(0.9), front], [x + w, bar - m(0.45), front], [x - w, bar - m(0.45), front], [x, bar, front - 1]);
  }
  for (let i = 0; i < 6; i++) {
    const x = -m(1.0) + i * m(0.4), y = m(0.915);
    s.set(i % 2 ? 5 : 4);
    s.quad([x - m(0.15), y, -m(0.2)], [x + m(0.15), y, -m(0.2)], [x + m(0.15), y, m(0.25)], [x - m(0.15), y, m(0.25)], [x, y - 1, 0]);
  }
  return s;
}

/** The ball the children kick about. */
function ballShape(): Shape {
  const s = new Shape();
  const g = new THREE.IcosahedronGeometry(0.1, 0).toNonIndexed();
  const p = g.getAttribute('position');
  s.set(0);
  for (let i = 0; i < p.count; i += 3) s.tri([p.getX(i), p.getY(i) + 0.1, p.getZ(i)], [p.getX(i + 1), p.getY(i + 1) + 0.1, p.getZ(i + 1)], [p.getX(i + 2), p.getY(i + 2) + 0.1, p.getZ(i + 2)], [0, 0.1, 0]);
  g.dispose();
  return s;
}

const BONES_NORMAL = /* glsl */ `
  float lifeA = 0.0;
  float lifeZ = 0.0;
  if (aBone > 0.5 && aBone < 2.5) {
    float sg = aBone < 1.5 ? 1.0 : -1.0;
    lifeA = sg * iAnim.y * sin(iAnim.x) - iAnim.w;
  } else if (aBone > 2.5 && aBone < 4.5) {
    float right = step(3.5, aBone);
    float upv = iAnim.z < 1.5 ? iAnim.z : right * (iAnim.z - 2.0);
    float sg = right > 0.5 ? 1.0 : -1.0;
    float swing = sg * 0.85 * iAnim.y * sin(iAnim.x);
    float wave = 0.22 * sin(iAnim.x * 0.5 + right * 2.1) * step(0.9, upv);
    lifeA = mix(swing, -2.85 + wave, clamp(upv, 0.0, 1.0)) - iAnim.w * 0.5;
  } else if (aBone > 5.5 && aBone < 7.5) {
    lifeZ = 1.0;
    lifeA = (aBone < 6.5 ? 1.0 : -1.0) * iAnim.y;
  }
  float lifeC = cos(lifeA), lifeS = sin(lifeA);
  if (lifeZ > 0.5) objectNormal = vec3(objectNormal.x * lifeC - objectNormal.y * lifeS, objectNormal.x * lifeS + objectNormal.y * lifeC, objectNormal.z);
  else objectNormal = vec3(objectNormal.x, objectNormal.y * lifeC - objectNormal.z * lifeS, objectNormal.y * lifeS + objectNormal.z * lifeC);
`;

const BONES_POSITION = /* glsl */ `
  {
    vec3 lp = transformed - aPivot;
    if (lifeZ > 0.5) lp = vec3(lp.x * lifeC - lp.y * lifeS, lp.x * lifeS + lp.y * lifeC, lp.z);
    else lp = vec3(lp.x, lp.y * lifeC - lp.z * lifeS, lp.y * lifeS + lp.z * lifeC);
    if (aBone > 4.5 && aBone < 5.5) lp *= (iAnim.z < 1.5 ? clamp(iAnim.z * 1.6 - 0.6, 0.0, 1.0) : 0.0);
    if (aBone > 7.5 && aBone < 8.5) lp.z += 0.16 * (lp.x + 0.0) * sin(iAnim.x * 3.0 - transformed.x * 7.0) + 0.04 * sin(iAnim.x * 5.0 + transformed.x * 9.0);
    transformed = aPivot + lp;
  }
`;

/**
 * The material every figure is drawn with: the city's cel shading, lit by
 * the street at night as a vehicle is, its colours taken from the palette by
 * the slot each corner names, and hi-vis that catches the light.
 */
function lifeMaterial(k: Build, palette: THREE.Color[]): THREE.MeshToonMaterial {
  const mat = toon({ side: THREE.DoubleSide });
  patch(mat, 'anfield-life', k.look, {
    snow: 0.3,
    uniforms: { uPal: { value: palette } },
    vertPars: /* glsl */ `
      attribute float aSlot;
      attribute float aBone;
      attribute vec3 aPivot;
      attribute vec4 iAnim;
      attribute vec2 iLook;
      uniform vec3 uPal[64];
      varying float vHiVis;
    `,
    vertColor: /* glsl */ `
      vColor = vec4(1.0);
      #ifdef USE_COLOR
        vColor.rgb *= color;
      #endif
      vHiVis = 0.0;
      if (aSlot < 5.5) {
        float pk = aSlot < 2.5 ? iLook.x : iLook.y;
        float sh = aSlot < 2.5 ? aSlot : aSlot - 3.0;
        float dv = sh < 0.5 ? 1.0 : (sh < 1.5 ? 64.0 : 4096.0);
        float idx = mod(floor(pk / dv), 64.0);
        vColor.rgb *= uPal[int(idx + 0.5)];
        vHiVis = (idx > 41.5 && idx < 44.5) ? 1.0 : 0.0;
      }
    `,
    fragPars: /* glsl */ `
      varying float vHiVis;
    `,
    fragEmissive: /* glsl */ `
      totalEmissiveRadiance += diffuseColor.rgb * streetLight(vWPos) * 1.2 * uNight;
      totalEmissiveRadiance += diffuseColor.rgb * vHiVis * uNight * (0.16 + 1.1 * streetLightRaw(vWPos));
    `,
  });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + BONES_NORMAL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BONES_POSITION);
  };
  return mat;
}

/** One kind of figure or animal: an instanced mesh, with what each instance is written into. */
interface Pack {
  mesh: THREE.InstancedMesh;
  mat: Float32Array;
  anim: Float32Array;
  look: Float32Array;
  animAttr: THREE.InstancedBufferAttribute;
  lookAttr: THREE.InstancedBufferAttribute;
  tris: number;
}

function makePack(k: Build, shape: Shape, cap: number, material: THREE.Material, name: string): Pack {
  const geo = shape.geometry();
  const anim = new Float32Array(cap * 4), look = new Float32Array(cap * 2);
  const animAttr = new THREE.InstancedBufferAttribute(anim, 4).setUsage(THREE.DynamicDrawUsage);
  const lookAttr = new THREE.InstancedBufferAttribute(look, 2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iAnim', animAttr);
  geo.setAttribute('iLook', lookAttr);
  const mesh = new THREE.InstancedMesh(geo, material, cap);
  mesh.name = `anfield-life-${name}`;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const mat = mesh.instanceMatrix.array as Float32Array;
  mat.fill(0);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  k.group.add(mesh);
  return { mesh, mat, anim, look, animAttr, lookAttr, tris: shape.triangles };
}

/** Writes where instance `i` stands, which way it faces (fx, fz), how large it is, and how far it leans over (roll). */
function place(a: Float32Array, i: number, x: number, y: number, z: number, fx: number, fz: number, s: number, roll = 0): void {
  const o = i * 16;
  if (roll === 0) {
    a[o] = fz * s; a[o + 1] = 0; a[o + 2] = -fx * s; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0;
  } else {
    const c = Math.cos(roll), r = Math.sin(roll);
    a[o] = fz * c * s; a[o + 1] = r * s; a[o + 2] = -fx * c * s; a[o + 3] = 0;
    a[o + 4] = -fz * r * s; a[o + 5] = c * s; a[o + 6] = fx * r * s; a[o + 7] = 0;
  }
  a[o + 8] = fx * s; a[o + 9] = 0; a[o + 10] = fz * s; a[o + 11] = 0;
  a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}

function hideAt(a: Float32Array, i: number): void {
  a.fill(0, i * 16, i * 16 + 16);
}

function flush(p: Pack, count: number, looks = true): void {
  p.mesh.count = count;
  if (count <= 0) return;
  p.mesh.instanceMatrix.clearUpdateRanges();
  p.mesh.instanceMatrix.addUpdateRange(0, count * 16);
  p.mesh.instanceMatrix.needsUpdate = true;
  p.animAttr.clearUpdateRanges();
  p.animAttr.addUpdateRange(0, count * 4);
  p.animAttr.needsUpdate = true;
  if (looks) {
    p.lookAttr.clearUpdateRanges();
    p.lookAttr.addUpdateRange(0, count * 2);
    p.lookAttr.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Lettering for the vans, the stalls, the police line and the fan zone
// ---------------------------------------------------------------------------

/** Where each piece of lettering is on the sheet, in pixels: x, y, w, h. */
const SHEET = { w: 1024, h: 256 };
const LETTERS = {
  closed: [0, 0, 256, 80],
  burgers: [256, 0, 256, 64],
  programmes: [512, 0, 256, 64],
  police: [768, 0, 256, 64],
  fanzone: [0, 96, 512, 128],
  screen: [512, 80, 176, 176],
  scarves: [768, 80, 256, 64],
} as const;
type Lettering = keyof typeof LETTERS;

function words(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, px: number, fill: string, font = "'Arial Black', 'Helvetica Neue', Arial, sans-serif"): void {
  let size = px;
  ctx.font = `bold ${size}px ${font}`;
  while (ctx.measureText(text).width > maxW && size > 6) ctx.font = `bold ${--size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function letteringSheet(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = SHEET.w;
  cv.height = SHEET.h;
  const ctx = cv.getContext('2d')!;
  const at = (id: Lettering, fn: (w: number, h: number) => void): void => {
    const [x, y, w, h] = LETTERS[id];
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    fn(w, h);
    ctx.restore();
  };
  at('closed', (w, h) => {
    ctx.fillStyle = '#d4202a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    words(ctx, 'ROAD CLOSED', w / 2, h / 2 + 2, w - 34, 40, '#ffffff', 'Arial, Helvetica, sans-serif');
  });
  at('burgers', (w, h) => {
    ctx.fillStyle = '#f6d23c';
    ctx.fillRect(0, 0, w, h);
    words(ctx, 'BURGERS · HOT DOGS', w / 2, h / 2 + 1, w - 20, 34, '#b3121d');
  });
  at('programmes', (w, h) => {
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, w, h);
    words(ctx, 'PROGRAMMES', w / 2, h / 2 + 1, w - 24, 34, '#ffffff');
  });
  at('police', (w, h) => {
    ctx.fillStyle = '#f4f4f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4aa8';
    ctx.fillRect(0, h - 10, w, 10);
    words(ctx, 'POLICE', w / 2, h / 2 - 3, w - 30, 38, '#1d3f8f', 'Arial, Helvetica, sans-serif');
  });
  at('fanzone', (w, h) => {
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 12, w, 5);
    bird(ctx, 22, 14, h - 34, '#ffffff');
    words(ctx, 'FAN ZONE', w / 2 + 40, h / 2 - 4, w - 150, 76, '#ffffff');
  });
  at('screen', (w, h) => {
    ctx.fillStyle = '#16171b';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.2, h * 0.08);
    crest(ctx, w * 0.6, h * 0.84, 'colour');
    ctx.restore();
  });
  at('scarves', (w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    words(ctx, 'SCARVES · FLAGS · BADGES', w / 2, h / 2 + 1, w - 20, 28, '#c8102e');
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A piece of lettering on the sheet, laid on a quad: corners bottom-left, bottom-right, top-right, top-left as seen. */
function letter(b: GeoBuilder, id: Lettering, p0: V3, p1: V3, p2: V3, p3: V3, n: V3): void {
  const [x, y, w, h] = LETTERS[id];
  const u0 = x / SHEET.w, u1 = (x + w) / SHEET.w, vT = 1 - y / SHEET.h, vB = 1 - (y + h) / SHEET.h;
  b.quad(p0, p1, p2, p3, n, 0xffffff, { uvs: [[u0, vB], [u1, vB], [u1, vT], [u0, vT]] });
}

// ---------------------------------------------------------------------------
// The matchday's things: vans, stalls, kiosks, the police line, the fan zone
// ---------------------------------------------------------------------------

const CREAM = 0xf1ece0, VAN_RED = 0xc8102e, DARK = 0x1f2024, GLASS = 0x2b3640, STEEL = 0xb9bdc2, WARM = 0xd9b98c, BLUE = 0x1d4aa8, YELLOW = 0xf0dd1e, WHITE = 0xf4f4f1, CANVAS = 0xf0efe9, STAGE = 0x232428;

/** A box with a hatch in its +z face, from x0 to x1 and y0 to y1: the face round it, and the inside behind it, lit at night. */
function hatchBox(b: GeoBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, h: [number, number, number, number], color: number, lit: number): void {
  const [hx0, hy0, hx1, hy1] = h;
  b.box(x0, y0, z0, x1, y1, z1, color, { faces: 'NEWT' });
  const S: V3 = [0, 0, 1];
  b.quad([x0, y0, z1], [x1, y0, z1], [x1, hy0, z1], [x0, hy0, z1], S, color);
  b.quad([x0, hy1, z1], [x1, hy1, z1], [x1, y1, z1], [x0, y1, z1], S, color);
  b.quad([x0, hy0, z1], [hx0, hy0, z1], [hx0, hy1, z1], [x0, hy1, z1], S, color);
  b.quad([hx1, hy0, z1], [x1, hy0, z1], [x1, hy1, z1], [hx1, hy1, z1], S, color);
  // the inside, seen through the hatch
  const e = 0.02;
  b.quad([x1 - e, y0, z0 + e], [x0 + e, y0, z0 + e], [x0 + e, y1 - e, z0 + e], [x1 - e, y1 - e, z0 + e], S, WARM, { win: interior(lit) });
  b.quad([x0 + e, y1 - e, z0 + e], [x1 - e, y1 - e, z0 + e], [x1 - e, y1 - e, z1], [x0 + e, y1 - e, z1], [0, -1, 0], 0xcfc4b0, { win: interior(lit * 0.6) });
  b.quad([x0 + e, hy0 - 0.02, z1], [x1 - e, hy0 - 0.02, z1], [x1 - e, hy0 - 0.02, z0 + e], [x0 + e, hy0 - 0.02, z0 + e], [0, 1, 0], 0xb8ad98, { win: interior(lit * 0.6) });
  b.quad([x0 + e, y0, z1], [x0 + e, y0, z0 + e], [x0 + e, y1 - e, z0 + e], [x0 + e, y1 - e, z1], [1, 0, 0], 0xcfc4b0, { win: interior(lit * 0.6) });
  b.quad([x1 - e, y0, z0 + e], [x1 - e, y0, z1], [x1 - e, y1 - e, z1], [x1 - e, y1 - e, z0 + e], [-1, 0, 0], 0xcfc4b0, { win: interior(lit * 0.6) });
}

/** A catering van at people's scale, its serving hatch on its +z side, lit inside, with a counter and an awning; lettered on a board on its roof. */
function burgerVan(b: GeoBuilder, t: GeoBuilder, x: number, z: number, yaw: number): void {
  const L = m(5.2), hw = m(1.05), H = m(2.75), y0 = m(0.42), cab = m(1.3), bx0 = -L / 2, bx1 = L / 2 - cab;
  const hx0 = bx0 + m(0.45), hx1 = bx1 - m(0.4), hy0 = m(1.08), hy1 = m(2.15);
  b.moved(x, 0, z, yaw, () => {
    b.box(bx0 + 0.15, m(0.2), -hw + 0.08, L / 2 - 0.1, y0, hw - 0.08, DARK, { faces: 'NESW' });
    for (const wx of [bx0 + m(0.95), L / 2 - m(0.85)]) {
      b.box(wx - m(0.36), 0, hw - m(0.24), wx + m(0.36), m(0.72), hw + 0.01, DARK, { faces: 'NESWT' });
      b.box(wx - m(0.36), 0, -hw - 0.01, wx + m(0.36), m(0.72), -hw + m(0.24), DARK, { faces: 'NESWT' });
    }
    hatchBox(b, bx0, y0, -hw, bx1, H, hw, [hx0, hy0, hx1, hy1], CREAM, 2.6);
    // the red band round it, under the hatch
    b.box(bx0 - 0.01, m(0.78), -hw - 0.01, bx1 + 0.005, m(0.98), hw + 0.01, VAN_RED, { faces: 'NSW' });
    // the counter and the awning
    b.box(hx0, hy0 - 0.03, hw, hx1, hy0 + 0.02, hw + m(0.32), STEEL, { faces: 'NESWTB' });
    const aw = m(0.62), ay = hy1 + m(0.1);
    b.quad([hx0, ay, hw], [hx1, ay, hw], [hx1, ay + m(0.28), hw + aw], [hx0, ay + m(0.28), hw + aw], [0, 0.9, -0.42], VAN_RED);
    b.quad([hx1, ay - 0.01, hw], [hx0, ay - 0.01, hw], [hx0, ay + m(0.28) - 0.01, hw + aw], [hx1, ay + m(0.28) - 0.01, hw + aw], [0, -0.9, 0.42], 0xe9e4d8);
    // the cab, with its windscreen and side windows
    b.box(bx1, y0, -hw + 0.03, L / 2, m(2.15), hw - 0.03, CREAM, { faces: 'NESWT' });
    b.box(L / 2 - 0.02, m(1.25), -hw + 0.12, L / 2 + 0.005, m(2.0), hw - 0.12, GLASS, { faces: 'E', win: interior(0.6) });
    for (const sz of [-1, 1]) b.box(bx1 + m(0.15), m(1.3), sz > 0 ? hw - 0.04 : -hw + 0.025, L / 2 - m(0.15), m(2.0), sz > 0 ? hw - 0.025 : -hw + 0.04, GLASS, { faces: sz > 0 ? 'S' : 'N' });
    // the board on the roof
    b.box(bx0 + 0.25, H, -0.03, bx1 - 0.25, H + m(0.62), 0.03, VAN_RED, { faces: 'EWT' });
  });
  t.moved(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      const zz = s * 0.035, y1 = H + m(0.58), y0b = H + m(0.04), a = bx0 + 0.3, c = bx1 - 0.3;
      if (s > 0) letter(t, 'burgers', [a, y0b, zz], [c, y0b, zz], [c, y1, zz], [a, y1, zz], [0, 0, 1]);
      else letter(t, 'burgers', [c, y0b, zz], [a, y0b, zz], [a, y1, zz], [c, y1, zz], [0, 0, -1]);
    }
  });
}

/** A scarf and flag stall: a trestle table under a striped canopy, the scarves hung along its front bar (a rack of its own, which takes the day's colours). */
function stall(b: GeoBuilder, t: GeoBuilder, x: number, z: number, yaw: number): void {
  const L = m(2.6), D = m(0.9), top = m(0.9), H = m(2.25);
  b.moved(x, 0, z, yaw, () => {
    b.box(-L / 2, top - m(0.05), -D / 2, L / 2, top, D / 2, CANVAS, { faces: 'NESWTB' });
    b.box(-L / 2, m(0.12), D / 2 - 0.005, L / 2, top - m(0.05), D / 2, VAN_RED, { faces: 'S' });
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = px * (L / 2 - 0.04), cz = pz * (D / 2 - 0.04);
      b.box(cx - 0.025, 0, cz - 0.025, cx + 0.025, H, cz + 0.025, STEEL, { faces: 'NESW' });
    }
    const n = 6;
    for (let i = 0; i < n; i++) {
      const xa = -L / 2 - 0.1 + (i * (L + 0.2)) / n, xb = -L / 2 - 0.1 + ((i + 1) * (L + 0.2)) / n;
      b.box(xa, H, -D / 2 - 0.18, xb, H + 0.04, D / 2 + 0.22, i % 2 ? WHITE : VAN_RED, { faces: 'NSTB' + (i === 0 ? 'W' : i === n - 1 ? 'E' : '') });
    }
    b.beam([-L / 2, m(2.0), D / 2 + 0.02], [L / 2, m(2.0), D / 2 + 0.02], 0.02, 0.02, STEEL);
    // the board along the front of the canopy that says what is sold
    b.box(-L / 2 + 0.1, H + 0.04, D / 2 + 0.18, L / 2 - 0.1, H + 0.06 + m(0.32), D / 2 + 0.22, WHITE, { faces: 'NEWT' });
  });
  t.moved(x, 0, z, yaw, () => {
    const y0 = H + 0.05, y1 = H + 0.05 + m(0.32), a = -L / 2 + 0.12, c = L / 2 - 0.12, zz = D / 2 + 0.225;
    letter(t, 'scarves', [a, y0, zz], [c, y0, zz], [c, y1, zz], [a, y1, zz], [0, 0, 1]);
  });
}

/** A programme seller's kiosk: a red booth with its window to +z, lit inside, and its name over the window. */
function kiosk(b: GeoBuilder, t: GeoBuilder, x: number, z: number, yaw: number): void {
  const w = m(0.85), d = m(0.65), H = m(2.3);
  b.moved(x, 0, z, yaw, () => {
    hatchBox(b, -w, 0, -d, w, H, d, [-w + m(0.2), m(1.0), w - m(0.2), m(1.85)], VAN_RED, 2.2);
    b.box(-w - 0.06, H, -d - 0.06, w + 0.06, H + m(0.12), d + 0.06, WHITE, { faces: 'NESWTB' });
    b.box(-w + m(0.2), m(0.98), d, w - m(0.2), m(1.02), d + m(0.25), WHITE, { faces: 'NESWTB' });
  });
  t.moved(x, 0, z, yaw, () => {
    const y0 = m(1.9), y1 = m(2.24), zz = d + 0.01;
    letter(t, 'programmes', [-w + 0.03, y0, zz], [w - 0.03, y0, zz], [w - 0.03, y1, zz], [-w + 0.03, y1, zz], [0, 0, 1]);
  });
}

/** A police van at people's scale, its sides in blue and yellow squares, a light bar on its roof. Returns where its blue lamps are. */
function policeVan(b: GeoBuilder, t: GeoBuilder, x: number, z: number, yaw: number): V3[] {
  const L = m(6.0), hw = m(1.0), H = m(2.5), y0 = m(0.42), cab = m(1.6);
  const c = Math.cos(yaw), sn = Math.sin(yaw), at = (lx: number, ly: number, lz: number): V3 => [x + lx * c - lz * sn, ly, z + lx * sn + lz * c];
  b.moved(x, 0, z, yaw, () => {
    b.box(-L / 2 + 0.1, m(0.2), -hw + 0.06, L / 2 - 0.1, y0, hw - 0.06, DARK, { faces: 'NESW' });
    for (const wx of [-L / 2 + m(0.95), L / 2 - m(1.0)]) {
      b.box(wx - m(0.36), 0, hw - m(0.24), wx + m(0.36), m(0.72), hw + 0.01, DARK, { faces: 'NESWT' });
      b.box(wx - m(0.36), 0, -hw - 0.01, wx + m(0.36), m(0.72), -hw + m(0.24), DARK, { faces: 'NESWT' });
    }
    b.box(-L / 2, y0, -hw, L / 2 - cab, H, hw, WHITE, { faces: 'NESWT' });
    b.box(L / 2 - cab, y0, -hw, L / 2, m(2.1), hw, WHITE, { faces: 'NESWT' });
    b.box(L / 2 - 0.01, m(1.2), -hw + 0.1, L / 2 + 0.005, m(1.95), hw - 0.1, GLASS, { faces: 'E', win: interior(0.5) });
    for (const sz of [-1, 1]) {
      b.box(L / 2 - cab + m(0.15), m(1.25), sz > 0 ? hw : -hw - 0.005, L / 2 - m(0.15), m(1.95), sz > 0 ? hw + 0.005 : -hw, GLASS, { faces: sz > 0 ? 'S' : 'N' });
      const n = 8, sw = (L - 0.1) / n;
      for (let i = 0; i < n; i++) {
        const xa = -L / 2 + 0.05 + i * sw;
        b.box(xa, m(0.55), sz > 0 ? hw : -hw - 0.006, xa + sw, m(1.05), sz > 0 ? hw + 0.006 : -hw, i % 2 ? YELLOW : BLUE, { faces: sz > 0 ? 'S' : 'N' });
      }
    }
    b.box(L / 2 - cab - m(0.6), m(2.1), -hw + 0.2, L / 2 - cab + m(0.3), m(2.25), hw - 0.2, DARK, { faces: 'NESWT' });
  });
  t.moved(x, 0, z, yaw, () => {
    const y0 = m(1.55), y1 = m(2.25), a = -L / 2 + 0.4, e = L / 2 - cab - 0.3;
    letter(t, 'police', [a, y0, hw + 0.012], [e, y0, hw + 0.012], [e, y1, hw + 0.012], [a, y1, hw + 0.012], [0, 0, 1]);
    letter(t, 'police', [e, y0, -hw - 0.012], [a, y0, -hw - 0.012], [a, y1, -hw - 0.012], [e, y1, -hw - 0.012], [0, 0, -1]);
  });
  return [at(L / 2 - cab - m(0.35), m(2.3), -hw + 0.35), at(L / 2 - cab - m(0.35), m(2.3), hw - 0.35)];
}

/** A road barrier across a lane, from x0 to x1 at z: a striped board on feet, and a ROAD CLOSED sign in its middle facing -z, the way the traffic comes. */
function barrier(b: GeoBuilder, t: GeoBuilder, x0: number, x1: number, z: number): void {
  const y0 = m(0.7), y1 = m(1.0), n = Math.max(2, Math.round((x1 - x0) / m(0.55)));
  for (let i = 0; i < n; i++) {
    const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n;
    b.box(xa, y0, z - 0.03, xb, y1, z + 0.03, i % 2 ? VAN_RED : WHITE, { faces: 'NSTB' + (i === 0 ? 'W' : i === n - 1 ? 'E' : '') });
  }
  for (const x of [x0 + 0.15, x1 - 0.15]) {
    b.box(x - 0.03, 0, z - 0.03, x + 0.03, y1, z + 0.03, DARK, { faces: 'NESW' });
    b.box(x - 0.08, 0, z - m(0.4), x + 0.08, 0.08, z + m(0.4), DARK, { faces: 'NESWT' });
  }
  const xm = (x0 + x1) / 2, sw = m(0.6), sy0 = y1 + 0.05, sy1 = sy0 + m(0.5);
  b.box(xm - sw, sy0, z - 0.02, xm + sw, sy1, z + 0.02, WHITE, { faces: 'SEWTB' });
  b.box(xm - 0.02, y1, z - 0.02, xm + 0.02, sy0, z + 0.02, DARK, { faces: 'NESW' });
  letter(t, 'closed', [xm + sw - 0.01, sy0 + 0.01, z - 0.025], [xm - sw + 0.01, sy0 + 0.01, z - 0.025], [xm - sw + 0.01, sy1 - 0.01, z - 0.025], [xm + sw - 0.01, sy1 - 0.01, z - 0.025], [0, 0, -1]);
}

/** A bus stop on Walton Breck Road: a pole, its flag and a timetable case. Built into the tile. */
function busStop(b: GeoBuilder, x: number, z: number): void {
  b.cyl(x, z, 0, m(2.9), m(0.05), m(0.04), 6, 0x5f646b, { cap: false });
  b.box(x - m(0.03), m(2.2), z - m(0.3), x + m(0.03), m(2.85), z + m(0.3), WHITE, { faces: 'NESWTB' });
  for (const s of [-1, 1]) b.box(s > 0 ? x + m(0.03) : x - m(0.035), m(2.42), z - m(0.17), s > 0 ? x + m(0.035) : x - m(0.03), m(2.72), z + m(0.17), 0xd3202a, { faces: s > 0 ? 'E' : 'W' });
  b.box(x - m(0.05), m(1.15), z - m(0.25), x + m(0.05), m(1.75), z + m(0.25), 0x26282c, { faces: 'NESWTB' });
}

/** The fan zone on Anfield Road: a stage against the stand with a screen and a banner, speakers, a lighting truss, and a bar under a white marquee. */
function fanZone(b: GeoBuilder, t: GeoBuilder, x0: number, x1: number, zb: number, bar: [number, number]): V3[] {
  const lights: V3[] = [];
  const z0 = zb - m(3.1), sh = m(1.0), top = m(5.2);
  b.box(x0, 0, z0, x1, sh, zb, STAGE, { faces: 'NEWT', top: 0x3a3c42 });
  b.box(x0 + 0.1, 0, z0 - 0.4, x1 - 0.1, sh * 0.5, z0, 0x2c2e33, { faces: 'NEWT' });
  for (const x of [x0 + 0.08, x1 - 0.08]) b.box(x - 0.08, 0, zb - 0.16, x + 0.08, top, zb, 0x8b9096, { faces: 'NESW' });
  b.box(x0, top - 0.16, zb - 0.16, x1, top, zb, 0x8b9096, { faces: 'NSTB' });
  b.box(x0 - 0.1, top, z0 - 0.2, x1 + 0.1, top + 0.12, zb + 0.05, 0x2a2b30, { faces: 'NESWTB' });
  for (const x of [x0 - m(0.9), x1 + m(0.9)]) b.box(x - m(0.45), 0, z0 + 0.2, x + m(0.45), m(2.4), z0 + m(1.0), 0x151619, { faces: 'NESWT' });
  for (let i = 0; i < 5; i++) {
    const x = x0 + 0.5 + (i * (x1 - x0 - 1)) / 4;
    b.box(x - 0.1, top - 0.36, z0 + 0.05, x + 0.1, top - 0.16, z0 + 0.3, DARK, { faces: 'NESWTB' });
    lights.push([x, top - 0.4, z0 + 0.12]);
  }
  // the banner and the screen at the back of the stage
  const sy0 = sh + m(0.4), sy1 = top - m(0.5), zz = zb - 0.18;
  const sw = (sy1 - sy0) * 0.95, sx = (x0 + x1) / 2;
  letter(t, 'screen', [sx - sw / 2, sy0, zz], [sx + sw / 2, sy0, zz], [sx + sw / 2, sy1, zz], [sx - sw / 2, sy1, zz], [0, 0, -1]);
  b.box(sx - sw / 2 - 0.08, sy0 - 0.08, zz + 0.005, sx + sw / 2 + 0.08, sy1 + 0.08, zz + 0.05, 0x101114, { faces: 'NEWTB' });
  const by0 = top + 0.15, by1 = top + 0.15 + m(1.6);
  b.box(x0, by0 - 0.04, zb - 0.08, x1, by1 + 0.04, zb - 0.02, VAN_RED, { faces: 'SEWT' });
  letter(t, 'fanzone', [x1 - 0.02, by0, zb - 0.085], [x0 + 0.02, by0, zb - 0.085], [x0 + 0.02, by1, zb - 0.085], [x1 - 0.02, by1, zb - 0.085], [0, 0, -1]);
  // the bar under its marquee
  const [bx0, bx1] = bar, bz0 = zb - m(3.4), bh = m(2.3), peak = m(3.2), cx = (bx0 + bx1) / 2, cz = (bz0 + zb) / 2;
  for (const [x, z] of [[bx0, bz0], [bx1, bz0], [bx0, zb - 0.1], [bx1, zb - 0.1]]) b.box(x - 0.03, 0, z - 0.03, x + 0.03, bh, z + 0.03, WHITE, { faces: 'NESW' });
  const roof: V3[] = [[bx0 - 0.1, bh, bz0 - 0.1], [bx1 + 0.1, bh, bz0 - 0.1], [bx1 + 0.1, bh, zb], [bx0 - 0.1, bh, zb]];
  for (let i = 0; i < 4; i++) {
    const a = roof[i], c = roof[(i + 1) % 4], ap: V3 = [cx, peak, cz];
    const nx = (a[0] + c[0]) / 2 - cx, nz = (a[2] + c[2]) / 2 - cz, l = Math.hypot(nx, nz) || 1;
    b.tri(a, c, ap, [nx / l, 0.7, nz / l], CANVAS);
    b.tri(c, a, ap, [-nx / l, -0.7, -nz / l], 0xe2e1da);
  }
  b.box(bx0 + 0.15, 0, bz0 + 0.15, bx1 - 0.15, m(1.05), bz0 + m(0.75), VAN_RED, { faces: 'NESWT', top: STEEL });
  b.box(bx0 + 0.2, 0, zb - m(0.8), bx1 - 0.2, m(1.6), zb - m(0.3), 0x6b4a2e, { faces: 'NESWT' });
  return lights;
}

// ---------------------------------------------------------------------------
// The team coach and the police helicopter
// ---------------------------------------------------------------------------

/** The coach's sides: LIVERPOOL FOOTBALL CLUB along it between pinstripes, the crest at its front end and the bird at its back. */
function coachSide(frontRight: boolean): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 80;
  const ctx = cv.getContext('2d')!;
  const w = cv.width, h = cv.height;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 3, w, 3);
  ctx.fillRect(0, h - 6, w, 3);
  const cw = 50, crestX = frontRight ? w - cw - 18 : 18, birdX = frontRight ? 26 : w - 60;
  ctx.save();
  ctx.translate(crestX, 9);
  crest(ctx, cw, h - 18, 'colour');
  ctx.restore();
  bird(ctx, birdX, 12, h - 24, '#ffffff');
  words(ctx, 'LIVERPOOL FOOTBALL CLUB', w / 2, h / 2 + 1, w - 260, 46, '#ffffff', "Georgia, 'Times New Roman', serif");
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Coach { group: THREE.Group; lamps: THREE.Mesh; tris: number }

/** The team coach, in Liverpool red: twelve units long, so that it reads beside the toy traffic. Its nose points along +x. */
function buildCoach(k: Build): Coach {
  const b = new GeoBuilder();
  const L = 12, hw = 1.45, red = 0xc8102e;
  b.box(-L / 2 + 0.1, 0.28, -hw + 0.06, L / 2 - 0.1, 0.55, hw - 0.06, DARK, { faces: 'NESW' });
  b.box(-L / 2, 0.55, -hw, L / 2 - 0.25, 1.45, hw, red, { faces: 'NESW' });
  b.box(-L / 2 + 0.05, 1.45, -hw + 0.04, L / 2 - 0.45, 2.72, hw - 0.04, GLASS, { faces: 'NSW', win: interior(1.6) });
  for (let x = -L / 2 + 1.4; x < L / 2 - 1; x += 1.6) for (const s of [-1, 1]) b.box(x - 0.05, 1.45, s > 0 ? hw - 0.04 : -hw, x + 0.05, 2.72, s > 0 ? hw : -hw + 0.04, red, { faces: s > 0 ? 'S' : 'N' });
  b.box(-L / 2, 2.72, -hw, L / 2 - 0.4, 3.05, hw, red, { faces: 'NESWT' });
  b.box(-L / 2 + 0.2, 3.05, -hw + 0.2, L / 2 - 0.8, 3.2, hw - 0.2, 0xe9e9e6, { faces: 'NESWT' });
  // the front: a raked windscreen over a red nose, and its lamps
  b.box(L / 2 - 0.25, 0.4, -hw, L / 2, 1.45, hw, red, { faces: 'NEST' });
  b.quad([L / 2 - 0.02, 1.45, hw - 0.05], [L / 2 - 0.02, 1.45, -hw + 0.05], [L / 2 - 0.45, 3.0, -hw + 0.08], [L / 2 - 0.45, 3.0, hw - 0.08], [0.96, 0.28, 0], GLASS, { win: interior(1.2) });
  for (const s of [-1, 1]) b.tri([L / 2 - 0.02, 1.45, s * (hw - 0.02)], [L / 2 - 0.45, 3.0, s * (hw - 0.06)], [L / 2 - 0.45, 1.45, s * (hw - 0.02)], [0, 0, s], red);
  // the back: red, with the engine grille
  b.box(-L / 2 - 0.02, 0.6, -hw + 0.2, -L / 2, 1.3, hw - 0.2, 0x2a2b2f, { faces: 'W' });
  // wheels, three axles
  for (const wx of [L / 2 - 2.0, -L / 2 + 2.3, -L / 2 + 3.5]) for (const s of [-1, 1]) b.box(wx - 0.5, 0, s > 0 ? hw - 0.32 : -hw - 0.02, wx + 0.5, 1.0, s > 0 ? hw + 0.02 : -hw + 0.32, 0x18191c, { faces: 'NESWT' });
  const body = new THREE.Mesh(b.build(), k.mat.city());
  body.castShadow = false;
  body.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'anfield-life-coach';
  group.add(body);
  // its livery, on both sides of its lower body
  for (const s of [-1, 1]) {
    const tex = coachSide(s > 0);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.6, 0.82), k.mat.prop({ map: tex, vertexColors: false, alphaTest: 0.4 }));
    plane.position.set(-0.15, 1.0, s * (hw + 0.012));
    if (s < 0) plane.rotation.y = Math.PI;
    group.add(plane);
  }
  // head and tail lamps, as small bright boxes, brighter at night
  const lb = new GeoBuilder();
  for (const s of [-1, 1]) {
    lb.box(L / 2 + 0.005, 0.7, s * 1.05 - 0.22, L / 2 + 0.03, 0.95, s * 1.05 + 0.22, 0xfff3d2, { faces: 'E' });
    lb.box(-L / 2 - 0.03, 0.7, s * 1.15 - 0.15, -L / 2 - 0.005, 1.2, s * 1.15 + 0.15, 0xff2a1a, { faces: 'W' });
  }
  const lamps = new THREE.Mesh(lb.build(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  group.add(lamps);
  group.visible = false;
  k.group.add(group);
  return { group, lamps, tris: b.triangles + lb.triangles + 4 };
}

interface Heli { group: THREE.Group; rotor: THREE.Mesh; tail: THREE.Mesh; strobe: THREE.Mesh; tris: number }

/** The police helicopter: a dark blue cabin with a yellow band, a tail boom and fin, skids, and its rotors, which turn. Its nose points along +x. */
function buildHeli(k: Build): Heli {
  const b = new GeoBuilder();
  const navy = 0x1f2c4d, band = 0xf0d21c;
  b.box(-1.6, -0.75, -0.72, 1.6, 0.85, 0.72, navy, { faces: 'NESWTB' });
  b.box(-1.62, -0.05, -0.73, 1.2, 0.2, 0.73, band, { faces: 'NSW' });
  b.quad([1.6, -0.75, -0.7], [1.6, -0.75, 0.7], [2.5, -0.25, 0.55], [2.5, -0.25, -0.55], [0.5, -0.86, 0], navy);
  b.quad([1.6, 0.85, 0.7], [1.6, 0.85, -0.7], [2.5, 0.1, -0.55], [2.5, 0.1, 0.55], [0.64, 0.77, 0], GLASS);
  for (const s of [-1, 1]) {
    b.tri([1.6, -0.75, s * 0.7], [2.5, -0.25, s * 0.55], [2.5, 0.1, s * 0.55], [0, 0, s], GLASS);
    b.tri([1.6, -0.75, s * 0.7], [2.5, 0.1, s * 0.55], [1.6, 0.85, s * 0.7], [0, 0, s], GLASS);
  }
  b.quad([2.5, -0.25, -0.55], [2.5, -0.25, 0.55], [2.5, 0.1, 0.55], [2.5, 0.1, -0.55], [1, 0, 0], navy);
  b.beam([-1.5, 0.35, 0], [-6.0, 0.55, 0], 0.26, 0.14, navy);
  b.box(-6.1, 0.4, -0.05, -5.3, 1.65, 0.05, navy, { faces: 'NESWT' });
  b.box(-5.95, 0.42, -0.9, -5.55, 0.5, 0.9, navy, { faces: 'NESWTB' });
  for (const s of [-1, 1]) {
    b.beam([-1.2, -1.35, s * 0.85], [1.4, -1.35, s * 0.85], 0.05, 0.05, 0x2b2c30);
    for (const x of [-0.8, 0.9]) b.beam([x, -1.35, s * 0.85], [x * 0.8, -0.75, s * 0.55], 0.04, 0.04, 0x2b2c30);
  }
  b.cyl(0.1, 0, 0.85, 1.15, 0.12, 0.1, 6, 0x2b2c30);
  const mat = k.mat.city();
  const body = new THREE.Mesh(b.build(), mat);
  const rb = new GeoBuilder();
  rb.box(-5.0, -0.02, -0.14, 5.0, 0.02, 0.14, 0x26272b, { faces: 'NESWTB' });
  rb.box(-0.14, -0.02, -5.0, 0.14, 0.02, 5.0, 0x26272b, { faces: 'NESWTB' });
  const rotor = new THREE.Mesh(rb.build(), mat);
  rotor.position.set(0.1, 1.2, 0);
  const tb = new GeoBuilder();
  tb.box(-0.06, -0.7, -0.02, 0.06, 0.7, 0.02, 0x26272b, { faces: 'NESWTB' });
  const tail = new THREE.Mesh(tb.build(), mat);
  tail.position.set(-5.7, 1.0, 0.12);
  const strobe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0xff2a24, toneMapped: false }));
  strobe.position.set(-0.4, -0.85, 0);
  const group = new THREE.Group();
  group.name = 'anfield-life-helicopter';
  group.add(body, rotor, tail, strobe);
  group.visible = false;
  k.group.add(group);
  return { group, rotor, tail, strobe, tris: b.triangles + rb.triangles + tb.triangles + 12 };
}

// ---------------------------------------------------------------------------
// Where people may walk: a grid of what is in the way, and fields to each place
// ---------------------------------------------------------------------------

/** The fine grid: half a unit to a cell, over the whole board. */
const FX0 = -104, FZ0 = -113, FN = 416, FM = 452;
/** The coarse grid the walks are found on: a unit to a cell. */
const CW = 208, CH = 226;
/** What a cell holds, as bits. */
const SOLID = 1, ROADWAY = 2, CLOSES = 4, ZEBRA = 8, HERO = 16, PARKED = 32, MEMORIAL = 64, LANE = 128;
const HARD = SOLID | ROADWAY | HERO | PARKED;
const blockedOpen = (c: number): boolean => (c & HARD) !== 0 || (c & (CLOSES | ZEBRA)) === CLOSES;
const blockedClosed = (c: number): boolean => (c & HARD) !== 0;
/** What is built counts as in the way between these heights: a kerb is stepped over, a canopy walked under. */
const BAND_LO = 0.18, BAND_HI = 1.4;
/** A route's samples are this far apart. */
const STEP = 0.5;

const fineAt = (x: number, z: number): number => {
  const ix = Math.floor((x - FX0) * 2), iz = Math.floor((z - FZ0) * 2);
  return ix < 0 || iz < 0 || ix >= FN || iz >= FM ? -1 : iz * FN + ix;
};
const coarseAt = (x: number, z: number): number => {
  const ix = Math.floor(x - FX0), iz = Math.floor(z - FZ0);
  return ix < 0 || iz < 0 || ix >= CW || iz >= CH ? -1 : iz * CW + ix;
};

/** Whether (x, z) is on a carriageway of the U of streets round the ground, or on one of the loops to turn in at their north ends. */
function carriageway(x: number, z: number): boolean {
  const half = W.width / 2, turn = W.walton - W.corner;
  if (z >= W.north && z <= turn && (Math.abs(x - W.west) <= half || Math.abs(x - W.east) <= half)) return true;
  if (Math.abs(z - W.walton) <= half && x >= W.west + W.corner && x <= W.east - W.corner) return true;
  for (const [cx, sx] of [[W.west + W.corner, -1], [W.east - W.corner, 1]] as const) {
    const dx = x - cx, dz = z - turn;
    if (dx * sx >= 0 && dz >= 0) {
      const r = Math.hypot(dx, dz);
      if (r >= W.corner - half && r <= W.corner + half) return true;
    }
  }
  for (const lx of [W.west, W.east]) if (Math.hypot(x - lx, z - (W.north - 5.5)) <= 10.5) return true;
  return false;
}

/** Where the grass is, for walks that keep to the paths where they can: the park, but for its path along the railings, and the avenue's lawn. */
function grass(x: number, z: number): boolean {
  if (x >= PARK.x0 && x <= PARK.x1 && z >= PARK.z0 && z <= PARK.z1) {
    const pathZ = PARK.z1 - 3.6 - 0.8 * Math.sin((x - PARK.x0 - 3) / 14);
    if (Math.abs(z - pathZ) < 1.4) return false;
    if (z > pathZ && [-50, 6, 50].some((g) => Math.abs(x - g) < 1.2)) return false;
    return true;
  }
  return x >= AVENUE.x0 + 0.6 && x <= AVENUE.x1 - 11.2 && z >= AVENUE.z0 + 2 && z <= 58;
}

/** The coach's way along Anfield Road, its turn into the players' yard, and where it stands in the yard. Nobody lingers in it, and whoever crosses it waits for the coach. */
function coachWay(x: number, z: number): boolean {
  if (x >= -60 && x <= ROAD_AREA.x1 + 1 && Math.abs(z - COACH_Z) <= 2.3) return true;
  if (x >= -63 && x <= -45 && z >= COACH_Z - 2.3 && z <= ROAD_AREA.z1 + 0.5) return true;
  return x >= -68 && x <= -51.5 && z >= ROAD_AREA.z1 && z <= ENTRANCE.z + 5.5;
}

interface Box { x0: number; z0: number; x1: number; z1: number }

/** Lays everything built that stands at a person's height onto the grid, from the triangles themselves. */
function rasterize(cells: Uint8Array, pos: readonly number[], from: number, to: number): void {
  const mark = (x: number, z: number): void => {
    const i = fineAt(x, z);
    if (i >= 0) cells[i] |= SOLID;
  };
  const line = (ax: number, az: number, bx: number, bz: number): void => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
    for (let s = 0; s <= n; s++) mark(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n);
  };
  for (let t = from; t + 8 < to; t += 9) {
    const ay = pos[t + 1], by = pos[t + 4], cy = pos[t + 7];
    const y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy);
    if (y1 < BAND_LO || y0 > BAND_HI) continue;
    const ax = pos[t], az = pos[t + 2], bx = pos[t + 3], bz = pos[t + 5], cx = pos[t + 6], cz = pos[t + 8];
    const area2 = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(area2) < 0.01) {
      // an upright face: its foot on the plan
      line(ax, az, bx, bz);
      line(bx, bz, cx, cz);
      line(cx, cz, ax, az);
      continue;
    }
    // a face over the ground: the cells it covers where it is at a person's height
    const ix0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - FX0) * 2)), ix1 = Math.min(FN - 1, Math.floor((Math.max(ax, bx, cx) - FX0) * 2));
    const iz0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - FZ0) * 2)), iz1 = Math.min(FM - 1, Math.floor((Math.max(az, bz, cz) - FZ0) * 2));
    for (let iz = iz0; iz <= iz1; iz++) {
      const pz = FZ0 + (iz + 0.5) * 0.5;
      for (let ix = ix0; ix <= ix1; ix++) {
        const px = FX0 + (ix + 0.5) * 0.5;
        const w0 = ((bx - px) * (cz - pz) - (cx - px) * (bz - pz)) / area2;
        const w1 = ((cx - px) * (az - pz) - (ax - px) * (cz - pz)) / area2;
        const w2 = 1 - w0 - w1;
        if (w0 < -0.05 || w1 < -0.05 || w2 < -0.05) continue;
        const y = w0 * ay + w1 * by + w2 * cy;
        if (y >= BAND_LO && y <= BAND_HI) cells[iz * FN + ix] |= SOLID;
      }
    }
    if (y0 >= BAND_LO && y1 <= BAND_HI) {
      line(ax, az, bx, bz);
      line(bx, bz, cx, cz);
      line(cx, cz, ax, az);
    }
  }
}

function disc(cells: Uint8Array, x: number, z: number, r: number, bit: number): void {
  for (let iz = Math.floor((z - r - FZ0) * 2); iz <= Math.floor((z + r - FZ0) * 2); iz++) {
    for (let ix = Math.floor((x - r - FX0) * 2); ix <= Math.floor((x + r - FX0) * 2); ix++) {
      if (ix < 0 || iz < 0 || ix >= FN || iz >= FM) continue;
      const px = FX0 + (ix + 0.5) * 0.5, pz = FZ0 + (iz + 0.5) * 0.5;
      if (Math.hypot(px - x, pz - z) <= r + 0.18) cells[iz * FN + ix] |= bit;
    }
  }
}

function fillBox(cells: Uint8Array, b: Box, bit: number): void {
  for (let iz = Math.max(0, Math.floor((b.z0 - FZ0) * 2)); iz <= Math.min(FM - 1, Math.floor((b.z1 - FZ0) * 2)); iz++) {
    for (let ix = Math.max(0, Math.floor((b.x0 - FX0) * 2)); ix <= Math.min(FN - 1, Math.floor((b.x1 - FX0) * 2)); ix++) cells[iz * FN + ix] |= bit;
  }
}

/** The fine grid of the whole tile as it stands. */
function buildGrid(k: Build, mine: Box[]): Uint8Array {
  const cells = new Uint8Array(FN * FM);
  // what is built, by every file; the street lamps and the trees; and this file's own matchday things
  rasterize(cells, k.b.added.pos, 0, k.b.added.pos.length);
  for (const l of k.lamps ?? []) disc(cells, l.x, l.z, 0.3, SOLID);
  for (const t of k.trees ?? []) disc(cells, t.x, t.z, 0.48 * t.s + 0.1, SOLID);
  // in development: whether anything another file built stands where one of this file's matchday things goes
  if (import.meta.env.DEV) {
    for (const b of mine) {
      let hit = 0;
      for (let iz = Math.max(0, Math.floor((b.z0 + 0.3 - FZ0) * 2)); iz <= Math.min(FM - 1, Math.floor((b.z1 - 0.3 - FZ0) * 2)); iz++) {
        for (let ix = Math.max(0, Math.floor((b.x0 + 0.3 - FX0) * 2)); ix <= Math.min(FN - 1, Math.floor((b.x1 - 0.3 - FX0) * 2)); ix++) if (cells[iz * FN + ix] & SOLID) hit++;
      }
      if (hit > 0) console.warn(`Anfield: life.ts: something is built where a matchday thing stands, at ${b.x0.toFixed(1)}..${b.x1.toFixed(1)}, ${b.z0.toFixed(1)}..${b.z1.toFixed(1)} (${hit} cells).`);
    }
  }
  for (const b of mine) fillBox(cells, b, SOLID);
  for (const [x, z] of PARKING) fillBox(cells, { x0: x - 3.8, z0: z - 1.6, x1: x + 3.8, z1: z + 1.6 }, PARKED);
  for (const h of HERO_SPOTS) disc(cells, h.x, h.z, 6.2, HERO);
  for (const t of MEMORIALS) disc(cells, t.x, t.z, 3.9, MEMORIAL);
  for (let iz = 0; iz < FM; iz++) {
    const z = FZ0 + (iz + 0.5) * 0.5;
    for (let ix = 0; ix < FN; ix++) {
      const x = FX0 + (ix + 0.5) * 0.5, i = iz * FN + ix;
      if (carriageway(x, z)) {
        cells[i] |= z > POLICE_Z + 1.6 ? CLOSES : ROADWAY;
        if (Math.abs(z - W.walton) <= W.width / 2 && CROSSINGS.some((c) => Math.abs(x - c.x) <= c.half - 0.1)) cells[i] |= ZEBRA;
      }
      if (coachWay(x, z)) cells[i] |= LANE;
    }
  }
  return cells;
}

/** How dear each coarse cell is to walk across, by tenths: 0 where nobody can go with the road open. */
function walkCosts(cells: Uint8Array): Uint8Array {
  const cost = new Uint8Array(CW * CH);
  for (let cz = 0; cz < CH; cz++) {
    for (let cx = 0; cx < CW; cx++) {
      const a = cz * 2 * FN + cx * 2;
      const c0 = cells[a], c1 = cells[a + 1], c2 = cells[a + FN], c3 = cells[a + FN + 1];
      if (blockedOpen(c0) || blockedOpen(c1) || blockedOpen(c2) || blockedOpen(c3)) continue;
      const any = c0 | c1 | c2 | c3;
      let k = 10;
      if (any & LANE) k = 36;
      else if (any & MEMORIAL) k = 13;
      if (grass(FX0 + cx + 0.5, FZ0 + cz + 0.5)) k = Math.max(k, 17);
      cost[cz * CW + cx] = k;
    }
  }
  // a little dearer beside anything in the way, so that walks keep off walls where there is room
  const out = cost.slice();
  for (let cz = 1; cz < CH - 1; cz++) {
    for (let cx = 1; cx < CW - 1; cx++) {
      const i = cz * CW + cx;
      if (!cost[i]) continue;
      if (!cost[i - 1] || !cost[i + 1] || !cost[i - CW] || !cost[i + CW] || !cost[i - CW - 1] || !cost[i - CW + 1] || !cost[i + CW - 1] || !cost[i + CW + 1]) out[i] = Math.min(60, cost[i] + 5);
    }
  }
  return out;
}

const N8: [number, number, number][] = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
const FAR = 0xffffffff;

/** How far it is from every coarse cell to the nearest seed, walking: Dial's buckets, since every step costs a whole number. */
function field(cost: Uint8Array, seeds: number[]): Uint32Array {
  const D = new Uint32Array(CW * CH).fill(FAR);
  const buckets: number[][] = [];
  for (let i = 0; i < 128; i++) buckets.push([]);
  let pending = 0;
  for (const s of seeds) {
    if (!cost[s] || D[s] === 0) continue;
    D[s] = 0;
    buckets[0].push(s);
    pending++;
  }
  for (let cur = 0; pending > 0; cur++) {
    const bk = buckets[cur & 127];
    while (bk.length) {
      const c = bk.pop()!;
      pending--;
      if (D[c] !== cur) continue;
      const cx = c % CW, cz = (c / CW) | 0;
      for (const [dx, dz, w] of N8) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= CW || nz >= CH) continue;
        const n = nz * CW + nx;
        if (!cost[n]) continue;
        if (dx && dz && (!cost[cz * CW + nx] || !cost[nz * CW + cx])) continue;
        const nd = cur + Math.round((w * cost[n]) / 10);
        if (nd < D[n]) {
          D[n] = nd;
          buckets[nd & 127].push(n);
          pending++;
        }
      }
    }
  }
  return D;
}

/** A walk, sampled every STEP along its middle, with the room it has on either side as the road is open and as it is closed. */
interface Route {
  key: string;
  n: number;
  L: number;
  x: Float32Array;
  z: Float32Array;
  tx: Float32Array;
  tz: Float32Array;
  lo: Float32Array;
  hi: Float32Array;
  lo2: Float32Array;
  hi2: Float32Array;
  /** The zebra it crosses Walton Breck Road on, if any, and the stretch of it that is on the carriageway. */
  zebra: number;
  za: number;
  zb: number;
  /** Where it crosses the coach's way, if it does: the stretch, and how far east that is. */
  la: number;
  lb: number;
  lx: number;
  /** How many walk it now, for the console. */
  target: number;
}

// ---------------------------------------------------------------------------
// The places people come from and go to
// ---------------------------------------------------------------------------

/** Where people come onto the tile and leave it: the side streets opposite the Kop, both ends of Walton Breck Road, Alroy and Skerries Roads, and the park. */
const SOURCES = [
  { id: 'side street west', x: -58.5, z: 112.6, w: 1.0 },
  { id: 'side street middle', x: -2, z: 112.6, w: 1.3 },
  { id: 'side street east', x: 59.5, z: 112.6, w: 1.0 },
  { id: 'Walton Breck Road west', x: -103.6, z: 97, w: 0.9 },
  { id: 'Walton Breck Road east', x: 103.6, z: 95, w: 0.9 },
  { id: 'Alroy Road', x: -103.6, z: 12, w: 2.2 },
  { id: 'Alroy Road north', x: -103.6, z: -62, w: 1.6 },
  { id: 'Skerries Road', x: 103.6, z: 1, w: 2.6 },
  { id: 'Skerries Road north', x: 103.6, z: -90, w: 1.6 },
  { id: 'Stanley Park west', x: -50, z: -112.6, w: 0.55 },
  { id: 'Stanley Park middle', x: 6, z: -112.6, w: 0.45 },
  { id: 'Stanley Park east', x: 50, z: -112.6, w: 0.5 },
  { id: 'Stanley Park far east', x: 72, z: -112.6, w: 0.55 },
];

type Seg = [number, number, number, number];
interface Target { id: string; segs?: Seg[]; ring?: [number, number, number]; stand?: string; face?: [number, number] }

/** The turnstiles of each stand, along its back wall, and the places people stop at. */
const TARGETS: Target[] = [
  { id: 'kop-west', stand: 'kop', segs: [[-23, KOP_BACK + 0.6, -5, KOP_BACK + 0.6]] },
  { id: 'kop-east', stand: 'kop', segs: [[12, KOP_BACK + 0.6, 45, KOP_BACK + 0.6]] },
  { id: 'main-avenue', stand: 'main', segs: [[PODIUM - 0.5, -43, PODIUM - 0.5, -23], [PODIUM - 0.5, 8, PODIUM - 0.5, 44], [STAIRS - 0.45, -3.4, STAIRS - 0.45, 3.4]] },
  { id: 'main-square', stand: 'main', segs: [[-57, MAIN_END + 0.6, -24, MAIN_END + 0.6]] },
  { id: 'dalglish', stand: 'dalglish', segs: [[DAL_BACK + 1.8, -38, DAL_BACK + 1.8, 35]] },
  { id: 'anfield-road', stand: 'anfield-road', segs: [[-6, ARS_BACK - 0.65, 10, ARS_BACK - 0.65], [31, ARS_BACK - 0.65, 55, ARS_BACK - 0.65]] },
  { id: 'away-end', stand: 'away', segs: [[-33, ARS_BACK - 0.65, -26, ARS_BACK - 0.65]] },
  { id: 'shankly', ring: [SHANKLY.x, SHANKLY.z, 3.1], face: [SHANKLY.x, SHANKLY.z] },
  { id: 'albert', segs: [[ALBERT.x1 + 1.0, ALBERT.z0 + 1.2, ALBERT.x1 + 1.0, ALBERT.z1 - 1.0]] },
  { id: 'store', segs: [[STORE_DOOR.x - 1.1, STORE_DOOR.z - 1.0, STORE_DOOR.x + 1.1, STORE_DOOR.z - 1.0]] },
  { id: 'paisley', ring: [PAISLEY.x, PAISLEY.z, 2.7], face: [PAISLEY.x, PAISLEY.z] },
  { id: 'museum', segs: [[MUSEUM.x - 1.4, KOP_BACK + 0.9, MUSEUM.x + 1.4, KOP_BACK + 0.9]] },
];
const TARGET_INDEX = new Map(TARGETS.map((t, i) => [t.id, i]));
const T = (id: string): number => TARGET_INDEX.get(id)!;

/** Who goes where on a matchday, by share. */
const ARRIVALS: [string, number][] = [['kop-west', 0.11], ['kop-east', 0.2], ['main-avenue', 0.1], ['main-square', 0.18], ['dalglish', 0.2], ['anfield-road', 0.09], ['shankly', 0.07], ['albert', 0.03], ['store', 0.02]];
const LEAVERS: [string, number][] = [['kop-west', 0.14], ['kop-east', 0.23], ['main-avenue', 0.13], ['main-square', 0.2], ['dalglish', 0.19], ['anfield-road', 0.11]];
const VISITS: [string, number][] = [['shankly', 0.34], ['paisley', 0.18], ['store', 0.3], ['museum', 0.18]];

// ---------------------------------------------------------------------------
// The life itself
// ---------------------------------------------------------------------------

/** What a figure is doing. */
const OFF = 0, WALK = 1, WAIT = 2, CROSS = 3, IDLE = 4, LEG = 5, MOUNT = 6, LANEWAIT = 7, FOLLOW = 8, ROLE = 9, QUEUE = 10, PLAY = 11;
/** What a figure does when it reaches the end of its walk. */
const END_VANISH = 0, END_IDLE = 1, END_QUEUE = 2;
/** What a figure does after standing a while: go to a stand, go back the way it came, or vanish where it stands (into a door). */
const THEN_STAND = 0, THEN_BACK = 1, THEN_VANISH = 2, THEN_RIDE = 3;

type Kind = 'home' | 'away' | 'visitor' | 'local' | 'steward' | 'police' | 'chef' | 'guide' | 'band' | 'kid' | 'seller';

interface Role { kind: Kind; x: number; z: number; fx: number; fz: number; when: (d: Day) => boolean; y?: number; anim?: 'stand' | 'chat' | 'pub' | 'dance' | 'wave' | 'serve' | 'phone'; slot: number }

/** The day as this file needs it, worked out from what the director says. */
interface Day {
  part: DayInfo['part'];
  t: number;
  /** How long this part of the day lasts: 0 for the match, which the match times itself. */
  length: number;
  phase: DayInfo['phase'];
  road: DayInfo['road'];
  big: boolean;
  matchday: boolean;
  fanzone: boolean;
}

export function createLife(k: Build): Life {
  let life: { day(d: DayInfo): void; update(dt: number, time: number, night: number): void } | null = null;
  try {
    life = start(k);
  } catch (e) {
    console.error('Anfield: life.ts could not build the streets, which stay empty.', e);
  }
  let broken = false;
  return {
    day(d) {
      if (life && !broken) life.day(d);
    },
    update(dt, time, night) {
      if (!life || broken) return;
      try {
        life.update(dt, time, night);
      } catch (e) {
        broken = true;
        console.error('Anfield: life.ts stopped after an error, and the streets are left as they are.', e);
      }
    },
  };
}

function start(k: Build): { day(d: DayInfo): void; update(dt: number, time: number, night: number): void } {
  const R = rng(0x1e4f1d);
  const rr = (a: number, b: number): number => a + (b - a) * R();
  const pick = (odds: readonly number[]): number => {
    let t = R() * odds.reduce((a, b) => a + b, 0);
    for (let i = 0; i < odds.length; i++) if ((t -= odds[i]) < 0) return i;
    return odds.length - 1;
  };
  const any = <X,>(list: readonly X[]): X => list[Math.floor(R() * list.length) % list.length];

  // --- the palette, which the visitors' colours change from day to day ---
  const palette = PALETTE.map((c) => new THREE.Color(c));
  const material = lifeMaterial(k, palette);

  // --- the figures and animals ---
  const fig = makePack(k, figureShape(), MAX, material, 'figures');
  const flags = makePack(k, flagShape(), 96, material, 'flags');
  const horses = makePack(k, horseShape(), 4, material, 'horses');
  const dogs = makePack(k, dogShape(), 4, material, 'dogs');
  const gullPack = makePack(k, gullShape(), 10, material, 'gulls');
  const racks = makePack(k, rackShape(), 5, material, 'scarves');
  const ballPack = makePack(k, ballShape(), 1, material, 'ball');

  // --- the matchday's things: vans, stalls, kiosks and police vans; the police line; the fan zone; the bus stop ---
  const sheet = letteringSheet();
  const plainMat = k.mat.city(), letterMat = k.mat.prop({ map: sheet });
  const group = (name: string, b: GeoBuilder, t: GeoBuilder): THREE.Group => {
    const g = new THREE.Group();
    g.name = `anfield-life-${name}`;
    if (b.triangles) {
      const mesh = new THREE.Mesh(b.build(), plainMat);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    if (t.triangles) g.add(new THREE.Mesh(t.build(), letterMat));
    g.visible = false;
    k.group.add(g);
    return g;
  };
  /** Footprints of what this file puts down, which nobody walks through. */
  const mine: Box[] = [];
  const foot = (x: number, z: number, yaw: number, hl: number, hw: number, pad = 0.3): void => {
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    const ex = hl * c + hw * s + pad, ez = hl * s + hw * c + pad;
    mine.push({ x0: x - ex, z0: z - ez, x1: x + ex, z1: z + ez });
  };
  const FC = FORECOURT_LINE();
  const mdB = new GeoBuilder(), mdT = new GeoBuilder();
  // burger vans: on the forecourt by its east gate, at the east side of Paisley Square, clear of its place for a hero, and on
  // Anfield Road against the stand
  const vans: { x: number; z: number; yaw: number }[] = [
    { x: 61.5, z: FC.rail - 2.6, yaw: Math.PI },
    { x: SQUARE.x0 + 4.6, z: 65.5, yaw: -Math.PI / 2 },
    { x: -12.2, z: ARS_BACK - 1.8, yaw: Math.PI },
  ];
  for (const v of vans) {
    burgerVan(mdB, mdT, v.x, v.z, v.yaw);
    foot(v.x, v.z, v.yaw, m(2.7), m(1.15));
  }
  // scarf stalls: on the forecourt by its railings, in Paisley Square, and on the park side of Anfield Road; a fourth on the big days
  const stalls: { x: number; z: number; yaw: number; big?: boolean }[] = [
    { x: 25, z: FC.rail - 1.4, yaw: Math.PI },
    { x: -58.6, z: 61.5, yaw: Math.PI / 2 },
    { x: 11.2, z: ROAD_AREA.z0 + 2.1, yaw: 0 },
    { x: 41.5, z: FC.rail - 1.4, yaw: Math.PI, big: true },
  ];
  const bigB = new GeoBuilder(), bigT = new GeoBuilder();
  for (const s of stalls) {
    stall(s.big ? bigB : mdB, s.big ? bigT : mdT, s.x, s.z, s.yaw);
    foot(s.x, s.z, s.yaw, m(1.4), m(0.6));
  }
  // programme kiosks: on the forecourt by its east gate, and on 97 Avenue
  const kiosks: { x: number; z: number; yaw: number }[] = [
    { x: 68.2, z: FC.rail - 1.2, yaw: Math.PI },
    { x: AVENUE.x1 - 5.4, z: 53, yaw: Math.PI / 2 },
  ];
  for (const q of kiosks) {
    kiosk(mdB, mdT, q.x, q.z, q.yaw);
    foot(q.x, q.z, q.yaw, m(0.9), m(0.7));
  }
  // police vans, off the carriageway: on the park side of Anfield Road, and in Paisley Square
  const policeLamps: V3[] = [];
  // (the one in the square stands clear of the foot of the Main Stand's broad stair, which comes down at the square's west side)
  for (const [x, z, yaw] of [[-64, ROAD_AREA.z0 + 1.5, 0], [-49, SQUARE.z0 + 3.1, 0]] as const) {
    policeLamps.push(...policeVan(mdB, mdT, x, z, yaw));
    foot(x, z, yaw, m(3.1), m(1.05));
  }
  const matchdayThings = group('matchday', mdB, mdT);
  const bigThings = group('big-day', bigB, bigT);
  // the police lines: a barrier across the lane into the closed road while it is shut, and across the lane out of it once it is clear
  const inB = new GeoBuilder(), inT = new GeoBuilder(), outB = new GeoBuilder(), outT = new GeoBuilder();
  const lineZ = POLICE_Z + 0.55;
  for (const sx of [W.west, W.east]) {
    // traffic keeps left: going south, the lane on the west street is its east half, and on the east street too
    barrier(inB, inT, sx + 0.2, sx + W.width / 2 - 0.2, lineZ);
    barrier(outB, outT, sx - W.width / 2 + 0.2, sx - 0.2, lineZ);
  }
  const lineIn = group('police-line-in', inB, inT), lineOut = group('police-line-out', outB, outT);
  // the fan zone, against the Anfield Road Stand's back, clear of the coach's way
  const fzB = new GeoBuilder(), fzT = new GeoBuilder();
  const FZ = { x0: 15, x1: 19.4, zb: ARS_BACK - 0.35, bar: [24.6, 28.2] as [number, number] };
  const stageLights = fanZone(fzB, fzT, FZ.x0, FZ.x1, FZ.zb, FZ.bar);
  mine.push({ x0: FZ.x0 - m(1.5), z0: FZ.zb - m(3.1) - 0.5, x1: FZ.x1 + m(1.5), z1: FZ.zb + 0.2 });
  mine.push({ x0: FZ.bar[0] - 0.3, z0: FZ.zb - m(3.4) - 0.3, x1: FZ.bar[1] + 0.3, z1: FZ.zb + 0.2 });
  const fanZoneThings = group('fan-zone', fzB, fzT);
  // the bus stop on Walton Breck Road, for good, built into the tile
  const BUS = { x: 31, z: W.walton + W.width / 2 + W.sidewalk - 0.55 };
  const mineFrom = k.b.triangles;
  busStop(k.b, BUS.x, BUS.z);
  const mineTo = k.b.triangles;

  // --- the scarf racks of the stalls ---
  stalls.forEach((s, i) => {
    const [fx, fz] = facing(s.yaw);
    place(racks.mat, i, s.x, 0, s.z, fx, fz, 1);
  });

  // --- lamps that shine or blink: on the police vans, the fan zone's stage, the stalls ---
  const glowGeo = new THREE.BoxGeometry(1, 1, 1);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glowCount = policeLamps.length + stageLights.length;
  const glows = new THREE.InstancedMesh(glowGeo, glowMat, Math.max(1, glowCount));
  glows.name = 'anfield-life-lamps';
  glows.frustumCulled = false;
  glows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gs = new THREE.Vector3(), gp = new THREE.Vector3(), gc = new THREE.Color();
  const setGlow = (i: number, at: V3, size: V3, color: number | null): void => {
    gp.set(at[0], at[1], at[2]);
    if (color === null) gs.set(0, 0, 0);
    else gs.set(size[0], size[1], size[2]);
    gm.compose(gp, gq, gs);
    glows.setMatrixAt(i, gm);
    glows.setColorAt(i, gc.set(color ?? 0));
  };
  for (let i = 0; i < glowCount; i++) setGlow(i, [0, 0, 0], [0, 0, 0], null);
  k.group.add(glows);

  // --- the coach, the helicopter, red smoke for the big days ---
  const coach = buildCoach(k);
  const heli = buildHeli(k);
  const smoke = new Smoke(k.mat.prop({ vertexColors: false, color: 0xe2474f }), 260);
  /** Flares held up in the crowd on Walton Breck Road on the big days: puffs owed. */
  let flareDebt = 0;
  smoke.mesh.name = 'anfield-life-smoke';
  k.group.add(smoke.mesh);

  const builtTris = fig.tris + flags.tris + horses.tris + dogs.tris + gullPack.tris + racks.tris + ballPack.tris;
  const propTris = mdB.triangles + mdT.triangles + bigB.triangles + bigT.triangles + inB.triangles + inT.triangles + outB.triangles + outT.triangles + fzB.triangles + fzT.triangles + (mineTo - mineFrom) + coach.tris + heli.tris;

  // ===========================================================================
  // What is worked out on the first frame, once everything else stands
  // ===========================================================================

  let cells: Uint8Array = new Uint8Array(0);
  let costs: Uint8Array = new Uint8Array(0);
  const fields: (Uint32Array | null)[] = TARGETS.map(() => null);
  const routes: Route[] = [];
  const routeKeys = new Map<string, number>();
  /** For each target, the walks to it from each source that reaches it, and how likely each is. */
  const feeders: { route: number; w: number; source: number; L: number }[][] = TARGETS.map(() => []);
  let ready = false;
  const fieldOf = (t: number): Uint32Array => {
    let f = fields[t];
    if (!f) {
      const seeds: number[] = [];
      const tg = TARGETS[t];
      // each point of the target, or the nearest cell to it that can be walked to, if a wall shares its cell
      const seed = (x: number, z: number): void => {
        let best = -1, bd = 1e9;
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            const c = coarseAt(x + dx, z + dz);
            if (c < 0 || !costs[c]) continue;
            const cx = FX0 + (c % CW) + 0.5, cz = FZ0 + ((c / CW) | 0) + 0.5, d = Math.hypot(cx - x, cz - z);
            if (d < bd) {
              bd = d;
              best = c;
            }
          }
        }
        if (best >= 0 && bd < 1.8 && !seeds.includes(best)) seeds.push(best);
      };
      for (const [x0, z0, x1, z1] of tg.segs ?? []) {
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5));
        for (let i = 0; i <= n; i++) seed(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
      }
      if (tg.ring) {
        const [cx, cz, r] = tg.ring;
        for (let a = 0; a < 64; a++) seed(cx + Math.cos((a / 64) * Math.PI * 2) * r, cz + Math.sin((a / 64) * Math.PI * 2) * r);
      }
      if (!seeds.length && import.meta.env.DEV) console.warn(`Anfield: life.ts finds no way to ${tg.id}.`);
      f = field(costs, seeds);
      fields[t] = f;
    }
    return f;
  };

  const blockedAt = (x: number, z: number, closed: boolean): boolean => {
    const i = fineAt(x, z);
    if (i < 0) return true;
    return closed ? blockedClosed(cells[i]) : blockedOpen(cells[i]);
  };
  const cellAt = (x: number, z: number): number => {
    const i = fineAt(x, z);
    return i < 0 ? SOLID : cells[i];
  };

  /** Whether a straight line is clear with the road open, with room either side, and crosses the coach's way only straight across it. */
  const clear = (ax: number, az: number, bx: number, bz: number, room = 0.3): boolean => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 1e-6) return true;
    const n = Math.max(1, Math.ceil(len / 0.45)), nx = (-dz / len) * room, nz = (dx / len) * room;
    const across = Math.abs(dz) > Math.abs(dx) * 1.4;
    for (let i = 0; i <= n; i++) {
      const x = ax + (dx * i) / n, z = az + (dz * i) / n;
      if (blockedAt(x, z, false) || blockedAt(x + nx, z + nz, false) || blockedAt(x - nx, z - nz, false)) return false;
      if (!across && i > 0 && i < n && cellAt(x, z) & LANE) return false;
    }
    return true;
  };

  /** A walk from (sx, sz) to a target, along its field, pulled straight, rounded at its corners and sampled with its room. */
  const makeRoute = (sx: number, sz: number, target: number, key: string): number => {
    const known = routeKeys.get(key);
    if (known !== undefined) return known;
    const D = fieldOf(target);
    let c = coarseAt(sx, sz);
    if (c < 0 || D[c] === FAR) {
      // start from the nearest cell that has a way, within a few units
      let best = -1, bd = 1e9;
      const cx0 = Math.floor(sx - FX0), cz0 = Math.floor(sz - FZ0);
      for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
        const x = cx0 + dx, z = cz0 + dz;
        if (x < 0 || z < 0 || x >= CW || z >= CH) continue;
        const i = z * CW + x;
        if (D[i] !== FAR && dx * dx + dz * dz < bd) {
          bd = dx * dx + dz * dz;
          best = i;
        }
      }
      if (best < 0) {
        routeKeys.set(key, -1);
        return -1;
      }
      c = best;
    }
    const pts: [number, number][] = [[sx, sz]];
    for (let guard = 0; D[c] > 0 && guard < 4000; guard++) {
      const cx = c % CW, cz = (c / CW) | 0;
      let best = -1, bd = D[c];
      for (const [dx, dz] of N8) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= CW || nz >= CH) continue;
        const n = nz * CW + nx;
        if (!costs[n]) continue;
        if (dx && dz && (!costs[cz * CW + nx] || !costs[nz * CW + cx])) continue;
        if (D[n] < bd) {
          bd = D[n];
          best = n;
        }
      }
      if (best < 0) break;
      c = best;
      pts.push([FX0 + (c % CW) + 0.5, FZ0 + ((c / CW) | 0) + 0.5]);
    }
    if (pts.length < 2) pts.push([pts[0][0] + 0.01, pts[0][1]]);
    // pulled straight where the way is clear: from each corner, as far on as a clear line reaches, found by galloping
    // ahead and then halving back
    const pulled: [number, number][] = [pts[0]];
    const sees = (a: number, b: number): boolean => clear(pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
    for (let i = 0; i < pts.length - 1; ) {
      let lo = i + 1, step = 1;
      while (lo + step < pts.length && step <= 32 && sees(i, lo + step)) {
        lo += step;
        step *= 2;
      }
      let hi = Math.min(lo + step, pts.length - 1);
      if (hi > lo && sees(i, hi)) lo = hi;
      else {
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (sees(i, mid)) lo = mid;
          else hi = mid;
        }
      }
      pulled.push(pts[lo]);
      i = lo;
    }
    // rounded at the corners
    const round: [number, number][] = [pulled[0]];
    for (let i = 1; i < pulled.length - 1; i++) {
      const [ax, az] = pulled[i - 1], [vx, vz] = pulled[i], [bx, bz] = pulled[i + 1];
      const la = Math.hypot(ax - vx, az - vz), lb = Math.hypot(bx - vx, bz - vz);
      const cut = Math.min(1.8, la * 0.45, lb * 0.45);
      if (cut < 0.05) {
        round.push([vx, vz]);
        continue;
      }
      const p1 = [vx + ((ax - vx) * cut) / la, vz + ((az - vz) * cut) / la], p2 = [vx + ((bx - vx) * cut) / lb, vz + ((bz - vz) * cut) / lb];
      for (let s = 0; s <= 6; s++) {
        const t = s / 6, u = 1 - t;
        round.push([u * u * p1[0] + 2 * u * t * vx + t * t * p2[0], u * u * p1[1] + 2 * u * t * vz + t * t * p2[1]]);
      }
    }
    round.push(pulled[pulled.length - 1]);
    // sampled every STEP
    const xs: number[] = [round[0][0]], zs: number[] = [round[0][1]];
    let carry = 0;
    for (let i = 0; i + 1 < round.length; i++) {
      const [ax, az] = round[i], [bx, bz] = round[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      let d = STEP - carry;
      while (d <= len) {
        xs.push(ax + ((bx - ax) * d) / len);
        zs.push(az + ((bz - az) * d) / len);
        d += STEP;
      }
      carry = len - (d - STEP);
    }
    const last = round[round.length - 1];
    if (Math.hypot(xs[xs.length - 1] - last[0], zs[zs.length - 1] - last[1]) > 0.05) {
      xs.push(last[0]);
      zs.push(last[1]);
    }
    const n = xs.length;
    if (n < 2) {
      routeKeys.set(key, -1);
      return -1;
    }
    const r: Route = {
      key, n, L: 0, x: new Float32Array(xs), z: new Float32Array(zs), tx: new Float32Array(n), tz: new Float32Array(n),
      lo: new Float32Array(n), hi: new Float32Array(n), lo2: new Float32Array(n), hi2: new Float32Array(n),
      zebra: -1, za: 0, zb: 0, la: -1, lb: -1, lx: 0, target,
    };
    // its way at each sample; its length counts every sample as STEP on, the last a hair short of it
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      const dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], l = Math.hypot(dx, dz) || 1;
      r.tx[i] = dx / l;
      r.tz[i] = dz / l;
    }
    r.L = (n - 1) * STEP;
    // the room either side, open and closed
    const rawLo = new Float32Array(n), rawHi = new Float32Array(n), rawLo2 = new Float32Array(n), rawHi2 = new Float32Array(n);
    let cx = 0, cz = 0, nx = 0, nz = 0, onLane = false, closed = false;
    const free = (o: number): boolean => {
      const c = cellAt(cx + nx * o, cz + nz * o);
      if (closed ? blockedClosed(c) : blockedOpen(c)) return false;
      return onLane || !(c & LANE);
    };
    let lo = 0, hi = 0;
    const scan = (cap: number): void => {
      let mid = 0;
      if (!free(0)) {
        mid = NaN;
        for (let o = 0.4; o <= cap; o += 0.4) {
          if (free(o)) {
            mid = o;
            break;
          }
          if (free(-o)) {
            mid = -o;
            break;
          }
        }
      }
      lo = hi = 0;
      if (Number.isNaN(mid)) return;
      lo = hi = mid;
      while (lo - 0.4 >= -cap && free(lo - 0.4)) lo -= 0.4;
      while (hi + 0.4 <= cap && free(hi + 0.4)) hi += 0.4;
    };
    for (let i = 0; i < n; i++) {
      cx = r.x[i];
      cz = r.z[i];
      nx = r.tz[i];
      nz = -r.tx[i];
      onLane = (cellAt(cx, cz) & LANE) !== 0;
      const nearRoad = cz > W.walton - W.width / 2 - W.sidewalk - 3 && cz < W.walton + W.width / 2 + W.sidewalk + 3;
      const cap = nearRoad ? 10 : 4.5;
      closed = false;
      scan(cap);
      rawLo[i] = lo;
      rawHi[i] = hi;
      // the road closes only south of the police lines: elsewhere the room is the same either way
      if (cz > POLICE_Z - cap - 1) {
        closed = true;
        scan(cap);
      }
      rawLo2[i] = lo;
      rawHi2[i] = hi;
    }
    // narrowed a little ahead of anything in the way, so that people step round it in time
    for (let i = 0; i < n; i++) {
      for (const [src, srcH, dLo, dHi] of [[rawLo, rawHi, r.lo, r.hi], [rawLo2, rawHi2, r.lo2, r.hi2]] as const) {
        let lo = -1e9, hi = 1e9;
        for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) {
          lo = Math.max(lo, src[j]);
          hi = Math.min(hi, srcH[j]);
        }
        if (lo > hi) {
          lo = src[i];
          hi = srcH[i];
        }
        lo += 0.22;
        hi -= 0.22;
        if (lo > hi) lo = hi = (lo + hi) / 2;
        dLo[i] = lo;
        dHi[i] = hi;
      }
    }
    // where it crosses Walton Breck Road on a zebra: a stretch on the carriageway that runs over a zebra, and is not where the
    // walk begins (as a walk off the closed road does)
    let a = -1, b = -1;
    for (let i = 0; i < n; i++) {
      const c = cellAt(r.x[i], r.z[i]);
      if (c & CLOSES) {
        if (a < 0) a = i;
        b = i;
      } else if (a >= 0) {
        let zebra = 0;
        for (let j = a; j <= b; j++) if (cellAt(r.x[j], r.z[j]) & ZEBRA) zebra++;
        if (a > 0 && zebra * 2 >= b - a + 1) break;
        a = b = -1;
      }
    }
    if (a > 0) {
      const mx = r.x[Math.round((a + b) / 2)];
      let zi = -1, zd = 1e9;
      CROSSINGS.forEach((q, i) => {
        if (Math.abs(q.x - mx) < zd) {
          zd = Math.abs(q.x - mx);
          zi = i;
        }
      });
      r.zebra = zi;
      r.za = Math.max(0, a - 1) * STEP;
      r.zb = Math.min(n - 1, b + 1) * STEP;
    }
    a = -1;
    b = -1;
    for (let i = 0; i < n; i++) {
      if (cellAt(r.x[i], r.z[i]) & LANE) {
        if (a < 0) a = i;
        b = i;
      }
    }
    if (a >= 0) {
      r.la = Math.max(0, a - 1) * STEP;
      r.lb = Math.min(n - 1, b + 1) * STEP;
      r.lx = r.x[Math.round((a + b) / 2)];
    }
    if (import.meta.env.DEV) {
      let bad = 0;
      for (let i = 0; i < n; i++) if (cellAt(r.x[i], r.z[i]) & HARD) bad++;
      if (bad > 2) console.warn(`Anfield: life.ts's walk ${key} runs through something for ${bad} samples.`);
      // nobody waits by a memorial: not for the coach, not at a kerb
      for (const s of [r.la, r.lb, r.zebra >= 0 ? r.za : -1, r.zebra >= 0 ? r.zb : -1]) {
        if (s < 0) continue;
        const k = Math.min(n - 1, Math.round(s / STEP));
        for (const t of MEMORIALS) if (Math.hypot(r.x[k] - t.x, r.z[k] - t.z) < 4.5) console.warn(`Anfield: life.ts's walk ${key} has people wait by ${t.name}.`);
      }
    }
    routes.push(r);
    routeKeys.set(key, routes.length - 1);
    return routes.length - 1;
  };

  // ===========================================================================
  // The figures
  // ===========================================================================

  const st = new Uint8Array(MAX), rt = new Int16Array(MAX).fill(-1), dr = new Int8Array(MAX), aux = new Int16Array(MAX).fill(-1), kindOf = new Uint8Array(MAX);
  const sv = new Float32Array(MAX), sp = new Float32Array(MAX), ff = new Float32Array(MAX), of = new Float32Array(MAX);
  const px = new Float32Array(MAX), py = new Float32Array(MAX), pz = new Float32Array(MAX), hx = new Float32Array(MAX), hz = new Float32Array(MAX).fill(1);
  const ph = new Float32Array(MAX), sd = new Float32Array(MAX), up = new Float32Array(MAX), upT = new Float32Array(MAX), si = new Float32Array(MAX), sc = new Float32Array(MAX);
  const tm = new Float32Array(MAX), ct = new Float32Array(MAX), jm = new Float32Array(MAX), tx = new Float32Array(MAX), tz = new Float32Array(MAX), seed = new Float32Array(MAX), lg = new Float32Array(MAX);
  /** The stand a figure stopped on its way to, to go on to once it has stood a while. */
  const goal = new Int16Array(MAX).fill(-1);
  const endOf = new Uint8Array(MAX), thenOf = new Uint8Array(MAX), flagOf = new Int16Array(MAX).fill(-1), scarf = new Uint8Array(MAX), slotOf = new Int16Array(MAX).fill(-1);
  const KIND_CODE: Record<Kind, number> = { home: 0, away: 1, visitor: 2, local: 3, steward: 4, police: 5, chef: 6, guide: 7, band: 8, kid: 9, seller: 10 };
  const free: number[] = [];
  for (let i = MAX - 1; i >= 0; i--) free.push(i);
  let hw = 0;
  const flagFree: number[] = [];
  for (let i = 95; i >= 0; i--) flagFree.push(i);
  const flagOwner = new Int16Array(96).fill(-1);

  const dress = (kind: Kind, big: boolean): [number, number, boolean] => {
    let top = pick(HOME_TOPS), legs = TROUSER0 + pick(TROUSER_ODDS), skin = SKIN0 + pick(SKIN_ODDS), hair = HAIR0 + pick(HAIR_ODDS), a1 = top, a2 = top, has = false;
    switch (kind) {
      case 'home':
        top = pick(KOP_TOPS);
        if (R() < 0.15) hair = HATS[pick(HAT_ODDS)];
        if (R() < (big ? 0.68 : 0.56)) {
          a1 = P.red;
          a2 = R() < 0.62 ? P.white : P.red;
          has = true;
        }
        break;
      case 'away':
        top = R() < 0.5 ? P.awayA : R() < 0.35 ? P.awayB : any(DARKS);
        if (R() < 0.62) {
          a1 = P.awayA;
          a2 = P.awayB;
          has = true;
        }
        if (R() < 0.14) hair = any([4, 6, 8, 10]);
        break;
      case 'visitor':
      case 'local':
        top = R() < (kind === 'visitor' ? 0.3 : 0.12) ? P.red : any(CASUAL);
        if (kind === 'visitor' && R() < 0.2) {
          a1 = P.red;
          a2 = P.white;
          has = true;
        }
        break;
      case 'steward':
        top = R() < 0.6 ? P.hiOrange : P.hiLime;
        legs = P.black;
        a1 = a2 = top;
        break;
      case 'police':
        top = P.hiYellow;
        legs = P.police;
        hair = P.police;
        a1 = a2 = P.hiYellow;
        break;
      case 'chef':
        top = P.chef;
        hair = P.chef;
        a1 = a2 = P.chef;
        break;
      case 'seller':
        top = R() < 0.5 ? P.red : any([4, 6, 7]);
        a1 = P.red;
        a2 = P.white;
        if (R() < 0.4) hair = HATS[pick(HAT_ODDS)];
        break;
      case 'guide':
        top = P.red;
        a1 = a2 = P.red;
        break;
      case 'band':
        top = R() < 0.3 ? P.red : any([4, 5, 8]);
        legs = P.black;
        break;
      case 'kid':
        top = any([0, 0, P.red, 8, 12, P.yellow, P.blue, P.green, P.pink]);
        legs = any([TROUSER0, TROUSER0 + 1, TROUSER0 + 2, P.black]);
        a1 = a2 = top;
        break;
    }
    const [l0, l1] = pack(top, legs, skin, hair, a1, a2);
    return [l0, l1, has];
  };

  const take = (kind: Kind, big = false, sizeOf = 1): number => {
    if (!free.length) return -1;
    const i = free.pop()!;
    if (i >= hw) hw = i + 1;
    const [l0, l1, has] = dress(kind, big);
    fig.look[i * 2] = l0;
    fig.look[i * 2 + 1] = l1;
    lookDirty = true;
    lg[i] = 0;
    goal[i] = -1;
    kindOf[i] = KIND_CODE[kind];
    scarf[i] = has ? 1 : 0;
    st[i] = IDLE;
    rt[i] = -1;
    aux[i] = -1;
    slotOf[i] = -1;
    sv[i] = 0;
    of[i] = 0;
    ff[i] = 0;
    py[i] = 0;
    ph[i] = R() * 6.28;
    sd[i] = 0;
    up[i] = 0;
    upT[i] = 0;
    si[i] = 0;
    jm[i] = 0;
    tm[i] = 0;
    ct[i] = rr(4, 40);
    seed[i] = R();
    endOf[i] = END_VANISH;
    thenOf[i] = THEN_STAND;
    sc[i] = kind === 'kid' ? rr(0.56, 0.66) * sizeOf : rr(0.9, 1.07) * sizeOf;
    return i;
  };

  const release = (i: number): void => {
    if (st[i] === OFF) return;
    if (st[i] === WAIT) unwait(i);
    if (st[i] === CROSS && rt[i] >= 0) {
      const z = zebras[routes[rt[i]].zebra];
      if (z) z.crossing = Math.max(0, z.crossing - 1);
    }
    st[i] = OFF;
    hideAt(fig.mat, i);
    const f = flagOf[i];
    if (f >= 0) {
      hideAt(flags.mat, f);
      flagOwner[f] = -1;
      flagFree.push(f);
      flagOf[i] = -1;
    }
    // whoever rides on it gets down too
    for (const c of mounted) if (aux[c] === i && st[c] === MOUNT) release(c);
    free.push(i);
  };

  /** A flag on a pole, held up in the right hand: Liverpool's red and white, or the visitors' colours. */
  const giveFlag = (i: number): void => {
    if (!flagFree.length || flagOf[i] >= 0) return;
    const f = flagFree.pop()!;
    flagOf[i] = f;
    flagOwner[f] = i;
    const away = kindOf[i] === KIND_CODE.away;
    flags.look[f * 2] = 0;
    flags.look[f * 2 + 1] = 64 * (away ? P.awayA : P.red) + 4096 * (away ? P.awayB : R() < 0.5 ? P.white : P.red);
    upT[i] = 3;
  };

  /** Puts figure i on route r, at s, going dir, at speed v, keeping to `f` of the room across it. */
  const walk = (i: number, r: number, s: number, dir: number, v: number, f: number): void => {
    const R0 = routes[r];
    rt[i] = r;
    sv[i] = Math.max(0, Math.min(R0.L, s));
    dr[i] = dir;
    sp[i] = v;
    ff[i] = Math.max(-1, Math.min(1, f));
    st[i] = WALK;
    const k0 = Math.min(R0.n - 1, Math.round(sv[i] / STEP));
    const closed = day.road === 'closed';
    const lo = closed ? R0.lo2[k0] : R0.lo[k0], hi = closed ? R0.hi2[k0] : R0.hi[k0];
    of[i] = lo + ((ff[i] + 1) / 2) * (hi - lo);
    sitOnRoute(i);
  };

  /** Writes where a walker is from its route, s and offset. */
  const sitOnRoute = (i: number): void => {
    const r = routes[rt[i]];
    const fs = sv[i] / STEP;
    let a = Math.floor(fs);
    if (a >= r.n - 1) a = r.n - 2;
    if (a < 0) a = 0;
    const t = Math.min(1, Math.max(0, fs - a));
    const cx = r.x[a] + (r.x[a + 1] - r.x[a]) * t, cz = r.z[a] + (r.z[a + 1] - r.z[a]) * t;
    const tx0 = r.tx[a] + (r.tx[a + 1] - r.tx[a]) * t, tz0 = r.tz[a] + (r.tz[a + 1] - r.tz[a]) * t;
    px[i] = cx + tz0 * of[i];
    pz[i] = cz - tx0 * of[i];
    const l = Math.hypot(tx0, tz0) || 1;
    hx[i] = (tx0 / l) * dr[i];
    hz[i] = (tz0 / l) * dr[i];
  };

  // ===========================================================================
  // The zebra crossings
  // ===========================================================================

  interface Zebra { c: Crossing; phase: 0 | 1 | 2; t: number; since: number; waiting: number[]; crossing: number; depth: number[]; oldest: number; stops: { shut(): boolean }[] }
  // each crossing's own places where the traffic waits, from the cordon itself, so that no one steps out unless they hold the cars
  const traffic = stops();
  const zebras: Zebra[] = CROSSINGS.map((c) => ({
    c, phase: 0, t: 0, since: 99, waiting: [], crossing: 0, depth: [0, 0], oldest: 0,
    stops: traffic.filter((s) => Math.abs(s.x - c.x) < c.half + 3 && Math.abs(s.z - W.walton) < W.width / 2),
  }));
  /** Whether holding zebra z would stop the traffic on both sides of it now: it does not while the road is shut, as the last cars drive off it. */
  const holds = (z: Zebra): boolean => {
    if (z.stops.length < 2) return false;
    const was = z.c.held;
    z.c.held = true;
    let all = true;
    for (const s of z.stops) if (!s.shut()) all = false;
    z.c.held = was;
    return all;
  };

  const unwait = (i: number): void => {
    const r = rt[i] >= 0 ? routes[rt[i]] : null;
    const z = r && r.zebra >= 0 ? zebras[r.zebra] : null;
    if (!z) return;
    const k = z.waiting.indexOf(i);
    if (k >= 0) z.waiting.splice(k, 1);
    if (!z.waiting.length) z.depth[0] = z.depth[1] = 0;
  };

  /**
   * Sends figure i to wait at the kerb of the zebra its walk crosses: within the zebra's width, five abreast, in rows back from
   * the kerb, and beside the zebra once five rows stand there.
   */
  const toKerb = (i: number, r: Route): void => {
    const z = zebras[r.zebra], c = z.c;
    const k = Math.min(r.n - 1, Math.max(0, Math.round((dr[i] > 0 ? r.za : r.zb) / STEP)));
    const south = r.z[k] > W.walton, side = south ? 0 : 1;
    // the next place in the crowd that is clear of whatever stands on the pavement: a lamp, a beacon, a tree, a step
    for (let tries = 0; tries < 16; tries++) {
      const depth = z.depth[side]++;
      const across = 5, col = depth % across, row = Math.floor(depth / across) % 5, aside = Math.floor(depth / (across * 5));
      const w = c.half * 2 - 1.0, shift = aside === 0 ? 0 : (aside % 2 ? 1 : -1) * Math.ceil(aside / 2) * (w + 0.6);
      tx[i] = c.x - c.half + 0.5 + ((col + 0.5) / across) * w + shift + rr(-0.12, 0.12);
      tz[i] = (south ? W.walton + W.width / 2 + 0.4 + row * 0.6 : W.walton - W.width / 2 - 0.4 - row * 0.6) + rr(-0.08, 0.08);
      if (!(cellAt(tx[i], tz[i]) & (SOLID | HERO | PARKED | MEMORIAL | ROADWAY | CLOSES))) break;
    }
    st[i] = WAIT;
    tm[i] = 0;
    z.waiting.push(i);
  };
  /** Brings figure i back onto its walk at the kerb, across it where it stands, to cross or to walk on. */
  const rejoin = (i: number, state: number): void => {
    const r = routes[rt[i]];
    const kerb = dr[i] > 0 ? r.za : r.zb;
    sv[i] = kerb;
    const k = Math.min(r.n - 1, Math.max(0, Math.round(kerb / STEP)));
    of[i] = (px[i] - r.x[k]) * r.tz[k] - (pz[i] - r.z[k]) * r.tx[k];
    st[i] = state;
  };

  const stepZebras = (dt: number): void => {
    for (const z of zebras) {
      if (day.road === 'closed' || !holds(z)) {
        z.c.held = false;
        z.phase = 0;
        z.since = 99;
        z.crossing = 0;
        // with the road closed, whoever waits walks on, all at once
        if (day.road === 'closed' && z.waiting.length) {
          z.waiting.length = 0;
          z.depth[0] = z.depth[1] = 0;
        }
        continue;
      }
      z.oldest = 0;
      for (const i of z.waiting) z.oldest = Math.max(z.oldest, tm[i]);
      if (z.phase === 0) {
        z.since += dt;
        if (z.waiting.length > 0 && z.since >= HOLD_GAP && (z.waiting.length >= 3 || z.oldest >= 4)) {
          z.c.held = true;
          z.phase = 1;
          z.t = 0;
        }
      } else if (z.phase === 1) {
        z.t += dt;
        if (z.t >= HOLD_WAIT) {
          z.phase = 2;
          // whoever stands at the crossing goes; whoever stands beside it, or is still on the way to the kerb, moves up for the next time
          const keep: number[] = [];
          for (const i of z.waiting) {
            if (st[i] !== WAIT) continue;
            if (Math.abs(tx[i] - z.c.x) <= z.c.half && Math.hypot(tx[i] - px[i], tz[i] - pz[i]) < 0.8) {
              rejoin(i, CROSS);
              z.crossing++;
            } else keep.push(i);
          }
          z.waiting.length = 0;
          z.depth[0] = z.depth[1] = 0;
          for (const i of keep) {
            const waited = tm[i];
            toKerb(i, routes[rt[i]]);
            tm[i] = waited;
          }
        }
      } else {
        z.t += dt;
        if ((z.crossing <= 0 && z.t > HOLD_WAIT + 0.4) || z.t >= HOLD_MAX) {
          z.c.held = false;
          z.phase = 0;
          // counted from when this hold began
          z.since = z.t;
          z.crossing = 0;
        }
      }
    }
  };

  // ===========================================================================
  // The coach
  // ===========================================================================

  type CoachLeg = { pts: [number, number][]; back: boolean; v: number };
  const arc = (cx: number, cz: number, r: number, a0: number, a1: number, n = 14): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
    return out;
  };
  /** Where the coach stops: beside the players' entrance in the podium's north wall, heading west, its door to the wall. */
  const YARD_X = -56, PARK_AT: [number, number] = [YARD_X - 4, ENTRANCE.z + 2.4];
  const COACH_FROM = ROAD_AREA.x1 - 6;
  const coachIn: CoachLeg[] = [
    { pts: [[COACH_FROM, COACH_Z], [YARD_X + 6, COACH_Z]], back: false, v: 7.2 },
    { pts: arc(YARD_X + 6, COACH_Z + 6, 6, -Math.PI / 2, -Math.PI), back: false, v: 2.6 },
    { pts: [[YARD_X, COACH_Z + 6], [YARD_X, PARK_AT[1] - 4]], back: false, v: 2.4 },
    { pts: arc(YARD_X - 4, PARK_AT[1] - 4, 4, 0, Math.PI / 2), back: false, v: 1.6 },
  ];
  const coachOut: CoachLeg[] = [
    { pts: arc(YARD_X - 4, PARK_AT[1] - 4, 4, Math.PI / 2, 0), back: true, v: 1.4 },
    { pts: [[YARD_X, PARK_AT[1] - 4], [YARD_X, COACH_Z + 6]], back: true, v: 1.8 },
    { pts: arc(YARD_X - 6, COACH_Z + 6, 6, 0, -Math.PI / 2), back: true, v: 1.6 },
    { pts: [[YARD_X - 6, COACH_Z], [COACH_FROM + 2, COACH_Z]], back: false, v: 7.0 },
  ];
  interface CoachPath { x: number[]; z: number[]; s: number[]; back: boolean[]; v: number[]; L: number }
  const coachPath = (legs: CoachLeg[]): CoachPath => {
    const p: CoachPath = { x: [], z: [], s: [], back: [], v: [], L: 0 };
    for (const leg of legs) {
      for (const [x, z] of leg.pts) {
        const n = p.x.length;
        if (n && Math.hypot(x - p.x[n - 1], z - p.z[n - 1]) < 1e-3) continue;
        if (n) p.L += Math.hypot(x - p.x[n - 1], z - p.z[n - 1]);
        p.x.push(x);
        p.z.push(z);
        p.s.push(p.L);
        p.back.push(leg.back);
        p.v.push(leg.v);
      }
    }
    return p;
  };
  const IN = coachPath(coachIn), OUT = coachPath(coachOut);
  const pathAt = (p: CoachPath, s: number): [number, number, number] => {
    const t = Math.max(0, Math.min(p.L, s));
    let i = 0;
    while (i < p.s.length - 2 && p.s[i + 1] < t) i++;
    const a = p.s[i], b = p.s[i + 1], f = b > a ? (t - a) / (b - a) : 0;
    return [p.x[i] + (p.x[i + 1] - p.x[i]) * f, p.z[i] + (p.z[i + 1] - p.z[i]) * f, i];
  };
  const C = { mode: 'away' as 'away' | 'in' | 'parked' | 'out', s: 0, v: 0, x: COACH_FROM, z: COACH_Z, fx: -1, fz: 0, moving: false, dirX: -1 };
  /** Moves the coach along its path: it eases up to each stretch's speed and down to stop at the end. */
  const moveCoach = (dt: number): void => {
    if (C.mode !== 'in' && C.mode !== 'out') return;
    const p = C.mode === 'in' ? IN : OUT;
    const [, , i] = pathAt(p, C.s);
    const limit = Math.min(p.v[i], p.v[Math.min(p.v.length - 1, i + 1)], Math.sqrt(Math.max(0, 2 * 1.6 * (p.L - C.s))) + 0.2);
    C.v += Math.max(-2.4 * dt, Math.min(1.8 * dt, limit - C.v));
    C.s += C.v * dt;
    if (C.s >= p.L - 0.02) {
      C.s = p.L;
      if (C.mode === 'in') C.mode = 'parked';
      else {
        C.mode = 'away';
        coach.group.visible = false;
      }
      C.v = 0;
    }
  };
  const placeCoach = (): void => {
    let x: number, z: number, fx: number, fz: number;
    if (C.mode === 'parked') {
      [x, z] = PARK_AT;
      fx = -1;
      fz = 0;
    } else {
      const p = C.mode === 'out' ? OUT : IN;
      const [ax, az] = pathAt(p, C.s - 3.2), [bx, bz] = pathAt(p, C.s + 3.2);
      [x, z] = pathAt(p, C.s);
      const back = p.back[pathAt(p, C.s)[2]];
      const l = Math.hypot(bx - ax, bz - az) || 1;
      fx = ((bx - ax) / l) * (back ? -1 : 1);
      fz = ((bz - az) / l) * (back ? -1 : 1);
      C.dirX = Math.sign((bx - ax) || -1);
    }
    C.x = x;
    C.z = z;
    C.fx = fx;
    C.fz = fz;
    C.moving = (C.mode === 'in' || C.mode === 'out') && Math.abs(z - COACH_Z) < 4 && x > -58;
    coach.group.visible = C.mode !== 'away';
    coach.group.position.set(x, 0, z);
    coach.group.rotation.y = Math.atan2(-fz, fx);
  };
  /** Whether the coach is coming along Anfield Road at x, or passing it. */
  const coachNear = (x: number): boolean => {
    if (!C.moving) return false;
    const gap = (C.x - x) * -C.dirX;
    return gap > -9 && gap < 26;
  };

  // ===========================================================================
  // The helicopter and the gulls
  // ===========================================================================

  /** It circles south-east of the ground's middle, high up, so that from the view the tile opens with it is seen over the ground. */
  const H = { mode: 'away' as 'away' | 'in' | 'round' | 'out', x: 0, z: 0, y: 70, a: 0, fx: 1, fz: 0, bank: 0, cx: 38, cz: 34, r: 46, t: 0, ex: 0, ez: 0 };
  const heliRound = (a: number): [number, number] => [H.cx + Math.cos(a) * H.r, H.cz + Math.sin(a) * H.r];
  const moveHeli = (dt: number, time: number): void => {
    const ROUND = (Math.PI * 2) / 74;
    if (H.mode === 'away') {
      heli.group.visible = false;
      return;
    }
    let nx = H.x, nz = H.z, bank = 0;
    if (H.mode === 'round') {
      H.a += ROUND * dt;
      [nx, nz] = heliRound(H.a);
      bank = 0.16;
    } else {
      const [gx, gz] = H.mode === 'in' ? heliRound(H.a) : [H.ex, H.ez];
      const dx = gx - H.x, dz = gz - H.z, l = Math.hypot(dx, dz);
      const v = 22 * dt;
      if (l <= v) {
        nx = gx;
        nz = gz;
        if (H.mode === 'in') H.mode = 'round';
        else H.mode = 'away';
      } else {
        nx = H.x + (dx / l) * v;
        nz = H.z + (dz / l) * v;
      }
      if (H.mode === 'in') H.a += ROUND * dt;
    }
    const dx = nx - H.x, dz = nz - H.z, l = Math.hypot(dx, dz);
    if (l > 1e-4) {
      H.fx = dx / l;
      H.fz = dz / l;
    }
    H.x = nx;
    H.z = nz;
    H.bank += (bank - H.bank) * Math.min(1, dt * 2);
    H.y = 70 + 5 * Math.sin(time * 0.11);
    heli.group.visible = true;
    heli.group.position.set(H.x, H.y, H.z);
    heli.group.rotation.set(H.bank, Math.atan2(-H.fz, H.fx), -0.06, 'YXZ');
    heli.rotor.rotation.y += dt * 34;
    heli.tail.rotation.z += dt * 50;
  };
  const heliArrive = (warm: boolean): void => {
    if (H.mode === 'round' || H.mode === 'in') return;
    H.a = R() * Math.PI * 2;
    if (warm) {
      [H.x, H.z] = heliRound(H.a);
      H.mode = 'round';
    } else {
      const far = R() * Math.PI * 2;
      H.x = H.cx + Math.cos(far) * 230;
      H.z = H.cz + Math.sin(far) * 230;
      H.mode = 'in';
    }
  };
  const heliLeave = (): void => {
    if (H.mode === 'away' || H.mode === 'out') return;
    H.ex = H.x + H.fx * 240;
    H.ez = H.z + H.fz * 240;
    H.mode = 'out';
  };

  interface Gull { mode: 0 | 1 | 2 | 3; t: number; x: number; y: number; z: number; fx: number; fz: number; roll: number; flap: number; cx: number; cz: number; r: number; a: number; alt: number; perch: number; from: V3; dir: number }
  const gulls: Gull[] = [];
  let perches: V3[] = [];

  // ===========================================================================
  // The horses, the dogs, the children's ball
  // ===========================================================================

  interface Horse { x: number; z: number; fx: number; fz: number; v: number; ph: number; pts: [number, number][]; at: number; wait: number; rider: number; mode: string; look: number }
  const mounts: Horse[] = [];
  const mounted: number[] = [];
  interface Dog { owner: number; x: number; z: number; fx: number; fz: number; ph: number; v: number }
  const dogList: Dog[] = [];
  const ball = { x: 0, z: 0, vx: 0, vz: 0, to: -1, on: false };
  const kids: number[] = [];
  let kidArea: Box = { x0: 0, z0: 0, x1: 0, z1: 0 };

  // ===========================================================================
  // The people who stand at their posts, as the day says
  // ===========================================================================

  const roles: Role[] = [];
  let liners: { x: number; z: number; side: number; i: number; flare: boolean; big: boolean; gone: boolean }[] = [];
  /** Places on Walton Breck Road for the crowd that fills it while it is closed, before kick-off. */
  const onRoad: { x: number; z: number; i: number; big: boolean; gone: boolean; fx: number; fz: number }[] = [];
  const fanCrowd: number[] = [];

  // ===========================================================================
  // The day
  // ===========================================================================

  let info: DayInfo | null = null;
  const day: Day = { part: 'arrive', t: 0, length: 0, phase: 'off', road: 'shut', big: false, matchday: true, fanzone: true };
  let lastPart = '', lastMood = '', lastRoad = '';
  let clock = 0, spawnDebt = 0, quietDebt = 0, cheer = 0, lookDirty = true;
  /** Whether the streets are being started as if the day so far had been walked. */
  let warming = false;
  let awayDone = false, awayHomeDone = false, tourDone = false;
  let homeScore = 0, awayScore = 0;
  const ms = { avg: 0, max: 0, n: 0, init: 0 };
  /** In development: the slowest frames, and how long each step of them took. */
  const marks = new Float64Array(10);
  const slow: { ms: number; at: string; steps: string }[] = [];
  const STEPS = ['the day', 'the coach and the sky', 'crossings and spawning', 'posts and groups', 'walking', 'animals and things', 'drawing'];

  /** Sets the visitors' two colours, or a plain grey and white when nobody visits. */
  const colours = (away: [string, string] | null): void => {
    palette[P.awayA].set(away ? away[0] : '#8a8a8a');
    palette[P.awayB].set(away ? away[1] : '#dedede');
  };

  /**
   * A group of one to six, together on one walk between a source and a target:
   * from the tile's edge to the target, or, outward, from the target back to the
   * edge. Friends keep to one side of the stream, a step or two apart, at one
   * pace. Hands back who they are.
   */
  const spawnGroup = (target: number, outward: boolean, kind: Kind, pace: number, size: number): number[] => {
    const made: number[] = [];
    const list = feeders[target];
    if (!list.length) return made;
    // leaving, people make for the nearer edges of the tile still more than they came from them;
    // and while the police clear Walton Breck Road no one may cross it, so fewer come the ways that cross it then,
    // as do fewer latecomers, who would find it open again and wait at the crossings
    const held = !warming && (day.road === 'shut' || (day.part === 'match' && !outward));
    type Feeder = { w: number; source: number; L: number; route: number };
    // (visitors on a quiet day come mostly from nearby, so that they are soon at the statues and the store)
    const near = outward ? 40 : kind === 'visitor' ? 60 : 0;
    const weight = (f: Feeder): number => {
      const w = near ? SOURCES[f.source].w * Math.exp(-f.L / near) : f.w;
      return held && routes[f.route].zebra >= 0 ? w * 0.25 : w;
    };
    // and most of those who leave too late to be across the road before it opens again go the long way round, if
    // there is one, rather than wait at a crossing, as the crossings can let only so many over at a time
    const left = warming || !outward || day.part !== 'leave' || R() < 0.35 ? Infinity : day.road === 'closed' ? day.length - LEAVE - day.t : 0;
    const late = (f: Feeder): boolean => {
      const r = routes[f.route];
      return r.zebra >= 0 && (r.L - r.zb) / pace > left;
    };
    let tot = 0;
    for (const f of list) if (!late(f)) tot += weight(f);
    const strict = tot > 0;
    if (!strict) for (const f of list) tot += weight(f);
    let t = R() * tot, fd = list[0];
    for (const f of list) {
      if (strict && late(f)) continue;
      if ((t -= weight(f)) < 0) {
        fd = f;
        break;
      }
    }
    const r = routes[fd.route];
    const f0 = rr(-0.85, 0.85), v0 = pace * rr(0.88, 1.14);
    // some groups stop a while near the end of their walk, to meet friends, before they go in
    const stand = TARGETS[target].stand, keen = stand === 'kop' || stand === 'dalglish' || TARGETS[target].id === 'main-square' ? 0.42 : 0.18;
    const linger = !outward && stand && R() < keen ? r.L - rr(3, 18) : 0;
    for (let g = 0; g < size; g++) {
      const i = take(kind, day.big);
      if (i < 0) break;
      const s0 = outward ? r.L - (g >> 1) * 0.5 : (g >> 1) * 0.5;
      walk(i, fd.route, s0, outward ? -1 : 1, v0 * rr(0.97, 1.03), f0 + (g % 2 ? 0.2 : -0.2) + rr(-0.08, 0.08));
      endOf[i] = outward || TARGETS[target].stand ? END_VANISH : END_IDLE;
      lg[i] = linger > 2 ? linger + rr(-0.4, 0.4) : 0;
      made.push(i);
      if ((kind === 'home' || kind === 'away') && R() < (day.big ? 0.07 : 0.028)) giveFlag(i);
      // now and then a child rides on a parent's shoulders
      if (kind === 'home' && g === 0 && size >= 2 && R() < 0.08) {
        const c = take('kid', day.big);
        if (c >= 0) {
          st[c] = MOUNT;
          aux[c] = i;
          si[c] = 1.25;
          sc[c] = 0.6;
          mounted.push(c);
        }
      }
    }
    return made;
  };

  /** Picks a target by share. */
  const choose = (list: [string, number][]): number => {
    let t = R() * list.reduce((a, b) => a + b[1], 0);
    for (const [id, w] of list) if ((t -= w) < 0) return T(id);
    return T(list[0][0]);
  };

  // ===========================================================================
  // The first frame: the grid, the walks, the people at their posts, and the streets already busy
  // ===========================================================================

  const init = (): void => {
    const t0 = performance.now();
    cells = buildGrid(k, mine);
    costs = walkCosts(cells);
    const t1 = performance.now();
    for (let ti = 0; ti < TARGETS.length; ti++) fieldOf(ti);
    const t2 = performance.now();
    // the walks from every source to every stand, and to the places people stop at
    SOURCES.forEach((src, si0) => {
      TARGETS.forEach((tg, ti) => {
        const r = makeRoute(src.x, src.z, ti, `${tg.id}<${src.id}`);
        if (r < 0) return;
        const L = routes[r].L;
        // the nearer the more: nobody crosses the whole tile to the far stand
        const w = src.w * Math.exp(-L / (tg.stand ? 58 : 50));
        if (L < 260) feeders[ti].push({ route: r, w, source: si0, L });
      });
    });
    const t3 = performance.now();
    // the people who stand at their posts
    setRoles();
    // the gulls' perches: on the roofs, as high as each roof stands
    perches = roofPerches();
    for (let g = 0; g < 8; g++) gulls.push(newGull(g));
    // the horses
    setHorses();
    // the ways in from the road crowd's places and the coach's well-wishers', to be worked out a few at a time before they are wanted
    for (const p of onRoad) ahead.push([p.x, p.z, p.x < 4 ? T('kop-west') : T('kop-east')]);
    for (const l of liners) ahead.push([l.x, l.z, T('anfield-road')]);
    ms.init = performance.now() - t0;
    if (import.meta.env.DEV) {
      const reach = TARGETS.map((t, i) => `${t.id} ${feeders[i].length}`).join(', ');
      console.info(`Anfield: life.ts worked out ${routes.length} walks in ${Math.round(ms.init)} ms: the grid ${Math.round(t1 - t0)}, the fields ${Math.round(t2 - t1)}, the walks ${Math.round(t3 - t2)}, the posts and perches ${Math.round(performance.now() - t3)} (sources reaching each place: ${reach}).`);
      checkPosts();
    }
    ready = true;
  };

  /** Stands each post's figure on the nearest clear ground within a couple of units, on the side it is told. */
  const clearSpot = (x: number, z: number, r = 2.2, keepZ?: (z: number) => boolean): [number, number] | null => {
    const ok = (a: number, b: number): boolean => {
      for (const [dx, dz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
        const c = cellAt(a + dx, b + dz);
        if (blockedOpen(c) || c & (MEMORIAL | LANE)) return false;
      }
      return !keepZ || keepZ(b);
    };
    if (ok(x, z)) return [x, z];
    for (let d = 0.25; d <= r; d += 0.25) for (let a = 0; a < 16; a++) {
      const ax = x + Math.cos((a / 16) * Math.PI * 2) * d, az = z + Math.sin((a / 16) * Math.PI * 2) * d;
      if (ok(ax, az)) return [ax, az];
    }
    return null;
  };

  const facingTo = (x: number, z: number, tx0: number, tz0: number): [number, number] => {
    const dx = tx0 - x, dz = tz0 - z, l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  };

  const setRoles = (): void => {
    const md = (d: Day): boolean => d.matchday;
    const closedRoad = (d: Day): boolean => d.road !== 'open' && d.matchday;
    const add = (kind: Kind, x: number, z: number, fx: number, fz: number, when: (d: Day) => boolean, anim: Role['anim'] = 'stand', y = 0, keepZ?: (z: number) => boolean): void => {
      const at = y > 0 ? [x, z] as [number, number] : clearSpot(x, z, 2.2, keepZ);
      if (!at) {
        if (import.meta.env.DEV) console.warn(`Anfield: life.ts finds no room for a ${kind} near ${x.toFixed(1)}, ${z.toFixed(1)}.`);
        return;
      }
      roles.push({ kind, x: at[0], z: at[1], fx, fz, when, anim, y, slot: -1 });
    };
    // a steward at each zebra crossing, on the Kop's side
    for (const c of CROSSINGS) add('steward', c.x + c.half + 1.0, W.walton - W.width / 2 - 1.2, 0, 1, md);
    // stewards at the turnstiles
    for (const x of [-14, 22, 38]) add('steward', x, KOP_BACK + 1.4, 0, 1, md);
    for (const z of [-33, 26]) add('steward', PODIUM - 1.0, z, -1, 0, md);
    for (const x of [-50, -32]) add('steward', x, MAIN_END + 1.3, 0, 1, md);
    for (const z of [-14.25, 8.25]) add('steward', DAL_BACK + 1.9, z, 1, 0, md);
    for (const x of [0, 44]) add('steward', x, ARS_BACK - 1.3, 0, -1, md);
    add('steward', -29.5, ARS_BACK - 1.6, 0, -1, md);
    add('steward', -24.5, ALBERT.z0 - 1.6, -1, 0, md);
    add('steward', FORECOURT_LINE().gate + 1.0, FORECOURT_LINE().rail - 2.0, 0, 1, md);
    // the police at the two lines, on the pavements on the closed side
    const south = (z: number): boolean => z > POLICE_Z + 0.3 && z < POLICE_Z + 4;
    for (const sx of [W.west, W.east]) {
      add('police', sx + W.width / 2 + 1.4, POLICE_Z + 1.0, 0, -1, closedRoad, 'stand', 0, south);
      add('police', sx - W.width / 2 - 1.4, POLICE_Z + 1.0, 0, -1, closedRoad, 'stand', 0, south);
    }
    // police in pairs at the forecourt's east gate and the corner by the club store
    add('police', 72.5, 80.2, -0.6, 0.8, md, 'chat');
    add('police', 73.4, 80.9, -0.9, -0.4, md, 'chat');
    add('police', -76.5, 81.5, 0.7, 0.7, md, 'chat');
    add('police', -75.6, 82.3, -0.6, -0.8, md, 'chat');
    // the sellers: a cook in each van, at the stalls, in the kiosks
    for (const v of vans) {
      const [fx, fz] = facing(v.yaw);
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      const lx = -m(0.6), lz = m(0.35);
      roles.push({ kind: 'chef', x: v.x + lx * c - lz * s, z: v.z + lx * s + lz * c, fx, fz, when: md, anim: 'serve', y: m(0.42), slot: -1 });
    }
    for (const s0 of stalls) {
      const [fx, fz] = facing(s0.yaw);
      const bx = s0.x - fx * m(0.85), bz = s0.z - fz * m(0.85);
      roles.push({ kind: 'seller', x: bx, z: bz, fx, fz, when: s0.big ? (d) => d.matchday && d.big : md, anim: 'stand', y: 0.0001, slot: -1 });
      // and someone at the table, looking
      add('home', s0.x + fx * m(1.05), s0.z + fz * m(1.05), -fx, -fz, s0.big ? (d) => d.matchday && d.big && d.part === 'arrive' : (d) => d.matchday && d.part === 'arrive');
    }
    for (const q of kiosks) {
      const [fx, fz] = facing(q.yaw);
      roles.push({ kind: 'seller', x: q.x - fx * m(0.15), z: q.z - fz * m(0.15), fx, fz, when: md, anim: 'serve', y: 0.0001, slot: -1 });
      add('home', q.x + fx * (m(0.65) + 0.65), q.z + fz * (m(0.65) + 0.65), -fx, -fz, (d) => d.matchday && d.part !== 'match');
    }
    // a queue at each burger van's hatch, out from it in a line, while the crowd comes and goes
    const notLane = (zz: number): boolean => Math.abs(zz - COACH_Z) > 2.5;
    for (const v of vans) {
      const [fx, fz] = facing(v.yaw);
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      for (let q = 0; q < 4; q++) {
        const lx = -m(0.63) + (q % 2 ? 0.12 : -0.1), lz = m(1.05) + 0.55 + q * 0.58;
        add('home', v.x + lx * c - lz * s, v.z + lx * s + lz * c, -fx, -fz, q < 3 ? (d) => d.matchday && d.part !== 'match' : (d) => d.matchday && d.part === 'arrive', 'stand', 0, notLane);
      }
    }
    // a queue at the club store's door: longer on a quiet day
    for (let q = 0; q < 7; q++) add('visitor', STORE_DOOR.x + (q % 2 ? 0.15 : -0.12), STORE_DOOR.z - 1.0 - q * 0.6, 0, 1, q < 3 ? () => true : (d) => !d.matchday);
    // drinkers outside The Albert, in knots, and across Walton Breck Road outside The Park, where those
    // without a ticket stand through the match and jump when Liverpool score
    const PARK = lotOf('park-pub');
    const knots: [number, number, number][] = [
      [-17.6, 80.3, 3], [-17.2, 83.0, 4], [-17.5, 85.6, 3], [-15.4, 81.7, 4], [-15.2, 84.4, 4],
      [PARK.x0 + 1.6, PARK.z0 - 1.1, 4], [PARK.x0 + 5.2, PARK.z0 - 1.2, 5], [PARK.x0 + 8.8, PARK.z0 - 1.1, 4], [PARK.x1 - 1.6, PARK.z0 - 1.2, 4],
    ];
    for (const [kx, kz, n] of knots) {
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + kx, x = kx + Math.cos(a) * 0.6, z = kz + Math.sin(a) * 0.6;
        const [fx, fz] = facingTo(x, z, kx, kz);
        add('home', x, z, fx, fz, md, 'pub');
      }
    }
    // the fan zone: a band on the stage, a crowd before it, and the bar
    const stageY = m(1.0), sz = FZ.zb - m(1.4);
    for (let j = 0; j < 4; j++) roles.push({ kind: 'band', x: FZ.x0 + 0.9 + j * 0.95, z: sz + (j % 2) * 0.35, fx: 0, fz: -1, when: (d) => d.fanzone, anim: j === 1 ? 'wave' : 'dance', y: stageY, slot: -1 });
    for (let j = 0; j < 30; j++) {
      const x = FZ.x0 - 1.2 + R() * (FZ.x1 - FZ.x0 + 4.5), z = FZ.zb - m(3.1) - 0.7 - R() * 2.6;
      const [fx, fz] = facingTo(x, z, (FZ.x0 + FZ.x1) / 2, FZ.zb);
      add('home', x, z, fx, fz, (d) => d.fanzone, 'dance', 0, (zz) => zz > COACH_Z + 2.5);
    }
    roles.push({ kind: 'seller', x: (FZ.bar[0] + FZ.bar[1]) / 2, z: FZ.zb - m(1.6), fx: 0, fz: -1, when: (d) => d.fanzone, anim: 'serve', y: 0.0001, slot: -1 });
    for (let j = 0; j < 4; j++) add('home', FZ.bar[0] + 0.4 + j * 0.9, FZ.zb - m(3.4) - 0.6, 0, 1, (d) => d.fanzone, 'chat', 0, (zz) => zz > COACH_Z + 2.5);
    // someone waiting at the bus stop on a quiet day
    add('local', BUS.x + 0.9, BUS.z - 0.2, 0, -1, (d) => !d.matchday, 'stand');
    // the fans who line the coach's way along Anfield Road, and wave it in
    liners = [];
    for (const side of [-1, 1]) {
      for (let x = -44; x <= ROAD_AREA.x1 - 6; x += 1.25) {
        const z = COACH_Z + side * 2.9 + rr(-0.25, 0.35) * side;
        if (Math.abs(x - MEMORIALS[2].x) < 6 && Math.abs(z - MEMORIALS[2].z) < 8) continue;
        if (side > 0 && x > FZ.x0 - 4 && x < FZ.bar[1] + 2) continue;
        // a third of the places are filled only on the big days
        const big = R() < 0.33;
        const at = clearSpot(x + rr(-0.3, 0.3), z, 0.6, (zz) => Math.abs(zz - COACH_Z) > 2.4 && Math.abs(zz - COACH_Z) < 4.6);
        if (!at) continue;
        liners.push({ x: at[0], z: at[1], side, i: -1, flare: false, big, gone: false });
      }
    }
    for (let j = 0; j < 6 && liners.length; j++) liners[Math.floor(R() * liners.length)].flare = true;
    // the crowd on the closed road: thickest across from the Kop's middle, thinning to its ends, the crossings kept clear for
    // those still crossing, and a strip along the Kop's kerb kept for the mounted officer
    const placed0: [number, number][] = [];
    for (let tries = 0; tries < 4000 && placed0.length < 260; tries++) {
      const x = rr(-62, 64), z = rr(W.walton - W.width / 2 + 1.7, W.walton + W.width / 2 - 0.5);
      if (R() > Math.exp(-(((x - 8) / 52) ** 2))) continue;
      if (CROSSINGS.some((c) => Math.abs(x - c.x) < c.half + 1.2)) continue;
      if (blockedClosed(cellAt(x, z)) || placed0.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 0.9)) continue;
      placed0.push([x, z]);
      const a = rr(-0.9, 0.9) + (R() < 0.2 ? Math.PI : 0);
      onRoad.push({ x, z, i: -1, big: placed0.length > 170, gone: false, fx: Math.sin(a), fz: -Math.cos(a) });
    }
  };

  /** The crowd that fills Walton Breck Road from kerb to kerb while it is closed before kick-off: out of the side streets onto it, and in to the Kop when the road opens. */
  const stepOnRoad = (): void => {
    const before = day.part === 'arrive' || (day.part === 'match' && (day.phase === 'walkout' || day.phase === 'lineup' || day.phase === 'off'));
    const want = day.matchday && day.road === 'closed' && before;
    if (day.part === 'quiet') for (const p of onRoad) p.gone = false;
    for (const p of onRoad) {
      if (want && p.i < 0 && !p.gone && (!p.big || day.big) && R() < 0.003) {
        const i = take('home', day.big);
        if (i < 0) continue;
        p.i = i;
        // out of the nearest side street, onto the road
        const sx = [-58.5, -2, 59.5].reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a));
        px[i] = sx + rr(-1.2, 1.2);
        pz[i] = W.walton + W.width / 2 + W.sidewalk + 0.6;
        st[i] = LEG;
        tx[i] = p.x;
        tz[i] = p.z;
        sp[i] = PACE.arrive * rr(0.9, 1.15);
        thenOf[i] = THEN_RIDE;
        if (R() < (day.big ? 0.1 : 0.04)) giveFlag(i);
      }
      const i = p.i;
      if (i < 0) continue;
      if (st[i] === OFF) {
        p.i = -1;
        continue;
      }
      if (st[i] === IDLE) {
        hx[i] += (p.fx - hx[i]) * 0.05;
        hz[i] += (p.fz - hz[i]) * 0.05;
        const l = Math.hypot(hx[i], hz[i]) || 1;
        hx[i] /= l;
        hz[i] /= l;
      }
      if (!want && (st[i] === IDLE || st[i] === LEG)) {
        // in to the Kop, briskly, before the cars come back
        const went = walkFromHere(i, px[i] < 4 ? T('kop-west') : T('kop-east'), PACE.arrive * 1.3);
        if (went < 0) continue;
        p.i = -1;
        p.gone = true;
        upT[i] = flagOf[i] >= 0 ? 3 : 0;
        if (!went) release(i);
        else endOf[i] = END_VANISH;
      }
    }
  };

  /** Points on the stands' roofs where gulls sit, at the height of what is built there. */
  const roofPerches = (): V3[] => {
    const spots: [number, number][] = [];
    for (const f of Object.values(FRAMES)) {
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      for (const along of [-0.32, -0.05, 0.28]) {
        for (const back of [12, 34]) {
          const lx = m(f.length * along), lz = m(back);
          spots.push([f.x + lx * c - lz * s, f.z + lx * s + lz * c]);
        }
      }
    }
    const heights = spots.map(() => -1);
    const pos = k.b.added.pos;
    for (let t = 0; t + 8 < pos.length; t += 9) {
      const ax = pos[t], az = pos[t + 2], bx = pos[t + 3], bz = pos[t + 5], cx = pos[t + 6], cz = pos[t + 8];
      const minx = Math.min(ax, bx, cx), maxx = Math.max(ax, bx, cx), minz = Math.min(az, bz, cz), maxz = Math.max(az, bz, cz);
      if (maxx - minx < 1e-6 && maxz - minz < 1e-6) continue;
      for (let i = 0; i < spots.length; i++) {
        const [x, z] = spots[i];
        if (x < minx || x > maxx || z < minz || z > maxz) continue;
        const area2 = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(area2) < 1e-6) continue;
        const w0 = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area2, w1 = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area2, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const y = w0 * pos[t + 1] + w1 * pos[t + 4] + w2 * pos[t + 7];
        if (y > heights[i]) heights[i] = y;
      }
    }
    const out: V3[] = [];
    spots.forEach(([x, z], i) => {
      // a gull stands on its feet, a hair over the roof, its wings a little down
      if (heights[i] > 8) out.push([x, heights[i] + 0.26, z]);
    });
    return out;
  };

  const newGull = (g: number): Gull => {
    const p = perches.length ? perches[g % perches.length] : ([7, 30, 0] as V3);
    return { mode: 0, t: rr(2, 20), x: p[0], y: p[1], z: p[2], fx: 1, fz: 0, roll: 0, flap: 0, cx: 7, cz: 0, r: 30, a: 0, alt: 28, perch: g % Math.max(1, perches.length), from: [p[0], p[1], p[2]], dir: R() < 0.5 ? 1 : -1 };
  };

  const moveGulls = (dt: number, night: number, time: number): void => {
    gulls.forEach((g, i) => {
      g.t -= dt;
      if (g.mode === 0) {
        // sitting on a roof, turning now and then
        g.flap = -0.22;
        g.roll = 0;
        if (g.t <= 0 && night < 0.55) {
          g.mode = 1;
          g.t = 2.6;
          const stand = Object.values(FRAMES)[Math.floor(R() * 4)];
          g.cx = stand.x + rr(-15, 15);
          g.cz = stand.z + rr(-15, 15);
          g.r = rr(18, 38);
          g.alt = rr(24, 36);
          g.a = Math.atan2(g.z - g.cz, g.x - g.cx);
          g.from = [g.x, g.y, g.z];
        } else if (g.t <= 0) g.t = rr(5, 15);
      } else {
        const sp0 = 6.5 / g.r;
        g.a += sp0 * dt * g.dir;
        const cx0 = g.cx + Math.cos(g.a) * g.r, cz0 = g.cz + Math.sin(g.a) * g.r;
        let x = cx0, y = g.alt + 2 * Math.sin(time * 0.4 + i), z = cz0;
        if (g.mode === 1) {
          // taking off: from the perch up to the round, beating
          const f = 1 - Math.max(0, g.t) / 2.6, e = f * f * (3 - 2 * f);
          x = g.from[0] + (cx0 - g.from[0]) * e;
          y = g.from[1] + (y - g.from[1]) * e;
          z = g.from[2] + (cz0 - g.from[2]) * e;
          if (g.t <= 0) {
            g.mode = 2;
            g.t = rr(12, 40);
          }
        } else if (g.mode === 2 && (g.t <= 0 || night > 0.6)) {
          g.mode = 3;
          g.t = 3.4;
          g.perch = Math.floor(R() * Math.max(1, perches.length));
          g.from = [g.x, g.y, g.z];
        } else if (g.mode === 3) {
          const p = perches[g.perch] ?? ([g.x, 20, g.z] as V3);
          const f = 1 - Math.max(0, g.t) / 3.4, e = f * f * (3 - 2 * f);
          x = g.from[0] + (p[0] - g.from[0]) * e;
          y = g.from[1] + (p[1] - g.from[1]) * e;
          z = g.from[2] + (p[2] - g.from[2]) * e;
          if (g.t <= 0) {
            g.mode = 0;
            g.t = rr(8, 30);
            x = p[0];
            y = p[1];
            z = p[2];
          }
        }
        const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz);
        if (l > 1e-4) {
          g.fx = dx / l;
          g.fz = dz / l;
        }
        g.x = x;
        g.y = y;
        g.z = z;
        g.roll = g.mode === 2 ? -0.3 * g.dir : 0;
        const beating = g.mode === 1 || g.mode === 3 || Math.sin(time * 0.7 + i * 1.7) > 0.75;
        g.flap = beating ? 0.55 * Math.sin(time * 13 + i) : 0.08;
      }
      place(gullPack.mat, i, g.x, g.y, g.z, g.fx, g.fz, 1, g.roll);
      gullPack.anim[i * 4] = 0;
      gullPack.anim[i * 4 + 1] = g.flap;
      gullPack.look[i * 2] = P.gull;
      gullPack.look[i * 2 + 1] = 64 * P.gullWing + 4096 * P.gullWing;
    });
    flush(gullPack, gulls.length);
  };

  // --- the horses: one on the forecourt, one on the road while it is closed, one with the visitors ---
  const setHorses = (): void => {
    // the forecourt's horse walks between the Shankly statue and the burger van, the road's while the road is closed, and the
    // third waits at the west end of Anfield Road until it leads the visitors
    const lane = FORECOURT_LINE().rail - 4.1;
    const routesFor: { pts: [number, number][]; look: number; mode: string }[] = [
      { pts: [[-13, lane], [28, lane + 0.3], [54, lane - 0.4], [28, lane]], look: P.bay, mode: 'forecourt' },
      { pts: [[-44, W.walton - W.width / 2 + 0.8], [46, W.walton - W.width / 2 + 0.8]], look: P.darkBay, mode: 'road' },
      { pts: [[-79, COACH_Z - 2.9], [-72, COACH_Z - 2.9]], look: P.greyHorse, mode: 'park' },
    ];
    routesFor.forEach((h, j) => {
      const rider = take('police');
      if (rider < 0) return;
      st[rider] = MOUNT;
      aux[rider] = -2 - j;
      si[rider] = 0.9;
      sc[rider] = 0.96;
      mounted.push(rider);
      mounts.push({ x: h.pts[0][0], z: h.pts[0][1], fx: 1, fz: 0, v: 0, ph: 0, pts: h.pts, at: 1, wait: rr(0, 4), rider, mode: h.mode, look: h.look });
      horses.look[j * 2] = h.look + 64 * h.look + 4096 * h.look;
      horses.look[j * 2 + 1] = 47 + 64 * P.hiYellow + 4096 * P.hiYellow;
    });
  };

  const moveHorses = (dt: number): void => {
    mounts.forEach((h, j) => {
      const pts = h.pts;
      let stand: [number, number] | null = null;
      // off the road before the cars come back: onto the Kop's pavement, between its lamps
      if (h.mode === 'road' && day.road !== 'closed') stand = [[-45, -21, 22, 45].reduce((a, b) => (Math.abs(b - h.x) < Math.abs(a - h.x) ? b : a)), W.walton - W.width / 2 - 1.6];
      if (h.mode === 'park' && escort.lead >= 0 && st[escort.lead] === WALK) {
        // leading the visitors: a few units ahead of the front of the group
        const i = escort.lead;
        stand = [px[i] + hx[i] * 2.4, pz[i] + hz[i] * 2.4];
      }
      if (!day.matchday) stand = stand ?? [pts[0][0], pts[0][1]];
      let gx: number, gz: number;
      if (stand) {
        [gx, gz] = stand;
      } else {
        if (h.wait > 0) {
          h.wait -= dt;
          gx = h.x;
          gz = h.z;
        } else {
          [gx, gz] = pts[h.at % pts.length];
        }
      }
      const dx = gx - h.x, dz = gz - h.z, l = Math.hypot(dx, dz);
      const onRoad = Math.abs(h.z - W.walton) < W.width / 2 + 0.6 && day.road !== 'closed';
      const vmax = onRoad ? 1.6 : h.mode === 'park' && escort.lead >= 0 ? 1.15 : 0.75;
      const want = l > 0.15 ? vmax : 0;
      h.v += Math.max(-1.2 * dt, Math.min(0.8 * dt, want - h.v));
      if (l > 0.05) {
        const step = Math.min(l, h.v * dt);
        h.x += (dx / l) * step;
        h.z += (dz / l) * step;
        const tfx = dx / l, tfz = dz / l;
        h.fx += (tfx - h.fx) * Math.min(1, dt * 2.5);
        h.fz += (tfz - h.fz) * Math.min(1, dt * 2.5);
        const fl = Math.hypot(h.fx, h.fz) || 1;
        h.fx /= fl;
        h.fz /= fl;
      } else if (!stand && h.wait <= 0) {
        h.at++;
        h.wait = rr(3, 9);
      }
      h.ph += (h.v * Math.PI * 2 * dt) / 1.5;
      place(horses.mat, j, h.x, 0, h.z, h.fx, h.fz, 1);
      horses.anim[j * 4] = h.ph;
      horses.anim[j * 4 + 1] = Math.min(0.42, h.v * 0.5);
      horses.anim[j * 4 + 2] = 0;
      horses.anim[j * 4 + 3] = 0;
      const r = h.rider;
      if (r >= 0 && st[r] === MOUNT) {
        px[r] = h.x - h.fx * m(0.15);
        pz[r] = h.z - h.fz * m(0.15);
        py[r] = m(0.62);
        hx[r] = h.fx;
        hz[r] = h.fz;
      }
    });
    flush(horses, mounts.length);
  };

  // ===========================================================================
  // The visitors, brought across the park under escort
  // ===========================================================================

  const escort = { lead: -1, members: [] as number[] };
  const awayGroup = (outward: boolean): void => {
    const list = feeders[T('away-end')].filter((f) => SOURCES[f.source].id.startsWith('Stanley Park'));
    if (!list.length || !info?.away) return;
    const fd = list.reduce((a, b) => (routes[a.route].L < routes[b.route].L ? a : b));
    const r = routes[fd.route];
    escort.members = [];
    const n = 54, v = 0.98;
    for (let j = 0; j < n; j++) {
      const i = take('away', day.big);
      if (i < 0) break;
      const back = Math.floor(j / 7) * 0.62 + rr(-0.15, 0.15);
      walk(i, fd.route, outward ? r.L - 0.5 - back : Math.max(0, 6 - back), outward ? -1 : 1, v, ((j % 7) / 6) * 1.6 - 0.8 + rr(-0.06, 0.06));
      escort.members.push(i);
      if (R() < 0.08) giveFlag(i);
    }
    // police on either flank, front and back
    for (const [f, back] of [[-1, 0.5], [1, 0.5], [-1, 4], [1, 4], [0, 5.2]] as const) {
      const i = take('police');
      if (i < 0) break;
      walk(i, fd.route, outward ? r.L - 0.5 - back : Math.max(0, 6 - back), outward ? -1 : 1, v, f * 1.05);
      escort.members.push(i);
    }
    escort.lead = escort.members[0] ?? -1;
  };

  // ===========================================================================
  // The stadium tour, on a quiet day
  // ===========================================================================

  const tour = { guide: -1, members: [] as number[], stage: 0, t: 0 };
  const startTour = (): void => {
    const g = take('guide');
    if (g < 0) return;
    const from = clearSpot(-46, MAIN_END + 4.5, 3) ?? [-46, MAIN_END + 4.5];
    px[g] = from[0];
    pz[g] = from[1];
    st[g] = IDLE;
    tm[g] = 6;
    upT[g] = 3;
    giveFlag(g);
    if (flagOf[g] >= 0) flags.look[flagOf[g] * 2 + 1] = 64 * P.red + 4096 * P.red;
    tour.guide = g;
    tour.members = [];
    tour.stage = 0;
    tour.t = 0;
    for (let j = 0; j < 12; j++) {
      const i = take('visitor');
      if (i < 0) break;
      const a = R() * Math.PI * 2, d = rr(1.2, 3.0);
      px[i] = from[0] + Math.cos(a) * d;
      pz[i] = from[1] + Math.sin(a) * d + 1;
      st[i] = FOLLOW;
      aux[i] = j;
      sp[i] = 1.25;
      tour.members.push(i);
    }
  };

  // ===========================================================================
  // Every frame
  // ===========================================================================

  const facingWalk = (i: number, tx0: number, tz0: number, v: number, dt: number): boolean => {
    const dx = tx0 - px[i], dz = tz0 - pz[i], l = Math.hypot(dx, dz);
    if (l < 0.06) return true;
    const step = Math.min(l, v * dt);
    px[i] += (dx / l) * step;
    pz[i] += (dz / l) * step;
    hx[i] = dx / l;
    hz[i] = dz / l;
    ph[i] += (step * Math.PI * 2) / STRIDE;
    sd[i] += (0.42 - sd[i]) * Math.min(1, dt * 6);
    return l - step < 0.06;
  };

  /**
   * The walk from (x, z) to a target: one already worked out, or a new one if this frame has time left for it
   * (about a millisecond's worth of new walks a frame, and always one); LATER if it has not, and -1 if there is none.
   */
  const LATER = -2;
  let routeSpent = 0;
  const routeFrom = (x: number, z: number, target: number): number => {
    const key = `${TARGETS[target].id}@${coarseAt(x, z)}`;
    const known = routeKeys.get(key);
    if (known !== undefined) return known;
    if (routeSpent > 1) return LATER;
    const t0 = performance.now();
    const r = makeRoute(x, z, target, key);
    const took = performance.now() - t0;
    routeSpent += Math.max(0.05, took);
    routeMade++;
    routeWorst = Math.max(routeWorst, took);
    if (import.meta.env.DEV && took > 2 && slowWalks.length < 30) slowWalks.push(`${key} from ${x.toFixed(1)},${z.toFixed(1)}: ${took.toFixed(2)} ms, ${r >= 0 ? routes[r].n : 'no'} samples`);
    return r;
  };
  const slowWalks: string[] = [];
  let routeMade = 0, routeWorst = 0;
  /** Walks worked out ahead of when they are wanted, a little on each frame that has time for it. */
  const ahead: [number, number, number][] = [];

  /**
   * Begins figure i on a walk from where it stands to a target, taking up its place across the walk where it already is.
   * Says 1 if it has begun, 0 if there is no such walk, and -1 if the walk is still to be worked out: ask again next frame.
   */
  const walkFromHere = (i: number, target: number, v: number): number => {
    const r = routeFrom(px[i], pz[i], target);
    if (r === LATER) return -1;
    if (r < 0) return 0;
    const R0 = routes[r];
    const x0 = px[i], z0 = pz[i];
    walk(i, r, 0, 1, v, 0);
    const off = (x0 - R0.x[0]) * R0.tz[0] - (z0 - R0.z[0]) * R0.tx[0];
    of[i] = off;
    const lo = R0.lo[0], hi = R0.hi[0];
    ff[i] = hi > lo ? Math.max(-1, Math.min(1, ((off - lo) / (hi - lo)) * 2 - 1)) : 0;
    return 1;
  };

  /** The end of a walk: in at the turnstiles, or a stand at the statue, at the pub, in a queue. */
  const arrive = (i: number): void => {
    const r = routes[rt[i]];
    if (dr[i] < 0 || endOf[i] === END_VANISH) {
      release(i);
      return;
    }
    const tg = TARGETS[r.target];
    st[i] = IDLE;
    sd[i] = 0;
    if (tg.face) {
      const [fx, fz] = facingTo(px[i], pz[i], tg.face[0], tg.face[1]);
      hx[i] = fx;
      hz[i] = fz;
    }
    if (tg.id === 'store' || tg.id === 'museum') {
      // into the door, after a moment
      thenOf[i] = THEN_VANISH;
      tm[i] = rr(0.4, 2.5);
      return;
    }
    if (!day.matchday) {
      // a visitor: a photograph, then back the way they came
      thenOf[i] = THEN_BACK;
      tm[i] = rr(6, 14);
      if (R() < 0.35) upT[i] = 2.45;
      else if (tg.face) {
        hx[i] = -hx[i];
        hz[i] = -hz[i];
      }
      return;
    }
    thenOf[i] = THEN_STAND;
    tm[i] = rr(5, 22);
  };

  const after = (i: number): void => {
    upT[i] = 0;
    if (thenOf[i] === THEN_VANISH) {
      release(i);
      return;
    }
    if (thenOf[i] === THEN_BACK && rt[i] >= 0) {
      const r = routes[rt[i]];
      st[i] = WALK;
      dr[i] = -1;
      sv[i] = r.L;
      sp[i] = PACE.quiet * rr(0.9, 1.1);
      endOf[i] = END_VANISH;
      return;
    }
    // a group that stopped on its way to meet friends: on along the same walk
    if (rt[i] >= 0 && dr[i] > 0 && goal[i] >= 0 && routes[rt[i]].target === goal[i] && sv[i] < routes[rt[i]].L - 0.5) {
      st[i] = WALK;
      endOf[i] = END_VANISH;
      return;
    }
    // to the nearest turnstiles of the stand they are for
    const near = goal[i] >= 0 ? goal[i] : px[i] > -30 ? (px[i] < 4 ? T('kop-west') : T('kop-east')) : T('main-square');
    const went = walkFromHere(i, near, PACE.arrive * rr(0.9, 1.1));
    if (went < 0) {
      // a moment longer where they stand
      tm[i] = 0.02;
      return;
    }
    if (!went) release(i);
    else endOf[i] = END_VANISH;
  };

  /** One frame of every figure. */
  const stepFigures = (dt: number): void => {
    const closed = day.road === 'closed';
    const zone = (x: number, z: number): boolean => z > 66 || (x < -29 && z > 45);
    // once the match is on, whoever is still on the way hurries
    const late = day.part === 'match' && (day.phase === 'first' || day.phase === 'second' || day.phase === 'halftime') ? 1.45 : 1;
    for (let i = 0; i < hw; i++) {
      const s0 = st[i];
      if (s0 === OFF || s0 === MOUNT) continue;
      let moving = 0;
      if (s0 === WALK || s0 === WAIT || s0 === CROSS || s0 === LANEWAIT) {
        const r = routes[rt[i]];
        const d = dr[i];
        let s = sv[i];
        if (s0 === WAIT) {
          // at the kerb, in the zebra's width, in rows, facing the road; across as soon as the road is closed
          tm[i] += dt;
          const dx = tx[i] - px[i], dz = tz[i] - pz[i], l = Math.hypot(dx, dz);
          if (l > 0.05) {
            const step = Math.min(l, 1.1 * dt);
            px[i] += (dx / l) * step;
            pz[i] += (dz / l) * step;
            moving = 1.1;
          }
          hx[i] += (0 - hx[i]) * Math.min(1, dt * 4);
          hz[i] += ((tz[i] > W.walton ? -1 : 1) - hz[i]) * Math.min(1, dt * 4);
          const hl = Math.hypot(hx[i], hz[i]) || 1;
          hx[i] /= hl;
          hz[i] /= hl;
          if (closed) {
            unwait(i);
            rejoin(i, WALK);
          }
        } else if (s0 === LANEWAIT) {
          if (!coachNear(r.lx)) st[i] = WALK;
        } else {
          const onRoad = r.zebra >= 0 && s > r.za && s < r.zb;
          // on the carriageway while the road is not closed: across it or off it briskly
          const stray = !closed && (cells[fineAt(px[i], pz[i])] & (CLOSES | ZEBRA)) === CLOSES;
          const v = s0 === CROSS ? PACE.cross : (onRoad || stray) && !closed ? sp[i] * 1.8 : sp[i] * (d > 0 ? late : 1);
          let ns = s + d * v * dt;
          // the kerb of a zebra crossing: wait unless the road is closed
          if (s0 === WALK && r.zebra >= 0) {
            const kerb = d > 0 ? r.za : r.zb;
            if ((d > 0 && s <= kerb && ns > kerb) || (d < 0 && s >= kerb && ns < kerb)) {
              if (!closed) {
                ns = kerb;
                toKerb(i, r);
              }
            }
          }
          if (s0 === CROSS) {
            const far = d > 0 ? r.zb : r.za;
            if ((d > 0 && ns >= far) || (d < 0 && ns <= far)) {
              st[i] = WALK;
              const z = zebras[r.zebra];
              if (z) z.crossing = Math.max(0, z.crossing - 1);
            }
          }
          // the coach's way: wait while the coach comes
          if (st[i] === WALK && r.la >= 0) {
            const edge = d > 0 ? r.la : r.lb;
            if (((d > 0 && s <= edge && ns > edge) || (d < 0 && s >= edge && ns < edge)) && coachNear(r.lx)) {
              ns = edge;
              st[i] = LANEWAIT;
            }
          }
          s = ns;
          // a group that stops to meet friends before it goes in: it turns to face itself, and stands a while
          // (never by a memorial: whoever would stop there walks on a little first)
          // (never by a memorial, nor on a carriageway or in the coach's way: whoever would stop there walks on a little first)
          if (d > 0 && lg[i] > 0 && s >= lg[i] && st[i] === WALK && cellAt(px[i], pz[i]) & (MEMORIAL | CLOSES | ROADWAY | LANE)) lg[i] = Math.min(r.L - 0.5, s + 2.5);
          if (d > 0 && lg[i] > 0 && s >= lg[i] && st[i] === WALK) {
            lg[i] = 0;
            st[i] = IDLE;
            tm[i] = rr(7, 26);
            thenOf[i] = THEN_STAND;
            goal[i] = r.target;
            // each faces across the walk towards the others, more or less
            const k1 = Math.min(r.n - 1, Math.round(s / STEP)), nx = r.tz[k1], nz = -r.tx[k1], sg = ff[i] > 0 ? -1 : 1;
            const a = (seed[i] - 0.5) * 1.4, c = Math.cos(a), sn = Math.sin(a);
            hx[i] = sg * (nx * c - nz * sn);
            hz[i] = sg * (nx * sn + nz * c);
            sd[i] = 0;
            continue;
          }
          moving = v;
          if ((d > 0 && s >= r.L) || (d < 0 && s <= 0)) {
            sv[i] = d > 0 ? r.L : 0;
            sitOnRoute(i);
            arrive(i);
            if (st[i] === OFF) continue;
            moving = 0;
          }
        }
        if (st[i] === WALK || st[i] === CROSS || st[i] === LANEWAIT) {
          sv[i] = Math.max(0, Math.min(r.L, s));
          const k0 = Math.min(r.n - 1, Math.max(0, Math.round(sv[i] / STEP)));
          const lo = closed ? r.lo2[k0] : r.lo[k0], hi = closed ? r.hi2[k0] : r.hi[k0];
          const target = lo + ((ff[i] + 1) / 2) * (hi - lo);
          const cur = of[i];
          const outside = cur < lo - 0.08 || cur > hi + 0.08;
          const ls = (outside ? HURRY : SIDLE) * dt;
          of[i] = cur + Math.max(-ls, Math.min(ls, target - cur));
          sitOnRoute(i);
          // crossing on a zebra while the cars wait: within its stripes
          if (st[i] === CROSS && r.zebra >= 0) {
            const c = CROSSINGS[r.zebra];
            px[i] = Math.max(c.x - c.half + 0.35, Math.min(c.x + c.half - 0.35, px[i]));
          }
          // a horse parts the crowd
          for (const h of mounts) {
            const dx = px[i] - h.x, dz = pz[i] - h.z;
            if (dx * dx + dz * dz < 2.6) {
              const side = dx * r.tz[k0] - dz * r.tx[k0] >= 0 ? 1 : -1;
              of[i] = Math.max(lo, Math.min(hi, of[i] + side * 1.2 * dt));
            }
          }
        }
      } else if (s0 === IDLE) {
        tm[i] -= dt;
        if (tm[i] <= 0) after(i);
        if (st[i] === OFF) continue;
      } else if (s0 === LEG) {
        if (facingWalk(i, tx[i], tz[i], sp[i], dt)) {
          if (thenOf[i] === THEN_VANISH) {
            release(i);
            continue;
          }
          st[i] = IDLE;
          tm[i] = thenOf[i] === THEN_RIDE ? 1e9 : tm[i];
        }
        moving = sp[i];
      } else if (s0 === FOLLOW) {
        const g = tour.guide;
        if (g < 0 || st[g] === OFF) {
          release(i);
          continue;
        }
        const row = Math.floor(aux[i] / 3), col = (aux[i] % 3) - 1;
        const gx = px[g] - hx[g] * (1.1 + row * 0.75) + hz[g] * col * 0.75, gz = pz[g] - hz[g] * (1.1 + row * 0.75) - hx[g] * col * 0.75;
        const dx = gx - px[i], dz = gz - pz[i], l = Math.hypot(dx, dz);
        if (l > 0.25) {
          const v = Math.min(1.6, 0.6 + l * 0.8);
          const step = Math.min(l, v * dt);
          px[i] += (dx / l) * step;
          pz[i] += (dz / l) * step;
          hx[i] += (dx / l - hx[i]) * Math.min(1, dt * 5);
          hz[i] += (dz / l - hz[i]) * Math.min(1, dt * 5);
          moving = v;
        } else {
          // gathered round: facing what the guide faces
          hx[i] += (hx[g] - hx[i]) * Math.min(1, dt * 2);
          hz[i] += (hz[g] - hz[i]) * Math.min(1, dt * 2);
        }
        const hl = Math.hypot(hx[i], hz[i]) || 1;
        hx[i] /= hl;
        hz[i] /= hl;
      } else if (s0 === ROLE) {
        // at a post: still, now and then looking about
        const rl = roles[slotOf[i]];
        if (rl && rl.anim !== 'chat' && rl.anim !== 'pub' && rl.anim !== 'serve') {
          const look = 0.35 * Math.sin(clock * 0.31 + seed[i] * 20);
          const c = Math.cos(look), s = Math.sin(look);
          hx[i] = rl.fx * c - rl.fz * s;
          hz[i] = rl.fx * s + rl.fz * c;
        }
        if (rl && rl.anim === 'dance') jm[i] = 0.5 + 0.5 * Math.sin(clock * 0.9 + seed[i] * 6);
        if (rl && rl.anim === 'wave') upT[i] = Math.sin(clock * 0.5 + seed[i] * 5) > 0.2 ? 1 : 0;
      } else if (s0 === QUEUE) {
        moving = 0;
      } else if (s0 === PLAY) {
        moving = sp[i];
      }

      // the legs and arms
      if (moving > 0) {
        ph[i] += (moving * Math.PI * 2 * dt) / STRIDE;
        sd[i] += ((s0 === CROSS ? 0.62 : moving > 2 ? 0.78 : 0.42) - sd[i]) * Math.min(1, dt * 6);
      } else {
        sd[i] += (0 - sd[i]) * Math.min(1, dt * 5);
        if (sd[i] < 0.02) ph[i] += dt * 1.2;
      }
      // scarves held up now and then near the ground, and a cheer for a goal
      if (scarf[i] && (kindOf[i] === 0 || kindOf[i] === 1) && st[i] !== MOUNT) {
        ct[i] -= dt;
        if (ct[i] <= 0) {
          const singing = day.part === 'arrive' || (day.part === 'leave' && homeScore >= awayScore);
          if (upT[i] === 1) {
            upT[i] = 0;
            ct[i] = rr(10, 45) / (day.big ? 1.6 : 1);
          } else if (singing && zone(px[i], pz[i]) && flagOf[i] < 0) {
            upT[i] = 1;
            ct[i] = rr(2.5, 6);
          } else ct[i] = rr(6, 20);
        }
      }
      // a goal: the drinkers outside The Albert jump with their arms up, and many in the streets put theirs up
      const pub = s0 === ROLE && roles[slotOf[i]]?.anim === 'pub';
      const upGoal = cheer > 0 && kindOf[i] === 0 && (pub || seed[i] < 0.45);
      const want = upGoal ? 1 : upT[i];
      if (want >= 1.5) up[i] = want;
      else {
        if (up[i] > 1.5) up[i] = 0;
        up[i] += (want - up[i]) * Math.min(1, dt * 5);
      }
      let y = py[i];
      const jumps = cheer > 0 && kindOf[i] === 0 && (pub || (seed[i] < 0.3 && st[i] !== WALK && st[i] !== CROSS));
      if (jumps) y += Math.max(0, Math.sin(clock * 9 + seed[i] * 6.28)) * 0.22;
      else if (jm[i] > 0) y += Math.max(0, Math.sin(clock * 7 + seed[i] * 6.28)) * 0.1 * jm[i];
      place(fig.mat, i, px[i], y, pz[i], hx[i], hz[i], sc[i]);
      const a = i * 4;
      fig.anim[a] = ph[i];
      fig.anim[a + 1] = sd[i];
      fig.anim[a + 2] = up[i];
      fig.anim[a + 3] = si[i];
    }
    // whoever rides on shoulders or on a horse, after those who carry them
    for (let j = mounted.length - 1; j >= 0; j--) {
      const c = mounted[j];
      if (st[c] !== MOUNT) {
        mounted.splice(j, 1);
        continue;
      }
      const p = aux[c];
      if (p >= 0) {
        if (st[p] === OFF) {
          release(c);
          continue;
        }
        const top = m(FIG.shoulder) * sc[p] - m(0.55) * sc[c];
        px[c] = px[p] - hx[p] * 0.04;
        pz[c] = pz[p] - hz[p] * 0.04;
        py[c] = top + (fig.mat[p * 16 + 13] - py[p]);
        hx[c] = hx[p];
        hz[c] = hz[p];
        ph[c] += dt * 1.5;
      }
      if (cheer > 0 || (C.moving && Math.abs(C.x - px[c]) < 14 && Math.abs(C.z - pz[c]) < 6)) up[c] += (1 - up[c]) * Math.min(1, dt * 5);
      else up[c] += (0 - up[c]) * Math.min(1, dt * 5);
      place(fig.mat, c, px[c], py[c], pz[c], hx[c], hz[c], sc[c]);
      fig.anim[c * 4] = ph[c];
      fig.anim[c * 4 + 1] = 0;
      fig.anim[c * 4 + 2] = up[c];
      fig.anim[c * 4 + 3] = si[c];
    }
    // the flags their carriers hold up
    for (let f = 0; f < 96; f++) {
      const i = flagOwner[f];
      if (i < 0) continue;
      const s = sc[i], [lx, ly, lz] = HAND_UP;
      const x = px[i] + (hz[i] * lx + hx[i] * lz) * s, z = pz[i] + (-hx[i] * lx + hz[i] * lz) * s;
      place(flags.mat, f, x, fig.mat[i * 16 + 13] + ly * s, z, hz[i], -hx[i], 1);
      flags.anim[f * 4] = clock * 1.3 + seed[i] * 6;
      flags.anim[f * 4 + 1] = 0;
    }
  };

  /** The people at their posts come and go with the day. */
  const stepRoles = (): void => {
    roles.forEach((rl, n) => {
      const want = rl.when(day);
      if (want && rl.slot < 0) {
        const i = take(rl.kind, day.big);
        if (i < 0) return;
        rl.slot = i;
        st[i] = ROLE;
        slotOf[i] = n;
        px[i] = rl.x;
        pz[i] = rl.z;
        py[i] = rl.y ?? 0;
        hx[i] = rl.fx;
        hz[i] = rl.fz;
        if (rl.anim === 'phone') upT[i] = 2.45;
        if (rl.kind === 'band' && rl.anim === 'wave') upT[i] = 1;
      } else if (!want && rl.slot >= 0) {
        if (st[rl.slot] === ROLE && slotOf[rl.slot] === n) release(rl.slot);
        rl.slot = -1;
      }
    });
  };

  /** The fans along Anfield Road: they come out of the park to their places before the coach, wave it in, and go in after it. */
  const stepLiners = (): void => {
    const want = day.matchday && ((day.part === 'arrive' && day.t < 27 && C.mode !== 'parked') || (day.part === 'quiet' && day.t > 31));
    if (day.part === 'quiet' && day.t < 31) for (const l of liners) l.gone = false;
    for (const l of liners) {
      if (want && l.i < 0 && !l.gone && (!l.big || day.big)) {
        const i = take('home', day.big);
        if (i < 0) continue;
        l.i = i;
        // out of the park, by the nearest gate in its railings
        const gx = [-50, 6, 50].reduce((a, b) => (Math.abs(b - l.x) < Math.abs(a - l.x) ? b : a));
        const from: [number, number] = [gx + rr(-0.6, 0.6), ROAD_AREA.z0 + 0.4];
        if (day.part === 'quiet' && clear(from[0], from[1], l.x, l.z, 0.15)) {
          px[i] = from[0];
          pz[i] = from[1];
          st[i] = LEG;
          tx[i] = l.x;
          tz[i] = l.z;
          sp[i] = PACE.arrive * rr(0.85, 1.1);
          thenOf[i] = THEN_RIDE;
        } else {
          px[i] = l.x;
          pz[i] = l.z;
          st[i] = IDLE;
          tm[i] = 1e9;
        }
        const [fx, fz] = facingTo(l.x, l.z, l.x, COACH_Z);
        hx[i] = fx;
        hz[i] = fz;
      }
      const i = l.i;
      if (i < 0 || st[i] === OFF) continue;
      if (st[i] === IDLE) {
        // face the road, and wave as the coach comes
        const near = C.moving && C.x - l.x > -6 && C.x - l.x < 15;
        upT[i] = near || (cheer > 0) ? 1 : 0;
        if (near) {
          const [fx, fz] = facingTo(px[i], pz[i], C.x, C.z);
          hx[i] += (fx - hx[i]) * 0.1;
          hz[i] += (fz - hz[i]) * 0.1;
        }
        if (l.flare && day.big && near && R() < 0.7) {
          const p = new THREE.Vector3(px[i] + hz[i] * 0.2, 1.7, pz[i] - hx[i] * 0.2);
          smoke.puff(p, new THREE.Vector3(rr(-0.4, 0.4), 0.7, rr(-0.4, 0.4)), rr(0.45, 0.85), rr(0.85, 1));
        }
        // once the coach is in, or the day has moved on, they go in to the stand
        const passed = C.mode === 'parked' || (C.mode === 'in' && C.x < l.x - 14);
        if ((day.part === 'arrive' && passed && R() < 0.008) || (day.part === 'arrive' && day.t > 26) || day.part === 'match' || day.part === 'leave') {
          const went = walkFromHere(i, T('anfield-road'), PACE.arrive * rr(0.9, 1.1));
          if (went < 0) continue;
          thenOf[i] = THEN_STAND;
          upT[i] = 0;
          l.i = -1;
          l.gone = true;
          if (!went) release(i);
          else endOf[i] = END_VANISH;
        }
      }
    }
  };

  /** The children with their ball, on the park's grass on a quiet day. */
  const stepKids = (dt: number): void => {
    const want = !day.matchday;
    if (want && !kids.length) {
      const spot = clearSpot(-18, PARK.z0 + 6, 5);
      if (!spot) return;
      kidArea = { x0: spot[0] - 3, z0: spot[1] - 3.2, x1: spot[0] + 3, z1: spot[1] + 3.2 };
      for (let j = 0; j < 4; j++) {
        const i = take('kid');
        if (i < 0) break;
        px[i] = rr(kidArea.x0, kidArea.x1);
        pz[i] = rr(kidArea.z0, kidArea.z1);
        st[i] = PLAY;
        tx[i] = px[i];
        tz[i] = pz[i];
        sp[i] = 0;
        kids.push(i);
      }
      ball.x = (kidArea.x0 + kidArea.x1) / 2;
      ball.z = (kidArea.z0 + kidArea.z1) / 2;
      ball.to = kids[0] ?? -1;
      ball.on = true;
    }
    if (!want && kids.length) {
      for (const i of kids) release(i);
      kids.length = 0;
      ball.on = false;
    }
    if (!kids.length) {
      hideAt(ballPack.mat, 0);
      flush(ballPack, 1);
      return;
    }
    // the ball rolls to whoever it was kicked to, who runs to meet it and kicks it on
    const to = ball.to;
    if (to >= 0) {
      const dx = px[to] - ball.x, dz = pz[to] - ball.z, l = Math.hypot(dx, dz);
      if (l < 0.35) {
        const others = kids.filter((c) => c !== to);
        ball.to = others[Math.floor(R() * others.length)] ?? to;
        const nx = px[ball.to] - ball.x, nz = pz[ball.to] - ball.z, nl = Math.hypot(nx, nz) || 1;
        ball.vx = (nx / nl) * 3.6;
        ball.vz = (nz / nl) * 3.6;
      }
    }
    ball.x += ball.vx * dt;
    ball.z += ball.vz * dt;
    ball.vx *= 1 - dt * 0.6;
    ball.vz *= 1 - dt * 0.6;
    ball.x = Math.max(kidArea.x0, Math.min(kidArea.x1, ball.x));
    ball.z = Math.max(kidArea.z0, Math.min(kidArea.z1, ball.z));
    for (const i of kids) {
      let gx = tx[i], gz = tz[i];
      if (i === ball.to) {
        gx = ball.x;
        gz = ball.z;
      } else if (Math.hypot(tx[i] - px[i], tz[i] - pz[i]) < 0.3 || R() < 0.005) {
        tx[i] = rr(kidArea.x0, kidArea.x1);
        tz[i] = rr(kidArea.z0, kidArea.z1);
      }
      const dx = gx - px[i], dz = gz - pz[i], l = Math.hypot(dx, dz);
      const v = i === ball.to ? PACE.run : 0.9;
      if (l > 0.1) {
        const step = Math.min(l, v * dt);
        px[i] += (dx / l) * step;
        pz[i] += (dz / l) * step;
        hx[i] = dx / l;
        hz[i] = dz / l;
        sp[i] = v;
      } else sp[i] = 0;
    }
    place(ballPack.mat, 0, ball.x, 0, ball.z, 1, 0, 1);
    ballPack.anim[0] = 0;
    ballPack.look[0] = P.ball;
    ballPack.look[1] = 0;
    flush(ballPack, 1);
  };

  /** Locals walking their dogs in the park on a quiet day, and a jogger. */
  const strollers: number[] = [];
  const stepStrollers = (dt: number): void => {
    const want = !day.matchday;
    if (want && !strollers.length) {
      for (let j = 0; j < 4; j++) {
        const i = take('local');
        if (i < 0) break;
        const at = clearSpot(rr(-70, 70), rr(PARK.z0 + 3, PARK.z1 - 3), 4) ?? [0, PARK.z0 + 4];
        px[i] = at[0];
        pz[i] = at[1];
        st[i] = LEG;
        tx[i] = at[0];
        tz[i] = at[1];
        sp[i] = j === 3 ? 2.5 : 0.95;
        thenOf[i] = THEN_RIDE;
        strollers.push(i);
        if (j < 3) dogList.push({ owner: i, x: at[0] + 0.6, z: at[1], fx: 1, fz: 0, ph: 0, v: 0 });
        dogs.look[j * 2] = [P.dogBrown, P.dogBlack, P.dogGold][j] * 4161;
        dogs.look[j * 2 + 1] = 0;
      }
    }
    if (!want && strollers.length) {
      for (const i of strollers) release(i);
      strollers.length = 0;
      dogList.length = 0;
    }
    strollers.forEach((i, j) => {
      if (st[i] !== IDLE) return;
      // a pause while the dog sniffs about, then a new stretch to walk; the jogger runs on
      ct[i] -= dt;
      if (ct[i] > 0 && j < 3) return;
      let gx = 0, gz = 0, ok = false;
      for (let tries = 0; tries < 8 && !ok; tries++) {
        gx = rr(PARK.x0 + 4, PARK.x1 - 4);
        gz = rr(PARK.z0 + 2, PARK.z1 - 1.5);
        ok = clear(px[i], pz[i], gx, gz, 0.2) && Math.hypot(gx - px[i], gz - pz[i]) > 6;
      }
      if (ok) {
        st[i] = LEG;
        tx[i] = gx;
        tz[i] = gz;
        ct[i] = rr(2, 7);
      }
    });
    dogList.forEach((d, j) => {
      const o = d.owner;
      const gx = px[o] + hx[o] * 0.9 + hz[o] * 0.5, gz = pz[o] + hz[o] * 0.9 - hx[o] * 0.5;
      const dx = gx - d.x, dz = gz - d.z, l = Math.hypot(dx, dz);
      const v = Math.min(2.2, l * 2.2);
      if (l > 0.05) {
        d.x += (dx / l) * Math.min(l, v * dt);
        d.z += (dz / l) * Math.min(l, v * dt);
        d.fx += (dx / l - d.fx) * Math.min(1, dt * 4);
        d.fz += (dz / l - d.fz) * Math.min(1, dt * 4);
        const fl = Math.hypot(d.fx, d.fz) || 1;
        d.fx /= fl;
        d.fz /= fl;
      }
      d.ph += (v * Math.PI * 2 * dt) / 0.55;
      place(dogs.mat, j, d.x, 0, d.z, d.fx, d.fz, 1);
      dogs.anim[j * 4] = d.ph;
      dogs.anim[j * 4 + 1] = Math.min(0.5, v * 0.4);
    });
    for (let j = dogList.length; j < 4; j++) hideAt(dogs.mat, j);
    flush(dogs, 4);
  };

  /** The tour: gathered at the Main Stand's end, along to the Shankly statue, a stop there, and in at the museum. */
  const stepTour = (dt: number): void => {
    const g = tour.guide;
    if (g < 0) return;
    if (st[g] === OFF) {
      tour.guide = -1;
      return;
    }
    tour.t += dt;
    if (tour.stage === 0 && tour.t > 6) {
      const went = walkFromHere(g, T('shankly'), 0.85);
      if (went < 0) return;
      tour.stage = 1;
      if (!went) {
        release(g);
        return;
      }
      endOf[g] = END_IDLE;
      upT[g] = 3;
    } else if (tour.stage === 1 && st[g] === IDLE) {
      tour.stage = 2;
      tm[g] = 1e9;
      tour.t = 0;
    } else if (tour.stage === 2 && tour.t > 10) {
      tour.stage = 3;
      st[g] = LEG;
      tx[g] = MUSEUM.x;
      tz[g] = KOP_BACK + 0.9;
      sp[g] = 0.85;
      thenOf[g] = THEN_RIDE;
    } else if (tour.stage === 3 && st[g] === IDLE) {
      tour.stage = 4;
      tour.t = 0;
    } else if (tour.stage === 4) {
      // in they go, one by one, and the guide last
      const left = tour.members.filter((i) => st[i] !== OFF);
      if (left.length && tour.t > 0.5) {
        const i = left[0];
        st[i] = LEG;
        tx[i] = MUSEUM.x + rr(-0.6, 0.6);
        tz[i] = KOP_BACK + 0.3;
        sp[i] = 1.0;
        thenOf[i] = THEN_VANISH;
        tour.t = 0;
        aux[i] = -1;
      } else if (!left.length) {
        release(g);
        tour.guide = -1;
      }
    }
    if (st[g] === IDLE && tour.stage >= 2) upT[g] = 3;
  };

  /** Spawns the day's walkers, as many a second as the part of the day says. */
  const spawn = (dt: number): void => {
    let rate = 0, outward = false, list = ARRIVALS, pace = PACE.arrive;
    const kind: Kind = 'home';
    const t = day.t;
    if (day.part === 'arrive') rate = t < 21 ? 32 : Math.max(12, 32 - 2.8 * (t - 21));
    else if (day.part === 'match') rate = day.phase === 'walkout' || day.phase === 'lineup' ? 6 : day.phase === 'first' || day.phase === 'second' ? 0.3 : 0;
    else if (day.part === 'leave') {
      rate = t < 8 ? 42 : t < 18 ? 42 - 3.6 * (t - 8) : Math.max(2, 6 - (t - 18));
      outward = true;
      list = LEAVERS;
      pace = PACE.leave * (homeScore >= awayScore ? 1 : 0.88);
    } else {
      // early fans in the last part of a quiet spell
      rate = t > 30 ? Math.min(30, 6 + (t - 30) * 1.8) : 0;
    }
    if (day.big) rate *= 1.22;
    rate *= DENSITY;
    spawnDebt += (rate * dt) / 2.4;
    let guard = 0;
    while (spawnDebt >= 1 && guard++ < 30) {
      spawnDebt -= 1;
      const size = 1 + pick([22, 30, 22, 14, 8, 4]);
      const target = choose(list);
      spawnGroup(target, outward, kind, pace, size);
    }
    if (spawnDebt > 3) spawnDebt = 3;
    // visitors on a quiet day, and whoever comes out of the store and the museum; fewer, and locals, while a match is on
    const playing = day.part === 'match' && day.phase !== 'walkout' && day.phase !== 'lineup';
    if (playing) {
      quietDebt += dt * 0.28;
      while (quietDebt >= 1) {
        quietDebt -= 1;
        spawnGroup(choose(VISITS), false, 'visitor', PACE.quiet, 1 + pick([40, 34, 18, 8]));
      }
    }
    if (day.part === 'quiet') {
      quietDebt += dt * 0.45;
      while (quietDebt >= 1) {
        quietDebt -= 1;
        const target = choose(VISITS);
        spawnGroup(target, false, 'visitor', PACE.quiet, 1 + pick([30, 34, 22, 14]));
      }
      if (R() < dt * 0.18) for (const id of ['store', 'museum']) if (R() < 0.5) spawnGroup(T(id), true, 'visitor', PACE.quiet, 1 + pick([50, 35, 15]));
    }
  };

  /** Starts the streets already busy: as if the part of the day so far had been walked. */
  const warmStart = (): void => {
    const t = day.t;
    if (day.part === 'arrive' || (day.part === 'quiet' && t > 33)) {
      // the coach and the helicopter where they would be by now
      if (day.part === 'arrive') {
        heliArrive(true);
        if (t > 2) {
          C.mode = 'in';
          C.s = 0;
          C.v = 0;
          for (let tt = 2; tt < t && C.mode === 'in'; tt += 0.05) moveCoach(0.05);
          placeCoach();
        }
      }
      // fans who set out in the last forty seconds, as far along as they would have walked
      let debt = 0;
      for (let back = 40; back > 0; back -= 0.12) {
        const at = t - back;
        const rate = day.part === 'quiet' ? (at > 30 ? Math.min(30, 6 + (at - 30) * 1.8) : 0) : at < 0 ? 26 : at < 21 ? 32 : 20;
        debt += (rate * 0.12 * (day.big ? 1.22 : 1) * DENSITY) / 2.6;
        if (debt < 1) continue;
        debt -= 1;
        const target = choose(ARRIVALS);
        if (!feeders[target].length) continue;
        const made = spawnGroup(target, false, 'home', PACE.arrive, 1 + pick([22, 30, 22, 14, 8, 4]));
        // walk them on
        for (const i of made) {
          if (st[i] !== WALK) continue;
          const r = routes[rt[i]];
          let s = sv[i] + sp[i] * back;
          // whoever reached the kerb well before now crossed while the road was closed, as it is long before kick-off;
          // whoever came to it lately waits there while the police clear the road
          const atKerb = r.zebra >= 0 ? back - (r.za - sv[i]) / sp[i] : -1;
          if (r.zebra >= 0 && day.road !== 'closed' && s > r.za && atKerb < 12) {
            sv[i] = r.za;
            toKerb(i, r);
            px[i] = tx[i];
            pz[i] = tz[i];
            hx[i] = 0;
            hz[i] = tz[i] > W.walton ? -1 : 1;
            tm[i] = Math.min(back, 6);
            sd[i] = 0;
            continue;
          }
          if (s >= r.L) {
            if (endOf[i] === END_VANISH) release(i);
            else {
              sv[i] = r.L;
              sitOnRoute(i);
              arrive(i);
            }
            continue;
          }
          sv[i] = Math.max(0, s);
          const k0 = Math.min(r.n - 1, Math.round(sv[i] / STEP));
          const lo = day.road === 'closed' ? r.lo2[k0] : r.lo[k0], hi = day.road === 'closed' ? r.hi2[k0] : r.hi[k0];
          of[i] = lo + ((ff[i] + 1) / 2) * (hi - lo);
          sitOnRoute(i);
          ph[i] = R() * 6.28;
          sd[i] = 0.42;
        }
      }
      // the visitors on their way across the park, if they have set out
      if (day.part === 'arrive' && t > 5 && !awayDone) {
        awayDone = true;
        awayGroup(false);
        for (const i of escort.members) if (st[i] === WALK) {
          const r = routes[rt[i]];
          sv[i] = Math.min(r.la >= 0 ? r.la - 1 : r.L - 2, sv[i] + sp[i] * (t - 5));
          sitOnRoute(i);
        }
      }
    } else if (day.part === 'leave') {
      let debt = 0;
      for (let back = Math.min(t, 30); back > 0; back -= 0.12) {
        debt += (36 * 0.12) / 2.6;
        if (debt < 1) continue;
        debt -= 1;
        const target = choose(LEAVERS);
        for (const i of spawnGroup(target, true, 'home', PACE.leave, 1 + pick([22, 30, 22, 14, 8, 4]))) {
          if (st[i] !== WALK) continue;
          sv[i] = Math.max(0, sv[i] - sp[i] * back);
          if (sv[i] <= 0) release(i);
          else sitOnRoute(i);
        }
      }
    } else if (day.part === 'quiet') {
      for (let j = 0; j < 14; j++) {
        const target = choose(VISITS);
        for (const i of spawnGroup(target, false, 'visitor', PACE.quiet, 1 + pick([30, 34, 22, 14]))) {
          if (st[i] !== WALK) continue;
          const r = routes[rt[i]];
          sv[i] = Math.min(r.zebra >= 0 ? r.za : r.L - 1, R() * r.L);
          sitOnRoute(i);
        }
      }
    }
  };

  /** In dev: what is built where the posts are, and posts near a memorial. */
  const checkPosts = (): void => {
    const bad: string[] = [];
    for (const rl of roles) {
      for (const t of MEMORIALS) if (Math.hypot(rl.x - t.x, rl.z - t.z) < 4) bad.push(`a ${rl.kind} by ${t.name}`);
    }
    for (const b of mine) {
      for (const t of MEMORIALS) if (t.x > b.x0 - 4 && t.x < b.x1 + 4 && t.z > b.z0 - 4 && t.z < b.z1 + 4) bad.push(`something within 4 of ${t.name}`);
      let hit = 0;
      const g = new Uint8Array(cells.length);
      fillBox(g, b, 1);
      for (let i = 0; i < g.length; i++) if (g[i] && cells[i] & (ROADWAY | HERO | PARKED)) hit++;
      if (hit > 0) bad.push(`a matchday thing at ${b.x0.toFixed(0)}, ${b.z0.toFixed(0)} in a road, a hero's place or a parking place (${hit} cells)`);
    }
    if (bad.length) console.warn(`Anfield: life.ts: ${bad.join('; ')}.`);
  };

  // --- the matchday's visible things, with the day ---
  const showThings = (night: number, time: number): void => {
    matchdayThings.visible = day.matchday;
    bigThings.visible = day.matchday && day.big;
    racks.mesh.count = 0;
    let n = 0;
    stalls.forEach((s, i) => {
      if (!day.matchday || (s.big && !day.big)) {
        hideAt(racks.mat, i);
      } else {
        const [fx, fz] = facing(s.yaw);
        place(racks.mat, i, s.x, 0, s.z, fx, fz, 1);
      }
      racks.look[i * 2] = 0;
      racks.look[i * 2 + 1] = 0 + 64 * P.red + 4096 * (day.big ? P.awayA : P.white);
      n = i + 1;
    });
    flush(racks, n);
    lineIn.visible = day.road !== 'open';
    lineOut.visible = day.road === 'closed' || day.road === 'reopening';
    fanZoneThings.visible = day.fanzone;
    // the police vans' blue lamps, flashing, and the stage's lights
    const flash = Math.floor(time * 3) % 2;
    policeLamps.forEach((p, i) => setGlow(i, p, [0.18, 0.1, 0.18], day.matchday ? (i % 2 === flash ? 0x2f6bff : 0x0a1840) : null));
    stageLights.forEach((p, i) => setGlow(policeLamps.length + i, p, [0.16, 0.12, 0.16], day.fanzone ? [0xfff0c8, 0xff5a5a, 0x7ab8ff][(i + Math.floor(time * 2)) % 3] : null));
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
    glowMat.color.setScalar(0.55 + 2.4 * night);
    (coach.lamps.material as THREE.MeshBasicMaterial).color.setScalar(0.5 + 2.2 * night);
    const on = time % 1.3 < 0.12;
    heli.strobe.visible = on;
    (heli.strobe.material as THREE.MeshBasicMaterial).color.setScalar(0.6 + 2.5 * night);
  };

  // --- what the day changes ---
  const onPart = (part: DayInfo['part'], first: boolean): void => {
    if (part === 'arrive') {
      colours(info?.away ?? null);
      awayDone = awayHomeDone = false;
      homeScore = awayScore = 0;
      if (!first) heliArrive(false);
    }
    if (part === 'leave') {
      homeScore = info?.score[0] ?? 0;
      awayScore = info?.score[1] ?? 0;
    }
    if (part === 'quiet') {
      tourDone = false;
    }
  };

  const update = (dt: number, time: number, night: number): void => {
    if (!info) return;
    const t0 = performance.now();
    routeSpent = 0;
    routeMade = 0;
    routeWorst = 0;
    const first = !ready;
    if (first) init();
    clock += dt;
    // the day as this file sees it
    day.part = info.part;
    day.t = info.t;
    day.length = info.length;
    day.phase = info.phase;
    day.road = info.road;
    day.big = info.rival !== null;
    day.matchday = info.part !== 'quiet' || info.t > 33;
    day.fanzone = (info.part === 'arrive' && info.t < 27) || (info.part === 'quiet' && info.t > 33);
    if (info.part !== lastPart) {
      onPart(info.part, first);
      lastPart = info.part;
    }
    if (info.mood !== lastMood) {
      if (info.mood === 'goal') cheer = 4.5;
      lastMood = info.mood;
    }
    if (info.road !== lastRoad) lastRoad = info.road;
    cheer = Math.max(0, cheer - dt);
    if (first) {
      stepRoles();
      warming = true;
      warmStart();
      warming = false;
      stepLiners();
    }
    marks[0] = performance.now();

    // the coach: in along Anfield Road during the arrival, waiting in the yard, away again on the quiet day
    if (day.part === 'arrive' && C.mode === 'out') C.mode = 'away';
    if (day.part === 'arrive' && C.mode === 'away' && day.t > 2 && day.t < 20) {
      C.mode = 'in';
      C.s = 0;
      C.v = 0;
    }
    if ((day.part === 'match' || day.part === 'leave') && (C.mode === 'away' || C.mode === 'in')) {
      if (C.mode === 'away' || first) C.mode = 'parked';
    }
    if (day.part === 'quiet' && C.mode === 'parked' && day.t > 2.5) {
      C.mode = 'out';
      C.s = 0;
      C.v = 0;
    }
    moveCoach(dt);
    placeCoach();
    // the helicopter: over the ground on a matchday, away again on a quiet one
    if (day.matchday && day.part !== 'quiet' && (H.mode === 'away' || H.mode === 'out')) heliArrive(first);
    if (day.part === 'quiet' && day.t > 6 && day.t < 33) heliLeave();
    moveHeli(dt, time);
    // the visitors' group, in and out
    if (day.part === 'arrive' && day.t > 5 && !awayDone) {
      awayDone = true;
      awayGroup(false);
    }
    if (day.part === 'leave' && day.t > 7 && !awayHomeDone) {
      awayHomeDone = true;
      awayGroup(true);
    }
    if (escort.lead >= 0 && st[escort.lead] === OFF) escort.lead = escort.members.find((i) => st[i] !== OFF && kindOf[i] === 1) ?? -1;
    // the tour, once a quiet spell
    if (day.part === 'quiet' && day.t > 4 && day.t < 12 && !tourDone) {
      tourDone = true;
      startTour();
    }
    marks[1] = performance.now();

    stepZebras(dt);
    if (!first) spawn(dt);
    marks[2] = performance.now();
    stepRoles();
    stepLiners();
    stepOnRoad();
    stepTour(dt);
    stepKids(dt);
    stepStrollers(dt);
    marks[3] = performance.now();
    stepFigures(dt);
    // a walk or two worked out ahead, if this frame has had none to work out
    while (!first && ahead.length && routeSpent < 0.5) {
      const [x, z, tg] = ahead.pop() as [number, number, number];
      routeFrom(x, z, tg);
    }
    marks[4] = performance.now();
    moveHorses(dt);
    moveGulls(dt, night, time);
    // On the big days, red smoke rises from flares held up in the crowd filling Walton Breck Road,
    // as the fans come and as they go: a few of them at a time, wherever they are in the throng.
    if (day.big && day.road === 'closed' && (day.part === 'arrive' || day.part === 'leave') && hw > 0) {
      flareDebt = Math.min(3, flareDebt + dt * 20);
      const cw0 = STREETS.walton - STREETS.width / 2, cw1 = STREETS.walton + STREETS.width / 2;
      for (let tries = 0; flareDebt >= 1 && tries < 12; tries++) {
        const i = Math.floor(R() * hw);
        if ((st[i] !== WALK && st[i] !== IDLE) || kindOf[i] !== 0 || pz[i] < cw0 || pz[i] > cw1) continue;
        flareDebt -= 1;
        smoke.puff(new THREE.Vector3(px[i], 2.0, pz[i]), new THREE.Vector3(rr(-0.3, 0.3), 0.9, rr(-0.3, 0.3)), rr(0.75, 1.25), rr(0.9, 1));
      }
    }
    smoke.update(dt);
    showThings(night, time);
    marks[5] = performance.now();
    flush(fig, hw, lookDirty);
    lookDirty = false;
    let maxFlag = 0;
    for (let f = 0; f < 96; f++) if (flagOwner[f] >= 0) maxFlag = f + 1;
    for (let f = maxFlag; f < 96; f++) if (flagOwner[f] < 0) hideAt(flags.mat, f);
    flush(flags, Math.max(maxFlag, 1));

    const now = performance.now(), used = now - t0;
    if (!first) {
      ms.n++;
      ms.avg = ms.avg ? ms.avg * 0.97 + used * 0.03 : used;
      ms.max = Math.max(ms.max * 0.999, used);
      if (import.meta.env.DEV && used > 3) {
        marks[6] = now;
        const steps = STEPS.map((name, j) => `${name} ${(marks[j] - (j ? marks[j - 1] : t0)).toFixed(2)}`).join(', ');
        slow.push({ ms: Math.round(used * 100) / 100, at: `${day.part} ${day.t.toFixed(1)} ${day.phase} ${day.road}`, steps: `${steps}; ${routeMade} new walks, the longest ${routeWorst.toFixed(2)} ms` });
        if (slow.length > 24) slow.shift();
      }
    }
  };


  if (import.meta.env.DEV) {
    (window as unknown as { anfieldLife: unknown }).anfieldLife = {
      state: () => {
        const by: Record<string, number> = {};
        const states: Record<string, number> = {};
        const names = ['off', 'walking', 'waiting at a zebra', 'crossing', 'standing', 'stepping', 'riding', 'waiting for the coach', 'on the tour', 'at a post', 'queueing', 'playing'];
        let total = 0, onRoad = 0;
        for (let i = 0; i < hw; i++) {
          if (st[i] === OFF) continue;
          total++;
          states[names[st[i]]] = (states[names[st[i]]] ?? 0) + 1;
          if (st[i] === WALK || st[i] === CROSS || st[i] === WAIT) {
            const r = routes[rt[i]];
            const where = dr[i] > 0 ? `to ${TARGETS[r.target].id}` : `away from ${TARGETS[r.target].id}`;
            by[where] = (by[where] ?? 0) + 1;
          }
          const c = cellAt(px[i], pz[i]);
          if (day.road === 'open' && c & CLOSES && !(c & ZEBRA)) onRoad++;
        }
        return {
          figures: total,
          states,
          going: by,
          onTheOpenCarriageway: onRoad,
          zebras: zebras.map((z) => ({ id: z.c.id, held: z.c.held, waiting: z.waiting.length, crossing: z.crossing })),
          coach: C.mode,
          helicopter: H.mode,
          day: { ...day },
          ms: { frame: Math.round(ms.avg * 1000) / 1000, worst: Math.round(ms.max * 1000) / 1000, firstFrame: Math.round(ms.init) },
          triangles: { perFigure: fig.tris, figures: total * fig.tris, things: propTris, animals: horses.tris * 3 + dogs.tris * 4 + gullPack.tris * 8 },
          routes: routes.length,
        };
      },
      routes: () => routes.map((r) => ({ key: r.key, length: r.L, zebra: r.zebra })),
      /** The last frames of this file that took more than 3 ms, and what took the time. */
      slow: () => ({ frames: slow.slice(), walks: slowWalks.slice() }),
      /** How long working out a walk from (x, z) to a target takes, afresh. */
      time: (x: number, z: number, id: string) => {
        const t0 = performance.now();
        const r = makeRoute(x, z, T(id), `timing-${performance.now()}`);
        return { ms: performance.now() - t0, samples: r >= 0 ? routes[r].n : -1 };
      },
      /** Who waits at each crossing: on which walk, which way along it, and of what kind. */
      waiting: () => zebras.map((z) => {
        const by: Record<string, number> = {};
        for (const i of z.waiting) {
          const key = `${rt[i] >= 0 ? routes[rt[i]].key : '?'} ${dr[i] > 0 ? 'in' : 'out'} kind ${kindOf[i]} end ${endOf[i]}`;
          by[key] = (by[key] ?? 0) + 1;
        }
        return { id: z.c.id, by };
      }),
      /** Whoever stands on Walton Breck Road's carriageway off a zebra while the road is open, and why. */
      offenders: () => {
        const out: { x: number; z: number; state: number; walk: string; s: number; off: number }[] = [];
        for (let i = 0; i < hw; i++) {
          if (st[i] === OFF) continue;
          const c = cellAt(px[i], pz[i]);
          if (day.road === 'open' && c & CLOSES && !(c & ZEBRA)) out.push({ x: +px[i].toFixed(1), z: +pz[i].toFixed(1), state: st[i], walk: rt[i] >= 0 ? routes[rt[i]].key : '-', s: +sv[i].toFixed(1), off: +of[i].toFixed(2) });
        }
        return out;
      },
      /** How many figures stand in each part of the tile now. */
      where: () => {
        const parts: [string, (x: number, z: number) => boolean][] = [
          ['Walton Breck Road', (_x, z) => z > W.walton - W.width / 2 - W.sidewalk && z < W.walton + W.width / 2 + W.sidewalk],
          ['side streets', (_x, z) => z >= W.walton + W.width / 2 + W.sidewalk],
          ['forecourt', (x, z) => x > -29 && z > KOP_BACK && z <= FORECOURT_LINE().rail],
          ['Paisley Square', (x, z) => x > SQUARE.x0 && x < -29 && z > SQUARE.z0 && z < W.walton - W.width / 2 - W.sidewalk],
          ['97 Avenue', (x, z) => x > AVENUE.x0 && x <= SQUARE.x0 && z > ROAD_AREA.z1 && z < 76],
          ['car park', (x, z) => x > CARPARK.x0 && x < CARPARK.x1 && z > ROAD_AREA.z1 && z < 76.3],
          ['Anfield Road', (x, z) => z >= ROAD_AREA.z0 && z <= ROAD_AREA.z1 && x > -84 && x < 80],
          ['Stanley Park', (_x, z) => z < ROAD_AREA.z0],
          ['Alroy Road', (x) => x < AVENUE.x0],
          ['Skerries Road', (x) => x > CARPARK.x1],
        ];
        const out: Record<string, number> = {};
        for (let i = 0; i < hw; i++) {
          if (st[i] === OFF) continue;
          const p = parts.find(([, f]) => f(px[i], pz[i]));
          const k0 = p ? p[0] : 'elsewhere';
          out[k0] = (out[k0] ?? 0) + 1;
        }
        return out;
      },
      cells: (x: number, z: number) => cellAt(x, z),
    };
  }
  if (import.meta.env.DEV) console.info(`Anfield: life.ts built ${propTris} triangles of things and vehicles, and figures of ${fig.tris} triangles each (${builtTris} in all its shapes).`);

  return {
    day(d) {
      info = d;
    },
    update,
  };
}

/** The forecourt's railings along Walton Breck Road's pavement, and the gap at their east end, as walton.ts builds them. */
function FORECOURT_LINE(): { rail: number; gate: number } {
  return { rail: W.walton - W.width / 2 - W.sidewalk - 0.3, gate: areaOf('forecourt').x1 - 4 };
}

/** Which way a thing faces whose +z side is turned by yaw, as GeoBuilder's `moved` turns it: (fx, fz). */
function facing(yaw: number): [number, number] {
  return [-Math.sin(yaw), Math.cos(yaw)];
}
