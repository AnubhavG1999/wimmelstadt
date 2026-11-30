// Anfield: Liverpool Football Club's ground, filling the tile, with what
// stands right round it. The plan, with every place and height, is plan.ts;
// the research behind it is docs/districts/research/anfield-*.md, and the
// collector's decisions are in NOTES.md.
//
// For now this is the blockout: the ground, the streets and their traffic, and
// a plain box for every stand and building with its name over it, so that the
// layout can be judged from the view the tile opens with before anything is
// built properly.

import { checkRoads, hiddenBy, type Solid, type Tall } from '../../engine/checks';
import { area, ground, LAWN, oval, rect } from '../../engine/ground';
import { Trace, thereAndBack, toSegs } from '../../engine/lines';
import { buildPath } from '../../engine/paths';
import { clearOfStreets, finishStreets, lampsAlong, street } from '../../engine/roads';
import type { SignDef } from '../../engine/signs';
import type { Build, HeroSpot, ParkedSpot, Route, TileDef, TileParts } from '../../engine/tile';
import { AREAS, GRASS, HERO_SPOTS, LOTS, SEEN, STANDS, STREETS, THINGS } from './plan';

/** The way the view the tile opens with looks back from: a board that faces it is read square on. */
const TO_VIEW: [number, number] = [0.669, 0.743];

/** The sign of a name board, by the id it labels. */
const boardOf = (id: string): string => `anfield-${id}`;

/** A name for the blockout: pale lettering on a dark board, in plain capitals. */
function nameSign(id: string, text: string): SignDef {
  const aspect = Math.max(2.4, text.length * 0.62);
  return { id: boardOf(id), lines: [text.toUpperCase()], color: '#1d1f24', ink: '#e9e2cf', aspect, kind: 'board', size: [Math.round(aspect * 40), 40] };
}

const SIGNS: SignDef[] = [
  ...STANDS.map((s) => nameSign(s.id, s.name)),
  ...AREAS.map((a) => nameSign(a.id, a.name)),
  ...LOTS.filter((l, i) => LOTS.findIndex((o) => o.name === l.name) === i).map((l) => nameSign(l.id, l.name)),
  ...THINGS.map((t) => nameSign(t.id, t.name)),
];

/** Colours of the blockout: plain, so that nothing is mistaken for what will be built. */
const STAND = 0xc9c3b9, ROOF = 0xe6e4df, TRUSS = 0xf2f2f0, BRICK = 0xa8705a, PUB = 0x8f3b2e, STORE = 0xcdbfa8;
const PAVING: Record<string, number> = {
  'stanley-park': LAWN,
  'anfield-road': 0xc4b4a2,
  avenue: 0xa8705c,
  'paisley-square': 0xc49d88,
  forecourt: 0xc8bfb2,
  'car-park': 0x5c5e63,
  yard: 0x9a9aa0,
  'south-corner': 0xb9b2a7,
};

function build(k: Build): TileParts {
  const b = k.b;
  ground(k);

  // --- the ground round the stands, and the grass ---
  for (const a of AREAS) area(k, rect(a.x0, a.z0, a.x1, a.z1), PAVING[a.id] ?? 0xc8bfb2);
  area(k, rect(GRASS.x0, GRASS.z0, GRASS.x1, GRASS.z1), 0x4f9a43, 0.03);

  // --- the streets: a U round the ground, with a loop to turn in at each north end ---
  const st = STREETS;
  const line = new Trace(st.west, st.north, 90)
    .goToZ(st.walton - st.corner)
    .turn(-90, st.corner)
    .goToX(st.east - st.corner)
    .turn(-90, st.corner)
    .goToZ(st.north).pieces;
  const path = buildPath(toSegs(line), false);
  street(k, path, { lanes: 2, sidewalk: st.sidewalk });
  for (const x of [st.west, st.east]) area(k, oval(x, st.north - 5.5, 10.5), 0x4f5157, 0.025);
  finishStreets(k);
  lampsAlong(k, path, st.width / 2 + 1.2, 22);

  // --- the stands: a box to the front edge of each roof, and what stands on the roof ---
  for (const s of STANDS) {
    b.box(s.x0, 0, s.z0, s.x1, s.fascia, s.z1, STAND);
    b.box(s.x0 + 0.2, s.fascia, s.z0 + 0.2, s.x1 - 0.2, s.fascia + 0.3, s.z1 - 0.2, ROOF);
    // the truss: along the front edge on the Kop and the Dalglish Stand, mid-roof on the Main Stand, at the back on the Anfield Road Stand
    const along = s.faces === 'n' || s.faces === 's', d = 2;
    const at = s.id === 'main' ? (s.x0 + s.x1) / 2 : s.id === 'anfield-road' ? s.z0 + 6 : s.faces === 'n' ? s.z0 + d : s.x0 + d;
    if (along) b.box(s.x0 + 2, s.fascia + 0.3, at - d / 2, s.x1 - 2, s.top, at + d / 2, TRUSS);
    else b.box(at - d / 2, s.fascia + 0.3, s.z0 + 2, at + d / 2, s.top, s.z1 - 2, TRUSS);
  }

  // --- the buildings round the ground ---
  for (const l of LOTS) b.box(l.x0, 0, l.z0, l.x1, l.h, l.z1, l.id === 'albert' || l.id === 'park-pub' ? PUB : l.id === 'store' ? STORE : BRICK);

  // --- the things to find, as posts of their own height ---
  for (const t of THINGS) b.box(t.x - 0.5, 0, t.z - 0.5, t.x + 0.5, t.h, t.z + 0.5, 0x3c4047);

  // --- name boards over everything, facing the view ---
  const label = (id: string, x: number, y: number, z: number, h = 2.2): number => k.sign(boardOf(id), x, y, z, TO_VIEW[0], TO_VIEW[1], h, 40);
  for (const s of STANDS) label(s.id, (s.x0 + s.x1) / 2, s.top + 2.5, (s.z0 + s.z1) / 2, 3);
  for (const a of AREAS) label(a.id, (a.x0 + a.x1) / 2, 2.5, (a.z0 + a.z1) / 2, 1.6);
  const named = new Set<string>();
  for (const l of LOTS) {
    if (named.has(l.name)) continue;
    named.add(l.name);
    label(l.id, (l.x0 + l.x1) / 2, l.h + 1.8, (l.z0 + l.z1) / 2, 1.6);
  }
  for (const t of THINGS) label(t.id, t.x, t.h + 1.2, t.z, 1.1);

  // --- the traffic: one route there and back, keeping left ---
  const routes: Route[] = [{ id: 'u', segs: toSegs(thereAndBack(line, st.off, st.loop, st.loop)), speed: st.speed, count: 18 }];

  // --- parked cars in the Dalglish Stand car park, in two rows either side of its aisle ---
  const parked: ParkedSpot[] = [];
  const clearOfHeroes = (z: number): boolean => HERO_SPOTS.every((h) => Math.abs(h.z - z) > 6 || Math.abs(h.x - 70) > 8);
  for (let z = -78; z <= 70; z += 7.5) {
    if (!clearOfHeroes(z)) continue;
    if (k.rand() < 0.75) parked.push({ x: 62.5, y: 0, z, heading: 0 });
    if (k.rand() < 0.6) parked.push({ x: 76.5, y: 0, z, heading: Math.PI });
  }
  const heroSpots: HeroSpot[] = HERO_SPOTS.map((h) => ({ id: h.id, x: h.x, y: 0, z: h.z, heading: h.heading }));

  // --- checks, on the development server: roads, lots in streets, and what the opening view sees ---
  if (import.meta.env.DEV) {
    const solids: Solid[] = [
      ...STANDS.map((s) => ({ id: s.name, x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1, y0: 0, y1: s.top })),
      ...LOTS.map((l) => ({ id: l.name, x0: l.x0, z0: l.z0, x1: l.x1, z1: l.z1, y0: 0, y1: l.h })),
    ];
    checkRoads('Anfield', routes, {}, solids);
    for (const s of solids) clearOfStreets(k, `Anfield: ${s.id}`, s.x0, s.z0, s.x1, s.z1);
    const talls: Tall[] = solids.map((s) => ({ id: s.id, x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1, top: s.y1 }));
    const hidden = SEEN.map((p) => ({ id: p.id, by: hiddenBy(p, talls) })).filter((h) => h.by.length > 0);
    console.info(`Anfield: what the opening view does not see, by the plan's boxes: ${hidden.map((h) => `${h.id} (behind ${h.by.join(', ')})`).join('; ') || 'nothing'}.`);
  }

  return { routes, parked, heroSpots };
}

const tile: TileDef = {
  id: 'anfield',
  name: 'Anfield',
  seed: 1892,
  signs: SIGNS,
  place: { lon: -2.9608, lat: 53.4309 },
  build,
};

export default tile;
