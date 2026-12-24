/* 백현동 카페거리's second picture. Where the stream passes under the way the second time a house stands across the whole street, on piers, three arches through it: a clock in its gable, flower
   boxes, a low timbered passage over the water. Behind it the sky is gone: umbrellas in five colours hang from house to house all the way down the street, their light and shadow on the paving.
   Built with the street's own chunks (js/promenade.js calls it), in its materials: no mesh of its own */
import * as TX from './tex.js';
export const GATE = [2059, 2071], HUNG = [2075, 2208], PIER = 6.05;   // the house across the street, front and back; the umbrellas, from and to; its two piers in the street, this far from the middle
const lerp = (a, b, t) => a + (b - a) * t;
// the piers in the street: something solid [x, d, half width, half length]
export const solids = () => [-1, 1].flatMap(s => GATE.map((d, i) => [s * PIER, d + (i ? -.45 : .45), .4, .45]));
export function across(T, H, D, a, b, X) { gate(T, H, D, a, b, X); hung(T, H, a, b, X); }
function gate(T, H, D, a, b, { KIT, Y, FACE, mob }) {
  const [g0, g1] = GATE; if ((g0 + g1) / 2 < a || (g0 + g1) / 2 >= b) return; const { W, HC, PANE, LAMP, hex, mul } = KIT, r = TX.rng(77), C = hex('#c98f70'), CR = hex('#d8cbb2'), DK = hex('#3a4a44'), z = d => T.dc - d, F0 = Y + 5.3, TOP = Y + 11.7, N = mob ? 10 : 16;
  const open = [[-10.6, -PIER - .4, 2.9, 1], [-PIER + .4, PIER - .4, 3.3, 1.8], [PIER + .4, 10.6, 2.9, 1]];
  for (const [d, s] of [[g0, 1], [g1, -1]]) {   // s 1: the side one comes to; -1: the side one leaves by
    const q = (x0, x1, y0, y1, l, c, o = 0, K = H, uv) => s > 0 ? K.quad([x0, y0, z(d) + o], [x1, y0, z(d) + o], [x1, y1, z(d) + o], [x0, y1, z(d) + o], l, c, uv) : K.quad([-x0, y0, z(d) - o], [-x1, y0, z(d) - o], [-x1, y1, z(d) - o], [-x0, y1, z(d) - o], l, c, uv);
    const B = (x0, x1, y0, y1, o0, o1, l, c, f, K = H) => K.box(x0, x1, y0, y1, s > 0 ? z(d) + o0 : z(d) - o1, s > 0 ? z(d) + o1 : z(d) - o0, l, c, f);
    let x = -FACE; for (const [p0, p1, sp, rise] of open) { q(x, p0, Y, F0, W.STUCCO, C); const m = (p0 + p1) / 2, h = (p1 - p0) / 2, Yt = t => Y + sp + rise * Math.sqrt(Math.max(0, 1 - t * t)); for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = -1 + 2 * (i + 1) / N, x0 = m + h * t0, x1 = m + h * t1, y0 = Yt(t0), y1 = Yt(t1), e = s > 0 ? [x0, x1, y0, y1] : [x1, x0, y1, y0], Z = z(d), I = z(d) - s * .9;
        H.quad([e[0], e[2], Z], [e[1], e[3], Z], [e[1], F0, Z], [e[0], F0, Z], W.STUCCO, C); const v = .24, k0 = [m + (h + v) * t0, Y + sp + (rise + v) * Math.sqrt(Math.max(0, 1 - t0 * t0))], k1 = [m + (h + v) * t1, Y + sp + (rise + v) * Math.sqrt(Math.max(0, 1 - t1 * t1))], ek = s > 0 ? [k0, k1] : [k1, k0], o = s * .035; H.quad([e[0], e[2], Z + o], [e[1], e[3], Z + o], [ek[1][0], ek[1][1], Z + o], [ek[0][0], ek[0][1], Z + o], W.STONE, mul(CR, .9 + (i % 2) * .12));
        s > 0 ? H.quad([x1, y1, Z], [x0, y0, Z], [x0, y0, I], [x1, y1, I], W.STUCCO, mul(C, .8)) : H.quad([x0, y0, Z], [x1, y1, Z], [x1, y1, I], [x0, y0, I], W.STUCCO, mul(C, .8)); }
      x = p1; }
    q(x, FACE, Y, F0, W.STUCCO, C); for (const [x0, x1] of [[-FACE, -10.6], [-PIER - .4, -PIER + .4], [PIER - .4, PIER + .4], [10.6, FACE]]) { B(x0, x1, Y, Y + 3.2, -.9, 0, W.STUCCO, mul(C, .92), 'RLB'); B(x0 - .06, x1 + .06, Y, Y + .7, -.96, .06, W.STONE, CR, 'FBRLT'); B(x0 - .08, x1 + .08, Y + 2.86, Y + 3.02, -.96, .08, W.STONE, CR, 'FBRLTD'); }
    // two floors of windows, a stone course under each, flowers before the lower ones
    B(-FACE, FACE, F0 + .25, F0 + .5, 0, .12, W.STONE, CR, 'FTDRL'); B(-FACE, FACE, F0 + 3.45, F0 + 3.6, 0, .08, W.STONE, CR, 'FTD'); const hs = Array.from({ length: 7 }, (_, i) => -10.2 + i * 3.4);
    for (const [y0, y1, k] of [[F0 + 1, F0 + 3, 0], [F0 + 4.1, F0 + 5.75, 1]]) { const lo = k ? F0 + 3.1 : F0; q(-FACE, FACE, lo, y0, W.STUCCO, C); q(-FACE, FACE, y1, k ? TOP : F0 + 3.1, W.STUCCO, C); let w = -FACE; for (const m of [...hs, null]) { q(w, m === null ? FACE : m - .72, y0, y1, W.STUCCO, C); if (m === null) break; w = m + .72;
        const n = Math.floor(r() * 8), u = n % 4 / 4, v = (n >> 2) / 2; q(m - .72, m + .72, y0, y1, PANE, [1, 1, 1], -.14, H, [u + .006, v + .49, u + .244, v + .49, u + .244, v + .01, u + .006, v + .01]); const M = s * m; B(M - .72, M - .66, y0, y1, -.14, 0, W.PLAIN, DK, 'FR'); B(M + .66, M + .72, y0, y1, -.14, 0, W.PLAIN, DK, 'FL'); B(M - .03, M + .03, y0, y1, -.13, -.09, W.PLAIN, DK, 'F'); B(M - .72, M + .72, y1 - .06, y1, -.14, 0, W.PLAIN, DK, 'FD'); B(M - .72, M + .72, y0 + 1.2, y0 + 1.26, -.13, -.08, W.PLAIN, DK, 'F'); B(M - .84, M + .84, y0 - .1, y0, -.14, .1, W.STONE, CR, 'FTRL');
        if (!k) { B(M - .74, M + .74, y0 + .02, y0 + .24, .06, .34, W.WOOD, HC.woodDark, 'FRLTD', D); for (const e of [-.48, 0, .48]) T.L.dome(M + e, y0 + .3, z(d) + s * .22, .34, .3, .24, mob ? 10 : 18, r() < .6 ? 2 : 1, .3, r, { seg: 5, ring: 2, base: -.7 }); } } }
    // the cornice, the gable, the clock
    B(-FACE, FACE, TOP - .02, TOP + .22, -.4, .3, W.STONE, CR, 'FTDRL'); const Z = z(d), P = s > 0 ? [[-3.2, TOP + .2], [3.2, TOP + .2], [0, TOP + 2.5]] : [[3.2, TOP + .2], [-3.2, TOP + .2], [0, TOP + 2.5]]; H.quad([...P[0], Z], [...P[1], Z], [...P[2], Z], [...P[2], Z], W.STUCCO, C); for (const e of [-1, 1]) { const o = .22, L = [[e * 3.4, TOP + .16], [0, TOP + 2.6]], U = [[e * 3.4, TOP + .4], [0, TOP + 2.84]], c = e * s > 0; const f = c ? [L[0], U[0], U[1], L[1]] : [L[0], L[1], U[1], U[0]]; H.quad(...f.map(p => [...p, Z + s * o]), W.STONE, CR); const tp = c ? [U[0], [U[0][0], U[0][1], 1], [U[1][0], U[1][1], 1], U[1]] : [U[1], [U[1][0], U[1][1], 1], [U[0][0], U[0][1], 1], U[0]]; H.quad(...tp.map(p => [p[0], p[1], Z + s * (p[2] ? -.4 : o)]), W.STONE, CR); const un = tp.slice().reverse(); H.quad(...un.map(p => [p[0], p[1] - .24, Z + s * (p[2] ? -.4 : o)]), W.STONE, mul(CR, .6)); }
    { const cy = TOP + 1.05, R = .72, m = 16, at = (i, k, o) => [Math.cos(i / m * 6.2832) * k * s, cy + Math.sin(i / m * 6.2832) * k, Z + s * o]; for (let i = 0; i < m; i++) { H.quad(at(i, 0, .05), at(i, R, .05), at(i + 1, R, .05), at(i + 1, R, .05), W.PLAIN, hex('#e9e2d0')); H.quad(at(i, R, .06), at(i, R + .1, .06), at(i + 1, R + .1, .06), at(i + 1, R, .06), W.PLAIN, DK); if (i % 4 === 0 || !mob) { const c = Math.cos(i / m * 6.2832), n = Math.sin(i / m * 6.2832); B(c * .6 - .03, c * .6 + .03, cy + n * .6 - .03, cy + n * .6 + .03, .05, .07, W.PLAIN, DK, 'F'); } } B(-.03, .03, cy, cy + .52, .06, .08, W.PLAIN, DK, 'F'); B(s > 0 ? 0 : -.36, s > 0 ? .36 : 0, cy - .03, cy + .03, .06, .08, W.PLAIN, DK, 'F'); }
  }
  // its roof, and the passage underneath: joists of dark timber, a lamp on a chain in every second bay
  const d0 = g0 + .4, d1 = g1 - .4; H.quad([-FACE, TOP + .2, z(d0)], [FACE, TOP + .2, z(d0)], [FACE, TOP + .2, z(d1)], [-FACE, TOP + .2, z(d1)], W.CONC, HC.conc); H.quad([-FACE, F0, z(g1)], [FACE, F0, z(g1)], [FACE, F0, z(g0)], [-FACE, F0, z(g0)], W.WOOD, mul(HC.wood, 1.35)); for (let d = g0 + 1.3; d < g1 - .8; d += 1.25) H.box(-FACE, FACE, F0 - .26, F0, z(d) - .1, z(d) + .1, W.WOOD, mul(HC.wood, .85), 'FBD'); for (const x of [-PIER, PIER]) H.box(x - .16, x + .16, F0 - .56, F0 - .24, z(g1 - .9), z(g0 + .9), W.WOOD, mul(HC.wood, .85), 'RLD');
  for (const [x, d] of [[-3.6, 2062.6], [3.8, 2064.6], [-1.5, 2067.2], [8.4, 2065], [-8.6, 2065]]) { D.rod([x, F0, z(d)], [x, F0 - .75, z(d)], .012, W.PLAIN, HC.black, 3); H.box(x - .15, x + .15, F0 - 1.12, F0 - .78, z(d) - .15, z(d) + .15, LAMP, hex('#f0c684'), 'FBRLD'); H.box(x - .19, x + .19, F0 - .78, F0 - .73, z(d) - .19, z(d) + .19, W.PLAIN, HC.black, 'FBRLT'); }
}
/* ---------- umbrellas ---------- */
const COLS = ['#d8a32a', '#c9553f', '#2f8a86', '#d9cfba', '#cf7f8f'];
function hung(T, H, a, b, { KIT, Y, FACE, mob, trees }) {
  const { W, HC, CLOTH, hex, mul } = KIT, cs = COLS.map(c => hex(c)), n = mob ? 6 : 8, sx = mob ? 2 : 1.7, sd = mob ? 2.7 : 2.3, m = Math.floor(9.8 / sx);
  for (let d = HUNG[0], k = 0; d < HUNG[1]; d += sd, k++) {
    if (d < a || d >= b) continue; const r = TX.rng(3000 + k), z = T.dc - d, top = Y + 6.5 + Math.sin(k * .55) * .35, sag = .75, at = x => top - sag * (1 - (x / FACE) ** 2);
    for (let i = 0; i < 6; i++) { const x0 = lerp(-FACE, FACE, i / 6), x1 = lerp(-FACE, FACE, (i + 1) / 6); for (const s of [1, -1]) { const p = s > 0 ? [x0, x1] : [x1, x0]; H.quad([p[0], at(p[0]) - .012, z], [p[1], at(p[1]) - .012, z], [p[1], at(p[1]) + .012, z], [p[0], at(p[0]) + .012, z], W.PLAIN, HC.black); } }
    for (let i = -m; i <= m; i++) {
      const x = i * sx + (k % 2 ? sx / 2 : 0) + (r() - .5) * .3; if (Math.abs(x) > 9.9 || trees.some(t => Math.hypot(t[0] - x, t[1] - d) < 2.3) || r() < .06) continue;
      const R = .66 + r() * .1, h = .3, y = at(x) - .34 - r() * .22, c = mul(cs[(((k + i * 2) % 5) + 5 + (r() < .2 ? 1 : 0)) % 5], .85 + r() * .25), tx = (r() - .5) * .34, tz = (r() - .5) * .34, o = r(), P = Array.from({ length: n + 1 }, (_, j) => { const t = (j + o) / n * 6.2832, u = Math.cos(t) * R, v = -Math.sin(t) * R; return [x + u, y + u * tx + v * tz, z + v]; }), A = [x, y + h, z];
      for (let j = 0; j < n; j++) { const f = .9 + .14 * (j % 2); H.quad(P[j], P[j + 1], A, A, W.PLAIN, mul(c, f)); H.quad(P[j + 1], P[j], A, A, CLOTH, mul(c, f)); }
      H.rod([x - tx * .4, y - .4, z - tz * .4], A, .014, W.PLAIN, HC.woodDark, 3);
    }
  }
}
