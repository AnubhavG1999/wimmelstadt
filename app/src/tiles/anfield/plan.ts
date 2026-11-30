// Anfield, as data. Nothing in this file draws anything.
//
// Liverpool Football Club's ground, with what stands right round it: the Kop's
// forecourt and Walton Breck Road, Paisley Square and the club store, 97 Avenue
// behind the Main Stand, the Sir Kenny Dalglish Stand's car park behind the
// Shankly Gates, Anfield Road and a strip of Stanley Park. The research is in
// docs/districts/research/anfield-*.md, and every place here comes from the
// positions in anfield-the-stadium.md, in metres from the centre spot.
//
// The ground is drawn at its own true proportions, plan and height alike, at
// 0.7 units to a metre (about 1:143). At the diecasts' scale of 1:64 it would be
// nearly twice the size of the tile, so it stands at about half their scale, and
// so do its people and the houses round it. A hero parked outside it looks a
// size up, as a toy does beside a model stadium. The collector chose this on
// 30 November 2026.
//
// The real ground is turned 40 degrees, so that its pitch runs north and south
// on the board: the Kop at the south end, the Main Stand on the west side, the
// Sir Kenny Dalglish Stand on the east and the Anfield Road Stand at the north
// end. That is a turn and not a mirror: walking out of the tunnel, the Kop is
// still on the right. It puts the two lowest stands on the side the view opens
// from, so that it looks over the Kop into the bowl, with the Main Stand behind.
//
// Units: 1 unit is 1 cm of toy. x points east, z points south, y points up.
// Traffic keeps left, as in Liverpool.
//
// This file imports nothing, so that a script can read it as it is.

export type P2 = [number, number];

/** The board, as every tile has it. */
export const BOARD = { x0: -104, x1: 104, z0: -113, z1: 113 };

// ---------------------------------------------------------------------------
// From the real ground to the board
// ---------------------------------------------------------------------------

/** Units to a metre, for the ground and everything round it. */
export const S = 0.7;

/** Where the centre spot is on the board. */
export const SPOT = { x: 7.3, z: 0 };

/**
 * A place given as the research gives it: `u` metres from the centre spot
 * towards the Anfield Road end, and `v` metres across towards the Main Stand.
 */
export const at = (u: number, v: number): P2 => [SPOT.x - v * S, SPOT.z - u * S];

/** A length or a height in life, in metres, as it stands on the tile. */
export const m = (metres: number): number => metres * S;

/** How tall a person stands at the ground's scale (1.75 m). The city's own people, on other tiles, are 2.3. */
export const PERSON = m(1.75);

// ---------------------------------------------------------------------------
// The pitch
// ---------------------------------------------------------------------------

/** The playing area, 101 by 68 metres, inside its lines. */
export const PITCH = { x0: SPOT.x - m(34), x1: SPOT.x + m(34), z0: SPOT.z - m(50.5), z1: SPOT.z + m(50.5) };

/** The grass runs about four metres past every line, to the boards. */
export const GRASS = { x0: SPOT.x - m(38), x1: SPOT.x + m(38), z0: SPOT.z - m(55), z1: SPOT.z + m(55) };

// ---------------------------------------------------------------------------
// The four stands
// ---------------------------------------------------------------------------

/** Which side of a stand faces the pitch. */
export type Side = 'n' | 's' | 'e' | 'w';

export interface Stand {
  id: string;
  name: string;
  /** Its outline on the board, from its back wall to its front at the pitch. */
  x0: number; z0: number; x1: number; z1: number;
  /** Which way its seats face. */
  faces: Side;
  /** The front edge of its roof, the top of what stands on the roof, and its back wall. */
  fascia: number;
  top: number;
  back: number;
}

/**
 * Heights as the stands are built (stand-*.ts), which their builders took from
 * "Heights side by side" in anfield-the-stadium.md and from the photographs.
 * The outlines are OpenStreetMap's, turned onto the board, and they overlap at
 * the corners, where the stands meet.
 */
export const STANDS: Stand[] = [
  // an arched truss on 28 m lattice towers, the tallest thing on the ground: its top chord reaches 49 m
  { id: 'main', name: 'Main Stand', x0: -67.6, z0: -49.7, x1: -19.3, z1: 49.7, faces: 'e', fascia: m(28), top: m(49), back: m(22) },
  // the lowest of the four, one tier, its truss a third of the way back over a nearly level roof
  { id: 'kop', name: 'The Kop', x0: -29.1, z0: 38.5, x1: 52.8, z1: 76.3, faces: 'n', fascia: m(20.4), top: m(27.2), back: m(23.4) },
  // a lattice girder lying along its roof, well back from the front edge
  { id: 'dalglish', name: 'Sir Kenny Dalglish Stand', x0: 33.2, z0: -39.2, x1: 58.4, z1: 36.4, faces: 'w', fascia: m(22), top: m(28.8), back: m(24.4) },
  // rebuilt with an upper tier in 2023-24; no steel shows above its roof, which folds down at the back and the ends
  { id: 'anfield-road', name: 'Anfield Road Stand', x0: -38.2, z0: -82.6, x1: 57.7, z1: -38.5, faces: 's', fascia: m(30.5), top: m(38.5), back: m(34) },
];

// ---------------------------------------------------------------------------
// The streets
// ---------------------------------------------------------------------------
//
// Anfield Road behind its stand has been closed to cars since 2021, and stays
// so here. The traffic drives a U of streets round the ground instead, one
// route there and back with a loop to turn in at each end, where the two
// stretches of Anfield Road that are still open would carry on off the board:
// down the west side on Alroy Road, brought in to run along the board's edge,
// east along Walton Breck Road past the Kop, and up the east side on Skerries
// Road. On matchdays Walton Breck Road is closed, as it is in life, and fills
// with fans.

export const STREETS = {
  /** The middle line of each. */
  west: -92,
  walton: 96,
  east: 88,
  /** Where the side streets end, in a loop to turn in. */
  north: -96,
  /** The radius of the two corners at the south. */
  corner: 9,
  /** Two lanes, 5 each, and a sidewalk of 3 on either side. */
  width: 10,
  sidewalk: 3,
  /** Half a lane: where a lane's middle runs. */
  off: 2.5,
  /** The radius of the loops at the north ends. */
  loop: 6,
  speed: 9,
};

// ---------------------------------------------------------------------------
// The ground round the stands
// ---------------------------------------------------------------------------

export interface Area { id: string; name: string; x0: number; z0: number; x1: number; z1: number }

/** Paving, grass and tarmac, each laid over the ground. */
export const AREAS: Area[] = [
  { id: 'stanley-park', name: 'Stanley Park', x0: -84, z0: -113, x1: 79, z1: -96 },
  { id: 'anfield-road', name: 'Anfield Road', x0: -84, z0: -96, x1: 79, z1: -84 },
  { id: 'avenue', name: '97 Avenue', x0: -84, z0: -84, x1: -67.6, z1: 76 },
  { id: 'paisley-square', name: 'Paisley Square', x0: -67.6, z0: 49.7, x1: -29.1, z1: 77.5 },
  { id: 'forecourt', name: 'The Kop forecourt', x0: -29.1, z0: 76.3, x1: 80, z1: 88 },
  { id: 'car-park', name: 'Dalglish Stand car park', x0: 58.4, z0: -84, x1: 80, z1: 76.3 },
  { id: 'yard', name: "Players' entrance", x0: -67.6, z0: -84, x1: -38.2, z1: -49.7 },
  { id: 'south-corner', name: 'South corner', x0: 52.8, z0: 36.4, x1: 58.4, z1: 76.3 },
];

// ---------------------------------------------------------------------------
// What is built round the stands
// ---------------------------------------------------------------------------

export interface Lot { id: string; name: string; x0: number; z0: number; x1: number; z1: number; h: number }

/** The buildings, each a box with a height that is a ceiling for whatever is built in it. */
export const LOTS: Lot[] = [
  // a single storey of brick and glass under a flat roof on columns; its canopy shelters the Paisley statue
  { id: 'store', name: 'Club store', x0: -67, z0: 78, x1: -31, z1: 87.5, h: m(6.5) },
  // two storeys of red brick, hard against the Kop's west end, with a screen in its gable
  { id: 'albert', name: 'The Albert', x0: -29, z0: 78, x1: -19.5, z1: 87.5, h: m(11) },
  // across Walton Breck Road from the middle of the Kop
  { id: 'park-pub', name: 'The Park', x0: 4, z0: 104.5, x1: 18, z1: 112, h: m(10) },
  // the terraces opposite the Kop, two storeys each, cut by the side streets that lead off Walton Breck Road
  { id: 'terrace-sw', name: 'Terrace', x0: -103, z0: 104.5, x1: -62, z1: 112, h: m(8.5) },
  { id: 'terrace-s1', name: 'Terrace', x0: -55, z0: 104.5, x1: -8, z1: 112, h: m(8.5) },
  { id: 'terrace-s2', name: 'Terrace', x0: 18, z0: 104.5, x1: 56, z1: 112, h: m(8.5) },
  { id: 'terrace-se', name: 'Terrace', x0: 63, z0: 104.5, x1: 103, z1: 112, h: m(8.5) },
  // Skerries Road's long terrace, facing the Dalglish Stand across its car park, with Homebaked at its south end
  { id: 'terrace-e1', name: 'Skerries Road', x0: 96.5, z0: -84, x1: 103.5, z1: -2, h: m(8.5) },
  { id: 'terrace-e2', name: 'Skerries Road', x0: 96.5, z0: 4, x1: 103.5, z1: 76, h: m(8.5) },
  { id: 'homebaked', name: 'Homebaked', x0: 96.5, z0: 78, x1: 103.5, z1: 87.5, h: m(9) },
];

// ---------------------------------------------------------------------------
// The things to find
// ---------------------------------------------------------------------------

export interface Thing { id: string; name: string; x: number; z: number; h: number }

/** The small landmarks, each at its place on the board. Memorials are drawn with care and never the setting for a story. */
export const THINGS: Thing[] = [
  { id: 'shankly-statue', name: 'Bill Shankly', x: -1, z: 80, h: m(4) },
  { id: 'paisley-gateway', name: 'Paisley Gateway', x: 14, z: 77.5, h: m(5) },
  { id: 'museum', name: 'Museum', x: -0.5, z: 76.8, h: m(4) },
  { id: 'paisley-statue', name: 'Bob Paisley', x: -60, z: 74.5, h: m(3.5) },
  { id: 'champions-wall', name: 'Champions Wall', x: -48, z: 77.6, h: m(4) },
  { id: 'houlding', name: 'John Houlding', x: -80, z: 52, h: m(3) },
  { id: 'men-who-built', name: 'The Men Who Built Anfield', x: -77, z: 30, h: m(1.2) },
  { id: 'hillsborough', name: 'Hillsborough Memorial', x: -68.4, z: -18, h: m(6) },
  { id: 'forever-20', name: 'Forever 20', x: -77, z: 6, h: m(2.5) },
  { id: 'forever-bound', name: 'Forever Bound', x: 40, z: -89, h: m(4) },
  { id: 'flagpole', name: 'Great Eastern flagpole', x: 55.6, z: 64, h: m(20) },
  { id: 'shankly-gates', name: 'Shankly Gates', x: 69, z: -84, h: m(6) },
  { id: 'players-entrance', name: "Players' entrance", x: -50, z: -60, h: m(4) },
  { id: 'scoreboard', name: 'Scoreboard', x: 31.6, z: 36.3, h: m(15) },
];

// ---------------------------------------------------------------------------
// Heroes
// ---------------------------------------------------------------------------

/** Where a hero stands on show: heading 0 faces east and a quarter turn south. */
export const HERO_SPOTS = [
  { id: 'paisley-square', x: -44, z: 64, heading: Math.PI / 2 },
  { id: 'car-park-north', x: 70, z: -44, heading: Math.PI / 2 },
  { id: 'car-park-south', x: 70, z: 24, heading: Math.PI / 2 },
  { id: 'shankly-gates', x: 70, z: -72, heading: Math.PI / 2 },
];

/**
 * The places a car may be parked in the Dalglish Stand's car park: two rows
 * either side of its aisle, clear of the hero spots, the west row clear of the
 * stand's stair towers, which reach x 59.8. Which are taken is chosen as the
 * tile is built, so whatever walks the car park keeps clear of every one.
 */
export const PARKING: { x: number; z: number; heading: number }[] = (() => {
  const out: { x: number; z: number; heading: number }[] = [];
  for (let z = -78; z <= 70; z += 7.5) {
    if (!HERO_SPOTS.every((h) => Math.abs(h.z - z) > 6 || Math.abs(h.x - 70) > 8)) continue;
    out.push({ x: 63.6, z, heading: 0 }, { x: 76.5, z, heading: Math.PI });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// What the view the tile opens with is to see
// ---------------------------------------------------------------------------

/** Each point is asked of `hiddenBy` on every load of the development server. */
export const SEEN = [
  { id: 'centre spot', x: SPOT.x, y: 0, z: SPOT.z },
  { id: 'the Anfield Road goal', x: SPOT.x, y: 0, z: PITCH.z0 },
  { id: 'the Kop goal', x: SPOT.x, y: 0, z: PITCH.z1 },
  { id: 'the tunnel', x: -19.3, y: 0, z: 0 },
  { id: 'the Shankly statue', x: -1, y: 1, z: 80 },
  { id: 'the Paisley Gateway', x: 14, y: 1, z: 77.5 },
  { id: "The Albert's screen", x: -19.35, y: 4.5, z: 82.75 },
  { id: 'Walton Breck Road', x: 0, y: 1, z: 96 },
  { id: 'Skerries Road', x: 88, y: 1, z: 0 },
  ...HERO_SPOTS.map((h) => ({ id: `the hero at ${h.id}`, x: h.x, y: 1, z: h.z })),
];
