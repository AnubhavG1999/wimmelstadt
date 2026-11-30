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
import { CROSSINGS, buildCordon, stops } from './cordon';
import { MARK_SIGNS, hangMarks } from './marks';
import { buildMemorials } from './memorials';
import meta from './meta';
import { MODEL_FILES } from './models';
import { buildPitch } from './pitch';
import { buildShow } from './show';
import { KINDS } from './traffic';
import { AREAS, HERO_SPOTS, LOTS, PARKING, SEEN, STANDS, STREETS, THINGS } from './plan';
import { CLAD, CLAD_WHITE, STAND_SIGNS, buildStands } from './stands';

/** The way the view the tile opens with looks back from: a board that faces it is read square on. */
const TO_VIEW: [number, number] = [0.669, 0.743];

/** The sign of a name board, by the id it labels. */
const boardOf = (id: string): string => `anfield-${id}`;

/** A name for the blockout: pale lettering on a dark board, in plain capitals. */
function nameSign(id: string, text: string): SignDef {
  const aspect = Math.max(2.4, text.length * 0.62);
  return { id: boardOf(id), lines: [text.toUpperCase()], color: '#1d1f24', ink: '#e9e2cf', aspect, kind: 'board', size: [Math.round(aspect * 40), 40] };
}

/** The lots and things that a file of models builds, and the scoreboard, which the pitch builds: the blockout leaves these out. */
const CLAIMED = new Set<string>(['scoreboard', 'hillsborough', 'forever-20', 'forever-bound', ...MODEL_FILES.flatMap((f) => [...f.lots, ...f.things])]);

const SIGNS: SignDef[] = [
  ...LOTS.filter((l, i) => !CLAIMED.has(l.id) && LOTS.findIndex((o) => o.name === l.name) === i).map((l) => nameSign(l.id, l.name)),
  ...THINGS.filter((t) => !CLAIMED.has(t.id)).map((t) => nameSign(t.id, t.name)),
  ...MODEL_FILES.flatMap((f) => f.signs),
  ...STAND_SIGNS,
  ...MARK_SIGNS,
];

/** Colours of what is still blockout: plain, so that nothing is mistaken for what will be built. */
const BRICK = 0xa8705a, PUB = 0x8f3b2e, STORE = 0xcdbfa8;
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

/**
 * Which walls are brick and which are sheeted cladding, by their colour (see
 * `dress` in engine/geo.ts): the two claddings of the stands, and every
 * red-brown that the stands, the houses, the pubs and the walls are built of.
 * The reds of paint, seats and lights are too pure to be taken for brick.
 */
function dress(hex: number): number {
  if (hex === CLAD || hex === CLAD_WHITE) return 2;
  const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255;
  return r >= 0x78 && r <= 0xb0 && g >= 0x38 && g <= 0x60 && b >= 0x28 && b <= 0x48 && r > g * 1.6 ? 1 : 0;
}

function build(k: Build): TileParts {
  k.b.dress = dress;
  const b = k.b;
  ground(k);

  // --- the ground round the stands ---
  for (const a of AREAS) area(k, rect(a.x0, a.z0, a.x1, a.z1), PAVING[a.id] ?? 0xc8bfb2);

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
  // none where people step off a crossing
  lampsAlong(k, path, st.width / 2 + 1.2, 22, (x, z) => CROSSINGS.some((c) => Math.abs(x - c.x) < c.half + 2.5 && Math.abs(z - st.walton) < st.width));

  // --- the stands, and the pitch with everything round it ---
  buildStands(k);
  buildPitch(k);
  hangMarks(k);
  buildMemorials(k);

  // --- the matchdays: the crowd, the match and the streets, every four minutes or so ---
  buildCordon(k);
  const show = buildShow(k);
  k.each((dt, time, night) => show.update(dt, time, night));

  // --- what stands round the ground: each file of models builds its own lots and things ---
  for (const f of MODEL_FILES) {
    try {
      f.build(k);
    } catch (e) {
      console.error(`Anfield: the models in ${f.name}.ts failed, and the rest of the tile is built without them.`, e);
    }
  }

  // --- whatever no file builds yet is still blockout: a box of its height with its name over it ---
  for (const l of LOTS) if (!CLAIMED.has(l.id)) b.box(l.x0, 0, l.z0, l.x1, l.h, l.z1, l.id === 'albert' || l.id === 'park-pub' ? PUB : l.id === 'store' ? STORE : BRICK);
  for (const t of THINGS) if (!CLAIMED.has(t.id)) b.box(t.x - 0.5, 0, t.z - 0.5, t.x + 0.5, t.h, t.z + 0.5, 0x3c4047);
  const label = (id: string, x: number, y: number, z: number, h = 2.2): number => k.sign(boardOf(id), x, y, z, TO_VIEW[0], TO_VIEW[1], h, 40);
  const named = new Set<string>();
  for (const l of LOTS) {
    if (CLAIMED.has(l.id) || named.has(l.name)) continue;
    named.add(l.name);
    label(l.id, (l.x0 + l.x1) / 2, l.h + 1.8, (l.z0 + l.z1) / 2, 1.6);
  }
  for (const t of THINGS) if (!CLAIMED.has(t.id)) label(t.id, t.x, t.h + 1.2, t.z, 1.1);

  // --- the traffic: one route there and back, keeping left ---
  // ordinary cars, and among them Liverpool's black cabs
  const routes: Route[] = [{ id: 'u', segs: toSegs(thereAndBack(line, st.off, st.loop, st.loop)), speed: st.speed, count: 20, stops: stops(), types: ['sedan', 'hatch', 'van', 'sedan', 'hatch', 'blackcab', 'blackcab', 'bus'] }];

  // --- parked cars in the Dalglish Stand car park, in two rows either side of its aisle ---
  const parked: ParkedSpot[] = [];
  for (const p of PARKING) if (k.rand() < (p.heading === 0 ? 0.75 : 0.6)) parked.push({ x: p.x, y: 0, z: p.z, heading: p.heading });
  // the bays painted on the car park's tarmac, a white line between each place and the next, in both rows
  for (const [xa, xb] of [[60.0, 67.3], [72.8, 79.9]]) {
    for (let z = PARKING[0].z - 3.75; z <= 74; z += 7.5) k.b.box(xa, 0.03, z - 0.08, xb, 0.05, z + 0.08, 0xe6e6df, { faces: 'T' });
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

  return { routes, parked, heroSpots, kinds: KINDS };
}

const tile: TileDef = {
  ...meta,
  // the year the club was founded
  seed: 1892,
  signs: SIGNS,
  build,
};

export default tile;
