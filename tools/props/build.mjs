// Turns a prop that an outside tool modelled (one textured mesh) into a game asset: the scooter, the taxi, the bus.
//
//   node build.mjs <model .glb> <out dir> [name] [triangles]
//
// What it does:
//   1. turns the model about the vertical so its front points to -z (TURN degrees), stands it on the ground and scales it
//      to HEIGHT metres (or to LENGTH); STRETCH lengthens parts of it
//   2. finds each wheel (WHEELS gives rough axle positions; the tool fits the tyre's outline to find the true axle and radius)
//      and records it. On a scooter the wheels stay part of the one mesh: on a model made in one piece the tyre is fused to
//      what touches it (fork, mudguard stays), so a wheel cut out leaves gaps that show as it turns, and a plain round wheel
//      looks the same turning or not. A car's and a bus's tyres stand clear in their arches: they are cut out (CUT=1)
//   3. simplifies the mesh, quantizes it, paints over marks the model drew in (PAINT), and writes the textures as plain images
//   4. KIND=scooter: measures where a rider's hands and feet go and where the lights and the display are, by casting rays
//      at the model and reading the colour where they land. KIND=car|bus: where the lamps, the plates and the signs go.
//      The game reads these from the file (extras.prop)
//
// Writes <name>.glb, <name>.glb.txt (the same as base64 text: what the game loads), <name>_diff.jpg, _nor.jpg, and _rough.jpg
// (a scooter: roughness only) or _orm.jpg (a car or a bus: roughness in green, metal in blue).
// Look at the result before it goes in the game: the textures may carry marks the model drew in (letters, logos), which
// the game must not show; nothing here finds them. PAINT covers the ones found by eye.
// Settings from the environment:
//   TURN=90          turn about the vertical (degrees) so the front points to -z
//   MIRROR=1         swap left and right (a bus whose doors came out on the wrong side)
//   HEIGHT=1.25      scale to this height (metres), or LENGTH=4.85: to this length
//   STRETCH="a,b;c,d" TOLEN=12 (or K=1.4) XS=0.81   lengthen the parts between z a..b and c..d (metres, after scaling) so the
//                    whole is TOLEN long (or each part K times as long), leaving the rest (the wheels) as it is; XS scales across
//   KIND=scooter|car|bus   what to measure (see below)
//   WHEELS="z,y,r;z,y,r"   rough axle positions after turning and scaling (metres): one entry per axle. A scooter's wheels
//                    are in the middle; a car's and a bus's are found on both sides
//   CUT=1            cars and buses: cut each wheel out as a mesh of its own around a pivot at its axle, so the game can turn
//                    it (their tyres stand clear of the body in the wheel arches; the cut edge is on the inner side, out of view)
//   WHEELTRIS=2000   with CUT: each wheel keeps this many of the triangles and the body the rest (by default each piece keeps
//                    its share of the model's: the wheels, small on screen, would take a third)
//   SIGN=1 ROOF=1.5  a car with a sign box on its roof (a taxi): measure what stands above ROOF
//   HEAD TAIL BLINK PLATE FPLATE LED RLED SLED GLOW   where the lamps, the plates and the signs are (see KIND=car|bus below)
//   PAINT="x,y,z,r;x,y,z,rx,ry,rz@x,y,z"   marks to paint over (see PAINT below)
//   OPT="base=1024,normal=1024,rough=512,q=82"
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [SRC, OUT, NAME = 'prop', TRIS = '10000'] = process.argv.slice(2);
if (!SRC || !OUT) { console.log('usage: node build.mjs <model.glb> <out dir> [name] [triangles]'); process.exit(1); }
const OPT = Object.fromEntries((process.env.OPT || '').split(',').filter(Boolean).map(s => { const [k, v = '1'] = s.split('='); return [k, isNaN(+v) ? v : +v]; }));
const TURN = +(process.env.TURN || 0) * Math.PI / 180, HEIGHT = +(process.env.HEIGHT || 1), LENGTH = +(process.env.LENGTH || 0), KIND = process.env.KIND || '';
const MIRROR = process.env.MIRROR === '1', CUT = process.env.CUT === '1', SIGN = process.env.SIGN === '1', VEH = KIND === 'car' || KIND === 'bus';
const WHEELS = (process.env.WHEELS || '').split(';').filter(Boolean).map(s => s.split(',').map(Number));
const WT = +(process.env.WHEELTRIS || 0);   // with CUT: the triangles each wheel keeps (the body keeps the rest); by default each piece keeps its share
const STRETCH = (process.env.STRETCH || '').split(';').filter(Boolean).map(s => s.split(',').map(Number)), TOLEN = +(process.env.TOLEN || 0), XS = +(process.env.XS || 1);
const LOG = (...a) => console.log(...a), f3 = a => a.map(x => (+x).toFixed(3)).join(' '), r4 = x => +x.toFixed(4);

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/* ---------- the model as it stands in its file ---------- */
const doc = await io.read(SRC), node = doc.getRoot().listNodes().find(n => n.getMesh()), prims = node.getMesh().listPrimitives();
if (prims.length !== 1) throw new Error('expected one primitive, found ' + prims.length);
const prim = prims[0], mat = prim.getMaterial(), W0 = new THREE.Matrix4().fromArray(node.getWorldMatrix()), NM = new THREE.Matrix3().getNormalMatrix(W0);
const aP = prim.getAttribute('POSITION'), aN = prim.getAttribute('NORMAL'), aU = prim.getAttribute('TEXCOORD_0'), NV = aP.getCount(), idx = Uint32Array.from(prim.getIndices().getArray());
const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
{ const e = [], v = new THREE.Vector3(), c = Math.cos(TURN), s = Math.sin(TURN);
  for (let i = 0; i < NV; i++) {
    aP.getElement(i, e); v.fromArray(e).applyMatrix4(W0); pos.set([v.x * c + v.z * s, v.y, -v.x * s + v.z * c], i * 3);   // about y: +90 takes +x to -z
    aN.getElement(i, e); v.fromArray(e).applyMatrix3(NM).normalize(); nor.set([v.x * c + v.z * s, v.y, -v.x * s + v.z * c], i * 3);
    aU.getElement(i, e); uv[i * 2] = e[0]; uv[i * 2 + 1] = e[1]; } }
if (MIRROR) { for (let i = 0; i < NV; i++) { pos[i * 3] *= -1; nor[i * 3] *= -1; } for (let t = 0; t < idx.length; t += 3) { const a = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = a; } }   // a mirror turns the triangles inside out: turn them back
const box = new THREE.Box3().setFromArray(pos), sc = LENGTH ? LENGTH / (box.max.z - box.min.z) : HEIGHT / (box.max.y - box.min.y), mid = box.getCenter(new THREE.Vector3());
for (let i = 0; i < NV; i++) { pos[i * 3] = (pos[i * 3] - mid.x) * sc; pos[i * 3 + 1] = (pos[i * 3 + 1] - box.min.y) * sc; pos[i * 3 + 2] = (pos[i * 3 + 2] - mid.z) * sc; }
box.setFromArray(pos);
LOG(`model: ${NV} vertices, ${idx.length / 3} triangles; scaled ${sc.toFixed(4)}: box ${f3(box.min.toArray())} .. ${f3(box.max.toArray())}`);
// STRETCH: a model whose proportions came out wrong (a bus too short for its height) is made longer in the parts named, and left
// as it is elsewhere, so its wheels and wheel arches stay round; XS narrows or widens it
if (STRETCH.length || XS !== 1) {
  const L0 = box.max.z - box.min.z, run = STRETCH.reduce((n, [a, b]) => n + Math.max(0, Math.min(b, box.max.z) - Math.max(a, box.min.z)), 0), k = STRETCH.length ? (TOLEN ? 1 + (TOLEN - L0) / run : +(process.env.K || 1)) : 1;
  const f = z => { let o = z; for (const [a, b] of STRETCH) o += (k - 1) * Math.max(0, Math.min(z, b) - a); return o; }, df = z => STRETCH.some(([a, b]) => z > a && z < b) ? k : 1;
  for (let i = 0; i < NV; i++) { const z = pos[i * 3 + 2], d = df(z); pos[i * 3] *= XS; pos[i * 3 + 2] = f(z);
    const nx = nor[i * 3] / XS, ny = nor[i * 3 + 1], nz = nor[i * 3 + 2] / d, l = Math.hypot(nx, ny, nz); nor.set([nx / l, ny / l, nz / l], i * 3); }
  box.setFromArray(pos); const zm = (box.min.z + box.max.z) / 2; for (let i = 0; i < NV; i++) pos[i * 3 + 2] -= zm; box.setFromArray(pos);
  LOG(`stretched ${STRETCH.map(([a, b]) => a + '..' + b).join(', ')} by ${k.toFixed(3)}, x by ${XS}: ${L0.toFixed(3)} m long -> ${(box.max.z - box.min.z).toFixed(3)}; box ${f3(box.min.toArray())} .. ${f3(box.max.toArray())}`);
}
const X = i => pos[i * 3], Y = i => pos[i * 3 + 1], Z = i => pos[i * 3 + 2];
// a vehicle: its middle across is the middle of its body (a mirror that stands out more on one side moves the box's middle);
// the body is what stands low down along the middle part of it
const bodyBand = i => Y(i) > box.max.y * .2 && Y(i) < box.max.y * .5 && Math.abs(Z(i)) < (box.max.z - box.min.z) * .3;
if (VEH) { let a = 1e9, b = -1e9; for (let i = 0; i < NV; i++) if (bodyBand(i)) { a = Math.min(a, X(i)); b = Math.max(b, X(i)); }
  const cx = (a + b) / 2; for (let i = 0; i < NV; i++) pos[i * 3] -= cx; box.setFromArray(pos); LOG(`centred across on the body (${(b - a).toFixed(3)} m wide): moved ${(-cx).toFixed(3)} in x`); }

/* ---------- wheels: the axle and radius, from the tyre's outline in the side view ---------- */
// a scooter's wheel sits in the middle; a car has one at each end of an axle, found by what touches the ground on each side
const wheels = [];
for (const [z0, y0, r0] of WHEELS) for (const side of VEH ? [-1, 1] : [0]) {
  // tyre width: what lies under the axle near the ground
  let xa = Infinity, xb = -Infinity, hw = 0;
  for (let i = 0; i < NV; i++) if (Y(i) < y0 * .35 && Math.abs(Z(i) - z0) < r0 * .5) { if (side) { if (X(i) * side > 0) { xa = Math.min(xa, X(i)); xb = Math.max(xb, X(i)); } } else hw = Math.max(hw, Math.abs(X(i))); }
  if (!side) { xa = -hw; xb = hw; }
  const inSlab = side ? (x => x > xa + (xb - xa) * .2 && x < xb - (xb - xa) * .2) : (x => Math.abs(x) <= hw * .8);
  // the outline: for each direction round the lower part of the wheel, the farthest point of the tyre (inside a slab as wide as it)
  let zc = z0, yc = y0, R = r0;
  for (let it = 0; it < 3; it++) {
    const far = new Array(48).fill(null);
    for (let i = 0; i < NV; i++) { if (!inSlab(X(i))) continue; const dz = Z(i) - zc, dy = Y(i) - yc, d = Math.hypot(dz, dy); if (d > R * 1.2) continue;
      const a = Math.atan2(dy, dz); if (a > -.15 || a < -Math.PI + .15) continue;   // below the axle: fenders and forks sit above it
      const b = Math.floor((a + Math.PI) / Math.PI * 48); if (!far[b] || d > far[b][2]) far[b] = [Z(i), Y(i), d]; }
    const pts = far.filter(Boolean);
    // least-squares circle: z^2 + y^2 + D z + E y + F = 0
    let S = new Array(9).fill(0), T = [0, 0, 0];
    for (const [z, y] of pts) { const r = [z, y, 1], q = -(z * z + y * y); for (let a = 0; a < 3; a++) { T[a] += r[a] * q; for (let b = 0; b < 3; b++) S[a * 3 + b] += r[a] * r[b]; } }
    const m = new THREE.Matrix3().set(...S).invert(), sol = new THREE.Vector3(...T).applyMatrix3(m);
    zc = -sol.x / 2; yc = -sol.y / 2; R = Math.sqrt(zc * zc + yc * yc - sol.z);
  }
  LOG(`wheel ${wheels.length}: axle z ${zc.toFixed(3)} y ${yc.toFixed(3)}, radius ${R.toFixed(3)} (the ground is ${Math.abs(yc - R).toFixed(3)} from its bottom), tyre ${side ? `x ${xa.toFixed(3)} .. ${xb.toFixed(3)}` : `half width ${hw.toFixed(3)}`}`);
  wheels.push({ z: zc, y: yc, r: R, hw, x0: xa, x1: xb, side });
}
// the base colour where a ray lands (the scooter's lights are found by colour)
const bct = mat.getBaseColorTexture(), { data: TD, info: TI } = await sharp(bct.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const texel = (u, v) => { const x = Math.min(TI.width - 1, Math.max(0, Math.floor(u * TI.width))), y = Math.min(TI.height - 1, Math.max(0, Math.floor(v * TI.height))), q = (y * TI.width + x) * 3; return [TD[q], TD[q + 1], TD[q + 2]]; };

/* ---------- CUT=1: each wheel a piece of its own ---------- */
// a wheel is what can be reached from its tread over shared edges without leaving its tyre's slab or its circle, or turning to
// face the axle (the inside of a wheel arch over the tyre does)
const NT = idx.length / 3, part = new Uint8Array(NT);   // 0 the body, k + 1 wheel k
if (CUT) {
  const cen = new Float32Array(NT * 3), tn = new Float32Array(NT * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < NT; t++) { const i = idx[t * 3], j = idx[t * 3 + 1], k = idx[t * 3 + 2];
    A.set(X(i), Y(i), Z(i)); B.set(X(j), Y(j), Z(j)); C.set(X(k), Y(k), Z(k)); cen.set([(A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3, (A.z + B.z + C.z) / 3], t * 3);
    B.sub(A); C.sub(A); B.cross(C).normalize(); tn.set([B.x, B.y, B.z], t * 3); }
  // triangles that share an edge (vertices welded by position: texture seams split them in the file)
  const weld = new Uint32Array(NV); { const m = new Map(); for (let i = 0; i < NV; i++) { const k = Math.round(X(i) * 2e4) + ',' + Math.round(Y(i) * 2e4) + ',' + Math.round(Z(i) * 2e4); if (!m.has(k)) m.set(k, m.size); weld[i] = m.get(k); } }
  const ek = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a, edges = new Map();
  for (let t = 0; t < NT; t++) for (let e = 0; e < 3; e++) { const k = ek(weld[idx[t * 3 + e]], weld[idx[t * 3 + (e + 1) % 3]]), l = edges.get(k); if (l) l.push(t); else edges.set(k, [t]); }
  wheels.forEach((w, k) => {
    // a car's or bus's hub may stand out past the tyre's outer wall (a bus's front hubs do): near the axle the piece reaches out
    // further on the outer side
    const outer = x => w.side > 0 ? x - w.x1 : w.side < 0 ? w.x0 - x : Math.max(x - w.x1, w.x0 - x), inner = x => w.side > 0 ? w.x0 - x : w.side < 0 ? x - w.x1 : -1;
    const inside = t => { const x = cen[t * 3], dz = cen[t * 3 + 2] - w.z, dy = cen[t * 3 + 1] - w.y, d = Math.hypot(dz, dy);
      if (d >= w.r + .012 || inner(x) > .006 || outer(x) > (w.side && d < w.r * .65 ? .12 : .006)) return false;
      return !(d > w.r * .8 && (tn[t * 3 + 2] * dz + tn[t * 3 + 1] * dy) / d < -.5); };
    const q = []; for (let t = 0; t < NT; t++) { if (part[t] || !inside(t)) continue; const dz = cen[t * 3 + 2] - w.z, dy = cen[t * 3 + 1] - w.y, d = Math.hypot(dz, dy);
      if (d > w.r * .9 && dy < -.7 * d) { part[t] = k + 1; q.push(t); } }   // seeds: the tread under the axle
    const seeds = q.length;
    for (let n = 0; n < q.length; n++) { const t = q[n]; for (let e = 0; e < 3; e++) for (const u of edges.get(ek(weld[idx[t * 3 + e]], weld[idx[t * 3 + (e + 1) % 3]]))) if (!part[u] && inside(u)) { part[u] = k + 1; q.push(u); } }
    let left = 0; for (let t = 0; t < NT; t++) if (!part[t] && inside(t)) left++;
    LOG(`wheel ${k} cut: ${q.length} triangles from ${seeds} on the tread; ${left} more in its slab are not joined to it and stay with the body`);
  });
}

/* ---------- simplify each piece (cut edges stay where they are, so the pieces still meet) ---------- */
const at = new Float32Array(NV * 5); for (let i = 0; i < NV; i++) at.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);
const pieces = [];
for (let k = 0; k <= (CUT ? wheels.length : 0); k++) {
  const tri = []; for (let t = 0; t < NT; t++) if (part[t] === k) tri.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]);
  const want = CUT ? (WT ? (k ? WT : +TRIS - WT * wheels.length) : Math.max(k ? 300 : 2000, Math.round(+TRIS * tri.length / idx.length))) * 3 : +TRIS * 3;
  const [si] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(tri), pos, 3, at, 5, [.5, .5, .5, 1, 1], null, Math.min(want, tri.length), .02, ['LockBorder']);
  const used = new Map(), order = []; for (const i of si) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
  const w = k && wheels[k - 1], o = k ? [(w.x0 + w.x1) / 2, w.y, w.z] : [0, 0, 0];   // a wheel's vertices are kept from its axle
  const P = new Float32Array(order.length * 3), N = new Float32Array(order.length * 3), UV = new Float32Array(order.length * 2);
  order.forEach((i, j) => { P.set([X(i) - o[0], Y(i) - o[1], Z(i) - o[2]], j * 3); N.set(nor.subarray(i * 3, i * 3 + 3), j * 3); UV.set(uv.subarray(i * 2, i * 2 + 2), j * 2); });
  pieces.push({ name: k ? 'wheel' + (k - 1) : 'body', P, N, UV, I: Uint32Array.from(si, i => used.get(i)), o });
  LOG(`${pieces.at(-1).name}: ${tri.length / 3} -> ${si.length / 3} triangles, ${order.length} vertices`);
}

/* ---------- KIND=scooter: where the rider's hands and feet go, where the lights and the display are ---------- */
const meta = { height: HEIGHT, box: [f3(box.min.toArray()), f3(box.max.toArray())].join(' .. '), wheels: wheels.map(w => w.side ? [r4((w.x0 + w.x1) / 2), r4(w.z), r4(w.y), r4(w.r)] : [r4(w.z), r4(w.y), r4(w.r)]) };
if (VEH) { meta.height = r4(box.max.y); meta.length = r4(box.max.z - box.min.z); meta.width = r4(box.max.x - box.min.x); meta.cut = CUT ? 1 : 0; }
// rays at the model as it is before simplifying, and the colour where they land
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const colour = h => texel(h.uv.x, h.uv.y);
const hit = (o, d) => { rc.set(o, d.normalize()); return rc.intersectObject(mesh, false)[0] || null; };
if (KIND === 'scooter') {
  // the standing deck: rays straight down from under the handlebar; the deck is the long run of hits at one height between the wheels
  const zs = [], ys = []; for (let z = wheels[0].z; z <= wheels[1].z; z += .01) { const h = hit(V(0, .45, z), V(0, -1, 0)); zs.push(z); ys.push(h ? h.point.y : -1); }
  const deckY = [...ys].filter(y => y > .05).sort((a, b) => a - b)[Math.floor(ys.length / 2)];
  let best = [0, 0], run = null; ys.forEach((y, j) => { if (Math.abs(y - deckY) < .012) { if (!run) run = [j, j]; run[1] = j; if (run[1] - run[0] > best[1] - best[0]) best = [...run]; } else run = null; });
  meta.deck = [r4(deckY), r4(zs[best[0]]), r4(zs[best[1]])];
  // the grips: the highest thing over each end of the handlebar, then its underside; the grip ends where a ray from the side meets it
  const grip = []; for (const sx of [-1, 1]) { let top = null; for (let z = -.8; z <= .2; z += .005) { const h = hit(V(sx * .25, 3, z), V(0, -1, 0)); if (h && (!top || h.point.y > top.point.y)) top = h; }
    const near = []; for (let z = top.point.z - .05; z <= top.point.z + .05; z += .0025) { const h = hit(V(sx * .25, 3, z), V(0, -1, 0)); if (h && h.point.y > top.point.y - .004) near.push(z); }
    const gz = near.reduce((a, b) => a + b, 0) / near.length, under = hit(V(sx * .25, top.point.y - .2, gz), V(0, 1, 0)), gy = (top.point.y + under.point.y) / 2;
    const end = hit(V(sx * 2, gy, gz), V(-sx, 0, 0)); grip.push({ y: gy, z: gz, r: (top.point.y - under.point.y) / 2, end: Math.abs(end.point.x) }); }
  meta.bar = [r4((grip[0].y + grip[1].y) / 2), r4((grip[0].z + grip[1].z) / 2)]; meta.grip = r4((grip[0].end + grip[1].end) / 2 - .06); meta.gripR = r4((grip[0].r + grip[1].r) / 2);
  // lights: rays at the front and the back, kept where they land on white (head) or red (tail): [height, how far out, width, tall]
  const spot = (z0, dz, test, y0, y1) => { const p = []; for (let y = y0; y <= y1; y += .004) for (let x = -.06; x <= .06; x += .004) { const h = hit(V(x, y, z0), V(0, 0, dz)); if (h && test(colour(h))) p.push(h.point); }
    if (!p.length) return null; const c = p.reduce((a, b) => a.add(b.clone()), V(0, 0, 0)).multiplyScalar(1 / p.length), xs = p.map(q => q.x), ys = p.map(q => q.y);
    return [r4(c.y), r4(Math.min(...p.map(q => dz > 0 ? q.z : -q.z)) * (dz > 0 ? 1 : -1)), r4(Math.max(...xs) - Math.min(...xs) + .004), r4(Math.max(...ys) - Math.min(...ys) + .004)]; };
  const head = spot(-3, 1, c => c[0] > 190 && c[1] > 190 && c[2] > 190, .6, 1.2), tail = spot(3, -1, c => c[0] > 140 && c[1] < 80 && c[2] < 80, .1, .6);
  if (head) meta.head = head; if (tail) meta.tail = tail;
  // the display: the flat top of what sits in the middle of the handlebar: [height, middle, width, depth]
  let disp = null; for (let z = meta.bar[1] - .12; z <= meta.bar[1] + .12; z += .004) { const h = hit(V(0, 3, z), V(0, -1, 0)); if (h && h.point.y > meta.bar[0] - .05 && (!disp || h.point.y > disp.y)) disp = h.point; }
  if (disp) { const zz = [], xx = []; for (let z = disp.z - .08; z <= disp.z + .08; z += .002) { const h = hit(V(0, 3, z), V(0, -1, 0)); if (h && h.point.y > disp.y - .006) zz.push(z); }
    const zc = zz.reduce((a, b) => a + b, 0) / zz.length; for (let x = -.1; x <= .1; x += .002) { const h = hit(V(x, 3, zc), V(0, -1, 0)); if (h && h.point.y > disp.y - .006) xx.push(x); }
    meta.screen = [r4(disp.y), r4(zc), r4(Math.max(...xx) - Math.min(...xx)), r4(Math.max(...zz) - Math.min(...zz))]; }
  LOG('scooter', JSON.stringify({ deck: meta.deck, bar: meta.bar, grip: meta.grip, gripR: meta.gripR, head: meta.head, tail: meta.tail, screen: meta.screen }));
}
// KIND=car|bus: where the game puts what it adds to the model (the glow of the lamps at night, number plates, the taxi sign, the
// bus's route number signs, the light in its windows). The places come from the settings below, read off pictures of the model
// (x and y in metres where the model now stands); a ray finds the surface there, so what is added sits on it. The log gives the
// colour each ray found, to check it landed on what was meant
if (VEH) {
  const num = k => (process.env[k] || '').split(',').filter(Boolean).map(Number), hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const onto = (label, o, d) => { const h = hit(o, d); if (!h) throw new Error(label + ': the ray met nothing'); LOG(`  ${label}: ${f3(h.point.toArray())} ${hex(colour(h))}`); return h.point; };
  { let a = 1e9, b = -1e9; for (let i = 0; i < NV; i++) if (bodyBand(i)) { a = Math.min(a, X(i)); b = Math.max(b, X(i)); } meta.body = r4(b - a); }   // the body's width, without the mirrors
  //  HEAD="x,y" TAIL="x,y[,w,h]" BLINK="x,y": a lamp on the right (+x), the left one mirrored: [x, y, z, w, h]. A tail lamp with a
  //  size is drawn by the game (a model whose rear lamps came out the colour of the body); without, the glow sits on the model's own
  for (const [k, from] of [['HEAD', -1], ['TAIL', 1], ['BLINK', 1]]) { const [x, y, w = 0, h = 0] = num(k); if (x == null) continue; const p = onto(k.toLowerCase(), V(x, y, from * 50), V(0, 0, -from)); meta[k.toLowerCase()] = [r4(x), r4(y), r4(p.z), w, h]; }
  //  PLATE / FPLATE="x,y,w,h": the number plate at the back / the front.  LED / RLED="x,y,w,h": a route number sign at the front /
  //  the back. Each: [x, y, z, w, h, ny, nz], (0, ny, nz) the way the surface faces there (from rays a little above and below)
  const face = (label, x, y, w, h, from) => { const p = onto(label, V(x, y, from * 50), V(0, 0, -from)), t = hit(V(x, y + h * .35, from * 50), V(0, 0, -from)), u = hit(V(x, y - h * .35, from * 50), V(0, 0, -from));
    const n = V(0, 0, from); if (t && u) { const d = t.point.clone().sub(u.point); n.set(0, -d.z, d.y).normalize(); if (n.z * from < 0) n.negate(); }
    return [r4(x), r4(y), r4(p.z), w, h, r4(n.y), r4(n.z)]; };
  for (const [k, from] of [['PLATE', 1], ['FPLATE', -1], ['LED', -1], ['RLED', 1]]) { const [x, y, w, h] = num(k); if (x != null) meta[k.toLowerCase()] = face(k.toLowerCase(), x, y, w, h, from); }
  //  SLED="z,y,w,h": the route number sign on the right side, the doors' side: [x, y, z, w, h]
  { const [z, y, w, h] = num('SLED'); if (z != null) { const p = onto('sled', V(50, y, z), V(-1, 0, 0)); meta.sled = [r4(p.x), r4(y), r4(z), w, h]; } }
  //  GLOW="y0,y1,z0,z1": the band of windows, lit from inside at night: [y0, y1, z0, z1, x on the right, x on the left]
  { const [y0, y1, z0, z1] = num('GLOW'); if (y0 != null) { const ym = (y0 + y1) / 2, zm = (z0 + z1) / 2, r = onto('glow right', V(50, ym, zm), V(-1, 0, 0)), l = onto('glow left', V(-50, ym, zm), V(1, 0, 0)); meta.glow = [y0, y1, z0, z1, r4(r.x), r4(l.x)]; } }
  //  SIGN=1 (ROOF=height): the sign box on a taxi's roof, what stands above ROOF: [x, y, z of its middle, width, height, depth]
  if (SIGN) { const top = +(process.env.ROOF || box.max.y - .2), b = new THREE.Box3(); for (let i = 0; i < NV; i++) if (Y(i) > top && Math.abs(X(i)) < .8) b.expandByPoint(V(X(i), Y(i), Z(i)));
    const c = b.getCenter(V()), sz = b.getSize(V()); meta.sign = [c.x, c.y, c.z, sz.x, sz.y, sz.z].map(r4); LOG('  sign', meta.sign.join(' ')); }
  LOG(KIND, JSON.stringify(meta));
}

/* ---------- write: one .glb, textures as plain image files ---------- */
fs.mkdirSync(OUT, { recursive: true });
const out = new Document(), buf = out.createBuffer(), scene = out.createScene('Scene'), acc = (a, type) => out.createAccessor().setArray(a).setType(type).setBuffer(buf);
const omat = out.createMaterial(NAME).setRoughnessFactor(1).setMetallicFactor(0);
const root = out.createNode(NAME).setExtras({ prop: meta }); scene.addChild(root);
for (const p of pieces) {
  const pr = out.createPrimitive().setMaterial(omat).setIndices(acc(p.I, 'SCALAR')).setAttribute('POSITION', acc(p.P, 'VEC3')).setAttribute('NORMAL', acc(p.N, 'VEC3')).setAttribute('TEXCOORD_0', acc(p.UV, 'VEC2'));
  const m = out.createNode(p.name === 'body' ? 'body' : p.name + '_mesh').setMesh(out.createMesh(p.name).addPrimitive(pr));   // quantizing puts its scale on this node
  if (p.name === 'body') root.addChild(m);
  else { const pivot = out.createNode(p.name).setTranslation(p.o); pivot.addChild(m); root.addChild(pivot); }   // the game turns the pivot about x
}
await out.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }), prune({ keepAttributes: true }));   // keep the UVs: the material here has no textures (the game brings them)
const glb = await io.writeBinary(out); fs.writeFileSync(path.join(OUT, NAME + '.glb'), glb); fs.writeFileSync(path.join(OUT, NAME + '.glb.txt'), Buffer.from(glb).toString('base64'));
LOG(`${NAME}.glb ${(glb.length / 1024).toFixed(0)} kB (${(glb.length * 4 / 3 / 1024).toFixed(0)} kB as text), ${pieces.reduce((n, p) => n + p.I.length / 3, 0)} triangles`);
const BASE = OPT.base ?? 1024, NORM = OPT.normal ?? 1024, ROUGH = OPT.rough ?? 512;
const img = { base: mat.getBaseColorTexture()?.getImage(), nor: mat.getNormalTexture()?.getImage(), orm: mat.getMetallicRoughnessTexture()?.getImage() };
/* ---------- PAINT="x,y,z,r;...": marks the model drew in (a badge, an emblem) are painted over ---------- */
// each entry is a ball "x,y,z,r" or an egg "x,y,z,rx,ry,rz" (metres, where the model now stands). The texels of every triangle whose
// middle is in it take the colour of what is nearest to them on the model just outside it, so a badge on a black strip comes out
// black and one on the paint the colour of the paint, even where the badge has a piece of the texture of its own. A mark that sits
// across two colours (a badge on a dark strip under a white lid) takes "@x,y,z" after it: all of it takes the colour the model
// has at that point. Its relief in the normal map is flattened
const PAINT = (process.env.PAINT || '').split(';').filter(Boolean).map(s => { const [a, b] = s.split('@'), n = a.split(',').map(Number);
  return { c: n.slice(0, 3), r: n.length >= 6 ? n.slice(3, 6) : [n[3], n[3], n[3]], at: b ? b.split(',').map(Number) : null }; });
if (PAINT.length) {
  const raw = {}; for (const k in img) if (img[k]) raw[k] = await sharp(img[k]).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cen = t => [0, 1, 2].map(a => (pos[idx[t * 3] * 3 + a] + pos[idx[t * 3 + 1] * 3 + a] + pos[idx[t * 3 + 2] * 3 + a]) / 3);
  const cuv = t => [0, 1].map(a => (uv[idx[t * 3] * 2 + a] + uv[idx[t * 3 + 1] * 2 + a] + uv[idx[t * 3 + 2] * 2 + a]) / 3);
  const read = (r, u, v) => { const { width: W, height: H } = r.info, x = Math.min(W - 1, Math.floor(u * W)), y = Math.min(H - 1, Math.floor(v * H)), q = (y * W + x) * 3; return [r.data[q], r.data[q + 1], r.data[q + 2]]; };
  const colours = t => Object.fromEntries(Object.entries(raw).map(([k, r]) => [k, read(r, ...cuv(t))]));
  const reach = (e, p, grow = 1) => Math.hypot((p[0] - e.c[0]) / (e.r[0] * grow), (p[1] - e.c[1]) / (e.r[1] * grow), (p[2] - e.c[2]) / (e.r[2] * grow));
  const C = Array.from({ length: NT }, (_, t) => cen(t)), owner = new Int16Array(NT).fill(-1);
  for (let t = 0; t < NT; t++) owner[t] = PAINT.findIndex(e => reach(e, C[t]) < 1);
  // where each mark takes its colours from: the triangles just round it (out to half as far again), or the one nearest its point
  for (const [k, e] of PAINT.entries()) {
    if (e.at) { let bt = -1, bd = 1e9; for (let t = 0; t < NT; t++) { if (owner[t] >= 0) continue; const d = Math.hypot(C[t][0] - e.at[0], C[t][1] - e.at[1], C[t][2] - e.at[2]); if (d < bd) { bd = d; bt = t; } }
      e.src = [{ p: C[bt], c: colours(bt) }]; LOG(`  mark ${k}: coloured as the model at ${f3(C[bt])} (${bd.toFixed(3)} from its point): ${e.src[0].c.base.join(',')}`); }
    else e.src = C.map((p, t) => owner[t] < 0 && reach(e, p, 1.5) < 1 ? { p, c: colours(t) } : null).filter(Boolean); }
  let n = 0, tris = 0;
  for (const [k, r] of Object.entries(raw)) { const { width: W, height: H } = r.info, done = new Uint8Array(W * H);
    for (let t = 0; t < NT; t++) { if (owner[t] < 0) continue; if (k === 'base') tris++; const src = PAINT[owner[t]].src;
      // each texel of the triangle (and a texel round it): the place on the model it shows, then the colour nearest to it outside
      const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], U = [a, b, c].map(i => [uv[i * 2] * W, uv[i * 2 + 1] * H]);
      const x0 = Math.max(0, Math.floor(Math.min(...U.map(p => p[0])) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(...U.map(p => p[0])) + 1));
      const y0 = Math.max(0, Math.floor(Math.min(...U.map(p => p[1])) - 1)), y1 = Math.min(H - 1, Math.ceil(Math.max(...U.map(p => p[1])) + 1));
      const den = (U[1][1] - U[2][1]) * (U[0][0] - U[2][0]) + (U[2][0] - U[1][0]) * (U[0][1] - U[2][1]); if (Math.abs(den) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5, py = y + .5, l0 = ((U[1][1] - U[2][1]) * (px - U[2][0]) + (U[2][0] - U[1][0]) * (py - U[2][1])) / den, l1 = ((U[2][1] - U[0][1]) * (px - U[2][0]) + (U[0][0] - U[2][0]) * (py - U[2][1])) / den, l2 = 1 - l0 - l1;
        const e = 1.5 / Math.max(1, Math.sqrt(Math.abs(den))); if (l0 < -e || l1 < -e || l2 < -e) continue;   // a texel and a half round the triangle
        const q = y * W + x; if (done[q]) continue; done[q] = 1; n++;
        if (k === 'nor') { r.data.set([128, 128, 255], q * 3); continue; }
        const P = [0, 1, 2].map(j => l0 * pos[a * 3 + j] + l1 * pos[b * 3 + j] + l2 * pos[c * 3 + j]);
        let best = null, bd = 1e9; for (const s of src) { const d = (s.p[0] - P[0]) ** 2 + (s.p[1] - P[1]) ** 2 + (s.p[2] - P[2]) ** 2; if (d < bd) { bd = d; best = s; } }
        if (best) r.data.set(best.c[k], q * 3); } }
    img[k] = await sharp(r.data, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(); }
  LOG(`painted over ${PAINT.length} marks: ${tris} triangles, ${n} texels in all maps`);
}
const jpg = async (im, px, name, q, chan) => { let s = sharp(im); if (chan != null) s = s.extractChannel(chan); const b = await s.resize(px, px, { kernel: 'lanczos3' }).jpeg({ quality: q, mozjpeg: true, ...(chan == null ? { chromaSubsampling: '4:4:4' } : {}) }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + name), b); LOG(`${NAME}${name} ${px}px ${(b.length / 1024).toFixed(0)} kB`); };
if (img.base) await jpg(img.base, BASE, '_diff.jpg', OPT.q ?? 82);
if (img.nor && NORM) await jpg(img.nor, NORM, '_nor.jpg', 84);
if (img.orm && ROUGH) { const st = await sharp(img.orm).stats(); LOG(`  metal channel: max ${st.channels[2].max}, mean ${st.channels[2].mean.toFixed(1)} (of 255)`);
  if (VEH) {   // a vehicle keeps its metal (the wheel rims, the trim): green roughness and blue metal, as the game's material reads them
    const { data, info } = await sharp(img.orm).removeAlpha().raw().toBuffer({ resolveWithObject: true }); for (let q = 0; q < data.length; q += 3) data[q] = 255;
    await jpg(await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer(), ROUGH, '_orm.jpg', 86); }
  // a scooter: roughness is the green channel of the packed map; the game reads green too, so a grey image does. The metal channel
  // is left out (the game draws the prop with no metal): the log says how much it held
  else await jpg(img.orm, ROUGH, '_rough.jpg', 80, 1); }
