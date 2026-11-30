// The pitch between matches and before them, as the groundstaff keep it: the
// pop-up sprinklers water it while the crowd comes in and again at half-time,
// as they do at Anfield, and on a quiet day two ride-on mowers come out of the
// tunnel and mow it in its stripes. The director (show.ts) tells it the day.

import * as THREE from 'three';
import { GeoBuilder } from '../../engine/geo';
import type { Build } from '../../engine/tile';
import type { DayInfo } from './day';
import { grassEdges } from './pitch';
import { SPOT, m } from './plan';

export interface Groundstaff {
  day(d: DayInfo): void;
  update(dt: number, time: number): void;
}

/** How far a sprinkler throws, how high its jet rises, and how many drops are in the air from each. */
const JET = { r: m(19), h: m(3.2), drops: 170 };
/** When the sprinklers run: so long into the crowd's coming, and so long into half-time. */
const BEFORE = [1.5, 17] as const, HALFTIME = [0.5, 7.5] as const;

/** A ride-on mower in the club's green, with a groundsman in a dark jacket on it, facing +x. */
function mowerGeometry(): THREE.BufferGeometry {
  const b = new GeoBuilder();
  const GREEN = 0x2f6b3a, DARK = 0x1c1e21, GREY = 0x6d7277, SKIN = 0xd9b08c, JACKET = 0x23262b;
  const L = m(1.7), W = m(1.05), H = m(0.75);
  // the cutting deck under it, the body and the seat
  b.box(-L * 0.2, m(0.08), -W * 0.62, L * 0.55, m(0.26), W * 0.62, GREY, { faces: 'NESWTB' });
  b.box(-L / 2, m(0.25), -W / 2, L / 2, H, W / 2, GREEN, { faces: 'NESWTB' });
  b.box(-L * 0.42, H, -W * 0.3, -L * 0.1, H + m(0.12), W * 0.3, DARK, { faces: 'NESWT' });
  // the wheels
  for (const [x, r] of [[L * 0.36, m(0.22)], [-L * 0.36, m(0.32)]] as const) {
    for (const s of [-1, 1]) b.box(x - r, 0, s * W * 0.5 - (s > 0 ? 0 : m(0.18)), x + r, r * 2, s * W * 0.5 + (s > 0 ? m(0.18) : 0), DARK, { faces: 'NESWTB' });
  }
  // the groundsman: legs forward, body upright, head, hands on the wheel
  b.box(-L * 0.3, H + m(0.12), -m(0.2), L * 0.05, H + m(0.3), m(0.2), DARK, { faces: 'NESWT' });
  b.box(-L * 0.36, H + m(0.12), -m(0.22), -L * 0.14, H + m(0.75), m(0.22), JACKET, { faces: 'NESWTB' });
  b.box(-L * 0.32, H + m(0.75), -m(0.11), -L * 0.18, H + m(1.0), m(0.11), SKIN, { faces: 'NESWTB' });
  b.box(L * 0.05, H + m(0.3), -m(0.18), L * 0.15, H + m(0.42), m(0.18), DARK, { faces: 'NESWTB' });
  return b.build();
}

export function buildGroundstaff(k: Build): Groundstaff {
  const g = grassEdges();

  // --- the sprinklers: six heads in two lines down the pitch, each with one jet sweeping round ---
  const heads: [number, number][] = [];
  for (const dx of [-m(17), m(17)]) for (const dz of [-m(33), 0, m(33)]) heads.push([SPOT.x + dx, SPOT.z + dz]);
  const n = JET.drops * heads.length;
  const pos = new Float32Array(n * 3);
  // each drop: how far along its jet it set out, how far to the side it drifts, how much it falls short
  const seed = new Float32Array(n * 3).map(() => Math.random());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spray = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeef9ff, size: 0.5, transparent: true, opacity: 0.85, depthWrite: false }));
  spray.name = 'anfield-sprinklers';
  spray.frustumCulled = false;
  spray.visible = false;
  k.group.add(spray);
  const sweep = heads.map(() => Math.random() * Math.PI * 2);

  // --- the mowers: out of the tunnel, along their stripes, and back in before the crowd comes ---
  const mowerGeo = mowerGeometry(), mat = k.mat.prop();
  const tunnel = { x: g.x0, z: SPOT.z + m(2.5) };
  const stripe = (g.z1 - g.z0) / 22;
  const mowers = [0, 1].map((i) => {
    const mesh = new THREE.Mesh(mowerGeo, mat);
    mesh.name = 'anfield-mower';
    mesh.visible = false;
    k.group.add(mesh);
    // the first mows the stripes towards the Anfield Road end, the second those towards the Kop, from the halfway line out
    const way: [number, number][] = [[tunnel.x - 3, tunnel.z], [tunnel.x + 2.5, tunnel.z]];
    const x0 = g.x0 + 2.2, x1 = g.x1 - 2.2;
    for (let s = 0; s < 4; s++) {
      const z = i === 0 ? SPOT.z - stripe * (s + 0.5) - stripe * 2 : SPOT.z + stripe * (s + 0.5) + stripe * 2;
      if (s % 2 === 0) way.push([x0, z], [x1, z]);
      else way.push([x1, z], [x0, z]);
    }
    return { mesh, way, start: i * 2.5, at: 0, leg: 0, home: false };
  });
  const SPEED = 3.4;

  let part: DayInfo['part'] = 'quiet', t = 0, phase = 'off', halftime = 0;
  return {
    day(d) {
      if (d.phase === 'halftime' && phase !== 'halftime') halftime = 0;
      if (d.part === 'quiet' && part !== 'quiet') for (const w of mowers) Object.assign(w, { at: 0, leg: 0, home: false });
      part = d.part;
      t = d.t;
      phase = d.phase;
    },
    update(dt, time) {
      halftime += dt;
      // the sprinklers, with a second to rise and a second to drop
      const run = (from: number, to: number, now: number): number => Math.max(0, Math.min(1, now - from, to - now));
      const grow = part === 'arrive' ? run(BEFORE[0], BEFORE[1], t) : phase === 'halftime' ? run(HALFTIME[0], HALFTIME[1], halftime) : 0;
      spray.visible = grow > 0;
      if (grow > 0) {
        for (let j = 0; j < heads.length; j++) {
          const [hx, hz] = heads[j], a = sweep[j] + time * 0.7;
          for (let q = 0; q < JET.drops; q++) {
            const i = j * JET.drops + q;
            const f = (seed[i * 3] + time * 0.55) % 1;
            // the water further out left the head a moment ago, when the jet pointed a little further back
            const at = a - f * 0.35, ca = Math.cos(at), sa = Math.sin(at);
            const r = f * JET.r * grow * (0.86 + seed[i * 3 + 2] * 0.14);
            const side = (seed[i * 3 + 1] * 2 - 1) * (0.12 + 0.9 * f * f);
            pos[i * 3] = hx + ca * r - sa * side;
            pos[i * 3 + 1] = 0.08 + 4 * JET.h * grow * f * (1 - f) * (0.9 + seed[i * 3 + 2] * 0.1);
            pos[i * 3 + 2] = hz + sa * r + ca * side;
          }
        }
        geo.attributes.position.needsUpdate = true;
      }

      // the mowers, on a quiet day only
      for (const w of mowers) {
        if (part !== 'quiet' || t < w.start) {
          w.mesh.visible = false;
          continue;
        }
        // time to go back in: straight along the pitch to the tunnel
        if (!w.home && t > 45 - 16) {
          w.home = true;
          const p = w.mesh.position;
          w.way = [[p.x, p.z], [tunnel.x + 2.5, p.z], [tunnel.x + 2.5, tunnel.z], [tunnel.x - 3, tunnel.z]];
          w.leg = 0;
          w.at = 0;
        }
        let step = SPEED * dt;
        while (step > 0 && w.leg < w.way.length - 1) {
          const [ax, az] = w.way[w.leg], [bx, bz] = w.way[w.leg + 1];
          const len = Math.hypot(bx - ax, bz - az);
          if (w.at + step < len) {
            w.at += step;
            step = 0;
          } else {
            step -= len - w.at;
            w.at = 0;
            w.leg++;
          }
        }
        const done = w.leg >= w.way.length - 1;
        w.mesh.visible = !(done && w.home);
        if (done) continue;
        const [ax, az] = w.way[w.leg], [bx, bz] = w.way[w.leg + 1];
        const len = Math.hypot(bx - ax, bz - az) || 1, f = w.at / len;
        w.mesh.position.set(ax + (bx - ax) * f, 0.03, az + (bz - az) * f);
        w.mesh.rotation.y = Math.atan2(-(bz - az), bx - ax);
      }
    },
  };
}
