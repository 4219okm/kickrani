// Characters and vehicles: rider on the scooter (IK posed), pedestrians, cars, buses,
// delivery bike, water deer, pickups and obstacles.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from './tex.js';
import { mesh, labelMesh, C as CC, night } from './city.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const geo = {}; const G = (k, f) => geo[k] || (geo[k] = f());
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const _a = V(), _b = V(), _c = V(), _d = V(), _q1 = Q(), _q2 = Q(), _q3 = Q();

export const M = {};
export function initActors(assets) {
  M.assets = assets;
  M.tire = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: .85 });
  M.rim = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: .25, metalness: 1 });
  M.darkRim = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .35, metalness: .9 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1118, roughness: .04, metalness: .85, envMapIntensity: 1.6, clearcoat: 1 });
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: .12, metalness: 1 });
  M.black = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: .55, metalness: .2 });
  M.plastic = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .6 });
  M.head = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  M.headDim = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, emissive: 0xffffff, emissiveIntensity: .3, roughness: .1, metalness: .5 });
  M.tail = new THREE.MeshBasicMaterial({ color: 0xff1a2a, toneMapped: false });
  M.tailDim = new THREE.MeshStandardMaterial({ color: 0x8a0a12, emissive: 0xff0a1a, emissiveIntensity: .8, roughness: .2 });
  M.amber = new THREE.MeshBasicMaterial({ color: 0xffa020, toneMapped: false });
  M.lime = new THREE.MeshPhysicalMaterial({ color: 0x9fd40a, roughness: .35, metalness: .1, clearcoat: .8, clearcoatRoughness: .2 });
  M.grip = new THREE.MeshStandardMaterial({ color: 0x1f2022, roughness: .95 });
  M.orange = new THREE.MeshStandardMaterial({ color: 0xff5a10, roughness: .5 });
  M.reflect = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: .3, emissive: 0xffffff, emissiveIntensity: 0 });
  night.mats.push(M.reflect); M.reflect.userData.reflect = 1;
  M.fur = new THREE.MeshStandardMaterial({ color: 0x8d6a48, roughness: .95 });
  M.furDark = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: .95 });
  M.furLight = new THREE.MeshStandardMaterial({ color: 0xd8c6ad, roughness: .95 });
  M.flare = new THREE.SpriteMaterial({ map: TX.flare(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  M.redFlare = new THREE.SpriteMaterial({ map: M.flare.map, color: 0xff2030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  M.beam = new THREE.MeshBasicMaterial({ map: TX.radial('rgba(255,246,220,.9)', 'rgba(255,246,220,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 });
  night.pools.push(M.beam);
  M.paint = {};
  M.blob = new THREE.MeshBasicMaterial({ map: TX.radial('rgba(0,0,0,.85)', 'rgba(0,0,0,0)', 128), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, toneMapped: false });
}
// soft contact shadow / ambient occlusion under an object
export function blob(w, l, y = .025) { const m = new THREE.Mesh(G('blob', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), M.blob); m.scale.set(w, 1, l); m.position.y = y; m.renderOrder = 1; return m; }
function paint(hex) {
  return M.paint[hex] || (M.paint[hex] = new THREE.MeshPhysicalMaterial({ color: hex, metalness: .55, roughness: .38, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 }));
}

/* ---------- IK helpers (world space, rest-pose independent) ---------- */
function aim(bone, child, target) {
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _c.subVectors(_b, _a).normalize(); _d.subVectors(target, _a).normalize();
  _q1.setFromUnitVectors(_c, _d);
  bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert();
  bone.quaternion.copy(_q3.multiply(_q1));
  bone.updateMatrixWorld(true);
}
const _e = V(), _p = V(), _t = V();
function twoBone(up, mid, end, target, pole) {
  up.getWorldPosition(_e);
  const la = _a.copy(mid.getWorldPosition(_b)).distanceTo(_e);
  const lb = mid.getWorldPosition(_b).distanceTo(end.getWorldPosition(_c));
  _t.copy(target);
  let dist = _t.distanceTo(_e); const max = (la + lb) * .999;
  if (dist > max) { _t.sub(_e).setLength(max).add(_e); dist = max; }
  const dir = _d.subVectors(_t, _e).normalize();
  const x = (la * la - lb * lb + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, la * la - x * x));
  _p.copy(pole).sub(_e); _p.sub(dir.clone().multiplyScalar(_p.dot(dir))).normalize();
  const elbow = _e.clone().add(dir.clone().multiplyScalar(x)).add(_p.multiplyScalar(h));
  aim(up, mid, elbow); aim(mid, end, _t);
}
function rotWorld(bone, axis, ang) {
  _q1.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_q1)); bone.updateMatrixWorld(true);
}
function bones(root) {
  const b = {}; root.traverse(o => { if (o.isBone) b[o.name.replace('mixamorig', '')] = o; }); return b;
}

/* ---------- the scooter ---------- */
function wheel(r, w) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), M.tire));
  g.add(mesh(new THREE.CylinderGeometry(r * .62, r * .62, w + .01, 24).rotateZ(Math.PI / 2), M.darkRim));
  g.add(mesh(new THREE.CylinderGeometry(r * .3, r * .3, w + .03, 16).rotateZ(Math.PI / 2), M.chrome));
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(w + .02, r * .9, .02), M.rim); s.rotation.x = i * Math.PI / 2.5; g.add(s); }
  return g;
}
export function makeScooter() {
  const g = new THREE.Group();
  const deck = mesh(new RoundedBoxGeometry(.2, .07, 1.05, 3, .025), M.lime, 0, .19, .05); g.add(deck);
  g.add(mesh(new THREE.BoxGeometry(.17, .01, .86), M.grip, 0, .228, .08));
  g.add(mesh(new RoundedBoxGeometry(.18, .06, .7, 2, .02), M.black, 0, .14, .05));
  const wf = wheel(.13, .07); wf.position.set(0, .13, -.55); g.add(wf);
  const wr = wheel(.13, .07); wr.position.set(0, .13, .6); g.add(wr);
  g.userData.wheels = [wf, wr];
  // rear fender with brake light
  const fend = mesh(new THREE.CylinderGeometry(.15, .15, .09, 16, 1, true, -.2, 1.9).rotateZ(Math.PI / 2), M.black, 0, .13, .6); fend.rotation.x = -.3; g.add(fend);
  g.add(mesh(new THREE.BoxGeometry(.08, .03, .02), M.tail, 0, .25, .76, false));
  const tf = new THREE.Sprite(M.redFlare); tf.scale.set(.5, .5, 1); tf.position.set(0, .25, .8); g.add(tf); g.userData.tailFlare = tf;
  // stem
  const stem = mesh(new THREE.CylinderGeometry(.022, .028, 1.06, 12), M.lime, 0, .7, -.52); stem.rotation.x = -.16; g.add(stem);
  g.add(mesh(new THREE.CylinderGeometry(.03, .03, .2, 12), M.black, 0, .27, -.56));
  const fork = mesh(new THREE.BoxGeometry(.1, .22, .04), M.black, 0, .22, -.55); g.add(fork);
  // handlebar, grips, display
  const bar = mesh(new THREE.CylinderGeometry(.015, .015, .56, 10).rotateZ(Math.PI / 2), M.black, 0, 1.22, -.44); g.add(bar);
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(.021, .021, .12, 10).rotateZ(Math.PI / 2), M.grip, s * .24, 1.22, -.44)); g.add(mesh(new THREE.BoxGeometry(.06, .015, .05), M.black, s * .17, 1.23, -.4)); }
  const disp = mesh(new THREE.BoxGeometry(.1, .02, .07), M.black, 0, 1.25, -.45); g.add(disp);
  const scr = labelMesh('32', .07, .045, '#06121a', '#5ef0ff', null, true); scr.rotation.x = -Math.PI / 2 + .5; scr.position.set(0, 1.262, -.452); g.add(scr); g.userData.screen = scr;
  // headlight
  g.add(mesh(new THREE.CylinderGeometry(.04, .04, .04, 16).rotateX(Math.PI / 2), M.chrome, 0, 1.08, -.58));
  g.add(mesh(new THREE.CircleGeometry(.032, 16), M.head, 0, 1.08, -.602, false));
  const hf = new THREE.Sprite(M.flare); hf.scale.set(.6, .6, 1); hf.position.set(0, 1.08, -.66); g.add(hf); g.userData.headFlare = hf;
  return g;
}

/* ---------- rider: Michelle posed on the scooter with IK ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Rider {
  constructor(gltf) {
    this.root = new THREE.Group();
    this.scooter = makeScooter(); this.root.add(this.scooter); this.scooter.add(blob(.8, 1.9, .02));
    const m = SkeletonUtils.clone(gltf.scene);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.envMapIntensity = .8; } } });
    this.model = m; this.root.add(m);
    m.rotation.y = Math.PI; // face down the road (-z)
    this.b = bones(m); this.rest = {};
    for (const k in this.b) this.rest[k] = this.b[k].quaternion.clone();
    this.t = 0; this.crouch = 0; this.lean = 0; this.pitch = 0;
    // helmet
    const helm = new THREE.Group();
    const shell = mesh(new THREE.SphereGeometry(.135, 24, 16, 0, Math.PI * 2, 0, Math.PI * .55), new THREE.MeshPhysicalMaterial({ color: 0xffd23f, roughness: .25, clearcoat: 1 }), 0, 0, 0);
    helm.add(shell); helm.add(mesh(new THREE.TorusGeometry(.13, .012, 8, 32).rotateX(Math.PI / 2), M.black, 0, .0, 0));
    const vis = mesh(new THREE.BoxGeometry(.18, .025, .08), M.black, 0, .03, .12); helm.add(vis);
    this.helm = helm;
    if (this.b.Head) { this.b.Head.add(helm); helm.position.set(0, 12.5, 1.5); helm.scale.setScalar(122); }
    // backpack
    const bag = mesh(new RoundedBoxGeometry(.3, .38, .14, 3, .04), new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: .8 }));
    if (this.b.Spine2) { this.b.Spine2.add(bag); bag.position.set(0, 2, -13); bag.scale.setScalar(100); }
    this.fitScale();
  }
  fitScale() {
    this.model.updateMatrixWorld(true);
    const top = this.b.HeadTop_End.getWorldPosition(V()).y, foot = this.b.LeftToeBase.getWorldPosition(V()).y;
    const s = 1.62 / (top - foot + .05); this.model.scale.setScalar(s);
    // helmet/bag were added in bone space; bones are in cm units under armature scale .01 so they follow automatically
  }
  pose(dt, st) {
    // st: {lean, jumpY, airborne, boost, crouch}
    const b = this.b; this.t += dt;
    for (const k in this.rest) b[k].quaternion.copy(this.rest[k]);
    const crouchT = st.crouch + (st.boost ? .08 : 0) + (st.airborne ? .06 : 0);
    this.crouch += (crouchT - this.crouch) * Math.min(1, dt * 10);
    this.model.position.set(0, .235 - .14 - this.crouch * .5, .12);
    this.model.rotation.set(0, Math.PI + .28, 0);
    this.root.updateMatrixWorld(true);
    const W = p => this.scooter.localToWorld(p);
    // lean the torso forward over the bars
    const right = V().set(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(Q()));
    const fwd = V().set(0, 0, -1).applyQuaternion(this.root.getWorldQuaternion(Q()));
    const lean = .32 + this.crouch * 1.2 + (st.boost ? .15 : 0);
    if (b.Hips) rotWorld(b.Hips, V().set(0, 1, 0), -.28);
    for (const k of ['Spine', 'Spine1', 'Spine2']) if (b[k]) rotWorld(b[k], right, -lean / 3);
    if (b.Spine1) rotWorld(b.Spine1, fwd, -st.lean * .25);
    if (b.Neck) rotWorld(b.Neck, right, lean * .55);
    if (b.Head) rotWorld(b.Head, right, lean * .2 + Math.sin(this.t * 1.3) * .03);
    // legs: front foot forward on the deck, rear foot back
    const bob = Math.sin(this.t * 14) * .004;
    twoBone(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, W(V(-.04, .32 + bob, -.12)), W(V(-.1, .9, -1.2)));
    twoBone(b.RightUpLeg, b.RightLeg, b.RightFoot, W(V(.06, .32 + bob, .28)), W(V(.2, .9, -1.0)));
    if (b.LeftFoot) aim(b.LeftFoot, b.LeftToeBase, W(V(-.04, .28, -.32)));
    if (b.RightFoot) aim(b.RightFoot, b.RightToeBase, W(V(.12, .28, .1)));
    // hands on grips
    twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, W(V(-.23, 1.23, -.43)), W(V(-.7, .9, .2)));
    twoBone(b.RightArm, b.RightForeArm, b.RightHand, W(V(.23, 1.23, -.43)), W(V(.7, .9, .2)));
    if (b.LeftHand) aim(b.LeftHand, b.LeftHandMiddle1 || b.LeftHandIndex1, W(V(-.27, 1.21, -.5)));
    if (b.RightHand) aim(b.RightHand, b.RightHandMiddle1 || b.RightHandIndex1, W(V(.27, 1.21, -.5)));
    // curl fingers around the grip
    for (const side of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) { const bn = b[side + 'Hand' + f + i]; if (bn) bn.rotateX(.0); if (bn) bn.rotateZ(side === 'Left' ? .9 : -.9); }
   }
  // walking beside the scooter: walk cycle on the body, right hand pushing the handlebar (two-bone IK)
  walkPose(dt, clip, speed) {
    const b = this.b;
    if (!this.wmix && clip) { this.wmix = new THREE.AnimationMixer(this.model); this.wact = this.wmix.clipAction(clip); this.wact.play(); }
    if (this.wmix && speed > .05) this.wmix.update(dt * clamp(speed / 1.6, .3, 1.6));
    this.model.position.set(-.62, 0, -.18); this.model.rotation.set(0, Math.PI, 0);
    this.root.updateMatrixWorld(true);
    const W = p => this.scooter.localToWorld(p);
    twoBone(b.RightArm, b.RightForeArm, b.RightHand, W(V(-.2, 1.2, -.44)), W(V(.2, .7, .4)));
    if (b.RightHand) aim(b.RightHand, b.RightHandMiddle1 || b.RightHandIndex1, W(V(-.1, 1.2, -.5)));
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) { const bn = b['RightHand' + f + i]; if (bn) bn.rotateZ(-.9); }
  }
}

/* ---------- pedestrians: Xbot in office colours, walking with a phone ---------- */
const OUTFITS = [0x2d3748, 0xf2f2ee, 0x8aa1b8, 0x3b3f46, 0xd8cfc0, 0x56708c, 0x6b4f3a, 0x1f2a3a];
const phoneMat = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, toneMapped: false });
// world-space retarget of a Mixamo clip between rigs whose bones differ in local axes / rest pose
export function retarget(dstG, srcG, clipName, restName = 'TPose') {
  const src = SkeletonUtils.clone(srcG.scene), dst = SkeletonUtils.clone(dstG.scene);
  const sb = {}, db = {}; src.traverse(o => { if (o.isBone) sb[o.name] = o; }); dst.traverse(o => { if (o.isBone) db[o.name] = o; });
  const dm = new THREE.AnimationMixer(dst); dm.clipAction(dstG.animations.find(a => a.name === restName)).play(); dm.update(0); dst.updateMatrixWorld(true); src.updateMatrixWorld(true);
  const off = {}; for (const n in db) if (sb[n]) off[n] = sb[n].getWorldQuaternion(Q()).invert().multiply(db[n].getWorldQuaternion(Q()));
  const clip = srcG.animations.find(a => a.name === clipName); const sm = new THREE.AnimationMixer(src); sm.clipAction(clip).play();
  const fps = 30, N = Math.max(2, Math.round(clip.duration * fps) + 1), times = [], vals = {}, order = [], wT = {}, q = Q();
  dst.traverse(o => { if (o.isBone && off[o.name]) { order.push(o.name); vals[o.name] = []; } });
  for (let f = 0; f < N; f++) {
    const t = Math.min(clip.duration, f / fps); times.push(t); sm.setTime(t); src.updateMatrixWorld(true);
    for (const n of order) {
      const w = sb[n].getWorldQuaternion(Q()).multiply(off[n]); wT[n] = w;
      const p = db[n].parent, pw = p && wT[p.name] ? wT[p.name] : p.getWorldQuaternion(Q());
      q.copy(pw).invert().multiply(w); vals[n].push(q.x, q.y, q.z, q.w);
    }
  }
  return new THREE.AnimationClip(clipName, clip.duration, order.map(n => new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, vals[n])));
}
const TINTS = [0xffffff, 0xffffff, 0xd8e4ff, 0xfff0e0, 0xe8e8e8, 0xd0d8e0, 0xffe4ec, 0xdfe8d8];
export function human(clipName = 'walk') {
  const A = M.assets, clip = A.mclips && A.mclips[clipName];
  if (!clip || Math.random() < .4) return pedestrian(A.xbot, clipName);
  const m = SkeletonUtils.clone(A.michelle.scene);
  const tint = pick(TINTS);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); o.material.color.setHex(tint); o.material.envMapIntensity = .7; } });
  const b = bones(m);
  if (b.RightHand && Math.random() < .5) { const ph = mesh(new THREE.BoxGeometry(7, 14, 1), phoneMat, 0, 9, 4, false, false); b.RightHand.add(ph); }
  const mixer = new THREE.AnimationMixer(m); const act = mixer.clipAction(clip); act.play(); act.time = Math.random() * clip.duration;
  const g = new THREE.Group(); g.add(m); g.add(blob(.9, .9)); g.userData.mixer = mixer; g.userData.bones = b;
  m.scale.setScalar(rnd(.95, 1.05)); return g;
}
export function pedestrian(gltf, clipName = 'walk') {
  const m = SkeletonUtils.clone(gltf.scene);
  const col = pick(OUTFITS);
  m.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      o.material = o.material.clone();
      if (/Joints/.test(o.material.name)) o.material.color.setHex(0x1a1c20); else o.material.color.setHex(col);
      o.material.roughness = .82; o.material.metalness = 0; o.material.envMapIntensity = .5;
    }
  });
  const b = bones(m);
  if (b.RightHand) { const ph = mesh(new THREE.BoxGeometry(7, 14, 1), phoneMat, 0, 9, 4, false, false); b.RightHand.add(ph); }
  const mixer = new THREE.AnimationMixer(m);
  const clip = gltf.animations.find(a => a.name === clipName) || gltf.animations[0];
  const act = mixer.clipAction(clip); act.play(); act.time = Math.random() * clip.duration;
  const g = new THREE.Group(); g.add(m); g.add(blob(.9, .9)); g.userData.mixer = mixer; g.userData.bones = b;
  m.scale.setScalar(rnd(.9, 1)); return g;
}

/* ---------- cars: lofted superellipse bodies with vertex-coloured glass, arches and cladding ---------- */
// profile: [u (0 = nose, 1 = tail), top height]; belt = window sill height; cab = [u0,u1] of the glasshouse
const BODY = {
  sedan: { L: 4.85, w: 1.86, belt: .98, wheels: [.17, .79], prof: [[0, .66], [.03, .8], [.1, .88], [.27, .95], [.33, 1.06], [.43, 1.4], [.5, 1.45], [.65, 1.44], [.74, 1.26], [.83, 1.03], [.95, 1.0], [.985, .9], [1, .72]] },
  suv: { L: 4.7, w: 1.94, belt: 1.12, wheels: [.17, .8], prof: [[0, .78], [.03, .96], [.1, 1.04], [.24, 1.1], [.3, 1.2], [.38, 1.68], [.45, 1.74], [.86, 1.72], [.94, 1.62], [.975, 1.3], [1, .9]] },
  hatch: { L: 4.25, w: 1.8, belt: 1.0, wheels: [.16, .82], prof: [[0, .64], [.03, .8], [.1, .87], [.24, .93], [.3, 1.04], [.4, 1.42], [.47, 1.48], [.8, 1.46], [.9, 1.34], [.965, 1.0], [1, .74]] }
};
const bodyGeo = {};
function profAt(pr, u) { let i = 0; while (i < pr.length - 2 && pr[i + 1][0] <= u) i++; const a = pr[i], b = pr[i + 1], t = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))); const k = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * (t * .5 + k * .5); }
function carGeo(t) {
  if (bodyGeo[t]) return bodyGeo[t];
  const B = BODY[t], N = 110, Mr = 72, pos = [], col = [], uv = [], idx = [];
  const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  const wz = B.wheels.map(u => -B.L / 2 + u * B.L);
  const cabU = B.prof.filter(p => p[1] > B.belt + .25).map(p => p[0]), bU = (cabU[0] + cabU[cabU.length - 1]) / 2;
  const dense = 480, px = new Float32Array(dense + 1), py = new Float32Array(dense + 1), cl = new Float32Array(dense + 1);
  for (let i = 0; i <= N; i++) {
    const u = (1 - Math.cos(i / N * Math.PI)) / 2; // denser at the ends
    const e = 2 * u - 1, z = -B.L / 2 + u * B.L;
    const plan = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(e), 7)), .22);
    const hw = B.w / 2 * (.72 + .28 * plan), top = profAt(B.prof, u), bot = .3 + .1 * Math.pow(Math.abs(e), 6);
    const mid = (top + bot) / 2, hh = (top - bot) / 2;
    const belt = Math.min(top, B.belt), cabin = top > belt + .18;
    // dense superellipse section, then resample evenly by arc length (crisp window lines)
    for (let k = 0; k <= dense; k++) {
      const th = k / dense * Math.PI * 2, c = Math.cos(th), s2 = Math.sin(th);
      const y = mid + sp(s2, .3) * hh;
      const tk = y > belt ? Math.pow((y - belt) / Math.max(.01, top - belt), 1.15) : 0;
      px[k] = sp(c, .28) * hw * (1 - tk * .27) * (y < bot + .12 ? .97 : 1); py[k] = y;
      cl[k] = k ? cl[k - 1] + Math.hypot(px[k] - px[k - 1], py[k] - py[k - 1]) : 0;
    }
    let kk = 0;
    for (let j = 0; j <= Mr; j++) {
      const target = j / Mr * cl[dense];
      while (kk < dense - 1 && cl[kk + 1] < target) kk++;
      const f = (target - cl[kk]) / Math.max(1e-6, cl[kk + 1] - cl[kk]);
      const x = px[kk] + (px[kk + 1] - px[kk]) * f, y = py[kk] + (py[kk + 1] - py[kk]) * f;
      pos.push(x, y, z); uv.push(u, j / Mr);
      let k = 1;
      if (cabin && y > belt + .035 && y < top - .07) k = .02;
      if (cabin && k < .5 && Math.abs(x) > hw * .55 && Math.abs(u - bU) < .014) k = 1; // B-pillar
      if (y < bot + .12) k = .07;
      for (const w of wz) if (Math.hypot(z - w, (y - .34) * 1.1) < .45 && Math.abs(x) > hw * .7) k = .03;
      if (Math.abs(x) > hw * .9 && Math.abs(y - (belt - .2)) < .015) k = Math.min(k, .6); // shoulder crease
      col.push(k, k, k);
    }
  }
  const R = Mr + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < Mr; j++) { const a = i * R + j, b = a + R; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  // end caps
  for (const [i, flip] of [[0, 1], [N, 0]]) {
    const base = pos.length / 3; let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j < R; j++) { cx += pos[(i * R + j) * 3]; cy += pos[(i * R + j) * 3 + 1]; cz += pos[(i * R + j) * 3 + 2]; }
    pos.push(cx / R, cy / R, cz / R); col.push(.9, .9, .9); uv.push(i ? 1 : 0, .5);
    for (let j = 0; j < Mr; j++) flip ? idx.push(base, i * R + j, i * R + j + 1) : idx.push(base, i * R + j + 1, i * R + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return bodyGeo[t] = { body: g, B };
}
const carPaint = {};
function cpaint(hex) { return carPaint[hex] || (carPaint[hex] = new THREE.MeshPhysicalMaterial({ color: hex, vertexColors: true, metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.35 })); }
export function car(o = {}) {
  const type = o.type || pick(['sedan', 'sedan', 'suv', 'hatch']);
  const { body, cabin, B } = carGeo(type);
  const g = new THREE.Group(); g.userData.kind = 'car';
  const col = o.color ?? pick([0xf4f4f2, 0xf4f4f2, 0x111214, 0x9aa1a8, 0x4a5058, 0x1d2e4f, 0x6e1a1f, 0xc9c2b2]);
  g.add(mesh(body, cpaint(col)));
  const roofZ = 0;
  const fz = -B.L / 2, rz = B.L / 2, hY = profAt(B.prof, .02) + .02, tY = profAt(B.prof, .985) - .06;
  // lights: front (z negative) and rear (z positive) — car faces -z by default
  for (const s of [-1, 1]) {
    const hl = mesh(G('hl', () => new RoundedBoxGeometry(.46, .1, .12, 2, .03)), M.headDim, s * (B.w / 2 - .32), hY - .08, fz + .1, false); hl.rotation.y = s * .25; g.add(hl);
    const tl = mesh(G('tl', () => new RoundedBoxGeometry(.5, .1, .12, 2, .03)), M.tailDim, s * (B.w / 2 - .3), tY, rz - .06, false); tl.rotation.y = -s * .2; g.add(tl);
    const mr = mesh(G('mir', () => new RoundedBoxGeometry(.1, .1, .2, 2, .03)), M.plastic, s * (B.w / 2 + .02), B.belt + .06, -B.L * .14); g.add(mr);
    g.add(mesh(G('handle', () => new THREE.BoxGeometry(.02, .025, .16)), M.chrome, s * (B.w / 2 - .01), B.belt - .08, -.2, false));
    g.add(mesh(G('handle', () => new THREE.BoxGeometry(.02, .025, .16)), M.chrome, s * (B.w / 2 - .01), B.belt - .08, .75, false));
  }
  { const bar = mesh(G('bar', () => new THREE.BoxGeometry(1, .035, .05)), M.tailDim, 0, tY + .02, rz - .03, false); bar.scale.x = B.w - .7; g.add(bar); }
  g.add(mesh(G('grille', () => new RoundedBoxGeometry(.9, .2, .08, 2, .03)), M.black, 0, .52, fz + .04, false));
  const plate = labelMesh(`${Math.floor(rnd(10, 399))}가 ${Math.floor(rnd(1000, 9999))}`, .52, .11, '#f6f6f6', '#111', null); plate.position.set(0, .55, B.L / 2 + .005); g.add(plate);
  const wheels = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const w = wheel(.34, .24); w.position.set(x * (B.w / 2 - .1), .34, -B.L / 2 + B.wheels[z < 0 ? 0 : 1] * B.L); g.add(w); wheels.push(w);
  }
  g.userData.wheels = wheels;
  // night flares
  const hf = []; for (const s of [-1, 1]) { const f = new THREE.Sprite(M.flare); f.scale.set(1.6, 1.6, 1); f.position.set(s * (B.w / 2 - .32), hY - .08, fz - .05); g.add(f); hf.push(f); }
  const tf = []; for (const s of [-1, 1]) { const f = new THREE.Sprite(M.redFlare); f.scale.set(1.1, 1.1, 1); f.position.set(s * (B.w / 2 - .3), tY, rz + .05); g.add(f); tf.push(f); }
  g.userData.head = hf; g.userData.tailF = tf;
  const beam = new THREE.Mesh(G('beam', () => new THREE.PlaneGeometry(4, 12).rotateX(-Math.PI / 2)), M.beam); beam.position.set(0, -.0 + .06, -B.L / 2 - 6); g.add(beam); g.userData.beam = beam;
  if (o.taxi) {
    const sign = mesh(new RoundedBoxGeometry(.7, .22, .28, 2, .05), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffd040, emissiveIntensity: .6 }), 0, profAt(B.prof, .55) + .1, .1);
    const tl = labelMesh('TAXI', .6, .17, '#ffd23f', '#1a1a1a', null, true); tl.position.set(0, 0, .145); sign.add(tl);
    const tl2 = tl.clone(); tl2.rotation.y = Math.PI; tl2.position.z = -.145; sign.add(tl2); g.add(sign);
    const sl = labelMesh('개인', .5, .16, '#1a1a1a', '#ffd23f', null); sl.position.set(B.w / 2 + .01, .7, -.4); sl.rotation.y = Math.PI / 2; g.add(sl);
  }
  // blinker meshes (for lane changes)
  const bl = []; for (const s of [-1, 1]) { const b1 = mesh(new THREE.BoxGeometry(.1, .07, .08), M.amber, s * (B.w / 2 - .12), tY, rz - .02, false); b1.visible = false; g.add(b1); bl.push(b1); }
  g.add(blob(B.w + 1.1, B.L + 1.4));
  g.userData.blink = bl; g.userData.len = B.L; g.userData.w = B.w;
  return g;
}

export function bus(route = pick(['9007', '1550', '9003', '8409', '4000'])) {
  const g = new THREE.Group(); g.userData.kind = 'bus';
  const L = 12, W = 2.5, H = 3.25;
  const side = new THREE.MeshPhysicalMaterial({ map: TX.busSide(route), roughness: .3, metalness: .3, clearcoat: 1, clearcoatRoughness: .1 });
  const red = paint(0xc8162a);
  const body = mesh(new RoundedBoxGeometry(W, H, L, 4, .18), [side, side, red, M.black, red, red], 0, H / 2 + .32, 0); g.add(body);
  // window band + windshield + rear window
  for (const s of [-1, 1]) { const wb = mesh(new THREE.BoxGeometry(.04, 1.15, L - 1.6), M.glass, s * (W / 2 + .005), 2.65, .3, false); g.add(wb); }
  const wsh = mesh(new THREE.BoxGeometry(W - .2, 1.7, .04), M.glass, 0, 2.3, -L / 2 - .005, false); wsh.rotation.x = -.06; g.add(wsh);
  g.add(mesh(new THREE.BoxGeometry(W - .4, .9, .04), M.glass, 0, 2.75, L / 2 + .005, false));
  const led = new THREE.MeshStandardMaterial({ map: TX.ledSign(route + ' 판교역'), emissive: 0xffffff, emissiveMap: TX.ledSign(route + ' 판교역'), emissiveIntensity: 1.1 });
  const ls = mesh(new THREE.PlaneGeometry(1.9, .34), led, 0, 3.32, -L / 2 - .03, false); ls.rotation.y = Math.PI; g.add(ls);
  const ls2 = mesh(new THREE.PlaneGeometry(1.2, .22), led, W / 2 + .02, 3.32, -3.5, false); ls2.rotation.y = Math.PI / 2; g.add(ls2);
  // interior glow at night
  const ig = new THREE.MeshBasicMaterial({ map: TX.busWindows(), transparent: true, blending: THREE.AdditiveBlending, opacity: 0, depthWrite: false });
  night.pools.push(ig); for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(L - 1.8, 1.0), ig, s * (W / 2 - .02), 2.62, .3, false); p.rotation.y = s * Math.PI / 2; g.add(p); }
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(.42, .14, .06), M.headDim, s * .85, .85, -L / 2 - .02, false));
    g.add(mesh(new THREE.BoxGeometry(.3, .4, .06), M.tailDim, s * 1.05, 1.1, L / 2 + .02, false));
    const mir = mesh(new THREE.BoxGeometry(.08, .45, .2), M.black, s * 1.45, 2.9, -L / 2 + .1); g.add(mir);
  }
  const wheels = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = wheel(.52, .32); w.position.set(x * (W / 2 - .1), .52, z * (L / 2 - 2.2)); g.add(w); wheels.push(w); }
  g.userData.wheels = wheels;
  const hf = []; for (const s of [-1, 1]) { const f = new THREE.Sprite(M.flare); f.scale.set(2, 2, 1); f.position.set(s * .85, .85, -L / 2 - .15); g.add(f); hf.push(f); }
  const tf = []; for (const s of [-1, 1]) { const f = new THREE.Sprite(M.redFlare); f.scale.set(1.2, 1.2, 1); f.position.set(s * 1.05, 1.1, L / 2 + .15); g.add(f); tf.push(f); }
  g.add(blob(W + 1.4, L + 1.6));
  g.userData.head = hf; g.userData.tailF = tf; g.userData.len = L; g.userData.w = W;
  const beam = new THREE.Mesh(G('beam', () => new THREE.PlaneGeometry(4, 12).rotateX(-Math.PI / 2)), M.beam); beam.position.set(0, .06, -L / 2 - 6); g.add(beam); g.userData.beam = beam;
  g.userData.blink = [];
  return g;
}

export function deliveryBike(xbot) {
  const g = new THREE.Group(); g.userData.kind = 'bike';
  const fw = wheel(.3, .12); fw.position.set(0, .3, -.7); g.add(fw);
  const rw = wheel(.3, .14); rw.position.set(0, .3, .65); g.add(rw);
  g.add(mesh(new RoundedBoxGeometry(.42, .38, 1.2, 3, .1), paint(0xd62a2a), 0, .62, 0));
  g.add(mesh(new RoundedBoxGeometry(.32, .12, .6, 2, .05), M.black, 0, .86, .2));
  const fk = mesh(new THREE.CylinderGeometry(.03, .03, .7, 8), M.chrome, 0, .85, -.62); fk.rotation.x = -.35; g.add(fk);
  g.add(mesh(new THREE.CylinderGeometry(.02, .02, .62, 8).rotateZ(Math.PI / 2), M.black, 0, 1.15, -.72));
  const box = mesh(new RoundedBoxGeometry(.62, .55, .55, 3, .04), new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: .4 }), 0, 1.2, .62); g.add(box);
  for (const s of [-1, 1]) { const l = labelMesh('배달', .42, .22, '#f6f6f4', '#e0322e'); l.position.set(s * .315, 1.2, .62); l.rotation.y = s * Math.PI / 2; g.add(l); }
  const lb = labelMesh('배달', .5, .24, '#f6f6f4', '#e0322e'); lb.position.set(0, 1.2, .9); g.add(lb);
  g.add(mesh(new THREE.CircleGeometry(.07, 16), M.head, 0, .95, -.86, false));
  const hf = new THREE.Sprite(M.flare); hf.scale.set(1.8, 1.8, 1); hf.position.set(0, .95, -.95); g.add(hf);
  g.userData.head = [hf]; g.userData.tailF = []; g.userData.wheels = [fw, rw];
  // rider posed sitting
  if (xbot) {
    const r = pedestrian(xbot, 'idle'); r.userData.mixer.stopAllAction();
    const m = r.children[0]; m.traverse(o => { if (o.isMesh && !/Joints/.test(o.material.name)) o.material.color.setHex(0x30353f); });
    g.add(r); g.userData.rider = r;
    const b = r.userData.bones; r.updateMatrixWorld(true);
    const helm = mesh(new THREE.SphereGeometry(13, 20, 14, 0, Math.PI * 2, 0, Math.PI * .6), paint(0xd62a2a), 0, 10, 0); if (b.Head) b.Head.add(helm);
    const rest = {}; for (const k in b) rest[k] = b[k].quaternion.clone();
    g.userData.poseRider = () => {
      for (const k in rest) b[k].quaternion.copy(rest[k]);
      g.updateMatrixWorld(true);
      const Wp = p => g.localToWorld(p);
      m.position.set(0, .42, .25); m.rotation.y = Math.PI; g.updateMatrixWorld(true);
      const right = V().set(1, 0, 0).applyQuaternion(g.getWorldQuaternion(Q()));
      for (const k of ['Spine', 'Spine1']) if (b[k]) rotWorld(b[k], right, -.25);
      twoBone(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, Wp(V(-.22, .25, -.15)), Wp(V(-.3, .8, -1.2)));
      twoBone(b.RightUpLeg, b.RightLeg, b.RightFoot, Wp(V(.22, .25, -.15)), Wp(V(.3, .8, -1.2)));
      twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, Wp(V(-.3, 1.15, -.7)), Wp(V(-.8, .8, 0)));
      twoBone(b.RightArm, b.RightForeArm, b.RightHand, Wp(V(.3, 1.15, -.7)), Wp(V(.8, .8, 0)));
    };
  }
  g.add(blob(1.1, 2.6));
  g.userData.len = 1.9; g.userData.w = .7; g.userData.blink = [];
  return g;
}

/* ---------- water deer (고라니) ---------- */
export function gorani() {
  const g = new THREE.Group(); g.userData.kind = 'gorani';
  const body = mesh(new THREE.CapsuleGeometry(.24, .62, 8, 16).rotateZ(Math.PI / 2), M.fur, 0, .82, 0); g.add(body);
  g.add(mesh(new THREE.CapsuleGeometry(.17, .4, 6, 12).rotateZ(Math.PI / 2), M.furLight, 0, .72, 0));
  const neck = mesh(new THREE.CapsuleGeometry(.09, .32, 6, 10), M.fur, .42, 1.08, 0); neck.rotation.z = -.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(.6, 1.28, 0); g.add(head);
  head.add(mesh(new THREE.SphereGeometry(.13, 16, 12).scale(1.5, 1, 1), M.fur));
  head.add(mesh(new THREE.SphereGeometry(.06, 10, 8), M.black, .2, -.01, 0));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(.07, 10, 8).scale(.5, 1.5, .9), M.furDark, -.06, .16, s * .08); ear.rotation.x = s * .4; head.add(ear);
    head.add(mesh(new THREE.SphereGeometry(.022, 8, 6), M.black, .1, .04, s * .085));
    const fang = mesh(new THREE.ConeGeometry(.012, .09, 6), M.reflect, .12, -.1, s * .035); fang.rotation.z = Math.PI; head.add(fang);
  }
  const legs = [];
  for (const [x, z] of [[-.32, -.1], [-.32, .1], [.3, -.1], [.3, .1]]) {
    const leg = new THREE.Group(); leg.position.set(x, .72, z);
    const up = mesh(new THREE.CapsuleGeometry(.05, .3, 4, 8), M.fur, 0, -.2, 0); leg.add(up);
    const lo = mesh(new THREE.CylinderGeometry(.025, .03, .34, 8), M.furDark, 0, -.52, 0); leg.add(lo);
    g.add(leg); legs.push(leg);
  }
  g.add(mesh(new THREE.SphereGeometry(.07, 8, 6), M.furLight, -.6, .9, 0));
  g.userData.legs = legs; g.userData.head = head;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* ---------- obstacles and pickups ---------- */
export function cone() {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0, .78), new THREE.Vector2(.04, .78), new THREE.Vector2(.19, .06), new THREE.Vector2(.21, .04), new THREE.Vector2(0, .04)];
  g.add(mesh(G('cone', () => new THREE.LatheGeometry(pts, 24)), M.orange));
  g.add(mesh(G('cband', () => new THREE.CylinderGeometry(.115, .145, .14, 24, 1, true)), M.reflect, 0, .48, 0));
  g.add(mesh(G('cband2', () => new THREE.CylinderGeometry(.07, .09, .08, 24, 1, true)), M.reflect, 0, .68, 0));
  g.add(mesh(G('cbase', () => new RoundedBoxGeometry(.5, .05, .5, 2, .02)), M.black, 0, .025, 0));
  return g;
}
export function barrierFence() {
  const g = new THREE.Group();
  const st = new THREE.MeshStandardMaterial({ map: TX.stripes(), roughness: .5, emissive: 0xffffff, emissiveMap: TX.stripes('#ff3a00', '#ffffff'), emissiveIntensity: 0 });
  night.mats.push(st); st.userData.reflect = 1;
  g.add(mesh(new THREE.BoxGeometry(5.6, .32, .06), st, 0, .9, 0));
  g.add(mesh(new THREE.BoxGeometry(5.6, .32, .06), st, 0, .45, 0));
  for (const x of [-2.6, 0, 2.6]) { g.add(mesh(new THREE.BoxGeometry(.06, 1.1, .06), M.black, x, .55, 0)); g.add(mesh(new THREE.BoxGeometry(.5, .08, .5), M.black, x, .04, 0)); }
  const l = labelMesh('공사중', 1.2, .36, '#ffd23f', '#1d1f24'); l.position.set(0, 1.28, .04); g.add(l);
  g.add(mesh(new THREE.BoxGeometry(.05, .3, .05), M.black, 0, 1.1, 0));
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.flare.map, color: 0xff7a10, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  lamp.scale.set(.9, .9, 1); lamp.position.set(-2.6, 1.2, .05); g.add(lamp); g.userData.blinker = lamp;
  return g;
}
export function jersey(asset) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const b = asset.clone(); b.position.x = (i - 1) * 1.56; b.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(b); }
  return g;
}
export function ramp() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.2, 0); s.lineTo(3.2, .55); s.lineTo(0, 0);
  const gg = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false }); gg.translate(-1.6, 0, -1.2); gg.rotateY(Math.PI / 2);
  const steel = new THREE.MeshStandardMaterial({ color: 0x6e7379, roughness: .45, metalness: .9 });
  g.add(mesh(gg, steel));
  const edge = new THREE.MeshStandardMaterial({ map: TX.stripes('#ffd23f', '#1a1a1a'), roughness: .5 });
  g.add(mesh(new THREE.BoxGeometry(2.42, .56, .06), edge, 0, .28, -1.6));
  const l = labelMesh('점프!', 1.4, .5, null, '#ffd23f'); l.rotation.x = -Math.PI / 2 + .17; l.position.set(0, .3, .2); g.add(l);
  return g;
}
export function coffeeCup() {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0, -.22), new THREE.Vector2(.13, -.22), new THREE.Vector2(.18, .2), new THREE.Vector2(0, .2)];
  g.add(mesh(G('cup', () => new THREE.LatheGeometry(pts, 24)), new THREE.MeshPhysicalMaterial({ color: 0xf6f4ee, roughness: .35, clearcoat: .5 })));
  g.add(mesh(G('sleeve', () => new THREE.CylinderGeometry(.17, .155, .14, 24, 1, true)), new THREE.MeshStandardMaterial({ color: 0x8a5a35, roughness: .9, side: THREE.DoubleSide }), 0, .02, 0));
  g.add(mesh(G('lid', () => new THREE.CylinderGeometry(.19, .19, .05, 24)), new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: .5 }), 0, .23, 0));
  g.add(mesh(G('lid2', () => new THREE.CylinderGeometry(.13, .17, .05, 24)), new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: .5 }), 0, .27, 0));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.flare.map, color: 0xffd9a0, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.3, 1.3, 1); g.add(glow);
  return g;
}
export function battery() {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(.36, .58, .22, 3, .05), M.black));
  g.add(mesh(new THREE.BoxGeometry(.14, .06, .12), M.chrome, 0, .32, 0));
  const bar = new THREE.MeshStandardMaterial({ color: 0x9be000, emissive: 0x7fe000, emissiveIntensity: 1.4, toneMapped: true });
  g.add(mesh(new THREE.BoxGeometry(.28, .44, .23), bar, 0, -.02, 0, false));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.flare.map, color: 0xb6ff40, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.6, 1.6, 1); g.add(glow);
  return g;
}
export function helmetItem() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * .55), new THREE.MeshPhysicalMaterial({ color: 0xffd23f, roughness: .2, clearcoat: 1, emissive: 0x553300, emissiveIntensity: .4 })));
  g.add(mesh(new THREE.TorusGeometry(.29, .025, 8, 32).rotateX(Math.PI / 2), M.black));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.flare.map, color: 0xffe070, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(1.8, 1.8, 1); g.add(glow);
  return g;
}
