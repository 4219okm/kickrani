/* 킥라니 — a square corner. It carries the rider outward, the faster the harder: the tyres alone hold it at a walk, not at speed. Pushed into it on
   purpose the back wheel steps out and the scooter slides round on a line a little inside the middle, leaning low, a foot out: that costs some speed and is
   paid back with more as the corner ends. Left alone it is ridden wide, along the outer wall. Plain numbers (tests/unit/slide.test.mjs) */
import { steerFor } from './feel.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// k: from how much of a bend on (1/m) it is a corner; in, out: seconds to step out and to come back; yaw: how far the nose turns in (rad); drag: m/s lost a
// second; full, some: what share of the corner has to be held for the best and for the small pay; line: where the slide runs, of half the way's width; grip: how
// fast they can steer in without one (m/s); held, finger: what a push on purpose is: a key for so long (s), a finger moved so far to the inside (m on the way);
// turn: how fast the view may swing round (rad/s), which is what a corner's pace goes by; brake: m/s² before it; done: from where on in it the pace is free;
// aside: how far the eye goes from the way at most, about (rad): the rider stays in the picture
export const SLIDE = { k: .026, v: 12, in: .16, out: .28, yaw: .46, drag: 4.6, full: .6, some: .32, kick: [0, 5, 9], pts: [0, 80, 180], line: .4, grip: 3, held: .1, finger: .6, turn: 1.66, brake: 8, done: .66, aside: .28 };
export const cornerOf = k => Math.abs(k) >= SLIDE.k ? Math.sign(k) : 0;
// how fast a bend with g m/s² sideways carries the rider outward (m/s; along g's sign: to be taken off what is steered)
export const outward = (g, sharp) => sharp ? clamp(g * .09, -6, 6) : clamp(g * .26, -1.6, 1.6);
// the sideways speed that comes of it. want: what is steered; dir, g: the corner's side and pull; on: how far the slide is out; u, vx: where across the way
// (from its middle) and how fast; hw: half its width; to: where a finger wants to be; mild: how much of the pull there is (a first ride)
export function cornerSteer({ want, dir, g, on, u, vx, hw, to, mild = 1 }) {
  const free = (want * dir > SLIDE.grip ? dir * SLIDE.grip : want) - outward(g, true) * mild; if (!on) return free;
  let x = dir * hw * SLIDE.line; if (to !== undefined && (x - to) * dir > 0) x = to; const line = steerFor(x - u, 3.4, vx); return free + (line - free) * on;
}
// is that a push into the corner, or only a hand that rests? dir: the corner's side (0: none); key, held: the side steered to by a key and for how long;
// x: where the finger wants to be (undefined: none down); hw: half the way's width
export class Push {
  constructor() { this.base = null; }
  step(dt, { dir, key, held, x, hw = 4 }) {
    if (x === undefined) { this.base = null; return !!dir && key === dir && held > SLIDE.held; }
    if (this.base === null) this.base = x; if (!dir) { this.base += (x - this.base) * Math.min(1, dt * 1.6); return false; }
    this.base = dir > 0 ? Math.min(this.base, x) : Math.max(this.base, x); return (x - this.base) * dir > Math.min(SLIDE.finger, Math.max(.25, hw - this.base * dir - .4));
  }
}
export class Slide {
  constructor() { this.reset(); }
  reset() { this.on = 0; this.dir = 0; this.c = this.t = 0; this.drag = 0; this.wide = false; }
  get yaw() { return this.dir * this.on * SLIDE.yaw; }   // to the right for a right corner
  // k: the bend here (1/m, right positive); push: held into it on purpose; v: how fast; ground: wheels down. self: ridden by itself, which always
  // holds a corner. Returns what it pays as the corner ends: { level: 1 or 2, kick, pts }, or null. wide: set by who saw them touch the edge: no best pay
  step(dt, { k, push, v, ground, self }) {
    const dir = cornerOf(k); let e = null;
    if (this.c > 0 && dir !== this.at) { const q = this.t / this.c, l = q >= SLIDE.full && !this.wide ? 2 : q >= SLIDE.some ? 1 : 0; this.c = this.t = 0; this.wide = false; if (l) e = { level: l, kick: SLIDE.kick[l], pts: SLIDE.pts[l] }; }
    const hold = dir && ground && v > SLIDE.v && (self || push); this.at = dir;
    if (hold && dir !== this.dir) { this.dir = dir; this.on = 0; }
    this.on = clamp(this.on + (hold ? dt / SLIDE.in : -dt / SLIDE.out), 0, 1); if (dir) { this.c += dt; if (hold) this.t += dt; }
    this.drag = hold ? SLIDE.drag * this.on : 0; return e;
  }
}
// an angle that must not pass m: as it is up to two fifths of it, then ever less of what is more
export const within = (a, m) => { const k = m * .4, o = Math.abs(a) - k; return o <= 0 ? a : Math.sign(a) * (k + (m - k) * Math.tanh(o / (m - k))); };
// the square corners of a way. turns: [from, to, rad, pace (m/s) at most, or none]; loop: a lap's length
export class Corners {
  constructor(turns, loop) { this.loop = loop; this.list = turns.filter(([a, b, r]) => Math.abs(r) / (b - a) / .72 >= SLIDE.k).map(([a, b, r, v = 99]) => ({ a, b, r, v: Math.min(v, SLIDE.turn * (b - a) / Math.abs(r)) })); }
  // the pace to have at d for what lies ahead: braked down to the corner's own, free again in its last third (99: nothing near)
  pace(d) { const m = ((d % this.loop) + this.loop) % this.loop; let v = 99; for (const c of this.list) { const s = c.a - m; if (m < c.a + (c.b - c.a) * SLIDE.done && s < 120) v = Math.min(v, s <= 0 ? c.v : Math.sqrt(c.v * c.v + 2 * SLIDE.brake * s)); } return v; }
  // the side of the next corner within s metres (or the one ridden through), 0: none
  next(d, s = 90) { const m = ((d % this.loop) + this.loop) % this.loop; let e = s, r = 0; for (const c of this.list) if (m < c.b && c.a - m < e) { e = c.a - m; r = Math.sign(c.r); } return r; }
  // over how many metres to either side the eye evens the turning out near a corner (0: there is none)
  even(d) { const m = ((d % this.loop) + this.loop) % this.loop; for (const c of this.list) if (m > c.a - 38 && m < c.b + 24) return clamp((c.b - c.a) / 2, 12, 20); return 0; }
}
// how far the eye is turned from where the way goes at d (rad, right positive): it looks where the way goes on the whole over w metres to either side, so it turns
// in before the corner does and is not yet round as it ends: the same turn, spread over more time. heading: the way's bearing by the metre; at: where the drawing has its middle; lead: looking so
// much further on, of w (whoever hangs into the corner is out of it sooner)
export function glance(heading, d, w, at = d, lead = 0) { let s = 0; for (let i = 0; i < 16; i++) s += heading(d + w * ((i + .5) / 8 - 1 + lead)); return SLIDE.aside * Math.tanh((s / 16 - heading(d)) / SLIDE.aside) + heading(d) - heading(at); }
