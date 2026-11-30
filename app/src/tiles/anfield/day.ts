// What the matchday director tells the life of the streets and the Kop's
// banners about the day, on every frame. Nothing in this file draws anything.

import type { RoadState } from './cordon';
import type { Mood } from './crowd';
import type { Phase } from './match';

/** The parts of a matchday, in order. */
export type Part = 'arrive' | 'match' | 'leave' | 'quiet';

export interface DayInfo {
  /** Which part of the day it is, how far into it, and how long that part lasts (0 for the match, which the match times). */
  part: Part;
  t: number;
  length: number;
  /** Where the match itself is: in the tunnel, walking out, playing, at half-time, over. */
  phase: Phase;
  /** The visitors' two colours, for their fans; null when nobody visits. */
  away: [string, string] | null;
  /** A big day: the derby, or another great rivalry. */
  rival: 'derby' | 'big' | null;
  /** The Legends play today. */
  legends: boolean;
  /** The visitors' three letters, as on a television's score graphic, and their name in full. */
  code: string;
  name: string;
  /** What the crowd in the stands is doing: sitting, on its feet, scarves up, a goal. */
  mood: Mood;
  /** The goals so far, Liverpool's first. */
  score: [number, number];
  /** Walton Breck Road: open, shut while the cars leave it, closed and clear for the fans, or about to open (see cordon.ts). */
  road: RoadState;
}
