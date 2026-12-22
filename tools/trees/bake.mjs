// Turns a scanned tree of some thirty thousand modelled leaves into a few hundred flat cards that wear pictures of its own leaves.
//   node bake.mjs <folder of the glTF> <name> <out folder> [env: NEAR=104 FAR=22 CELL=128 COLS=16 SS=6 SEED=1 TRUNK=2600 WOOD=5200 LEAF= BRANCH= STEM=]
// The leaves are gathered into bunches (k-means); each bunch is drawn from two sides, straight on, onto a card of its own in one
// sheet: colour with the shade the bunch casts on itself, and which way its leaves face. The wood is thinned out (meshoptimizer).
// Writes <name>_leaf.jpg (colour), <name>_alpha.png, <name>_nor.jpg, <name>_bark.jpg / _barknor.jpg and <name>.json (js/trees.js reads it).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(path.join(process.env.TOOLS || path.join(import.meta.dirname, '..', 'props'), 'x.js')), sharp = req('sharp'), { MeshoptSimplifier } = req('meshoptimizer');
const [dir, name, out] = process.argv.slice(2), E = process.env, NEAR = +(E.NEAR || 104), FAR = +(E.FAR || 22), CELL = +(E.CELL || 128), COLS = +(E.COLS || 16), SS = +(E.SS || 6);
let seed = +(E.SEED || 1); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const g = JSON.parse(fs.readFileSync(path.join(dir, name + '.gltf'))), raw = fs.readFileSync(path.join(dir, name + '.bin')), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; return new T(ab, (v.byteOffset || 0) + (a.byteOffset || 0), n); };
async function part(word) {
  for (const m of g.meshes) for (const p of m.primitives) { const M = g.materials[p.material]; if (!M.name.includes(word)) continue;
    const t = M.pbrMetallicRoughness.baseColorTexture, tr = t.extensions?.KHR_texture_transform, U = acc(p.attributes['TEXCOORD_' + (tr?.texCoord ?? t.texCoord ?? 0)]), uv = new Float32Array(U.length), s = tr?.scale || [1, 1], o = tr?.offset || [0, 0];
    for (let i = 0; i < U.length; i += 2) { uv[i] = U[i] * s[0] + o[0]; uv[i + 1] = U[i + 1] * s[1] + o[1]; }
    const file = path.join(dir, decodeURI(g.images[g.textures[t.index].source].uri)), nf = path.join(dir, decodeURI(g.images[g.textures[M.normalTexture.index].source].uri)), im = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return { P: acc(p.attributes.POSITION), N: acc(p.attributes.NORMAL), uv, I: Uint32Array.from(acc(p.indices)), im: im.data, w: im.info.width, h: im.info.height, ch: im.info.channels, file, nf }; }
  throw new Error('no part ' + word);
}
const L = await part(E.LEAF || 'leaves'), B = await part(E.BRANCH || 'branches'), S = await part(E.STEM || 'trunk');
// whole leaves: the triangles that hang together
const n = L.P.length / 3, up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
for (let i = 0; i < L.I.length; i += 3) { const a = find(L.I[i]); up[find(L.I[i + 1])] = a; up[find(L.I[i + 2])] = a; }
const id = new Int32Array(n).fill(-1); let K = 0; for (let i = 0; i < n; i++) { const r = find(i); if (id[r] < 0) id[r] = K++; id[i] = id[r]; }
const C = new Float64Array(K * 4); for (let i = 0; i < n; i++) { const k = id[i] * 4; C[k] += L.P[i * 3]; C[k + 1] += L.P[i * 3 + 1]; C[k + 2] += L.P[i * 3 + 2]; C[k + 3]++; } for (let k = 0; k < K; k++) for (let j = 0; j < 3; j++) C[k * 4 + j] /= C[k * 4 + 3];
const mid = [0, 0, 0], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < K; k++) for (let j = 0; j < 3; j++) { const v = C[k * 4 + j]; mid[j] += v / K; lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); }
function bunches(k) {
  const c = new Float64Array(k * 3), of = new Int32Array(K); for (let i = 0; i < k; i++) { const q = Math.floor(R() * K); for (let j = 0; j < 3; j++) c[i * 3 + j] = C[q * 4 + j]; }
  for (let it = 0; it < 18; it++) { const s = new Float64Array(k * 4); for (let q = 0; q < K; q++) { let b = 1e9, w = 0; for (let i = 0; i < k; i++) { const d = (C[q * 4] - c[i * 3]) ** 2 + (C[q * 4 + 1] - c[i * 3 + 1]) ** 2 + (C[q * 4 + 2] - c[i * 3 + 2]) ** 2; if (d < b) { b = d; w = i; } } of[q] = w; for (let j = 0; j < 3; j++) s[w * 4 + j] += C[q * 4 + j]; s[w * 4 + 3]++; }
    for (let i = 0; i < k; i++) if (s[i * 4 + 3]) for (let j = 0; j < 3; j++) c[i * 3 + j] = s[i * 4 + j] / s[i * 4 + 3]; }
  return { c, of, k };
}
const lin = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055));
const NC = (NEAR + FAR) * 2, ROWS = Math.ceil(NC / COLS), W = COLS * CELL, H = ROWS * CELL, col = new Float32Array(W * H * 3), nor = new Float32Array(W * H * 3), al = new Float32Array(W * H), cards = { near: [], far: [] }; let cell = 0;
const T = CELL * SS, zb = new Float32Array(T * T), cb = new Float32Array(T * T * 3), nb = new Float32Array(T * T * 3), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function draw(M, tris, c, rx, ry, nn, bx, dm, leaf) {   // straight on, the nearest wins; what lies deep in its bunch is in the shade of the rest
  const sx = T / (bx[1] - bx[0]), sy = T / (bx[3] - bx[2]), p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const t of tris) { for (let j = 0; j < 3; j++) { const v = M.I[t + j] * 3, x = M.P[v] - c[0], y = M.P[v + 1] - c[1], z = M.P[v + 2] - c[2]; p[j][0] = (x * rx[0] + y * rx[1] + z * rx[2] - bx[0]) * sx; p[j][1] = (bx[3] - (x * ry[0] + y * ry[1] + z * ry[2])) * sy; p[j][2] = x * nn[0] + y * nn[1] + z * nn[2]; }
    const [a, b, d] = p, ar = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(ar) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), x1 = Math.min(T - 1, Math.ceil(Math.max(a[0], b[0], d[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), y1 = Math.min(T - 1, Math.ceil(Math.max(a[1], b[1], d[1]))); if (x1 < x0 || y1 < y0) continue;
    const ia = M.I[t], ib = M.I[t + 1], ic = M.I[t + 2], N = [0, 1, 2].map(j => M.N[ia * 3 + j] + M.N[ib * 3 + j] + M.N[ic * 3 + j]); let nx = dot(N, rx), ny = dot(N, ry), nz = dot(N, nn); const l = Math.hypot(nx, ny, nz) || 1, back = nz < 0 ? -1 : 1; nx *= back / l; ny *= back / l; nz *= back / l;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5, py = y + .5, w2 = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / ar, w1 = ((px - a[0]) * (d[1] - a[1]) - (py - a[1]) * (d[0] - a[0])) / ar, w0 = 1 - w1 - w2; if (w0 < -.02 || w1 < -.02 || w2 < -.02) continue;
      const z = a[2] * w0 + b[2] * w1 + d[2] * w2, k = y * T + x; if (z <= zb[k]) continue; zb[k] = z;
      const u = M.uv[ia * 2] * w0 + M.uv[ib * 2] * w1 + M.uv[ic * 2] * w2, v = M.uv[ia * 2 + 1] * w0 + M.uv[ib * 2 + 1] * w1 + M.uv[ic * 2 + 1] * w2, tx = Math.floor((u - Math.floor(u)) * M.w) % M.w, ty = Math.floor((v - Math.floor(v)) * M.h) % M.h, q = (ty * M.w + tx) * M.ch;
      const e = Math.min(1, Math.max(0, z / dm * .5 + .5)), s = Math.min(1, Math.max(0, (e - .08) / .8)), sh = (.36 + .64 * s * s * (3 - 2 * s)) * (leaf && back < 0 ? 1.12 : 1);
      cb[k * 3] = lin[M.im[q]] * sh; cb[k * 3 + 1] = lin[M.im[q + 1]] * sh; cb[k * 3 + 2] = lin[M.im[q + 2]] * sh; nb[k * 3] = nx; nb[k * 3 + 1] = ny; nb[k * 3 + 2] = nz; } }
}
for (const [key, k] of [['near', NEAR], ['far', FAR]]) {
  const G = bunches(k), lt = Array.from({ length: k }, () => []), bt = Array.from({ length: k }, () => []); for (let i = 0; i < L.I.length; i += 3) lt[G.of[id[L.I[i]]]].push(i);
  for (let i = 0; i < B.I.length; i += 3) { const m = [0, 1, 2].map(j => (B.P[B.I[i] * 3 + j] + B.P[B.I[i + 1] * 3 + j] + B.P[B.I[i + 2] * 3 + j]) / 3); let b = .5, w = -1; for (let q = 0; q < k; q++) { const d = (m[0] - G.c[q * 3]) ** 2 + (m[1] - G.c[q * 3 + 1]) ** 2 + (m[2] - G.c[q * 3 + 2]) ** 2; if (d < b) { b = d; w = q; } } if (w >= 0) bt[w].push(i); }
  for (let q = 0; q < k; q++) { if (!lt[q].length) continue; const c = [...G.c.slice(q * 3, q * 3 + 3)]; let o = [c[0] - mid[0], (c[1] - mid[1]) * .45, c[2] - mid[2]]; if (Math.hypot(...o) < .05) o = [R() - .5, .1, R() - .5]; o = unit(o); const a0 = (R() - .5) * .7;
    for (const turn of [Math.PI / 4, -Math.PI / 4]) { const a = turn + a0, nn = unit([o[0] * Math.cos(a) + o[2] * Math.sin(a), o[1] * .6 + (R() - .5) * .5, -o[0] * Math.sin(a) + o[2] * Math.cos(a)]), rx = unit(cross([0, 1, 0], nn)), ry = cross(nn, rx), bx = [1e9, -1e9, 1e9, -1e9]; let dm = .01;
      for (const t of lt[q]) for (let j = 0; j < 3; j++) { const v = L.I[t + j] * 3, d = [L.P[v] - c[0], L.P[v + 1] - c[1], L.P[v + 2] - c[2]], x = dot(d, rx), y = dot(d, ry); bx[0] = Math.min(bx[0], x); bx[1] = Math.max(bx[1], x); bx[2] = Math.min(bx[2], y); bx[3] = Math.max(bx[3], y); dm = Math.max(dm, Math.abs(dot(d, nn))); }
      const pw = (bx[1] - bx[0]) * 2.5 / CELL, ph = (bx[3] - bx[2]) * 2.5 / CELL; bx[0] -= pw; bx[1] += pw; bx[2] -= ph; bx[3] += ph; zb.fill(-1e9); draw(B, bt[q], c, rx, ry, nn, bx, dm, 0); draw(L, lt[q], c, rx, ry, nn, bx, dm, 1);
      const X = (cell % COLS) * CELL, Y = Math.floor(cell / COLS) * CELL;
      for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { let m = 0; const s = [0, 0, 0, 0, 0, 0]; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const z = (y * SS + j) * T + x * SS + i; if (zb[z] < -1e8) continue; m++; for (let h = 0; h < 3; h++) { s[h] += cb[z * 3 + h]; s[3 + h] += nb[z * 3 + h]; } } const z = (Y + y) * W + X + x; al[z] = m / SS / SS; if (m) for (let h = 0; h < 3; h++) { col[z * 3 + h] = s[h] / m; nor[z * 3 + h] = s[3 + h] / m; } }
      const f = v => +v.toFixed(4); cards[key].push({ c: c.map(f), rx: rx.map(f), ry: ry.map(f), n: nn.map(f), b: bx.map(f), k: cell }); cell++; } }
}
// colour runs on past the leaves' edges, within each cell, so that no dark rim shows where the picture is smoothed
const full = new Uint8Array(W * H).map((_, i) => al[i] > .15 ? 1 : 0); let mc = [0, 0, 0], mn = 0; for (let i = 0; i < W * H; i++) if (full[i]) { mn++; for (let j = 0; j < 3; j++) mc[j] += col[i * 3 + j]; } mc = mc.map(v => v / mn);
for (let p = 0; p < 14; p++) { const nf = full.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (full[i]) continue; let c = 0; const s = [0, 0, 0, 0, 0, 0]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || (X / CELL | 0) !== (x / CELL | 0) || (Y / CELL | 0) !== (y / CELL | 0)) continue; const e = Y * W + X; if (!full[e]) continue; c++; for (let j = 0; j < 3; j++) { s[j] += col[e * 3 + j]; s[3 + j] += nor[e * 3 + j]; } } if (c) { for (let j = 0; j < 3; j++) { col[i * 3 + j] = s[j] / c; nor[i * 3 + j] = s[3 + j] / c; } nf[i] = 1; } } full.set(nf); }
const c8 = Buffer.alloc(W * H * 3), n8 = Buffer.alloc(W * H * 3), a8 = Buffer.alloc(W * H); for (let i = 0; i < W * H; i++) { a8[i] = Math.round(255 * al[i]); const q = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], l = Math.hypot(...q); for (let j = 0; j < 3; j++) { c8[i * 3 + j] = srgb(full[i] ? col[i * 3 + j] : mc[j]); n8[i * 3 + j] = Math.round(127.5 + 127.5 * (full[i] && l > .01 ? q[j] / l : j === 2 ? 1 : 0)); } }
fs.mkdirSync(out, { recursive: true }); const F = s => path.join(out, name + s);
await sharp(c8, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: +(E.Q || 82), mozjpeg: true }).toFile(F('_leaf.jpg')); await sharp(n8, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 78, mozjpeg: true }).toFile(F('_nor.jpg'));
await sharp(a8, { raw: { width: W, height: H, channels: 1 } }).png({ palette: true, colours: 16, compressionLevel: 9 }).toFile(F('_alpha.png'));
await sharp(B.file).resize(1024, 1024).jpeg({ quality: 80, mozjpeg: true }).toFile(F('_twig.jpg')); await sharp(S.file).resize(1024, 1024).jpeg({ quality: 82, mozjpeg: true }).toFile(F('_bark.jpg')); await sharp(S.nf).resize(1024, 1024).jpeg({ quality: 80, mozjpeg: true }).toFile(F('_barknor.jpg'));
// the wood, thinned out: the stem and the boughs near, the same coarser for afar
await MeshoptSimplifier.ready; const wood = {};
for (const [k, M, near, far] of [['trunk', S, +(E.TRUNK || 2600), 420], ['bough', B, +(E.WOOD || 5200), 700]]) for (const [lv, want] of [['near', near], ['far', far]]) {
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(M.I, M.P, 3, M.uv, 2, [.02, .02], null, want * 3, lv === 'near' ? .02 : .06, ['Prune']); const map = new Map(), P = [], N = [], U = [], I = []; const nz = v => +v.toFixed(3);
  for (const i of ix) { let j = map.get(i); if (j === undefined) { map.set(i, j = map.size); P.push(...[0, 1, 2].map(q => nz(M.P[i * 3 + q]))); N.push(...[0, 1, 2].map(q => +M.N[i * 3 + q].toFixed(2))); U.push(+M.uv[i * 2].toFixed(3), +(M.uv[i * 2 + 1]).toFixed(3)); } I.push(j); }
  (wood[k] ||= {})[lv] = { p: P, n: N, uv: U, i: I }; console.log(k, lv, ix.length / 3, 'triangles'); }
fs.writeFileSync(F('.json'), JSON.stringify({ cols: COLS, rows: ROWS, mid, lo, hi, cards, wood }));
console.log(K, 'leaves', cell, 'cards', W + 'x' + H, 'cover', (al.reduce((a, b) => a + b, 0) / W / H).toFixed(2)); for (const f of fs.readdirSync(out)) console.log(f, fs.statSync(path.join(out, f)).size);
