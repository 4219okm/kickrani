// The day's three goals: the same three for everyone on the same date, each a thing to do within one ride (any ride of the day will do).
// A player's first day has three simple ones instead, which add up over the rides. Pure: no drawing.
// kind: what is counted. best = the highest value counts (a run of things in a row); otherwise what the ride adds up to
export const KINDS = {
  order:   { ns: [6, 10, 15], ko: n => `한 판에 커피 ${n}잔 배달하기`, en: n => `Deliver ${n} coffees in one ride` },
  perfect: { ns: [2, 3, 5], best: 1, ko: n => `고리 한가운데로 ${n}번 연속`, en: n => `Mid-ring ${n} times in a row` },
  near:    { ns: [10, 18, 30], ko: n => `한 판에 차 옆 스치기 ${n}번`, en: n => `Brush past ${n} cars in one ride` },
  chain:   { ns: [6, 9, 12], best: 1, ko: n => `묘기 ${n}번 끊지 않고 잇기`, en: n => `Link ${n} moves in a row` },
  grind:   { ns: [40, 80, 140], ko: n => `한 판에 난간 ${n}m 미끄러지기`, en: n => `Slide ${n} m on rails in one ride` },
  flip:    { ns: [2, 4, 6], ko: n => `한 판에 공중에서 ${n}바퀴 돌기`, en: n => `Spin ${n} times in one ride` },
  km:      { ns: [3, 5, 8], ko: n => `한 판에 ${n}km 달리기`, en: n => `Ride ${n} km in one go` },
  roof:    { ns: [1, 2, 3], ko: n => `한 판에 차 지붕 ${n}번 밟고 뛰기`, en: n => n === 1 ? 'Bounce off a car roof' : `Bounce off ${n} car roofs in one ride` },
  dry:     { ns: [2, 3, 4], best: 1, ko: n => `부스트 없이 ${n}km 달리기`, en: n => `Ride ${n} km without a boost` },
  score:   { ns: [15000, 40000, 90000], best: 1, ko: n => `한 판에 ${n.toLocaleString('en-US')}점 넘기`, en: n => `Score ${n.toLocaleString('en-US')} in one ride` },
};
const SIMPLE = { order: [n => `배달 ${n}번`, n => `${n} deliveries`], trick: [n => `묘기 ${n}번`, n => `${n} tricks`], mission: [n => `임무 ${n}개 끝내기`, n => `Finish ${n === 1 ? 'a mission' : n + ' missions'}`] };
// a first day's three: more than a first minute gives, and the third one leads to the missions
export const FIRST_DAY = [{ k: 'order', lv: 0, n: 8, sum: 1 }, { k: 'trick', lv: 0, n: 3, sum: 1 }, { k: 'mission', lv: 0, n: 1, sum: 1 }];
export const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
// three different kinds, one easy, one middling, one hard
export function goalsFor(key) {
  const ks = Object.keys(KINDS), out = [];
  for (let i = 0; i < 3; i++) out.push({ k: ks.splice(hash(key + '#' + i) % ks.length, 1)[0], lv: i });
  return out.map(g => ({ ...g, n: KINDS[g.k].ns[g.lv] }));
}
export class Goals {
  // store: localStorage or a stand-in; today: the date's key
  constructor(store, today) { this.store = store; this.ride = {}; this.open(today); }
  open(today) {
    this.key = today; let s = null; try { s = JSON.parse(this.store?.getItem('kickrani-day') || 'null'); } catch (e) { }
    this.first = !s || s.first === today; this.list = this.first ? FIRST_DAY : goalsFor(today);
    this.have = s && s.key === today && Array.isArray(s.have) ? s.have.slice(0, 3).map(v => Number.isFinite(v) ? v : 0) : [0, 0, 0]; this.streak = s && Number.isFinite(s.streak) ? s.streak : 0; this.last = s && typeof s.last === 'string' ? s.last : '';
  }
  save() { try { this.store?.setItem('kickrani-day', JSON.stringify({ key: this.key, have: this.have, streak: this.streak, last: this.last, first: this.first ? this.key : undefined })); } catch (e) { } }
  met(i) { return this.have[i] >= this.list[i].n; }
  get done() { return this.list.filter((g, i) => this.met(i)).length; }
  newRide() { this.ride = {}; }
  // something happened: the goals it completes just now
  add(kind, v = 1) {
    const out = [], r = this.ride[kind] = KINDS[kind]?.best ? Math.max(this.ride[kind] || 0, v) : (this.ride[kind] || 0) + v;
    this.list.forEach((g, i) => { if (g.k !== kind || this.met(i)) return; this.have[i] = g.sum ? this.have[i] + v : Math.max(this.have[i], r); if (this.met(i)) out.push(g); });
    if (out.length && this.done === 3 && this.last !== this.key) { const y = new Date(this.key + 'T12:00:00'); y.setDate(y.getDate() - 1); this.streak = this.last === dayKey(y) ? this.streak + 1 : 1; this.last = this.key; }   // days in a row with all three
    if (out.length) this.save(); return out;
  }
  text(g, en) { return g.sum ? SIMPLE[g.k][en ? 1 : 0](g.n) : KINDS[g.k][en ? 'en' : 'ko'](g.n); }
  left(i) { const g = this.list[i], h = Math.min(g.n, this.have[i]); return g.k === 'km' || g.k === 'dry' ? `${h.toFixed(1)}/${g.n}` : `${Math.floor(h).toLocaleString('en-US')}/${g.n.toLocaleString('en-US')}`; }
}
