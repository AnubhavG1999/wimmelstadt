// Walton Breck Road's side of the ground: the Kop's forecourt with its
// railings, the Paisley Gateway, the row of flagpoles, the Shankly statue and
// the museum's door; The Albert; the club store with its canopy over Paisley
// Square, the Paisley statue and the Champions Wall; and the square's lamps,
// bins and street sign.
//
// Everything is drawn at the ground's own scale, given in metres and turned
// into units by `m`, and takes its place from plan.ts, or from the Kop's back
// as stands.ts builds it (FRAMES). How it looks is from the reference
// photographs in references/anfield/stadium/: 22, 23 and 42 for the forecourt,
// 27 for the gateway, 28 for the Shankly statue, 29 for the Paisley statue
// and the store's canopy, 36 for the store, 37 for the Champions Wall, 38 and
// 42 for The Albert, and 21 and 05 for Paisley Square. Where they differ from
// what the research or the task said from memory, the photographs win.

import * as THREE from 'three';
import { interior, type GeoBuilder, type QuadOpts, type V3 } from '../../engine/geo';
import { area, oval, rect } from '../../engine/ground';
import { roundel } from '../../engine/parts';
import { face3 } from '../../engine/shapes';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';
import { AREAS, LOTS, STREETS, THINGS, m } from './plan';
import { BRICK, BRICK_DARK, FRAMES, RED_FRAME, VOID } from './standkit';

// ---------------------------------------------------------------------------
// Colours. The brick, the red cladding and the dark of a hole are the stands'
// own, so that the tile reads as one place.
// ---------------------------------------------------------------------------

/** Black iron, drawn a good deal lighter than it is, since thin bars come out dark. */
const IRON = 0x50555d;
const COPING = 0xcfc8b8, BRONZE = 0x5e3f27, BRONZE_LIT = 0x7a5532, GRANITE = 0x8e8d89, BLACK_STONE = 0x232427;
const SILVER = 0xdfe3e7, WHITE = 0xf3f2ee, ROSE = 0xc62a2f, GILT = 0xd2ad4e;
const PAINT = 0xe3dccb, CREAM = 0xece3c9, MAROON = 0x6c1b1e, MAROON_DARK = 0x4e1316, SLATE = 0x4b4d54, UNDER = 0x3a3b40, POT = 0xb4633e;
/** A pane of glass with a lit room behind it. */
const PANE = 0x2e3a44;
const TIMBER = 0xb97a4b, TIMBER_DARK = 0x86512f, COLUMN = 0x8f959c, MULLION = 0x3f444a, PORTAL = 0x45494f;
const FASCIA_GREY = 0xc6cacd, ROOF_GREY = 0x7f8388, PANEL_GREY = 0xa3a7ab, ROOFLIGHT = 0xb7c2c9;
const PAVE_RED = 0x985a45, TARMAC = 0x5a5c61, SETTS = 0xa4968b, SQUARE = 0xc49d88, MAST = 0x5f646b, BIN = 0x26282c;

// ---------------------------------------------------------------------------
// Where everything is
// ---------------------------------------------------------------------------

const lotOf = (id: string) => LOTS.find((l) => l.id === id)!;
const thingOf = (id: string) => THINGS.find((t) => t.id === id)!;
const areaOf = (id: string) => AREAS.find((a) => a.id === id)!;

const STORE = lotOf('store'), ALBERT = lotOf('albert');
const SHANKLY = thingOf('shankly-statue'), GATEWAY = thingOf('paisley-gateway'), PAISLEY = thingOf('paisley-statue'), CHAMPIONS = thingOf('champions-wall');
const FORECOURT = areaOf('forecourt'), SQUARE_AREA = areaOf('paisley-square');

/** The Kop's back on Walton Breck Road, as stands.ts builds it in the Kop's frame: the face of its brick back wall, where that wall ends at the east, and the brick tower that carries the crest. */
const KOP = FRAMES.kop;
const KOP_BACK = KOP.z + m(51.5);
const KOP_EAST = KOP.x + m(KOP.length / 2 - 1);
const TOWER = { x0: KOP.x + m(KOP.mid - 13), x1: KOP.x + m(KOP.mid - 3), z: KOP.z + m(53) };

/** The Main Stand's brick end on Paisley Square: the face of its corner block, as stands.ts builds it. */
const MAIN = FRAMES.main;
const MAIN_END = MAIN.z + m(MAIN.length / 2 - 1);

/** The railings stand along the back of Walton Breck Road's pavement, from The Albert's corner to the south corner. */
const RAIL_Z = STREETS.walton - STREETS.width / 2 - STREETS.sidewalk - 0.3;
const RAIL_WEST = ALBERT.x1 + 0.5, RAIL_EAST = FORECOURT.x1 - 4;

/** The Paisley Gateway: half the opening between its piers, the piers' width and height (photo 27, against the railings beside it). */
const GATE = { half: m(1.5), pier: m(0.65), pierH: m(2.75) };

/**
 * The store's canopy over the square: deep at its west end, where it shelters
 * the Paisley statue, and shallow along the rest, so that the Champions Wall
 * under it can be seen from the square's side at the view's own tilt (under a
 * deep canopy only a view along the ground would find it), and so that the
 * hero on show in the square stays in sight. In life it is as deep all along.
 */
const CANOPY = { deep: PAISLEY.z - 2.5, shallow: CHAMPIONS.z - 2.0, step: PAISLEY.x + 5 };

/**
 * Which way The Albert's painted gable, with the tile's screen in it, faces.
 * In life (photos 38, 42) the pub's front, with its fascia and door, faces
 * Walton Breck Road, and the gable with the screen faces along the road to the
 * Kop's forecourt: on the board, 'forecourt', to the east. The task asked for
 * the screen on the road side, and marks.ts hangs it there, so the pub is
 * turned a quarter here: 'road' puts the gable on Walton Breck Road and the
 * front on the forecourt. Either way ALBERT_SCREEN says where the screen goes.
 */
const ALBERT_GABLE: 'road' | 'forecourt' = 'forecourt';

/** The screen as marks.ts hangs it: m(3.4) tall at sixteen by nine, centred m(6.4) up. */
const SCREEN = { h: m(3.4), w: (m(3.4) * 16) / 9, y: m(6.4) };

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

type Pt = [number, number, number];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * A block that tapers from one rectangle to another above it, each given as
 * its middle (x, y, z) and half its width and depth: four sloping sides and a
 * top. A torso, a jacket, a scarf.
 */
function taper(b: GeoBuilder, lo: [number, number, number, number, number], hi: [number, number, number, number, number], color: number): void {
  const ring = ([x, y, z, w, d]: [number, number, number, number, number]): V3[] => [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]];
  const a = ring(lo), c = ring(hi);
  const mid: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    let n = unit(cross(sub(a[j], a[i]), sub(c[i], a[i])));
    const f: V3 = [(a[i][0] + a[j][0]) / 2 - mid[0], 0, (a[i][2] + a[j][2]) / 2 - mid[2]];
    if (n[0] * f[0] + n[2] * f[2] < 0) n = [-n[0], -n[1], -n[2]];
    b.quad(a[i], a[j], c[j], c[i], n, color);
  }
  b.quad(c[0], c[1], c[2], c[3], [0, 1, 0], color);
}

/** A round column between two points, which need not be one above the other: a raked column. */
function column(b: GeoBuilder, a: V3, c: V3, r: number, color: number, sides = 6): void {
  const d = unit(sub(c, a));
  let u = cross(d, [0, 1, 0]);
  if (Math.hypot(u[0], u[1], u[2]) < 1e-4) u = [1, 0, 0];
  u = unit(u);
  const v = unit(cross(u, d));
  const off = (t: number): V3 => [Math.cos(t) * u[0] + Math.sin(t) * v[0], Math.cos(t) * u[1] + Math.sin(t) * v[1], Math.cos(t) * u[2] + Math.sin(t) * v[2]];
  for (let i = 0; i < sides; i++) {
    const t0 = (i / sides) * Math.PI * 2, t1 = ((i + 1) / sides) * Math.PI * 2, o0 = off(t0), o1 = off(t1);
    const p = (base: V3, o: V3): V3 => [base[0] + o[0] * r, base[1] + o[1] * r, base[2] + o[2] * r];
    b.quad(p(a, o0), p(a, o1), p(c, o1), p(c, o0), off((t0 + t1) / 2), color);
  }
}

/** A band of `2 hh` high and `2 hd` deep that follows a line of [x, y] points across the board at `z`: an arch, a rail that curves. */
function band(b: GeoBuilder, pts: [number, number][], z: number, hh: number, hd: number, color: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    for (const s of [1, -1]) b.quad([x0, y0 - hh, z + s * hd], [x1, y1 - hh, z + s * hd], [x1, y1 + hh, z + s * hd], [x0, y0 + hh, z + s * hd], [0, 0, s], color);
    b.quad([x0, y0 + hh, z + hd], [x1, y1 + hh, z + hd], [x1, y1 + hh, z - hd], [x0, y0 + hh, z - hd], [-dy / l, dx / l, 0], color);
    b.quad([x0, y0 - hh, z - hd], [x1, y1 - hh, z - hd], [x1, y1 - hh, z + hd], [x0, y0 - hh, z + hd], [dy / l, -dx / l, 0], color);
  }
}

/** A heater shield standing upright and facing south or north: a placeholder where the club's crest goes. `w` and `h` are its width and height. */
function shield(b: GeoBuilder, x: number, y: number, z: number, w: number, h: number, nz: number, color: number): void {
  const n: V3 = [0, 0, nz];
  const tl: V3 = [x - w / 2, y + h / 2, z], tr: V3 = [x + w / 2, y + h / 2, z], ml: V3 = [x - w / 2, y - h * 0.05, z], mr: V3 = [x + w / 2, y - h * 0.05, z];
  const ll: V3 = [x - w * 0.3, y - h * 0.34, z], lr: V3 = [x + w * 0.3, y - h * 0.34, z], pt: V3 = [x, y - h / 2, z];
  for (const [p, q, r] of [[tl, tr, mr], [tl, mr, ml], [ml, mr, lr], [ml, lr, ll], [ll, lr, pt]] as V3[][]) face3(b, p, q, r, n, color);
}

/**
 * A picture fixed straight onto a surface: drawn on a canvas of its own with
 * nothing round it, so that the stone or the brick shows through, and hung
 * `height` tall, centred on `at`, facing the way `yaw` turns it (0 faces
 * south), and leaning back by `tilt` where the surface leans. The engine's
 * signs are opaque boards, which would show as a panel; marks.ts hangs the
 * crests the same way.
 */
function plate(k: Build, px: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, at: V3, yaw: number, height: number, tilt = 0): void {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = px[0];
  canvas.height = px[1];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  draw(ctx, px[0], px[1]);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((height * px[0]) / px[1], height), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3, toneMapped: false }));
  mesh.position.set(at[0], at[1], at[2]);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.set(-tilt, yaw, 0);
  k.group.add(mesh);
}

// ---------------------------------------------------------------------------
// Lettering and pictures
// ---------------------------------------------------------------------------

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
const GOLD_INK = '#d8b04c';

/** Text set to fit a width, centred on (x, y). */
function letter(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, font: string, fill: string, weight = 'bold'): void {
  let px = Math.round(size);
  ctx.font = `${weight} ${px}px ${font}`;
  while (ctx.measureText(text).width > maxW && px > 4) ctx.font = `${weight} ${--px}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** THE ALBERT in gold on its dark red fascia (photo 38). */
function albertFascia(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#6c1b1e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4e1316';
  ctx.fillRect(0, 0, w, h * 0.08);
  ctx.fillRect(0, h * 0.92, w, h * 0.08);
  letter(ctx, 'THE ALBERT', w / 2 + 1, h * 0.55 + 1, w * 0.6, h * 0.72, SERIF, '#2a0a0b');
  letter(ctx, 'THE ALBERT', w / 2, h * 0.55, w * 0.6, h * 0.72, SERIF, GOLD_INK);
}

/** Museum, in white on the red cladding over the museum's door (photo 23). */
function museumSign(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, w, h);
  letter(ctx, 'Museum', w / 2, h * 0.54, w * 0.8, h * 0.64, SANS, '#ffffff', '600');
}

/** A word of the gateway's arch, gilt on black iron (photo 27). */
const archWord = (text: string) => (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
  ctx.fillStyle = '#17181b';
  ctx.fillRect(0, 0, w, h);
  letter(ctx, text, w / 2, h * 0.56, w * 0.94, h * 0.84, SERIF, GOLD_INK);
};

/** The arms of Hetton-le-Hole, Bob Paisley's birthplace, as the west gate carries them (photo 27): a blue shield with a white bend, a lion and a locomotive, on the gate's black. */
function hetton(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#17181b';
  ctx.fillRect(0, 0, w, h);
  const outline = (): void => {
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.08);
    ctx.lineTo(w * 0.88, h * 0.08);
    ctx.lineTo(w * 0.88, h * 0.5);
    ctx.quadraticCurveTo(w * 0.86, h * 0.82, w * 0.5, h * 0.95);
    ctx.quadraticCurveTo(w * 0.14, h * 0.82, w * 0.12, h * 0.5);
    ctx.closePath();
  };
  ctx.fillStyle = '#f3f1ea';
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(1.1, 1.08);
  ctx.translate(-w / 2, -h / 2);
  outline();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2d5aa6';
  outline();
  ctx.fill();
  ctx.save();
  outline();
  ctx.clip();
  ctx.strokeStyle = '#f3f1ea';
  ctx.lineWidth = w * 0.17;
  ctx.beginPath();
  ctx.moveTo(w * 0.05, h * 0.02);
  ctx.lineTo(w * 0.98, h * 0.86);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f3f1ea';
  ctx.beginPath();
  ctx.ellipse(w * 0.66, h * 0.27, w * 0.11, h * 0.08, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.24, h * 0.6, w * 0.2, h * 0.08);
  ctx.beginPath();
  ctx.arc(w * 0.28, h * 0.71, w * 0.045, 0, Math.PI * 2);
  ctx.arc(w * 0.4, h * 0.71, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

/** The big black-and-white picture of the Kop's seats on the tower behind Shankly, which visitors have their photographs taken in front of (photos 23 and 28). */
function kopPicture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.3);
  sky.addColorStop(0, '#c9cdd2');
  sky.addColorStop(1, '#eef0f2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // the far stand: its roof and its rows of seats
  ctx.fillStyle = '#5d6166';
  ctx.fillRect(w * 0.12, h * 0.17, w * 0.76, h * 0.05);
  ctx.fillStyle = '#9ea2a7';
  ctx.fillRect(w * 0.06, h * 0.22, w * 0.88, h * 0.2);
  ctx.strokeStyle = '#7c8086';
  ctx.lineWidth = 1;
  for (let y = h * 0.24; y < h * 0.42; y += h * 0.025) {
    ctx.beginPath();
    ctx.moveTo(w * 0.06, y);
    ctx.lineTo(w * 0.94, y);
    ctx.stroke();
  }
  // the pitch, mown in stripes, and the near seats running down to the steps
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#8b9095' : '#a4a9ae';
    ctx.fillRect(0, h * (0.42 + i * 0.045), w, h * 0.045);
  }
  ctx.fillStyle = '#4b4f55';
  ctx.fillRect(0, h * 0.69, w, h * 0.31);
  ctx.strokeStyle = '#2f3237';
  for (let y = h * 0.72; y < h; y += h * 0.05) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#7d8187';
  ctx.beginPath();
  ctx.moveTo(w * 0.47, h * 0.69);
  ctx.lineTo(w * 0.53, h * 0.69);
  ctx.lineTo(w * 0.6, h);
  ctx.lineTo(w * 0.4, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
}

/** The red board on the railings east of the gateway that points visitors to the stadium tours (photo 22). */
function toursSign(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#d0142c';
  ctx.fillRect(0, 0, w, h);
  letter(ctx, 'STADIUM TOURS', w / 2, h * 0.24, w * 0.86, h * 0.26, SANS, '#ffffff');
  letter(ctx, 'RECEPTION', w / 2, h * 0.52, w * 0.7, h * 0.26, SANS, '#ffffff');
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = h * 0.07;
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.8);
  ctx.lineTo(w * 0.42, h * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.8);
  ctx.lineTo(w * 0.44, h * 0.71);
  ctx.lineTo(w * 0.44, h * 0.89);
  ctx.closePath();
  ctx.fill();
}

/** The square's street sign, as photo 21 shows it on the Main Stand's brick: black capitals on a white plate. */
function squareSign(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#f7f7f4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  letter(ctx, 'PAISLEY SQUARE', w / 2, h * 0.55, w * 0.88, h * 0.6, SANS, '#161616');
}

/** The words on the Shankly statue's plinth, in gold (photo 28). */
function plinthWords(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  letter(ctx, 'BILL SHANKLY', w / 2, h * 0.3, w * 0.9, h * 0.38, SERIF, GOLD_INK);
  letter(ctx, 'He made the people happy', w / 2, h * 0.76, w * 0.98, h * 0.27, SERIF, GOLD_INK);
}

// --- the Champions Wall ------------------------------------------------------

type Trophy = (c: CanvasRenderingContext2D, x: number, y: number, h: number) => void;

/** A shape of straight lines through the points, given as fractions of the trophy's height across and down from (x, y), mirrored about x. */
function vase(c: CanvasRenderingContext2D, x: number, y: number, h: number, half: [number, number][]): void {
  c.beginPath();
  half.forEach(([dx, dy], i) => (i ? c.lineTo(x + dx * h, y + dy * h) : c.moveTo(x + dx * h, y + dy * h)));
  for (let i = half.length - 1; i >= 0; i--) c.lineTo(x - half[i][0] * h, y + half[i][1] * h);
  c.closePath();
  c.fill();
}

const handles = (c: CanvasRenderingContext2D, x: number, y: number, h: number, out: number, top: number, low: number, inner: number, width: number): void => {
  c.lineWidth = width * h;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + s * inner * h, y + top * h);
    c.bezierCurveTo(x + s * out * h, y + top * h, x + s * out * h, y + low * h, x + s * inner * h, y + low * h);
    c.stroke();
  }
};

/** The Premier League trophy, with its crown. */
const premierLeague: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0, 0.0], [0.07, 0.08], [0.15, 0.02], [0.13, 0.13], [0.2, 0.15], [0.19, 0.4], [0.07, 0.58], [0.05, 0.72], [0.17, 0.8], [0.2, 1.0]]);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + s * 0.24 * h, y + 0.3 * h, 0.06 * h, 0.09 * h, 0, 0, Math.PI * 2);
    c.fill();
  }
};
/** The old Football League trophy: an urn with a lid and handles. */
const oldLeague: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0, 0], [0.04, 0.03], [0.04, 0.09], [0.12, 0.13], [0.1, 0.2], [0.18, 0.32], [0.17, 0.5], [0.08, 0.64], [0.06, 0.78], [0.16, 0.9], [0.17, 1.0]]);
  handles(c, x, y, h, 0.29, 0.22, 0.42, 0.14, 0.04);
};
/** The European Cup and its big ears. */
const europeanCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0.25, 0.02], [0.24, 0.22], [0.15, 0.5], [0.06, 0.6], [0.05, 0.8], [0.18, 0.86], [0.2, 1.0]]);
  handles(c, x, y, h, 0.62, 0.05, 0.55, 0.2, 0.07);
};
/** The FA Cup: a lid and finial, small handles, a stem and a foot. */
const faCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0, 0], [0.05, 0.05], [0.04, 0.12], [0.16, 0.17], [0.2, 0.22], [0.18, 0.48], [0.07, 0.6], [0.05, 0.75], [0.15, 0.84], [0.17, 1.0]]);
  handles(c, x, y, h, 0.3, 0.27, 0.43, 0.17, 0.045);
};
/** The UEFA Cup: a tall slender vase. */
const uefaCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0.16, 0], [0.15, 0.08], [0.09, 0.45], [0.07, 0.75], [0.12, 0.86], [0.13, 1.0]]);
};
/** The League Cup: a wide bowl with handles on a short stem. */
const leagueCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0.3, 0.3], [0.27, 0.42], [0.18, 0.55], [0.06, 0.62], [0.05, 0.78], [0.17, 0.86], [0.19, 1.0]]);
  handles(c, x, y, h, 0.45, 0.33, 0.5, 0.24, 0.045);
};
/** The UEFA Super Cup: a tall cup like an egg on a stem. */
const superCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0.06, 0.02], [0.14, 0.1], [0.16, 0.3], [0.1, 0.52], [0.05, 0.62], [0.05, 0.82], [0.14, 0.9], [0.15, 1.0]]);
};
/** The FIFA Club World Cup: a slim twisted spire. */
const clubWorldCup: Trophy = (c, x, y, h) => {
  vase(c, x, y, h, [[0, 0], [0.07, 0.05], [0.09, 0.2], [0.05, 0.42], [0.07, 0.62], [0.05, 0.84], [0.11, 0.9], [0.11, 1.0]]);
};

/**
 * The Champions Wall (photo 37): the club's trophies in white silhouette,
 * each over its total, with The Champions Wall lettered among them, and a long
 * mosaic of photographs below in a silver frame, all on the brick. Photo 37
 * was taken in August 2022 (19, 6, 8, 3, 9, 4, 1); the totals here are those of
 * November 2026, with the League Cup of 2024 and the league title of 2024-25
 * (anfield-the-league.md).
 */
function championsWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // the mosaic: small squares of the club's red, white, faces and silver
  const mx0 = w * 0.075, mx1 = w * 0.935, my0 = h * 0.66, my1 = h * 0.965, cell = 6;
  let seed = 1892;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const faces: [number, number, number][] = [];
  for (let i = 0; i < 14; i++) faces.push([mx0 + rnd() * (mx1 - mx0), my0 + rnd() * (my1 - my0), 10 + rnd() * 16]);
  const reds = ['#c8102e', '#a50d22', '#e0303f', '#8a1020', '#d8434f'], skins = ['#e2b48f', '#c58a64', '#9a6646', '#edc9a8'];
  for (let y = my0; y < my1; y += cell) {
    for (let x = mx0; x < mx1; x += cell) {
      const inFace = faces.some(([fx, fy, r]) => Math.hypot(x - fx, (y - fy) * 1.3) < r);
      const r = rnd();
      ctx.fillStyle = inFace
        ? r < 0.7 ? skins[Math.floor(rnd() * skins.length)] : r < 0.85 ? '#3a2e2a' : reds[0]
        : r < 0.56 ? reds[Math.floor(rnd() * reds.length)] : r < 0.68 ? '#efebe4' : r < 0.8 ? skins[Math.floor(rnd() * skins.length)] : r < 0.93 ? '#33292a' : '#c9ccd1';
      ctx.fillRect(x, y, Math.min(cell, mx1 - x), Math.min(cell, my1 - y));
    }
  }
  ctx.strokeStyle = '#d5d8dc';
  ctx.lineWidth = 4;
  ctx.strokeRect(mx0 - 2, my0 - 2, mx1 - mx0 + 4, my1 - my0 + 4);

  // the trophies over their labels and totals, and the wall's name among them
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  const top = h * 0.07, big = h * 0.3;
  const cups: [Trophy, number, number][] = [
    [premierLeague, 0.112, 1], [oldLeague, 0.168, 0.9], [europeanCup, 0.27, 1], [faCup, 0.37, 0.88],
    [uefaCup, 0.69, 0.78], [leagueCup, 0.765, 0.66], [superCup, 0.845, 0.72], [clubWorldCup, 0.912, 0.68],
  ];
  for (const [draw, fx, s] of cups) draw(ctx, w * fx, top + big * (1 - s), big * s);
  const totals: [string, string, number][] = [
    ['League Titles', '20', 0.14], ['European Cup / UEFA Champions League', '6', 0.27], ['FA Cups', '8', 0.37],
    ['UEFA Cups', '3', 0.69], ['League Cups', '10', 0.765], ['UEFA Super Cups', '4', 0.845], ['FIFA Club World Cup', '1', 0.912],
  ];
  for (const [label, total, fx] of totals) {
    letter(ctx, label, w * fx, h * 0.42, w * 0.085, h * 0.038, SANS, '#ffffff', '600');
    ctx.fillRect(w * fx - w * 0.024, h * 0.475, w * 0.048, 2);
    letter(ctx, total, w * fx, h * 0.56, w * 0.06, h * 0.12, SERIF, '#ffffff', 'normal');
  }
  ['The', 'Champions', 'Wall'].forEach((line, i) => letter(ctx, line, w * 0.535, h * (0.14 + i * 0.14), w * 0.2, h * 0.14, SERIF, '#ffffff', 'normal'));
}

// ---------------------------------------------------------------------------
// The signs
// ---------------------------------------------------------------------------

const board = (id: string, size: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, real = true): SignDef => ({
  id, lines: [''], color: '#000000', aspect: size[0] / size[1], kind: 'board', real, size,
  paint: (ctx, _s, w, h) => paint(ctx, w, h),
});

const SIGNS: SignDef[] = [
  board('walton-albert', [256, 40], albertFascia),
  board('walton-museum', [160, 44], museumSign),
  board('walton-paisley', [128, 26], archWord('PAISLEY')),
  board('walton-gateway', [128, 26], archWord('GATEWAY')),
  board('walton-hetton', [48, 56], hetton, false),
  board('walton-kop-picture', [184, 100], kopPicture, false),
  board('walton-square-sign', [192, 36], squareSign),
  board('walton-tours', [120, 56], toursSign),
];

// ---------------------------------------------------------------------------
// The ground
// ---------------------------------------------------------------------------

/**
 * What the forecourt and the store stand on: tarmac in the service yard by
 * The Albert, red block paving before the Kop's tower and its gateway (photos
 * 23 and 05), a ring of pale setts round the Shankly statue (photo 28), and
 * the square's own paving round the store, where the plan's square stops short
 * of its walls and of the street.
 */
function paving(k: Build): void {
  const zw = KOP_BACK + 0.05, zr = RAIL_Z - 0.17, split = TOWER.x0 - m(6);
  area(k, rect(FORECOURT.x0, zw, split, zr), TARMAC, 0.04);
  area(k, rect(split, zw, KOP_EAST, zr), PAVE_RED, 0.04, { size: 0.42, bond: 0.5 });
  area(k, rect(SQUARE_AREA.x0, SQUARE_AREA.z1 - 0.1, SQUARE_AREA.x1, RAIL_Z + 0.3), SQUARE, 0.04);
  area(k, oval(SHANKLY.x, SHANKLY.z, m(2.6), m(2.6), 16), SETTS, 0.05, { size: 0.3, bond: 0.5 });
}

// ---------------------------------------------------------------------------
// The forecourt
// ---------------------------------------------------------------------------

/** A square brick pier with a stone cap. */
function pier(b: GeoBuilder, x: number, z: number, w: number, h: number): void {
  b.box(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2, BRICK, { faces: 'NESW' });
  b.box(x - w / 2 - 0.04, h, z - w / 2 - 0.04, x + w / 2 + 0.04, h + m(0.12), z + w / 2 + 0.04, COPING, { faces: 'NESWTB' });
}

/**
 * Black iron railings on a low brick wall with a stone coping, between brick
 * piers, along the forecourt's edge from The Albert's corner to the south
 * corner, with the gateway set in them (photos 22, 27 and 42).
 */
function railings(k: Build): void {
  const b = k.b, z = RAIL_Z, t = m(0.2), wall = m(0.65), top = m(2.3), pierW = m(0.6), pierH = m(2.55), bar = 0.022;
  const gw = GATEWAY.x - GATE.half - GATE.pier, ge = GATEWAY.x + GATE.half + GATE.pier;
  const stretches = [
    { from: RAIL_WEST, to: gw, first: true, last: false },
    { from: ge, to: RAIL_EAST, first: false, last: true },
  ];
  for (const s of stretches) {
    const n = Math.max(1, Math.round((s.to - s.from) / 3.6)), step = (s.to - s.from) / n;
    for (let i = 0; i <= n; i++) {
      const x = s.from + i * step;
      if ((i > 0 && i < n) || (i === 0 && s.first) || (i === n && s.last)) pier(b, x, z, pierW, pierH);
      if (i === n) continue;
      const xa = x + (i > 0 || s.first ? pierW / 2 : 0), xc = x + step - (i + 1 < n || s.last ? pierW / 2 : 0);
      b.box(xa, 0, z - t, xc, wall, z + t, BRICK, { faces: 'NS' });
      b.box(xa, wall, z - t - 0.03, xc, wall + 0.05, z + t + 0.03, COPING, { faces: 'NST' });
      for (const y of [wall + 0.14, top - 0.12]) b.box(xa, y, z - 0.025, xc, y + 0.05, z + 0.025, IRON, { faces: 'NSTB' });
      const bars = Math.max(1, Math.floor((xc - xa) / 0.3));
      for (let j = 0; j < bars; j++) {
        const bx = xa + ((j + 0.5) * (xc - xa)) / bars;
        b.box(bx - bar, wall + 0.05, z - bar, bx + bar, top + 0.07, z + bar, IRON, { faces: 'NS' });
      }
      // the red board for the stadium tours, on the third bay east of the gateway
      if (!s.first && i === 2) {
        const sx = (xa + xc) / 2, sy = m(1.55), sw = m(1.1), sh = m(0.52);
        b.box(sx - sw / 2, sy - sh / 2, z + bar, sx + sw / 2, sy + sh / 2, z + bar + 0.03, RED_FRAME, { faces: 'NSEWTB' });
        k.sign('walton-tours', sx, sy, z + bar + 0.06, 0, 1, sh, sw);
      }
    }
  }
}

/** A silver replica of the European Cup, `h` tall, standing at (x, y, z) with its handles across the board's x. */
function cup(b: GeoBuilder, x: number, y: number, z: number, h: number): void {
  b.cyl(x, z, y, y + h * 0.08, h * 0.17, h * 0.14, 6, SILVER);
  b.cyl(x, z, y + h * 0.08, y + h * 0.36, h * 0.05, h * 0.06, 5, SILVER, { cap: false });
  b.cyl(x, z, y + h * 0.36, y + h, h * 0.1, h * 0.27, 7, SILVER);
  for (const s of [-1, 1]) {
    const P = (dx: number, dy: number): V3 => [x + s * dx * h, y + dy * h, z];
    const r = h * 0.035;
    b.beam(P(0.24, 0.95), P(0.5, 0.86), r, r, SILVER);
    b.beam(P(0.5, 0.86), P(0.47, 0.52), r, r, SILVER);
    b.beam(P(0.47, 0.52), P(0.12, 0.42), r, r, SILVER);
  }
}

/**
 * The Paisley Gateway (photo 27): black iron gates between brick piers with
 * bronze plaques, an arch lettered PAISLEY GATEWAY with red roses on it, and
 * three silver European Cups in square frames, one over each pier and one on
 * the arch's crown, for the three Bob Paisley won. In the west leaf the arms
 * of Hetton-le-Hole, his birthplace; in the east leaf the club's crest, a
 * placeholder here (CRESTS).
 */
function gateway(k: Build): void {
  const b = k.b, cx = GATEWAY.x, z = RAIL_Z, { half, pier: pw, pierH } = GATE, front = z + pw / 2;
  const span = half + pw / 2;
  for (const s of [-1, 1]) {
    const xm = cx + s * span;
    pier(b, xm, z, pw, pierH);
    b.box(xm - m(0.2), m(1.45), front, xm + m(0.2), m(2.02), front + 0.025, BRONZE, { faces: 'SEWT' });
    b.box(xm - 0.05, pierH - m(0.5), front, xm + 0.05, pierH - m(0.36), front + 0.06, SILVER, { faces: 'SEWTB' });
    k.glows.push({ x: xm, y: pierH - m(0.43), z: front + 0.08, sx: 0.09, sy: 0.06, sz: 0.04, color: '#fff3d6' });
  }
  k.lights.push({ x: cx, z: z + 1.6, r: 6, color: '#ffe6bf', k: 0.45 });

  // the two leaves: bars whose tops rise towards the middle, with rails at the foot, the waist and the shoulder.
  // They stand open, each swung a quarter turn into the forecourt on the pier it hangs from, as on a matchday,
  // so that the crowd comes in through the gateway (life.ts). Each is drawn as if shut, about its hinge.
  const topAt = (x: number): number => m(2.25) + m(0.72) * Math.pow(Math.max(0, 1 - Math.abs(x - cx) / half), 1.6);
  for (const s of [-1, 1]) {
    const hinge = cx + s * half, open = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    const lo = Math.min(cx + s * 0.015, cx + s * (half - 0.01)), hi = Math.max(cx + s * 0.015, cx + s * (half - 0.01));
    const ex = cx + s * m(0.77), ey = m(1.52), er = m(0.28);
    b.moved(hinge, 0, z, open, () => {
      const X = (x: number): number => x - hinge;
      for (const y of [m(0.1), m(0.55), m(1.85)]) b.box(X(lo), y, -0.03, X(hi), y + 0.05, 0.03, IRON, { faces: 'NSTB' });
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const x = lo + ((hi - lo) * i) / n, r = i === 0 || i === n ? 0.03 : 0.018;
        b.box(X(x) - r, m(0.1), -r, X(x) + r, topAt(x), r, IRON, { faces: 'NESW' });
      }
      for (let i = 0; i < 4; i++) {
        const xa = lo + ((hi - lo) * i) / 4, xb = lo + ((hi - lo) * (i + 1)) / 4;
        b.beam([X(xa), topAt(xa), 0], [X(xb), topAt(xb), 0], 0.03, 0.03, IRON);
      }
      // the ring in each leaf, with four white balls round it, and its shield
      roundel(b, [X(ex), ey, 0.035], er, 'S', IRON, {}, 10);
      roundel(b, [X(ex), ey, -0.035], er, 'N', IRON, {}, 10);
      for (const [dx, dy] of [[er, 0], [-er, 0], [0, er], [0, -er]]) b.box(X(ex) + dx - 0.04, ey + dy - 0.04, -0.04, X(ex) + dx + 0.04, ey + dy + 0.04, 0.04, WHITE, { faces: 'NESWTB' });
      if (s > 0) shield(b, X(ex), ey, 0.06, m(0.36), m(0.44), 1, WHITE);
    });
    // the west leaf's arms of Hetton-le-Hole, turned with it: its face to the street now looks east, across the way in
    if (s < 0) k.sign('walton-hetton', hinge + 0.07, ey, z - (ex - hinge), 1, 0, m(0.44), m(0.4));
  }

  // the arch, from the frame over one pier to the frame over the other, and the post up the middle
  const archY = (x: number): number => m(2.98) + m(0.34) * (1 - ((x - cx) / span) ** 2);
  const ends = span - m(0.22), hh = m(0.14), pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const x = cx - ends + (2 * ends * i) / 8;
    pts.push([x, archY(x)]);
  }
  band(b, pts, z, hh, 0.03, IRON);
  b.box(cx - 0.025, topAt(cx), z - 0.025, cx + 0.025, archY(cx) - hh, z + 0.025, IRON, { faces: 'NESW' });
  for (const [id, x] of [['walton-paisley', cx - m(0.82)], ['walton-gateway', cx + m(0.82)]] as const) k.sign(id, x, archY(x), z + 0.06, 0, 1, m(0.15), m(0.72));
  for (const x of [cx - ends + 0.12, cx - m(0.38), cx + m(0.38), cx + ends - 0.12]) b.box(x - 0.045, archY(x) - 0.045, z + 0.03, x + 0.045, archY(x) + 0.045, z + 0.055, ROSE, { faces: 'SEWTB' });

  // the three cups in their square frames, and the finial over the middle one
  const crownY = archY(cx) + hh;
  for (const [fx, fy] of [[cx - span, pierH + m(0.12)], [cx + span, pierH + m(0.12)], [cx, crownY]] as const) {
    const fw = m(0.22), fh = m(0.5), r = 0.022;
    b.beam([fx - fw, fy, z], [fx + fw, fy, z], r, r, IRON);
    b.beam([fx - fw, fy + fh, z], [fx + fw, fy + fh, z], r, r, IRON);
    b.beam([fx - fw, fy, z], [fx - fw, fy + fh, z], r, r, IRON);
    b.beam([fx + fw, fy, z], [fx + fw, fy + fh, z], r, r, IRON);
    cup(b, fx, fy + 0.025, z, m(0.44));
  }
  const fTop = crownY + m(0.5);
  b.box(cx - 0.02, fTop, z - 0.02, cx + 0.02, fTop + m(0.42), z + 0.02, IRON, { faces: 'NESW' });
  b.cyl(cx, z, fTop + m(0.22), fTop + m(0.34), 0.06, 0.01, 4, IRON, { phase: Math.PI / 4 });
  b.cyl(cx, z, fTop + m(0.1), fTop + m(0.22), 0.01, 0.06, 4, IRON, { phase: Math.PI / 4, cap: false });
}

/** The row of four white flagpoles in front of the Kop, just inside the railings to the west of the gateway (photos 22 and 05). */
function flagpoles(b: GeoBuilder): void {
  const z = RAIL_Z - 1.5, h = m(10);
  for (let i = 0; i < 4; i++) {
    const x = GATEWAY.x - GATE.half - GATE.pier - 1.4 - i * 2.1;
    b.box(x - 0.13, 0, z - 0.13, x + 0.13, 0.08, z + 0.13, COPING, { faces: 'NESWT' });
    b.cyl(x, z, 0.08, h, 0.065, 0.035, 6, WHITE, { cap: false });
    b.cyl(x, z, h, h + 0.09, 0.055, 0.055, 6, GILT);
  }
}

/**
 * Bill Shankly in bronze, as he took the crowd's applause (photo 28): arms
 * raised and spread with his fists clenched, in a suit, a supporter's scarf
 * round his neck with its two ends down his front. He faces +z, standing on y0.
 */
function shanklyFigure(b: GeoBuilder, y0: number): void {
  const P = (x: number, y: number, z: number): V3 => [m(x), y0 + m(y), m(z)];
  const limb = (a: Pt, c: Pt, ra: number, rc: number, col = BRONZE): void => b.beam(P(...a), P(...c), m(ra), m(rc), col);
  const blk = (x: number, y: number, z: number, hx: number, hy: number, hz: number, col = BRONZE): void =>
    b.box(m(x - hx), y0 + m(y - hy), m(z - hz), m(x + hx), y0 + m(y + hy), m(z + hz), col, { faces: 'NESWT' });
  const T = (x: number, y: number, z: number, w: number, d: number): [number, number, number, number, number] => [m(x), y0 + m(y), m(z), m(w), m(d)];
  for (const s of [-1, 1]) {
    blk(s * 0.17, 0.05, 0.06, 0.065, 0.05, 0.15);
    limb([s * 0.17, 0.08, 0], [s * 0.12, 1.12, 0], 0.085, 0.11);
  }
  taper(b, T(0, 1.0, 0, 0.3, 0.16), T(0, 1.5, 0.01, 0.27, 0.15), BRONZE);
  taper(b, T(0, 1.5, 0.01, 0.27, 0.15), T(0, 1.98, 0, 0.32, 0.13), BRONZE);
  limb([0, 1.97, 0.01], [0, 2.08, 0.02], 0.06, 0.06);
  b.cyl(0, m(0.03), y0 + m(2.06), y0 + m(2.38), m(0.12), m(0.1), 6, BRONZE);
  for (const s of [-1, 1]) {
    limb([s * 0.28, 1.92, 0], [s * 0.6, 2.02, 0.1], 0.08, 0.07);
    limb([s * 0.6, 2.02, 0.1], [s * 0.88, 2.15, 0.18], 0.07, 0.06);
    blk(s * 0.93, 2.18, 0.2, 0.06, 0.06, 0.06);
  }
  taper(b, T(0, 1.88, 0.01, 0.15, 0.13), T(0, 2.0, 0.01, 0.11, 0.1), BRONZE_LIT);
  b.box(m(0.04), y0 + m(1.52), m(0.12), m(0.15), y0 + m(1.93), m(0.17), BRONZE_LIT, { faces: 'NESWB' });
  b.box(m(-0.13), y0 + m(1.6), m(0.12), m(-0.02), y0 + m(1.93), m(0.17), BRONZE_LIT, { faces: 'NESWB' });
}

/**
 * The Shankly statue on its plinth (photo 28): a tapered block of grey
 * granite under two slabs of black stone, with his name and HE MADE THE
 * PEOPLE HAPPY in gold on the face to the road. The plinth is about 1.1 m in
 * the photograph, not 1.5. He faces the road, turned a little towards the
 * view. Behind him, on the Kop's tower, is the big black-and-white picture of
 * the Kop (photos 23 and 28).
 */
function shankly(k: Build): void {
  const b = k.b, { x, z } = SHANKLY, yaw = -0.32;
  const g0 = m(0.93), g1 = m(1.05), g2 = m(1.11), base = m(0.775), crown = m(0.565);
  b.moved(x, 0, z, yaw, () => {
    b.cyl(0, 0, 0, g0, base * Math.SQRT2, crown * Math.SQRT2, 4, GRANITE, { phase: Math.PI / 4 });
    b.box(-m(0.58), g0, -m(0.58), m(0.58), g1, m(0.58), BLACK_STONE, { faces: 'NESWT' });
    b.box(-m(0.52), g1, -m(0.52), m(0.52), g2, m(0.52), BLACK_STONE, { faces: 'NESWT' });
    shanklyFigure(b, g2);
  });
  // the words on the granite's sloping face, where the face is at the words' middle
  const wy = g0 * 0.58, wz = base - (base - crown) * 0.58 + 0.012, tilt = Math.atan((base - crown) / g0);
  plate(k, [256, 96], plinthWords, [x - wz * Math.sin(yaw), wy, z + wz * Math.cos(yaw)], -yaw, m(0.36), tilt);
  k.lights.push({ x, z: z + 1.2, r: 4.5, color: '#ffe8c8', k: 0.45 });

  // the picture on the tower behind him, in a dark frame
  const px0 = TOWER.x0 + 0.1, px1 = TOWER.x0 + m(6.4), py0 = m(0.9), py1 = m(4.3);
  b.box(px0, py0, TOWER.z, px1, py1, TOWER.z + 0.08, VOID, { faces: 'SEWTB' });
  k.sign('walton-kop-picture', (px0 + px1) / 2, (py0 + py1) / 2, TOWER.z + 0.11, 0, 1, py1 - py0 - 0.1, px1 - px0 - 0.1);
}

/**
 * The museum's door: a red-clad portal signed Museum, with a wall of glass
 * over a low brick base inside it, in the Kop's back wall just east of the
 * crest tower, where photo 23 and the aerial (05) show it beside the tower
 * that the Shankly statue stands before.
 */
function museumDoor(k: Build): void {
  const b = k.b, z0 = KOP_BACK, d = m(0.6), x0 = TOWER.x1 + 0.25, x1 = x0 + m(5.6), jamb = m(0.45), head = m(3.5), top = m(4.7);
  b.box(x0, 0, z0, x0 + jamb, head, z0 + d, RED_FRAME, { faces: 'SEW' });
  b.box(x1 - jamb, 0, z0, x1, head, z0 + d, RED_FRAME, { faces: 'SEW' });
  b.box(x0, head, z0, x1, top, z0 + d, RED_FRAME, { faces: 'SEWTB' });
  k.sign('walton-museum', (x0 + x1) / 2, (head + top) / 2, z0 + d + 0.03, 0, 1, m(0.85), x1 - x0 - 0.3);
  b.box(x0 + jamb, 0, z0, x1 - jamb, m(0.55), z0 + 0.15, BRICK, { faces: 'ST' });
  b.quad([x0 + jamb, m(0.55), z0 + 0.12], [x1 - jamb, m(0.55), z0 + 0.12], [x1 - jamb, head, z0 + 0.12], [x0 + jamb, head, z0 + 0.12], [0, 0, 1], PANE, { win: interior(2.2) });
  b.box((x0 + x1) / 2 - 0.02, m(0.55), z0 + 0.12, (x0 + x1) / 2 + 0.02, head, z0 + 0.16, MULLION, { faces: 'SEW' });
  k.lights.push({ x: (x0 + x1) / 2, z: z0 + 1.6, r: 5, color: '#ffe3b8', k: 0.4 });
}

// ---------------------------------------------------------------------------
// The Albert
// ---------------------------------------------------------------------------

/**
 * The Albert's own frame: u runs along its front from its hipped end (0) to
 * its painted gable (L), w from its back (0) to its front (D), and y is up.
 * Local faces are G (the gable end), H (the hipped end), F (the front) and K
 * (the back). ALBERT_GABLE says how the frame lies on the lot.
 */
function pubAxes(gable: 'road' | 'forecourt') {
  const { x0, z0, x1, z1 } = ALBERT, swap = gable === 'road';
  return {
    L: swap ? z1 - z0 : x1 - x0,
    D: swap ? x1 - x0 : z1 - z0,
    at: (u: number, y: number, w: number): V3 => (swap ? [x0 + w, y, z0 + u] : [x0 + u, y, z0 + w]),
    dir: (u: number, y: number, w: number): V3 => (swap ? [w, y, u] : [u, y, w]),
    face: (swap ? { G: 'S', H: 'N', F: 'E', K: 'W', T: 'T', B: 'B' } : { G: 'E', H: 'W', F: 'S', K: 'N', T: 'T', B: 'B' }) as Record<string, string>,
  };
}

/** Where the screen in The Albert's gable hangs, 0.05 in front of the dark frame built for it, and which way it faces: for marks.ts. */
export const ALBERT_SCREEN = (() => {
  const A = pubAxes(ALBERT_GABLE), [x, y, z] = A.at(A.L + 0.15, SCREEN.y, A.D / 2), [nx, , nz] = A.dir(1, 0, 0);
  return { x, y, z, nx, nz, h: SCREEN.h, w: SCREEN.w };
})();

function pubFrame(b: GeoBuilder) {
  const A = pubAxes(ALBERT_GABLE);
  return {
    ...A,
    box(u0: number, y0: number, w0: number, u1: number, y1: number, w1: number, color: number, faces: string, o: QuadOpts = {}): void {
      const a = A.at(u0, y0, w0), c = A.at(u1, y1, w1);
      b.box(Math.min(a[0], c[0]), y0, Math.min(a[2], c[2]), Math.max(a[0], c[0]), y1, Math.max(a[2], c[2]), color, { faces: [...faces].map((f) => A.face[f]).join(''), win: o.win });
    },
    quad(p: V3[], n: V3, color: number, o: QuadOpts = {}): void {
      b.quad(A.at(...p[0]), A.at(...p[1]), A.at(...p[2]), A.at(...p[3]), A.dir(...n), color, o);
    },
    tri(p0: V3, p1: V3, p2: V3, n: V3, color: number): void {
      face3(b, A.at(...p0), A.at(...p1), A.at(...p2), A.dir(...n), color);
    },
  };
}

/**
 * The Albert (photos 38 and 42): a Victorian pub of two tall storeys in red
 * brick. On its front, a dark red fascia lettered THE ALBERT in gold over
 * windows in two groups under cream arched hoods, with dark red cast-iron
 * pilasters between them, and an arched dark red door in a cream surround;
 * upstairs, sash windows in cream surrounds. A slate roof, hipped at one end;
 * at the other a painted gable, its screen in a dark frame, and the tall
 * chimney stack right behind its apex. The heights are seven tenths of life,
 * so that the chimney stands no higher than the lot allows.
 */
function albert(k: Build): void {
  const A = pubFrame(k.b), { L, D } = A;
  // heights from photo 38, which shows the front square on at about a hundred pixels to a metre, its foot at 1300
  const Y = (py: number): number => m(((1300 - py) / 100) * 0.7);
  // places along the front from photo 38, in which it runs from 75 to 1680 pixels, hipped end to gable
  const U = (px: number): number => ((px - 75) / 1605) * L;
  const EAVES = Y(300), RIDGE = m(9.6), TOP = ALBERT.h, f = D;
  const rect4 = (u0: number, y0: number, u1: number, y1: number, w: number): V3[] => [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]];
  const FRONT: V3 = [0, 0, 1];

  // the walls: brick, but for the painted gable end
  A.box(0, 0, 0, L, EAVES, D, BRICK, 'HFK');
  A.quad([[L, 0, 0], [L, 0, D], [L, EAVES, D], [L, EAVES, 0]], [1, 0, 0], PAINT);
  A.tri([L, EAVES, 0], [L, EAVES, D], [L, RIDGE, D / 2], [1, 0, 0], PAINT);
  A.box(-0.05, Y(330), -0.05, L, Y(304), D + 0.05, BRICK_DARK, 'HFKB');

  // the roof: two slopes to a ridge along the front, hipped at the far end, running out over the gable
  const tw = (RIDGE - EAVES) / (D / 2), hip = m(4.2), th = (RIDGE - EAVES) / hip;
  const ov = 0.22, oh = (ov * tw) / th, og = 0.2, ye = EAVES - ov * tw;
  const e0: V3 = [-oh, ye, -ov], e1: V3 = [-oh, ye, D + ov], g0: V3 = [L + og, ye, -ov], g1: V3 = [L + og, ye, D + ov];
  const r0: V3 = [hip, RIDGE, D / 2], r1: V3 = [L + og, RIDGE, D / 2];
  const run = D / 2 + ov, rise = RIDGE - ye, ls = Math.hypot(run, rise), hr = hip + oh, lh = Math.hypot(hr, rise);
  const nF: V3 = [0, run / ls, rise / ls], nK: V3 = [0, run / ls, -rise / ls], nH: V3 = [-rise / lh, hr / lh, 0];
  const neg = (n: V3): V3 => [-n[0], -n[1], -n[2]];
  A.quad([e1, g1, r1, r0], nF, SLATE);
  A.quad([g0, e0, r0, r1], nK, SLATE);
  A.tri(e0, e1, r0, nH, SLATE);
  A.quad([e1, g1, r1, r0], neg(nF), UNDER);
  A.quad([g0, e0, r0, r1], neg(nK), UNDER);
  A.tri(e0, e1, r0, neg(nH), UNDER);
  // the bargeboards on the gable, and the gutters along the eaves
  for (const we of [-ov, D + ov]) A.quad([[L + og + 0.01, ye - 0.08, we], [L + og + 0.01, RIDGE - 0.08, D / 2], [L + og + 0.01, RIDGE, D / 2], [L + og + 0.01, ye, we]], [1, 0, 0], UNDER);
  A.box(-oh, ye - 0.1, D + ov - 0.1, L + og, ye, D + ov + 0.02, UNDER, 'FGHB');
  A.box(-oh, ye - 0.1, -ov - 0.02, L + og, ye, -ov + 0.1, UNDER, 'KGHB');

  // the chimney stack on the ridge just behind the gable's apex, with its cap and two pots
  const cu0 = L - 0.85, cu1 = L - 0.25, cw0 = D / 2 - 0.32, cw1 = D / 2 + 0.32;
  A.box(cu0, RIDGE - 0.6, cw0, cu1, TOP - 0.24, cw1, BRICK, 'GHFK');
  A.box(cu0 - 0.06, TOP - 0.24, cw0 - 0.06, cu1 + 0.06, TOP - 0.15, cw1 + 0.06, BRICK_DARK, 'GHFKTB');
  for (const wp of [D / 2 - 0.15, D / 2 + 0.15]) {
    const [px, , pz] = A.at((cu0 + cu1) / 2, 0, wp);
    k.b.cyl(px, pz, TOP - 0.15, TOP, 0.075, 0.06, 6, POT, { cap: false });
  }

  // the ground floor: windows in two groups under cream arched hoods, with pilasters between them
  const sill = Y(1190), head = Y(905), hoodTop = Y(835), crown = Y(812);
  const groups: { hood: [number, number]; wins: [number, number][] }[] = [
    { hood: [225, 810], wins: [[295, 415], [455, 575], [620, 740]] },
    { hood: [1185, 1615], wins: [[1255, 1375], [1420, 1540]] },
  ];
  for (const g of groups) {
    for (const [a, c] of g.wins) {
      A.quad(rect4(U(a), sill, U(c), head, f + 0.03), FRONT, PANE, { win: interior(2.4) });
      A.box(U(a) - 0.04, sill - 0.06, f, U(c) + 0.04, sill, f + 0.1, MAROON, 'FGHTB');
      const um = (U(a) + U(c)) / 2;
      A.quad([[U(a) - 0.07, hoodTop, f + 0.09], [U(c) + 0.07, hoodTop, f + 0.09], [um + 0.12, crown, f + 0.09], [um - 0.12, crown, f + 0.09]], FRONT, CREAM);
    }
    A.box(U(g.hood[0]), head, f, U(g.hood[1]), hoodTop, f + 0.09, CREAM, 'FGHTB');
    const posts: [number, number][] = [[g.wins[0][0] - 22, g.wins[0][0]]];
    for (let i = 0; i + 1 < g.wins.length; i++) posts.push([g.wins[i][1], g.wins[i + 1][0]]);
    posts.push([g.wins[g.wins.length - 1][1], g.wins[g.wins.length - 1][1] + 22]);
    for (const [a, c] of posts) A.box(U(a), Y(1290), f, U(c), head, f + 0.07, MAROON, 'FGHT');
  }

  // the door: dark red under a pointed arch, in a cream surround
  const da = U(900), dc = U(1080), dTop = Y(1050), dCrown = Y(955), sa = U(830), sc = U(1145), sCrown = Y(868);
  const arch = (a: number, c: number, y0: number, y1: number, t: number): [number, number] => [a + (c - a) * t, y0 + (y1 - y0) * (1 - Math.abs(2 * t - 1) ** 1.6)];
  A.quad(rect4(da, 0, dc, dTop, f + 0.03), FRONT, MAROON);
  A.box(sa, 0, f, da, dTop, f + 0.08, CREAM, 'FGHT');
  A.box(dc, 0, f, sc, dTop, f + 0.08, CREAM, 'FGHT');
  for (let i = 0; i < 6; i++) {
    const [ia, ya] = arch(da, dc, dTop, dCrown, i / 6), [ib, yb] = arch(da, dc, dTop, dCrown, (i + 1) / 6);
    const [oa, za] = arch(sa, sc, dTop, sCrown, i / 6), [ob, zb] = arch(sa, sc, dTop, sCrown, (i + 1) / 6);
    A.tri([(da + dc) / 2, dTop, f + 0.03], [ia, ya, f + 0.03], [ib, yb, f + 0.03], FRONT, MAROON);
    A.quad([[ia, ya, f + 0.08], [ib, yb, f + 0.08], [ob, zb, f + 0.08], [oa, za, f + 0.08]], FRONT, CREAM);
  }

  // the fascia, lettered over the door, with a moulding over it
  const fa = Y(795), fb = Y(710);
  A.box(U(80), fa, f, U(1675), fb, f + 0.11, MAROON, 'FGHTB');
  A.box(U(70), fb, f, U(1685), fb + 0.05, f + 0.15, MAROON_DARK, 'FGHTB');
  const [sx, sy, sz] = A.at(U(990), (fa + fb) / 2, f + 0.14), [snx, , snz] = A.dir(0, 0, 1);
  k.sign('walton-albert', sx, sy, sz, snx, snz, (fb - fa) * 0.8, U(1300) - U(680));

  // upstairs: sash windows in cream surrounds, in pairs and singly, with a little one where a supporters' banner hung in 2018
  const usill = Y(670), uhead = Y(445), lintel = Y(385);
  const upper: { box: [number, number]; panes: [number, number][]; low?: number; high?: number }[] = [
    { box: [205, 545], panes: [[255, 355], [410, 515]] },
    { box: [665, 850], panes: [[705, 815]] },
    { box: [905, 1065], panes: [[935, 1035]], low: Y(668), high: Y(600) },
    { box: [1225, 1565], panes: [[1260, 1365], [1415, 1525]] },
  ];
  for (const w of upper) {
    const lo = w.low ?? usill, hi = w.high ?? uhead, top = w.high === undefined ? lintel : hi + 0.08;
    A.box(U(w.box[0]), lo - 0.06, f, U(w.box[1]), top, f + 0.06, CREAM, 'FGHTB');
    for (const [a, c] of w.panes) {
      A.quad(rect4(U(a), lo, U(c), hi, f + 0.09), FRONT, PANE, { win: interior(2.2) });
      if (w.high === undefined) A.quad(rect4(U(a), (lo + hi) / 2 - 0.025, U(c), (lo + hi) / 2 + 0.025, f + 0.12), FRONT, CREAM);
    }
  }

  // the gable end: two windows below, and over them the dark frame of the screen (ALBERT_SCREEN), which marks.ts hangs
  for (const [a, c] of [[0.18, 0.31], [0.69, 0.82]]) {
    A.box(L, sill - 0.08, a * D - 0.07, L + 0.06, head + 0.08, c * D + 0.07, MAROON, 'GFKTB');
    A.quad([[L + 0.09, sill, a * D], [L + 0.09, sill, c * D], [L + 0.09, head, c * D], [L + 0.09, head, a * D]], [1, 0, 0], PANE, { win: interior(2.4) });
  }
  const bw = SCREEN.w / 2 + 0.12, bh = SCREEN.h / 2 + 0.12;
  A.box(L, SCREEN.y - bh, D / 2 - bw, L + 0.1, SCREEN.y + bh, D / 2 + bw, VOID, 'GFKTB');

  // the back and the hipped end: plainer, with a few sash windows
  for (const t of [0.2, 0.5, 0.8]) {
    A.box(t * L - 0.3, usill - 0.05, -0.05, t * L + 0.3, uhead + 0.05, 0, CREAM, 'KGHTB');
    A.quad([[t * L - 0.24, usill, -0.08], [t * L + 0.24, usill, -0.08], [t * L + 0.24, uhead, -0.08], [t * L - 0.24, uhead, -0.08]], [0, 0, -1], PANE, { win: interior(1.6) });
  }
  for (const t of [0.3, 0.7]) {
    A.box(-0.05, usill - 0.05, t * D - 0.3, 0, uhead + 0.05, t * D + 0.3, CREAM, 'HFKTB');
    A.quad([[-0.08, usill, t * D - 0.24], [-0.08, usill, t * D + 0.24], [-0.08, uhead, t * D + 0.24], [-0.08, uhead, t * D - 0.24]], [-1, 0, 0], PANE, { win: interior(1.6) });
  }

  // light at night on the front and on the gable
  for (const [u, w] of [[L * 0.55, D + 1.2], [L + 1.2, D * 0.5]]) {
    const [lx, , lz] = A.at(u, 0, w);
    k.lights.push({ x: lx, z: lz, r: 5, color: '#ffd9a8', k: 0.4 });
  }
}

// ---------------------------------------------------------------------------
// The club store
// ---------------------------------------------------------------------------

/** Where a line through (px, pz) along (dx, dz) crosses a rectangle, as its two ends, or null. */
function clip(px: number, pz: number, dx: number, dz: number, x0: number, z0: number, x1: number, z1: number): [number, number, number, number] | null {
  let t0 = -Infinity, t1 = Infinity;
  for (const [p, d, lo, hi] of [[px, dx, x0, x1], [pz, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return null;
      continue;
    }
    const a = (lo - p) / d, c = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
  }
  return t1 - t0 > 0.2 ? [px + dx * t0, pz + dz * t0, px + dx * t1, pz + dz * t1] : null;
}

/** The timber ribs of the store's coffered soffit, in triangles as photo 29 shows them: lines along x and at sixty degrees either way, `s` apart, as thin strips just under the soffit. */
function diagrid(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, y: number, s: number): void {
  const strip = (ax: number, az: number, cx: number, cz: number): void => {
    const l = Math.hypot(cx - ax, cz - az), px = (-(cz - az) / l) * 0.045, pz = ((cx - ax) / l) * 0.045;
    b.quad([ax - px, y, az - pz], [cx - px, y, cz - pz], [cx + px, y, cz + pz], [ax + px, y, az + pz], [0, -1, 0], TIMBER_DARK);
  };
  const row = s * 0.866;
  for (let z = z0 + row / 2; z < z1; z += row) strip(x0, z, x1, z);
  for (const sg of [-1, 1]) {
    for (let x = x0 - (z1 - z0); x < x1 + (z1 - z0); x += s) {
      const seg = clip(x, z0, 0.5 * sg, 0.866, x0, z0, x1, z1);
      if (seg) strip(...seg);
    }
  }
}

/** A run of the store's wall along x or z, at height 0 to `top`, facing `n`: glass in dark frames, full height, or plain brick. */
function wallRun(b: GeoBuilder, a: [number, number], c: [number, number], top: number, n: V3, kind: 'glass' | 'brick' | 'dark', seed: number): void {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const p: V3[] = [[a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], top, c[1]], [a[0], top, a[1]]];
  if (kind === 'glass') b.quad(p[0], p[1], p[2], p[3], n, MULLION, { win: { cell: 1.12, storey: top, lit: 2.5, kind: 1 }, L: len, u0: 0, u1: len, seed });
  else b.quad(p[0], p[1], p[2], p[3], n, kind === 'brick' ? BRICK : MULLION);
}

/**
 * The club store (photos 36 and 29): one storey of red brick and full-height
 * glass in dark grey frames, a band of red cladding round its top, and a thin
 * flat roof with a pale grey edge that overhangs on slender grey columns,
 * raked a little outwards, with a coffered timber soffit. Its canopy reaches
 * north over Paisley Square, where the Champions Wall is on its brick and the
 * Paisley statue stands under it. The glass frames are dark grey in photo
 * 36, not red; the red is the band over them. The front carries no name: the
 * crest in silver on its brick to the street, and a red board with the crest
 * over its door on the square, both placeholders here (CRESTS). It stands
 * about 8.5 m in the photographs; here it keeps to the lot's 6.5.
 */
function store(k: Build): void {
  const b = k.b, X0 = STORE.x0, X1 = STORE.x1;
  const { deep, shallow: roofN, step } = CANOPY, roofS = STORE.z1 - 0.9;
  const bx0 = X0 + 1.0, bx1 = X1 - 1.4, bz0 = STORE.z0, bz1 = STORE.z1 - 2.1;
  const wallTop = m(5.0), soffit = m(5.75), top = STORE.h;

  // the roof and its soffit, reaching further over the square at the west end, with the ribs under the canopies
  b.box(X0, soffit, roofN, X1, top, roofS, FASCIA_GREY, { faces: 'NESWT', top: ROOF_GREY });
  b.box(X0, soffit, deep, step, top, roofN, FASCIA_GREY, { faces: 'NEWT', top: ROOF_GREY });
  b.quad([X0, soffit, deep], [step, soffit, deep], [step, soffit, roofS], [X0, soffit, roofS], [0, -1, 0], TIMBER);
  b.quad([step, soffit, roofN], [X1, soffit, roofN], [X1, soffit, roofS], [step, soffit, roofS], [0, -1, 0], TIMBER);
  diagrid(b, X0 + 0.05, deep + 0.05, step, bz0 - 0.12, soffit - 0.02, 1.05);
  diagrid(b, step, roofN + 0.05, X1 - 0.05, bz0 - 0.12, soffit - 0.02, 1.05);
  diagrid(b, X0 + 0.05, bz1 + 0.12, X1 - 0.05, roofS - 0.05, soffit - 0.02, 1.05);
  // on the roof, as the aerial (05) shows it: a screened well of plant, and a cluster of small triangular rooflights
  const wx0 = CHAMPIONS.x + 4.5, wx1 = wx0 + 5.2, wz0 = bz0 + 1.2, wz1 = wz0 + 3.0, sh = top + 0.34;
  for (const [ax, az, cx, cz] of [[wx0, wz0, wx1, wz0 + 0.1], [wx0, wz1 - 0.1, wx1, wz1], [wx0, wz0 + 0.1, wx0 + 0.1, wz1 - 0.1], [wx1 - 0.1, wz0 + 0.1, wx1, wz1 - 0.1]]) b.box(ax, top, az, cx, sh, cz, MULLION, { faces: 'NESWT' });
  for (const [ux, uz] of [[0.9, 0.9], [2.4, 1.0], [3.9, 0.9], [1.6, 2.1], [3.3, 2.1]]) b.box(wx0 + ux - 0.4, top, wz0 + uz - 0.3, wx0 + ux + 0.4, top + 0.26, wz0 + uz + 0.3, WHITE, { faces: 'NESWT' });
  for (let i = 0; i < 6; i++) {
    const rx = CHAMPIONS.x - 11 + (i % 3) * 1.6 + (i < 3 ? 0 : 0.8), rz = bz0 + 2.6 + (i < 3 ? 0 : 1.4);
    b.cyl(rx, rz, top, top + 0.34, 0.42, 0.03, 3, ROOFLIGHT, { cap: false });
  }

  // the band of red cladding round the top of the walls
  b.box(bx0 - 0.08, wallTop, bz0 - 0.08, bx1 + 0.08, soffit, bz1 + 0.08, RED_FRAME, { faces: 'NESWB' });

  // the walls: on the square, glass either side of the Champions Wall and of the door
  const cw0 = CHAMPIONS.x - m(6.5), cw1 = CHAMPIONS.x + m(6.5), ex0 = cw1 + 4.95, ex1 = ex0 + 2.6;
  const N: V3 = [0, 0, -1], S: V3 = [0, 0, 1];
  wallRun(b, [bx0, bz0], [cw0 - 0.2, bz0], wallTop, N, 'glass', 1);
  wallRun(b, [cw0 - 0.2, bz0], [cw1 + 0.2, bz0], wallTop, N, 'brick', 2);
  wallRun(b, [cw1 + 0.2, bz0], [ex0, bz0], wallTop, N, 'glass', 3);
  wallRun(b, [ex0, bz0], [ex1, bz0], wallTop, N, 'dark', 4);
  wallRun(b, [ex1, bz0], [bx1, bz0], wallTop, N, 'glass', 5);
  // on the street: brick fins at the west end, glass, the brick panel with the crest, and glass
  const fin1 = bx0 + 6, crest0 = CHAMPIONS.x - 4.5, crest1 = CHAMPIONS.x + 3.5;
  wallRun(b, [bx0, bz1], [fin1, bz1], wallTop, S, 'glass', 6);
  wallRun(b, [fin1, bz1], [crest0, bz1], wallTop, S, 'glass', 7);
  wallRun(b, [crest0, bz1], [crest1, bz1], wallTop, S, 'brick', 8);
  wallRun(b, [crest1, bz1], [bx1, bz1], wallTop, S, 'glass', 9);
  for (let x = bx0 + 0.2; x < fin1; x += 1.0) b.box(x, 0, bz1, x + 0.34, wallTop, bz1 + 0.3, BRICK, { faces: 'SEWT' });
  // the ends: brick to the west, glass to the east, towards The Albert
  wallRun(b, [bx0, bz1], [bx0, bz0], wallTop, [-1, 0, 0], 'brick', 10);
  wallRun(b, [bx1, bz0], [bx1, bz1], wallTop, [1, 0, 0], 'glass', 11);

  // the door on the square: a dark grey portal, the glass door at its back, and the red board over it
  const ed = 1.0, eh = m(4.3);
  b.box(ex0, 0, bz0 - ed, ex0 + 0.3, eh, bz0, PORTAL, { faces: 'NEWT' });
  b.box(ex1 - 0.3, 0, bz0 - ed, ex1, eh, bz0, PORTAL, { faces: 'NEWT' });
  b.box(ex0, eh, bz0 - ed, ex1, eh + 0.42, bz0, PORTAL, { faces: 'NEWTB' });
  b.quad([ex0 + 0.3, 0, bz0 - 0.04], [ex1 - 0.3, 0, bz0 - 0.04], [ex1 - 0.3, m(2.7), bz0 - 0.04], [ex0 + 0.3, m(2.7), bz0 - 0.04], N, PANE, { win: interior(2.4) });
  b.box(ex0 + 0.35, m(2.85), bz0 - 0.12, ex1 - 0.35, m(3.75), bz0 - 0.04, RED_FRAME, { faces: 'NEWTB' });
  roundel(b, [(ex0 + ex1) / 2, m(3.3), bz0 - 0.15], m(0.27), 'N', WHITE, {}, 10);

  // the club's crest in silver on the brick to the street: a placeholder of its size
  shield(b, CRESTS[0].x, CRESTS[0].y, CRESTS[0].z, CRESTS[0].h * 0.73, CRESTS[0].h, 1, SILVER);

  // the slender grey columns along the canopies' edges, raked a little outwards: round the Paisley statue, either side
  // of the Champions Wall, along the street, and at the ends
  const r = m(0.18), lean = 0.32;
  for (let i = 0; i < 4; i++) {
    const x = X0 + 1.6 + (i * (step - 0.5 - X0 - 1.6)) / 3;
    column(b, [x, 0, deep + 0.5], [x, soffit, deep + 0.5 - lean], r, COLUMN);
  }
  for (const x of [cw0 - 1.05, cw1 + 0.85]) column(b, [x, 0, roofN + 0.45], [x, soffit, roofN + 0.45 - lean * 0.6], r, COLUMN);
  // along the street, a wider bay before the brick panel with the crest, so that the view finds it under the eaves
  for (const x of [-18.5, -14, -9.5, -5, 4, 8.5, 13]) column(b, [CHAMPIONS.x + x, 0, roofS - 0.4], [CHAMPIONS.x + x, soffit, roofS - 0.4 + lean * 0.4], r, COLUMN);
  column(b, [X0 + 0.45, 0, (deep + bz0) / 2], [X0 + 0.2, soffit, (deep + bz0) / 2], r, COLUMN);
  column(b, [X1 - 0.45, 0, (roofN + bz0) / 2], [X1 - 0.2, soffit, (roofN + bz0) / 2], r, COLUMN);

  // downlights under the canopies, and their pools of light
  for (let x = X0 + 3; x < X1 - 1.5; x += 6) {
    for (const z of [((x < step ? deep : roofN) + bz0) / 2, (bz1 + roofS) / 2]) {
      k.glows.push({ x, y: soffit - 0.05, z, sx: 0.22, sy: 0.04, sz: 0.22, color: '#fff1d6' });
      k.lights.push({ x, z, r: 4.5, color: '#ffe6c2', k: 0.35 });
    }
  }
}

/**
 * The Champions Wall (photo 37), on the store's brick under its canopy, facing
 * the square: a panel of brick in a grey frame, with the trophies, their
 * totals and the mosaic fixed on it.
 */
function champions(k: Build): void {
  const b = k.b, z = STORE.z0, x0 = CHAMPIONS.x - m(6.5), x1 = CHAMPIONS.x + m(6.5), top = m(5.0);
  b.box(x0 - 0.18, 0, z - 0.22, x1 + 0.18, top - 0.02, z, PANEL_GREY, { faces: 'NEW' });
  b.box(x0, 0.06, z - 0.3, x1, top - 0.1, z - 0.22, BRICK, { faces: 'NEWT' });
  plate(k, [1024, 368], championsWall, [CHAMPIONS.x, (0.12 + top - 0.14) / 2, z - 0.315], Math.PI, top - 0.26);
  k.lights.push({ x: CHAMPIONS.x - 2.5, z: z - 2, r: 5, color: '#ffe6c2', k: 0.35 });
  k.lights.push({ x: CHAMPIONS.x + 2.5, z: z - 2, r: 5, color: '#ffe6c2', k: 0.35 });
}

/**
 * Bob Paisley carrying the injured Emlyn Hughes off the field on his back, in
 * bronze (photo 29): Paisley in a tracksuit, striding forward on his right
 * foot, his head a little bowed, his arms back under Hughes's knees; Hughes in
 * his kit, his arms round Paisley's shoulders, his head over the left one, his
 * legs either side of Paisley's waist. They face +z, standing on y0.
 */
function paisleyFigures(b: GeoBuilder, y0: number): void {
  const P = (x: number, y: number, z: number): V3 => [m(x), y0 + m(y), m(z)];
  const limb = (a: Pt, c: Pt, ra: number, rc: number, col = BRONZE): void => b.beam(P(...a), P(...c), m(ra), m(rc), col);
  const blk = (x: number, y: number, z: number, hx: number, hy: number, hz: number, col = BRONZE): void =>
    b.box(m(x - hx), y0 + m(y - hy), m(z - hz), m(x + hx), y0 + m(y + hy), m(z + hz), col, { faces: 'NESWT' });
  const T = (x: number, y: number, z: number, w: number, d: number): [number, number, number, number, number] => [m(x), y0 + m(y), m(z), m(w), m(d)];
  // Paisley
  blk(-0.12, 0.05, 0.25, 0.065, 0.05, 0.14);
  blk(0.13, 0.08, -0.15, 0.065, 0.05, 0.14);
  limb([-0.12, 0.08, 0.2], [-0.11, 1.0, 0.03], 0.085, 0.11);
  limb([0.13, 0.11, -0.12], [0.11, 1.0, -0.02], 0.085, 0.11);
  taper(b, T(0, 0.95, 0, 0.26, 0.15), T(0, 1.72, 0.07, 0.28, 0.15), BRONZE);
  limb([0, 1.7, 0.08], [0, 1.79, 0.1], 0.06, 0.06);
  b.cyl(0, m(0.12), y0 + m(1.77), y0 + m(2.05), m(0.115), m(0.1), 6, BRONZE);
  for (const s of [-1, 1]) {
    limb([s * 0.27, 1.62, 0.05], [s * 0.36, 1.25, -0.04], 0.07, 0.065);
    limb([s * 0.36, 1.25, -0.04], [s * 0.33, 1.08, -0.2], 0.065, 0.055);
  }
  // Hughes
  taper(b, T(0.02, 1.2, -0.3, 0.21, 0.13), T(0.03, 1.42, -0.3, 0.21, 0.13), BRONZE_LIT);
  taper(b, T(0.03, 1.4, -0.3, 0.2, 0.12), T(0.12, 1.98, -0.12, 0.21, 0.12), BRONZE_LIT);
  limb([0.18, 1.97, -0.08], [0.21, 2.05, -0.02], 0.055, 0.055, BRONZE_LIT);
  b.cyl(m(0.21), m(0.0), y0 + m(2.03), y0 + m(2.36), m(0.115), m(0.1), 6, BRONZE_LIT);
  limb([-0.08, 1.9, -0.2], [-0.18, 1.74, 0.1], 0.065, 0.06, BRONZE_LIT);
  limb([-0.18, 1.74, 0.1], [-0.05, 1.55, 0.2], 0.06, 0.05, BRONZE_LIT);
  limb([0.3, 1.88, -0.12], [0.34, 1.64, 0.1], 0.065, 0.06, BRONZE_LIT);
  limb([0.34, 1.64, 0.1], [0.2, 1.5, 0.19], 0.06, 0.05, BRONZE_LIT);
  for (const s of [-1, 1]) {
    limb([s * 0.16, 1.28, -0.3], [s * 0.38, 1.2, 0.02], 0.085, 0.075, BRONZE_LIT);
    limb([s * 0.38, 1.2, 0.02], [s * 0.42, 0.68, -0.04], 0.07, 0.06, BRONZE_LIT);
    blk(s * 0.43, 0.62, 0.02, 0.06, 0.06, 0.14, BRONZE_LIT);
  }
}

/** The Paisley statue on its black stone plinth, which carries no words here, under the store's canopy, facing east along the walk under it as in photo 29. */
function paisley(k: Build): void {
  const b = k.b, { x, z } = PAISLEY, p0 = m(0.98), p1 = m(1.1), p2 = m(1.16);
  b.moved(x, 0, z, -Math.PI / 2, () => {
    b.box(-m(0.62), 0, -m(0.5), m(0.62), p0, m(0.5), BLACK_STONE, { faces: 'NESWT' });
    b.box(-m(0.39), p0, -m(0.31), m(0.39), p1, m(0.31), BRONZE, { faces: 'NESWT' });
    b.box(-m(0.36), p1, -m(0.29), m(0.36), p2, m(0.29), BRONZE_LIT, { faces: 'NESWT' });
    paisleyFigures(b, p2);
  });
  k.lights.push({ x, z, r: 4, color: '#ffe6c2', k: 0.4 });
}

// ---------------------------------------------------------------------------
// Paisley Square
// ---------------------------------------------------------------------------

/** A tall lamp mast with a cluster of floodlights at its top, as on the square in photos 21 and 36. */
function mast(k: Build, x: number, z: number): void {
  const h = m(10.5);
  k.b.cyl(x, z, 0, h, 0.085, 0.055, 6, MAST, { cap: false });
  for (const [dx, dz] of [[0.22, 0.12], [-0.22, -0.12], [0.12, -0.22], [-0.12, 0.22]]) {
    k.b.box(x + dx - 0.09, h - 0.12, z + dz - 0.07, x + dx + 0.09, h + 0.04, z + dz + 0.07, MAST, { faces: 'NESWTB' });
  }
  k.glows.push({ x, y: h - 0.06, z, sx: 0.5, sy: 0.08, sz: 0.5, color: '#fff4dc' });
  k.lights.push({ x, z, r: 11, color: '#ffe9c8', k: 0.45 });
}

/** What stands on Paisley Square, sparingly: four lamp masts, two litter bins, and its street sign on the Main Stand's brick (photo 21). */
function square(k: Build): void {
  for (const [x, z] of [[-61, 56], [-50, 51.6], [-37.5, 58], [-64.5, 65]]) mast(k, x, z);
  for (const [x, z] of [[-52.4, 71.4], [-31.4, 70.5]]) {
    k.b.cyl(x, z, 0, m(0.95), m(0.3), m(0.3), 8, BIN);
    k.b.cyl(x, z, m(0.95), m(1.02), m(0.33), m(0.3), 8, BIN);
  }
  const sx = MAIN.x - m(52), sy = m(4.2);
  k.b.box(sx - 0.5, sy - 0.12, MAIN_END, sx + 0.5, sy + 0.12, MAIN_END + 0.05, WHITE, { faces: 'SEWTB' });
  k.sign('walton-square-sign', sx, sy, MAIN_END + 0.08, 0, 1, 0.2, 0.96);
}

// ---------------------------------------------------------------------------
// The file
// ---------------------------------------------------------------------------

/**
 * Where the club's crest goes on what this file builds, for the main builder
 * to draw: each a plain placeholder now, `h` tall, centred on (x, y, z) and
 * facing (nx, nz). The store's silver relief on its brick to the street; the
 * crest in the east leaf of the Paisley Gateway; and the crest on the red
 * board over the store's door on the square.
 */
export const CRESTS = [
  { id: 'store-front', x: CHAMPIONS.x - 0.5, y: m(2.45), z: STORE.z1 - 2.1 + 0.03, nx: 0, nz: 1, h: m(2.6) },
  // in the east leaf, which stands open: its face to the street now looks west, across the way in
  { id: 'gateway', x: GATEWAY.x + GATE.half - 0.06, y: m(1.52), z: RAIL_Z + m(0.77) - GATE.half, nx: -1, nz: 0, h: m(0.44) },
  { id: 'store-door', x: CHAMPIONS.x + m(6.5) + 4.95 + 1.3, y: m(3.3), z: STORE.z0 - 0.15, nx: 0, nz: -1, h: m(0.54) },
];

export const WALTON: ModelFile = {
  name: 'walton',
  lots: ['store', 'albert'],
  things: ['shankly-statue', 'paisley-gateway', 'museum', 'paisley-statue', 'champions-wall'],
  signs: SIGNS,
  build(k: Build): void {
    const t0 = k.b.triangles;
    paving(k);
    railings(k);
    gateway(k);
    flagpoles(k.b);
    shankly(k);
    museumDoor(k);
    albert(k);
    store(k);
    champions(k);
    paisley(k);
    square(k);
    console.info(`Anfield: walton.ts built ${k.b.triangles - t0} triangles.`);
  },
};
