/* 킥라니 — what is new the further a ride comes: each lap of the loop has more on the road and something of its own; and the best rides
   of today (the day's street is the same for everyone) beside the best of all time. Pure: no drawing (tests/unit/laps.test.mjs). */
export const lapPts = n => 5000 * n;   // for the nth time round
export const lapAt = (dist, from, loop) => Math.max(1, Math.floor((dist - from) / loop) + 1);
// traffic: how much more is on the road; weather: what it turns to; swerve: not only taxis but cars too change lanes without warning; ko/en: the
// lap's own line
const LAPS = [
  { traffic: 1 },
  { traffic: 1.3, ko: '차가 많아져요', en: 'more traffic now' },
  { traffic: 1.45, weather: 'rain', ko: '비가 와요', en: 'rain now' },
  { traffic: 1.6, weather: 'cloudy', swerve: 1, ko: '차들이 끼어들어요', en: 'cars cut in now' },
  { traffic: 1.8, weather: 'rain', swerve: 1, ko: '비도 오고 차도 끼어들어요', en: 'rain, and cars cut in' },
];
export const lapInfo = l => LAPS[Math.min(l, LAPS.length) - 1];
// a date's key as a number: what the day's street is made from
export const dayNumber = key => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const ALL = 'kickrani-best3', DAY = 'kickrani-today';
export class Records {
  constructor(store, key) { this.store = store; this.all = 0; try { this.all = +store?.getItem(ALL) || 0; } catch (e) { } this.open(key); }
  open(key) { this.key = key; this.today = 0; try { const s = JSON.parse(this.store?.getItem(DAY) || 'null'); if (s && s.key === key && Number.isFinite(s.best)) this.today = s.best; } catch (e) { } }
  // a ride's points: which of the two it beat (first: the first ride ever today)
  add(v) {
    const out = { today: v > this.today, all: v > this.all, first: this.today === 0 };
    try { if (out.today) { this.today = v; this.store?.setItem(DAY, JSON.stringify({ key: this.key, best: v })); } } catch (e) { }
    try { if (out.all) { this.all = v; this.store?.setItem(ALL, String(v)); } } catch (e) { }
    return out;
  }
}
