// Where the traffic on Walton Breck Road is held: at its three zebra crossings,
// for whoever is crossing, and at both ends on a matchday, when the police
// close the road and the fans fill it, as they do in life. The engine stops the
// vehicles (see `Stop` in engine/tile.ts); this file says where, keeps whether
// each place is shut, and paints the crossings with their Belisha beacons.
//
// The director (show.ts) opens and closes the road; the street life (life.ts)
// holds the traffic at a crossing for the people waiting at it.

import * as THREE from 'three';
import type { Build, Stop } from '../../engine/tile';
import { STREETS, m } from './plan';

/**
 * Walton Breck Road: open to traffic; shut at both ends while the cars still on
 * it drive off it; closed and clear of cars, for the fans to fill; or about to
 * open again, when the fans must be off the carriageway.
 */
export type RoadState = 'open' | 'shut' | 'closed' | 'reopening';

export interface Crossing {
  id: string;
  /** The middle of the crossing along the road, and half its width. */
  x: number;
  half: number;
  /**
   * Whether the traffic is held for people to cross: set by life.ts. A car that
   * is too near to stop when it is set still goes through, so wait two seconds
   * after setting it before anyone steps out, and let it go again once they
   * are across. It holds nothing while the road is closed.
   */
  held: boolean;
}

/** One at the foot of each side street that comes in between the terraces opposite the Kop. */
export const CROSSINGS: Crossing[] = [
  { id: 'paisley', x: -58.5, half: 2.6, held: false },
  { id: 'shankly', x: -2, half: 3.2, held: false },
  { id: 'south-corner', x: 59.5, half: 2.6, held: false },
];

/** The road as it stands, which the director sets, and how long it has stood so. */
export const ROAD = { state: 'shut' as RoadState, since: 0 };

/** How long after the road is shut every car is off it; and how long the fans have to leave the carriageway before it opens. */
export const CLEARS = 25, LEAVE = 8;

const W = STREETS;
/** The middle of each lane of Walton Breck Road: the traffic keeps left, so the cars going east are on the side of the Kop. */
export const LANES = { east: W.walton - W.off, west: W.walton + W.off };
/** The carriageway, kerb to kerb, and the sidewalks either side of it. */
export const CARRIAGEWAY = { z0: W.walton - W.width / 2, z1: W.walton + W.width / 2, x0: W.west + W.corner, x1: W.east - W.corner };
export const SIDEWALKS = { north: [W.walton - W.width / 2 - W.sidewalk, W.walton - W.width / 2], south: [W.walton + W.width / 2, W.walton + W.width / 2 + W.sidewalk] };

/** The places where the engine stops the traffic on the route round the ground. */
export function stops(): Stop[] {
  const closed = (): boolean => ROAD.state !== 'open';
  // The police lines are on the two side streets, short of their corners into Walton
  // Breck Road, on the lane that goes into it: going south, on the east side of each.
  const line = W.walton - W.corner - 14;
  const list: Stop[] = [
    { x: W.west + W.off, z: line, shut: closed },
    { x: W.east + W.off, z: line, shut: closed },
  ];
  for (const c of CROSSINGS) {
    const held = (): boolean => c.held && ROAD.state === 'open';
    list.push({ x: c.x - c.half - 1.4, z: LANES.east, shut: held }, { x: c.x + c.half + 1.4, z: LANES.west, shut: held });
  }
  return list;
}

/** Paints the crossings, and stands a Belisha beacon at each end of each, flashing amber as they do. */
export function buildCordon(k: Build): void {
  const b = k.b;
  const WHITE = 0xeeeeea, BLACK = 0x1b1c1e;
  const y = 0.045;
  for (const c of CROSSINGS) {
    // the bars of the zebra, each running along the road, from kerb to kerb
    const bar = 0.62;
    for (let z = CARRIAGEWAY.z0 + 0.45; z + bar <= CARRIAGEWAY.z1 - 0.3; z += bar * 2) b.box(c.x - c.half, y - 0.01, z, c.x + c.half, y, z + bar, WHITE);
    // the give-way lines where the traffic waits, dashed across each lane
    for (const [x, z0, z1] of [[c.x - c.half - 1.2, CARRIAGEWAY.z0 + 0.3, W.walton - 0.2], [c.x + c.half + 1.2, W.walton + 0.2, CARRIAGEWAY.z1 - 0.3]] as const) {
      for (let z = z0; z + 0.5 <= z1; z += 0.9) b.box(x - 0.13, y - 0.01, z, x + 0.13, y, z + 0.5, WHITE);
    }
  }
  // The beacons: a pole in black and white bands with an amber globe on top, one at each end of each crossing.
  const at: [number, number][] = [];
  for (const c of CROSSINGS) at.push([c.x - c.half - 0.55, SIDEWALKS.north[1] - 0.55], [c.x + c.half + 0.55, SIDEWALKS.south[0] + 0.55]);
  const pole = m(3.6), r = 0.09, band = pole / 9;
  for (const [x, z] of at) {
    for (let i = 0; i < 9; i++) b.cyl(x, z, i * band, (i + 1) * band, r, r, 8, i % 2 ? WHITE : BLACK, { cap: i === 8 ? BLACK : false });
  }
  const globes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa21f, toneMapped: false }), at.length);
  const o = new THREE.Object3D();
  at.forEach(([x, z], i) => {
    o.position.set(x, pole + 0.27, z);
    o.updateMatrix();
    globes.setMatrixAt(i, o.matrix);
  });
  globes.name = 'anfield-belisha';
  k.group.add(globes);
  const lit = new THREE.Color(0xffa21f), dim = new THREE.Color(0x8a5a1c), now = new THREE.Color();
  k.each((_dt, time, night) => {
    // they flash about once a second, more brightly at night
    const on = time % 1.1 < 0.55;
    now.copy(on ? lit : dim);
    if (on) now.multiplyScalar(0.8 + night * 0.4);
    (globes.material as THREE.MeshBasicMaterial).color.copy(now);
  });
}
