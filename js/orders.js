/* 킥라니 — the free ride's orders: a customer stands ahead every few hundred metres with a ring to ride through, on the left, in the
   middle or on the right of the way; later on sometimes with two: a safe one at the kerb and one beside a moving car. A hand-off fills the
   battery, banks the chain and gives a push; the battery goes by the metre, more the further the ride has come, so every ride ends.
   A fall costs battery and the chain, not the ride: the ride ends when the battery is empty. Pure (tests/unit/orders.test.mjs). */
import { makeRng } from './rng.js';
import { judge } from './mission.js';
export const PAY = {
  PERFECT: { n: 2, pts: 300, batt: 13, kick: 7 }, GOOD: { n: 1, pts: 160, batt: 3, kick: 4 }, SLOPPY: { n: 1, pts: 60, batt: 2, kick: 1.5 }, MISS: { n: 0, pts: 0, batt: 0, kick: 0 }
};
export const FALL = 14, FIRST = 170, GAP = [230, 330], PICK = 10;   // PICK: what a battery on the road gives (%)
export const EASY = [3, 5, 7], EASY_RIDES = EASY.length;   // of the first, second and third ride
// what a fall costs. One of the player's first rides (EASY_RIDES): each one is cheap. Later on FALL; but the falls of any STUMBLE.s seconds together cost STUMBLE.most, and STUMBLE.least each beyond that: a
// stumble that ends in another is paid for once, and nobody goes from half a battery to nothing in a few seconds without having seen it come
export const STUMBLE = { s: 12, most: 21, least: 3 };
export class Falls {
  constructor() { this.reset(); }
  reset() { this.log = []; }
  next(t, ride = 99, ridden = 0) { if (gentle(ride, ridden)) return EASY[Math.max(1, ride) - 1]; let n = 0; for (const [at, c] of this.log) if (t - at < STUMBLE.s) n += c; return Math.max(STUMBLE.least, Math.min(FALL, STUMBLE.most - n)); }
  add(t, ride, ridden) { const c = this.next(t, ride, ridden); this.log = this.log.filter(l => t - l[0] < STUMBLE.s); this.log.push([t, c]); return c; }
}
// what a metre costs (%), ridden metres into the ride: going faster gets further on it, standing costs nothing. It climbs all the way, but from FAR km on more slowly: out there one fall and its lost
// flow took half a battery in 12 s
const FAR = 12;
// ... and on a player's first rides less, as far as the loading garage and the hill (GENTLE.to metres, then it goes over to what is usual): a newcomer's ride was over before the good places came
export const GENTLE = { k: [.5, .7, .85], to: 3200, over: 800 };
// is this one of the first rides, and still on the part of it that forgives
export const gentle = (ride, ridden) => ride <= EASY_RIDES && ridden < GENTLE.to + GENTLE.over;
export const drain = (ridden, ride = 99) => { const km = Math.max(0, ridden) / 1000, k = ride <= GENTLE.k.length ? GENTLE.k[Math.max(1, ride) - 1] : 1, u = Math.max(0, Math.min(1, (ridden - GENTLE.to) / GENTLE.over)); return (.054 + .005 * Math.min(FAR, km) + .002 * Math.max(0, km - FAR)) * (k + (1 - k) * u); };
// what those riders gather, too, is worth something at once: every so many cups a little battery
export const SIPS = { n: 5, batt: 3 };
// staying up pays: every so many seconds without a fall some battery, from the first such spell on
export const CLEAN = { s: 10, batt: 3 };
// a rider in the flow (0..1) gets further on it: skill buys riding time
export const THRIFT = .75, thrift = flow => 1 - THRIFT * Math.max(0, Math.min(1, flow));
// ... and the flow it goes by comes soon and leaves slowly: a fall takes the chain at once, but not the battery with it (that went from half full to nothing in 12 s)
export const settle = (was, flow, dt) => was + (flow - was) * (1 - Math.exp(-dt / (flow > was ? 2 : 14)));
// each further PERFECT in a row brings more battery: so much a time, at the most so much
export const ROW = { add: 5, max: 20 };
// the battery level below which the next pick-up is a battery: enough to get to it (a pick-up comes up 340 m ahead)
export const low = ridden => Math.min(55, 14 + 400 * drain(ridden));
// the three places of a ring across a way of half width hw, from its middle
export const spots = hw => { const e = Math.max(.85, Math.min(hw - .8, 3.2)); return [-e, 0, e]; };
// the safe one of two rings is a GOOD at most
export const grade = (dx, kind) => { const g = judge(dx); return kind === 'safe' && g === 'PERFECT' ? 'GOOD' : g; };
// is the way to a ring at d, u metres from the middle, clear? cols: solid things [{d, u, hx, hz}], from the middle of the way as well
export const CLEAR = { before: 16, after: 3, side: 1.2 };
export const clearLine = (cols, d, u) => !cols.some(c => c.d + c.hz > d - CLEAR.before && c.d - c.hz < d + CLEAR.after && Math.abs(c.u - u) < CLEAR.side + c.hx);
// would a car at d, going cv, be within reach of the ring at D (`gap` metres ahead of the rider, who goes v) just as the rider gets there?
export const inWay = ({ d, D, gap, v, cv }) => { const at = d + cv * Math.max(0, gap) / Math.max(8, v); return at > D - 12 && at < D + 22; };
// would that car hide the ring from the rider, or stand in it, over the last 45 metres to it?
export const hides = ({ d, D, gap, v, cv }) => [45, 25, 5].some(m => { const g = Math.min(gap, m), a = d + cv * (Math.max(0, gap) - Math.max(0, g)) / Math.max(8, v) - (D - g); return a > 2 && a < g + 9; });
// is d where nothing may be set out because of a ring there? Ds: the rings still to come, all of a run's: what is set out stands 340 m on
export const RING = { before: 30, after: 14 }, atRing = (d, Ds) => Ds.some(D => d > D - RING.before && d < D + RING.after);
// where a rider at `from` going v comes up with something now at d that goes ov along the way itself (below 0: towards them)
export const meetAt = (from, d, v, ov) => v - ov < 1 ? Infinity : from + (d - from) * v / (v - ov);
// the pace of someone on foot at d who goes at v: so that they are RINGROOM metres off the ring at D when the rider, now at `from`, gets there. Their own pace
// where they are clear anyway, where it is too late to change step, or where neither side can be reached without running or turning back: then the best of it
const RINGROOM = 5;
export function keepOff({ d, v, D, from, speed }) {
  const t = (D - from) / Math.max(8, speed); if (!v || t < .8) return v; const at = d + v * t; if (Math.abs(at - D) >= RINGROOM) return v;
  const fit = to => { const k = (to - d) / t / v; return Math.max(.5, Math.min(1.6, k)); }, off = k => Math.abs(d + v * k * t - D), a = fit(D + RINGROOM), b = fit(D - RINGROOM); return v * (off(a) + 1e-6 >= off(b) ? a : b);
}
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
    const pts = p.pts + Math.min(5, Math.max(0, this.run - 1)) * 60, batt = p.batt + Math.min(ROW.max, ROW.add * Math.max(0, this.run - 1));
    return { ...p, pts: kind === 'car' ? pts * 2 : pts, batt: kind === 'car' ? batt + 4 : batt, run: this.run };
  }
}
