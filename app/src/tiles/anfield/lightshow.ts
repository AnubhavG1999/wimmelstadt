// The light show of a night match. Anfield's floodlights are LEDs, and on a
// big night they put on a show as the teams walk out: beams of red and white
// sweeping the bowl from the roofs. Here every night match has one, from the
// walk-out to the kick-off, and the beams flare red for a moment when
// Liverpool score after dark. By day there is none.

import * as THREE from 'three';
import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';
import { SPOT, STANDS, m } from './plan';

export interface LightShow {
  day(d: DayInfo): void;
  update(dt: number, time: number, night: number): void;
}

/** A beam: a cone of light from a lamp on a roof, bright at the lamp and fading to nothing where it reaches the pitch. */
function beamGeometry(length: number, radius: number): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(radius, length, 18, 1, true);
  // its apex at the lamp, at the origin, and it shines along -y
  g.translate(0, -length / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const f = 1 + pos.getY(i) / length;
    col.set([f, f, f], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // it points along +z once turned, so that lookAt aims it
  g.rotateX(-Math.PI / 2);
  return g;
}

export function buildLightShow(k: Build): LightShow {
  const group = new THREE.Group();
  group.name = 'anfield-light-show';
  group.visible = false;
  k.group.add(group);
  const geo = beamGeometry(m(70), m(5));
  const beams: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number }[] = [];
  // four lamps along the front of each roof, a little under its edge
  for (const s of STANDS) {
    const along = s.faces === 'n' || s.faces === 's';
    const front = s.faces === 'n' ? s.z0 : s.faces === 's' ? s.z1 : s.faces === 'e' ? s.x1 : s.x0;
    const a0 = along ? s.x0 : s.z0, a1 = along ? s.x1 : s.z1;
    for (let i = 0; i < 4; i++) {
      const a = a0 + ((i + 0.5) / 4) * (a1 - a0);
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xff2030, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(along ? a : front, s.fascia - m(1.5), along ? front : a);
      mesh.renderOrder = 4;
      group.add(mesh);
      beams.push({ mesh, mat, phase: beams.length * 1.7, speed: 0.55 + (beams.length % 5) * 0.08 });
    }
  }

  const aim = new THREE.Vector3(), onBoard = new THREE.Vector3();
  let show = 0, burst = 0, scoring = false, wanted = false;
  return {
    day(d) {
      wanted = d.phase === 'walkout' || d.phase === 'lineup';
      // a goal after dark: the beams flare for a few seconds
      if (d.mood === 'goal' && !scoring) burst = 3.5;
      scoring = d.mood === 'goal';
    },
    update(dt, time, night) {
      const dark = night > 0.5;
      show = Math.max(0, Math.min(1, show + (wanted && dark ? dt : -dt * 1.5)));
      burst = Math.max(0, burst - dt);
      const level = Math.max(show, dark ? Math.min(1, burst) : 0);
      group.visible = level > 0;
      if (!group.visible) return;
      // the colours go round: red, red, white, in turn along the roofs
      const step = Math.floor(time / 1.6);
      for (let i = 0; i < beams.length; i++) {
        const b = beams[i];
        const t = time * b.speed + b.phase;
        aim.set(SPOT.x + Math.sin(t) * m(30), 0, SPOT.z + Math.cos(t * 0.8) * m(45));
        // lookAt wants the place on the whole board, and the tile may stand anywhere on it
        b.mesh.lookAt(group.localToWorld(onBoard.copy(aim)));
        const white = burst <= 0 && (i + step) % 3 === 0;
        b.mat.color.setHex(white ? 0xfff4e6 : 0xff1f2e);
        b.mat.opacity = level * (0.24 + 0.09 * Math.sin(time * 6 + i));
      }
    },
  };
}
