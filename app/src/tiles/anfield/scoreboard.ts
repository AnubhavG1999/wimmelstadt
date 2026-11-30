// The scoreboard in the south corner, between the Sir Kenny Dalglish Stand and
// the Kop, and the corner block that carries it.
//
// In life the board is fixed flat on the block that closes that corner, at the
// level of the band between the Dalglish Stand's tiers, and looks across the
// corner at the middle of the pitch (photographs 11 and 13): a long, low red
// screen with white lettering, the two names one over the other at the left,
// each side's goals beside its name, and the clock at the right. Over it is a
// row of windows, and over those the Kop's red band and its roof.
//
// On the tile the two stands meet at a right angle with a passage between
// them, so the block is a prow built across the mouth of that passage. It
// wraps the pier at the Dalglish Stand's front corner, which carries it, and
// runs in under the Kop's fascia. Nothing of it comes lower than the band
// between the tiers, so the corner below it stays as it was.
//
// The engine's signs are drawn once, so the screen is a canvas of the tile's
// own, drawn again only when what it shows changes.

import * as THREE from 'three';
import { interior, type GeoBuilder, type V3 } from '../../engine/geo';
import { face3 } from '../../engine/shapes';
import type { Build } from '../../engine/tile';
import { m } from './plan';
import { CLAD, FASCIA, FRAMES, GLASS, ROOF_TOP, ROOF_UNDER } from './standkit';

// ---------------------------------------------------------------------------
// Where it stands
// ---------------------------------------------------------------------------

/**
 * The prow in plan, in the board's units: a right angle whose long side is the
 * face. Its east side stands just past the east face of the Dalglish Stand's
 * front pier (stand-dalglish.ts: the pier is 1 m deep), so that the pier runs
 * up through it; its south side stands a little behind the Kop's fascia
 * (stand-kop.ts), under the Kop's roof.
 */
const EAST = FRAMES.dalglish.x + m(1) + 0.05, SOUTH = FRAMES.kop.z + 0.1;
/** Each short side, and the face, in metres. */
const LEG = 7.2, FACE = LEG * Math.SQRT2;
/** Its soffit and its top, in metres: the top just clears the underside of the Kop's red band at 15.1 m. */
const Y0 = 11, Y1 = 15.05;
/** The screen on the face, in metres: along it from the Dalglish Stand's end, and up from the pitch. */
const SCREEN = { s0: 0.3, s1: 8.75, y0: 11.35, y1: 13.05 };
/** How far the screen's frame stands out from the face, and how far out the screen itself is set in it. */
const FRAME_OUT = 0.16, SCREEN_OUT = 0.11;
/** The row of windows over the screen. */
const WINDOWS = { s0: 0.35, s1: FACE - 0.35, y0: 13.42, y1: 14.6, panes: 8 };
const HOUSING = 0x17171a;

/**
 * The face runs from the Dalglish Stand's end (the left, to someone looking at
 * it) towards the Kop, and looks north-west: inside `turned`, x runs along the
 * face, z out of it and y up.
 */
const YAW = (3 * Math.PI) / 4;
const turned = (b: GeoBuilder, fn: () => void): void => b.moved(EAST, 0, SOUTH - m(LEG), YAW, fn);

/** Builds the corner block: the prow, its coping and sill, the row of windows, and the frame the screen sits in. */
export function buildScoreboardBlock(b: GeoBuilder): void {
  const P = (s: number, y: number, out: number): V3 => [m(s), m(y), m(out)];
  const box = (s0: number, y0: number, o0: number, s1: number, y1: number, o1: number, c: number, faces: string, win?: ReturnType<typeof interior>): void =>
    b.box(m(s0), m(y0), m(o0), m(s1), m(y1), m(o1), c, { faces, win });
  const HALF = FACE / 2;
  turned(b, () => {
    // the prow: its face, its two sides towards the stands, its top and its soffit
    b.quad(P(0, Y0, 0), P(FACE, Y0, 0), P(FACE, Y1, 0), P(0, Y1, 0), [0, 0, 1], CLAD, { L: m(FACE) });
    b.quad(P(HALF, Y0, -HALF), P(0, Y0, 0), P(0, Y1, 0), P(HALF, Y1, -HALF), [-Math.SQRT1_2, 0, -Math.SQRT1_2], CLAD, { L: m(LEG) });
    b.quad(P(FACE, Y0, 0), P(HALF, Y0, -HALF), P(HALF, Y1, -HALF), P(FACE, Y1, 0), [Math.SQRT1_2, 0, -Math.SQRT1_2], CLAD, { L: m(LEG) });
    face3(b, P(0, Y1, 0), P(FACE, Y1, 0), P(HALF, Y1, -HALF), [0, 1, 0], ROOF_TOP);
    face3(b, P(0, Y0, 0), P(FACE, Y0, 0), P(HALF, Y0, -HALF), [0, -1, 0], ROOF_UNDER);
    // the sill along its foot and the coping along its top, standing a little proud
    box(0, Y0, 0, FACE, Y0 + 0.22, 0.14, FASCIA, 'SEWTB');
    box(0, Y1 - 0.3, 0, FACE, Y1, 0.14, FASCIA, 'SEWTB');
    // the row of windows over the screen, lit at night, with its mullions and its sill
    box(WINDOWS.s0, WINDOWS.y0, 0, WINDOWS.s1, WINDOWS.y1, 0.06, GLASS, 'SEWTB', interior(1.1));
    for (let i = 0; i <= WINDOWS.panes; i++) {
      const s = WINDOWS.s0 + ((WINDOWS.s1 - WINDOWS.s0) * i) / WINDOWS.panes;
      box(s - 0.07, WINDOWS.y0, 0.06, s + 0.07, WINDOWS.y1, 0.12, FASCIA, 'SEW');
    }
    box(WINDOWS.s0 - 0.07, WINDOWS.y0 - 0.1, 0, WINDOWS.s1 + 0.07, WINDOWS.y0, 0.14, FASCIA, 'SEWTB');
    // the screen's housing: a dark back and a frame round it, with the screen set a little into the frame (buildScoreboard)
    const { s0, s1, y0, y1 } = SCREEN, t = 0.13;
    box(s0, y0, 0, s1, y1, 0.05, HOUSING, 'S');
    box(s0 - t, y0 - t, 0, s1 + t, y0, FRAME_OUT, HOUSING, 'SEWTB');
    box(s0 - t, y1, 0, s1 + t, y1 + t, FRAME_OUT, HOUSING, 'SEWTB');
    box(s0 - t, y0, 0, s0, y1, FRAME_OUT, HOUSING, 'SEW');
    box(s1, y0, 0, s1 + t, y1, FRAME_OUT, HOUSING, 'SEW');
  });
}

// ---------------------------------------------------------------------------
// The screen
// ---------------------------------------------------------------------------

/**
 * What the screen shows: the two names one over the other, with each side's
 * goals and the clock when a match is on; or a line of words.
 */
export type Showing = { home: string; away: string; score?: [number, number]; clock?: string } | { words: string };

export interface Scoreboard {
  show(o: Showing): void;
}

/** The canvas, in the screen's own proportions, with a lamp every fourth dot. */
const H = 144, W = Math.round((H * (SCREEN.s1 - SCREEN.s0)) / (SCREEN.y1 - SCREEN.y0) / 4) * 4;
/** The reds of the three fields, from the names to the clock, and the lettering. */
const RED = '#d3142b', RED_SCORE = '#a00f21', RED_CLOCK = '#7c0b19', WHITE = '#ffffff';
const FONT = "'Helvetica Neue', Arial, sans-serif";
/** Where the names end and the goals begin, and where the goals end and the clock begins. */
const X_SCORE = Math.round(W * 0.6), X_CLOCK = Math.round(W * 0.715);

/** Lays a grid of dark lines over the canvas, so that it reads as a board of lamps. */
function lamps(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
}

/** Builds the screen in its frame on the corner block. */
export function buildScoreboard(k: Build): Scoreboard {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m(SCREEN.s1 - SCREEN.s0), m(SCREEN.y1 - SCREEN.y0)), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  // its middle, in the board's units: along the face from the prow's east corner, and out of it
  const along = m((SCREEN.s0 + SCREEN.s1) / 2), out = m(SCREEN_OUT), c = Math.cos(YAW), s = Math.sin(YAW);
  mesh.position.set(EAST + along * c - out * s, m((SCREEN.y0 + SCREEN.y1) / 2), SOUTH - m(LEG) + along * s + out * c);
  mesh.rotation.y = Math.atan2(-s, c);
  k.group.add(mesh);

  let shown = '';
  const draw = (o: Showing): void => {
    const key = JSON.stringify(o);
    if (key === shown) return;
    shown = key;
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = WHITE;
    ctx.textBaseline = 'middle';
    if ('words' in o) {
      ctx.textAlign = 'center';
      let px = 62;
      ctx.font = `bold ${px}px ${FONT}`;
      while (ctx.measureText(o.words).width > W - 36 && px > 12) ctx.font = `bold ${--px}px ${FONT}`;
      ctx.fillText(o.words, W / 2, H / 2 + 3);
    } else {
      const rows: [string, number][] = [[o.home, H * 0.27], [o.away, H * 0.75]];
      const scored = o.score !== undefined;
      if (scored) {
        ctx.fillStyle = RED_SCORE;
        ctx.fillRect(X_SCORE, 0, X_CLOCK - X_SCORE, H);
        ctx.fillStyle = RED_CLOCK;
        ctx.fillRect(X_CLOCK, 0, W - X_CLOCK, H);
        ctx.fillStyle = WHITE;
      }
      // the names, narrowed to fit their field: across the whole screen when there is no score to show
      ctx.font = `bold 50px ${FONT}`;
      ctx.textAlign = 'left';
      for (const [name, y] of rows) ctx.fillText(name, 14, y + 3, (scored ? X_SCORE : W) - 26);
      if (o.score) {
        ctx.font = `bold 58px ${FONT}`;
        ctx.textAlign = 'center';
        rows.forEach(([, y], i) => ctx.fillText(String(o.score![i]), (X_SCORE + X_CLOCK) / 2, y + 3, X_CLOCK - X_SCORE - 10));
        if (o.clock) {
          ctx.font = `bold ${o.clock.length > 3 ? 56 : 64}px ${FONT}`;
          ctx.fillText(o.clock, (X_CLOCK + W) / 2, H / 2 + 3, W - X_CLOCK - 16);
        }
        // the fine lines between the names, the goals and the clock, and between the two rows of names and goals
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(X_SCORE - 1, 0, 2, H);
        ctx.fillRect(X_CLOCK - 1, 0, 2, H);
        ctx.fillRect(0, H / 2 - 1, X_CLOCK, 2);
      }
    }
    lamps(ctx);
    map.needsUpdate = true;
  };
  draw({ words: 'WELCOME TO ANFIELD' });
  return { show: draw };
}
