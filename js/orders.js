/* 킥라니 — the free ride's orders: a customer stands ahead every few hundred metres with a ring to ride through. A hand-off fills the
   battery, joins the chain and gives a push; the battery runs down all the time, so the next customer is always the next breath.
   A fall costs battery and the chain, not the ride: the ride ends when the battery is empty. Pure (tests/unit/orders.test.mjs). */
export const PAY = {
  PERFECT: { n: 2, pts: 300, batt: 20, kick: 7 }, GOOD: { n: 1, pts: 160, batt: 14, kick: 4 }, SLOPPY: { n: 1, pts: 60, batt: 8, kick: 1.5 }, MISS: { n: 0, pts: 0, batt: 0, kick: 0 }
};
export const FALL = 14, FIRST = 170, GAP = [230, 330];
// what a second costs: little at first, more the further the ride has come and with the pace of the road (cruise, m/s); boost adds
export const drain = (ridden, cruise, boost) => (.85 + cruise / 60) * (.7 + .3 * Math.min(1, ridden / 1500) + .35 * Math.min(1, Math.max(0, ridden - 1500) / 9000)) + (boost ? .5 : 0);
export class Orders {
  constructor() { this.reset(0); }
  reset(d0) { this.next = d0 + FIRST; this.done = 0; this.run = 0; this.best = 0; this.perfect = 0; this.missed = 0; }
  // from distance d on: where the next customer stands, once it is within `see` metres; ok(D): whether one can stand there
  plan(d, see, ok) {
    let D = Math.max(this.next, d + 90); for (let i = 0; i < 60 && !ok(D); i++) D += 20; this.next = D;
    return D <= d + see ? D : null;
  }
  // handed over (or not): PERFECTs in a row pay a little more battery each time
  hand(gr, D, gap) {
    const p = PAY[gr]; this.next = D + gap; if (gr === 'MISS') { this.run = 0; this.missed++; return { ...p, run: 0 }; }
    this.done++; this.run = gr === 'PERFECT' ? this.run + 1 : 0; if (gr === 'PERFECT') this.perfect++; this.best = Math.max(this.best, this.run);
    return { ...p, pts: p.pts + Math.min(5, Math.max(0, this.run - 1)) * 60, batt: p.batt + Math.min(3, Math.max(0, this.run - 1)), run: this.run };
  }
}
