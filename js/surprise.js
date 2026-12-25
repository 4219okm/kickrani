/* 킥라니 — a room's surprise: one of its own for each room, on every second visit, so that nobody can be sure of a place. It announces itself 1.6 s before the rider is there (a word, a sound,
   an arrow to the side it comes from), and it always leaves one way that is plainly free, marked by cups. People and animals in it give no points and nobody is thrown about.
   Here: which visits, where, and what lies in the way of it; how it looks is in js/roomshows.js. Pure (tests/unit/surprise.test.mjs) */
import { lineAt } from './roomplan.js';
export const LEAD = 1.6;   // s before the rider is there
// u: where it is met; clear: nothing else stands from there to there on that visit; say: its word, en; own: what js/roomshows.js draws, meant for x (times the side); cups: which side they show;
// rows: what the rooms have anyway: [metres on, kind, x (times the side), opts]
export const SHOWS = {
  offices: { u: 179, clear: [160, 190], say: '손수레 조심!', en: 'Runaway cart!', own: 'cart', x: 1.35, cups: -1.5 },
  bridge: { u: 150, clear: [134, 168], say: '비눗방울이 날아와요!', en: 'Soap bubbles!', own: 'bubbles', x: 0, cups: 0 },
  alley: { u: 160, clear: [151, 169], say: '파라솔이 굴러요!', en: 'Rolling parasol!', own: 'parasol', x: 1.9, cups: -1.6 },
  estate: { u: 24, clear: [16, 31], say: '공이 와요!', en: 'A ball!', own: 'ball', x: 0, cups: 1.6 },
  garage: { mine: 1 },   // a car backs out of its bay: a row of the room's own (opts.show)
  hill: { u: 202, clear: [192, 218], say: '로봇 잔디깎이 탈출!', en: 'Runaway robot mower!', own: 'mower', x: 1.5, cups: -1.6 },
  roofs: { u: 207, clear: [197, 216], say: '빨래가 날려요!', en: 'Flying washing!', own: 'sheets', x: 0, cups: 0 },
  park: { u: 375, clear: [358, 392], say: '오리 가족!', en: 'Ducks!', own: 'ducks', x: 1.2, cups: -2.1 },
  under: { u: 118, clear: [104, 132], own: 'truck', x: 0 },   // it rumbles by overhead: heard and felt, nothing to go round
  site: { u: 47, clear: [33, 61], say: '왜가리가 날아요!', en: 'Herons taking off!', own: 'herons', x: 3.8, cups: -1.7 },
  stream: { u: 246, clear: [228, 270], say: '자전거 행렬!', en: 'Bike convoy!', cups: -1.7, rows: [0, 1, 2, 3].map(i => [i * 3.6, 'own', 1.5 + (i % 2) * .6, { show: 'bicycle', toward: 3.4 }]) },
  weir: { u: 262, clear: [246, 286], say: '달리기 모임!', en: 'Running club!', cups: -1.9, rows: [[0, 1.1], [1.8, 2], [3.4, 1.2], [5.2, 2.1], [6.8, 1.4]].map(([u, x]) => [u, 'walk', x, { to: 1, jog: 1 }]) },
  campus: { u: 214, clear: [200, 232], say: '로봇 행렬!', en: 'Robots!', cups: -1.5, rows: [0, 1, 2, 3, 4].map(i => [i * 2.3, 'robot', 1.7 - (i % 2) * .35, {}]) },
  sky: { u: 186, clear: [162, 208], say: '서류가 날려요!', en: 'Flying paperwork!', own: 'papers', x: 0, cups: 0 },
  sunken: { u: 198, clear: [184, 212], say: '바닥분수!', en: 'Floor jets!', own: 'jets', x: 1.3, cups: -2.3 },
  grove: { u: 112, clear: [84, 166], say: '불이 나가요!', en: 'Lights out!', own: 'dark', x: 0, cups: 0 },
  shore: { u: 134, clear: [122, 150], say: '점심 산책!', en: 'Lunch-hour walkers!', cups: -1.9, rows: [[0, 1], [1.6, 2.1], [3.2, 1.2], [4.9, 2.2], [6.4, 1.3]].map(([u, x]) => [u, 'walk', x, { to: 1, who: 'office' }]) },
  link: { u: 82, clear: [67, 98], say: '가방이 굴러가요!', en: 'Runaway suitcase!', own: 'suitcase', x: 1.7, cups: -1.6 },
  mall: { u: 281, clear: [268, 294], say: '청소 로봇 행렬!', en: 'Cleaning robots!', cups: -1.8, rows: [[0, 'own', 1.5, { show: 'cleaners', toward: 2.4 }]] },
  metro: { u: 164, clear: [150, 186], say: '열차 도착!', en: 'Train is in!', cups: -1.9, rows: [[0, .7], [1.7, 2.2], [3.3, 1.3], [5, 2.7], [6.6, .6], [8.2, 1.9]].map(([u, x], i) => [u, 'walk', x, { to: 1, who: 'office' }]) },
};
// is it there on this visit: by turns, and not in two rooms running. i: which room of the ride, ride: its seed, lap: 0, 1, ...
export const isOn = (i, ride, lap) => (((ride >> 2) + i + lap) % 2 + 2) % 2 === 0;
const BUILT = new Set(['bollard', 'turnstile', 'flap', 'arm']);
/* the rows of a room with its surprise in them, or without. id: the room; list: its rows; on: isOn; side: 1 or -1, which side it comes over on; room: js/roomplan.js. What stood in its way makes room;
   cups over a gap stay */
export function stage(room, list, on, side = 1) {
  const s = SHOWS[room.id]; if (!s || s.mine) return s && !on ? list.filter(q => !(q[3] && q[3].show)) : list; if (!on) return list;
  const hw = lineAt(room, s.u)[2], in1 = x => Math.max(.4 - hw, Math.min(hw - .4, x * side)), out = sweep(room.id, list);
  if (s.own) out.push([s.u, 'own', in1(s.x), { show: s.own, side, told: s.say || 1, hw }]); for (const [du, k, x, o] of s.rows || []) out.push([s.u + du, k, in1(x), { ...o, told: du ? 1 : s.say, by: 1 }]);
  if (s.cups !== undefined) out.push([s.u, 'cups', in1(s.cups), { n: 6, show: 1 }]); return out.sort((p, q) => p[0] - q[0]);
}
// is this row part of a surprise: a thing made for it, or one of the people and cars that come for it
export const ofShow = (k, o) => !!o && !!(k === 'own' && o.show || o.by);
// nothing else of the way's things where the surprise is (js/roomsets.js may have put something there)
export function sweep(id, list) { const c = SHOWS[id] && SHOWS[id].clear; return c ? list.filter(q => q[0] < c[0] || q[0] > c[1] || BUILT.has(q[1]) || q[3] && (q[3].show || q[3].told === 1 || typeof q[3].told === 'string' || q[3].y !== undefined || q[3].stand && Math.abs(q[2]) > 4.5)) : list; }
export const EN = Object.fromEntries(Object.values(SHOWS).filter(s => s.say).map(s => [s.say, s.en]));
