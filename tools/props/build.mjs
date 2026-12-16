// Turns a prop that an outside tool modelled (one textured mesh) into a game asset.
//
//   node build.mjs <model .glb> <out dir> [name] [triangles]
//
// What it does:
//   1. turns the model about the vertical so its front points to -z (TURN degrees), stands it on the ground and scales it
//      to HEIGHT metres
//   2. finds each wheel (WHEELS gives rough axle positions; the tool fits the tyre's outline to find the true axle and radius)
//      and records it. The wheels stay part of the one mesh: on a model made in one piece the tyre is fused to what touches
//      it (fork, mudguard stays), so a wheel cut out leaves gaps that show as it turns, and a plain round wheel looks the
//      same turning or not
//   3. simplifies the mesh, quantizes it, and writes the textures as plain images
//   4. KIND=scooter: measures where a rider's hands and feet go and where the lights and the display are, by casting rays
//      at the model and reading the colour where they land. The game reads these from the file (extras.prop)
//
// Writes <name>.glb, <name>.glb.txt (the same as base64 text: what the game loads), <name>_diff.jpg, _nor.jpg, _rough.jpg.
// Look at the result before it goes in the game: the textures may carry marks the model drew in (letters, logos), which
// the game must not show; nothing here finds them.
// Settings from the environment:
//   TURN=90 HEIGHT=1.25 KIND=scooter WHEELS="z,y,r;z,y,r" (rough axle positions after turning and scaling, metres)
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
const TURN = +(process.env.TURN || 0) * Math.PI / 180, HEIGHT = +(process.env.HEIGHT || 1), KIND = process.env.KIND || '';
const WHEELS = (process.env.WHEELS || '').split(';').filter(Boolean).map(s => s.split(',').map(Number));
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
const box = new THREE.Box3().setFromArray(pos), sc = HEIGHT / (box.max.y - box.min.y), mid = box.getCenter(new THREE.Vector3());
for (let i = 0; i < NV; i++) { pos[i * 3] = (pos[i * 3] - mid.x) * sc; pos[i * 3 + 1] = (pos[i * 3 + 1] - box.min.y) * sc; pos[i * 3 + 2] = (pos[i * 3 + 2] - mid.z) * sc; }
box.setFromArray(pos);
LOG(`model: ${NV} vertices, ${idx.length / 3} triangles; scaled ${sc.toFixed(4)}: box ${f3(box.min.toArray())} .. ${f3(box.max.toArray())}`);
const X = i => pos[i * 3], Y = i => pos[i * 3 + 1], Z = i => pos[i * 3 + 2];

/* ---------- wheels: the axle and radius, from the tyre's outline in the side view ---------- */
const wheels = WHEELS.map(([z0, y0, r0], k) => {
  // tyre width: what lies under the axle near the ground
  let hw = 0; for (let i = 0; i < NV; i++) if (Y(i) < y0 * .35 && Math.abs(Z(i) - z0) < r0 * .5) hw = Math.max(hw, Math.abs(X(i)));
  // the outline: for each direction round the lower part of the wheel, the farthest point of the tyre (inside a slab as wide as it)
  let zc = z0, yc = y0, R = r0;
  for (let it = 0; it < 3; it++) {
    const far = new Array(48).fill(null);
    for (let i = 0; i < NV; i++) { if (Math.abs(X(i)) > hw * .8) continue; const dz = Z(i) - zc, dy = Y(i) - yc, d = Math.hypot(dz, dy); if (d > R * 1.2) continue;
      const a = Math.atan2(dy, dz); if (a > -.15 || a < -Math.PI + .15) continue;   // below the axle: fenders and forks sit above it
      const b = Math.floor((a + Math.PI) / Math.PI * 48); if (!far[b] || d > far[b][2]) far[b] = [Z(i), Y(i), d]; }
    const pts = far.filter(Boolean);
    // least-squares circle: z^2 + y^2 + D z + E y + F = 0
    let S = new Array(9).fill(0), T = [0, 0, 0];
    for (const [z, y] of pts) { const r = [z, y, 1], q = -(z * z + y * y); for (let a = 0; a < 3; a++) { T[a] += r[a] * q; for (let b = 0; b < 3; b++) S[a * 3 + b] += r[a] * r[b]; } }
    const m = new THREE.Matrix3().set(...S).invert(), sol = new THREE.Vector3(...T).applyMatrix3(m);
    zc = -sol.x / 2; yc = -sol.y / 2; R = Math.sqrt(zc * zc + yc * yc - sol.z);
  }
  LOG(`wheel ${k}: axle z ${zc.toFixed(3)} y ${yc.toFixed(3)}, radius ${R.toFixed(3)} (the ground is ${Math.abs(yc - R).toFixed(3)} from its bottom), tyre half width ${hw.toFixed(3)}`);
  return { z: zc, y: yc, r: R, hw };
});
// the base colour where a ray lands (the scooter's lights are found by colour)
const bct = mat.getBaseColorTexture(), { data: TD, info: TI } = await sharp(bct.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const texel = (u, v) => { const x = Math.min(TI.width - 1, Math.max(0, Math.floor(u * TI.width))), y = Math.min(TI.height - 1, Math.max(0, Math.floor(v * TI.height))), q = (y * TI.width + x) * 3; return [TD[q], TD[q + 1], TD[q + 2]]; };

/* ---------- simplify ---------- */
const at = new Float32Array(NV * 5); for (let i = 0; i < NV; i++) at.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);
const [si] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at, 5, [.5, .5, .5, 1, 1], null, Math.min(+TRIS * 3, idx.length), .02, ['LockBorder']);
const used = new Map(), order = []; for (const i of si) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
const piece = { P: new Float32Array(order.length * 3), N: new Float32Array(order.length * 3), UV: new Float32Array(order.length * 2), I: Uint32Array.from(si, i => used.get(i)) };
order.forEach((i, j) => { piece.P.set(pos.subarray(i * 3, i * 3 + 3), j * 3); piece.N.set(nor.subarray(i * 3, i * 3 + 3), j * 3); piece.UV.set(uv.subarray(i * 2, i * 2 + 2), j * 2); });
LOG(`simplified: ${idx.length / 3} -> ${si.length / 3} triangles, ${order.length} vertices`);

/* ---------- KIND=scooter: where the rider's hands and feet go, where the lights and the display are ---------- */
const meta = { height: HEIGHT, box: [f3(box.min.toArray()), f3(box.max.toArray())].join(' .. '), wheels: wheels.map(w => [r4(w.z), r4(w.y), r4(w.r)]) };
if (KIND === 'scooter') {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const colour = h => texel(h.uv.x, h.uv.y);
  const hit = (o, d) => { rc.set(o, d.normalize()); return rc.intersectObject(mesh, false)[0] || null; };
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

/* ---------- write: one .glb, textures as plain image files ---------- */
fs.mkdirSync(OUT, { recursive: true });
const out = new Document(), buf = out.createBuffer(), scene = out.createScene('Scene'), acc = (a, type) => out.createAccessor().setArray(a).setType(type).setBuffer(buf);
const omat = out.createMaterial(NAME).setRoughnessFactor(1).setMetallicFactor(0);
const oprim = out.createPrimitive().setMaterial(omat).setIndices(acc(piece.I, 'SCALAR')).setAttribute('POSITION', acc(piece.P, 'VEC3')).setAttribute('NORMAL', acc(piece.N, 'VEC3')).setAttribute('TEXCOORD_0', acc(piece.UV, 'VEC2'));
const root = out.createNode(NAME).setExtras({ prop: meta }); scene.addChild(root);
root.addChild(out.createNode('body').setMesh(out.createMesh('body').addPrimitive(oprim)));   // quantizing puts its scale on this node, not the root
await out.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }), prune({ keepAttributes: true }));   // keep the UVs: the material here has no textures (the game brings them)
const glb = await io.writeBinary(out); fs.writeFileSync(path.join(OUT, NAME + '.glb'), glb); fs.writeFileSync(path.join(OUT, NAME + '.glb.txt'), Buffer.from(glb).toString('base64'));
LOG(`${NAME}.glb ${(glb.length / 1024).toFixed(0)} kB (${(glb.length * 4 / 3 / 1024).toFixed(0)} kB as text), ${piece.I.length / 3} triangles`);
const BASE = OPT.base ?? 1024, NORM = OPT.normal ?? 1024, ROUGH = OPT.rough ?? 512;
const jpg = async (img, px, name, q, chan) => { let s = sharp(img); if (chan != null) s = s.extractChannel(chan); const b = await s.resize(px, px, { kernel: 'lanczos3' }).jpeg({ quality: q, mozjpeg: true, ...(chan == null ? { chromaSubsampling: '4:4:4' } : {}) }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + name), b); LOG(`${NAME}${name} ${px}px ${(b.length / 1024).toFixed(0)} kB`); };
if (mat.getBaseColorTexture()) await jpg(mat.getBaseColorTexture().getImage(), BASE, '_diff.jpg', OPT.q ?? 82);
if (mat.getNormalTexture() && NORM) await jpg(mat.getNormalTexture().getImage(), NORM, '_nor.jpg', 84);
// roughness is the green channel of the packed map; the game reads green too, so a grey image does. The metal channel is left
// out (the game draws the prop with no metal): the log says how much it held
if (mat.getMetallicRoughnessTexture() && ROUGH) { const st = await sharp(mat.getMetallicRoughnessTexture().getImage()).stats(); LOG(`  metal channel: max ${st.channels[2].max}, mean ${st.channels[2].mean.toFixed(1)} (of 255)`); await jpg(mat.getMetallicRoughnessTexture().getImage(), ROUGH, '_rough.jpg', 80, 1); }
