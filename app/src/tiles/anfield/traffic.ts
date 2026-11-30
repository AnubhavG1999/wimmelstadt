// Anfield's own traffic: the black cabs that Liverpool's taxis are, among the
// ordinary cars on the U of streets round the ground. A cab is tall and upright
// with a rounded nose and a domed roof, in black, with the TAXI lamp on its roof
// lit at night. Like all traffic it is a diecast's size, 1:64, and so a size up
// on this tile, as the heroes are (see plan.ts).

import type * as THREE from 'three';
import type { TrafficKind } from '../../engine/tile';
import { PART, boxAt, lampsFor, shapeFrom, shapePart, sideProfile, wheelsFor } from '../../engine/vehicles';

type G = THREE.BufferGeometry;
const WHITE = 0xffffff, GLASS = 0x1c2733, CHROME = 0xc8ccd2, DARK = 0x1d1f23;
const paint = (g: G): G => shapePart(g, PART.paint, WHITE);
const trim = (g: G, color: number): G => shapePart(g, PART.trim, color);
const glass = (g: G): G => shapePart(g, PART.glass, GLASS);
const head = (g: G, color: number): G => shapePart(g, PART.head, color);

/** A Hackney carriage: tall, with an upright cabin, a rounded bonnet, a chrome grille and the TAXI lamp on its roof. */
export const BLACK_CAB: TrafficKind = {
  name: 'blackcab', len: 7.1, wid: 2.9, wb: 4.4, colors: [0x101114, 0x15161a, 0x0d0e10, 0x1a1b20],
  geo: shapeFrom([
    // the body, from its rounded nose up the bonnet to the tall, upright cabin and down its square back
    paint(sideProfile([[-3.55, 0.55], [3.4, 0.5], [3.55, 0.85], [3.5, 1.3], [2.4, 1.6], [1.55, 1.7], [-3.4, 1.75], [-3.55, 1.5]], 2.9)),
    paint(sideProfile([[1.4, 1.7], [1.05, 2.75], [0.6, 2.9], [-2.9, 2.9], [-3.35, 2.7], [-3.4, 1.75]], 2.7)),
    glass(sideProfile([[1.3, 1.78], [1.0, 2.62], [0.6, 2.74], [-0.4, 2.74], [-0.4, 1.8]], 2.74)),
    glass(sideProfile([[-0.55, 1.8], [-0.55, 2.74], [-2.85, 2.74], [-3.25, 2.55], [-3.25, 1.85]], 2.74)),
    // the grille and the TAXI lamp, which glows at night
    trim(boxAt(0.12, 0.55, 1.1, 3.55, 1.0, 0), CHROME),
    trim(boxAt(0.6, 0.14, 1.2, -0.2, 2.97, 0), DARK),
    head(boxAt(0.5, 0.28, 1.1, -0.2, 3.18, 0), 0xffd24a),
    ...wheelsFor(0.92, 2.9, [2.2, -2.2]),
    ...lampsFor(3.5, -3.52, 1.05, 1.15, 2.9),
  ]),
};

/** The kinds of traffic the tile brings of its own. */
export const KINDS: TrafficKind[] = [BLACK_CAB];
