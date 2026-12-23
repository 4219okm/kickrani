/* 킥라니 — the timed runs of the free ride's new course (js/roomplan.js): one in each group of rooms, met on the way like every event (js/events.js), another one
   there on the next lap and on the next ride. Places are given roughly and moved to where somebody can stand. Pure (tests/unit/roomruns.test.mjs) */
import { standable } from './roomplan.js';
import { NOTICE } from './events.js';
const at = (d, m = 60) => { for (let k = 0; k <= m; k++) { if (standable(d + k)) return d + k; if (standable(d - k)) return d - k; } return d; };
const run = (id, seed, ko, en, d0, d1, o, medals) => ({ id, zone: 'ride', rooms: 1, seed, name: { ko, en }, d0, d1, handoffs: (o.to || []).map(d => at(d)), ...(o.cups ? { cups: { at: o.cups.map(([d, x]) => [at(d), x]) } } : {}), traffic: .6, clock: null, medals });
// each place of the lap, with the runs that take turns there. medals: seconds
export const SLOTS = [
  [run('R1', 3201, '점심 배달', 'Lunch Run', 900, 1470, { to: [1050, 1160, 1290, 1390] }, { dev: 17, gold: 20, silver: 24, bronze: 32 }),
   run('R2', 3202, '골목 컵 줍기', 'Alley Cups', 900, 1470, { cups: [[1045, 0], [1115, -1.6], [1160, 1.6], [1290, 0], [1390, 1.8]] }, { dev: 17, gold: 20, silver: 24, bronze: 32 })],
  [run('R3', 3203, '옥상 배달', 'Rooftop Run', 2400, 3020, { to: [2450, 2530, 2680, 2830] }, { dev: 18.5, gold: 21.5, silver: 26, bronze: 34 }),
   run('R4', 3204, '옥상 컵 줍기', 'Rooftop Cups', 2400, 3020, { cups: [[2445, 1.6], [2530, -1.6], [2680, 0], [2830, 1.8], [2990, 0]] }, { dev: 18.5, gold: 21.5, silver: 26, bronze: 34 })],
  [run('R5', 3205, '공사장 새참', 'Site Snacks', 3480, 4070, { to: [3540, 3740, 3870, 3990] }, { dev: 18, gold: 21, silver: 25, bronze: 33 }),
   run('R6', 3206, '굴다리 컵 줍기', 'Underpass Cups', 3480, 4070, { cups: [[3540, 0], [3620, 1.6], [3740, -1.8], [3870, 0], [3990, 1.8]] }, { dev: 18, gold: 21, silver: 25, bronze: 33 })],
  [run('R7', 3207, '사옥 배달', 'Office Run', 5030, 5660, { to: [5074, 5170, 5270, 5500] }, { dev: 19, gold: 22, silver: 26.5, bronze: 35 }),
   run('R8', 3208, '공중 정원 컵 줍기', 'Sky Garden Cups', 5030, 5660, { cups: [[5075, 0], [5190, 1.8], [5270, -1.8], [5420, 0], [5530, 1.6]] }, { dev: 19, gold: 22, silver: 26.5, bronze: 35 })],
  [run('R9', 3209, '막차 배달', 'Last Train Run', 6190, 6790, { to: [6260, 6380, 6480, 6570, 6720] }, { dev: 18.5, gold: 21.5, silver: 26, bronze: 34 }),
   run('R10', 3210, '숲길 컵 줍기', 'Grove Cups', 6190, 6790, { cups: [[6250, 1.6], [6330, -1.6], [6430, 0], [6570, 1.8], [6720, 0]] }, { dev: 18.5, gold: 21.5, silver: 26, bronze: 34 })]
];
// a lap's runs (n: the player's how-manieth ride)
export const runs = (n, lap) => SLOTS.map((s, i) => s[(Math.max(1, n) - 1 + lap + i) % s.length]);
// the next one from dist on, as js/events.js plan gives it
export function next(dist, loop, n) {
  for (let lap = Math.max(0, Math.floor(dist / loop)); ; lap++) { const off = lap * loop; for (const m of runs(n, lap)) if (m.d0 - NOTICE + off >= dist) return { def: m, lap, at: m.d0 - NOTICE + off, d0: m.d0 + off, d1: m.d1 + off, off, trim: 0 }; }
}
