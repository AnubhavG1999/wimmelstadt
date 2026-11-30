// The four stands of Anfield. Each is built in a file of its own, in a frame of
// its own, and turned here onto its side of the pitch; what they share is in
// standkit.ts, which this file hands on, so that whoever asks the stands for a
// colour, a frame or a row of seats finds it here.
//
// What the research says of each stand is in anfield-the-stadium.md, section 3,
// and the photographs it names are in references/anfield/stadium/.

import type { GeoBuilder } from '../../engine/geo';
import type { SignDef } from '../../engine/signs';
import type { Build } from '../../engine/tile';
import * as ar from './stand-anfield-road';
import * as dalglish from './stand-dalglish';
import * as kop from './stand-kop';
import * as main from './stand-main';
import { FRAMES, type Frame, type StandMark } from './standkit';

export * from './standkit';

/** Every sign the stands hang, for the tile's sheet of signs. */
export const STAND_SIGNS: SignDef[] = [...kop.SIGNS, ...main.SIGNS, ...dalglish.SIGNS, ...ar.SIGNS];

/** The club's marks on each stand's walls, by the stand whose frame they are given in. */
export const STAND_MARKS: Record<string, StandMark[]> = { kop: kop.MARKS, main: main.MARKS, dalglish: dalglish.MARKS, 'anfield-road': ar.MARKS };

/** Builds the four stands, each in its own frame turned onto its side of the pitch. */
export function buildStands(k: Build): void {
  const f = FRAMES;
  const each: [Frame, (k: Build, b: GeoBuilder, f: Frame) => void][] = [
    [f.kop, kop.kop],
    [f.main, main.mainStand],
    [f.dalglish, dalglish.dalglish],
    [f['anfield-road'], ar.anfieldRoad],
  ];
  for (const [fr, fn] of each) k.b.moved(fr.x, 0, fr.z, fr.yaw, () => fn(k, k.b, fr));
  ar.eastTower(k.b);
}
