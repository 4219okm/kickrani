/* What the station square and the deck through the pond park are made of (js/plaza.js asks for it): the square's small granite slabs, its
   round planters and bike hoops, the deck of planks with its kerb, rail, reeds, viewing platforms and herons, and what stands on the roofs
   of the towers round the square (js/facade.js). Everything goes into the meshes (Build, js/facade.js) handed in; nothing here draws by itself. */
import * as THREE from 'three';
import * as TX from './tex.js';

const lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;

/* ---------- pictures ---------- */
const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const wrap = (c, linear) => { const t = new THREE.CanvasTexture(c); t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
function normalOf(src, k) {   // the relief a grey picture stands for
  const n = src.width, a = src.getContext('2d').getImageData(0, 0, n, n).data, [c, g] = canvas(n), im = g.createImageData(n, n), o = im.data, H = (x, y) => a[(((y + n) % n) * n + (x + n) % n) * 4];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = 127.5 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4; o[i] = 127.5 + dx * l; o[i + 1] = 127.5 + dy * l; o[i + 2] = 127.5 + l; o[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
const speckle = (g, n, r, k) => { const im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * k + (r() < .05 ? -k * .7 : 0); d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); };
// pale granite slabs, .6 x .3 m, in half bond: one picture is 6 m wide
export function slabs(mob) {
  const N = mob ? 512 : 1024, U = N / 10, V = N / 20, J = Math.max(1, N / 700), r = TX.rng(6021), [c, g] = canvas(N), [e, q] = canvas(N);
  g.fillStyle = '#918d86'; g.fillRect(0, 0, N, N); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  for (let y = 0; y < 20; y++) for (let x = -1; x < 10; x++) {
    const X = Math.round((x + (y % 2) / 2) * U), Y = Math.round(y * V), W = Math.round((x + 1 + (y % 2) / 2) * U) - X, H = Math.round((y + 1) * V) - Y, k = r(), v = (k < .07 ? .885 : k < .13 ? 1.05 : .965 + r() * .07), w = (r() - .5) * 5, l = 205 + r() * 50 | 0;
    for (const o of x < 0 && y % 2 ? [0, N] : [0]) { g.fillStyle = `rgb(${201 * v + w | 0},${198 * v | 0},${191 * v - w | 0})`; g.fillRect(X + o + J / 2, Y + J / 2, W - J, H - J); q.fillStyle = `rgb(${l},${l},${l})`; q.fillRect(X + o + J, Y + J, W - J * 2, H - J * 2); }
  }
  speckle(g, N, r, 15); return { map: wrap(c), normalMap: wrap(normalOf(e, mob ? .008 : .006), true) };
}
// boards 145 mm wide with a gap between them, weathered, two screws at each joist: one picture is 2.4 m; the boards lie along u
export function planks(mob) {
  const N = mob ? 512 : 1024, n = 16, V = N / n, gap = Math.max(2, V * .11), r = TX.rng(733), [c, g] = canvas(N), [e, q] = canvas(N);
  g.fillStyle = '#1d1712'; g.fillRect(0, 0, N, N); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  for (let y = 0; y < n; y++) {
    const joint = r() < .6 ? r() * N : -1, Y = y * V + gap / 2, H = V - gap;
    for (const [a, b] of joint < 0 ? [[0, N]] : [[0, joint - 1], [joint + 1, N]]) {
      const v = (.8 + r() * .34) * (y % 8 ? 1 : .84), gr = r(); g.fillStyle = `rgb(${lerp(158, 146, gr) * v | 0},${lerp(130, 130, gr) * v | 0},${lerp(100, 114, gr) * v | 0})`; g.fillRect(a, Y, b - a, H); q.fillStyle = `rgb(${200 + r() * 50 | 0},0,0)`; q.fillRect(a, Y + 1, b - a, H - 2);
      for (let i = 0; i < 9; i++) { const yy = Y + r() * H, l = (.2 + r() * .8) * (b - a), x = a + r() * (b - a - l); g.fillStyle = r() < .6 ? `rgba(52,38,24,${.1 + r() * .2})` : `rgba(226,206,176,${.08 + r() * .12})`; g.fillRect(x, yy, l, Math.max(.6, N / 1024 * (.6 + r() * 1.6))); }
    }
    g.fillStyle = 'rgba(20,16,12,.32)'; g.fillRect(0, Y + H - H * .1, N, H * .1);
    for (let k = 0; k < 4; k++) for (const t of [.26, .74]) { g.fillStyle = 'rgba(40,36,32,.75)'; g.beginPath(); g.arc((k + .5) * N / 4, Y + H * t, Math.max(.9, N / 400), 0, 7); g.fill(); }
  }
  speckle(g, N, r, 12); return { map: wrap(c), normalMap: wrap(normalOf(e, mob ? .012 : .01), true) };
}

/* ---------- on the square ---------- */
// a round planter: a ring of stone one can sit on, r wide, from y0 to y1; the earth goes into `soil`
export function drum(b, soil, x, y0, y1, z, r, wall = .42, n = 16) {
  const P = (a, q, y) => [x + Math.cos(a) * q, y, z + Math.sin(a) * q], ri = r - wall;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, m = (a + c) / 2, u0 = a * r, u1 = c * r, nx = Math.cos(m), nz = Math.sin(m);
    b.quad(P(c, r - .06, y0), P(a, r - .06, y0), P(a, r, y1 - .1), P(c, r, y1 - .1), [nx, 0, nz], [u1, 0, u0, 0, u0, .5, u1, .5]); b.quad(P(c, r, y1 - .1), P(a, r, y1 - .1), P(a, r, y1), P(c, r, y1), [nx, 0, nz], [u1, .4, u0, .4, u0, .5, u1, .5]);
    b.quad(P(c, r, y1), P(a, r, y1), P(a, ri, y1), P(c, ri, y1), [0, 1, 0], [u1, 0, u0, 0, u0, wall, u1, wall]); b.quad(P(a, ri, y1 - .12), P(c, ri, y1 - .12), P(c, ri, y1), P(a, ri, y1), [-nx, 0, -nz]);
    soil.quad(P(c, ri, y1 - .1), P(a, ri, y1 - .1), [x, y1 + .02, z], [x, y1 + .02, z], [0, 1, 0]); }
}
// hoops of bent tube to lock a bicycle to: n of them in a row along z
export function hoops(b, x, y, z, n, step = .72) { for (let i = 0; i < n; i++) { const q = z + (i - (n - 1) / 2) * step; for (const e of [-.36, .36]) b.box(x + e, y, y + .78, q, .025, .025); b.box(x, y + .74, y + .79, q, .385, .025, 1, 0, true); b.box(x, y + .4, y + .43, q, .36, .018, 1, 0, true); } }

/* ---------- the deck ---------- */
/* boards across, a frame of long boards at both sides, a kerb beam, posts and a handrail of wood with steel wires, piles below. From s0 to s1
   (z = -(s - ref)), hw: half of what is ridden on; y(s): its height; open: [side, s from, s to] where the rail stops for a platform.
   T: { top: boards, wood: beams and rails (coloured), wire } */
export function deck(T, { s0, s1, hw, ref, y, open = [] }) {
  const { top, wood, wire } = T, k = hw + .35, P = 2.4, shut = (e, s) => !open.some(o => o[0] === e && s > o[1] - .1 && s < o[2] + .1);
  for (let s = s0; s < s1 - .01; s += 2) {
    const e1 = Math.min(s1, s + 2), ya = y(s), yb = y(e1), za = -(s - ref), zb = -(e1 - ref), q = k - .3, slope = (yb - ya);
    { const w = .9 + .14 * Math.abs(Math.sin(s * 5.3) + Math.sin(s * 2.1)) / 2; top.tint(new THREE.Color(w, w * .985, w * .96)); }   // no two lengths of it weathered alike
    top.quad([-q, ya, za], [q, ya, za], [q, yb, zb], [-q, yb, zb], [0, 1, 0], [-q / P, s / P, q / P, s / P, q / P, e1 / P, -q / P, e1 / P]);
    for (const e of [-1, 1]) {
      const [xa, xb] = e > 0 ? [q, k] : [-k, -q]; top.quad([xa, ya + .003, za], [xb, ya + .003, za], [xb, yb + .003, zb], [xa, yb + .003, zb], [0, 1, 0], [s / P, .0665, s / P, .1835, e1 / P, .1835, e1 / P, .0665]);   // two boards lengthwise frame it
      const beam = (x, h0, h1, w, c, bot) => { wood.tint(c); const L = (X, h) => [[X, ya + h, za], [X, yb + h, zb]], [a0, a1] = L(x - w, h0), [b0, b1] = L(x + w, h0), [c0, c1] = L(x + w, h1), [d0, d1] = L(x - w, h1); wood.quad(b0, b1, c1, c0, [1, 0, 0]); wood.quad(a1, a0, d0, d1, [-1, 0, 0]); wood.quad(d0, c0, c1, d1, [0, 1, 0]); if (bot) wood.quad(a0, a1, b1, b0, [0, -1, 0]); };
      beam(e * (k - .17), .05, .19, .075, '#6b543c', 0); wood.tint('#4c3c2c'); wood.box(e * (k - .17), ya, ya + .06, za - .3, .06, .16);   // the kerb: a beam on blocks, the rain runs out under it
      beam(e * (k - .02), -.34, -.03, .05, '#5a4633', 0);
      if (shut(e, s + 1)) { beam(e * (k - .06), 1.08, 1.14, .085, '#8d7355', 1); beam(e * (k - .06), .93, 1.0, .025, '#6b543c', 1); for (const h of [.34, .54, .74]) wire.quad(...(v => e > 0 ? v : [v[1], v[0], v[3], v[2]])([[e * (k - .06), ya + h - .008, za], [e * (k - .06), yb + h - .008, zb], [e * (k - .06), yb + h + .008, zb], [e * (k - .06), ya + h + .008, za]]), [e, 0, 0]); }
      if (shut(e, s) || shut(e, s - 1)) { wood.tint('#74603f').box(e * (k - .06), ya - .1, ya + 1.08, za, .055, .055); }
      if (Math.round(s - s0) % 6 === 0) wood.tint('#3f342a').box(e * (k - .4), 0, ya - .1, za, .12, .12);
    }
  }
}
/* a platform beside the deck: from its edge (side e) `out` metres over the water, from a to b along the way; rails on its three free sides,
   two benches looking out, a board that tells of the birds. Returns where people sit and stand: [x, s, yaw, sits] */
export function platform(T, { e, a, b, out, hw, ref, y }) {
  const { top, wood, wire } = T, k = hw + .35, P = 2.4, Y = y((a + b) / 2) - .004, z = s => -(s - ref), x0 = e * (k - .02), x1 = e * (k + out), X0 = Math.min(x0, x1), X1 = Math.max(x0, x1), box = (x, y0, y1, s, hx, hs, c, bot = false) => wood.tint(c).box(x, Y + y0, Y + y1, z(s), hx, hs, 1, 0, bot);
  top.tint('#f2eee6').quad([X0, Y, z(a)], [X1, Y, z(a)], [X1, Y, z(b)], [X0, Y, z(b)], [0, 1, 0], [a / P, X0 / P, a / P, X1 / P, b / P, X1 / P, b / P, X0 / P]);
  const m = (a + b) / 2, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0) / 2, h = (b - a) / 2; box(cx, -.32, -.03, a, w, .06, '#5a4633'); box(cx, -.32, -.03, b, w, .06, '#5a4633'); box(x1, -.32, -.03, m, .06, h, '#5a4633');
  for (const [s, hx, hs, x] of [[a, w, .085, cx], [b, w, .085, cx], [m, .085, h, x1]]) { box(x, 1.08, 1.14, s, hx, hs, '#8d7355', true); box(x, .05, .17, s, Math.min(hx, w), hs < .1 ? .06 : hs, '#6b543c'); for (const q of [.34, .54, .74]) wire.box(x, Y + q - .008, Y + q + .008, z(s), hx > .1 ? hx : .008, hs > .1 ? hs : .008); }
  const n = Math.round(h * 2 / 1.8), o = Math.round(w * 2 / 1.8); for (let i = 0; i <= n; i++) box(x1, -.1, 1.08, lerp(a, b, i / n), .055, .055, '#74603f'); for (const s of [a, b]) for (let i = 0; i < o; i++) box(lerp(x0, x1, i / o), -.1, 1.08, s, .055, .055, '#74603f');
  for (const [x, s] of [[x1 - e * .4, a + .4], [x1 - e * .4, b - .4], [x1 - e * .4, m], [cx, a + .4], [cx, b - .4]]) wood.tint('#3f342a').box(x, 0, Y - .1, z(s), .12, .12);
  const who = []; for (const s of [m - h * .5, m + h * .5]) { const x = x1 - e * 1.75; for (let i = 0; i < 4; i++) box(x - .21 + i * .14, .41, .45, s, .06, .9, '#8a6a48', true); for (let i = 0; i < 3; i++) box(x - e * (.27 + i * .02), .55 + i * .13, .65 + i * .13, s, .02, .9, '#8a6a48', true); for (const q of [-.7, .7]) { box(x, 0, .41, s + q, .2, .035, '#34383b'); box(x - e * .27, .4, .95, s + q, .022, .03, '#34383b'); } who.push([x + e * .02, s - .35, e * Math.PI / 2, 1]); }
  { const x = x1 - e * .5; box(x, 0, .85, m, .04, .05, '#34383b'); wood.tint('#d9d6cb').quad(...(q => e > 0 ? q : [q[1], q[0], q[3], q[2]])([[x - e * .28, Y + .84, z(m - .5)], [x - e * .28, Y + .84, z(m + .5)], [x + e * .2, Y + 1.12, z(m + .5)], [x + e * .2, Y + 1.12, z(m - .5)]]), [-e * .5, .86, 0]); }
  who.push([x1 - e * .55, m + 1.3, e * Math.PI / 2, 0]); return who;
}
// bulrushes: thin stalks with their brown heads, and a pair of long leaves; [x, y, z, height, lean]
export function cattails(b, L, r) {
  for (const [x, y, z, h, l] of L) { const a = r() * TAU, dx = Math.cos(a) * l, dz = Math.sin(a) * l, X = x + dx, Z = z + dz, t = .012, u = Math.cos(a + 1.3), v = Math.sin(a + 1.3), g = r() < .5 ? '#6f7f3e' : '#7f8648';
    b.tint(g); for (const s of [1, -1]) { b.quad(...(q => s > 0 ? q : [q[1], q[0], q[3], q[2]])([[x - u * t, y, z - v * t], [x + u * t, y, z + v * t], [X + u * t, y + h, Z + v * t], [X - u * t, y + h, Z - v * t]]), [-v * s, 0, u * s]); }
    b.tint('#4a3020'); const H = .2 + r() * .08, y0 = y + h - H - .1, R = .021 + r() * .006, n = 5; for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, cx = lerp(x, X, .9), cz = lerp(z, Z, .9), A = (k, yy, w = R) => [cx + Math.cos(k) * w, yy, cz + Math.sin(k) * w]; b.quad(A(q, y0), A(p, y0), A(p, y0 + H), A(q, y0 + H), [Math.cos((p + q) / 2), 0, Math.sin((p + q) / 2)]); } }
}
// a white heron standing in the shallows, its neck drawn up or stretched; it looks along yaw
export function heron(b, x, y, z, yaw, s = 1, up = 1) {
  const c = Math.cos(yaw), n = Math.sin(yaw), at = (a, h, f) => [x + (a * c + f * n) * s, y + h * s, z + (f * c - a * n) * s];   // a: to its side, f: ahead
  const ball = (h, f, ra, rh, rf, tilt, col, N = 7, M = 5) => { b.tint(col); const ct = Math.cos(tilt), st = Math.sin(tilt), P = (i, j) => { const p = -Math.PI / 2 + j / M * Math.PI, q = i / N * TAU, u = Math.cos(p) * Math.cos(q), v = Math.sin(p), w = Math.cos(p) * Math.sin(q), dh = v * rh * ct + w * rf * st, df = w * rf * ct - v * rh * st; return at(u * ra, h + dh, f + df); };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)], a = q[0], d = [q[2][0] - a[0], q[2][1] - a[1], q[2][2] - a[2]], e = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]]; let m = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const o = at(0, h, f), k = Math.sign(m[0] * (a[0] - o[0]) + m[1] * (a[1] - o[1]) + m[2] * (a[2] - o[2])) || 1, l = Math.hypot(...m) || 1; m = m.map(v => v / l * k); b.quad(...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), m); } };
  const limb = (p, q, r0, r1, col, N = 4) => { b.tint(col); const A = at(...p), B = at(...q), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), w = d.map(v => v / l), t = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]], ul = Math.hypot(...u); for (let i = 0; i < 3; i++) u[i] /= ul; const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, e = (i + 1) / N * TAU, m = (a + e) / 2, R = (O, k, r) => O.map((o, j) => o + (u[j] * Math.cos(k) + v[j] * Math.sin(k)) * r * s); b.quad(R(A, a, r0), R(A, e, r0), R(B, e, r1), R(B, a, r1), [0, 1, 2].map(j => u[j] * Math.cos(m) + v[j] * Math.sin(m))); } };
  const W = '#dedfda', D = '#2c2c2a', nk = up ? [[0, .68, .17], [0, .84, .25], [0, 1.0, .19], [0, 1.12, .23]] : [[0, .68, .17], [0, .76, .27], [0, .84, .2], [0, .88, .25]];
  ball(.62, 0, .1, .12, .27, .25, W); ball(.55, -.27, .045, .035, .13, .5, W, 5, 4); for (let i = 0; i < 3; i++) limb(nk[i], nk[i + 1], .045 - i * .008, .037 - i * .006, W, 5); const [, hh, hf] = nk[3]; ball(hh + .02, hf + .03, .032, .034, .06, 0, W, 5, 4); limb([0, hh + .015, hf + .07], [0, hh - .01, hf + .22], .013, .002, '#c79a2e', 3);
  for (const e of [-.045, .045]) limb([e, .53, -.02], [e, 0, 0], .011, .01, D, 3);
}

/* ---------- on the roofs ---------- */
const inside = (o, x, z) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [u, v] = o[j]; if ((b > z) !== (v > z) && x < (u - a) * (z - b) / (v - b) + a) c = !c; } return c; };
/* what a big roof carries: rows of cooling units behind the parapet, a field of solar panels, a helipad, ducts. o: its outline, y: its height,
   hole: an outline that already stands on it, pad: a helipad in its middle. Coloured by tint */
export function roof(b, o, y, seed, { hole = null, pad = false } = {}) {
  const r = TX.rng(9100 + seed); let L = 0, ux = 1, uz = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L) { L = l; ux = (q[0] - p[0]) / l; uz = (q[1] - p[1]) / l; } });
  let cx = 0, cz = 0, R = 0; for (const [x, z] of o) { cx += x / o.length; cz += z / o.length; } for (const [x, z] of o) R = Math.max(R, Math.hypot(x - cx, z - cz));
  const at = (u, v) => [cx + ux * u - uz * v, cz + uz * u + ux * v], taken = [], fits = (u, v, a, c, m = 1.4) => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]]) { const [x, z] = at(u + i * (a + m), v + j * (c + m)); if (!inside(o, x, z) || hole && inside(hole, x, z)) return false; } return !taken.some(t => Math.abs(t[0] - u) < t[2] + a && Math.abs(t[1] - v) < t[3] + c); };
  const box = (u, v, h0, h1, a, c, col) => { const [x, z] = at(u, v); b.tint(col).box(x, y + h0, y + h1, z, a, c, ux, uz); };
  for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) continue; const dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, m = 1.6; b.tint('#a6a7a2').bar((p[0] + q[0]) / 2 - dz * m * .5, y + .02, y + .14, (p[1] + q[1]) / 2 + dx * m * .5, Math.max(.4, l / 2 - m), .22, dx, dz, false); }   // the walk along the parapet
  if (pad) { const N = 28, disc = (r0, r1, h, col) => { b.tint(col); for (let i = 0; i < N; i++) { const a = i / N * TAU, e = (i + 1) / N * TAU, P = (k, q) => { const [x, z] = at(Math.cos(k) * q, Math.sin(k) * q); return [x, y + h, z]; }; b.quad(P(a, r1), P(a, r0), P(e, r0), P(e, r1), [0, 1, 0]); } };
    const hp = pad; for (let i = 0; i < N; i++) { const a = i / N * TAU, e = (i + 1) / N * TAU, m = (a + e) / 2, P = (k, h) => { const [x, z] = at(Math.cos(k) * 8.6, Math.sin(k) * 8.6); return [x, y + h, z]; }; b.tint('#8f9290').quad(P(e, 0), P(a, 0), P(a, hp), P(e, hp), [ux * Math.cos(m) - uz * Math.sin(m), 0, uz * Math.cos(m) + ux * Math.sin(m)]); }
    disc(0, 8.6, hp, '#4f6a58'); disc(6.9, 7.5, hp + .03, '#d9d8d0'); disc(8.2, 8.5, hp + .03, '#c9a63a'); for (const e of [-1, 1]) box(e * 1.7, 0, hp, hp + .04, .4, 2.9, '#d9d8d0'); box(0, 0, hp, hp + .04, 1.4, .4, '#d9d8d0'); taken.push([0, 0, 9, 9]); }
  // solar panels in rows, leaning to the sun, over one part of the roof; cooling units in pairs over the rest
  const half = r() < .5 ? -1 : 1; let ns = 0, nc = 0;
  for (let u = -R + 2; u < R; u += 3.1) for (let v = -R + 3; v < R; v += 5.4) { if (u * half < R * .04 || ns > 34 || !fits(u, v, 1.1, 2.5)) continue; ns++; const [a, c, d, e] = [[-1, 2.45, .35], [-1, -2.45, .35], [1, -2.45, 1.05], [1, 2.45, 1.05]].map(([p, q, h]) => { const [x, z] = at(u + p, v + q); return [x, y + h, z]; }), up = ux * 0 - .33; b.tint(r() < .5 ? '#1c2b45' : '#223250').quad(a, d, c, e, [0, 1, 0]); b.p.length -= 12; b.n.length -= 12; b.t.length -= 8; b.c.length -= 12; b.i.length -= 6;
    b.quad(a, e, d, c, [up * ux, .944, up * uz]); box(u + .9, v, 0, .95, .05, 2.3, '#8f9496'); }
  for (let u = -R + 2; u < R; u += 3.4) for (let v = -R + 2; v < R; v += 2.7) { if (u * half > -R * .04 || nc > 26 || !fits(u, v, 1.25, .95) || r() < .22) continue; nc++; const h = 1.5 + r() * .6; box(u, v, .15, h, 1.25, .95, r() < .7 ? '#c3c6c4' : '#a9aeae'); box(u - .55, v, h, h + .12, .45, .45, '#3a3f42'); box(u + .55, v, h, h + .12, .45, .45, '#3a3f42'); }
}
