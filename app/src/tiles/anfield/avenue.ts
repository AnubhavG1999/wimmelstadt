// 97 Avenue behind the Main Stand, with the Men Who Built Anfield and the
// John Houlding bust; the players' entrance and the service yard in front of
// it; Anfield Road behind the Anfield Road Stand, and the strip of Stanley
// Park behind its railings; the Shankly Gates at the car park's north
// entrance; and the Great Eastern flagpole in the south corner.
//
// What each looks like is from anfield-the-stadium.md, sections 5 and 6, and
// anfield-the-kop-and-the-crest.md, section 4, checked against the
// photographs in references/anfield/stadium/ (16, 19, 20, 25, 26, 30, 35, 44
// and the aerials 03 and 04) and in references/anfield/kop-and-crest/ (17
// and 18). Where the task and the photographs disagreed, the photographs were
// followed:
// - The players' entrance is not in the face of the brick block that carries
//   the crest. At the foot of that face is the turnstile block lettered S,
//   with a sign that points up the broad stair to block T on the podium; the
//   players' entrance is the roller door in the podium's north wall, west of
//   the stair (16, 19 and 04).
// - The Shankly Gates' lettering stands on a straight bar that rests on the
//   piers' caps; only the scrollwork over it rises, to the badge (26, 17).
//   The opening is 4.4 m wide, from the people beside the piers in 18.
// - Stanley Park's edge has hedges in places as well as railings (25, 04).
//
// The memorials along these places are drawn in memorials.ts, and nothing in
// this file stands or lies within 4 units of them.

import * as THREE from 'three';
import { interior, rng, type GeoBuilder, type V3 } from '../../engine/geo';
import { area, LAWN, rect, type Flags } from '../../engine/ground';
import { clearOfStreets } from '../../engine/roads';
import { face3, slab } from '../../engine/shapes';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import type { ModelFile } from './models';
import { AREAS, STANDS, THINGS, m } from './plan';
import { BRICK, BRICK_DARK, CONCRETE, RED_FRAME, STEEL_DARK } from './standkit';

// ---------------------------------------------------------------------------
// Where things are, from the plan
// ---------------------------------------------------------------------------

const thing = (id: string) => THINGS.find((t) => t.id === id)!;
const areaOf = (id: string) => AREAS.find((a) => a.id === id)!;
const standOf = (id: string) => STANDS.find((s) => s.id === id)!;

const AV = areaOf('avenue'), YARD = areaOf('yard'), ROAD = areaOf('anfield-road'), PARK = areaOf('stanley-park');
const CORNER = areaOf('south-corner'), CARS = areaOf('car-park');
const MAIN = standOf('main'), AR = standOf('anfield-road'), KOP = standOf('kop');

/**
 * The Main Stand's back as stands.ts builds it, in the board's coordinates: the
 * podium deck along the avenue, m(4) high, and the red-brick block at its north
 * end, whose north face carries the crest. If stands.ts moves them, these move.
 */
const PODIUM = { x0: MAIN.x1 - m(69), z0: MAIN.z0 + m(8), top: m(4) };
const NORTH_BLOCK = { x0: MAIN.x1 - m(57), x1: MAIN.x1 - m(28), z: MAIN.z0 + m(1) };
/** The foot of the podium's long red-walled stair, where it comes out onto the avenue at the stand's middle (stand-main.ts). */
const RED_STAIRS = { x0: MAIN.x1 - m(69), z0: (MAIN.z0 + MAIN.z1) / 2, z1: (MAIN.z0 + MAIN.z1) / 2 + 1.4 };
/** The Anfield Road Stand's back wall, and its east end, as stands.ts builds them. */
const AR_BACK = AR.z1 - m(62.5), AR_EAST = AR.x1 - m(1);
/** The Kop's east end, as built. */
const KOP_EAST = KOP.x1 - m(1);

/** The memorials, drawn with care elsewhere: nothing here comes within 4 units of them. */
const CLEAR = 4;
const MEMORIALS = ['hillsborough', 'forever-20', 'forever-bound'].map(thing);
interface Box { x0: number; z0: number; x1: number; z1: number }
const HOLES: Box[] = MEMORIALS.map((t) => ({ x0: t.x - CLEAR, z0: t.z - CLEAR, x1: t.x + CLEAR, z1: t.z + CLEAR }));
/** Whether something that reaches `r` round (x, z) keeps clear of every memorial. */
const clearOfMemorials = (x: number, z: number, r = 0): boolean => MEMORIALS.every((t) => Math.abs(x - t.x) >= CLEAR + r || Math.abs(z - t.z) >= CLEAR + r);

// ---------------------------------------------------------------------------
// Colours. The brick, the red and the steel are the stands' own.
// ---------------------------------------------------------------------------

const PAVER = 0xa8705c, PAVER_GREY = 0x7f8287, PIT_LINE = 0xc3c5c6, PIT = 0x4c4e51, PAD = 0x92959a, ENGRAVED = 0xb9bbbc;
const ROAD_PAVING = 0xc4b4a2, PARK_PATH = 0x67696e;
const KERB = 0x9d9e9c, SOIL = 0x4d3b2b, BOX_A = 0x3e6c3a, BOX_B = 0x52803f, GRASSES = 0xb3a56a, HEDGE = 0x3a6236, SHRUB = 0x4a7a40;
const TIMBER = 0xa67d55, IRON = 0x4f535a, IRON_DARK = 0x3b3e44;
const GRANITE = 0x2e2f33, BRONZE = 0x7a5436, BRONZE_LIGHT = 0x9a7150, STONE = 0xd0cdc5;
const STEEL_POST = 0xb6babf, LAMP_DARK = 0x2f3237, LAMP_GREY = 0x7d8288;
const PIER = 0x86493b, CAP = 0xe4e0d6, GOLD = 0xd4a93c, MAST = 0xf2f1ec;
const DOOR = 0x44484e, LOUVRE = 0x6f747a, GREY_DOOR = 0x80868d, TURNSTILE = 0xa8121b, RECESS = 0xcf2129;

const SERIF = "Georgia, 'Times New Roman', serif", SANS = "Arial, 'Helvetica Neue', sans-serif";
const GOLD_CSS = '#d4a93c', GOLD_LIGHT = '#efd27a', GOLD_DEEP = '#a17a26', IRON_CSS = '#41454b';

// ---------------------------------------------------------------------------
// The signs: lettering on plain boards, drawn here
// ---------------------------------------------------------------------------

/** Text fitted to a width, centred on (x, y). */
function words(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, px: number, font: string, fill: string, weight = 'bold'): void {
  let size = px;
  ctx.font = `${weight} ${size}px ${font}`;
  while (ctx.measureText(s).width > maxW && size > 4) ctx.font = `${weight} ${--size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

const board = (id: string, size: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): SignDef =>
  ({ id, lines: [''], color: '#000000', aspect: size[0] / size[1], kind: 'board', real: true, size, paint: (ctx, _s, w, h) => paint(ctx, w, h) });

/**
 * The Men Who Built Anfield, in the order they stand, which is the order of
 * their years: Commons says the plinths run so from left to right, read from
 * the walk, and Gerrard's stands at the north end (19). Each front carries a
 * name and a line in red, as Gerrard's does in photograph 44, and no quotation.
 * The years are those the research confirms; for Scott and Liddell its sources
 * disagree on the years, so their line says only what they were.
 */
const MEN = [
  { id: 'scott', name: 'ELISHA SCOTT', line: 'LFC PLAYER' },
  { id: 'liddell', name: 'BILLY LIDDELL', line: 'LFC PLAYER' },
  { id: 'shankly', name: 'BILL SHANKLY', line: 'LFC MANAGER 1959 TO 1974' },
  { id: 'paisley', name: 'BOB PAISLEY', line: 'LFC MANAGER 1974 TO 1983' },
  { id: 'dalglish', name: 'KENNY DALGLISH', line: 'LFC PLAYER 1977 TO 1990' },
  { id: 'barnes', name: 'JOHN BARNES', line: 'LFC PLAYER 1987 TO 1997' },
  { id: 'gerrard', name: 'STEVEN GERRARD', line: 'LFC PLAYER 1998 TO 2015' },
];

const SIGNS: SignDef[] = [
  ...MEN.map((p) => board(`avenue-men-${p.id}`, [220, 56], (ctx, w, h) => {
    ctx.fillStyle = '#18191c';
    ctx.fillRect(0, 0, w, h);
    words(ctx, p.name, w / 2, h * 0.36, w * 0.86, h * 0.4, SERIF, '#f4f2ec');
    words(ctx, p.line, w / 2, h * 0.76, w * 0.8, h * 0.24, SANS, '#d8262f');
  })),
  board('avenue-players', [300, 30], (ctx, w, h) => {
    ctx.fillStyle = '#8b9097';
    ctx.fillRect(0, 0, w, h);
    words(ctx, 'PLAYERS ENTRANCE', w / 2, h * 0.54, w * 0.8, h * 0.66, SANS, '#ffffff');
  }),
  board('avenue-turnstile-t', [180, 72], (ctx, w, h) => {
    ctx.fillStyle = '#cf1f28';
    ctx.fillRect(0, 0, w, h);
    words(ctx, "TURNSTILE BLOCK 'T'", w / 2, h * 0.27, w * 0.88, h * 0.28, SANS, '#ffffff');
    // an arrow to the reader's right: up the stair, to block T on the podium
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = h * 0.08;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.7);
    ctx.lineTo(w * 0.66, h * 0.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.74, h * 0.6);
    ctx.lineTo(w * 0.62, h * 0.5);
    ctx.lineTo(w * 0.66, h * 0.74);
    ctx.closePath();
    ctx.fill();
  }),
  board('avenue-s', [40, 56], (ctx, w, h) => {
    ctx.fillStyle = '#cf2129';
    ctx.fillRect(0, 0, w, h);
    ctx.font = `bold ${h * 0.92}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7d8187';
    ctx.strokeText('S', w / 2, h * 0.55);
    ctx.fillStyle = '#e8ebee';
    ctx.fillText('S', w / 2, h * 0.55);
  }),
  board('avenue-97', [100, 34], (ctx, w, h) => {
    ctx.fillStyle = '#f4f4f0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    words(ctx, '97 AVENUE', w / 2, h * 0.53, w * 0.8, h * 0.5, SANS, '#1d1d1d');
  }),
  board('avenue-great-eastern', [112, 84], (ctx, w, h) => {
    ctx.fillStyle = '#141518';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, w, h * 0.16);
    words(ctx, 'SS Great', w / 2, h * 0.36, w * 0.84, h * 0.2, SANS, '#ffffff');
    words(ctx, 'Eastern', w / 2, h * 0.58, w * 0.84, h * 0.2, SANS, '#ffffff');
    words(ctx, 'Flagpole', w / 2, h * 0.8, w * 0.84, h * 0.2, SANS, '#ffffff');
  }),
];

// ---------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------

/** A rectangle less every square it must keep clear of, as rectangles. */
function less(r: Box, holes: Box[]): Box[] {
  let out = [r];
  for (const h of holes) {
    const next: Box[] = [];
    for (const p of out) {
      if (h.x1 <= p.x0 || h.x0 >= p.x1 || h.z1 <= p.z0 || h.z0 >= p.z1) {
        next.push(p);
        continue;
      }
      if (h.x0 > p.x0) next.push({ x0: p.x0, z0: p.z0, x1: h.x0, z1: p.z1 });
      if (h.x1 < p.x1) next.push({ x0: h.x1, z0: p.z0, x1: p.x1, z1: p.z1 });
      const x0 = Math.max(p.x0, h.x0), x1 = Math.min(p.x1, h.x1);
      if (h.z0 > p.z0) next.push({ x0, z0: p.z0, x1, z1: h.z0 });
      if (h.z1 < p.z1) next.push({ x0, z0: h.z1, x1, z1: p.z1 });
    }
    out = next;
  }
  return out.filter((p) => p.x1 - p.x0 > 0.01 && p.z1 - p.z0 > 0.01);
}

/** Paving laid over the plan's own, at `y`, with a hole round each memorial. */
function pave(k: Build, r: Box, color: number, y: number, flags?: Flags): void {
  for (const p of less(r, HOLES)) area(k, rect(p.x0, p.z0, p.x1, p.z1), color, y, flags);
}

/** A steel bollard with a red band near its top, as along the Main Stand's north end (16). */
function bollard(b: GeoBuilder, x: number, z: number): void {
  const r = m(0.1), h = m(0.95);
  b.cyl(x, z, 0, h, r, r, 6, STEEL_POST);
  b.cyl(x, z, h * 0.72, h * 0.84, r + 0.008, r + 0.008, 6, RED_FRAME, { cap: false });
}

/** A bench of timber slats on dark iron legs, `len` long, facing the way (−sin yaw, cos yaw) points. */
function bench(b: GeoBuilder, x: number, z: number, yaw: number, len = m(1.8), back = true): void {
  const h = m(0.45), d = m(0.46) / 2, L = len / 2;
  b.moved(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) b.box(s * (L - m(0.14)) - m(0.04), 0, -d, s * (L - m(0.14)) + m(0.04), h - m(0.06), d, IRON_DARK, { faces: 'NESW' });
    b.box(-L, h - m(0.06), -d, L, h, d, TIMBER, { faces: 'NESWTB' });
    if (back) b.box(-L, h + m(0.1), -d - m(0.05), L, h + m(0.42), -d, TIMBER, { faces: 'NESWTB' });
  });
}

/**
 * Railings along x at z, from x0 to x1: a rail at the foot and one at the top,
 * a post every `post`, and between them bars every `bar`, each a thin flat bar
 * seen from either side. Thin bars come out dark, so they are painted lighter
 * than black.
 */
function railsX(b: GeoBuilder, x0: number, x1: number, z: number, y0: number, h: number, post: number, bar: number, color = IRON, t = m(0.022)): void {
  b.beam([x0, y0 + h, z], [x1, y0 + h, z], t * 1.4, t * 1.4, color);
  b.beam([x0, y0 + m(0.1), z], [x1, y0 + m(0.1), z], t * 1.2, t * 1.2, color);
  const n = Math.max(1, Math.round((x1 - x0) / post));
  const posts: number[] = [];
  for (let i = 0; i <= n; i++) posts.push(x0 + ((x1 - x0) * i) / n);
  for (const x of posts) b.box(x - t * 2, y0, z - t * 2, x + t * 2, y0 + h + t * 3, z + t * 2, color, { faces: 'NESWT' });
  const nb = Math.round((x1 - x0) / bar);
  for (let i = 1; i < nb; i++) {
    const x = x0 + ((x1 - x0) * i) / nb;
    if (posts.some((p) => Math.abs(p - x) < t * 4)) continue;
    b.box(x - t, y0, z - t * 0.8, x + t, y0 + h, z + t * 0.8, color, { faces: 'NS' });
  }
}

/** The same along z, at x. */
function railsZ(b: GeoBuilder, z0: number, z1: number, x: number, y0: number, h: number, post: number, bar: number, color = IRON, t = m(0.022)): void {
  b.beam([x, y0 + h, z0], [x, y0 + h, z1], t * 1.4, t * 1.4, color);
  b.beam([x, y0 + m(0.1), z0], [x, y0 + m(0.1), z1], t * 1.2, t * 1.2, color);
  const n = Math.max(1, Math.round((z1 - z0) / post));
  const posts: number[] = [];
  for (let i = 0; i <= n; i++) posts.push(z0 + ((z1 - z0) * i) / n);
  for (const z of posts) b.box(x - t * 2, y0, z - t * 2, x + t * 2, y0 + h + t * 3, z + t * 2, color, { faces: 'NESWT' });
  const nb = Math.round((z1 - z0) / bar);
  for (let i = 1; i < nb; i++) {
    const z = z0 + ((z1 - z0) * i) / nb;
    if (posts.some((p) => Math.abs(p - z) < t * 4)) continue;
    b.box(x - t * 0.8, y0, z - t, x + t * 0.8, y0 + h, z + t, color, { faces: 'EW' });
  }
}

/** A railing of horizontal bars on posts, as along the podium's edge (16): `bars` rails one over another. */
function guardX(b: GeoBuilder, x0: number, x1: number, z: number, y0: number, color = STEEL_DARK, bars = 3): void {
  const h = m(1.1), t = m(0.03);
  for (let i = 1; i <= bars; i++) {
    const y = y0 + (h * i) / bars;
    b.beam([x0, y, z], [x1, y, z], t, t, color);
  }
  const n = Math.max(1, Math.round((x1 - x0) / m(2)));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    b.beam([x, y0, z], [x, y0 + h, z], t * 1.3, t * 1.3, color);
  }
}

/**
 * A picture cut out of its canvas, with nothing round it, hung upright,
 * `height` tall, centred on (x, y, z) and facing the way (nx, nz) points:
 * wrought iron and gilded lettering, with the sky showing between them. It
 * shows from its front only; `mirror` draws it as its back is seen. The
 * engine's signs are opaque boards, so this is the tile's own, as `decal` in
 * marks.ts is.
 */
function cutout(k: Build, px: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, x: number, y: number, z: number, nx: number, nz: number, height: number, mirror = false): void {
  const canvas = document.createElement('canvas');
  canvas.width = px[0];
  canvas.height = px[1];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (mirror) {
    ctx.translate(px[0], 0);
    ctx.scale(-1, 1);
  }
  draw(ctx, px[0], px[1]);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry((height * px[0]) / px[1], height),
    new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3, toneMapped: false }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = Math.atan2(nx, nz);
  k.group.add(mesh);
}

/** A scroll: a spiral of `turns` turns round (cx, cy), from radius r inwards, starting at angle a0, the way `dir` says. */
function curl(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a0: number, turns: number, dir: number): void {
  ctx.beginPath();
  const n = Math.max(8, Math.ceil(turns * 28));
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + dir * t * turns * Math.PI * 2, rr = r * (1 - 0.72 * t);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
}

/** A gilded leaf: a teardrop from (x0, y0) to its tip at (x1, y1), `w` wide. */
function leaf(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number): void {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(x0 + dx * 0.45 + nx, y0 + dy * 0.45 + ny, x1, y1);
  ctx.quadraticCurveTo(x0 + dx * 0.45 - nx, y0 + dy * 0.45 - ny, x0, y0);
  ctx.fill();
}

/** A fleur-de-lis, gilded, standing on (x, y), `h` tall. */
function fleur(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  leaf(ctx, x, y - h * 0.3, x, y - h, h * 0.22);
  leaf(ctx, x, y - h * 0.35, x - h * 0.42, y - h * 0.62, h * 0.14);
  leaf(ctx, x, y - h * 0.35, x + h * 0.42, y - h * 0.62, h * 0.14);
  ctx.fillRect(x - h * 0.3, y - h * 0.32, h * 0.6, h * 0.1);
}

// ---------------------------------------------------------------------------
// The Shankly Gates' ironwork, as it is drawn on its canvases
// ---------------------------------------------------------------------------

/** Sizes of the gates in metres, from photograph 26 with the opening 4.4 m wide. */
const GATE = {
  /** Half the opening between the piers, and half a pier. */
  half: 2.2, pier: 0.45,
  /** The piers' brick, and the stone cap over it. */
  pierTop: 4.0, capTop: 4.16,
  /** The leaves: their rails, and the bars between the side panels of scrolls. */
  rails: [0.1, 1.08, 1.25, 3.55, 3.72], barsTo: 1.76, bar: 0.135,
  /** The overthrow: its two bars with the lettering between, the post up to the badge, and the badge. */
  low: 4.165, high: 4.47, badge0: 5.01, badge1: 5.44, finial: 5.53,
};

/** The overthrow's canvas spans 5.6 m and runs from 4.08 m to 5.064 m above the pavement. */
const OT = { w: 5.6, y0: 4.08, y1: 5.064 };

/**
 * The overthrow as photograph 26 shows it from Anfield Road: YOU'LL NEVER WALK
 * ALONE in gilded capitals between its two bars (which are built), and over
 * them a band of scrolls with urns and fleurs-de-lis, a saltire and a thistle in
 * two rings either side of the post that carries the badge, gilded acanthus
 * sweeping out from them, and a scroll with a gilded leaf over each pier.
 */
function drawOverthrow(ctx: CanvasRenderingContext2D, W: number): void {
  const K = W / OT.w;
  const X = (x: number): number => W / 2 + x * K, Y = (y: number): number => (OT.y1 - y) * K;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // the lettering, its feet on the lower bar and its tops under the upper one
  const capH = 0.235 * K, txt = "YOU'LL NEVER WALK ALONE";
  ctx.save();
  ctx.font = `bold ${capH / 0.7}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const sx = (4.22 * K) / ctx.measureText(txt).width;
  ctx.translate(X(0), Y(4.2));
  ctx.scale(sx, 1);
  const g = ctx.createLinearGradient(0, -capH, 0, 0);
  g.addColorStop(0, GOLD_LIGHT);
  g.addColorStop(1, GOLD_DEEP);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#5a4519';
  ctx.strokeText(txt, 0, 0);
  ctx.fillStyle = g;
  ctx.fillText(txt, 0, 0);
  ctx.restore();

  for (const s of [-1, 1]) {
    ctx.strokeStyle = IRON_CSS;
    ctx.lineWidth = 0.026 * K;
    // the band of scrolls along the upper bar, from the rings out to the end of the lettering
    for (let u = 0.4; u < 2.12; u += 0.19) {
      const up = Math.round((u - 0.4) / 0.19) % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(X(s * u), Y(4.47));
      ctx.quadraticCurveTo(X(s * (u + 0.05)), Y(up ? 4.66 : 4.56), X(s * (u + 0.12)), Y(up ? 4.62 : 4.52));
      ctx.stroke();
      curl(ctx, X(s * (u + 0.1)), Y(up ? 4.6 : 4.54), 0.045 * K, s > 0 ? Math.PI : 0, 1.2, up ? s : -s);
    }
    ctx.beginPath();
    ctx.moveTo(X(s * 0.38), Y(4.62));
    ctx.bezierCurveTo(X(s * 0.8), Y(4.72), X(s * 1.3), Y(4.58), X(s * 2.15), Y(4.6));
    ctx.stroke();
    // an urn over the lettering, and a fleur-de-lis on it
    ctx.beginPath();
    ctx.moveTo(X(s * 1.71), Y(4.74));
    ctx.lineTo(X(s * 1.71), Y(4.6));
    ctx.quadraticCurveTo(X(s * 1.8), Y(4.5), X(s * 1.89), Y(4.6));
    ctx.lineTo(X(s * 1.89), Y(4.74));
    ctx.stroke();
    curl(ctx, X(s * 1.67), Y(4.72), 0.035 * K, 0, 1, s);
    curl(ctx, X(s * 1.93), Y(4.72), 0.035 * K, Math.PI, 1, -s);
    // a post with a fleur-de-lis between the rings and the urn
    ctx.beginPath();
    ctx.moveTo(X(s * 0.9), Y(4.47));
    ctx.lineTo(X(s * 0.9), Y(4.73));
    ctx.stroke();
    // the scrolls that frame the acanthus
    curl(ctx, X(s * 0.44), Y(4.86), 0.075 * K, s > 0 ? 0 : Math.PI, 1.3, -s);
    curl(ctx, X(s * 0.72), Y(4.7), 0.06 * K, Math.PI / 2, 1.2, s);
    ctx.beginPath();
    ctx.moveTo(X(s * 0.06), Y(4.95));
    ctx.bezierCurveTo(X(s * 0.3), Y(5.02), X(s * 0.62), Y(4.96), X(s * 0.74), Y(4.78));
    ctx.stroke();
    // the scroll over the pier, beyond the end of the lettering
    ctx.beginPath();
    ctx.moveTo(X(s * 2.2), Y(4.47));
    ctx.bezierCurveTo(X(s * 2.36), Y(4.58), X(s * 2.6), Y(4.56), X(s * 2.62), Y(4.4));
    ctx.stroke();
    curl(ctx, X(s * 2.5), Y(4.38), 0.11 * K, s > 0 ? 0 : Math.PI, 1.1, -s);
    // the ring either side of the post
    ctx.lineWidth = 0.03 * K;
    ctx.beginPath();
    ctx.ellipse(X(s * 0.17), Y(4.68), 0.14 * K, 0.17 * K, 0, 0, Math.PI * 2);
    ctx.stroke();

    // gilding: the acanthus, the fleurs-de-lis and the leaves on the scrolls
    ctx.fillStyle = GOLD_CSS;
    leaf(ctx, X(s * 0.12), Y(4.82), X(s * 0.56), Y(5.03), 0.06 * K);
    leaf(ctx, X(s * 0.36), Y(4.9), X(s * 0.78), Y(4.88), 0.055 * K);
    leaf(ctx, X(s * 0.46), Y(4.78), X(s * 0.8), Y(4.62), 0.05 * K);
    leaf(ctx, X(s * 0.3), Y(4.56), X(s * 0.62), Y(4.66), 0.04 * K);
    fleur(ctx, X(s * 1.8), Y(4.74), 0.13 * K);
    fleur(ctx, X(s * 0.9), Y(4.73), 0.1 * K);
    for (let u = 0.55; u < 2.1; u += 0.38) leaf(ctx, X(s * u), Y(4.6), X(s * (u + 0.1)), Y(4.7), 0.022 * K);
    leaf(ctx, X(s * 2.42), Y(4.52), X(s * 2.74), Y(4.58), 0.06 * K);
    leaf(ctx, X(s * 2.56), Y(4.46), X(s * 2.72), Y(4.27), 0.045 * K);
  }

  // in the rings: the saltire on the left as Anfield Road sees it, and the thistle on the right
  ctx.lineWidth = 0.032 * K;
  ctx.strokeStyle = '#f3f2ec';
  ctx.beginPath();
  ctx.moveTo(X(-0.26), Y(4.79));
  ctx.lineTo(X(-0.08), Y(4.57));
  ctx.moveTo(X(-0.08), Y(4.79));
  ctx.lineTo(X(-0.26), Y(4.57));
  ctx.stroke();
  ctx.strokeStyle = '#3f8a48';
  ctx.fillStyle = '#3f8a48';
  ctx.lineWidth = 0.018 * K;
  ctx.beginPath();
  ctx.moveTo(X(0.17), Y(4.54));
  ctx.lineTo(X(0.17), Y(4.74));
  ctx.stroke();
  leaf(ctx, X(0.17), Y(4.6), X(0.25), Y(4.68), 0.025 * K);
  leaf(ctx, X(0.17), Y(4.62), X(0.09), Y(4.7), 0.025 * K);
  ctx.beginPath();
  ctx.ellipse(X(0.17), Y(4.76), 0.035 * K, 0.04 * K, 0, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, X(0.17), Y(4.78), X(0.17), Y(4.84), 0.025 * K);
}

/**
 * The leaves' scrollwork, which the bars run between: a band of rings along
 * the top, a band of S-scrolls a metre up with gilded tips, and a column of
 * S-scrolls down the outer edge of each leaf with a gilded boss in it (26).
 */
function drawLeaves(ctx: CanvasRenderingContext2D, W: number): void {
  const K = W / (GATE.half * 2);
  const X = (x: number): number => W / 2 + x * K, Y = (y: number): number => (3.75 - y) * K;
  ctx.lineCap = 'round';
  ctx.strokeStyle = IRON_CSS;
  for (const s of [-1, 1]) {
    ctx.lineWidth = 0.02 * K;
    for (let u = 0.1; u < 2.15; u += 0.14) {
      ctx.beginPath();
      ctx.arc(X(s * u), Y(3.635), 0.058 * K, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let u = 0.12; u < 1.75; u += 0.27) {
      ctx.beginPath();
      ctx.moveTo(X(s * u), Y(1.1));
      ctx.bezierCurveTo(X(s * (u + 0.2)), Y(1.1), X(s * u), Y(1.23), X(s * (u + 0.2)), Y(1.23));
      ctx.stroke();
      curl(ctx, X(s * (u + 0.02)), Y(1.14), 0.04 * K, Math.PI / 2, 1, s);
      curl(ctx, X(s * (u + 0.18)), Y(1.19), 0.04 * K, -Math.PI / 2, 1, s);
    }
    for (let y = 1.3; y < 3.5; y += 0.31) {
      curl(ctx, X(s * 1.93), Y(y + 0.08), 0.085 * K, 0, 1.3, s);
      curl(ctx, X(s * 2.03), Y(y + 0.23), 0.085 * K, Math.PI, 1.3, s);
    }
    ctx.fillStyle = GOLD_CSS;
    for (let u = 0.3; u < 1.75; u += 0.54) leaf(ctx, X(s * u), Y(1.16), X(s * (u + 0.06)), Y(1.22), 0.02 * K);
    ctx.beginPath();
    ctx.ellipse(X(s * 1.98), Y(2.42), 0.07 * K, 0.1 * K, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// 97 Avenue
// ---------------------------------------------------------------------------

/**
 * Across the avenue, from the podium out to the road (20, 03): a strip of red
 * block paving with raised planters along the podium's foot, the broad red walk,
 * a band of grey paving with a row of young trees in square pits, the
 * plinths and the lamp columns, and a lawn with a hedge along the road.
 */
const WALK = AV.x1 - 3.4, BAND = AV.x1 - 7.6, LAWN_X = AV.x1 - 11.2, HEDGE_X = AV.x0 + 0.6;
/** Where the band and the lawn end at the south, where the avenue opens into Paisley Square. */
const BAND_END = 58, LAWN_END = 56;
/** Along the grey band: the row of trees and the lamp columns in its outer half, the plinths in its inner half, facing the walk. */
const TREE_X = LAWN_X + 1.0, LAMP_X = LAWN_X + 0.45, MEN_X = BAND - 1.0;

/** A raised planter of grey stone with clipped box and grasses, and a timber seat along its outer side (20). */
function planter(k: Build, r: () => number, x0: number, z0: number, x1: number, z1: number, tree: boolean): void {
  const b = k.b, h = m(0.5);
  b.box(x0, 0, z0, x1, h, z1, KERB, { top: SOIL });
  for (let i = 0; i < 5; i++) {
    const s = m(0.24 + r() * 0.14), cx = x0 + 0.3 + r() * (x1 - x0 - 0.6), cz = z0 + 0.3 + r() * (z1 - z0 - 0.6);
    b.box(cx - s, h, cz - s, cx + s, h + s * (1.4 + r() * 0.5), cz + s, i % 2 ? BOX_A : BOX_B);
  }
  for (let i = 0; i < 3; i++) {
    const cx = x0 + 0.3 + r() * (x1 - x0 - 0.6), cz = z0 + 0.3 + r() * (z1 - z0 - 0.6);
    b.cyl(cx, cz, h, h + m(0.55 + r() * 0.2), m(0.24), m(0.05), 5, GRASSES, { cap: false });
  }
  const zc = (z0 + z1) / 2;
  b.box(x0 - m(0.04), h, zc - m(0.95), x0 + m(0.42), h + m(0.07), zc + m(0.95), TIMBER, { faces: 'NESWT' });
  if (tree) k.tree((x0 + x1) / 2 + 0.2, zc + (z1 - z0) * 0.2, 0.42);
}

/** One of the Men Who Built Anfield: a block of black granite with a sloping top, its name and its line on the front (44). */
function plinth(k: Build, x: number, z: number, id: string): void {
  const b = k.b, L = m(1.6) / 2, D = m(0.55) / 2, hf = m(0.42), hb = m(0.56);
  const xf = x + D, xb = x - D;
  // the engraved stones it stands among, and the band in front lettered THE MEN WHO BUILT ANFIELD
  area(k, rect(xb - m(0.5), z - L - m(0.6), xf + m(0.2), z + L + m(0.6)), PAD, 0.065, { size: m(0.45), bond: 0.5 });
  area(k, rect(xf + m(0.2), z - L, xf + m(0.62), z + L), ENGRAVED, 0.065);
  b.quad([xf, 0, z + L], [xf, 0, z - L], [xf, hf, z - L], [xf, hf, z + L], [1, 0, 0], GRANITE);
  b.quad([xb, 0, z - L], [xb, 0, z + L], [xb, hb, z + L], [xb, hb, z - L], [-1, 0, 0], GRANITE);
  const tl = Math.hypot(xf - xb, hb - hf);
  b.quad([xf, hf, z + L], [xf, hf, z - L], [xb, hb, z - L], [xb, hb, z + L], [(hb - hf) / tl, (xf - xb) / tl, 0], 0x3a3b40);
  for (const [zz, nz] of [[z - L, -1], [z + L, 1]] as const) b.quad([xf, 0, zz], [xb, 0, zz], [xb, hb, zz], [xf, hf, zz], [0, 0, nz], GRANITE);
  k.sign(`avenue-men-${id}`, xf + 0.012, hf * 0.5, z, 1, 0, hf * 0.74, L * 1.9);
}

/**
 * John Houlding, the club's founder: a bronze bust in his mayoral robes on a
 * tall tapered bronze plinth, dark at its foot, on a block of pale granite, in
 * a bed of grasses at the south end of the avenue (30). He looks along the walk.
 */
function houlding(k: Build): void {
  const b = k.b, t = thing('houlding'), x = t.x, z = t.z;
  // the granite square it stands on, and its block
  b.box(x - m(1.4), 0, z - m(1.4), x + m(1.4), 0.06, z + m(1.4), STONE, { faces: 'NESWT' });
  b.box(x - m(0.7), 0.06, z - m(0.7), x + m(0.7), 0.06 + m(0.28), z + m(0.7), STONE, { faces: 'NESWT' });
  // the plinth, in two tones as the bronze darkens towards its foot
  const y0 = 0.06 + m(0.28), y1 = y0 + m(1.85), mid = y0 + m(0.95);
  const w0 = m(0.48), w1 = m(0.31), wm = w0 + ((w1 - w0) * (mid - y0)) / (y1 - y0);
  b.cyl(x, z, y0, mid, w0 * Math.SQRT2, wm * Math.SQRT2, 4, 0x5f4330, { phase: Math.PI / 4, cap: false });
  b.cyl(x, z, mid, y1, wm * Math.SQRT2, w1 * Math.SQRT2, 4, BRONZE, { phase: Math.PI / 4 });
  // the bust: his robes and chain over his shoulders, his head and his beard, looking east along the walk
  b.box(x - m(0.2), y1, z - m(0.38), x + m(0.18), y1 + m(0.34), z + m(0.38), BRONZE_LIGHT, { faces: 'NESWT' });
  b.box(x - m(0.18), y1 + m(0.34), z - m(0.3), x + m(0.14), y1 + m(0.46), z + m(0.3), BRONZE_LIGHT, { faces: 'NESWT' });
  b.box(x + m(0.181), y1 + m(0.1), z - m(0.2), x + m(0.19), y1 + m(0.32), z + m(0.2), 0xc9a25a, { faces: 'E' });
  b.cyl(x, z, y1 + m(0.46), y1 + m(0.56), m(0.09), m(0.09), 6, BRONZE_LIGHT, { cap: false });
  const hy = y1 + m(0.54);
  for (const [r0, ya, r1, yb] of [[0.1, 0, 0.13, 0.08], [0.13, 0.08, 0.13, 0.2], [0.13, 0.2, 0.1, 0.28], [0.1, 0.28, 0.02, 0.32]]) {
    b.cyl(x, z, hy + m(ya), hy + m(yb), m(r0), m(r1), 6, BRONZE_LIGHT, { cap: yb === 0.32 ? BRONZE_LIGHT : false });
  }
  b.box(x + m(0.05), hy - m(0.04), z - m(0.08), x + m(0.15), hy + m(0.1), z + m(0.08), BRONZE_LIGHT, { faces: 'NESWT' });
  // the bed behind him, between the lawn and the hedge: grasses, irises and lady's mantle
  const r = rng(0x4011d);
  area(k, rect(HEDGE_X + 0.15, z - 3.4, x - m(1.6), z + 3.4), SOIL, 0.055);
  for (let i = 0; i < 16; i++) {
    const px = HEDGE_X + 0.4 + r() * (x - m(1.6) - HEDGE_X - 0.7), pz = z - 3.1 + r() * 6.2;
    const kind = r();
    if (kind < 0.45) b.cyl(px, pz, 0.05, m(0.7 + r() * 0.4), m(0.3), m(0.06), 5, GRASSES, { cap: false });
    else if (kind < 0.75) b.cyl(px, pz, 0.05, m(0.6 + r() * 0.3), m(0.16), m(0.03), 4, 0x4f8a43, { cap: false });
    else b.cyl(px, pz, 0.05, m(0.35), m(0.32), m(0.22), 6, 0x9cbf55);
  }
  k.lights.push({ x: x + 1.2, z, r: 3, color: '#ffe6c4', k: 0.35 });
}

/** A lamp column of the avenue (19): a tall black pole with a crossbar of floodlights at its top. */
function avenueLamp(k: Build, x: number, z: number): void {
  const b = k.b, h = m(10);
  b.cyl(x, z, 0, h, m(0.13), m(0.08), 6, LAMP_DARK, { cap: false });
  b.box(x - m(0.08), h - m(0.05), z - m(0.55), x + m(0.08), h + m(0.08), z + m(0.55), LAMP_DARK, { faces: 'NESWTB' });
  for (const dz of [-0.5, 0, 0.5]) b.box(x - m(0.2) + (dz ? 0 : m(0.15)), h - m(0.3), z + m(dz) - m(0.15), x + m(0.2) + (dz ? 0 : m(0.15)), h - m(0.05), z + m(dz) + m(0.15), 0x4a4e55, { faces: 'NESWTB' });
  k.glows.push({ x, y: h - m(0.32), z, sx: m(0.6), sy: m(0.08), sz: m(1.4), color: '#fff3dc' });
  k.lights.push({ x: x + 1, z, r: 9, color: '#ffe9c4', k: 0.62 });
}

function avenue(k: Build): void {
  const b = k.b, r = rng(0x97a7e);

  // --- the paving: the red walk and the planters' strip, the grey band, the lawn and the hedge ---
  const blocks: Flags = { size: m(0.42), bond: 0.5 };
  pave(k, { x0: BAND, z0: AV.z0, x1: AV.x1, z1: AV.z1 }, PAVER, 0.04, blocks);
  pave(k, { x0: AV.x0, z0: BAND_END, x1: BAND, z1: AV.z1 }, PAVER, 0.04, blocks);
  pave(k, { x0: AV.x0, z0: AV.z0, x1: LAWN_X, z1: AV.z0 + 2 }, PAVER, 0.04, blocks);
  pave(k, { x0: LAWN_X, z0: AV.z0, x1: BAND, z1: BAND_END }, PAVER_GREY, 0.05, { size: m(0.6), bond: 0 });
  // a line of pale stone along the band's edge, and one of red beside it (19)
  pave(k, { x0: BAND - m(0.25), z0: AV.z0, x1: BAND, z1: BAND_END }, PIT_LINE, 0.06);
  pave(k, { x0: BAND, z0: AV.z0, x1: BAND + m(0.15), z1: BAND_END }, 0x8f4a3c, 0.06);
  pave(k, { x0: HEDGE_X, z0: AV.z0 + 2, x1: LAWN_X, z1: BAND_END }, LAWN, 0.045);
  for (const p of less({ x0: AV.x0 + 0.05, z0: AV.z0 + 2, x1: HEDGE_X, z1: LAWN_END + 4 }, HOLES)) b.box(p.x0, 0, p.z0, p.x1, m(1.15), p.z1, HEDGE);

  // --- raised planters along the podium's foot, clear of its red stairs and of the memorial ---
  const px0 = AV.x1 - 3.1, px1 = AV.x1 - 0.95;
  let n = 0;
  for (const zc of [-62, -40, -31, -9, 9, 19, 29, 39]) {
    const z0 = zc - 1.6, z1 = zc + 1.6;
    if (!clearOfMemorials((px0 + px1) / 2, zc, 1.8)) continue;
    if (z1 > RED_STAIRS.z0 - 1 && z0 < RED_STAIRS.z1 + 1) continue;
    planter(k, r, px0, z0, px1, z1, n++ % 3 === 1);
  }

  // --- the row of young trees in square pits along the grey band ---
  for (const z of [-80, -71, -62, -53, -44, -35, -26, -17, -8, 16.25, 27.25, 38.25]) {
    if (!clearOfMemorials(TREE_X, z, 1)) continue;
    const half = m(1.1);
    area(k, rect(TREE_X - half, z - half, TREE_X + half, z + half), PIT_LINE, 0.06);
    area(k, rect(TREE_X - half + 0.08, z - half + 0.08, TREE_X + half - 0.08, z + half - 0.08), PIT, 0.065);
    k.tree(TREE_X, z, 0.58 + r() * 0.08);
  }

  // --- the lamp columns, between the trees ---
  for (const z of [-75.5, -48.5, -21.5, 21.75, 43.75]) if (clearOfMemorials(LAMP_X, z, 0.5)) avenueLamp(k, LAMP_X, z);

  // --- the Men Who Built Anfield, along the band, Scott at the south and Gerrard at the north ---
  const mwb = thing('men-who-built');
  MEN.forEach((p, i) => plinth(k, MEN_X, mwb.z + (3 - i) * 5.5, p.id));

  // --- the lawn: shrubs and a few young trees ---
  for (const z of [-74, -57, -40, -22, -4, 14, 38, 45]) {
    const x = LAWN_X - 1.2 - r() * 1.6;
    if (!clearOfMemorials(x, z, 1.2)) continue;
    b.box(x - 0.7, 0, z - 1.1, x + 0.7, m(0.9 + r() * 0.4), z + 1.1, SHRUB);
  }
  for (const z of [-66, -48, -30, 32.5]) if (clearOfMemorials(LAWN_X - 2.2, z, 1)) k.tree(LAWN_X - 2.2, z, 0.62);

  houlding(k);
}

// ---------------------------------------------------------------------------
// The players' entrance and its yard
// ---------------------------------------------------------------------------

/**
 * Along the north end of the Main Stand, from east to west, as photographs 16,
 * 19 and 04 show it: the brick block with the crest stands back behind a low
 * terrace, at whose foot are a staff door, the turnstile block lettered S, a
 * sign for block T and a red door; then the broad stair up to the terrace; then
 * the podium's north wall with a grey door, a louvre and, at its west end, the
 * players' entrance, a dark roller door with its name over it. Places along it
 * are measured from the block's east end, in metres.
 */
function playersEntrance(k: Build): void {
  const b = k.b, NB = NORTH_BLOCK, DECK = PODIUM.top;
  const along = (metres: number): number => NB.x1 - m(metres);
  const front = NB.z - m(2.9), wall = NB.z - m(9.3);
  const stair = { x0: along(19.9), x1: along(14.2) };

  // the podium's north end, carrying its deck round to the stair, and the low terrace before the crest
  b.box(PODIUM.x0, 0, wall, stair.x0, DECK, PODIUM.z0, BRICK_DARK, { faces: 'NEWT' });
  const recess = { x0: along(9.8), x1: along(3.6), back: NB.z - m(0.9), top: m(3.3) };
  b.box(stair.x0, 0, front, recess.x0, DECK, NB.z, BRICK, { faces: 'NT' });
  b.box(recess.x1, 0, front, along(0.4), DECK, NB.z, BRICK, { faces: 'NET' });
  b.box(recess.x0, recess.top, front, recess.x1, DECK, NB.z, BRICK, { faces: 'NT' });
  b.quad([recess.x0, recess.top, front], [recess.x1, recess.top, front], [recess.x1, recess.top, recess.back], [recess.x0, recess.top, recess.back], [0, -1, 0], 0x8e1a1f);
  for (const [x, nx] of [[recess.x0, 1], [recess.x1, -1]] as const) b.quad([x, 0, front], [x, 0, recess.back], [x, recess.top, recess.back], [x, recess.top, front], [nx, 0, 0], RECESS);

  // the turnstiles of block S: red doors under two big letters, lit from within at night
  b.quad([recess.x1, 0, recess.back], [recess.x0, 0, recess.back], [recess.x0, recess.top, recess.back], [recess.x1, recess.top, recess.back], [0, 0, -1], RECESS, { win: interior(1.2) });
  for (let i = 0; i < 4; i++) {
    const x0 = recess.x0 + 0.25 + i * ((recess.x1 - recess.x0 - 0.5) / 4), x1 = x0 + (recess.x1 - recess.x0 - 0.5) / 4 - 0.2;
    b.box(x0, 0, recess.back - 0.03, x1, m(2.3), recess.back, TURNSTILE, { faces: 'NEWT' });
  }
  for (const f of [0.3, 0.7]) k.sign('avenue-s', recess.x0 + (recess.x1 - recess.x0) * f, m(2.75), recess.back - 0.05, 0, -1, m(0.6));
  k.glows.push({ x: (recess.x0 + recess.x1) / 2, y: recess.top - 0.05, z: (front + recess.back) / 2, sx: recess.x1 - recess.x0 - 0.6, sy: 0.04, sz: 0.3, color: '#ffe9c8' });
  k.lights.push({ x: (recess.x0 + recess.x1) / 2, z: front - 1.5, r: 4.5, color: '#ffe2bc', k: 0.45 });

  // the staff door, the sign that points up the stair to block T, and a red door
  b.box(along(2.6), 0, front - 0.03, along(1.6), m(2.2), front, GREY_DOOR, { faces: 'NEWT' });
  b.box(along(12.25), m(1.1), front - 0.02, along(10.35), m(2.05), front, 0xb51a22, { faces: 'NEWTB' });
  k.sign('avenue-turnstile-t', along(11.3), m(1.58), front - 0.035, 0, -1, m(0.88));
  b.box(along(13.4), 0, front - 0.03, along(12.5), m(2.1), front, RED_FRAME, { faces: 'NEWT' });

  // the railings along the terrace and the podium's north edge
  guardX(b, stair.x1 + 0.05, along(0.45), front + 0.08, DECK);
  guardX(b, PODIUM.x0 + 0.08, stair.x0 - 0.05, wall + 0.08, DECK);

  // the broad stair up to the terrace, in two flights with a landing, and its sloping side wall of brick
  const rise = DECK / 20, tread = m(0.48), landing = m(1.7);
  const zOf = (i: number): number => front - (20 - i) * tread - (i <= 10 ? landing - tread : 0);
  for (let i = 1; i <= 20; i++) {
    b.box(stair.x0, (i - 1) * rise, zOf(i), stair.x1, i * rise, front, 0x7f3a2f, { faces: 'NTE', top: 0x9a4a3b });
  }
  slab(b, [stair.x0 - 0.15, m(1.1), zOf(1)], [stair.x0 - 0.15, DECK - m(0.2), wall], 0.15, DECK, BRICK_DARK);
  // its red handrails: along its open side and down its middle, with posts
  for (const x of [stair.x1 - 0.08, (stair.x0 + stair.x1) / 2]) {
    const pts: V3[] = [[x, m(1), zOf(1) - 0.1], [x, 10 * rise + m(1), zOf(10)], [x, 10 * rise + m(1), zOf(11)], [x, DECK + m(1), front]];
    for (let i = 0; i + 1 < pts.length; i++) b.beam(pts[i], pts[i + 1], m(0.035), m(0.035), RED_FRAME);
    for (const [zz, yy] of [[zOf(1), 0], [zOf(6), 5 * rise], [zOf(10), 10 * rise], [zOf(11), 10 * rise], [zOf(16), 15 * rise], [front - 0.1, DECK]]) b.beam([x, yy, zz], [x, yy + m(1), zz], m(0.03), m(0.03), RED_FRAME);
  }

  // in the podium's north wall: a grey door, a louvre, and the players' entrance with its name over it
  b.box(along(25.7), 0, wall - 0.03, along(24.5), m(2.2), wall, GREY_DOOR, { faces: 'NEWT' });
  b.box(along(29.1), 0, wall - 0.04, along(27.6), m(3), wall, LOUVRE, { faces: 'NEWT' });
  for (let y = m(0.3); y < m(2.9); y += m(0.25)) b.quad([along(29.05), y, wall - 0.045], [along(27.65), y, wall - 0.045], [along(27.65), y + 0.03, wall - 0.045], [along(29.05), y + 0.03, wall - 0.045], [0, 0, -1], 0x555a60);
  const door = { x0: along(37.4), x1: along(31.2), top: m(3.1) };
  b.box(door.x0 - 0.1, 0, wall - 0.02, door.x1 + 0.1, door.top + 0.1, wall, 0x6b7076, { faces: 'NEWT' });
  b.box(door.x0, 0, wall - 0.05, door.x1, door.top, wall, DOOR, { faces: 'NEWT' });
  for (let y = m(0.35); y < door.top; y += m(0.35)) b.quad([door.x1, y, wall - 0.055], [door.x0, y, wall - 0.055], [door.x0, y + 0.025, wall - 0.055], [door.x1, y + 0.025, wall - 0.055], [0, 0, -1], 0x5a5f66);
  b.box(door.x0, door.top + 0.12, wall - 0.1, door.x1, DECK - 0.12, wall, 0x80858c, { faces: 'NEWTB' });
  k.sign('avenue-players', (door.x0 + door.x1) / 2, (door.top + DECK) / 2, wall - 0.13, 0, -1, DECK - door.top - 0.3, door.x1 - door.x0 - 0.2);
  b.box(along(20.75), m(3.25), wall - 0.02, along(20.05), m(3.55), wall, 0xf4f4f0, { faces: 'NEWTB' });
  k.sign('avenue-97', along(20.4), m(3.4), wall - 0.03, 0, -1, m(0.26));
  // lamps on the wall over the doors, which light the yard at night
  for (const [lx, lz] of [[door.x0 - 0.45, wall], [door.x1 + 0.45, wall], [along(6), front], [along(11.3), front]] as const) {
    b.box(lx - m(0.25), DECK - m(0.55), lz - m(0.3), lx + m(0.25), DECK - m(0.4), lz, 0x3b3e44, { faces: 'NEWTB' });
    k.glows.push({ x: lx, y: DECK - m(0.57), z: lz - m(0.15), sx: m(0.4), sy: 0.03, sz: m(0.22), color: '#fff2da' });
    k.lights.push({ x: lx, z: lz - 3, r: 6.5, color: '#fff0d8', k: 0.55 });
  }

  // --- the yard: red block paving, bollards before the turnstiles, and a gate onto Anfield Road ---
  pave(k, { x0: YARD.x0, z0: YARD.z0, x1: YARD.x1, z1: YARD.z1 }, PAVER, 0.04, { size: m(0.42), bond: 0.5 });
  for (let x = along(12.6); x < along(1.4); x += 1.6) bollard(b, x, front - 8.5);

  // a fence of black bars along the yard's edge on Anfield Road, with a sliding gate for the team's coach
  const fz = YARD.z0 + 0.35, gate = { x0: PODIUM.x0 + 4.2, x1: PODIUM.x0 + 13.4 };
  railsX(b, YARD.x0 + 0.3, gate.x0 - 0.2, fz, 0, m(2.2), m(2.6), 0.3);
  railsX(b, gate.x1 + 0.2, AR.x0 - 0.3, fz, 0, m(2.2), m(2.6), 0.3);
  for (const x of [gate.x0, gate.x1]) b.box(x - m(0.12), 0, fz - m(0.12), x + m(0.12), m(2.5), fz + m(0.12), IRON_DARK, { faces: 'NESWT' });
  // the gate stands slid open behind the fence to the east, so that the coach can turn in (life.ts)
  const slid = gate.x1 - gate.x0 + 0.25;
  railsX(b, gate.x0 + 0.15 + slid, gate.x1 - 0.15 + slid, fz + 0.12, 0.08, m(2.0), m(10), 0.22, IRON, m(0.025));
  b.beam([gate.x0 + 0.2 + slid, m(1.0), fz + 0.12], [gate.x1 - 0.2 + slid, m(1.0), fz + 0.12], m(0.04), m(0.04), IRON);
  b.box(gate.x0, 0, fz + 0.02, gate.x1, 0.06, fz + 0.22, 0x8a8d92, { faces: 'NESWT' });
  if (import.meta.env.DEV) clearOfStreets(k, 'Anfield: the yard fence', YARD.x0, fz - 0.2, YARD.x1, fz + 0.3);
}

// ---------------------------------------------------------------------------
// Anfield Road and Stanley Park
// ---------------------------------------------------------------------------

/** A lamp post of Anfield Road (25): a slender grey column with one lantern on a short arm, over the walk. */
function roadLamp(k: Build, x: number, z: number, dz: number): void {
  const b = k.b, h = m(7.5), ax = 0, az = dz * m(0.7);
  b.cyl(x, z, 0, h, m(0.1), m(0.065), 6, LAMP_GREY, { cap: false });
  b.beam([x, h - m(0.1), z], [x + ax, h, z + az], m(0.04), m(0.04), LAMP_GREY);
  b.box(x + ax - m(0.2), h - m(0.08), z + az - m(0.3), x + ax + m(0.2), h + m(0.07), z + az + m(0.3), 0x5e636a, { faces: 'NESWTB' });
  k.glows.push({ x: x + ax, y: h - m(0.12), z: z + az, sx: m(0.36), sy: m(0.08), sz: m(0.56), color: '#ffe3b4' });
  k.lights.push({ x: x + ax, z: z + az, r: 8, color: '#ffd9a0', k: 0.6 });
}

/** A cycle stand: a hoop of steel tube, along z. */
function cycleStand(b: GeoBuilder, x: number, z: number): void {
  const h = m(0.8), l = m(0.38), r = m(0.03);
  b.beam([x, 0, z - l], [x, h, z - l], r, r, STEEL_POST);
  b.beam([x, 0, z + l], [x, h, z + l], r, r, STEEL_POST);
  b.beam([x, h, z - l], [x, h, z + l], r, r, STEEL_POST);
}

function anfieldRoad(k: Build): void {
  const b = k.b;
  // the plaza's paving, square flags laid over the plan's own; the turning loops at each end are kept clear
  const x0 = ROAD.x0 + 1.2, x1 = ROAD.x1 - 0.2;
  pave(k, { x0, z0: ROAD.z0, x1, z1: ROAD.z1 }, ROAD_PAVING, 0.04, { size: m(0.9), bond: 0.5 });

  // lamp posts along its park side, their lanterns over the walk; benches between them that look at the stand
  const lampZ = ROAD.z0 + 1.1;
  for (const x of [-76, -60, -44, -28, -12, 4, 20, 52, 76]) if (clearOfMemorials(x, lampZ, 0.5)) roadLamp(k, x, lampZ, 1);
  for (const x of [-68, -36, -4, 28, 60]) if (clearOfMemorials(x, lampZ + 1.2, 1)) bench(b, x, ROAD.z0 + 2.1, 0);
  // cycle stands by the stand's back wall
  for (let i = 0; i < 5; i++) cycleStand(b, -24 + i * 1.2, AR_BACK - 2.6);

  // bollards across each end, where it meets the road
  for (const x of [x0 + 0.4, x1 - 0.6]) {
    // the east end leaves a gap in its middle for the team coach, which the police keep on a matchday (life.ts)
    for (let z = ROAD.z0 + 1.6; z < ROAD.z1 - 0.6; z += 1.6) if (x < 0 || Math.abs(z - (ROAD.z0 + ROAD.z1) / 2) > 2.4) bollard(b, x, z);
    if (import.meta.env.DEV) clearOfStreets(k, 'Anfield: the bollards on Anfield Road', x - 0.1, ROAD.z0 + 1.5, x + 0.1, ROAD.z1 - 0.6);
  }
}

function stanleyPark(k: Build): void {
  const b = k.b, r = rng(0x5ea1e7);
  // the low black railings along its edge, with gaps where paths come in
  const rz = PARK.z1 - 0.15, rx0 = PARK.x0 + 3, rx1 = PARK.x1 - 3;
  const gaps = [-50, 6, 50];
  let x = rx0;
  for (const g of [...gaps, rx1 + 1.2]) {
    railsX(b, x, Math.min(g - 1.2, rx1), rz, 0, m(1.1), m(2.6), 0.36);
    x = g + 1.2;
  }

  // Dahlia Walk, a tarmac path winding along inside the railings, and short paths in from the gaps
  const pathZ = (px: number): number => PARK.z1 - 3.6 - 0.8 * Math.sin((px - rx0) / 14);
  const pts: [number, number][] = [[rx0 - 0.8, PARK.z1 - 0.6], [rx0 + 2.2, pathZ(rx0 + 2.2)]];
  for (let px = rx0 + 5; px < rx1 - 3; px += 3) pts.push([px, pathZ(px)]);
  pts.push([rx1 - 2.2, pathZ(rx1 - 2.2)], [rx1 + 0.8, PARK.z1 - 0.6]);
  const half = m(1.5), left: [number, number][] = [], right: [number, number][] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
    const tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1;
    left.push([p[0] + (tz / l) * half, p[1] - (tx / l) * half]);
    right.push([p[0] - (tz / l) * half, p[1] + (tx / l) * half]);
  });
  area(k, [...left, ...right.reverse()], PARK_PATH, 0.04);
  for (const g of gaps) area(k, rect(g - m(1.2), pathZ(g) + half - 0.2, g + m(1.2), PARK.z1), PARK_PATH, 0.044);

  // benches along the path on the park's side, looking across it at the stand
  for (const bx of [-64, -31, -3, 24, 66]) bench(b, bx, pathZ(bx) - half - 0.5, 0);

  // mature trees: a loose row between the railings and the path, and more out on the grass
  for (const tx of [-68, -52, -36, -20, -4, 12, 28, 44, 60]) if (clearOfMemorials(tx, PARK.z1 - 1.6, 2)) k.tree(tx + r() * 2 - 1, PARK.z1 - 1.7, 1.15 + r() * 0.15);
  for (const tx of [-76, -61, -45, -27, -10, 8, 26, 44, 62]) k.tree(tx + r() * 4 - 2, PARK.z0 + 4.5 + r() * 4, 1.25 + r() * 0.2);
  // and a hedge in stretches along the railings, as there is along the stand's other side (25)
  for (const [hx0, hx1] of [[-46, -28], [10, 30]] as const) b.box(hx0, 0, rz - 1.05, hx1, m(1.2), rz - 0.35, HEDGE);
}

// ---------------------------------------------------------------------------
// The Shankly Gates
// ---------------------------------------------------------------------------

/**
 * The Shankly Gates, put up in 1982 and set here in 2016, across the north
 * entrance of the Sir Kenny Dalglish Stand's car park, facing Anfield Road (26,
 * 17, 18): two leaves of black wrought iron between square piers of dark red
 * brick with stone caps; on the caps the straight bar lettered YOU'LL NEVER
 * WALK ALONE in gilded capitals; over it gilded scrollwork with a saltire and a
 * thistle; and at the top the club's badge, whose place holds a plain gold
 * shield for now. From the car park the lettering is seen from behind, as it
 * is there. Railings on a low brick wall run east to the street, and a sliding
 * gate of black steel west to the Anfield Road Stand's corner.
 */
function shanklyGates(k: Build): void {
  const b = k.b, t = thing('shankly-gates'), gx = t.x, gz = t.z;
  const X = (metres: number): number => gx + m(metres);
  const G = GATE, PH = m(G.pier), th = m(0.025);

  // the piers, with their caps and the black plaques that name the gates and their opening
  for (const s of [-1, 1]) {
    const cx = X(s * (G.half + G.pier));
    b.box(cx - PH, 0, gz - PH, cx + PH, m(G.pierTop), gz + PH, PIER, { faces: 'NESW' });
    b.box(cx - PH - m(0.07), m(G.pierTop), gz - PH - m(0.07), cx + PH + m(0.07), m(G.capTop), gz + PH + m(0.07), CAP, { faces: 'NESWTB' });
    b.box(cx - PH - 0.01, 0, gz - PH - 0.01, cx + PH + 0.01, m(0.25), gz + PH + 0.01, 0x6f3b30, { faces: 'NESW' });
    b.box(cx - m(0.2), m(2.0), gz - PH - 0.03, cx + m(0.2), m(2.55), gz - PH, 0x1d1e22, { faces: 'NEWTB' });
  }

  // the leaves: stiles at the piers and where they meet, rails, and the bars between the side panels of scrolls
  for (const xm of [-G.half + 0.03, G.half - 0.03, 0]) b.beam([X(xm), m(0.04), gz], [X(xm), m(3.74), gz], m(xm ? 0.04 : 0.05), m(xm ? 0.04 : 0.05), IRON);
  for (const y of G.rails) b.beam([X(-G.half + 0.03), m(y), gz], [X(G.half - 0.03), m(y), gz], m(0.03), m(0.03), IRON);
  for (let xm = -G.barsTo; xm <= G.barsTo + 1e-6; xm += G.bar) if (Math.abs(xm) > 0.06) b.box(X(xm) - th, m(0.1), gz - th, X(xm) + th, m(3.55), gz + th, IRON, { faces: 'NESW' });
  cutout(k, [512, 436], (c, w) => drawLeaves(c, w), gx, m(3.75) / 2, gz - 0.004, 0, -1, m(3.75));
  cutout(k, [512, 436], (c, w) => drawLeaves(c, w), gx, m(3.75) / 2, gz + 0.004, 0, 1, m(3.75), true);

  // the overthrow: its two bars and the post to the badge are iron; the lettering and scrolls are cut out
  for (const y of [G.low, G.high]) b.beam([X(-G.half - 0.02), m(y), gz], [X(G.half + 0.02), m(y), gz], m(0.03), m(0.03), IRON);
  for (const s of [-1, 1]) b.beam([X(s * G.half), m(G.low), gz], [X(s * G.half), m(G.high), gz], m(0.03), m(0.03), IRON);
  b.beam([X(0), m(G.high), gz], [X(0), m(G.badge0) + 0.02, gz], m(0.035), m(0.035), IRON);
  const oh = m(OT.y1 - OT.y0), oy = m((OT.y0 + OT.y1) / 2);
  cutout(k, [1024, 180], (c, w) => drawOverthrow(c, w), gx, oy, gz - 0.006, 0, -1, oh);
  cutout(k, [1024, 180], (c, w) => drawOverthrow(c, w), gx, oy, gz + 0.006, 0, 1, oh, true);

  // the badge's place at the top: a plain gold shield the size of the badge, with its fleur-de-lis, for the crest to come
  const sw = m(0.2), yt = m(G.badge1), yk = m(5.22), yb = m(G.badge0), bz = m(0.025);
  const shield: [number, number][] = [[-sw, yt], [sw, yt], [sw, yk], [sw * 0.6, m(5.08)], [0, yb], [-sw * 0.6, m(5.08)], [-sw, yk]];
  for (const [dz, nz] of [[-bz, -1], [bz, 1]] as const) {
    for (let i = 1; i + 1 < shield.length; i++) face3(b, [X(0) + shield[0][0], shield[0][1], gz + dz], [X(0) + shield[i][0], shield[i][1], gz + dz], [X(0) + shield[i + 1][0], shield[i + 1][1], gz + dz], [0, 0, nz], GOLD);
  }
  shield.forEach((p, i) => {
    const q = shield[(i + 1) % shield.length], ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey) || 1;
    b.quad([X(0) + p[0], p[1], gz - bz], [X(0) + q[0], q[1], gz - bz], [X(0) + q[0], q[1], gz + bz], [X(0) + p[0], p[1], gz + bz], [ey / el, -ex / el, 0], GOLD);
  });
  b.box(X(-0.035), yt, gz - bz, X(0.035), m(G.finial), gz + bz, GOLD, { faces: 'NESWT' });
  b.box(X(-0.08), yt + m(0.03), gz - bz * 0.8, X(0.08), yt + m(0.06), gz + bz * 0.8, GOLD, { faces: 'NESWTB' });

  // the lights set in the pavement in front of them, which light them at night
  for (const xm of [-1.6, -0.55, 0.55, 1.6]) k.glows.push({ x: X(xm), y: 0.045, z: gz - m(1.2), sx: m(0.3), sy: 0.02, sz: m(0.15), color: '#fff1d6' });
  k.lights.push({ x: gx, z: gz - 1.8, r: 6.5, color: '#fff0d4', k: 0.75 });
  k.lights.push({ x: gx, z: gz + 1.8, r: 5, color: '#fff0d4', k: 0.45 });

  // east to the street: black railings on a low brick wall between brick piers (26)
  const e0 = X(G.half + G.pier * 2), e1 = CARS.x1 - 0.3, wallH = m(0.8), wt = m(0.18);
  b.box(e0, 0, gz - wt, e1, wallH, gz + wt, PIER, { faces: 'NESWT' });
  const bays = 4, piers: number[] = [];
  for (let i = 1; i <= bays; i++) piers.push(e0 + ((e1 - e0) * i) / bays);
  for (const px of piers) {
    b.box(px - m(0.28), 0, gz - m(0.28), px + m(0.28), m(3.3), gz + m(0.28), PIER, { faces: 'NESW' });
    b.box(px - m(0.33), m(3.3), gz - m(0.33), px + m(0.33), m(3.42), gz + m(0.33), CAP, { faces: 'NESWTB' });
  }
  let from = e0 + 0.05;
  for (const px of piers) {
    railsX(b, from, px - m(0.3), gz, wallH, m(2.3), 99, 0.16);
    from = px + m(0.3);
  }

  // west to the stand's corner: a sliding gate of black steel, solid at its foot and barred above (26, 18)
  const w1 = X(-G.half - G.pier * 2), w0 = AR_EAST + 0.3;
  b.box(w0, 0, gz - m(0.05), w1 - 0.05, m(1.0), gz + m(0.05), IRON_DARK, { faces: 'NESWT' });
  railsX(b, w0, w1 - 0.05, gz, m(1.0), m(1.5), m(3), 0.16);
  b.box(w0, 0, gz + m(0.1), w1 - 0.05, 0.05, gz + m(0.25), 0x8a8d92, { faces: 'NESWT' });
  // and a short return to the stand's back wall
  railsZ(b, gz + 0.1, AR_BACK - 0.15, w0, 0, m(2.5), m(3), 0.18);
  if (import.meta.env.DEV) clearOfStreets(k, 'Anfield: the Shankly Gates and their railings', w0, gz - 0.4, e1, gz + 0.4);
}

// ---------------------------------------------------------------------------
// The Great Eastern flagpole
// ---------------------------------------------------------------------------

/**
 * The topmast of the SS Great Eastern, one of the first iron ships, set up as
 * the flagpole by the Kop in 1928: a white tapering mast about 20 m tall, held
 * by four stays from two thirds of its height, behind a brick wall at the south
 * corner, with its name on a board at its foot (35, 24). It stands clear of the
 * Kop's roof, whose east edge is 4 units to its west.
 */
function flagpole(k: Build): void {
  const b = k.b, t = thing('flagpole'), x = t.x, z = t.z, H = m(20);
  // its foot, the mast, the fitting the stays hang from, and the truck at its top
  b.box(x - m(0.55), 0, z - m(0.55), x + m(0.55), m(0.35), z + m(0.55), CONCRETE, { faces: 'NESWT' });
  b.cyl(x, z, m(0.35), H, m(0.22), m(0.075), 8, MAST, { cap: false });
  b.cyl(x, z, m(13.2), m(13.55), m(0.2), m(0.19), 8, MAST);
  b.cyl(x, z, H, H + m(0.22), m(0.13), m(0.1), 6, MAST);
  // four stays from two thirds of its height to blocks in the ground
  const sy = m(13.35), reach = m(2.15);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const ax = x + dx * reach, az = z + dz * reach;
    b.beam([x + dx * m(0.12), sy, z + dz * m(0.12)], [ax, m(0.3), az], 0.014, 0.014, 0xa9aeb4);
    b.box(ax - m(0.2), 0, az - m(0.2), ax + m(0.2), m(0.3), az + m(0.2), CONCRETE, { faces: 'NESWT' });
  }

  // the brick wall along the corner's edge on the car park, with a black steel gate, and along its south edge
  const wx0 = CORNER.x1 - m(0.45), wx1 = CORNER.x1, wh = m(2.6), zs = CORNER.z1 - 0.05 - m(0.4);
  const gate = { z0: z - 20, z1: z - 14 };
  for (const [z0, z1] of [[CORNER.z0 + 0.2, gate.z0], [gate.z1, zs]]) {
    b.box(wx0, 0, z0, wx1, wh, z1, BRICK, { faces: 'NESWT' });
    b.box(wx0 - m(0.06), wh, z0, wx1 + m(0.06), wh + m(0.12), z1, CAP, { faces: 'NESWTB' });
  }
  b.box(KOP_EAST + 0.05, 0, zs, wx1, wh, CORNER.z1 - 0.05, BRICK, { faces: 'NESWT' });
  b.box(KOP_EAST + 0.05, wh, zs - m(0.06), wx1 + m(0.06), wh + m(0.12), CORNER.z1 - 0.05 + m(0.06), CAP, { faces: 'NESWTB' });
  railsZ(b, gate.z0 + 0.1, gate.z1 - 0.1, (wx0 + wx1) / 2, 0, m(2.8), m(3), 0.16, IRON_DARK);
  for (const gzz of [gate.z0, gate.z1]) b.box(wx0 - 0.02, 0, gzz - 0.08, wx1 + 0.02, m(3), gzz + 0.08, IRON_DARK, { faces: 'NESWT' });

  // its name, on a board on the wall by its foot, facing the car park, where the parked cars leave it in sight
  const sz = z - 3.25;
  b.box(wx1, m(0.8), sz - 0.45, wx1 + 0.05, m(1.95), sz + 0.45, 0x141518, { faces: 'NESWTB' });
  k.sign('avenue-great-eastern', wx1 + 0.065, m(1.375), sz, 1, 0, m(1.05));
  k.lights.push({ x: wx1 + 1.5, z, r: 3.5, color: '#ffeacc', k: 0.35 });
}

// ---------------------------------------------------------------------------

export const AVENUE: ModelFile = {
  name: 'avenue',
  lots: [],
  things: ['houlding', 'men-who-built', 'flagpole', 'shankly-gates', 'players-entrance'],
  signs: SIGNS,
  build(k: Build): void {
    const t0 = k.b.triangles + k.street.triangles;
    const parts: [string, (k: Build) => void][] = [
      ['97 Avenue', avenue],
      ["the players' entrance", playersEntrance],
      ['Anfield Road', anfieldRoad],
      ['Stanley Park', stanleyPark],
      ['the Shankly Gates', shanklyGates],
      ['the flagpole', flagpole],
    ];
    const counts: string[] = [];
    for (const [name, fn] of parts) {
      const a = k.b.triangles + k.street.triangles;
      fn(k);
      counts.push(`${name} ${k.b.triangles + k.street.triangles - a}`);
    }
    console.info(`Anfield: avenue.ts built ${k.b.triangles + k.street.triangles - t0} triangles (${counts.join(', ')}).`);
  },
};
