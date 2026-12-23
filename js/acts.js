/* 킥라니 — the ride's surprises: after the first minute and a half something of its own comes up every few hundred metres, by turns a present
   and a danger, made of what the street has anyway. Each comes once before any comes again, and then there is more of it.
   Which and when is plain numbers (Acts, tests/unit/acts.test.mjs); createActs lays them out with what main.js hands over. */
import { makeRng } from './rng.js';
// good: a present (0: a danger); alive: people or animals, never worth points; road: only where the way is the road; len: the metres it takes. ko/en: what is said as it comes up
export const ACTS = {
  rush: { good: 1, len: 0, ko: '급한 손님! 시간 안에 두 배', en: 'In a hurry! Double if in time' },
  cups: { good: 1, len: 230, ko: '황금 컵 다섯 개!', en: 'Five golden cups!' },
  gates: { good: 1, road: 1, len: 460, ko: '차 사이로! 틈새 셋', en: 'Between the cars! Three gaps' },
  jump: { good: 1, road: 1, len: 150, ko: '버스를 뛰어넘어요!', en: 'Jump the bus!' },
  bikes: { good: 0, alive: 1, road: 1, len: 240, ko: '역주행 오토바이 떼!', en: 'Wrong-way bikes!' },
  cars: { good: 0, road: 1, len: 360, ko: '차들이 끼어들어요!', en: 'Cars are cutting in!' },
  deer: { good: 0, alive: 1, road: 1, len: 170, ko: '고라니 가족이 건너요!', en: 'Water deer crossing!' }
};
// the ground floor of the department store (js/course.js: the hall lies at 565-745 m): where the rows of things stand, and what is in one. Three lines
// lie side by side (0 1 2), one is clear, and it is always the next one over from the last: a slalom, never a wall
export const HALL = [582, 609, 636, 663, 690, 717];
export function hallRow(last, rand) {
  const clear = last === 1 ? rand() < .5 ? 0 : 2 : 1, [a, b] = [0, 1, 2].filter(l => l !== clear), f = rand() < .5, stand = () => rand() < .5 ? 'kiosk' : 'planter';
  return { clear, put: [[f ? a : b, stand()], [f ? b : a, rand() < .7 ? 'shopper' : stand()]] };
}
export const FIRST = 2500, GAP = [420, 740];   // metres ridden before the first one; between the end of one and the next
export class Acts {
  constructor() { this.reset(1); }
  reset(seed) { this.rand = makeRng(seed); this.at = FIRST; this.level = 0; this.row = []; }
  // the next round of them: presents and dangers by turns, each lot in its own order
  deal() {
    const mix = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, all = Object.keys(ACTS), g = mix(all.filter(k => ACTS[k].good)), b = mix(all.filter(k => !ACTS[k].good));
    this.level++; this.row = []; while (g.length || b.length) { if (g.length) this.row.push(g.shift()); if (b.length) this.row.push(b.shift()); }
  }
  // m metres into the ride: the one that comes up now, {k, level}, or null. ok(k): is there room for it from the horizon on?
  plan(m, ok) {
    if (m < this.at) return null; if (!this.row.length) this.deal();
    const i = this.row.findIndex(ok); if (i < 0) { this.at = m + 30; return null; }
    const [k] = this.row.splice(i, 1); this.at = m + ACTS[k].len + GAP[0] + this.rand() * (GAP[1] - GAP[0]); return { k, level: this.level };
  }
}

/* Lays them out ahead of the rider. c: CO, MFX (js/mfeat.js: golden cups, the bus and its ramp), LANES, SP (the horizon, below 0), dist, speed and
   falls (getters), free(a, b): is the way from a to b left alone by events and the coffee run, bike(z, x), gate(z, a) and deer(z, side), which return
   the thing set out, rush(level): the next customer is in a hurry, tell(text), good() and bad(): their sounds, safe(level): a danger ridden through without a fall,
   past(): the same where it was people or animals: no points */
export function createActs(c) {
  const { CO } = c, A = new Acts(), log = []; let cur = null;   // cur: {k, level, a, b: its stretch, end, first, last: the first and the last thing of it, said, falls}
  const every = (a, b, f) => { for (let d = a; d <= b; d += 15) if (!f(CO.segAt(d), d)) return false; return true; };
  const room = k => {
    if (k === 'rush') return c.free(c.dist, c.dist + 330);   // it is the next customer's: nothing is laid out for it. So it fits between the coffee run and the event after it, and a ride's first surprise comes before 3 km
    const a = ACTS[k], D = c.dist - c.SP, e = D + a.len + 60; if (!c.free(c.dist, e)) return false;
    if (a.road) return every(D - 20, e, (s, d) => CO.onRoad(d));
    return every(D - 10, e, s => !s.room && !s.bridge && !s.indoor && !s.mall && s.kind !== 'curb' && s.kind !== 'door');
  };
  const LAY = {
    rush: n => c.rush(n),
    cups(n, D) { const w = d => CO.onRoad(d) ? 3 : CO.phw(d) * .5, at = [-1, 0, 1, 0, -1].map((o, i) => [D + 20 + i * 44, o * w(D + 20 + i * 44)]); c.MFX.free({ cups: { at }, d0: D, d1: D + 230 }, n); },
    gates(n, D) { const k = c.rand(2), o = [0, 1, 2].map(i => c.gate(c.dist - D - 10 - i * 74, (i + k) % 2)); cur.a = D + 60; ends(o); },   // they drive on: met further along
    jump(n, D) { c.MFX.free({ ramps: [D + 40], d0: D, d1: D + 100 }, n); },
    bikes(n, D) { let was = -1; const o = []; for (let i = 0; i < Math.min(5, 2 + n); i++) { let l = c.rand(3); if (l === was) l = (l + 1) % 3; was = l; o.push(c.bike(c.dist - D - i * 58, c.LANES[l])); } cur.a = D - 170; ends(o); },   // they come nearer: met before it
    cars() { },
    deer(n, D) { const k = c.rand(2); ends(Array.from({ length: Math.min(4, 1 + n) }, (_, i) => c.deer(c.dist - D - 20 - i * 52, (i + k) % 2 ? 1 : -1))); }
  };
  const ends = o => { cur.first = o[0]; cur.last = o[o.length - 1]; }, gone = o => o.gone || o.dead || o.g.position.z > 8;
  return {
    log, reset(seed) { A.reset(seed); cur = null; }, force(k) { A.at = 0; A.row = [k]; A.level = Math.max(1, A.level); },   // force: dev and tests
    step(m) {
      if (!cur) {
        const e = A.plan(m, room); if (!e) return; const D = c.dist - c.SP; cur = { ...e, a: D, b: D + ACTS[e.k].len, end: D + ACTS[e.k].len, said: false, falls: 0 }; log.push({ ...e, d: Math.round(D) });
        LAY[e.k](e.level, D); if (e.k === 'rush') cur = null; return;
      }
      const a = ACTS[cur.k], f = cur.first, gap = f ? -f.g.position.z : cur.a - c.dist, v = c.speed - (f ? f.v : 0); if (!cur.said && gap < Math.max(10, v) * 4.2) { cur.said = true; cur.falls = c.falls; c.tell(a); a.good ? c.good() : c.bad(); }
      if (cur.said && (cur.last ? gone(cur.last) : c.dist > cur.end + 25)) { if (!a.good && c.falls === cur.falls) a.alive ? c.past() : c.safe(cur.level); if (cur.k === 'cups' || cur.k === 'jump') c.MFX.free(null); cur = null; }
    },
    stop() { if (cur && (cur.k === 'cups' || cur.k === 'jump')) c.MFX.free(null); cur = null; },   // an event or a mission begins: it has the street to itself
    // is d on its stretch, where the street's own things would be in its way?
    busy: d => !!cur && cur.k !== 'cars' && cur.k !== 'cups' && d > cur.a - 30 && d < cur.b + 40,
    get cut() { return !!cur && cur.k === 'cars' && c.dist > cur.a - 90 && c.dist < cur.b; }, get cur() { return cur; }
  };
}
