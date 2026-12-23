// The day's three goals: the same three for everyone on the same date, met over any number of free rides that day. Pure: no drawing.
// kind: what is counted. best = the ride's highest value counts (a run of things in a row); otherwise what every ride adds up to
export const KINDS = {
  order:   { ns: [5, 8, 12], ko: n => `커피 ${n}잔 배달하기`, en: n => `Deliver ${n} coffees` },
  perfect: { ns: [2, 3, 4], best: 1, ko: n => `고리 한가운데로 ${n}번 연속`, en: n => `Mid-ring ${n} times in a row` },
  near:    { ns: [15, 25, 40], ko: n => `차 옆을 바짝 스치기 ${n}번`, en: n => `Brush past ${n} cars` },
  chain:   { ns: [6, 9, 12], best: 1, ko: n => `묘기 ${n}번 끊지 않고 잇기`, en: n => `Link ${n} moves in a row` },
  grind:   { ns: [60, 100, 160], ko: n => `난간 위로 ${n}m 미끄러지기`, en: n => `Slide ${n} m along rails` },
  flip:    { ns: [2, 3, 5], ko: n => `공중에서 ${n}바퀴 돌기`, en: n => `Spin ${n} times in the air` },
  km:      { ns: [3, 5, 8], ko: n => `모두 ${n}km 달리기`, en: n => `Ride ${n} km in all` },
  roof:    { ns: [1, 2, 3], ko: n => `자동차 지붕 밟고 뛰기 ${n}번`, en: n => n === 1 ? 'Bounce off a car roof' : `Bounce off ${n} car roofs` },
  score:   { ns: [5000, 10000, 20000], best: 1, ko: n => `한 판에 ${n.toLocaleString('en-US')}점 넘기`, en: n => `Score ${n.toLocaleString('en-US')} in one ride` },
};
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
  constructor(store, today) { this.store = store; this.open(today); }
  open(today) {
    this.key = today; this.list = goalsFor(today); let s = null; try { s = JSON.parse(this.store?.getItem('kickrani-day') || 'null'); } catch (e) { }
    this.have = s && s.key === today && Array.isArray(s.have) ? s.have.slice(0, 3).map(v => Number.isFinite(v) ? v : 0) : [0, 0, 0]; this.streak = s && Number.isFinite(s.streak) ? s.streak : 0; this.last = s && typeof s.last === 'string' ? s.last : '';
  }
  save() { try { this.store?.setItem('kickrani-day', JSON.stringify({ key: this.key, have: this.have, streak: this.streak, last: this.last })); } catch (e) { } }
  met(i) { return this.have[i] >= this.list[i].n; }
  get done() { return this.list.filter((g, i) => this.met(i)).length; }
  // something happened: the goals it completes just now
  add(kind, v = 1) {
    const out = []; this.list.forEach((g, i) => { if (g.k !== kind || this.met(i)) return; this.have[i] = KINDS[kind].best ? Math.max(this.have[i], v) : this.have[i] + v; if (this.met(i)) out.push(g); });
    if (out.length && this.done === 3 && this.last !== this.key) { const y = new Date(this.key + 'T12:00:00'); y.setDate(y.getDate() - 1); this.streak = this.last === dayKey(y) ? this.streak + 1 : 1; this.last = this.key; }   // days in a row with all three
    if (out.length) this.save(); return out;
  }
  text(g, en) { return KINDS[g.k][en ? 'en' : 'ko'](g.n); }
  left(i) { const g = this.list[i], h = Math.min(g.n, this.have[i]); return g.k === 'km' ? `${h.toFixed(1)}/${g.n}` : `${Math.floor(h).toLocaleString('en-US')}/${g.n.toLocaleString('en-US')}`; }
}
