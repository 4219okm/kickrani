/* 킥라니 — another rider on the way through the rooms (js/roomplan.js): it waits before each group of them, is off as the player comes up, and the two race to a
   line behind the last of the rooms (GOAL). It rides at about the player's own pace, showing where the way goes; whoever overtakes it is overtaken again, once or twice; over the last stretch it
   waits for nobody, and who is first over the line has won. Nobody is hurt: a knock moves both aside. Pure (tests/unit/rival.test.mjs);
   js/main.js draws it with a Rider of its own and says what is in the way */
import { SLIDE, cornerOf } from './slide.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
export const LEADS = [[865, 1768], [2318, 3350, 1.03], [3480, 4060], [5030, 5650, 1.045], [6180, 6808, .87]];   // the groups of rooms, one of them each time; how fast the end of one is ridden, against the rest of it
const LIP = 2;   // m: a gap is leapt from so far before it: at its very edge the ground is gone already, and they would drop in
export const AHEAD = 330, GOAL = 24;   // m: how far ahead it comes into being; how far behind the last room the line is
// a race. own: s over which the player's pace is taken; G: m it likes to be ahead, more and less by turns (sway); back: how often it comes past again, after so many s behind (at least, at most); last: m before the line from
// which on it rides for itself, at so much of the player's own pace: a little more with every rival met, and by its form on the day
export const RACE = { own: 9, G: 2, sway: 6, back: 2, wait: [1.2, 2.4], up: 7, last: 150, k: .94, more: .002, form: .04, most: .955 };
// does one come into being now, with the rider at d: {at, end} along the ride
export function meets(d, loop) { const m = ((d % loop) + loop) % loop, off = d - m; for (const [a, b, k] of LEADS) if (m >= a - AHEAD && m < a - AHEAD + 60) return { at: a + off, end: b + off, line: b + off + GOAL, k: k || 1 }; return null; }
export class Rival {
  constructor() { this.off(); this.line = -1e9; }
  off() { this.on = false; this.phase = 'off'; }
  begin(d, end, n, k = 1) { Object.assign(this, { on: true, phase: 'wait', d, end, n, line: end + GOAL, own: 0, back: 0, due: 0, after: 0, won: 0, form: (RACE.k + Math.min(RACE.more * n, RACE.most - RACE.k) + (((n * 5 + 2) % 7) / 3 - 1) * RACE.form) * k, v: 0, x: ((n * 7) % 5 - 2) * .5, vx: 0, y: 0, vy: 0, air: false, lead: 0, lean: 0, yaw: 0, slide: 0, hit: false, look: 0, to: 0, t: 0, seen: false }); this.first = true; }
  // e: d, x (from the middle), v: the rider; hw: half the way's width there; bad(d, x): how much is in the way; floor(d), gap(d) -> {left, lift} or null, curve(d) 1/m.
  // says what has happened: 'met' (caught up with), 'passed', 'back' (it is past them again), 'won', 'lost' (the player, at the line), 'knock', 'gone'
  step(dt, e) {
    if (!this.on) return null; let say = null; this.t += dt; const gap = this.d - e.d, R = RACE, left = this.line - this.d;
    // the player's own pace: what they ride on the whole, not what they do now
    if (!this.own) this.own = clamp(e.v, 20, 46); else if (e.v > 14) this.own += (clamp(e.v, 20, 60) - this.own) * ease(1 / R.own, dt);
    if (this.phase === 'wait' && gap < 26) { this.phase = 'lead'; say = 'met'; }
    if (this.phase === 'lead' && gap < -1.5) { this.phase = 'behind'; this.after = R.wait[0] + (R.wait[1] - R.wait[0]) * ((this.n * 3 + this.back * 5) % 7) / 6; say = 'passed'; }
    else if (this.phase === 'behind') { if ((this.after -= dt) < 0 && this.back < R.back && left > R.last * .6) { this.phase = 'up'; this.back++; } else if (gap > 1.5) { this.phase = 'lead'; say = 'back'; } }
    else if (this.phase === 'up' && gap > 4) { this.phase = 'lead'; say = 'back'; }
    if (this.phase !== 'done' && this.phase !== 'wait' && (this.d >= this.line || e.d >= this.line)) { this.phase = 'done'; this.t = 0; this.won = gap < 0 ? 1 : -1; say = gap < 0 ? 'won' : 'lost'; }
    if (this.phase === 'done' ? this.t > 5 || gap < -14 || gap > 70 : gap < -70 || gap > AHEAD + 90) { this.off(); return say || 'gone'; }
    const last = left < R.last && this.phase !== 'wait' && this.phase !== 'done', G = R.G + R.sway * Math.sin(this.t * .8), go = this.phase === 'wait' ? gap > 62 ? 0 : e.v * .68 :   // it waits at the mouth of the first lane, and is off as they come up
      this.phase === 'done' ? this.own * (this.won < 0 ? 1.12 : .72) : last ? clamp(this.own * this.form - Math.max(0, gap - 14) * .45, 13, 56) :   // the last stretch: for itself
      this.phase === 'lead' ? clamp(this.own + (e.v - this.own) * .35 + (G - gap) * (gap < G ? .5 : .6), 10, 54) : this.phase === 'up' ? Math.max(e.v, this.own * .9) + R.up : clamp(e.v - (gap > -4 ? 2.5 : 0) + (-7 - gap) * .5, 12, 56);
    this.v += (go - this.v) * ease(this.phase === 'wait' || this.phase === 'done' ? 1.4 : 2.4, dt); this.d += this.v * dt;
    // where to: the clearest line within reach, the nearest of those as clear, ahead of the player a little to one side: to be seen. beside or behind them it keeps to the other side
    if ((this.look -= dt) <= 0) {
      this.look = .1; e.scan?.(this.d); const w = Math.max(.4, e.hw - .75); let best = 1e9;
      for (let i = -3; i <= 3; i++) { const x = i / 3 * w; let c = Math.abs(x - this.x) * .16 + Math.abs(x) * .05; for (let s = 2; s <= 20; s += 3) c += e.bad(this.d + s, x) * (s < 12 ? 5 : 3); if (this.phase !== 'lead' && this.phase !== 'wait' || gap < 3) c += Math.max(0, 1.7 - Math.abs(x - e.x)) * .9; if (this.phase === 'lead') c += Math.max(0, 1.4 - Math.abs(x - e.x)) * .35; if (c < best) { best = c; this.to = x; } }
    }
    const k = e.curve(this.d), dir = cornerOf(k), tv = clamp((this.to - this.x) * 2.6, -5.5, 5.5), ov = this.vx; this.vx += (tv - this.vx) * ease(6, dt); this.x = clamp(this.x + this.vx * dt, -(e.hw - .5), e.hw - .5);
    // up and down: the ground, the gaps, the ledges
    const f = e.floor(this.d), q = e.gap(this.d) || !this.air && e.gap(this.d + LIP); if (this.first) { this.y = f; this.first = false; }
    if (q && !this.air) { this.air = true; const t = (q.left + 1) / Math.max(10, this.v); this.vy = Math.max(q.lift || 0, 10 * t) + 1; }   // well over what lies in the gap
    if (!this.air) { if (f < this.y - .35) { this.air = true; this.vy = 0; } else this.y = f; }
    if (this.air) { this.vy -= 20 * dt; this.y += this.vy * dt; if (this.y <= f && !q) { this.y = f; this.air = false; this.vy = 0; } }
    // how it looks: over with the push and the bend, the back wheel out round a square corner
    const on = dir && !this.air ? dir : 0; this.slide += (on - this.slide) * ease(on ? 7 : 5, dt); if (!on && Math.abs(this.slide) < .01) this.slide = 0;
    const lean = this.air ? 0 : clamp(-(this.vx - ov) / dt * .012 - this.v * this.v * k * .022, -.62, .62); this.lean += (lean - this.lean) * ease(9, dt); this.yaw = -Math.atan2(this.vx, Math.max(12, this.v)) * .8 - this.slide * SLIDE.yaw;
    const near = Math.abs(this.d - e.d) < 1.7 && Math.abs(this.x - e.x) < .72 && Math.abs(this.y - (e.y ?? this.y)) < 1.4; if (near && !this.hit) { this.hit = true; const s = Math.sign(this.x - e.x) || -1; this.vx = s * 4.5; this.to = clamp(this.x + s * 1.4, -(e.hw - .5), e.hw - .5); this.look = .5; return 'knock'; } if (!near) this.hit = false;
    return say;
  }
}
