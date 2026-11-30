// Liverpool Football Club's own marks on the ground: the full crest, in colour
// over the words "The Kop" and on the Anfield Road Stand's east corner, small
// at the middle of the Kop's fascia, and in silver at both ends of the Main
// Stand; the Sir Kenny Dalglish Stand's name on its end towers and its fascia;
// the This Is Anfield sign in the tunnel; and the picture the screen on The
// Albert shows when no music is playing.
//
// The collector decided that this tile carries the club's own marks, drawn as
// faithfully as we can (docs/adr/0013). What each mark looks like is in
// docs/districts/research/anfield-the-kop-and-the-crest.md, sections 1 to 5;
// the colours are those of the tracing it names, and the Liver bird is the
// club's own outline (liverbird.ts). The crest is drawn here from its parts,
// as the research describes them, at the size a sign on this tile can show.

import * as THREE from 'three';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import { BIRD_H, H as BIRD_FULL, PATH, RULE, W as BIRD_W } from './liverbird';
import { STANDS, THINGS, m } from './plan';
import { ALBERT_SCREEN, CRESTS as WALTON_CRESTS } from './walton';

// ---------------------------------------------------------------------------
// Colours, from the tracing the research names, and the ground's own
// ---------------------------------------------------------------------------

const RED = '#d10019', MAROON = '#5c0c0c', TEAL = '#00957e', TEAL_DARK = '#00362d', TEAL_MID = '#005f50';
const YELLOW = '#ffef44', ORANGE = '#f39b40', FIELD = '#cad2cb', WHITE = '#ffffff', GOLD = '#d4a93c', CLUB_RED = '#e31b23';
const SERIF = "Georgia, 'Times New Roman', serif", SANS = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

// ---------------------------------------------------------------------------
// The Liver bird
// ---------------------------------------------------------------------------

let birdPath: Path2D | null = null;
/** The bird's outline, made once a page that can draw it asks for it. */
const birdOutline = (): Path2D => (birdPath ??= new Path2D(PATH));

/** The Liver bird, `h` high with its top left corner at (x, y), alone or with L.F.C. under it. Its width is about 0.7 of its height. */
export function bird(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string, letters = false): void {
  const tall = letters ? BIRD_FULL : BIRD_H, s = h / tall;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (!letters) {
    ctx.beginPath();
    ctx.rect(-1, -1, BIRD_W + 2, BIRD_H + 1);
    ctx.clip();
  }
  ctx.fillStyle = color;
  ctx.fill(birdOutline(), RULE);
  ctx.restore();
}
const birdWidth = (h: number): number => (h * BIRD_W) / BIRD_H;

/** Text set to fit a width, centred on (x, y). */
export function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, font: string, fill: string, stroke?: { color: string; width: number }): void {
  let px = size;
  ctx.font = `bold ${px}px ${font}`;
  while (ctx.measureText(text).width > maxW && px > 4) ctx.font = `bold ${--px}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = stroke.width;
    ctx.strokeStyle = stroke.color;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// ---------------------------------------------------------------------------
// The full crest
// ---------------------------------------------------------------------------

/** How the crest is coloured: in full colour, or in one colour as a relief in silver. */
export type CrestInk = 'colour' | 'silver';

/**
 * The full crest, drawn in a box 244 wide and 333 high, scaled to fill (w, h):
 * the Shankly Gates' overthrow, the anthem's title on a panel under it, the
 * shield with LIVERPOOL and FOOTBALL CLUB and the Liver bird, a flame either
 * side, and the ribbon with EST·1892 curling under it.
 */
export function crest(ctx: CanvasRenderingContext2D, w: number, h: number, ink: CrestInk, ground: string | null = null): void {
  if (ground) {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
  }
  const one = ink === 'silver';
  const teal = one ? '#e8ebee' : TEAL, tealDark = one ? '#9aa3ab' : TEAL_DARK, red = one ? '#f1f3f5' : RED, rim = one ? '#b8c0c8' : MAROON;
  const field = one ? '#d9dee3' : FIELD, letterRed = one ? '#8b949c' : RED;
  ctx.save();
  const s = Math.min(w / 244, h / 333);
  ctx.translate((w - 244 * s) / 2, (h - 333 * s) / 2);
  ctx.scale(s, s);

  // --- the gates' overthrow: scrolls either side of a small shield, rings with the saltire and the thistle under it ---
  ctx.lineCap = 'round';
  ctx.strokeStyle = teal;
  ctx.lineWidth = 7;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(122, 0);
    ctx.scale(side, 1);
    // a C-scroll and an S-scroll from the middle out to the finial
    ctx.beginPath();
    ctx.moveTo(18, 88);
    ctx.bezierCurveTo(40, 60, 70, 92, 96, 62);
    ctx.bezierCurveTo(108, 48, 98, 34, 88, 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(60, 74, 11, 0.3, Math.PI * 1.7);
    ctx.stroke();
    // the fleur-de-lis at the outer end
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.moveTo(104, 64);
    ctx.quadraticCurveTo(100, 44, 104, 34);
    ctx.quadraticCurveTo(108, 44, 104, 64);
    ctx.fill();
    ctx.restore();
  }
  // the rings, a saltire in the left and a thistle in the right
  for (const [cx, kind] of [[98, 'saltire'], [146, 'thistle']] as const) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = teal;
    ctx.beginPath();
    ctx.ellipse(cx, 74, 11, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (kind === 'saltire') {
      ctx.moveTo(cx - 6, 66); ctx.lineTo(cx + 6, 82);
      ctx.moveTo(cx + 6, 66); ctx.lineTo(cx - 6, 82);
    } else {
      ctx.moveTo(cx, 84); ctx.lineTo(cx, 72);
      ctx.moveTo(cx - 5, 70); ctx.quadraticCurveTo(cx, 60, cx + 5, 70);
    }
    ctx.stroke();
  }
  // the small shield at the middle, with a finial on top and the bird in outline
  ctx.fillStyle = one ? '#f4f6f8' : WHITE;
  ctx.strokeStyle = teal;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(106, 30);
  ctx.quadraticCurveTo(122, 36, 138, 30);
  ctx.lineTo(138, 52);
  ctx.quadraticCurveTo(138, 66, 122, 72);
  ctx.quadraticCurveTo(106, 66, 106, 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  bird(ctx, 122 - birdWidth(30) / 2, 36, 30, teal);
  ctx.fillStyle = teal;
  ctx.beginPath();
  ctx.moveTo(122, 4);
  ctx.quadraticCurveTo(115, 18, 122, 28);
  ctx.quadraticCurveTo(129, 18, 122, 4);
  ctx.fill();

  // --- the anthem's title, white on a teal panel across the whole width ---
  ctx.fillStyle = tealDark;
  ctx.fillRect(4, 96, 236, 30);
  ctx.fillStyle = teal;
  ctx.fillRect(7, 99, 230, 24);
  fitText(ctx, "YOU'LL NEVER WALK ALONE", 122, 112, 218, 17, SERIF, one ? '#59636c' : WHITE);

  // --- the flames, either side of the shield: a cup on a stem with a cross-shaped foot, and the flame in it ---
  for (const cx of [26, 218]) {
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 238);
    ctx.lineTo(cx + 12, 238);
    ctx.lineTo(cx + 7, 252);
    ctx.lineTo(cx - 7, 252);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 2.5, 252, 5, 18);
    ctx.fillRect(cx - 9, 268, 18, 5);
    const tongue = (r: number, top: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx - r, 238);
      ctx.bezierCurveTo(cx - r * 1.2, 215, cx - r * 0.2, 200, cx + r * 0.2, top);
      ctx.bezierCurveTo(cx + r * 0.9, 200, cx + r * 1.3, 220, cx + r, 238);
      ctx.closePath();
      ctx.fill();
    };
    tongue(11, 150, one ? '#dfe3e7' : RED);
    tongue(8, 170, one ? '#eceff2' : ORANGE);
    tongue(4.5, 196, one ? '#f7f8f9' : YELLOW);
  }

  // --- the ribbon under the shield, its ends running up behind the flames, with EST·1892 ---
  ctx.fillStyle = tealDark;
  ctx.beginPath();
  ctx.moveTo(10, 276);
  ctx.quadraticCurveTo(122, 340, 234, 276);
  ctx.lineTo(234, 300);
  ctx.quadraticCurveTo(122, 362, 10, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = one ? teal : TEAL_MID;
  ctx.beginPath();
  ctx.moveTo(14, 280);
  ctx.quadraticCurveTo(122, 342, 230, 280);
  ctx.lineTo(230, 296);
  ctx.quadraticCurveTo(122, 356, 14, 296);
  ctx.closePath();
  ctx.fill();
  fitText(ctx, 'EST·1892', 122, 314, 80, 15, SERIF, one ? '#59636c' : WHITE);

  // --- the shield: a thick rim, a red band with LIVERPOOL, and the pale field with FOOTBALL CLUB and the bird ---
  const shield = (inset: number): void => {
    ctx.beginPath();
    ctx.moveTo(46 + inset, 130 + inset);
    ctx.lineTo(198 - inset, 130 + inset);
    ctx.lineTo(198 - inset, 196);
    ctx.bezierCurveTo(198 - inset, 250, 160, 282, 122, 300 - inset * 1.3);
    ctx.bezierCurveTo(84, 282, 46 + inset, 250, 46 + inset, 196);
    ctx.closePath();
  };
  ctx.fillStyle = rim;
  shield(0);
  ctx.fill();
  ctx.fillStyle = red;
  shield(4);
  ctx.fill();
  ctx.save();
  shield(9);
  ctx.clip();
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, 244, 333);
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, 244, 168);
  ctx.restore();
  fitText(ctx, 'LIVERPOOL', 122, 152, 124, 28, SERIF, one ? '#59636c' : WHITE);
  fitText(ctx, 'FOOTBALL CLUB', 122, 182, 110, 14, SERIF, letterRed);
  bird(ctx, 122 - birdWidth(92) / 2 - 2, 192, 92, one ? '#7d8790' : RED);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Lettering, the tunnel's sign and the screen
// ---------------------------------------------------------------------------

/** Red letters outlined in white on brick, as "The Kop" and the Dalglish Stand's name are on their towers. */
function onBrick(ctx: CanvasRenderingContext2D, w: number, h: number, lines: string[]): void {
  const lh = h / lines.length;
  lines.forEach((line, i) => fitText(ctx, line, w / 2, lh * (i + 0.55), w * 0.92, lh * 0.78, SERIF, CLUB_RED, { color: WHITE, width: Math.max(2, lh * 0.08) }));
}

/** The This Is Anfield sign: a red board in a white frame, THIS IS over the old shield with its gold ribbons, and ANFIELD under it. */
function thisIsAnfield(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, w, h);
  const f = w * 0.06;
  ctx.fillStyle = CLUB_RED;
  ctx.fillRect(f, f, w - 2 * f, h - 2 * f);
  fitText(ctx, 'THIS IS', w / 2, h * 0.15, w * 0.7, h * 0.12, SANS, WHITE);
  // the shield: white with a thin gold rim, and the red bird on it
  const sx = w / 2, sy = h * 0.27, sw = w * 0.34, sh = h * 0.36;
  const shield = (g: number): void => {
    ctx.beginPath();
    ctx.moveTo(sx - sw / 2 - g, sy - g);
    ctx.lineTo(sx + sw / 2 + g, sy - g);
    ctx.lineTo(sx + sw / 2 + g, sy + sh * 0.45);
    ctx.quadraticCurveTo(sx + sw / 2 + g, sy + sh * 0.85, sx, sy + sh + g);
    ctx.quadraticCurveTo(sx - sw / 2 - g, sy + sh * 0.85, sx - sw / 2 - g, sy + sh * 0.45);
    ctx.closePath();
  };
  ctx.fillStyle = GOLD;
  shield(w * 0.015);
  ctx.fill();
  ctx.fillStyle = WHITE;
  shield(0);
  ctx.fill();
  bird(ctx, sx - birdWidth(sh * 0.74) / 2, sy + sh * 0.06, sh * 0.74, CLUB_RED);
  // the gold ribbons: LIVER and POOL either side of the shield's foot, and FOOTBALL CLUB under them
  for (const [text, x] of [['LIVER', sx - sw * 0.62], ['POOL', sx + sw * 0.62]] as const) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - sw * 0.42, sy + sh * 0.62, sw * 0.84, h * 0.07);
    fitText(ctx, text, x, sy + sh * 0.62 + h * 0.035, sw * 0.76, h * 0.055, SANS, '#111111');
  }
  ctx.fillStyle = GOLD;
  ctx.fillRect(sx - sw * 1.05, sy + sh + h * 0.035, sw * 2.1, h * 0.075);
  fitText(ctx, 'FOOTBALL CLUB', sx, sy + sh + h * 0.073, sw * 1.95, h * 0.055, SANS, '#111111');
  fitText(ctx, 'ANFIELD', w / 2, h * 0.86, w * 0.84, h * 0.16, SANS, WHITE);
}

/**
 * What the screen on The Albert shows when no music is playing: THIS IS ANFIELD,
 * as the sign over the tunnel has it, laid out across the screen and bold
 * enough to read from across the tile.
 */
function screen(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#0c0c0e';
  ctx.fillRect(0, 0, w, h);
  const f = h * 0.05;
  ctx.fillStyle = WHITE;
  ctx.fillRect(f, f, w - 2 * f, h - 2 * f);
  ctx.fillStyle = CLUB_RED;
  ctx.fillRect(f * 2, f * 2, w - 4 * f, h - 4 * f);
  // the shield on the left, as the tunnel's sign has it
  const sw = h * 0.42, sh = h * 0.5, sx = w * 0.22, sy = h * 0.2;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(sx - sw / 2 - 4, sy - 4);
  ctx.lineTo(sx + sw / 2 + 4, sy - 4);
  ctx.lineTo(sx + sw / 2 + 4, sy + sh * 0.45);
  ctx.quadraticCurveTo(sx + sw / 2 + 4, sy + sh * 0.85, sx, sy + sh + 5);
  ctx.quadraticCurveTo(sx - sw / 2 - 4, sy + sh * 0.85, sx - sw / 2 - 4, sy + sh * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(sx - sw / 2, sy);
  ctx.lineTo(sx + sw / 2, sy);
  ctx.lineTo(sx + sw / 2, sy + sh * 0.45);
  ctx.quadraticCurveTo(sx + sw / 2, sy + sh * 0.85, sx, sy + sh);
  ctx.quadraticCurveTo(sx - sw / 2, sy + sh * 0.85, sx - sw / 2, sy + sh * 0.45);
  ctx.closePath();
  ctx.fill();
  bird(ctx, sx - birdWidth(sh * 0.76) / 2, sy + sh * 0.06, sh * 0.76, CLUB_RED);
  ctx.fillStyle = GOLD;
  ctx.fillRect(sx - sw * 0.75, sy + sh + h * 0.04, sw * 1.5, h * 0.1);
  fitText(ctx, 'LIVERPOOL F.C.', sx, sy + sh + h * 0.09, sw * 1.4, h * 0.065, SANS, '#111111');
  // THIS IS over ANFIELD on the right
  fitText(ctx, 'THIS IS', w * 0.64, h * 0.32, w * 0.5, h * 0.2, SANS, WHITE);
  fitText(ctx, 'ANFIELD', w * 0.64, h * 0.62, w * 0.56, h * 0.3, SANS, WHITE);
}

// ---------------------------------------------------------------------------
// The signs, and where they hang
// ---------------------------------------------------------------------------

const sign = (id: string, aspect: number, size: [number, number], paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, kind: SignDef['kind'] = 'board'): SignDef =>
  ({ id, lines: [''], color: '#000000', aspect, kind, real: true, size, paint: (ctx, _s, w, h) => paint(ctx, w, h) });

/** The two marks that are boards in life, hung as the engine's signs: This Is Anfield in the tunnel, and the screen on The Albert. */
export const MARK_SIGNS: SignDef[] = [
  sign('anfield-this-is-anfield', 0.875, [112, 128], thisIsAnfield),
  sign('anfield-screen', 16 / 9, [640, 360], screen, 'screen'),
];

/**
 * A mark fixed straight onto a wall: drawn on a canvas of its own with nothing
 * round it, so that the wall shows through, and hung `height` tall, centred on
 * (x, y, z), facing the way (nx, nz) points. The engine's signs are opaque
 * boards, which would show as a panel on the brick; this is the tile's own
 * (see "For the engine" in NOTES.md).
 */
export function decal(k: Build, px: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, x: number, y: number, z: number, nx: number, nz: number, height: number): void {
  const canvas = document.createElement('canvas');
  canvas.width = px[0];
  canvas.height = px[1];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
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

const CREST_PX: [number, number] = [256, 349];
const crestIn = (ink: CrestInk) => (c: CanvasRenderingContext2D, w: number, h: number): void => crest(c, w, h, ink);

/** Hangs every mark on what is built: each a hair in front of its wall, facing out from it. */
export function hangMarks(k: Build): void {
  const by = (id: string) => STANDS.find((s) => s.id === id)!;
  const kop = by('kop'), main = by('main'), dal = by('dalglish'), ar = by('anfield-road');
  const kopX = (kop.x0 + kop.x1) / 2 - m(6.5), pitchZ = (dal.z0 + dal.z1) / 2 - m(-2);

  // the Kop's brick tower on Walton Breck Road: the crest in colour, and The Kop under it
  const tower = { x: kopX - m(8), z: kop.z0 + m(53) + 0.03 };
  decal(k, CREST_PX, crestIn('colour'), tower.x, m(12), tower.z, 0, 1, m(5));
  decal(k, [512, 160], (c, w, h) => onBrick(c, w, h, ['The Kop']), tower.x, m(7.6), tower.z, 0, 1, m(1.9));
  // small, at the middle of the Kop's fascia, over the pitch
  decal(k, [128, 175], crestIn('colour'), kopX, m(18), kop.z0 + m(-1.92), 0, -1, m(1.8));

  // the Main Stand: a crest in silver high on the brick at each end
  decal(k, CREST_PX, crestIn('silver'), main.x1 - m(32), m(19), main.z1 - m(1) + 0.03, 0, 1, m(5));
  decal(k, CREST_PX, crestIn('silver'), main.x1 - m(42), m(19), main.z0 + m(1) - 0.03, 0, -1, m(5));

  // the Anfield Road Stand's crest, on its corner tower by the Shankly Gates, facing the car park
  decal(k, CREST_PX, crestIn('colour'), ar.x1 + 0.03, m(9), ar.z1 - m(10), 1, 0, m(5));

  // the Sir Kenny Dalglish Stand's name, on its end towers in the car park and along its fascia over the pitch
  for (const zl of [-48, 48]) decal(k, [276, 240], (c, w, h) => onBrick(c, w, h, ['Sir Kenny', 'Dalglish', 'Stand']), dal.x0 + m(38) + 0.03, m(13), pitchZ - m(zl) - m(2), 1, 0, m(5));
  decal(k, [1024, 64], (c, w, h) => fitText(c, 'Sir Kenny Dalglish Stand', w / 2, h * 0.55, w * 0.96, h * 0.82, SERIF, CLUB_RED), dal.x0 + m(-1.45), m(20.4), pitchZ, -1, 0, m(1.7));

  // This Is Anfield, on the wall at the back of the tunnel, where the players pass it on the way out
  k.sign('anfield-this-is-anfield', main.x1 - m(5) + 0.04, m(1.9), m(2.5), 1, 0, m(1.1));

  // the screen in The Albert's gable, which faces the Kop's forecourt as it does in life (walton.ts)
  const sc = ALBERT_SCREEN;
  k.sign('anfield-screen', sc.x, sc.y, sc.z, sc.nx, sc.nz, sc.h, sc.w);

  // The crests round the Kop's forecourt, where walton.ts leaves their places: the store's
  // silver relief on its brick to the street, the crest in the Paisley Gateway's east leaf,
  // and the crest in colour over the store's door on Paisley Square.
  for (const c of WALTON_CRESTS) {
    const ink: CrestInk = c.id === 'store-front' ? 'silver' : 'colour';
    decal(k, CREST_PX, crestIn(ink), c.x, c.y, c.z + c.nz * 0.012, c.nx, c.nz, c.h);
  }

  // The badge at the top of the Shankly Gates' overthrow, on both faces of the gold shield
  // that avenue.ts builds for it (from G.badge0 to G.badge1 there, 0.4 m wide): a white
  // field in a gold rim, outlined in black, with the red Liver bird and its sprig.
  const gates = THINGS.find((t) => t.id === 'shankly-gates')!;
  const badge = (c: CanvasRenderingContext2D, w: number, h: number): void => {
    const shield = (inset: number): void => {
      c.beginPath();
      c.moveTo(inset, inset);
      c.lineTo(w - inset, inset);
      c.lineTo(w - inset, h * 0.52);
      c.quadraticCurveTo(w - inset, h * 0.82, w / 2, h - inset);
      c.quadraticCurveTo(inset, h * 0.82, inset, h * 0.52);
      c.closePath();
    };
    shield(1);
    c.fillStyle = '#111111';
    c.fill();
    shield(3);
    c.fillStyle = '#d4a93a';
    c.fill();
    shield(8);
    c.fillStyle = '#f7f4ec';
    c.fill();
    const bh = h * 0.56;
    bird(c, w / 2 - (bh * BIRD_W) / BIRD_H / 2, h * 0.16, bh, '#c8102e');
  };
  for (const s of [-1, 1]) decal(k, [64, 72], badge, gates.x, m(5.225), gates.z + s * (m(0.025) + 0.004), 0, s, m(0.42));
}
