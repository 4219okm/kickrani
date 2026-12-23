// Turns a prop that an outside tool modelled (one textured mesh) into a game asset: the scooter, the taxi, the bus, the cars,
// the delivery bike (make.sh runs it for the cars and the bike, with the settings in cars/<name>.env).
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
//   WARC=50          fit each tyre's outline only within 50 degrees either side of straight down (a car's low front bumper
//                    reaches into the lower half round its front wheels and made them come out too big)
//   WFIX=1           take WHEELS as the true axles and radii, without the fit (a tyre modelled as a coarse polygon throws it off;
//                    read them off a close picture of the model first)
//   CUT=1            cars and buses: cut each wheel out as a mesh of its own around a pivot at its axle, so the game can turn
//                    it (their tyres stand clear of the body in the wheel arches; the cut edge is on the inner side, out of view)
//   WHEELTRIS=2000   with CUT: each wheel keeps this many of the triangles and the body the rest (by default each piece keeps
//                    its share of the model's: the wheels, small on screen, would take a third)
//   SIGN=1 ROOF=1.5  a car with a sign box on its roof (a taxi): measure what stands above ROOF
//   HEAD TAIL BLINK PLATE FPLATE LED RLED SLED GLOW   where the lamps, the plates and the signs are (see KIND=car|bus below)
//   PAINT="x,y,z,r;x,y,z,rx,ry,rz@x,y,z;x,y,z,r#rrggbb;box:x0,y0,z0,x1,y1,z1@x,y,z"   marks to paint over (see PAINT below)
//   UVPAINT="u0,v0,u1,v1#rrggbb;..."   marks to paint over by where they lie on the texture (see UVPAINT below)
//   DROP="x0,y0,z0,x1,y1,z1;..."   boxes (metres, after turning and scaling, before STRETCH): the triangles whose middle is in
//                    one are taken out (a part the model should not have)
//   FLAT="x,y,z,rx,ry,rz[:z];..."   badges modelled in relief, to press flat into the panel round them (paint them over too);
//                    ":z" presses along that axis (a badge on a grille, whose slats face every way)
//   TINT=1           a car in plain light paint: mark where the paint is (red channel of _orm.jpg) so the game can colour it;
//                    KEEP="x,y,z,r;..." leaves more out of it (balls or eggs as in PAINT, mirrored across the middle)
//                    LAMPR=.16: the ball round each headlamp left out of it
//   ORIGIN="x,z"     move the model so this point (after the steps above) is at x = 0, z = 0 (a pole's axis)
//   ERR=.02          how far simplifying may move the surface, as a share of the model's size (thin parts, a bike's spokes,
//                    stop it short of the triangles asked for: a larger share lets it go further)
//   FLAGS=Permissive,Prune   the simplifier's options in place of LockBorder: a model cut into many small pieces of texture
//                    (a bike: spokes, chain, basket wires) has hardly an edge the simplifier may collapse while it keeps every
//                    seam; Permissive lets it collapse across them, Prune drops the bits too small to matter. Not with CUT,
//                    whose cut edges must stay where they are (LockBorder)
//   PATCH="x0,y0,z0,x1,y1,z1@x,y,z;..."   holes to cover: a box flat along one axis, filled in the colour at the point after @
//   ORM=1            a prop with metal in it (a stainless bin): writes _orm.jpg as a vehicle does, not _rough.jpg
//   BONES="name,parent,jx,jy,jz,tx,ty,tz,group,r;..." LEG="b0,b1,l0,l1" SPLIT=-0.1 SMOOTH=3   a skeleton laid in by hand and the
//                    weights that bind the mesh to it (an animal: see BONES below)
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
const ERR = +(process.env.ERR || .02);   // how far the simplifier may move the surface, as a share of the model's size
const FLAGS = process.env.FLAGS ? process.env.FLAGS.split(',') : ['LockBorder'];   // the simplifier's options
const ORM = process.env.ORM === '1';   // a prop that keeps its metal: _orm.jpg as a vehicle's (red 255, roughness green, metal blue)
const MIRROR = process.env.MIRROR === '1', CUT = process.env.CUT === '1', SIGN = process.env.SIGN === '1', VEH = KIND === 'car' || KIND === 'bus', TINT = process.env.TINT === '1';
const WHEELS = (process.env.WHEELS || '').split(';').filter(Boolean).map(s => s.split(',').map(Number));
const WARC = +(process.env.WARC || 0) * Math.PI / 180;   // fit each tyre to the arc this many degrees either side of straight down (0: the whole lower half)
const WFIX = process.env.WFIX === '1';   // take WHEELS as they are (a coarse tyre, a many-sided polygon, throws the fit off)
const WT = +(process.env.WHEELTRIS || 0);   // with CUT: the triangles each wheel keeps (the body keeps the rest); by default each piece keeps its share
const STRETCH = (process.env.STRETCH || '').split(';').filter(Boolean).map(s => s.split(',').map(Number)), TOLEN = +(process.env.TOLEN || 0), XS = +(process.env.XS || 1);
const LOG = (...a) => console.log(...a), f3 = a => a.map(x => (+x).toFixed(3)).join(' '), r4 = x => +x.toFixed(4);

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/* ---------- the model as it stands in its file ---------- */
const doc = await io.read(SRC), node = doc.getRoot().listNodes().find(n => n.getMesh()), prims = node.getMesh().listPrimitives();
if (prims.length !== 1) throw new Error('expected one primitive, found ' + prims.length);
const prim = prims[0], mat = prim.getMaterial(), W0 = new THREE.Matrix4().fromArray(node.getWorldMatrix()), NM = new THREE.Matrix3().getNormalMatrix(W0);
const aP = prim.getAttribute('POSITION'), aN = prim.getAttribute('NORMAL'), aU = prim.getAttribute('TEXCOORD_0'), NV = aP.getCount();
let idx = Uint32Array.from(prim.getIndices().getArray());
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
/* ---------- DROP="x0,y0,z0,x1,y1,z1;...": parts the model should not have are taken out ---------- */
// A model may come with a part it was not asked for (a second pole under a signal's lamp head): each box (metres, once the
// model is turned and scaled, before STRETCH) takes out every triangle whose middle lies in it
const DROP = (process.env.DROP || '').split(';').filter(Boolean).map(s => s.split(',').map(Number));
if (DROP.length) {
  const keep = [], n0 = idx.length / 3;
  for (let t = 0; t < idx.length; t += 3) { const m = [0, 1, 2].map(a => (pos[idx[t] * 3 + a] + pos[idx[t + 1] * 3 + a] + pos[idx[t + 2] * 3 + a]) / 3);
    if (!DROP.some(b => m[0] > b[0] && m[0] < b[3] && m[1] > b[1] && m[1] < b[4] && m[2] > b[2] && m[2] < b[5])) keep.push(idx[t], idx[t + 1], idx[t + 2]); }
  idx = Uint32Array.from(keep);
  LOG(`dropped ${n0 - idx.length / 3} triangles in ${DROP.length} box(es)`);
}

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

// ORIGIN="x,z": a prop that stands on a point of its own (a pole) is moved so that point is at x = 0, z = 0: the game stands it
// on its marker there. The settings below (FLAT, PAINT) count from there
const ORIGIN = (process.env.ORIGIN || '').split(',').filter(Boolean).map(Number);
if (ORIGIN.length === 2) { for (let i = 0; i < NV; i++) { pos[i * 3] -= ORIGIN[0]; pos[i * 3 + 2] -= ORIGIN[1]; } box.setFromArray(pos); LOG(`moved so ${ORIGIN.join(',')} is at the origin: box ${f3(box.min.toArray())} .. ${f3(box.max.toArray())}`); }

/* ---------- FLAT="x,y,z,rx,ry,rz;...": a badge modelled in relief is pressed flat into the panel round it ---------- */
// Letters and emblems often stand out of the panel as shapes of their own: painting them over leaves the shape, which still
// reads in the light. Each egg (metres, where the model now stands) takes a plane fitted to the panel just round it (the
// vertices out to 1.6 times as far that face the way the panel does); every vertex inside that faces outwards is moved onto it
const FLAT = (process.env.FLAT || '').split(';').filter(Boolean).map(s => { const [a, ax] = s.split(':'), n = a.split(',').map(Number); return { c: n.slice(0, 3), r: n.length >= 6 ? n.slice(3, 6) : [n[3], n[3], n[3]], ax: ax ? 'xyz'.indexOf(ax) : -1 }; });
for (const e of FLAT) {
  const reach = i => Math.hypot((X(i) - e.c[0]) / e.r[0], (Y(i) - e.c[1]) / e.r[1], (Z(i) - e.c[2]) / e.r[2]);
  const ring = [], inside = [], mn = [0, 0, 0];
  for (let i = 0; i < NV; i++) { const d = reach(i); if (d < 1) inside.push(i); else if (d < 1.6) { ring.push(i); for (let a = 0; a < 3; a++) mn[a] += nor[i * 3 + a]; } }
  // the way the panel faces: the mean of the normals round it, or (":z" after the entry) straight along that axis, as the panel
  // round a badge on a grille of slats faces every way
  const l = Math.hypot(...mn) || 1, N = e.ax >= 0 ? [0, 1, 2].map(a => a === e.ax ? Math.sign(mn[a]) || 1 : 0) : mn.map(v => v / l), dot = i => nor[i * 3] * N[0] + nor[i * 3 + 1] * N[1] + nor[i * 3 + 2] * N[2];
  const ax = [0, 1, 2].reduce((b, a) => Math.abs(N[a]) > Math.abs(N[b]) ? a : b, 0), [u, v] = [0, 1, 2].filter(a => a !== ax);
  const S = new Array(9).fill(0), T = [0, 0, 0]; let used = 0;
  for (const i of ring) { if (dot(i) < .5) continue; used++; const r = [pos[i * 3 + u], pos[i * 3 + v], 1], q = pos[i * 3 + ax]; for (let a = 0; a < 3; a++) { T[a] += r[a] * q; for (let b = 0; b < 3; b++) S[a * 3 + b] += r[a] * r[b]; } }
  if (used < 6) throw new Error(`FLAT ${e.c.join(',')}: no panel round it`);
  const sol = new THREE.Vector3(...T).applyMatrix3(new THREE.Matrix3().set(...S).invert()); let moved = 0, most = 0;
  for (const i of inside) { if (dot(i) < -.3) continue; const t = sol.x * pos[i * 3 + u] + sol.y * pos[i * 3 + v] + sol.z; most = Math.max(most, Math.abs(pos[i * 3 + ax] - t)); pos[i * 3 + ax] = t; nor.set(N, i * 3); moved++; }
  LOG(`flattened ${moved} vertices at ${f3(e.c)} onto the panel round it (along ${'xyz'[ax]}, from ${used} vertices round it): moved up to ${(most * 1000).toFixed(1)} mm`);
}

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
  for (let it = 0; it < (WFIX ? 0 : 3); it++) {
    const far = new Array(48).fill(null);
    for (let i = 0; i < NV; i++) { if (!inSlab(X(i))) continue; const dz = Z(i) - zc, dy = Y(i) - yc, d = Math.hypot(dz, dy); if (d > R * 1.2) continue;
      const a = Math.atan2(dy, dz); if (a > -.15 || a < -Math.PI + .15) continue;   // below the axle: fenders and forks sit above it
      if (WARC && Math.abs(a + Math.PI / 2) > WARC) continue;   // WARC: only the arc straight under the axle (a low bumper reaches in at the sides)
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
  const [si] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(tri), pos, 3, at, 5, [.5, .5, .5, 1, 1], null, Math.min(want, tri.length), ERR, FLAGS);
  const used = new Map(), order = []; for (const i of si) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
  const w = k && wheels[k - 1], o = k ? [(w.x0 + w.x1) / 2, w.y, w.z] : [0, 0, 0];   // a wheel's vertices are kept from its axle
  const P = new Float32Array(order.length * 3), N = new Float32Array(order.length * 3), UV = new Float32Array(order.length * 2);
  order.forEach((i, j) => { P.set([X(i) - o[0], Y(i) - o[1], Z(i) - o[2]], j * 3); N.set(nor.subarray(i * 3, i * 3 + 3), j * 3); UV.set(uv.subarray(i * 2, i * 2 + 2), j * 2); });
  pieces.push({ name: k ? 'wheel' + (k - 1) : 'body', P, N, UV, I: Uint32Array.from(si, i => used.get(i)), o });
  LOG(`${pieces.at(-1).name}: ${tri.length / 3} -> ${si.length / 3} triangles, ${order.length} vertices`);
}

/* ---------- PATCH="x0,y0,z0,x1,y1,z1@x,y,z;...": a hole the model came with is covered ---------- */
// A pane the model left a hole in (a bus shelter's glass): each box (metres, where the model now stands) is flat along one
// axis; a quad fills it in the middle of that axis, faced both ways, in the colour the model has at the point after "@" (all
// of it takes the texture there). Where the pane is whole the quad lies inside it, out of sight
for (const s of (process.env.PATCH || '').split(';').filter(Boolean)) {
  const [a, b] = s.split('@'), q = a.split(',').map(Number), at = b.split(',').map(Number), lo = q.slice(0, 3), hi = q.slice(3, 6);
  const ax = [0, 1, 2].reduce((m, k) => hi[k] - lo[k] < hi[m] - lo[m] ? k : m, 0), [u, v] = [0, 1, 2].filter(k => k !== ax), mid = (lo[ax] + hi[ax]) / 2;
  let bt = -1, bd = 1e9; for (let t = 0; t < NT; t++) { const d = Math.hypot(...[0, 1, 2].map(k => (pos[idx[t * 3] * 3 + k] + pos[idx[t * 3 + 1] * 3 + k] + pos[idx[t * 3 + 2] * 3 + k]) / 3 - at[k])); if (d < bd) { bd = d; bt = t; } }
  const tu = [0, 1].map(k => (uv[idx[bt * 3] * 2 + k] + uv[idx[bt * 3 + 1] * 2 + k] + uv[idx[bt * 3 + 2] * 2 + k]) / 3), body = pieces[0];
  const corner = (i, j) => { const c = [0, 0, 0]; c[ax] = mid; c[u] = i ? hi[u] : lo[u]; c[v] = j ? hi[v] : lo[v]; return c; };
  const P = [], N = [], UV = [], I = [], n0 = body.P.length / 3;
  for (const side of [1, -1]) { const nv = [0, 0, 0]; nv[ax] = side; const k = P.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...corner(i, j)); N.push(...nv); UV.push(...tu); }
    // the winding that faces this way: (u, v) turn counter-clockwise seen from +ax when u, v, ax are in cyclic order
    const ccw = ((u + 1) % 3 === v) === (side > 0);
    I.push(...(ccw ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(x => n0 + k + x)); }
  const cat = (A, B, T) => { const o = new T(A.length + B.length); o.set(A); o.set(B, A.length); return o; };
  body.P = cat(body.P, P, Float32Array); body.N = cat(body.N, N, Float32Array); body.UV = cat(body.UV, UV, Float32Array); body.I = cat(body.I, I, Uint32Array);
  LOG(`patched ${f3(lo)} .. ${f3(hi)} (flat along ${'xyz'[ax]}), coloured as the model at ${f3(at)} (${bd.toFixed(3)} from it)`);
}

/* ---------- KIND=scooter: where the rider's hands and feet go, where the lights and the display are ---------- */
const meta = { height: HEIGHT, box: [f3(box.min.toArray()), f3(box.max.toArray())].join(' .. '), wheels: wheels.map(w => w.side ? [r4((w.x0 + w.x1) / 2), r4(w.z), r4(w.y), r4(w.r)] : [r4(w.z), r4(w.y), r4(w.r)]) };
if (!VEH) meta.size = [r4(box.max.x - box.min.x), r4(box.max.y), r4(box.max.z - box.min.z)];   // a prop: width, height, length
if (VEH) { meta.height = r4(box.max.y); meta.length = r4(box.max.z - box.min.z); meta.width = r4(box.max.x - box.min.x); meta.cut = CUT ? 1 : 0; if (TINT) meta.tint = 1; }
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
const BASE = OPT.base ?? 1024, NORM = OPT.normal ?? 1024, ROUGH = OPT.rough ?? 512;
const img = { base: mat.getBaseColorTexture()?.getImage(), nor: mat.getNormalTexture()?.getImage(), orm: mat.getMetallicRoughnessTexture()?.getImage() };
/* ---------- PAINT="x,y,z,r;...": marks the model drew in (a badge, an emblem) are painted over ---------- */
// each entry is a ball "x,y,z,r" or an egg "x,y,z,rx,ry,rz" (metres, where the model now stands). The texels of every triangle whose
// middle is in it take the colour of what is nearest to them on the model just outside it, so a badge on a black strip comes out
// black and one on the paint the colour of the paint, even where the badge has a piece of the texture of its own. A mark that sits
// across two colours (a badge on a dark strip under a white lid) takes "@x,y,z" after it: all of it takes the colour the model
// has at that point; or "#rrggbb" after it: the base colour is that, and the other maps are left as they are (a band of
// paint the model filled with letters all along it, where no colour round it is the band's). Its relief in the normal map is flattened
// "box:x0,y0,z0,x1,y1,z1" is a box in place of a ball (a flat panel, which no egg fits without reaching what lies beside it)
const PAINT = (process.env.PAINT || '').split(';').filter(Boolean).map(s => { const box = s.startsWith('box:'), [s1, hex] = s.replace(/^box:/, '').split('#'), [a, b] = s1.split('@'), n = a.split(',').map(Number);
  const c = box ? [0, 1, 2].map(i => (n[i] + n[i + 3]) / 2) : n.slice(0, 3), r = box ? [0, 1, 2].map(i => Math.abs(n[i + 3] - n[i]) / 2) : n.length >= 6 ? n.slice(3, 6) : [n[3], n[3], n[3]];
  return { box, c, r, at: b ? b.split(',').map(Number) : null, hex: hex ? [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) : null }; });
if (PAINT.length) {
  const raw = {}; for (const k in img) if (img[k]) raw[k] = await sharp(img[k]).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cen = t => [0, 1, 2].map(a => (pos[idx[t * 3] * 3 + a] + pos[idx[t * 3 + 1] * 3 + a] + pos[idx[t * 3 + 2] * 3 + a]) / 3);
  const cuv = t => [0, 1].map(a => (uv[idx[t * 3] * 2 + a] + uv[idx[t * 3 + 1] * 2 + a] + uv[idx[t * 3 + 2] * 2 + a]) / 3);
  const read = (r, u, v) => { const { width: W, height: H } = r.info, x = Math.min(W - 1, Math.floor(u * W)), y = Math.min(H - 1, Math.floor(v * H)), q = (y * W + x) * 3; return [r.data[q], r.data[q + 1], r.data[q + 2]]; };
  const colours = t => Object.fromEntries(Object.entries(raw).map(([k, r]) => [k, read(r, ...cuv(t))]));
  const reach = (e, p, grow = 1) => { const d = [0, 1, 2].map(a => (p[a] - e.c[a]) / (e.r[a] * grow)); return e.box ? Math.max(...d.map(Math.abs)) : Math.hypot(...d); };
  const C = Array.from({ length: NT }, (_, t) => cen(t)), owner = new Int16Array(NT).fill(-1);
  for (let t = 0; t < NT; t++) owner[t] = PAINT.findIndex(e => reach(e, C[t]) < 1);
  // where each mark takes its colours from: the triangles just round it (out to half as far again), or the one nearest its point
  for (const [k, e] of PAINT.entries()) {
    if (e.hex) { e.src = [{ p: e.c, c: { base: e.hex } }]; continue; }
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
        if (best && best.c[k]) r.data.set(best.c[k], q * 3); } }
    img[k] = await sharp(r.data, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(); }
  LOG(`painted over ${PAINT.length} marks: ${tris} triangles, ${n} texels in all maps`);
}
/* ---------- UVPAINT="u0,v0,u1,v1#rrggbb;...": marks painted over where they lie on the texture ---------- */
// For a mark on a panel whose few big triangles also cover what lies round it (a screen's lines of small text: PAINT would take
// the panel's rim and the casing round it along). The texels in the rectangle (0..1 across the texture, v down from its top) take
// the colour, the relief there in the normal map is flattened, and in the roughness and metal map they take the middle value of the
// texels just round the rectangle (the panel's own)
const UVPAINT = (process.env.UVPAINT || '').split(';').filter(Boolean).map(s => { const [r, hex] = s.split('#'); return { r: r.split(',').map(Number), c: [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) }; });
if (UVPAINT.length) {
  let n = 0;
  for (const k of ['base', 'nor', 'orm']) { if (!img[k]) continue;
    const r = await sharp(img[k]).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: W, height: H } = r.info;
    for (const e of UVPAINT) { const [u0, v0, u1, v1] = e.r, X0 = Math.floor(u0 * W), X1 = Math.ceil(u1 * W), Y0 = Math.floor(v0 * H), Y1 = Math.ceil(v1 * H);
      let c = k === 'nor' ? [128, 128, 255] : e.c;
      if (k === 'orm') {   // the middle of each channel over a ring four texels wide round the rectangle
        const ring = [[], [], []];
        for (let y = Math.max(0, Y0 - 4); y < Math.min(H, Y1 + 4); y++) for (let x = Math.max(0, X0 - 4); x < Math.min(W, X1 + 4); x++) { if (x >= X0 && x < X1 && y >= Y0 && y < Y1) continue; for (let j = 0; j < 3; j++) ring[j].push(r.data[(y * W + x) * 3 + j]); }
        c = ring.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
      }
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { r.data.set(c, (y * W + x) * 3); if (k === 'base') n++; } }
    img[k] = await sharp(r.data, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(); }
  LOG(`painted over ${UVPAINT.length} rectangles of the texture: ${n} texels`);
}
/* ---------- TINT=1: where the car's paint is, so the game can give it any colour ---------- */
// The model comes in plain light paint (white). Every texel that shows that paint (light, with hardly any colour) and lies on no
// wheel or lamp gets 255 in the red channel of _orm.jpg, the rest 0; the game multiplies the colour there by the paint it
// picks for the car. The red channel was empty (the game reads roughness from green and metal from blue)
let tintMask = null;
if (TINT && VEH && img.base && img.orm) {
  const base = await sharp(img.base).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: W, height: H } = base.info;
  // a ball round each headlamp (LAMPR metres; its lens can be as light as the paint). Not round the tail lamps and the indicators: they are red
  // and orange, so their colour tells them from the paint, and a ball left a white ring round them on every dark car. The plates' places need none: the game lays a
  // plate over each, and the recess round it is the body's colour
  const keep = new Uint8Array(W * H), near = [], LAMPR = +(process.env.LAMPR || .16);
  for (const k of ['head']) if (meta[k]) for (const s of [-1, 1]) near.push([s * meta[k][0], meta[k][1], meta[k][2], LAMPR]);
  // KEEP="x,y,z,r;x,y,z,rx,ry,rz": more of the model to leave as it is (a light bar across the nose), each a ball or an egg as in
  // PAINT, and its mirror image across the middle
  const KEEP = (process.env.KEEP || '').split(';').filter(Boolean).map(s => { const n = s.split(',').map(Number); return { c: n.slice(0, 3), r: n.length >= 6 ? n.slice(3, 6) : [n[3], n[3], n[3]] }; });
  const inKeep = m => KEEP.some(e => [1, -1].some(s => Math.hypot((m[0] - s * e.c[0]) / e.r[0], (m[1] - e.c[1]) / e.r[1], (m[2] - e.c[2]) / e.r[2]) < 1));
  let kept = 0;
  for (let t = 0; t < NT; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], m = [0, 1, 2].map(j => (pos[a * 3 + j] + pos[b * 3 + j] + pos[c * 3 + j]) / 3);
    if (!part[t] && !near.some(([x, y, z, r]) => Math.hypot(m[0] - x, m[1] - y, m[2] - z) < r) && !inKeep(m)) continue;
    kept++;
    const U = [a, b, c].map(i => [uv[i * 2] * W, uv[i * 2 + 1] * H]);
    const x0 = Math.max(0, Math.floor(Math.min(...U.map(p => p[0])) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(...U.map(p => p[0])) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(...U.map(p => p[1])) - 1)), y1 = Math.min(H - 1, Math.ceil(Math.max(...U.map(p => p[1])) + 1));
    const den = (U[1][1] - U[2][1]) * (U[0][0] - U[2][0]) + (U[2][0] - U[1][0]) * (U[0][1] - U[2][1]); if (Math.abs(den) < 1e-9) continue;
    const e = 1.5 / Math.max(1, Math.sqrt(Math.abs(den)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, l0 = ((U[1][1] - U[2][1]) * (px - U[2][0]) + (U[2][0] - U[1][0]) * (py - U[2][1])) / den, l1 = ((U[2][1] - U[0][1]) * (px - U[2][0]) + (U[0][0] - U[2][0]) * (py - U[2][1])) / den;
      if (l0 >= -e && l1 >= -e && 1 - l0 - l1 >= -e) keep[y * W + x] = 1; } }
  const raw = new Uint8Array(W * H);
  for (let q = 0; q < W * H; q++) { const r = base.data[q * 3], g = base.data[q * 3 + 1], b = base.data[q * 3 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    raw[q] = !keep[q] && mx > 120 && mx - mn < 30 ? 1 : 0; }
  // no lone specks either way: each texel goes with most of the 5 x 5 round it
  tintMask = new Uint8Array(W * H); let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; s += raw[yy * W + xx]; c++; }
    if (s * 2 > c) { tintMask[y * W + x] = 255; n++; } }
  tintMask = { data: tintMask, W, H };
  LOG(`paint for tinting: ${(n / (W * H) * 100).toFixed(1)}% of the texture; kept as it is: ${kept} triangles on wheels and lamps`);
  await sharp(Buffer.from(tintMask.data), { raw: { width: W, height: H, channels: 1 } }).resize(512, 512).png().toFile(path.join(OUT, NAME + '_tint.png'));   // to look at
  // the paint as the texture has it, on average (linear): the game divides the colour it wants by this, so every model comes out the same shade
  { const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, sum = [0, 0, 0]; let c = 0;
    for (let q = 0; q < W * H; q++) if (tintMask.data[q]) { for (let j = 0; j < 3; j++) sum[j] += lin(base.data[q * 3 + j]); c++; }
    meta.white = sum.map(v => r4(v / Math.max(1, c))); LOG(`  the paint on average: ${meta.white.join(' ')} (linear)`); }
}
/* ---------- BONES="name,parent,jx,jy,jz,tx,ty,tz,group;...": a skeleton laid in by hand, and the weights that bind the mesh to it ---------- */
// For an animal the generator's rigging got wrong (a deer with one hind leg). Each bone is a joint (j, metres where the model
// now stands; parent "-" for the root) and the far end of its segment (t); group says what it moves: body, root (nothing of its
// own), or a leg: FL FR HL HR (front or hind, left = -z or right = +z); a tenth number is how thick the part is round its
// segment (r, m). Every bone rests lined up with the world, unturned, so the game turns it about plain axes. A vertex is weighted
// by how near each part's surface is (1/(d-r)^4), but only to the bones of its own
// leg up to the top of LEG and to the body's from its bottom (LEG="b0,b1,l0,l1": the body fades in from b0 to b1 m up, the legs
// fade out from l0 to l1); its leg is the one under its quarter of the body (front of SPLIT m along x, left of z = 0). The
// weights are then evened out over the mesh SMOOTH times and the four largest kept
const BONES = (process.env.BONES || '').split(';').filter(Boolean).map(s => { const a = s.split(','); return { name: a[0], parent: a[1] === '-' ? null : a[1], j: a.slice(2, 5).map(Number), t: a.slice(5, 8).map(Number), group: a[8] || 'body', r: +(a[9] || 0) }; });
let skinW = null;
if (BONES.length) {
  const b = pieces[0], n = b.P.length / 3, NB = BONES.length, [b0, b1, l0, l1] = (process.env.LEG || '0.4,0.56,0.56,0.8').split(',').map(Number), SPLIT = +(process.env.SPLIT || 0);
  const sst = (a, c, v) => { const t = Math.min(1, Math.max(0, (v - a) / (c - a))); return t * t * (3 - 2 * t); };
  const segD = (p, s) => { const d = [0, 1, 2].map(k => s.t[k] - s.j[k]), w = [0, 1, 2].map(k => p[k] - s.j[k]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, u = L ? Math.min(1, Math.max(0, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / L)) : 0; return Math.hypot(...[0, 1, 2].map(k => w[k] - u * d[k])); };
  const W = new Float32Array(n * NB), body0 = BONES.findIndex(s => s.group === 'body');
  for (let i = 0; i < n; i++) {
    const p = [b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]], q = (p[0] > SPLIT ? 'F' : 'H') + (p[2] < 0 ? 'L' : 'R'), mb = sst(b0, b1, p[1]), ml = 1 - sst(l0, l1, p[1]);
    let sum = 0;
    BONES.forEach((s, k) => { const m = s.group === 'body' ? mb : s.group === q ? ml : 0, w = m && m / Math.max(segD(p, s) - s.r, .01) ** 4; W[i * NB + k] = w; sum += w; });
    if (!sum) { W[i * NB + body0] = sum = 1; }
    for (let k = 0; k < NB; k++) W[i * NB + k] /= sum;
  }
  // evened out over the mesh: each vertex halfway to its neighbours' mean (welded by position: the texture's seams split them)
  const weld = new Uint32Array(n), wm = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(b.P[i * 3] * 1e4) + ',' + Math.round(b.P[i * 3 + 1] * 1e4) + ',' + Math.round(b.P[i * 3 + 2] * 1e4); if (!wm.has(k)) wm.set(k, wm.size); weld[i] = wm.get(k); }
  const nw = wm.size, adj = Array.from({ length: nw }, () => new Set());
  for (let t = 0; t < b.I.length; t += 3) for (let e = 0; e < 3; e++) { const a = weld[b.I[t + e]], c = weld[b.I[t + (e + 1) % 3]]; if (a !== c) { adj[a].add(c); adj[c].add(a); } }
  let G = new Float32Array(nw * NB); const cnt = new Float32Array(nw);
  for (let i = 0; i < n; i++) { for (let k = 0; k < NB; k++) G[weld[i] * NB + k] += W[i * NB + k]; cnt[weld[i]]++; }
  for (let v = 0; v < nw; v++) for (let k = 0; k < NB; k++) G[v * NB + k] /= cnt[v];
  for (let it = 0; it < +(process.env.SMOOTH ?? 3); it++) { const H = new Float32Array(nw * NB);
    for (let v = 0; v < nw; v++) { const a = adj[v]; for (let k = 0; k < NB; k++) { let s = 0; for (const u of a) s += G[u * NB + k]; H[v * NB + k] = a.size ? .5 * G[v * NB + k] + .5 * s / a.size : G[v * NB + k]; } }
    G = H; }
  const J = new Uint8Array(n * 4), WW = new Float32Array(n * 4), ks = [...Array(NB).keys()];
  for (let i = 0; i < n; i++) { const g = weld[i] * NB, top = ks.slice().sort((x, y) => G[g + y] - G[g + x]).slice(0, 4), s = top.reduce((t, k) => t + G[g + k], 0);
    top.forEach((k, m) => { J[i * 4 + m] = k; WW[i * 4 + m] = G[g + k] / s; }); }
  skinW = { J, W: WW };
  LOG(`skin: ${NB} bones on ${n} vertices: ` + BONES.map((s, k) => { let t = 0; for (let i = 0; i < n * 4; i++) if (J[i] === k) t += WW[i]; return `${s.name} ${(t / n * 100).toFixed(1)}%`; }).join(', '));
}
/* ---------- the model, now that meta is complete ---------- */
const out = new Document(), buf = out.createBuffer(), scene = out.createScene('Scene'), acc = (a, type) => out.createAccessor().setArray(a).setType(type).setBuffer(buf);
const omat = out.createMaterial(NAME).setRoughnessFactor(1).setMetallicFactor(0);
const root = out.createNode(NAME).setExtras({ prop: meta }); scene.addChild(root);
for (const p of pieces) {
  const pr = out.createPrimitive().setMaterial(omat).setIndices(acc(p.I, 'SCALAR')).setAttribute('POSITION', acc(p.P, 'VEC3')).setAttribute('NORMAL', acc(p.N, 'VEC3')).setAttribute('TEXCOORD_0', acc(p.UV, 'VEC2'));
  if (skinW && p.name === 'body') pr.setAttribute('JOINTS_0', acc(skinW.J, 'VEC4')).setAttribute('WEIGHTS_0', acc(skinW.W, 'VEC4'));
  const m = out.createNode(p.name === 'body' ? 'body' : p.name + '_mesh').setMesh(out.createMesh(p.name).addPrimitive(pr));   // quantizing puts its scale on this node
  if (p.name === 'body') root.addChild(m);
  else { const pivot = out.createNode(p.name).setTranslation(p.o); pivot.addChild(m); root.addChild(pivot); }   // the game turns the pivot about x
}
if (skinW) {   // the joints under the root, each placed from its parent's; the bind matrices undo the joints' rest places
  const jn = {}, ibm = new Float32Array(BONES.length * 16);
  BONES.forEach((s, k) => { const par = s.parent && BONES.find(x => x.name === s.parent); jn[s.name] = out.createNode(s.name).setTranslation(par ? [0, 1, 2].map(a => s.j[a] - par.j[a]) : s.j); ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -s.j[0], -s.j[1], -s.j[2], 1], k * 16); });
  BONES.forEach(s => (s.parent ? jn[s.parent] : root).addChild(jn[s.name]));
  const sk = out.createSkin('skeleton').setInverseBindMatrices(acc(ibm, 'MAT4')).setSkeleton(jn[BONES[0].name]); for (const s of BONES) sk.addJoint(jn[s.name]);
  root.listChildren().find(c => c.getName() === 'body').setSkin(sk);
}
await out.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }), prune({ keepAttributes: true }));   // keep the UVs: the material here has no textures (the game brings them)
const glb = await io.writeBinary(out); fs.writeFileSync(path.join(OUT, NAME + '.glb'), glb); fs.writeFileSync(path.join(OUT, NAME + '.glb.txt'), Buffer.from(glb).toString('base64'));
LOG(`${NAME}.glb ${(glb.length / 1024).toFixed(0)} kB (${(glb.length * 4 / 3 / 1024).toFixed(0)} kB as text), ${pieces.reduce((n, p) => n + p.I.length / 3, 0)} triangles`);
const jpg = async (im, px, name, q, chan) => { let s = sharp(im); if (chan != null) s = s.extractChannel(chan); const b = await s.resize(px, px, { kernel: 'lanczos3' }).jpeg({ quality: q, mozjpeg: true, ...(chan == null ? { chromaSubsampling: '4:4:4' } : {}) }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + name), b); LOG(`${NAME}${name} ${px}px ${(b.length / 1024).toFixed(0)} kB`); };
if (img.base) await jpg(img.base, BASE, '_diff.jpg', OPT.q ?? 82);
if (img.nor && NORM) await jpg(img.nor, NORM, '_nor.jpg', 84);
if (img.orm && ROUGH) { const st = await sharp(img.orm).stats(); LOG(`  metal channel: max ${st.channels[2].max}, mean ${st.channels[2].mean.toFixed(1)} (of 255)`);
  if (VEH || ORM) {   // a vehicle keeps its metal (the wheel rims, the trim): green roughness and blue metal, as the game's material reads them
    const { data, info } = await sharp(img.orm).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let tm = null; if (tintMask) tm = tintMask.W === info.width && tintMask.H === info.height ? tintMask.data : await sharp(Buffer.from(tintMask.data), { raw: { width: tintMask.W, height: tintMask.H, channels: 1 } }).resize(info.width, info.height).raw().toBuffer();
    for (let q = 0, i = 0; q < data.length; q += 3, i++) data[q] = tm ? tm[i] : 255;
    await jpg(await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer(), ROUGH, '_orm.jpg', 86); }
  // a scooter: roughness is the green channel of the packed map; the game reads green too, so a grey image does. The metal channel
  // is left out (the game draws the prop with no metal): the log says how much it held
  else await jpg(img.orm, ROUGH, '_rough.jpg', 80, 1); }
