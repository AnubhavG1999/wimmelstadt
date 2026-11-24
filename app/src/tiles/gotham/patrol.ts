// The Batmobile on patrol.
//
// Between its stories the Batmobile drives Gotham's long route by itself, among
// the traffic, with nobody in it. It is the tile's `Guest` (tile.ts in the
// engine): the engine drives it as it drives everything else, so that it
// queues, slows for bends and is never driven into. This file says what it
// shows on the way, calls it home when a story wants it, and, when the last of
// its stories gives it back, brings it along the service lane and in among the
// traffic again.
//
// What it shows, now and then, where there is room and where the opening view
// sees it: its wing folded up into the two fins and down again; a run, for
// which it drops back and folds up, closes the gap on its jets and brakes with
// its parachutes out; its grapnel on the Trigate's island while it swings round
// the ring; a short smoke screen; and its air brakes while it stands in a
// queue. It folds its wing besides wherever the lane is narrow: between the
// railway's columns on River Street, and past the column at Harbour Road's
// corner.

import * as THREE from 'three';
import type { Guest, GuestRoad } from '../../engine/tile';
import type { TrickDrive } from '../../engine/tricks';
import type { Machine } from './machines';
import { CIRCUIT, EL, HARBOUR_RD, LANE, TRIGATE, Y } from './plan';
import type { Solid } from './solid';
import { clamp, lerp } from './stage';

/** The middle of the river road's westbound lane, which passes the Manor. */
export const MANOR_LANE = CIRCUIT.riverRoad - LANE / 2;
/** Where on that lane it turns off for the waterfall: it waits with its middle here until its story takes it. */
export const TURN_X = 52;
/** Where its middle is when it stands on the service lane, heading west, before it goes on patrol again. */
export const STOP_X = 52.5;
/** How far apart the two places are that hold it to the road: its axles. */
export const AXLES = 4.5;

export interface Patrol {
  /** What the engine drives. */
  readonly guest: Guest;
  /** How far it still has to go along its road to where it turns off for the Manor. Infinite while it is off the road. */
  toTurn(): number;
  /** Calls it home, or lets it go: once called it shows nothing more on its way, and waits at the turning for its story. */
  call(on: boolean): void;
  /** Whether it is at the turning, and the road before it is clear. */
  there(): boolean;
  /** A story takes it, off the road or from the story before. If it was at the turning: where its middle was along the lane, and how fast it went. */
  take(story: string): { x: number; speed: number } | null;
  /** Whether it is this story's. */
  has(story: string): boolean;
  /** While a story turns it off the road: it keeps its place in the traffic with its middle at x, so that nobody drives into its tail. */
  hold(x: number, speed: number): void;
  /** It is clear of the road. */
  off(): void;
  /** A story gives it back: standing at STOP_X with its lid up, or, if it was last seen going into a tunnel, out of sight in the old one. */
  giveBack(story: string, hidden?: boolean): void;
  /** Every frame. */
  step(dt: number): void;
}

/** Where on the long route it begins: the Sprang's west quay, in the middle of the view, from where it comes by the Manor in a minute and a half. */
const BEGINS: [number, number] = [-9, 15];
/** The wing folded up and no more: past this the party trick goes on to its lamps and its pilot flames. */
const FOLDED = 0.46;
/** The tricks it uses, and how much of each comes or goes in a second. */
const RATE = { party: 0.8, jet: 5, brake: 4, chutes: 1.2, smoke: 4, hookL: 3.5, canopy: 1.8 };
type Trick = keyof typeof RATE;
const TRICKS = Object.keys(RATE) as Trick[];
/** Where along its length the road under it is looked at. */
const UNDER = [-2.9, -2, -1, 0, 1, 2, 2.9];
/** How far its grapnel goes out to the Trigate's island: from its left side, to the kerb's edge, 4.35 from the ring's middle. */
const HOOK = 0.33;

type MoveKind = 'run' | 'fold' | 'swing' | 'smoke' | 'fidget';
interface Move { kind: MoveKind; t: number; step: number; chutes: boolean; from: number }

export function buildPatrol(car: Machine, tunnel: { x: number; z: number }, solid: Solid): Patrol {
  let road: GuestRoad | null = null;
  let mode: 'road' | 'lent' | 'out' = 'lent', owner: string | null = null;
  let called = false;

  // ---------------------------------------------------------------- what it shows
  const shown: Record<Trick, number> = { party: 0, jet: 0, brake: 0, chutes: 0, smoke: 0, hookL: 0, canopy: 0 };
  const want: Record<Trick, number> = { ...shown };
  const want0 = (): void => { for (const t of TRICKS) want[t] = 0; };
  /** Its lamps. They are low on a ring, where the bat they throw ahead of it would lie out over the parapet. */
  let lamps = 1, lampsWant = 1;
  const settle = (dt: number): void => {
    for (const t of TRICKS) {
      shown[t] += clamp(want[t] - shown[t], -RATE[t] * dt, RATE[t] * dt);
      car.trick(t, shown[t]);
    }
    lamps += clamp(lampsWant - lamps, -2.5 * dt, 2.5 * dt);
    car.lights(lamps);
  };

  // ---------------------------------------------------------------- places on its road
  let length = 1, turnS = 0, laneS = 0;
  /** How far along the route a place on the river road's westbound lane is. The lane is straight there. */
  const onLane = (x: number): number => laneS + (60 - x);
  /** From one place along the route on to another, going round. */
  const ahead = (from: number, to: number): number => (((to - from) % length) + length) % length;
  /** The stretches where the lane is narrow, and the two where it goes round the Trigate's ring. */
  const narrow: [number, number][] = [], rings: [number, number][] = [];
  const within = (s: number, list: [number, number][], early = 0): [number, number] | null => list.find(([a, b]) => ahead(a - early, s) <= ahead(a - early, b)) ?? null;
  /** For every two units of the route, whether the opening view sees it past what is built. */
  const open: boolean[] = [];
  /** Whether it is seen on most of so much of the road ahead of a place. */
  const seen = (s: number, far: number): boolean => {
    let n = 0;
    for (let i = 0; i < far; i += 2) if (open[Math.floor((s + i) / 2) % open.length]) n += 2;
    return n > far * 0.75;
  };

  // ---------------------------------------------------------------- what it does on the road
  let move: Move | null = null, rest = 5, still = 0, clearAhead = 99, dtWas = 1 / 60;
  let passed: [number, number] | null = null;
  /** How long since its last run; and what it means to do next where there is no road for one, and after that. */
  let sinceRun = 99, turn = 0;
  const turns: MoveKind[] = ['fold', 'fold', 'smoke'];
  const begin = (kind: MoveKind): void => { move = { kind, t: 0, step: 0, chutes: false, from: 0 }; };
  const over = (least: number, most: number): void => { move = null; rest = lerp(least, most, Math.random()); };

  /** What it does next, if anything. */
  const choose = (d: TrickDrive, s: number): void => {
    if (d.speed < 0.4) {
      still += d.dt;
      if (still > 2.4) { still = -9; begin('fidget'); }
      return;
    }
    still = Math.min(0, still);
    // the Trigate's ring is coming, or it is on it: it goes round on its grapnel, once at each passing
    const ring = within(s, rings, 5);
    if (!ring) passed = null;
    else if (ring !== passed) {
      passed = ring;
      if (d.gap > 3) begin('swing');
      return;
    }
    // a run wherever there is the road for one, if it has not just made one
    if (sinceRun > 20 && rest < 5 && d.straight > 46 && d.gap > 5 && seen(s + 12, 32)) {
      sinceRun = 0;
      begin('run');
      return;
    }
    if (rest > 0) return;
    // a smoke screen wants more room than its wing does; if that does not come it makes do with folding its wing
    const smoke = turns[turn % turns.length] === 'smoke' && rest > -6;
    if (smoke ? d.straight > 20 && d.behind > 14 && d.speed > 7 && seen(s, 24) : d.straight > 14 && seen(s, 26)) {
      begin(smoke ? 'smoke' : 'fold');
      turn++;
    }
  };

  /** How fast it goes in the middle of a move, and what it shows. */
  const go = (m: Move, d: TrickDrive, s: number): { speed: number; accel: number } => {
    m.t += d.dt;
    const on = (step: number): void => { m.step = step; m.t = 0; m.from = d.speed; };
    const cruise = { speed: d.cruise, accel: 9 };
    if (m.kind === 'run') {
      if (m.step === 0) {
        // it drops back and folds up, and its pilot flames light
        want.party = 1;
        if ((m.t > 1.7 && d.gap > 34) || m.t > 4.2 || d.straight < 36) {
          if (m.t > 1.2 && d.gap > 18 && d.straight > 27) on(1);
          else over(5, 9);
        }
        return { speed: d.cruise * (d.gap > 34 ? 0.95 : 0.5), accel: 9 };
      }
      if (m.step === 1) {
        // and goes, until it has to brake for whoever is ahead or for the bend
        want.party = 1;
        want.jet = 1;
        const brakes = 3 + Math.max(0, d.speed * d.speed - d.cruise * d.cruise) / 34;
        if (d.gap < brakes || d.straight < 6 + brakes || m.t > 2.6) {
          on(2);
          m.chutes = d.behind > 10 && d.speed > 13;
        }
        return { speed: 26, accel: 22 };
      }
      // down again: the wing unfolds, and its parachutes are out if nobody is close behind
      want.chutes = m.chutes && m.t < 1.4 && d.behind > 5 ? 1 : 0;
      if (m.t > 2.2) over(7, 13);
      return { speed: Math.max(d.cruise * 0.9, m.from - 15 * m.t), accel: 9 };
    }
    if (m.kind === 'swing') {
      const ring = within(s, rings);
      if (m.step === 0) {
        want.party = FOLDED;
        if (ring) { want.hookL = HOOK; m.from = 1; }
        // off the ring again, or it never came to it
        if ((!ring && m.from === 1) || m.t > 9) on(1);
        return { speed: Math.max(d.cruise, 14), accel: 14 };
      }
      // and out of it with a burst
      want.jet = m.t < 0.7 && d.gap > 8 ? 0.8 : 0;
      if (m.t > 0.9) over(6, 11);
      return { speed: d.cruise * (m.t < 0.7 ? 1.3 : 1), accel: 14 };
    }
    if (m.kind === 'fold') {
      want.party = 1;
      if (m.t > 3.6) over(6, 12);
      return cruise;
    }
    if (m.kind === 'smoke') {
      want.smoke = m.t < 1.2 ? 0.75 : 0;
      if (m.t > 1.5) over(7, 13);
      return cruise;
    }
    // standing in a queue: its air brakes up and down, twice
    want.brake = m.t % 1.1 < 0.5 ? 1 : 0;
    if (m.t > 2.2) over(4, 8);
    return cruise;
  };

  /** How far it is past the turning: negative before it, small after it. */
  const pastTurn = (): number => {
    if (!road?.on) return -Infinity;
    const to = ahead(road.s, turnS);
    return to > length - 40 ? length - to : -to;
  };

  const here = { x: 0, z: 0 };
  // Its belly is 0.11 off the road and its nose comes 0.7 past its front axle, so that where a ramp begins or ends the
  // road would come up through its floor or meet its splitter. It stands as much higher there as that takes: 0.2 at the
  // most, and nothing on the level. For every unit of its route:
  const lift: number[] = [];
  const liftAt = (s: number): number => { const n = lift.length, i = Math.floor(s), f = s - i; return n ? lerp(lift[((i % n) + n) % n], lift[(((i + 1) % n) + n) % n], f) : 0; };
  const layLift = (r: GuestRoad): void => {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), n = Math.floor(r.length);
    const bulge = Array.from({ length: n }, (_, s) => {
      r.at(s + AXLES / 2, a);
      r.at(s - AXLES / 2, b);
      const slope = (a.y - b.y) / (Math.hypot(a.x - b.x, a.z - b.z) || 1), mid = (a.y + b.y) / 2;
      return Math.max(0, ...UNDER.map((k) => r.at(s + k, q).y - mid - slope * k));
    });
    const round = (list: number[], far: number, of: (v: number[]) => number): number[] => list.map((_, i) => of(Array.from({ length: 2 * far + 1 }, (_v, j) => list[(i + j - far + n) % n])));
    // (the road is drawn in flat lengths, which stand a little over the lane where it bends down)
    const wide = round(bulge, 5, (v) => Math.max(...v)).map((v) => (v > 0.015 ? v * 1.35 + 0.03 : 0));
    lift.push(...round(wide, 3, (v) => v.reduce((x, y) => x + y, 0) / v.length));
  };
  const guest: Guest = {
    route: 'long', len: car.length, wid: car.width, wb: AXLES,
    drive(d) {
      const s = road?.s ?? 0;
      dtWas = d.dt;
      clearAhead = d.gap;
      want0();
      let speed = d.cruise, accel = 9;
      if (called) {
        // straight home, and slower as the turning comes; if nobody takes it there it stands and waits, a little past it
        const past = pastTurn();
        if (past > -90) speed = Math.min(speed, Math.sqrt(36 + 8 * Math.max(0, -past)));
        if (past > -0.3) speed = Math.min(6, Math.sqrt(16 * Math.max(0, 3 - past)));
        move = null;
      } else {
        rest -= d.dt;
        sinceRun += d.dt;
        if (!move) choose(d, s);
        if (move) ({ speed, accel } = go(move, d, s));
      }
      if (within(s, narrow, 6)) want.party = Math.max(want.party, FOLDED);
      lampsWant = within(s, rings, 6) ? 0.12 : 1;
      return { speed, accel };
    },
    place(pos, fwd, _up, speed) {
      here.x = pos.x;
      here.z = pos.z;
      if (mode !== 'road' || !road) return;
      car.at(pos.x, pos.y + liftAt(road.s), pos.z, Math.atan2(fwd.z, fwd.x), Math.asin(clamp(fwd.y, -1, 1)));
      car.run(speed, dtWas);
    },
    start(r) {
      road = r;
      length = r.length;
      const p = new THREE.Vector3();
      layLift(r);
      const s60 = r.near(60, MANOR_LANE);
      laneS = s60 + r.at(s60, p).x - 60;
      turnS = onLane(TURN_X);
      // narrow: River Street, whose railway stands between its two lanes, and the corner of Harbour Road into the viaduct
      const riverStreet = r.near(40, CIRCUIT.riverStreet + LANE / 2), corner = r.near(EL.kane - 4, HARBOUR_RD.z + LANE / 2);
      narrow.push([riverStreet - 34, riverStreet + 38], [corner - 4, corner + 9]);
      // the Trigate's ring, wherever the route runs on it
      let from = -1;
      for (let s = 0; s < length; s += 0.5) {
        r.at(s, p);
        const on = Math.abs(Math.hypot(p.x - TRIGATE.c[0], p.z - TRIGATE.c[1]) - TRIGATE.r) < 0.12;
        if (on && from < 0) from = s;
        if (!on && from >= 0) { if (s - from > 5) rings.push([from, s]); from = -1; }
      }
      // What the opening view sees of its road: not what is behind a building, or under one. It looks from the
      // south-south-east, 42 degrees round, and down at 38.
      const AZ = (42 * Math.PI) / 180, UP = Math.tan((38 * Math.PI) / 180);
      for (let s = 0; s < length; s += 2) {
        r.at(s, p);
        let clear = true;
        for (let k = 2; clear && k < 100; k += 2) clear = !(solid.top(p.x + Math.sin(AZ) * k, p.z + Math.cos(AZ) * k) > p.y + 1.5 + UP * k);
        open.push(clear);
      }
      // it begins where there is room for it
      let s = r.near(BEGINS[0], BEGINS[1]);
      for (let i = 0; i < 80; i++) {
        const room = r.room(s);
        if (room.ahead > 8 && room.behind > 8) break;
        s += 2;
      }
      r.join(s, 8);
      mode = 'road';
      car.shown(true);
      car.lights(1);
    },
  };

  // ---------------------------------------------------------------- off the service lane, and back into the traffic
  // Straight west along the lane from inside the old tunnel, then over to the river road's lane in one long S, and on along it.
  const OUT_X = tunnel.x + 3.45, S_FROM = 50, S_LONG = 13;
  const outAt = (d: number): [number, number] => {
    const x = OUT_X + 6 - d, u = clamp((S_FROM - x) / S_LONG);
    return [x, lerp(tunnel.z, MANOR_LANE, 0.5 - 0.5 * Math.cos(Math.PI * u))];
  };
  const dOf = (x: number): number => OUT_X + 6 - x;
  const D_STOP = dOf(STOP_X), D_SHOWN = dOf(OUT_X), D_IN = dOf(S_FROM - S_LONG - AXLES / 2 - 0.2);
  let d = 0, v = 0, t = 0, waits = 0, joined = false, from = 0;

  const out = (dt: number): void => {
    if (!road) return;
    t += dt;
    want0();
    want.canopy = t < 0.7 && waits < 3 ? shown.canopy : 0;
    want.party = FOLDED;
    let top = 0;
    const x = outAt(d)[0];
    if (t > waits) {
      if (!joined) {
        // up to the place where it waits for room
        const left = D_STOP + 1.4 - d;
        top = Math.min(9, Math.sqrt(2 * 5 * Math.max(0, left)));
        if (left < 1.6) {
          // It waits for a gap, and takes a smaller one the longer it has waited, down to what there is in a line of cars
          // on the move (they come by in lines of up to three quarters of a minute): whoever follows stops and lets it in.
          const room = road.room(onLane(x)), keen = clamp((t - waits) / 6);
          if (room.ahead > lerp(8, 0.6, keen) && room.behind > lerp(8 + room.behindSpeed, 3.6, keen)) {
            road.join(onLane(x), v);
            joined = true;
            from = d;
          }
        }
      }
      if (joined) {
        // no nearer to whoever is ahead than anything else would go
        const room = road.room(onLane(x)), gap = room.ahead - car.length / 2;
        top = Math.min(9, gap < 12 ? Math.max(0, room.aheadSpeed * 0.9 + (gap - 4) * 1.2) : 9);
      }
      v += clamp(top - v, -14 * dt, 7 * dt);
      d += v * dt;
    }
    const a = outAt(d + AXLES / 2), b = outAt(d - AXLES / 2), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (joined) road.tow(onLane(mx), v, car.length * clamp((d - from) / 9));
    car.shown(d >= D_SHOWN);
    car.at(mx, Y.shelf, mz, Math.atan2(a[1] - b[1], a[0] - b[0]), 0, 0);
    car.run(v, dt);
    here.x = mx;
    here.z = mz;
    if (joined && d >= D_IN) {
      // in the lane: the engine drives it on
      road.tow(null);
      mode = 'road';
      rest = 5;
    }
  };

  const patrol: Patrol = {
    guest,
    toTurn: () => (mode === 'road' && road?.on ? ahead(road.s, turnS) : Infinity),
    call(on) {
      called = on;
      if (on) move = null;
    },
    there() {
      if (mode !== 'road' || !called) return false;
      const past = pastTurn();
      return past > -0.3 && past < 6 && clearAhead > 7;
    },
    take(story) {
      if (owner === story) return null;
      let was: { x: number; speed: number } | null = null;
      if (mode === 'road' && road?.on) {
        const past = pastTurn();
        if (called && past > -0.5 && past < 6) {
          was = { x: here.x, speed: road.speed };
          road.tow(road.s, road.speed);
        } else road.leave();
      } else if (mode === 'out') road?.leave();
      mode = 'lent';
      owner = story;
      called = false;
      move = null;
      want0();
      for (const k of TRICKS) shown[k] = 0;
      return was;
    },
    has: (story) => owner === story,
    hold(x, speed) { if (road?.on) road.tow(onLane(x), speed); },
    off() { road?.leave(); },
    giveBack(story, hidden = false) {
      if (owner !== story) return;
      owner = null;
      road?.leave();
      mode = 'out';
      t = 0;
      v = 0;
      joined = false;
      d = hidden ? 0 : D_STOP;
      waits = hidden ? 3.2 : 2.4;
      for (const k of TRICKS) shown[k] = 0;
      shown.party = FOLDED;
      if (!hidden) shown.canopy = 1;
      lamps = lampsWant = 1;
    },
    step(dt) {
      if (mode === 'out') out(dt);
      if (mode !== 'lent') settle(dt);
    },
  };

  if (import.meta.env.DEV) {
    // For the console: gothamPatrol.state(); gothamPatrol.put(s) sets it down somewhere on its road, gothamPatrol.move('run') has it do
    // something there, and gothamPatrol.park() takes it off the road, for standing it somewhere with gothamMachines.at.
    (window as unknown as { gothamPatrol: object }).gothamPatrol = {
      patrol,
      state: () => ({ mode, owner, called, s: road?.s, speed: road?.speed, on: road?.on, length, toTurn: patrol.toTurn(), past: pastTurn(), move: move ? `${move.kind} ${move.step} ${move.t.toFixed(1)}` : null, rest, x: here.x, z: here.z, d, shown: { ...shown } }),
      places: () => ({ laneS, turnS, narrow, rings, length, open }),
      put: (s: number, speed = 8) => { if (road) { road.join(s, speed); mode = 'road'; owner = null; car.shown(true); car.lights(1); } },
      move: (kind: MoveKind) => { begin(kind); },
      park: () => { patrol.take('the console'); },
      road: () => road,
    };
  }
  return patrol;
}
