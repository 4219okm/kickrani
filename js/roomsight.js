/* 킥라니 — what is seen in time in the rooms (js/roomplan.js): behind a square corner, over a crest or under a low ceiling the way ahead opens late, and at the pace
   ridden there whatever stands just behind it would be hit unseen. How long before the rider gets there a thing has been in sight without a break, and which of a
   room's rows may stay. Who moves on the way is met where their row lies: they change their pace a little for it. Pure (tests/unit/roomrows.test.mjs) */
import { Way } from './bend.js';
import { ROOMS, lineAt, cornersOf } from './roomplan.js';
export const SIGHT = 1.2;   // s: the least a thing on the way must be in sight for
// m/s: the pace really ridden in each room (the middle one of many rides of practised players: faster than its vmax, with flow and boosts)
export const PACE = { market: 34, bridge: 34, mall: 35, dock: 38, link: 34, alley: 33, estate: 34, garage: 44, hill: 36, roofs: 44, park: 41, under: 44, site: 41, stream: 45, weir: 45, campus: 43, sky: 46, sunken: 47, grove: 49, metro: 46 };
export const pace = r => r ? PACE[r.id] || 1.35 * r.vmax : 40;
// how far beyond the way's edge the view is shut at the sides: walls, or how near what is built there comes on the whole. A room not named is open, unless it is walled (js/roomplan.js wall)
const SIDES = { mall: u => u < 12 ? 30 : u < 60 ? 3 : u < 108 ? .6 : u < 140 ? 9 : u < 158 ? 4 : u < 204 ? 1.5 : u < 232 ? .3 : u < 266 ? 1.4 : u < 296 ? 3 : 30, market: u => u < 37 ? .3 : u < 74 ? 3 : 1.2, bridge: u => u < 62 ? .4 : 30, dock: u => u < 37 ? 30 : u > 92 && u < 126 ? 4 : u < 146 ? 1.2 : 9, link: u => u > 13 && u < 118 ? .8 : 30, alley: 1, garage: u => u < 200 ? 2.4 : .6, hill: u => u < 197 ? .6 : u > 216 && u < 246 ? 1.2 : u > 244 ? 1 : 14, under: .2, sunken: u => u > 14 && u < 98 ? .75 : u >= 98 && u < 134 ? 2 : u < 164 ? 3 : 30, campus: u => u > 104 && u < 160 ? 1.3 : 30, grove: u => u > 122 && u < 160 ? 30 : 2.2, metro: 1.3 };
// what the numbers do not know: columns, trees, parapets, a camera high up in a leap. Measured in the picture, room by room: where a thing in the middle of the way was hidden at .9 s before the rider got there
const HID = { alley: [[131, 142]], estate: [[35, 64], [84, 105], [127, 147], [169, 189]], garage: [[14, 74], [148, 257]], hill: [[229, 250]], roofs: [[69, 80], [111, 140], [147, 152], [163, 172], [254, 284]], park: [[109, 120], [164, 198]], under: [[19, 68], [206, 213]],
  site: [[91, 120], [133, 168], [312, 342]], campus: [[100, 114]], sky: [[45, 56], [98, 112], [149, 154], [232, 256]], sunken: [[30, 48], [96, 112]], metro: [[15, 60], [143, 156]] };
const CAM = { back: 3.4, up: 1.7 }, FAR = 2.4;   // where the rider is seen from; s: no need to know more
const LOOP = 7788, wrap = d => ((d % LOOP) + LOOP) % LOOP, L = [], BACK = 120, PAST = 12;
const roomOf = d => { const m = wrap(d); return ROOMS.find(r => m >= r.d0 && m < r.d1); };
const side = (r, u) => { const s = SIDES[r.id] ?? (r.wall ? 1 : 30), v = typeof s === 'function' ? s(u) : s; return v === undefined || v > 12 ? 0 : lineAt(r, u, L)[2] + v; };   // from the way's middle; 0: open
// a room and what leads up to it, by the metre: where the way runs, how it lies, its walls. Made once
let WAY = null; const MAPS = new Map();
function mapOf(room) {
  let m = MAPS.get(room.id); if (m) return m; WAY ||= new Way([], LOOP, { turns: cornersOf([]) }); const a = room.d0 - BACK, n = room.d1 - room.d0 + BACK + PAST + 1, f = () => new Float64Array(n); m = { a, n, x: f(), z: f(), h: f(), y: f(), e: f(), roof: null };
  for (let i = 0; i < n; i++) { const d = a + i, r = roomOf(d), u = r ? wrap(d) - r.d0 : 0; m.x[i] = WAY.at(WAY.X, d); m.z[i] = WAY.at(WAY.F, d); m.h[i] = WAY.heading(d); m.y[i] = r ? lineAt(r, u, L)[1] : 0; m.e[i] = r ? side(r, u) : 0; } MAPS.set(room.id, m); return m;
}
const at = (A, i) => { const k = Math.max(0, Math.min(A.length - 2, Math.floor(i))); return A[k] + (A[k + 1] - A[k]) * (i - k); };
// can what stands at D, u to the right of the way's middle and h high, be seen by a rider in the middle of the way at d? room: the one D lies in, or is near to. ceil(d): how high the ceiling is over the street there, if there is one
export function sees(d, D, u, h, ceil, room = roomOf(D) || ROOMS[0]) {
  const m = mapOf(room), i0 = d - CAM.back - m.a, i1 = D - m.a, S = i1 - i0; if (S < 4) return true; if (i0 < 0) return false;
  if (ceil && !m.roof) { m.roof = new Float64Array(m.n); for (let i = 0; i < m.n; i++) m.roof[i] = ceil(m.a + i) ?? 1e3; }
  const ya = at(m.y, i0) + CAM.up, yb = at(m.y, i1) + h * .7, k = (yb - ya) / S, from = Math.ceil(i0 + 1.5), to = Math.floor(i1 - .8);
  for (let i = from; i <= to; i++) { const y = ya + k * (i - i0); if (m.y[i] > y || ceil && m.roof[i] < y - .05) return false; }
  const ax = at(m.x, i0), az = at(m.z, i0), a = at(m.h, i1), bx = at(m.x, i1) + u * Math.cos(a), bz = at(m.z, i1) - u * Math.sin(a), rx = bx - ax, rz = bz - az;
  // the line from the eye to the thing against the walls, a metre at a time: does it change sides of one between them?
  for (const s of [-1, 1]) { let was = 0, px = 0, pz = 0; for (let i = from - 1; i <= to; i++) { const e = m.e[i]; if (!e || Math.abs(u) > e) { was = 0; continue; } const x = m.x[i] + s * e * Math.cos(m.h[i]), z = m.z[i] - s * e * Math.sin(m.h[i]), c = rx * (z - az) - rz * (x - ax);
    if (was && was * c < 0) { const qx = x - px, qz = z - pz, p = qx * (az - pz) - qz * (ax - px), q = qx * (bz - pz) - qz * (bx - px); if (p * q < 0) return false; } was = c; px = x; pz = z; } }
  return true;
}
// for how many seconds before the rider meets it at D (going v) it has been in sight. toward: how fast it comes to meet them, m/s along the way (below 0: it goes their way)
export function seenFor(D, u, h, v, toward = 0, ceil, room) { let t = .1; for (; t <= FAR; t += .1) if (!sees(D - v * t, D + toward * t, u, h, ceil, room)) break; return t - .1; }
/* ---------- which rows may stand ---------- */
// a row's thing: [u, kind, off, opts] from the room's module; dims[kind]: [half width, half depth, height]. What is no thing in the way always stays
const FREE = new Set(['cups', 'ramp']);
// what belongs to the building, or lies there for a reason: it stays where it is, or it is not there at all
const FIXED = new Set(['own', 'car', 'bollard', 'turnstile', 'flap', 'hurdle', 'dam']);
export const toward = (k, o = {}) => k === 'walk' ? o.stand ? 0 : (o.to || 1) * (o.jog ? 3 : 1.25) : k === 'pbike' ? o.v || 5 : k === 'robot' ? 1 : o.toward || 0;
export const timeTo = (r, [u, k, off, o = {}], dims, ceil) => { const d = dims[k] || [.5, .5, 1.2]; return (HID[r.id] || []).some(([a, b]) => u > a && u < b) ? .8 : seenFor(r.d0 + u - d[1], off, o.h || d[2], pace(r), toward(k, o), ceil, r); };
// told: it is announced by a word and a sound 1.6 s ahead (js/main.js), as a delivery bike always is
export const inTime = (r, q, dims, ceil) => FREE.has(q[1]) || q[1] === 'pbike' || !!(q[3] && q[3].told) || timeTo(r, q, dims, ceil) >= SIGHT - 1e-6;
const JOIN = 4.6, APART = 14, REACH = 20;   // m: what belongs together; from one row to the next; how far on a row may be put
export const stands = (r, u, off) => u < r.d1 - r.d0 - 5 && !(r.corners || []).some(([a, b]) => b - a < 60 && u > a + 6 && u < b + 2) && !(r.leaps || []).some(([a, b]) => u > a - 12 && u < b + 5) && Math.abs(off) <= lineAt(r, u, L)[2] + .2;
// a gap at the edge of the way that looks open but takes a rider's skin off: what leaves one stands right at the edge instead
const TIGHT = [.15, .6], toEdge = (r, q, dims) => { const d = dims[q[1]]; if (!d || FREE.has(q[1]) || FIXED.has(q[1])) return q; const g = lineAt(r, q[0], L)[2] - Math.abs(q[2]) - d[0]; return g > TIGHT[0] && g < TIGHT[1] ? [q[0], q[1], q[2] + Math.sign(q[2]) * (g - .05), ...q.slice(3)] : q; };
/* the rows of a room as they may stand: a row that would come too suddenly is put a little further on, where it is seen in time; where there is no room for it, what
   comes too suddenly is left out and its cups stay. Nothing is drawn by lot here: the same rows give the same rows */
export function lay(r, list, dims, ceil) {
  const row = list.map(q => toEdge(r, q, dims)).sort((p, q) => p[0] - q[0]), sets = []; for (const q of row) { const s = sets[sets.length - 1]; if (s && q[0] - s[s.length - 1][0] < JOIN) s.push(q); else sets.push([q]); }
  const hard = s => s.filter(q => !FREE.has(q[1])), out = [];
  sets.forEach((s, i) => {
    const h = hard(s); if (h.length && h.some(q => !inTime(r, q, dims, ceil))) {
      let by = 0; if (!h.some(q => FIXED.has(q[1]) || q[3] && q[3].told)) { const next = Math.min(...sets.slice(i + 1).flatMap(hard).map(q => q[0]), 1e9), last = h[h.length - 1][0]; for (let m = 1; m <= REACH && last + m <= next - APART; m++) if (h.every(q => stands(r, q[0] + m, q[2]) && inTime(r, [q[0] + m, ...q.slice(1)], dims, ceil))) { by = m; break; } }
      if (by) s = s.map(q => toEdge(r, [q[0] + by, ...q.slice(1)], dims)); else { const gone = h.filter(q => !inTime(r, q, dims, ceil)); s = s.filter(q => !gone.includes(q)).map(q => q[1] === 'cups' && q[3] && q[3].hop && gone.some(g => Math.abs(g[2] - q[2]) < 1) ? [q[0], q[1], q[2], { ...q[3], hop: 0 }] : q); }
    }
    out.push(...s); });
  return out.sort((p, q) => p[0] - q[0]);
}

/* ---------- who moves on the way is met where their row lies ---------- */
// where they start from, laid out `ahead` metres before the rider: so that at their own pace v (m/s along the way, below 0: to meet the rider) they are at D as the rider is
export const startAt = (D, v, ahead, pace) => D - v * ahead / Math.max(8, pace);
// their pace now, at d, with the rider at `from` going `speed`: their own, up to half as fast again or half as slow, as it takes to be at D together with the rider; close by they keep it
export function meetPace({ d, v, was = v, D, from, speed }) { const t = (D - from) / Math.max(12, speed); if (!v || t < .7) return was; const k = (D - d) / t / v; return v * Math.max(.45, Math.min(1.6, k)); }
