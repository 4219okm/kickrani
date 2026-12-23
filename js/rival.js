/* 킥라니 — another rider on the way through the rooms (js/roomplan.js): it waits before each group of them, is off as the player comes up, rides ahead for a while, round the corners and over
   the gaps, showing where the way goes, and then it tires and can be passed. Nobody is hurt: a knock moves both aside. Pure (tests/unit/rival.test.mjs);
   js/main.js draws it with a Rider of its own and says what is in the way */
import { SLIDE, cornerOf } from './slide.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
export const LEADS = [[1000, 1768], [2390, 3350], [3480, 4060], [5030, 5650], [6180, 6808]];   // the groups of rooms, one of them each time
export const AHEAD = 330, HOLD = 230;   // m: how far ahead it comes into being; how far it leads, once caught up with
// does one come into being now, with the rider at d: {at, end} along the ride
export function meets(d, loop) { const m = ((d % loop) + loop) % loop, off = d - m; for (const [a, b] of LEADS) if (m >= a - AHEAD && m < a - AHEAD + 60) return { at: a + off, end: b + off }; return null; }
export class Rival {
  constructor() { this.off(); }
  off() { this.on = false; this.phase = 'off'; }
  begin(d, end, n) { Object.assign(this, { on: true, phase: 'wait', d, end, n, v: 0, x: ((n * 7) % 5 - 2) * .5, vx: 0, y: 0, vy: 0, air: false, lead: 0, lean: 0, yaw: 0, slide: 0, hit: false, look: 0, to: 0, t: 0, seen: false }); this.first = true; }
  // e: d, x (from the middle), v: the rider; hw: half the way's width there; bad(d, x): how much is in the way; floor(d), gap(d) -> {left, lift} or null, curve(d) 1/m.
  // says what has happened: 'met' (caught up with), 'passed', 'knock', 'gone'
  step(dt, e) {
    if (!this.on) return null; let say = null; this.t += dt; const gap = this.d - e.d;
    if (this.phase === 'wait' && gap < 26) { this.phase = 'lead'; say = 'met'; }
    if (this.phase === 'lead') { this.lead += this.v * dt; if (this.lead > HOLD || this.d > this.end - 60) this.phase = 'tired'; }
    if ((this.phase === 'tired' || this.phase === 'lead') && gap < -1.5) { this.phase = 'behind'; this.t = 0; say = 'passed'; }
    if (this.phase === 'behind' && (gap < -14 || this.t > 4) || gap < -40 || gap > AHEAD + 90) { this.off(); return 'gone'; }
    const G = 11.5 + 3 * Math.sin(this.t * .7), go = this.phase === 'wait' ? gap > 62 ? 0 : e.v * .68 :   // it waits at the mouth of the first lane, and is off as they come up
       this.phase === 'lead' ? clamp(e.v + (G - gap) * .9, 15, 52) : this.phase === 'tired' ? Math.max(13, e.v * .8 - (gap > 25 ? 3 : 0)) : e.v * .7;
    this.v += (go - this.v) * ease(this.phase === 'lead' ? 3 : 1.4, dt); this.d += this.v * dt;
    // where to: the clearest line within reach, the nearest of those as clear, ahead of the player a little to one side: to be seen. Tired it keeps to the side and leaves the way to whoever comes
    if ((this.look -= dt) <= 0) {
      this.look = .1; e.scan?.(this.d); const w = Math.max(.4, e.hw - .75); let best = 1e9;
      for (let i = -3; i <= 3; i++) { const x = i / 3 * w; let c = Math.abs(x - this.x) * .16 + Math.abs(x) * .05; for (let s = 2; s <= 20; s += 3) c += e.bad(this.d + s, x) * (s < 12 ? 5 : 3); if (this.phase !== 'lead' && this.phase !== 'wait') c += Math.max(0, 1.7 - Math.abs(x - e.x)) * .9; if (this.phase === 'lead') c += Math.max(0, 1.4 - Math.abs(x - e.x)) * .35; if (c < best) { best = c; this.to = x; } }
    }
    const k = e.curve(this.d), dir = cornerOf(k), tv = clamp((this.to - this.x) * 2.6, -5.5, 5.5), ov = this.vx; this.vx += (tv - this.vx) * ease(6, dt); this.x = clamp(this.x + this.vx * dt, -(e.hw - .5), e.hw - .5);
    // up and down: the ground, the gaps, the ledges
    const f = e.floor(this.d), q = e.gap(this.d); if (this.first) { this.y = f; this.first = false; }
    if (q && !this.air) { this.air = true; const t = (q.left + 1) / Math.max(10, this.v); this.vy = Math.max(q.lift || 0, 10 * t); }
    if (!this.air) { if (f < this.y - .35) { this.air = true; this.vy = 0; } else this.y = f; }
    if (this.air) { this.vy -= 20 * dt; this.y += this.vy * dt; if (this.y <= f && !q) { this.y = f; this.air = false; this.vy = 0; } }
    // how it looks: over with the push and the bend, the back wheel out round a square corner
    const on = dir && !this.air ? dir : 0; this.slide += (on - this.slide) * ease(on ? 7 : 5, dt); if (!on && Math.abs(this.slide) < .01) this.slide = 0;
    const lean = this.air ? 0 : clamp(-(this.vx - ov) / dt * .012 - this.v * this.v * k * .022, -.62, .62); this.lean += (lean - this.lean) * ease(9, dt); this.yaw = -Math.atan2(this.vx, Math.max(12, this.v)) * .8 - this.slide * SLIDE.yaw;
    const near = Math.abs(this.d - e.d) < 1.7 && Math.abs(this.x - e.x) < .72 && Math.abs(this.y - (e.y ?? this.y)) < 1.4; if (near && !this.hit) { this.hit = true; const s = Math.sign(this.x - e.x) || -1; this.vx = s * 4.5; this.to = clamp(this.x + s * 1.4, -(e.hw - .5), e.hw - .5); this.look = .5; return 'knock'; } if (!near) this.hit = false;
    return say;
  }
}
