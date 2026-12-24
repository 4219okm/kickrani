/* 킥라니 — what the rider's body does on the scooter: tucks down as it gets fast, gives at the knees over every bump, sways a little, goes back when
   the pace drops and forward when it rises, sinks before a leap and stretches out of it. Plain numbers (tests/unit/saddle.test.mjs); js/actors.js bends the bones */
import { Spring } from './feel.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// land: how far the hips go down for each m/s of the drop over 3, and at most (m), how long down and how long till they are up again (s)
// tuck: from where to where it goes down (m/s); give: how far the knees give at most (m); dip: how long they sink at a jump before they push (s)
export const SADDLE = { tuck: [28.5, 40], give: .11, dip: .07, land: [.02, .2, .075, .25] };
const hit = t => t <= 0 ? 0 : t < SADDLE.land[2] ? Math.sin(t / SADDLE.land[2] * Math.PI / 2) : 1 - smooth((t - SADDLE.land[2]) / SADDLE.land[3]);
export const tuckAt = v => smooth((v - SADDLE.tuck[0]) / (SADDLE.tuck[1] - SADDLE.tuck[0]));
export class Saddle {
  constructor() { this.knees = new Spring(2.7, .42); this.rest(); }
  rest() { this.knees.rest(); this.t = 0; this.low = this.acc = this.load = 0; this.v = null; this.up = 0; this.hop = this.down = 9; this.deep = 0; this.out = { low: 0, give: 0, sway: 0, back: 0, roll: 0, bow: 0, nod: 0 }; }
  // the wheels are down after a drop of v m/s: the knees take it, the chest and the arms come after them and the head last
  landed(v) { const k = clamp((v - 3) * SADDLE.land[0], 0, SADDLE.land[1]); if (k > this.deep * hit(this.down)) { this.deep = k; this.down = 0; } }
  jumped() { this.hop = 0; }
  // v: how fast; rise: how fast the ground under the wheels rises (m/s); air; soon: a leap is near (0 or 1); busy: round a corner or in a trick: no tuck;
  // real: s that went by for whoever watches, where the game all but stands still as the wheels hit: the knees give all the same.
  // Returns { low 0..1: how far tucked, give: m the hips are lower, sway: m to the right, back: m behind their place, roll: rad the shoulders tip (right positive), bow, nod: 0..1 the chest and the arms, the head gone down with a landing }
  step(dt, { v, rise = 0, air = false, soon = 0, busy = 0, real = dt }) {
    if (dt <= 0) return this.out; this.t += dt; if (this.v === null) this.v = v; const T = this.t, q = clamp(v / 38, 0, 1.1), a = clamp((v - this.v) / dt, -14, 14); this.v = v;
    this.acc += (a - this.acc) * Math.min(1, dt * 7); this.low += (tuckAt(v) * (1 - busy) * (air ? .55 : 1) - this.low) * Math.min(1, dt * 3.2); this.load += ((air ? 0 : soon) - this.load) * Math.min(1, dt * 11);
    if (!air) this.knees.kick(clamp((rise - this.up) * .03, -.07, .07)); this.up = rise; this.hop += dt; this.down += real; const h = this.hop, push = h < SADDLE.dip ? Math.sin(h / SADDLE.dip * Math.PI / 2) : h < .5 ? Math.cos(Math.min(1, (h - SADDLE.dip) / .16) * Math.PI) * (1 - smooth((h - .23) / .27)) : 0;
    // the road is never quite flat: a tremble that grows with the pace, over a slow wander from foot to foot
    const buzz = air ? 0 : (Math.sin(T * 39) * .5 + Math.sin(T * 57 + 1) * .3 + Math.sin(T * 23 + 2) * .7) * .0045 * q * q, breath = Math.sin(T * 2.1) * .006 + (air ? 0 : Math.sin(T * 6.3 + Math.sin(T * 1.7)) * .009 * q), o = this.out;
    o.low = this.low; o.give = clamp(this.knees.step(dt) + this.load * .085 + push * .075, -.07, SADDLE.give) + this.deep * hit(this.down) + buzz + breath; o.bow = this.deep / SADDLE.land[1] * hit((this.down - .03) * .85); o.nod = this.deep / SADDLE.land[1] * hit((this.down - .07) * .8);
    o.sway = (Math.sin(T * 1.27) * .016 + Math.sin(T * 2.23 + 1) * .011) * (.5 + .5 * q); o.roll = Math.sin(T * 1.27 + .5) * .022 * (.4 + .6 * q); o.back = clamp(-this.acc * .006, -.04, .075) + this.load * .05; return o;
  }
}
