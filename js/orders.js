/* 킥라니 — the free ride's orders: a customer stands ahead every few hundred metres with a ring to ride through, on the left, in the
   middle or on the right of the way; later on sometimes with two: a safe one at the kerb and one beside a moving car. A hand-off fills the
   battery, banks the chain and gives a push; the battery goes by the metre, more the further the ride has come, so every ride ends.
   A fall costs battery and the chain, not the ride: the ride ends when the battery is empty. Pure (tests/unit/orders.test.mjs). */
import { makeRng } from './rng.js';
import { judge } from './mission.js';
export const PAY = {
  PERFECT: { n: 2, pts: 300, batt: 28, kick: 7 }, GOOD: { n: 1, pts: 160, batt: 12, kick: 4 }, SLOPPY: { n: 1, pts: 60, batt: 8, kick: 1.5 }, MISS: { n: 0, pts: 0, batt: 0, kick: 0 }
};
export const FALL = 14, FIRST = 170, GAP = [230, 330], PICK = 28;   // PICK: what a battery on the road gives (%)
export const EASY = 7, AGAIN = 22, SOON = 20;
// what a fall costs. first: the player's first ride, whose first three are cheap; n: falls so far this ride; since: seconds since the last, was:
// what that one cost: the second of a row is the dear one, a third is not made worse
export const fallCost = ({ first, n, since, was }) => first && n < 3 ? EASY : n && since < SOON && was !== AGAIN ? AGAIN : FALL;
// what a metre costs (%), ridden metres into the ride: going faster gets further on it, standing costs nothing
export const drain = ridden => (.042 + .004 * Math.max(0, ridden) / 1000);
// the battery level below which the next pick-up is a battery: enough to get to it (a pick-up comes up 340 m ahead)
export const low = ridden => Math.min(55, 18 + 400 * drain(ridden));
// the three places of a ring across a way of half width hw, from its middle
export const spots = hw => { const e = Math.max(.85, Math.min(hw - .8, 3.2)); return [-e, 0, e]; };
// the safe one of two rings is a GOOD at most
export const grade = (dx, kind) => { const g = judge(dx); return kind === 'safe' && g === 'PERFECT' ? 'GOOD' : g; };
// is the way to a ring at d, u metres from the middle, clear? cols: solid things [{d, u, hx, hz}], from the middle of the way as well
export const CLEAR = { before: 16, after: 3, side: 1.2 };
export const clearLine = (cols, d, u) => !cols.some(c => c.d + c.hz > d - CLEAR.before && c.d - c.hz < d + CLEAR.after && Math.abs(c.u - u) < CLEAR.side + c.hx);
// would a car at d, going cv, be within reach of the ring at D (`gap` metres ahead of the rider, who goes v) just as the rider gets there?
export const inWay = ({ d, D, gap, v, cv }) => { const at = d + cv * Math.max(0, gap) / Math.max(8, v); return at > D - 12 && at < D + 22; };
export class Orders {
  constructor() { this.reset(0); }
  reset(d0, seed = 1) { this.next = d0 + FIRST; this.done = 0; this.run = 0; this.best = 0; this.perfect = 0; this.missed = 0; this.last = -1; this.rand = makeRng(seed); this.pair = false; }
  // from distance d on: where the next customer stands, once it is within `see` metres; ok(D): whether one can stand there
  plan(d, see, ok) {
    let D = Math.max(this.next, d + 90); if (D > d + see) return null; for (let i = 0; i < 60 && !ok(D); i++) D += 20; this.next = D;
    return D <= d + see ? D : null;
  }
  // which of the free places (0 left, 1 middle, 2 right) the ring takes: another one than last time if there is one; -1: none is free
  place(free, rand = this.rand) { if (!free.length) return -1; const f = free.length > 1 ? free.filter(k => k !== this.last) : free; return this.last = f[Math.floor(rand() * f.length)]; }
  gap() { return GAP[0] + this.rand() * (GAP[1] - GAP[0]); }
  two() { const r = this.rand(); return this.done >= 3 && r < .45; }
  // handed over (or not): PERFECTs in a row pay a little more battery each time; kind 'car': the ring beside the moving car
  hand(gr, D, gap, kind) {
    const p = PAY[gr]; this.next = D + gap; this.pair = this.two(); if (gr === 'MISS') { this.run = 0; this.missed++; return { ...p, run: 0 }; }
    if (++this.done === 3) this.pair = true; this.run = gr === 'PERFECT' ? this.run + 1 : 0; if (gr === 'PERFECT') this.perfect++; this.best = Math.max(this.best, this.run);
    const pts = p.pts + Math.min(5, Math.max(0, this.run - 1)) * 60, batt = p.batt + 3 * Math.min(4, Math.max(0, this.run - 1));
    return { ...p, pts: kind === 'car' ? pts * 2 : pts, batt: kind === 'car' ? batt + 6 : batt, run: this.run };
  }
}
