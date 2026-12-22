// 킥라니 — the course: the real route around 판교역 as a path (lateral x, height y, width) over distance,
// plus the set pieces built along it (나드리육교, 백화점 1층 관통, 화랑공원 산책로).
import * as THREE from 'three';
import * as TX from './tex.js';
import { C, crown, mesh, labelMesh, night, furniture, MODELS, scanned } from './city.js';
import * as HERO from './hero.js';

import { LEN, LEGS } from './pangyo.js';
import { TURN } from './station.js';
import * as TC from './tancheon.js';

// one lap = the real loop drawn from OpenStreetMap (tools/map): 판교역로 -> 카페거리 -> 동판교로 -> 운중천 -> 테크노밸리
// Before it comes the way the ride starts on (js/station.js): from 판교역 exit 1 across the station square, over the 운중천 and the
// 봇들저류지 to the offices, and down 판교역로 to where the loop begins. It lies at the end of the lap, after the loop has come back
// round to the square, so every place on the loop keeps its distance. A ride starts INTRO metres before 0 (START, a negative distance)
export const BACK = 650, INTRO = 830, LOOP = LEN + BACK + INTRO, START = -INTRO;
export const WR = 7.7, WL = -16.8, MX = -34, MALL_FRONT = -23, MALL_BACK = -50;
const smooth = t => t * t * (3 - 2 * t);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export let COURSE;
/* ---------------- segments ---------------- */
// kind: road | curb (road <-> sidewalk) | walk | ramp | deck | door | mall | cross | park
// bR/bL: the path crosses that side's sidewalk -> no street furniture there. onR/onL: riding on that sidewalk.
export const SEGS = []; let D = 0;
function seg(len, kind, x1, y1, hw, vmax, o = {}) {
  const p = SEGS[SEGS.length - 1];
  SEGS.push({ d0: D, d1: D + len, kind, x0: p ? p.x1 : 0, y0: p ? p.y1 : 0, x1, y1, hw, vmax, ...o }); D += len;
}
// the opening, around 판교역 on the real 판교역로: sidewalk, the footbridge to the east side, through the department store, back to the road
seg(190, 'road', 0, 0, 4, 99);
seg(50, 'curb', WR, .16, 2.6, 24, { bR: 1, hint: '인도로 올라갑니다' });
seg(90, 'walk', WR, .16, 2.4, 22, { onR: 1 });
seg(60, 'ramp', WR, 6.8, 1.5, 20, { bR: 1, bridge: 1, hint: '나드리육교 진입' });
seg(60, 'deck', WL, 6.8, 1.5, 20, { bR: 1, bL: 1, bridge: 1 });
seg(60, 'ramp', WL, .16, 1.5, 20, { bL: 1, bridge: 1 });
seg(15, 'walk', WL, .16, 2.4, 22, { onL: 1 });
seg(40, 'door', MX, .16, 2.2, 18, { bL: 1, mall: 1, hint: '백화점 정문 진입' });
seg(180, 'mall', MX, .16, 4.5, 18, { bL: 1, mall: 1, indoor: 1 });
seg(40, 'door', WL, .16, 2.2, 18, { bL: 1, mall: 1 });
seg(20, 'walk', WL, .16, 2.4, 22, { onL: 1 });
seg(60, 'cross', 0, 0, 2.6, 22, { bL: 1, cross: 1, hint: '횡단보도 건너 차도 합류' });
export let CAFE = null;
// the way down the cafe street, q metres into it: beside the houses on the right, over the stream to the left, back again; and the height of its paving
export const CAFE_Y = .5;
const cafeEase = (q, a, b) => smooth(clamp((q - a) / (b - a), 0, 1));
export const cafeRight = d => { const q = d - CAFE.d0; return 1 - cafeEase(q, 136, 178) + cafeEase(q, 266, 308); };   // 1: it runs on the right of the stream, 0: on the left
export const cafeX = d => { const q = d - CAFE.d0, L = CAFE.d1 - CAFE.d0, e = cafeEase(q, 0, 34) * cafeEase(L - q, 0, 40); return e * (-3 + 7.2 * cafeRight(d) + .4 * Math.sin(q / 17)); };
export const cafeY = d => CAFE_Y * cafeEase(d - CAFE.d0, 0, 10) * cafeEase(CAFE.d1 - d, 0, 10);
// the rest follows the real legs: the cafe street on its sidewalk, the stream trail off the road, roads in between
for (const lg of LEGS) {
  if (lg.d1 <= D) continue;
  if (lg.kind === 'cafe') {
    if (lg.d0 > D) seg(lg.d0 - D, 'road', 0, 0, 4, 99);
    // a street for people on foot, paved from house to house (js/promenade.js): the way winds down it beside the stream (CAFE)
    CAFE = { d0: D, d1: lg.d1 };
    seg(50, 'curb', WR, .16, 3.2, 24, { bR: 1, cafe: 1, hint: '카페거리 보행로 진입' });
    seg(lg.d1 - D - 50, 'walk', WR, .16, 3.2, 22, { onR: 1, cafe: 1 });
    seg(50, 'curb', 0, 0, 3.2, 24, { bR: 1, cafe: 1 });
  } else if (lg.kind === 'park') {
    if (lg.d0 > D) seg(lg.d0 - D, 'road', 0, 0, 4, 99);
    seg(50, 'curb', WR, .16, 2.6, 24, { bR: 1, hint: '운중천 산책로 진입' });
    seg(50, 'park', 24, .06, 2, 22, { bR: 1, park: 1 });
    seg(lg.d1 - D - 50, 'park', 24, .06, 2, 22, { park: 1, wig: 1 });
    seg(50, 'park', WR, .16, 2, 22, { bR: 1, park: 1 });
    seg(50, 'curb', 0, 0, 2.6, 24, { bR: 1 });
  }
}
if (D < LEN) seg(LEN - D, 'road', 0, 0, 4, 99);
// back to the station, then the square (pl: a paved slab laid over the road, js/plaza.js), the two streets across it, the bridge, the
// boardwalk over the pond, the offices' pavement and the road. S(s): the distance of a place s metres past exit 1
export const SLAB = .6, S = s => LOOP - INTRO + s;
{
  const to = (s, kind, x, y, hw, vmax, o) => seg(S(s) - D, kind, x, y, hw, vmax, o), pl = { pl: 1, bR: 1, bL: 1 }, wet = { ...pl, deck: 1, col: '#4aa3df' };
  to(-178, 'road', 0, 0, 4, 99); to(-150, 'road', 0, 0, 4, 99, { bR: 1, bL: 1 });   // the street across, where the cars leave
  to(-138, 'walk', 0, SLAB, 3.4, 24, { ...pl, edge: 1, hint: '판교역 광장 진입' });
  to(326, 'walk', 0, SLAB, 3.4, 24, pl);
  to(352, 'walk', 0, 1.7, 2.6, 24, { ...wet, hint: '운중천 보행교' }); to(396, 'walk', 0, 1.7, 2.6, 24, wet);
  to(420, 'walk', 0, 1.05, 2.6, 24, { ...wet, hint: '저류지 데크길' }); to(486, 'walk', 0, 1.05, 2.4, 24, wet);
  to(496, 'walk', 0, SLAB, 3, 24, { ...pl, col: '#2e9b57' }); to(TURN + 1, 'walk', 0, 0, 3.4, 24, { ...pl, edge: 1 });
  to(546, 'curb', WR, .16, 2.6, 24, { bR: 1, hint: '사옥 앞 인도로' });
  to(650, 'walk', WR, .16, 2.4, 22, { onR: 1 });
  to(700, 'curb', 0, 0, 2.6, 24, { bR: 1 });
  seg(LOOP - D, 'road', 0, 0, 4, 99);
}
export const PLAZA = { d0: S(-150), d1: S(TURN + 1) };
// on the square's slab, or within m metres of it (there is no road there)
export const inPlaza = (d, m = 0) => { if (COURSE !== 'pangyo') return false; const w = ((d % LOOP) + LOOP) % LOOP; return w > PLAZA.d0 - m && w < PLAZA.d1 + m; };

const legAt = k => LEGS.find(l => l.kind === k).d0;
export const ZONES = [
  { name: '판교역로', sub: '운중천을 건너 판교역 방면', at: 0, kind: 'tech' },
  { name: '판교역', sub: '판교역로 160 · 신분당선 · 경강선', at: 100, kind: 'station' },
  { name: '나드리육교', sub: '판교역로를 건너는 보행육교', at: 330, kind: 'station' },
  { name: '판교 백화점', sub: '1층 아트리움 관통 · 쇼핑객 주의', at: 525, kind: 'station' },
  { name: '판교역로 횡단', sub: '횡단보도 건너 차도 합류', at: 805, kind: 'station' },
  { name: '백현동', sub: '판교역로 남쪽 · 주택가', at: 1150, kind: 'station' },
  { name: '백현동 카페거리', sub: '보행자 거리 · 개울을 끼고', at: legAt('cafe'), kind: 'cafe', gantry: 1 },
  { name: '동판교로', sub: '아파트 단지 사이 대로', at: LEGS.find(l => l.name === '동판교로').d0 + 50, kind: 'station', gantry: 1 },
  { name: '운중천 산책로', sub: '고라니 출몰 지역', at: legAt('park'), kind: 'park', gantry: 1 },
  { name: '판교테크노밸리', sub: '분당내곡로 · IT 캠퍼스', at: LEGS.find(l => l.name === '분당내곡로').d0 + 50, kind: 'tech', gantry: 1 },
  { name: '판교로', sub: '테크노밸리 북쪽 대로', at: LEGS.find(l => l.name === '판교로').d0, kind: 'tech' },
  { name: '판교역로 북', sub: '운중천 다리 건너 출발점으로', at: LEGS.find(l => l.name === '판교역로 북').d0, kind: 'tech' },
  { name: '판교역 방면', sub: '판교역로 남쪽 · 광장으로', at: LEN, kind: 'station' },
  { name: '판교역 광장', sub: '판교역 1번 출구 · 신분당선 · 경강선', at: S(-150), kind: 'plaza' },
  { name: '봇들저류지공원', sub: '운중천 다리 건너 저류지 데크길', at: S(312), kind: 'plaza' },
  { name: '테크노밸리 사옥 앞', sub: '저류지 앞 유리 사옥 · 인도 주행', at: S(TURN + 1), kind: 'tech' }
];
function ZONES_P() { return ZONES.slice(); }

/* ---------------- path sampling (1 m tables) ---------------- */
// one table set per corridor: the 판교 loop (built now) and the 탄천 trail (built the first time it is ridden, setCourse)
function tables(segs, N, xAt) {
  const AX = new Float32Array(N + 2), AY = new Float32Array(N + 2), AH0 = new Float32Array(N + 2), AH = new Float32Array(N + 2), AI = new Uint8Array(N + 2);
  segs.forEach((s, k) => {
    for (let i = s.d0; i < s.d1; i++) {
      const t = (i - s.d0) / (s.d1 - s.d0), e = smooth(t);
      let x = s.x0 + (s.x1 - s.x0) * e;
      if (s.wig) { const q = i - s.d0, env = Math.min(1, q / 80, (s.d1 - i) / 80); x += (7 * Math.sin(q / 42) + 2.5 * Math.sin(q / 17 + 1)) * env; }
      if (xAt) x += xAt(i);
      if (s.cafe) x = cafeX(i);
      AX[i] = x; AY[i] = s.cafe ? cafeY(i) : s.y0 + (s.y1 - s.y0) * e; AH0[i] = s.hw; AI[i] = k;
    }
  });
  for (let i = 0; i < N; i++) { let a = 0; for (let k = -12; k <= 12; k++) a += AH0[(i + k + N) % N]; AH[i] = a / 25; }
  for (const A of [AX, AY, AH]) { A[N] = A[0]; A[N + 1] = A[1]; } AI[N] = AI[0]; AI[N + 1] = AI[1];
  return { N, AX, AY, AH, AI, segs };
}
const PT = tables(SEGS, LOOP); let T = PT;
export const wrap = d => ((d % T.N) + T.N) % T.N;
const sampler = k => d => { const A = T[k], m = wrap(d), i = Math.floor(m), f = m - i; return A[i] + (A[i + 1] - A[i]) * f; };
export const px = sampler('AX'), py = sampler('AY'), phw = sampler('AH');
export const segAt = d => T.segs[T.AI[Math.floor(wrap(d))]];
// where the way through the cafe street ran while that was still a road (on its right pavement), and how wide: what is set out there is
// still thrown for that way, so that every seed keeps its traffic; js/promenade.js then moves it onto the way as it is now
export const inCafe = (d, m = 0) => { if (COURSE !== 'pangyo') return false; const w = wrap(d); return w >= CAFE.d0 - m && w < CAFE.d1 + m; };
export const wasX = d => { if (!inCafe(d)) return px(d); const w = wrap(d); return WR * smooth(clamp((w - CAFE.d0) / 50, 0, 1)) * smooth(clamp((CAFE.d1 - w) / 50, 0, 1)); };
export const wasHw = d => { if (!inCafe(d)) return phw(d); const w = wrap(d), q = Math.min(w - CAFE.d0, CAFE.d1 - w) - 50; return 2.4 + .2 * clamp((12 - q) / 25, 0, 1); };
/* ---------------- the 탄천 trail (js/tancheon.js): a straight bike path along the bank, its real sway kept small ---------------- */
// kind 'trail': no road, no sidewalks. Where the 운중천 runs in across the bank the trail crosses it (stones: only on the stepping-stone mission)
export const TAN = { LEN: TC.LEN, W: TC.WATER, HW: 2.4 };
let TT = null; const PZ = ZONES_P();
function tanTables() {
  const segs = [{ d0: 0, d1: TC.LEN + 1, kind: 'trail', x0: 0, y0: 0, x1: 0, y1: 0, hw: TAN.HW, vmax: 99, trail: 1 }];
  const w = TC.WOBBLE, xAt = i => { const f = i / 20, j = Math.min(w.length - 2, Math.floor(f)), u = Math.min(1, f - j); return w[j] + (w[j + 1] - w[j]) * u; };
  return tables(segs, TC.LEN + 1, i => -TAN.W * xAt(i));
}
const TZONES = (() => {
  const z = [{ name: '탄천 산책로', sub: '백현교에서 사송교까지 · 자전거길', at: 0, kind: 'river' }];
  for (const [a, , kind, name] of TC.BRIDGES) if (name) z.push({ name, sub: kind === 'road' ? '머리 위 다리 · 부스트 체인' : '보행교', at: Math.max(0, Math.round(a) - 60), kind: 'river' });
  for (const [d, name] of TC.CONF) if (name === '운중천') z.push({ name: '운중천 합류부', sub: '운중천이 탄천으로', at: d - 80, kind: 'river' });
  return z.sort((a, b) => a.at - b.at).slice(0, 12);
})();
COURSE = 'pangyo';   // the corridor being ridden
// switch the corridor everything samples: 'pangyo' (the loop) or 'tancheon' (the trail). ZONES keeps its identity, its entries swap
export function setCourse(k) {
  if (k === COURSE) return;
  COURSE = k;
  if (k === 'tancheon') { T = TT || (TT = tanTables()); ZONES.length = 0; ZONES.push(...TZONES); }
  else { T = PT; ZONES.length = 0; ZONES.push(...PZ); }
}
export const slopeX = d => (px(d + 1.5) - px(d - 1.5)) / 3;
export const slopeY = d => (py(d + 1.5) - py(d - 1.5)) / 3;
export function vmaxAhead(d, span = 40) { let v = 99; for (let k = 0; k <= span; k += 6) v = Math.min(v, segAt(d + k).vmax); return v; }
export function hintAt(d) {
  const s = segAt(d), m = wrap(d);
  for (let k = 10; k <= 170; k += 10) { const t = segAt(d + k); if (t !== s && t.hint) return { txt: t.hint, m: Math.max(0, Math.round(((t.d0 - m) % T.N + T.N) % T.N)) }; }
  return null;
}
// oncoming cars spawned now would meet the player within ~380 m: none if a crossing is coming
export function crossNear(d) { for (let k = 0; k <= 400; k += 20) if (segAt(d + k).cross) return true; return false; }
export const onRoad = d => { const k = segAt(d).kind; return k === 'road'; };
export function blocked(side, d) { const s = segAt(d); return side > 0 ? !!s.bR : !!s.bL; }
export function riding(side, d) { const s = segAt(d); return side > 0 ? !!(s.onR || s.bR) : !!(s.onL || s.bL); }
// building lots reserved by set pieces (the department store occupies the left lots)
export const CAFE_AT = 290; // landmark cafe on the right walk
const SG = k => SEGS.find(s => s.kind === k);
const LOTS = [{ side: -1, d0: SG('door').d0 - 20, d1: SG('cross').d0 + 25 }, { side: 1, d0: CAFE_AT - 10, d1: CAFE_AT + 10 },
  { side: 1, d0: PLAZA.d0 - 24, d1: S(646) }, { side: -1, d0: PLAZA.d0 - 24, d1: S(530) }];   // the square, the park and the offices (js/plaza.js)
export function lotFree(side, d0, d1) {
  for (const l of LOTS) { if (l.side !== side) continue; const a = wrap(d0), b = a + (d1 - d0); if (b > l.d0 && a < l.d1) return false; }
  return true;
}
const crossAt = (xw, a, b) => { for (let d = a; d < b; d += .25) if ((px(d) - xw) * (px(d + .25) - xw) <= 0) return d; return (a + b) / 2; };
const mallSeg = SEGS.filter(s => s.mall);
export const MALL = { in: crossAt(MALL_FRONT, mallSeg[0].d0, mallSeg[0].d1), out: crossAt(MALL_FRONT, mallSeg[2].d0, mallSeg[2].d1) };
MALL.b0 = Math.floor(MALL.in - 12); MALL.b1 = Math.ceil(MALL.out + 12);

/* ---------------- materials ---------------- */
const M = {};
export function initCourse(tex) {
  const cl = (t, rep) => { const c = t.clone(); if (t.image) c.needsUpdate = true; else t.userData.clones.push(c); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rep[0], rep[1]); return c; };
  const pv = k => cl(tex.pavers[k], [1, 1]);
  M.deck = new THREE.MeshStandardMaterial({ map: pv('map'), normalMap: pv('normalMap'), roughnessMap: pv('roughnessMap'), color: 0xc9c2b8 });
  M.pave = new THREE.MeshStandardMaterial({ map: pv('map'), normalMap: pv('normalMap'), roughnessMap: pv('roughnessMap'), color: 0xd8d4cc, polygonOffset: true, polygonOffsetFactor: -1 });
  M.park = new THREE.MeshStandardMaterial({ map: pv('map'), normalMap: pv('normalMap'), roughnessMap: pv('roughnessMap'), color: 0xc9a98a, polygonOffset: true, polygonOffsetFactor: -1 });
  M.fascia = new THREE.MeshStandardMaterial({ color: 0xe4e2dc, roughness: .5, metalness: .1, side: THREE.DoubleSide });
  M.edge = new THREE.MeshStandardMaterial({ color: 0xa9a49a, roughness: .85, side: THREE.DoubleSide });
  M.rail = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: .25, metalness: .9, side: THREE.DoubleSide });
  M.led = new THREE.MeshStandardMaterial({ color: 0x113344, emissive: 0x6fe8ff, emissiveIntensity: .6, side: THREE.DoubleSide }); night.signs.push(M.led);
  M.pier = new THREE.MeshStandardMaterial({ color: 0xd2cfc8, roughness: .6 });
  // department store interior
  const ft = TX.canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9e4dc'; g.fillRect(0, 0, w, h);
    const r = TX.rng(7);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = 228 + Math.floor(r() * 14); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x * 128 + 1, y * 128 + 1, 126, 126);
      g.strokeStyle = 'rgba(150,140,130,.25)'; g.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { g.beginPath(); let px0 = x * 128 + r() * 128, py0 = y * 128; g.moveTo(px0, py0); for (let s = 0; s < 6; s++) { px0 += (r() - .5) * 40; py0 += 22; g.lineTo(px0, py0); } g.stroke(); }
    }
    g.fillStyle = '#b8b0a4'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 1, 0, 2, h); g.fillRect(0, i * 128 - 1, w, 2); }
  }, { repeat: 1 });
  ft.repeat.set(27 / 4.8, (MALL.b1 - MALL.b0) / 4.8);
  M.floor = new THREE.MeshStandardMaterial({ map: ft, color: 0x8d8579, roughness: .25, metalness: .05, envMapIntensity: .7 });
  const ct = TX.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff8e8'; for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 124, w, 8);
  }, { repeat: 1 });
  const cte = TX.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { const gr = g.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#ffe8c0'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 20, y - 20, 40, 40); }
    g.fillStyle = '#ddd'; g.fillRect(0, 124, w, 8);
  }, { repeat: 1, linear: false });
  for (const t of [ct, cte]) t.repeat.set(3, (MALL.b1 - MALL.b0) / 6);
  M.ceil = new THREE.MeshStandardMaterial({ map: ct, color: 0x7d7973, emissiveMap: cte, emissive: 0xffffff, emissiveIntensity: .3, roughness: .8, side: THREE.DoubleSide });
  M.wall = new THREE.MeshStandardMaterial({ color: 0xa79d90, roughness: .7, side: THREE.DoubleSide });
  // cladding for the store's blank end / back walls: stone panels, a dark plinth and a clerestory strip
  const et = TX.canvasTex(512, 512, (g, w, h) => {
    const r = TX.rng(21); g.fillStyle = '#b9ad9c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const v = 168 + Math.floor(r() * 26); g.fillStyle = `rgb(${v + 12},${v + 2},${v - 14})`; g.fillRect(x * 128 + 2, 60 + y * 66 + 2, 124, 62); }
    g.fillStyle = '#2b3138'; g.fillRect(0, 0, w, 60); g.fillStyle = '#8fb4c8'; for (let x = 0; x < 8; x++) g.fillRect(x * 64 + 4, 10, 56, 40);
    g.fillStyle = '#3a3f46'; g.fillRect(0, 456, w, 56);
  }, { repeat: 1 });
  M.ext = new THREE.MeshStandardMaterial({ map: et, color: 0xb4b0aa, roughness: .75, side: THREE.DoubleSide });
  M.extL = M.ext.clone(); M.extL.map = et.clone(); M.extL.map.needsUpdate = true; M.extL.map.repeat.set(Math.round((MALL.b1 - MALL.b0) / 9), 1); et.repeat.set(3, 1);
  M.white = new THREE.MeshStandardMaterial({ color: 0xc9c4bb, roughness: .35 });
  M.glassDoor = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ee, roughness: .05, transparent: true, opacity: .28, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: .4, metalness: .7 });
  M.lantern = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe2a8, emissiveIntensity: .2, roughness: .4 }); night.mats.push(M.lantern); M.lantern.userData.lamp = 0;
  M.mlight = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d8, emissiveIntensity: .5, roughness: .5 });
  M.post = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .5, metalness: .6 });
  M.timber = new THREE.MeshStandardMaterial({ color: 0x7a3b2a, roughness: .7 });
  M.dancheong = new THREE.MeshStandardMaterial({ color: 0x2f6b55, roughness: .6 });
  M.tile = new THREE.MeshStandardMaterial({ color: 0x3d4246, roughness: .55, metalness: .2, flatShading: true });
  M.rim = new THREE.MeshStandardMaterial({ color: 0x9d968b, roughness: .9 });
  M.kiosk = new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: .3, metalness: .1 });
  M.pot = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: .35, metalness: .5 });
}
export const lanternMat = () => M.lantern;

/* ---------------- geometry helpers ---------------- */
// a strip following the path between lateral offsets a..b (+ = right of travel), heights relative to the path
function band(A, d0, d1, step, a, b, ya, yb, tile = 4, uw = 1) {
  const pos = [], uv = [], idx = []; let n = 0;
  for (let d = d0; ; d += step) {
    const dd = Math.min(d, d1), x = px(dd), y = py(dd), sx = slopeX(dd), l = Math.hypot(1, sx), rx = 1 / l, rz = sx / l, z = -(dd - A);
    pos.push(x + rx * a, y + ya(dd), z + rz * a, x + rx * b, y + yb(dd), z + rz * b);
    const v = (dd - d0) / tile; uv.push(0, v, uw, v);
    if (n) { const i = n * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); }
    n++; if (dd >= d1) break;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const k = v => () => v;
const at = (A, d, off = 0) => { const sx = slopeX(d), l = Math.hypot(1, sx); return new THREE.Vector3(px(d) + off / l, py(d), -(d - A) + off * sx / l); };
const yawAt = d => -Math.atan(slopeX(d));

/* ---------------- 나드리육교: ramp up along the sidewalk, diagonal deck over 판교역로, ramp down ---------------- */
export function bridge() {
  const ss = SEGS.filter(s => s.bridge), d0 = ss[0].d0 - 2, d1 = ss[ss.length - 1].d1 + 2, A = d0, W = 2.0;
  const g = new THREE.Group(); g.userData.own = 1; g.userData.span = d1 - d0;
  const add = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  add(band(A, d0, d1, 1.5, -W, W, k(.012), k(.012), 2.2, 2 * W / 2.2), M.deck);
  for (const s of [-1, 1]) {
    add(band(A, d0, d1, 1.5, s * W, s * W, k(.012), k(-.55)), M.fascia);
    add(band(A, d0, d1, 1.5, s * (W - .06), s * (W - .06), k(.05), k(1.15)), C.glass, false).renderOrder = 3;
    add(band(A, d0, d1, 1.5, s * (W - .14), s * (W + .02), k(1.15), k(1.15)), M.rail);
    add(band(A, d0, d1, 1.5, s * (W - .14), s * (W - .14), k(1.06), k(1.15)), M.rail);
    add(band(A, d0, d1, 1.5, s * (W - .12), s * (W - .12), k(.1), k(.16)), M.led, false);
    for (let d = d0 + 1; d < d1; d += 2.5) { const p = at(A, d, s * (W - .06)); const m = mesh(G.post, M.rail, p.x, p.y + .6, p.z, false); m.rotation.y = yawAt(d); g.add(m); }
  }
  add(band(A, d0, d1, 1.5, -W, W, k(-.55), k(-.55)), M.fascia);
  // piers under the ramps (sidewalk / grass) and one in the median of 판교역로
  for (let d = d0 + 10; d < d1; d += 11) {
    const p = at(A, d); if (p.y < 1.6) continue;
    if (p.x > -14 && p.x < 5.2) continue;
    pier(g, p, d);
  }
  { const dm = crossAt(-4.5, ss[1].d0, ss[1].d1); pier(g, at(A, dm), dm); }
  // name boards on the fascia facing the traffic on 판교역로
  for (const xs of [0.5, -9]) {
    const dm = crossAt(xs, ss[1].d0, ss[1].d1), sx = slopeX(dm), l = Math.hypot(1, sx), p = at(A, dm, -W - .03);
    const lb = labelMesh('나드리육교', 5.2, .9, '#16794a', '#ffffff', null, true, '#ffffff'); lb.position.set(p.x, p.y - .3, p.z);
    lb.rotation.y = Math.atan2(-1 / l, -sx / l); g.add(lb);
    const lb2 = labelMesh('나드리육교', 5.2, .9, '#16794a', '#ffffff', null, true, '#ffffff'); const p2 = at(A, dm, W + .03); lb2.position.set(p2.x, p2.y - .3, p2.z);
    lb2.rotation.y = Math.atan2(1 / l, sx / l); g.add(lb2);
  }
  return { g, d0 };
}
const G = {
  get post() { return this._p || (this._p = new THREE.BoxGeometry(.07, 1.2, .07)); },
  get pier() { return this._pi || (this._pi = new THREE.CylinderGeometry(.42, .5, 1, 18).translate(0, .5, 0)); },
  get cap() { return this._c || (this._c = new THREE.BoxGeometry(4.6, .5, 1.1)); }
};
function pier(g, p, d) {
  const h = p.y - .55 - .5, m = mesh(G.pier, M.pier, p.x, 0, p.z); m.scale.y = h; g.add(m);
  const c = mesh(G.cap, M.pier, p.x, p.y - .8, p.z); c.rotation.y = yawAt(d); g.add(c);
}

/* ---------------- department store: glass front on 판교역로, sliding doors, two-storey atrium ---------------- */
export function mallPiece() {
  const b0 = MALL.b0, b1 = MALL.b1, A = b0 - 24, L = b1 - b0, zc = -((b0 + b1) / 2 - A), z = d => -(d - A);
  const g = new THREE.Group(); g.userData.own = 1; g.userData.span = b1 + 24 - A;
  const H = 14, X0 = MALL_FRONT, X1 = MALL_BACK, W = X0 - X1;
  // approach paving across the grass to each door
  const ds = SEGS.filter(s => s.kind === 'door');
  for (const s of ds) { const o = new THREE.Mesh(band(A, s.d0, s.d1, 1.5, -3, 3, k(.008), k(.008), 2.2, 6 / 2.2), M.pave); o.receiveShadow = true; g.add(o); }
  // floor / ceiling / skylight / roof
  const fl = mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), M.floor, (X0 + X1) / 2, .165, zc, false, true); g.add(fl);
  const cw = [[X1, -38], [-30, X0]];
  for (const [a, b] of cw) {
    g.add(mesh(new THREE.PlaneGeometry(b - a, L).rotateX(Math.PI / 2), M.ceil, (a + b) / 2, H - .5, zc, false, false));
    g.add(mesh(new THREE.BoxGeometry(b - a, .6, L), M.wall, (a + b) / 2, H + .1, zc));
  }
  g.add(mesh(new THREE.PlaneGeometry(8, L).rotateX(Math.PI / 2), C.glass, -34, H + .2, zc, false, false));
  for (let d = b0; d <= b1; d += 4) g.add(mesh(new THREE.BoxGeometry(8, .18, .14), M.dark, -34, H + .1, z(d), false));
  g.add(mesh(new THREE.BoxGeometry(.2, .3, L), M.dark, -38, H + .1, zc, false)); g.add(mesh(new THREE.BoxGeometry(.2, .3, L), M.dark, -30, H + .1, zc, false));
  // back + end walls
  g.add(mesh(new THREE.PlaneGeometry(L, H + .4).rotateY(Math.PI / 2), M.extL, X1, H / 2, zc));
  for (const d of [b0, b1]) g.add(mesh(new THREE.PlaneGeometry(W, H + .4), M.ext, (X0 + X1) / 2, H / 2, z(d)));
  // front glass wall with openings at the doors
  const ops = [MALL.in, MALL.out].map(d => [d - 8, d + 8]);
  const runs = [[b0, ops[0][0]], [ops[0][1], ops[1][0]], [ops[1][1], b1]];
  for (const [a, b] of runs) {
    const gl = mesh(new THREE.PlaneGeometry(b - a, H).rotateY(Math.PI / 2), C.glass, X0, H / 2, z((a + b) / 2), false, false); gl.renderOrder = 3; g.add(gl);
    g.add(mesh(new THREE.BoxGeometry(.5, .6, b - a), M.wall, X0, .3, z((a + b) / 2)));
  }
  for (const [a, b] of ops) { const gl = mesh(new THREE.PlaneGeometry(b - a, H - 7.2).rotateY(Math.PI / 2), C.glass, X0, 7.2 + (H - 7.2) / 2, z((a + b) / 2), false, false); gl.renderOrder = 3; g.add(gl); }
  for (let d = b0; d <= b1; d += 3) { const inOp = ops.some(([a, b]) => d > a - .5 && d < b + .5); g.add(mesh(new THREE.BoxGeometry(.16, inOp ? H - 7.2 : H, .12), M.dark, X0, inOp ? 7.2 + (H - 7.2) / 2 : H / 2, z(d), false)); }
  for (const y of [7.1, 10.5, H]) g.add(mesh(new THREE.BoxGeometry(.18, .2, L), M.dark, X0 + .02, y, zc, false));
  // canopies, portals, sliding doors and the facade sign
  const doors = [];
  for (const [i, [a, b]] of ops.entries()) {
    const c = (a + b) / 2;
    g.add(mesh(new THREE.BoxGeometry(5, .35, 20), M.white, X0 + 2.2, 7.4, z(c)));
    g.add(mesh(new THREE.BoxGeometry(4.8, .06, 19.6), M.mlight, X0 + 2.2, 7.21, z(c), false));
    for (const e of [a, b]) g.add(mesh(new THREE.BoxGeometry(.7, 7.2, .7), M.white, X0, 3.6, z(e)));
    g.add(mesh(new THREE.BoxGeometry(.7, .5, b - a + .7), M.white, X0, 7.0, z(c)));
    for (const sgn of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(X0 + .25 * (i ? 1 : 1), 0, z(c + sgn * 4));
      p.add(mesh(new THREE.PlaneGeometry(7.8, 6.6).rotateY(Math.PI / 2), M.glassDoor, 0, 3.4, 0, false, false));
      p.add(mesh(new THREE.BoxGeometry(.12, 6.7, .12), M.dark, 0, 3.4, sgn * 3.9, false)); p.add(mesh(new THREE.BoxGeometry(.12, .12, 7.8), M.dark, 0, 6.7, 0, false));
      p.children[0].renderOrder = 4; g.add(p); doors.push({ p, d: c, s: sgn, z0: p.position.z });
    }
    const sg = labelMesh('PANGYO 백화점', 9, 1.6, '#f7f3ea', '#1d3c34', null, true); sg.position.set(X0 + .5, 8.9, z(c)); sg.rotation.y = Math.PI / 2; g.add(sg);
  }
  g.userData.tick = dist => {
    for (const o of doors) { const e = smooth(clamp(1 - (Math.abs(((dist - o.d) % LOOP + LOOP * 1.5) % LOOP - LOOP / 2) - 6) / 34, 0, 1)); o.p.position.z = o.z0 - o.s * e * 7.6; }
  };
  // shop units on two floors along both sides of the atrium: the frames and bare rooms merge into the store,
  // the fittings of each unit are only drawn close by. The road side is backed by window posters.
  const fit = [], kinds = HERO.BAY_TYPES; let si = Math.floor(Math.random() * kinds.length), pi = Math.floor(Math.random() * 8);
  for (let d = b0 + 1; d + 12 <= b1; d += 12.5) {
    const c = d + 6, nearDoor = ops.some(([a, b]) => c > a - 7 && c < b + 7);
    for (const [x, ry, deep] of [[-43.4, Math.PI / 2, true], [-25.2, -Math.PI / 2, false]]) {
      for (const y of [.17, 6.86]) {
        if (!deep && y < 6 && nearDoor) continue;
        const kind = kinds[si++ % kinds.length], t = HERO.mallBay(kind, deep), S = t.spec, name = S.names[(si >> 1) % S.names.length];
        for (const k of ['flat', 'inner']) { const m = mesh(t.shell[k], k === 'flat' ? HERO.mats.flat : HERO.mats.innerMall, x, y, z(c), false, k === 'flat'); m.rotation.y = ry; g.add(m); }
        const lod = new THREE.LOD(), dm = new THREE.Mesh(t.detail.inner, HERO.mats.innerMall); lod.addLevel(dm, 0); lod.addLevel(new THREE.Object3D(), 62);
        lod.position.set(x, y, z(c)); lod.rotation.y = ry; g.add(lod); fit.push(lod);
        const sg = labelMesh(name, 5.2, .72, S.sign[0], S.sign[1], null, true); sg.position.set(x + (deep ? .1 : -.1), y + (HERO.BAY.H + HERO.BAY.head) / 2, z(c)); sg.rotation.y = ry; g.add(sg);
        if (!deep) for (const o of [-2.9, 2.9]) { const m = mesh(G2('wpost', () => new THREE.PlaneGeometry(2.7, 4.05)), C.posters[pi++ % C.posters.length], X0 - .14, y + 2.45, z(c + o), false, false); m.rotation.y = Math.PI / 2; g.add(m); }
      }
    }
  }
  for (const x of [-43.5, -25.1]) { g.add(mesh(new THREE.BoxGeometry(.3, 1, L), M.wall, x, 6.4, zc, false)); g.add(mesh(new THREE.BoxGeometry(.3, 1.3, L), M.wall, x, H - 1.2, zc, false)); }
  // upper-floor balconies with glass balustrades, columns
  for (const [a, b] of [[-43.4, -39.8], [-28.4, -25.2]]) {
    g.add(mesh(new THREE.BoxGeometry(b - a, .5, L), M.white, (a + b) / 2, 6.6, zc));
    g.add(mesh(new THREE.BoxGeometry(b - a, .04, L), M.mlight, (a + b) / 2, 6.33, zc, false));
    const e = a < -35 ? b : a;
    const rl = mesh(new THREE.PlaneGeometry(L, 1.1).rotateY(Math.PI / 2), C.glass, e, 7.4, zc, false, false); rl.renderOrder = 3; g.add(rl);
    g.add(mesh(new THREE.BoxGeometry(.1, .08, L), M.rail, e, 7.95, zc, false));
  }
  for (let d = b0 + 8; d < b1; d += 16) for (const x of [-40.6, -27.6]) if (![-8, -4, 0, 4, 8].some(o => Math.abs(px(d + o) - x) < 3.6)) g.add(mesh(G2('mcol', () => new THREE.CylinderGeometry(.42, .42, H, 20).translate(0, H / 2, 0)), M.white, x, 0, z(d)));
  g.userData.keep = [...doors.map(o => o.p), ...fit];
  // hanging banners over the atrium
  for (let d = b0 + 30; d < b1 - 20; d += 38) for (const x of [-37.4, -30.6]) { const m = mesh(G2('ban', () => new THREE.PlaneGeometry(2.3, 4.6)), pick(C.posters), x, 9.6, z(d), false, false); m.rotation.y = x < -34 ? Math.PI / 2 : -Math.PI / 2; g.add(m); }
  return { g, d0: A };
}
const GC = {}; const G2 = (k2, f) => GC[k2] || (GC[k2] = (() => { const x = f(); x.userData.shared = 1; return x; })());

/* ---------------- 화랑공원 path chunk: ribbon, kerbs, lanterns, benches ---------------- */
export function parkChunk(d0, d1) {
  const A = d0, g = new THREE.Group(); g.userData.own = 1; g.userData.span = d1 - d0; const W = 2.6;
  const add = (geo, m, cast = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  add(band(A, d0, d1, 2, -W, W, k(.012), k(.012), 2.2, 2 * W / 2.2), M.park);
  for (const s of [-1, 1]) { add(band(A, d0, d1, 2, s * W, s * W, k(-.05), k(.09)), M.edge); add(band(A, d0, d1, 2, s * W, s * (W + .18), k(.09), k(.09)), M.edge); }
  let flip = Math.random() < .5 ? 1 : -1;
  for (let d = d0 + 6; d < d1; d += 24) {
    flip = -flip; const p = at(A, d, flip * 3.4), y = yawAt(d);
    const l = new THREE.Group(); l.position.copy(p);
    l.add(mesh(G2('ppost', () => new THREE.CylinderGeometry(.06, .08, 3.6, 10).translate(0, 1.8, 0)), M.post));
    l.add(mesh(G2('plan', () => new THREE.BoxGeometry(.34, .5, .34)), M.lantern, 0, 3.75, 0, false));
    l.add(mesh(G2('pcap', () => new THREE.ConeGeometry(.32, .22, 4).rotateY(Math.PI / 4)), M.post, 0, 4.1, 0, false));
    const gl = new THREE.Sprite(C.glowMat); gl.scale.set(2.6, 2.6, 1); gl.position.y = 3.75; l.add(gl);
    g.add(l);
    if (Math.random() < .55) { const b = furniture('bench', 0, -flip); const q = at(A, d + 9, -flip * 3.6); b.position.set(q.x, q.y - .16 + .06, q.z); b.rotation.y = y; g.add(b); }
  }
  return { g, d0: A };
}
// pond + 정자 (pavilion) beside the park path
export const pondX = dc => Math.max(px(dc - 30), px(dc), px(dc + 30)) + 22;   // the pond's middle, out from the road
export function pondPiece(dc) {
  const A = dc, g = new THREE.Group(); g.userData.own = 1; g.userData.span = 40;
  const cx = pondX(dc); g.userData.pond = { x: cx, rx: 12.3, rz: 30.3 };
  const w = mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), C.water, cx, .05, 0, false); w.scale.set(12, 1, 30); g.add(w);
  const rim = mesh(new THREE.TorusGeometry(1, .04, 6, 64).rotateX(Math.PI / 2), M.rim, cx, .06, 0, false); rim.scale.set(12.2, 1, 30.2); rim.scale.y = 1; g.add(rim);
  for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28; const r = mesh(G2('rock', () => new THREE.IcosahedronGeometry(.6, 0)), M.rim, cx + Math.cos(a) * 12.3, .2, Math.sin(a) * 30.3); r.scale.set(rnd(.6, 1.4), rnd(.4, .8), rnd(.6, 1.4)); g.add(r); }
  // pavilion on the near bank
  const p = new THREE.Group(); p.position.set(cx - 15, 0, -18);
  p.add(mesh(new THREE.BoxGeometry(6.4, .5, 6.4), M.rim, 0, .25, 0));
  for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) p.add(mesh(G2('jpost', () => new THREE.CylinderGeometry(.16, .18, 3, 12).translate(0, 1.5, 0)), M.timber, x, .5, z));
  p.add(mesh(new THREE.BoxGeometry(5.8, .35, 5.8), M.dancheong, 0, 3.55, 0));
  const roof = mesh(new THREE.ConeGeometry(5.4, 2.1, 4, 1).rotateY(Math.PI / 4), M.tile, 0, 4.75, 0); roof.scale.set(1.15, 1, 1.15); p.add(roof);
  p.add(mesh(new THREE.BoxGeometry(5.4, .12, .4), M.timber, 0, 1.2, 0));
  g.add(p);
  return { g, d0: A };
}

/* ---------------- props used as path obstacles ---------------- */
export function kiosk() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.4, 1.0, .9), M.kiosk, 0, .66, 0));
  g.add(mesh(new THREE.BoxGeometry(1.5, .08, 1.0), M.dark, 0, 1.2, 0));
  const s = mesh(new THREE.BoxGeometry(.9, 1.2, .08), M.dark, 0, 1.85, 0); g.add(s);
  const ad = mesh(new THREE.PlaneGeometry(.8, 1.1), pick(C.posters), 0, 1.85, .05, false, false); g.add(ad);
  const ad2 = ad.clone(); ad2.rotation.y = Math.PI; ad2.position.z = -.05; g.add(ad2);
  return g;
}
export function mallPlanter() {
  const g = new THREE.Group();
  if (MODELS.potted) { const p = scanned('potted'); p.scale.setScalar(3.1); p.rotation.y = Math.random() * 6.28; g.add(p); g.userData.baked = 1; return g; }
  g.add(mesh(new THREE.CylinderGeometry(.75, .62, .8, 24), M.pot, 0, .56, 0));
  g.add(mesh(new THREE.CylinderGeometry(.7, .7, .04, 24), C.soil, 0, .95, 0, false));
  const h = new THREE.Mesh(crown(5), C.hedge); h.position.y = 1.45; h.scale.set(.36, .42, .36); h.castShadow = true; g.add(h);
  return g;
}
