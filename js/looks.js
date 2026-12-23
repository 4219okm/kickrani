// What the rider wears: colours of the hoodie, the helmet and the wheels' light, opened one after another by what free rides add up to
// (kept on this device). Pure: no drawing. need: [what is counted, how much]; best = the highest value of one ride counts, not the sum
export const BEST = new Set(['perfect', 'chain', 'score', 'streak']);
export const LOOKS = {
  hood: [['회색', 'Grey', null], ['남색', 'Navy', '#2f4f8f', ['order', 15]], ['숲 초록', 'Forest', '#3f7a4c', ['km', 60]], ['벽돌', 'Brick', '#b5523c', ['near', 400]], ['겨자', 'Mustard', '#d9a02c', ['flip', 120]], ['보라', 'Violet', '#7a5cc0', ['chain', 24]], ['먹색', 'Ink', '#2b2f38', ['streak', 7]], ['바다', 'Sea', '#1f9d98', ['ride', 1]]],   // the last one: given after the first ride
  helm: [['흰색', 'White', null], ['노랑', 'Yellow', '#ffd23f', ['near', 50]], ['하늘', 'Sky', '#58b8f0', ['order', 120]], ['산호', 'Coral', '#ff7a66', ['roof', 50]], ['민트', 'Mint', '#5fd9b0', ['grind', 5000]], ['금빛', 'Gold', '#e0b040', ['score', 400000]]],
  light: [['연두', 'Lime', '#9eff14'], ['파랑', 'Blue', '#2f8cff', ['km', 10]], ['주황', 'Orange', '#ff7a1a', ['flip', 40]], ['분홍', 'Pink', '#ff4fa0', ['perfect', 10]], ['얼음', 'Ice', '#9fe8ff', ['grind', 2000]], ['무지개', 'Rainbow', 'rainbow', ['order', 400]]],
};
const NEED = {
  ride: [() => '첫 라이딩 마치기', () => 'Finish a first ride'],
  order: [n => `배달 ${n}번`, n => `${n} deliveries`], km: [n => `모두 ${n}km 달리기`, n => `Ride ${n} km in all`], near: [n => `차 옆 스치기 ${n}번`, n => `Brush past ${n} cars`], flip: [n => `공중에서 ${n}바퀴`, n => `${n} spins in the air`],
  chain: [n => `묘기 ${n}번 잇기`, n => `Link ${n} moves`], roof: [n => `지붕 밟고 뛰기 ${n}번`, n => `${n} roof bounces`], grind: [n => `난간 ${n}m 미끄러지기`, n => `Slide ${n} m on rails`], perfect: [n => `고리 한가운데로 ${n}번 연속`, n => `Mid-ring ${n} times in a row`],
  score: [n => `한 판에 ${n.toLocaleString('en-US')}점`, n => `${n.toLocaleString('en-US')} points in one ride`], streak: [n => `오늘의 목표 ${n}일 연속`, n => `All goals ${n} days in a row`],
};
// about how many seconds one of each takes a fair rider; a best is not a sum, all of it has to be done in one go
const WORK = { ride: 60, order: 8, km: 34, near: 5, flip: 9, roof: 25, grind: .3, perfect: 30, chain: 25, score: .012, streak: 43200 };
export const needText = (need, en) => NEED[need[0]][en ? 1 : 0](need[1]);
const KEY = 'kickrani-looks', num = v => Number.isFinite(v) && v >= 0 ? v : 0;
export class Locker {
  constructor(store) {
    this.store = store; let s = null; try { s = JSON.parse(store?.getItem(KEY) || 'null'); } catch (e) { }
    this.life = {}; for (const k in NEED) this.life[k] = num(s?.life?.[k]); this.on = {}; for (const k in LOOKS) { const i = s?.on?.[k]; this.on[k] = Number.isInteger(i) && LOOKS[k][i] && this.open(k, i) ? i : 0; }
  }
  open(part, i) { const n = LOOKS[part][i][3]; return !n || this.life[n[0]] >= n[1]; }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ life: this.life, on: this.on })); } catch (e) { } }
  // something happened: what it has just opened, as [part, index]
  add(kind, v = 1) {
    if (!(kind in this.life)) return []; const was = this.life[kind], now = this.life[kind] = BEST.has(kind) ? Math.max(was, v) : was + v, out = [];
    if (now !== was) for (const part in LOOKS) LOOKS[part].forEach((l, i) => { const n = l[3]; if (n && n[0] === kind && was < n[1] && now >= n[1]) out.push([part, i]); });
    if (out.length) this.save(); return out;
  }
  wear(part, i) { if (!LOOKS[part][i] || !this.open(part, i)) return false; this.on[part] = i; this.save(); return true; }
  // of all still closed the one with the least left to do: [part, index, how far along 0..1]
  next() { let b = null, least = Infinity; for (const part in LOOKS) LOOKS[part].forEach((l, i) => { if (this.open(part, i)) return; const [k, n] = l[3], left = (BEST.has(k) ? n : n - this.life[k]) * WORK[k]; if (left < least) { least = left; b = [part, i, this.life[k] / n]; } }); return b; }
}
