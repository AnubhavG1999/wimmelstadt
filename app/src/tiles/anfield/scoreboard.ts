// The scoreboard in the south corner, between the Sir Kenny Dalglish Stand and
// the Kop: long, low and red, as in life, showing the two names, the score and
// the clock. The engine's signs are drawn once, so the scoreboard is a canvas
// of the tile's own, drawn again only when what it shows changes.

import * as THREE from 'three';
import type { Build } from '../../engine/tile';
import { m } from './plan';

export interface Scoreboard {
  /** What it shows: the two codes and the score with the clock, or a line of words between matches. */
  show(o: { home: string; away: string; score: [number, number]; clock: string } | { words: string }): void;
}

const W = 512, H = 96, AMBER = '#ffb21a', LED_RED = '#ff3b30', WHITE = '#f5f5f5';
const FONT = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

/** Lays a grid of dark dots over the canvas, so that it reads as a board of lamps. */
function lamps(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
}

/** Builds the board at (x, y, z), `w` wide and `h` high, its face looking the way (nx, nz) points. */
export function buildScoreboard(k: Build, at: { x: number; y: number; z: number; nx: number; nz: number; w: number; h: number }): Scoreboard {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(at.w, at.h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.position.set(at.x, at.y, at.z);
  mesh.rotation.y = Math.atan2(at.nx, at.nz);
  k.group.add(mesh);

  let shown = '';
  const draw = (o: Parameters<Scoreboard['show']>[0]): void => {
    const key = JSON.stringify(o);
    if (key === shown) return;
    shown = key;
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    if ('words' in o) {
      ctx.textAlign = 'center';
      let px = 46;
      ctx.font = `bold ${px}px ${FONT}`;
      while (ctx.measureText(o.words).width > W - 30 && px > 12) ctx.font = `bold ${--px}px ${FONT}`;
      ctx.fillStyle = LED_RED;
      ctx.fillText(o.words, W / 2, H / 2 + 2);
    } else {
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillStyle = WHITE;
      ctx.textAlign = 'left';
      ctx.fillText(o.home, 18, H / 2 + 2);
      ctx.textAlign = 'right';
      ctx.fillText(o.away, W - 18, H / 2 + 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = AMBER;
      ctx.font = `bold 52px ${FONT}`;
      ctx.fillText(`${o.score[0]}-${o.score[1]}`, W / 2 - 22, H / 2 + 2);
      ctx.fillStyle = LED_RED;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText(o.clock, W / 2 + 74, H / 2 + 4);
    }
    lamps(ctx);
    map.needsUpdate = true;
  };
  draw({ words: 'WELCOME TO ANFIELD' });
  return { show: draw };
}

/** Where the board hangs: across the south corner, at the upper tier's height, its face towards the middle of the pitch. */
export function scoreboardPlace(corner: { x: number; z: number }): { x: number; y: number; z: number; nx: number; nz: number; w: number; h: number } {
  const d = 0.42 * Math.SQRT1_2;
  return { x: corner.x - d, y: m(15), z: corner.z - d, nx: -Math.SQRT1_2, nz: -Math.SQRT1_2, w: m(11.2), h: m(2.2) };
}
