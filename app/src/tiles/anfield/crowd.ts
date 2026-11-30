// The crowd in Anfield's stands: thousands of small figures on the rows of
// seats (SEAT_ROWS in stands.ts), in Liverpool's colours, and in the visitors'
// in the away end, who sit, stand, hold their scarves up, wave, jump when a
// goal goes in and leave at the end. The director (show.ts) tells it what to
// do; this file only does it.
//
// A full house is some 43,000 fans, one to every half metre of every row, and
// the board runs nine tiles at once, on phones too. So the whole crowd is one
// instanced mesh of two triangles a fan: a card that always faces the view,
// on which the shader draws the fan, head, shoulders, arms, scarf and all, in
// the pose of the moment, and shades it as the city is shaded. Nothing about
// a fan is written on the CPU after the build: where each sits, what each
// wears and in what turn each comes and goes are attributes of the instance,
// and the moods are a handful of uniforms that the shader eases between, each
// fan a little out of step with the next. The card stands as deep as the fan's
// chest, so that the rows behind never cut it, and is drawn with its edges
// smoothed by the picture's multisampling.

import * as THREE from 'three';
import { rng } from '../../engine/geo';
import { patch, toon } from '../../engine/look/materials';
import type { Build } from '../../engine/tile';
import { LIVERPOOL } from './kits';
import { m } from './plan';
import { SEAT_ROWS } from './standkit';

/** What the crowd is doing. */
export type Mood = 'empty' | 'seated' | 'standing' | 'scarves' | 'goal' | 'away-goal' | 'leaving';

export interface Crowd {
  /** How full the ground is, from 0 to 1, and the visitors' two colours for the away end (null for no away fans). */
  fill(f: number, away: [string, string] | null): void;
  /** What the crowd is doing from now on. */
  mood(m: Mood): void;
  /** Called on every frame. */
  update(dt: number, time: number): void;
}

// ---------------------------------------------------------------------------
// The fan, in metres as everything on the tile is, drawn at its scale
// ---------------------------------------------------------------------------

/** One fan to every half metre of a row, kept clear of the ends of its stretch of seats by half a pair of shoulders and a little more. */
const SPACING = m(0.5), MARGIN = m(0.25);

const BODY = {
  /** The height of a seat over its tread. */
  seat: m(0.42),
  /** Sitting: the hips just over the seat, the shoulders, and how far back from the row's line the body sits. */
  sitHip: m(0.47), sitShoulder: m(1.02), sitBack: m(0.17),
  /** Standing, on the tread just in front of the seat. */
  standHip: m(0.93), standShoulder: m(1.44), standBack: m(0),
  /** From the shoulders to the middle of the head, and the head's radius. A child's head on a man's shoulders, so that it reads. */
  neck: m(0.22), head: m(0.118),
  /** Sitting, the thighs run forward from the hips, and the shins down to the floor. */
  thigh: m(0.44), shin: m(0.42),
  /** Half the breadth of the shoulders, and of the hips as a share of it. */
  shoulder: m(0.205), hipShare: 0.8,
  arm: m(0.05), leg: m(0.075),
  /** The hands, arms up in a V: out from the shoulder and up above it. */
  upOut: m(0.24), upRise: m(0.62),
  /** The hands holding a scarf stretched over the head: out from the middle and up above the shoulders. */
  scarfOut: m(0.36), scarfRise: m(0.53), scarfHalf: m(0.085),
  /** Downcast: how far the shoulders sag and the head drops. */
  slumpShoulder: m(0.05), slumpHead: m(0.08),
  /** How high a jump goes, at its height. */
  jump: m(0.24),
  /** How far a fan sinks into the seat as it comes or goes. */
  sink: m(0.35),
};

/** Clear height a fan needs over the seat to sit, to stand, and to put its arms up or jump. */
const SIT_ROOM = m(1.3), STAND_ROOM = m(1.9), REACH_ROOM = m(2.4);

/** How far, at most, a fan shuffles along its row to the gangway as it leaves. */
const SHUFFLE = m(3.2);

/** The seats left empty between the home fans and the away end, while there are visitors. */
const SEGREGATION = m(1.1);

/** How much of the fill a fan takes to come in, and to leave: about two thirds of a second, and three seconds to walk to the gangway, at the director's pace. */
const FILL_IN = 0.02, FILL_OUT = 0.1;

/** How long a change of mood takes each fan, and how far out of step with the first the last one is, in seconds. */
const EASE = 0.5, DELAY = 0.45;

/** How fast the fill the shader sees follows the fill asked for, when the director jumps it, a share a second. */
const FILL_RATE = 0.4;

/** How strongly the floodlights light the stands at night. */
const FLOOD = 0.45;

// ---------------------------------------------------------------------------
// What they wear
// ---------------------------------------------------------------------------

/** Tops: shirts and jackets, and the hats. Liverpool's reds first. */
const TOPS = [
  '#c8102e', '#e31b23', '#a50f22', '#d63a3f', // 0-3 the reds
  '#1b1b1f', '#2f3137', '#1f2b45', '#474a52', // 4-7 black, charcoal, navy, dark grey
  '#f3f2ee', '#e3dccd', //                      8-9 white, cream
  '#8d9198', '#a8957a', '#5577a0', '#2f4a3c', // 10-13 grey, beige, denim, dark green
  '#6b1a24', '#e9c43a', '#2a6f6b', '#b5b8bd', // 14-17 maroon, yellow, teal, pale grey
];
const RED = new Set([0, 1, 2, 3, 14]);
/** How often each top is worn: elsewhere in the ground, and on the Kop, which is the reddest. */
const HOME_TOPS = [17, 12, 8, 4, 10, 7, 8, 5, 6, 3, 4, 3, 3, 2, 4, 1, 1, 2];
const KOP_TOPS = [23, 16, 10, 5, 8, 6, 6, 4, 6, 3, 3, 2, 2, 1, 3, 0.5, 0.5, 1];
const SKINS = ['#f2cfb3', '#e6b893', '#d19a72', '#a86f4c', '#7a4c33', '#5a3726'];
const SKIN_ODDS = [30, 28, 18, 10, 8, 6];
const HAIRS = ['#1a1410', '#3a2618', '#6b4528', '#a77d4f', '#d9b878', '#9c9c9c', '#d6d6d6', '#a8502a'];
const HAIR_ODDS = [16, 26, 22, 10, 9, 8, 3, 6];
const TROUSERS = ['#232a3a', '#1f1f23', '#3f5878', '#5a5d64', '#7a6d57', '#2e3136'];
const TROUSER_ODDS = [28, 26, 26, 10, 5, 5];
/** Hats, as tops: red, black, navy, white, grey and deep red beanies. */
const HATS = [0, 4, 6, 8, 10, 2], HAT_ODDS = [45, 20, 12, 10, 8, 5];
/** What a visitor wears when not in the club's colours, and on the head: never Liverpool's red. */
const AWAY_TOPS = [0, 0, 0, 0, 10, 7, 8, 5, 4, 2, 4, 3, 3, 2, 0, 0, 0, 2];
const AWAY_HATS = [4, 6, 8, 10], AWAY_HAT_ODDS = [40, 25, 15, 20];

const SKIN0 = TOPS.length, HAIR0 = SKIN0 + SKINS.length, TROUSERS0 = HAIR0 + HAIRS.length;
const PALETTE = [...TOPS, ...SKINS, ...HAIRS, ...TROUSERS];

/** What a fan does now and then, as bits of one number. */
const HABIT = { scarf: 1, number: 2, standsAnyway: 4, noShow: 16, oneArm: 32, awayB: 64, awayOwn: 128, hatBand: 256, awayHat: 512 };

/** Picks an index by its odds, given a number from 0 to 1. The odds are added up once. */
function picker(odds: number[]): (r: number) => number {
  const total = odds.reduce((a, b) => a + b, 0);
  return (r) => {
    let t = r * total;
    for (let i = 0; i < odds.length; i++) if ((t -= odds[i]) < 0) return i;
    return odds.length - 1;
  };
}
const pickHomeTop = picker(HOME_TOPS), pickKopTop = picker(KOP_TOPS), pickAwayTop = picker(AWAY_TOPS);
const pickHat = picker(HAT_ODDS), pickAwayHat = picker(AWAY_HAT_ODDS), pickStyle = picker([72, 16, 12]);
const pickSkin = picker(SKIN_ODDS), pickHair = picker(HAIR_ODDS), pickTrousers = picker(TROUSER_ODDS), pickAwayWear = picker([52, 18, 30]);

// ---------------------------------------------------------------------------
// The moods
// ---------------------------------------------------------------------------

type V4 = [number, number, number, number];

/**
 * Each mood, as the home fans and the away end take it. The first four are
 * how far they stand, the share with their arms up, the scarves held up and
 * how hard they jump; the second, the share downcast and the share clapping.
 */
const MOODS: Record<Mood, { home: [V4, V4]; away: [V4, V4] }> = {
  empty: { home: [[0, 0, 0, 0], [0, 0, 0, 0]], away: [[0, 0, 0, 0], [0, 0, 0, 0]] },
  seated: { home: [[0, 0, 0, 0], [0, 0, 0, 0]], away: [[0, 0, 0, 0], [0, 0, 0, 0]] },
  standing: { home: [[1, 0.15, 0, 0], [0, 0.55, 0, 0]], away: [[1, 0.15, 0, 0], [0, 0.55, 0, 0]] },
  scarves: { home: [[1, 0, 1, 0], [0, 0, 0, 0]], away: [[1, 0, 1, 0], [0, 0, 0, 0]] },
  goal: { home: [[1, 1, 0, 1], [0, 0, 0, 0]], away: [[0, 0, 0, 0], [1, 0, 0, 0]] },
  'away-goal': { home: [[0, 0, 0, 0], [0.55, 0, 0, 0]], away: [[1, 1, 0, 1], [0, 0, 0, 0]] },
  leaving: { home: [[1, 0, 0, 0], [0, 0, 0, 0]], away: [[1, 0, 0, 0], [0, 0, 0, 0]] },
};

// ---------------------------------------------------------------------------
// The seats
// ---------------------------------------------------------------------------

/** Every fan's instance data, four numbers to an attribute. */
interface Seats {
  n: number;
  /** Where the seat is (x, y, z on the tile) and the angle the fan faces. */
  seat: Float32Array;
  /** The row's direction (x, z), how far and which way along it to the gangway, and the clear height over the seat. */
  row: Float32Array;
  /** Two numbers of its own, its turn to come in, and its turn to leave. */
  rand: Float32Array;
  /** What it wears, as indices into the palette. */
  look: Float32Array;
  /** Home (0), away end (1) or the empty seats between (2); how keen it is; its habits; a number of its own. */
  kind: Float32Array;
  kop: number;
  away: number;
}

/** How keen a fan is on a goal: on the Kop most of all. */
const KEEN = { kop: [1.0, 0.35], home: [0.45, 0.6], away: [0.7, 0.45] };

/** When each stand fills, earliest first: the Kop first, the Anfield Road and Sir Kenny Dalglish stands last. */
const ARRIVES: Record<string, [number, number]> = { kop: [0, 0.6], main: [0.18, 1], dalglish: [0.32, 1], 'anfield-road': [0.32, 1] };
const AWAY_ARRIVES: [number, number] = [0.3, 1];

function layout(k: Build): Seats {
  const tStart = performance.now();
  const rand = rng(0x4c4643); // numbers of the crowd's own, so that nothing else on the tile moves
  // how many rows each tier has, so that every row knows how high up its tier it is
  const rowsOf = new Map<string, number>();
  for (const r of SEAT_ROWS) rowsOf.set(`${r.stand}/${r.tier}`, Math.max(rowsOf.get(`${r.stand}/${r.tier}`) ?? 0, r.row + 1));

  const seat: number[] = [], row: number[] = [], rnd: number[] = [], look: number[] = [], kind: number[] = [];
  const inKey: number[] = [], outKey: number[] = [], tierOf: string[] = [];
  let kop = 0, away = 0;
  for (const r of SEAT_ROWS) {
    const [ax, az] = r.a, [bx, bz] = r.b;
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    const face = Math.atan2(r.facing[1], r.facing[0]);
    const tierRows = rowsOf.get(`${r.stand}/${r.tier}`) ?? 1;
    const height = tierRows > 1 ? r.row / (tierRows - 1) : 0;
    const onKop = r.stand === 'kop';
    const arrives = ARRIVES[r.stand] ?? AWAY_ARRIVES, tierKey = `${r.stand} ${r.tier}`;
    for (const [s0, s1] of r.runs) {
      const L = (s1 - s0) * len, avail = L - 2 * MARGIN;
      if (avail < 0) continue;
      const n = Math.floor(avail / SPACING + 1e-6) + 1, step = n > 1 ? avail / (n - 1) : 0;
      // every other row sits half a seat along, so that heads show between the heads in front
      const odd = r.row % 2 === 1 && n > 1;
      // the ends of a stretch that open onto a gangway or a mouth; an end of the whole row is a wall
      const startOpen = s0 > 1e-4, endOpen = s1 < 1 - 1e-4;
      let group = rand(), left = 0;
      for (let i = 0; i < (odd ? n - 1 : n); i++) {
        const d = MARGIN + i * step + (odd ? step / 2 : 0), s = s0 + d / len;
        const x = ax + (bx - ax) * s, z = az + (bz - az) * s;
        const toStart = d, toEnd = L - d;
        const goStart = startOpen && (!endOpen || toStart <= toEnd) || (!startOpen && !endOpen && toStart <= toEnd);
        const exit = goStart ? toStart : toEnd;
        const inAway = r.away !== null && s >= r.away[0] && s <= r.away[1];
        const inGap = !inAway && r.away !== null && s < r.away[0] && (r.away[0] - s) * len < SEGREGATION;
        // friends come in together, two to five at a time
        if (left <= 0) {
          group = rand();
          left = 1 + Math.floor(rand() * 4.5);
        }
        left--;
        // five numbers of the fan's own; every choice below is taken from them, so that forty thousand fans are quick to dress
        const r1 = rand(), r2 = rand(), r3 = rand(), q = rand(), w = rand();
        // when a change of mood reaches this fan: partly its own, partly a slow wave across the stand
        const wave = 0.5 + 0.5 * Math.sin(0.23 * x + 0.19 * z);
        seat.push(x, r.y, z, face);
        row.push(dx, dz, goStart ? -Math.min(exit, SHUFFLE) : Math.min(exit, SHUFFLE), 0);
        rnd.push(r1, 0.6 * r2 + 0.4 * wave, 0, 0);
        const when = inAway ? AWAY_ARRIVES : arrives;
        inKey.push(when[0] + when[1] * (0.88 * group + 0.12 * ((r1 * 17.3) % 1)));
        // the top rows leave first, and along each row those nearest the gangway
        outKey.push(0.82 * height + 0.1 * (1 - Math.min(exit / SHUFFLE, 1)) + 0.08 * ((r2 * 29.9) % 1));

        // --- what the fan wears, and its habits ---
        const top = (inAway ? pickAwayTop : onKop ? pickKopTop : pickHomeTop)(q);
        const red = RED.has(top);
        const inner = !red && !inAway && (q * 7.31) % 1 < 0.3 ? ((q * 13.7) % 1 < 0.8 ? ((q * 29.3) % 1 < 0.6 ? 0 : 1) : 8) + 1 : 0;
        const style = pickStyle((q * 3.17) % 1);
        const hat = (q * 17.9) % 1 < 0.15 ? (inAway ? AWAY_HATS[pickAwayHat((q * 41.3) % 1)] : HATS[pickHat((q * 41.3) % 1)]) + 1 : 0;
        let habits = 0;
        if ((w * 3.71) % 1 < (onKop ? 0.6 : inAway ? 0.55 : 0.45)) habits |= HABIT.scarf;
        if (red && (w * 19.1) % 1 < 0.35) habits |= HABIT.number;
        if ((w * 23.7) % 1 < (onKop ? (height > 0.3 ? 0.13 : 0.05) : inAway ? 0.08 : 0.02)) habits |= HABIT.standsAnyway;
        if (!onKop && !inAway && (w * 31.3) % 1 < 0.015) habits |= HABIT.noShow;
        if ((q * 5.53) % 1 < 0.25) habits |= HABIT.oneArm;
        if (hat === 1 && (q * 61.7) % 1 < 0.3) habits |= HABIT.hatBand;
        if (inAway) {
          const wear = pickAwayWear((w * 43.1) % 1);
          if (wear === 1) habits |= HABIT.awayB;
          if (wear === 2) habits |= HABIT.awayOwn;
          if (hat && (w * 53.9) % 1 < 0.6) habits |= HABIT.awayHat;
        }
        look.push(top, inner, pickSkin(w) + 8 * pickHair((w * 7.77) % 1) + 64 * style, pickTrousers((w * 13.3) % 1) + 8 * hat);
        const keen = onKop ? KEEN.kop : inAway ? KEEN.away : KEEN.home;
        kind.push(inAway ? 1 : inGap ? 2 : 0, keen[0] + keen[1] * ((r3 * 11.3) % 1), habits, r3);
        tierOf.push(tierKey);
        if (onKop) kop++;
        if (inAway) away++;
      }
    }
  }

  const n = seat.length / 4;
  const tSeats = performance.now();
  // the turns to come in and to leave, as shares of the house: the fill the director gives is how many are in
  const turn = (keys: number[], width: number, slot: number): void => {
    // each key with its seat's number in its lowest digits, so that a plain numeric sort orders the seats
    const packed = new Float64Array(n), room = 1 << 18;
    for (let i = 0; i < n; i++) packed[i] = Math.floor(keys[i] * 1e6) * room + i;
    packed.sort();
    for (let at = 0; at < n; at++) rnd[(packed[at] % room) * 4 + slot] = ((at + 0.5) / n) * (1 - width);
  };
  turn(inKey, FILL_IN, 2);
  turn(outKey, FILL_OUT, 3);

  // the clear height over every seat, under the tier above, the boxes or the roof
  const t0 = performance.now();
  const rooms = headroom(k, seat, n);
  for (let i = 0; i < n; i++) {
    row[i * 4 + 3] = rooms[i];
    // a seat with no room even to sit, buried under the tier above, stays empty
    if (rooms[i] < SIT_ROOM && !(kind[i * 4 + 2] & HABIT.noShow)) kind[i * 4 + 2] += HABIT.noShow;
  }
  if (import.meta.env.DEV) {
    const low = new Map<string, number>(), short = new Map<string, number>();
    const none = rooms.filter((h) => h < SIT_ROOM).length;
    rooms.forEach((h, i) => {
      if (h < STAND_ROOM) low.set(tierOf[i], (low.get(tierOf[i]) ?? 0) + 1);
      else if (h < REACH_ROOM) short.set(tierOf[i], (short.get(tierOf[i]) ?? 0) + 1);
    });
    const list = (mp: Map<string, number>): string => [...mp].map(([t, c]) => `${t}: ${c}`).join(', ') || 'none';
    console.info(`Anfield: crowd: ${n} seats laid out in ${Math.round(tSeats - tStart)} ms, their turns in ${Math.round(t0 - tSeats)} ms and their headroom in ${Math.round(performance.now() - t0)} ms. No room to stand (tier: seats): ${list(low)}, of which ${none} have none even to sit and stay empty. Room to stand but not to reach up: ${list(short)}.`);
  }
  return {
    n,
    seat: new Float32Array(seat),
    row: new Float32Array(row),
    rand: new Float32Array(rnd),
    look: new Float32Array(look),
    kind: new Float32Array(kind),
    kop,
    away,
  };
}

/**
 * The clear height over each seat, up to a cap: how far up a line from the
 * seat goes before it meets anything built so far, as the tier above, the
 * hospitality boxes or the roof. Read from the tile's own triangles through a
 * grid on the ground, so that each seat asks only the few that are over it.
 */
function headroom(k: Build, seat: number[], n: number): Float32Array {
  const pos = k.b.added.pos, CELL = 2, cap = REACH_ROOM + 0.5;
  const X0 = k.board.x0, Z0 = k.board.z0;
  const NX = Math.ceil((k.board.x1 - X0) / CELL), NZ = Math.ceil((k.board.z1 - Z0) / CELL);
  const grid: (number[] | undefined)[] = new Array(NX * NZ);
  const cellX = (x: number): number => Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / CELL)));
  const cellZ = (z: number): number => Math.min(NZ - 1, Math.max(0, Math.floor((z - Z0) / CELL)));
  for (let t = 0, tris = pos.length / 9; t < tris; t++) {
    const o = t * 9;
    const ax = pos[o], ay = pos[o + 1], az = pos[o + 2], bx = pos[o + 3], by = pos[o + 4], bz = pos[o + 5], cx = pos[o + 6], cy = pos[o + 7], cz = pos[o + 8];
    // what stands upright is never met by an upright line, and nothing this low is over a seat
    if (Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) < 1e-6 || Math.max(ay, by, cy) < 0.6) continue;
    const i0 = cellX(Math.min(ax, bx, cx)), i1 = cellX(Math.max(ax, bx, cx));
    const j0 = cellZ(Math.min(az, bz, cz)), j1 = cellZ(Math.max(az, bz, cz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (grid[j * NX + i] ??= []).push(t);
  }
  const room = new Float32Array(n);
  for (let s = 0; s < n; s++) {
    const x = seat[s * 4], y = seat[s * 4 + 1], z = seat[s * 4 + 2];
    let best = cap;
    const cell = grid[cellZ(z) * NX + cellX(x)];
    for (let c = 0, cn = cell ? cell.length : 0; c < cn; c++) {
      const o = cell![c] * 9;
      const ax = pos[o], az = pos[o + 2], bx = pos[o + 3], bz = pos[o + 5], cx = pos[o + 6], cz = pos[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      // (anything lower than the seat is at the fan's feet, such as a band along the tier's front, and is no ceiling)
      const h = u * pos[o + 1] + v * pos[o + 4] + (1 - u - v) * pos[o + 7] - y;
      if (h > BODY.seat && h < best) best = h;
    }
    room[s] = best;
  }
  return room;
}

// ---------------------------------------------------------------------------
// The shader
// ---------------------------------------------------------------------------

const f = (v: number): string => v.toFixed(5);

const VERT_PARS = /* glsl */ `
attribute vec4 iSeat;
attribute vec4 iRow;
attribute vec4 iRand;
attribute vec4 iLook;
attribute vec4 iKind;
uniform float uCT;
uniform float uCFill;
uniform float uCOrder;
uniform float uCMood0;
uniform float uCAwayOn;
uniform vec4 uCHomeA[2];
uniform vec4 uCHomeB[2];
uniform vec4 uCAwayA[2];
uniform vec4 uCAwayB[2];
varying vec4 vCS;
flat varying vec4 vCJ;
flat varying vec4 vCH;
flat varying vec4 vCP;
flat varying vec4 vCL;
flat varying vec4 vCK;
flat varying vec4 vCX;
float cBit(float v, float b) { return mod(floor(v / b + 0.001), 2.0); }
float cShare(float th, float share) { return smoothstep(th * 0.92, th * 0.92 + 0.08, share); }
`;

const VERT = /* glsl */ `
{
  float side = iKind.x, habits = iKind.z, r3 = iKind.w;
  float isAway = step(0.5, side) * step(side, 1.5) * step(0.5, uCAwayOn);
  float isGap = step(1.5, side) * step(0.5, uCAwayOn);

  // here when the ground is fuller than this seat's turn, coming in or going out
  float rank = mix(iRand.z, iRand.w, uCOrder);
  float pres = clamp((uCFill - rank) / mix(${f(FILL_IN)}, ${f(FILL_OUT)}, uCOrder), 0.0, 1.0);
  pres *= (1.0 - isGap) * (1.0 - cBit(habits, 16.0));

  // the mood, eased from the last one, each fan a little out of step with the next
  float ease = smoothstep(0.0, 1.0, (uCT - uCMood0 - iRand.y * ${f(DELAY)}) / ${f(EASE)});
  vec4 A = mix(mix(uCHomeA[0], uCHomeA[1], ease), mix(uCAwayA[0], uCAwayA[1], ease), isAway);
  vec4 B = mix(mix(uCHomeB[0], uCHomeB[1], ease), mix(uCAwayB[0], uCAwayB[1], ease), isAway);

  // a share of the crowd in a pose is who is in it; nobody stands or reaches up into the tier above
  float room = iRow.w;
  float canStand = step(${f(STAND_ROOM)}, room), canReach = step(${f(REACH_ROOM)}, room);
  float slump = cShare(fract(r3 * 7.13), B.x);
  float clap = cShare(fract(r3 * 13.7), B.y) * (1.0 - slump);
  float stand = max(A.x, cBit(habits, 4.0) * (1.0 - step(0.05, B.x))) * canStand;
  float up = cShare(fract(r3 * 3.31), A.y) * canReach;
  float scarf = A.z * canReach;
  float jump = A.w * iKind.y * canReach;

  // now and then, sitting, one claps, points, or turns to a neighbour
  float cyc = fract(uCT / (7.0 + 9.0 * iRand.x) + iRand.y * 3.7);
  float act = smoothstep(0.0, 0.02, cyc) * (1.0 - smoothstep(0.07, 0.09, cyc));
  act *= (1.0 - stand) * (1.0 - slump) * (1.0 - up) * (1.0 - scarf);
  float kindOf = fract(r3 * 29.3);
  clap = max(clap, act * step(kindOf, 0.4));
  float raise = act * step(0.4, kindOf) * step(kindOf, 0.7);
  float turn = act * step(0.7, kindOf) * sign(fract(r3 * 53.1) - 0.5);

  // the body, from the seat up, in units
  float sh = mix(${f(BODY.sitShoulder)}, ${f(BODY.standShoulder)}, stand) - ${f(BODY.slumpShoulder)} * slump;
  float hip = mix(${f(BODY.sitHip)}, ${f(BODY.standHip)}, stand);
  float hd = sh + ${f(BODY.neck)} - ${f(BODY.slumpHead)} * slump;
  vec2 rest = vec2(mix(${f(BODY.shoulder * 0.6)}, ${f(BODY.shoulder * 0.95)}, stand), hip + mix(0.05, -0.02, stand));
  vec2 hl = vec2(-rest.x, rest.y), hr = rest;
  // clapping: the hands meet in front of the chest
  float beat = max(sin(6.2832 * (uCT * 2.6 + iRand.x * 5.0)), 0.0);
  hl = mix(hl, vec2(-0.014 - 0.03 * beat, sh - 0.12), clap);
  hr = mix(hr, vec2(0.014 + 0.03 * beat, sh - 0.12), clap);
  // arms up in a V, or one fist, pumping as they jump
  float hz = 1.7 + 0.6 * iRand.x;
  float pump = 0.025 * sin(6.2832 * (uCT * hz + iRand.x * 7.0));
  float one = cBit(habits, 32.0);
  hl = mix(hl, vec2(-${f(BODY.shoulder + BODY.upOut)}, sh + ${f(BODY.upRise)} + pump), up * (1.0 - one));
  hr = mix(hr, vec2(${f(BODY.shoulder + BODY.upOut)}, sh + ${f(BODY.upRise)} - pump), max(up, raise));
  // the scarf held up over the head with both hands, swaying a little
  float sway = 0.03 * sin(6.2832 * (uCT * 0.2 + iRand.x * 0.12));
  hl = mix(hl, vec2(-${f(BODY.scarfOut)} + sway, sh + ${f(BODY.scarfRise)}), scarf);
  hr = mix(hr, vec2(${f(BODY.scarfOut)} + sway, sh + ${f(BODY.scarfRise)} + 0.012 * sin(6.2832 * (uCT * 0.2 + 0.3))), scarf);
  // downcast, some hold their heads
  float hold = slump * step(0.7, fract(r3 * 13.7));
  hl = mix(hl, vec2(${f(-BODY.head * 0.95)}, hd + 0.01), hold);
  hr = mix(hr, vec2(${f(BODY.head * 0.95)}, hd + 0.01), hold);

  // the view: which way is across and up the screen, how steeply it looks down, and whether it sees the fan's face
  vec3 cR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 cB = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float es = clamp(cB.y, 0.0, 1.0), ec = sqrt(max(0.0, 1.0 - es * es));
  // seen from above a figure is shorter on the screen, though its head is as round
  float sq = ec + 0.2 * es;
  vec2 face = vec2(cos(iSeat.w), sin(iSeat.w));
  float flat2 = length(cB.xz);
  float front = flat2 > 0.001 ? dot(face, cB.xz / flat2) : 1.0;
  float wk = mix(0.62, 1.0, abs(front));
  float SH = ${f(BODY.shoulder)} * wk;
  vec2 L = vec2(hl.x * wk, hl.y * sq), R = vec2(hr.x * wk, hr.y * sq);

  // where the card stands: on the seat, a jump above it, sunk into it as the fan comes or goes,
  // shuffling to the gangway on the way out, and as deep as the chest so that the rows behind never cut it
  float hop = abs(sin(3.14159 * (uCT * hz + iRand.x * 7.0)));
  vec3 f3 = vec3(face.x, 0.0, face.y);
  vec3 base = iSeat.xyz - f3 * mix(${f(BODY.sitBack)}, ${f(BODY.standBack)}, stand);
  // coming in, a fan rises into its seat as it appears; going, it walks to the gangway and only then fades
  float gone = 1.0 - pres;
  base.y += jump * ${f(BODY.jump)} * hop - gone * ${f(BODY.sink)} * (1.0 - uCOrder);
  base += vec3(iRow.x, 0.0, iRow.y) * iRow.z * min(gone / 0.65, 1.0) * uCOrder;
  float fade = smoothstep(0.0, mix(1.0, 0.35, uCOrder), pres);
  base += cB * (mix(hip, sh, 0.5) * es + 0.006 * (fract(r3 * 91.7) - 0.5));

  // sitting, the thighs run forward from the hips to the knees, and the shins down from them to the floor:
  // where the knees are on the screen, and how long the shins look
  vec2 knee = vec2(dot(f3, cR), dot(f3, cU)) * ${f(BODY.thigh)} * (1.0 - stand);
  float shin = ${f(BODY.shin)} * ec * (1.0 - stand);
  float halfW = max(max(SH + 0.04, abs(knee.x) + 0.1), max(abs(L.x), abs(R.x)) + ${f(BODY.arm + 0.04)});
  float topV = max(hd * sq + ${f(BODY.head + 0.03)}, max(L.y, R.y) + ${f(BODY.scarfHalf + 0.03)});
  float botV = min(-0.05, hip * sq + knee.y - shin - 0.04);
  float su = position.x * halfW, sv = mix(botV, topV, position.y);
  transformed = base + (cR * su + cU * sv) * step(0.001, pres);
  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  transformedNormal = vec3(0.0, 0.0, 1.0);
  vNormal = transformedNormal;

  vCS = vec4(su, sv, fade, front);
  vCJ = vec4(sh * sq, hip * sq, hd * sq, SH);
  vCH = vec4(L, R);
  vCP = vec4(stand, scarf, slump, isAway);
  vCL = iLook;
  vCK = vec4(habits, turn * 0.014, dot(face, cR.xz), es);
  vCX = vec4(knee, shin, 0.0);
}
`;

const FRAG_PARS = /* glsl */ `
uniform vec3 uCPal[${PALETTE.length}];
uniform vec3 uCAwayCol[2];
uniform vec3 uCHomeCol[2];
uniform float uCCut;
uniform float uCFlood;
varying vec4 vCS;
flat varying vec4 vCJ;
flat varying vec4 vCH;
flat varying vec4 vCP;
flat varying vec4 vCL;
flat varying vec4 vCK;
flat varying vec4 vCX;
float cBit(float v, float b) { return mod(floor(v / b + 0.001), 2.0); }
float cSeg(vec2 p, vec2 a, vec2 b, out float t) {
  vec2 pa = p - a, ba = b - a;
  t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * t);
}
float cBox(vec2 p, vec2 c, vec2 h, float r) {
  vec2 q = abs(p - c) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

const FRAG = /* glsl */ `
vec3 crowdN = vec3(0.0, 0.0, 1.0);
{
  vec2 p = vCS.xy;
  float px = max(fwidth(p.x), 1e-5);
  float sh = vCJ.x, hip = vCJ.y, hv = vCJ.z, SH = vCJ.w;
  vec2 L = vCH.xy, R = vCH.zw;
  float stand = vCP.x, scarf = vCP.y, away = vCP.w;
  float habits = vCK.x, front = vCS.w;
  bool seenFront = front > 0.0;
  // far off, every fan is at least a dot of colour
  float grow = clamp(px * 0.55 - 0.02, 0.0, px * 0.5);

  // the head and the neck
  vec2 hc = vec2(vCK.y, hv);
  vec2 ho = (p - hc) / ${f(BODY.head)};
  float dHead = (length(ho) - 1.0) * ${f(BODY.head)} - grow;
  float dNeck = cBox(p, vec2(hc.x, (sh + hv) * 0.5), vec2(0.03, (hv - sh) * 0.5 + 0.01), 0.0) - grow;
  // the body: broader at the shoulders than at the hips, its shoulders rounded
  float tt = clamp((p.y - hip) / max(sh - hip, 0.001), 0.0, 1.0);
  float hw = mix(SH * ${f(BODY.hipShare)}, SH, tt);
  vec2 tq = vec2(abs(p.x) - hw + 0.035, max(hip - 0.03 - p.y, p.y - sh + 0.035));
  float dTorso = length(max(tq, 0.0)) + min(max(tq.x, tq.y), 0.0) - 0.035 - grow;
  // the arms, from each shoulder to its hand; seen from behind, a hand held in front of the body is hidden by it
  vec2 aL = vec2(-SH * 0.84, sh - 0.025), aR = vec2(SH * 0.84, sh - 0.025);
  float tL, tR;
  float dArmL = cSeg(p, aL, L, tL) - ${f(BODY.arm)} - grow;
  float dArmR = cSeg(p, aR, R, tR) - ${f(BODY.arm)} - grow;
  if (!seenFront && L.y < sh - 0.02 && dTorso < 0.0) dArmL = 1.0;
  if (!seenFront && R.y < sh - 0.02 && dTorso < 0.0) dArmR = 1.0;
  // the legs: standing, two; sitting and seen from the front, the thighs coming forward, foreshortened, and the shins below
  float dLegs = 1.0, tG;
  if (stand > 0.5) {
    dLegs = min(cSeg(p, vec2(-0.045, hip), vec2(-0.052, 0.025), tG), cSeg(p, vec2(0.045, hip), vec2(0.052, 0.025), tG)) - ${f(BODY.leg)} - grow;
  } else if (front > -0.2) {
    // the thighs from the hips to the knees, side by side from the front and one over the other from the side, and the shins below
    vec2 hp = vec2(0.0, hip), kn = hp + vCX.xy, so = vec2(0.06 * abs(front), 0.0), down = vec2(0.0, vCX.z);
    float lap = cSeg(p, hp, kn, tG) - mix(0.065, SH * 0.8, abs(front));
    float shins = min(cSeg(p, kn - so, kn - so - down, tG), cSeg(p, kn + so, kn + so - down, tG)) - ${f(BODY.leg * 0.8)};
    dLegs = min(lap, shins) - grow;
  }
  // the scarf, stretched between the hands
  float tS = 0.0, dScarf = 1.0;
  if (scarf > 0.3) dScarf = cSeg(p, L - vec2(0.012, 0.0), R + vec2(0.012, 0.0), tS) - ${f(BODY.scarfHalf)} - grow;

  float dAll = min(min(min(dHead, dNeck), min(dTorso, dLegs)), min(min(dArmL, dArmR), dScarf));
  diffuseColor.a = clamp(0.5 - dAll / px, 0.0, 1.0) * vCS.z;
  if (diffuseColor.a < uCCut) discard;

  // what it wears: its own, or the visitors' colours in the away end
  float awayPick = mod(floor(habits / 64.0 + 0.001), 4.0);
  vec3 shirt = uCPal[int(vCL.x + 0.5)];
  if (away > 0.5 && awayPick < 1.5) shirt = uCAwayCol[int(awayPick + 0.5)];
  vec3 inner = uCPal[int(max(vCL.y - 1.0, 0.0) + 0.5)];
  float style = floor(vCL.z / 64.0 + 0.001);
  vec3 skin = uCPal[${SKIN0} + int(mod(vCL.z, 8.0) + 0.5)];
  vec3 hair = uCPal[${HAIR0} + int(mod(floor(vCL.z / 8.0 + 0.001), 8.0) + 0.5)];
  float hat = floor(vCL.w / 8.0 + 0.001);
  vec3 trousers = uCPal[${TROUSERS0} + int(mod(vCL.w, 8.0) + 0.5)];
  vec3 hatCol = uCPal[int(max(hat - 1.0, 0.0) + 0.5)];
  if (away > 0.5 && cBit(habits, 512.0) > 0.5) hatCol = uCAwayCol[0];
  vec3 sc0 = away > 0.5 ? uCAwayCol[0] : uCHomeCol[0];
  vec3 sc1 = away > 0.5 ? uCAwayCol[1] : uCHomeCol[1];

  // the part on top here: the scarf held up, the arms, the head, the neck, the body, the legs
  float e = 0.5 * px;
  vec3 col;
  float dSel;
  if (dScarf < e) {
    col = mix(sc0, sc1, step(0.66, fract(tS * length(R - L) / 0.075)));
    crowdN = normalize(vec3(0.0, 0.3, 1.0));
    dSel = dScarf;
  } else if (min(dArmL, dArmR) < e) {
    bool left = dArmL < dArmR;
    vec2 a = left ? aL : aR, h = left ? L : R;
    float t = left ? tL : tR;
    col = (1.0 - t) * length(h - a) < 0.05 ? skin : shirt;
    vec2 off = clamp((p - mix(a, h, t)) / ${f(BODY.arm)}, -1.0, 1.0);
    crowdN = normalize(vec3(off, sqrt(max(0.0, 1.0 - dot(off, off)))));
    dSel = left ? dArmL : dArmR;
  } else if (dHead < e) {
    vec2 o = clamp(ho, -1.0, 1.0);
    crowdN = normalize(vec3(o, sqrt(max(0.0, 1.0 - dot(o, o)))));
    // a face seen from the front, a profile from the side, the back of the head from behind
    if (style > 1.5) col = skin;
    else if (front > 0.45) col = (o.y > 0.36 - 0.12 * abs(o.x) || (style > 0.5 && abs(o.x) > 0.62 && o.y > -0.55)) ? hair : skin;
    else if (front > -0.45) col = (o.x * sign(vCK.z) > 0.12 && o.y < 0.35) ? skin : hair;
    else col = hair;
    if (hat > 0.5 && o.y > (seenFront ? 0.08 : -0.05)) {
      col = hatCol;
      if (cBit(habits, 256.0) > 0.5 && o.y < 0.3) col = uCHomeCol[1];
    }
    dSel = dHead;
  } else if (dNeck < e) {
    col = skin;
    dSel = dNeck;
  } else if (dTorso < e) {
    col = shirt;
    float nx = clamp(p.x / max(hw, 0.001), -1.0, 1.0) * 0.7;
    crowdN = normalize(vec3(nx, 0.15, sqrt(max(0.0, 1.0 - nx * nx))));
    // a jacket open over a shirt, or a number on the back
    if (seenFront && vCL.y > 0.5 && abs(p.x) < SH * 0.26 && p.y > hip + 0.02) col = inner;
    if (!seenFront && cBit(habits, 2.0) > 0.5 && abs(p.x) < 0.045 && abs(p.y - mix(hip, sh, 0.58)) < 0.05 && abs(p.x) > 0.006) col = vec3(0.86);
    dSel = dTorso;
  } else {
    col = trousers;
    crowdN = stand > 0.5 ? normalize(vec3(0.0, 0.1, 1.0)) : normalize(vec3(0.0, 0.6, 0.8));
    dSel = dLegs;
  }
  // a scarf round the neck, its ends hanging down the front, for those who wear one and do not hold it up
  if (cBit(habits, 1.0) > 0.5 && scarf < 0.3 && (dTorso < e || dNeck < e) && min(dArmL, dArmR) >= e && dHead >= e) {
    if (abs(p.x) < SH * 0.62 && p.y > sh - 0.045 && p.y < sh + 0.018) col = mix(sc0, sc1, step(0.6, fract(p.x / 0.05 + 0.25)));
    else if (seenFront && abs(abs(p.x) - SH * 0.3) < 0.022 && p.y < sh && p.y > sh - 0.6 * (sh - hip)) col = mix(sc0, sc1, step(0.6, fract(p.y / 0.05)));
  }
  // close up, a line of ink round each part, as everything in the city has
  float ink = 1.0 - smoothstep(0.012, 0.03, px);
  col *= 1.0 - 0.4 * ink * (1.0 - smoothstep(0.4 * px, 1.6 * px, -dSel));
  diffuseColor.rgb = col;
}
`;

const FRAG_EMISSIVE = /* glsl */ `
  normal = crowdN;
  // lit by the floodlights at night, and by the street where it is near
  totalEmissiveRadiance += diffuseColor.rgb * uNight * uCFlood;
  totalEmissiveRadiance += diffuseColor.rgb * streetLight(vWPos) * uNight * 0.7;
`;

// ---------------------------------------------------------------------------
// The crowd
// ---------------------------------------------------------------------------

export function createCrowd(k: Build): Crowd {
  const built = performance.now();
  const s = layout(k);

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('iSeat', new THREE.InstancedBufferAttribute(s.seat, 4));
  geo.setAttribute('iRow', new THREE.InstancedBufferAttribute(s.row, 4));
  geo.setAttribute('iRand', new THREE.InstancedBufferAttribute(s.rand, 4));
  geo.setAttribute('iLook', new THREE.InstancedBufferAttribute(s.look, 4));
  geo.setAttribute('iKind', new THREE.InstancedBufferAttribute(s.kind, 4));
  geo.instanceCount = s.n;

  const v4 = (): THREE.Vector4 => new THREE.Vector4();
  const u = {
    uCT: { value: 0 },
    uCFill: { value: 0 },
    uCOrder: { value: 0 },
    uCMood0: { value: -100 },
    uCAwayOn: { value: 0 },
    uCHomeA: { value: [v4(), v4()] },
    uCHomeB: { value: [v4(), v4()] },
    uCAwayA: { value: [v4(), v4()] },
    uCAwayB: { value: [v4(), v4()] },
    uCPal: { value: PALETTE.map((c) => new THREE.Color(c)) },
    uCAwayCol: { value: [new THREE.Color(0xffffff), new THREE.Color(0x1c2a4a)] },
    uCHomeCol: { value: LIVERPOOL.colours.map((c) => new THREE.Color(c)) },
    uCCut: { value: 0.02 },
    uCFlood: { value: FLOOD },
  };

  const mat = toon({ vertexColors: false, color: 0xffffff });
  // the edges of every fan are smoothed by the picture's multisampling, with no sorting
  mat.alphaToCoverage = true;
  patch(mat, 'anfield-crowd', k.look, {
    uniforms: u,
    vertPars: VERT_PARS,
    vertBegin: VERT,
    fragPars: FRAG_PARS,
    fragColor: FRAG,
    fragEmissive: FRAG_EMISSIVE,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'anfield-crowd';
  // the shadows are drawn once, so a crowd that moves casts none; it does sit in the roofs' shade
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // not in the mirror image of wet streets, and not something the checks of what is built can hit
  mesh.layers.set(1);
  mesh.raycast = () => {};
  // with no multisampling, an edge is cut where it is half covered
  mesh.onBeforeRender = (renderer) => {
    const rt = renderer.getRenderTarget();
    u.uCCut.value = rt && rt.samples > 0 ? 0.02 : 0.5;
  };
  mesh.visible = false;
  k.group.add(mesh);

  // --- the state the director sets ---
  let now = 0, first = true;
  let fillAsked = 0, mood: Mood = 'empty';
  let awayKey = '';
  const setPose = (to: Mood): void => {
    // where the crowd is now: if the last change is still under way, from about where it has got to
    const since = now - u.uCMood0.value;
    const done = Math.min(1, Math.max(0, (since - DELAY / 2) / EASE));
    const blend = done * done * (3 - 2 * done);
    const next = MOODS[to];
    const set = (pair: THREE.Vector4[], target: V4): void => {
      pair[0].lerp(pair[1], blend);
      pair[1].set(...target);
    };
    set(u.uCHomeA.value, next.home[0]);
    set(u.uCHomeB.value, next.home[1]);
    set(u.uCAwayA.value, next.away[0]);
    set(u.uCAwayB.value, next.away[1]);
    u.uCMood0.value = now;
  };
  const applyFill = (f: number, away: [string, string] | null): void => {
    fillAsked = Math.min(1, Math.max(0, f));
    u.uCAwayOn.value = away ? 1 : 0;
    const key = away ? away.join() : '';
    if (away && key !== awayKey) {
      u.uCAwayCol.value[0].set(away[0]);
      u.uCAwayCol.value[1].set(away[1]);
    }
    awayKey = key;
  };
  const applyMood = (next: Mood): void => {
    if (next === mood) return;
    setPose(next);
    mood = next;
  };

  // --- on the development server, a handle to try the moods by hand; while it holds, the director is not heard ---
  let held = false;
  let heard: { f: number; away: [string, string] | null; mood: Mood } = { f: 0, away: null, mood: 'empty' };
  if (import.meta.env.DEV) {
    (window as unknown as { anfieldCrowd: unknown }).anfieldCrowd = {
      state: () => ({ mood, fill: fillAsked, shown: Math.round(u.uCFill.value * 1000) / 1000, seats: s.n, kop: s.kop, away: s.away, visitors: u.uCAwayOn.value > 0.5, held }),
      mood: (m: Mood) => {
        held = true;
        applyMood(m);
      },
      fill: (f: number, away: [string, string] | null = null) => {
        held = true;
        applyFill(f, away);
      },
      release: () => {
        held = false;
        applyFill(heard.f, heard.away);
        applyMood(heard.mood);
      },
    };
  }
  console.info(`Anfield: crowd: ${s.n} seats (${s.kop} on the Kop, ${s.away} in the away end), ${s.n * 2} triangles in one instanced mesh and none in the tile's own, built in ${Math.round(performance.now() - built)} ms.`);

  return {
    fill(f, away) {
      heard = { ...heard, f, away };
      if (!held) applyFill(f, away);
    },
    mood(next) {
      heard = { ...heard, mood: next };
      if (!held) applyMood(next);
    },
    update(dt, time) {
      now = time;
      u.uCT.value = time;
      // the fill eases after a jump, so that the stands fill or empty in a second or two and not at once
      const want = mood === 'empty' ? 0 : fillAsked;
      if (first) u.uCFill.value = want;
      else u.uCFill.value += Math.max(-FILL_RATE * dt, Math.min(FILL_RATE * dt, want - u.uCFill.value));
      // the order of leaving holds while they leave, and the order of coming in otherwise
      const order = mood === 'leaving' ? 1 : 0;
      u.uCOrder.value += Math.max(-dt, Math.min(dt, order - u.uCOrder.value));
      if (first && mood !== 'leaving') u.uCOrder.value = 0;
      first = false;
      mesh.visible = u.uCFill.value > 1e-4;
    },
  };
}
