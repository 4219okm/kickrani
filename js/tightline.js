/* 킥라니 — the tight side: beside about every second row of a room (js/rooms/<id>.js rows, js/roomsight.js lay) three strawberry lattes (pink) stand in a line that passes close by what
   is in the way, in the narrow gap or right along its side. They pay double, and all three of them battery; the wide way keeps its ordinary cups, so nobody has to.
   Pure (tests/unit/roomrows.test.mjs) */
import { lineAt } from './roomplan.js';
export const N = 3, GAP = 2.3, HALF = .28, TAKE = .5;   // so many cups, so far apart (m); half a rider; how near one rides to take one
export const PAY = { pts: 20, batt: .4, all: 200, allBatt: 1.4, fill: .09 };
const NEAR = .3, CLEAR = .14, SLOT = [.96, 1.7], LEN = (N - 1) / 2 * GAP;   // metres between rider and thing on the line itself; the least there may be; a gap worth riding through
const LIVE = new Set(['walk', 'pbike', 'robot', 'own', 'car']), FREE = new Set(['cups', 'ramp', 'berry']);   // people and what moves: never along them
// list: the rows as they stand; dims[kind]: [half width, half depth, height]; rnd: its own dice
export function tight(r, list, dims, rnd) {
  const hard = list.filter(q => !FREE.has(q[1])), out = [], L = []; let was = -99, skip = rnd() < .5;
  const hw = u => lineAt(r, u, L)[2], size = q => dims[q[1]] || [.5, .5, 1];
  // how near the line at x comes to things and to the edge, over its whole length: below CLEAR it cannot be ridden
  const room = (u, x) => { let m = 9; for (const q of hard) { const s = size(q); if (Math.abs(q[0] - u) > LEN + s[1] + 1.4) continue; m = Math.min(m, Math.abs(q[2] - x) - s[0] - HALF); } return Math.min(m, hw(u - LEN) - Math.abs(x) - .02, hw(u + LEN) - Math.abs(x) - .02); };
  const alive = (u, x) => hard.some(q => LIVE.has(q[1]) && Math.abs(q[0] - u) < 13 && Math.abs(q[2] - x) < 1.9);
  for (const q of hard) {
    const s = size(q); if (q[0] - was < 13 || LIVE.has(q[1]) || s[2] < .5 || q[0] < 8 || q[0] > r.d1 - r.d0 - 8) continue;
    if ((r.leaps || []).some(([a, b]) => q[0] > a - 8 && q[0] < b + 6)) continue;
    const u = q[0], cups = list.filter(c => c[1] === 'cups' && Math.abs(c[0] - u) < 8).map(c => c[2]), opts = [];
    for (const k of [-1, 1]) {
      const e = q[2] + k * s[0], next = Math.min(...hard.filter(p => p !== q && Math.abs(p[0] - u) < 4 && (p[2] - q[2]) * k > 0).map(p => Math.abs(p[2] - k * size(p)[0] - e)), Math.max(0, hw(u) - k * e));
      if (next > SLOT[0] && next < SLOT[1]) opts.push([e + k * next / 2, 0]); opts.push([e + k * (HALF + NEAR), 1]);   // through the gap; or along its side
    }
    const ok = opts.filter(([x]) => room(u, x) >= CLEAR && !alive(u, x) && cups.every(c => Math.abs(c - x) >= 1)).sort((a, b) => a[1] - b[1]); if (!ok.length) continue;
    was = u; skip = !skip; if (skip) continue; const best = ok.filter(o => o[1] === ok[0][1]); out.push([u, 'berry', best[Math.floor(rnd() * best.length)][0], { n: N }]);
  }
  return out;
}
