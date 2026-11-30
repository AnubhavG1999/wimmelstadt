// The LED boards round the pitch, alive on a matchday: the club's words
// scrolling round the ground, the fixture, and GOAL flashing all the way round
// when Liverpool score. On a quiet day they are dark. The boards themselves are
// built in pitch.ts; this is the light on their faces, one mesh with one
// scrolling picture, so it costs a single draw.
//
// No real sponsor's name is shown: only the club's own words, and the title of
// its anthem, as on the Shankly Gates.

import * as THREE from 'three';
import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';
import { bird } from './marks';
import { grassEdges } from './pitch';
import { SPOT, m } from './plan';

/** The picture is this many pixels long and high, and repeats every so many units along a board. */
const PX = [2048, 64] as const;
const REPEAT = 18;
/** How fast the words go by, in units a second. */
const SPEED = 2.2;

const RED = '#c8102e', DEEP = '#8f0b20', WHITE = '#ffffff', GOLD = '#f6c544';

export interface Boards {
  day(d: DayInfo): void;
  update(dt: number, time: number): void;
}

/** One stretch of the boards' faces: from (x0, z0) to (x1, z1) as a viewer on the pitch reads it, left to right, and the way it faces. */
interface Run { x0: number; z0: number; x1: number; z1: number; nx: number; nz: number }

function runs(): Run[] {
  const g = grassEdges(), inset = m(1.6), t = m(0.25), off = 0.012;
  const tz = SPOT.z + m(2.5), gap = m(20);
  const N = g.z0 + inset + t + off, S = g.z1 - inset - t - off, E = g.x1 - inset - t - off, W = g.x0 + inset + t + off;
  return [
    // the Anfield Road end, read looking north: left to right is west to east
    { x0: g.x0 + inset, z0: N, x1: g.x1 - inset, z1: N, nx: 0, nz: 1 },
    // the Kop end, read looking south
    { x0: g.x1 - inset, z0: S, x1: g.x0 + inset, z1: S, nx: 0, nz: -1 },
    // the Dalglish side, read looking east
    { x0: E, z0: g.z0 + inset, x1: E, z1: g.z1 - inset, nx: -1, nz: 0 },
    // the Main Stand side, either side of the tunnel, read looking west
    { x0: W, z0: g.z1 - inset, x1: W, z1: tz + gap / 2, nx: 1, nz: 0 },
    { x0: W, z0: tz - gap / 2, x1: W, z1: g.z0 + inset, nx: 1, nz: 0 },
  ];
}

/** Lettering that fills a stretch of the picture, centred. */
function words(ctx: CanvasRenderingContext2D, text: string, x: number, w: number, h: number, fill = WHITE, ground = RED): void {
  ctx.fillStyle = ground;
  ctx.fillRect(x, 0, w, h);
  let size = Math.round(h * 0.62);
  ctx.font = `900 ${size}px Arial, Helvetica, sans-serif`;
  while (ctx.measureText(text).width > w - 16 && size > 10) ctx.font = `900 ${--size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, h / 2 + 2);
}

/** The matchday picture: the club's words in stretches, the fixture among them. */
function matchday(ctx: CanvasRenderingContext2D, fixture: string): void {
  const [w, h] = PX;
  const parts: [string, number, string?, string?][] = [
    ['LIVERPOOL FOOTBALL CLUB', 384],
    ['', 128],
    [fixture, 384, WHITE, DEEP],
    ['THIS IS ANFIELD', 320],
    ['', 128],
    ["YOU'LL NEVER WALK ALONE", 384, RED, WHITE],
    ['LFC', 320, WHITE, DEEP],
  ];
  let x = 0;
  for (const [text, pw, fill, ground] of parts) {
    if (text) words(ctx, text, x, pw, h, fill, ground);
    else {
      // the Liver bird, white on red
      ctx.fillStyle = RED;
      ctx.fillRect(x, 0, pw, h);
      bird(ctx, x + pw / 2 - h * 0.28, h * 0.1, h * 0.8, WHITE);
    }
    x += pw;
  }
  // a thin dark line between stretches, as between the panels of a real board
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 0, at = 0; i < parts.length; at += parts[i++][1]) ctx.fillRect(at, 0, 2, h);
  if (x !== w) throw new Error(`boards: the matchday picture is ${x} wide, not ${w}`);
}

/** GOAL, over and over, in gold and white. */
function goalPicture(ctx: CanvasRenderingContext2D): void {
  const [w, h] = PX;
  for (let i = 0, x = 0; x < w; i++, x += 256) words(ctx, 'GOAL!', x, 256, h, i % 2 ? WHITE : GOLD, i % 2 ? RED : DEEP);
}

export function buildBoards(k: Build): Boards {
  const bh = m(0.95), y0 = 0.05, y1 = bh - 0.05;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const r of runs()) {
    const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
    // the picture is laid on in whole steps from where each run starts, so that each reads on from the one before
    const u0 = 0, u1 = len / REPEAT;
    const base = pos.length / 3;
    pos.push(r.x0, y0, r.z0, r.x1, y0, r.z1, r.x1, y1, r.z1, r.x0, y1, r.z0);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    // wound so that it faces the way the run faces
    const cross = (r.x1 - r.x0) * r.nz - (r.z1 - r.z0) * r.nx;
    if (cross > 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const canvas = (draw: (ctx: CanvasRenderingContext2D) => void): { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D } => {
    const c = document.createElement('canvas');
    c.width = PX[0];
    c.height = PX[1];
    const ctx = c.getContext('2d')!;
    draw(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return { tex, ctx };
  };
  let fixture = 'WELCOME TO ANFIELD';
  const day = canvas((ctx) => matchday(ctx, fixture));
  const goal = canvas(goalPicture);
  const mat = new THREE.MeshBasicMaterial({ map: day.tex, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'anfield-led-boards';
  mesh.visible = false;
  k.group.add(mesh);

  let on = false, scoring = false;
  return {
    day(d) {
      on = d.part !== 'quiet';
      scoring = d.mood === 'goal';
      const want = d.legends ? `LFC LEGENDS v ${d.name.toUpperCase()}` : d.rival === 'derby' ? 'THE MERSEYSIDE DERBY' : d.code === 'VIS' ? 'WELCOME TO ANFIELD' : `LIVERPOOL v ${d.name.toUpperCase()}`;
      if (want !== fixture) {
        fixture = want;
        matchday(day.ctx, fixture);
        day.tex.needsUpdate = true;
      }
    },
    update(dt, time) {
      mesh.visible = on;
      if (!on) return;
      const map = scoring ? goal.tex : day.tex;
      if (mat.map !== map) {
        mat.map = map;
        mat.needsUpdate = true;
      }
      map.offset.x = (map.offset.x - (dt * SPEED * (scoring ? 2.5 : 1)) / REPEAT) % 1;
      // a goal flashes the boards; otherwise they are steady
      const f = scoring ? (Math.sin(time * 14) > 0 ? 1 : 0.55) : 1;
      mat.color.setScalar(f);
    },
  };
}
