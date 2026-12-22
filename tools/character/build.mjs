// Turns a character that an outside tool modelled and rigged into the game's own figure format.
//
//   node build.mjs <rigged model .glb> <the game's rig: assets/bin/rig.glb.txt> <out dir> [name] [triangles]
//
// What the game needs is a mesh skinned to *its* skeleton: the 25 bones its poses and clips use, with every bone's rest frame
// lined up with the world (that is how the clips were recorded). The model that comes in has the same bone names but its own
// bone frames, its own proportions and its own stance (legs apart, palms forward). So:
//   1. the model is turned to face +z, stood on the ground and scaled so that its straightened legs put the hips where the
//      clips expect them
//   2. a new skeleton is laid out with the model's bone lengths along the game rig's rest directions
//   3. each bone is bound in the orientation that lines it up with the model's own limb ("C" below). In the rest pose the mesh
//      is therefore un-posed into the rig's stance, and a clip or an IK pose made for the rig moves it as intended
//   4. the fingers are curled into a loose fist and their weights fold into the hand, the toe tips into the toes; the mesh is
//      simplified; the textures are resized and written as plain images
//
// Writes <name>.glb, <name>.glb.txt (the same file as base64 text: what the game loads), <name>_diff.jpg, _nor.jpg, _rough.jpg.
// Settings come from the environment:
//   OPT="curl=1.35,base=1536,normal=1024,rough=512,q=82"   finger curl (0 = as modelled), texture sizes in pixels, jpeg quality;
//                                                          also raw (no quantization), uvw / err / flags for the simplifier
//   ERASE="dark:x0:x1:y0:y1:z0:z1;flat@disc:cx:cy:r:z0:z1;odd:..."   paint marks out of the textures (see "marks" below)
//   MAP="x0:x1:y0:y1:z0:z1:step"   print where the light texels sit in a box, to find such a mark (MAPAX=z: seen from the side)
//   WHERE="u0:u1:v0:v1"            print where on the figure a rectangle of the texture lands (a mark seen in the texture)
//   PATCHUV="u0:u1:v0:v1;..."      fill rectangles of the texture with the colour round them (a small mark on a plain ground)
//   GRIP="back,off,tip"            where a handlebar sits in the closed hand (see "measurements" below)
//   WEB=keep                       keep the triangles that join the two shins or feet (a figure that only ever stands: cutting
//                                  them leaves holes where the knees touched)
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [SRC, RIG, OUT, NAME = 'hero', TRIS = '20000'] = process.argv.slice(2);
if (!SRC || !RIG || !OUT) { console.log('usage: node build.mjs <model.glb> <rig.glb> <out dir> [name] [triangles]'); process.exit(1); }
const OPT = Object.fromEntries((process.env.OPT || '').split(',').filter(Boolean).map(s => { const [k, v = '1'] = s.split('='); return [k, isNaN(+v) ? v : +v]; }));
const CURL = OPT.curl ?? 1.35, BASE = OPT.base ?? 1536, NORM = OPT.normal ?? 1024, ROUGH = OPT.rough ?? 512, LOG = (...a) => console.log(...a);

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const KEEP = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandMiddle1', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightHandMiddle1',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const short = n => n.replace(/^mixamorig:?/, ''), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const f3 = v => v.toArray().map(x => x.toFixed(3)).join(' '), deg = r => (r * 180 / Math.PI).toFixed(1) + '°';

/* ---------- the game's rig: where each bone sits at rest (metres) and what it hangs from ---------- */
// a .glb, or one kept as base64 text the way the game ships its binaries
const readGlb = f => f.endsWith('.txt') ? io.readBinary(new Uint8Array(Buffer.from(fs.readFileSync(f, 'utf8'), 'base64'))) : io.read(f);
const rigDoc = await readGlb(RIG), rigJ = {}, rigPar = {};
for (const j of rigDoc.getRoot().listSkins()[0].listJoints()) { const n = short(j.getName()); rigJ[n] = V3().setFromMatrixPosition(M4().fromArray(j.getWorldMatrix())); const p = j.getParentNode(); rigPar[n] = p ? short(p.getName()) : null; }
const armature = rigDoc.getRoot().listNodes().find(n => n.getName() === 'Armature'), UNIT = armature.getScale()[0];   // .01: the rig's bones are in centimetres
for (const n of KEEP) if (!rigJ[n]) throw new Error('rig has no bone ' + n);

/* ---------- the model, as it stands in its file ---------- */
const doc = await readGlb(SRC), root = doc.getRoot(), skin = root.listSkins()[0], joints = skin.listJoints(), names = joints.map(j => short(j.getName()));
const ibm = skin.getInverseBindMatrices(), JW = joints.map(j => M4().fromArray(j.getWorldMatrix())), JM = joints.map((j, i) => JW[i].clone().multiply(M4().fromArray(ibm.getElement(i, []))));
const prim = root.listNodes().find(n => n.getMesh()).getMesh().listPrimitives()[0], mat = prim.getMaterial();
const aP = prim.getAttribute('POSITION'), aN = prim.getAttribute('NORMAL'), aU = prim.getAttribute('TEXCOORD_0'), aJ = prim.getAttribute('JOINTS_0'), aW = prim.getAttribute('WEIGHTS_0');
const NV = aP.getCount(), idx0 = Uint32Array.from(prim.getIndices().getArray());
const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), sj = new Uint16Array(NV * 4), sw = new Float32Array(NV * 4);
{ const a = [], j4 = [], w4 = [], p = V3(), n = V3(), ap = V3(), an = V3(), nm = JM.map(m => new THREE.Matrix3().getNormalMatrix(m));
  for (let i = 0; i < NV; i++) {
    aP.getElement(i, a); p.fromArray(a); aN.getElement(i, a); n.fromArray(a); aJ.getElement(i, j4); aW.getElement(i, w4); aU.getElement(i, a); uv[i * 2] = a[0]; uv[i * 2 + 1] = a[1];
    let s = 0; for (let q = 0; q < 4; q++) s += w4[q]; ap.set(0, 0, 0); an.set(0, 0, 0);
    for (let q = 0; q < 4; q++) { const w = w4[q] / s; sj[i * 4 + q] = j4[q]; sw[i * 4 + q] = w; if (w > 0) { ap.addScaledVector(V3().copy(p).applyMatrix4(JM[j4[q]]), w); an.addScaledVector(V3().copy(n).applyMatrix3(nm[j4[q]]), w); } }
    an.normalize(); pos.set([ap.x, ap.y, ap.z], i * 3); nor.set([an.x, an.y, an.z], i * 3);
  } }
const srcJ = Object.fromEntries(names.map((n, i) => [n, V3().setFromMatrixPosition(JW[i])])), srcPar = Object.fromEntries(joints.map(j => [short(j.getName()), j.getParentNode() ? short(j.getParentNode().getName()) : null]));
LOG('model:', NV, 'vertices', idx0.length / 3, 'triangles', names.length, 'joints');

/* ---------- 1. face +z, stand on the ground ---------- */
// which way does it face? the toes are in front of the ankles
const toe = V3().addVectors(srcJ.LeftToeBase, srcJ.RightToeBase).sub(srcJ.LeftFoot).sub(srcJ.RightFoot); toe.y = 0; toe.normalize();
const TURN = Q4().setFromUnitVectors(toe, V3(0, 0, 1)), turnM = M4().makeRotationFromQuaternion(TURN);
let minY = Infinity; for (let i = 0; i < NV; i++) minY = Math.min(minY, pos[i * 3 + 1]);
const hipsT = srcJ.Hips.clone().applyQuaternion(TURN), toGame0 = v => v.applyQuaternion(TURN).sub(V3(hipsT.x, minY, hipsT.z));   // unit scale, hips over the origin
const J0 = {}; for (const n of names) J0[n] = toGame0(srcJ[n].clone());
LOG('faces', f3(toe), '-> turned', deg(2 * Math.acos(Math.min(1, Math.abs(TURN.w)))), ' left arm at x', J0.LeftArm.x.toFixed(3), '(must be +)');
if (J0.LeftArm.x <= 0) throw new Error('left and right are swapped');

/* ---------- 2. how each bone of the model is turned from the rig's rest pose ---------- */
const dM = (a, b) => rigJ[b].clone().sub(rigJ[a]).normalize(), dT = (a, b) => J0[b].clone().sub(J0[a]).normalize();
const minRot = (a, b) => Q4().setFromUnitVectors(a, b);
// a frame from the way a limb runs and a second direction across it; the rotation that carries one such frame onto another
const frame = (along, across) => { const Y = along.clone().normalize(), Z = across.clone().addScaledVector(Y, -across.dot(Y)).normalize(), X = V3().crossVectors(Y, Z); return M4().makeBasis(X, Y, Z); };
const frameRot = (aM, cM, aT, cT) => Q4().setFromRotationMatrix(frame(aT, cT).multiply(frame(aM, cM).invert()));
const twistAbout = (q, axis) => { const d = axis.x * q.x + axis.y * q.y + axis.z * q.z; return 2 * Math.atan2(d, q.w); };   // the part of q that turns about the axis
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
const C = Object.fromEntries(KEEP.map(n => [n, Q4()])), note = [];
// the long axis of a shoe, seen from above: principal direction of the vertices the foot and the toe carry
function footYaw(side) {
  const ids = new Set(['Foot', 'ToeBase', 'Toe_End'].map(n => names.indexOf(side + n))), pts = []; let cx = 0, cz = 0;
  for (let i = 0; i < NV; i++) { let w = 0; for (let q = 0; q < 4; q++) if (ids.has(sj[i * 4 + q])) w += sw[i * 4 + q]; if (w > .6) { const p = toGame0(V3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); pts.push(p); cx += p.x; cz += p.z; } }
  cx /= pts.length; cz /= pts.length; let xx = 0, xz = 0, zz = 0; for (const p of pts) { xx += (p.x - cx) ** 2; xz += (p.x - cx) * (p.z - cz); zz += (p.z - cz) ** 2; }
  let a = .5 * Math.atan2(2 * xz, zz - xx);   // angle of the principal axis from +z towards +x
  const j = Math.atan2(J0[side + 'ToeBase'].x - J0[side + 'Foot'].x, J0[side + 'ToeBase'].z - J0[side + 'Foot'].z);
  if (Math.abs(wrapPi(a - j)) > Math.PI / 2) a = wrapPi(a + Math.PI);
  note.push(`${side} foot points ${deg(a)} out of line (by its joints ${deg(j)}), ${pts.length} vertices`); return a;
}
for (const side of ['Left', 'Right']) {
  const yaw = footYaw(side), qy = Q4().setFromAxisAngle(V3(0, 1, 0), yaw), fwd = V3(0, 0, 1).applyQuaternion(qy), Z = V3(0, 0, 1);
  // the whole leg is turned out with its foot: thigh and shin take the same heading, so only the hip joint has to give
  C[side + 'UpLeg'] = frameRot(dM(side + 'UpLeg', side + 'Leg'), Z, dT(side + 'UpLeg', side + 'Leg'), fwd);
  C[side + 'Leg'] = frameRot(dM(side + 'Leg', side + 'Foot'), Z, dT(side + 'Leg', side + 'Foot'), fwd);
  C[side + 'Foot'] = qy.clone(); C[side + 'ToeBase'] = qy.clone();   // the sole stays flat
  C[side + 'Arm'] = minRot(dM(side + 'Arm', side + 'ForeArm'), dT(side + 'Arm', side + 'ForeArm'));
  // the hand: along it from the wrist to the middle of the knuckles, across it from the little finger to the index
  const kn = J => V3().add(J[side + 'HandIndex1']).add(J[side + 'HandMiddle1']).add(J[side + 'HandRing1']).add(J[side + 'HandPinky1']).multiplyScalar(.25).sub(J[side + 'Hand']);
  const ac = J => J[side + 'HandIndex1'].clone().sub(J[side + 'HandPinky1']);
  C[side + 'Hand'] = frameRot(kn(rigJ), ac(rigJ), kn(J0), ac(J0)); C[side + 'HandMiddle1'] = C[side + 'Hand'].clone();
  // the forearm swings with its bone and takes half of the hand's turn about it, so that neither the elbow nor the wrist wrings
  const sw_ = minRot(dM(side + 'ForeArm', side + 'Hand'), dT(side + 'ForeArm', side + 'Hand')), ax = dT(side + 'ForeArm', side + 'Hand');
  const tw = wrapPi(twistAbout(C[side + 'Hand'].clone().multiply(sw_.clone().invert()), ax));
  C[side + 'ForeArm'] = Q4().setFromAxisAngle(ax, tw / 2).multiply(sw_);
  note.push(`${side} hand is turned ${deg(tw)} about the forearm from the rig's palm-down rest; thigh ${deg(2 * Math.acos(Math.min(1, Math.abs(C[side + 'UpLeg'].w))))}, shin ${deg(2 * Math.acos(Math.min(1, Math.abs(C[side + 'Leg'].w))))}, upper arm ${deg(2 * Math.acos(Math.min(1, Math.abs(C[side + 'Arm'].w))))}`);
}
note.forEach(s => LOG(' ', s));

/* ---------- 3. scale: straightened legs must reach the ground when the hips are where the clips put them ---------- */
const par = n => { let p = rigPar[n]; while (p && !KEEP.includes(p)) p = rigPar[p]; return KEEP.includes(p) ? p : null; };
const off0 = {}; for (const n of KEEP) { const p = par(n); if (p) off0[n] = J0[n].clone().sub(J0[p]).applyQuaternion(C[p].clone().invert()); }
const stand0 = ['Left', 'Right'].map(s => J0[s + 'Foot'].y - (off0[s + 'UpLeg'].y + off0[s + 'Leg'].y + off0[s + 'Foot'].y)).reduce((a, b) => a + b) / 2;
const F = rigJ.Hips.y / stand0;
LOG(`scale ${F.toFixed(4)}: hips ${(J0.Hips.y * F).toFixed(3)} m as modelled, ${(stand0 * F).toFixed(3)} m with the legs straight (rig ${rigJ.Hips.y.toFixed(3)})`);
const ZOFF = rigJ.Hips.z, toGame = v => toGame0(v).multiplyScalar(F).add(V3(0, 0, ZOFF));
const JG = {}; for (const n of names) JG[n] = J0[n].clone().multiplyScalar(F).add(V3(0, 0, ZOFF));
for (let i = 0; i < NV; i++) { const p = toGame(V3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); pos.set([p.x, p.y, p.z], i * 3); const n = V3(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).applyQuaternion(TURN); nor.set([n.x, n.y, n.z], i * 3); }

/* ---------- curl the fingers into a loose fist before they become one piece with the hand ---------- */
// each finger joint turns about the axis across the palm; the tip moves towards the palm
if (CURL) for (const side of ['Left', 'Right']) {
  const kn = ['Index', 'Middle', 'Ring', 'Pinky'].map(f => JG[side + 'Hand' + f + '1']), wrist = JG[side + 'Hand'];
  const along = V3().add(kn[0]).add(kn[1]).add(kn[2]).add(kn[3]).multiplyScalar(.25).sub(wrist).normalize(), across = kn[0].clone().sub(kn[3]).normalize();
  let palm = V3().crossVectors(along, across).normalize();   // one of the two faces of the hand
  const thumb = JG[side + 'HandThumb3'].clone().sub(wrist); if (palm.dot(thumb) < 0) palm.negate();   // the thumb sits on the palm side
  const M = names.map(() => M4()), bend = { Index: [.5, .75, .5], Middle: [.6, .85, .55], Ring: [.7, .9, .6], Pinky: [.75, .9, .6], Thumb: [.15, .3, .3] };
  for (const f in bend) { let acc = M4();
    for (let k = 1; k <= 3; k++) { const n = side + 'Hand' + f + k, p = JG[n], next = JG[side + 'Hand' + f + (k + 1)] || p.clone().add(along);
      const dir = next.clone().sub(p).normalize(), axis = f === 'Thumb' ? V3().crossVectors(dir, across).normalize() : V3().crossVectors(dir, palm).normalize();
      // turn so that the finger's direction moves towards the palm (the thumb: towards the fingers)
      const to = f === 'Thumb' ? across.clone().negate() : palm, sgn = Math.sign(V3().crossVectors(axis, dir).dot(to)) || 1;
      const R = M4().makeRotationAxis(axis, sgn * bend[f][k - 1] * CURL), T = M4().makeTranslation(p.x, p.y, p.z).multiply(R).multiply(M4().makeTranslation(-p.x, -p.y, -p.z));
      acc = acc.clone().multiply(T); M[names.indexOf(n)] = acc.clone(); } }
  const p = V3(), n = V3(), ap = V3(), an = V3(), ids = new Set(names.map((n, i) => n.startsWith(side + 'Hand') && n !== side + 'Hand' ? i : -1).filter(i => i >= 0)); let moved = 0;
  for (let i = 0; i < NV; i++) { let any = 0; for (let q = 0; q < 4; q++) if (sw[i * 4 + q] > 0 && ids.has(sj[i * 4 + q])) any = 1; if (!any) continue;
    p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); n.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); ap.set(0, 0, 0); an.set(0, 0, 0);
    for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q]; if (w > 0) { ap.addScaledVector(V3().copy(p).applyMatrix4(M[sj[i * 4 + q]]), w); an.addScaledVector(V3().copy(n).transformDirection(M[sj[i * 4 + q]]), w); } }
    an.normalize(); pos.set([ap.x, ap.y, ap.z], i * 3); nor.set([an.x, an.y, an.z], i * 3); moved++; }
  LOG(`  ${side} hand: fingers curled (${moved} vertices), palm faces ${f3(palm)}`);
}

/* ---------- 4. the skeleton the game will use, and how the mesh is bound to it ---------- */
const rest = {}, bindW = {}, restW = {};
for (const n of KEEP) { const p = par(n);
  rest[n] = p ? JG[n].clone().sub(JG[p]).applyQuaternion(C[p].clone().invert()) : V3(0, rigJ.Hips.y, JG.Hips.z);   // metres, in the parent's (world-aligned) rest frame
  restW[n] = p ? restW[p].clone().add(rest[n]) : rest[n].clone();
  bindW[n] = M4().compose(JG[n], C[n], V3(UNIT, UNIT, UNIT)); }
const IBM = KEEP.map(n => bindW[n].clone().invert()), RESTM = KEEP.map(n => M4().compose(restW[n], Q4(), V3(UNIT, UNIT, UNIT)));
// weights: every joint the game does not keep hands its share to the nearest kept ancestor
// (a stray joint outside the skeleton, such as a rig's extra root bone, hands its share to the hips)
const mapTo = names.map((n, j) => { let k = n; while (k && !KEEP.includes(k)) k = srcPar[k]; if (k) return KEEP.indexOf(k);
  let c = 0; for (let i = 0; i < NV * 4; i++) if (sj[i] === j && sw[i] > 0) c++; LOG(`  ${n} is outside the skeleton: its weights (${c}) go to the hips`); return KEEP.indexOf('Hips'); });
for (const f of ['Left', 'Right']) { names.forEach((n, i) => { if (n.startsWith(f + 'Hand') && n !== f + 'Hand') mapTo[i] = KEEP.indexOf(f + 'Hand'); }); }   // the middle finger too: the hand is one piece
const gj = new Uint8Array(NV * 4), gw = new Float32Array(NV * 4);
for (let i = 0; i < NV; i++) { const m = new Map(); for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q]; if (w > 0) { const k = mapTo[sj[i * 4 + q]]; m.set(k, (m.get(k) || 0) + w); } }
  const e = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0); e.forEach(([k, w], q) => { gj[i * 4 + q] = k; gw[i * 4 + q] = w / s; }); }

// a model standing with its feet together can have its shoes fused into one piece: the triangles that join the two shins or
// feet stretch into a web between them as soon as the legs move apart, so they are cut (the thighs keep theirs: the crotch)
const lowSide = k => /^Left(Leg|Foot|ToeBase)$/.test(KEEP[k]) ? 1 : /^Right(Leg|Foot|ToeBase)$/.test(KEEP[k]) ? 2 : 0;
const idx1 = (() => { const o = []; let cut = 0;
  for (let t = 0; t < idx0.length; t += 3) { const sd = [0, 1, 2].map(c => lowSide(gj[idx0[t + c] * 4])); if (process.env.WEB !== 'keep' && sd.includes(1) && sd.includes(2)) { cut++; continue; } o.push(idx0[t], idx0[t + 1], idx0[t + 2]); }
  if (cut) LOG(`  ${cut} triangles joined the two shins or feet: cut`); return Uint32Array.from(o); })();

/* ---------- dressing (optional): DRESS=./dress.mjs reworks the figure's shape, puts things on it and paints its textures anew ---------- */
const DRESS = process.env.DRESS ? await import(path.resolve(process.env.DRESS)) : null, FIG = { pos, nor, uv, gj, gw, NV, idx: idx1, KEEP, JG };
if (DRESS) { DRESS.shape(FIG);
  // the normals where the shape changed: averaged over the triangles that meet at a place
  const id = new Map(), wid = new Int32Array(NV); for (let i = 0; i < NV; i++) { const k = [0, 1, 2].map(c => Math.round(pos[i * 3 + c] * 3e4)).join(); if (!id.has(k)) id.set(k, id.size); wid[i] = id.get(k); }
  const sum = new Float64Array(id.size * 3), a = V3(), b = V3(), c = V3(); for (let t = 0; t < idx1.length; t += 3) { a.fromArray(pos, idx1[t] * 3); b.fromArray(pos, idx1[t + 1] * 3).sub(a); c.fromArray(pos, idx1[t + 2] * 3).sub(a); b.cross(c); for (let q = 0; q < 3; q++) { const w = wid[idx1[t + q]] * 3; sum[w] += b.x; sum[w + 1] += b.y; sum[w + 2] += b.z; } }
  for (let i = 0; i < NV; i++) { if (!FIG.moved[i]) continue; a.fromArray(sum, wid[i] * 3).normalize(); if (a.lengthSq() > .5) nor.set([a.x, a.y, a.z], i * 3); } }

/* ---------- 5. fewer triangles ---------- */
const target = Math.max(3000, +TRIS) * 3, at = new Float32Array(NV * 5); for (let i = 0; i < NV; i++) { at[i * 5] = nor[i * 3]; at[i * 5 + 1] = nor[i * 3 + 1]; at[i * 5 + 2] = nor[i * 3 + 2]; at[i * 5 + 3] = uv[i * 2]; at[i * 5 + 4] = uv[i * 2 + 1]; }
const [si, serr] = MeshoptSimplifier.simplifyWithAttributes(idx1, pos, 3, at, 5, [.5, .5, .5, OPT.uvw ?? 1, OPT.uvw ?? 1], null, target, OPT.err ?? .02, OPT.flags ? String(OPT.flags).split('+') : []);
const used = new Int32Array(NV).fill(-1); let nv = 0; const order = [];
for (const i of si) if (used[i] < 0) { used[i] = nv++; order.push(i); }
const take = (src, n, T) => { const o = new T(nv * n); for (let k = 0; k < nv; k++) for (let c = 0; c < n; c++) o[k * n + c] = src[order[k] * n + c]; return o; };
let oPos = take(pos, 3, Float32Array), oNor = take(nor, 3, Float32Array), oUV = take(uv, 2, Float32Array), oJ = take(gj, 4, Uint8Array), oW = take(gw, 4, Float32Array), oI = Uint32Array.from(si, i => used[i]);
const LOW = { P: oPos, N: oNor, U: oUV, I: oI };
LOG(`simplified: ${si.length / 3} triangles, ${nv} vertices (error ${(serr * 100).toFixed(3)} % of size)`);

if (DRESS) { const g = DRESS.gear(FIG), join = (A, B, T) => { const o = new T(A.length + B.length); o.set(A); o.set(B, A.length); return o; };
  oPos = join(oPos, g.P, Float32Array); oNor = join(oNor, g.N, Float32Array); oUV = join(oUV.map(v => v * DRESS.BODY), g.U, Float32Array); oJ = join(oJ, g.J, Uint8Array); oW = join(oW, g.S, Float32Array); oI = join(oI, g.I.map(i => i + nv), Uint32Array); nv += g.n; }

/* ---------- measurements: what the game asks about the figure, taken as it stands in its rest pose ---------- */
const SK = KEEP.map((n, i) => RESTM[i].clone().multiply(IBM[i])), box = new THREE.Box3(), bbox = new THREE.Box3();
{ const p = V3(), ap = V3(); for (let k = 0; k < nv; k++) { p.set(oPos[k * 3], oPos[k * 3 + 1], oPos[k * 3 + 2]); bbox.expandByPoint(p); ap.set(0, 0, 0); for (let q = 0; q < 4; q++) { const w = oW[k * 4 + q]; if (w > 0) ap.addScaledVector(V3().copy(p).applyMatrix4(SK[oJ[k * 4 + q]]), w); } box.expandByPoint(ap); } }
const meta = { height: +box.max.y.toFixed(4), hip: +restW.Hips.y.toFixed(4), ankle: +((restW.LeftFoot.y + restW.RightFoot.y) / 2).toFixed(4), ground: +box.min.y.toFixed(4),
  leg: +(['Left', 'Right'].map(s => rest[s + 'Leg'].length() + rest[s + 'Foot'].length()).reduce((a, b) => a + b) / 2).toFixed(4), arm: +(['Left', 'Right'].map(s => rest[s + 'ForeArm'].length() + rest[s + 'Hand'].length()).reduce((a, b) => a + b) / 2).toFixed(4),
  triangles: oI.length / 3, vertices: nv };
// where a bar sits in the closed hand, from the middle knuckle: how far back towards the wrist, how far off the palm side, and how much
// the hand tips down when it rests on a level bar (radians). Found by eye for a curl of 1.35 on a figure this size;
// GRIP="back,off,tip" overrides. (The knuckle, not the wrist: an automatic rig puts the two wrists in different places.)
meta.grip = process.env.GRIP ? process.env.GRIP.split(',').map(Number) : [+(meta.height * .0168).toFixed(4), +(meta.height * .0238).toFixed(4), -.15];
LOG('rest pose box', f3(box.min), '..', f3(box.max), ' as bound', f3(bbox.min), '..', f3(bbox.max)); LOG('meta', JSON.stringify(meta));

/* ---------- 6. write: skeleton + skinned mesh as a .glb, textures as plain image files ---------- */
fs.mkdirSync(OUT, { recursive: true });
const out = new Document(), buf = out.createBuffer(), sc = out.createScene('Scene');
const arm = out.createNode('Armature').setScale([UNIT, UNIT, UNIT]).setExtras({ figure: meta }); sc.addChild(arm);
const bone = {}; for (const n of KEEP) { bone[n] = out.createNode('mixamorig:' + n).setTranslation(rest[n].clone().multiplyScalar(1 / UNIT).toArray()); (par(n) ? bone[par(n)] : arm).addChild(bone[n]); }
const acc = (arr, type, n) => out.createAccessor().setArray(arr).setType(type).setBuffer(buf);
const ibmArr = new Float32Array(KEEP.length * 16); IBM.forEach((m, i) => ibmArr.set(m.elements, i * 16));
const oskin = out.createSkin('figure').setInverseBindMatrices(acc(ibmArr, 'MAT4')); for (const n of KEEP) oskin.addJoint(bone[n]); oskin.setSkeleton(bone.Hips);
const omat = out.createMaterial(NAME).setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(false);
const oprim = out.createPrimitive().setMaterial(omat).setIndices(acc(oI, 'SCALAR')).setAttribute('POSITION', acc(oPos, 'VEC3')).setAttribute('NORMAL', acc(oNor, 'VEC3')).setAttribute('TEXCOORD_0', acc(oUV, 'VEC2')).setAttribute('JOINTS_0', acc(oJ, 'VEC4')).setAttribute('WEIGHTS_0', acc(oW, 'VEC4'));
sc.addChild(out.createNode(NAME).setMesh(out.createMesh(NAME).addPrimitive(oprim)).setSkin(oskin));
if (OPT.raw) await out.transform(reorder({ encoder: MeshoptEncoder }));
else await out.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeWeight: 8 }));
const glb = await io.writeBinary(out); fs.writeFileSync(path.join(OUT, NAME + '.glb'), glb); fs.writeFileSync(path.join(OUT, NAME + '.glb.txt'), Buffer.from(glb).toString('base64'));
LOG(`${NAME}.glb ${(glb.length / 1024).toFixed(0)} kB (${(glb.length * 4 / 3 / 1024).toFixed(0)} kB as text)`);
const tex = { base: mat.getBaseColorTexture(), normal: mat.getNormalTexture(), orm: mat.getMetallicRoughnessTexture() };
/* marks: things to paint out of the textures (a generated model can come with a tag that looks like lettering). ERASE lists boxes in the
   figure's own space as bound, metres: "dark:x0:x1:y0:y1:z0:z1;flat:..." — dark: light strokes on a dark ground take the ground's
   colour; odd: whatever stands out from the patch's middle colour takes that colour; flat: the whole patch does. Every triangle whose middle lies in a box is painted, in texture space */
const ERASE = (process.env.ERASE || '').split(';').filter(Boolean).map(s => { const [mode, ...v] = s.split(':'); return { mode: mode.split('@')[0], disc: mode.endsWith('@disc'), b: v.map(Number) }; });   // "flat@disc:cx:cy:r:z0:z1" for a round patch
// MAP="x0:x1:y0:y1:z0:z1:step": print where the light texels sit on the faces in that box, seen from behind (to find a mark)
if (process.env.MAP) { const [x0, x1, y0, y1, z0, z1, st = .01] = process.env.MAP.split(':').map(Number), { data, info } = await sharp(tex.base.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const SIDE = process.env.MAPAX === 'z', CH = process.env.MAPCH ? +process.env.MAPCH : -1, nx = Math.round(((SIDE ? z1 - z0 : x1 - x0)) / st), ny = Math.round((y1 - y0) / st), g = Array.from({ length: ny }, () => new Float32Array(nx)), c = Array.from({ length: ny }, () => new Uint16Array(nx));
  for (let t = 0; t < idx0.length; t += 3) { const i = idx0[t], j = idx0[t + 1], k = idx0[t + 2], cx = (pos[i * 3] + pos[j * 3] + pos[k * 3]) / 3, cy = (pos[i * 3 + 1] + pos[j * 3 + 1] + pos[k * 3 + 1]) / 3, cz = (pos[i * 3 + 2] + pos[j * 3 + 2] + pos[k * 3 + 2]) / 3;
    if (cx < x0 || cx >= x1 || cy < y0 || cy >= y1 || cz < z0 || cz > z1) continue; const u = (uv[i * 2] + uv[j * 2] + uv[k * 2]) / 3, v = (uv[i * 2 + 1] + uv[j * 2 + 1] + uv[k * 2 + 1]) / 3, q = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * 3;
    const gx = SIDE ? Math.floor((cz - z0) / st) : Math.floor((cx - x0) / st), gy = Math.floor((cy - y0) / st); g[gy][gx] += (CH < 0 ? .299 * data[q] + .587 * data[q + 1] + .114 * data[q + 2] : data[q + CH]); c[gy][gx]++; }
  LOG(`light texels, x ${x0}..${x1} left to right, y ${y1} at the top .. ${y0}, step ${st}`);
  for (let y = ny - 1; y >= 0; y--) LOG((y0 + (y + .5) * st).toFixed(3), [...g[y]].map((v, x) => !c[y][x] ? ' ' : ' .:-=+*#%@'[Math.min(9, Math.floor(v / c[y][x] / 25.6))]).join('')); }
// WHERE="u0:u1:v0:v1": where on the figure (metres, as bound) a rectangle of the texture lands (u, v from the image's top left, 0..1):
// to find a mark first seen in the texture, for ERASE
if (process.env.WHERE) { const [u0, u1, v0, v1] = process.env.WHERE.split(':').map(Number), cells = new Map();
  for (let t = 0; t < idx0.length; t += 3) { const i = idx0[t], j = idx0[t + 1], k = idx0[t + 2], u = (uv[i * 2] + uv[j * 2] + uv[k * 2]) / 3, v = (uv[i * 2 + 1] + uv[j * 2 + 1] + uv[k * 2 + 1]) / 3;
    if (u < u0 || u > u1 || v < v0 || v > v1) continue; const key = [0, 1, 2].map(a => (Math.round((pos[i * 3 + a] + pos[j * 3 + a] + pos[k * 3 + a]) / 3 / .02) * .02).toFixed(2)).join(','); cells.set(key, (cells.get(key) || 0) + 1); }
  LOG(`texture ${u0}..${u1} x ${v0}..${v1} lands in these 2 cm cells (triangles):`); for (const [k, m] of [...cells].sort((a, b) => b[1] - a[1]).slice(0, 12)) LOG('  ', k, m); }
// PATCHUV="u0:u1:v0:v1;...": rectangles of the texture itself (u, v from the image's top left, 0..1) filled with the colour round
// their edge, for a small mark that sits on a plain ground (a tag drawn on a sleeve); the normal map goes flat there
const PATCHUV = (process.env.PATCHUV || '').split(';').filter(Boolean).map(s => s.split(':').map(Number));
async function painted(texture, kind) {
  if (!ERASE.length && !PATCHUV.length) return sharp(texture.getImage());
  const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, ch = info.channels;
  for (const e of ERASE) { const [x0, x1, y0, y1, z0, z1] = e.b, mask = new Uint8Array(W * H); let nt = 0;
    for (let t = 0; t < idx0.length; t += 3) { const i = idx0[t], j = idx0[t + 1], k = idx0[t + 2];
      const cx = (pos[i * 3] + pos[j * 3] + pos[k * 3]) / 3, cy = (pos[i * 3 + 1] + pos[j * 3 + 1] + pos[k * 3 + 1]) / 3, cz = (pos[i * 3 + 2] + pos[j * 3 + 2] + pos[k * 3 + 2]) / 3;
      if (e.disc ? Math.hypot(cx - e.b[0], cy - e.b[1]) > e.b[2] || cz < e.b[3] || cz > e.b[4] : cx < x0 || cx > x1 || cy < y0 || cy > y1 || cz < z0 || cz > z1) continue; nt++;
      const ax = uv[i * 2] * W, ay = uv[i * 2 + 1] * H, bx = uv[j * 2] * W, by = uv[j * 2 + 1] * H, qx = uv[k * 2] * W, qy = uv[k * 2 + 1] * H, pad = 1.5;
      const mx0 = Math.max(0, Math.floor(Math.min(ax, bx, qx) - pad)), mx1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, qx) + pad)), my0 = Math.max(0, Math.floor(Math.min(ay, by, qy) - pad)), my1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, qy) + pad));
      const edge = (px, py, ux, uy, vx, vy) => { const dx = vx - ux, dy = vy - uy, l = Math.hypot(dx, dy) || 1; return ((px - ux) * dy - (py - uy) * dx) / l; }, sgn = Math.sign(edge(qx, qy, ax, ay, bx, by)) || 1;
      for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) { const px = x + .5, py = y + .5;
        if (sgn * edge(px, py, ax, ay, bx, by) > -pad && sgn * edge(px, py, bx, by, qx, qy) > -pad && sgn * edge(px, py, qx, qy, ax, ay) > -pad) mask[y * W + x] = 1; } }
    const px = []; for (let q = 0; q < W * H; q++) if (mask[q]) px.push(q);
    if (!px.length) { LOG(`  erase ${e.mode}: nothing in the box`); continue; }
    if (kind === 'normal') { for (const q of px) { data[q * ch] = 128; data[q * ch + 1] = 128; data[q * ch + 2] = 255; } continue; }
    const lum = q => .299 * data[q * ch] + .587 * data[q * ch + 1] + .114 * data[q * ch + 2], med = a => a.sort((p, q) => p - q)[a.length >> 1];
    const ls = px.map(lum).sort((p, q) => p - q), part = e.mode === 'dark' ? px.filter(q => lum(q) <= ls[Math.floor(ls.length * .5)]) : px;
    const bg = [0, 1, 2].map(c => med(part.map(q => data[q * ch + c]))), bl = .299 * bg[0] + .587 * bg[1] + .114 * bg[2], thr = bl + Math.max(14, bl * .45);
    const far = q => Math.hypot(data[q * ch] - bg[0], data[q * ch + 1] - bg[1], data[q * ch + 2] - bg[2]) > 26;   // odd: whatever stands out from the patch's middle colour
    let hit = new Uint8Array(W * H), n = 0; for (const q of px) if (e.mode === 'flat' || e.mode === 'dark' && lum(q) > thr || e.mode === 'odd' && far(q)) hit[q] = 1;
    if (e.mode !== 'flat') for (let r = 0; r < 3; r++) { const h2 = hit.slice(); for (const q of px) if (!hit[q] && (hit[q - 1] || hit[q + 1] || hit[q - W] || hit[q + W])) h2[q] = 1; hit = h2; }   // the soft rim of each stroke too
    for (const q of px) if (hit[q]) { n++; if (kind === 'rough') continue; for (let c = 0; c < 3; c++) data[q * ch + c] = bg[c]; }
    if (kind === 'base') LOG(`  erase ${e.mode}: ${nt} triangles, ${px.length} texels, ${n} repainted with rgb(${bg.join(',')})`); }
  for (const [u0, u1, v0, v1] of PATCHUV) { const x0 = Math.floor(u0 * W), x1 = Math.ceil(u1 * W), y0 = Math.floor(v0 * H), y1 = Math.ceil(v1 * H), ring = [];
    for (let x = x0 - 1; x <= x1 + 1; x++) for (const y of [y0 - 1, y1 + 1]) ring.push(y * W + x);
    for (let y = y0; y <= y1; y++) for (const x of [x0 - 1, x1 + 1]) ring.push(y * W + x);
    const med = c => ring.map(q => data[q * ch + c]).sort((p, q) => p - q)[ring.length >> 1], col = kind === 'normal' ? [128, 128, 255] : [0, 1, 2].map(med);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let c = 0; c < 3; c++) data[(y * W + x) * ch + c] = col[c];
    if (kind === 'base') LOG(`  patch ${u0}..${u1} x ${v0}..${v1}: ${(x1 - x0 + 1) * (y1 - y0 + 1)} texels, rgb(${col.join(',')})`); }
  return sharp(data, { raw: { width: W, height: H, channels: ch } });
}
if (DRESS) { const t = await DRESS.paint(FIG, LOW, { base: tex.base.getImage() }, 2048);
  for (const [k, px, q, n] of [['base', BASE, OPT.q ?? 82, '_diff'], ['normal', NORM, 86, '_nor'], ['rough', ROUGH, 80, '_rough']]) { const b = await t[k].resize(px, px, { kernel: 'lanczos3' }).jpeg({ quality: q, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + n + '.jpg'), b); LOG(`${NAME}${n}.jpg ${px}px ${(b.length / 1024).toFixed(0)} kB`); }
  process.exit(0); }
if (tex.base) { const b = await (await painted(tex.base, 'base')).resize(BASE, BASE, { kernel: 'lanczos3' }).jpeg({ quality: OPT.q ?? 82, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + '_diff.jpg'), b); LOG(`${NAME}_diff.jpg ${BASE}px ${(b.length / 1024).toFixed(0)} kB`); }
if (tex.normal && NORM) { const b = await (await painted(tex.normal, 'normal')).resize(NORM, NORM, { kernel: 'lanczos3' }).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + '_nor.jpg'), b); LOG(`${NAME}_nor.jpg ${NORM}px ${(b.length / 1024).toFixed(0)} kB`); }
// roughness is the green channel of the model's packed map; the game reads green too, so a grey image does
if (tex.orm && ROUGH) { const b = await (await painted(tex.orm, 'rough')).extractChannel(1).resize(ROUGH, ROUGH, { kernel: 'lanczos3' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer(); fs.writeFileSync(path.join(OUT, NAME + '_rough.jpg'), b); LOG(`${NAME}_rough.jpg ${ROUGH}px ${(b.length / 1024).toFixed(0)} kB`); }
