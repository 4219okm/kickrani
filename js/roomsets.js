/* 킥라니 — a room is not the same twice: three sets of rows for each (js/rooms/<id>.js rows gives the first). Which one it is goes by the ride and the lap, so
   that the next lap never brings the last one's again. The second set stands between the places of the first, in slanted lines and gates; the third winds: one thing on this side, the next on
   the other, or something low right across that is jumped. What belongs to the building (booths, barriers, cups over a gap) is there every time. Where a row may stand anywhere across the way is
   in PLACES, measured from what the rooms really build; a room may bring its own (its module's `places`), one that has none keeps its first set. Pure (tests/unit/roomsets.test.mjs) */
import { lineAt } from './roomplan.js'; import { inTime, stands, pace } from './roomsight.js';
export const PLACES = {
  offices: [[10, 50], [122, 128]], bridge: [[10, 56], [179, 188], [292, 316]], shore: [[14, 44], [128, 172]], link: [[67, 103]],
  alley: [[20, 66], [121, 130], [143, 174], [229, 232]], estate: [[10, 33], [105, 113], [147, 155], [190, 212], [224, 231]], garage: [[9, 14], [86, 88], [271, 280]], hill: [[10, 32], [75, 124], [191, 220], [274, 284]],
  roofs: [[9, 28], [83, 94], [198, 217], [252, 254]], park: [[120, 163], [198, 206], [312, 438]], under: [[9, 11], [70, 83]], site: [[16, 90], [236, 248], [342, 351]], stream: [[9, 26], [47, 62], [189, 216], [234, 280], [306, 313]], weir: [[10, 74], [101, 128], [186, 210], [238, 316]], campus: [[9, 39], [52, 58], [71, 82], [114, 118], [179, 262]],
  sky: [[9, 20], [112, 132], [167, 206], [328, 332]], sunken: [[9, 15], [204, 281], [313, 357]], grove: [[9, 23], [30, 46], [52, 67], [146, 152], [180, 185], [303, 311]], metro: [[82, 92], [157, 180], [246, 270]],
};
const FREE = new Set(['cups', 'ramp']), FIXED = new Set(['own', 'car', 'bollard', 'turnstile', 'flap', 'pbike']), FIRST = new Set(['hurdle', 'dam']);   // the building's; what is laid out for the first set alone
const HALF = .28, SIDEWAYS = 4, OPEN = 1.5, NEAR = 5, L = [], hwAt = (r, u) => lineAt(r, u, L)[2];   // half a rider; m/s they get across the way; m: the least a way through is wide; what belongs together
const aside = q => !!(q[3] && q[3].stand) && Math.abs(q[2]) > 4.5, loose = q => !FREE.has(q[1]) && !FIXED.has(q[1]) && !(q[3] && q[3].told) && !aside(q);
// i: which room of the ride it is; ride: its seed; lap: -1 (from the start line to the end of the first round), 0, 1, ...; first: a player's first ride has the rooms as they were laid out by hand, whatever their number
export const setOf = (i, ride, lap, first) => first ? Math.max(0, lap) % 3 : (((ride + i * 2 + lap) % 3) + 3) % 3;
// what lies about in a room: the kinds its own rows use, as often as they do. draws: some of its rows
export const harvest = draws => draws.flatMap(list => list.filter(q => loose(q) && !FIRST.has(q[1]) && !(q[3] && q[3].stand)).map(q => [q[1], q[3] || {}]));
// the widest way past these things at u: [from, to]
export function through(r, u, things, dims) {
  const hw = hwAt(r, u), iv = things.map(q => { const h = (dims[q[1]] || [.5])[0]; return [q[2] - h, q[2] + h]; }).sort((a, b) => a[0] - b[0]); let x = -hw, best = [0, 0]; for (const [a, b] of [...iv, [hw, hw]]) { if (a - x > best[1] - best[0]) best = [x, a]; x = Math.max(x, b); } return best;
}
// can they get from the way through one row to the way through the next, du metres on
export const reach = (r, p, q, du) => { const gap = Math.max(0, Math.max(p[0], q[0]) + HALF - (Math.min(p[1], q[1]) - HALF)); return gap <= SIDEWAYS * du / pace(r); };
const FREEAT = new Map();
function freeAt(r, places, dims, ceil) {
  const key = r.id + places.length; let f = FREEAT.get(key); if (f) return f; const n = r.d1 - r.d0; f = new Uint8Array(n + 1);
  for (const [a, b] of places) for (let u = Math.ceil(a); u <= b && u < n; u++) f[u] = stands(r, u, 0) && [0, 1.9, -1.9].some(x => inTime(r, [u, '', x, { h: 1.1 }], dims, ceil)) ? 1 : 0; FREEAT.set(key, f); return f;
}
/* list: the room's own rows; set: 0 as they are, 1, 2 (setOf); kinds: harvest; dims[kind]: [half width, half depth, height]; ceil: js/roomsight.js; rnd: dice of its own; clear: [from, to] where nothing is to stand */
export function vary(r, list, set, { kinds, places = PLACES[r.id], dims, ceil, rnd, clear }) {
  if (!set || !places || !kinds.length) return list; const any = a => a[Math.floor(rnd() * a.length)], free = freeAt(r, places, dims, ceil);
  const mine = list.filter(loose).map(q => q[0]).sort((a, b) => a - b), was = []; for (const u of mine) if (!was.length || u - was[was.length - 1] > 6) was.push(u);   // the places of the first set
  const by = u => was.some(w => Math.abs(w - u) < NEAR + 2), keep = list.filter(q => !loose(q) && !(q[1] === 'cups' && !(q[3] && q[3].y !== undefined) && mine.some(u => Math.abs(u - q[0]) < NEAR)));
  const taken = keep.flatMap(q => FREE.has(q[1]) || aside(q) ? [] : [[q[0] - 14, q[0] + 14]]), arcs = keep.filter(q => q[1] === 'cups' && q[3] && (q[3].hop || q[3].show || q[3].y !== undefined)), long = q => (q[3] && q[3].n || 1) * 1.3;
  if (clear) taken.push(clear); const ok = u => free[u] && !taken.some(([a, b]) => u > a && u < b), at = [], pitch = set === 1 ? 19 : 15; let u = Math.ceil(places[0][0] + rnd() * 10);
  for (; u < free.length; u++) { if (!ok(u)) continue; if (by(u)) { let k = 1; while (k < 9 && !(ok(u + k) && !by(u + k))) k++; if (k < 9) u += k; } at.push(u); u += pitch - 1 + Math.floor(rnd() * 5); }
  while (at.length > was.length + (set === 2 ? 2 : 1)) at.splice(Math.floor(rnd() * at.length), 1);
  const out = [], pickKind = f => { for (let i = 0; i < 8; i++) { const [k, o] = any(kinds); if (f(k, dims[k] || [.5, .5, 1.2])) return [k, k === 'walk' ? { ...o, to: rnd() < .5 ? 1 : -1 } : o]; } return null; };
  let last = null, lastU = -99, side = rnd() < .5 ? 1 : -1;
  const most = Math.max(4, Math.round(mine.length * 1.3)); let n = 0;   // things in all, for as full a room as in the first set
  for (const u of at) {
    if (n >= most) break;
    const hw = hwAt(r, u), l = Math.max(1.6, Math.min(2.9, hw - 1.25)); let best = null;
    for (let tries = 0; tries < 6 && !best; tries++) {
      const s = tries % 2 ? -side : side, T = [], put = (du, x, f = () => true) => { const k = pickKind(f); if (!k) return; const d = dims[k[0]] || [.5]; T.push([u + du + (k[0] === 'walk' && !du ? 1.5 : 0), k[0], Math.sign(x) * Math.min(Math.abs(x), hw - d[0] - .02), k[1]]); };
      if (set === 1) { if (rnd() < .55) { put(0, -s * l); put(3.4, -s * .15, (k, d) => d[0] < 1.1); } else { put(0, -l, (k, d) => d[0] < 1); put(rnd() * 2, l, (k, d) => d[0] < 1); } }   // slanted to one side; a gate
      else if (rnd() < .72) put(0, s * hw * .24, (k, d) => k !== 'walk' && d[0] < 1.3); else { put(0, -s * l); put(rnd() * 2, 0, (k, d) => d[0] < 1.1); }   // winding: near the middle, by turns; now and then two of three lanes
      if (!T.length) continue; let w = through(r, u, T, dims); if (w[1] - w[0] < OPEN) { T.pop(); if (!T.length) continue; w = through(r, u, T, dims); }
      if (w[1] - w[0] < OPEN || T.some(q => arcs.some(c => Math.abs(c[0] - q[0]) < long(c) + 2 && Math.abs(c[2] - q[2]) < (dims[q[1]] || [.5])[0] + .6)) || !T.every(q => inTime(r, q, dims, ceil)) || last && !reach(r, last, w, u - lastU)) continue; best = { T, w };
    }
    if (!best) continue; const { T, w } = best, x = (w[0] + w[1]) / 2, m = w[1] - w[0] > 2.6 ? x + (x > 0 ? -.35 : .35) * (set - 1) : x; side = -side;
    const low = set === 2 && rnd() < .4 ? pickKind((k, d) => k !== 'walk' && k !== 'robot' && d[2] <= .9 && d[1] < .6 && d[0] < (w[1] - w[0]) / 2) : null; if (low) T.push([u, low[0], m, { ...low[1], turn: 0 }]);
    n += T.length; out.push(...T); if (!arcs.some(c => Math.abs(c[0] - u) < long(c) + 6 && Math.abs(c[2] - m) < 1)) out.push([u, 'cups', m, { n: 4, hop: low ? 1 : 0 }]); last = low ? [w[0], w[1]] : w; lastU = u;
  }
  if (!out.length) return list; const rows = out.filter(q => !FREE.has(q[1])).map(q => q[0]);
  return [...keep.filter(q => !(q[1] === 'cups' && !(q[3] && (q[3].hop || q[3].show || q[3].y !== undefined)) && rows.some(u => Math.abs(u - q[0]) < 4 + long(q)))), ...out].sort((p, q) => p[0] - q[0]);
}
// people on foot in the rider's line: about one every PEOPLE metres, whichever set it is. Where the others would have walked something of the room stands (they were behind a quarter of all falls,
// and nobody likes to run into somebody); who stands aside or works there stays
export const PEOPLE = 250;
export function fewer(r, list, { kinds, dims, ceil, rnd }) {
  const L = list.filter(q => q[1] === 'walk' && !(q[3] && q[3].stand)), keep = Math.floor((r.d1 - r.d0) / PEOPLE + rnd()); if (L.length <= keep) return list; for (let i = 0; i < keep; i++) L.splice(Math.floor(rnd() * L.length), 1);
  const small = kinds.filter(([k]) => dims[k] && k !== 'walk' && k !== 'robot' && dims[k][0] <= .7), out = list.slice(), hard = q => !FREE.has(q[1]) && q[1] !== 'own';
  for (const w of L) { const i = out.indexOf(w); let q = null; for (let t = 0; t < 10 && !q && small.length; t++) { const [k, o] = small[Math.floor(rnd() * small.length)], hw = hwAt(r, w[0]) - dims[k][0], p = [w[0], k, Math.max(-hw, Math.min(hw, w[2])), o], row = out.filter(e => e !== w && hard(e) && Math.abs(e[0] - w[0]) < 5);
      const g = through(r, w[0], [...row, p], dims); if (g[1] - g[0] >= OPEN && inTime(r, p, dims, ceil) && !row.some(e => Math.abs(e[0] - w[0]) < 1.4 && Math.abs(e[2] - p[2]) < (dims[e[1]] || [.5])[0] + dims[k][0])) q = p; }
    q ? out[i] = q : out.splice(i, 1); }
  return out;
}
// where something to be picked up stands, meant for x to the right of the way's middle at u: there, or as near to it as the row leaves the way free. list: the rows as they are laid
export function clearAt(r, u, x, list, dims) {
  const near = list.filter(q => !FREE.has(q[1]) && q[1] !== 'berry' && Math.abs(q[0] - u) < 7), hw = hwAt(r, u) - .6, x0 = Math.max(-hw, Math.min(hw, x)); let best = x0, room = -9;
  // the widest place counts where none is wide enough; over something low they jump, and the cup hangs there too
  for (const T of [near, near.filter(q => (dims[q[1]] || [0, 0, 2])[2] > .95)]) { for (let k = 0; k < hw * 2; k += .2) for (const X of [x0 + k, x0 - k]) { if (Math.abs(X) > hw) continue; const m = Math.min(...T.map(q => Math.abs(X - q[2]) - (dims[q[1]] || [.5])[0]), .55); if (m >= .55) return X; if (T === near && m > room) { room = m; best = X; } } if (room >= .4) return best; } return best;
}
