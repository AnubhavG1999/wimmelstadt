// The people round the pitch on a matchday, between the boards and the stands:
// stewards in orange facing the crowd all the way round, photographers kneeling
// along the goal lines either side of each goal, and the ball kids at the
// corners and halfway. They come out as the crowd comes in and go as it leaves.
// The players, the officials and the benches are the match's (match.ts).

import * as THREE from 'three';
import { GeoBuilder } from '../../engine/geo';
import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';
import { grassEdges } from './pitch';
import { PITCH, SPOT, m } from './plan';

export interface Pitchside {
  day(d: DayInfo): void;
  update(dt: number, time: number): void;
}

const SKINS = [0xe6b48c, 0xc48a60, 0x9a6440, 0xf0c6a2];
const DARK = 0x1d1f24, NAVY = 0x1f2a44, ORANGE = 0xff7a1a, GREY = 0x5f646b, WHITE = 0xe9e9e4, RED = 0xc8102e;

/** A figure standing 1.2 units tall, facing +x: legs, a body, arms at its sides and a head. */
function standing(body: number, legs: number, arms: number, skin: number, cap: number | null): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const w = m(0.42), d = m(0.24);
  b.box(-d / 2, 0, -w / 2, d / 2, m(0.8), -m(0.02), legs, { faces: 'NESWT' });
  b.box(-d / 2, 0, m(0.02), d / 2, m(0.8), w / 2, legs, { faces: 'NESWT' });
  b.box(-d / 2 - 0.01, m(0.78), -w / 2, d / 2 + 0.01, m(1.42), w / 2, body, { faces: 'NESWTB' });
  for (const s of [-1, 1]) b.box(-m(0.07), m(0.85), s > 0 ? w / 2 : -w / 2 - m(0.1), m(0.07), m(1.4), s > 0 ? w / 2 + m(0.1) : -w / 2, arms, { faces: 'NESWTB' });
  b.box(-m(0.1), m(1.42), -m(0.1), m(0.1), m(1.68), m(0.1), skin, { faces: 'NESWTB' });
  if (cap !== null) {
    b.box(-m(0.11), m(1.6), -m(0.11), m(0.11), m(1.72), m(0.11), cap, { faces: 'NESWT' });
    b.box(m(0.08), m(1.6), -m(0.09), m(0.2), m(1.63), m(0.09), cap, { faces: 'NESWTB' });
  }
  return b.build();
}

/** A photographer kneeling on one knee in the yellow bib they wear at the touchline, a camera with a long pale lens held up, facing +x. */
function kneeling(skin: number): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const w = m(0.42);
  b.box(-m(0.35), 0, -w / 2, m(0.15), m(0.45), w / 2, DARK, { faces: 'NESWT' });
  b.box(-m(0.2), m(0.42), -w / 2, m(0.08), m(1.0), w / 2, 0xe3d94a, { faces: 'NESWTB' });
  b.box(-m(0.15), m(1.0), -m(0.1), m(0.05), m(1.24), m(0.1), skin, { faces: 'NESWTB' });
  // the camera, and the lens reaching forward from it
  b.box(m(0.05), m(0.95), -m(0.09), m(0.2), m(1.12), m(0.09), DARK, { faces: 'NESWTB' });
  b.box(m(0.2), m(0.97), -m(0.07), m(0.68), m(1.1), m(0.07), WHITE, { faces: 'NESWTB' });
  return b.build();
}

/** A ball kid sitting on a low stool, facing +x. */
function sitting(skin: number): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const w = m(0.36);
  b.box(-m(0.15), 0, -m(0.15), m(0.15), m(0.4), m(0.15), GREY, { faces: 'NESWT' });
  b.box(-m(0.15), m(0.4), -w / 2, m(0.35), m(0.55), w / 2, RED, { faces: 'NESWTB' });
  b.box(m(0.25), 0, -w / 2, m(0.38), m(0.45), w / 2, RED, { faces: 'NESWT' });
  b.box(-m(0.15), m(0.55), -w / 2, m(0.07), m(1.05), w / 2, RED, { faces: 'NESWTB' });
  b.box(-m(0.1), m(1.05), -m(0.09), m(0.08), m(1.27), m(0.09), skin, { faces: 'NESWTB' });
  return b.build();
}

interface Place { x: number; z: number; yaw: number }
const facing = (dx: number, dz: number): number => Math.atan2(-dz, dx);

export function buildPitchside(k: Build): Pitchside {
  const g = grassEdges(), P = PITCH;
  const inset = m(1.6), lane = inset / 2 + 0.05;
  const tz = SPOT.z + m(2.5), gap = m(20);

  // stewards: in the lane between the boards and the front of each stand, facing it, every few metres
  const stewards: Place[] = [];
  const along = (x0: number, z0: number, x1: number, z1: number, out: [number, number], every: number): void => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / every);
    for (let i = 0; i <= n; i++) {
      const f = (i + 0.5) / (n + 1), x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
      // none in front of the tunnel and the dugouts
      if (Math.abs(x - (g.x0 + lane)) < 0.5 && Math.abs(z - tz) < gap / 2 + 1) continue;
      stewards.push({ x, z, yaw: facing(out[0], out[1]) });
    }
  };
  const every = m(9);
  along(g.x0 + 3, g.z0 + lane, g.x1 - 3, g.z0 + lane, [0, -1], every);
  along(g.x0 + 3, g.z1 - lane, g.x1 - 3, g.z1 - lane, [0, 1], every);
  along(g.x1 - lane, g.z0 + 3, g.x1 - lane, g.z1 - 3, [1, 0], every);
  along(g.x0 + lane, g.z0 + 3, g.x0 + lane, g.z1 - 3, [-1, 0], every);

  // photographers: along each goal line, between the goal and the corner, on the grass inside the boards, facing up the pitch
  const snappers: Place[] = [];
  for (const [zg, dir] of [[P.z0, 1], [P.z1, -1]] as const) {
    const z = zg - dir * m(1.6);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = SPOT.x + side * (m(6.5) + i * m(1.6));
        snappers.push({ x, z: z + (i % 2) * dir * -m(0.4), yaw: facing(-side * 0.25, dir) });
      }
    }
  }

  // ball kids: by each corner flag and at halfway on the Dalglish side
  const kids: Place[] = [];
  for (const [x, z] of [[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]]) {
    const sx = Math.sign(x - SPOT.x), sz = Math.sign(z - SPOT.z);
    kids.push({ x: x + sx * m(2.2), z: z + sz * m(2.2), yaw: facing(-sx, -sz) });
  }
  kids.push({ x: g.x1 - inset - m(0.6), z: SPOT.z - m(20), yaw: facing(-1, 0) }, { x: g.x1 - inset - m(0.6), z: SPOT.z + m(20), yaw: facing(-1, 0) });

  // each kind of figure is one instanced mesh, in a few skins
  const mat = k.mat.prop();
  const o = new THREE.Object3D();
  const crowdOf = (places: Place[], make: (skin: number) => THREE.BufferGeometry, name: string): THREE.InstancedMesh[] =>
    SKINS.map((skin, s) => {
      const mine = places.filter((_, i) => i % SKINS.length === s);
      const mesh = new THREE.InstancedMesh(make(skin), mat, Math.max(1, mine.length));
      mesh.count = mine.length;
      mine.forEach((p, i) => {
        o.position.set(p.x, 0.03, p.z);
        o.rotation.set(0, p.yaw, 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.name = `anfield-${name}`;
      mesh.visible = false;
      k.group.add(mesh);
      return mesh;
    });
  const stewardMeshes = crowdOf(stewards, (skin) => standing(ORANGE, DARK, DARK, skin, NAVY), 'stewards');
  const snapperMeshes = crowdOf(snappers, kneeling, 'photographers');
  const kidMeshes = crowdOf(kids, sitting, 'ball-kids');

  let part: DayInfo['part'] = 'quiet', phase: DayInfo['phase'] = 'off';
  return {
    day(d) {
      part = d.part;
      phase = d.phase;
    },
    update() {
      const matchday = part !== 'quiet';
      const playing = phase === 'walkout' || phase === 'lineup' || phase === 'first' || phase === 'halftime' || phase === 'second' || phase === 'fulltime';
      for (const s of stewardMeshes) s.visible = matchday;
      for (const s of snapperMeshes) s.visible = playing;
      for (const s of kidMeshes) s.visible = playing && phase !== 'halftime';
    },
  };
}
