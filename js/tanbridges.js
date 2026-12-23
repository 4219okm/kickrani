// 킥라니 — the bridges over the 탄천 trail (zone 2), no two neighbours alike: concrete beams on round columns, painted steel boxes on wall piers,
// a deep curved box on slanted legs, plate girders on T-shaped piers; for walkers a white arch, a stayed bridge, a lattice girder. Under
// each road bridge the lawn is paved: benches, a painted wall, a water gauge on the pier. Built once each (js/riverside.js keeps them);
// what the rider can hit is unchanged: nothing. x: across the valley (u * W), z: 0 at the bridge's middle, + toward the rider.
import * as THREE from 'three';
import * as SS from './streamside.js';
import { Kit } from './tansigns.js';

const col = SS.col, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, shade = (k, v) => k.map(q => q * v);
const CONC = col(0xb4b0a7), PALECONC = col(0xc8c3b4), STEEL = col(0x4d545b), PALE = col(0xe4e6e4), WOOD = col(0x6b4a33);
export const YB = 7.4, PIERS = [-11.2, 13, 34, 57, 82, 110];   // the underside of the road bridges; where their piers stand (u)
// the looks: beam (what carries it), its colour, pier, rail, the rail's colour
const LOOK = {
  '백현교': { beam: 'beam', c: CONC, pier: 'round', rail: 'bars', r: col(0x5d7f96) },
  '수내교': { beam: 'box', c: col(0x2f7f86), pier: 'wall', rail: 'fence', r: col(0xd4d8d6) },
  '서현교': { beam: 'haunch', c: PALECONC, pier: 'legs', rail: 'flowers', r: col(0x2f4a3c) },
  '': { beam: 'beam', c: col(0x9fa7a4), pier: 'round', rail: 'fence', r: col(0x8a5a36) },
  '이매교': { beam: 'plate', c: col(0x7a2f28), pier: 'tee', rail: 'bars', r: col(0xc9ccc8) },
  '방아교': { beam: 'box', c: col(0x3f78ad), pier: 'wall', rail: 'flowers', r: col(0x55606a) },
  '하탑교': { beam: 'haunch', c: col(0xbfc4c0), pier: 'legs', rail: 'fence', r: col(0x2e6f9c) },
  '야탑교': { beam: 'plate', c: col(0x2f5f48), pier: 'tee', rail: 'panels', r: col(0x9fb8b4) },
  '사송교': { beam: 'box', c: col(0xb8842f), pier: 'round', rail: 'bars', r: col(0x7d4a2c) }
};
export const FOOT = ['arch', 'stayed', 'lattice'];   // the foot bridges, in turn along the trail

export function build(kind, dep, name, nth, { MOB, W, LV, FAR, x0 = 0 }) {
  const S = new SS.Solid(), T = new SS.Solid(), K = new Kit(), h = dep / 2, x = u => W * u;
  // a box across the valley, cut along and across so that it bends with the way; under: how dark its underside is
  const box = (s, u0, u1, y0, y1, z0, z1, k, under = .5, step = 14) => { const a = Math.min(x(u0), x(u1)), b = Math.max(x(u0), x(u1)), n = Math.max(1, Math.round((b - a) / step)), m = Math.max(1, Math.ceil((z1 - z0) / 12)); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n);
    s.quad([p, y0, z1], [q, y0, z1], [q, y1, z1], [p, y1, z1], [0, 0, 1], k); s.quad([q, y0, z0], [p, y0, z0], [p, y1, z0], [q, y1, z0], [0, 0, -1], k);
    for (let j = 0; j < m; j++) { const c = mix(z0, z1, j / m), d = mix(z0, z1, (j + 1) / m); s.quad([p, y1, d], [q, y1, d], [q, y1, c], [p, y1, c], [0, 1, 0], k); s.quad([p, y0, c], [q, y0, c], [q, y0, d], [p, y0, d], [0, -1, 0], shade(k, under)); } } };
  if (kind === 'foot') foot(FOOT[nth % 3], T, S, { MOB, W, LV, FAR, x });
  else {
    const L = LOOK[name] || LOOK[''], U0 = -130, U1 = 150, yb = YB, c = L.c, sides = MOB ? 10 : 16;
    box(S, U0, U1, yb + 1.25, yb + 1.6, -h, h, CONC, .34);   // the slab
    if (L.beam === 'beam') { const G = Math.max(3, Math.round(dep / 4.6)); for (let i = 0; i < G; i++) { const z = mix(-h + 1.5, h - 1.5, i / (G - 1)); box(S, U0, U1, yb, yb + 1.25, z - .42, z + .42, i === 0 || i === G - 1 ? c : shade(c, .62), .42); } }
    else if (L.beam === 'plate') { const G = Math.max(3, Math.round(dep / 5)); for (let i = 0; i < G; i++) { const z = mix(-h + 1.1, h - 1.1, i / (G - 1)), out = i === 0 ? -1 : i === G - 1 ? 1 : 0, k = out ? c : shade(c, .5); box(T, U0, U1, yb - .1, yb + 1.25, z - .04, z + .04, k, .5, 20); box(T, U0, U1, yb - .16, yb - .08, z - .3, z + .3, k, .5, 20); if (out) for (let u = U0 + 1; u < U1; u += MOB ? 5 : 2.6) T.box(x(u), yb - .08, yb + 1.25, z + out * .14, .05, .12, shade(c, .85)); }
      for (let u = -125; u < 150; u += 12) box(T, u - .1, u + .1, yb + .3, yb + .7, -h + 1.1, h - 1.1, shade(c, .45), .5); }
    else if (L.beam === 'box') { const G = Math.max(2, Math.round(dep / 8.5)), w = 1.9; for (let i = 0; i < G; i++) { const z = mix(-h + 2.7, h - 2.7, i / (G - 1)), n = 20; for (let j = 0; j < n; j++) { const p = mix(-150, 150, j / n), q = mix(-150, 150, (j + 1) / n); for (const e of [-1, 1]) { const o = (i === 0 && e < 0) || (i === G - 1 && e > 0), k = o ? c : shade(c, .5), a = [p, yb - .15, z + e * w * .72], b = [q, yb - .15, z + e * w * .72], d = [q, yb + 1.25, z + e * w], f = [p, yb + 1.25, z + e * w]; e > 0 ? T.quad(a, b, d, f, [0, -.37, .93], k) : T.quad(b, a, f, d, [0, -.37, -.93], k); } T.quad([p, yb - .15, z - w * .72], [q, yb - .15, z - w * .72], [q, yb - .15, z + w * .72], [p, yb - .15, z + w * .72], [0, -1, 0], shade(c, .5)); }
        for (const e of [-1, 1]) if (i === (e < 0 ? 0 : G - 1)) for (let u = U0; u < U1; u += MOB ? 8 : 4) T.bar([x(u), yb + 1.2, z + e * w], [x(u), yb + 1.25, z + e * (w + .72)], .06, .12, shade(c, .8)); } }
    else { const n = MOB ? 60 : 100, soffit = u => { let i = 0; while (i < PIERS.length - 1 && PIERS[i + 1] < u) i++; const a = u < PIERS[0] ? -40 : PIERS[i], b = u < PIERS[0] ? PIERS[0] : PIERS[i + 1] ?? 140, t = clamp((u - a) / (b - a), 0, 1); return yb + .55 - 1.05 * Math.pow(Math.abs(2 * t - 1), 2.2); };
      for (let i = 0; i < n; i++) { const p = mix(U0, U1, i / n), q = mix(U0, U1, (i + 1) / n), [P, Q] = W > 0 ? [p, q] : [q, p], yp = soffit(P), yq = soffit(Q), w = h - 2.6, m = Math.max(1, Math.ceil(w * 2 / 12)); for (const e of [-1, 1]) { const a = [x(P), yp, e * w], b = [x(Q), yq, e * w], d = [x(Q), yb + 1.25, e * (w + .9)], f = [x(P), yb + 1.25, e * (w + .9)]; e > 0 ? S.quad(a, b, d, f, [0, -.4, .92], c) : S.quad(b, a, f, d, [0, -.4, -.92], c); } for (let j = 0; j < m; j++) { const z0 = mix(-w, w, j / m), z1 = mix(-w, w, (j + 1) / m); S.quad([x(P), yp, z0], [x(Q), yq, z0], [x(Q), yq, z1], [x(P), yp, z1], [0, -1, 0], shade(c, .44)); } } }
    // the piers
    const y0 = -2.4, rows = dep > 60 ? 4 : dep > 26 ? 3 : dep > 14 ? 2 : 1, cp = shade(CONC, 1.02), front = [];
    for (const u of PIERS) { const X = x(u), at = rows > 1 ? Array.from({ length: rows }, (_, i) => mix(-h + 4.2, h - 4.2, i / (rows - 1))) : [0];
      if (L.pier === 'round') { for (const z of at) S.tube([[X, y0, z], [X, LV + .6, z], [X, LV + .9, z], [X, yb - .85, z]], .72, cp, sides); box(S, u - .85, u + .85, yb - .9, yb + (L.beam === 'box' ? -.15 : 0), -h + 1, h - 1, shade(CONC, .92), .55); front.push(at.at(-1) + .73); }
      else if (L.pier === 'wall') { const n = dep > 40 ? 2 : 1, l = (dep - 5) / n - (n > 1 ? 5 : 0); for (let i = 0; i < n; i++) { const m = n > 1 ? (i - .5) * (l + 5) : 0, z0 = m - l / 2, z1 = m + l / 2, top = yb - .15; box(S, u - .6, u + .6, y0, top, z0, z1, cp); for (const [z, e] of [[z0, -1], [z1, 1]]) { const p = []; for (let j = 0; j <= 6; j++) { const a = j / 6 * Math.PI; p.push([X + Math.cos(a) * .6, z + e * Math.sin(a) * .6, Math.cos(a), e * Math.sin(a)]); } for (let j = 0; j < 6; j++) { const A = p[j], B = p[j + 1], o = [(A[2] + B[2]) / 2, 0, (A[3] + B[3]) / 2]; e > 0 ? S.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], top, A[1]], [B[0], top, B[1]], o, cp) : S.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]], o, cp); } } if (i === n - 1) front.push(z1 + .61); } }
      else if (L.pier === 'legs') { for (const z of at) { S.box(X, y0, .3, z, 1.15, 1.5, shade(cp, .95)); for (const e of [-1, 1]) S.bar([X + e * .35, .2, z], [X + e * 1.9, yb - .35, z], 1.1, .42, cp); } front.push(at.at(-1) + 1.11); }
      else { const n = dep > 40 ? 3 : dep > 22 ? 2 : 1, l = (dep - 2.4) / n; for (let i = 0; i < n; i++) { const z = mix(-h + 1.2, h - 1.2, (i + .5) / n); S.tube([[X, y0, z], [X, yb - 1.9, z]], 1.02, cp, sides); for (const e of [-1, 1]) for (const s of [-1, 1]) { const a = [X + s * .85, yb - 2.1, z + e * .6], b = [X + s * .85, yb - .95, z + e * l * .49], c1 = [X + s * .85, yb - .16, z + e * l * .49], d = [X + s * .85, yb - .16, z]; const m = [X + s * .85, yb - 2.1, z]; S.quad(a, b, c1, d, [s, 0, 0], cp); S.quad(m, a, d, d, [s, 0, 0], cp); if (s > 0) S.quad([X - .85, yb - 2.1, z + e * .6], [X + .85, yb - 2.1, z + e * .6], [X + .85, yb - .95, z + e * l * .49], [X - .85, yb - .95, z + e * l * .49], [0, -.85, e * .5], shade(cp, .6)); } S.quad([X - .85, yb - 2.1, z - .6], [X + .85, yb - 2.1, z - .6], [X + .85, yb - 2.1, z + .6], [X - .85, yb - 2.1, z + .6], [0, -1, 0], shade(cp, .6)); for (const e of [-1, 1]) S.quad([X - .85, yb - .95, z + e * l * .49], [X + .85, yb - .95, z + e * l * .49], [X + .85, yb - .16, z + e * l * .49], [X - .85, yb - .16, z + e * l * .49], [0, 0, e], cp); if (i === n - 1) front.push(z + 1.03); } } }
    for (const [i, w, f] of [[1, .5, 1], [0, .42, 1]]) { const X = x(PIERS[i]), z = front[i] + .015; K.face([X - w / 2, -1.5, z], [X + w / 2, -1.5, z], [X + w / 2, 3.5, z], [X - w / 2, 3.5, z], [0, 0, 1], 'gauge'); K.box(X, -1.5, 3.55, z - .03, w / 2 + .03, .02, STEEL); }   // the water gauge, on the pier by the bank and on the first in the river
    // edges: the kerb beam with its drip, the rail, lights over the road
    for (const e of [-1, 1]) { const z = e * h, low = L.rail === 'fence' ? 1.85 : 2.45; box(S, U0, U1, yb + 1.05, yb + low, z - .16, z + .16, L.beam === 'beam' ? shade(CONC, 1.08) : shade(PALECONC, 1.02), .6); box(S, U0, U1, yb + 1, yb + 1.12, z - .2, z + .2, shade(CONC, .7));
      const st = MOB ? 6 : 3, R = L.r; if (L.rail === 'bars') { for (const y of [2.75, 3.1]) box(T, U0, U1, yb + y, yb + y + .07, z - .035, z + .035, R); for (let u = U0; u < U1; u += st) T.box(x(u), yb + 2.4, yb + 3.15, z, .04, .04, R); }
      else if (L.rail === 'fence') { box(T, U0, U1, yb + 3.02, yb + 3.12, z - .05, z + .05, R); box(T, U0, U1, yb + 1.98, yb + 2.03, z - .02, z + .02, R); for (let u = U0; u < U1; u += MOB ? .9 : .45) if (u > -50 && u < 72) T.box(x(u), yb + 1.85, yb + 3.05, z, .018, .018, R); for (let u = U0; u < U1; u += st) T.box(x(u), yb + 1.8, yb + 3.2, z, .06, .06, R); }
      else if (L.rail === 'flowers') { const F = [col(0xd2447a), col(0xe8e2da), col(0xc93a3a), col(0xe0a52e)]; for (const y of [2.72, 3.05]) box(T, U0, U1, yb + y, yb + y + .06, z - .03, z + .03, R); for (let u = U0; u < U1; u += st) T.box(x(u), yb + 2.4, yb + 3.1, z, .04, .04, R); let n = 0; for (let u = -48; u < 70; u += 3) { T.box(x(u), yb + 2.1, yb + 2.42, z + e * .34, 1.05, .16, col(0x5a4636)); for (let q = -2; q < 3; q++) T.box(x(u) + q * .42, yb + 2.4, yb + 2.62 + ((n * 7 + q * 3) % 4) * .05, z + e * (.34 + (q % 2) * .06), .2, .17, q % 2 ? col(0x3f6a30) : F[(n + q + 8) % 4], .9, .4); n++; } }
      else { for (let u = U0, i = 0; u < U1; u += 3, i++) { T.box(x(u), yb + 2.4, yb + 4.5, z, .06, .08, STEEL); T.box(x(u) + 1.5, yb + 2.5, yb + 4.4, z, 1.42, .025, i % 5 === 2 ? col(0x3f7f78) : R); } box(T, U0, U1, yb + 4.42, yb + 4.52, z - .05, z + .05, STEEL); }
      for (let u = -108; u < 150; u += 32) { T.tube([[x(u), yb + 2.4, z], [x(u), yb + 9.6, z], [x(u + .02), yb + 10, z - e * .5], [x(u), yb + 10.1, z - e * 2]], [.1, .07, .06, .05], STEEL, 5); T.box(x(u), yb + 10, yb + 10.12, z - e * 2.3, .16, .5, STEEL, 1, 0, true); } }
    under(K, h, x, x0, MOB);
  }
  return { S, T, K };
}
// the place under a road bridge: paving, a wall with waves painted on it that holds the slope, benches before it, a table for a game of janggi
export const underBenches = h => { const l = []; for (let z = -h + 4.5; z < h - 4; z += 8.5) l.push(z); return l; };
function under(K, h, x, x0, MOB) {
  const X = u => x0 + x(u), y = .1, k = [.36, .355, .34], n = Math.ceil(h * 2 / 6); for (let i = 0; i < n; i++) { const a = mix(h, -h, i / n), b = mix(h, -h, (i + 1) / n); for (let j = 0; j < 4; j++) { const p = mix(-15.5, -6.1, j / 4), q = mix(-15.5, -6.1, (j + 1) / 4), t = 1 + ((i * 3 + j * 5) % 4) * .05; K.face([X(p), y, a], [X(q), y, a], [X(q), y, b], [X(p), y, b], [0, 1, 0], 'pave', k.map(v => v * 1.55 * t)); } }
  K.box(X(-6.1), -.1, y, 0, .06, h, shade(CONC, .8)); const u = -15.5, H = 2.95, m = Math.max(1, Math.round((h * 2 - 1) / 15.5)), w = (h * 2 - 1) / m;
  for (let i = 0; i < Math.ceil(h / 5); i++) { const l = h * 2 / Math.ceil(h / 5); K.box(X(u - 2.65), -.3, H, h - l * (i + .5), 2.64, l / 2, shade(CONC, .9)); }
  for (let i = 0; i < m; i++) { const a = h - .5 - i * w, b = a - w, c = Math.ceil(w / 8), f = i % 2; for (let j = 0; j < c; j++) { const p = mix(a, b, j / c), q = mix(a, b, (j + 1) / c), t0 = f ? 1 - j / c : j / c, t1 = f ? 1 - (j + 1) / c : (j + 1) / c; K.face([X(u + .012), .3, p], [X(u + .012), .3, q], [X(u + .012), H - .18, q], [X(u + .012), H - .18, p], [Math.sign(x(1)), 0, 0], 'wave', [.92, .92, .92], [t0, 0, t1, 1]); } }
  for (const z of underBenches(h)) { for (const o of [-.17, 0, .17]) K.box(X(-14.3) + o, y + .42, y + .46, z, .07, .95, WOOD, 1, 0, true); for (const q of [.6, .78]) K.box(X(-14.62), y + q, y + q + .12, z, .02, .95, WOOD); for (const e of [-1, 1]) K.box(X(-14.36), y - .05, y + .9, z + e * .7, .27, .03, STEEL); }
  if (h > 11) { const z = 0; K.tube([[X(-9.2), y, z], [X(-9.2), y + .72, z]], .07, STEEL, 6); K.box(X(-9.2), y + .7, y + .76, z, .42, .42, PALECONC, 1, 0, true); for (const [a, b] of [[.75, 0], [-.75, 0], [0, .75], [0, -.75]]) K.box(X(-9.2) + a, y, y + .43, z + b, .17, .17, WOOD); }
}

function foot(look, T, S, { MOB, W, LV, FAR, x }) {
  const HW = 1.55, U0 = -31, U1 = FAR + 26, A0 = 9.6, A1 = FAR - 2, n = MOB ? 26 : 44, flat = look === 'lattice', yd = u => 6.35 + (flat ? .35 : 1.25) * Math.sin(clamp((u + 24) / (FAR + 40), 0, 1) * Math.PI);
  const C = look === 'lattice' ? col(0x6f3a2a) : PALE, R = look === 'stayed' ? col(0x4a5a66) : look === 'lattice' ? col(0x6f3a2a) : PALE, t = .42, rail = look !== 'lattice';
  for (let i = 0; i < n; i++) { const p = mix(U0, U1, i / n), q = mix(U0, U1, (i + 1) / n), [P, Q] = W > 0 ? [p, q] : [q, p], Ya = yd(P), Yb = yd(Q), X0 = x(P), X1 = x(Q);
    T.quad([X0, Ya, HW], [X1, Yb, HW], [X1, Yb, -HW], [X0, Ya, -HW], [0, 1, 0], look === 'lattice' ? WOOD : col(0x8d8f8c)); T.quad([X0, Ya - t, -HW], [X1, Yb - t, -HW], [X1, Yb - t, HW], [X0, Ya - t, HW], [0, -1, 0], shade(C, .5));
    for (const e of [-1, 1]) { const z = e * (HW + .02); T.quad([X0, Ya - t, z], [X1, Yb - t, z], [X1, Yb + .08, z], [X0, Ya + .08, z], [0, 0, e], C); if (!rail) continue; T.box(X0, Ya, Ya + 1.15, e * HW, .025, .025, R); T.bar([X0, Ya + 1.15, e * HW], [X1, Yb + 1.15, e * HW], .04, .035, R); for (const h of MOB ? [.6] : [.3, .57, .84]) T.bar([X0, Ya + h, e * HW], [X1, Yb + h, e * HW], .01, .01, R); } }
  const pier = (u, z, y1, r) => S.tube([[x(u), -2.4, z], [x(u), LV + .6, z], [x(u), LV + .9, z], [x(u), y1, z]], r, CONC, MOB ? 10 : 16);
  if (look === 'arch') {
    const m = MOB ? 18 : 30, arch = (t, e) => { const u = mix(A0, A1, t), k = 4 * t * (1 - t); return [x(u), yd(u) - .25 + 7.6 * k, e * mix(HW + .3, .75, k)]; };
    for (const e of [-1, 1]) { const p = []; for (let i = 0; i <= m; i++) p.push(arch(i / m, e)); T.tube(p, .24, PALE, MOB ? 6 : 10); for (let i = 1; i < 12; i++) { const q = arch(i / 12, e), u = mix(A0, A1, i / 12); T.tube([[x(u), yd(u), e * HW], q], .025, PALE, 4); } } for (const t of [.28, .4, .5, .6, .72]) T.tube([arch(t, -1), arch(t, 1)], .09, PALE, 6);
    for (const u of [A0, A1, -12]) pier(u, 0, yd(u) - .4, u < 0 ? .4 : .62);
  } else if (look === 'stayed') {   // one tall white A in the river, cables fanned out to both banks
    const P = 13.5, top = 22, at = (y, e) => [x(P), y, e * mix(3.6, .18, clamp((y + 2) / (top + 1), 0, 1))]; for (const e of [-1, 1]) T.tube([at(-2, e), at(7, e), at(15, e), at(top + 1, e)], [.62, .5, .4, .3], PALE, MOB ? 7 : 10); T.tube([at(5.4, -1), at(5.4, 1)], .34, PALE, 7); T.tube([at(14, -1), at(14, 1)], .2, PALE, 6);
    const l = MOB ? 6 : 8; for (const e of [-1, 1]) for (const s of [-1, 1]) for (let i = 0; i < l; i++) { const u = P + s * mix(6.5, s > 0 ? 40 : 37, i / (l - 1)), y = mix(15.5, top + .4, i / (l - 1)); T.tube([[x(u), yd(u) + .1, e * HW], [x(P), y, at(y, e)[2]]], MOB ? .034 : .028, col(0xd7dbdc), 4); }
    for (const u of [-12.4, A1 + 6]) pier(u, 0, yd(u) - .4, .45);
  } else {   // lattice girders, as high as a rail, on twin columns
    const st = 2.9, h = 1.75, N = Math.round((U1 - U0) / st); for (const e of [-1, 1]) { const z = e * (HW + .06), at = (i, k) => { const u = mix(U0, U1, i / N); return [x(u), yd(u) + k, z]; }; for (let i = 0; i < N; i++) { T.bar(at(i, h), at(i + 1, h), .09, .09, C); T.bar(at(i, 0), at(i, h), .05, .05, C); T.bar(at(i, i % 2 ? h : 0), at(i + 1, i % 2 ? 0 : h), .05, .05, C); T.bar(at(i, .9), at(i + 1, .9), .02, .03, shade(C, 1.3)); } }
    for (const u of [-12.4, 11.5, 29, A1 + 4]) { for (const z of [-1.15, 1.15]) pier(u, z, yd(u) - .9, .32); S.box(x(u), yd(u) - .95, yd(u) - .42, 0, .42, 1.8, shade(CONC, .95), 1, 0, true); }
  }
}
