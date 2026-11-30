// A match at Anfield: two teams of eleven in their kits, three officials, the
// two touchlines' staff and a ball. They walk out of the tunnel side by side,
// line up across the halfway line facing the Main Stand and shake hands, play
// two halves of passes, tackles, shots, saves and goals, go in at half-time
// and come out again, and at the end Liverpool applaud the Kop and everyone
// walks off. The director (show.ts) says when; this file plays it.
//
// It is readable football, not a simulation. When the match starts it is
// planned from its seed: two to four goals, more often Liverpool's, and a few
// chances, each at a time in its half and each with a way of being scored
// that a fan would know: Szoboszlai's free kick, Mac Allister's strike from
// the edge of the box, Van Dijk's header from a corner, Alisson's save, and in
// the Legends match Gerrard's fists, Suárez's knee slide, Torres's finger,
// Dalglish's arms, Fowler's fists, Alonso from his own half, Barnes from
// halfway, Klopp's fist pumps and Dudek's wobbling legs. Between them the ball
// goes from player to player in open play, and the side whose moment comes
// next is helped to the ball.
//
// Everyone is a figure of a few boxes. Every box of every figure is one
// instance of one instanced mesh, riding one of the figure's twelve bones and
// coloured once a match; the shadows are a second instanced mesh, and the
// ball a third. Liverpool attack the Anfield Road end (north on the board) in
// the first half and the Kop in the second.
//
// On the development server, `anfieldMatch` in the console: `state()`,
// `beats()`, `now(how, side)` to play a moment at once ('freekick', 'edge',
// 'corner', 'cross', 'open', 'solo', 'ownhalf', 'dink', 'longshot', 'keeper',
// or a chance: 'save', 'great', 'wide'), and `next({ legends, level })` for
// the match after.

import * as THREE from 'three';
import { rng } from '../../engine/geo';
import type { Build } from '../../engine/tile';
import { COACHES, FLAG, HEAD_COACH, KLOPP, LEGENDS, REFEREE_KITS, SQUAD, ballFor, type Celebration, type Kit, type Look, type Player, type Signature, type Staff } from './kits';
import { PITCH, SPOT, STANDS, m } from './plan';

/** A team as it takes the field. */
export interface Team {
  name: string;
  code: string;
  kit: Kit;
  keeper: Kit;
  players: Player[];
}

/** What happens in a match, as the director hears it. */
export type MatchEvent =
  | { kind: 'kickoff'; half: 1 | 2 }
  | { kind: 'chance'; side: 'home' | 'away' }
  /** `added` is the minute of stoppage time, as 45+2; `moment` names a moment a player is known for. */
  | { kind: 'goal'; side: 'home' | 'away'; scorer: string; minute: number; added?: number; moment?: string }
  | { kind: 'halftime' }
  /** `pens` is the shoot-out's score, when there was one. */
  | { kind: 'fulltime'; score: [number, number]; pens?: [number, number] }
  /** A kick in a shoot-out. */
  | { kind: 'shootout'; side: 'home' | 'away'; scored: boolean; taker: string; pens: [number, number] }
  /** Something a player or a manager is known for, as it happens: 'thunderbolt', 'great save', 'wobble', 'fist pumps'. */
  | { kind: 'moment'; who: string; what: string };

export type Phase = 'off' | 'walkout' | 'lineup' | 'first' | 'halftime' | 'second' | 'fulltime' | 'leaving';

export interface Match {
  /** Puts the two teams in the tunnel, ready to walk out: home in Liverpool's kit. */
  setup(home: Team, away: Team, o?: { legends?: boolean; seed?: number }): void;
  /** Walks them out of the tunnel, lines them up and then plays the match through, each half lasting `half` seconds. */
  start(o: { half: number; halftime: number }): void;
  /** Called on every frame. */
  update(dt: number, time: number): void;
  /** Takes everyone off the pitch at once, and hides them. */
  clear(): void;
  readonly phase: Phase;
  /** The match's own minute, 0 to 90. */
  readonly minute: number;
  readonly score: [number, number];
  /** Tells `fn` whatever happens. */
  on(fn: (e: MatchEvent) => void): void;
}

// ---------------------------------------------------------------------------
// The pitch, in the board's coordinates (plan.ts and pitch.ts)
// ---------------------------------------------------------------------------

const P = PITCH;
const CX = SPOT.x, CZ = SPOT.z;
/** Half the pitch's length and width, and how far across a side's shape spreads. */
const HL = (P.z1 - P.z0) / 2, HW = (P.x1 - P.x0) / 2, WIDE = HW - 1.6;
const GOAL_W = m(7.32) / 2, BAR = m(2.44), NET = m(2);
const BOX = m(16.5), SIX = m(5.5), PEN = m(11), CIRCLE = m(9.15);
/** The top of the grass, where feet stand. */
const GROUND = 0.032;
/** The ball: half as large again as at scale, so that it reads. */
const BALL_R = 0.13;
/** The Main Stand's front, and the tunnel out of it beside the halfway line. */
const FRONT = STANDS.find((s) => s.id === 'main')!.x1;
const TZ = SPOT.z + m(2.5);
/** Walking in, past this a figure is under the tunnel's roof and out of sight. */
const T_HIDE = FRONT - m(3.6);
const T_BACK = FRONT - m(4.6);
const T_MOUTH = FRONT + m(2.6);
/** Where the touchline's staff stand, in the gap the boards leave in front of the dugouts. */
const BENCH_X = FRONT + m(2.9);
/** Where the teams line up before kick-off, facing the Main Stand. */
const LINE_X = CX - m(18);

const WALK = 2.6, JOG = 4.4, RUN = 6.2, SPRINT = 7.4;

// ---------------------------------------------------------------------------
// Small sums
// ---------------------------------------------------------------------------

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (u: number): number => u * u * (3 - 2 * u);
const hyp = Math.hypot;
/** Turns an angle towards another by at most `step`, the short way round. */
function turn(a: number, b: number, step: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + clamp(d, -step, step);
}
/** A colour's red, green and blue from 0 to 1, from a CSS hex colour. */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const colourGap = (a: string, b: string): number => {
  const p = rgb(a), q = rgb(b);
  return hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const light = (hex: string): number => {
  const [r, g, b] = rgb(hex);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// A figure: twelve bones, and boxes that ride them
// ---------------------------------------------------------------------------

const ROOT = 0, PELVIS = 1, CHEST = 2, HEAD = 3, THIGH_L = 4, SHIN_L = 5, THIGH_R = 6, SHIN_R = 7, UPPER_L = 8, FORE_L = 9, UPPER_R = 10, FORE_R = 11;
const BONES = 12;

/**
 * A figure 1.80 m tall stands 1.3 units here, a touch larger than the
 * ground's 1:143, as players read better on the pitch. Each is scaled by his
 * own height. Lengths are in units for a figure of 1.80 m: the hips at 0.625,
 * the shoulders 0.395 above them, the neck 0.445 above them.
 */
const FIG = { hipY: 0.625, hipZ: 0.075, thigh: 0.29, shY: 0.395, shZ: 0.2, upper: 0.205, neck: 0.445 };

/** One box of a figure: the bone it rides, its middle and its size (forward, up, across) in that bone's frame. */
interface Part { bone: number; c: [number, number, number]; s: [number, number, number]; color: string; roll?: number }

/** What a figure wears, part by part. */
interface Outfit {
  look: Look;
  shirt: string;
  sleeves: string;
  /** The forearms: skin with short sleeves, cloth with long ones. */
  fore: string;
  second?: string;
  accent?: string;
  pattern?: Kit['pattern'];
  shorts: string;
  /** The thighs: skin under shorts, cloth under a coat or trousers. */
  legs: string;
  socks: string;
  boots: string;
  number?: string;
  gloves?: string;
  hands?: string;
  /** A coat to the knee, in this colour. */
  coat?: string;
  captain?: boolean;
  flag?: boolean;
  cap?: string;
  glasses?: boolean;
}

function partsOf(o: Outfit): Part[] {
  const out: Part[] = [];
  const add = (bone: number, c: [number, number, number], s: [number, number, number], color: string, roll?: number): void => {
    out.push({ bone, c, s, color, roll });
  };
  // legs: a thigh, a sock and a boot each
  for (const [th, sh] of [[THIGH_L, SHIN_L], [THIGH_R, SHIN_R]]) {
    add(th, [0, -0.145, 0], [0.112, 0.29, 0.104], o.legs);
    add(sh, [0, -0.135, 0], [0.097, 0.27, 0.09], o.socks);
    add(sh, [0.035, -0.297, 0], [0.17, 0.064, 0.088], o.boots);
  }
  // shorts, or a coat to the knee
  if (o.coat) add(PELVIS, [0, -0.13, 0], [0.205, 0.43, 0.322], o.coat);
  else add(PELVIS, [0, -0.035, 0], [0.18, 0.22, 0.3], o.shorts);
  // the shirt, and what the pattern lays on it
  add(CHEST, [0, 0.25, 0], [0.19, 0.39, 0.32], o.shirt);
  const sec = o.second;
  if (sec) {
    switch (o.pattern) {
      case 'stripes':
        for (const z of [-0.092, 0, 0.092]) add(CHEST, [0, 0.247, z], [0.198, 0.385, 0.046], sec);
        break;
      case 'hoops':
        for (const y of [0.15, 0.28]) add(CHEST, [0, y, 0], [0.198, 0.055, 0.328], sec);
        break;
      case 'halves':
        add(CHEST, [0, 0.247, -0.0815], [0.198, 0.385, 0.165], sec);
        break;
      case 'sash':
        // from the left shoulder to the right hip, in one colour or two side by side
        if (o.accent) {
          add(CHEST, [0, 0.25 + 0.02, 0.024], [0.198, 0.5, 0.045], sec, -0.69);
          add(CHEST, [0, 0.25 - 0.02, -0.024], [0.199, 0.5, 0.045], o.accent, -0.69);
        } else add(CHEST, [0, 0.25, 0], [0.198, 0.5, 0.07], sec, -0.69);
        break;
      case 'chequers':
        add(CHEST, [0, 0.35, -0.0805], [0.198, 0.13, 0.162], sec);
        add(CHEST, [0, 0.15, 0.0805], [0.198, 0.13, 0.162], sec);
        break;
      case 'fade':
        add(CHEST, [0, 0.1, 0], [0.198, 0.09, 0.328], sec);
        break;
      case 'yoke':
        add(CHEST, [0, 0.398, 0], [0.198, 0.1, 0.328], sec);
        break;
      case 'band':
        add(CHEST, [0, 0.247, 0], [0.198, 0.385, 0.08], sec);
        break;
      default:
        break;
    }
  }
  // the number on the back
  if (o.number) add(CHEST, [-0.1, 0.285, 0], [0.012, 0.13, 0.11], o.number);
  // arms
  for (const [up, fo] of [[UPPER_L, FORE_L], [UPPER_R, FORE_R]]) {
    add(up, [0, -0.1, 0], [0.08, 0.21, 0.076], o.sleeves);
    add(fo, [0, -0.1, 0], [0.068, 0.205, 0.064], o.fore);
    if (o.gloves) add(fo, [0.005, -0.215, 0], [0.086, 0.08, 0.082], o.gloves);
    else if (o.hands) add(fo, [0.004, -0.214, 0], [0.058, 0.05, 0.052], o.hands);
  }
  if (o.captain) add(UPPER_L, [0, -0.065, 0], [0.088, 0.036, 0.084], '#f3efe2');
  if (o.flag) {
    add(FORE_R, [0.02, -0.3, 0], [0.016, 0.26, 0.016], '#e6e6e6');
    add(FORE_R, [0.075, -0.37, 0], [0.11, 0.095, 0.012], FLAG);
  }
  // the head, the hair and the face
  const L = o.look, hair = L.hair, facial = L.facial ?? (light(hair) > 0.55 && L.beard !== true ? '#2a1d14' : hair);
  add(HEAD, [0.005, 0.095, 0], [0.175, 0.19, 0.165], L.skin);
  const style = L.hairStyle ?? 'short';
  if (style === 'curly') add(HEAD, [-0.01, 0.168, 0], [0.19, 0.12, 0.196], hair);
  else if (style === 'afro') add(HEAD, [-0.015, 0.17, 0], [0.235, 0.17, 0.24], hair);
  else if (style !== 'bald') add(HEAD, [-0.011, 0.163, 0], [0.17, 0.105, 0.182], hair);
  if (style === 'long') add(HEAD, [-0.092, 0.07, 0], [0.03, 0.2, 0.172], hair);
  if (style === 'braids') add(HEAD, [-0.094, 0.05, 0], [0.026, 0.24, 0.15], hair);
  if (style === 'tied') add(HEAD, [-0.088, 0.19, 0], [0.06, 0.06, 0.06], hair);
  if (L.beard) add(HEAD, [0.032, 0.04, 0], [0.13, 0.085, 0.172], facial);
  else if (L.goatee) add(HEAD, [0.08, 0.03, 0], [0.03, 0.065, 0.07], facial);
  if (L.moustache && !L.beard) add(HEAD, [0.0935, 0.072, 0], [0.012, 0.016, 0.08], facial);
  if (o.glasses) add(HEAD, [0.094, 0.118, 0], [0.008, 0.026, 0.14], '#121212');
  if (o.cap) {
    add(HEAD, [-0.006, 0.2, 0], [0.188, 0.06, 0.18], o.cap);
    add(HEAD, [0.11, 0.177, 0], [0.085, 0.012, 0.15], o.cap);
  }
  return out;
}

/** How a figure stands at a moment: the whole body, the upper body, the head, and each leg and arm (0 left, 1 right). */
class Pose {
  y = 0;
  /** The whole body tipped forward about the feet, and rolled to its right. */
  tiltF = 0;
  tiltS = 0;
  /** The upper body bent forward at the hips, and the head nodded forward. */
  lean = 0;
  nod = 0;
  hip = [0, 0];
  hipOut = [0.04, 0.04];
  knee = [0.05, 0.05];
  /** Each arm swung forward (pi is straight up in front), spread out to the side (pi is straight up beside the head), and its elbow bent. */
  sh = [0, 0];
  shOut = [0.09, 0.09];
  elbow = [0.18, 0.18];
  reset(): void {
    this.y = this.tiltF = this.tiltS = this.lean = this.nod = 0;
    this.hip[0] = this.hip[1] = 0;
    this.hipOut[0] = this.hipOut[1] = 0.04;
    this.knee[0] = this.knee[1] = 0.05;
    this.sh[0] = this.sh[1] = 0;
    this.shOut[0] = this.shOut[1] = 0.09;
    this.elbow[0] = this.elbow[1] = 0.18;
  }
}

// The bones of the figure being drawn: a rotation (three columns) and a place each.
const BR = new Float64Array(9 * BONES), BT = new Float64Array(3 * BONES);

/** Bone b turned further about its own x axis (forward), y (up) or z (across to its right). */
function postX(b: number, a: number): void {
  if (!a) return;
  const r = b * 9, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 3; i++) {
    const c1 = BR[r + 3 + i], c2 = BR[r + 6 + i];
    BR[r + 3 + i] = c1 * c + c2 * s;
    BR[r + 6 + i] = -c1 * s + c2 * c;
  }
}
function postY(b: number, a: number): void {
  if (!a) return;
  const r = b * 9, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 3; i++) {
    const c0 = BR[r + i], c2 = BR[r + 6 + i];
    BR[r + i] = c0 * c - c2 * s;
    BR[r + 6 + i] = c0 * s + c2 * c;
  }
}
function postZ(b: number, a: number): void {
  if (!a) return;
  const r = b * 9, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < 3; i++) {
    const c0 = BR[r + i], c1 = BR[r + 3 + i];
    BR[r + i] = c0 * c + c1 * s;
    BR[r + 3 + i] = -c0 * s + c1 * c;
  }
}
/** Bone `dst` set to bone `src` moved by (ox, oy, oz) in src's frame. */
function child(dst: number, src: number, ox: number, oy: number, oz: number): void {
  const rs = src * 9, rd = dst * 9, ts = src * 3, td = dst * 3;
  for (let i = 0; i < 9; i++) BR[rd + i] = BR[rs + i];
  BT[td] = BT[ts] + BR[rs] * ox + BR[rs + 3] * oy + BR[rs + 6] * oz;
  BT[td + 1] = BT[ts + 1] + BR[rs + 1] * ox + BR[rs + 4] * oy + BR[rs + 7] * oz;
  BT[td + 2] = BT[ts + 2] + BR[rs + 2] * ox + BR[rs + 5] * oy + BR[rs + 8] * oz;
}

/** Works out a figure's bones from where it stands, which way it faces, its size and its pose. */
function bonesOf(x: number, y: number, z: number, yaw: number, sc: number, p: Pose): void {
  BR.fill(0, 0, 9);
  BR[0] = BR[4] = BR[8] = 1;
  BT[0] = x;
  BT[1] = y + p.y;
  BT[2] = z;
  // forward is (cos yaw, 0, sin yaw), which is the x axis turned by -yaw about the vertical
  postY(ROOT, -yaw);
  postZ(ROOT, -p.tiltF);
  postX(ROOT, p.tiltS);
  child(PELVIS, ROOT, 0, FIG.hipY * sc, 0);
  child(CHEST, PELVIS, 0, 0, 0);
  postZ(CHEST, -p.lean);
  child(HEAD, CHEST, 0, FIG.neck * sc, 0);
  postZ(HEAD, -p.nod);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, th = i ? THIGH_R : THIGH_L, sh = i ? SHIN_R : SHIN_L, up = i ? UPPER_R : UPPER_L, fo = i ? FORE_R : FORE_L;
    child(th, PELVIS, 0, 0, s * FIG.hipZ * sc);
    postX(th, -s * p.hipOut[i]);
    postZ(th, p.hip[i]);
    child(sh, th, 0, -FIG.thigh * sc, 0);
    postZ(sh, -p.knee[i]);
    child(up, CHEST, 0, FIG.shY * sc, s * FIG.shZ * sc);
    postX(up, -s * p.shOut[i]);
    postZ(up, p.sh[i]);
    child(fo, up, 0, -FIG.upper * sc, 0);
    postZ(fo, p.elbow[i]);
  }
}

/** Writes one box's matrix, column by column, as three.js keeps it. */
function writeBox(arr: Float32Array, i: number, part: Part, sc: number): void {
  const o = i * 16, r = part.bone * 9, t = part.bone * 3;
  let r3 = BR[r + 3], r4 = BR[r + 4], r5 = BR[r + 5], r6 = BR[r + 6], r7 = BR[r + 7], r8 = BR[r + 8];
  const r0 = BR[r], r1 = BR[r + 1], r2 = BR[r + 2];
  const cx = part.c[0] * sc, cy = part.c[1] * sc, cz = part.c[2] * sc;
  arr[o + 12] = BT[t] + r0 * cx + r3 * cy + r6 * cz;
  arr[o + 13] = BT[t + 1] + r1 * cx + r4 * cy + r7 * cz;
  arr[o + 14] = BT[t + 2] + r2 * cx + r5 * cy + r8 * cz;
  if (part.roll) {
    const co = Math.cos(part.roll), si = Math.sin(part.roll);
    const a3 = r3 * co + r6 * si, a4 = r4 * co + r7 * si, a5 = r5 * co + r8 * si;
    r6 = -r3 * si + r6 * co;
    r7 = -r4 * si + r7 * co;
    r8 = -r5 * si + r8 * co;
    r3 = a3;
    r4 = a4;
    r5 = a5;
  }
  const sx = part.s[0] * sc, sy = part.s[1] * sc, sz = part.s[2] * sc;
  arr[o] = r0 * sx; arr[o + 1] = r1 * sx; arr[o + 2] = r2 * sx; arr[o + 3] = 0;
  arr[o + 4] = r3 * sy; arr[o + 5] = r4 * sy; arr[o + 6] = r5 * sy; arr[o + 7] = 0;
  arr[o + 8] = r6 * sz; arr[o + 9] = r7 * sz; arr[o + 10] = r8 * sz; arr[o + 11] = 0;
  arr[o + 15] = 1;
}

// ---------------------------------------------------------------------------
// What is drawn: the boxes, the shadows and the ball
// ---------------------------------------------------------------------------

/** Every box of every figure, as one instanced mesh coloured box by box. */
class Crew {
  readonly mesh: THREE.InstancedMesh;
  readonly arr: Float32Array;
  readonly cap: number;
  used = 0;
  private readonly col = new THREE.Color();
  constructor(k: Build, cap: number) {
    this.cap = cap;
    const g = new THREE.BoxGeometry(1, 1, 1);
    const n = g.getAttribute('position').count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    // paint everywhere, so that each box takes its instance's colour
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n), 1));
    // and lit at night as the floodlights light them: it shows only after dark
    g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n).fill(0.55), 1));
    this.mesh = new THREE.InstancedMesh(g, k.mat.vehicle(), cap);
    this.mesh.name = 'anfield-match';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.setColorAt(0, this.col.set(0xffffff));
    this.arr = this.mesh.instanceMatrix.array as Float32Array;
    k.group.add(this.mesh);
  }
  reset(): void {
    this.used = 0;
  }
  /** Takes the next box, in this colour. */
  take(color: string): number {
    if (this.used >= this.cap) return -1;
    const i = this.used++;
    this.mesh.setColorAt(i, this.col.set(color));
    return i;
  }
  /** A box that is not drawn: all its corners in one point. */
  hide(i: number): void {
    this.arr.fill(0, i * 16, i * 16 + 16);
  }
  flush(colours: boolean): void {
    this.mesh.count = this.used;
    this.mesh.visible = this.used > 0;
    const m = this.mesh.instanceMatrix;
    m.clearUpdateRanges();
    m.addUpdateRange(0, this.used * 16);
    m.needsUpdate = true;
    if (colours && this.mesh.instanceColor) {
      this.mesh.instanceColor.clearUpdateRanges();
      this.mesh.instanceColor.addUpdateRange(0, this.used * 3);
      this.mesh.instanceColor.needsUpdate = true;
    }
  }
}

/** A soft dark patch on the grass under each figure and the ball: what moves casts no shadow of its own. */
class Shadows {
  readonly mesh: THREE.InstancedMesh;
  readonly arr: Float32Array;
  n = 0;
  constructor(k: Build, cap: number) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, cap);
    this.mesh.name = 'anfield-match-shadows';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.arr = this.mesh.instanceMatrix.array as Float32Array;
    k.group.add(this.mesh);
  }
  put(x: number, z: number, sx: number, sz: number): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    const o = this.n++ * 16, a = this.arr;
    a.fill(0, o, o + 16);
    a[o] = sx; a[o + 5] = 1; a[o + 10] = sz; a[o + 12] = x; a[o + 13] = 0.047; a[o + 14] = z; a[o + 15] = 1;
  }
  flush(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceMatrix.addUpdateRange(0, this.n * 16);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** The ball: a small faceted sphere in the season's colours. */
function makeBall(k: Build): THREE.InstancedMesh {
  const g = new THREE.IcosahedronGeometry(BALL_R, 0);
  const n = g.getAttribute('position').count, cols = new Float32Array(n * 3);
  const look = ballFor(new Date()), c = new THREE.Color();
  for (let f = 0; f < n / 3; f++) {
    // most faces in the base colour; a few in the graphics' purple, pink and blue
    const pick = f % 5 === 2 ? look.graphics[(f / 5) % look.graphics.length | 0] : look.base;
    c.set(pick);
    for (let v = 0; v < 3; v++) cols.set([c.r, c.g, c.b], (f * 3 + v) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.InstancedMesh(g, k.mat.prop(), 1);
  mesh.name = 'anfield-match-ball';
  mesh.frustumCulled = false;
  mesh.visible = false;
  k.group.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// The people in a match
// ---------------------------------------------------------------------------

type ActKind =
  | 'kick' | 'header' | 'dive' | 'tackle' | 'lunge' | 'stumble' | 'throw' | 'overhead' | 'hold' | 'celebrate' | 'hug' | 'clap'
  | 'shake' | 'pump' | 'wobble' | 'whistle' | 'point' | 'hips' | 'jump' | 'wall' | 'crouch';

/** What a figure is doing besides walking or running: `side` is which way (1 right, -1 left), `style` how. */
interface Act { kind: ActKind; t: number; dur: number; side: number; style?: string }

interface Actor {
  id: number;
  role: 'player' | 'keeper' | 'ref' | 'ar' | 'staff';
  /** 0 home, 1 away, 2 neither. */
  team: number;
  name: string;
  number: number;
  sig?: Signature;
  /** Its height over 1.80 m. */
  sc: number;
  out: Outfit;
  parts: Part[];
  /** Its first box in the crew, or -1 when it has none. */
  first: number;
  /** Where it plays in its side's shape: how far up the pitch (0 its own goal line, 1 the other) and across (-1 left, 1 right). */
  slot: [number, number];
  x: number; z: number; vx: number; vz: number; speed: number; yaw: number; gait: number;
  tx: number; tz: number; vmax: number;
  /** Way-points to pass through before the target. */
  path: [number, number][];
  /** The way it faces when it stands still; null faces the ball. */
  face: number | null;
  /** Seconds to wait before setting off. */
  delay: number;
  /** In the match now, on the pitch or on its way. */
  shown: boolean;
  /** Plays in this half. */
  on: boolean;
  act: Act | null;
  pose: Pose;
  /** How long the player on the ball keeps it before he decides. */
  hold: number;
  /** Steps sideways, as an assistant referee runs his line. */
  crab: boolean;
  /** Seconds before a player who has just been tackled can touch the ball again. */
  cool: number;
  /** Where its hands hold a ball, in front of the chest and over the head, as last drawn; null until it is. */
  chest: [number, number, number] | null;
  overhead: [number, number, number] | null;
}

/** A side in a match. */
interface Side {
  team: Team;
  /** Everyone who plays for it in this match, starters and substitutes. */
  squad: Actor[];
  /** The shape it plays in: a slot for each of its eleven. */
  shape: [number, number][];
  /** Substitutions at half-time: who goes off and who comes on. */
  swaps: [Actor, Actor][];
  manager: Actor;
  coaches: Actor[];
}

type How = 'open' | 'cross' | 'edge' | 'longshot' | 'freekick' | 'corner' | 'solo' | 'ownhalf' | 'dink' | 'keeper';
type Miss = 'save' | 'great' | 'wide' | 'over';

/** A moment the match is planned to have: who attacks, when the shot comes, how it is made, and how it ends. */
interface Beat {
  half: 1 | 2;
  /** Seconds after the half's kick-off that the shot is to come. */
  t: number;
  /** How long before the shot the side starts towards it. */
  lead: number;
  side: number;
  goal: boolean;
  how: How;
  miss?: Miss;
  shooter: Actor;
  celebrate: Celebration;
  moment?: string;
  started: boolean;
  done: boolean;
}

const SHAPES: Record<string, [number, number][]> = {
  '4-3-3': [[0.02, 0], [0.24, 0.74], [0.18, 0.27], [0.18, -0.27], [0.24, -0.74], [0.45, 0.38], [0.36, 0], [0.45, -0.38], [0.66, 0.7], [0.72, 0], [0.66, -0.7]],
  '4-2-3-1': [[0.02, 0], [0.24, 0.74], [0.18, 0.27], [0.18, -0.27], [0.24, -0.74], [0.37, 0.22], [0.37, -0.22], [0.56, 0], [0.6, 0.66], [0.72, 0], [0.6, -0.66]],
  '4-4-2': [[0.02, 0], [0.24, 0.74], [0.18, 0.27], [0.18, -0.27], [0.24, -0.74], [0.44, 0.24], [0.44, -0.24], [0.47, 0.75], [0.68, 0.2], [0.68, -0.2], [0.47, -0.75]],
  '3-4-3': [[0.02, 0], [0.2, 0.45], [0.17, 0], [0.2, -0.45], [0.42, 0.82], [0.42, 0.22], [0.42, -0.22], [0.42, -0.82], [0.66, 0.55], [0.72, 0], [0.66, -0.55]],
  '5-3-2': [[0.02, 0], [0.3, 0.82], [0.18, 0.38], [0.16, 0], [0.18, -0.38], [0.3, -0.82], [0.44, 0.34], [0.4, 0], [0.44, -0.34], [0.68, 0.18], [0.68, -0.18]],
};
const VISITING_SHAPES = ['4-2-3-1', '4-4-2', '3-4-3', '5-3-2', '4-3-3'];
const BOOTS = ['#f4f4f2', '#ff7a1a', '#3fd16b', '#f2c230', '#18181b', '#e8432e', '#2a7de1', '#f4f4f2'];
const SKINS = ['#f1d1b6', '#e8c19e', '#dfb08a', '#cc9a6e', '#a56d46', '#87563a', '#62402a', '#4a2e1f'];
const HAIRS = ['#16120e', '#2c1e14', '#4f3423', '#6b4a2f', '#9d7a50', '#c9a560'];
const STYLES: NonNullable<Look['hairStyle']>[] = ['short', 'short', 'short', 'short', 'curly', 'bald', 'tied', 'braids', 'long', 'afro'];
const GENERIC: Celebration[] = ['arms-out', 'arms-out', 'jump', 'knee-slide', 'fists'];

// ---------------------------------------------------------------------------
// The match
// ---------------------------------------------------------------------------

type Co = Generator<void, void, void>;

export function createMatch(k: Build): Match {
  const crew = new Crew(k, 900);
  const shadows = new Shadows(k, 64);
  const ballMesh = makeBall(k);
  const salt = Math.floor(Math.random() * 1e6);

  // --- the state ---
  let phase: Phase = 'off';
  let half: 1 | 2 = 1, clock = 0, clockOn = false, HALF = 36, BREAK = 9;
  const score: [number, number] = [0, 0];
  const pens: [number, number] = [0, 0];
  let hadShootout = false;
  let sides: Side[] = [];
  let refs: Actor[] = [];
  let cast: Actor[] = [];
  /** The way each side attacks: -1 north towards the Anfield Road end, +1 south towards the Kop. */
  let dir: [number, number] = [-1, 1];
  let poss = 0, lastTouch = 0, live = false;
  let owner: Actor | null = null;
  let beats: Beat[] = [];
  let intent: Beat | null = null, beatFrom = 0;
  let main: Co | null = null;
  let seq: Co | null = null;
  let bg: Co[] = [];
  /** Players a sequence moves itself, whom the shape leaves alone. */
  const scripted = new Set<Actor>();
  let DT = 0, now = 0;
  let r = rng(1);
  let legends = false, seed = 1, nextId = 0;
  let forced: { legends?: boolean; level?: boolean; seed?: number } | null = null;
  /** Whether the console asked for the next match to end level. */
  let wantLevel: boolean | undefined;
  let colours = true, cost = 0;
  const listeners: ((e: MatchEvent) => void)[] = [];
  /** The last few things that happened, for the console. */
  const told: string[] = [];
  const emit = (e: MatchEvent): void => {
    if (import.meta.env.DEV) {
      told.push(`${half}/${clock.toFixed(1)} ${JSON.stringify(e)}`);
      if (told.length > 60) told.shift();
    }
    for (const f of listeners) {
      try {
        f(e);
      } catch (err) {
        console.error('Anfield: a match listener failed.', err);
      }
    }
  };

  // --- the ball ---
  type BallState = 'off' | 'feet' | 'air' | 'loose' | 'rest' | 'hands' | 'overhead' | 'net';
  const ball = {
    state: 'off' as BallState,
    x: CX, y: BALL_R, z: CZ, vx: 0, vz: 0,
    holder: null as Actor | null,
    // a flight from a to b, `T` seconds long
    ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, T: 1, t: 0, apex: 0, curve: 0, ground: false,
    to: null as Actor | null,
    onArrive: null as (() => void) | null,
    spin: new THREE.Quaternion(),
    lx: CX, lz: CZ,
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), axis = new THREE.Vector3();

  // -------------------------------------------------------------------------
  // The pitch from a side's point of view
  // -------------------------------------------------------------------------

  /** A place given as how far up the pitch side T is (0 its own goal line, 1 the other) and how far across (-1 its left, 1 its right). */
  const spot = (T: number, u: number, v: number): [number, number] => {
    const d = dir[T];
    return [CX - d * v * WIDE, CZ + d * (u * 2 * HL - HL)];
  };
  const progress = (T: number, z: number): number => (dir[T] * (z - CZ) + HL) / (2 * HL);
  const lateral = (T: number, x: number): number => (-dir[T] * (x - CX)) / WIDE;
  /** The goal line side T attacks. */
  const goalZ = (T: number): number => CZ + dir[T] * HL;
  const facing = (T: number): number => (dir[T] > 0 ? Math.PI / 2 : -Math.PI / 2);
  const inPitch = (x: number, z: number, e = 0.6): [number, number] => [clamp(x, P.x0 + e, P.x1 - e), clamp(z, P.z0 + e, P.z1 - e)];

  const onPitch = (T: number): Actor[] => (sides[T] ? sides[T].squad.filter((a) => a.on) : []);
  const keeperOf = (T: number): Actor => onPitch(T).find((a) => a.role === 'keeper') ?? onPitch(T)[0];
  const players = (): Actor[] => [...onPitch(0), ...onPitch(1)];
  const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => hyp(a.x - b.x, a.z - b.z);
  const nearest = (list: Actor[], x: number, z: number): Actor | null => {
    let best: Actor | null = null, bd = 1e9;
    for (const a of list) {
      const d = hyp(a.x - x, a.z - z);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  };
  const outfield = (T: number): Actor[] => onPitch(T).filter((a) => a.role !== 'keeper');
  const nearestOpp = (a: Actor): [Actor | null, number] => {
    const o = nearest(outfield(1 - a.team), a.x, a.z);
    return [o, o ? dist(o, a) : 1e9];
  };
  const lineOf = (a: Actor): 'GK' | 'DF' | 'MF' | 'FW' => (a.role === 'keeper' ? 'GK' : a.slot[0] < 0.3 ? 'DF' : a.slot[0] < 0.55 ? 'MF' : 'FW');

  // -------------------------------------------------------------------------
  // Moving people
  // -------------------------------------------------------------------------

  const goTo = (a: Actor, x: number, z: number, speed: number, face: number | null = null): void => {
    a.tx = x;
    a.tz = z;
    a.vmax = speed;
    a.face = face;
    a.path.length = 0;
  };
  const there = (a: Actor, e = 0.5): boolean => a.path.length === 0 && hyp(a.tx - a.x, a.tz - a.z) < e;
  const act = (a: Actor, kind: ActKind, dur: number, side = 1, style?: string): void => {
    a.act = { kind, t: 0, dur, side, style };
  };
  /** Which way a keeper dives to reach x: 1 to his right, -1 to his left, as he faces. */
  const diveSide = (gk: Actor, x: number): number => Math.sign((x - gk.x) * -Math.sin(gk.yaw)) || 1;
  /** Set while the keeper who conceded fetches the ball out of his net. */
  let fetching: Actor | null = null;

  function move(a: Actor): void {
    if (!a.shown) return;
    if (a.cool > 0) a.cool -= DT;
    if (a.delay > 0) {
      a.delay -= DT;
      a.vx = a.vz = a.speed = 0;
      return;
    }
    let tx = a.tx, tz = a.tz;
    if (a.path.length) {
      [tx, tz] = a.path[0];
      if (hyp(tx - a.x, tz - a.z) < 0.4) {
        a.path.shift();
        if (a.path.length) [tx, tz] = a.path[0];
        else [tx, tz] = [a.tx, a.tz];
      }
    }
    const dx = tx - a.x, dz = tz - a.z, d = hyp(dx, dz);
    let want = a.vmax;
    if (!a.path.length) want = Math.min(want, d * 2.4);
    const wx = d > 1e-4 ? (dx / d) * want : 0, wz = d > 1e-4 ? (dz / d) * want : 0;
    const acc = 15 * DT;
    a.vx += clamp(wx - a.vx, -acc, acc);
    a.vz += clamp(wz - a.vz, -acc, acc);
    a.x += a.vx * DT;
    a.z += a.vz * DT;
    a.speed = hyp(a.vx, a.vz);
    let yaw: number;
    if (a.crab && a.face !== null) yaw = a.face;
    else if (a.speed > 0.9) yaw = Math.atan2(a.vz, a.vx);
    else if (a.face !== null) yaw = a.face;
    else yaw = Math.atan2(ball.z - a.z, ball.x - a.x);
    a.yaw = turn(a.yaw, yaw, DT * (a.speed > 3 ? 9 : 5.5));
    const stride = (0.52 + 0.38 * clamp((a.speed - 1.6) / 4.2, 0, 1)) * a.sc;
    a.gait += (a.speed * DT * Math.PI) / stride;
    if (a.act) {
      a.act.t += DT;
      if (a.act.t >= a.act.dur) a.act = null;
    }
  }

  /** Keeps players in open play from standing inside each other. */
  function separate(): void {
    const list = players();
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (scripted.has(a)) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (scripted.has(b)) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz), want = 0.62 * (a.sc + b.sc) / 2;
        if (d < want && d > 1e-4) {
          const push = ((want - d) / d) * 0.5;
          a.x -= dx * push; a.z -= dz * push;
          b.x += dx * push; b.z += dz * push;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Poses
  // -------------------------------------------------------------------------

  function locomote(p: Pose, v: number, ph: number, sc: number): void {
    if (v < 0.12) return;
    const run = clamp((v - 1.6) / 4.2, 0, 1);
    const amp = (0.32 + 0.3 * run) * Math.min(1, v / 0.9);
    const s = Math.sin(ph);
    p.hip[0] = amp * s;
    p.hip[1] = -amp * s;
    const kb = (0.16 + 0.95 * run) * Math.min(1, v / 1.2);
    p.knee[0] = 0.06 + kb * Math.max(0, -Math.sin(ph + 0.5));
    p.knee[1] = 0.06 + kb * Math.max(0, Math.sin(ph + 0.5));
    p.sh[0] = -amp * 0.9 * s;
    p.sh[1] = amp * 0.9 * s;
    p.elbow[0] = p.elbow[1] = 0.22 + 1.15 * run;
    p.lean = 0.03 + 0.14 * run;
    // the hips drop as the legs part, so that the feet keep to the ground; a little spring in the run
    p.y = (-FIG.hipY * (1 - Math.cos(amp * Math.abs(s))) + Math.abs(Math.cos(ph)) * 0.03 * run) * sc;
  }

  /** Steps sideways along a line, facing the pitch. */
  function crabStep(p: Pose, v: number, ph: number): void {
    if (v < 0.12) return;
    const a = Math.min(1, v / 2);
    p.hipOut[0] = 0.04 + 0.22 * a * Math.max(0, Math.sin(ph));
    p.hipOut[1] = 0.04 + 0.22 * a * Math.max(0, -Math.sin(ph));
    p.knee[0] = p.knee[1] = 0.15 * a;
    p.elbow[0] = p.elbow[1] = 0.6;
    p.sh[0] = p.sh[1] = 0.15;
  }

  function celebratePose(p: Pose, a: Actor, c: Act): void {
    const t = c.t, run = a.speed > 2;
    switch (c.style as Celebration) {
      case 'knee-slide':
        if (c.side === 2) {
          // on his knees, sliding, leaning back with his arms flung wide
          p.hip[0] = p.hip[1] = 0.05;
          p.knee[0] = p.knee[1] = 1.62;
          p.hipOut[0] = p.hipOut[1] = 0.1;
          p.y = -(FIG.hipY - FIG.thigh) * a.sc + 0.035;
          p.lean = -0.45;
          p.nod = -0.35;
          p.shOut[0] = p.shOut[1] = 1.75;
          p.sh[0] = p.sh[1] = -0.1;
          p.elbow[0] = p.elbow[1] = 0.05;
        } else {
          p.shOut[0] = p.shOut[1] = 1.4;
          p.sh[0] = p.sh[1] = 0;
          p.elbow[0] = p.elbow[1] = 0.1;
        }
        break;
      case 'fists':
        if (run) {
          p.shOut[0] = p.shOut[1] = 0.5;
          p.sh[0] = p.sh[1] = 0.6;
          p.elbow[0] = p.elbow[1] = 2.0 + 0.2 * Math.sin(t * 20);
        } else {
          p.hipOut[0] = p.hipOut[1] = 0.16;
          p.hip[0] = p.hip[1] = 0.18;
          p.knee[0] = p.knee[1] = 0.34;
          p.y = -0.03 * a.sc;
          p.lean = 0.22;
          p.nod = -0.22;
          p.shOut[0] = p.shOut[1] = 0.55;
          p.sh[0] = p.sh[1] = 0.45;
          p.elbow[0] = p.elbow[1] = 2.0 + 0.18 * Math.sin(t * 22);
        }
        break;
      case 'finger':
        p.shOut[1] = 2.95;
        p.sh[1] = 0.1;
        p.elbow[1] = 0;
        break;
      case 'arms-up':
        p.shOut[0] = p.shOut[1] = 2.78;
        p.sh[0] = p.sh[1] = 0;
        p.elbow[0] = p.elbow[1] = 0.03;
        p.nod = -0.3;
        if (!run) p.y = 0.12 * Math.abs(Math.sin(t * 6)) * a.sc;
        break;
      case 'fists-high':
        p.shOut[0] = p.shOut[1] = 2.45;
        p.sh[0] = p.sh[1] = 0.2;
        p.elbow[0] = p.elbow[1] = 0.55 + 0.1 * Math.sin(t * 14);
        p.nod = -0.25;
        break;
      case 'sky':
        p.shOut[1] = 2.85;
        p.sh[1] = 0.35;
        p.elbow[1] = 0.05;
        if (!run) {
          p.sh[0] = 1.2;
          p.shOut[0] = 0.75;
          p.elbow[0] = 2.35;
        }
        break;
      case 'jump':
        if (run) {
          p.shOut[1] = 2.6;
          p.elbow[1] = 0.4;
        } else {
          p.y = 0.3 * Math.max(0, Math.sin(t * 5)) * a.sc;
          p.knee[0] = p.knee[1] = 0.3;
          p.shOut[1] = 2.7;
          p.elbow[1] = 0.3;
          p.shOut[0] = 0.6;
        }
        break;
      default:
        // arms out wide, like wings
        p.shOut[0] = p.shOut[1] = 1.45;
        p.sh[0] = p.sh[1] = 0.05;
        p.elbow[0] = p.elbow[1] = 0.08;
        p.lean += 0.06;
        p.nod = -0.12;
        break;
    }
  }

  function actPose(p: Pose, a: Actor, c: Act): void {
    const u = Math.min(1, c.t / c.dur), t = c.t, sc = a.sc;
    switch (c.kind) {
      case 'kick': {
        const i = c.side < 0 ? 0 : 1, o = 1 - i;
        p.hip[i] = u < 0.4 ? -0.85 * (u / 0.4) : -0.85 + 2.1 * ((u - 0.4) / 0.6);
        p.knee[i] = u < 0.4 ? 1.5 * (u / 0.4) : 1.5 * Math.max(0, 1 - (u - 0.4) / 0.35);
        p.hip[o] = 0.15;
        p.knee[o] = 0.25;
        p.shOut[0] = p.shOut[1] = 0.55;
        p.sh[o] = 0.5;
        p.sh[i] = -0.3;
        p.elbow[0] = p.elbow[1] = 0.4;
        p.lean = 0.05;
        break;
      }
      case 'header': {
        const j = Math.sin(Math.PI * u);
        p.y += 0.32 * j * sc;
        p.lean = u < 0.5 ? -0.25 : 0.3;
        p.nod = u < 0.5 ? -0.3 : 0.45;
        p.knee[0] = p.knee[1] = 0.7 * j;
        p.hip[0] = p.hip[1] = 0.25 * j;
        p.shOut[0] = p.shOut[1] = 1.0;
        p.sh[0] = p.sh[1] = 0.6;
        p.elbow[0] = p.elbow[1] = 0.8;
        break;
      }
      case 'dive': {
        // a crouch, the spring, a moment on the ground, and up again
        const high = c.style === 'high' ? 1 : c.style === 'low' ? 0.2 : 0.6;
        const k = u < 0.1 ? 0 : u < 0.38 ? (u - 0.1) / 0.28 : u < 0.72 ? 1 : 1 - (u - 0.72) / 0.28;
        p.tiltS = c.side * 1.42 * smooth(clamp(k, 0, 1));
        if (u >= 0.1 && u < 0.38) p.y += (0.15 + 0.35 * high) * Math.sin(Math.PI * ((u - 0.1) / 0.28)) * sc;
        if (u < 0.1) {
          p.knee[0] = p.knee[1] = 0.6;
          p.hip[0] = p.hip[1] = 0.3;
          p.y -= 0.06 * sc;
        }
        p.shOut[0] = p.shOut[1] = 0.6 + 2.25 * smooth(clamp(k * 1.4, 0, 1));
        p.elbow[0] = p.elbow[1] = 0.12;
        p.hipOut[0] = p.hipOut[1] = 0.12;
        p.knee[0] = Math.max(p.knee[0], 0.2);
        break;
      }
      case 'tackle': {
        const k = smooth(clamp(u * 3, 0, 1)) * (u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1);
        p.tiltF = -1.1 * k;
        p.hip[1] = 1.4 * k;
        p.knee[1] = 0.1;
        p.hip[0] = 0.5 * k;
        p.knee[0] = 1.5 * k;
        p.shOut[0] = p.shOut[1] = 0.9 * k;
        p.sh[0] = p.sh[1] = -0.6 * k;
        break;
      }
      case 'lunge': {
        const k = Math.sin(Math.PI * u);
        p.hip[1] = 0.95 * k;
        p.knee[1] = 0.1;
        p.knee[0] = 0.7 * k;
        p.y -= 0.08 * k * sc;
        p.lean = 0.35 * k;
        p.shOut[0] = 0.8 * k;
        p.shOut[1] = 0.6 * k;
        break;
      }
      case 'stumble': {
        const k = Math.sin(Math.PI * u);
        p.lean = 0.55 * k;
        p.nod = 0.3 * k;
        p.shOut[0] = p.shOut[1] = 0.9 * k;
        p.sh[0] = p.sh[1] = 0.6 * k;
        p.knee[0] = 0.45 * k;
        break;
      }
      case 'throw': {
        if (c.style === 'keeper') {
          // an overarm throw with the right arm
          p.sh[1] = u < 0.45 ? -0.6 * (u / 0.45) : -0.6 + 3.4 * ((u - 0.45) / 0.55);
          p.elbow[1] = 0.25;
          p.shOut[0] = 0.7;
          p.lean = u < 0.45 ? -0.1 : 0.25;
          p.hip[0] = 0.3;
        } else {
          // a throw-in: both hands from behind the head, over and forward
          p.sh[0] = p.sh[1] = u < 0.45 ? 3.5 : 3.5 - 1.5 * ((u - 0.45) / 0.55);
          p.elbow[0] = p.elbow[1] = u < 0.45 ? 1.2 : 0.2;
          p.shOut[0] = p.shOut[1] = 0.15;
          p.lean = u < 0.45 ? -0.25 : 0.3;
        }
        break;
      }
      case 'overhead':
        p.sh[0] = p.sh[1] = 3.35;
        p.elbow[0] = p.elbow[1] = 1.15;
        p.shOut[0] = p.shOut[1] = 0.15;
        p.lean = -0.1;
        break;
      case 'hold':
        p.sh[0] = p.sh[1] = 1.15;
        p.shOut[0] = p.shOut[1] = 0.28;
        p.elbow[0] = p.elbow[1] = 1.25;
        break;
      case 'celebrate':
        celebratePose(p, a, c);
        break;
      case 'hug':
        p.sh[0] = p.sh[1] = 1.45;
        p.shOut[0] = p.shOut[1] = 0.55;
        p.elbow[0] = p.elbow[1] = 0.7;
        p.y += 0.06 * Math.abs(Math.sin(t * 9 + a.id)) * sc;
        p.lean = 0.1;
        break;
      case 'clap':
        p.sh[0] = p.sh[1] = 1.1;
        p.shOut[0] = p.shOut[1] = 0.33 + 0.14 * Math.sin(t * 15 + a.id);
        p.elbow[0] = p.elbow[1] = 0.8;
        break;
      case 'shake': {
        const i = c.side < 0 ? 0 : 1;
        p.sh[i] = 0.95 + 0.08 * Math.sin(t * 12);
        p.elbow[i] = 0.25;
        p.shOut[i] = 0.05;
        break;
      }
      case 'pump': {
        // three punches at the air, towards the Kop
        const beat = 0.62, n = Math.floor(t / beat), cyc = (t % beat) / beat;
        const up = n < 3 ? (cyc < 0.3 ? cyc / 0.3 : cyc < 0.6 ? 1 : 1 - (cyc - 0.6) / 0.4) : 0;
        p.sh[1] = 0.5 + 2.15 * up;
        p.elbow[1] = 2.2 - 1.9 * up;
        p.shOut[1] = 0.25;
        p.shOut[0] = 0.3;
        p.elbow[0] = 1.2;
        p.lean = 0.12 * up;
        p.nod = -0.15 * up;
        p.knee[0] = p.knee[1] = 0.15 * up;
        break;
      }
      case 'wobble': {
        // legs gone to jelly on the goal line, arms flapping
        const w = 9.5;
        p.hipOut[0] = 0.22 + 0.22 * Math.sin(t * w);
        p.hipOut[1] = 0.22 + 0.22 * Math.sin(t * w + Math.PI);
        p.knee[0] = 0.3 + 0.35 * Math.abs(Math.sin(t * w + 0.7));
        p.knee[1] = 0.3 + 0.35 * Math.abs(Math.sin(t * w + 2.3));
        p.hip[0] = 0.2 + 0.15 * Math.sin(t * w * 0.5);
        p.hip[1] = 0.2 - 0.15 * Math.sin(t * w * 0.5);
        p.y = (-0.04 - 0.03 * Math.sin(t * w * 2)) * sc;
        p.tiltS = 0.09 * Math.sin(t * 4.5);
        p.shOut[0] = 0.55 + 0.35 * Math.sin(t * 7);
        p.shOut[1] = 0.55 + 0.35 * Math.sin(t * 7 + 1.4);
        p.sh[0] = 0.25 * Math.sin(t * 7);
        p.sh[1] = -0.25 * Math.sin(t * 7);
        p.elbow[0] = p.elbow[1] = 0.5;
        p.lean = 0.12;
        break;
      }
      case 'whistle':
        if (u < 0.75) {
          p.shOut[1] = 2.75;
          p.elbow[1] = 0.05;
        }
        break;
      case 'point':
        p.sh[1] = 1.5;
        p.elbow[1] = 0.05;
        p.shOut[1] = 0.15;
        break;
      case 'hips':
        p.shOut[0] = p.shOut[1] = 0.62;
        p.sh[0] = p.sh[1] = -0.25;
        p.elbow[0] = p.elbow[1] = 1.75;
        p.nod = 0.15;
        break;
      case 'jump':
        p.y += 0.26 * Math.abs(Math.sin(t * 7)) * sc;
        p.shOut[0] = p.shOut[1] = 2.6;
        p.elbow[0] = p.elbow[1] = 0.35;
        break;
      case 'wall':
        p.sh[0] = p.sh[1] = 0.35;
        p.shOut[0] = p.shOut[1] = 0.05;
        p.elbow[0] = p.elbow[1] = 1.3;
        if (c.style === 'up') p.y += 0.28 * Math.sin(Math.PI * u) * sc;
        break;
      case 'crouch':
        p.knee[0] = p.knee[1] = 0.5;
        p.hip[0] = p.hip[1] = 0.35;
        p.hipOut[0] = p.hipOut[1] = 0.14;
        p.y -= 0.07 * sc;
        p.lean = 0.25;
        p.shOut[0] = p.shOut[1] = 0.5;
        p.sh[0] = p.sh[1] = 0.5;
        p.elbow[0] = p.elbow[1] = 0.6;
        break;
    }
  }

  function pose(a: Actor): void {
    const p = a.pose;
    p.reset();
    if (a.crab) crabStep(p, a.speed, a.gait);
    else locomote(p, a.speed, a.gait, a.sc);
    if (a.act) actPose(p, a, a.act);
  }

  // -------------------------------------------------------------------------
  // Making people
  // -------------------------------------------------------------------------

  function actor(role: Actor['role'], team: number, name: string, number: number, look: Look, out: Outfit, sig?: Signature): Actor {
    const a: Actor = {
      id: nextId++, role, team, name, number, sig, sc: clamp(look.height, 1.6, 2.0) / 1.8, out, parts: partsOf(out), first: -1,
      slot: [0.5, 0], x: T_BACK, z: TZ, vx: 0, vz: 0, speed: 0, yaw: 0, gait: 0, tx: T_BACK, tz: TZ, vmax: WALK,
      path: [], face: null, delay: 0, shown: false, on: false, act: null, pose: new Pose(), hold: 0, crab: false, cool: 0, chest: null, overhead: null,
    };
    return a;
  }

  function playerOutfit(kit: Kit, p: Player, keeper: boolean, boots: string): Outfit {
    const skin = p.look.skin;
    return {
      look: p.look, shirt: kit.shirt, sleeves: kit.sleeves ?? kit.shirt, fore: keeper ? kit.sleeves ?? kit.shirt : skin,
      second: kit.second, accent: kit.accent, pattern: kit.pattern,
      shorts: kit.shorts, legs: skin, socks: kit.socks, boots, number: kit.number,
      gloves: keeper ? kit.gloves ?? '#eef2f2' : undefined, captain: p.captain,
    };
  }

  function staffOutfit(s: Staff): Outfit {
    const d = s.dress;
    return {
      look: s.look, shirt: d.top, sleeves: d.top, fore: d.top, hands: s.look.skin,
      shorts: d.trousers, coat: d.coat ? d.top : undefined, legs: d.trousers, socks: d.trousers, boots: d.shoes, cap: d.cap, glasses: d.glasses,
    };
  }

  /** A face for someone the research does not describe: a player of the visitors, a referee, a visiting coach. */
  function anyLook(rr: () => number, base?: Look): Look {
    const pick = <T,>(list: T[]): T => list[Math.floor(rr() * list.length)];
    return {
      skin: base?.skin ?? pick(SKINS), hair: base?.hair ?? pick(HAIRS), hairStyle: pick(STYLES),
      beard: rr() < 0.28, goatee: rr() < 0.15, height: 1.72 + rr() * 0.2,
    };
  }

  /** The referees' kit that stands apart from both sides' shirts; black unless one of them is dark. */
  function refereeKit(home: Team, away: Team): Kit {
    const shirts = [home.kit.shirt, away.kit.shirt];
    return REFEREE_KITS.find((k) => shirts.every((s) => colourGap(s, k.shirt) > 0.38)) ?? REFEREE_KITS[0];
  }

  function makeSide(T: number, team: Team, rr: () => number): Side {
    const kicks = team.players.length >= 11 ? team.players.slice(0, 11) : team.players;
    const shapeName = T === 0 ? '4-3-3' : VISITING_SHAPES[hash(team.code) % VISITING_SHAPES.length];
    const shape = SHAPES[shapeName];
    const squad: Actor[] = [];
    const named = (p: Player): Look => (p.name ? p.look : anyLook(rr, p.look));
    const mk = (p: Player, i: number): Actor => {
      const keeper = p.position === 'GK';
      const look = named(p);
      const a = actor(keeper ? 'keeper' : 'player', T, p.name, p.number, look, playerOutfit(keeper ? team.keeper : team.kit, { ...p, look }, keeper, BOOTS[Math.floor(rr() * BOOTS.length)]), p.signature);
      a.slot = shape[Math.min(i, shape.length - 1)];
      return a;
    };
    kicks.forEach((p, i) => {
      const a = mk(p, i);
      a.on = true;
      squad.push(a);
    });
    // substitutions at half-time, from the squad or the legends not already playing
    const swaps: [Actor, Actor][] = [];
    if (T === 0) {
      const pool = legends ? LEGENDS : SQUAD;
      const bench = pool.filter((p) => !kicks.includes(p) && p.position !== 'GK');
      const want: [number, string][] = [];
      if (legends) {
        // the forwards with moments of their own come on for the first half's three
        for (const [i] of [[8], [9], [10]] as [number][]) want.push([i, 'FW']);
        if (rr() < 0.5) want.push([7, 'MF']);
        else want.push([4, 'DF']);
      } else {
        const n = rr() < 0.25 ? 0 : rr() < 0.6 ? 1 : 2;
        const slots: [number, string][] = [[9, 'FW'], [8, 'FW'], [10, 'FW'], [7, 'MF'], [5, 'MF'], [1, 'DF'], [4, 'DF']];
        for (let i = 0; i < n; i++) want.push(slots.splice(Math.floor(rr() * Math.min(slots.length, 4)), 1)[0]);
      }
      const used = new Set<Player>();
      for (const [i, pos] of want) {
        const choices = bench.filter((p) => p.position === pos && !used.has(p));
        if (!choices.length || !squad[i]) continue;
        // legends with moments first, in order; otherwise by chance
        const sub = legends ? choices.find((p) => p.signature?.celebrate || p.signature?.finish) ?? choices[0] : choices[Math.floor(rr() * choices.length)];
        used.add(sub);
        const a = mk(sub, i);
        a.slot = squad[i].slot;
        squad.push(a);
        swaps.push([squad[i], a]);
      }
    }
    // the touchline
    const kit = team.kit;
    const coatColour = T === 0 ? '#17181b' : light(kit.shirt) > 0.6 ? '#1b2030' : '#1d1e22';
    const boss = T === 0 ? (legends ? KLOPP : HEAD_COACH) : { name: `${team.name} manager`, role: 'manager', look: anyLook(rr), dress: { top: coatColour, trousers: '#1b1c20', shoes: '#141414', coat: true } };
    const manager = actor('staff', T, boss.name, 0, boss.look, staffOutfit(boss));
    const staffList: Staff[] = T === 0 ? (legends ? COACHES.slice(0, 2).map((c) => ({ ...c, name: 'coach', look: anyLook(rr) })) : COACHES) : [0, 1].map(() => ({ name: 'coach', role: 'coach', look: anyLook(rr), dress: { top: coatColour, trousers: coatColour, shoes: '#141414' } }));
    const coaches = staffList.map((s) => actor('staff', T, s.name, 0, s.look, staffOutfit(s)));
    return { team, squad, shape, swaps, manager, coaches };
  }

  /** Gives each figure in the match its boxes, and colours them. */
  function allocate(): void {
    crew.reset();
    for (const a of cast) {
      a.first = -1;
      if (!a.shown) continue;
      a.first = crew.used;
      for (const p of a.parts) if (crew.take(p.color) < 0) { a.first = -1; break; }
    }
    colours = true;
  }

  // -------------------------------------------------------------------------
  // The ball
  // -------------------------------------------------------------------------

  function giveTo(a: Actor): void {
    ball.state = 'feet';
    ball.holder = a;
    ball.to = null;
    ball.onArrive = null;
    owner = a;
    poss = a.team;
    lastTouch = a.team;
    a.hold = 0.45 + r() * 0.7;
  }
  function inHands(a: Actor, overhead = false): void {
    ball.state = overhead ? 'overhead' : 'hands';
    ball.holder = a;
    ball.to = null;
    ball.onArrive = null;
    owner = null;
    if (a.team < 2) { poss = a.team; lastTouch = a.team; }
  }
  function placeBall(x: number, z: number): void {
    ball.state = 'rest';
    ball.holder = null;
    ball.to = null;
    ball.onArrive = null;
    ball.x = x;
    ball.z = z;
    ball.y = BALL_R;
    ball.vx = ball.vz = 0;
    owner = null;
  }
  function makeLoose(vx: number, vz: number): void {
    ball.state = 'loose';
    ball.holder = null;
    ball.to = null;
    ball.onArrive = null;
    ball.vx = vx;
    ball.vz = vz;
    owner = null;
  }

  interface Flight { to?: Actor | null; speed?: number; apex?: number; curve?: number; y?: number; ground?: boolean; T?: number; onArrive?: (() => void) | null }
  /** Sends the ball from where it is to (x, y, z). Without `onArrive` it stops there, for whoever sent it to decide what next. */
  function fly(x: number, z: number, o: Flight = {}): number {
    const d = hyp(x - ball.x, z - ball.z);
    ball.ax = ball.x;
    ball.ay = ball.y;
    ball.az = ball.z;
    ball.bx = x;
    ball.by = o.y ?? BALL_R;
    ball.bz = z;
    ball.T = o.T ?? Math.max(0.12, d / (o.speed ?? 14));
    ball.t = 0;
    ball.apex = o.apex ?? 0;
    ball.curve = o.curve ?? 0;
    ball.ground = o.ground ?? (ball.apex === 0);
    ball.to = o.to ?? null;
    ball.onArrive = o.onArrive ?? null;
    ball.state = 'air';
    ball.holder = null;
    owner = null;
    return ball.T;
  }
  /** A kick: the kicker swings his leg and the ball flies. */
  function kick(a: Actor, x: number, z: number, o: Flight = {}): number {
    act(a, 'kick', 0.32, r() < 0.8 ? 1 : -1);
    lastTouch = a.team < 2 ? a.team : lastTouch;
    return fly(x, z, o);
  }

  function updateBall(): void {
    const b = ball;
    switch (b.state) {
      case 'air': {
        b.t += DT;
        const s = Math.min(1, b.t / b.T);
        const e = b.ground ? s * (1.35 - 0.35 * s) : s;
        const px = b.ax + (b.bx - b.ax) * e, pz = b.az + (b.bz - b.az) * e;
        const L = hyp(b.bx - b.ax, b.bz - b.az) || 1;
        const cu = b.curve * 4 * s * (1 - s);
        b.x = px - ((b.bz - b.az) / L) * cu;
        b.z = pz + ((b.bx - b.ax) / L) * cu;
        b.y = b.ay + (b.by - b.ay) * s + b.apex * 4 * s * (1 - s);
        if (s >= 1) {
          b.x = b.bx;
          b.z = b.bz;
          b.y = b.by;
          const f = b.onArrive;
          b.state = 'rest';
          b.onArrive = null;
          if (f) f();
        }
        break;
      }
      case 'loose': {
        const sp = hyp(b.vx, b.vz);
        if (sp > 0.01) {
          const k = Math.max(0, sp - 3.2 * DT) / sp;
          b.vx *= k;
          b.vz *= k;
        }
        b.x += b.vx * DT;
        b.z += b.vz * DT;
        b.y = Math.max(BALL_R, b.y - 6 * DT);
        break;
      }
      case 'feet': {
        const a = b.holder;
        if (!a) break;
        const f = (0.3 + Math.min(0.32, a.speed * 0.05) * (0.6 + 0.4 * Math.abs(Math.sin(a.gait)))) * a.sc;
        const tx = a.x + Math.cos(a.yaw) * f, tz = a.z + Math.sin(a.yaw) * f, k = Math.min(1, DT * 16);
        b.x += (tx - b.x) * k;
        b.z += (tz - b.z) * k;
        b.y = BALL_R + 0.04 * Math.max(0, Math.sin(a.gait * 0.5)) * Math.min(1, a.speed / 3);
        break;
      }
      case 'hands':
      case 'overhead': {
        const a = b.holder;
        if (!a) break;
        // where its hands were when it was last drawn, or, before that, in front of it
        const h = b.state === 'overhead' ? a.overhead : a.chest;
        if (h && a.x > T_HIDE) {
          b.x = h[0];
          b.y = Math.max(BALL_R, h[1] - GROUND);
          b.z = h[2];
        } else {
          const f = (b.state === 'overhead' ? -0.06 : 0.17) * a.sc;
          b.x = a.x + Math.cos(a.yaw) * f;
          b.z = a.z + Math.sin(a.yaw) * f;
          b.y = (b.state === 'overhead' ? 1.42 : 0.84) * a.sc;
        }
        break;
      }
      case 'net':
        b.y = Math.max(BALL_R, b.y - 4 * DT);
        break;
      default:
        break;
    }
    // the ball rolls as it goes
    const dx = b.x - b.lx, dz = b.z - b.lz, d = hyp(dx, dz);
    if (d > 1e-4 && d < 5 && (b.state === 'air' || b.state === 'loose' || b.state === 'feet')) {
      axis.set(dz / d, 0, -dx / d);
      q.setFromAxisAngle(axis, d / BALL_R);
      b.spin.premultiply(q);
    }
    b.lx = b.x;
    b.lz = b.z;
  }

  // -------------------------------------------------------------------------
  // Open play
  // -------------------------------------------------------------------------

  /** Whether an opponent stands close to the line of a pass. */
  function interceptor(a: Actor, x: number, z: number): Actor | null {
    const dx = x - a.x, dz = z - a.z, L2 = dx * dx + dz * dz;
    let best: Actor | null = null, bd = 0.85;
    for (const o of outfield(1 - a.team)) {
      const s = clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / (L2 || 1), 0.15, 0.85);
      const d = hyp(a.x + dx * s - o.x, a.z + dz * s - o.z);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  /** A pass to a team-mate, along the ground or in the air, to where he will be. */
  function pass(a: Actor, to: Actor, lofted?: boolean): void {
    const T = a.team;
    const dd = dist(a, to);
    const air = lofted ?? (dd > 19 || interceptor(a, to.x, to.z) !== null);
    const lead = to.role === 'keeper' ? 0 : Math.min(2.6, dd * 0.13);
    let [x, z] = inPitch(to.x + (to.tx - to.x) * 0.35, to.z + dir[T] * lead, 1);
    let receiver = to;
    // a pass along the ground can be cut out, unless the side has a moment to play
    const helped = intent?.side === T, against = intent !== null && intent.side !== T;
    if (!air && !helped) {
      const ic = interceptor(a, x, z);
      if (ic && r() < (against ? 0.95 : 0.4)) {
        receiver = ic;
        const t = clamp(((ic.x - a.x) * (x - a.x) + (ic.z - a.z) * (z - a.z)) / (dd * dd || 1), 0.2, 0.9);
        x = a.x + (x - a.x) * t;
        z = a.z + (z - a.z) * t;
      }
    }
    const speed = air ? 12 : 13.5 + dd * 0.15;
    const apex = air ? clamp(dd * 0.17, 1.4, 6) : 0;
    kick(a, x, z, { speed, apex, to: receiver, onArrive: () => receive(receiver) });
  }

  function receive(a: Actor): void {
    if (dist(a, ball) < 1.7 * a.sc && a.on) giveTo(a);
    else makeLoose((ball.bx - ball.ax) * 0.2, (ball.bz - ball.az) * 0.2);
  }

  function roomAhead(a: Actor): number {
    const d = dir[a.team];
    let room = 9;
    for (const o of outfield(1 - a.team)) {
      const dz = (o.z - a.z) * d, dx = Math.abs(o.x - a.x);
      if (dz > 0 && dx < 3) room = Math.min(room, dz);
    }
    return room;
  }

  function dribble(a: Actor, fast = false): void {
    const T = a.team, d = dir[T];
    const [o] = nearestOpp(a);
    let dx = (r() - 0.5) * 3;
    const dz = d * (2.5 + r() * 2.5);
    if (o) dx += Math.sign(a.x - o.x || 1) * 1.2;
    const [x, z] = inPitch(a.x + dx, a.z + dz, 2);
    goTo(a, x, z, fast ? 5.2 : 4.3);
    a.hold = 0.7 + r() * 0.7;
  }

  /** The player on the ball chooses: a pass, a run with it, or a clearance. */
  function decide(a: Actor): void {
    const T = a.team, u = progress(T, a.z);
    const helped = intent?.side === T;
    const mates = onPitch(T).filter((x) => x !== a);
    if (a.role === 'keeper') {
      const fb = mates.filter((x) => lineOf(x) === 'DF');
      const to = fb[Math.floor(r() * fb.length)] ?? mates[0];
      if (to) pass(a, to, false);
      return;
    }
    let best: Actor | null = null, bs = -1e9;
    for (const mt of mates) {
      const dd = dist(mt, a);
      if (dd < 3.5 || dd > 30) continue;
      const mu = progress(T, mt.z);
      if (mt.role === 'keeper' && (u > 0.3 || helped)) continue;
      const [, sp] = nearestOpp(mt);
      let s = (mu - u) * (helped ? 5 : 2.2) + Math.min(6, sp) * 0.3 - Math.abs(dd - 11) * 0.035 + r() * 0.9;
      // nobody gets in on goal but by a planned moment
      if (!helped && mu > 0.8) s -= 2.2;
      if (interceptor(a, mt.x, mt.z)) s -= 1.1;
      if (s > bs) { bs = s; best = mt; }
    }
    const [, pd] = nearestOpp(a);
    // under pressure deep in his own half: clear it upfield, now and then into touch
    if (!helped && u < 0.22 && pd < 1.3) {
      const out = r() < 0.3;
      const [x, z] = out ? [r() < 0.5 ? P.x0 - 2 : P.x1 + 2, a.z + dir[T] * (10 + r() * 8)] : spot(T, 0.6 + r() * 0.15, (r() - 0.5) * 1.4);
      kick(a, x, z, { speed: 13, apex: 6 + r() * 3, onArrive: out ? () => outOfPlay(ball.x, ball.z) : () => makeLoose((ball.bx - ball.ax) * 0.05, (ball.bz - ball.az) * 0.05) });
      return;
    }
    if (!best || (roomAhead(a) > 4 && u < 0.72 && r() < 0.3)) {
      dribble(a, helped);
      return;
    }
    pass(a, best);
  }

  function tackle(p: Actor, a: Actor): void {
    act(p, r() < 0.35 ? 'tackle' : 'lunge', 0.6);
    const dx = p.x - a.x, dz = p.z - a.z, d = hyp(dx, dz) || 1;
    makeLoose((dx / d) * 2.4 + (r() - 0.5), (dz / d) * 2.4 + (r() - 0.5));
    lastTouch = p.team;
    a.hold = 0;
    // the man who lost it cannot win it straight back
    a.cool = 0.9;
  }

  function onFeet(a: Actor): void {
    if (scripted.has(a)) return;
    const [p, pd] = nearestOpp(a);
    if (p && pd < 0.85 * (a.sc + p.sc) / 2) {
      const u = progress(a.team, a.z);
      let rate = 0.7;
      if (u > 0.68) rate = 2.4;
      if (intent && intent.side === a.team) rate = 0;
      if (intent && intent.side === p.team) rate = 6;
      if (r() < rate * DT) {
        tackle(p, a);
        return;
      }
    }
    a.hold -= DT * (pd < 1.6 ? 1.8 : 1);
    if (a.hold <= 0) decide(a);
  }

  function onLoose(): void {
    // whoever reaches it first has it: the nearest within reach
    let best: Actor | null = null, bd = 1e9;
    if (ball.y < 0.9) {
      for (const a of players()) {
        const d = dist(a, ball);
        if (a.cool <= 0 && d < 0.55 * a.sc && d < bd) {
          bd = d;
          best = a;
        }
      }
    }
    if (best) {
      giveTo(best);
      return;
    }
    if (ball.x < P.x0 - 0.2 || ball.x > P.x1 + 0.2 || Math.abs(ball.z - CZ) > HL + 0.2) outOfPlay(ball.x, ball.z);
  }

  /** The ball has gone out: a throw-in, a corner or a goal kick. */
  function outOfPlay(x: number, z: number): void {
    live = false;
    owner = null;
    if (x < P.x0 || x > P.x1) {
      seq = throwIn(1 - lastTouch, x < P.x0 ? P.x0 : P.x1, clamp(z, P.z0 + 1, P.z1 - 1));
      return;
    }
    // the side whose goal line it crossed
    const D = dir[0] === -Math.sign(z - CZ) ? 0 : 1;
    if (lastTouch === D) seq = corner(1 - D, x < CX ? -1 : 1, null);
    else seq = goalKick(D);
  }

  /** Where everyone not in a sequence wants to be: in shape, shifted with the ball, and the nearest pressing it. */
  function shape(): void {
    const bx = ball.x, bz = ball.z;
    for (const T of [0, 1]) {
      const inPoss = poss === T;
      const bu = progress(T, bz), bv = lateral(T, bx);
      for (const a of onPitch(T)) {
        if (scripted.has(a) || a === owner || a === ball.to) continue;
        if (a.role === 'keeper') {
          keeperShape(a);
          continue;
        }
        const [u0, v0] = a.slot;
        let u = u0 + (bu - 0.5) * 0.5 + (inPoss ? 0.06 : -0.05);
        let v = v0 * (inPoss ? 1.06 : 0.84) + bv * 0.26;
        if (u0 < 0.3) u = Math.min(u, inPoss ? 0.62 : 0.5);
        if (u0 > 0.6) u = Math.max(u, 0.4);
        if (inPoss && bu > 0.6 && u0 > 0.6) u = Math.max(u, 0.84 - Math.abs(v0) * 0.1);
        u += 0.012 * Math.sin(now * 0.7 + a.id);
        v += 0.03 * Math.sin(now * 0.5 + a.id * 1.7);
        const [x, z] = spot(T, clamp(u, 0.05, 0.95), clamp(v, -1, 1));
        const far = hyp(x - a.x, z - a.z);
        a.tx = x;
        a.tz = z;
        a.vmax = far > 6 ? JOG + 0.8 : JOG * 0.85;
        a.face = null;
      }
    }
    // the press: the nearest of the side without the ball goes to it
    if (ball.state === 'feet' || ball.state === 'loose' || ball.state === 'air') {
      const T = ball.state === 'loose' ? -1 : poss;
      for (const S of [0, 1]) {
        if (S === T) continue;
        const list = outfield(S).filter((a) => !scripted.has(a) && a !== ball.to);
        const n = nearest(list, bx, bz);
        if (n) {
          const lead = ball.state === 'loose' ? 0.3 : 0;
          n.tx = bx + ball.vx * lead;
          n.tz = bz + ball.vz * lead;
          n.vmax = RUN;
          n.face = null;
        }
      }
    }
    // the receiver of a pass runs to meet it
    const to = ball.to;
    if (ball.state === 'air' && to && !scripted.has(to)) {
      to.tx = ball.bx;
      to.tz = ball.bz;
      to.vmax = SPRINT;
    }
  }

  function keeperShape(a: Actor): void {
    const T = a.team, gz = CZ - dir[T] * HL;
    const d = hyp(ball.x - CX, ball.z - gz);
    const off = clamp(0.9 + d * 0.05, 0.9, 3.4);
    a.tx = CX + clamp((ball.x - CX) * 0.12, -GOAL_W + 0.5, GOAL_W - 0.5);
    a.tz = gz + dir[T] * off;
    a.vmax = 3.2;
    a.face = null;
  }

  /** The referee keeps near the play, off to one side of it; the assistants keep in line with the last defender. */
  function officials(): void {
    const [ref, ar1, ar2] = refs;
    if (!ref || phase === 'walkout' || phase === 'lineup' || phase === 'leaving' || phase === 'halftime') return;
    if (!scripted.has(ref) && (phase === 'first' || phase === 'second')) {
      const sx = ball.x > CX ? -1 : 1, sz = ball.z > CZ ? -1 : 1;
      const [x, z] = inPitch(ball.x + sx * 6, ball.z + sz * 4.5, 2);
      if (hyp(x - ref.tx, z - ref.tz) > 1.5) goTo(ref, x, z, 5);
    }
    // the assistant on the Main Stand side runs the north half, the other the south
    if (phase === 'first' || phase === 'second') {
      for (const [ar, north] of [[ar1, true], [ar2, false]] as [Actor, boolean][]) {
        if (!ar || scripted.has(ar)) continue;
        const D = (dir[0] === 1) === north ? 0 : 1;
        const out = outfield(D);
        let z = north ? -HL + 2 : HL - 2;
        if (out.length) z = north ? Math.min(...out.map((o) => o.z)) : Math.max(...out.map((o) => o.z));
        if (north ? ball.z < z : ball.z > z) z = ball.z;
        z = north ? clamp(z, -HL + 0.5, -1) : clamp(z, 1, HL - 0.5);
        ar.tx = north ? P.x0 - 0.75 : P.x1 + 0.75;
        ar.tz = z;
        ar.vmax = 4.6;
        ar.face = north ? 0 : Math.PI;
        ar.crab = true;
      }
    }
  }

  /** The staff in their technical areas: a few steps now and then, and a point when their side attacks. */
  function touchline(): void {
    for (const S of sides) {
      for (const s of [S.manager, ...S.coaches]) {
        if (!s.shown || scripted.has(s) || s.path.length || phase === 'walkout' || phase === 'leaving') continue;
        if (s.act === null && r() < DT * 0.08) act(s, s === S.manager && poss === S.manager.team ? 'point' : 'hips', 1.4 + r() * 1.5);
        s.face = 0;
      }
    }
  }

  function openPlay(): void {
    // in open play nobody is held by a sequence that has finished
    if (scripted.size && !fetching) release();
    // the next planned moment: a chance only while there is time for it, a goal into a little stoppage time
    if (!intent) {
      const b = beats.find((x) => !x.done && x.half === half);
      if (b && clock >= (b.goal ? HALF + 3 : HALF - 3)) b.done = true;
      else if (b && clock >= b.t - b.lead) {
        intent = b;
        b.started = true;
        beatFrom = clock;
        // the shooter must be on the pitch
        if (!b.shooter.on) {
          const pool = outfield(b.side).filter((a) => lineOf(a) !== 'DF');
          b.shooter = pool[Math.floor(r() * pool.length)] ?? b.shooter;
        }
      }
    }
    if (intent && !intent.shooter.on) {
      intent.done = true;
      intent = null;
    }
    // the side with a moment to come is helped to the ball
    if (intent && ball.state === 'feet' && owner && owner.team !== intent.side && clock - beatFrom > 0.8) {
      const p = nearest(outfield(intent.side), owner.x, owner.z);
      if (p && dist(p, owner) < 1.2) tackle(p, owner);
      else if (clock - beatFrom > 2.6 && p) {
        // a loose pass, picked off
        pass(owner, p, false);
      }
    }
    // and once it has the ball where it wants it, the moment plays out
    if (intent && ball.state === 'feet' && owner && owner.team === intent.side) {
      const u = progress(owner.team, owner.z);
      const late = clock > intent.t - 1.2;
      const ready =
        intent.how === 'ownhalf' || intent.how === 'keeper' ? true
        : intent.how === 'solo' ? (owner === intent.shooter && u > 0.3) || u > 0.42 || late
        : u > 0.5 || late;
      if (ready) {
        live = false;
        seq = finish(intent, owner);
        return;
      }
    }
    if (ball.state === 'feet' && owner) onFeet(owner);
    else if (ball.state === 'loose') onLoose();
    else if (ball.state === 'rest' && live) {
      // a ball that stopped with nobody on it is anyone's
      makeLoose(0, 0);
    }
  }

  // -------------------------------------------------------------------------
  // The sequences: small scripts that run frame by frame
  // -------------------------------------------------------------------------

  function* wait(s: number): Co {
    let t = 0;
    while (t < s) {
      yield;
      t += DT;
    }
  }
  function* until(cond: () => boolean, max: number): Co {
    let t = 0;
    while (!cond() && t < max) {
      yield;
      t += DT;
    }
  }
  const flying = (): boolean => ball.state === 'air';

  /** Holds a player for a sequence: it goes where it is told until the sequence lets it go. */
  const hold = (a: Actor, x: number, z: number, speed: number, face: number | null = null): void => {
    scripted.add(a);
    goTo(a, x, z, speed, face);
  };
  const release = (): void => scripted.clear();

  /** A pass in a sequence: the receiver runs to (x, z) and the ball is there when he is. */
  function* feed(from: Actor, to: Actor, x: number, z: number, o: { lofted?: boolean; speed?: number; apex?: number } = {}): Co {
    hold(to, x, z, SPRINT);
    const speed = o.speed ?? (o.lofted ? 12 : 15);
    // the passer waits on the ball until his team-mate can be there when it is
    let t = 0;
    while (t < 3.5 && hyp(x - to.x, z - to.z) / 6.8 > hyp(x - ball.x, z - ball.z) / speed + 0.15) {
      yield;
      t += DT;
    }
    const dd = hyp(x - ball.x, z - ball.z);
    kick(from, x, z, { speed, apex: o.apex ?? (o.lofted ? clamp(dd * 0.17, 1.6, 6) : 0), to });
    yield* until(() => !flying(), 4);
    giveTo(to);
    scripted.add(to);
    yield* until(() => dist(to, ball) < 0.9 * to.sc, 1.5);
  }

  /** The player on the ball runs with it to (x, z). */
  function* carry(a: Actor, x: number, z: number, speed: number, max = 4): Co {
    hold(a, x, z, speed);
    if (ball.state !== 'feet' || ball.holder !== a) giveTo(a);
    yield* until(() => there(a, 0.7), max);
  }

  /** The planned moment, from the side having the ball: the build-up, the shot and what follows. */
  function* finish(b: Beat, o: Actor): Co {
    const T = b.side, d = dir[T], gz = goalZ(T), sh = b.shooter;
    const side = r() < 0.5 ? -1 : 1;
    switch (b.how) {
      case 'freekick': {
        yield* freeKick(b, o);
        return;
      }
      case 'corner':
      case 'keeper': {
        // down the wing, and a cross blocked behind for a corner
        const sx = (o.x > CX ? 1 : -1) * (r() < 0.75 ? 1 : -1);
        const wing = outfield(T).filter((a) => a !== sh && lineOf(a) !== 'DF').sort((p, q) => Math.abs(q.x - CX) - Math.abs(p.x - CX))[0] ?? o;
        const [wx, wz] = [CX + sx * (HW - 3.2), gz - d * 7];
        if (wing !== o) yield* feed(o, wing, wx, wz, { lofted: dist(o, wing) > 16 });
        else yield* carry(o, wx, wz, 5);
        const def = nearest(outfield(1 - T), wing.x, wing.z);
        if (def) hold(def, wing.x + (CX - wing.x) * 0.1, wing.z + d * 1.2, RUN);
        yield* wait(0.3);
        kick(wing, CX - sx * 1, gz - d * 6, { speed: 13, apex: 1.4 });
        yield* wait(0.18);
        if (def) act(def, 'lunge', 0.5);
        fly(CX + sx * (GOAL_W + 4), gz + d * 2.5, { speed: 9, apex: 1.2 });
        yield* until(() => !flying(), 2);
        yield* corner(T, sx, b);
        return;
      }
      case 'cross': {
        const sx = o.x > CX ? 1 : -1;
        const wide = outfield(T).filter((a) => a !== sh && lineOf(a) !== 'DF').sort((p, q) => Math.abs(q.x - CX) * (q.x > CX === sx > 0 ? 1 : 0.4) - Math.abs(p.x - CX) * (p.x > CX === sx > 0 ? 1 : 0.4))[0] ?? o;
        const [wx, wz] = [CX + sx * (HW - 3.6), gz - d * 6.5];
        if (wide !== o) yield* feed(o, wide, wx, wz, { lofted: dist(o, wide) > 16 });
        else yield* carry(o, wx, wz, 5.2);
        // the striker arrives as the cross does
        const [hx, hz] = [CX - sx * (0.4 + r() * 1.4), gz - d * (5.6 + r() * 1.8)];
        hold(sh, hx - d * 0, hz - d * 3, RUN);
        yield* wait(0.25);
        emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
        const head = r() < 0.7;
        // crossed once the striker can meet it
        const cf = hyp(hx - ball.x, hz - ball.z) / 13;
        yield* until(() => hyp(hx - sh.x, hz - sh.z) / SPRINT < cf + 0.25, 2.5);
        const tf = kick(wide, hx, hz, { speed: 13, apex: head ? 2.4 : 1.2, y: head ? 1.3 * sh.sc : 0.5 });
        hold(sh, hx, hz, Math.min(SPRINT + 1, (dist(sh, { x: hx, z: hz }) / tf) * 1.05 + 0.5));
        yield* wait(Math.max(0, tf - 0.28));
        act(sh, head ? 'header' : 'kick', head ? 0.6 : 0.32, side);
        yield* until(() => !flying(), 1);
        yield* shoot(b, sh, { speed: head ? 17 : 24, low: !head });
        return;
      }
      case 'edge':
      case 'longshot': {
        const depth = b.how === 'edge' ? BOX + 1.0 : BOX + 4.8;
        const [zx, zz] = [CX + (r() - 0.5) * 3, gz - d * depth];
        if (sh !== o) {
          hold(sh, zx - d * 0, zz - d * 3.5, JOG);
          emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
          yield* feed(o, sh, zx, zz, { speed: 13 });
        } else {
          yield* carry(sh, zx, zz, 5);
          emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
        }
        // first time
        yield* shoot(b, sh, { speed: 29, top: true });
        return;
      }
      case 'solo': {
        if (sh !== o) yield* feed(o, sh, sh.x + (CX - sh.x) * 0.2, sh.z + d * 2, { lofted: dist(o, sh) > 18 });
        // straight at goal, past whoever comes to meet him
        const beaten = outfield(1 - T).filter((a) => (a.z - sh.z) * d > 0).sort((p, q) => dist(p, sh) - dist(q, sh)).slice(0, 3);
        const [fx, fz] = [CX + (r() - 0.5) * 3, gz - d * 8.5];
        hold(sh, fx, fz, 5.6);
        giveTo(sh);
        scripted.add(sh);
        let weave = 1;
        for (const def of beaten) {
          // he comes to meet the run, and dives in as it reaches him
          const meet = 0.45 + 0.15 * beaten.indexOf(def);
          hold(def, sh.x + (fx - sh.x) * meet, sh.z + (fz - sh.z) * meet, RUN);
        }
        let t = 0, told = false;
        while (!there(sh, 0.8) && t < 6) {
          for (const def of beaten) {
            if (!def.act && dist(def, sh) < 1.6) {
              act(def, r() < 0.5 ? 'tackle' : 'lunge', 0.7);
              weave = -weave;
              sh.tx += weave * 1.1;
            }
          }
          if (!told && progress(T, sh.z) > 0.8) {
            told = true;
            emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
          }
          yield;
          t += DT;
          if (progress(T, sh.z) > 0.86) break;
        }
        yield* shoot(b, sh, { speed: 24, low: true });
        return;
      }
      case 'ownhalf': {
        // the keeper has strayed off his line; from inside his own half the shooter sees it
        const gk = keeperOf(1 - T);
        hold(gk, CX + (r() - 0.5) * 2, gz - d * 9.5, 3, facing(1 - T));
        const [zx, zz] = [CX + (r() - 0.5) * 6, CZ - d * (2.5 + r() * 3)];
        if (sh !== o) yield* feed(o, sh, zx, zz, { speed: 13 });
        else yield* carry(sh, zx, zz, 4);
        yield* wait(0.35);
        emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
        yield* shoot(b, sh, { lob: 10 });
        return;
      }
      case 'dink': {
        const [dx, dz] = [CX + (r() - 0.5) * 4, gz - d * (BOX - 1)];
        if (sh !== o) yield* feed(o, sh, dx, dz, { speed: 14, lofted: dist(o, sh) > 20 });
        else yield* carry(sh, dx, dz, 5.5);
        // the keeper rushes out, and dives at his feet
        const gk = keeperOf(1 - T);
        hold(gk, sh.x + (CX - sh.x) * 0.3, gz - d * 5.5, SPRINT);
        emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
        yield* carry(sh, CX + (sh.x - CX) * 0.4, gz - d * 6.8, 5.2, 2);
        act(gk, 'dive', 1.4, diveSide(gk, sh.x + (r() - 0.5)), 'low');
        yield* wait(0.15);
        yield* shoot(b, sh, { lob: 1.9, keeperGone: true });
        return;
      }
      default: {
        // open play: a ball into the box for the shooter's run
        const [zx, zz] = [CX + (r() - 0.5) * 6, gz - d * (6.5 + r() * 2.5)];
        if (sh !== o) {
          hold(sh, zx - (zx - sh.x) * 0.3, zz - d * 4, RUN);
          yield* wait(0.2);
          yield* feed(o, sh, zx, zz, { speed: 15, lofted: dist(o, sh) > 22 });
        } else yield* carry(sh, zx, zz, 5.4);
        emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
        yield* wait(0.22);
        yield* shoot(b, sh, { speed: 25, low: r() < 0.6 });
        return;
      }
    }
  }

  /** A shot, the keeper's dive, and what follows: a goal, a save, a corner or a goal kick. */
  function* shoot(b: Beat, sh: Actor, o: { speed?: number; low?: boolean; top?: boolean; lob?: number; keeperGone?: boolean } = {}): Co {
    const T = b.side, d = dir[T], gz = goalZ(T), gk = keeperOf(1 - T);
    const side = r() < 0.5 ? -1 : 1;
    const out: Miss | 'goal' = b.goal ? 'goal' : b.miss ?? 'save';
    // a shot is struck by its shooter: with his foot at the ball, or his head
    if (sh.act?.kind !== 'header' && dist(sh, ball) > 0.8 * sh.sc) {
      if (ball.state !== 'feet' || ball.holder !== sh) giveTo(sh);
      hold(sh, ball.x, ball.z, SPRINT);
      yield* until(() => dist(sh, ball) < 0.6 * sh.sc, 2);
    }
    let tx = CX, ty = 0.5;
    if (out === 'goal') {
      tx = CX + side * (GOAL_W - 0.45);
      ty = o.top ? 1.4 : o.low ? 0.25 : 0.4 + r() * 0.9;
      if (o.lob) { tx = CX + side * (0.4 + r() * 1.2); ty = o.lob > 4 ? 1.35 : 0.8; }
    } else if (out === 'save') {
      tx = CX + side * (0.4 + r() * 1.3);
      ty = 0.35 + r() * 0.8;
    } else if (out === 'great') {
      tx = CX + side * (GOAL_W - 0.3);
      ty = 1.45;
    } else if (out === 'wide') {
      tx = CX + side * (GOAL_W + 0.6 + r() * 1.4);
      ty = 0.3 + r() * 0.8;
    } else {
      tx = CX + side * r() * 1.6;
      ty = BAR + 0.4 + r() * 0.8;
    }
    // the kick
    let T1: number;
    if (o.lob) T1 = kick(sh, tx, gz, { y: ty, apex: o.lob, speed: o.lob > 4 ? 17 : 9.5 });
    else if (sh.act?.kind === 'header') T1 = fly(tx, gz, { y: ty, speed: o.speed ?? 17 });
    else T1 = kick(sh, tx, gz, { y: ty, speed: o.speed ?? 25, apex: o.top ? 0.6 : 0.15, curve: o.top ? -side * d * 0.6 : 0 });
    if (b.moment === 'thunderbolt' && b.goal) emit({ kind: 'moment', who: sh.name, what: 'thunderbolt' });
    // the keeper goes: across his goal towards where the ball will cross the line, short of it when it is a goal
    scripted.add(gk);
    const lat = Math.sign(tx - gk.x) || 1;
    const reach = (out === 'goal' ? 0.6 : 1) * Math.abs(tx - gk.x);
    const high = ty > 1.1 ? 'high' : ty < 0.4 ? 'low' : 'mid';
    const moveTo = gk.x + lat * Math.max(0, reach - 1.05 * gk.sc);
    yield* wait(Math.min(0.22, T1 * 0.3));
    if (o.keeperGone) {
      // already down at the shooter's feet
    } else if (o.lob && o.lob > 4) {
      // a lob from far out: he backpedals, too late
      goTo(gk, CX, gz - d * 1.2, 2.6, facing(1 - T));
    } else if (Math.abs(tx - gk.x) > 0.7 || out === 'great') {
      act(gk, 'dive', 1.5, diveSide(gk, tx), high);
      goTo(gk, moveTo, gk.z, out === 'goal' ? 3.3 : 6);
    } else act(gk, 'hold', 0.9);
    yield* until(() => !flying(), 4);
    if (out === 'goal') {
      // into the net
      fly(tx + (CX - tx) * 0.1, gz + d * (NET - 0.3), { y: Math.max(BALL_R, ty - 0.35), speed: 9 });
      yield* scored(b, sh);
      return;
    }
    if (out === 'save') {
      inHands(gk);
      if (gk.act?.kind !== 'dive') act(gk, 'hold', 1.4);
      intent = null;
      b.done = true;
      yield* keeperHas(gk);
      return;
    }
    if (out === 'great') {
      // finger-tipped round the post
      emit({ kind: 'moment', who: gk.name, what: 'great save' });
      fly(tx + side * 1.6, gz + d * 2.6, { y: BAR + 0.6, speed: 8, apex: 0.4 });
      intent = null;
      b.done = true;
      yield* until(() => !flying(), 2);
      yield* corner(T, tx > CX ? 1 : -1, null);
      return;
    }
    // wide or over
    fly(tx + side * 0.8, gz + d * 4, { y: BALL_R, speed: 12, apex: 0.3 });
    intent = null;
    b.done = true;
    yield* until(() => !flying(), 2);
    yield* goalKick(1 - T);
  }

  /** A goal: the minute, the celebration, the keeper fetching the ball, and the kick-off. */
  function* scored(b: Beat, sh: Actor): Co {
    const T = b.side;
    intent = null;
    b.done = true;
    live = false;
    yield* until(() => !flying(), 1);
    ball.state = 'net';
    score[T]++;
    const mins = (half - 1) * 45 + Math.floor((Math.min(clock, HALF) / HALF) * 45) + 1;
    const added = clock > HALF ? Math.ceil(((clock - HALF) / HALF) * 45) : 0;
    emit({ kind: 'goal', side: T === 0 ? 'home' : 'away', scorer: sh.name || `${sides[T].team.name} No. ${sh.number}`, minute: Math.min(mins, half * 45), ...(added ? { added } : {}), ...(b.moment ? { moment: b.moment } : {}) });
    const ref = refs[0];
    if (ref) {
      act(ref, 'point', 1.6);
      ref.face = Math.atan2(CZ - ref.z, CX - ref.x);
    }
    bg.push(fetchBall(keeperOf(1 - T)));
    yield* celebrate(b, sh);
    yield* kickOff(1 - T, false);
  }

  /** The scorer runs away to celebrate, his team-mates catch him, and everyone goes back for the kick-off. */
  function* celebrate(b: Beat, sh: Actor): Co {
    const T = b.side, d = dir[T];
    const style = b.celebrate;
    // away towards the Main Stand's touchline and the dugouts, back from the goal line, out from under the Kop's
    // roof into sight, and not far: the Dalglish Stand's roof hides its own touchline from the view the tile opens with
    let cx = P.x0 + 2;
    let cz = clamp(sh.z - d * 6, -HL + 5, HL - 5);
    let most = 9;
    if (d > 0) {
      // at the Kop end he runs further, out towards the halfway line, to where the roof no longer hides him
      cx = sh.x + (cx - sh.x) * 0.45;
      cz = Math.min(cz, 15.5);
      most = 18;
    }
    const far = hyp(cx - sh.x, cz - sh.z);
    if (far > most) {
      cx = sh.x + ((cx - sh.x) * most) / far;
      cz = sh.z + ((cz - sh.z) * most) / far;
    }
    const slide = style === 'knee-slide';
    hold(sh, cx, cz, RUN + 0.6);
    act(sh, 'celebrate', 99, 0, style);
    // the team-mates who catch him
    const mates = outfield(T).filter((a) => a !== sh).sort((p, q) => hyp(p.x - cx, p.z - cz) - hyp(q.x - cx, q.z - cz)).slice(0, 5);
    // the others, back to their places; the side that conceded, slowly, hands on hips
    for (const a of onPitch(1 - T)) {
      if (a.role === 'keeper') continue;
      const [x, z] = kickoffSpot(a, 1 - T);
      hold(a, x, z, WALK * 0.7);
      act(a, 'hips', 5 + r() * 2);
    }
    for (const a of onPitch(T)) {
      if (a === sh || mates.includes(a)) continue;
      const [x, z] = kickoffSpot(a, 1 - T);
      hold(a, x, z, WALK);
    }
    // the touchline
    const S = sides[T], O = sides[1 - T];
    act(S.manager, legends && T === 0 ? 'jump' : 'pump', legends && T === 0 ? 1.4 : 1.9);
    for (const c of S.coaches) act(c, 'jump', 1.2 + r() * 0.6);
    act(O.manager, 'hips', 4);
    yield* wait(0.25);
    mates.forEach((a, i) => {
      a.delay = 0.15 + i * 0.22;
      const ang = (i / mates.length) * Math.PI * 2;
      hold(a, cx + Math.cos(ang) * 0.68 + 0.5, cz + Math.sin(ang) * 0.68, RUN);
    });
    // a knee slide starts a little short of the spot
    if (slide) {
      yield* until(() => hyp(sh.x - cx, sh.z - cz) < 3.6, 4);
      if (sh.act) sh.act.side = 2;
      const v = Math.max(3, sh.speed), dx = sh.vx / v, dz = sh.vz / v;
      goTo(sh, sh.x + dx * 2.2, sh.z + dz * 2.2, v);
    }
    yield* until(() => there(sh, 0.4), most > 9 ? 3.6 : 2.6);
    // the moment held, and his team-mates catch him; a pose a fan knows is kept through the hug
    yield* wait(1.0);
    yield* until(() => mates.every((a) => dist(a, sh) < 1.3), 1.3);
    for (const a of mates) act(a, 'hug', 1.3);
    const kept = style === 'arms-up' || style === 'fists-high' || style === 'finger' || style === 'sky' || style === 'fists' || slide;
    if (!kept) act(sh, 'hug', 1.3);
    yield* wait(1.3);
    if (sh.act) sh.act = null;
    release();
  }

  /** The keeper who conceded fetches the ball out of the net and sends it back to the centre spot. */
  function* fetchBall(gk: Actor): Co {
    fetching = gk;
    yield* wait(0.8);
    scripted.add(gk);
    const T = gk.team, gz = CZ - dir[T] * HL;
    hold(gk, ball.x, gz - dir[T] * 0.9, JOG);
    yield* until(() => there(gk, 0.5), 2.5);
    inHands(gk);
    act(gk, 'hold', 1.6);
    hold(gk, CX + (gk.x - CX) * 0.5, gz + dir[T] * 3.2, JOG);
    yield* until(() => there(gk, 0.6), 2.5);
    ball.state = 'rest';
    kick(gk, CX, CZ, { speed: 18, apex: 9 });
    const [x, z] = spot(T, 0.03, 0);
    hold(gk, x, z, JOG, facing(T));
    yield* until(() => !flying(), 4);
    placeBall(CX, CZ);
    fetching = null;
  }

  /** The keeper has it in his hands: the other side drops back, and he throws it out or kicks it long. */
  function* keeperHas(gk: Actor): Co {
    live = false;
    poss = gk.team;
    const T = gk.team;
    yield* wait(1.1 + r() * 0.7);
    const mates = outfield(T);
    const long = r() < 0.45;
    const to = long
      ? mates.filter((a) => lineOf(a) === 'FW')[Math.floor(r() * 3)] ?? mates[0]
      : mates.filter((a) => lineOf(a) === 'DF').sort((p, q) => dist(p, gk) - dist(q, gk))[0] ?? mates[0];
    if (!to) return;
    const [x, z] = inPitch(to.x, to.z, 1.5);
    hold(to, x, z, RUN);
    ball.state = 'rest';
    if (long) {
      ball.y = 0.5;
      kick(gk, x, z, { speed: 14, apex: 8, to });
    } else {
      act(gk, 'throw', 0.5, 1, 'keeper');
      yield* wait(0.22);
      ball.state = 'rest';
      fly(x, z, { speed: 12, apex: 1.6, to });
    }
    yield* until(() => !flying(), 4);
    if (dist(to, ball) < 2.2) giveTo(to);
    else makeLoose(0, 0);
    release();
    live = true;
  }

  /** A corner: everyone into the box, the cross, and a header in, or headed clear. */
  function* corner(T: number, sx: number, b: Beat | null): Co {
    live = false;
    owner = null;
    const d = dir[T], gz = goalZ(T);
    const cxp = sx < 0 ? P.x0 : P.x1;
    const att = outfield(T), def = outfield(1 - T);
    const header = b ? (b.how === 'keeper' ? keeperOf(T) : b.shooter) : null;
    const taker = att.filter((a) => a !== header).sort((p, q) => hyp(p.x - cxp, p.z - gz) - hyp(q.x - cxp, q.z - gz))[0];
    if (!taker) return;
    // the ball to the corner arc
    yield* wait(0.4);
    placeBall(cxp - sx * 0.35, gz - d * 0.35);
    hold(taker, cxp - sx * 0.2 + sx * 0.6, gz + d * 0.5, JOG, Math.atan2(-d, -sx));
    // the box: (across towards the corner's side, out from the goal line)
    const box: [number, number][] = [[2.3, 2.9], [-2.4, 3.4], [0.6, 6.4], [-1.4, 5.3], [3.4, 7.8], [-3.6, 8.6]];
    const edge: [number, number][] = [[1.5, 13.4], [-3.2, 13.0]];
    const hpos: [number, number] = b ? (b.how === 'keeper' ? [0.2, 5.8] : [0.6 + r() * 1.5, 5.6 + r() * 1.6]) : [r() * 3 - 1, 5.5 + r() * 2];
    const at = (p: [number, number]): [number, number] => [CX + sx * p[0], gz - d * p[1]];
    const runners = att.filter((a) => a !== taker && a !== header).sort((p, q) => progress(T, q.z) - progress(T, p.z));
    const inBox: Actor[] = [];
    runners.forEach((a, i) => {
      let p: [number, number];
      if (i < box.length - (header ? 1 : 0)) {
        p = at(box[i]);
        inBox.push(a);
      } else if (i < box.length + edge.length - (header ? 1 : 0)) p = at(edge[i - box.length + (header ? 1 : 0)]);
      else p = spot(T, 0.47, (i % 2 ? 1 : -1) * 0.3);
      hold(a, p[0], p[1], JOG + 0.6);
    });
    if (header) {
      const [hx, hz] = at(hpos);
      hold(header, hx - sx * 1.5, hz + d * 1.5, header.role === 'keeper' ? SPRINT : JOG + 0.6);
      inBox.push(header);
    }
    // defenders mark, goal-side; the rest zonal at the six-yard line and one up
    def.forEach((a, i) => {
      const mark = inBox[i];
      let p: [number, number];
      if (mark) p = [mark.tx + (CX - mark.tx) * 0.06, mark.tz + d * 0.62];
      else if (i < inBox.length + 2) p = at([i % 2 ? 1.2 : -1.6, 2.2]);
      else p = spot(1 - T, 0.42, (i % 2 ? 1 : -1) * 0.2);
      hold(a, p[0], p[1], JOG + 0.6);
    });
    const gk = keeperOf(1 - T);
    hold(gk, CX - sx * 0.5, gz - d * 0.7, 3, facing(1 - T));
    yield* until(() => [...att, ...def].every((a) => there(a, 0.8)), header?.role === 'keeper' ? 10 : 3.2);
    yield* wait(0.5);
    // the cross
    const [hx, hz] = at(hpos);
    if (b) emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
    hold(taker, ball.x - sx * 0.1, ball.z, 3);
    const tf = kick(taker, hx, hz, { speed: 13.5, apex: 3.3, y: 1.32 });
    const jumper = header ?? nearest(def, hx, hz)!;
    if (jumper) hold(jumper, hx, hz, Math.min(SPRINT + 1, (hyp(jumper.x - hx, jumper.z - hz) / tf) * 1.05 + 0.3));
    if (!header) {
      // an attacker goes for it as well
      const a = nearest(inBox, hx, hz);
      if (a) hold(a, hx + sx * 0.4, hz - d * 0.4, RUN);
    }
    yield* wait(Math.max(0, tf - 0.3));
    if (jumper) act(jumper, 'header', 0.6);
    yield* until(() => !flying(), 2);
    if (b && header) {
      yield* shoot(b, header, { speed: 16 });
      return;
    }
    // headed clear, out towards the halfway line
    const [x, z] = spot(1 - T, 0.42 + r() * 0.12, (r() - 0.5) * 1.2);
    fly(x, z, { speed: 12, apex: 5, onArrive: () => makeLoose((ball.bx - ball.ax) * 0.04, (ball.bz - ball.az) * 0.04) });
    lastTouch = 1 - T;
    release();
    live = true;
  }

  /** A free kick from the edge of the box: the foul, the wall, the run-up, and over the wall into the top corner. */
  function* freeKick(b: Beat, o: Actor): Co {
    const T = b.side, d = dir[T], gz = goalZ(T), sh = b.shooter;
    const fx = clamp(o.x, CX - 5, CX + 5), fz = gz - d * (BOX + 1.5 + r() * 2.4);
    // run at the defence, and brought down
    yield* carry(o, fx, fz, 5.2, 2.5);
    const foul = nearest(outfield(1 - T), o.x, o.z);
    if (foul) {
      hold(foul, o.x, o.z, RUN);
      yield* until(() => dist(foul, o) < 1, 1.2);
      act(foul, 'lunge', 0.6);
    }
    act(o, 'stumble', 0.8);
    const ref = refs[0];
    if (ref) {
      act(ref, 'whistle', 1.2);
      hold(ref, fx + 4, fz - d * 3, 5);
    }
    yield* wait(0.5);
    placeBall(o.x, o.z);
    yield* wait(0.3);
    fly(fx, fz, { speed: 4 });
    yield* until(() => !flying(), 1);
    placeBall(fx, fz);
    // the wall: four, 9.15 m off, between the ball and the near post
    const toGoalX = CX - fx, toGoalZ = gz - fz, L = hyp(toGoalX, toGoalZ);
    const ux = toGoalX / L, uz = toGoalZ / L, px = -uz, pz = ux;
    const nearSide = Math.sign(fx - CX) || 1;
    const wallC = [fx + ux * CIRCLE + px * 0.35 * nearSide, fz + uz * CIRCLE + pz * 0.35 * nearSide];
    const wall = outfield(1 - T).sort((p, q) => dist(p, { x: fx, z: fz }) - dist(q, { x: fx, z: fz })).slice(0, 4);
    const faceBall = Math.atan2(-uz, -ux);
    wall.forEach((a, i) => {
      const k = (i - 1.5) * 0.36;
      hold(a, wallC[0] + px * k, wallC[1] + pz * k, JOG, faceBall);
    });
    // the taker behind the ball, a little to one side so that it curls
    const curl = -nearSide;
    hold(sh, fx - ux * 2.2 + px * curl * 0.9, fz - uz * 2.2 + pz * curl * 0.9, JOG, Math.atan2(uz, ux));
    // the forwards and the tall centre-backs into the box, the rest back, and the box marked
    const rank = (a: Actor): number => (lineOf(a) === 'FW' ? 0 : lineOf(a) === 'DF' && a.sc > 1.03 && Math.abs(a.slot[1]) < 0.4 ? 1 : 2) * 100 + dist(a, { x: CX, z: gz });
    const att = outfield(T).filter((a) => a !== sh && a !== o).sort((p, q) => rank(p) - rank(q));
    att.forEach((a, i) => {
      const [x, z] = i < 4 ? [CX + (i - 1.5) * 2.6, gz - d * (BOX - 1.5 - (i % 2) * 2)] : spot(T, 0.55, (i % 2 ? 1 : -1) * 0.3);
      hold(a, x, z, i < 4 ? RUN : JOG);
    });
    if (o !== sh) hold(o, CX + nearSide * 4, gz - d * (BOX - 2), JOG);
    outfield(1 - T).filter((a) => !wall.includes(a)).forEach((a, i) => {
      const mk = att[i];
      const [x, z] = mk ? [mk.tx, mk.tz + d * 0.6] : spot(1 - T, 0.45, 0);
      hold(a, x, z, JOG);
    });
    const gk = keeperOf(1 - T);
    hold(gk, CX - nearSide * 0.7, gz - d * 0.8, 3, facing(1 - T));
    yield* until(() => there(sh, 0.4) && wall.every((a) => there(a, 0.4)) && att.slice(0, 4).every((a) => there(a, 0.8)), 4.5);
    yield* wait(0.9);
    // the run-up
    emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
    hold(sh, fx - ux * 0.35, fz - uz * 0.35, 3.4);
    yield* until(() => there(sh, 0.3), 1.2);
    const goal = b.goal;
    const tx = CX - nearSide * (GOAL_W - 0.4), ty = goal ? 1.42 : b.miss === 'over' ? BAR + 0.5 : 1.3;
    const tf = kick(sh, tx, gz, { y: ty, apex: 1.45, speed: 23, curve: curl * 1.1 });
    yield* wait(0.12);
    for (const a of wall) act(a, 'wall', 0.55, 1, 'up');
    yield* wait(Math.min(0.3, tf * 0.4));
    act(gk, 'dive', 1.5, diveSide(gk, tx), 'high');
    goTo(gk, CX - nearSide * 1.3, gk.z, goal ? 3 : 5);
    yield* until(() => !flying(), 2);
    if (goal) {
      fly(tx + nearSide * 0.2, gz + d * (NET - 0.3), { y: 0.6, speed: 8 });
      yield* scored(b, sh);
      return;
    }
    intent = null;
    b.done = true;
    if (b.miss === 'over' || b.miss === 'wide') {
      fly(tx, gz + d * 4, { y: BALL_R, speed: 12, apex: 0.5 });
      yield* until(() => !flying(), 2);
      yield* goalKick(1 - T);
      return;
    }
    // tipped over
    emit({ kind: 'moment', who: gk.name, what: 'great save' });
    fly(tx - nearSide * 0.6, gz + d * 2.4, { y: BAR + 0.7, speed: 8, apex: 0.4 });
    yield* until(() => !flying(), 2);
    yield* corner(T, tx > CX ? 1 : -1, null);
  }

  /** A goal kick: the ball on the six-yard line, the others back, and a long kick. */
  function* goalKick(T: number): Co {
    live = false;
    owner = null;
    intent = null;
    const d = dir[T], gz = CZ - d * HL;
    const gk = keeperOf(T);
    yield* wait(0.6);
    const side = r() < 0.5 ? -1 : 1;
    placeBall(CX + side * 2.6, gz + d * SIX);
    hold(gk, ball.x - side * 0.2, ball.z - d * 1.6, JOG, facing(T));
    for (const a of outfield(1 - T)) {
      const [x, z] = spot(1 - T, Math.min(progress(1 - T, a.z), 0.66), lateral(1 - T, a.x));
      hold(a, x, z, JOG);
    }
    yield* until(() => there(gk, 0.4), 3.5);
    yield* wait(0.5);
    const mf = outfield(T).filter((a) => lineOf(a) !== 'DF');
    const to = mf[Math.floor(r() * mf.length)] ?? outfield(T)[0];
    if (!to) return;
    const [x, z] = spot(T, 0.52 + r() * 0.1, (r() - 0.5) * 1.1);
    hold(to, x, z, RUN);
    const ch = nearest(outfield(1 - T), x, z);
    if (ch) hold(ch, x + 0.4, z + d * 0.4, RUN);
    const tf = kick(gk, x, z, { speed: 14, apex: 8, to });
    yield* wait(Math.max(0, tf - 0.3));
    act(to, 'header', 0.6);
    if (ch) act(ch, 'header', 0.6);
    yield* until(() => !flying(), 3);
    const winner = r() < 0.6 || !ch ? to : ch;
    const [lx, lz] = inPitch(ball.x + (r() - 0.5) * 3, ball.z + dir[winner.team] * 3, 1);
    release();
    fly(lx, lz, { speed: 8, apex: 0.8, onArrive: () => makeLoose(0, 0) });
    lastTouch = winner.team;
    live = true;
  }

  /** A throw-in. */
  function* throwIn(T: number, x: number, z: number): Co {
    live = false;
    owner = null;
    const inward = x <= P.x0 ? 1 : -1;
    const thrower = nearest(outfield(T), x, z);
    if (!thrower) return;
    yield* wait(0.3);
    placeBall(x - inward * 0.3, z);
    hold(thrower, x - inward * 0.35, z, JOG, inward > 0 ? 0 : Math.PI);
    const mate = outfield(T).filter((a) => a !== thrower).sort((p, q) => dist(p, thrower) - dist(q, thrower))[0];
    const [mx, mz] = inPitch(x + inward * (5 + r() * 3), z + dir[T] * (2 + r() * 4), 1.5);
    if (mate) hold(mate, mx, mz, RUN);
    yield* until(() => there(thrower, 0.4), 3);
    inHands(thrower, true);
    act(thrower, 'overhead', 0.9);
    yield* wait(0.9);
    act(thrower, 'throw', 0.5);
    yield* wait(0.2);
    ball.state = 'rest';
    if (mate) {
      fly(mx, mz, { speed: 10, apex: 1.3, y: BALL_R, to: mate });
      yield* until(() => !flying(), 2);
      giveTo(mate);
    } else makeLoose(inward * 3, 0);
    release();
    live = true;
  }

  // -------------------------------------------------------------------------
  // Kick-off, the walk out and the walk off
  // -------------------------------------------------------------------------

  /** The kick-off positions: each side in its own half, two of the side kicking off at the ball. */
  function kickoffSpot(a: Actor, kicker: number): [number, number] {
    const T = a.team, d = dir[T];
    if (a.role === 'keeper') return spot(T, 0.03, 0);
    const [u0, v0] = a.slot;
    const list = outfield(T);
    const st = list.reduce((p, q) => (q.slot[0] - Math.abs(q.slot[1]) * 0.2 > p.slot[0] - Math.abs(p.slot[1]) * 0.2 ? q : p), list[0]);
    if (T === kicker && a === st) return [CX + 0.25, CZ - d * 0.32];
    const partner = list.filter((x) => x !== st && x.slot[0] < 0.6 && x.slot[0] > 0.3).sort((p, q) => Math.abs(p.slot[1]) - Math.abs(q.slot[1]))[0];
    if (T === kicker && a === partner) return [CX - 1.6 * -d, CZ - d * 2.2];
    let u = Math.min(u0 * 0.66, 0.46);
    if (T !== kicker) u = Math.min(u, 0.5 - CIRCLE / (2 * HL) - 0.02);
    return spot(T, u, v0 * 0.92);
  }

  function* kickOff(kicker: number, firstOfHalf: boolean): Co {
    live = false;
    intent = null;
    for (const T of [0, 1]) {
      for (const a of onPitch(T)) {
        if (a === fetching) continue;
        const [x, z] = kickoffSpot(a, kicker);
        hold(a, x, z, a.role === 'keeper' ? RUN : JOG + 1.2, facing(T));
      }
    }
    const ref = refs[0];
    if (ref) hold(ref, CX + 3.2, CZ - 2.4, JOG + 1, Math.atan2(2.4, -3.2));
    yield* until(() => fetching === null && ball.state !== 'air' && players().every((a) => there(a, 1)), firstOfHalf ? 12 : 6);
    fetching = null;
    yield* until(() => !flying(), 3);
    placeBall(CX, CZ);
    yield* wait(0.5);
    if (ref) act(ref, 'whistle', 0.9);
    if (firstOfHalf) {
      phase = half === 1 ? 'first' : 'second';
      clockOn = true;
    }
    emit({ kind: 'kickoff', half });
    // played back
    const list = outfield(kicker);
    const st = nearest(list, CX, CZ);
    const back = list.filter((a) => a !== st && lineOf(a) === 'MF').sort((p, q) => dist(p, ball) - dist(q, ball))[0] ?? list[1];
    if (st && back) {
      giveTo(st);
      yield* wait(0.25);
      kick(st, back.x, back.z, { speed: 11, to: back });
      yield* until(() => !flying(), 2);
      giveTo(back);
    }
    release();
    if (ref) scripted.delete(ref);
    live = true;
  }

  /** Out of the tunnel side by side, the officials first, to a line across the halfway line facing the Main Stand. */
  function* walkOut(): Co {
    phase = 'walkout';
    const [ref, ar1, ar2] = refs;
    const rows: [Actor, number][] = [];
    if (ar1) rows.push([ar1, TZ - 0.55]);
    if (ref) rows.push([ref, TZ]);
    if (ar2) rows.push([ar2, TZ + 0.55]);
    const home = onPitch(0), away = onPitch(1);
    // the referee carries the ball
    if (ref) inHands(ref);
    const line = (a: Actor, laneZ: number, row: number, x: number, z: number): void => {
      a.shown = true;
      a.x = T_BACK - row * 0.78;
      a.z = laneZ;
      a.yaw = 0;
      a.delay = 0;
      goTo(a, x, z, WALK + 0.2, Math.PI);
      a.path = [[T_MOUTH, laneZ], [T_MOUTH + 2, laneZ + (z - laneZ) * 0.15]];
      scripted.add(a);
    };
    rows.forEach(([a, lz], i) => line(a, lz, 0, LINE_X, CZ + (i - 1) * 0.62));
    for (let i = 0; i < 11; i++) {
      if (home[i]) line(home[i], TZ + 0.5, i + 1, LINE_X, CZ + 1.35 + i * 0.72);
      if (away[i]) line(away[i], TZ - 0.5, i + 1, LINE_X, CZ - 1.35 - i * 0.72);
    }
    // the staff, last, to their technical areas: Liverpool's on the Kop side of the tunnel
    sides.forEach((S, T) => {
      const s = T === 0 ? 1 : -1;
      const spots: [number, number][] = [[BENCH_X, TZ + s * m(6)], [FRONT + m(1.4), TZ + s * m(8.6)], [FRONT + m(1.2), TZ + s * m(4.8)], [FRONT + m(1.5), TZ + s * m(7.2)]];
      [S.manager, ...S.coaches].forEach((a, i) => {
        a.shown = true;
        a.x = T_BACK - (13.5 + i) * 0.78;
        a.z = TZ + s * 0.5;
        a.delay = 0;
        const [x, z] = spots[i % spots.length];
        goTo(a, x, z, WALK, 0);
        a.path = [[T_MOUTH - 0.6, TZ + s * 0.5]];
      });
    });
    allocate();
    yield* until(() => [...rows.map((x) => x[0]), ...home, ...away].every((a) => there(a, 0.35)), 30);
  }

  /** Lined up, the visitors file past shaking hands, and then everyone to their places. */
  function* lineUp(): Co {
    phase = 'lineup';
    yield* wait(1.4);
    const home = onPitch(0), away = onPitch(1);
    const hands = [...refs, ...home];
    // the visitors walk along the line, in front of it
    for (const a of away) {
      goTo(a, LINE_X - 0.48, CZ + 1.35 + 10 * 0.72 + 1.2, 2.5, null);
      a.path = [[LINE_X - 0.48, a.z]];
    }
    let t = 0;
    const shook = new Set<string>();
    while (t < 9 && !away.every((a) => there(a, 0.5))) {
      for (const a of away) {
        for (const h of hands) {
          const key = `${a.id}-${h.id}`;
          if (!shook.has(key) && Math.abs(a.z - h.z) < 0.3 && Math.abs(a.x - h.x) < 0.8) {
            shook.add(key);
            act(a, 'shake', 0.45, -1);
            act(h, 'shake', 0.45, 1);
          }
        }
      }
      yield;
      t += DT;
    }
    release();
    // the referee puts the ball on the centre spot
    const ref = refs[0];
    if (ref && ball.holder === ref) {
      ball.state = 'rest';
      fly(CX, CZ, { speed: 6, apex: 1.2 });
    }
    // the assistants to their lines
    const [, ar1, ar2] = refs;
    if (ar1) goTo(ar1, P.x0 - 0.75, -HL * 0.5, JOG, 0);
    if (ar2) goTo(ar2, P.x1 + 0.75, HL * 0.5, JOG, Math.PI);
  }

  function* halfTime(): Co {
    clockOn = false;
    live = false;
    intent = null;
    for (const b of beats) if (b.half === 1) b.done = true;
    const ref = refs[0];
    if (ref) act(ref, 'whistle', 1.0);
    yield* wait(0.6);
    // whoever is nearest the ball picks it up and takes it in
    const carrier = nearest(players(), ball.x, ball.z);
    if (carrier && dist(carrier, ball) < 4) inHands(carrier);
    else ball.state = 'off';
    const t0 = now;
    yield* walkIn([...cast.filter((a) => a.shown)], 5);
    ball.state = 'off';
    // the substitutes, and the ends changed
    for (const S of sides) {
      for (const [off, on] of S.swaps) {
        off.on = false;
        off.shown = false;
        on.on = true;
        on.shown = true;
      }
    }
    allocate();
    const spent = now - t0;
    yield* wait(Math.max(1, BREAK - spent - 7));
    half = 2;
    dir = [1, -1];
    // out again, straight to the kick-off
    const out = cast.filter((a) => a.shown);
    out.forEach((a, i) => {
      const lane = a.team === 0 ? TZ + 0.5 : a.team === 1 ? TZ - 0.5 : TZ;
      a.x = T_BACK - Math.floor(i / 2) * 0.5;
      a.z = lane;
      a.delay = Math.floor(i / 2) * 0.12;
      a.path = [[T_MOUTH, lane]];
      a.act = null;
    });
    // the referee brings the ball back out
    if (ref) {
      hold(ref, CX + 3.2, CZ - 2.4, RUN);
      ref.path = [[T_MOUTH, TZ]];
      ref.delay = 0;
      ref.x = T_BACK + 0.5;
      inHands(ref);
    }
    for (const S of sides) {
      const s = S.manager.team === 0 ? 1 : -1;
      [S.manager, ...S.coaches].forEach((a, i) => {
        const spots: [number, number][] = [[BENCH_X, TZ + s * m(6)], [FRONT + m(1.4), TZ + s * m(8.6)], [FRONT + m(1.2), TZ + s * m(4.8)], [FRONT + m(1.5), TZ + s * m(7.2)]];
        const [x, z] = spots[i % spots.length];
        a.tx = x;
        a.tz = z;
        a.vmax = WALK;
        a.face = 0;
      });
    }
    const [, ar1, ar2] = refs;
    if (ar1) { ar1.tx = P.x0 - 0.75; ar1.tz = -HL * 0.5; ar1.vmax = JOG; }
    if (ar2) { ar2.tx = P.x1 + 0.75; ar2.tz = HL * 0.5; ar2.vmax = JOG; }
    for (const T of [0, 1]) {
      for (const a of onPitch(T)) {
        const [x, z] = kickoffSpot(a, 0);
        a.tx = x;
        a.tz = z;
        a.vmax = RUN;
        a.face = facing(T);
        scripted.add(a);
      }
    }
    if (ref) {
      yield* until(() => there(ref, 1), 8);
      ball.state = 'rest';
      fly(CX, CZ, { speed: 6, apex: 1.2 });
    }
  }

  /** Everyone in `list` walks back into the tunnel, and is hidden once inside. */
  function* walkIn(list: Actor[], speed: number): Co {
    for (const a of list) {
      const lane = a.team === 0 ? TZ + 0.5 : a.team === 1 ? TZ - 0.5 : TZ;
      scripted.add(a);
      a.crab = false;
      goTo(a, T_BACK - 1, lane, speed, Math.PI);
      a.path = [[T_MOUTH + 0.8, lane + (a.z > lane ? 0.4 : -0.4)], [T_MOUTH - 0.4, lane]];
    }
    yield* until(() => list.every((a) => a.x < T_HIDE + 0.1), 22);
    for (const a of list) {
      a.x = T_BACK;
      a.vx = a.vz = 0;
    }
    release();
  }

  function* shootout(): Co {
    hadShootout = true;
    clockOn = false;
    live = false;
    intent = null;
    const ref = refs[0];
    if (ref) act(ref, 'whistle', 1);
    yield* wait(1);
    // at the Anfield Road end, where the view the tile opens with sees the goalmouth
    const gz = CZ - HL, ps: [number, number] = [CX, gz + PEN];
    const takers = [0, 1].map((T) => outfield(T).sort((p, q) => (q.sig ? 1 : 0) - (p.sig ? 1 : 0)).slice(0, 5));
    const keepers = [keeperOf(0), keeperOf(1)];
    // everyone else in the centre circle, the keepers by the box
    for (const T of [0, 1]) {
      outfield(T).forEach((a, i) => hold(a, CX + (T === 0 ? 1 : -1) * (1 + (i % 4) * 0.7), CZ - 0.5 - Math.floor(i / 4) * 0.7, JOG, -Math.PI / 2));
    }
    keepers.forEach((g, T) => hold(g, CX + (T === 0 ? 7 : -7), gz + BOX + 1.5, JOG, -Math.PI / 2));
    if (ref) hold(ref, CX + 3, gz + 8, JOG, -Math.PI / 2);
    yield* wait(3);
    pens[0] = pens[1] = 0;
    // the visitors kick first, as Milan did in Istanbul; Liverpool's legends never miss, and the keeper with the
    // wobbling legs saves the kick that settles it
    const order: [number, number][] = [];
    for (let n = 0; n < 5; n++) order.push([1, n], [0, n]);
    const visitors = [r() < 0.5 ? 'over' : 'saved', 'saved', 'scored', 'saved', 'saved'];
    const kicks = [0, 0];
    const waitAt = (i: number): void => {
      // the next taker waits at the edge of the box
      const next = order[i];
      if (next) hold(takers[next[0]][next[1] % takers[next[0]].length], CX + 2.4, gz + BOX + 2.2, JOG + 0.6, -Math.PI / 2);
    };
    waitAt(0);
    for (let i = 0; i < order.length; i++) {
      const [T, n] = order[i];
      const taker = takers[T][n % takers[T].length], gk = keepers[1 - T];
      // the keeper to his line, the taker to the spot, and the next to the edge of the box
      hold(gk, CX, gz + 0.5, JOG, Math.PI / 2);
      hold(taker, ps[0] + 0.3, ps[1] + 1.4, JOG + 0.4, -Math.PI / 2);
      waitAt(i + 1);
      yield* until(() => there(taker, 0.4) && there(gk, 0.4), 6);
      placeBall(ps[0], ps[1]);
      const wobbler = gk.sig?.wobble === true;
      if (wobbler) {
        act(gk, 'wobble', 1.9);
        if (n === 0) emit({ kind: 'moment', who: gk.name, what: 'wobble' });
      } else act(gk, 'crouch', 1.3);
      yield* wait(wobbler ? 1.8 : 1.0);
      emit({ kind: 'chance', side: T === 0 ? 'home' : 'away' });
      hold(taker, ps[0], ps[1] + 0.3, 3.2, -Math.PI / 2);
      yield* until(() => there(taker, 0.3), 1);
      const s = r() < 0.5 ? -1 : 1;
      const result = T === 0 ? 'scored' : visitors[n];
      const tx = CX + s * (result === 'saved' ? 1.4 : GOAL_W - 0.55), ty = result === 'over' ? BAR + 0.8 : 0.5;
      kick(taker, tx, gz, { y: ty, speed: 22 });
      yield* wait(0.1);
      // a save goes the right way, a goal the wrong one
      const aim = result === 'saved' ? tx : CX - s * 1.4;
      act(gk, 'dive', 1.5, diveSide(gk, aim), 'mid');
      goTo(gk, CX + Math.sign(aim - CX) * 0.3, gk.z, 5);
      yield* until(() => !flying(), 1.5);
      const scoredIt = result === 'scored';
      if (scoredIt) {
        pens[T]++;
        fly(tx, gz - 1.2, { y: 0.4, speed: 6 });
      } else if (result === 'saved') fly(tx + s * 2, gz - 2.5, { y: 0.3, speed: 7, apex: 0.6 });
      else fly(tx, gz - 3.5, { y: BALL_R, speed: 9, apex: 0.4 });
      emit({ kind: 'shootout', side: T === 0 ? 'home' : 'away', scored: scoredIt, taker: taker.name || `No. ${taker.number}`, pens: [pens[0], pens[1]] });
      if (scoredIt && T === 0) act(taker, 'celebrate', 1.2, 0, 'fists');
      kicks[T]++;
      // decided?
      const left = [5 - kicks[0], 5 - kicks[1]];
      const decided = pens[0] > pens[1] + left[1] || pens[1] > pens[0] + left[0];
      yield* wait(0.7);
      // the taker back to the circle
      hold(taker, CX + (T === 0 ? 1 : -1) * 2, CZ - 3, JOG);
      if (decided) break;
    }
    // the winning save: everyone runs to him
    const hero = keepers[0];
    act(hero, 'celebrate', 3.5, 0, 'arms-up');
    for (const a of outfield(0)) hold(a, hero.x + (r() - 0.5) * 1.6, hero.z + 0.6 + r() * 1.2, SPRINT);
    for (const a of outfield(1)) act(a, 'hips', 4);
    yield* wait(2.4);
    for (const a of outfield(0)) act(a, 'hug', 1.6);
    yield* wait(1.6);
    release();
  }

  function* fullTime(): Co {
    live = false;
    clockOn = false;
    intent = null;
    const ref = refs[0];
    if (!hadShootout && ref) act(ref, 'whistle', 1.0);
    yield* wait(1.0);
    // handshakes, pair by pair
    const home = onPitch(0), away = onPitch(1);
    away.forEach((a, i) => {
      const h = home[i];
      if (!h) return;
      const mx = (a.x + h.x) / 2, mz = (a.z + h.z) / 2;
      hold(a, mx - 0.3, mz, WALK);
      hold(h, mx + 0.3, mz, WALK);
    });
    yield* until(() => [...home, ...away].every((a) => there(a, 0.5)), 2.6);
    for (const a of [...home, ...away]) act(a, 'shake', 1.0, 1);
    yield* wait(1.0);
    // Liverpool towards the Kop, to applaud it; the visitors to their end
    home.forEach((a, i) => hold(a, CX - 12 + i * 2.4, HL - 12 + (i % 2) * 1.4, WALK + 0.4, Math.PI / 2));
    away.forEach((a, i) => hold(a, P.x0 + 4 + i * 1.3, -HL + 7 + (i % 2) * 1.2, WALK + 0.4, -Math.PI / 2));
    if (ref) hold(ref, T_MOUTH + 2, TZ, WALK);
    // the touchline: the manager applauds the Kop, and at the Legends match Klopp punches the air at it
    const boss = sides[0].manager;
    if (legends) {
      hold(boss, P.x0 - 0.5, TZ + m(14), WALK, Math.PI / 2);
    } else act(boss, 'clap', 6);
    yield* until(() => home.every((a) => there(a, 0.6)), 5);
    for (const a of home) act(a, 'clap', 4.6);
    for (const a of away) act(a, 'clap', 3.6);
    if (legends) {
      boss.face = Math.PI / 2;
      act(boss, 'pump', 2.4);
      emit({ kind: 'moment', who: boss.name, what: 'fist pumps' });
    }
    yield* wait(4.6);
    release();
  }

  function* leave(): Co {
    yield* walkIn(cast.filter((a) => a.shown), 3.2);
    for (const a of cast) a.shown = false;
    ball.state = 'off';
  }

  /** The match from the walk out to the walk off. */
  function* script(): Co {
    yield* walkOut();
    yield* lineUp();
    yield* playHalf(1, 1);
    phase = 'halftime';
    emit({ kind: 'halftime' });
    yield* halfTime();
    yield* playHalf(2, 0);
    if (legends && score[0] === score[1]) yield* shootout();
    phase = 'fulltime';
    emit({ kind: 'fulltime', score: [score[0], score[1]], ...(hadShootout ? { pens: [pens[0], pens[1]] as [number, number] } : {}) });
    yield* fullTime();
    phase = 'leaving';
    yield* leave();
    phase = 'off';
  }

  function* playHalf(h: 1 | 2, kicker: number): Co {
    half = h;
    clock = 0;
    clockOn = false;
    dir = h === 1 ? [-1, 1] : [1, -1];
    yield* kickOff(kicker, true);
    while (true) {
      if (seq) {
        if (seq.next().done) seq = null;
      } else openPlay();
      const pending = intent !== null && intent.goal;
      if (!seq && clock >= HALF && (!pending || clock >= HALF + 8)) break;
      yield;
    }
    clockOn = false;
    live = false;
    intent = null;
    for (const b of beats) if (b.half === h) b.done = true;
    owner = null;
  }

  // -------------------------------------------------------------------------
  // The plan
  // -------------------------------------------------------------------------

  function plan(): Beat[] {
    const rr = rng(seed);
    const out: Beat[] = [];
    // how many goals, and whose
    const level = wantLevel ?? (legends ? rr() < 0.4 : false);
    let n = rr() < 0.38 ? 2 : rr() < 0.65 ? 3 : 4;
    const who: number[] = [];
    if (level) {
      n = rr() < 0.55 ? 2 : 4;
      for (let i = 0; i < n; i++) who.push(i % 2);
    } else {
      for (let i = 0; i < n; i++) who.push(rr() < (legends ? 0.66 : 0.68) ? 0 : 1);
      const ours = (): number => who.filter((w) => w === 0).length, theirs = (): number => who.filter((w) => w === 1).length;
      // the Legends win; Liverpool lose at Anfield now and then, not often
      if (legends && ours() <= theirs()) who[who.indexOf(1)] = 0;
      else if (ours() < theirs() && rr() < 0.6) who[who.indexOf(1)] = 0;
    }
    // shuffled, then split between the halves, at most two to a half
    for (let i = who.length - 1; i > 0; i--) {
      const j = Math.floor(rr() * (i + 1));
      [who[i], who[j]] = [who[j], who[i]];
    }
    const inFirst = n === 4 ? 2 : n === 3 ? (rr() < 0.5 ? 1 : 2) : rr() < 0.6 ? 1 : rr() < 0.5 ? 2 : 0;
    const halves: number[][] = [who.slice(0, inFirst), who.slice(inFirst)];
    const usedMoments = new Set<string>();
    const scorers = new Set<Actor>();
    const playing = (T: number, h: number): Actor[] => {
      const S = sides[T];
      const swapped = new Set(S.swaps.map((s) => s[1]));
      const off = new Set(S.swaps.map((s) => s[0]));
      return S.squad.filter((a) => (h === 1 ? !swapped.has(a) : !off.has(a)));
    };
    const scorerFor = (T: number, h: number, goal: boolean): { a: Actor; how: How; celebrate: Celebration; moment?: string } => {
      const list = playing(T, h).filter((a) => a.role !== 'keeper');
      // a moment of a player's own, once a match each
      const own = list.filter((a) => a.sig?.finish && !usedMoments.has(a.name));
      const known = list.filter((a) => a.sig?.celebrate && !usedMoments.has(a.name));
      const pickOwn = T === 0 && goal && own.length > 0 && rr() < (legends ? 0.6 : 0.5);
      if (pickOwn) {
        const a = own[Math.floor(rr() * own.length)];
        usedMoments.add(a.name);
        scorers.add(a);
        const f = a.sig!.finish!;
        const how: How = f === 'header' ? 'corner' : f;
        return { a, how, celebrate: a.sig?.celebrate ?? GENERIC[Math.floor(rr() * GENERIC.length)], moment: f === 'edge' ? 'thunderbolt' : f };
      }
      if (T === 0 && legends && goal && known.length && rr() < 0.85) {
        const a = known[Math.floor(rr() * known.length)];
        usedMoments.add(a.name);
        scorers.add(a);
        return { a, how: rr() < 0.65 ? 'open' : 'cross', celebrate: a.sig!.celebrate!, moment: a.sig!.celebrate };
      }
      // otherwise a forward, now and then a midfielder, who has not scored yet if there is one
      const fresh = list.filter((a) => !scorers.has(a));
      const from = fresh.length ? fresh : list;
      const fw = from.filter((a) => lineOf(a) === 'FW'), mf = from.filter((a) => lineOf(a) === 'MF');
      const pool = rr() < 0.7 && fw.length ? fw : mf.length ? mf : from;
      const a = pool[Math.floor(rr() * pool.length)];
      if (goal) scorers.add(a);
      const how: How = rr() < 0.5 ? 'open' : rr() < 0.7 ? 'cross' : rr() < 0.5 ? 'edge' : 'corner';
      return { a, how, celebrate: a.sig?.celebrate ?? GENERIC[Math.floor(rr() * GENERIC.length)] };
    };
    const LEAD: Record<How, number> = { open: 4.5, cross: 5.5, edge: 4.5, longshot: 4.5, freekick: 10, corner: 9, solo: 5.5, ownhalf: 4, dink: 5, keeper: 11 };
    let greatUsed = false;
    for (const h of [1, 2] as const) {
      const items: { goal: boolean; side: number }[] = halves[h - 1].map((side) => ({ goal: true, side }));
      const goalsHere = items.length;
      const chances = goalsHere >= 2 ? 1 : goalsHere === 1 ? 2 : 3;
      for (let i = 0; i < chances; i++) items.push({ goal: false, side: rr() < 0.55 ? 0 : 1 });
      // shuffled, but no goal in the first moments of a half
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(rr() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      const made: Beat[] = items.map((it) => {
        const s = scorerFor(it.side, h, it.goal);
        let how = s.how;
        let miss: Miss | undefined;
        if (!it.goal) {
          const gkSaves = keeperOf(1 - it.side)?.sig?.save === true || sides[1 - it.side].squad.find((a) => a.role === 'keeper')?.sig?.save === true;
          if (gkSaves && it.side === 1 && !greatUsed && rr() < 0.75) {
            miss = 'great';
            greatUsed = true;
          } else miss = (['save', 'save', 'wide', 'over', 'great'] as Miss[])[Math.floor(rr() * 5)];
          if (how === 'ownhalf' || how === 'solo' || how === 'dink') how = 'open';
        }
        return { half: h, t: 0, lead: LEAD[how], side: it.side, goal: it.goal, how, miss, shooter: s.a, celebrate: s.celebrate, moment: it.goal ? s.moment : undefined, started: false, done: false };
      });
      // a late header from the goalkeeper, now and then, when Liverpool need a goal at the end
      const last = made.filter((b) => b.goal && b.side === 0).pop();
      if (!legends && h === 2 && last && rr() < 0.18) {
        const gk = sides[0].squad.find((a) => a.role === 'keeper');
        if (gk && gk.sig?.save) {
          // the score just before it: Liverpool level or behind
          const earlier = made.slice(0, made.indexOf(last)).filter((b) => b.goal);
          const ours = halves[0].filter((s) => s === 0).length + earlier.filter((b) => b.side === 0).length;
          const theirs = halves[0].filter((s) => s === 1).length + earlier.filter((b) => b.side === 1).length;
          if (ours <= theirs && made.indexOf(last) === made.length - 1) {
            last.how = 'keeper';
            last.lead = LEAD.keeper;
            last.shooter = gk;
            last.celebrate = 'arms-out';
            last.moment = 'keeper header';
          }
        }
      }
      // times: each beat needs its lead before the shot and time after it
      const after = (b: Beat): number => (b.goal ? 10 : b.miss === 'great' ? 9 : b.miss === 'save' ? 4 : 5.5);
      let need = made.reduce((s, b) => s + b.lead + after(b), 0);
      while (need > HALF - 3 && made.some((b) => !b.goal)) {
        const i = made.findIndex((b) => !b.goal);
        need -= made[i].lead + after(made[i]);
        made.splice(i, 1);
      }
      const slack = Math.max(0, HALF - 3 - need);
      const parts = made.map(() => rr() + 0.2), total = parts.reduce((s, x) => s + x, 0) || 1;
      let cursor = 3;
      made.forEach((b, i) => {
        cursor += (slack * parts[i]) / total;
        b.t = cursor + b.lead;
        cursor = b.t + after(b);
        out.push(b);
      });
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // Drawing
  // -------------------------------------------------------------------------

  function draw(): void {
    shadows.n = 0;
    const arr = crew.arr;
    for (const a of cast) {
      if (a.first < 0) continue;
      const seen = a.shown && a.x > T_HIDE;
      if (!seen) {
        for (let i = 0; i < a.parts.length; i++) crew.hide(a.first + i);
        continue;
      }
      pose(a);
      bonesOf(a.x, GROUND, a.z, a.yaw, a.sc, a.pose);
      for (let i = 0; i < a.parts.length; i++) writeBox(arr, a.first + i, a.parts[i], a.sc);
      // where its hands would hold a ball: in front of the chest, and over the head
      const c = CHEST * 9, ct = CHEST * 3, h = HEAD * 9, ht = HEAD * 3;
      const fx = 0.2 * a.sc, fy = 0.24 * a.sc, hy = 0.34 * a.sc, hx = -0.03 * a.sc;
      a.chest ??= [0, 0, 0];
      a.chest[0] = BT[ct] + BR[c] * fx + BR[c + 3] * fy;
      a.chest[1] = BT[ct + 1] + BR[c + 1] * fx + BR[c + 4] * fy;
      a.chest[2] = BT[ct + 2] + BR[c + 2] * fx + BR[c + 5] * fy;
      a.overhead ??= [0, 0, 0];
      a.overhead[0] = BT[ht] + BR[h] * hx + BR[h + 3] * hy;
      a.overhead[1] = BT[ht + 1] + BR[h + 1] * hx + BR[h + 4] * hy;
      a.overhead[2] = BT[ht + 2] + BR[h + 2] * hx + BR[h + 5] * hy;
      const lift = Math.max(0, a.pose.y), lying = Math.abs(a.pose.tiltS) + Math.abs(a.pose.tiltF);
      const s = (0.58 + 0.35 * Math.min(1, lying)) * a.sc * (1 - Math.min(0.45, lift));
      shadows.put(a.x, a.z, s, s);
    }
    crew.flush(colours);
    colours = false;
    // the ball
    const on = ball.state !== 'off' && phase !== 'off';
    ballMesh.visible = on && (ball.state !== 'hands' || (ball.holder !== null && ball.holder.x > T_HIDE));
    if (ballMesh.visible) {
      v3.set(ball.x, GROUND + ball.y, ball.z);
      m4.compose(v3, ball.spin, one);
      ballMesh.setMatrixAt(0, m4);
      ballMesh.instanceMatrix.needsUpdate = true;
      const s = 0.34 * (1 - clamp((ball.y - BALL_R) / 5, 0, 0.6));
      shadows.put(ball.x, ball.z, s, s);
    }
    shadows.flush();
  }

  function hideAll(): void {
    crew.reset();
    crew.flush(false);
    shadows.n = 0;
    shadows.flush();
    ballMesh.visible = false;
  }

  function step(h: number): void {
    DT = h;
    now += h;
    if (clockOn) clock += h;
    if (main && main.next().done) main = null;
    bg = bg.filter((c) => !c.next().done);
    if (phase === 'first' || phase === 'second') shape();
    officials();
    touchline();
    for (const a of cast) move(a);
    if (live) separate();
    updateBall();
  }

  // -------------------------------------------------------------------------
  // The match, as the director sees it
  // -------------------------------------------------------------------------

  let homeTeam: Team | null = null, awayTeam: Team | null = null;

  // the first match's count of boxes and triangles, for the console: the figures on the pitch at once
  let logged = false;
  const allocateForCount = (): void => {
    const first = cast.filter((a) => !sides.some((S) => S.swaps.some(([, on]) => on === a)));
    const boxes = first.reduce((s, a) => s + a.parts.length, 0);
    console.info(`Anfield: match, ${first.length} figures in ${boxes} boxes, ${boxes * 12 + 20 + 2 * (first.length + 1)} triangles, ${HALF} s a half.`);
  };

  const matchApi: Match = {
    setup(home, away, o = {}) {
      homeTeam = home;
      awayTeam = away;
      legends = forced?.legends ?? o.legends ?? false;
      seed = (forced?.seed ?? (o.seed ?? 1) * 7919 + hash(away.code) + salt) >>> 0;
      r = rng(seed ^ 0x5bd1e995);
      main = null;
      seq = null;
      bg = [];
      phase = 'off';
      clockOn = false;
      live = false;
      intent = null;
      beats = [];
      owner = null;
      score[0] = score[1] = 0;
      pens[0] = pens[1] = 0;
      hadShootout = false;
      scripted.clear();
      nextId = 0;
      const rr = rng(seed);
      // the legends play in Liverpool's home kit, with their own eleven: the director's, or, when the console asked
      // for them, the first goalkeeper, four defenders, three midfielders and three forwards of the list
      const pick = (pos: Player['position'], n: number): Player[] => LEGENDS.filter((p) => p.position === pos).slice(0, n);
      const legendsXI = [...pick('GK', 1), ...pick('DF', 4), ...pick('MF', 3), ...pick('FW', 3)];
      const homeSide = legends ? { ...home, players: o.legends && home.players.length >= 11 ? home.players : legendsXI } : home;
      sides = [makeSide(0, homeSide, rr), makeSide(1, away, rr)];
      // the officials
      const rk = refereeKit(home, away);
      const refLook = (): Look => ({ ...anyLook(rr), hairStyle: rr() < 0.4 ? 'bald' : 'short', beard: false, goatee: false });
      const mk = (role: 'ref' | 'ar', name: string, flag: boolean): Actor => {
        const look = refLook();
        return actor(role, 2, name, 0, look, { look, shirt: rk.shirt, sleeves: rk.shirt, fore: look.skin, shorts: rk.shorts, legs: look.skin, socks: rk.socks, boots: '#18181b', flag });
      };
      refs = [mk('ref', 'referee', false), mk('ar', 'assistant', true), mk('ar', 'assistant', true)];
      cast = [...sides[0].squad, ...sides[1].squad, ...refs, sides[0].manager, ...sides[0].coaches, sides[1].manager, ...sides[1].coaches];
      for (const a of cast) {
        a.shown = false;
        a.x = T_BACK;
        a.z = TZ;
      }
      ball.state = 'off';
      wantLevel = forced?.level;
      forced = null;
      hideAll();
    },
    start(o) {
      if (!homeTeam || !awayTeam || !sides.length) return;
      HALF = Math.max(8, o.half);
      BREAK = Math.max(0, o.halftime);
      score[0] = score[1] = 0;
      pens[0] = pens[1] = 0;
      hadShootout = false;
      half = 1;
      clock = 0;
      dir = [-1, 1];
      seq = null;
      bg = [];
      intent = null;
      live = false;
      scripted.clear();
      for (const S of sides) {
        for (const a of S.squad) a.on = !S.swaps.some(([, on]) => on === a);
      }
      for (const a of cast) {
        a.shown = false;
        a.act = null;
        a.crab = false;
        a.path = [];
        a.delay = 0;
        a.x = T_BACK;
        a.z = TZ;
        a.vx = a.vz = 0;
      }
      beats = plan();
      phase = 'walkout';
      main = script();
      if (import.meta.env.DEV && !logged) {
        logged = true;
        allocateForCount();
      }
    },
    update(dt) {
      if (phase === 'off' && !main) return;
      const t0 = performance.now();
      let left = Math.min(Math.max(dt, 0), 0.25);
      while (left > 1e-6) {
        const h = Math.min(left, 1 / 30);
        step(h);
        left -= h;
      }
      if (phase === 'off' && !main) hideAll();
      else draw();
      cost = cost * 0.95 + (performance.now() - t0) * 0.05;
    },
    clear() {
      main = null;
      seq = null;
      bg = [];
      phase = 'off';
      clockOn = false;
      live = false;
      for (const a of cast) a.shown = false;
      ball.state = 'off';
      hideAll();
    },
    get phase() {
      return phase;
    },
    get minute() {
      if (phase === 'first') return Math.min(45, (clock / HALF) * 45);
      if (phase === 'second') return Math.min(90, 45 + (clock / HALF) * 45);
      if (phase === 'halftime') return 45;
      if (phase === 'fulltime' || phase === 'leaving') return 90;
      return 0;
    },
    get score() {
      return [score[0], score[1]] as [number, number];
    },
    on(fn) {
      listeners.push(fn);
    },
  };

  if (import.meta.env.DEV) {
    (window as unknown as { anfieldMatch: unknown }).anfieldMatch = {
      state: () => ({
        phase, half, minute: Math.round(matchApi.minute), clock: Math.round(clock * 10) / 10, score: [score[0], score[1]], legends,
        ball: { state: ball.state, x: Math.round(ball.x * 10) / 10, z: Math.round(ball.z * 10) / 10, y: Math.round(ball.y * 100) / 100 },
        owner: owner ? `${owner.name || owner.number} (${owner.team})` : null, live, sequence: seq !== null,
        intent: intent ? `${intent.how} ${intent.goal ? 'goal' : intent.miss} by ${intent.shooter.name || intent.shooter.number}` : null,
        boxes: crew.used, ms: Math.round(cost * 1000) / 1000,
      }),
      beats: () => beats.map((b) => ({ half: b.half, t: Math.round(b.t * 10) / 10, side: b.side, how: b.how, goal: b.goal, miss: b.miss, shooter: b.shooter.name || b.shooter.number, celebrate: b.celebrate, done: b.done })),
      events: () => told.slice(),
      /** Where everyone is: for checking places and poses without a picture. */
      where: () => cast.filter((a) => a.shown).map((a) => ({ who: a.name || a.number, team: a.team, x: Math.round(a.x * 10) / 10, z: Math.round(a.z * 10) / 10, act: a.act?.kind ?? null })),
      /** Plays a moment now: a goal by Liverpool (side 0) or the visitors (1), or a chance ('save', 'great', 'wide'). */
      now: (how: string, side = 0, who?: string) => {
        if (phase !== 'first' && phase !== 'second') return `the match is ${phase}`;
        const chance = how === 'save' || how === 'great' || how === 'wide';
        const h = (chance ? 'open' : how) as How;
        const list = onPitch(side).filter((a) => a.role !== 'keeper');
        const wantFinish: Record<string, string> = { freekick: 'freekick', edge: 'edge', corner: 'header', longshot: 'longshot', ownhalf: 'ownhalf', dink: 'dink', solo: 'solo' };
        const named = who ? list.find((a) => a.name === who) : undefined;
        const sh = h === 'keeper' ? keeperOf(side) : named ?? list.find((a) => a.sig?.finish === wantFinish[h]) ?? list.find((a) => lineOf(a) === 'FW') ?? list[0];
        const b: Beat = { half, t: clock + 0.5, lead: 0.5, side, goal: !chance, how: h, miss: chance ? (how as Miss) : undefined, shooter: sh, celebrate: sh.sig?.celebrate ?? 'arms-out', moment: h === 'edge' ? 'thunderbolt' : undefined, started: false, done: false };
        for (const x of beats) if (!x.done && x.half === half) x.done = true;
        intent = null;
        beats.push(b);
        return `${h} by ${sh.name || sh.number}`;
      },
      next: (o: { legends?: boolean; level?: boolean; seed?: number }) => {
        forced = o;
        return 'the next setup will have it';
      },
    };
  }

  return matchApi;
}
