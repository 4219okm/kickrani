/* 킥라니 — sliding round a square corner. The corner carries the rider outward; held into it the back wheel steps out and the scooter slides round,
   leaning low, a foot out: that costs a little speed and is paid back with more as the corner ends. Plain numbers (tests/unit/slide.test.mjs) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// k: from how much of a bend on (1/m) it is a corner; in, out: seconds to step out and to come back; yaw: how far the nose turns in (rad); drag: m/s lost a
// second; full, some: what share of the corner has to be held for the best and for the small pay
export const SLIDE = { k: .026, v: 12, in: .16, out: .28, yaw: .46, drag: 4.6, full: .68, some: .32, kick: [0, 5, 9], pts: [0, 80, 180] };
export const cornerOf = k => Math.abs(k) >= SLIDE.k ? Math.sign(k) : 0;
// how fast a bend with g m/s² sideways carries the rider outward (m/s; along g's sign: to be taken off what is steered)
export const outward = (g, sharp) => sharp ? clamp(g * .06, -2.7, 2.7) : clamp(g * .26, -1.6, 1.6);
export class Slide {
  constructor() { this.reset(); }
  reset() { this.on = 0; this.dir = 0; this.c = this.t = 0; this.drag = 0; }
  get yaw() { return this.dir * this.on * SLIDE.yaw; }   // to the right for a right corner
  // k: the bend here (1/m, right positive); want: the sideways speed asked for (m/s); v: how fast; ground: wheels down. self: ridden by itself, which always
  // holds a corner. Returns what it pays as the corner ends: { level: 1 or 2, kick, pts }, or null
  step(dt, { k, want, v, ground, self }) {
    const dir = cornerOf(k); let e = null;
    if (this.c > 0 && dir !== this.at) { const q = this.t / this.c, l = q >= SLIDE.full ? 2 : q >= SLIDE.some ? 1 : 0; this.c = this.t = 0; if (l) e = { level: l, kick: SLIDE.kick[l], pts: SLIDE.pts[l] }; }
    const hold = dir && ground && v > SLIDE.v && (self || want * dir > 1.2); this.at = dir;
    if (hold && dir !== this.dir) { this.dir = dir; this.on = 0; }
    this.on = clamp(this.on + (hold ? dt / SLIDE.in : -dt / SLIDE.out), 0, 1); if (dir) { this.c += dt; if (hold) this.t += dt; }
    this.drag = hold ? SLIDE.drag * this.on : 0; return e;
  }
}
