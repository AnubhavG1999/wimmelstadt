// The police helicopter that circles over Anfield on a matchday. It is drawn
// after the twin-engined machines Britain's police fly: a rounded, glazed
// cabin in dark blue below and yellow above, POLICE along its sides, the
// engines' cowling on its roof, a slim boom to a tail rotor shrouded in a ring
// under a swept fin, skids, and a camera turret under its nose. Its rotor is a
// blur with four blades in it; it carries a red beacon, a white strobe and
// navigation lights, and after dark its searchlight sweeps the streets below.
// Its nose points along +x. The street life (life.ts) flies it.

import * as THREE from 'three';
import { GeoBuilder, type V3 } from '../../engine/geo';
import { face3 } from '../../engine/shapes';
import type { Build } from '../../engine/tile';

export interface Heli {
  group: THREE.Group;
  /** The main rotor, which turns about the mast, and the tail rotor in its ring. */
  rotor: THREE.Object3D;
  tail: THREE.Object3D;
  /** The red beacons, which life.ts blinks. */
  strobe: THREE.Mesh;
  tris: number;
  /** Its other lamps and its searchlight, on every frame: `aloft` is whether it is in the air over the tile. */
  lights(dt: number, time: number, night: number, aloft: boolean): void;
}

/** How much larger than the model below it is drawn. */
const SIZE = 1.25;

const NAVY = 0x16264a, YELLOW = 0xf2cc1c, GLASS = 0x18222e, DARK = 0x25272c, STEEL = 0x8f959c;

/** A section across the body at `x`: its middle's height, and half its width and height. */
interface Ring { x: number; cy: number; hw: number; hh: number }

/** The eight corners of a section, from the bottom round by the right side (+z), over the top and back by the left. */
const corners = (r: Ring, n = 8): V3[] =>
  Array.from({ length: n }, (_, k) => {
    const a = -Math.PI / 2 + ((k + 0.5) * Math.PI * 2) / n;
    return [r.x, r.cy + Math.sin(a) * r.hh * 1.07, Math.cos(a) * r.hw * 1.07] as V3;
  });

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * A skin over a row of sections, flat between them, each face coloured by
 * `paint(segment, face)`: faces run round a section as its corners do, so on
 * eight corners 0 is low on the right, 1 the right side, 2 high on the right,
 * 3 the top, and 4 to 7 the same down the left to the bottom.
 */
function skin(b: GeoBuilder, rings: Ring[], paint: (seg: number, face: number) => number, n = 8): void {
  const pts = rings.map((r) => corners(r, n));
  for (let i = 0; i + 1 < rings.length; i++) {
    const mid: V3 = [(rings[i].x + rings[i + 1].x) / 2, (rings[i].cy + rings[i + 1].cy) / 2, 0];
    for (let f = 0; f < n; f++) {
      const a0 = pts[i][f], a1 = pts[i][(f + 1) % n], b0 = pts[i + 1][f], b1 = pts[i + 1][(f + 1) % n];
      let nrm = unit(cross(sub(b0, a0), sub(a1, a0)));
      const out = sub([(a0[0] + b1[0]) / 2, (a0[1] + b1[1]) / 2, (a0[2] + b1[2]) / 2], mid);
      if (nrm[0] * out[0] + nrm[1] * out[1] + nrm[2] * out[2] < 0) nrm = [-nrm[0], -nrm[1], -nrm[2]];
      b.quad(a0, b0, b1, a1, nrm, paint(i, f));
    }
  }
}

/** Closes the end of a skin with a fan, facing along `dir` (+1 forwards, -1 backwards). */
function cap(b: GeoBuilder, r: Ring, dir: number, color: number, n = 8): void {
  const p = corners(r, n), c: V3 = [r.x, r.cy, 0];
  for (let f = 0; f < n; f++) face3(b, c, p[f], p[(f + 1) % n], [dir, 0, 0], color);
}

/** A flat shape in the upright plane along the body (x, y), given a little thickness either side of `z`. */
function plate(b: GeoBuilder, outline: [number, number][], z: number, half: number, color: number): void {
  const n = outline.length;
  for (const s of [-1, 1]) {
    for (let i = 1; i + 1 < n; i++) face3(b, [outline[0][0], outline[0][1], z + s * half], [outline[i][0], outline[i][1], z + s * half], [outline[i + 1][0], outline[i + 1][1], z + s * half], [0, 0, s], color);
  }
  for (let i = 0; i < n; i++) {
    const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % n];
    const e = unit([y1 - y0, -(x1 - x0), 0]);
    // the edge faces away from the shape's middle
    const cx = outline.reduce((a, p) => a + p[0], 0) / n, cy = outline.reduce((a, p) => a + p[1], 0) / n;
    const out = (x0 + x1) / 2 - cx, up = (y0 + y1) / 2 - cy;
    const nrm: V3 = e[0] * out + e[1] * up < 0 ? [-e[0], -e[1], 0] : e;
    b.quad([x0, y0, z - half], [x1, y1, z - half], [x1, y1, z + half], [x0, y0, z + half], nrm, color);
  }
}

/** A light on its own little mesh, unlit, so that it shines. */
function lamp(size: [number, number, number], color: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

/** POLICE, in the cabin's dark blue, on nothing: for the yellow of its sides. */
function lettering(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.font = "900 54px 'Arial Black', Arial, Helvetica, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#16264a';
  ctx.fillText('POLICE', 128, 35, 244);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The blur of the turning rotor: faint all round, a little darker where each blade has just been. */
function blur(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const ring = ctx.createRadialGradient(128, 128, 14, 128, 128, 127);
  ring.addColorStop(0, 'rgba(40,43,48,0)');
  ring.addColorStop(0.25, 'rgba(40,43,48,0.20)');
  ring.addColorStop(0.9, 'rgba(40,43,48,0.34)');
  ring.addColorStop(1, 'rgba(40,43,48,0)');
  ctx.fillStyle = ring;
  ctx.fillRect(0, 0, 256, 256);
  ctx.translate(128, 128);
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    for (let s = 0; s < 14; s++) {
      ctx.fillStyle = `rgba(30,32,36,${0.09 * (1 - s / 14)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 125, s * 0.035, s * 0.035 + 0.11);
      ctx.closePath();
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The searchlight's beam: a cone one long and one wide at its end, bright at the lamp and gone where it lands, shining along +z. */
function beamGeometry(): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(1, 1, 20, 1, true);
  g.translate(0, -0.5, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const f = 0.25 + 0.75 * (1 + pos.getY(i));
    col.set([f, f, f], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.rotateX(-Math.PI / 2);
  return g;
}

/** The pool of light where the beam lands: brightest in the middle. */
function poolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 63);
  g.addColorStop(0, 'rgba(255,250,235,1)');
  g.addColorStop(0.45, 'rgba(255,248,225,0.6)');
  g.addColorStop(1, 'rgba(255,245,215,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildHeli(k: Build): Heli {
  const b = new GeoBuilder();

  // --- the cabin: an egg of eight sides, glazed round its nose and along its doors ---
  const cabin: Ring[] = [
    { x: 3.5, cy: -0.2, hw: 0.3, hh: 0.34 },
    { x: 3.0, cy: -0.08, hw: 0.68, hh: 0.66 },
    { x: 2.2, cy: 0.02, hw: 0.98, hh: 0.96 },
    { x: 1.1, cy: 0.08, hw: 1.06, hh: 1.1 },
    { x: -0.2, cy: 0.1, hw: 1.06, hh: 1.12 },
    { x: -1.3, cy: 0.16, hw: 0.96, hh: 1.0 },
    { x: -2.2, cy: 0.36, hw: 0.62, hh: 0.7 },
    { x: -2.9, cy: 0.6, hw: 0.3, hh: 0.34 },
  ];
  skin(b, cabin, (seg, f) => {
    const low = f === 0 || f === 6 || f === 7, side = f === 1 || f === 5, high = f === 2 || f === 4;
    if (low) return NAVY;
    if (seg === 0) return side ? NAVY : GLASS;
    if (seg === 1) return GLASS;
    if (seg === 2 || seg === 3) return high ? GLASS : YELLOW;
    return side || high || f === 3 ? YELLOW : NAVY;
  });
  cap(b, cabin[0], 1, NAVY);
  cap(b, cabin[cabin.length - 1], -1, NAVY);
  // the frames of the glazing: a post either side of the windscreen and between the doors' windows
  for (const s of [-1, 1]) {
    for (const [x0, x1] of [[3.02, 2.2], [1.12, 1.08], [-0.18, -0.22]] as const) {
      const r0 = cabin.find((r) => Math.abs(r.x - x0) < 0.06), r1 = cabin.find((r) => Math.abs(r.x - x1) < 0.06);
      const pa = corners(r0 ?? cabin[1]), pb = corners(r1 ?? cabin[2]);
      const a = s > 0 ? pa[2] : pa[5], c = s > 0 ? pb[3] : pb[4];
      if (x0 > 2.5) b.beam([a[0], a[1], a[2] * 1.01], [c[0], c[1], c[2] * 1.01], 0.07, 0.07, YELLOW);
      else b.beam([x0, a[1], a[2] * 1.01], [x0, c[1], c[2] * 1.01], 0.08, 0.06, YELLOW);
    }
  }

  // --- the engines' cowling on the roof, with its intakes and exhausts ---
  const cowl: Ring[] = [
    { x: 1.35, cy: 1.2, hw: 0.3, hh: 0.14 },
    { x: 0.6, cy: 1.36, hw: 0.64, hh: 0.36 },
    { x: -1.3, cy: 1.38, hw: 0.62, hh: 0.36 },
    { x: -2.4, cy: 1.14, hw: 0.34, hh: 0.2 },
  ];
  skin(b, cowl, () => YELLOW);
  cap(b, cowl[0], 1, YELLOW);
  cap(b, cowl[cowl.length - 1], -1, DARK);
  for (const s of [-1, 1]) {
    b.box(0.2, 1.22, s * 0.62 - 0.05, 0.95, 1.5, s * 0.62 + 0.05, DARK, { faces: 'NESWTB' });
    b.box(-2.0, 1.2, s * 0.34 - 0.12, -1.55, 1.44, s * 0.34 + 0.12, DARK, { faces: 'NESWTB' });
  }
  // the mast and the rotor's head
  b.cyl(0, 0, 1.6, 2.02, 0.16, 0.13, 8, DARK);
  b.cyl(0, 0, 2.02, 2.12, 0.34, 0.34, 8, STEEL);

  // --- the boom, rising to the tail ---
  skin(b, [{ x: -2.7, cy: 0.62, hw: 0.3, hh: 0.3 }, { x: -6.0, cy: 0.92, hw: 0.19, hh: 0.21 }], (_s, f) => (f === 2 ? YELLOW : NAVY), 6);

  // --- the tail: the rotor's ring, a swept fin over it with a yellow tip, a small fin and skid under it ---
  const TX = -6.75, TY = 1.0, RO = 0.78, RI = 0.58, TW = 0.2, SIDES = 12;
  for (let i = 0; i < SIDES; i++) {
    const a0 = (i / SIDES) * Math.PI * 2, a1 = ((i + 1) / SIDES) * Math.PI * 2;
    const P = (r: number, a: number, z: number): V3 => [TX + Math.cos(a) * r, TY + Math.sin(a) * r, z];
    const am = (a0 + a1) / 2, out: V3 = [Math.cos(am), Math.sin(am), 0];
    b.quad(P(RO, a0, -TW), P(RO, a1, -TW), P(RO, a1, TW), P(RO, a0, TW), out, NAVY);
    b.quad(P(RI, a0, -TW), P(RI, a1, -TW), P(RI, a1, TW), P(RI, a0, TW), [-out[0], -out[1], 0], DARK);
    for (const s of [-1, 1]) b.quad(P(RI, a0, s * TW), P(RI, a1, s * TW), P(RO, a1, s * TW), P(RO, a0, s * TW), [0, 0, s], NAVY);
  }
  plate(b, [[-6.2, 1.62], [-7.2, 1.66], [-7.72, 2.5], [-7.05, 2.5]], 0, 0.06, NAVY);
  plate(b, [[-7.05, 2.5], [-7.72, 2.5], [-7.95, 2.86], [-7.3, 2.86]], 0, 0.065, YELLOW);
  plate(b, [[-6.3, 0.36], [-7.1, 0.32], [-7.35, -0.12], [-6.9, -0.12]], 0, 0.05, NAVY);
  // the tailplane, with a plate at each end
  b.box(-5.75, 0.98, -1.3, -5.15, 1.06, 1.3, NAVY, { faces: 'NESWTB' });
  for (const s of [-1, 1]) plate(b, [[-5.85, 0.72], [-5.1, 0.72], [-5.2, 1.5], [-5.7, 1.5]], s * 1.3, 0.04, YELLOW);

  // --- the skids on their bowed legs, the camera's turret under the nose, and the searchlight ---
  for (const s of [-1, 1]) {
    const z = s * 1.14;
    b.beam([-1.7, -1.78, z], [2.0, -1.78, z], 0.09, 0.09, DARK);
    b.beam([2.0, -1.78, z], [2.5, -1.52, z], 0.09, 0.09, DARK);
    for (const x of [-1.0, 1.25]) {
      b.beam([x, -1.74, z], [x, -1.2, s * 0.92], 0.08, 0.08, DARK);
      b.beam([x, -1.2, s * 0.92], [x, -0.92, s * 0.5], 0.08, 0.08, DARK);
    }
  }
  b.cyl(2.45, -0.42, -1.3, -0.9, 0.27, 0.27, 8, DARK, { cap: DARK });
  b.cyl(2.45, -0.42, -1.42, -1.3, 0.16, 0.27, 8, DARK, { cap: false });
  b.box(0.2, -1.42, 0.86, 0.9, -1.08, 1.22, DARK, { faces: 'NESWTB' });

  const mat = k.mat.city();
  const body = new THREE.Mesh(b.build(), mat);
  body.castShadow = true;

  // POLICE along each side, on the yellow of the doors
  const letters = k.mat.prop({ map: lettering(), vertexColors: false, transparent: true, alphaTest: 0.4 });
  const sides = [-1, 1].map((s) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.52), letters);
    mesh.position.set(0.05, 0.1, s * 1.075);
    mesh.rotation.y = s > 0 ? 0 : Math.PI;
    return mesh;
  });

  // --- the rotor: four blades with yellow tips, in the blur they make ---
  const rb = new GeoBuilder();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    rb.moved(0, 0, 0, a, () => {
      rb.box(0.3, -0.03, -0.17, 4.7, 0.03, 0.17, DARK, { faces: 'NESWTB' });
      rb.box(4.7, -0.03, -0.17, 5.1, 0.03, 0.17, YELLOW, { faces: 'NESWTB' });
    });
  }
  const rotor = new THREE.Group();
  const blades = new THREE.Mesh(rb.build(), mat);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blur(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  disc.position.y = 0.02;
  disc.renderOrder = 3;
  rotor.add(blades, disc);
  rotor.position.set(0, 2.16, 0);

  // the tail rotor, in its ring
  const tb = new GeoBuilder();
  tb.box(-0.05, -RI + 0.04, -0.03, 0.05, RI - 0.04, 0.03, STEEL, { faces: 'NESWTB' });
  tb.box(-RI + 0.04, -0.05, -0.03, RI - 0.04, 0.05, 0.03, STEEL, { faces: 'NESWTB' });
  const tail = new THREE.Mesh(tb.build(), mat);
  tail.position.set(TX, TY, 0);

  // --- its lamps ---
  // the red beacons, under the belly and on the fin: life.ts blinks them
  const strobe = lamp([0.26, 0.14, 0.26], 0xff2a24);
  strobe.position.set(-0.6, -1.0, 0);
  const finBeacon = new THREE.Mesh(strobe.geometry, strobe.material);
  finBeacon.position.set(-7.0, 3.92, 0);
  strobe.add(finBeacon);
  // green to starboard, red to port, at the tailplane's ends; a white strobe on the boom; the searchlight's lens
  const green = lamp([0.2, 0.14, 0.14], 0x2cff6a), red = lamp([0.2, 0.14, 0.14], 0xff3528), white = lamp([0.2, 0.16, 0.2], 0xffffff), lens = lamp([0.5, 0.06, 0.26], 0xfff6dc);
  green.position.set(-5.45, 1.56, 1.3);
  red.position.set(-5.45, 1.56, -1.3);
  white.position.set(-4.2, 1.02, 0);
  lens.position.set(0.55, -1.45, 1.04);

  const group = new THREE.Group();
  group.name = 'anfield-life-helicopter';
  // a little over its true size beside the ground, as the team coach is, so that it reads from across the tile
  group.scale.setScalar(SIZE);
  group.add(body, ...sides, rotor, tail, strobe, green, red, white, lens);
  group.visible = false;
  k.group.add(group);

  // --- the searchlight: its beam down to the street, and the pool it makes there ---
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xfff3d2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const beam = new THREE.Mesh(beamGeometry(), beamMat);
  beam.name = 'anfield-life-searchlight';
  beam.visible = false;
  beam.renderOrder = 4;
  beam.frustumCulled = false;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), poolMat);
  pool.visible = false;
  pool.renderOrder = 3;
  k.group.add(beam, pool);

  const at = new THREE.Vector3(), to = new THREE.Vector3(), aim = new THREE.Vector3();
  const lampOf = (m: THREE.Mesh): THREE.MeshBasicMaterial => m.material as THREE.MeshBasicMaterial;
  const GREEN = new THREE.Color(0x2cff6a), RED = new THREE.Color(0xff3528), WARM = new THREE.Color(0xfff6dc);
  return {
    group, rotor, tail, strobe,
    tris: b.triangles + rb.triangles + tb.triangles + 4 + 40 + 12 * 6,
    lights(_dt, time, night, aloft) {
      const dark = Math.max(0, Math.min(1, (night - 0.35) / 0.3));
      // the navigation lights burn steadily, brighter after dark; the white strobe flashes twice, then waits
      lampOf(green).color.copy(GREEN).multiplyScalar(0.7 + 2.2 * night);
      lampOf(red).color.copy(RED).multiplyScalar(0.7 + 2.2 * night);
      const beat = time % 1.4;
      white.visible = beat < 0.07 || (beat > 0.2 && beat < 0.27);
      lampOf(white).color.setScalar(1 + 3 * night);
      lampOf(lens).color.copy(WARM).multiplyScalar(0.25 + 3 * dark);
      const lit = aloft && dark > 0;
      beam.visible = pool.visible = lit;
      if (!lit) return;
      // it sweeps from side to side across the streets a little ahead of where the helicopter is
      const yaw = group.rotation.y, fx = Math.cos(yaw), fz = -Math.sin(yaw);
      const swing = Math.sin(time * 0.62) * 16, reach = 9 + 5 * Math.sin(time * 0.23);
      at.set(group.position.x, group.position.y - 1.5 * SIZE, group.position.z);
      to.set(at.x + fx * reach - fz * swing, 0.14, at.z + fz * reach + fx * swing);
      // it is switched off as the helicopter comes and goes over the tile's edge: its light belongs on this tile
      if (to.x < k.board.x0 + 2 || to.x > k.board.x1 - 2 || to.z < k.board.z0 + 2 || to.z > k.board.z1 - 2) {
        beam.visible = pool.visible = false;
        return;
      }
      const len = at.distanceTo(to);
      beam.position.copy(at);
      // lookAt wants the place on the whole board, and the tile may stand anywhere on it
      beam.lookAt(k.group.localToWorld(aim.copy(to)));
      beam.scale.set(3.4, 3.4, len);
      beamMat.opacity = 0.2 * dark;
      pool.position.copy(to);
      pool.scale.setScalar(4.4);
      poolMat.opacity = 0.55 * dark;
    },
  };
}
