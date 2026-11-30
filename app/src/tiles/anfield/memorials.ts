// The three memorials at Anfield, drawn with care, as they are. Nothing on the
// tile ever plays at them: no story stops there, and the crowd passes them
// quietly.
//
// - The Hillsborough Memorial, to the 97 who died as a result of the
//   Hillsborough disaster in 1989: a granite tablet on the Main Stand's brick
//   on 97 Avenue, with the names in gilt either side of the eternal flame.
// - Forever 20, to Diogo Jota and his brother André Silva, who died on 3 July
//   2025: a bronze heart of looping ribbons on a stone plinth, in a small
//   garden on 97 Avenue.
// - Forever Bound, to the 39 supporters who died at the Heysel Stadium on
//   29 May 1985: a red sandstone pylon with a white marble face by the
//   Anfield Road Stand, unveiled in 2026.
//
// What each looks like is from anfield-the-stadium.md, section 5, and its
// photographs 31 to 34. At this scale names cannot be read, so the names are
// drawn as lines of gilt, and nobody's name is written out. The words of the
// song that runs round Forever 20 and its plinth are not written anywhere.

import type { Build } from '../../engine/tile';
import { bird, decal, fitText } from './marks';
import { m } from './plan';

const SERIF = "Georgia, 'Times New Roman', serif";
const GRANITE = 0x3f2a22, GILT = '#d9b35a', SANDSTONE = 0xa4634f, PINK_STONE = 0xc9a28e, BRONZE = 0x8a5f44, TIMBER = 0xb98b5a, SLATE = 0x56595f;

/** Lines of gilt in a panel, standing for names that cannot be read at this size. */
function giltLines(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rows: number, color = GILT): void {
  ctx.fillStyle = color;
  for (let i = 0; i < rows; i++) {
    const yy = y + (h * (i + 0.5)) / rows, lw = w * (0.55 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    ctx.fillRect(x + (w - lw) / 2, yy - h / rows / 5, lw, h / rows / 2.6);
  }
}

// --- the Hillsborough Memorial ----------------------------------------------

/** The tablet's face: the pediment with LIVERPOOL MEMORIAL and the bird in gold, two gilt panels of names, and the glass case of the flame between them. */
function hillsboroughFace(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // the granite, with its low pediment
  ctx.fillStyle = '#4a3026';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.16);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w, h * 0.16);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  fitText(ctx, 'LIVERPOOL', w * 0.3, h * 0.15, w * 0.3, h * 0.05, SERIF, GILT);
  fitText(ctx, 'MEMORIAL', w * 0.7, h * 0.15, w * 0.3, h * 0.05, SERIF, GILT);
  bird(ctx, w / 2 - h * 0.035, h * 0.1, h * 0.09, GILT);
  // the two panels of names, framed in gilt
  for (const x0 of [w * 0.06, w * 0.6]) {
    ctx.strokeStyle = GILT;
    ctx.lineWidth = Math.max(1, w * 0.008);
    ctx.strokeRect(x0, h * 0.25, w * 0.34, h * 0.62);
    ctx.fillStyle = '#3a241c';
    ctx.fillRect(x0 + 2, h * 0.25 + 2, w * 0.34 - 4, h * 0.62 - 4);
    giltLines(ctx, x0 + w * 0.03, h * 0.28, w * 0.28, h * 0.56, 24);
  }
  // the glass case of the eternal flame
  const g = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  g.addColorStop(0, '#9fa7a8');
  g.addColorStop(0.5, '#e8ecea');
  g.addColorStop(1, '#9fa7a8');
  ctx.fillStyle = g;
  ctx.fillRect(w * 0.44, h * 0.3, w * 0.12, h * 0.42);
  ctx.fillStyle = '#ff9a3a';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.62, w * 0.018, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hillsborough(k: Build): void {
  const b = k.b;
  // against the Main Stand's brick on 97 Avenue: the podium's face is at x -67.6
  const xw = -67.6, z = -18, W = m(3.6), H = m(3.1), D = m(0.45);
  b.box(xw - D, 0, z - W / 2, xw, H * 0.86, z + W / 2, GRANITE, { faces: 'NESWT' });
  // the pediment over it
  b.box(xw - D - m(0.05), H * 0.86, z - W / 2 - m(0.05), xw, H * 0.9, z + W / 2 + m(0.05), GRANITE, { faces: 'NESWTB' });
  decal(k, [360, 300], hillsboroughFace, xw - D - 0.02, H * 0.52, z, -1, 0, H);
  // the ledge along its foot and the low shelves either side, where flowers, scarves and pictures are laid
  b.box(xw - m(0.9), 0, z - m(4.2), xw, m(0.55), z + m(4.2), GRANITE, { faces: 'NESWT' });
  for (const s of [-1, 1]) b.box(xw - m(0.6), m(0.55), z + s * m(2.1) - m(0.9), xw, m(0.95), z + s * m(2.1) + m(0.9), GRANITE, { faces: 'NESWT' });
  // what is always laid there: flowers, scarves in red and white, and framed pictures
  const lay = [0xd71920, 0xffffff, 0xd71920, 0xf6c2c8, 0xffffff, 0xd71920, 0xfff2a8, 0xd71920];
  for (let i = 0; i < 16; i++) {
    const zz = z - m(3.9) + (i * m(7.8)) / 15, c = lay[i % lay.length];
    b.box(xw - m(1.6) - (i % 3) * m(0.15), 0, zz - m(0.22), xw - m(0.95), m(0.25) + (i % 2) * m(0.1), zz + m(0.22), c, { faces: 'NESWT' });
  }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) b.box(xw - m(0.45), m(0.95), z + s * m(2.1) - m(0.7) + j * m(0.45), xw - m(0.35), m(1.25), z + s * m(2.1) - m(0.4) + j * m(0.45), 0xf3efe6, { faces: 'NESWT' });
  // the flame burns at night
  k.glows.push({ x: xw - D - 0.05, y: H * 0.34, z, sx: m(0.15), sy: m(0.3), sz: m(0.15), color: '#ffa040' });
  k.lights.push({ x: xw - m(2), z, r: 4, color: '#ffd9a8', k: 0.5 });
}

// --- Forever 20 ---------------------------------------------------------------

/** The plinth's face: FOREVER 20 in dark red, and the brothers' names under it. No words of the song. */
function foreverPlinth(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  fitText(ctx, 'FOREVER 20', w / 2, h * 0.3, w * 0.86, h * 0.2, SERIF, '#7a1418');
  fitText(ctx, 'DIOGO JOTA', w / 2, h * 0.62, w * 0.7, h * 0.1, SERIF, '#7a1418');
  fitText(ctx, 'ANDRÉ SILVA', w / 2, h * 0.78, w * 0.7, h * 0.1, SERIF, '#7a1418');
}

function forever20(k: Build): void {
  const b = k.b;
  const cx = -77, cz = 6;
  // the garden: dark grey paving in front, raised beds edged in timber behind it, red flowers and a lawn
  b.box(cx - m(3.2), 0, cz - m(3.2), cx + m(3.2), 0.05, cz + m(3.2), SLATE, { faces: 'T' });
  for (const [x0, z0, x1, z1] of [[-3.2, -3.2, -1.6, 3.2], [-1.6, -3.2, 3.2, -2.4], [-1.6, 2.4, 3.2, 3.2]]) {
    b.box(cx + m(x0), 0, cz + m(z0), cx + m(x1), m(0.4), cz + m(z1), TIMBER, { faces: 'NESWT' });
    b.box(cx + m(x0) + 0.08, m(0.4), cz + m(z0) + 0.08, cx + m(x1) - 0.08, m(0.45), cz + m(z1) - 0.08, 0x4f8a3c, { faces: 'T' });
  }
  for (let i = 0; i < 18; i++) {
    const t = i / 17, onWest = i < 8;
    const x = onWest ? cx + m(-2.6) + (i % 2) * m(0.5) : cx + m(-1.2 + t * 4.2), z = onWest ? cz + m(-2.6 + (i / 7) * 5.2) : cz + (i % 2 ? m(2.8) : m(-2.8));
    b.box(x - m(0.13), m(0.45), z - m(0.13), x + m(0.13), m(0.72), z + m(0.13), i % 3 ? 0xd7262b : 0x2f6d33, { faces: 'NESWT' });
  }
  // the plinth, of rock-faced stone from Gondomar, with the bronze flower and the games controller on its top
  const pw = m(0.75), ph = m(1);
  b.box(cx - pw / 2, 0, cz - pw / 2, cx + pw / 2, ph, cz + pw / 2, PINK_STONE, { faces: 'NESWT' });
  b.box(cx - pw / 2 - 0.02, ph, cz - pw / 2 - 0.02, cx + pw / 2 + 0.02, ph + 0.05, cz + pw / 2 + 0.02, 0x9c7a69, { faces: 'NESWTB' });
  b.box(cx + m(0.12), ph + 0.05, cz - m(0.25), cx + m(0.3), ph + 0.09, cz - m(0.08), BRONZE, { faces: 'NESWT' });
  decal(k, [200, 260], foreverPlinth, cx + pw / 2 + 0.02, ph * 0.55, cz, 1, 0, ph * 0.9);
  // the heart: ribbons of bronze looping up from the plinth, after his celebration, catching the 20 and the 30
  const heart = (t: number): [number, number] => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
  for (const [scale, lean, color] of [[1, 0, BRONZE], [0.78, 0.35, 0xa8775a], [0.6, -0.3, 0x6f8a5f]] as const) {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 28; i++) {
      const [hx, hy] = heart((i / 28) * Math.PI * 2);
      const s = (m(1.4) * scale) / 34;
      pts.push([cx + hx * s * Math.sin(lean), ph + 0.1 + (hy + 17) * s, cz + hx * s * Math.cos(lean)]);
    }
    b.sweep(pts, pts.map(() => m(0.05)), color);
  }
  k.lights.push({ x: cx + m(2), z: cz, r: 3.5, color: '#ffe6c4', k: 0.4 });
}

// --- Forever Bound ------------------------------------------------------------

/** The marble face: IN MEMORIA E AMICIZIA, the bronze of two knotted scarves, FOREVER BOUND, and the names in gilt. */
function foreverBoundFace(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#eceae6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120,120,128,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(0, h * (0.1 * i));
    ctx.bezierCurveTo(w * 0.3, h * (0.1 * i + 0.05), w * 0.6, h * (0.1 * i - 0.04), w, h * (0.1 * i + 0.06));
    ctx.stroke();
  }
  fitText(ctx, 'IN MEMORIA', w / 2, h * 0.07, w * 0.8, h * 0.05, SERIF, '#a8853a');
  fitText(ctx, 'E AMICIZIA', w / 2, h * 0.13, w * 0.8, h * 0.05, SERIF, '#a8853a');
  // two scarves knotted together, hanging down: one red for Liverpool, one in black and white for Juventus
  ctx.lineCap = 'round';
  for (const [dx, color] of [[-0.06, '#5b3a2c'], [0.06, '#4a3a33']] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w * 0.11;
    ctx.beginPath();
    ctx.moveTo(w * (0.5 + dx), h * 0.22);
    ctx.quadraticCurveTo(w * (0.5 - dx * 2), h * 0.36, w * (0.5 + dx * 1.5), h * 0.52);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4a38';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.27, w * 0.1, h * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();
  fitText(ctx, 'FOREVER BOUND', w / 2, h * 0.6, w * 0.84, h * 0.06, SERIF, '#a8853a');
  giltLines(ctx, w * 0.12, h * 0.67, w * 0.76, h * 0.28, 12, '#b9995a');
}

function foreverBound(k: Build): void {
  const b = k.b;
  const cx = 40, cz = -89, W = m(1.7), D = m(1.1), H = m(4);
  // the pylon of red sandstone blocks, with a cap, and its marble face towards the stand
  b.box(cx - W / 2, 0, cz - D / 2, cx + W / 2, H, cz + D / 2, SANDSTONE, { faces: 'NESWT' });
  // the courses of its blocks, as thin bands a hair proud of the stone
  for (let y = m(0.8); y < H - 0.1; y += m(0.8)) b.box(cx - W / 2 - 0.01, y, cz - D / 2 - 0.01, cx + W / 2 + 0.01, y + 0.03, cz + D / 2 + 0.01, 0x8d5242, { faces: 'NESW' });
  b.box(cx - W / 2 - 0.05, H, cz - D / 2 - 0.05, cx + W / 2 + 0.05, H + m(0.25), cz + D / 2 + 0.05, 0x9a5a48, { faces: 'NESWTB' });
  // its face looks north across Anfield Road to the park, where the stand's roof does not hide it (a liberty: see NOTES.md)
  decal(k, [180, 300], foreverBoundFace, cx, H * 0.47, cz - D / 2 - 0.02, 0, -1, H * 0.82);
  // the low sandstone wall that curves behind it, and white flowers laid at its foot
  for (let i = -3; i <= 3; i++) {
    const a = (i / 3) * 0.9, r = m(4);
    const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r * 0.6;
    b.obox(x, m(0.45), z, m(0.75), m(0.45), m(0.22), a * 0.6, SANDSTONE, { faces: 'NESWT' });
  }
  for (let i = 0; i < 6; i++) b.box(cx - m(1.2) + i * m(0.45), 0, cz - D / 2 - m(0.55), cx - m(0.9) + i * m(0.45), m(0.3), cz - D / 2 - m(0.15), i % 2 ? 0xffffff : 0xe8f0e0, { faces: 'NESWT' });
  // its lamp post
  b.beam([cx + m(2.6), 0, cz - m(1.2)], [cx + m(2.6), m(4.5), cz - m(1.2)], m(0.09), m(0.07), 0x1f2226);
  k.glows.push({ x: cx + m(2.6), y: m(4.6), z: cz - m(1.2), sx: m(0.3), sy: m(0.3), sz: m(0.3), color: '#ffe2b0' });
}

/** Builds the three memorials. */
export function buildMemorials(k: Build): void {
  hillsborough(k);
  forever20(k);
  foreverBound(k);
}
