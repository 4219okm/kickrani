/* 킥라니 — the timed runs of the free ride's new course (js/roomplan.js): one in each group of rooms, met on the way like every event (js/events.js), another one
   there on the next lap and on the next ride. Places are given roughly and moved to where somebody can stand and is seen in time. Pure (tests/unit/roomruns.test.mjs) */
import { standable, ROOMS } from './roomplan.js'; import { timeTo, SIGHT } from './roomsight.js';
import { NOTICE } from './events.js';
// the seconds of every run's medals, and nowhere else: [developer, gold, silver, bronze]. In a cup run the cups count as well (js/mission.js cupMedal), so its seconds only keep a stroll from winning gold;
// its bronze is for riding it to the end. Measured on the auto-drive, four rides of each: the developer's is its own time with nearly every ring a PERFECT, gold forgives two rings, silver is a ride without a fall
export const SECONDS = {
  R1: [16.2, 18, 21, 28],
  R2: [16.8, 19.5, 23, 31],
  R3: [15.3, 17.3, 20.5, 28],
  R4: [18.2, 21, 24.5, 33],
  R5: [14, 16, 18.8, 26],
  R6: [14.2, 17, 20.5, 28],
  R7: [12.3, 14, 16.8, 23.5],
  R8: [13.4, 16, 19.5, 27],
  R9: [10.9, 12.6, 15.5, 22],
  R10: [12.6, 15.2, 18.7, 26]
};
const secs = id => { const [dev, gold, silver, bronze] = SECONDS[id]; return { dev, gold, silver, bronze }; };
const seen = (d, x) => { const r = ROOMS.find(q => d >= q.d0 && d < q.d1); return !r || timeTo(r, [d - r.d0, 'cups', x, { h: 1.3 }], {}) >= SIGHT; };   // no corner, crest or roof hides it till the last second
const near = (d, m, ok) => { for (let k = 0; k <= m; k++) { if (ok(d + k)) return d + k; if (ok(d - k)) return d - k; } };
const at = (d, x = 0) => near(d, 60, q => standable(q) && seen(q, x)) ?? near(d, 60, standable) ?? d;
// what the card of a run picked from the list says
const brief = o => o.cups ? { ko: '황금 컵 다섯 개를 모두 모으면 금메달! 컵은 길 양쪽에 번갈아 있어요.', en: 'Five golden cups, now on one side, now on the other. Get them all for gold!' } : { ko: '손님 네 명에게 커피를 건네세요. 고리 한가운데를 지나면 완벽!', en: 'Hand coffee to four customers. Ride through the middle of the ring for a perfect!' };
const run = (id, seed, ko, en, d0, d1, o) => ({ id, zone: 'ride', rooms: 1, seed, name: { ko, en }, brief: brief(o), d0, d1, handoffs: (o.to || []).map(d => at(d)), ...(o.cups ? { cups: { medal: 1, at: o.cups.map(([d, x]) => [at(d, x), x]) } } : {}), traffic: .6, clock: null, medals: secs(id) });
// each place of the lap, with the runs that take turns there
export const SLOTS = [
  [run('R1', 3201, '점심 배달', 'Lunch Run', 900, 1470, { to: [1050, 1160, 1290, 1390] }),
   run('R2', 3202, '상가 거리 컵 줍기', 'Brick Street Cups', 900, 1470, { cups: [[1045, 1.6], [1115, -1.6], [1160, 1.6], [1290, 0], [1390, 1.8]] })],
  [run('R3', 3203, '테라스 배달', 'Terrace Run', 2400, 3040, { to: [2530, 2680, 2830, 3010] }),
   run('R4', 3204, '테라스 컵 줍기', 'Terrace Cups', 2322, 3020, { cups: [[2445, 1.6], [2530, -1.6], [2680, 0], [2830, 1.8], [2990, 0]] })],
  [run('R5', 3205, '공사장 새참', 'Site Snacks', 3440, 4070, { to: [3548, 3740, 3914, 4047] }),
   run('R6', 3206, '굴다리 컵 줍기', 'Underpass Cups', 3440, 4070, { cups: [[3548, 0], [3720, 1.6], [3770, -1.8], [3914, 0], [4047, 1.8]] })],
  [run('R7', 3207, '사옥 배달', 'Office Run', 5030, 5670, { to: [5170, 5285, 5500, 5640] }),
   run('R8', 3208, '공중 정원 컵 줍기', 'Sky Garden Cups', 4980, 5660, { cups: [[5075, 0], [5190, 1.8], [5270, -1.8], [5420, 0], [5530, 1.6]] })],
  [run('R9', 3209, '막차 배달', 'Last Train Run', 6190, 6790, { to: [6380, 6480, 6664, 6748] }),
   run('R10', 3210, '숲길 컵 줍기', 'Grove Cups', 6135, 6790, { cups: [[6250, 1.6], [6330, -1.6], [6430, 0], [6664, 1.8], [6748, 0]] })]
];
// all of them, as the list of missions shows them
export const RUNS = SLOTS.flat();
// a lap's runs (n: the player's how-manieth ride)
export const runs = (n, lap) => SLOTS.map((s, i) => s[(Math.max(1, n) - 1 + lap + i) % s.length]);
// the next one from dist on, as js/events.js plan gives it
export function next(dist, loop, n) {
  for (let lap = Math.max(0, Math.floor(dist / loop)); ; lap++) { const off = lap * loop; for (const m of runs(n, lap)) if (m.d0 - NOTICE + off >= dist) return { def: m, lap, at: m.d0 - NOTICE + off, d0: m.d0 + off, d1: m.d1 + off, off, trim: 0 }; }
}
