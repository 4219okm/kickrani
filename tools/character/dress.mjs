// Dresses the rider: a modelled young man in a hoodie and plain trousers becomes 킥라니's developer — jeans with a turned-up cuff,
// a heather-grey hoodie, trail-running shoes, glasses, a commuter helmet and a slim backpack. build.mjs calls the three steps:
//   shape(m)     before the mesh is simplified: the head a little smaller, hair pressed under the helmet, thicker soles, the cuffs
//   gear(m)      after it: everything worn on top, drawn up here and bound to the bones under it (same mesh, same textures)
//   paint(m, o)  the textures: cloth, denim, skin and shoes painted by where each texel lies on the figure, the fine shape of the full
//                mesh baked into the normal map, and a strip of swatches for the gear along the right and the bottom
// m: { pos, nor, uv, gj, gw, NV, idx, KEEP, JG }: the figure as bound (T-pose, facing +z), metres. No brand marks of any kind.
import sharp from 'sharp';
export const BODY = .8;   // the figure's own texture takes this share of the sheet, from its top left corner

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
let seed = 11; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, t) => p + (q - p) * t; const e = (dj, dk) => L(h3(i, j + dj, k + dk), h3(i + 1, j + dj, k + dk), a); return L(L(e(0, 0), e(1, 0), b), L(e(0, 1), e(1, 1), b), c); };
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, t) => [0, 1, 2].map(i => lerp(a[i], b[i], t)), mul = (a, k) => a.map(v => v * k);

/* ---------- the shape ---------- */
const HK = .92;   // the head, as modelled a size too big, by this
const HEL = { c: [0, 1.752, .008], r: [.121, .136, .148] };   // the helmet's shell
const brim = th => { const f = Math.cos(th); return f > 0 ? lerp(1.768, 1.806, f * f) : lerp(1.768, 1.694, f * f); };   // its lower edge: th 0 = front
const shellK = p => { const d = sub(p, HEL.c); return Math.hypot(d[0] / HEL.r[0], Math.max(0, d[1]) / HEL.r[1], d[2] / HEL.r[2]); };
export function shape(m) {
  const { pos, gj, gw, NV, KEEP, JG } = m, H = KEEP.indexOf('Head'), N = KEEP.indexOf('Neck'), top = KEEP.indexOf('HeadTop_End'), W = (i, ...js) => { let w = 0; for (let q = 0; q < 4; q++) if (js.includes(gj[i * 4 + q])) w += gw[i * 4 + q]; return w; };
  const pv = [JG.Head.x, JG.Head.y - .015, JG.Head.z];
  for (let i = 0; i < NV; i++) { const w = W(i, H, top) + W(i, N) * .3; if (w > 0) for (let c = 0; c < 3; c++) pos[i * 3 + c] = pv[c] + (pos[i * 3 + c] - pv[c]) * lerp(1, HK, w); }
  m.eye = [.047, 1.744, .110].map((v, c) => pv[c] + (v - pv[c]) * HK);
  m.moved = new Uint8Array(NV);
  // hair goes under the shell, and lies closer just below its edge
  let n = 0; for (let i = 0; i < NV; i++) { if (W(i, H, top) < .5) continue; const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], b = brim(Math.atan2(p[0], p[2] - HEL.c[2])), k = shellK(p), lim = .93 + clamp((b - p[1]) / .035, 0, 1) * .05 + clamp((b - .035 - p[1]) / .05, 0, 1) * .3; if (k > lim) { const s = lim / k; for (const c of p[1] > HEL.c[1] ? [0, 1, 2] : [0, 2]) pos[i * 3 + c] = HEL.c[c] + (p[c] - HEL.c[c]) * s; n++; m.moved[i] = 1; } }
  // shoes: a wider, thicker sole; trousers: a turned-up cuff
  const feet = {}; for (const s of ['Left', 'Right']) { const js = [KEEP.indexOf(s + 'Foot'), KEEP.indexOf(s + 'ToeBase')], f = JG[s + 'Foot'], t = JG[s + 'ToeBase'], yaw = Math.atan2(t.x - f.x, t.z - f.z), pts = []; for (let i = 0; i < NV; i++) if (W(i, ...js) > .6 && pos[i * 3 + 1] < .06) pts.push(i);
    const ax = [Math.sin(yaw), 0, Math.cos(yaw)], sd = [Math.cos(yaw), 0, -Math.sin(yaw)]; let a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (const i of pts) { const p = [pos[i * 3], 0, pos[i * 3 + 2]], a = dot(p, ax), b = dot(p, sd); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    feet[s] = { js, ax, sd, a0, a1, b0, b1, o: s === 'Left' ? 1 : -1 }; const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
    for (let i = 0; i < NV; i++) { const y = pos[i * 3 + 1]; if (y > .05 || W(i, ...js) < .5) continue; const p = [pos[i * 3], 0, pos[i * 3 + 2]], a = dot(p, ax) - ca, b = dot(p, sd) - cb, l = Math.hypot(a, b) || 1, k = .006 * sst(.05, .03, y); for (const c of [0, 2]) pos[i * 3 + c] += (ax[c] * a / l + sd[c] * b / l) * k; m.moved[i] = 1; } }
  m.feet = feet; m.hem = .152;
  console.log(`  dressed: ${n} hair vertices under the helmet, feet ${feet.Left.a0.toFixed(3)}..${feet.Left.a1.toFixed(3)}`);
}

/* ---------- things worn on top ---------- */
// swatches on the sheet: [x0, y0, x1, y1] (0..1 from the top left)
const T = {}; ['black', 'rubber', 'web', 'silver', 'lime', 'red', 'pack2', 'steel'].forEach((n, i) => T[n] = [.808, i * .1 + .004, .996, i * .1 + .096]); T.pack = [.004, .808, .56, .996]; T.helmet = [.57, .808, .757, .996]; T.liner = [.77, .808, .996, .996];
export function gear(m) {
  const P = [], N = [], U = [], J = [], S = [], I = [], { KEEP, pos, nor, gj, gw, idx, NV } = m; let k = 0;
  const jw = (...e) => { const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; e.forEach(([n, w], i) => { a[i] = typeof n === 'number' ? n : KEEP.indexOf(n); b[i] = w; }); return [a, b]; }, HEAD = jw(['Head', 1]), PACK = jw(['Spine2', .7], ['Spine1', .3]);
  const vert = (p, t, s, v, w) => { const r = T[t]; P.push(...p); N.push(0, 0, 0); U.push(lerp(r[0], r[2], clamp(s, 0, 1)), lerp(r[1], r[3], clamp(v, 0, 1))); J.push(...w[0]); S.push(...w[1]); return k++; }, tri = (a, b, c) => I.push(a, b, c);
  // a sheet of quads: rows x cols of points; closed: the last column joins the first (its own copy, for the texture)
  const grid = (rows, t, uvOf, w, flip) => { const o = k, R = rows.length, C = rows[0].length; rows.forEach((row, i) => row.forEach((p, j) => vert(p, t, ...uvOf(i, j, p), typeof w === 'function' ? w(p) : w))); for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = o + i * C + j, b = a + 1, c = a + C, d = c + 1; flip ? (tri(a, c, b), tri(b, c, d)) : (tri(a, b, c), tri(b, d, c)); } return o; };
  const tube = (pts, r, t, w, seg = 7, closed) => { const n = pts.length, rows = []; let up = [0, 1, 0]; for (let i = 0; i < n + (closed ? 1 : 0); i++) { const q = i % n, a = closed ? pts[(q + n - 1) % n] : pts[Math.max(0, q - 1)], b = closed ? pts[(q + 1) % n] : pts[Math.min(n - 1, q + 1)], d = nrm(sub(b, a)); if (Math.abs(dot(up, d)) > .95) up = [0, 0, 1]; const s = nrm(cross(d, up)), v = cross(s, d), rr = typeof r === 'function' ? r(q / (n - 1)) : r, row = []; for (let j = 0; j <= seg; j++) { const g = j / seg * Math.PI * 2; row.push(add(add(pts[q], s, Math.cos(g) * rr[0]), v, Math.sin(g) * rr[1])); } rows.push(row); } grid(rows, t, (i, j) => [j / seg, i / rows.length], w, 1); };
  // a flat strap along a path lying on the body: q: [{p, n}] with n away from the body
  const strap = (q, wd, th, t, w) => { const rows = q.map((e, i) => { const d = nrm(sub(q[Math.min(q.length - 1, i + 1)].p, q[Math.max(0, i - 1)].p)), s = nrm(cross(d, e.n)), n = nrm(cross(s, d)), o = (a, b) => add(add(e.p, s, a * wd / 2), n, b * th); return [o(-1, 0), o(-1, .7), o(-.8, 1), o(.8, 1), o(1, .7), o(1, 0), o(-1, 0)]; }); let L = 0; const at = q.map((e, i) => i ? L += len(sub(e.p, q[i - 1].p)) : 0); grid(rows, t, (i, j) => [[0, .06, .12, .88, .94, 1, 1][j], (at[i] / .22) % 1 * .98], w, 0); };
  // the first thing a ray meets on the figure
  const hw = i => { let w = 0; for (let q = 0; q < 4; q++) if (KEEP[gj[i * 4 + q]].startsWith('Head')) w += gw[i * 4 + q]; return w > .5; }, head = [], body = []; for (let i = 0; i < idx.length; i += 3) (hw(idx[i]) ? head : body).push(idx[i], idx[i + 1], idx[i + 2]);   // which part: the head alone, the rest alone
  const hit = (o, d, far = 3, ix = idx) => { let best = far, bn = null; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, A = [pos[a], pos[a + 1], pos[a + 2]], e1 = [pos[b] - A[0], pos[b + 1] - A[1], pos[b + 2] - A[2]], e2 = [pos[c] - A[0], pos[c + 1] - A[1], pos[c + 2] - A[2]], h = cross(d, e2), g = dot(e1, h); if (Math.abs(g) < 1e-12) continue; const s = sub(o, A), u = dot(s, h) / g; if (u < 0 || u > 1) continue; const q = cross(s, e1), v = dot(d, q) / g; if (v < 0 || u + v > 1) continue; const t = dot(e2, q) / g; if (t > 1e-5 && t < best) { best = t; bn = nrm(cross(e1, e2)); } } return bn && { p: add(o, d, best), n: dot(bn, d) > 0 ? bn.map(x => -x) : bn }; };
  const near = p => { let b = 1e9, n = 0; for (let i = 0; i < NV; i++) { const d = (pos[i * 3] - p[0]) ** 2 + (pos[i * 3 + 1] - p[1]) ** 2 + (pos[i * 3 + 2] - p[2]) ** 2; if (d < b) { b = d; n = i; } } return [[...gj.slice(n * 4, n * 4 + 4)], [...gw.slice(n * 4, n * 4 + 4)]]; };
  const ease = (q, times = 2) => { for (let t = 0; t < times; t++) q = q.map((e, i) => { if (!i || i === q.length - 1) return e; const a = q[i - 1], b = q[i + 1]; return { p: [0, 1, 2].map(c => (a.p[c] + e.p[c] * 2 + b.p[c]) / 4), n: nrm([0, 1, 2].map(c => a.n[c] + e.n[c] * 2 + b.n[c])) }; }); return q; };

  /* helmet: a smooth shell from its edge to the crown, the edge rolled in, a black band round it, a small red light at the back */
  { const M = 40, R = 11, at = (th, f, k) => { const y0 = brim(th), e0 = Math.asin(clamp((y0 - HEL.c[1]) / HEL.r[1], -1, 1)), e = lerp(e0, Math.PI / 2, f), ce = Math.cos(e), back = 1 + .05 * Math.max(0, -Math.cos(th)) * ce; return [HEL.c[0] + Math.sin(th) * ce * HEL.r[0] * k, HEL.c[1] + Math.sin(e) * HEL.r[1] * k, HEL.c[2] + Math.cos(th) * ce * HEL.r[2] * k * back]; };
    const rows = []; for (let i = 0; i <= R; i++) { const f = i / R, row = []; for (let j = 0; j <= M; j++) row.push(at(j / M * Math.PI * 2, f, 1)); rows.push(row); }
    const polar = (i, j) => { const r = (1 - i / R) * .49, a = j / M * Math.PI * 2; return [.5 + Math.sin(a) * r, .5 + Math.cos(a) * r]; }; grid(rows, 'helmet', polar, HEAD);
    const rim = [[0, 1], [-.02, 1.012], [-.062, 1.006], [-.075, .985], [-.06, .93], [.12, .9]].map(([f, k]) => { const row = []; for (let j = 0; j <= M; j++) row.push(at(j / M * Math.PI * 2, f, k)); return row; }); grid(rim, 'black', (i, j) => [i / 5, j / M], HEAD, 1);
    const L = []; for (let i = 0; i < 5; i++) { const row = []; for (let j = 0; j < 9; j++) { const a = Math.PI + (j - 4) * .055, p = at(a, .1 + i * .035, 1.0), e = i === 0 || i === 4 || j === 0 || j === 8 ? .985 : 1.045; row.push([HEL.c[0] + (p[0] - HEL.c[0]) * e, HEL.c[1] + (p[1] - HEL.c[1]) * (e > 1 ? 1.01 : 1), HEL.c[2] + (p[2] - HEL.c[2]) * e]); } L.push(row); } grid(L, 'red', (i, j) => [j / 8, i / 4], HEAD);
    // its straps: two on each side meeting below the ear, then under the chin
    for (const s of [-1, 1]) { const side = (y, z) => hit([s * .4, y, z], [-s, 0, 0], 3, head), jn = side(1.668, .004);
      const path = (a, b, n) => { const q = []; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), h = side(y, z); if (h) q.push({ p: add(h.p, h.n, .002), n: h.n }); } return ease(q, 3); };
      if (jn) { strap(path([1.775, .05], [1.668, .008], 9), .011, .0022, 'web', HEAD); strap(path([1.76, -.045], [1.668, .002], 9), .011, .0022, 'web', HEAD); const q = []; for (let i = 0; i <= 12; i++) { const t = i / 12, g = lerp(0, 1.62, t), d = [Math.cos(g) * s, -Math.sin(g), 0], h = hit(add([0, 1.668, lerp(.006, .062, sst(.1, .9, t))], d, .3), mul(d, -1), 3, head); if (h) q.push({ p: add(h.p, h.n, .002), n: h.n }); } strap(ease(q, 3), .012, .0022, 'web', HEAD); } } }

  /* glasses: soft square frames in black, thin arms to the ears */
  { const [ex, ey, ez] = m.eye, hw = .0272, hh = .0228, sq = (a, p) => Math.sign(a) * Math.pow(Math.abs(a), p), ring = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ring.push([sq(Math.cos(a), .72) * hw, sq(Math.sin(a), .72) * hh * (Math.sin(a) > 0 ? 1 : 1.06)]); }
    let z0 = 0; for (const s of [-1, 1]) for (const [x, y] of ring) { const h = hit([s * ex + x, ey + y - .002, .5], [0, 0, -1]); if (h) z0 = Math.max(z0, h.p[2] + Math.abs(s * ex + x) * .16); } z0 = Math.min(z0, ez + .03) + .003;
    const zz = x => z0 - Math.abs(x) * .16; for (const s of [-1, 1]) tube(ring.map(([x, y]) => [s * ex + x, ey + y - .002, zz(s * ex + x)]), [.0026, .0034], 'black', HEAD, 6, true);
    const br = []; for (let i = 0; i <= 6; i++) { const x = lerp(-(ex - hw), ex - hw, i / 6); br.push([x, ey + .007 + .003 * Math.sin(i / 6 * Math.PI), zz(x) + .002]); } tube(br, [.0022, .003], 'black', HEAD, 6);
    for (const s of [-1, 1]) { const a = [s * (ex + hw - .001), ey + .008, zz(ex + hw)], q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; q.push([s * lerp(ex + hw, .104, sst(0, .35, t)), a[1] + .001 - .024 * sst(.86, 1, t), lerp(a[2], -.022, t)]); } tube(q, [.0021, .0035], 'black', HEAD, 6); }
    m.lens = [ex, ey, z0]; }

  /* backpack: slim, soft corners; a raised pocket, a reflective band, a lime tag, a handle. It hangs under the hood */
  { const zb = Math.min(...[1.08, 1.2, 1.32].map(y => (hit([.03, y, -.6], [0, 0, 1]) || { p: [0, 0, -.13] }).p[2])), Y = [[1.0, .085, .03], [1.006, .112, .046], [1.03, .13, .058], [1.1, .137, .064], [1.22, .138, .066], [1.33, .134, .062], [1.4, .124, .054], [1.432, .108, .044], [1.446, .08, .028]], C = 40;
    const sect = (hw, hd, p = .5) => { const D = 400, a = [], cl = [0]; for (let i = 0; i <= D; i++) { const t = i / D * Math.PI * 2 + Math.PI / 2, q = [Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), p) * hw, Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), p) * hd]; if (i) cl.push(cl[i - 1] + Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1])); a.push(q); } const o = []; let j = 0; for (let c = 0; c <= C; c++) { const L = c / C * cl[D]; while (j < D && cl[j + 1] < L) j++; o.push(a[Math.min(D, j)]); } return o; };   // starts in the middle of the side against the back; its middle is the back of the pack
    const cz = zb - .05, row = ([y, hw, hd], dz = 0, tilt = 0) => sect(hw, hd).map(([x, z]) => [x, y, cz + z + dz + tilt]);
    const rows = Y.map(e => row(e)), cap = (rw, y) => rw.map(() => [0, y, cz]); rows.unshift(cap(rows[0], .998)); rows.push(cap(rows[0], 1.449)); grid(rows, 'pack', (i, j, p) => [j / C, 1 - clamp((p[1] - .998) / .451, 0, 1)], PACK, 1);
    const pk = [[1.03, .07, .004], [1.034, .094, .016], [1.055, .108, .024], [1.12, .112, .027], [1.2, .11, .025], [1.232, .1, .017], [1.238, .08, .004]], pr = pk.map(([y, hw, hd]) => sect(hw, hd, .42).map(([x, z]) => [x, y, cz - .06 + z])); grid(pr, 'pack2', (i, j, p) => [j / C, 1 - (p[1] - 1.03) / .208], PACK, 1);
    const band = (y, h, hw, dz, t) => { const q = []; for (let i = 0; i <= 8; i++) { const x = lerp(-hw, hw, i / 8); q.push([[x, y + h / 2, cz - dz + .012 * Math.pow(Math.abs(x) / hw, 4)], [x, y - h / 2, cz - dz + .012 * Math.pow(Math.abs(x) / hw, 4)]]); } grid([q.map(e => e[0]), q.map(e => e[1])], t, (i, j) => [j / 8, i], PACK, 0); };
    band(1.262, .013, .1, .0685, 'silver'); band(1.205, .01, .05, .0875, 'silver');
    grid([[[.083, 1.24, cz - .0665], [.1, 1.24, cz - .064]], [[.083, 1.205, cz - .0895], [.1, 1.205, cz - .086]]], 'lime', (i, j) => [j, i], PACK, 0);
    { const q = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; q.push([Math.cos(a) * .032, 1.436 + Math.sin(a) * .03, cz + .02]); } tube(q, [.0045, .008], 'web', PACK, 7); }
    // the zip over the top, and its lime pull
    { const q = []; for (let i = 0; i <= 18; i++) { const a = lerp(-.95, .95, i / 18); q.push([Math.sin(a) * .118, 1.29 + Math.cos(a) * .105, cz - .053 + .012 * Math.abs(Math.sin(a)) ** 3 + (Math.cos(a) > .8 ? (Math.cos(a) - .8) * .06 : 0)]); } tube(q, [.0028, .0028], 'black', PACK, 5); const e = q[1]; tube([e, add(e, [-.004, -.03, -.006])], [.0035, .002], 'lime', PACK, 5); }
    // straps: over the shoulder, down the chest, back under the arm
    for (const s of [-1, 1]) { const q = [], push = h => { if (h) q.push({ p: add(h.p, h.n, .004), n: h.n }); }; for (let i = 0; i <= 7; i++) push(hit([s * lerp(.112, .118, i / 7), 1.75, lerp(-.105, .045, i / 7)], [0, -1, 0], 3, body)); for (let i = 0; i <= 12; i++) push(hit([s * lerp(.119, .121, i / 12), lerp(1.462, 1.2, i / 12), .5], [0, 0, -1], 3, body)); for (let i = 1; i <= 12; i++) { const a = lerp(.75, 2.25, i / 12), y = lerp(1.19, 1.05, i / 12), d = [s * Math.sin(a), 0, Math.cos(a)]; push(hit(add([0, y, 0], d, .6), d.map(v => -v))); }
      const off = (e, i, a) => { const d = nrm(sub(a[Math.min(a.length - 1, i + 1)].p, a[Math.max(0, i - 1)].p)), sd = nrm(cross(d, e.n)); let up = -9; for (const x of [-.02, -.01, 0, .01, .02]) { const h = hit(add(add(e.p, sd, x), e.n, .12), mul(e.n, -1), .24, body); if (h) up = Math.max(up, .12 - len(sub(h.p, add(add(e.p, sd, x), e.n, .12)))); } return up > -1 ? up + .001 : 0; };
      let e = ease(q, 5); for (let r = 0; r < 2; r++) { const u = e.map(off); e = e.map((v, i) => ({ p: add(v.p, v.n, Math.max(u[Math.max(0, i - 1)], u[i], u[Math.min(e.length - 1, i + 1)])), n: v.n })); if (!r) e = ease(e, 2); }
      e = e.slice(1).map((v, i) => i < 3 ? { p: add(v.p, v.n, -.02 * (1 - i / 3)), n: v.n } : v);   // its end goes in under the hood
      const wide = Math.round(e.length * .62); const bind = p => near(p); strap(e.slice(0, wide + 1), .046, .008, 'pack2', bind); strap(e.slice(wide), .02, .003, 'web', bind); strap(e.slice(wide - 1, wide + 1).map(v => ({ p: add(v.p, v.n, .006), n: v.n })), .03, .006, 'black', bind); } }

  /* the shoes: lugs round the outsole, a cord lock on the tongue, a pull loop at the heel */
  for (const s in m.feet) { const f = m.feet[s], c = [(f.a0 + f.a1) / 2, (f.b0 + f.b1) / 2], best = {}, B = 34; for (let i = 0; i < NV; i++) { if (pos[i * 3 + 1] > .03) continue; let w = 0; for (let q = 0; q < 4; q++) if (f.js.includes(gj[i * 4 + q])) w += gw[i * 4 + q]; if (w < .5) continue; const p = [pos[i * 3], 0, pos[i * 3 + 2]], a = dot(p, f.ax) - c[0], b = dot(p, f.sd) - c[1], g = Math.round((Math.atan2(b * 1.9, a) / Math.PI / 2 + .5) * B) % B, r = Math.hypot(a, b); if (!best[g] || r > best[g][0]) best[g] = [r, a, b]; }
    const world = (a, b, y) => { const q = add(mul(f.ax, a + c[0]), f.sd, b + c[1]); return [q[0], y, q[2]]; }, W = a => a > .035 ? jw([s + 'ToeBase', 1]) : jw([s + 'Foot', 1]);
    for (const g in best) { const [r, a, b] = best[g], n = [a / r, b / r * 1.5], l = Math.hypot(...n), o = [n[0] / l, n[1] / l], t = [-o[1], o[0]], w = .0062, A = (i, d, y) => world(a + o[0] * d + t[0] * i, b + o[1] * d + t[1] * i, y); const bx = [[[-w, .0005, 0], [w, .0005, 0]], [[-w * .85, .002, .011], [w * .85, .002, .011]], [[-w * .6, -.006, .0145], [w * .6, -.006, .0145]]].map(r => r.map(v => A(...v))); grid(bx, 'rubber', (i, j) => [j, i / 2], W(a), 0); for (const q of [0, 1]) { const z = q ? 1 : -1; grid([[A(z * w, .0005, 0), A(z * w, -.008, 0)], [A(z * w * .85, .002, .011), A(z * w * .85, -.008, .012)]], 'rubber', (i, j) => [j, i], W(a), !q); } }
    const up = (a, b) => hit(world(a, b, .4), [0, -1, 0]), th = up(-.018, 0); if (th) { const q = [-1, 0, 1].map(i => add(add(th.p, th.n, .006), f.sd, i * .008)); tube(q, [.0052, .0045], 'lime', W(0), 7); const cd = []; for (let i = 0; i <= 6; i++) { const e = up(-.018 + i * .009, .006 * Math.sin(i * 1.2)); if (e && e.p[1] < .135 && Math.abs(e.p[1] - th.p[1]) < .05) cd.push(add(e.p, e.n, .003)); } if (cd.length > 2) tube(cd, [.0018, .0018], 'black', W(0), 5); }
    const hl = hit(world(-.6, 0, .085), f.ax); if (hl) { const q = []; for (let i = 0; i <= 8; i++) { const g = i / 8 * Math.PI; q.push(add([hl.p[0], .07 + .034 * (1 - Math.cos(g)) / 2, hl.p[2]], f.ax, -.003 - Math.sin(g) * .011)); } tube(q, [.006, .0014], 'lime', W(-1), 6); } }

  // smooth normals over welded corners, then which way each patch faces: outward triangles only
  const id = {}, sum = [], q = i => { const key = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 2e4)).join(); return id[key] ??= (sum.push([0, 0, 0]), sum.length - 1); }, face = [];
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], A = P.slice(a * 3, a * 3 + 3), n = cross(sub(P.slice(b * 3, b * 3 + 3), A), sub(P.slice(c * 3, c * 3 + 3), A)); for (const v of [a, b, c]) { const g = v; for (let e = 0; e < 3; e++) N[g * 3 + e] += n[e]; } }
  // corners that lie on the same spot and turn less than 60 degrees share a normal
  const by = {}; for (let i = 0; i < k; i++) (by[q(i)] ??= []).push(i); const N0 = N.slice(); for (const g of Object.values(by)) for (const i of g) { const a = nrm(N0.slice(i * 3, i * 3 + 3)); let s = [0, 0, 0]; for (const j of g) { const b = N0.slice(j * 3, j * 3 + 3); if (dot(a, nrm(b)) > .5) s = add(s, b); } s = nrm(s); for (let e = 0; e < 3; e++) N[i * 3 + e] = s[e]; }
  console.log(`  gear: ${I.length / 3} triangles, ${k} vertices`);
  return { P, N, U, J, S, I, n: k };
}

/* ---------- the textures ---------- */
// every texel of the sheet that a triangle covers (and a little beyond its edge): cb(texel, a, b, c, wa, wb, wc)
function raster(idx, uv, W, scale, cb, pad = 1) {
  for (let t = 0; t < idx.length; t += 3) { const i = idx[t], j = idx[t + 1], k = idx[t + 2], ax = uv[i * 2] * W * scale, ay = uv[i * 2 + 1] * W * scale, bx = uv[j * 2] * W * scale, by = uv[j * 2 + 1] * W * scale, cx = uv[k * 2] * W * scale, cy = uv[k * 2 + 1] * W * scale, D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx) + pad)), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad)), y1 = Math.min(W - 1, Math.ceil(Math.max(ay, by, cy) + pad)); if (x1 - x0 > W / 2 || y1 - y0 > W / 2) continue; const e = pad / Math.sqrt(Math.abs(D)) * .7;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let a = ((by - cy) * (x + .5 - cx) + (cx - bx) * (y + .5 - cy)) / D, b = ((cy - ay) * (x + .5 - cx) + (ax - cx) * (y + .5 - cy)) / D, c = 1 - a - b; if (a < -e || b < -e || c < -e) continue; cb(y * W + x, i, j, k, a, b, c, a >= 0 && b >= 0 && c >= 0); } }
}
export async function paint(m, low, img, SZ) {
  const { pos, nor, uv, gj, gw, NV, idx, KEEP } = m, W = SZ, src = await sharp(img.base).removeAlpha().raw().toBuffer({ resolveWithObject: true }), SD = src.data, SW = src.info.width, srcAt = (u, v, o) => { const x = clamp(u * SW - .5, 0, SW - 1.001), y = clamp(v * SW - .5, 0, SW - 1.001), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; for (let c = 0; c < 3; c++) { const q = (jj, ii) => SD[(jj * SW + ii) * 3 + c]; o[c] = (q(j, i) * (1 - a) + q(j, i + 1) * a) * (1 - b) + (q(j + 1, i) * (1 - a) + q(j + 1, i + 1) * a) * b; } };
  const dif = new Float32Array(W * W * 3), rough = new Float32Array(W * W).fill(200), nm = new Float32Array(W * W * 3), full = new Uint8Array(W * W);
  // folds: how far each vertex lies below or above its neighbours, at two scales
  const id = new Map(), wid = new Int32Array(NV); for (let i = 0; i < NV; i++) { const key = Math.round(pos[i * 3] * 3e4) + ',' + Math.round(pos[i * 3 + 1] * 3e4) + ',' + Math.round(pos[i * 3 + 2] * 3e4); if (!id.has(key)) id.set(key, id.size); wid[i] = id.get(key); }
  const M = id.size, wp = new Float32Array(M * 3), wn = new Float32Array(M * 3), nb = Array.from({ length: M }, () => new Set()); for (let i = 0; i < NV; i++) for (let c = 0; c < 3; c++) { wp[wid[i] * 3 + c] = pos[i * 3 + c]; wn[wid[i] * 3 + c] += nor[i * 3 + c]; }
  for (let t = 0; t < idx.length; t += 3) { const a = wid[idx[t]], b = wid[idx[t + 1]], c = wid[idx[t + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const smoothP = (P, n) => { for (let r = 0; r < n; r++) { const o = P.slice(); for (let i = 0; i < M; i++) { if (!nb[i].size) continue; for (let c = 0; c < 3; c++) { let s = 0; for (const j of nb[i]) s += P[j * 3 + c]; o[i * 3 + c] = P[i * 3 + c] * .4 + s / nb[i].size * .6; } } P = o; } return P; };
  const s1 = smoothP(wp, 4), s2 = smoothP(s1, 30), fold = (P, Q, k) => { const f = new Float32Array(M); for (let i = 0; i < M; i++) { const n = nrm([wn[i * 3], wn[i * 3 + 1], wn[i * 3 + 2]]); f[i] = Math.tanh(((P[i * 3] - Q[i * 3]) * n[0] + (P[i * 3 + 1] - Q[i * 3 + 1]) * n[1] + (P[i * 3 + 2] - Q[i * 3 + 2]) * n[2]) * k); } return f; }, F1 = fold(wp, s1, 1500), F2 = fold(s1, s2, 330);
  const dom = new Uint8Array(NV); for (let i = 0; i < NV; i++) { let b = -1; for (let q = 0; q < 4; q++) if (gw[i * 4 + q] > b) { b = gw[i * 4 + q]; dom[i] = gj[i * 4 + q]; } }
  const name = KEEP, o = [0, 0, 0], SKIN = [232, 190, 160], sm = [238, 140, 98];
  const DEN0 = hex('#22345a'), DEN1 = hex('#456693'), DEN2 = hex('#8ba6c5'), HO0 = hex('#74787c'), HO1 = hex('#b3b6b8');
  raster(idx, uv, W, BODY, (q, i, j, k, a, b, c, inside) => { if (full[q] && !inside) return; if (full[q] === 2) return; full[q] = inside ? 2 : 1;
    const L = v => v[i] * a + v[j] * b + v[k] * c, X = pos[i * 3] * a + pos[j * 3] * b + pos[k * 3] * c, Y = pos[i * 3 + 1] * a + pos[j * 3 + 1] * b + pos[k * 3 + 1] * c, Z = pos[i * 3 + 2] * a + pos[j * 3 + 2] * b + pos[k * 3 + 2] * c, nz = nor[i * 3 + 2] * a + nor[j * 3 + 2] * b + nor[k * 3 + 2] * c;
    const f1 = F1[wid[i]] * a + F1[wid[j]] * b + F1[wid[k]] * c, f2 = F2[wid[i]] * a + F2[wid[j]] * b + F2[wid[k]] * c, J = name[dom[a > b && a > c ? i : b > c ? j : k]];
    srcAt(uv[i * 2] * a + uv[j * 2] * b + uv[k * 2] * c, uv[i * 2 + 1] * a + uv[j * 2 + 1] * b + uv[k * 2 + 1] * c, o); const [r, g, bl] = o, lum = .3 * r + .59 * g + .11 * bl, warm = r - bl; let col, ro = 215;
    const foot = /Foot|Toe/.test(J), head = /Head|Neck/.test(J), hand = /Hand/.test(J);
    if (foot && Y < .14 && !(warm > 18 && lum > 85 && Y > .085)) { const f = m.feet[J.startsWith('Left') ? 'Left' : 'Right']; [col, ro] = shoe(X, Y, Z, f, lum, f1); }
    else if (!head && !hand && Y < 1.03 && Math.abs(X) < .4 && bl < r * 1.12 && !(warm > 95 && Y > .9)) {   // denim
      const leg = Math.abs(X) - .098, sh = clamp(lum / 152, .5, 1.18), front = sst(.1, .8, nz), wear = front * Math.exp(-((leg / .042) ** 2)) * (sst(.42, .62, Y) * sst(.96, .78, Y) * .75 + Math.exp(-(((Y - .53) / .07) ** 2)) * .5) + sst(-.2, -.9, nz) * Math.exp(-(((Y - .9) / .06) ** 2)) * .45;
      const slub = vn(X * 520, Y * 46, Z * 520) - .5, fine = rnd() - .5, blot = vn(X * 26, Y * 20, Z * 26) - .5, whisk = front * Math.exp(-(((Y - .87) / .05) ** 2)) * Math.max(0, Math.sin((Y + Math.abs(leg) * .5) * 330 + vn(X * 30, Y * 30, 3) * 5)) * .22;
      let w = clamp(.33 + wear * .4 + f1 * .22 + f2 * .16 + slub * .36 + fine * .2 + blot * .08 + whisk * .7, 0, 1); col = w < .5 ? mix(DEN0, DEN1, w * 2) : mix(DEN1, DEN2, w * 2 - 1); col = mul(col, lerp(1, sh, .7));
      if (Y < m.hem + .004 * Math.sin(X * 60)) { col = mul(mix(hex('#a9b9cc'), hex('#7f97b4'), clamp(.5 + slub + fine * .4, 0, 1)), .92 + f1 * .1); if (Math.abs(Y - m.hem) < .0022) col = mul(col, .55); else if (Math.abs(Y - m.hem + .008) < .0011) col = hex('#c08a4a'); }
      ro = 225; }
    else if ((head || hand || warm > 95) && warm > 45 && lum > 60 || head && Y > 1.55 && lum > 170) {   // skin (and the whites of the eyes)
      if (lum > 175 && warm < 45) col = [r, g, bl]; else { const s = lum / (.3 * sm[0] + .59 * sm[1] + .11 * sm[2]), d = [r - sm[0] * s, g - sm[1] * s, bl - sm[2] * s]; col = SKIN.map((v, c) => v * Math.pow(s, .85) + d[c] * .8); ro = 150; if (hand) col = mul(col, .96 + f1 * .1); else { const ch = Math.exp(-(((Math.abs(X) - .052) / .022) ** 2) - ((Y - 1.688) / .018) ** 2) * sst(.02, .06, Z); col = mix(col, [226, 150, 128], ch * .22); } } }
    else if (head && Y > 1.55 || head && lum < 40 && Z > 0) { col = mul([r, g, bl], 1.05).map(v => v + 8 + f1 * 14 + 5 * (vn(X * 300, Y * 40, Z * 300) - .5)); ro = 120; }   // hair, brows, eyes
    else if (foot || Y < .16) { col = mul(hex('#2b2d30'), .9 + (rnd() - .5) * .25); }   // socks
    else {   // the hoodie: heather grey, light and dark fibres spun together
      const sh = clamp(lum / 34, .45, 1.35), fib = vn(X * 700, Y * 160, Z * 700) - .5, speck = rnd() - .5, bl2 = vn(X * 60, Y * 60, Z * 60) - .5; let w = clamp(.56 + fib * .7 + speck * .32 + bl2 * .08 + f1 * .17 + f2 * .08, 0, 1); col = mul(mix(HO0, HO1, w), lerp(1, sh, .16) * (1 + f1 * .05)); ro = 236; }
    for (let e = 0; e < 3; e++) dif[q * 3 + e] = clamp(col[e], 0, 255); rough[q] = ro; }, 1.5);
  // the full mesh's shape, as the simplified one needs it told: its normals in the frame three.js builds from the texture's own directions
  const HN = new Float32Array(W * W * 3); raster(idx, uv, W, BODY, (q, i, j, k, a, b, c) => { for (let e = 0; e < 3; e++) HN[q * 3 + e] = nor[i * 3 + e] * a + nor[j * 3 + e] * b + nor[k * 3 + e] * c; }, 1.5);
  for (let q = 0; q < W * W; q++) { nm[q * 3 + 2] = 1; }
  raster(low.I, low.U, W, BODY, (q, i, j, k, a, b, c) => { if (!HN[q * 3] && !HN[q * 3 + 1] && !HN[q * 3 + 2]) return;
    const n = nrm([0, 1, 2].map(e => low.N[i * 3 + e] * a + low.N[j * 3 + e] * b + low.N[k * 3 + e] * c)), h = nrm([HN[q * 3], HN[q * 3 + 1], HN[q * 3 + 2]]), p = v => [low.P[v * 3], low.P[v * 3 + 1], low.P[v * 3 + 2]], e1 = sub(p(j), p(i)), e2 = sub(p(k), p(i)), sg = dot(cross(e1, e2), n) < 0 ? -1 : 1, r1 = cross(e2, n), r2 = cross(n, e1), D = (v, e) => low.U[v * 2 + e] - low.U[i * 2 + e];
    const T = add(mul(r1, D(j, 0) * sg), r2, D(k, 0) * sg), B = add(mul(r1, D(j, 1) * sg), r2, D(k, 1) * sg), m = Math.max(len(T), len(B)) || 1, z = Math.max(.25, dot(h, n));   // both lie square to the shading normal, as the game's shader has them
    nm[q * 3] = clamp(dot(h, T) / m, -.85, .85); nm[q * 3 + 1] = clamp(dot(h, B) / m, -.85, .85); nm[q * 3 + 2] = z; }, 1);
  // colour bleeds past the edge of each piece, so that no seam shows from afar
  for (let r = 0; r < 6; r++) { const add_ = []; for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (full[q]) continue; let n = 0, s = [0, 0, 0, 0]; for (const d of [-1, 1, -W, W]) if (full[q + d]) { n++; for (let e = 0; e < 3; e++) s[e] += dif[(q + d) * 3 + e]; s[3] += rough[q + d]; } if (n) add_.push(q, s[0] / n, s[1] / n, s[2] / n, s[3] / n); } for (let i = 0; i < add_.length; i += 5) { const q = add_[i]; full[q] = 1; for (let e = 0; e < 3; e++) dif[q * 3 + e] = add_[i + 1 + e]; rough[q] = add_[i + 4]; } }
  swatches(dif, rough, nm, W);
  const u8 = (a, n, f) => { const o = Buffer.alloc(a.length); for (let i = 0; i < a.length; i++) o[i] = clamp(Math.round(f ? f(a[i], i) : a[i]), 0, 255); return sharp(o, { raw: { width: W, height: W, channels: n } }); };
  for (let q = 0; q < W * W; q++) { const l = Math.hypot(nm[q * 3], nm[q * 3 + 1], nm[q * 3 + 2]) || 1; for (let e = 0; e < 3; e++) nm[q * 3 + e] = (nm[q * 3 + e] / l * .5 + .5) * 255; }
  return { base: u8(dif, 3), normal: u8(nm, 3), rough: u8(rough, 1) };
}
// a trail-running shoe, painted by where the point lies along the foot (t: heel 0 .. toe 1), across it (s: outside +) and above the ground
function shoe(X, Y, Z, f, lum, f1) {
  const p = [X, 0, Z], t = (dot(p, f.ax) - f.a0) / (f.a1 - f.a0), mid = (f.b0 + f.b1) / 2, s = (dot(p, f.sd) - mid) / ((f.b1 - f.b0) / 2), sh = clamp(lum / 226, .35, 1.08), n = rnd() - .5, C = { up: hex('#b9bec0'), web: hex('#3c4247'), dark: hex('#23262a'), mid: hex('#e9e9e3'), lime: hex('#a6dc2c') };
  const line = (v, w) => Math.abs(v - Math.round(v)) < w;
  if (Y < .016) return [mul(C.dark, .9 + n * .2), 235];
  const top = .044 + .014 * sst(.5, 0, t) + .006 * sst(.85, 1, t);   // the midsole, thick under the heel
  if (Y < top) { const u = (Y - .016) / (top - .016); if (t < .62 && u > lerp(.25, .75, sst(.1, .62, t)) && t > .06) return [mul(C.web, .9 + f1 * .3), 170]; if (line(t * 13 + u * .7, .055) && u < .8) return [mul(C.mid, .62), 200]; if (u > .86) return [C.lime, 180]; return [mul(C.mid, .96 + n * .06), 205]; }
  if (t > .9 && Y < .075 || t > .965) return [mul(C.dark, 1.05 + n * .2 + f1 * .2), 215];   // toe guard
  if (t < .1 && Y < .1) return [mul(C.web, .95 + f1 * .2 + n * .1), 190];   // heel counter
  const h = Y - top, side = Math.abs(s) > .45;
  if (side && t > .16 && t < .8 && Y < .108) {   // thin welded strips fanning from the lace row to the sole, and one along its foot
    if (h < .006) return [mul(C.web, .9), 150]; const v = t * 9.5 - h * lerp(26, -14, sst(.25, .75, t)); if (Math.abs(v - Math.round(v)) < .085) return [mul(C.web, 1 + f1 * .25), 140]; }
  if (Math.abs(s) < .3 && t > .28 && t < .66 && Y > .07) return [mul(C.dark, clamp(sh, .5, 1.05) * (line(t * 26, .24) ? 1.7 : 1.05)), 200];   // the tongue under its cord
  const dots = Math.sin(X * 1500 + Z * 300) * Math.sin(Z * 1500 - X * 300) > .35 ? .8 : 1; return [mul(C.up, sh * dots * (1 + n * .08)), 225];
}
function swatches(dif, rough, nm, W) {
  const put = (r, fn) => { const x0 = Math.floor((r[0] - .004) * W), x1 = Math.ceil((r[2] + .003) * W), y0 = Math.floor((r[1] - .004) * W), y1 = Math.ceil((r[3] + .004) * W); for (let y = Math.max(0, y0); y < Math.min(W, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { const u = (x + .5 - r[0] * W) / ((r[2] - r[0]) * W), v = (y + .5 - r[1] * W) / ((r[3] - r[1]) * W), [c, ro, n] = fn(u, v, x, y), q = y * W + x; for (let e = 0; e < 3; e++) { dif[q * 3 + e] = clamp(c[e], 0, 255); nm[q * 3 + e] = n ? n[e] : e === 2 ? 1 : 0; } rough[q] = ro; } };
  const G = (h, a = .1) => { const c = hex(h); return mul(c, 1 + (rnd() - .5) * a); }, weave = (x, y, c, a) => { const w = ((x >> 1) + (y >> 1)) % 2 ? 1 + a : 1 - a; return mul(c, w * (1 + (rnd() - .5) * .16)); };
  put(T.black, () => [G('#17181a', .1), 105]); put(T.rubber, () => [G('#1d1f22', .25), 235]);
  put(T.web, (u, v, x, y) => [mul(G('#2a2d31', .2), Math.abs(u - .5) > .42 ? .7 : (y >> 1) % 2 ? 1.18 : .88), 225]);
  put(T.silver, (u, v, x, y) => [mul(hex('#cdd2d6'), .94 + ((x + y) % 4 < 2 ? .06 : 0)), 90]); put(T.lime, () => [G('#a9e021', .08), 170]);
  put(T.red, (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v); return [e < .12 ? hex('#1a1b1d') : mix(hex('#8d1013'), hex('#e2322c'), sst(.12, .4, e) * (Math.floor(u * 14) % 2 ? 1 : .8)), 70]; });
  put(T.steel, () => [G('#8b9095', .1), 90]); put(T.liner, () => [G('#26282b', .3), 235]);
  // pack cloth: charcoal, finely woven; its seams, piping and panels
  const cloth = (x, y, c, k = 1) => mul(weave(x, y, c, .07), k);
  put(T.pack2, (u, v, x, y) => { const e = Math.min(v, 1 - v) * .208, d = Math.abs(u - .5), k = Math.abs(d - .3) < .006 || Math.abs(e - .012) < .0022 ? .62 : 1; return [cloth(x, y, hex('#3a3f45'), k), 220]; });
  put(T.pack, (u, v, x, y) => { const d = Math.abs(u - .5), back = d < .2, low = v > .86; let c = hex(low ? '#22252a' : back ? '#41474e' : '#33383e'), k = 1; if (Math.abs(d - .2) < .0035) k = .55; if (Math.abs(d - .205) < .0018) k = 1.35; if (Math.abs(v - .86) < .006) k *= .6; if (d > .34 && d < .4 && v > .45 && v < .93) { k *= .8 + .25 * ((y >> 2) % 2); } return [cloth(x, y, c, k), 222]; });
  // the helmet from above: matt warm white, dark vents that run front to back, one lime line, a faint seam
  put(T.helmet, (u, v) => { const x = (u - .5) * 2, z = (v - .5) * 2, r = Math.hypot(x, z); let c = mul(hex('#e9e8e2'), 1 + (rnd() - .5) * .03), ro = 128; const slot = (cx, z0, z1, w, bend) => { const q = (z - z0) / (z1 - z0); if (q < 0 || q > 1) return 9; const xc = cx + bend * (q - .5) * (q - .5) * Math.sign(cx || 0), ww = w * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 4)); return Math.abs(Math.abs(x) - Math.abs(xc)) / Math.max(1e-4, ww); };
    const s = Math.min(slot(0, -.02, .42, .042, 0), slot(0, -.6, -.14, .042, 0), slot(.27, -.08, .46, .05, .16), slot(.29, -.66, -.2, .05, .16), slot(.55, -.42, .12, .042, .1)); if (s < 1) { c = mix(hex('#0e0f11'), hex('#2b2d30'), s * s); ro = 230; } else if (s < 1.22) c = mul(c, .8); else if (s < 1.4) c = mul(c, 1.05);
    if (Math.abs(r - .9) < .012) c = hex('#a9e021'); if (r > .955) { c = hex('#1b1c1f'); ro = 160; } if (Math.abs(Math.abs(x) - .41 - .1 * z * z) < .004 && r < .86) c = mul(c, .82); return [c, ro]; });
}
