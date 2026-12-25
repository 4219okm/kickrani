/* 킥라니 — what the rider's body does on the scooter: tucks down as it gets fast, gives at the knees over every bump, sways a little, goes back when
   the pace drops and forward when it rises, sinks before a leap and stretches out of it. Plain numbers (tests/unit/saddle.test.mjs); js/actors.js bends the bones */
import { Spring } from './feel.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// land: how far the hips go down for each m/s of the drop over 3, and at most (m), how long down and how long till they are up again (s)
// tuck: from where to where it goes down (m/s); give: how far the knees give at most (m); dip: how long they sink at a jump before they push (s); haul: the braking or the pull (m/s²) that takes all of the body
export const SADDLE = { tuck: [28.5, 40], give: .13, dip: .07, land: [.034, .24, .075, .3], haul: 9 };
const hit = t => t <= 0 ? 0 : t < SADDLE.land[2] ? Math.sin(t / SADDLE.land[2] * Math.PI / 2) : 1 - smooth((t - SADDLE.land[2]) / SADDLE.land[3]);
export const tuckAt = v => smooth((v - SADDLE.tuck[0]) / (SADDLE.tuck[1] - SADDLE.tuck[0]));
export class Saddle {
  constructor() { this.knees = new Spring(2.7, .42); this.rest(); }
  rest() { this.knees.rest(); this.t = 0; this.low = this.acc = this.load = 0; this.v = null; this.up = 0; this.hop = this.down = 9; this.deep = 0; this.top = 0; this.out = { low: 0, give: 0, sway: 0, back: 0, roll: 0, bow: 0, nod: 0, fold: 0, look: 0, brake: 0, drive: 0, load: 0 }; }
  // the wheels are down after a drop of v m/s: the knees take it, the chest and the arms come after them and the head last
  landed(v) { const k = clamp((v - 3) * SADDLE.land[0], 0, SADDLE.land[1]); if (k > this.deep * hit(this.down)) { this.deep = k; this.down = 0; } }
  jumped() { this.hop = 0; }
  // v: how fast; rise: how fast the ground under the wheels rises (m/s); air; soon: a leap is near (0 or 1); busy: round a corner or in a trick: no tuck;
  // vy: how fast they rise themselves in the air (m/s)
  // real: s that went by for whoever watches, where the game all but stands still as the wheels hit: the knees give all the same.
  // Returns { low 0..1: how far tucked, give: m the hips are lower, sway: m to the right, back: m behind their place, roll: rad the shoulders tip (right positive), bow, nod: 0..1 the chest and the arms, the head gone down with a landing,
  // fold: -1..1 in the air: stretched out of the leap, the knees drawn up at the top, the legs reaching for the ground; look: 0..1 the eyes on where they come down;
  // brake, drive: 0..1 how hard they are held back or pulled on: folded back and down from the bar, or low over it; load: 0..1 gathered for a leap }
  step(dt, { v, rise = 0, air = false, soon = 0, busy = 0, real = dt, vy = 0 }) {
    if (dt <= 0) return this.out; this.t += dt; if (this.v === null) this.v = v; const T = this.t, q = clamp(v / 38, 0, 1.1), a = clamp((v - this.v) / dt, -14, 14); this.v = v;
    this.acc += (a - this.acc) * Math.min(1, dt * 7); this.low += (tuckAt(v) * (1 - busy) * (air ? .55 : 1) - this.low) * Math.min(1, dt * 3.2); this.load += ((air ? 0 : soon) - this.load) * Math.min(1, dt * 11);
    if (!air) this.knees.kick(clamp((rise - this.up) * .03, -.07, .07)); this.up = rise; this.hop += dt; this.down += real; const h = this.hop, push = h < SADDLE.dip ? Math.sin(h / SADDLE.dip * Math.PI / 2) : h < .5 ? Math.cos(Math.min(1, (h - SADDLE.dip) / .16) * Math.PI) * (1 - smooth((h - .23) / .27)) : 0;
    // a slow wander from foot to foot, a little more of it the faster. Nothing quick: a tremble of the body reads as a fault of the picture
    const breath = Math.sin(T * 2.1) * .006 + (air ? 0 : Math.sin(T * 6.3 + Math.sin(T * 1.7)) * .009 * q), o = this.out;
    o.low = this.low; o.give = clamp(this.knees.step(dt) + this.load * .12 + push * .12, -.075, SADDLE.give) + this.deep * hit(this.down) + breath; o.bow = this.deep / SADDLE.land[1] * hit((this.down - .03) * .85); o.nod = this.deep / SADDLE.land[1] * hit((this.down - .07) * .8);
    o.sway = (Math.sin(T * 1.27) * .016 + Math.sin(T * 2.23 + 1) * .011) * (.5 + .5 * q); o.roll = Math.sin(T * 1.27 + .5) * .022 * (.4 + .6 * q); o.back = clamp(-this.acc * .024, -.085, .19) + this.load * .06; o.load = Math.max(this.load, push); const pull = this.acc / SADDLE.haul; o.brake = smooth(-pull); o.drive = air ? 0 : smooth(pull);
    if (air) { this.top = Math.max(this.top * Math.exp(-dt * .3), Math.abs(vy), 3); const u = clamp(vy / this.top, -1, 1), s = Math.abs(u); o.fold = (1 - 1.7 * s ** 1.6) * smooth(this.top / 5); o.look = smooth(-u * 1.4); } else this.top = o.fold = o.look = 0; return o;
  }
}
/* How the trunk follows what it is told: twelve numbers (hips: right, up, back; hips, chest and head: turned left, forward, tipped left), each on a spring of its own. The
   hips answer first, the chest comes after them and swings a little past, the head keeps still the longest: what makes a body heavy and not a doll. */
export const FOLLOW = { f: [5, 5.5, 5, 4.6, 5, 4.6, 3.3, 3.9, 3.3, 3.8, 4.2, 4.4], z: [.8, .85, .85, .75, .8, .75, .62, .7, .62, .8, .85, .8] };
const TAU2 = Math.PI * 2, STEP = 1 / 120;
export class Body {
  constructor() { this.x = new Float64Array(12); this.v = new Float64Array(12); this.on = false; }
  rest() { this.on = false; }
  // to: where each wants to be; dt s on. The first time, and after a gap (they were put somewhere else), it is there at once
  go(dt, to) {
    const { x, v } = this; if (!this.on || dt > .25) { for (let i = 0; i < 12; i++) { x[i] = to[i]; v[i] = 0; } this.on = true; return x; } if (dt <= 0) return x; const n = Math.ceil(dt / STEP), h = dt / n;
    for (let i = 0; i < 12; i++) { const w = FOLLOW.f[i] * TAU2, d = 2 * FOLLOW.z[i] * w, T = to[i]; for (let j = 0; j < n; j++) { v[i] = (v[i] + w * w * (T - x[i]) * h) / (1 + d * h + w * w * h * h); x[i] += v[i] * h; } } return x;
  }
}
