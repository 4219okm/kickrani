// Vehicles and the people on them: the rider on the scooter (IK posed), cars, buses,
// delivery bike, water deer, pickups and obstacles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js';
import { mesh, labelMesh, C as CC, night } from './city.js';
import * as PPL from './people.js';
import { sim } from './rng.js';
import { RAMPS, rampY } from './ride.js';
import { Body } from './saddle.js';
import { gait } from './carry.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
// geometry and materials built once and shared by every copy (marked shared, so dropping one copy never frees them)
const geo = {}; const G = (k, f) => geo[k] || (geo[k] = f(), geo[k].userData.shared = 1, geo[k]);
const MC = {}; const MAT1 = (k, f) => MC[k] || (MC[k] = f());
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const _a = V(), _b = V(), _c = V(), _d = V(), _q1 = Q(), _q2 = Q(), _q3 = Q();

export const M = {};
export function initActors(assets) {
  M.assets = assets;
  // the wheels' tyre, dark rim, hub and spokes: [colour, roughness, metalness] (see wheel)
  M.wheel = wheelMat([[0x151517, .85, 0], [0x2b2e33, .35, .9], [0xe8ecf0, .12, 1], [0xc9ced4, .25, 1]]);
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
export function aim(bone, child, target) {
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _c.subVectors(_b, _a).normalize(); _d.subVectors(target, _a).normalize();
  _q1.setFromUnitVectors(_c, _d);
  bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert();
  bone.quaternion.copy(_q3.multiply(_q1));
  bone.updateMatrixWorld(true);
}
const _e = V(), _p = V(), _t = V();
export function twoBone(up, mid, end, target, pole) {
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
// turns a bone outright: its own directions l1 and l2 (at right angles) end up along the world directions w1 and w2
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
function frame(bone, l1, l2, w1, w2) {
  _m1.makeBasis(l1, l2, _a.crossVectors(l1, l2)); _m2.makeBasis(w1, w2, _b.crossVectors(w1, w2));
  _q1.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
  bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_q1)); bone.updateMatrixWorld(true);
}
export function rotWorld(bone, axis, ang) {
  _q1.setFromAxisAngle(axis, ang); bone.getWorldQuaternion(_q2); _q1.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_q1)); bone.updateMatrixWorld(true);
}
/* ---------- the scooter ---------- */
// A wheel is one mesh of one material, so it costs one draw and one more for its shadow (four materials made it four and four).
// Each part keeps its own look: its colour is in its vertices, its roughness and metalness in its own texel of a tiny texture
function wheelMat(parts) {
  const d = new Uint8Array(parts.length * 4);
  parts.forEach(([, r, m], i) => { d[i * 4 + 1] = Math.round(r * 255); d[i * 4 + 2] = Math.round(m * 255); d[i * 4 + 3] = 255; });   // read: roughness g, metalness b
  const t = new THREE.DataTexture(d, parts.length, 1); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, roughnessMap: t, metalnessMap: t });
  m.userData.parts = parts; return m;
}
function wheel(r, w) {
  const g = new THREE.Group();
  g.add(mesh(G('wheel' + r + ':' + w, () => {
    const P = M.wheel.userData.parts, all = [];
    const part = (geo, i) => {   // part i: its colour in every vertex, and every vertex on its texel
      const n = geo.attributes.position.count, c = new THREE.Color(P[i][0]), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      for (let j = 0; j < n; j++) { col[j * 3] = c.r; col[j * 3 + 1] = c.g; col[j * 3 + 2] = c.b; uv[j * 2] = (i + .5) / P.length; uv[j * 2 + 1] = .5; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); all.push(geo);
    };
    part(new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), 0);                       // tyre
    part(new THREE.CylinderGeometry(r * .62, r * .62, w + .01, 24).rotateZ(Math.PI / 2), 1);     // dark rim
    part(new THREE.CylinderGeometry(r * .3, r * .3, w + .03, 16).rotateZ(Math.PI / 2), 2);       // hub
    for (let i = 0; i < 5; i++) part(new THREE.BoxGeometry(w + .02, r * .9, .02).rotateX(i * Math.PI / 2.5), 3);   // spokes
    const m = mergeGeometries(all); for (const x of all) x.dispose(); return m;
  }), M.wheel));
  return g;
}
// The scooter is modelled outside the game (tools/props turns the model into this form) and drawn up in code if it cannot be
// had. Either way userData.dims says where a rider stands and holds on, in the scooter's frame (it faces -z, the ground at
// y 0): bar [height, ahead], grip (how far out each hand holds), foot (the height a sole stands at), feet [front, rear]
// (where the ankles go along the deck), hip (where the rider's root stands), head and tail (the lights: [height, how far out])
export function makeScooter() {
  const a = M.assets && M.assets.scooter;
  return a && a.gltf ? modelScooter(a) : codeScooter();
}
function modelScooter(a) {
  const src = a.gltf.scene.getObjectByName('scooter'), p = src.userData.prop, body = src.getObjectByName('body'), turn = whipOf(p, body);
  body.geometry.userData.shared = 1;
  const mat = MAT1('scooter', () => { const m = new THREE.MeshStandardMaterial({ map: a.map, roughnessMap: a.roughnessMap || null, normalMap: a.normalMap || null, roughness: 1, metalness: 0 }); whips(m, turn); return m; });
  const g = new THREE.Group(), m = new THREE.Mesh(body.geometry, mat);
  m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); m.castShadow = m.receiveShadow = true; g.add(m);
  g.userData.wheels = [];   // the wheels are part of the one mesh: plain round wheels look the same turning or not
  g.userData.baked = 1;     // one mesh already, and its positions are quantized: merging would rewrite them
  // the lights over the model's own: a lit lens, a lit lamp, and the glow of each
  const [hy, hz, hw] = p.head, [ty, tz, tw, th] = p.tail, [sy, sz, sw, sd] = p.screen;
  const lens = mesh(G('scLens', () => new THREE.CircleGeometry(.5, 20)), M.head, 0, hy, hz - .002, false, false); lens.scale.setScalar(hw * .9); lens.rotation.y = Math.PI; g.add(lens);
  const tl = mesh(G('scTail', () => new THREE.PlaneGeometry(1, 1)), M.tail, 0, ty, tz + .002, false, false); tl.scale.set(tw * .8, th * .7, 1); const deck = new THREE.Group(); g.add(deck); deck.add(tl);
  const hf = new THREE.Sprite(M.flare); hf.scale.set(.6, .6, 1); hf.position.set(0, hy, hz - .06); g.add(hf); g.userData.headFlare = hf;
  const tf = new THREE.Sprite(M.redFlare); tf.scale.set(.42, .42, 1); tf.position.set(0, ty, tz + .04); deck.add(tf); g.userData.tailFlare = tf;
  // the deck thrown round the stem by a (rad, to the right first), the bar held still (js/airmoves.js whip): the one mesh bends for it in its shader
  g.userData.turn = turn; g.userData.deck = deck; g.userData.whip = w => { const t = g.userData.turn; if (t.uA.value === w) return; t.uA.value = w; deck.quaternion.setFromAxisAngle(t.uN.value, w); deck.position.copy(t.uP.value).applyQuaternion(deck.quaternion).negate().add(t.uP.value); };
  // the display: a lit panel on its flat top
  const scr = labelMesh('32', Math.min(.07, sw - .01), Math.min(.045, sd - .006), '#06121a', '#5ef0ff', null, true); scr.rotation.x = -Math.PI / 2; scr.position.set(0, sy + .0015, sz); g.add(scr); g.userData.screen = scr;
  // the feet go where the deck is flat: the front foot near its front, the rear foot clear of the mudguard
  const feet = [p.deck[1] + .15, p.deck[2] - .09];
  g.userData.dims = { bar: p.bar, grip: p.grip, foot: p.deck[0] + .008, feet, hip: (feet[0] + feet[1]) / 2 + .03, head: [hy, hz], tail: [ty, tz] };
  return g;
}
// what of a scooter's one mesh is the deck, and what it turns about: the line from the front wheel's hub up to the bar
function whipOf(p, body) { const [wz, wy] = p.wheels[0], n = V(0, p.bar[0] - wy, p.bar[1] - wz).normalize(), t = body.position, k = body.scale.x; return { uA: { value: 0 }, uN: { value: n }, uP: { value: V(0, wy, wz) }, uM: { value: new THREE.Vector4(t.x, t.y, t.z, k) } }; }
function whips(m, u) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform float uA; uniform vec3 uN, uP; uniform vec4 uM;
vec3 whip( vec3 v ){ return v * cos( uA ) + cross( uN, v ) * sin( uA ) + uN * dot( uN, v ) * ( 1. - cos( uA ) ); }
bool deck( vec3 q ){ return uA != 0. && q.y < .6 && q.z > uP.z + .09 + ( q.y - uP.y ) * uN.z / uN.y; }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tif ( deck( position * uM.w + uM.xyz ) ) objectNormal = whip( objectNormal );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\t{ vec3 q = position * uM.w + uM.xyz; if ( deck( q ) ) transformed = ( whip( q - uP ) + uP - uM.xyz ) / uM.w; }'); };
  m.customProgramCacheKey = () => 'scooter';
}
function codeScooter() {
  const g = new THREE.Group();
  g.userData.dims = { bar: [1.22, -.44], grip: .24, foot: .236, feet: [-.1, .3], hip: .13, head: [1.08, -.517], tail: [.25, .76] };
  const deck = mesh(new RoundedBoxGeometry(.2, .07, 1.05, 3, .025), M.lime, 0, .19, .05); g.add(deck);
  g.add(mesh(new THREE.BoxGeometry(.17, .01, .86), M.grip, 0, .228, .08));
  g.add(mesh(new RoundedBoxGeometry(.18, .06, .7, 2, .02), M.black, 0, .14, .05));
  const wf = wheel(.13, .07); wf.position.set(0, .13, -.55); g.add(wf);
  const wr = wheel(.13, .07); wr.position.set(0, .13, .6); g.add(wr);
  g.userData.wheels = [wf, wr];
  // rear fender with brake light
  const fend = mesh(new THREE.CylinderGeometry(.15, .15, .09, 16, 1, true, -.2, 1.9).rotateZ(Math.PI / 2), M.black, 0, .13, .6); fend.rotation.x = -.3; g.add(fend);
  g.add(mesh(new THREE.BoxGeometry(.08, .03, .02), M.tail, 0, .25, .76, false));
  const tf = new THREE.Sprite(M.redFlare); tf.scale.set(.42, .42, 1); tf.position.set(0, .25, .8); g.add(tf); g.userData.tailFlare = tf;
  // stem: out of the head tube over the front wheel, leaning back to meet the handlebar
  const stem = mesh(new THREE.CylinderGeometry(.022, .028, 1.03, 12), M.lime, 0, .71, -.4975); stem.rotation.x = .1124; g.add(stem);
  g.add(mesh(new THREE.CylinderGeometry(.03, .03, .2, 12), M.black, 0, .27, -.56));
  const fork = mesh(new THREE.BoxGeometry(.1, .22, .04), M.black, 0, .22, -.55); g.add(fork);
  // handlebar, grips, display
  const bar = mesh(new THREE.CylinderGeometry(.015, .015, .56, 10).rotateZ(Math.PI / 2), M.black, 0, 1.22, -.44); g.add(bar);
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(.021, .021, .12, 10).rotateZ(Math.PI / 2), M.grip, s * .24, 1.22, -.44)); g.add(mesh(new THREE.BoxGeometry(.06, .015, .05), M.black, s * .17, 1.23, -.4)); }
  const disp = mesh(new THREE.BoxGeometry(.1, .02, .07), M.black, 0, 1.25, -.45); g.add(disp);
  const scr = labelMesh('32', .07, .045, '#06121a', '#5ef0ff', null, true); scr.rotation.x = -Math.PI / 2 + .5; scr.position.set(0, 1.262, -.452); g.add(scr); g.userData.screen = scr;
  // headlight
  g.add(mesh(new THREE.CylinderGeometry(.04, .04, .04, 16).rotateX(Math.PI / 2), M.chrome, 0, 1.08, -.495));
  g.add(mesh(new THREE.CircleGeometry(.032, 16), M.head, 0, 1.08, -.517, false));
  const hf = new THREE.Sprite(M.flare); hf.scale.set(.6, .6, 1); hf.position.set(0, 1.08, -.575); g.add(hf); g.userData.headFlare = hf;
  return g;
}

/* ---------- rider: the Pangyo developer, posed on the scooter with IK ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
export const initPeople = () => PPL.initPeople(M.assets.rig, M.assets.hero, M.assets.folk);
export const FOLK_N = Object.keys(PPL.FOLK_SET);
// plays a clip straight onto the bones (every animated bone is written on each call)
function sampler(clip, b) {
  const items = [];
  for (const t of clip.tracks) { const i = t.name.indexOf('.'), bone = b[t.name.slice(9, i)], prop = t.name.slice(i + 1); if (bone && bone[prop] && bone[prop].fromArray) items.push([t.createInterpolant(), bone[prop]]); }
  return time => { const tt = ((time % clip.duration) + clip.duration) % clip.duration; for (const [it, target] of items) target.fromArray(it.evaluate(tt)); };
}
// where the scooter stands: a wide faint shade of the rider, a darker one below the deck, and dark spots where the wheels touch the ground. The plane is .8 by 1.9 m
let CONTACT = null; const contact = () => CONTACT || (CONTACT = TX.canvasTex(128, 304, (g, w, h) => { g.clearRect(0, 0, w, h); const X = x => (x / .8 + .5) * w, Z = z => (z / 1.9 + .5) * h;
  const soft = (x, z, rx, rz, a, hard) => { g.save(); g.translate(X(x), Z(z)); g.scale(rx / .8 * w, rz / 1.9 * h); const q = g.createRadialGradient(0, 0, hard, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.5, `rgba(0,0,0,${a * .5})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  soft(0, .02, .39, .93, .62, .05); soft(0, .02, .19, .7, .62, .3); for (const z of [-.53, .55]) soft(0, z, .1, .22, .92, .4); }, { repeat: 1 }));
const standing = () => { const m = new THREE.MeshBasicMaterial({ map: contact(), transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = min( diffuseColor.a * diffuse.g, .9 ) * vec4( 1., 1., 1., diffuse.r );').replace('#include <colorspace_fragment>', ''); }; m.customProgramCacheKey = () => 'standing'; return m; };   // kept in the alpha like js/shade.js's: the motion blur leaves it alone (its colour says r: whether so, not on polished ground, see js/shade.js; g: how dark: up in the air the wheels leave hardly a spot)
// turns a bone so that what it carries looks where it is told: yaw to the left, pitch forward, roll to the left, out of the directions bq (at rest every bone of the trunk looks straight back over them)
const _sq = new THREE.Quaternion(), _se = new THREE.Euler(), BACK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function stand(bone, bq, yaw, pitch, roll) { _sq.copy(bq).multiply(_q1.setFromEuler(_se.set(-pitch, yaw, roll, 'YXZ'))).multiply(BACK); bone.parent.getWorldQuaternion(_q3).invert(); bone.quaternion.copy(_q3.multiply(_sq)); bone.updateMatrixWorld(true); }
export class Rider {
  constructor() {
    this.root = new THREE.Group();
    this.scooter = makeScooter(); this.root.add(this.scooter);
    this.blob = blob(.8, 1.9, .02); this.blob.renderOrder = 1.5; this.blob.material = standing(); this.blob.material.userData.o = 1;   // the shade under the wheels: main.js keeps it on the ground
    const f = PPL.figure('rider'); f.mesh.frustumCulled = false;
    const m = f.root; this.model = m; this.root.add(m);
    m.rotation.y = Math.PI; // face down the road (-z)
    this.b = f.b; this.rest = {}; this.restP = {};
    for (const k in this.b) { this.rest[k] = this.b[k].quaternion.clone(); this.restP[k] = this.b[k].position.clone(); }
    this.body = new Body(); this.gy = null; this.t = 0; this.crouch = 0; this.lean = 0; this.pitch = 0; this.wt = 0;
    const d = this.dim = f.dim; this.s = RIDER_H / d.height; m.scale.setScalar(this.s);
    const sc = this.sc = this.scooter.userData.dims;
    // how high the figure's root rides: whatever the length of its legs, the knees keep the same bend on the deck
    this.seat = sc.foot - .184 * d.leg * this.s;
    // the toe joint from the ankle with the foot flat: how far ahead, how far down
    m.updateMatrixWorld(true); { const a = this.b.LeftFoot.getWorldPosition(V()), t = this.b.LeftToeBase.getWorldPosition(V()); this.toeF = Math.hypot(t.x - a.x, t.z - a.z); this.toeD = a.y - t.y; }
    this.hand = {}; for (const k of ['Left', 'Right']) this.hand[k] = this.b[k + 'Hand'].getWorldPosition(V()).distanceTo(this.b[k + 'HandMiddle1'].getWorldPosition(V()));   // wrist to knuckle
    // for hands and feet that have let go (js/airmoves.js): how long an arm and a leg are, how high the hips stand over the figure's root
    { const at = k => this.b[k].getWorldPosition(V()), l = (a, m, e) => at(a).distanceTo(at(m)) + at(m).distanceTo(at(e)); this.arm = l('LeftArm', 'LeftForeArm', 'LeftHand'); this.leg = l('LeftUpLeg', 'LeftLeg', 'LeftFoot'); this.hipY = at('Hips').y - m.getWorldPosition(V()).y; }
    this.walk = sampler(PPL.clip('walk'), this.b); this.jog = sampler(PPL.clip('run'), this.b); this.idle = sampler(PPL.clip('idle'), this.b);
  }
  // the body and the scooter as round limbs, for the shadow on the ground (js/shade.js): [from, to, radius] in the world
  limbs() {
    const b = this.b, s = this.s, e = o => o.matrixWorld.elements, out = this.lm || (this.lm = Array.from({ length: 15 }, () => new Float32Array(7))); this.root.updateMatrixWorld(true); let n = 0;
    const put = (a, c, r) => { const q = out[n++]; q[0] = a[12]; q[1] = a[13]; q[2] = a[14]; q[3] = c[12]; q[4] = c[13]; q[5] = c[14]; q[6] = r; return q; }, w = this.scooter.matrixWorld, p = V(), dk = (this.scooter.userData.deck || this.scooter).matrixWorld, own = (x0, y0, z0, x1, y1, z1, r, m = w) => { const q = out[n++]; p.set(x0, y0, z0).applyMatrix4(m); q[0] = p.x; q[1] = p.y; q[2] = p.z; p.set(x1, y1, z1).applyMatrix4(m); q[3] = p.x; q[4] = p.y; q[5] = p.z; q[6] = r; };
    put(e(b.Hips), e(b.Spine2), .122 * s); { const q = put(e(b.Head), e(b.HeadTop_End), .108 * s); for (let i = 0; i < 3; i++) { const m = (q[i] + q[i + 3]) / 2; q[i] += (m - q[i]) * .45; q[i + 3] += (m - q[i + 3]) * .45; } } { const q = put(e(b.Spine), e(b.Spine2), .1 * s), k = e(b.Spine1), l = .15 * s / Math.hypot(k[8], k[9], k[10]); for (const i of [0, 3]) { q[i] -= k[8] * l; q[i + 1] -= k[9] * l; q[i + 2] -= k[10] * l; } }   // hips to shoulders, head, the pack on the back
    for (const d of ['Left', 'Right']) { put(e(b[d + 'Arm']), e(b[d + 'ForeArm']), .062 * s); put(e(b[d + 'ForeArm']), e(b[d + 'HandMiddle1']), .046 * s); put(e(b[d + 'UpLeg']), e(b[d + 'Leg']), .085 * s); put(e(b[d + 'Leg']), e(b[d + 'ToeBase']), .062 * s); }
    const c = this.sc, [by, bz] = c.bar; own(0, .13, -.52, 0, .13, .56, .075, dk); own(0, by, bz, 0, .16, -.52, .03); own(-c.grip, by, bz, c.grip, by, bz, .024); own(0, .12, .5, 0, .12, .58, .115, dk); return out;   // the deck, the stem, the bar, the back wheel
  }
  reset() { const b = this.b; for (const k in this.rest) { b[k].quaternion.copy(this.rest[k]); b[k].position.copy(this.restP[k]); } }
  // somebody else on a scooter (js/rival.js): the same model in other clothes, on one of another colour
  static another() {
    const r = new Rider(), w = PPL.another(); if (w) { r.model.traverse(o => { if (o.isMesh) o.material = w.mat; }); r.wear = w.wear; }
    r.scooter.traverse(o => { if (!o.isMesh || !o.material.map || o.material.isMeshBasicMaterial) return; const m = o.material = o.material.clone(), t = r.scooter.userData.turn; if (t) { r.scooter.userData.turn = { ...t, uA: { value: 0 } }; whips(m, r.scooter.userData.turn); } const own = m.onBeforeCompile; m.onBeforeCompile = sh => { own(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuseColor.grb;'); }; m.customProgramCacheKey = () => 'scooter2'; });
    return r;
  }
  pose(dt, st) {
    // st: {lean, airborne, boost, crouch, ...}; low, give, sway, back, roll: what the body does by itself (js/saddle.js); am: how far it has let go of the scooter (js/airmoves.js)
    const b = this.b, am = st.am && st.am.on ? st.am : null; this.t += dt; this.gy = am && am.hw ? st.gy ?? 0 : null; if (this.foot) this.keep(); this.reset(); this.part(am);
    const sl = this.sl = (this.sl || 0) + ((st.slide || 0) - (this.sl || 0)) * Math.min(1, dt * 14);   // -1..1: sliding round a corner to the left or the right: low, the foot on that side out over the ground
    const crouchT = Math.min(.36 + (st.tuck || 0) * .3 + (st.squash || 0) * .22 + Math.abs(sl) * .12, st.crouch + (st.squash || 0) * .16 + Math.abs(sl) * .2 + (st.boost ? .08 : 0));   // however much comes together the head stays over the bars: lower, and from behind they seem to hold their ears
    this.crouch += (crouchT - this.crouch) * Math.min(1, dt * 10);
    const sc = this.sc, [zf, zr] = sc.feet, [by, bz] = sc.bar, gx = sc.grip, W = p => this.scooter.localToWorld(p), ank = this.dim.ankle * this.s, dk = am && (am.whip || am.bar) && this.scooter.userData.deck, D = dk ? p => dk.localToWorld(p) : W, over = st.over ?? st.lean, tip = st.tip ?? st.lean, q = Math.abs(sl);   // over: how far the scooter leans over the ground beside it, tip: over the level (left positive, as the root turns)
    const tk = this.tuck = (this.tuck || 0) + ((st.tuck || 0) - (this.tuck || 0)) * Math.min(1, dt * 12);   // tk: drawn up small for a turn
    const up = am ? am.up : 0, U = Math.max(0, up), bend = this.crouch * (1 - .8 * U), low = (st.low || 0) * (1 - q) * (1 - U), fast = st.boost ? 1 - U : 0, fold = (st.fold || 0) * (am ? .3 : 1) * (1 - tk), draw = Math.max(0, fold), look = (st.look || 0) * (1 - U);   // fold, draw: in the air, the knees drawn up (more than 0) or the legs stretched; up: standing up out of the crouch; low: tucked down behind the bars
    const k = clamp(-st.lean / .5, -1.2, 1.2) * (1 - q), a = Math.abs(k), push = st.push || 0, lead = this.over(dt, k) * (am ? .4 : 1) * (1 - q), swing = Math.abs(lead);   // k: carving, -1 left .. 1 right; lead: on the way over from one side to the other, and how briskly
    this.st = q > .6 ? (this.st || 0) + dt : 0; const skim = am || q < .3 ? 0 : (st.skim || 0) * smooth(clamp((this.st - .06) / .16, 0, 1)) * (1 - smooth(clamp((this.st - .5) / .34, 0, 1)));   // the inner hand down to the road beside the wheel, the whole body hangs off to that side for it: once a corner, then they come up out of it
    const brk = (st.brake || 0) * (1 - U) * (1 - q), go = (st.drive || 0) * (1 - U), rail = this.rail = (this.rail || 0) + ((st.rail || 0) - (this.rail || 0)) * Math.min(1, dt * 9), on = Math.abs(rail), wave = on * Math.sin(this.t * 3.1), wait = this.wait = (this.wait || 0) + ((st.wait || 0) - (this.wait || 0)) * Math.min(1, dt * 9);   // brake, drive: 0..1 how hard; rail: -1..1 across a rail, the scooter's nose to the left or right of the way; wave: finding their balance there, slowly; wait: standing still before the off, a foot down beside the deck, the weight on it
    /* Where hips, chest and head want to be. They stand upright and square to the road, the shoulders level: hips, chest and head are each turned to a place of their own
       (yaw: left, pitch: forward, roll: left, out of the scooter's frame), the back curves from the one to the other. Round a bend the hips go in and down, the chest stays more
       upright than the scooter, the eyes level and where the way goes. Thrown over from one side to the other the hips and the eyes go first, the chest is turned and tipped against them
       and follows, and between the two they come up off their knees for a moment. Braking sends the hips back and down, the chest hardly further over the bar: it is that which makes the arms long. None of it is there at once (Body) */
    const pit = (.07 + bend * .66 + fast * .1 + low * .13 + (st.back || 0) * .5 + a * .06 + q * .16 + tk * .1 + fold * .13 + brk * .04 + go * .24 + on * .1 + (st.load || 0) * .2) * (1 - U) - Math.min(0, up) * .7, B = this.body.go(dt, [
      k * .1 + lead * .07 + sl * (.03 + skim * .05) + wave * .035 + wait * .1, -bend * .34 - low * .025 - a * .075 + swing * .035 - q * DIP - skim * .05 - (fold > 0 ? .17 : .05) * fold - brk * .175 - go * .05 - on * .07 - wait * .185, draw * .05 + bend * .17 + low * .05 + q * .05 + (st.back || 0),
      -.16 * (1 - q) - k * .2 - lead * .16 - sl * .3 + push * -.1 - rail * .12, pit * .6 + bend * .1, tip * .13 - lead * .1 - sl * skim * .3 + (am ? am.sid * -.35 : 0) - wave * .05 - wait * .07,
      -k * .24 + lead * .2 - sl * .24 - rail * .24 + (am ? am.tw : 0), pit + (st.bow || 0) * .3 - (am ? am.arc : 0), -tip * (.36 - .06 * q) + lead * .12 - sl * skim * .62 + (st.roll || 0) + (am ? am.sid : 0) + wave * .09 + wait * .05,
      -k * .42 - lead * .2 - sl * .5 - rail * .3 + (am ? am.hd + am.tw * .6 : 0) + wait * Math.sin(this.t * .9) * .22, .07 + bend * .16 + low * .04 + look * .2 + brk * .06 - (am ? am.hp + am.arc * .3 : 0), -tip * (.74 + .04 * q) + (am ? am.sid * .3 : 0)]);
    const mp = this.model.position.set((st.sway || 0) + B[0], this.seat + TALL + B[1] - (st.give || 0), sc.hip + B[2]);
    this.model.rotation.set(0, Math.PI, 0); const bq = this.bq || (this.bq = Q()); bq.identity();
    if (am) {   // the body away from its place, turned about the hips
      const hy = mp.y + this.hipY; if (am.pit || am.yaw || am.rol) { const h = V(mp.x, mp.y + this.hipY, mp.z); bq.setFromEuler(new THREE.Euler(am.pit, am.yaw, am.rol, 'YXZ')); mp.sub(h).applyQuaternion(bq).add(h); this.model.quaternion.premultiply(bq); }
      mp.x += am.px; mp.y += am.py; mp.z += am.pz; if (am.hw) mp.y += (am.h - hy) * am.hw;   // h: the hips so high over the ground, whatever they stood on (a fall)
    }
    // the scooter shaken under them (more roll than their lean: a knock, a rail): the legs and the arms take it, the body stays where it was
    const jolt = st.tip === undefined || am && am.hw ? 0 : clamp(this.root.rotation.z - st.tip, -.3, .3) * .85; if (jolt) { const j = Q().setFromAxisAngle(V(0, 0, 1), -jolt); mp.applyQuaternion(j); this.model.quaternion.premultiply(j); bq.premultiply(j); }
    this.root.updateMatrixWorld(true); bq.premultiply(this.root.getWorldQuaternion(Q()));   // from now on: from the body's own directions to the world's
    this.trunk(B, (st.nod || 0) * .4);
    // legs: front foot forward on the deck, rear foot back
    const fy = sc.foot + ank, fl = am ? am.fl : 0, fr = am ? am.fr : 0;
    const ol = Math.max(0, -sl), or = Math.max(0, sl), rise = Math.tan(clamp(sl ? -Math.sign(sl) * over : Math.abs(over), -.2, .8)), out = (x, o, z) => [x + Math.sign(o) * (.6 + skim * .06) * Math.abs(o), fy + (ank + .012 - fy) * Math.abs(o) + Math.abs(x + Math.sign(o) * (.6 + skim * .06)) * rise * Math.abs(o), z], F = out(-.035, -ol, zf - ol * (.2 + skim * .06)), A = out(.05, or, zr - or * (.46 + skim * .06)); if (wait > .001) { A[0] += (.28 - A[0]) * wait; A[1] += (ank - A[1]) * wait + Math.sin(Math.PI * wait) * .05; A[2] += (zr - .1 - A[2]) * wait; }   // sliding, the inner foot goes over the ground beside the wheel, which is that much higher beside a leaning scooter
    // soles flat on the deck: the toe joint goes where it sits from the ankle at rest, along the way the foot points; a foot that has let go hangs from its shin
    const leg = (k, on, knee, hx, hz, off, x, y, z) => {
      const hip = b[k + 'UpLeg'], foot = b[k + 'Foot'], to = D(V(...on)), pole = D(V(...knee));   // D: the deck, wherever it has been swung to: a sole on it goes with it
      if (off) { const h = hip.getWorldPosition(V()), free = V(x, y, z).multiplyScalar(this.leg).applyQuaternion(bq).add(h); if (st.wheels || am.hw) { this.root.worldToLocal(free); free.y = Math.max(free.y, ank + Math.abs(free.x) * rise); this.root.localToWorld(free); } to.lerp(free, off); pole.lerp(V(x * .6 + (k === 'Left' ? -.12 : .12), y * .4 + .25, -1).applyQuaternion(bq).add(h), off); }
      twoBone(hip, b[k + 'Leg'], foot, to, pole); if (off) rotWorld(foot, V(1, 0, 0).applyQuaternion(bq), -.5 * off * (1 - (am.sole || 0))); if (off >= 1) return; const q = off ? foot.quaternion.clone() : null, l = Math.hypot(hx, hz);
      aim(foot, b[k + 'ToeBase'], D(V(on[0] + hx / l * this.toeF, on[1] - this.toeD, on[2] + hz / l * this.toeF))); if (off) { foot.quaternion.slerp(q, off); foot.updateMatrixWorld(true); }
    };
    const wide = .16 + a * .1 + brk * .3 + (st.bow || 0) * .5 + on * .35 + draw * .2, inL = Math.max(0, -k), inR = Math.max(0, k);   // the knees: a little apart, wider the deeper they sink; round a bend the inner one opens into it, the outer one presses after it
    leg('Left', F, [-.12 - wide - ol * .7 - inL * .75 + inR * .42, .9, -1.2], -.01 - ol * .1, -.22, fl, am && am.flx, am && am.fly, am && am.flz);
    leg('Right', A, [.24 + wide + or * .7 + inR * .75 - inL * .42, .9, -1.0], .1 + or * .08, -.17, fr, am && am.frx, am && am.fry, am && am.frz);
    // hands on grips
    let hl = am ? am.hl : 0, hr = am ? am.hr : 0, gl = null, gr = null;
    if (skim > .01 || this.dab > .01) {   // straight down from the shoulder to the road, the fingertips on it, if it can reach
      const g = Math.sign(sl) || 1, h = b[(g < 0 ? 'Left' : 'Right') + 'Arm'].getWorldPosition(V()), s = this.root.worldToLocal(h.clone()), nx = Math.sin(over), ny = Math.cos(over), high = s.x * nx + s.y * ny - .15, w = this.dab = (this.dab || 0) + (skim * smooth(clamp((1.3 - high / this.arm) / .24, 0, 1)) - (this.dab || 0)) * Math.min(1, dt * 11);
      const to = this.root.localToWorld(V(s.x - nx * high, s.y - ny * high, s.z + .1)).sub(h).divideScalar(this.arm).applyQuaternion(Q().copy(bq).invert()); if (am) this.dab = 0; else if (g < 0) hl = w, gl = to; else hr = w, gr = to;
    }
    // a hand that is off the bar and has hold of the deck by its tail
    if (am) for (const [k, g, h] of [['Left', -1, am.hld], ['Right', 1, am.hrd]]) if (h > 0) { const t = V(am[g < 0 ? 'hlx' : 'hrx'], am[g < 0 ? 'hly' : 'hry'], am[g < 0 ? 'hlz' : 'hrz']).lerp(D(V(g * TAIL[0], sc.foot + TAIL[1], TAIL[2])).sub(b[k + 'Arm'].getWorldPosition(V())).divideScalar(this.arm).applyQuaternion(Q().copy(bq).invert()), h); if (g < 0) gl = t; else gr = t; }
    // elbows down beside the ribs; a landing spreads them
    if (this.dim.grip) { const out = .3 + bend * .5 + (st.bow || 0) * .3, dn = .86 - (st.bow || 0) * .3; this.hold('Left', -gx, V(-out - Math.max(0, k + sl) * .35, dn + Math.max(0, k + sl) * .3, .42), hl, hl && (gl || V(am.hlx, am.hly, am.hlz))); this.hold('Right', gx, V(out + Math.max(0, -k - sl) * .35, dn + Math.max(0, -k - sl) * .3, .42), hr, hr && (gr || V(am.hrx, am.hry, am.hrz))); return this.settle(dt); }
    twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, W(V(.04 - gx, by + .015, bz + .015)), W(V(-.7, .9, .2)));
    twoBone(b.RightArm, b.RightForeArm, b.RightHand, W(V(gx - .04, by + .015, bz + .015)), W(V(.7, .9, .2)));
    aim(b.LeftHand, b.LeftHandMiddle1, W(V(-gx - .06, by - .02, bz - .03)));
    aim(b.RightHand, b.RightHandMiddle1, W(V(gx + .06, by - .02, bz - .03))); this.settle(dt);
  }
  // how briskly they are going over from one side to the other (-1..1, to the right positive), out of where the lean stands: the speed of something that runs close after it
  over(dt, k) { if (dt > 0) { const w = 24; this.kv = ((this.kv || 0) + w * w * (k - (this.kx ?? (this.kx = k))) * dt) / (1 + 2 * w * dt + w * w * dt * dt); this.kx += this.kv * dt; } return Math.tanh((this.kv || 0) * .1); }
  // the back curved from the hips over the chest to the head (B: js/saddle.js Body)
  trunk(B, nod = 0) {
    const b = this.b, bq = this.bq, mix = (n, i, j, t) => stand(b[n], bq, B[i] + (B[j] - B[i]) * t, B[i + 1] + (B[j + 1] - B[i + 1]) * t, B[i + 2] + (B[j + 2] - B[i + 2]) * t);
    mix('Hips', 3, 6, 0); mix('Spine', 3, 6, .36); mix('Spine1', 3, 6, .72); mix('Spine2', 3, 6, 1); mix('Neck', 6, 9, .45); stand(b.Head, bq, B[9], B[10] + Math.sin(this.t * 1.3) * .02 + nod, B[11]);
  }
  // the scooter where it is by itself, away from under the rider (am: js/airmoves.js), or back in its place
  part(am) {
    const s = this.scooter, w = am ? am.whip : 0; if (s.userData.whip) s.userData.whip(am ? w - am.bar : 0); this.still = am && am.bar ? s.userData.deck : null;   // still: what has not turned while the bar has: the elbows stay on their own side
    if (!am) { if (this.off) { this.off = 0; this.upright(); } return; }
    this.off = 1; s.position.set(am.sx, am.sy, am.sz); s.rotation.set(am.sp + am.man, am.sw, am.sr, 'YXZ'); if (am.man) { const [y, z] = HUB, c = Math.cos(am.man), n = Math.sin(am.man); s.position.y += y - y * c + z * n; s.position.z += z - z * c - y * n; }   // the front wheel up: about the rear one's hub
    if (am.bar && s.userData.turn) { const t = s.userData.turn, q = Q().setFromAxisAngle(t.uN.value, am.bar), o = t.uP.value.clone().sub(t.uP.value.clone().applyQuaternion(q)).applyQuaternion(s.quaternion); s.position.add(o); s.quaternion.multiply(q); }   // the bar turned by itself: all of it goes round the stem, and the deck as far back
  }
  // from walking beside the scooter to riding it, or off it (t s): the pose just drawn is remembered, and left over the next fifth of a second
  keep(t = .2) { const k = this.was || (this.was = { q: {}, p: V(), r: Q(), h: V() }), b = this.b; this.foot = 0; for (const n in b) (k.q[n] || (k.q[n] = Q())).copy(b[n].quaternion); k.h.copy(b.Hips.position); k.p.copy(this.model.position); k.r.copy(this.model.quaternion); this.fd = this.ft = t; }
  settle(dt) {
    if (!(this.fd > 0)) return 0; this.fd -= dt; const e = clamp(this.fd / this.ft, 0, 1), s = e * e * (3 - 2 * e), k = this.was, b = this.b; if (!s) return 0;
    for (const n in b) b[n].quaternion.slerp(k.q[n], s); b.Hips.position.lerp(k.h, s); this.model.position.lerp(k.p, s); this.model.quaternion.slerp(k.r, s); this.root.updateMatrixWorld(true); return s;
  }
  // trunk and limbs of a body that has let go of everything (am: js/ride.js flyPose), however it is turned and wherever it hangs; first: out of the pose it was in, over the next moment. gy: the ground under it
  free(dt, am, first, gy = null) {
    if (first) { this.keep(.1); this.body.rest(); } const b = this.b, bq = this.bq || (this.bq = Q()); this.reset(); this.gy = gy; this.model.updateWorldMatrix(true, true); this.model.getWorldQuaternion(bq).multiply(_q2.copy(BACK).invert());
    this.trunk(this.body.go(dt, [0, 0, 0, 0, 0, am.sid * -.35, am.tw, -am.arc, am.sid, am.hd + am.tw * .6, .07 - am.hp - am.arc * .3, am.sid * .3]));
    for (const [k, x, y, z] of [['Left', am.flx, am.fly, am.flz], ['Right', am.frx, am.fry, am.frz]]) { const hip = b[k + 'UpLeg'], h = hip.getWorldPosition(V()); twoBone(hip, b[k + 'Leg'], b[k + 'Foot'], V(x, y, z).multiplyScalar(this.leg).applyQuaternion(bq).add(h), V(x * .6 + (k === 'Left' ? -.12 : .12), y * .4 + .25, -1).applyQuaternion(bq).add(h)); rotWorld(b[k + 'Foot'], V(1, 0, 0).applyQuaternion(bq), -.5); }
    this.hold('Left', 0, V(), 1, V(am.hlx, am.hly, am.hlz)); this.hold('Right', 0, V(), 1, V(am.hrx, am.hry, am.hrz));
    if (this.fd > 0) { this.fd -= dt; const s = smooth(clamp(this.fd / this.ft, 0, 1)), k = this.was; for (const n in b) b[n].quaternion.slerp(k.q[n], s); b.Hips.position.lerp(k.h, s); } this.root.updateMatrixWorld(true);
  }
  // in a fall (js/ride.js fallPose), after pose() has drawn it: nothing reaches under the ground at gy, and what they have come down on lies on it. dn: 0..1 how far it is the ground that holds them up
  settleOn(gy, dn = 0) {
    const b = this.b, m = this.model; this.root.updateMatrixWorld(true); let low = Infinity; for (const n in b) { const y = b[n].getWorldPosition(_t).y - gy - (n.startsWith('Head') ? .12 : THICK[n] || .05); if (y < low) low = y; }
    m.position.y -= low < 0 ? low : low * dn; this.root.updateMatrixWorld(true);
  }
  // a hand from wherever it is now to the grip at x: off 1 there, 0 on the grip
  reach(side, x, pole, off) { const b = this.b; this.hold(side, x, pole, off, b[side + 'Hand'].getWorldPosition(V()).sub(b[side + 'Arm'].getWorldPosition(V())).divideScalar(this.arm).applyQuaternion(Q().copy(this.bq || Q()).invert())); this.root.updateMatrixWorld(true); }
  upright() { this.scooter.position.set(0, 0, 0); this.scooter.rotation.set(0, 0, 0); this.scooter.userData.whip?.(0); }
  // a hand with modelled fingers closes over the handlebar at x: the bar lies under the palm in the hollow of the fingers,
  // the wrist behind it. grip = where that hollow is from the middle knuckle (how far back, how far off the palm) and how
  // much the hand tips down
  // off: how far it has let go, to: where it goes then, from the shoulder, in lengths of the arm
  hold(side, x, pole, off = 0, to) {
    const b = this.b, [u, d, tip] = this.dim.grip, s = this.s, c = Math.cos(tip), n = Math.sin(tip);
    const along = V(0, -n, -c), palm = V(0, -c, n), wrist = V(x, this.sc.bar[0], this.sc.bar[1]).addScaledVector(along, u * s - this.hand[side]).addScaledVector(palm, -d * s);
    this.scooter.localToWorld(wrist); (this.still || this.scooter).localToWorld(pole); const hand = b[side + 'Hand'];
    if (off) { const h = b[side + 'Arm'].getWorldPosition(V()), g = side === 'Left' ? -1 : 1; pole.lerp(V(to.x * .5 + g * .45, to.y * .5 - .35, to.z * .5 + .3).applyQuaternion(this.bq).add(h), off); wrist.lerp(to.multiplyScalar(this.arm).applyQuaternion(this.bq).add(h), off); if (this.gy !== null && wrist.y < this.gy + .07) wrist.y = this.gy + .07; }   // gy: the ground they have fallen on, which holds a hand
    // the collar bone goes with the arm: up and forward with a hand held high or far ahead, a little down as it hangs
    { const c = b[side + 'Shoulder'], g = side === 'Left' ? 1 : -1, d = wrist.clone().sub(b[side + 'Arm'].getWorldPosition(V())).applyQuaternion(Q().copy(this.bq || Q()).invert()).divideScalar(this.arm); rotWorld(c, V(0, 0, 1).applyQuaternion(this.bq || Q()), -g * clamp(d.y * .4 - .05, -.16, .42)); rotWorld(c, V(0, 1, 0).applyQuaternion(this.bq || Q()), -g * clamp(-d.z * .3, -.15, .25)); }
    twoBone(b[side + 'Arm'], b[side + 'ForeArm'], hand, wrist, pole); if (off >= 1) return;
    const q = this.scooter.getWorldQuaternion(Q()), loose = off ? hand.quaternion.clone() : null;
    frame(hand, V(side === 'Left' ? 1 : -1, 0, 0), V(0, -1, 0), along.applyQuaternion(q), palm.applyQuaternion(q)); if (off) { hand.quaternion.slerp(loose, off); hand.updateMatrixWorld(true); }
  }
  // on foot, the scooter left behind (the coffee run, js/coffeerun.js): the walk cycle at speed, standing still below it
  // hand: where the right hand reaches (a world point, e.g. a cup held out in front), or none
  footPose(dt, speed, hand) {
    this.reset();
    if (speed > .05) { this.wt += dt * clamp(speed / 1.4, .3, 1.6); this.walk(this.wt); } else { this.it = (this.it || 0) + dt; this.idle(this.it); }
    this.model.position.set(0, 0, 0); this.model.rotation.set(0, Math.PI, 0); this.root.updateMatrixWorld(true);
    if (hand) { const b = this.b; twoBone(b.RightArm, b.RightForeArm, b.RightHand, hand, this.root.localToWorld(V(.55, .8, .45))); this.root.updateMatrixWorld(true); }
  }
  // walking beside the scooter: walk cycle on the body, right hand pushing the handlebar (two-bone IK). Coming off it they hop down to its left in a
  // third of a second and run along with it, leaning back against it, until it is no faster than a walk (ride: from riding, not in a building). True as the feet come down
  walkPose(dt, speed, ride) {
    const b = this.b; if (ride && !this.foot) { this.keep(.35); this.wt = .3; } const was = this.fd, run = ride ? smooth(clamp((speed - 2.2) / 1.8, 0, 1)) : 0, back = clamp((speed - 2.6) / 17, 0, .32);
    if (speed > .05) this.wt += dt * (clamp(speed / 1.37, .3, 1.7) * (1 - run) + clamp(speed / 2.8, .9, 1.9) * WALK / RUN * run);   // one clock for both: the same foot is down in either. As fast as the ground goes by under it (measured: the foot that is down goes with the road, up to 5 m/s)
    this.part(null); this.foot = 1; this.reset(); this.walk(this.wt);
    if (run) { const k = this.w2 || (this.w2 = {}); for (const n in b) (k[n] || (k[n] = Q())).copy(b[n].quaternion); const h = b.Hips.position.clone(); this.reset(); this.jog(this.wt * RUN / WALK); for (const n in b) b[n].quaternion.slerp(k[n], 1 - run); b.Hips.position.lerp(h, 1 - run); }
    const [by, bz] = this.sc.bar, gx = this.sc.grip;
    this.model.position.set(-.53, 0, bz + .28 - back * .95); this.model.rotation.set(back, Math.PI, 0);   // beside the deck, just behind the handlebar; leaning back against it their feet go ahead, the shoulders stay where the arm reaches the bar
    this.root.updateMatrixWorld(true); { let low = 0; for (const n of FEET) low = Math.min(low, this.root.worldToLocal(b[n].getWorldPosition(_t)).y - (n.endsWith('Foot') ? .1 : .028)); this.model.position.y -= low; if (low) this.root.updateMatrixWorld(true); }   // leaning back, the foot behind would go into the road
    const s = this.settle(dt); if (s) { this.model.position.y += Math.sin(Math.PI * clamp(this.fd / this.ft, 0, 1)) * .1; this.root.updateMatrixWorld(true); }
    const W = p => this.scooter.localToWorld(p), down = was > 0 && this.fd <= 0;
    if (this.dim.grip) { s ? this.reach('Right', .02 - gx, V(.2, .7, .4), s) : this.hold('Right', .02 - gx, V(.2, .7, .4)); return down; }
    twoBone(b.RightArm, b.RightForeArm, b.RightHand, W(V(.07 - gx, by + .015, bz + .015)), W(V(.2, .7, .4)));
    aim(b.RightHand, b.RightHandMiddle1, W(V(.17 - gx, by - .02, bz - .03)));
  }
}
const FEET = ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase'], THICK = { Hips: .11, Spine: .11, Spine1: .12, Spine2: .13, LeftUpLeg: .08, RightUpLeg: .08 };   // the flesh, and the pack, round a joint (m)
const RIDER_H = 1.7, HUB = [.13, .55], TALL = .07, DIP = .18, WALK = .97, RUN = .7, TAIL = [.05, .02, .5];   // TAIL: where a hand takes the deck (to its side, over the soles, back); TALL: how much higher than on well bent knees they stand; DIP: how far they go down for a slide

/* ---------- people on the street: office workers, shoppers, park walkers, joggers ---------- */
// kind: 'office' | 'casual' | 'park' | 'jog' | 'staff' | 'any' ; returns a group that faces +z
export function person(kind = 'any', clipName = 'walk') {
  const f = PPL.figure(kind), g = new THREE.Group(); f.root.scale.setScalar(f.tall); g.add(f.root); g.add(blob(.9, .9));
  const mixer = new THREE.AnimationMixer(f.root); let cur = clipName, act = mixer.clipAction(PPL.clip(clipName)); act.play(); act.time = Math.random() * act.getClip().duration;
  g.userData.mixer = mixer; g.userData.bones = f.b; g.userData.fig = f;
  g.userData.play = name => { if (name === cur) return; cur = name; const nx = mixer.clipAction(PPL.clip(name)); nx.reset().play(); nx.crossFadeFrom(act, .3, false); act = nx; };
  g.userData.gait = (v, dt) => { const [name, k] = gait(v, f.tall, cur); if (name !== cur) { const u = act.time / act.getClip().duration; g.userData.play(name); if (name !== 'idle') act.time = u * act.getClip().duration; } act.timeScale = k; mixer.update(dt); };   // on their feet at v m/s: their steps as long as the ground they cover (js/carry.js)
  g.userData.free = () => f.mesh.skeleton.dispose();
  mixer.update(0);   // in the pose from the first frame they are drawn, whether the ride runs or not (no arms held straight out)
  if (f.carry) { const hold = PPL.hang(), up = mixer.update.bind(mixer); mixer.update = dt => { up(dt); if (dt > 0) for (const [bn, q] of hold) f.b[bn].quaternion.slerp(q, .72); return mixer; }; }
  return g;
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
  const B = BODY[t], N = 76, Mr = 52, pos = [], col = [], uv = [], idx = [];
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
const PLATES = Array.from({ length: 24 }, () => `${Math.floor(rnd(10, 399))}${pick(['가', '나', '다', '라', '마', '거', '너', '더', '러', '머', '버', '서', '어', '저', '고', '노', '도', '로', '모', '보', '소', '오', '조', '구', '누', '두', '루', '무', '부', '수', '우', '주', '하', '허', '호'])} ${Math.floor(rnd(1000, 9999))}`);
// taxis and buses carry people for hire: their plates are yellow, with the letters kept for that
const WORK_PLATES = Array.from({ length: 16 }, () => `${Math.floor(rnd(10, 99))}${pick(['바', '사', '아', '자'])} ${Math.floor(rnd(1000, 9999))}`);
// The buses. One model came in, painted red; the others are the same bus in another paint (repaint, below) and another size.
// low, band, top: the paint up to y[0], from there to y[1], and above (sRGB); size: across, up, along; name: lettered on it
export const BUSES = {
  red: { routes: ['P-12', '0815', 'P-07', '0426', 'P-31'] },                                                                            // the red express to Seoul
  city: { routes: ['0112', '0135', '0127', '0158', '0143'], name: '시내', low: 0x1f8a4c, band: 0xf2f3ee, top: 0x1f8a4c, letter: 0xffffff, y: [1.02, 1.3] },          // 경기도의 시내버스: green
  seat: { routes: ['0230', '0217', '0255', '0248'], name: '좌석', low: 0x2158a8, band: 0xf2f3ee, top: 0x2158a8, letter: 0xffffff, y: [1.02, 1.3] },               // 좌석버스: blue
  village: { routes: ['V-1', 'V-2', 'V-5', 'V-8'], name: '마을', low: 0xf0b323, band: 0x2f8f4e, top: 0xf6f3e6, letter: 0x1f6b3a, y: [1.1, 1.24], size: [.88, .86, .68], wheel: .84 }   // 마을버스: small and yellow
};
const css = x => '#' + x.toString(16).padStart(6, '0');
// which bus comes along, from a number 0..1
export const busKind = u => u < .3 ? 'red' : u < .55 ? 'city' : u < .72 ? 'seat' : 'village';
// the lit box on a taxi's roof, its middle at (x, y, z)
function taxiSign(x, y, z) {
  const sign = mesh(G('taxisign', () => new RoundedBoxGeometry(.7, .22, .28, 2, .05)), MAT1('taxisign', () => new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffd040, emissiveIntensity: .6 })), x, y, z);
  const tl = labelMesh('TAXI', .6, .17, '#ffd23f', '#1a1a1a', null, true); tl.position.set(0, 0, .145); sign.add(tl);
  const tl2 = tl.clone(); tl2.rotation.y = Math.PI; tl2.position.z = -.145; sign.add(tl2);
  return sign;
}

/* ---------- the taxi and the bus as modelled outside the game (tools/props); drawn up in code (car, bus) if they cannot be had ---------- */
// userData.prop in the file says where the lamps, the plates and the signs are (metres; the vehicle faces -z, the ground at y 0),
// and each wheel is a mesh of its own on a pivot at its axle. What is added here is what the code car and bus carry, under the
// same names, so the game treats both alike: wheels, head (flares), tailF, blink, beam, len, w
function modelVehicle(a, kind, route, coat, line) {
  const src = a.gltf.scene.getObjectByName(kind), isBus = kind === 'bus', B = isBus && BUSES[line] || {}, [kx, ky, kz] = B.size || [1, 1, 1];
  const p = B.size ? resized(src.userData.prop, kx, ky, kz) : src.userData.prop;
  const mat = coat ? paintMat(a, kind, coat, p.white) : B.low != null ? repaint(a, line, src.getObjectByName('body'), ky) : MAT1('model' + kind, () => new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughnessMap: a.ormMap, metalnessMap: a.ormMap, roughness: 1, metalness: 1 }));
  const g = new THREE.Group(); g.userData.kind = isBus ? 'bus' : 'car';
  g.userData.baked = 1;   // one mesh already, and its positions are quantized: merging would rewrite them
  const copy = (s, to, shadow = true) => { s.geometry.userData.shared = 1; const m = new THREE.Mesh(s.geometry, mat); m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.scale.copy(s.scale); m.castShadow = shadow; m.receiveShadow = true; to.add(m); return m; };
  { const b = copy(src.getObjectByName('body'), g), k = new THREE.Vector3(kx, ky, kz); b.scale.multiply(k); b.position.multiply(k); }
  // on a phone the wheels cast no shadow (the body's covers theirs nearly all day): fewer draws in the shadow pass
  const wheels = [];
  for (let k = 0; ; k++) { const pv = src.getObjectByName('wheel' + k); if (!pv) break; const w = new THREE.Group(); w.position.copy(pv.position); if (B.size) { w.position.set(pv.position.x * kx, pv.position.y * B.wheel, pv.position.z * kz); w.scale.setScalar(B.wheel); } copy(pv.children[0], w, !!a.hd); g.add(w); wheels.push(w); }
  g.userData.wheels = wheels;
  // the lamps: the glow at night over the model's own; a tail lamp given a size is drawn too (the bus's came out the colour of its body)
  const [hx, hy, hz] = p.head, [tx, ty, tz, tw, th] = p.tail, hf = [], tf = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Sprite(M.flare); f.scale.setScalar(isBus ? 2 : 1.6); f.position.set(s * hx, hy, hz - (isBus ? .15 : .05)); g.add(f); hf.push(f);
    const r = new THREE.Sprite(M.redFlare); r.scale.setScalar(isBus ? 1.2 : 1.1); r.position.set(s * tx, ty, tz + (isBus ? .15 : .05)); g.add(r); tf.push(r);
    if (tw) { const l = mesh(G('mvTail', () => new THREE.PlaneGeometry(1, 1)), M.tailDim, s * tx, ty, tz + .012, false, false); l.scale.set(tw, th, 1); g.add(l); }
  }
  g.userData.head = hf; g.userData.tailF = tf;
  // blinkers (a taxi's, for its lane changes): left then right, as on the code car
  const bl = []; if (p.blink) for (const s of [-1, 1]) { const b = mesh(G('blinkl', () => new THREE.BoxGeometry(.1, .07, .08)), M.amber, s * p.blink[0], p.blink[1], p.blink[2], false, false); b.visible = false; g.add(b); bl.push(b); }
  g.userData.blink = bl;
  const beam = new THREE.Mesh(G('beam', () => new THREE.PlaneGeometry(4, 12).rotateX(-Math.PI / 2)), M.beam); beam.position.set(0, .06, -p.length / 2 - 6); g.add(beam); g.userData.beam = beam;
  // a flat thing laid on the surface: q = [x, y, z, w, h, ny, nz], (0, ny, nz) the way the surface faces there
  const lay = (m, q, out = .006) => { const [x, y, z, , , ny, nz] = q; m.position.set(x, y + ny * out, z + nz * out); m.lookAt(m.position.x, m.position.y + ny, m.position.z + nz); g.add(m); };
  // a taxi's and a bus's plates are yellow (for hire); a private car's white
  const num = pick(coat ? PLATES : WORK_PLATES);
  for (const q of [p.plate, p.fplate]) if (q) lay(labelMesh(num, q[3], q[4], coat ? '#f4f4f2' : '#f2c230', '#111', null), q);
  if (p.sign) g.add(taxiSign(p.sign[0], p.sign[1], p.sign[2]));
  if (isBus) {
    const led = busLed(route);
    for (const q of [p.led, p.rled]) if (q) lay(new THREE.Mesh(G('mvLed' + q[3] + 'x' + q[4], () => new THREE.PlaneGeometry(q[3], q[4])), led), q, .012);
    if (p.sled) { const [x, y, z, w, h] = p.sled, m = new THREE.Mesh(G('mvLed' + w + 'x' + h, () => new THREE.PlaneGeometry(w, h)), led); m.position.set(x + .012, y, z); m.rotation.y = Math.PI / 2; g.add(m); }
    if (B.name) { const m = labelMesh(B.name + '버스', 1.05, .26, css(B.top), css(B.letter), null); lay(m, [0, B.y[1] + .34, p.length * .4917, 1, 1, 0, 1], 0); }   // lettered on the back, over the plate
    // the light in its windows at night, laid just outside the glass (the model's windows are solid)
    if (p.glow) { const [y0, y1, z0, z1, xr, xl] = p.glow;
      for (const [x, s] of [[xr, 1], [xl, -1]]) { const m = new THREE.Mesh(G('mvGlow', () => new THREE.PlaneGeometry(1, 1)), busGlow()); m.scale.set(z1 - z0, y1 - y0, 1); m.position.set(x + s * .015, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.y = s * Math.PI / 2; g.add(m); } }
  }
  g.add(blob(p.body + (isBus ? 1.4 : 1.1), p.length + (isBus ? 1.6 : 1.4)));
  g.userData.len = p.length; g.userData.w = p.body;
  if (isBus) { g.userData.h = p.height; g.userData.bus = line; }
  if (coat) g.userData.h = p.height - .05;   // what can be jumped: a private car as tall as its model (the roof's curve gives a little)
  return g;
}

// the places on a vehicle (userData.prop) on one stretched by kx, ky, kz; the plates and signs keep their own size
function resized(p, kx, ky, kz) {
  const at = q => q && [q[0] * kx, q[1] * ky, q[2] * kz, ...q.slice(3)], [y0, y1, z0, z1, xr, xl] = p.glow;
  return { ...p, height: p.height * ky, length: p.length * kz, width: p.width * kx, body: p.body * kx, head: at(p.head), tail: at(p.tail), plate: at(p.plate), fplate: at(p.fplate), led: at(p.led), rled: at(p.rled), sled: at(p.sled), glow: [y0 * ky, y1 * ky, z0 * kz, z1 * kz, xr * kx, xl * kx] };
}
// The bus in another paint: what is red on its picture (its paint, and nothing else on it is) takes the line's colours by height,
// keeping the picture's light and dark. body: the mesh that carries the paint, whose own place and size give the height in metres
function repaint(a, line, body, ky) {
  return MAT1('modelbus_' + line, () => {
    const B = BUSES[line], m = new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughnessMap: a.ormMap, metalnessMap: a.ormMap, roughness: 1, metalness: 1 });
    const C = x => ({ value: new THREE.Color(x) }), u = { uLow: C(B.low), uBand: C(B.band), uTop: C(B.top), uAt: { value: new THREE.Vector4(body.scale.y * ky, body.position.y * ky, B.y[0], B.y[1]) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uAt;\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvUp = position.y * uAt.x + uAt.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLow, uBand, uTop;\nuniform vec4 uAt;\nvarying float vUp;')
        .replace('#include <map_fragment>', `#include <map_fragment>
\t{ vec3 q = diffuseColor.rgb; float e = max( fwidth( vUp ), .004 );
\tfloat red = smoothstep( .03, .1, q.r ) * ( 1. - smoothstep( .07, .2, max( q.g, q.b ) / max( q.r, .001 ) ) );
\tvec3 coat = mix( mix( uLow, uBand, smoothstep( uAt.z - e, uAt.z + e, vUp ) ), uTop, smoothstep( uAt.w - e, uAt.w + e, vUp ) );
\tdiffuseColor.rgb = mix( q, coat * min( q.r / .56, 1.15 ), red ); }`);
    };
    m.customProgramCacheKey = () => 'buspaint';
    return m;
  });
}

/* ---------- private cars: the models come in plain white paint; the game paints each car ---------- */
// The red channel of a car's _orm.jpg marks its paint (tools/props, TINT=1): there the colour is multiplied by the paint's over
// the model's own white (p.white: its average there, so every model comes out the same shade), and the paint's metal and
// roughness replace the map's. On a computer the paint has a clear coat (where the mask is: three.js reads a clear coat map's red)
// paints: [sRGB, metal, roughness]
const PAINTS = {
  white: [0xe6e7e4, .05, .34], pearl: [0xe2ded3, .3, .3], black: [0x0d0e10, .35, .28], grey: [0x3c4045, .65, .3], silver: [0xa5a9ae, .85, .3],
  navy: [0x1d2f52, .55, .3], red: [0x7c111a, .45, .3], beige: [0xb3a78f, .55, .32], green: [0x2f4844, .5, .32],
  blue: [0x2a5aa0, .4, .3], mint: [0x96cbbb, .2, .34], yellow: [0xdfbd45, .2, .34]
};
// how often each model is seen on the road, and the paints each comes in (out of 100)
const MODELS = { evsuv: 34, evsedan: 18, bigsuv: 14, citycar: 13, truck: 11, van: 10 };
export const CARS = Object.keys(MODELS);
const COATS = {
  evsuv: { white: 32, pearl: 8, black: 18, grey: 16, silver: 8, navy: 10, red: 8 },
  evsedan: { white: 30, black: 22, grey: 18, silver: 12, navy: 10, red: 8 },
  bigsuv: { white: 30, black: 26, grey: 14, silver: 12, navy: 8, beige: 6, green: 4 },
  citycar: { white: 26, silver: 12, black: 8, mint: 14, yellow: 10, blue: 12, red: 10, beige: 8 },
  truck: { white: 52, blue: 32, silver: 16 },
  van: { white: 40, silver: 18, black: 18, grey: 12, navy: 8, beige: 4 }
};
const wpick = w => { let s = 0; for (const k in w) s += w[k]; let r = sim.rand() * s;   // seeded: the model sets the car's length and width (collisions)
  for (const k in w) if ((r -= w[k]) < 0) return k; return Object.keys(w)[0]; };
function paintMat(a, kind, coat, white = [1, 1, 1]) {
  return MAT1('model' + kind + '_' + coat, () => {
    const [hex, metal, rough] = PAINTS[coat], c = new THREE.Color(hex);
    const P = { map: a.map, normalMap: a.normalMap, roughnessMap: a.ormMap, metalnessMap: a.ormMap, roughness: 1, metalness: 1 };
    const m = a.hd ? new THREE.MeshPhysicalMaterial({ ...P, clearcoat: 1, clearcoatRoughness: .06, clearcoatMap: a.ormMap }) : new THREE.MeshStandardMaterial(P);
    m.userData.paint = { c: new THREE.Color(c.r / white[0], c.g / white[1], c.b / white[2]), metal, rough };
    m.onBeforeCompile = coatHook; m.customProgramCacheKey = () => 'carpaint';
    return m;
  });
}
function coatHook(sh) {   // called on the material (this)
  const u = this.userData.paint;
  sh.uniforms.uPaint = { value: u.c }; sh.uniforms.uPMetal = { value: u.metal }; sh.uniforms.uPRough = { value: u.rough };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPaint;\nuniform float uPMetal, uPRough;')
    .replace('#include <map_fragment>', '#include <map_fragment>\n\tfloat paintK = texture2D( roughnessMap, vRoughnessMapUv ).r;\n\tdiffuseColor.rgb *= mix( vec3( 1. ), uPaint, paintK );')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, uPRough, paintK );')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = mix( metalnessFactor, uPMetal, paintK );');
}
// a private car from the models that came in (null if none did): o.model and o.coat choose, else they are picked
function modelCar(o) {
  const cars = M.assets && M.assets.cars; if (!cars) return null;
  const w = {}; for (const k in MODELS) if (cars[k]) w[k] = MODELS[k];
  if (!Object.keys(w).length) return null;
  const k = o.model && cars[o.model] ? o.model : wpick(w);
  return modelVehicle(cars[k], k, null, o.coat && PAINTS[o.coat] ? o.coat : wpick(COATS[k]));
}
// a private car's model as it came in, for those who make something else of it (js/rooms/fleet.js): its parts with the place of each, its picture, its paints
// (how often each is seen, its colour over the picture's white). null while the models are not in
export function carModel(kind) {
  const a = M.assets && M.assets.cars && M.assets.cars[kind]; if (!a) return null; const src = a.gltf.scene.getObjectByName(kind), p = src.userData.prop, w = p.white || [1, 1, 1], parts = [];
  const add = (o, up) => { const m = new THREE.Matrix4().compose(o.position, o.quaternion, o.scale); parts.push([o.geometry, up ? m.premultiply(new THREE.Matrix4().setPosition(up)) : m]); };
  add(src.getObjectByName('body')); for (let k = 0; ; k++) { const v = src.getObjectByName('wheel' + k); if (!v) break; add(v.children[0], v.position); }
  return { parts, mat: paintMat(a, kind, 'white', w), len: p.length, wid: p.body, white: w, paints: Object.entries(COATS[kind]).map(([k, q]) => { const c = new THREE.Color(PAINTS[k][0]); return { w: q, c: [c.r / w[0], c.g / w[1], c.b / w[2]] }; }) };
}
const busLed = route => MAT1('bled' + route, () => { const t = TX.ledSign(route + ' 판교역'); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.1 }); });
const busGlow = () => MAT1('bwin', () => { const m = new THREE.MeshBasicMaterial({ map: TX.busWindows(), transparent: true, blending: THREE.AdditiveBlending, opacity: 0, depthWrite: false }); night.pools.push(m); return m; });

export function car(o = {}) {
  if (o.taxi && M.assets && M.assets.taxi && M.assets.taxi.gltf) return modelVehicle(M.assets.taxi, 'taxi');
  if (!o.taxi && !o.type) { const m = modelCar(o); if (m) return m; }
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
  const plate = labelMesh(pick(PLATES), .52, .11, '#f6f6f6', '#111', null); plate.position.set(0, .55, B.L / 2 + .005); g.add(plate);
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
    g.add(taxiSign(0, profAt(B.prof, .55) + .1, .1));
    const sl = labelMesh('개인', .5, .16, '#1a1a1a', '#ffd23f', null); sl.position.set(B.w / 2 + .01, .7, -.4); sl.rotation.y = Math.PI / 2; g.add(sl);
  }
  // blinker meshes (for lane changes)
  const bl = []; for (const s of [-1, 1]) { const b1 = mesh(G('blinkl', () => new THREE.BoxGeometry(.1, .07, .08)), M.amber, s * (B.w / 2 - .12), tY, rz - .02, false); b1.visible = false; g.add(b1); bl.push(b1); }
  g.add(blob(B.w + 1.1, B.L + 1.4));
  g.userData.blink = bl; g.userData.len = B.L; g.userData.w = B.w;
  return g;
}

// line: which of BUSES
export function bus(route, line = 'red') {
  const B = BUSES[line]; route = route || pick(B.routes);
  if (M.assets && M.assets.bus && M.assets.bus.gltf) return modelVehicle(M.assets.bus, 'bus', route, null, line);
  const g = new THREE.Group(); g.userData.kind = 'bus'; g.userData.bus = line;
  const L = 12, W = 2.5, H = 3.25;
  const side = MAT1('bside' + line + route, () => new THREE.MeshPhysicalMaterial({ map: TX.busSide(route, B), roughness: .3, metalness: .3, clearcoat: 1, clearcoatRoughness: .1 }));
  const red = paint(B.low ?? 0xc8162a);
  const body = mesh(G('busbody', () => new RoundedBoxGeometry(W, H, L, 4, .18)), [side, side, red, M.black, red, red], 0, H / 2 + .32, 0); g.add(body);
  // window band + windshield + rear window
  for (const s of [-1, 1]) { const wb = mesh(new THREE.BoxGeometry(.04, 1.15, L - 1.6), M.glass, s * (W / 2 + .005), 2.65, .3, false); g.add(wb); }
  const wsh = mesh(new THREE.BoxGeometry(W - .2, 1.7, .04), M.glass, 0, 2.3, -L / 2 - .005, false); wsh.rotation.x = -.06; g.add(wsh);
  g.add(mesh(new THREE.BoxGeometry(W - .4, .9, .04), M.glass, 0, 2.75, L / 2 + .005, false));
  const led = busLed(route);
  const ls = mesh(new THREE.PlaneGeometry(1.9, .34), led, 0, 3.32, -L / 2 - .03, false); ls.rotation.y = Math.PI; g.add(ls);
  const ls2 = mesh(new THREE.PlaneGeometry(1.2, .22), led, W / 2 + .02, 3.32, -3.5, false); ls2.rotation.y = Math.PI / 2; g.add(ls2);
  // interior glow at night
  const ig = busGlow(); for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(L - 1.8, 1.0), ig, s * (W / 2 - .02), 2.62, .3, false); p.rotation.y = s * Math.PI / 2; g.add(p); }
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

// someone sitting at a cafe table, front +z: posed once and baked still, for instancing (js/promenade.js). k: what the arms do
export function seated(name, k = 0) {
  const f = PPL.folkFigure(name); if (!f) return null; const g = new THREE.Group(), m = f.root, b = f.b, sc = f.tall; m.scale.setScalar(sc); g.add(m);
  m.position.set(0, .56 - PPL.HIP * sc, 0); g.updateMatrixWorld(true); const right = V().set(1, 0, 0), W = (x, y, z) => V().set(x, y, z);
  for (const n of ['Spine', 'Spine1', 'Spine2']) rotWorld(b[n], right, [.05, .1, .02, .07][k % 4]); rotWorld(b.Neck, right, [.12, .3, 0, .05][k % 4]);
  for (const [s, U] of [[1, 'Left'], [-1, 'Right']]) { const x = s * (.1 + (k % 2) * .03); twoBone(b[U + 'UpLeg'], b[U + 'Leg'], b[U + 'Foot'], W(x, .1, .42 + (s > 0 ? .05 : -.04)), W(s * .16, 1.2, 1.6)); aim(b[U + 'Foot'], b[U + 'ToeBase'], W(x * 1.2, .03, .6 + (s > 0 ? .05 : -.04)));
    const cup = s < 0 && k % 2 === 0, lap = k === 1, h = cup ? W(-.09, 1.08, .27) : lap ? W(s * .1, .68, .3) : W(s * .15, .79, .36); twoBone(b[U + 'Arm'], b[U + 'ForeArm'], b[U + 'Hand'], h, W(s * .42, .3, -.1)); aim(b[U + 'Hand'], b[U + 'HandMiddle1'], cup ? W(-.01, 1.16, .33) : lap ? W(s * .03, .66, .42) : W(s * .07, .77, .52)); }
  g.updateMatrixWorld(true); const s = f.mesh, G0 = s.geometry, P = G0.attributes.position, geo = new THREE.BufferGeometry(), v = V().clone(), p = new Float32Array(P.count * 3); s.skeleton.update(); s.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); s.applyBoneTransform(i, v); v.applyMatrix4(s.matrixWorld); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (G0.attributes.uv) geo.setAttribute('uv', G0.attributes.uv); if (G0.attributes.color) geo.setAttribute('color', G0.attributes.color); geo.setIndex(G0.index); geo.computeVertexNormals(); geo.userData.shared = 1; s.skeleton.dispose();
  return { geo, mat: s.material };
}

// the delivery bike: the model if it came in (tools/props: its wheels cut out to turn), else drawn up in code; then its rider
export function deliveryBike() {
  const a = M.assets && M.assets.dbike, g = a && a.gltf ? modelBike(a) : codeBike(), S = g.userData.seat;
  // rider posed sitting: hips over the seat, feet on the footboard, hands on the grips (S: where they are on this bike)
  // (a modelled rider keeps his own height; the hips are where the rig has them either way, so the seat finds them the same)
  { const f = PPL.figure('delivery'), m = f.root, b = f.b, sc = f.model ? f.tall : .95; m.scale.setScalar(sc); g.add(m); g.userData.rider = m;
    const rest = {}; for (const k in b) rest[k] = b[k].quaternion.clone();
    g.userData.free = () => f.mesh.skeleton.dispose();
    g.userData.poseRider = () => {
      for (const k in rest) b[k].quaternion.copy(rest[k]);
      m.position.set(0, S.hip[0] - PPL.HIP * sc, S.hip[1]); m.rotation.y = Math.PI; g.updateMatrixWorld(true);
      const Wp = p => g.localToWorld(p), [fx, fy, fz] = S.foot, [tx, ty, tz] = S.toe, [hx, hy, hz] = S.hand, [nx, ny, nz] = S.fing;
      const right = V().set(1, 0, 0).applyQuaternion(g.getWorldQuaternion(Q()));
      for (const k of ['Spine', 'Spine1', 'Spine2']) rotWorld(b[k], right, S.lean);
      rotWorld(b.Neck, right, .3);
      twoBone(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, Wp(V(-fx, fy, fz)), Wp(V(-.5, 1.4, -1.6)));
      twoBone(b.RightUpLeg, b.RightLeg, b.RightFoot, Wp(V(fx, fy, fz)), Wp(V(.5, 1.4, -1.6)));
      aim(b.LeftFoot, b.LeftToeBase, Wp(V(-tx, ty, tz))); aim(b.RightFoot, b.RightToeBase, Wp(V(tx, ty, tz)));
      twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, Wp(V(-hx, hy, hz)), Wp(V(-.9, .7, .2)));
      twoBone(b.RightArm, b.RightForeArm, b.RightHand, Wp(V(hx, hy, hz)), Wp(V(.9, .7, .2)));
      aim(b.LeftHand, b.LeftHandMiddle1, Wp(V(-nx, ny, nz))); aim(b.RightHand, b.RightHandMiddle1, Wp(V(nx, ny, nz)));
    };
  }
  g.userData.len = 1.9; g.userData.w = .7; g.userData.blink = [];
  return g;
}
// the modelled bike (it faces -z, the ground at y 0): a white scooter with a black box on its rack, a '배달' sticker added on
// three sides of the box. The places for the rider were read off pictures of the model
function modelBike(a) {
  const src = a.gltf.scene.getObjectByName('delivbike');
  const mat = MAT1('model_dbike', () => new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughnessMap: a.roughnessMap, roughness: 1, metalness: .1 }));
  const g = new THREE.Group(); g.userData.kind = 'bike';
  g.userData.baked = 1;   // one mesh already, its positions quantized
  const copy = (s, to, shadow = true) => { s.geometry.userData.shared = 1; const m = new THREE.Mesh(s.geometry, mat); m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.scale.copy(s.scale); m.castShadow = shadow; m.receiveShadow = true; to.add(m); };
  copy(src.getObjectByName('body'), g);
  // on a phone the wheels cast no shadow (the body's covers theirs nearly all day): fewer draws in the shadow pass
  const wheels = [];
  for (let k = 0; ; k++) { const pv = src.getObjectByName('wheel' + k); if (!pv) break; const w = new THREE.Group(); w.position.copy(pv.position); copy(pv.children[0], w, !!a.hd); g.add(w); wheels.push(w); }
  for (const s of [-1, 1]) { const l = labelMesh('배달', .3, .15, '#e0322e', '#ffffff'); l.position.set(s * .247, .86, .71); l.rotation.y = s * Math.PI / 2; g.add(l); }
  const lb = labelMesh('배달', .32, .15, '#e0322e', '#ffffff'); lb.position.set(0, .86, .907); g.add(lb);
  const hf = new THREE.Sprite(M.flare); hf.scale.set(1.6, 1.6, 1); hf.position.set(0, .8, -.72); g.add(hf);
  const tf = new THREE.Sprite(M.redFlare); tf.scale.set(.8, .8, 1); tf.position.set(0, .58, .68); g.add(tf);
  g.userData.head = [hf]; g.userData.tailF = [tf]; g.userData.wheels = wheels;
  g.userData.seat = { hip: [.84, .2], foot: [.13, .36, -.17], toe: [.13, .33, -.36], hand: [.31, .98, -.34], fing: [.37, .97, -.38], lean: -.24 };
  g.add(blob(.9, 2.3));
  return g;
}
function codeBike() {
  const g = new THREE.Group(); g.userData.kind = 'bike';
  const fw = wheel(.3, .12); fw.position.set(0, .3, -.7); g.add(fw);
  const rw = wheel(.3, .14); rw.position.set(0, .3, .65); g.add(rw);
  g.add(mesh(new RoundedBoxGeometry(.42, .38, 1.2, 3, .1), paint(0xd62a2a), 0, .62, 0));
  g.add(mesh(new RoundedBoxGeometry(.32, .12, .6, 2, .05), M.black, 0, .86, .2));
  const fk = mesh(new THREE.CylinderGeometry(.03, .03, .92, 8), M.chrome, 0, .74, -.6); fk.rotation.x = .2; g.add(fk);
  g.add(mesh(new THREE.CylinderGeometry(.02, .02, .66, 8).rotateZ(Math.PI / 2), M.black, 0, 1.17, -.51));
  g.add(mesh(new RoundedBoxGeometry(.3, .34, .1, 2, .04), paint(0xd62a2a), 0, .95, -.6));
  const box = mesh(new RoundedBoxGeometry(.62, .55, .55, 3, .04), MAT1('dbox', () => new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: .4 })), 0, 1.2, .62); g.add(box);
  for (const s of [-1, 1]) { const l = labelMesh('배달', .42, .22, '#f6f6f4', '#e0322e'); l.position.set(s * .315, 1.2, .62); l.rotation.y = s * Math.PI / 2; g.add(l); }
  const lb = labelMesh('배달', .5, .24, '#f6f6f4', '#e0322e'); lb.position.set(0, 1.2, .9); g.add(lb);
  g.add(mesh(new THREE.CircleGeometry(.07, 16), M.head, 0, .95, -.86, false));
  const hf = new THREE.Sprite(M.flare); hf.scale.set(1.8, 1.8, 1); hf.position.set(0, .95, -.95); g.add(hf);
  g.userData.head = [hf]; g.userData.tailF = []; g.userData.wheels = [fw, rw];
  g.userData.seat = { hip: [1, .12], foot: [.24, .36, -.3], toe: [.25, .3, -.52], hand: [.27, 1.16, -.52], fing: [.36, 1.14, -.56], lean: -.2 };
  g.add(blob(1.1, 2.6));
  return g;
}

/* ---------- a small dog out on its lead (animals/dog.env) ---------- */
/* On the skeleton laid in by hand like the deer's: it stands along x, its front to +x. Here it is turned to face +z like the people.
   trot(d, dt) moves it on by d metres: the legs swing in diagonal pairs (the left fore with the right hind), each lower leg folding
   as it comes through, its back bobbing a little; the tail wags all the while */
export function dog() {
  const D = riggedModel('dog'); if (!D) return null;
  const g = new THREE.Group(); g.userData.kind = 'dog'; D.root.rotation.y = -Math.PI / 2; g.add(D.root); g.add(blob(.26, .5));
  const b = D.b, T = Math.PI * 2, y0 = b.root.position.y; let ph = Math.random(), t = Math.random() * 9;
  const leg = (u, l, p, fore) => { const s = Math.sin(p), c = Math.cos(p); u.rotation.z = s * .42; l.rotation.z = fore ? -Math.max(0, c) * .75 : Math.max(0, c) * .45; };
  g.userData.trot = (d, dt) => {
    ph = (ph + d / .3) % 1; t += dt; const a = ph * T;   // a stride every 0.3 m: a small dog's quick trot at a walker's pace
    leg(b.FLu, b.FLl, a, 1); leg(b.HRu, b.HRl, a, 0); leg(b.FRu, b.FRl, a + Math.PI, 1); leg(b.HLu, b.HLl, a + Math.PI, 0);
    b.root.position.y = y0 + Math.abs(Math.sin(a)) * .007;
    b.tail.rotation.x = Math.sin(t * 9) * .45; b.neck.rotation.y = Math.sin(t * .7) * .18; b.head.rotation.z = Math.sin(a * 2) * .04;
  };
  g.userData.trot(0, 0);
  g.userData.collar = new THREE.Vector3(0, .23, .13);   // where the lead clips on, in the group's frame
  g.userData.free = () => D.mesh.skeleton.dispose();
  return g;
}

/* ---------- water deer (고라니) ---------- */
/* The modelled deer (tools/props, animals/gorani.env): one skinned mesh on a skeleton laid in by hand, every bone at rest lined up
   with the world. It stands along x, its front to +x, its head turned to its left (-z): it looks at whoever is on that side.
   run(a) bounds it: a is the game's hop phase, one bound for every half turn of a * .9 (the hop's height is |sin(a * .9)|):
   stretched out at the top of the leap, gathered under it at take-off and landing */
// an animal modelled on a skeleton laid in by hand (tools/props animals/): each one its own bones, the mesh and material shared
const RIGGED = {};
function riggedModel(k) {
  const A = M.assets[k]; if (!A || !A.scene) return null;
  let R = RIGGED[k];
  if (!R) {
    let src = null; A.scene.traverse(o => { if (o.isSkinnedMesh) src = o; }); if (!src) return null;
    // the bounds in metres, from the skinned mesh at rest (its raw positions are stored squeezed), with room for the legs' swing
    src.geometry.userData.shared = 1; A.scene.updateMatrixWorld(true); src.computeBoundingSphere(); const sphere = src.boundingSphere.clone(); sphere.radius += Math.min(.3, sphere.radius * .5);
    R = RIGGED[k] = { src, sphere, mat: new THREE.MeshStandardMaterial({ ...A.tex, roughness: 1, metalness: 0 }) };
  }
  const b = {}, rec = o => { if (o.isMesh) return null; const c = o.clone(false); for (const ch of o.children) { const cc = rec(ch); if (cc) c.add(cc); } if (c.isBone) b[c.name] = c; return c; };
  const root = rec(A.scene), m = new THREE.SkinnedMesh(R.src.geometry, R.mat); m.castShadow = true; root.add(m);
  m.bind(new THREE.Skeleton(R.src.skeleton.bones.map(x => b[x.name]), R.src.skeleton.boneInverses), new THREE.Matrix4());
  m.boundingSphere = R.sphere.clone();
  return { root, b, mesh: m };
}
const deerModel = () => riggedModel('gorani');
// the legs stand as modelled, one of each pair a step ahead: these bring each pair together, so the two swing as one
const LEAN = { FLu: .03, FRu: -.03, HLu: .1, HRu: -.1 };
export function gorani() {
  const D = deerModel();
  if (D) {
    const g = new THREE.Group(); g.userData.kind = 'gorani'; g.add(D.root); g.userData.h = 1.2; g.userData.mirror = 1;
    const b = D.b, T = Math.PI * 2;
    g.userData.run = a => {
      const s = (a * .9 / Math.PI) % 1, up = Math.min(1, a / 1.7), k = up * up * (3 - 2 * up), c = Math.cos(s * T) * k, sn = Math.sin(s * T) * k, lag = Math.cos(s * T - .5) * k;   // c: 1 on the ground, -1 at the top; k: out of its stand into the first bound
      b.FLu.rotation.z = LEAN.FLu * k - c * .5; b.FRu.rotation.z = LEAN.FRu * k - lag * .5;            // fronts reach out at the top, fold back under
      b.FLl.rotation.z = -Math.max(0, c) * .7; b.FRl.rotation.z = -Math.max(0, lag) * .7;   // and tuck their hooves as they come down
      b.HLu.rotation.z = LEAN.HLu * k + c * .45; b.HRu.rotation.z = LEAN.HRu * k + lag * .45;           // hinds push back at the top, swing under
      b.HLl.rotation.z = Math.max(0, c) * .4 - Math.max(0, -c) * .15; b.HRl.rotation.z = Math.max(0, lag) * .4 - Math.max(0, -lag) * .15;
      b.root.rotation.z = sn * .1;                                                            // nose up leaving the ground, down coming in
      b.neck.rotation.set(0, -.3 * k, -sn * .06); b.head.rotation.set(0, -.3 * k, -sn * .06);          // half turned to where it runs, kept level
      b.earL.rotation.x = -.5 * k; b.earR.rotation.x = .5 * k;                                          // ears laid back
    };
    g.userData.idle = t => {   // stands and watches: breathing, a slow look about, now and then an ear
      b.root.rotation.z = Math.sin(t * 2.2) * .008; b.neck.rotation.y = Math.sin(t * .7) * .12; b.head.rotation.x = Math.sin(t * .9) * .05;
      const f = t % 3.1; b.earL.rotation.x = f < .25 ? -Math.sin(f / .25 * Math.PI) * .5 : 0; const e = (t + 1.3) % 4.3; b.earR.rotation.x = e < .25 ? Math.sin(e / .25 * Math.PI) * .5 : 0;
    };
    g.userData.idle(0);
    g.userData.free = () => D.mesh.skeleton.dispose();
    return g;
  }
  const g = new THREE.Group(); g.userData.kind = 'gorani';
  const body = mesh(G('gb', () => new THREE.CapsuleGeometry(.24, .62, 8, 16).rotateZ(Math.PI / 2)), M.fur, 0, .82, 0); g.add(body);
  g.add(mesh(G('gb2', () => new THREE.CapsuleGeometry(.17, .4, 6, 12).rotateZ(Math.PI / 2)), M.furLight, 0, .72, 0));
  const neck = mesh(G('gn', () => new THREE.CapsuleGeometry(.09, .32, 6, 10)), M.fur, .42, 1.08, 0); neck.rotation.z = -.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(.6, 1.28, 0); g.add(head);
  head.add(mesh(G('gh', () => new THREE.SphereGeometry(.13, 16, 12).scale(1.5, 1, 1)), M.fur));
  head.add(mesh(G('gno', () => new THREE.SphereGeometry(.06, 10, 8)), M.black, .2, -.01, 0));
  for (const s of [-1, 1]) {
    const ear = mesh(G('ge', () => new THREE.SphereGeometry(.07, 10, 8).scale(.5, 1.5, .9)), M.furDark, -.06, .16, s * .08); ear.rotation.x = s * .4; head.add(ear);
    head.add(mesh(G('gey', () => new THREE.SphereGeometry(.022, 8, 6)), M.black, .1, .04, s * .085));
    const fang = mesh(G('gf', () => new THREE.ConeGeometry(.012, .09, 6)), M.reflect, .12, -.1, s * .035); fang.rotation.z = Math.PI; head.add(fang);
  }
  const legs = [];
  for (const [x, z] of [[-.32, -.1], [-.32, .1], [.3, -.1], [.3, .1]]) {
    const leg = new THREE.Group(); leg.position.set(x, .72, z);
    const up = mesh(G('gl', () => new THREE.CapsuleGeometry(.05, .3, 4, 8)), M.fur, 0, -.2, 0); leg.add(up);
    const lo = mesh(G('gl2', () => new THREE.CylinderGeometry(.025, .03, .34, 8)), M.furDark, 0, -.52, 0); leg.add(lo);
    g.add(leg); legs.push(leg);
  }
  g.add(mesh(G('gt', () => new THREE.SphereGeometry(.07, 8, 6)), M.furLight, -.6, .9, 0));
  g.userData.legs = legs; g.userData.head = head;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* ---------- obstacles and pickups ---------- */
// a modelled obstacle (tools/props, street/<name>.env): its mesh shared, its paint lit back at night as the reflective tape is
const OBST = {};
function obstacle(n) {
  const A = M.assets.obst && M.assets.obst[n]; if (!A) return null;
  if (!OBST[n]) { let src = null; A.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return null; src.geometry.userData.shared = 1;
    const m = new THREE.MeshStandardMaterial({ ...A.tex, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: A.tex.map, emissiveIntensity: 0 }); night.mats.push(m); m.userData.reflect = 1;
    src.updateWorldMatrix(true, false); OBST[n] = { geo: src.geometry, mat: m, at: src.matrixWorld.clone() }; }
  const o = new THREE.Mesh(OBST[n].geo, OBST[n].mat); o.matrixAutoUpdate = false; o.matrix.copy(OBST[n].at); o.castShadow = true; o.receiveShadow = true; return o;
}
export function cone() {
  const g = new THREE.Group(), mo = obstacle('cone'); if (mo) { g.add(mo); return g; }
  const pts = [new THREE.Vector2(0, .78), new THREE.Vector2(.04, .78), new THREE.Vector2(.19, .06), new THREE.Vector2(.21, .04), new THREE.Vector2(0, .04)];
  g.add(mesh(G('cone', () => new THREE.LatheGeometry(pts, 24)), M.orange));
  g.add(mesh(G('cband', () => new THREE.CylinderGeometry(.115, .145, .14, 24, 1, true)), M.reflect, 0, .48, 0));
  g.add(mesh(G('cband2', () => new THREE.CylinderGeometry(.07, .09, .08, 24, 1, true)), M.reflect, 0, .68, 0));
  g.add(mesh(G('cbase', () => new RoundedBoxGeometry(.5, .05, .5, 2, .02)), M.black, 0, .025, 0));
  return g;
}
// the modelled barrier is one 1.45 m board pair on two A-frames: four of them in a row make the same 5.8 m fence, each with its lamp
const BLINK = { t: 0 };
export function barrierFence() {
  const g = new THREE.Group();
  if (M.assets.obst && M.assets.obst.barrier) {
    const lampM = MAT1('flampB', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xff8a18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    for (let i = 0; i < 4; i++) {
      const u = obstacle('barrier'); if (!u) break; const p = new THREE.Group(); p.position.x = (i - 1.5) * 1.45; p.add(u); g.add(p);
      // the amber lamp on each unit's post (where the model has it): they flash together, as a row of them does
      const lamp = new THREE.Sprite(lampM); lamp.scale.set(.55, .55, 1); lamp.position.set(p.position.x + .619, 1.215, .03); g.add(lamp);
      if (i === 0) lamp.onBeforeRender = () => { const t = performance.now() / 1000; if (t !== BLINK.t) { BLINK.t = t; lampM.opacity = (t * 1.6) % 1 < .5 ? 1 : .18; } };
      if (i === 0) g.userData.blinker = lamp;
    }
    if (g.children.length) return g;
  }
  const st = MAT1('fence', () => { const m = new THREE.MeshStandardMaterial({ map: TX.stripes(), roughness: .5, emissive: 0xffffff, emissiveMap: TX.stripes('#ff3a00', '#ffffff'), emissiveIntensity: 0 }); night.mats.push(m); m.userData.reflect = 1; return m; });
  g.add(mesh(G('fbar', () => new THREE.BoxGeometry(5.6, .32, .06)), st, 0, .9, 0));
  g.add(mesh(G('fbar', () => new THREE.BoxGeometry(5.6, .32, .06)), st, 0, .45, 0));
  for (const x of [-2.6, 0, 2.6]) { g.add(mesh(G('fpost', () => new THREE.BoxGeometry(.06, 1.1, .06)), M.black, x, .55, 0)); g.add(mesh(G('ffoot', () => new THREE.BoxGeometry(.5, .08, .5)), M.black, x, .04, 0)); }
  const l = labelMesh('공사중', 1.2, .36, '#ffd23f', '#1d1f24'); l.position.set(0, 1.28, .04); g.add(l);
  g.add(mesh(G('fstem', () => new THREE.BoxGeometry(.05, .3, .05)), M.black, 0, 1.1, 0));
  const lamp = new THREE.Sprite(MAT1('flamp', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xff7a10, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  lamp.scale.set(.9, .9, 1); lamp.position.set(-2.6, 1.2, .05); g.add(lamp); g.userData.blinker = lamp;
  return g;
}
export function jersey(asset) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const b = asset.clone(); b.position.x = (i - 1) * 1.56; b.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(b); }
  return g;
}
// a launch ramp, built to the very slope that is ridden (js/ride.js RAMPS): a plywood deck with yellow arrows up it and striped edges,
// closed sides that show from afar where it is steep, a white lip. Its lip stands at the group's origin, its foot towards the rider
const rampMat = () => MAT1('kicker', () => { const t = TX.canvasTex(512, 1024, (g, w, h) => {
  g.fillStyle = '#c69a62'; g.fillRect(0, 0, 384, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '92,58,26' : '236,204,150'},${.05 + (i * 37 % 10) * .012})`; g.fillRect((i * 97) % 384, 0, 1 + i % 3, h); }
  g.fillStyle = 'rgba(50,30,14,.55)'; for (const y of [256, 512, 768]) g.fillRect(0, y - 2, 384, 4); g.fillRect(191, 0, 2, h); g.fillStyle = '#4a4a4c'; for (let y = 28; y < h; y += 76) for (const x of [54, 178, 206, 330]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.save(); for (const x0 of [0, 352]) { g.save(); g.beginPath(); g.rect(x0, 0, 32, h); g.clip(); for (let y = -40, k = 0; y < h + 40; y += 36, k++) { g.fillStyle = k % 2 ? '#1d1d1f' : '#ffd23f'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 32, y - 26); g.lineTo(x0 + 32, y + 10); g.lineTo(x0, y + 36); g.fill(); } g.restore(); } g.restore();
  for (const y of [150, 420, 690]) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(192, y - 80); g.lineTo(312, y + 60); g.lineTo(312, y + 150); g.lineTo(192, y + 10); g.lineTo(72, y + 150); g.lineTo(72, y + 60); g.closePath(); g.fill(); }
  g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, 384, 26); g.fillStyle = '#d8492c'; g.fillRect(0, 26, 384, 12);
  g.fillStyle = '#1d1d1f'; g.fillRect(384, 0, 128, h); g.fillStyle = '#ffd23f'; for (let y = -128; y < h + 128; y += 128) { g.beginPath(); g.moveTo(384, y + 128); g.lineTo(512, y); g.lineTo(512, y + 64); g.lineTo(384, y + 192); g.fill(); } });
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1, roughness: .72 }); });
export function ramp(kind = 'line') {
  const r = RAMPS[kind], w = r.half, ge = G('ramp-' + kind, () => {
    const P = [], N = [], U = [], I = [], quad = (a, b, c, d, n, uv) => { const i = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); } U.push(...uv); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const at = []; for (let u = 0; u < r.ease - .01; u += r.ease / 4) at.push(u); for (let k = 0; k <= 4; k++) at.push(r.ease + (r.len - r.ease) * k / 4);
    for (let k = 1; k < at.length; k++) { const a = at[k - 1], b = at[k], ya = rampY(r, a) + .012, yb = rampY(r, b) + .012, za = r.len - a, zb = r.len - b, l = Math.hypot(b - a, yb - ya), va = a / r.len, vb = b / r.len, n = [0, (b - a) / l, (yb - ya) / l];
      quad([-w, ya, za], [w, ya, za], [w, yb, zb], [-w, yb, zb], n, [0, va, .75, va, .75, vb, 0, vb]);
      const s0 = .75, s = a => s0 + Math.min(.25, a * .13); for (const x of [-1, 1]) { const q = [[x * w, 0, za], [x * w, 0, zb], [x * w, yb, zb], [x * w, ya, za]], uv = [[s(0), a * .22], [s(0), b * .22], [s(yb), b * .22], [s(ya), a * .22]]; if (x < 0) { q.reverse(); uv.reverse(); } quad(...q, [x, 0, 0], uv.flat()); } }
    quad([w, 0, 0], [-w, 0, 0], [-w, r.h, 0], [w, r.h, 0], [0, 0, -1], [.76, 0, .76, w * .4, .99, w * .4, .99, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; });
  const g = new THREE.Group(); g.add(mesh(ge, rampMat())); return g;
}
// a modelled pickup (tools/props, items/<name>.env): its mesh shared, its middle at the group's origin (the game spins it about
// its upright axis there and bobs it); a faint glow of its own colours keeps it readable in shade. Missing, it is drawn up in code
const ITEM = {};
function itemModel(n, glow) {
  const A = M.assets.items && M.assets.items[n]; if (!A) return null;
  if (!ITEM[n]) { let src = null; A.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return null; src.geometry.userData.shared = 1;
    src.updateWorldMatrix(true, false); const at = src.matrixWorld.clone(), ge = src.geometry; if (!ge.boundingBox) ge.computeBoundingBox();
    const bb = ge.boundingBox.clone().applyMatrix4(at); at.premultiply(new THREE.Matrix4().makeTranslation(0, -(bb.min.y + bb.max.y) / 2, 0));
    const m = new THREE.MeshStandardMaterial({ ...A.tex, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: A.tex.map, emissiveIntensity: .14 });
    // the battery's charge lights: whatever the texture paints green glows (the strip on its front), the black case does not
    if (glow) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(${glow.map(v => v.toFixed(2)).join(',')}) * clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 3.0, 0.0, 1.0);`); };
      m.customProgramCacheKey = () => 'itemglow'; }
    ITEM[n] = { geo: ge, mat: m, at }; }
  const o = new THREE.Mesh(ITEM[n].geo, ITEM[n].mat); o.matrixAutoUpdate = false; o.matrix.copy(ITEM[n].at); o.castShadow = true; return o;
}
const cupGlow = () => MAT1('cupglow', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xffd9a0, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
// the cup's model and its light, for js/cups.js (nothing without the model)
export function cupModel() { return itemModel('coffee') && { ...ITEM.coffee, glow: cupGlow() }; }
export function coffeeCup() {
  const g = new THREE.Group(), mo = itemModel('coffee');
  if (mo) { g.add(mo); const glow = new THREE.Sprite(cupGlow()); glow.scale.set(1.3, 1.3, 1); g.add(glow); return g; }
  const pts = [new THREE.Vector2(0, -.22), new THREE.Vector2(.13, -.22), new THREE.Vector2(.18, .2), new THREE.Vector2(0, .2)];
  g.add(mesh(G('cup', () => new THREE.LatheGeometry(pts, 24)), MAT1('cup', () => new THREE.MeshPhysicalMaterial({ color: 0xf6f4ee, roughness: .35, clearcoat: .5 }))));
  g.add(mesh(G('sleeve', () => new THREE.CylinderGeometry(.17, .155, .14, 24, 1, true)), MAT1('sleeve', () => new THREE.MeshStandardMaterial({ color: 0x8a5a35, roughness: .9, side: THREE.DoubleSide })), 0, .02, 0));
  const lid = MAT1('lid', () => new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: .5 }));
  g.add(mesh(G('lid', () => new THREE.CylinderGeometry(.19, .19, .05, 24)), lid, 0, .23, 0));
  g.add(mesh(G('lid2', () => new THREE.CylinderGeometry(.13, .17, .05, 24)), lid, 0, .27, 0));
  const glow = new THREE.Sprite(cupGlow()); glow.scale.set(1.3, 1.3, 1); g.add(glow);
  return g;
}
export function battery() {
  const g = new THREE.Group(), mo = itemModel('battery', [.55, 1.6, .12]);
  if (mo) { g.add(mo); const glow = new THREE.Sprite(MAT1('bglow', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xb6ff40, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }))); glow.scale.set(1.6, 1.6, 1); g.add(glow); return g; }
  g.add(mesh(G('bcase', () => new RoundedBoxGeometry(.36, .58, .22, 3, .05)), M.black));
  g.add(mesh(G('btip', () => new THREE.BoxGeometry(.14, .06, .12)), M.chrome, 0, .32, 0));
  const bar = MAT1('bbar', () => new THREE.MeshStandardMaterial({ color: 0x9be000, emissive: 0x7fe000, emissiveIntensity: 1.4, toneMapped: true }));
  g.add(mesh(G('bbar', () => new THREE.BoxGeometry(.28, .44, .23)), bar, 0, -.02, 0, false));
  const glow = new THREE.Sprite(MAT1('bglow', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xb6ff40, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }))); glow.scale.set(1.6, 1.6, 1); g.add(glow);
  return g;
}
export function helmetItem() {
  const g = new THREE.Group(), mo = itemModel('helmet');
  if (mo) { g.add(mo); const glow = new THREE.Sprite(MAT1('hglow', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xffe070, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }))); glow.scale.set(1.8, 1.8, 1); g.add(glow); return g; }
  g.add(mesh(G('hshell', () => new THREE.SphereGeometry(.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * .55)), MAT1('hshell', () => new THREE.MeshPhysicalMaterial({ color: 0xffd23f, roughness: .2, clearcoat: 1, emissive: 0x553300, emissiveIntensity: .4 }))));
  g.add(mesh(G('hrim', () => new THREE.TorusGeometry(.29, .025, 8, 32).rotateX(Math.PI / 2)), M.black));
  const glow = new THREE.Sprite(MAT1('hglow', () => new THREE.SpriteMaterial({ map: M.flare.map, color: 0xffe070, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }))); glow.scale.set(1.8, 1.8, 1); g.add(glow);
  return g;
}

/* ---------- a cyclist on the shared-bike model (city.js PROPS.pubbike): the 탄천 trail's riders ----------
   A person, never a vehicle: never launched, no near-miss points (rules.js). The bike's front is -z on the model; the rider sits
   over its rear wheel with hands on the bar and feet on the pedals, the same way the delivery rider sits his bike */
export function cyclist(kind = 'casual', pubbike) {
  const g = new THREE.Group(); g.userData.kind = 'cyclist';
  if (pubbike) { const b = new THREE.Mesh(pubbike.geo, pubbike.mat); b.castShadow = true; b.receiveShadow = true; g.add(b); }
  else { g.add(mesh(G('cyfr', () => new THREE.BoxGeometry(.06, .5, 1.1)), M.black, 0, .55, 0)); for (const z of [-.55, .55]) { const w = wheel(.33, .04); w.position.set(0, .33, z); g.add(w); } }
  const S = { hip: [.98, .3], foot: [.12, .32, -.02], toe: [.12, .3, -.18], hand: [.27, 1.03, -.5], fing: [.31, 1.02, -.56], lean: -.35 };
  const f = PPL.figure(kind), m = f.root, b = f.b, sc = f.model ? f.tall : .95; m.scale.setScalar(sc); g.add(m); g.userData.rider = m;
  const rest = {}; for (const k in b) rest[k] = b[k].quaternion.clone();
  g.userData.free = () => f.mesh.skeleton.dispose();
  let ph = Math.random() * 6.28;
  g.userData.pedal = dt => {   // the legs turn the cranks as it rides
    ph += dt * 7;
    for (const k in rest) b[k].quaternion.copy(rest[k]);
    m.position.set(0, S.hip[0] - PPL.HIP * sc, S.hip[1]); m.rotation.y = Math.PI; g.updateMatrixWorld(true);
    const Wp = p => g.localToWorld(p), [fx, fy, fz] = S.foot, [hx, hy, hz] = S.hand, [nx, ny, nz] = S.fing;
    const right = V().set(1, 0, 0).applyQuaternion(g.getWorldQuaternion(Q()));
    for (const k of ['Spine', 'Spine1', 'Spine2']) rotWorld(b[k], right, S.lean);
    rotWorld(b.Neck, right, .45);
    const cr = .17, ly = Math.sin(ph) * cr, lz = Math.cos(ph) * cr;
    twoBone(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, Wp(V(-fx, fy + ly, fz + lz)), Wp(V(-.4, 1.2, -1.6)));
    twoBone(b.RightUpLeg, b.RightLeg, b.RightFoot, Wp(V(fx, fy - ly, fz - lz)), Wp(V(.4, 1.2, -1.6)));
    twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, Wp(V(-hx, hy, hz)), Wp(V(-.9, .7, .2)));
    twoBone(b.RightArm, b.RightForeArm, b.RightHand, Wp(V(hx, hy, hz)), Wp(V(.9, .7, .2)));
    aim(b.LeftHand, b.LeftHandMiddle1, Wp(V(-nx, ny, nz))); aim(b.RightHand, b.RightHandMiddle1, Wp(V(nx, ny, nz)));
  };
  g.userData.pedal(0);
  g.add(blob(.6, 1.8)); g.userData.h = 1.75;
  return g;
}
