/* 킥라니 — what makes the ride felt: how close a pass was, how soon something in the way will be here, and the springs that
   throw the camera about. The rules are plain numbers (tests/unit/feel.test.mjs); main.js feeds them and draws what they say. */

// gap: metres left between the rider and what they pass. 0: wide (or a hit), 1: near, 2: very near
export const nearTier = gap => gap <= -.01 || gap >= 1 ? 0 : gap < .45 ? 2 : 1;

// between two of them: last is the pass before this one ({t, side: -1 left / 1 right}), now the time of this one
export const threaded = (last, now, side) => !!last && last.side !== side && now - last.t < .7;

// 0..1, how near the worst of these is to being hit. things: {z: metres ahead, v: closing speed m/s, gap: metres clear of it as we
// go now (below 0: dead ahead)}. It goes by the time left, which is what a rider feels: 1.6 s starts it, a quarter of a second is all of it
export function danger(things) {
  let m = 0;
  for (const o of things) {
    if (o.z <= 0 || o.v <= .5) continue;
    const near = (1.6 - o.z / o.v) / 1.35, side = 1 - Math.max(0, Math.min(1, (o.gap - .1) / 1.3));
    if (near > 0 && side > 0) m = Math.max(m, Math.min(1, near) * side);
  }
  return m;
}

// a damped spring about 0: f Hz, damping ratio z. Stepped in short steps, so a slow frame moves it as far as several quick ones
export class Spring {
  constructor(f, z) { this.w = f * Math.PI * 2; this.z = z; this.x = 0; this.v = 0; }
  kick(v) { this.v += v * this.w; }   // v: about how far it will swing
  step(dt) {
    dt = Math.min(dt, .1); const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-this.w * this.w * this.x - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
  rest() { this.x = this.v = 0; }
}

// something drawn that must never jump, whatever it is told to be: it goes there like a thing with weight and stops without swinging past
// (critically damped, w: 1/s; the exact way there, so the same on every screen)
export class Glide {
  constructor(w) { this.w = w; this.x = this.v = 0; }
  to(t, dt) { const w = this.w, y = this.x - t, n = this.v + w * y, e = Math.exp(-w * dt); this.x = t + (y + n * dt) * e; this.v = (this.v - w * n * dt) * e; return this.x; }
  set(x) { this.x = x; this.v = 0; }
}
// a turn right round that is cut off part of the way (the ground came first) goes on from where it was seen, the short way home, instead of being gone
// from one picture to the next. a: the angle asked for, busy: a turn is running
export class Unwind {
  constructor() { this.g = new Glide(13); this.was = 0; }
  step(a, busy, dt) {
    const d = this.was - a, off = d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; if (!busy && Math.abs(off) > .02) this.g.set(this.g.x + off);
    this.was = a; const x = this.g.to(0, dt); return Math.abs(x) < 1e-4 ? a : a + x;
  }
  rest() { this.was = 0; this.g.set(0); }
}
// the push of the steering: answers at once, but a rider with some speed sideways has weight: it takes time to build up, to throw over and to
// let run out. v, a: sideways speed and push now; want: the speed asked for; w: how quick (1/s). Returns the new [v, a]
export function steerPush(v, a, want, w, dt) {
  a += (w * w * (want - v) - 2 * w * a) * dt; const over = want * v < -.01, less = !over && Math.abs(want) < Math.abs(v);
  const lim = over ? 38 : less ? 25 : Math.abs(v) < 2 ? 70 : 21; a = Math.max(-lim, Math.min(lim, a)); return [v + a * dt, a];
}
// the sideways speed to ask for so as to come to rest dx to the side, top speed at most; v: the speed sideways now (looked a moment ahead, so as
// not to swing past)
export const steerFor = (dx, top, v = 0) => { dx -= v * .05; return Math.sign(dx) * Math.min(top, 6.5 * Math.abs(dx), Math.sqrt(2 * 14 * Math.abs(dx))); };
// out of a car's slipstream sideways, by the rider's own steering, with the car still ahead. z: metres from the rider to its middle, half: half its
// length, dx: metres apart across, vx: the rider's sideways speed
export const pulledOut = ({ z, dx, vx, half }) => z > .5 && z < 15 + half && dx >= 1.05 && Math.abs(vx) > .5;
// touching a car along its side (not running into its back or front): dx apart across, reach of the two together, oz the car's
// middle ahead (-) or behind (+), hz half its length
export const scrape = (dx, reach, oz, hz) => reach - dx < .42 && Math.abs(oz) < hz + .1;

/* ---------- warnings: by the time that is left, which is what a rider can use, not by the metres ---------- */
export const WARN = 1.6;
export const warnDue = (z, v, left = WARN) => z > 0 && v > .5 && z / v <= left;
// someone at x going across at vx: will they be between lo and hi when the rider, z metres off at v, gets there (or .3 s either side of it)?
export const crosses = (x, vx, z, v, lo, hi) => { const t = z / Math.max(1, v), a = x + vx * (t - .3), b = x + vx * (t + .3); return Math.max(a, b) > lo && Math.min(a, b) < hi; };
// a car changing lanes in front of the rider starts it with so many seconds to go: its blinker runs for .9 s before it moves
export const CUT = { from: 3, to: 1.6 };
export const cutIn = (z, half, v) => { const t = v > .5 ? (z - half) / v : Infinity; return t >= CUT.to && t <= CUT.from; };
// a close call pays for skill: not for sliding by just after a fall (t: now, fell: when the last fall was)
export const CALM_AFTER = 3, earned = (t, fell) => t - fell >= CALM_AFTER;
