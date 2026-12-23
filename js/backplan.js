/* 킥라니 — what stands behind the street trees where the map (js/pangyo.js) knows no building near the road. Without it one looks over a
   lawn to the horizon there; in the real 판교 there is always something: an office or two, a research block, flats, a row of shops, a car
   park, and in front of them parking places, hedges, a footpath and trees. This file only says what stands where (js/backrow.js builds it);
   plain numbers, so that the tests can read it without three.js. d: metres along the loop, u: metres out from the road's middle, side: 1
   right, -1 left. The same every lap and every ride: nothing here throws the game's dice. */
import { BUILDINGS, LEGS, LEN } from './pangyo.js';
import { JUNCTIONS } from './junctions.js';

export const LAP = LEN + 650 + 830, SEE = 80;   // one lap (js/course.js), and how near a building of the map must stand to close the view
export const EDGE = { '1': 10.8, '-1': 20 };   // where the pavement ends and the lawn begins
const FRONT = { '1': 37, '-1': 44 }, DEEP = 78;   // the back row's own building line, and how far out it may reach
const at = s => LAP - 830 + s, leg = k => LEGS.find(l => l.kind === k);
const CAFE = leg('cafe'), TRAIL = leg('park');
// where nothing is to be built: other files have built there already (the department store, the cafe street, the square with its park and towers)
const TAKEN = [{ side: -1, d0: 545, d1: 832 }, { side: 0, d0: CAFE.d0 - 12, d1: CAFE.d1 + 14 }, { side: 1, d0: at(-174), d1: at(646) }, { side: -1, d0: at(-174), d1: at(530) }];
// the real parks along the loop: green, open, with groups of trees, paths, benches and people (no building). 봇들저류지공원 lies left of 판교역로 at 6096
export const PARKS = [{ side: 1, d0: 3692, d1: 3754 }, { side: -1, d0: 3692, d1: 3754 }, { side: 1, d0: 4117, d1: TRAIL.d0 + 40 }, { side: -1, d0: TRAIL.d0, d1: TRAIL.d1 }, { side: -1, d0: 6100, d1: 6300 }];
// wooded hills right behind the road (OpenStreetMap: the wood south of the department store, and the one before the cafe street): more trees behind the row
const WOODS = [{ side: 1, d0: 940, d1: 1290 }, { side: 1, d0: 1575, d1: 1768 }];
const inside = (list, side, a, b) => list.some(q => (!q.side || q.side === side) && b > q.d0 && a < q.d1);

export const hsh = i => ((Math.imul(i + 11, 2654435761)) >>> 0) / 4294967296;
const dice = seed => { let s = Math.imul(seed + 7, 2654435761) >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r(); return r; };

// the map's buildings as the ride meets them: { side, t, d0, d1, near, far }. The way back to the square passes the loop's first ones again
export function standing(list = BUILDINGS) {
  const one = (b, add) => { const [d, x, rot, , t] = b, side = x > 0 ? 1 : -1; let d0 = 1e9, d1 = -1e9, u0 = 1e9, u1 = -1e9;
    const P = b.length === 7 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const X = a * b[5] / 2, Z = c * b[6] / 2, co = Math.cos(rot), s = Math.sin(rot); return [X * co + Z * s, -X * s + Z * co]; }) : Array.from({ length: b[5].length / 2 }, (_, i) => [b[5][i * 2], b[5][i * 2 + 1]]);
    for (const [X, Z] of P) { d0 = Math.min(d0, d - Z); d1 = Math.max(d1, d - Z); u0 = Math.min(u0, (x + X) * side); u1 = Math.max(u1, (x + X) * side); }
    return { side, t, d0: d0 + add, d1: d1 + add, near: u0, far: u1 }; };
  return [...list.map(b => one(b, 0)), ...list.filter(b => b[0] < 430).map(b => one(b, LEN))];
}
// the stretches of a side with nothing on them nearer than SEE: [d0, d1], cut where a side street runs out of the picture
export function bare(side, real, also = []) {
  const n = Math.ceil(LAP), full = new Uint8Array(n + 1), mark = (a, b, v) => { for (let i = Math.max(0, Math.floor(a)); i <= Math.min(n, Math.ceil(b)); i++) full[i] = v; };
  for (const r of real) if (r.side === side && r.near < SEE) mark(r.d0, r.d1, 1);
  for (const r of also) if (r.side === side) mark(r.d0, r.d1, 1);
  for (const q of [...TAKEN, ...PARKS]) if (!q.side || q.side === side) mark(q.d0, q.d1, 1);
  if (side > 0) mark(TRAIL.d0 + 40, TRAIL.d1 + 27, 1);   // the 운중천's valley (js/streamside.js)
  const out = []; let a = -1; for (let i = 0; i <= n; i++) { if (!full[i] && i < n) { if (a < 0) a = i; } else if (a >= 0) { out.push([a, i]); a = -1; } } return out;
}

/* ---------- what is built ---------- */
// kinds: rib (offices with bands of windows), grid (research blocks, a window a bay), glass, flats, shops, deck (a car park of open floors), hall (a low public house)
const FH = { rib: 3.9, grid: 3.7, glass: 4, flats: 2.85, shops: 3.6, deck: 3, hall: 3.9 }, BASE = { rib: 4.8, grid: 4.8, glass: 4.8, flats: 3.3, shops: 4.2, deck: 0, hall: 4.8 };
export const height = (kind, n) => BASE[kind] + n * FH[kind] + .9;
const FLOORS = { rib: [4, 9], grid: [4, 8], glass: [6, 9], flats: [7, 13], shops: [1, 3], deck: [3, 5], hall: [1, 2] };   // storeys over the ground floor
// colours each kind is built in: [wall, second colour]. White render and aluminium, warm stone, brick, slate, exposed concrete
const COATS = { rib: [['#dfe1df', '#6f777c'], ['#c9bfae', '#5d564d'], ['#8d9499', '#3f474d'], ['#a9694f', '#54382d'], ['#ececea', '#8b6a4e'], ['#b4b1aa', '#54585b']],
  grid: [['#e4e1d9', '#6d6257'], ['#b27a5e', '#4d3a31'], ['#9fa4a5', '#3d4347'], ['#cfc6b6', '#7c5b45'], ['#e9eaea', '#4d5b66'], ['#7d766e', '#c8c2b6']],
  glass: [['#aeb7bb', '#5d6a72'], ['#8e989d', '#3c4850'], ['#c6cbcc', '#7f8a8f']], flats: [['#eceae4', '#6b5a4d'], ['#e6e8e7', '#4b555c'], ['#ece5da', '#7a5644'], ['#e2e4e0', '#5f6e60'], ['#eae8e6', '#58504c']],
  shops: [['#e3ddd1', '#7f6a58'], ['#b0755b', '#5b4034'], ['#dfe1e1', '#50575d'], ['#a29c93', '#403c39'], ['#f0eeea', '#8a5f45']], deck: [['#c5c4be', '#7d8387'], ['#d9dad8', '#4f7060'], ['#b2b0a9', '#8a5a43']], hall: [['#efece5', '#9a6f4d'], ['#a8664c', '#d9d2c4'], ['#cfd3d2', '#4a6d74']] };
// how often each kind comes up in a neighbourhood that is mostly offices, flats, shops, houses or schools
const MIX = { o: { rib: 5, grid: 5, glass: 3, deck: 1.4, shops: 1, hall: .6 }, a: { flats: 7, shops: 2.4, hall: 1.4, grid: 1, rib: .6, deck: .4 }, r: { rib: 3, grid: 3, shops: 3, glass: 1, deck: 1.4, flats: 1.5 }, h: { shops: 4, flats: 3, hall: 1.6, grid: 1.6, rib: 1 }, s: { flats: 4, shops: 2, hall: 2.4, grid: 1.4, rib: 1 } };
const NAMES = { rib: ['A동', 'B동', 'C동', '업무동', '본관', '별관'], grid: ['연구동 A', '연구동 B', '연구동 C', '실험동', '별관'], glass: ['A동', 'B동', 'D동', '업무동'], deck: ['주차장 입구'], hall: ['어린이집', '작은도서관', '체육관', '경로당'] };

/* the whole row. Each lot: { side, d0, d1, u (its front), kind, coat, seed, name, parts: [{ u0, u1, d0, d1, y0, h, kind }] boxes, yard:
   { u0, u1, d0, d1, cars: [[look, u, d, turn]] } | null, path: d of the footpath to the door, hedge: [[u, d0, d1]], trees: [[u, d, size]], wood } */
export function plan(real = standing(), junctions = JUNCTIONS) {
  const lots = [];
  for (const side of [1, -1]) {
    const last = [];
    for (const [g0, g1] of bare(side, real)) {
      // a side street (js/roads.js) divides the stretch: the row stands back from its pavements
      let cuts = [[g0, g1]]; for (const j of junctions) cuts = cuts.flatMap(([a, b]) => j.d - 13 >= b || j.d + 13 <= a ? [[a, b]] : [[a, j.d - 13], [j.d + 13, b]].filter(q => q[1] - q[0] > 8));
      for (let [a, b] of cuts) {
        const nextTo = d => real.some(r => r.side === side && r.near < SEE && r.far > FRONT[side] - 4 && (Math.abs(r.d1 - d) < 3 || Math.abs(r.d0 - d) < 3)); if (nextTo(a)) a += 5; if (nextTo(b)) b -= 5;
        if (b - a < 17) continue;
        const n = Math.max(1, Math.round((b - a) / 43)), step = (b - a) / n;
        for (let i = 0; i < n; i++) lots.push(lot(side, a + step * i, a + step * (i + 1), real, last, lots));
      }
    }
  }
  return lots.sort((p, q) => p.d0 - q.d0);
}
function lot(side, a, b, real, last, lots) {
  const mid = (a + b) / 2, seed = Math.round(mid) * 2 + (side > 0 ? 1 : 0), r = dice(seed), w = b - a, e = EDGE[side];
  // the neighbourhood: what the map's own buildings about here are
  const c = {}; for (const q of real) { const m = Math.abs((q.d0 + q.d1) / 2 - mid); if (m < 260) c[q.t] = (c[q.t] || 0) + (1 - m / 300) * (q.side === side ? 1.4 : 1); }
  const t = Object.keys(c).sort((p, q) => c[q] - c[p])[0] || (mid > 4800 || mid < 200 ? 'o' : 'a'), mix = { ...MIX[t] }; if (w < 30) { delete mix.deck; delete mix.flats; } if (w > 48) delete mix.hall;
  const across = lots.filter(q => q.side !== side && Math.abs((q.d0 + q.d1) / 2 - mid) < 90).map(q => q.look); for (const l of last.slice(-1)) if (l) mix[l.split(':')[0]] *= .25; if (last.slice(-4).some(l => l.startsWith('deck'))) delete mix.deck; if (last.slice(-4).some(l => l.startsWith('hall'))) delete mix.hall;
  let kind, coat, look, k = 0; do { let s = r() * Object.values(mix).reduce((p, q) => p + q, 0); kind = Object.keys(mix).find(q => (s -= mix[q]) <= 0) || Object.keys(mix)[0]; coat = Math.floor(r() * COATS[kind].length); look = kind + ':' + coat; } while ((last.slice(-5).includes(look) || across.includes(look)) && k++ < 30); last.push(look);
  const [f0, f1] = FLOORS[kind], n = f0 + Math.floor(r() * (f1 - f0 + 1)), gap = Math.min(9 + r() * 6, w * .3), len = w - gap, d0 = a + gap / 2 + (r() - .5) * 2, d1 = d0 + len, u = FRONT[side] + (kind === 'flats' ? 5 : 0) + r() * 6, deep = kind === 'flats' ? 12 + r() * 2 : kind === 'shops' || kind === 'hall' ? 13 + r() * 4 : 15 + r() * 6, h = height(kind, n);
  const parts = [], box = (u0, u1, p, q, y0, hh, kk = kind) => parts.push({ u0, u1: Math.min(u1, DEEP), d0: p, d1: q, y0, h: hh, kind: kk }), s = r(), mir = r() < .5, D = (p, q) => mir ? [d1 - (q - d0), d1 - (p - d0)] : [p, q];
  if (kind === 'flats') { const m = d0 + len * (.42 + s * .16); box(u, u + deep, ...D(d0, m), 0, h); box(u + 2.4, u + deep + 2.4, ...D(m, d1), 0, height(kind, Math.max(4, n - 2 - Math.floor(r() * 2)))); }   // two halves, one set back and lower
  else if (kind === 'shops' || kind === 'hall' || len < 20 || s < .28) box(u, u + deep, d0, d1, 0, h);
  else if (s < .62) { const m = d0 + len * (.56 + r() * .14); box(u, u + deep, ...D(d0, m), 0, h); box(u + 4 + r() * 3, u + deep, ...D(m, d1), 0, height(kind, Math.max(1, n - 2 - Math.floor(r() * 3)))); }   // a tall part and a lower wing standing back
  else { const p = height(kind === 'deck' ? 'grid' : kind, 1 + Math.floor(r() * 2)); box(u - 2, u + deep, d0, d1, 0, p); box(u + 1, u + deep - 1, ...D(d0 + len * .08, d0 + len * .72), p - .9, h); }   // a broad foot with the block on it
  const wood = inside(WOODS, side, a, b), front = Math.min(...parts.map(p => p.u0)), dp = d0 + len * (.3 + r() * .4), trees = [], hedge = [];
  // before it: parking places behind a hedge, or a lawn with trees; a path from the pavement to the door
  let yard = null; const room = front - 4.5 - (e + 6);
  if (room > 9 && w > 24 && kind !== 'deck' && r() < (kind === 'shops' ? .9 : .62)) {
    const wide = Math.min(room, 16.4), u1 = front - 4, u0 = u1 - wide, y0 = a + 3, y1 = b - 3, cars = [], two = wide > 15.5; yard = { u0, u1, d0: y0, d1: y1, cars, two };
    for (const row of two ? [0, 1] : [1]) for (let d = y0 + 1.3 + 1.25; d < y1 - 1.6; d += 2.5) if (r() < .58 && !(Math.abs(d - dp) < 2.6)) cars.push([Math.floor(r() * 5), row ? u1 - 2.7 : u0 + 2.7, d, (row ? 1 : -1) * side > 0 !== r() < .22 ? Math.PI / 2 : -Math.PI / 2]);
    hedge.push([u0 - 1, y0, dp - 2.4], [u0 - 1, dp + 2.4, y1]); for (let d = y0 + 4 + r() * 3; d < y1; d += 8 + r() * 5) if (Math.abs(d - dp) > 3) trees.push([Math.max(e + 2.6, u0 - 2.6 - r() * 2), d, .95 + r() * .3]);
  } else { hedge.push([front - 1.6, d0 + 1, dp - 2.6], [front - 1.6, dp + 2.6, d1 - 1]); for (let i = 0, m = 2 + Math.floor(w / 17); i < m; i++) trees.push([e + 13 + r() * (front - e - 20), a + 3 + (w - 6) * (i + r() * .8) / m, .95 + r() * .35]); }
  // in the gap to the next house and behind: what keeps the horizon out
  for (let i = 0, m = 2 + (wood ? 4 : 0); i < m; i++) trees.push([front + 5 + r() * 16, i % 2 ? b - 1 - r() * gap * .3 : a + 1 + r() * gap * .3, 1 + r() * .35]);
  if (wood) for (let i = 0; i < 4; i++) trees.push([Math.min(DEEP, u + deep + 6 + r() * 7), a + w * (i + r()) / 4, 1.2 + r() * .15]);
  const names = NAMES[kind], name = kind === 'shops' ? null : kind === 'flats' ? null : r() < .8 ? names[Math.floor(r() * names.length)] : null;
  return { side, d0: a, d1: b, u: front, kind, look, coat: COATS[kind][coat], seed, name, parts, yard, path: dp, hedge: hedge.filter(q => q[2] - q[1] > 2.5), trees, wood };
}

/* ---------- the parks ---------- */
// where a park's path runs (metres out): a slow meander; the parks are laid out in beds of about 55 m: { side, d0, d1, seed, benches: [[u, d]], bushes: [[u, d, size]], trees, hut }
export const pathAt = (side, d) => EDGE[side] + 9.5 + 3.6 * Math.sin(d / 21 + side) + 1.3 * Math.sin(d / 8.7);
export function parks(junctions = JUNCTIONS) {
  const out = [];
  for (const p of PARKS) {
    let cuts = [[p.d0, p.d1]]; for (const j of junctions) cuts = cuts.flatMap(([a, b]) => j.d - 13 >= b || j.d + 13 <= a ? [[a, b]] : [[a, j.d - 13], [j.d + 13, b]].filter(q => q[1] - q[0] > 12));
    for (const [a, b] of cuts) { const n = Math.max(1, Math.round((b - a) / 55)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const d0 = a + w * i, d1 = d0 + w, seed = Math.round(d0) * 2 + (p.side > 0 ? 1 : 0) + 50000, r = dice(seed), e = EDGE[p.side], trees = [], bushes = [], benches = [];
        // trees stand in groups of three to six, with lawn between them; none on the path
        for (let g = 0, m = 2 + Math.round(w / 26); g < m; g++) { const cu = g % 2 ? e + 34 + r() * 20 : e + 17 + r() * 9, cd = d0 + 4 + (w - 8) * (g + .2 + r() * .6) / m; for (let k = 0, q = 3 + Math.floor(r() * 4); k < q; k++) { const t = k * 2.4 + r(), R = k ? 3 + r() * 3.5 : 0, d = Math.min(d1 - .5, Math.max(d0 + .5, cd + Math.cos(t) * R)); trees.push([Math.max(pathAt(p.side, d) + 3, cu + Math.sin(t) * R), d, .95 + r() * .4]); }
          for (let k = 0; k < 3; k++) { const d = cd + (r() - .5) * 9; bushes.push([Math.max(pathAt(p.side, d) + 2.6, cu - 5 - r() * 3), d, .6 + r() * .6]); } }
        for (let d = d0 + 8 + r() * 6; d < d1 - 4; d += 17 + r() * 8) benches.push([pathAt(p.side, d) + 2, d]);
        out.push({ side: p.side, d0, d1, seed, trees, bushes, benches, hut: i === Math.floor(n / 2) ? [e + 27 + r() * 3, d0 + w * .5] : null });
      } }
  }
  return out.sort((p, q) => p.d0 - q.d0);
}
