// The matchday director. Anfield lives by its matches: the collector asked
// for them to come round often enough that someone watching casually sees a
// couple play out. So a whole matchday, from the crowd coming in to the
// ground emptying, takes about four minutes, and the next follows after a
// short quiet spell. The first walks out soon after the page opens.
//
// The visitors come in turn, every club of the season, each in the kit it
// wears at Anfield; now and then the Legends play instead. The director only
// says what happens when: the crowd (crowd.ts), the match (match.ts) and the
// streets do it.
//
// On the development server, `anfieldShow` in the console: `state()`, `jump(phase)`
// to go straight to a part of the day, and `next(clubId)` to choose the next visitors.

import type { Build } from '../../engine/tile';
import { createBanners } from './banners';
import { buildBoards } from './boards';
import { buildGroundstaff } from './groundstaff';
import { buildLightShow } from './lightshow';
import { buildPitchside } from './pitchside';
import { CLEARS, LEAVE, ROAD, type RoadState } from './cordon';
import { createCrowd, type Crowd, type Mood } from './crowd';
import type { DayInfo } from './day';
import { createLife } from './life';
import { CLUBS, LEGENDS, LIVERPOOL, SQUAD, type Club, type Kit, type Player } from './kits';
import { createMatch, type Match, type MatchEvent, type Team } from './match';
import { buildScoreboard } from './scoreboard';

/** The parts of a matchday, in order, and how long each lasts in seconds. The match's own parts are timed by the match. */
const DAY = [
  ['arrive', 28],
  ['match', 0],
  ['leave', 30],
  ['quiet', 45],
] as const;
type Part = (typeof DAY)[number][0];

/** How long each half lasts, and half-time. */
const HALF = 36, HALFTIME = 9;

/** Every how many matchdays the Legends play. */
const LEGENDS_EVERY = 6;

/** How far apart two colours are, from 0 to about 441: a kit that is near Liverpool's red would clash. */
function apart(a: string, b: string): number {
  const c = (s: string): number[] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [p, q] = [c(a), c(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/**
 * The kit the visitors wear: mostly the one they wear at Anfield, but now and
 * then, as the collector asked, another of theirs, so long as its shirt and
 * shorts would not be taken for Liverpool's red.
 */
function kitFor(club: Club, day: number): Kit {
  const usual = club[club.atAnfield] ?? club.away;
  if (day % 3 !== 0) return usual;
  const others = (['home', 'away', 'third'] as const).map((k) => club[k]).filter((k): k is Kit => !!k && k !== usual && apart(k.shirt, LIVERPOOL.home.shirt) > 150 && apart(k.shorts, LIVERPOOL.home.shorts) > 110);
  return others.length ? others[(day / 3) % others.length | 0] : usual;
}

/** Eleven players numbered 1 to 11, for a side whose squad is not known. */
function plainSide(): Player[] {
  const pos: Player['position'][] = ['GK', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'FW', 'FW', 'FW'];
  const skins = ['#e9c7a7', '#c89571', '#8d5a3b', '#5b3a29', '#f1d2b8'], hair = ['#2b1d14', '#6b4a2b', '#c9a36b', '#151515'];
  return pos.map((position, i) => ({ name: '', number: i + 1, position, look: { skin: skins[i % skins.length], hair: hair[(i * 3) % hair.length], height: 1.8 } }));
}

/** The eleven who start: a goalkeeper, four defenders, three midfielders and three forwards, from whoever is in the squad. */
function elevenOf(list: Player[]): Player[] {
  if (list.length < 11) return plainSide();
  const take = (p: Player['position'], n: number): Player[] => list.filter((x) => x.position === p).slice(0, n);
  const side = [...take('GK', 1), ...take('DF', 4), ...take('MF', 3), ...take('FW', 3)];
  return side.length === 11 ? side : plainSide();
}

/**
 * The scoreboard's clock at a minute of the match, as 58:20. A half is played
 * in well under a minute, so the seconds are shown in twenties: any finer and
 * they would be a blur, and the screen would be drawn again on every frame.
 */
function clockOf(minute: number): string {
  const mm = Math.min(90, Math.floor(minute)), ss = mm >= 90 ? 0 : Math.floor((minute - mm) * 3) * 20;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export interface Show {
  update(dt: number, time: number, night: number): void;
}

export function buildShow(k: Build): Show {
  const crowd: Crowd = createCrowd(k);
  const match: Match = createMatch(k);
  const board = buildScoreboard(k);
  const life = createLife(k), banners = createBanners(k), boards = buildBoards(k), staff = buildGroundstaff(k), lightShow = buildLightShow(k), pitchside = buildPitchside(k);

  // the visitors, in turn from a club chosen by chance
  let turn = Math.floor(Math.random() * Math.max(1, CLUBS.length)), days = 0;
  let next: Club | null = null;
  const visitors = (): Club | null => {
    if (next) {
      const c = next;
      next = null;
      return c;
    }
    if (CLUBS.length === 0) return null;
    return CLUBS[turn++ % CLUBS.length];
  };

  let part: Part = 'arrive', t = DAY[0][1] * 0.45, away: Club | null = null, legends = false;
  /** When the crowd goes back to its seats after a goal or a chance. */
  let calm = 0;
  /** What the crowd is doing, which the streets and the banners are told too. */
  let mood: Mood = 'seated';
  const feel = (m: Mood): void => {
    mood = m;
    crowd.mood(m);
  };
  /** Walton Breck Road: the police close it before the crowd comes and open it at kick-off, and again after the final whistle until the crowd has gone. */
  const road = (s: RoadState): void => {
    if (ROAD.state === s) return;
    ROAD.state = s;
    ROAD.since = 0;
  };

  /** Whether this match has kicked off: the road opens at the first kick-off, not at the restarts after goals. */
  let kickedOff = false;
  const prepare = (): void => {
    days++;
    kickedOff = false;
    legends = LEGENDS.length >= 11 && days % LEGENDS_EVERY === 0;
    away = visitors();
    const kit = away ? kitFor(away, days) : { shirt: '#f2f2f2', shorts: '#1c2a4a', socks: '#f2f2f2', number: '#1c2a4a' };
    const home: Team = { name: 'Liverpool', code: 'LIV', kit: LIVERPOOL.home, keeper: LIVERPOOL.keeper, players: elevenOf(legends ? LEGENDS : SQUAD) };
    const visiting: Team = { name: away?.name ?? 'Visitors', code: away?.code ?? 'VIS', kit, keeper: away?.keeper ?? { shirt: '#f1c40f', shorts: '#111111', socks: '#f1c40f', number: '#111111' }, players: plainSide() };
    match.setup(home, visiting, { legends, seed: days });
  };

  match.on((e: MatchEvent) => {
    if (e.kind === 'goal') {
      feel(e.side === 'home' ? 'goal' : 'away-goal');
      calm = 7;
    } else if (e.kind === 'chance') {
      feel('standing');
      calm = 2.5;
    } else if (e.kind === 'moment') {
      // the crowd rises for a great save, for Klopp's fist pumps, for a keeper's wobble on the line
      if (calm <= 0 || mood === 'standing') {
        feel('standing');
        calm = e.what === 'fist pumps' ? 5 : 2.5;
      }
    } else if (e.kind === 'shootout') {
      // each penalty of a shoot-out: a roar when Liverpool score, a groan when the visitors do
      feel(e.scored ? (e.side === 'home' ? 'goal' : 'away-goal') : 'standing');
      calm = 3;
    } else if (e.kind === 'kickoff') {
      feel('seated');
      if (!kickedOff && ROAD.state !== 'open') road('reopening');
      kickedOff = true;
    } else if (e.kind === 'fulltime') {
      feel('standing');
      calm = 0;
      if (ROAD.state === 'open' || ROAD.state === 'reopening') road('shut');
    }
  });

  const enter = (p: Part): void => {
    part = p;
    t = 0;
    if (p === 'arrive') {
      prepare();
      feel('seated');
      if (ROAD.state === 'open') road('shut');
    } else if (p === 'match') {
      crowd.fill(1, away ? away.colours : null);
      feel('scarves');
      match.start({ half: HALF, halftime: HALFTIME });
    } else if (p === 'leave') {
      feel('leaving');
    } else {
      road('open');
      feel('empty');
      crowd.fill(0, null);
      match.clear();
    }
  };

  // the first matchday is already under way when the page opens: the ground is half full
  prepare();
  crowd.fill(0.45, away ? (away as Club).colours : null);
  feel('seated');
  // the first day's road stays open until the last twenty minutes: the cars already on it when the page opens would hold it shut past kick-off
  road('open');

  if (import.meta.env.DEV) {
    (window as unknown as { anfieldShow: unknown }).anfieldShow = {
      state: () => ({ part, t: Math.round(t * 10) / 10, phase: match.phase, minute: Math.round(match.minute), score: match.score, away: away?.name ?? null, legends, road: ROAD.state, mood }),
      jump: (p: Part) => enter(p),
      next: (id: string) => {
        next = CLUBS.find((c) => c.id === id) ?? null;
        return next?.name ?? `no club called ${id}`;
      },
    };
  }

  return {
    update(dt, time, night) {
      t += dt;
      if (calm > 0) {
        calm -= dt;
        if (calm <= 0 && (match.phase === 'first' || match.phase === 'second')) feel('seated');
      }
      if (part === 'arrive') {
        crowd.fill(Math.min(1, 0.15 + t / DAY[0][1]), away ? away.colours : null);
        if (t >= DAY[0][1]) enter('match');
      } else if (part === 'match') {
        // the scarves come down once the teams are lined up and the match is under way
        if (match.phase === 'first' && t < 60 && mood === 'scarves') feel('seated');
        // the police close the road again with twenty minutes to go, so that it is clear of cars when the crowd comes out
        if (match.phase === 'second' && match.minute >= 70 && ROAD.state === 'open') road('shut');
        if (match.phase === 'leaving' || (match.phase === 'off' && t > 5)) enter('leave');
      } else if (part === 'leave') {
        crowd.fill(Math.max(0, 1 - t / DAY[2][1]), away ? away.colours : null);
        if (t >= DAY[2][1]) enter('quiet');
      } else if (t >= DAY[3][1]) {
        enter('arrive');
      } else if (t >= DAY[3][1] - 20 && ROAD.state === 'open') {
        // the police close the road a little before the crowd comes, so that it is clear of cars when they do
        road('shut');
      }
      ROAD.since += dt;
      if (ROAD.state === 'shut' && ROAD.since >= CLEARS) road('closed');
      else if (ROAD.state === 'reopening' && ROAD.since >= LEAVE) road('open');
      else if (part === 'leave' && t >= DAY[2][1] - LEAVE && ROAD.state !== 'open') road('reopening');
      match.update(dt, time);
      crowd.update(dt, time);

      // the streets and the Kop's banners hear where the day is
      const lengths: Record<string, number> = { arrive: DAY[0][1], match: 0, leave: DAY[2][1], quiet: DAY[3][1] };
      const info: DayInfo = { part, t, length: lengths[part], phase: match.phase, away: away ? away.colours : null, rival: away?.rival ?? null, legends, code: away?.code ?? 'VIS', name: away?.name ?? 'Visitors', mood, score: [match.score[0], match.score[1]], road: ROAD.state };
      life.day(info);
      banners.day(info);
      boards.day(info);
      boards.update(dt, time);
      staff.day(info);
      staff.update(dt, time, night);
      lightShow.day(info);
      lightShow.update(dt, time, night);
      pitchside.day(info);
      pitchside.update(dt, time);
      life.update(dt, time, night);
      banners.update(dt, time, night);

      // the scoreboard: the two names with the goals and the clock while the match is on, the fixture before it, and words on a quiet day
      const code = away?.code ?? 'VIS', [sh, sa] = match.score, ph = match.phase;
      const names = { home: legends ? 'LFC LEGENDS' : 'LIVERPOOL FC', away: (away?.short ?? 'Visitors').toUpperCase() };
      if (ph === 'first' || ph === 'second') board.show({ ...names, score: [sh, sa], clock: clockOf(match.minute) });
      else if (ph === 'halftime') board.show({ ...names, score: [sh, sa], clock: 'HT' });
      else if (ph === 'fulltime' || ph === 'leaving' || part === 'leave') board.show({ ...names, score: [sh, sa], clock: 'FT' });
      else if (ph === 'walkout' || ph === 'lineup' || part === 'arrive') {
        // on the two derbies the fixture takes turns with the day's own name
        const title = code === 'EVE' ? 'MERSEYSIDE DERBY' : code === 'MUN' ? 'NORTH WEST DERBY' : null;
        board.show(title && Math.floor(time / 4) % 2 ? { words: title } : names);
      }
      else board.show({ words: 'WELCOME TO ANFIELD' });
    },
  };
}
