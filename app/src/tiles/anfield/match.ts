// A match at Anfield: two teams of eleven in their kits, three officials and a
// ball. They walk out of the tunnel and line up, play two halves with passes,
// shots, saves and goals, celebrate, go in at half-time and come out again,
// and walk off at the end. The director (show.ts) says when; this file plays
// it.

import type { Build } from '../../engine/tile';
import type { Kit, Player } from './kits';

/** A team as it takes the field. */
export interface Team {
  name: string;
  code: string;
  kit: Kit;
  keeper: Kit;
  players: Player[];
}

/** What happens in a match, as the director hears it. */
export type MatchEvent =
  | { kind: 'kickoff'; half: 1 | 2 }
  | { kind: 'chance'; side: 'home' | 'away' }
  | { kind: 'goal'; side: 'home' | 'away'; scorer: string; minute: number }
  | { kind: 'halftime' }
  | { kind: 'fulltime'; score: [number, number] };

export type Phase = 'off' | 'walkout' | 'lineup' | 'first' | 'halftime' | 'second' | 'fulltime' | 'leaving';

export interface Match {
  /** Puts the two teams in the tunnel, ready to walk out: home in Liverpool's kit. */
  setup(home: Team, away: Team, o?: { legends?: boolean; seed?: number }): void;
  /** Walks them out of the tunnel, lines them up and then plays the match through, each half lasting `half` seconds. */
  start(o: { half: number; halftime: number }): void;
  /** Called on every frame. */
  update(dt: number, time: number): void;
  /** Takes everyone off the pitch at once, and hides them. */
  clear(): void;
  readonly phase: Phase;
  /** The match's own minute, 0 to 90. */
  readonly minute: number;
  readonly score: [number, number];
  /** Tells `fn` whatever happens. */
  on(fn: (e: MatchEvent) => void): void;
}

export function createMatch(_k: Build): Match {
  return { setup() {}, start() {}, update() {}, clear() {}, phase: 'off', minute: 0, score: [0, 0], on() {} };
}
