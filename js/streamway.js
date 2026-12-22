// 킥라니 — 운중천 산책로 in numbers (no three.js here): the line and height of the trail through the valley, the stream beside it, and the
// ground between them. js/course.js takes the rider's way from here, js/streamside.js builds what is seen, main.js asks how high the ground is.
// d = metres along the course, x = metres to the right of the road's middle, y = height over the road.
import { LEGS } from './pangyo.js';

const lg = LEGS.find(l => l.kind === 'park'), TAU = Math.PI * 2, WR = 7.7, CURB = .16;
export const D0 = lg.d0, IN = D0 + 50, OUT = lg.d1, D1 = OUT + 50;          // the stretch; the trail leaves the pavement at IN and is back on it at OUT
export const G0 = IN - 6, G1 = OUT + 25, EDGE = 10.92, HALF = 2.2;          // the valley's ground runs from G0 to G1 and begins beside the pavement; half the trail's width
export const BRIDGES = [D0 + 200, D0 + 424], STONES = [D0 + 276, D0 + 476], WEIR = D0 + 347, CROSS = D0 + 520;   // foot bridges, stepping stones, the weir, where the trail crosses the stream
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), bell = t => Math.abs(t) >= 1 ? 0 : .5 + .5 * Math.cos(Math.PI * t);

/* ---------- the trail ---------- */
// it swings out from the pavement and down the bank, runs in long bends along the water, and climbs back out
const bends = d => 39.5 + 6.6 * Math.sin(TAU * (d - D0 - 98) / 236) + 1.3 * Math.sin(TAU * (d - D0) / 101 + .6);
export const x = d => WR + (bends(d) - WR) * sm((d - IN) / 132) * sm((OUT - d) / 130);
const waves = d => -2.36 + .38 * sm((d - WEIR + 40) / 70) + .42 * Math.sin(TAU * (d - D0 - 150) / 121) + .1 * Math.sin(TAU * d / 47) + .62 * bell((d - CROSS) / 27) - .4 * bell((d - BRIDGES[0]) / 40) - .55 * bell((d - BRIDGES[1]) / 40);   // up over the stream, down under the foot bridges
export const y = d => CURB + (waves(d) - CURB) * sm((d - IN - 33) / 48) * sm((OUT - 34 - d) / 50);
// the way as it was before the valley was dug, sampled as the course samples it: the trees' dice in main.js are still thrown round that line
const was1 = i => { if (i < IN) { const t = (i - D0) / 50; return WR * t * t * (3 - 2 * t); } if (i < IN + 50) return WR + (24 - WR) * sm((i - IN) / 50);
  if (i < OUT - 50) { const q = i - IN - 50, env = Math.min(1, q / 80, (OUT - 50 - i) / 80); return 24 + (7 * Math.sin(q / 42) + 2.5 * Math.sin(q / 17 + 1)) * env; }
  return i < OUT ? 24 + (WR - 24) * sm((i - OUT + 50) / 50) : WR + (0 - WR) * sm((i - OUT) / 50); };
export const was = d => { const i = Math.floor(d), f = d - i, a = Math.fround(was1(i)); return a + (Math.fround(was1(i + 1)) - a) * f; };
export const inValley = (d, m = 0) => d > G0 - m && d < G1 + m;

/* ---------- the stream: out of a culvert under the road, up along the trail, over a weir, under the trail and away ---------- */
export const PORTAL = D0 + 117;
export const LINE = (() => {   // its middle, a point a metre: x, d, half its width, the water's height, metres from the culvert
  const K = [[EDGE + .2, PORTAL], [14.5, PORTAL + 1], [19, PORTAL + 7], [22, PORTAL + 17]];
  for (let d = PORTAL + 30; d <= CROSS - 28; d += 11) K.push([x(d) - 11.6 - 2.4 * Math.sin(TAU * (d - D0 - 160) / 137), d]);
  const X = x(CROSS); K.push([X - 9, CROSS - 13], [X, CROSS], [X + 10.5, CROSS + 9], [X + 26, CROSS + 17], [X + 50, CROSS + 26], [X + 90, CROSS + 38], [X + 140, CROSS + 46], [X + 190, CROSS + 48]);
  const P = [], at = (a, b, c, e, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t);
  for (let i = 0; i < K.length - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], e = K[Math.min(K.length - 1, i + 2)]; for (let j = 0; j < 40; j++) P.push([at(a[0], b[0], c[0], e[0], j / 40), at(a[1], b[1], c[1], e[1], j / 40)]); }
  const L = []; let s = 0, n = 0, wS = 0;
  for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s >= n) { L.push({ x: P[i][0], d: P[i][1], s }); n++; if (P[i][1] < WEIR) wS = s; } }
  for (const p of L) {
    const e = p.s - wS;
    p.w = 2.7 + (1.05 + .5 * Math.sin(p.s / 19) + .3 * Math.sin(p.s / 7.7 + 1)) * sm(p.s / 24) + .6 * bell(e / 16);
    p.y = e < 0 ? -3.42 + .12 * p.s / wS : -2.94 + .1 * Math.min(1, e / 180); p.e = e;
  }
  return L;
})();
const NEAR = new Map();   // the points of the line by 20 m of d
LINE.forEach((p, i) => { for (let q = Math.floor((p.d - 30) / 20); q <= Math.floor((p.d + 30) / 20); q++) NEAR.has(q) ? NEAR.get(q).push(i) : NEAR.set(q, [i]); });
// how far a spot is from the water's edge (less than 0: in it), and the point of the line it is nearest to
export function water(px, d) { let a = 60, k = null; for (const i of NEAR.get(Math.floor(d / 20)) || []) { const p = LINE[i], q = Math.hypot(px - p.x, d - p.d) - p.w; if (q < a) { a = q; k = p; } } return { a, p: k }; }

/* ---------- the ground ---------- */
// the far bank's shoulder and the walk along it
export const rim = d => x(d) + 19 + 3 * Math.sin(d / 37), upper = d => rim(d) + 5 + 46 * (1 - sm((d - IN - 26) / 60)) + 40 * sm((d - CROSS + 34) / 50);
const top = (px, d) => .32 + (.34 + .3 * Math.sin(d / 29 + 1) + .22 * Math.sin(px / 13 + d / 41)) * sm((px - rim(d) + 4) / 10);
const bed = (p, a) => p.y - .1 - .5 * Math.min(1, -a / (p.w * .75)) ;
// every fixed line of the valley (pavement, trail, water's edge, shoulder) holds its height; what lies between is drawn smooth, near ones first
export function ground(px, d) {
  if (px <= EDGE + .25) return 0;
  const X = x(d), Y = y(d), b = Math.abs(px - X) - 2.9, { a, p } = water(px, d);
  if (a <= 0) return bed(p, a);
  const on = Y - .07; if (b <= 0 && a > 1.2) return on;
  let w = 0, h = 0; const add = (k, v, r) => { const q = r / (k * k + 1e-4); w += q; h += q * v; };
  add(Math.max(b, 0), on, 1); if (p) add(a, p.y - .02 + .34 * Math.min(a, 2.2), 1);
  if (px < X) add(px - EDGE - .25, 0, 1);
  else add(Math.max(rim(d) - px, 0) + .2 + 11 * (1 - sm(a / 24)), top(px, d), 1);
  const e = sm((d - G0) / 26) * sm((G1 - d) / 26), H = h / w;
  return (H + .07 * Math.sin(px * .9 + d * .31) * Math.sin(d * .23 - px * .4) * Math.min(1, Math.max(b, 0) / 4, a / 4)) * e + .02 * (1 - e);
}
// what a foot finds there: the ground, or a hand of water over the bed
export const footing = (px, d) => { if (!inValley(d) || px < EDGE) return px < EDGE ? CURB : 0; const { a, p } = water(px, d), g = a < 0 ? p.y - .12 : ground(px, d);
  return g + (y(d) - .07 - g) * sm((HALF + 3.4 - Math.abs(px - x(d))) / 2.8); };   // and on the trail the trail, also where the stream runs under it
// a foot bridge from the pavement to the far shoulder: where it lands, and its deck's height
export const span = d => { const x0 = EDGE - .5, x1 = rim(d) + 3.5; return { x0, x1, y: px => { const t = Math.min(1, Math.max(0, (px - x0) / (x1 - x0))), y1 = ground(x1, d) + .08; return .17 + (y1 - .17) * t + 2.05 * (4 * t * (1 - t)) ** 1.15; } }; };
