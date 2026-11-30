// The Kop's colour on a matchday: its banners hung along the front of the
// stand, flags waved on poles, the giant flag with the crest passed over the
// Kop before kick-off, the visitors' flags in the away end, and on the big days
// a mosaic of cards held up across the Kop. The director (show.ts) tells it
// about the day on every frame; this file does the rest.
//
// What it shows is taken from the photographs in references/anfield/kop-and-crest/
// and from docs/districts/research/anfield-the-kop-and-the-crest.md, sections 6
// to 8; where the two differ, the photographs win. The rules matter more than
// any one banner: no words of any song or chant (the anthem's title alone is
// allowed); nothing political, and no nation's flag; nothing about
// Hillsborough, or about Diogo Jota and André Silva, who are remembered at their
// memorials and never in the show, so no flame flags and no tribute banners; and
// no real person's face, only names, numbers, silhouettes, the Liver bird and
// the crest.
//
// Where it all goes:
//  - Banners hang on the Kop's front wall, under its first row, and over the
//    parapets at the back of its lower gangway mouths; a few on the other stands'
//    fronts and on the Anfield Road Stand's balcony; and the visitors' own, in
//    their two colours with their three letters, on the front of the away end.
//    Some of the Kop's change from one matchday to the next.
//  - Flags on short poles are held up over the heads of the crowd: a few hundred
//    on the Kop, some in every stand, the visitors' in the away end. Big flags,
//    and the banners that are held up on poles, wave in the Kop's front rows.
//  - The giant flag with the crest is passed over the Kop at the walk-out; on
//    the big days it goes over the Anfield Road Stand's home end instead, while
//    the Kop holds up a picture in cards.
//
// Everything moves in the shaders: a banner unrolls, a flag rises, waves and
// goes, the giant flag rides the hands under it, and the cards go up in a wave
// from the front. What the frame itself does is a few dozen numbers.

import * as THREE from 'three';
import { rng } from '../../engine/geo';
import { patch, toon } from '../../engine/look/materials';
import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';
import { BIRD_H, H as BIRD_FULL, W as BIRD_W } from './liverbird';
import { bird, crest } from './marks';
import type { Phase } from './match';
import { m } from './plan';
import { FRAMES, SEATING, SEAT_ROWS, toBoard, type Frame, type SeatRow } from './standkit';

export interface Banners {
  /** Where the day is, on every frame. */
  day(d: DayInfo): void;
  /** Called on every frame. */
  update(dt: number, time: number, night: number): void;
}

type V3 = [number, number, number];
type V4 = [number, number, number, number];
type Ctx = CanvasRenderingContext2D;
type Paint = (c: Ctx, w: number, h: number) => void;

// ---------------------------------------------------------------------------
// Colours and lettering
// ---------------------------------------------------------------------------

const RED = '#c8102e', CLOTH = '#c41330', WHITE = '#f6f4ee', YELLOW = '#f6c700', GOLD = '#dcae3f';
const ORANGE = '#e8582c', INK = '#1d1d1f', OLIVE = '#435f38', POLE = '#3b3b40', SHEET = '#ecebe5';
const SANS = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const PAINTED = "Impact, Haettenschweiler, 'Arial Narrow', 'Arial Black', sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";

/** Pixels to a metre of cloth on the sheets the banners and flags are painted on. */
const PX = 44;

/** How wide the Liver bird is when it is `h` high: alone, and with L.F.C. under it. */
const birdW = (h: number): number => (h * BIRD_W) / BIRD_H;
const birdWL = (h: number): number => (h * BIRD_W) / BIRD_FULL;

// ---------------------------------------------------------------------------
// What the banners are made of
// ---------------------------------------------------------------------------

/** Words set to fit a width, centred on (x, y), at most `size` pixels to the em. */
function fit(c: Ctx, text: string, x: number, y: number, maxW: number, size: number, family: string, fill: string, style = 'bold', stroke?: [string, number]): void {
  let px = Math.max(3, size);
  c.font = `${style} ${px}px ${family}`;
  const w = c.measureText(text).width;
  if (w > maxW) {
    px = Math.max(3, (px * maxW) / w);
    c.font = `${style} ${px}px ${family}`;
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = stroke[1];
    c.strokeStyle = stroke[0];
    c.strokeText(text, x, y);
  }
  c.fillStyle = fill;
  c.fillText(text, x, y);
}

/** Cloth of one colour, with a faint seam where its panels are sewn together every `panel` pixels. */
function cloth(c: Ctx, w: number, h: number, colour: string, panel = 0): void {
  c.fillStyle = colour;
  c.fillRect(0, 0, w, h);
  if (panel <= 0) return;
  c.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let x = panel; x < w - panel * 0.3; x += panel) c.fillRect(Math.round(x), 0, 1, h);
}

/** Squares of two colours, `nx` across and `ny` down. */
function chequers(c: Ctx, x: number, y: number, w: number, h: number, nx: number, ny: number, a: string, b: string): void {
  const cw = w / nx, ch = h / ny;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      c.fillStyle = (i + j) % 2 ? b : a;
      c.fillRect(x + i * cw, y + j * ch, Math.ceil(cw), Math.ceil(ch));
    }
  }
}

/** A five-pointed star, filled, or drawn in outline `line` thick. */
function star(c: Ctx, cx: number, cy: number, r: number, fill: string, line = 0): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.closePath();
  if (line > 0) {
    c.lineWidth = line;
    c.lineJoin = 'miter';
    c.strokeStyle = fill;
    c.stroke();
  } else {
    c.fillStyle = fill;
    c.fill();
  }
}

/** The European Cup, `h` high with the middle of its rim at (cx, top): a deep bowl on a short stem, a stepped foot, and the great handles it is named for. It is as wide as it is high. */
function cup(c: Ctx, cx: number, top: number, h: number, fill: string): void {
  const s = h / 100;
  c.save();
  c.translate(cx, top);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  c.fillRect(-27, 0, 54, 6);
  c.beginPath();
  c.moveTo(-26, 5);
  c.lineTo(26, 5);
  c.bezierCurveTo(26, 34, 17, 52, 6, 58);
  c.lineTo(-6, 58);
  c.bezierCurveTo(-17, 52, -26, 34, -26, 5);
  c.fill();
  c.fillRect(-4.5, 56, 9, 19);
  c.beginPath();
  c.ellipse(0, 66, 9, 3.5, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(-13, 74);
  c.lineTo(13, 74);
  c.lineTo(22, 90);
  c.lineTo(-22, 90);
  c.closePath();
  c.fill();
  c.fillRect(-24, 90, 48, 10);
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  for (const k of [-1, 1]) {
    c.beginPath();
    c.moveTo(k * 24, 9);
    c.bezierCurveTo(k * 54, 2, k * 55, 41, k * 15, 47);
    c.stroke();
  }
  c.restore();
}

/** A head and shoulders in profile, as a stencil: its outline and nothing of a face in it. `h` high and five sixths of that wide, facing left unless `right`. */
function profile(c: Ctx, x: number, y: number, h: number, fill: string, right = false): void {
  const s = h / 120;
  c.save();
  c.translate(right ? x + 100 * s : x, y);
  c.scale(right ? -s : s, s);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(44, 10);
  c.quadraticCurveTo(62, 0, 77, 13);
  c.bezierCurveTo(88, 24, 86, 46, 74, 58);
  c.lineTo(70, 72);
  c.bezierCurveTo(84, 80, 98, 88, 100, 104);
  c.lineTo(100, 120);
  c.lineTo(0, 120);
  c.lineTo(0, 106);
  c.bezierCurveTo(6, 92, 24, 86, 38, 80);
  c.lineTo(41, 70);
  c.quadraticCurveTo(33, 68, 32, 61);
  c.lineTo(31, 55);
  c.lineTo(27, 52);
  c.lineTo(30, 47);
  c.lineTo(23, 41);
  c.lineTo(30, 31);
  c.quadraticCurveTo(31, 17, 44, 10);
  c.closePath();
  c.fill();
  c.restore();
}

/** A figure seen from behind with both arms raised, in one colour, with a name and a number on its back in another: `h` high, centred on cx. */
function backFigure(c: Ctx, cx: number, top: number, h: number, fill: string, ink: string, name: string, number: string): void {
  const s = h / 140;
  c.save();
  c.translate(cx, top);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  c.lineCap = 'round';
  c.lineWidth = 13;
  c.beginPath();
  c.moveTo(-24, 54);
  c.lineTo(-46, 6);
  c.moveTo(24, 54);
  c.lineTo(46, 6);
  c.stroke();
  c.beginPath();
  c.arc(0, 32, 13, 0, Math.PI * 2);
  c.fill();
  c.fillRect(-6, 40, 12, 12);
  c.beginPath();
  c.moveTo(-31, 50);
  c.lineTo(31, 50);
  c.lineTo(26, 140);
  c.lineTo(-26, 140);
  c.closePath();
  c.fill();
  fit(c, name, 0, 66, 50, 11, SANS, ink);
  fit(c, number, 0, 100, 40, 44, SANS, ink);
  c.restore();
}

/** A player from behind in Liverpool's red, a name and a number on his shirt: `h` high, centred on cx. */
function shirtBack(c: Ctx, cx: number, top: number, h: number, name: string, number: string): void {
  const s = h / 140;
  const SKIN = '#7a4e36', HAIR = '#202020';
  c.save();
  c.translate(cx, top);
  c.scale(s, s);
  c.fillStyle = SKIN;
  c.fillRect(-16, 112, 12, 28);
  c.fillRect(4, 112, 12, 28);
  c.fillRect(-37, 46, 10, 46);
  c.fillRect(27, 46, 10, 46);
  c.fillStyle = RED;
  c.beginPath();
  c.moveTo(-26, 22);
  c.lineTo(26, 22);
  c.lineTo(39, 29);
  c.lineTo(39, 49);
  c.lineTo(28, 49);
  c.lineTo(25, 92);
  c.lineTo(-25, 92);
  c.lineTo(-28, 49);
  c.lineTo(-39, 49);
  c.lineTo(-39, 29);
  c.closePath();
  c.fill();
  c.fillRect(-25, 91, 50, 23);
  c.fillStyle = SKIN;
  c.fillRect(-5, 13, 10, 11);
  c.fillStyle = HAIR;
  c.beginPath();
  c.arc(0, 9, 11, 0, Math.PI * 2);
  c.fill();
  fit(c, name, 0, 36, 40, 10, SANS, WHITE);
  fit(c, number, 0, 64, 36, 36, SANS, WHITE);
  c.restore();
}

/** The famous Kopite of the fans' flag: a cartoon, not anybody's likeness, in a red jumper and a bobble hat. */
function kopite(c: Ctx, cx: number, top: number, h: number): void {
  const s = h / 120;
  c.save();
  c.translate(cx, top);
  c.scale(s, s);
  c.fillStyle = '#2d3442';
  c.fillRect(-14, 84, 11, 34);
  c.fillRect(3, 84, 11, 34);
  c.fillStyle = RED;
  c.beginPath();
  c.ellipse(0, 62, 24, 28, 0, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = RED;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-18, 52);
  c.lineTo(-40, 34);
  c.stroke();
  fit(c, 'Kopite', 2, 68, 34, 10, SERIF, WHITE, 'italic bold');
  c.fillStyle = '#f1d3b5';
  c.beginPath();
  c.arc(0, 26, 15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  for (const ex of [-5, 5]) {
    c.beginPath();
    c.arc(ex, 25, 1.9, 0, Math.PI * 2);
    c.fill();
  }
  c.lineWidth = 1.8;
  c.strokeStyle = INK;
  c.beginPath();
  c.arc(0, 29, 6, 0.25, Math.PI - 0.25);
  c.stroke();
  c.fillStyle = RED;
  c.beginPath();
  c.arc(0, 18, 15.5, Math.PI, 0);
  c.fill();
  c.fillStyle = WHITE;
  c.fillRect(-15.5, 14, 31, 4);
  c.beginPath();
  c.arc(0, 2, 5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** An arrow pointing right, from x to x + w, its middle at height y. */
function arrow(c: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y - h * 0.17);
  c.lineTo(x + w * 0.6, y - h * 0.17);
  c.lineTo(x + w * 0.6, y - h * 0.5);
  c.lineTo(x + w, y);
  c.lineTo(x + w * 0.6, y + h * 0.5);
  c.lineTo(x + w * 0.6, y + h * 0.17);
  c.lineTo(x, y + h * 0.17);
  c.closePath();
  c.fill();
}

// ---------------------------------------------------------------------------
// The banners, as the photographs show them
// ---------------------------------------------------------------------------

/** A banner's picture: how big it hangs (in metres) where it hangs first, its ground and how it is painted. */
interface Design { w: number; h: number; ground: string; paint: Paint }
const D = (w: number, h: number, ground: string, paint: Paint): Design => ({ w, h, ground, paint });

/** The six finals, as the banner of February 2023 has them in its cups. */
const SIX: [string, string, string][] = [['ROME', 'May 25th', '77'], ['LONDON', 'May 10th', '78'], ['PARIS', 'May 27th', '81'], ['ROME', 'May 30th', '84'], ['ISTANBUL', 'May 25th', '05'], ['MADRID', 'June 1st', '19']];

/** The first five, as Support & Believe has them along its foot. */
const FIVE: [string, string][] = [['1977', 'ROME'], ['1978', 'LONDON'], ['1981', 'PARIS'], ['1984', 'ROME'], ['2005', 'ISTANBUL']];

/** The 1921-22 side on the Untouchables banner, in small script either side of the bird. */
const UNTOUCHABLES = ['Ephraim Longworth', 'Walter Wadsworth', 'Tom Bromilow', 'Francis Checkland', 'Frank Mitchell', 'Harry Chambers', 'Elisha Scott', 'Jock McNab', 'John Bamber', 'Cyril Gilhespy', 'Bill Connell', 'Dick Forshaw', 'George Fleming', 'Donald McKinlay', 'Dick Johnson', 'Bill Cunningham', 'Tommy Lucas', 'Bert Riley', 'Harold Wadsworth', 'Harry Beadles', 'Billy Matthews', 'Charlie Wilson', 'Jack Sambrook', 'Ted Parry', 'Danny Shone', 'Joe Hewitt', 'Harry Lewis', 'Bill Lacey', 'Fred Hopkin', 'David Pratt'];

// --- along the front of the Kop, a metre and a fifth deep: each as long as its own proportions make it ---

/** Six European Cups with their finals in them, along the front of the Kop before Real Madrid, February 2023 (photograph 41). */
const SIX_CUPS = D(11.4, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH, h * 2.3);
  SIX.forEach(([city, date, year], i) => {
    const cx = (w / 6) * (i + 0.5), ch = h * 0.9, top = h * 0.05;
    cup(c, cx, top, ch, WHITE);
    fit(c, city, cx, top + ch * 0.15, ch * 0.44, ch * 0.11, SANS, CLOTH);
    fit(c, date, cx, top + ch * 0.26, ch * 0.4, ch * 0.09, SERIF, CLOTH);
    fit(c, year, cx, top + ch * 0.42, ch * 0.4, ch * 0.22, PAINTED, CLOTH);
  });
});
/** The anthem's title, and nothing more of it: red on white. */
const YNWA_WHITE = D(12, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE, h * 3);
  c.strokeStyle = RED;
  c.lineWidth = h * 0.06;
  c.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h - h * 0.2);
  fit(c, "YOU'LL NEVER WALK ALONE", w / 2, h * 0.53, w * 0.9, h * 0.66, SANS, RED);
});
/** Allez les Rouges, with its yellow stars, before PSG, September 2018 (photograph 31). */
const ALLEZ = D(16.5, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE, h * 3);
  const size = h * 0.8;
  c.font = `bold ${size}px ${SANS}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  let x = w * 0.03;
  for (const [word, col] of [['ALLEZ', RED], ['LES', YELLOW], ['ROUGES', RED]] as const) {
    if (col === YELLOW) {
      c.lineWidth = size * 0.05;
      c.strokeStyle = '#b48700';
      c.strokeText(word, x, h * 0.55);
    }
    c.fillStyle = col;
    c.fillText(word, x, h * 0.55);
    x += c.measureText(`${word} `).width;
  }
  const x0 = x + h * 0.5, step = (w - x0 - h * 0.55) / 4;
  for (let i = 0; i < 5; i++) star(c, x0 + step * i, h * 0.5, h * 0.36, YELLOW);
});
/** Champions of Europe, in red on white along the front, as under the mosaic of August 2019 (photograph 51). */
const CHAMPIONS = D(14.4, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE, h * 3);
  fit(c, 'CHAMPIONS OF EUROPE', w / 2, h * 0.55, w * 0.94, h * 0.8, SANS, RED);
});
/** Them Scousers Again, with four European Cups: Istanbul, 2005 (photograph 26). */
const SCOUSERS = D(3.6, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'THEM SCOUSERS', w / 2, h * 0.27, w * 0.94, h * 0.5, PAINTED, WHITE, 'normal');
  fit(c, 'AGAIN', w / 2, h * 0.74, w * 0.36, h * 0.5, PAINTED, WHITE, 'normal');
  for (const x of [0.1, 0.24, 0.76, 0.9]) cup(c, w * x, h * 0.52, h * 0.42, WHITE);
});
/** Make Us Dream, before Chelsea in the semi-final, May 2005 (photograph 27). */
const DREAM = D(2.0, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'MAKE US', w / 2, h * 0.3, w * 0.86, h * 0.44, PAINTED, WHITE, 'normal');
  fit(c, 'DREAM', w / 2, h * 0.72, w * 0.86, h * 0.44, PAINTED, WHITE, 'normal');
});
/** Rafa, the same night. */
const RAFA = D(3.4, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'RAFA', w / 2, h * 0.55, w * 0.84, h * 0.95, PAINTED, WHITE, 'normal');
});
/** Doubters, believers, conquerors, in red with arrows on white: Jürgen Klopp's farewell, May 2024 (photograph 53). */
const DOUBTERS = D(16.7, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE, h * 3);
  const words = ['DOUBTERS', 'BELIEVERS', 'CONQUERORS'];
  let size = h * 0.66;
  c.font = `bold ${size}px ${SANS}`;
  const aw = h * 1.1, gap = h * 0.35;
  let widths = words.map((t) => c.measureText(t).width);
  let total = widths.reduce((a, b) => a + b, 0) + 2 * (aw + 2 * gap);
  if (total > w * 0.95) {
    size *= (w * 0.95 - 2 * (aw + 2 * gap)) / (total - 2 * (aw + 2 * gap));
    c.font = `bold ${size}px ${SANS}`;
    widths = words.map((t) => c.measureText(t).width);
    total = widths.reduce((a, b) => a + b, 0) + 2 * (aw + 2 * gap);
  }
  let x = (w - total) / 2;
  c.fillStyle = RED;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  words.forEach((t, i) => {
    c.fillStyle = RED;
    c.fillText(t, x, h * 0.55);
    x += widths[i];
    if (i < 2) {
      arrow(c, x + gap, h * 0.5, aw, h * 0.42, RED);
      x += aw + 2 * gap;
    }
  });
});
/** Our Number 9, red on white with trophies: Roberto Firmino's farewell, May 2023 (photograph 34). */
const NUMBER9 = D(9.6, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE, h * 3);
  fit(c, 'OUR NUMBER 9', w / 2, h * 0.55, w * 0.56, h * 0.78, SANS, RED);
  for (const x of [0.07, 0.16, 0.84, 0.93]) cup(c, w * x, h * 0.14, h * 0.72, RED);
});
/** Thanks Bobby La, the same day. */
const BOBBY = D(4.0, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'THANKS BOBBY LA', w / 2, h * 0.55, w * 0.92, h * 0.6, PAINTED, WHITE, 'normal');
});
/** Jürgen's Believers, in white with gold stars, the day of the farewell. */
const BELIEVERS = D(4.8, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  for (let i = 0; i < 5; i++) star(c, w * (0.3 + i * 0.1), h * 0.2, h * 0.11, YELLOW);
  fit(c, "Jürgen's Believers", w / 2, h * 0.62, w * 0.92, h * 0.55, SERIF, WHITE, 'italic bold');
});

// --- the fans' own banners, as every stand has them: the club's name, its bird, its colours ---

const LFC_BIRDS = D(6, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  const bh = h * 0.8;
  for (const x of [h * 0.18, w - h * 0.18 - birdW(bh)]) bird(c, x, h * 0.1, bh, WHITE);
  fit(c, 'LIVERPOOL F.C.', w / 2, h * 0.55, w - h * 1.6, h * 0.62, SANS, WHITE);
});
const CHEQUERED = D(4.8, 1.2, RED, (c, w, h) => {
  chequers(c, 0, 0, w, h, Math.max(4, Math.round((w / h) * 3)), 3, RED, WHITE);
  c.fillStyle = WHITE;
  c.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.76);
  c.strokeStyle = RED;
  c.lineWidth = h * 0.05;
  c.strokeRect(w * 0.3, h * 0.12, w * 0.4, h * 0.76);
  fit(c, 'L.F.C.', w / 2, h * 0.53, w * 0.34, h * 0.62, SERIF, RED);
});
const BIRD_WHITE = D(4.8, 1.2, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE);
  c.fillStyle = RED;
  c.fillRect(0, 0, w, h * 0.08);
  c.fillRect(0, h * 0.92, w, h * 0.08);
  const bh = h * 0.72;
  bird(c, w * 0.08, h * 0.14, bh, RED);
  fit(c, 'LIVERPOOL', w * 0.58, h * 0.53, w * 0.66, h * 0.62, SERIF, RED);
});
const YNWA_RED = D(9.6, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH, h * 3);
  fit(c, "YOU'LL NEVER WALK ALONE", w / 2, h * 0.53, w * 0.92, h * 0.66, SANS, WHITE);
});
const KINGS_WIDE = D(5.4, 1.2, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'KINGS OF EUROPE', w * 0.5, h * 0.42, w * 0.9, h * 0.56, PAINTED, WHITE, 'normal');
  for (let i = 0; i < 6; i++) star(c, w * (0.3 + i * 0.08), h * 0.82, h * 0.1, YELLOW);
});

// --- over the gangway mouths, half as deep again ---

/** The Untouchables, the 2022 replica of the club's first known banner, of 1922 (photograph 22). */
const UNTOUCHABLE = D(1.9, 1.35, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'L F C', w / 2, h * 0.1, w * 0.4, h * 0.18, SANS, WHITE);
  fit(c, 'The', w / 2, h * 0.215, w * 0.2, h * 0.09, SERIF, GOLD);
  fit(c, 'Untouchables', w / 2, h * 0.3, w * 0.38, h * 0.11, SERIF, GOLD);
  fit(c, 'MATT', w * 0.17, h * 0.06, w * 0.24, h * 0.07, SANS, WHITE);
  fit(c, 'McQUEEN', w * 0.17, h * 0.13, w * 0.26, h * 0.07, SANS, WHITE);
  fit(c, 'DAVID', w * 0.82, h * 0.1, w * 0.24, h * 0.07, SANS, WHITE);
  fit(c, 'ASHWORTH', w * 0.82, h * 0.17, w * 0.28, h * 0.07, SANS, WHITE);
  UNTOUCHABLES.forEach((name, i) => {
    const left = i < 15, k = left ? i : i - 15;
    const x = left ? w * (0.13 + (k % 2) * 0.14) : w * (0.72 + (k % 2) * 0.14), y = h * (0.24 + Math.floor(k / 2) * 0.05);
    fit(c, name, x, y, w * 0.13, h * 0.03, SERIF, WHITE, 'italic');
  });
  const bh = h * 0.36;
  bird(c, w * 0.53 - birdW(bh) / 2, h * 0.36, bh, WHITE);
  fit(c, 'FIRST', w * 0.25, h * 0.66, w * 0.32, h * 0.15, SANS, WHITE);
  fit(c, 'DIVISION', w * 0.77, h * 0.66, w * 0.38, h * 0.15, SANS, WHITE);
  fit(c, 'LEAGUE CHAMPIONS', w / 2, h * 0.79, w * 0.92, h * 0.15, SANS, WHITE);
  fit(c, '1900-1 1905-6 1921-22 1922-23', w / 2, h * 0.92, w * 0.95, h * 0.12, SANS, WHITE);
});
/** The year of the neighbours' last trophy, in marker on a white sheet: the derby of January 2018 (photograph 32). Only on a derby day. */
const Y1995 = D(1.1, 1.35, SHEET, (c, w, h) => {
  cloth(c, w, h, SHEET);
  c.save();
  c.translate(w / 2, h * 0.55);
  c.rotate(-0.04);
  fit(c, '1995', 0, 0, w * 0.92, h * 0.5, HAND, INK, 'bold');
  c.restore();
});
/** The King, made wide to hang over a gangway mouth: the words and a silhouette. */
const KING_WIDE = D(2.6, 1.35, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'THE', w * 0.3, h * 0.3, w * 0.5, h * 0.36, PAINTED, WHITE, 'normal');
  fit(c, 'KING', w * 0.3, h * 0.68, w * 0.52, h * 0.46, PAINTED, WHITE, 'normal');
  const ph = h * 0.88;
  profile(c, w * 0.62, h - ph, ph, WHITE);
});

// --- held up on poles in the Kop's front rows at the walk-out ---

/** The managers banner: Shankly, Paisley, Fagan, Dalglish, Benítez, Klopp and Slot, the seven who won the league or the European Cup, as grey heads in a row with a yellow star (photographs 36 and 37). Here the heads are silhouettes. */
const MANAGERS = D(6, 3, '#cf1f2a', (c, w, h) => {
  cloth(c, w, h, '#cf1f2a', w / 3);
  star(c, h * 0.2, h * 0.24, h * 0.15, YELLOW, h * 0.018);
  for (let i = 0; i < 7; i++) {
    const hh = h * (0.6 + 0.05 * Math.sin(i * 2.3)), x = w * 0.13 + i * w * 0.1, y = h * 0.95 - hh;
    profile(c, x + h * 0.02, y + h * 0.015, hh, '#7f858c', true);
    profile(c, x, y, hh, i % 2 ? '#e4e6e9' : '#cfd3d8', true);
  }
});
/** The King, Kenny Dalglish: the words over a white stencil, May 2023 (photograph 40). The flame beside the words is left out, and the stencil is a silhouette. */
const KING = D(2, 4, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  fit(c, 'THE KING', w / 2, h * 0.11, w * 0.84, h * 0.13, PAINTED, WHITE, 'normal');
  const ph = Math.min(h * 0.64, w * 0.95 * 1.2);
  profile(c, (w - ph / 1.2) / 2, h - ph, ph, WHITE);
});
/** Kings of Europe, a tall red banner with the cup and six stars (photographs 37 and 44). */
const KINGS_EUROPE = D(2, 3.5, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH);
  cup(c, w / 2, h * 0.05, Math.min(h * 0.26, w * 0.8), WHITE);
  fit(c, 'KINGS', w / 2, h * 0.43, w * 0.9, h * 0.16, PAINTED, WHITE, 'normal');
  for (let i = 0; i < 6; i++) star(c, w * (0.14 + i * 0.144), h * 0.55, w * 0.06, YELLOW);
  fit(c, 'OF', w / 2, h * 0.66, w * 0.4, h * 0.13, PAINTED, WHITE, 'normal');
  fit(c, 'EUROPE', w / 2, h * 0.83, w * 0.92, h * 0.16, PAINTED, WHITE, 'normal');
});
/** Liverpool F.C., Support & Believe, with the Liver birds in gold and the first five European Cups (photographs 28 and 29). */
const SUPPORT = D(6, 3, CLOTH, (c, w, h) => {
  cloth(c, w, h, CLOTH, w / 4);
  fit(c, 'LIVERPOOL F.C.', w / 2, h * 0.16, w * 0.62, h * 0.17, SANS, WHITE);
  fit(c, 'SUPPORT & BELIEVE', w / 2, h * 0.36, w * 0.68, h * 0.17, SANS, WHITE);
  const bh = h * 0.36;
  for (const x of [0.09, 0.91]) bird(c, w * x - birdWL(bh) / 2, h * 0.05, bh, GOLD, true);
  FIVE.forEach(([year, city], i) => {
    const cx = w * (0.18 + 0.16 * i);
    fit(c, year, cx, h * 0.56, w * 0.12, h * 0.1, SANS, WHITE);
    cup(c, cx, h * 0.62, h * 0.24, WHITE);
    fit(c, city, cx, h * 0.93, w * 0.15, h * 0.09, SANS, WHITE);
  });
});
/** Steven Gerrard from behind, arms raised, under a wrestler's words, January 2015 (photograph 42). */
const GERRARD = D(3, 4.5, ORANGE, (c, w, h) => {
  cloth(c, w, h, ORANGE);
  fit(c, 'THE BEST THERE IS, THE BEST THERE WAS', w / 2, h * 0.07, w * 0.92, h * 0.06, PAINTED, WHITE, 'normal');
  fit(c, 'AND THE BEST THERE EVER WILL BE', w / 2, h * 0.14, w * 0.84, h * 0.06, PAINTED, WHITE, 'normal');
  backFigure(c, w / 2, h * 0.21, h * 0.79, WHITE, ORANGE, 'GERRARD', '8');
});
/** Virgil van Dijk from behind, the European Cup at his side, unveiled in December 2022 (photograph 39). */
const VIRGIL = D(4, 2.5, WHITE, (c, w, h) => {
  cloth(c, w, h, WHITE);
  shirtBack(c, w * 0.42, h * 0.05, h * 0.95, 'VIRGIL', '4');
  cup(c, w * 0.74, h * 0.44, h * 0.48, '#7b8189');
});

// --- the flags: small ones on short poles, and big ones in the front rows ---

const FLAG_BIRD: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  const bh = h * 0.8;
  bird(c, w / 2 - birdW(bh) / 2, h * 0.1, bh, WHITE);
};
const FLAG_BIRD_LFC: Paint = (c, w, h) => {
  cloth(c, w, h, WHITE);
  c.strokeStyle = RED;
  c.lineWidth = h * 0.07;
  c.strokeRect(h * 0.035, h * 0.035, w - h * 0.07, h - h * 0.07);
  const bh = h * 0.84;
  bird(c, w / 2 - birdWL(bh) / 2, h * 0.08, bh, RED, true);
};
const FLAG_QUARTERS: Paint = (c, w, h) => chequers(c, 0, 0, w, h, 2, 2, RED, WHITE);
const FLAG_RW: Paint = (c, w, h) => chequers(c, 0, 0, w, h, 6, 4, RED, WHITE);
const FLAG_RY: Paint = (c, w, h) => chequers(c, 0, 0, w, h, 6, 4, RED, YELLOW);
const FLAG_HALVES: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  c.fillStyle = YELLOW;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, 0);
  c.lineTo(0, h);
  c.closePath();
  c.fill();
  bird(c, w * 0.1, h * 0.08, h * 0.55, RED);
};
const FLAG_LFC: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  fit(c, 'LFC', w / 2, h * 0.55, w * 0.8, h * 0.8, SANS, WHITE);
};
const FLAG_YNWA: Paint = (c, w, h) => {
  cloth(c, w, h, WHITE);
  fit(c, 'YNWA', w / 2, h * 0.55, w * 0.84, h * 0.72, SANS, RED);
};
const FLAG_CUP: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  cup(c, w / 2, h * 0.1, h * 0.8, WHITE);
};
const FLAG_GOLD: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  const bh = h * 0.88;
  bird(c, w / 2 - birdWL(bh) / 2, h * 0.06, bh, GOLD, true);
};
const FLAG_CUP6: Paint = (c, w, h) => {
  cloth(c, w, h, RED);
  cup(c, w * 0.5, h * 0.08, h * 0.84, WHITE);
  fit(c, '6', w * 0.5, h * 0.3, w * 0.2, h * 0.34, SANS, RED);
};
const FLAG_FAMOUS: Paint = (c, w, h) => {
  cloth(c, w, h, WHITE);
  c.save();
  c.translate(w * 0.34, h * 0.17);
  c.rotate(-0.12);
  fit(c, 'FAMOUS', 0, 0, w * 0.58, h * 0.26, PAINTED, RED, 'normal');
  c.restore();
  kopite(c, w * 0.62, h * 0.16, h * 0.8);
};

/** The small flags of the home stands, and how often each is seen (photographs 27 to 34, 41, 48 and 49). */
const SMALL_FLAGS: [Paint, number][] = [
  [FLAG_BIRD, 3], [FLAG_BIRD_LFC, 3], [FLAG_QUARTERS, 2], [FLAG_RW, 3], [FLAG_RY, 2],
  [FLAG_HALVES, 2], [FLAG_LFC, 1.5], [FLAG_YNWA, 1.2], [FLAG_CUP, 1], [FLAG_GOLD, 1.5],
];

// --- the visitors': their two colours and their three letters, drawn again for each club ---

type AwayPaint = (c: Ctx, w: number, h: number, a: string, b: string, code: string) => void;
const AWAY_PANEL: AwayPaint = (c, w, h, a, b, code) => {
  cloth(c, w, h, a);
  c.strokeStyle = b;
  c.lineWidth = h * 0.12;
  c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
  fit(c, code, w / 2, h * 0.55, w * 0.8, h * 0.82, SANS, b);
};
const AWAY_STRIPES: AwayPaint = (c, w, h, a, b, code) => {
  const n = 10;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? b : a;
    c.fillRect((i * w) / n, 0, w / n + 1, h);
  }
  c.fillStyle = a;
  c.fillRect(w * 0.3, h * 0.08, w * 0.4, h * 0.84);
  fit(c, code, w / 2, h * 0.55, w * 0.36, h * 0.78, SANS, b);
};
const AWAY_REVERSE: AwayPaint = (c, w, h, a, b, code) => AWAY_PANEL(c, w, h, b, a, code);
const AWAY_CHEQUERS: AwayPaint = (c, w, h, a, b, code) => {
  chequers(c, 0, 0, w, h, 12, 2, a, b);
  c.fillStyle = b;
  c.fillRect(w * 0.34, 0, w * 0.32, h);
  fit(c, code, w / 2, h * 0.55, w * 0.28, h * 0.78, SANS, a);
};
const AWAY_BANNERS: [AwayPaint, number][] = [[AWAY_PANEL, 6.5], [AWAY_STRIPES, 6], [AWAY_REVERSE, 5], [AWAY_CHEQUERS, 6]];
const AWAY_FLAGS: AwayPaint[] = [
  (c, w, h, a, b) => {
    cloth(c, w, h, a);
    c.fillStyle = b;
    c.fillRect(w / 2, 0, w / 2, h);
  },
  (c, w, h, a, b) => chequers(c, 0, 0, w, h, 2, 2, a, b),
  (c, w, h, a, b) => {
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? b : a;
      c.fillRect((i * w) / 5, 0, w / 5 + 1, h);
    }
  },
  (c, w, h, a, b, code) => {
    cloth(c, w, h, a);
    fit(c, code, w / 2, h * 0.55, w * 0.84, h * 0.78, SANS, b);
  },
  (c, w, h, a, b, code) => {
    cloth(c, w, h, b);
    fit(c, code, w / 2, h * 0.55, w * 0.84, h * 0.78, SANS, a);
  },
];

// ---------------------------------------------------------------------------
// The giant flag and the cards
// ---------------------------------------------------------------------------

/**
 * The giant flag passed over the Kop, as photographs 46, 47 and 37 show it:
 * the crest in colour on white, green panels down each side with gold cups,
 * a red band of yellow stars along the top, red-and-white chequers round the
 * edge, stars about the crest, and the European Cup in a red roundel with
 * its 6. The pictures of players on the real one are left out.
 */
function giantFlag(c: Ctx, w: number, h: number): void {
  c.fillStyle = WHITE;
  c.fillRect(0, 0, w, h);
  const q = h / 20, r = rng(1892);
  // the chequers, two squares deep, red and white with a yellow one now and then
  for (let j = 0; j < 20; j++) {
    for (let i = 0; i < Math.ceil(w / q); i++) {
      const edge = j < 2 || j >= 18 || i < 2 || i * q >= w - 2 * q;
      if (!edge) continue;
      c.fillStyle = (i + j) % 2 ? RED : r() < 0.18 ? YELLOW : WHITE;
      c.fillRect(i * q, j * q, Math.ceil(q), Math.ceil(q));
    }
  }
  // the red band along the top, with its stars
  c.fillStyle = RED;
  c.fillRect(2 * q, 2 * q, w - 4 * q, 2.2 * q);
  for (let i = 0; i < 11; i++) star(c, 3.5 * q + (i * (w - 7 * q)) / 10, 3.1 * q, 0.75 * q, YELLOW);
  // the green panels down each side, with their cups
  for (const x0 of [3 * q, w - 6.2 * q]) {
    c.fillStyle = OLIVE;
    c.fillRect(x0, 4.8 * q, 3.2 * q, 12.6 * q);
    for (let k = 0; k < 5; k++) cup(c, x0 + 1.6 * q, 5.6 * q + k * 2.45 * q, 1.5 * q, GOLD);
  }
  // stars about the crest
  for (const [x, y] of [[0.3, 0.33], [0.7, 0.33], [0.27, 0.62], [0.73, 0.62], [0.36, 0.82], [0.64, 0.82]]) star(c, w * x, h * y, q * 0.8, YELLOW);
  // the crest
  const ch = 12.2 * q, cw = (ch * 244) / 333;
  c.save();
  c.translate(w / 2 - cw / 2, 4.6 * q);
  crest(c, cw, ch, 'colour', null);
  c.restore();
  // the European Cup in its roundel, at the foot
  c.fillStyle = RED;
  c.beginPath();
  c.arc(w / 2, 17.6 * q, 1.55 * q, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = WHITE;
  c.lineWidth = q * 0.16;
  c.stroke();
  cup(c, w / 2, 16.55 * q, 1.5 * q, WHITE);
  fit(c, '6', w / 2, 17.0 * q, q, q * 0.75, SANS, RED);
}

/**
 * A picture the Kop holds up in cards, drawn as the pitch sees the stand: 102
 * metres wide, and each of its fifty rows about 0.6 metres high, the front row
 * at the foot. Under the Kop's roof only the front rows are seen from across
 * the ground, about ten of them from the view's usual tilt and twenty from its
 * lowest, so what the picture says is said there.
 */
interface Mosaic { palette: string[]; paint: Paint }
/** Where the foot of row `r0` and the top of row `r1` are on a picture `h` high. */
const rowsOn = (h: number, r0: number, r1: number): [number, number] => [h * (1 - r1 / 50), h * (1 - r0 / 50)];
/** Words in cards across the front rows, from row 1 to row 17, stretched to fill the stand. */
const cardWords = (c: Ctx, w: number, h: number, text: string, fill: string): void => {
  const [top, foot] = rowsOn(h, 1, 17), mh = foot - top;
  c.save();
  c.translate(w / 2, (top + foot) / 2 + mh * 0.05);
  c.scale(1.9, 1);
  fit(c, text, 0, 0, (w * 0.9) / 1.9, mh * 1.38, SANS, fill);
  c.restore();
};
const MOSAICS: Mosaic[] = [
  // a yellow 6, the European Cup in white and the Liver bird in yellow on red, as in August 2019 (photograph 51),
  // standing on the second row and reaching half way up the stand, with yellow stars over them
  {
    palette: [RED, WHITE, YELLOW],
    paint: (c, w, h) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, w, h);
      const [top, foot] = rowsOn(h, 1, 25), mh = foot - top;
      cup(c, w * 0.5, top, mh, WHITE);
      fit(c, '6', w * 0.22, top + mh * 0.55, w * 0.2, mh * 1.36, SANS, YELLOW);
      bird(c, w * 0.78 - birdW(mh) / 2, top, mh, YELLOW);
      for (let i = 0; i < 9; i++) star(c, w * (0.1 + i * 0.1), h * (0.2 + 0.06 * (i % 2)), h * 0.05, YELLOW);
    },
  },
  // L·F·C in yellow on red, as the first of them was, in December 1995
  {
    palette: [RED, YELLOW],
    paint: (c, w, h) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, w, h);
      cardWords(c, w, h, 'L·F·C', YELLOW);
      for (let i = 0; i < 9; i++) star(c, w * (0.1 + i * 0.1), h * 0.3, h * 0.05, YELLOW);
    },
  },
  // the anthem's title in its four letters, in white on red, with the Liver bird over them
  {
    palette: [RED, WHITE],
    paint: (c, w, h) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, w, h);
      cardWords(c, w, h, 'YNWA', WHITE);
      const [top, foot] = rowsOn(h, 21, 47), bh = foot - top;
      bird(c, w / 2 - birdW(bh) / 2, top, bh, WHITE);
    },
  },
];

/** The cards: one to every half metre of a row, a row to each row of seats; rows above this hold none, being too near the roof. */
const CARD_COLS = 204, CARD_ROWS = 50, CARD_TOP = 46;

// ---------------------------------------------------------------------------
// The sheets they are painted on
// ---------------------------------------------------------------------------

/** Where a picture is on a sheet: its texture coordinates (v up), and its pixels. */
interface Rect { u0: number; v0: number; u1: number; v1: number; x: number; y: number; w: number; h: number }

/** A canvas with pictures packed onto it in rows, each with a margin of its own ground round it, so that the smaller mipmaps keep its colour. */
class Sheet {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: Ctx;
  readonly W: number;
  readonly H: number;
  private x = 0;
  private y = 0;
  private row = 0;
  constructor(W: number, H: number) {
    this.W = W;
    this.H = H;
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d')!;
  }
  /** How far down the sheet is used. */
  get used(): number {
    return this.y + this.row;
  }
  place(w: number, h: number): Rect {
    const pad = 3;
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (this.x + w + 2 * pad > this.W) {
      this.x = 0;
      this.y += this.row;
      this.row = 0;
    }
    if (this.y + h + 2 * pad > this.H) console.warn(`Anfield: banners: the sheet of ${this.W} by ${this.H} is full.`);
    const x = this.x + pad, y = this.y + pad;
    this.x += w + 2 * pad;
    this.row = Math.max(this.row, h + 2 * pad);
    return { u0: x / this.W, u1: (x + w) / this.W, v0: 1 - (y + h) / this.H, v1: 1 - y / this.H, x, y, w, h };
  }
  paint(r: Rect, ground: string, paint: Paint): void {
    const c = this.ctx, pad = 3;
    c.save();
    c.fillStyle = ground;
    c.fillRect(r.x - pad, r.y - pad, r.w + 2 * pad, r.h + 2 * pad);
    c.beginPath();
    c.rect(r.x, r.y, r.w, r.h);
    c.clip();
    c.translate(r.x, r.y);
    paint(c, r.w, r.h);
    c.restore();
  }
  add(w: number, h: number, ground: string, paint: Paint): Rect {
    const r = this.place(w, h);
    this.paint(r, ground, paint);
    return r;
  }
}

function texture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------------------
// The cloth: banners and flags, as one mesh that the shader moves
// ---------------------------------------------------------------------------

/**
 * Every corner carries what the shader needs to move it:
 *  aA: its turns to come and to go (as shares of the house), what it is (0 a banner, 1 a flag's cloth, 2 a pole) and its group;
 *  aB: a banner's drop and the top of its picture, and the set it belongs to; a flag's place on its cloth (along and down), or a pole's (which end, how far up, which side), and a number of its own;
 *  aC: the way the cloth streams from its pole, and when the flag is held up (its share) and how late;
 *  aD: the pole's length, the cloth's length and depth, and its style (0 a small flag, 1 a big one, 2 a banner on two poles) with its set.
 * A flag's corners all stand at the hand that holds it.
 */
class Cloth {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly a: number[] = [];
  readonly b: number[] = [];
  readonly c: number[] = [];
  readonly d: number[] = [];
  readonly idx: number[] = [];
  get count(): number {
    return this.pos.length / 3;
  }
  get triangles(): number {
    return this.idx.length / 3;
  }
  vert(p: V3, n: V3, u: number, v: number, a: V4, b: V4, c: V4, d: V4): number {
    this.pos.push(...p);
    this.nrm.push(...n);
    this.uv.push(u, v);
    this.a.push(...a);
    this.b.push(...b);
    this.c.push(...c);
    this.d.push(...d);
    return this.count - 1;
  }
  quad(i: number, j: number, k: number, l: number): void {
    this.idx.push(i, j, k, i, k, l);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aA', new THREE.Float32BufferAttribute(this.a, 4));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(this.b, 4));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 4));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(this.d, 4));
    g.setIndex(this.idx);
    return g;
  }
}

/** Which banners hang today: 0 every day, 1 and 2 on alternate matchdays, 3 on a derby day only, 4 on any other. */
type Rota = 0 | 1 | 2 | 3 | 4;

/** A banner on a wall that faces the pitch: in stand `f`'s frame, from x0 to x1 along it, its top at `top` and `h` deep, on the wall's face at depth z (metres). */
interface Hung { f: Frame; x0: number; x1: number; top: number; h: number; z: number; r: Rect; order: [number, number]; set: Rota }

function hang(g: Cloth, o: Hung): void {
  const at = toBoard(o.f), c = Math.cos(o.f.yaw), s = Math.sin(o.f.yaw);
  // the wall faces the pitch, along -z in the stand's frame
  const n: V3 = [s, 0, -c];
  const z = m(o.z) - 0.03;
  // its top corners as the pitch sees them: the pitch's left is the stand's +x
  const L = at(m(o.x1), m(o.top), z), R = at(m(o.x0), m(o.top), z);
  const drop = m(o.h), A: V4 = [o.order[0], o.order[1], 0, 0], O: V4 = [0, 0, 0, 0];
  const i0 = g.vert(L, n, o.r.u0, o.r.v1, A, [0, o.r.v1, o.set, 0], O, O);
  const i1 = g.vert(R, n, o.r.u1, o.r.v1, A, [0, o.r.v1, o.set, 0], O, O);
  const i2 = g.vert([R[0], R[1] - drop, R[2]], n, o.r.u1, o.r.v0, A, [drop, o.r.v1, o.set, 0], O, O);
  const i3 = g.vert([L[0], L[1] - drop, L[2]], n, o.r.u0, o.r.v0, A, [drop, o.r.v1, o.set, 0], O, O);
  g.quad(i0, i1, i2, i3);
}

/** A flag, or a banner on two poles, held up by a hand at `hand`, its cloth streaming along `dir` (units). */
interface Raised { hand: V3; dir: [number, number]; style: 0 | 1 | 2; pole: number; len: number; hgt: number; r: Rect; group: number; keep: number; delay: number; order: [number, number]; seed: number; set: Rota }

function raise(g: Cloth, o: Raised, poleUV: [number, number]): void {
  const A: V4 = [o.order[0], o.order[1], 1, o.group];
  const C: V4 = [o.dir[0], o.dir[1], o.keep, o.delay];
  const DD: V4 = [o.pole, o.len, o.hgt, o.style + 4 * o.set];
  const ns = o.style === 0 ? 3 : o.style === 1 ? 6 : 4, nw = o.style === 0 ? 1 : 2;
  const up: V3 = [0, 1, 0];
  const base = g.count;
  for (let j = 0; j <= nw; j++) {
    for (let i = 0; i <= ns; i++) {
      const s = i / ns, w = j / nw;
      g.vert(o.hand, up, o.r.u0 + s * (o.r.u1 - o.r.u0), o.r.v1 - w * (o.r.v1 - o.r.v0), A, [s, w, 0, o.seed], C, DD);
    }
  }
  for (let j = 0; j < nw; j++) {
    for (let i = 0; i < ns; i++) {
      const p = base + j * (ns + 1) + i;
      g.quad(p, p + 1, p + ns + 2, p + ns + 1);
    }
  }
  const P: V4 = [o.order[0], o.order[1], 2, o.group];
  for (const end of o.style === 2 ? [0, 1] : [0]) {
    const p = g.count;
    for (const [along, side] of [[0, -1], [0, 1], [1, 1], [1, -1]]) g.vert(o.hand, up, poleUV[0], poleUV[1], P, [end, along, side, o.seed], C, DD);
    g.quad(p, p + 1, p + 2, p + 3);
  }
}

// ---------------------------------------------------------------------------
// The shaders
// ---------------------------------------------------------------------------

/** Lit by the floodlights at night, as the crowd is, and by the street where it is near: lit, not glowing. */
const FLOODLIT = /* glsl */ `
  totalEmissiveRadiance += diffuseColor.rgb * uNight * 0.5;
  totalEmissiveRadiance += diffuseColor.rgb * streetLight(vWPos) * uNight * 0.7;
`;

const CLOTH_PARS = /* glsl */ `
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aC;
attribute vec4 aD;
uniform float uBFill;
uniform float uBOut;
uniform float uBT;
uniform vec4 uBWave;
uniform vec4 uBSwing;
uniform vec4 uBRipple;
uniform vec4 uBKeepA;
uniform vec4 uBKeepB;
uniform vec4 uBKeepT;
uniform vec4 uBSets;
uniform vec4 uBHole;
float bSel(vec4 v, float g) { return g < 0.5 ? v.x : (g < 1.5 ? v.y : (g < 2.5 ? v.z : v.w)); }
`;

/** Where each corner of the cloth is now, and which way it faces: a banner rolled up to its top or let down, a flag held up and waving, or lowered and gone. */
const CLOTH_MOVE = /* glsl */ `
vec3 bPos = position;
{
  // here while its holder is: as the stand fills, and until it empties
  float there = clamp((uBFill - mix(aA.x, aA.y, uBOut)) / 0.035, 0.0, 1.0);
  if (aA.z < 0.5) {
    float on = aB.z < 0.5 ? 1.0 : bSel(uBSets, aB.z - 1.0);
    float shown = there * on;
    bPos.y += aB.x * (1.0 - shown);
    vMapUv.y = mix(aB.y, vMapUv.y, shown);
  } else {
    float g = aA.w;
    float wave = bSel(uBWave, g);
    float style = mod(aD.w, 4.0), set = floor(aD.w / 4.0 + 0.01);
    float on = set < 0.5 ? 1.0 : bSel(uBSets, set - 1.0);
    // held up or lowered, each a little late after the last one
    float upA = step(aC.z, bSel(uBKeepA, g)), upB = step(aC.z, bSel(uBKeepB, g));
    float up = mix(upA, upB, smoothstep(0.0, 0.7, uBT - bSel(uBKeepT, g) - aC.w));
    // lowered under the giant flag as it passes
    float outside = max(max(uBHole.x - position.x, position.x - uBHole.z), max(uBHole.y - position.z, position.z - uBHole.w));
    up *= smoothstep(0.0, 1.2, outside);
    float sc = there * up * on;
    float big = step(0.5, style), held = step(1.5, style);
    float poleL = aD.x * sc, len = aD.y * sc, hgt = aD.z * sc;
    float ph = aB.w * 6.2832, own = 0.85 + 0.3 * fract(aB.w * 7.31);
    // the pole swings from side to side, the more the harder it is waved
    float amp = mix(mix(0.12, 0.5, wave), mix(0.3, 0.95, wave), big) * (1.0 - 0.95 * held);
    float th = amp * sin(bSel(uBSwing, g) * own + ph);
    vec3 U = vec3(0.0, 1.0, 0.0), Dr = vec3(aC.x, 0.0, aC.y), Fc = vec3(-aC.y, 0.0, aC.x);
    vec3 up2 = cos(th) * U + sin(th) * Dr;
    vec3 e0 = cos(th) * Dr - sin(th) * U;
    if (aA.z < 1.5) {
      // the cloth hangs from the pole's top, drooping when it is waved gently and streaming out when hard, with waves running along it
      float droop = mix(mix(0.85, 0.18, wave), mix(0.6, 0.12, wave), big) * (1.0 - held);
      vec3 e = cos(droop) * e0 - sin(droop) * up2;
      float s = aB.x, w = aB.y;
      float k = mix(mix(0.07, 0.15, wave), mix(0.06, 0.12, wave), big) * (1.0 - 0.7 * held);
      float q = 5.0 + 3.0 * big;
      float arg = s * q - bSel(uBRipple, g) * own + ph + w * 1.2;
      float shape = held > 0.5 ? sin(3.1416 * s) : s;
      float dshape = held > 0.5 ? 3.1416 * cos(3.1416 * s) : 1.0;
      float a = len * k;
      float wv = a * shape * sin(arg);
      float dwv = a * (dshape * sin(arg) + shape * q * cos(arg)) / max(len, 0.001);
      bPos = position + up2 * poleL - up2 * (w * hgt) + e * (s * len) + Fc * wv;
      objectNormal = normalize(Fc - e * dwv);
    } else {
      // a pole, from the hand to the top: at the cloth's near end, or at either end of a banner held on two
      bPos = position + e0 * (aB.x * len) + up2 * (aB.y * poleL) + e0 * (aB.z * 0.03 * sc);
      objectNormal = Fc;
    }
  }
}
`;

const GIANT_PARS = /* glsl */ `
uniform vec4 uGSize;
uniform vec4 uGMove;
uniform vec4 uGRake;
uniform vec4 uGCeil;
`;

/**
 * The giant flag, in its stand's frame: across the stand by uv.x, up it by
 * uv.y from its front edge. Of its depth only the back `spread` is passed out
 * over the crowd; the rest is still bunched at the front. It rides the hands
 * held up over the rows, in slow waves, under whatever is above it.
 */
const GIANT_MOVE = /* glsl */ `
vec3 gPos;
{
  float gu = uv.x, gv = uv.y;
  float X = uGSize.z + (0.5 - gu) * uGSize.x;
  float cut = 1.0 - uGMove.x;
  float live = step(cut, gv);
  float Z = uGSize.w + uGMove.y + max(gv - cut, 0.0) * uGSize.y;
  float tt = uGMove.z;
  float a1 = Z * 0.9 - tt * 1.7 + X * 0.21;
  float a2 = X * 0.63 + tt * 1.1 + Z * 0.35;
  float a3 = (X + Z) * 1.7 - tt * 2.3;
  // and the hands under it, pushing it up here and there
  float b1 = X * 3.1 + tt * 0.7, b2 = Z * 2.7 - tt * 1.3;
  float rip = live * (0.2 * (1.0 + sin(a1)) + 0.12 * (1.0 + sin(a2)) + 0.035 * (1.0 + sin(a3)) + 0.035 * (1.0 + sin(b1) * sin(b2)));
  float Zc = clamp(Z, uGRake.x, uGRake.w);
  float Y = uGRake.y + (Zc - uGRake.x) * uGRake.z + uGMove.w + rip;
  float edge = smoothstep(0.86, 1.0, abs(gu - 0.5) * 2.0);
  Y -= 0.4 * edge * live;
  if (Z > uGCeil.x) Y = min(Y, uGCeil.y + (Z - uGCeil.x) * uGCeil.z - uGCeil.w);
  gPos = vec3(X, Y, Z);
  float dX = live * (0.2 * 0.21 * cos(a1) + 0.12 * 0.63 * cos(a2) + 0.035 * 1.7 * cos(a3) + 0.035 * 3.1 * cos(b1) * sin(b2));
  float dZ = uGRake.z + live * (0.2 * 0.9 * cos(a1) + 0.12 * 0.35 * cos(a2) + 0.035 * 1.7 * cos(a3) + 0.035 * 2.7 * sin(b1) * cos(b2));
  objectNormal = normalize(vec3(-dX, 1.0, -dZ));
}
`;

const CARD_PARS = /* glsl */ `
attribute vec4 aCard;
attribute vec3 aDown;
uniform vec4 uCUp;
uniform vec2 uCSlot;
`;

/** A row of cards goes up a little after the row in front of it, and they all come down together, the back first. */
const CARD_MOVE = /* glsl */ `
vec3 cPos;
{
  float r = aCard.x;
  float up = smoothstep(0.0, 0.55, uCUp.z - uCUp.x - r * 0.075) * (1.0 - smoothstep(0.0, 0.4, uCUp.z - uCUp.y - (46.0 - r) * 0.012));
  cPos = position - aDown * (1.0 - up);
  vMapUv.y = uCSlot.x + vMapUv.y * uCSlot.y;
}
`;

/** Each card held a little differently from its neighbour's, catching the light now and then. */
const CARD_FRAG = /* glsl */ `
{
  vec2 cell = floor(vMapUv * vec2(${CARD_COLS}.0, 150.6));
  float hc = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  diffuseColor.rgb *= 0.93 + 0.07 * sin(uCUp.z * (1.2 + 1.8 * hc) + hc * 6.2832);
}
`;

/** A cel-shaded material of the tile's own that moves its corners in the shader: `move` sets `posVar` and the normal before anything else reads them. */
function material(k: Build, key: string, map: THREE.Texture, uniforms: Record<string, THREE.IUniform>, pars: string, move: string, posVar: string, frag?: { pars: string; colour: string }): THREE.MeshToonMaterial {
  const mat = toon({ vertexColors: false, color: 0xffffff, map, side: THREE.DoubleSide });
  patch(mat, key, k.look, { uniforms, vertPars: pars, fragPars: frag?.pars, fragColor: frag?.colour, fragEmissive: FLOODLIT });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${move}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed = ${posVar};`);
  };
  return mat;
}

/** A mesh of the tile's own that moves: drawn by the main view only, never culled by its stale bounds, casting no shadow (they are drawn once) but sitting in the roofs' shade, and not met by the checks of what is built. */
function own(k: Build, name: string, geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = k.group): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  mesh.raycast = () => {};
  mesh.visible = false;
  parent.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// Where there is room
// ---------------------------------------------------------------------------

/** The clear height over a place, up to 8 units: how far up a line from it goes before it meets what is built so far, the roofs and the tiers above. */
function headroom(k: Build): (x: number, y: number, z: number) => number {
  const pos = k.b.added.pos, CELL = 2, CAP = 8;
  const X0 = k.board.x0, Z0 = k.board.z0;
  const NX = Math.ceil((k.board.x1 - X0) / CELL), NZ = Math.ceil((k.board.z1 - Z0) / CELL);
  const grid: (number[] | undefined)[] = new Array(NX * NZ);
  const cx = (x: number): number => Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / CELL)));
  const cz = (z: number): number => Math.min(NZ - 1, Math.max(0, Math.floor((z - Z0) / CELL)));
  for (let t = 0, n = pos.length / 9; t < n; t++) {
    const o = t * 9;
    const ax = pos[o], ay = pos[o + 1], az = pos[o + 2], bx = pos[o + 3], by = pos[o + 4], bz = pos[o + 5], qx = pos[o + 6], qy = pos[o + 7], qz = pos[o + 8];
    // what stands upright is never met by an upright line, and nothing this low is over a seat
    if (Math.abs((bx - ax) * (qz - az) - (bz - az) * (qx - ax)) < 1e-6 || Math.max(ay, by, qy) < 0.6) continue;
    for (let j = cz(Math.min(az, bz, qz)); j <= cz(Math.max(az, bz, qz)); j++) {
      for (let i = cx(Math.min(ax, bx, qx)); i <= cx(Math.max(ax, bx, qx)); i++) (grid[j * NX + i] ??= []).push(t);
    }
  }
  return (x, y, z) => {
    let best = CAP;
    for (const t of grid[cz(z) * NX + cx(x)] ?? []) {
      const o = t * 9;
      const ax = pos[o], az = pos[o + 2], bx = pos[o + 3], bz = pos[o + 5], qx = pos[o + 6], qz = pos[o + 8];
      const d = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / d, v = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const hh = u * pos[o + 1] + v * pos[o + 4] + (1 - u - v) * pos[o + 7] - y;
      if (hh > 0.05 && hh < best) best = hh;
    }
    return best;
  };
}

/** A place on a row of seats: at share `s` along it, `lift` over its seats. */
const onRow = (r: SeatRow, s: number, lift: number): V3 => [r.a[0] + (r.b[0] - r.a[0]) * s, r.y + lift, r.a[1] + (r.b[1] - r.a[1]) * s];

/** The way along a row that reads from the pitch, from its far end to its near one: a flag's cloth streams that way from its pole. */
function along(r: SeatRow): [number, number] {
  const dx = r.a[0] - r.b[0], dz = r.a[1] - r.b[1], l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/** A share along a row that is in its seats, at least `margin` units from the end of a stretch and between `lo` and `hi`, picked by `t` from 0 to 1; or null. */
function seatAt(r: SeatRow, t: number, margin: number, lo = 0, hi = 1): number | null {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  const spans = r.runs.map(([p, q]) => [Math.max(p, lo) + margin / len, Math.min(q, hi) - margin / len] as [number, number]).filter(([p, q]) => q > p);
  const total = spans.reduce((a, [p, q]) => a + q - p, 0);
  if (total <= 0) return null;
  let k = t * total;
  for (const [p, q] of spans) {
    if (k <= q - p) return p + k;
    k -= q - p;
  }
  return spans[spans.length - 1][1];
}

// ---------------------------------------------------------------------------
// The day, as the banners take it
// ---------------------------------------------------------------------------

/** The four groups the flags are held up and waved in: the Kop, the other home stands, the away end, and the Kop's front rows with their big flags and banners on poles. */
type G4 = [number, number, number, number];

/** How many of each group's flags are held up (a share), and how hard they are waved (0 gently, 1 as hard as they can). */
function moment(d: DayInfo, big: boolean): { keep: G4; wave: G4 } {
  const ph = d.phase, mood = d.mood;
  if (d.part === 'quiet' || mood === 'empty') return { keep: [0, 0, 0, 0], wave: [0.2, 0.2, 0.2, 0.2] };
  // the walk-out: everything up and waved hard, but on a big day the Kop holds up its cards instead
  if (d.part === 'match' && (ph === 'walkout' || ph === 'lineup')) return { keep: [big ? 0 : 1, 1, 1, 1], wave: [1, 0.75, 0.8, 1] };
  if (d.part === 'arrive' || (d.part === 'match' && ph === 'off')) return { keep: [1, 0.55, 0.85, 0.5], wave: [0.3, 0.25, 0.4, 0.45] };
  if (mood === 'goal') return { keep: [1, 1, 0.1, 1], wave: [1, 1, 0.1, 1] };
  if (mood === 'away-goal') return { keep: [0.15, 0.1, 1, 0], wave: [0.2, 0.2, 1, 0.2] };
  const [h, a] = d.score;
  if (ph === 'fulltime' || ph === 'leaving' || d.part === 'leave') {
    const won = h > a, lost = h < a;
    const keep: G4 = won ? [1, 0.8, 0.15, 1] : lost ? [0.3, 0.2, 1, 0] : [0.6, 0.4, 0.6, 0.3];
    if (d.part === 'leave') keep[3] = Math.min(keep[3], 0.4);
    return { keep, wave: won ? [0.8, 0.6, 0.2, 0.8] : lost ? [0.25, 0.2, 1, 0.25] : [0.45, 0.35, 0.5, 0.4] };
  }
  if (ph === 'halftime') return { keep: [0.5, 0.3, 0.45, 0.3], wave: [0.3, 0.25, 0.35, 0.35] };
  if (mood === 'standing') return { keep: [0.65, 0.45, 0.55, 0.3], wave: [0.6, 0.5, 0.55, 0.6] };
  return { keep: [0.3, 0.15, 0.35, 0], wave: [0.25, 0.2, 0.3, 0.3] };
}

/** How fast each group's poles swing and its cloth ripples, gently and hard, in radians a second: the small flags, and the big ones in the front rows. */
const SWING: [number, number][] = [[1.8, 4.8], [1.8, 4.8], [1.8, 4.8], [0.9, 2.2]];
const RIPPLE: [number, number][] = [[4, 10], [4, 10], [4, 10], [2.5, 6]];

/** Where the giant flag is passed: its stand, the middle of it along the stand, how far it can spread and travel up, the rows under it and what is over them. */
interface Venue { f: Frame; cx: number; zFront: number; spread: number; travel: number; rake: V4; ceil: V4 }

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------
// The banners
// ---------------------------------------------------------------------------

export function createBanners(k: Build): Banners {
  try {
    return build(k);
  } catch (e) {
    console.error('Anfield: the banners failed, and the show goes on without them.', e);
    return { day() {}, update() {} };
  }
}

function build(k: Build): Banners {
  const t0 = performance.now();
  // numbers of the banners' own, so that nothing else on the tile moves
  const rand = rng(0x4b4f50);
  const room = headroom(k);

  // --- the sheet every home banner and flag is painted on ---
  const sheet = new Sheet(2048, 1024);
  const poleRect = sheet.add(8, 8, POLE, () => {});
  const poleUV: [number, number] = [(poleRect.u0 + poleRect.u1) / 2, (poleRect.v0 + poleRect.v1) / 2];
  const put = (d: Design, w = d.w, h = d.h): Rect => sheet.add(w * PX, h * PX, d.ground, d.paint);
  const home = new Cloth();

  const kop = FRAMES.kop, kopSeats = SEATING.kop[0], kt = kopSeats.tier;
  const order = (lo: number, hi: number, outLo: number, outHi: number): [number, number] => [lo + (hi - lo) * rand(), outLo + (outHi - outLo) * rand()];

  // --- along the front of the Kop, on the wall under its first row ---
  const KOP_WALL = { z: kt.z0 - 0.25, top: kt.y0 + 0.06, h: 1.2 };
  const kopWall: [number, Design, Rota][] = [
    [kop.mid - SIX_CUPS.w / 2, SIX_CUPS, 0], [31, YNWA_WHITE, 0],
    [-47.5, ALLEZ, 1], [-29.5, CHAMPIONS, 1], [0.5, SCOUSERS, 1], [5, DREAM, 1], [8, RAFA, 1], [14, CHEQUERED, 1], [45, LFC_BIRDS, 1],
    [-47.5, DOUBTERS, 2], [-29, NUMBER9, 2], [-18.2, BOBBY, 2], [1, BELIEVERS, 2], [8, BIRD_WHITE, 2], [17, CHEQUERED, 2], [45, LFC_BIRDS, 2],
  ];
  for (const [x0, d, set] of kopWall) {
    const x1 = Math.min(kopSeats.b - 0.3, x0 + d.w);
    hang(home, { f: kop, x0, x1, top: KOP_WALL.top, h: KOP_WALL.h, z: KOP_WALL.z, r: put(d, x1 - x0, KOP_WALL.h), order: order(0.04, 0.42, 0.3, 0.75), set });
  }

  // --- over the parapets at the back of the Kop's lower gangway mouths, facing the pitch over them ---
  const mouth = kt.mouths?.[0];
  if (mouth) {
    const row = mouth.row + (mouth.n ?? 3), z = kt.z0 + row * kt.depth, top = kt.y0 + row * kt.rise + 0.9, h = 1.35;
    const over: [Design, Rota][][] = [[[UNTOUCHABLE, 0]], [[SUPPORT, 1], [KING_WIDE, 2]], [[Y1995, 3], [BIRD_WHITE, 4]], [[KING_WIDE, 1], [SUPPORT, 2]]];
    mouth.at.forEach((x, i) => {
      for (const [d, set] of over[i % over.length]) {
        const w = Math.min(mouth.w, (d.w / d.h) * h);
        hang(home, { f: kop, x0: x - w / 2, x1: x + w / 2, top, h, z, r: put(d, w, h), order: order(0.1, 0.5, 0.3, 0.75), set });
      }
    });
  }

  // --- a few on the other stands: their front walls, and the Anfield Road Stand's balcony ---
  const ar = FRAMES['anfield-road'], [arLow, arUp] = SEATING['anfield-road'];
  const arRow = SEAT_ROWS.find((r) => r.stand === 'anfield-road' && r.tier === 0 && r.away)!;
  const awayFrom = arLow.a + (arRow.away ? arRow.away[0] : 1) * (arLow.b - arLow.a);
  const others: [Frame, number, number, number, [number, Design][]][] = [
    // the balcony over the Anfield Road Stand's lower tier, above its band of lights
    [ar, arUp.tier.z0 - 0.25, arUp.tier.y0 + 0.02, 2.0, [[-52, YNWA_RED], [-28, LFC_BIRDS], [-6, KINGS_WIDE], [14, CHEQUERED], [36, BIRD_WHITE]]],
    // the Main Stand's front, clear of the tunnel and the dugouts
    [FRAMES.main, SEATING.main[0].tier.z0 - 0.25, SEATING.main[0].tier.y0 + 0.05, 1.0, [[-48, CHEQUERED], [-34, LFC_BIRDS], [24, YNWA_RED], [44, BIRD_WHITE]]],
    [FRAMES.dalglish, SEATING.dalglish[0].tier.z0 - 0.25, SEATING.dalglish[0].tier.y0 + 0.05, 0.95, [[-36, LFC_BIRDS], [-4, CHEQUERED], [24, YNWA_RED]]],
    // the home end of the Anfield Road Stand's lower tier, by the empty seats before the away end, where the opening view sees it
    [ar, arLow.tier.z0 - 0.25, arLow.tier.y0 + 0.05, 1.0, [[awayFrom - 7.5, BIRD_WHITE], [awayFrom - 14.5, LFC_BIRDS]]],
  ];
  for (const [f, z, top, h, list] of others) {
    for (const [x0, d] of list) {
      const w = (d.w / d.h) * h;
      hang(home, { f, x0, x1: x0 + w, top, h, z, r: put(d, w, h), order: order(0.35, 0.75, 0.25, 0.7), set: 0 });
    }
  }

  // --- the flags ---
  const SMALL = { pole: m(1.1), len: m(1.5), hgt: m(1.0), hand: m(1.85) };
  const BIG = { pole: m(2.3), len: m(2.8), hgt: m(1.85), hand: m(1.7) };
  const smallRects = SMALL_FLAGS.map(([p]) => sheet.add(1.5 * PX, 1.0 * PX, RED, p));
  const weights = SMALL_FLAGS.map(([, w]) => w), wsum = weights.reduce((a, b) => a + b, 0);
  const pickSmall = (): Rect => {
    let t = rand() * wsum;
    for (let i = 0; i < weights.length; i++) if ((t -= weights[i]) < 0) return smallRects[i];
    return smallRects[0];
  };
  const rowsOf = (stand: string, tier: number): SeatRow[] => SEAT_ROWS.filter((r) => r.stand === stand && r.tier === tier).sort((p, q) => p.row - q.row);

  /** Small flags over a tier's rows, more of them near the front where they are seen: `n` of them, in `group`, coming in between `from` and `to` of the fill. */
  const scatter = (stand: string, tier: number, n: number, group: number, from: number, to: number, lo = 0, hi = 1, skew = 1.3, rects?: Rect[]): number => {
    const rows = rowsOf(stand, tier);
    let placed = 0;
    for (let tries = 0; placed < n && tries < n * 6; tries++) {
      const r = rows[Math.min(rows.length - 1, Math.floor(rows.length * Math.pow(rand(), skew)))];
      const lohi: [number, number] = r.away && group !== 2 ? [lo, Math.min(hi, r.away[0] - 0.03)] : r.away && group === 2 ? [Math.max(lo, r.away[0] + 0.012), hi] : [lo, hi];
      const s = seatAt(r, rand(), m(0.35), lohi[0], lohi[1]);
      if (s === null) continue;
      const hand = onRow(r, s, SMALL.hand);
      if (room(hand[0], r.y + 0.05, hand[2]) < SMALL.hand + SMALL.pole + m(0.35)) continue;
      const d = along(r), flip = rand() < 0.22 ? -1 : 1;
      const height = rows.length > 1 ? r.row / (rows.length - 1) : 0;
      const rect = rects ? rects[Math.floor(rand() * rects.length)] : pickSmall();
      raise(group === 2 ? away : home, {
        hand, dir: [d[0] * flip, d[1] * flip], style: 0, pole: SMALL.pole, len: SMALL.len, hgt: SMALL.hgt, r: rect, group,
        keep: rand(), delay: rand() * 0.9, order: [from + (to - from) * rand(), 0.12 + 0.72 * height + 0.12 * rand()], seed: rand(), set: 0,
      }, group === 2 ? awayPoleUV : poleUV);
      placed++;
    }
    return placed;
  };

  // the visitors' flags and banners have a sheet of their own, painted again for each club
  const awaySheet = new Sheet(512, 512);
  const awayPole = awaySheet.add(8, 8, POLE, () => {});
  const awayPoleUV: [number, number] = [(awayPole.u0 + awayPole.u1) / 2, (awayPole.v0 + awayPole.v1) / 2];
  const away = new Cloth();
  const awayBannerRects = AWAY_BANNERS.map(([, w]) => awaySheet.place(w * PX, 1.0 * PX));
  const awayFlagRects = AWAY_FLAGS.map(() => awaySheet.place(1.5 * PX, 1.0 * PX));

  const counts: Record<string, number> = {};
  counts.kop = scatter('kop', 0, 290, 0, 0.03, 0.55, 0, 1, 1.45);
  counts.main = scatter('main', 0, 44, 1, 0.2, 0.9) + scatter('main', 2, 16, 1, 0.3, 0.95);
  counts.dalglish = scatter('dalglish', 0, 30, 1, 0.33, 0.95) + scatter('dalglish', 1, 12, 1, 0.4, 0.95);
  counts.anfieldRoad = scatter('anfield-road', 0, 40, 1, 0.33, 0.95) + scatter('anfield-road', 1, 50, 1, 0.33, 0.95, 0, 1, 1.1);
  counts.away = scatter('anfield-road', 0, 34, 2, 0.3, 0.9, 0, 1, 1.1, awayFlagRects);

  // the visitors' banners, along the front of the away end
  {
    const z = arLow.tier.z0 - 0.25, top = arLow.tier.y0 + 0.05, h = 1.0;
    let x = awayFrom + 2.5;
    awayBannerRects.forEach((r, i) => {
      const w = AWAY_BANNERS[i][1];
      if (x + w > arLow.b - 0.5) return;
      hang(away, { f: ar, x0: x, x1: x + w, top, h, z, r, order: order(0.35, 0.7, 0.3, 0.7), set: 0 });
      x += w + (arLow.b - awayFrom - 6 - AWAY_BANNERS.reduce((a, [, ww]) => a + ww, 0)) / 3;
    });
  }

  // --- the Kop's front rows: big flags waved, and banners held up on poles, clear of where the giant flag passes ---
  const kopRows = rowsOf('kop', 0);
  const front = (x: number, row: number, width: number): { hand: V3; dir: [number, number] } | null => {
    const r = kopRows[row], len = kopSeats.b - kopSeats.a;
    const d = along(r);
    // the hand is at the near end, so that the cloth's middle is at x
    const s = (x - kopSeats.a) / len - (d[0] * (r.b[0] - r.a[0]) + d[1] * (r.b[1] - r.a[1]) > 0 ? 1 : -1) * (m(width) / 2) / Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    if (!r.runs.some(([p, q]) => s > p + 0.002 && s < q - 0.002)) return null;
    return { hand: onRow(r, s, BIG.hand), dir: d };
  };
  const bigFlags: [number, number, Paint][] = [
    [-46, 1, FLAG_BIRD_LFC], [-33, 2, FLAG_QUARTERS], [-27.5, 7, FLAG_RY], [27, 2, FLAG_CUP6],
    [33, 8, FLAG_FAMOUS], [38.5, 1, FLAG_GOLD], [44, 6, FLAG_RW], [50, 3, FLAG_BIRD],
  ];
  let fronts = 0;
  for (const [x, row, p] of bigFlags) {
    const at = front(x, row, 0);
    if (!at) continue;
    raise(home, { hand: at.hand, dir: at.dir, style: 1, pole: BIG.pole, len: BIG.len, hgt: BIG.hgt, r: sheet.add(2.8 * PX, 1.85 * PX, RED, p), group: 3, keep: 0.05 + 0.4 * rand(), delay: rand() * 0.8, order: order(0.05, 0.3, 0.2, 0.5), seed: rand(), set: 0 }, poleUV);
    fronts++;
  }
  const held: [number, number, Design, Rota][] = [
    [-25, 3, MANAGERS, 0], [30, 6, KING, 0], [-36, 5, KINGS_EUROPE, 1], [41, 8, SUPPORT, 1], [-36, 6, GERRARD, 2], [41, 4, VIRGIL, 2],
  ];
  for (const [x, row, d, set] of held) {
    const at = front(x, row, d.w);
    if (!at) continue;
    const hand: V3 = [at.hand[0], kopRows[row].y + m(1.8), at.hand[2]];
    raise(home, { hand, dir: at.dir, style: 2, pole: m(d.h + 0.3), len: m(d.w), hgt: m(d.h), r: put(d), group: 3, keep: 0.6 + 0.35 * rand(), delay: rand() * 0.8, order: order(0.05, 0.3, 0.2, 0.5), seed: rand(), set }, poleUV);
    fronts++;
  }

  // --- the meshes ---
  const homeTex = texture(sheet.canvas), awayTex = texture(awaySheet.canvas);
  const u = {
    uBFill: { value: 0 },
    uBOut: { value: 0 },
    uBT: { value: 0 },
    uBWave: { value: new THREE.Vector4() },
    uBSwing: { value: new THREE.Vector4() },
    uBRipple: { value: new THREE.Vector4() },
    uBKeepA: { value: new THREE.Vector4() },
    uBKeepB: { value: new THREE.Vector4() },
    uBKeepT: { value: new THREE.Vector4(-100, -100, -100, -100) },
    uBSets: { value: new THREE.Vector4(1, 0, 0, 1) },
    uBHole: { value: new THREE.Vector4(1e4, 1e4, 1e4 + 1, 1e4 + 1) },
  };
  const homeMesh = own(k, 'anfield-banners', home.geometry(), material(k, 'anfield-banners-cloth', homeTex, u, CLOTH_PARS, CLOTH_MOVE, 'bPos'));
  const awayMesh = own(k, 'anfield-banners-away', away.geometry(), material(k, 'anfield-banners-cloth', awayTex, u, CLOTH_PARS, CLOTH_MOVE, 'bPos'));

  // --- the giant flag ---
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 1120;
  flagCanvas.height = 680;
  giantFlag(flagCanvas.getContext('2d')!, flagCanvas.width, flagCanvas.height);
  const NU = 40, NV = 24;
  const gp: number[] = [], gn: number[] = [], guv: number[] = [], gi: number[] = [];
  for (let j = 0; j <= NV; j++) {
    for (let i = 0; i <= NU; i++) {
      gp.push(0, 0, 0);
      gn.push(0, 1, 0);
      guv.push(i / NU, j / NV);
    }
  }
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const p = j * (NU + 1) + i;
      gi.push(p, p + 1, p + NU + 2, p, p + NU + 2, p + NU + 1);
    }
  }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  gGeo.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3));
  gGeo.setAttribute('uv', new THREE.Float32BufferAttribute(guv, 2));
  gGeo.setIndex(gi);
  const G = { W: m(40), H: m(24) };
  const gu = {
    uGSize: { value: new THREE.Vector4(G.W, G.H, 0, 0) },
    uGMove: { value: new THREE.Vector4(0, 0, 0, m(2.15)) },
    uGRake: { value: new THREE.Vector4() },
    uGCeil: { value: new THREE.Vector4(-1e4, 1e4, 0, 0) },
  };
  const flagHolder = new THREE.Group();
  flagHolder.name = 'anfield-giant-flag';
  k.group.add(flagHolder);
  const giant = own(k, 'anfield-giant-flag', gGeo, material(k, 'anfield-banners-giant', texture(flagCanvas), gu, GIANT_PARS, GIANT_MOVE, 'gPos'), flagHolder);

  const venue = (id: string, tier: number, cx: number, spread: number, travel: number, ceil: V4): Venue => {
    const f = FRAMES[id], t = SEATING[id][tier].tier;
    return { f, cx: m(cx), zFront: m(t.z0 + 0.3), spread, travel: m(travel), rake: [m(t.z0 + 0.5 * t.depth), m(t.y0), t.rise / t.depth, m(t.z0 + (t.rows - 0.5) * t.depth)], ceil };
  };
  // over the Kop, to the east of the goal, as far up as the roof lets it go; the roof's underside is a plane from 18.2 m at its front edge, rising 3.5 m in 47.5
  const KOP_FLAG = venue('kop', 0, kop.mid + 8, 1, 9.5, [m(-1.5), m(18.2), 3.5 / 47.5, m(0.55)]);
  // over the Anfield Road Stand's home end, as much as its lower tier holds, under the balcony and the tier above; as near
  // the away end as the empty seats between allow, since the Sir Kenny Dalglish Stand's roof hides the rest from the opening view
  const arDeep = arLow.tier.z0 + arLow.tier.rows * arLow.tier.depth - (arLow.tier.z0 + 0.3);
  const AR_FLAG = venue('anfield-road', 0, awayFrom - 2 - 20, Math.min(1, arDeep / 24), 0, [m(arUp.tier.z0 - 0.6), m(arUp.tier.y0 - arUp.tier.front), 0.56, m(0.35)]);
  let where: Venue = KOP_FLAG;
  const placeFlag = (v: Venue): void => {
    where = v;
    flagHolder.position.set(v.f.x, 0, v.f.z);
    flagHolder.rotation.y = -v.f.yaw;
    gu.uGSize.value.set(G.W, G.H, v.cx, v.zFront);
    gu.uGRake.value.set(...v.rake);
    gu.uGCeil.value.set(...v.ceil);
  };
  placeFlag(KOP_FLAG);

  // --- the cards: a strip at hand height along each stretch of each row of the Kop, with its slice of the picture ---
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = 1024;
  cardCanvas.height = 768;
  {
    const c = cardCanvas.getContext('2d', { willReadFrequently: true })!;
    const W = 408, H = 120, src = document.createElement('canvas');
    src.width = W;
    src.height = H;
    const s = src.getContext('2d', { willReadFrequently: true })!;
    const colW = 1024 / CARD_COLS, rowH = 255 / CARD_ROWS;
    // a pixel as one word: red, green, blue and alpha bytes, the first lowest
    const img = c.createImageData(1024, 255), px = new Uint32Array(img.data.buffer);
    const word = (r: number, g: number, b: number): number => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    MOSAICS.forEach((pic, slot) => {
      s.clearRect(0, 0, W, H);
      pic.paint(s, W, H);
      const data = s.getImageData(0, 0, W, H).data;
      // the palette as the canvas has it, 0 to 255
      const pal = pic.palette.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
      const r = rng(31 + slot);
      // the crowd between the cards
      px.fill(word(0x4d, 0x33, 0x37));
      for (let row = 0; row < CARD_ROWS; row++) {
        const y0 = Math.round((CARD_ROWS - 1 - row) * rowH), y1 = Math.round((CARD_ROWS - row) * rowH) - 1;
        for (let col = 0; col < CARD_COLS; col++) {
          // the picture where the card is, and the nearest of the cards' colours to it
          const sx = Math.min(W - 1, Math.floor((col + 0.5) * 2)), sy = clamp(Math.floor(H - (row + 0.5) * 2.4), 0, H - 1);
          const o = (sy * W + sx) * 4;
          let best = pal[0], bd = 1e9;
          for (const p of pal) {
            const dd = (p[0] - data[o]) ** 2 + (p[1] - data[o + 1]) ** 2 + (p[2] - data[o + 2]) ** 2;
            if (dd < bd) {
              bd = dd;
              best = p;
            }
          }
          // each card held a little differently, so a little lighter or darker
          const j = 0.88 + 0.18 * r();
          const v = word(Math.min(255, best[0] * j) | 0, Math.min(255, best[1] * j) | 0, Math.min(255, best[2] * j) | 0);
          const x0 = Math.round(col * colW), x1 = Math.round((col + 1) * colW) - 1;
          for (let y = y0; y < y1; y++) px.fill(v, y * 1024 + x0, y * 1024 + x1);
        }
      }
      c.putImageData(img, 0, slot * 256);
    });
  }
  const cp: number[] = [], cn: number[] = [], cuv: number[] = [], cCard: number[] = [], cDown: number[] = [], ci: number[] = [];
  {
    const at = toBoard(kop), len = kopSeats.b - kopSeats.a, tilt = 0.34, high = 0.72;
    // the cards face the pitch and lean back a little, as they are held
    const nl = Math.hypot(tilt, high), n: V3 = [0, tilt / nl, -high / nl];
    for (const r of kopRows) {
      if (r.row > CARD_TOP) continue;
      const zb = kt.z0 + (r.row + 0.32) * kt.depth, yb = kt.y0 + r.row * kt.rise + 1.34;
      for (const [s0, s1] of r.runs) {
        const x0 = kopSeats.a + s0 * len + 0.05, x1 = kopSeats.a + s1 * len - 0.05;
        if (x1 - x0 < 0.3) continue;
        const base = cp.length / 3;
        // corners: bottom east, bottom west, top west, top east; the picture's left is the Kop's east, as the pitch sees it
        const corners: [number, number, number][] = [[x1, 0, 0], [x0, 0, 0], [x0, 1, 1], [x1, 1, 1]];
        for (const [x, up] of corners) {
          const p = at(m(x), m(yb + up * high), m(zb + up * tilt));
          cp.push(...p);
          cn.push(...n);
          cuv.push((kopSeats.b - x) / len, (r.row + up) / CARD_ROWS);
          cCard.push(r.row, up, 0, 0);
          // down, each card lies folded at the foot of the strip, a little lower
          cDown.push(0, m(up * high + 0.5), m(up * tilt));
        }
        ci.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
  cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
  cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
  cGeo.setAttribute('aCard', new THREE.Float32BufferAttribute(cCard, 4));
  cGeo.setAttribute('aDown', new THREE.Float32BufferAttribute(cDown, 3));
  cGeo.setIndex(ci);
  const cu = {
    uCUp: { value: new THREE.Vector4(1e9, 1e9, 0, 0) },
    uCSlot: { value: new THREE.Vector2(0, 255 / 768) },
  };
  const cards = own(k, 'anfield-cards', cGeo, material(k, 'anfield-banners-cards', texture(cardCanvas), cu, CARD_PARS, CARD_MOVE, 'cPos', { pars: 'uniform vec4 uCUp;', colour: CARD_FRAG }));
  const showPicture = (i: number): void => {
    cu.uCSlot.value.set(1 - (i * 256 + 255) / 768, 255 / 768);
  };

  // --- the visitors' colours, painted again when they change: a picture a frame, and sent to be drawn once all are done ---
  const awayJobs: (() => void)[] = [];
  const paintAway = (cols: [string, string], code: string, all: boolean): void => {
    const [a, b] = cols;
    awayJobs.length = 0;
    awayBannerRects.forEach((r, i) => awayJobs.push(() => awaySheet.paint(r, a, (c, w, h) => AWAY_BANNERS[i][0](c, w, h, a, b, code))));
    awayFlagRects.forEach((r, i) => awayJobs.push(() => awaySheet.paint(r, a, (c, w, h) => AWAY_FLAGS[i](c, w, h, a, b, code))));
    awayJobs.push(() => {
      awayTex.needsUpdate = true;
    });
    if (all) while (awayJobs.length) awayJobs.shift()!();
  };

  const tris = home.triangles + away.triangles + gi.length / 3 + ci.length / 3;
  console.info(
    `Anfield: banners: ${tris} triangles in 4 meshes (banners and flags ${home.triangles}, the away end's ${away.triangles}, the giant flag ${gi.length / 3}, the cards ${ci.length / 3}); none in the tile's own. ` +
      `Flags: ${counts.kop} on the Kop, ${fronts} big ones and banners on poles in its front rows, ${counts.main + counts.dalglish + counts.anfieldRoad} in the other stands, ${counts.away} in the away end. ` +
      `The sheet is used to ${sheet.used} of ${sheet.H}. Built in ${Math.round(performance.now() - t0)} ms.`,
  );

  // ---------------------------------------------------------------------------
  // The day
  // ---------------------------------------------------------------------------

  let info: DayInfo | null = null, first = true, lastPart = '', dayKey = '', dayNo = 0, big = false, awayKey = '';
  let fill = 0, out = 0;
  const keepA: G4 = [0, 0, 0, 0], keepB: G4 = [0, 0, 0, 0], keepT: G4 = [-100, -100, -100, -100];
  const wave: G4 = [0.3, 0.3, 0.3, 0.3], swing: G4 = [0, 0, 0, 0], ripple: G4 = [0, 0, 0, 0];
  // the match's phases, and how long the walk-out and the line-up took last time
  let phase: Phase = 'off', phaseAt = 0, walkDur = 10, lineDur = 12;
  // the giant flag's show, from 0 to 1, and the cards
  let flagP = 1, flagOn = false, spread = 0, offset = 0, cardsUp = 1e9, cardsDown = 1e9;
  let cost = 0, worst = 0;

  const newDay = (d: DayInfo): void => {
    dayNo++;
    big = d.rival !== null || d.legends;
    const derby = d.rival === 'derby' ? 1 : 0;
    u.uBSets.value.set(dayNo % 2, 1 - (dayNo % 2), derby, 1 - derby);
    showPicture(d.legends ? 2 : d.rival === 'derby' ? 0 : dayNo % 2);
    placeFlag(big ? AR_FLAG : KOP_FLAG);
    cardsUp = cardsDown = 1e9;
    flagOn = false;
    flagP = 1;
  };

  const step = (dt: number, time: number): void => {
    const d = info;
    if (!d) return;
    // a new matchday: the crowd starts to come, or the director has changed the visitors while it does
    const today = `${d.code}|${d.rival}|${d.legends}`;
    if (d.part === 'arrive' && (lastPart !== 'arrive' || today !== dayKey)) newDay(d);
    lastPart = d.part;
    dayKey = today;
    const key = d.away ? `${d.code}:${d.away.join()}` : '';
    if (key !== awayKey) {
      awayKey = key;
      if (d.away) paintAway(d.away, d.code, first);
    }
    if (awayJobs.length) awayJobs.shift()!();

    // how full the ground is, as the director fills the crowd, eased as the crowd eases it
    const want = d.mood === 'empty' ? 0 : d.part === 'arrive' ? Math.min(1, 0.15 + d.t / Math.max(1, d.length)) : d.part === 'match' ? 1 : d.part === 'leave' ? Math.max(0, 1 - d.t / Math.max(1, d.length)) : 0;
    fill = first ? want : fill + clamp(want - fill, -0.4 * dt, 0.4 * dt);
    const leaving = d.part === 'leave' || d.mood === 'leaving' ? 1 : 0;
    out = first ? leaving : out + clamp(leaving - out, -dt, dt);

    // the walk-out, the line-up and the kick-off
    if (d.phase !== phase) {
      // learnt only when the match goes on as it does, not when the director is jumped from one part of the day to another
      if (phase === 'walkout' && d.phase === 'lineup') walkDur = clamp(time - phaseAt, 4, 40);
      if (phase === 'lineup' && d.phase === 'first') lineDur = clamp(time - phaseAt, 4, 40);
      phase = d.phase;
      phaseAt = time;
      if (phase === 'walkout' && d.part === 'match') {
        flagOn = true;
        flagP = 0;
        if (big) {
          cardsUp = time + 1.2;
          cardsDown = 1e9;
        }
      } else if (phase !== 'lineup' && cardsUp < 1e8 && cardsDown > 1e8) {
        cardsDown = time;
      }
    }

    // the giant flag: passed out from the front, up the stand and back, and gathered in again before kick-off
    const sNow = time - phaseAt;
    let target = 1;
    if (flagOn && phase === 'walkout') target = 0.45 * Math.min(1, sNow / walkDur);
    else if (flagOn && phase === 'lineup') target = 0.45 + 0.55 * Math.min(1, sNow / Math.max(2, lineDur - 1));
    const rate = flagOn && (phase === 'walkout' || phase === 'lineup') ? 0.35 : 0.9;
    flagP += clamp(target - flagP, -rate * dt, rate * dt);
    if (flagP >= 1) flagOn = false;
    spread = where.spread * smooth(0, 0.28, flagP) * (1 - smooth(0.78, 0.99, flagP));
    offset = where.travel * Math.sin(Math.PI * clamp((flagP - 0.28) / 0.5, 0, 1));
    gu.uGMove.value.set(spread, offset, time, m(2.15));
    giant.visible = spread > 0.002 && fill > 0.01;
    if (giant.visible) {
      // where it is on the board, for the flags under it to be lowered
      const zA = where.zFront + offset - 0.4, zB = where.zFront + offset + spread * G.H, xA = where.cx - G.W / 2, xB = where.cx + G.W / 2;
      const c = Math.cos(where.f.yaw), s = Math.sin(where.f.yaw);
      const xs = [xA, xB, xA, xB].map((x, i) => where.f.x + x * c - (i < 2 ? zA : zB) * s);
      const zs = [xA, xB, xA, xB].map((x, i) => where.f.z + x * s + (i < 2 ? zA : zB) * c);
      u.uBHole.value.set(Math.min(...xs) - 0.4, Math.min(...zs) - 0.4, Math.max(...xs) + 0.4, Math.max(...zs) + 0.4);
    } else {
      u.uBHole.value.set(1e4, 1e4, 1e4 + 1, 1e4 + 1);
    }

    // the cards
    cu.uCUp.value.set(cardsUp, cardsDown, time, 0);
    cards.visible = cardsUp < time && time < cardsDown + 2.5 && fill > 0.01;

    // the flags: how many of each group are held up, and how hard they are waved
    const now = moment(d, big);
    for (let g = 0; g < 4; g++) {
      if (first) {
        keepA[g] = keepB[g] = now.keep[g];
        keepT[g] = -100;
      } else if (now.keep[g] !== keepB[g]) {
        keepA[g] = keepB[g];
        keepB[g] = now.keep[g];
        keepT[g] = time;
      }
      wave[g] += (now.wave[g] - wave[g]) * Math.min(1, dt * 1.6);
      swing[g] += (SWING[g][0] + (SWING[g][1] - SWING[g][0]) * wave[g]) * dt;
      ripple[g] += (RIPPLE[g][0] + (RIPPLE[g][1] - RIPPLE[g][0]) * wave[g]) * dt;
    }
    u.uBFill.value = fill;
    u.uBOut.value = out;
    u.uBT.value = time;
    u.uBWave.value.set(...wave);
    u.uBSwing.value.set(...swing);
    u.uBRipple.value.set(...ripple);
    u.uBKeepA.value.set(...keepA);
    u.uBKeepB.value.set(...keepB);
    u.uBKeepT.value.set(...keepT);
    homeMesh.visible = fill > 0.001;
    awayMesh.visible = fill > 0.001 && d.away !== null;
    first = false;
  };

  let broken = false;
  if (import.meta.env.DEV) {
    (window as unknown as { anfieldBanners: unknown }).anfieldBanners = {
      state: () => ({
        day: dayNo, big, fill: Math.round(fill * 1000) / 1000, out, phase, walkDur, lineDur,
        sets: u.uBSets.value.toArray(), keep: [...keepB], wave: wave.map((w) => Math.round(w * 100) / 100),
        flag: { p: Math.round(flagP * 1000) / 1000, spread: Math.round(spread * 1000) / 1000, offset: Math.round(offset * 100) / 100, over: where === KOP_FLAG ? 'the Kop' : 'the Anfield Road Stand' },
        cards: { up: cards.visible, picture: cu.uCSlot.value.x },
        ms: { mean: Math.round(cost * 10000) / 10000, worst: Math.round(worst * 10000) / 10000 },
      }),
      /** Clears the worst time a frame has taken so far. */
      reset: () => {
        worst = 0;
      },
    };
  }

  return {
    day(d) {
      info = d;
    },
    update(dt, time) {
      if (broken) return;
      const ts = import.meta.env.DEV ? performance.now() : 0;
      try {
        step(dt, time);
      } catch (e) {
        broken = true;
        homeMesh.visible = awayMesh.visible = giant.visible = cards.visible = false;
        console.error('Anfield: the banners failed on a frame, and are put away.', e);
      }
      if (import.meta.env.DEV) {
        const ms = performance.now() - ts;
        cost = cost * 0.98 + ms * 0.02;
        worst = Math.max(worst, ms);
      }
    },
  };
}
