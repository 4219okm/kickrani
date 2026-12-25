// People built in code. Every design is one skinned, vertex-coloured mesh (body, clothes, hair, shoes and
// whatever it carries) modelled around the rest pose of the Mixamo skeleton, so the stock walk / run / idle
// clips drive it and a person costs a single draw call.
import * as THREE from 'three';
import * as TX from './tex.js';

const KEEP = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandMiddle1', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightHandMiddle1',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const BI = Object.fromEntries(KEEP.map((n, i) => [n, i])), PRE = 'mixamorig';
let SRC = null, MAT = null, HERO = null; const J = {}, INV = [], CLIPS = {}, FOLK = {};
/* People modelled outside the game the way the rider is (tools/character): file name -> [the kind of person they stand in for,
   how tall they are meant to stand, m]. Where a kind has some, most people of that kind are drawn from them; the rest are still
   drawn up in code, which keeps the street varied */
// the pictures of the people are painted louder than cloth is: what is very colourful is brought nearer to grey (skin and hair stay)
export const CALM = `{ diffuseColor.rgb = diffuseColor.rgb * .92 + vec3( .034, .035, .038 ); vec3 c = diffuseColor.rgb; float hi = max( c.r, max( c.g, c.b ) ), sat = ( hi - min( c.r, min( c.g, c.b ) ) ) / max( hi, .001 ), y = dot( c, vec3( .3, .59, .11 ) ); diffuseColor.rgb = mix( c, vec3( y ) * vec3( 1., 1., 1.04 ), .5 * smoothstep( .55, .95, sat ) * step( c.r * 1.05, c.b ) ); }`;
/* How the light lies on somebody: the side toward the sun warm and bright, the side away from it cool and dark, and a broad soft edge of light all
   round when the sun stands ahead (cloth lets it through and is furred with it). In shade, indoors and after dark the sky's even light is held back, so
   that what lamps there are show. How much sun reaches a point is read off the light as the street's shadow map has left it: no uniform, no texture */
export const LIGHT = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
	{ vec3 toSun = directionalLights[ 0 ].direction, sunC = directionalLights[ 0 ].color; float nl = dot( normal, toSun ), nv = clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. );
		float up = smoothstep( .15, .8, sunC.g ), lit = clamp( directLight.color.g / max( sunC.g, 1e-3 ), 0., 1. ) * up, ahead = smoothstep( .1, .95, dot( - normalize( vViewPosition ), toSun ) );
		vec3 away = mix( vec3( .5, .57, .72 ), vec3( 1.02, 1., .97 ), smoothstep( - .75, .55, nl ) );
		vec3 even = mix( mix( vec3( .86, .88, .92 ), vec3( .7, .73, .78 ), up ), away, lit );   // (after dark there is little enough of it)
		reflectedLight.indirectDiffuse *= even; reflectedLight.indirectSpecular *= mix( .55, 1., lit );
		float wrap = max( pow( clamp( ( nl + .5 ) / 1.5, 0., 1. ), 1.5 ) - clamp( nl, 0., 1. ), 0. ), edge = pow( 1. - nv, 1.25 ) * smoothstep( - .8, .4, nl );
		reflectedLight.directDiffuse += sunC * lit * RECIPROCAL_PI * ( material.diffuseColor * wrap * .9 + ( material.diffuseColor * .75 + .05 ) * edge * ahead * 1.05 ); reflectedLight.directSpecular *= 1. - .75 * ahead; }   // (no hard line of sheen round the edge)
#endif`;
// the people of the street: dark cloth in the shade is still seen to be cloth (the rider, always near, needs no such help)
export const FOLK_LIGHT = LIGHT.replace('vec3( .7, .73, .78 )', 'vec3( 1.45, 1.5, 1.56 )');
const calm = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + CALM).replace('#include <lights_fragment_end>', FOLK_LIGHT); }; m.customProgramCacheKey = () => 'folk'; };
export const FOLK_SET = { office_m: ['office', 1.76], office_f: ['office', 1.63], casual_m: ['casual', 1.75], casual_f: ['casual', 1.62], elder_f: ['park', 1.55], jog_m: ['jog', 1.76], jog_f: ['jog', 1.65], elder_m: ['park', 1.68], office_m2: ['office', 1.78], office_f2: ['office', 1.65], casual_m2: ['casual', 1.76], casual_f2: ['casual', 1.64], delivery_m: ['delivery', 1.80], staff_f: ['staff', 1.63], staff_m: ['staff', 1.75], delivery_m2: ['delivery', 1.78] };
// how many of a kind are modelled people: more of them the more models the kind has to choose from (one .7, two .85, three or more .92)
const FOLK_SHARE = n => Math.min(.92, .55 + .15 * n), FR = TX.rng(5150);   // its own dice: the course's (Math.random) stay as they were
// kinds that all dress alike (riders, cafe staff): always modelled when there is a model, taken in turn so that two side by side differ
const UNIFORM = { delivery: 1, staff: 1 }, TURN = {};
// a figure at scale 1: overall height, hip joint and ankle joint above the ground
export const HEIGHT = 1.81, HIP = 1.04, ANKLE = .084;
const DIM = { height: HEIGHT, hip: HIP, ankle: ANKLE, leg: .885 };   // leg: knee and shin together
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (v, c, w) => Math.max(0, 1 - ((v - c) / w) ** 2);

export function initPeople(rig, hero, folk = {}) {
  SRC = rig; HERO = modelled(hero); if (HERO) dressable(HERO);
  for (const n in FOLK_SET) { const f = modelled(folk[n]); if (!f) continue; const [kind, h] = FOLK_SET[n]; calm(f.mat); f.tall = h / f.dim.height; f.name = n; (FOLK[kind] = FOLK[kind] || []).push(f); }
  const r = cloneRig(); r.root.updateMatrixWorld(true);
  for (const n of KEEP) { J[n] = r.b[n].getWorldPosition(new THREE.Vector3()); INV.push(r.b[n].matrixWorld.clone().invert()); }
  MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .5 });
  // every design is drawn up now, while the game is still loading: nobody's first appearance costs a frame later,
  // and the same people live in Pangyo every time
  for (const k in KIND) KIND[k].forEach((_, i) => { for (let v = 0; v < (k === 'rider' ? 1 : VARIANTS); v++) design(k, i, v); });
}
// the skeleton alone: no meshes, no finger bones
function cloneRig() {
  const keep = new Set(KEEP.map(n => PRE + n)), b = {};
  const rec = o => { if (o.isMesh || o.isBone && !keep.has(o.name)) return null; const c = o.clone(false); for (const ch of o.children) { const cc = rec(ch); if (cc) c.add(cc); } if (c.isBone) b[c.name.slice(PRE.length)] = c; return c; };
  return { root: rec(SRC.scene), b };
}
/* The rider, and some of the people, are modelled and textured outside the game (tools/character turns a model into this form):
   a skinned mesh on a skeleton with the rig's bone names and rest frames but the model's own proportions, so the same clips and
   poses drive it. h: { gltf, map, roughnessMap, normalMap }. Without the rider's, the rider is drawn up in code like everyone else */
function modelled(h) {
  if (!h || !h.gltf) return null; let src = null; h.gltf.scene.traverse(o => { if (o.isSkinnedMesh) src = o; });
  const arm = h.gltf.scene.getObjectByName('Armature'), dim = arm && arm.userData.figure; if (!src || !dim) return null;
  // its bounds as it stands at rest, in metres: the mesh is stored squeezed (quantized) and its bones' bind matrices undo that, so
  // the bounds come from the skinned mesh, not from its raw positions. A walking person reaches a little further than that
  src.geometry.userData.shared = 1; h.gltf.scene.updateMatrixWorld(true); src.computeBoundingSphere(); const sphere = src.boundingSphere.clone(); sphere.radius += .15 * dim.height;
  return { scene: h.gltf.scene, src, dim, sphere, mat: new THREE.MeshStandardMaterial({ map: h.map, roughnessMap: h.roughnessMap || null, normalMap: h.normalMap || null, roughness: 1, metalness: 0 }) };
}
// the rider's hoodie and helmet can be worn in other colours (js/looks.js): which part a point belongs to comes from the bones that move
// it (body and arms, or the head above the ears); what is grey there takes the colour, skin, hair, glasses and the black pack keep theirs
export const WEAR = { hood: { value: new THREE.Color(1, 1, 1) }, helm: { value: new THREE.Color(1, 1, 1) }, on: { value: new THREE.Vector2(0, 0) } };
export function wear(part, css) { WEAR.on.value[part === 'hood' ? 'x' : 'y'] = css ? 1 : 0; if (css) WEAR[part].value.set(css); }
function dressable(F) {
  const g = F.src.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = F.src.skeleton.bones.map(b => b.name.slice(PRE.length)), n = g.attributes.position.count, part = new Float32Array(n * 2);
  const body = names.map(k => /^(Spine|Spine1|Spine2|Hips|(Left|Right)(Shoulder|Arm|ForeArm))$/.test(k)), head = names.map(k => /^Head/.test(k)), top = names.indexOf('Hips');
  const v = new THREE.Vector3(), ear = F.src.skeleton.bones[names.indexOf('Head')].getWorldPosition(new THREE.Vector3()).y + .085 * F.dim.height / 1.75;
  for (let i = 0; i < n; i++) { let b = 0, h = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k), j = si.getComponent(i, k); if (body[j]) b += j === top ? w * .5 : w; if (head[j]) h += w; }
    part[i * 2] = b; if (h > .6) { F.src.getVertexPosition(i, v).applyMatrix4(F.src.matrixWorld); part[i * 2 + 1] = sst(ear - .01, ear + .015, v.y); } }
  g.setAttribute('part', new THREE.BufferAttribute(part, 2));
  F.mat.onBeforeCompile = dyed(WEAR); F.mat.customProgramCacheKey = () => 'rider';
  whenIn(F.mat.map, () => tailor(F, names));
}
const whenIn = (t, f) => { if (t.image && t.image.width) f(); else (t.userData.clones = t.userData.clones || []).push({ set needsUpdate(v) { f(); } }); };   // once a picture has come (js/main.js TL)
/* The rider's clothes, finished in code from the painted picture: its folds, which the picture only shows, get depth (a normal map worked out from the light
   and dark of the cloth alone, broad folds and small ones), and the hoodie its armholes, the jeans their side seams, drawn along the body itself */
function tailor(F, names) {
  const img = F.mat.map.image, N = 512, g = F.src.geometry, uv = g.attributes.uv, cv = (n, draw, linear) => { const t = TX.canvasTex(n, n, draw, { repeat: 1, linear }); t.flipY = false; t.anisotropy = F.mat.map.anisotropy; return t; };
  const nor = cv(N, c => {
    c.drawImage(img, 0, 0, N, N); const D = c.getImageData(0, 0, N, N), p = D.data, n = N * N, l = new Float32Array(n), m = new Float32Array(n), t = new Float32Array(n);
    for (let i = 0; i < n; i++) { const r = p[i * 4], gr = p[i * 4 + 1], b = p[i * 4 + 2], hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), x = i % N, y = i / N | 0, cloth = x < N * .795 && y < N * .795 && hi > 52 && (hi - lo < hi * .16 || b > r * 1.18); m[i] = cloth ? 1 : 0; l[i] = cloth ? (r * .3 + gr * .59 + b * .11) / 255 : 0; }
    const blur = (a, r) => { for (let q = 0; q < 2; q++) { for (const [step, line] of [[1, N], [N, 1]]) for (let j = 0; j < N; j++) { let s = 0; const o = j * line; for (let i = -r; i < N; i++) { if (i + r < N) s += a[o + (i + r) * step]; if (i - r - 1 >= 0) s -= a[o + (i - r - 1) * step]; if (i >= 0) t[o + i * step] = s / (2 * r + 1); } for (let i = 0; i < N; i++) a[o + i * step] = t[o + i * step]; } } return a; };
    const soft = r => { const a = blur(l.slice(), r), b = blur(m.slice(), r); for (let i = 0; i < n; i++) a[i] = b[i] > .02 ? a[i] / b[i] : 0; return a; }, h1 = soft(2), h2 = soft(7), H = (i, j) => m[j] ? h1[j] * 5 + h2[j] * 16 : h1[i] * 5 + h2[i] * 16;
    for (let i = 0; i < n; i++) { let nx = 0, ny = 0; if (m[i]) { nx = H(i, i > 0 ? i - 1 : i) - H(i, i < n - 1 ? i + 1 : i); ny = H(i, i >= N ? i - N : i) - H(i, i < n - N ? i + N : i); } const k = 1 / Math.hypot(nx, ny, 1); p[i * 4] = 127.5 + 127.5 * nx * k; p[i * 4 + 1] = 127.5 + 127.5 * ny * k; p[i * 4 + 2] = 127.5 + 127.5 * k; p[i * 4 + 3] = 255; }
    c.putImageData(D, 0, 0); }, 1);
  const old = F.mat, dif = cv(img.width, (c, W) => {   // the seams: where a value kept at the body's points (how much an arm moves it; how far before or behind the leg's own middle it lies) goes through nought
    c.drawImage(img, 0, 0); const n = uv.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, arm = new Float32Array(n), leg = new Float32Array(n).fill(9), v = new THREE.Vector3(), at = k => F.src.skeleton.bones[names.indexOf(k)].getWorldPosition(new THREE.Vector3()), J = ['Left', 'Right'].map(s => [at(s + 'UpLeg'), at(s + 'Leg'), at(s + 'Foot')]);
    for (let i = 0; i < n; i++) { let a = 0, q = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k), b = names[si.getComponent(i, k)]; if (/Arm|Hand/.test(b)) a += w; if (/Leg$/.test(b)) q += w; } arm[i] = a - .5; if (q < .6) continue; F.src.getVertexPosition(i, v).applyMatrix4(F.src.matrixWorld); const [A, B, C] = J[v.x > 0 === J[0][0].x > 0 ? 0 : 1], up = v.y > B.y, P = up ? A : B, Q = up ? B : C, t = clamp((P.y - v.y) / (P.y - Q.y), 0, 1); if (Math.abs(v.x) > Math.abs(lerp(P.x, Q.x, t))) leg[i] = v.z - lerp(P.z, Q.z, t) + .012; }
    const ix = g.index, line = f => { c.beginPath(); for (let i = 0; i < ix.count; i += 3) { const T = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (T.some(j => f[j] > 8)) continue; const e = []; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if (f[a] > 0 === f[b] > 0) continue; const s = f[a] / (f[a] - f[b]); e.push([lerp(uv.getX(a), uv.getX(b), s) * W, lerp(uv.getY(a), uv.getY(b), s) * W]); } if (e.length === 2 && Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) < W * .05) { c.moveTo(...e[0]); c.lineTo(...e[1]); } } c.stroke(); };
    c.lineCap = 'round'; for (const [f, dark, light] of [[arm, 'rgba(34,36,42,.6)', 'rgba(255,255,255,.16)'], [leg, 'rgba(10,18,40,.6)', 'rgba(190,205,235,.22)']]) { c.lineWidth = W / 190; c.strokeStyle = light; line(f); c.lineWidth = W / 380; c.strokeStyle = dark; line(f); } });
  old.normalMap = nor; old.normalScale.set(.9, .9); old.map = dif; old.needsUpdate = true;
}
const dyed = W => sh => { sh.uniforms.wHood = W.hood; sh.uniforms.wHelm = W.helm; sh.uniforms.wOn = W.on;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 part; varying vec2 vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPart = part;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 wHood, wHelm; uniform vec2 wOn; varying vec2 vPart;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float l = dot( c, vec3( .3, .59, .11 ) ), hi = max( c.r, max( c.g, c.b ) ), sat = ( hi - min( c.r, min( c.g, c.b ) ) ) / max( hi, .001 ), grey = 1. - smoothstep( .28, .5, sat );
        float a = wOn.x * smoothstep( .35, .65, vPart.x ) * smoothstep( .035, .1, l ) * grey, b = wOn.y * vPart.y * smoothstep( .16, .34, l ) * grey;
        c = mix( c, wHood * pow( l * 3.2, .8 ), a ); c = mix( c, wHelm * min( 1.25, l * 1.5 ), b ); diffuseColor.rgb = c; }`).replace('#include <lights_fragment_end>', LIGHT); };
// the same person in clothes of their own: {mat, wear(hood, helmet)}. Nothing where the rider's model is missing
export function another() {
  if (!HERO) return null; const W = { hood: { value: new THREE.Color() }, helm: { value: new THREE.Color() }, on: { value: new THREE.Vector2(1, 1) } }, mat = HERO.mat.clone(); mat.onBeforeCompile = dyed(W); mat.customProgramCacheKey = () => 'rider';
  return { mat, wear(a, b) { W.hood.value.set(a); W.helm.value.set(b); } };
}
function modelFigure(F, tall) {
  const b = {}, rec = o => { if (o.isMesh) return null; const c = o.clone(false); for (const ch of o.children) { const cc = rec(ch); if (cc) c.add(cc); } if (c.isBone) b[c.name.slice(PRE.length)] = c; return c; };
  const root = rec(F.scene), s = F.src, m = new THREE.SkinnedMesh(s.geometry, F.mat); m.castShadow = true; m.receiveShadow = true; root.add(m);
  m.bind(new THREE.Skeleton(s.skeleton.bones.map(x => b[x.name.slice(PRE.length)]), s.skeleton.boneInverses), new THREE.Matrix4());
  // the bounds worked out once (skinning them afresh for every new person would cost a frame now and then)
  m.boundingSphere = F.sphere.clone(); m.boundingBox = new THREE.Box3().setFromCenterAndSize(m.boundingSphere.center, new THREE.Vector3(1, 1, 1).multiplyScalar(m.boundingSphere.radius * 2));
  return { root, b, mesh: m, tall, carry: false, dim: F.dim, model: true };
}
export const folkFigure = name => { for (const k in FOLK) for (const F of FOLK[k]) if (F.name === name) return modelFigure(F, F.tall); return null; };
export function clip(name) {
  if (CLIPS[name]) return CLIPS[name];
  const src = SRC.animations.find(a => a.name === name) || SRC.animations.find(a => a.name === 'idle'), keep = new Set(KEEP.map(n => PRE + n));
  // rotations only (plus the hips' travel): bone lengths never change
  return CLIPS[name] = new THREE.AnimationClip(name, src.duration, src.tracks.filter(t => { const [bone, prop] = t.name.split('.'); return keep.has(bone) && (prop === 'quaternion' || prop === 'position' && bone === PRE + 'Hips'); }));
}

/* ---------- geometry builder: positions in rest-pose model space (metres, facing +z), weights by bone name ---------- */
const _c = new THREE.Color(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const shade = (hex, k) => _c.set(hex).multiplyScalar(k).getHex();
class Geo {
  constructor() { this.P = []; this.C = []; this.SI = []; this.SW = []; this.I = []; this.n = 0; }
  vert(x, y, z, col, w) {
    this.P.push(x, y, z); _c.set(col); this.C.push(_c.r, _c.g, _c.b);
    let s = 0; for (const e of w) s += e[1];
    for (let i = 0; i < 4; i++) { const e = w[i]; this.SI.push(e ? BI[e[0]] : 0); this.SW.push(e ? e[1] / s : 0); }
    return this.n++;
  }
  // skin a stack of rings: { c: centre, a / b: the two radius vectors, col (or col(cos, sin)), w, pow }. pow > 2 squares the section
  loft(rings, seg = 10, o = {}) {
    const st = this.n, N = rings.length;
    for (const r of rings) { const e = 2 / (r.pow || o.pow || 2); for (let j = 0; j < seg; j++) {
      const th = j / seg * Math.PI * 2; let cs = Math.cos(th), sn = Math.sin(th);
      if (e !== 1) { cs = Math.sign(cs) * Math.abs(cs) ** e; sn = Math.sign(sn) * Math.abs(sn) ** e; }
      this.vert(r.c[0] + r.a[0] * cs + r.b[0] * sn, r.c[1] + r.a[1] * cs + r.b[1] * sn, r.c[2] + r.a[2] * cs + r.b[2] * sn, typeof r.col === 'function' ? r.col(cs, sn) : r.col, typeof r.w === 'function' ? r.w(cs, sn) : r.w);
    } }
    const r0 = rings[0], r1 = rings[N - 1];
    const flip = _u.set(...r0.a).cross(_v.set(...r0.b)).dot(_w.set(r1.c[0] - r0.c[0], r1.c[1] - r0.c[1], r1.c[2] - r0.c[2])) < 0;
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) {
      const a = st + i * seg + j, b = st + i * seg + (j + 1) % seg, c = a + seg, d = b + seg;
      flip ? this.I.push(a, c, b, b, c, d) : this.I.push(a, b, c, b, d, c);
    }
    for (const [on, r, base, out] of [[o.capA, r0, st, flip], [o.capB, r1, st + (N - 1) * seg, !flip]]) if (on) {
      const m = this.vert(r.c[0], r.c[1], r.c[2], typeof r.col === 'function' ? r.col(0, 0) : r.col, typeof r.w === 'function' ? r.w(0, 0) : r.w);
      for (let j = 0; j < seg; j++) { const a = base + j, b = base + (j + 1) % seg; out ? this.I.push(m, a, b) : this.I.push(m, b, a); }
    }
  }
  // a limb: at(u) gives { c, a, b (radius vectors, unit for a round section), r, w, pow } along it; bands [[until u, colour, extra radius]] change with a crisp edge
  limb(us, at, bands, seg = 8) {
    const cut = bands.slice(0, -1).map(b => b[0]).filter(u => u > us[0] + 1e-4 && u < us[us.length - 1] - 1e-4);
    const st = [...new Set([...us, ...cut])].sort((a, b) => a - b), rs = [], band = u => bands.find(b => u < b[0]) || bands[bands.length - 1];
    const ring = (u, [, col, ex]) => { const q = at(u), r = q.r + (typeof ex === 'function' ? ex(u) : ex); return { c: q.c, a: q.a.map(v => v * r), b: q.b.map(v => v * r), col, w: q.w, pow: q.pow }; };
    for (const u of st) cut.includes(u) ? rs.push(ring(u, band(u - 1e-5)), ring(u, band(u + 1e-5))) : rs.push(ring(u, band(u)));
    this.loft(rs, seg, { capA: 1, capB: 1 });
  }
  // ellipsoid, or a cap of one: cut(sx, sz) gives how far down from the top it reaches at each bearing (radians)
  ball(c, r, col, w, o = {}) {
    const seg = o.seg || 10, lat = o.lat || 6, st = this.n;
    for (let i = 0; i <= lat; i++) for (let j = 0; j < seg; j++) {
      const th = j / seg * Math.PI * 2, sx = Math.sin(th), sz = Math.cos(th), ph = (o.cut ? o.cut(sx, sz) : Math.PI) * i / lat;
      let x = Math.sin(ph) * sx, y = Math.cos(ph), z = Math.sin(ph) * sz;
      if (o.def) [x, y, z] = o.def(x, y, z);
      this.vert(c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2], typeof col === 'function' ? col(x, y, z) : col, typeof w === 'function' ? w(x, y, z) : w);
    }
    for (let i = 0; i < lat; i++) for (let j = 0; j < seg; j++) { const a = st + i * seg + j, b = st + i * seg + (j + 1) % seg, cc = a + seg, d = b + seg; this.I.push(a, cc, b, b, cc, d); }
  }
  // a dome of stacked rings (helmet, cap) from a little below its equator to the crown; tilt lifts the front of the rim.
  // returns at(ph, th): a point on the shell
  dome(c, r, o) {
    const n = o.n || 5, rs = [], ring = (ph, col, grow = 0) => { const cs = Math.cos(ph), t = clamp((ph - o.from) / (Math.PI / 2 - o.from), 0, 1), tl = (o.tilt || 0) * (1 - t) ** 1.4;
      return { c: [c[0], c[1] + r[1] * Math.sin(ph), c[2]], a: [(r[0] + grow) * cs, 0, 0], b: [0, tl, (r[2] + grow) * cs], col, w: o.w }; };
    const bh = o.band ? o.bandH || .1 : 0;
    if (o.band) rs.push(ring(o.from, o.band, -.014), ring(o.from, o.band), ring(o.from + bh, o.band));
    for (let i = 0; i <= n; i++) rs.push(ring(lerp(o.from + bh, Math.PI / 2 - .05, (i / n) ** .9), o.col));
    this.loft(rs, o.seg || 14, { capB: 1 });
    return (ph, th) => { const q = ring(ph, 0); return [q.c[0] + q.a[0] * Math.cos(th), q.c[1] + q.b[1] * Math.sin(th), q.c[2] + q.b[2] * Math.sin(th)]; };
  }
  // box from its centre and three half-extent vectors
  box(c, ax, ay, az, col, w) {
    const P = (i, j, k) => [c[0] + i * ax[0] + j * ay[0] + k * az[0], c[1] + i * ax[1] + j * ay[1] + k * az[1], c[2] + i * ax[2] + j * ay[2] + k * az[2]];
    const F = [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]],
      [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]];
    const hand = _u.set(...ax).cross(_v.set(...ay)).dot(_w.set(...az)) < 0;
    for (const f of F) { const q = f.map(p => this.vert(...P(...p), col, w)); hand ? this.I.push(q[0], q[2], q[1], q[0], q[3], q[2]) : this.I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  }
  flat(c, hx, hy, hz, col, w) { this.box(c, [hx, 0, 0], [0, hy, 0], [0, 0, hz], col, w); }
  // a strap or bar from p to q, wd wide and th thick; "out" is roughly the way its face looks
  strip(p, q, wd, th, col, w, out = [0, 0, 1]) {
    const y = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = y.length() / 2; y.normalize();
    const x = new THREE.Vector3(...out).cross(y).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    this.box([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [x.x * wd / 2, x.y * wd / 2, x.z * wd / 2], [y.x * len, y.y * len, y.z * len], [z.x * th / 2, z.y * th / 2, z.z * th / 2], col, w);
  }
  ring(c, R, r, col, w, seg = 12) { // a small torus facing +z (spectacle rims)
    const rs = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, cx = Math.cos(t), sy = Math.sin(t); rs.push({ c: [c[0] + cx * R, c[1] + sy * R, c[2]], a: [cx * r, sy * r, 0], b: [0, 0, r], col, w }); }
    this.loft(rs, 4);
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4));
    g.setIndex(this.I); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.15; g.userData.shared = 1; return g;
  }
}

/* ---------- body ---------- */
// trunk section by height, from the hips up: [y, half width, half depth, centre z]
const TRUNK = [[.965, .16, .1, 0], [1.04, .156, .11, .004], [1.142, .142, .1, .008], [1.243, .152, .106, .004], [1.334, .166, .112, -.002], [1.405, .172, .106, -.012], [1.455, .15, .092, -.02], [1.5, .088, .07, -.026]];
function trunk(y) { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] <= y) i++; const a = TRUNK[i], b = TRUNK[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
const SPINE = [['Hips', .99], ['Spine', 1.19], ['Spine1', 1.29], ['Spine2', 1.4]];
function spineW(y) {
  if (y <= SPINE[0][1]) return [['Hips', 1]];
  for (let i = 0; i < SPINE.length - 1; i++) if (y < SPINE[i + 1][1]) { const t = (y - SPINE[i][1]) / (SPINE[i + 1][1] - SPINE[i][1]); return [[SPINE[i][0], 1 - t], [SPINE[i + 1][0], t]]; }
  return [['Spine2', 1]];
}
const DARK = 0x17181b;

function build(d) {
  const G = new Geo(), k = d.build || 1, fem = d.fem || 0, SK = d.skin, loose = d.loose || 0, TOP = d.top, hem = d.hem ?? 1.03;
  const tr = y => { const [rx, rz, zc] = trunk(y); return [rx * k * (1 - .1 * fem * sst(1.2, 1.4, y)) * (1 - .1 * fem * bump(y, 1.16, .13)) * (1 + .04 * fem * bump(y, .99, .09)), rz * k * (1 - .05 * fem), zc]; };
  const front = y => { const [, rz, zc] = tr(y); return zc + rz + loose; }, back = y => { const [, rz, zc] = tr(y); return zc - rz - loose; };
  // a patch laid on the chest: rows of [y, x0, x1] from the top down, lifted a little off the cloth
  const patch = (rows, col, lift = .003) => { const st = G.n;
    for (const [y, x0, x1] of rows) for (const x of [x0, x1]) { const [rx, rz, zc] = tr(y), f = loose * (y > 1.42 ? .45 : 1); G.vert(x, y, zc + (rz + f) * Math.sqrt(Math.max(0, 1 - (x / (rx + f)) ** 2)) + lift, col, spineW(y)); }
    for (let i = 0; i < rows.length - 1; i++) { const a = st + i * 2; G.I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  /* the seat of the trousers by height: [outer half width, half depth, centre z]. Level with the hip joints it is the outline
     of the two thighs side by side with the seat behind; higher up it slims to sit inside the hem of the top */
  const LG = d.legStyle || 'straight', lf = k * (1 - .05 * fem), HJ = J.LeftUpLeg;
  const rT = (.09 + ({ wide: .006, slim: .003, shorts: .014, crop: .005, bare: 0 }[LG] ?? .004)) * lf, HX = HJ.x + rT, HZ = rT + .008;
  const seat = y => { const q = sst(HJ.y - .01, 1.03, y), [rx, rz, zc] = tr(Math.max(y, 1.03)), tk = lerp(.007, .016, sst(1.03, 1.05, y)); return [lerp(HX, rx - tk, q), lerp(HZ, rz - tk, q), lerp(HJ.z - .008, zc, q)]; };
  /* the top: shirt, hoodie, jacket */
  { const ys = [hem, hem + .04, 1.04, 1.142, 1.243, 1.334, 1.405, 1.455, 1.5].filter((y, i) => i < 2 || y > hem + .1), rs = [];
    ys.forEach((y, i) => { const [rx, rz, zc] = tr(Math.max(y, .975)), f = loose * (y > 1.42 ? .45 : 1) + (i === 0 && d.band ? -.006 : 0) + (i === 1 && d.band ? .008 : 0);
      const low = y < 1 ? 1 : 0;   // a top that reaches below the hips stays wider than they are
      rs.push({ c: [0, y, zc], a: [Math.max(rx + f, low * (HX + .006)), 0, 0], b: [0, 0, -Math.max(rz + f, low * (HZ + .008))], col: i === 0 && d.band ? shade(TOP, .84) : TOP, w: spineW(y), pow: lerp(3.4, 2, sst(1.03, 1.12, y)) }); });
    G.loft(rs, 12, { capA: 1, capB: 1 }); }
  /* skirt or the tail of a coat: follows the thighs so the legs stay inside */
  if (d.skirt) { const [y0, y1, flare, col] = d.skirt, rs = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4, y = lerp(y0, y1, t), [rx, rz, zc] = tr(Math.max(y, .975)), f = loose + flare * t;
      rs.push({ c: [0, y, zc], a: [rx + f + .022, 0, 0], b: [0, 0, -(rz + f + .03)], col: col || TOP, w: cs => { const s = y < .98 ? .9 * ((.98 - y) / (.98 - y1)) ** .8 : 0; return [['Hips', 1 - s], ['LeftUpLeg', s * sst(-.32, .32, cs)], ['RightUpLeg', s * (1 - sst(-.32, .32, cs))]]; } }); }
    G.loft(rs, 12, { pow: 2.6 }); }
  /* neck, head, face */
  G.loft([{ c: [0, 1.47, -.026], a: [.066, 0, 0], b: [0, 0, -.062], col: SK, w: [['Neck', .7], ['Spine2', .3]] }, { c: [0, 1.545, -.02], a: [.061, 0, 0], b: [0, 0, -.059], col: SK, w: [['Neck', .7], ['Head', .3]] }, { c: [0, 1.61, -.006], a: [.058, 0, 0], b: [0, 0, -.058], col: SK, w: [['Head', 1]] }], 8);
  const HC = [0, 1.684, .012], HR = [.105, .126, .115], HW = [['Head', 1]];
  const jaw = (x, y, z) => y < 0 ? [x * (1 + .2 * y), y, z * (1 + .1 * y) - .05 * y * (1 + y)] : [x, y, z];
  const face = (u, v, lift = 0) => { const [x, y, z] = jaw(u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))); return [HC[0] + x * HR[0], HC[1] + y * HR[1], HC[2] + z * HR[2] + lift]; };
  G.ball(HC, HR, SK, HW, { seg: 12, lat: 8, def: jaw });
  for (const s of [-1, 1]) {
    if (!['bob', 'long', 'perm'].includes(d.hair)) G.ball([s * HR[0] * .99, HC[1] - .006, HC[2] - .008], [.014, .029, .019], shade(SK, .93), HW, { seg: 6, lat: 4 });   // ear, unless the hair covers it
    G.ball(face(s * .37, .08, -.003), [.0125, .0165, .007], 0x1b1614, HW, { seg: 6, lat: 4 });                           // eye
    G.strip(face(s * .2, .335, .002), face(s * .55, .3, .001), .0072, .004, d.hairCol, HW);                              // brow
  }
  G.ball(face(0, -.1, .002), [.012, .02, .014], shade(SK, .95), HW, { seg: 6, lat: 4 });                                 // nose
  for (const s of [-1, 1]) G.strip(face(0, -.5, .001), face(s * .2, -.452, 0), .0075, .004, fem ? 0xb0605c : shade(SK, .6), HW);                // mouth, corners up
  /* hair */
  const under = d.cap || d.helmet, hair = (cut, grow = 1.07, lat = 7, def) => G.ball([HC[0], HC[1] + .004, HC[2] - .004], [HR[0] * (grow = under ? Math.min(grow, 1.045) : grow), HR[1] * grow, HR[2] * grow], d.hairCol, HW, { seg: 12, lat, cut, def });
  const H = d.hair, nape = sz => .26 * sst(-.2, -.8, sz);   // the hairline dips at the back of the neck
  if (H === 'short') hair((sx, sz) => lerp(2.0, .92, sst(-.25, .9, sz)) + .12 * Math.abs(sx) * (sz > 0 ? 1 : 0) + nape(sz));
  else if (H === 'fringe') hair((sx, sz) => lerp(2.0, 1.17, sst(-.25, .9, sz)) - .1 * Math.abs(sx) * (sz > 0 ? 1 : 0) + nape(sz), 1.09);
  else if (H === 'crop') hair((sx, sz) => lerp(1.78, .82, sst(-.2, .9, sz)) + nape(sz), 1.04);
  else if (H === 'bob' || H === 'long') hair((sx, sz) => lerp(2.5, 1.13, sst(.34, .8, sz)), 1.1, 8);
  else if (H === 'pony' || H === 'bun') hair((sx, sz) => lerp(2.05, .9, sst(-.2, .9, sz)) + nape(sz) * .8, 1.06);
  else if (H === 'perm') hair((sx, sz) => lerp(2.15, .95, sst(-.1, .85, sz)), 1.15, 8, (x, y, z) => { const n = 1 + .06 * Math.sin(x * 8) * Math.sin(y * 8 + 1) * Math.sin(z * 8 + 2); return [x * n, y * n, z * n]; });
  if (H === 'long') G.loft([[1.66, .104, .052, -.08], [1.56, .106, .052, -.1], [1.46, .098, .044, -.124], [1.37, .074, .03, -.134]].map(([y, rx, rz, z]) => ({ c: [0, y, z], a: [rx, 0, 0], b: [0, 0, -rz], col: d.hairCol, w: y > 1.5 ? HW : [['Head', .45], ['Spine2', .55]] })), 8, { capB: 1 });
  if (H === 'pony') { G.ball([0, 1.745, -.12], [.032, .032, .032], d.hairCol, HW, { seg: 6, lat: 4 }); G.loft([[1.74, .032, -.134], [1.66, .036, -.16], [1.56, .023, -.164]].map(([y, r, z]) => ({ c: [0, y, z], a: [r, 0, 0], b: [0, 0, -r], col: d.hairCol, w: HW })), 6, { capB: 1 }); }
  if (H === 'bun') G.ball([0, 1.805, -.075], [.044, .04, .044], d.hairCol, HW, { seg: 8, lat: 5 });
  /* headwear */
  if (d.helmet) { const c = [0, HC[1] + .03, HC[2] - .006], r = [HR[0] + .03, .127, HR[2] + .034], dk = shade(d.helmet, .3);
    const at = G.dome(c, r, { from: -.12, tilt: .045, band: DARK, bandH: .1, col: d.helmet, w: HW, seg: 16, n: 5 });
    for (const fb of [1, -1]) for (const dl of [-.5, 0, .5]) { const th = fb * Math.PI / 2 + dl, p = at(.5, th), q = at(1.12, th); G.strip(p, q, .02, .01, dk, HW, [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1], (p[2] + q[2]) / 2 - c[2]]); }
    { const p = at(-.06, Math.PI / 2); G.box([p[0], p[1] - .004, p[2] + .016], [.066, 0, 0], [0, .0055, -.002], [0, .008, .026], DARK, HW); }
    for (const s of [-1, 1]) { const p = at(-.1, s > 0 ? .25 : Math.PI - .25); G.strip([p[0] * .93, p[1], p[2]], [s * .05, HC[1] - HR[1] * .97, HC[2] + HR[2] * .34], .009, .004, DARK, HW, [s, 0, .25]); } }
  if (d.cap) { const c = [0, HC[1] + .016, HC[2] - .004], at = G.dome(c, [HR[0] + .012, .127, HR[2] + .014], { from: 0, tilt: .022, col: d.cap, w: HW, seg: 12, n: 4 }), p = at(0, Math.PI / 2);
    G.box([p[0], p[1] - .001, p[2] + .05], [.072, 0, 0], [0, .0055, -.0015], [0, .012, .056], shade(d.cap, .78), HW); }
  if (d.glasses) { for (const s of [-1, 1]) { const e = face(s * .37, .08, .014); G.ring(e, .0265, .0035, DARK, HW); G.strip([e[0] + s * .027, e[1] + .003, e[2]], [s * HR[0] * 1.0, e[1] + .006, HC[2] + .005], .005, .004, DARK, HW, [s, 0, 0]); } const b = face(0, .1, .014); G.flat(b, .013, .003, .003, DARK, HW); }
  /* arms and hands */
  for (const [side, s] of [['Left', 1], ['Right', -1]]) {
    const S = J[side + 'Arm'], E = J[side + 'ForeArm'], Wr = J[side + 'Hand'], ua = Math.abs(E.x - S.x), fa = Math.abs(Wr.x - E.x), all = ua + fa, af = k * (1 - .1 * fem);
    const sl = d.sleeve === 'short' ? .16 : d.sleeve === 'none' ? -1 : all - .02, SC = d.sleeveCol ?? TOP, ex = loose * .55 + .004;
    // the sleeve grows out of the trunk: its first rings turn with the shoulder girdle and blend into the arm, so the
    // shoulder stays round whichever way the arm swings. The root is slimmer and sits lower, under the line of the shoulders
    const at = u => { const tp = lerp(.6, 1, sst(-.045, .012, u)), r = (u < ua ? lerp(.05, .043, Math.max(u, 0) / ua) : lerp(.043, .033, (u - ua) / fa)) * af * tp, sh = sst(-.035, .07, u), e = sst(ua - .06, ua + .06, u);
      return { c: [S.x + s * u, S.y - .05 * af * (1 - tp), S.z], a: [0, 1, 0], b: [0, 0, 1], r, w: u < .08 ? [[side + 'Shoulder', 1 - sh], [side + 'Arm', sh]] : [[side + 'Arm', 1 - e], [side + 'ForeArm', e]] }; };
    G.limb([-.045, -.02, .005, .03, .06, .12, ua - .06, ua, ua + .06, all - .1, all - .02, all + .014], at, sl < 0 ? [[9, SK, 0]] : [[sl - .022, SC, ex], [sl, shade(SC, .84), ex + .004], [9, SK, -.002]]);
    const HWd = [[side + 'Hand', 1]];
    G.ball([Wr.x + s * .08, Wr.y - .004, Wr.z + .004], [.082, .026, .045], SK, HWd, { seg: 8, lat: 5 });
    G.ball([Wr.x + s * .05, Wr.y - .012, Wr.z + .05], [.035, .018, .022], SK, HWd, { seg: 6, lat: 4 });
    if (d.phone && s < 0) { G.flat([Wr.x + s * .095, Wr.y - .036, Wr.z + .005], .075, .005, .037, DARK, HWd); G.flat([Wr.x + s * .095, Wr.y - .0415, Wr.z + .005], .068, .0015, .032, 0x9fdcf5, HWd); }
    if (d.carry && s > 0) { const x0 = Wr.x + .1, c = d.carry; // paper bag hanging from the hand
      G.box([x0 + .2, Wr.y + .012, Wr.z + .01], [.15, 0, 0], [0, .045, 0], [0, 0, .12], c, HWd); G.box([x0 + .052, Wr.y + .012, Wr.z + .01], [.004, 0, 0], [0, .047, 0], [0, 0, .122], shade(c, .8), HWd);
      for (const z of [-.05, .07]) G.strip([x0 - .03, Wr.y - .014, Wr.z + z - .01], [x0 + .05, Wr.y + .012, Wr.z + z], .006, .006, shade(c, .6), HWd, [0, 0, 1]); }
  }
  /* legs and shoes. Each leg is one tube from the waist to the ankle: up at the waist the two are squared off and overlap, so
     together they are the seat of the trousers with a seam down the middle; by the top of the thigh each has turned round,
     and the hip bends inside that stretch */
  for (const [side, s] of [['Left', 1], ['Right', -1]]) {
    const Hp = J[side + 'UpLeg'], K = J[side + 'Leg'], A = J[side + 'Foot'], top = 1.05, U = y => top - y, OV = .04;
    const end = LG === 'shorts' ? U(K.y + .11) : LG === 'bare' ? -1 : LG === 'crop' ? U(A.y + .2) : U(A.y + .05), LS = d.legSkin ?? SK;
    const base = y => y > K.y ? lerp(.062, .09, sst(K.y, Hp.y - .08, y)) : lerp(.04, .062, sst(A.y, K.y - .02, y) ** .8);
    const fit = { straight: y => y < K.y ? lerp(.018, .004, sst(A.y, K.y, y)) : .004, wide: y => y < K.y ? .03 : lerp(.026, .006, sst(K.y, Hp.y, y)), slim: () => .003, shorts: () => .014, crop: y => y < K.y ? .016 : .005, bare: () => 0 }[LG];
    const at = u => { const y = top - u, t = y > K.y ? Math.max(0, (Hp.y - y) / (Hp.y - K.y)) : 1 + (K.y - y) / (K.y - A.y), z = t < 1 ? lerp(Hp.z, K.z, t) : lerp(K.z, A.z, t - 1);
      const h = sst(Hp.y - .07, Hp.y + .05, y), wH = sst(Hp.y - .06, Hp.y + .03, y), e = sst(K.y - .07, K.y + .07, y);
      let cx = Hp.x, cz = z, sx = 1, sz = 1;
      if (h > 0) { const [W, D, zc] = seat(y); cx = s * lerp(HJ.x, (W - OV) / 2, h); sx = lerp(1, (W + OV) / 2 / rT, h); sz = lerp(1, D / rT, h); cz = lerp(z, zc, h); }
      return { c: [cx, y, cz], a: [sx, 0, 0], b: [0, 0, sz], r: base(y) * lf, pow: lerp(2, 3.4, h) - .8 * sst(1.03, 1.05, y),
        w: y >= Hp.y + .03 ? spineW(y) : y > K.y + .07 ? [['Hips', wH], [side + 'UpLeg', 1 - wH]] : [[side + 'UpLeg', e], [side + 'Leg', 1 - e]] }; };
    const fu = u => fit(top - u) * lf, bands = end < 0 ? [] : d.cuff ? [[end - .034, d.legs, fu], [end, d.cuff, u => fu(u) + .004]] : [[end, d.legs, fu]];
    if (d.sock) bands.push([U(A.y + .14), LS, 0], [9, d.sock, .003]); else bands.push([9, LS, 0]);
    G.limb([1.05, 1.03, Hp.y + .03, Hp.y - .01, Hp.y - .045, Hp.y - .09, (Hp.y + K.y) / 2, K.y + .11, K.y + .07, K.y, K.y - .07, (K.y + A.y) / 2 + .04, A.y + .2, A.y + .09, A.y + .02].map(U), at, bands, 10);
    // shoe: [z from the ankle, half width, bottom, top]
    const sole = d.sole ?? 0xe9e9e4, sh = [[-.084, .032, .014, .072], [-.05, .045, 0, .1], [0, .049, 0, .114], [.055, .051, 0, .096], [.107, .053, 0, .072], [.167, .047, .003, .054], [.204, .03, .012, .038]];
    G.loft(sh.map(([z, hw, yb, yt]) => ({ c: [A.x, (yb + yt) / 2 - .003, A.z + z], a: [hw, 0, 0], b: [0, (yt - yb) / 2, 0], col: (cs, sn) => sn < -.5 ? sole : d.shoe, w: [[side + 'Foot', 1 - sst(.06, .11, z)], [side + 'ToeBase', sst(.06, .11, z)]] })), 8, { capA: 1, capB: 1, pow: 2.6 });
  }
  /* what the top adds: hood, collar, tie, pocket, lanyard */
  if (d.hood) { G.ball([0, 1.482, back(1.45) - .008], [.118, .056, .06], TOP, [['Spine2', .8], ['Neck', .2]], { seg: 10, lat: 5 });
    G.loft([{ c: [0, 1.47, -.022], a: [.098, 0, 0], b: [0, 0, -.09], col: TOP, w: [['Spine2', 1]] }, { c: [0, 1.525, -.02], a: [.08, 0, 0], b: [0, 0, -.076], col: shade(TOP, .86), w: [['Spine2', .6], ['Neck', .4]] }], 10);
    for (const s of [-1, 1]) G.strip([s * .03, 1.445, front(1.445) + .003], [s * .036, 1.33, front(1.33) + .004], .007, .004, 0xf2f2ee, [['Spine2', 1]]);
    G.flat([0, 1.13, front(1.13) + .002], .098, .052, .006, shade(TOP, .88), spineW(1.13)); }
  if (d.collar) G.loft([{ c: [0, 1.475, -.024], a: [.076, 0, 0], b: [0, 0, -.07], col: d.collar, w: [['Spine2', 1]] }, { c: [0, 1.522, -.02], a: [.066, 0, 0], b: [0, 0, -.063], col: d.collar, w: [['Spine2', .6], ['Neck', .4]] }], 10);
  if (d.shirt) { patch([[1.484, -.052, .052], [1.44, -.04, .04], [1.39, -.027, .027], [1.34, -.014, .014], [1.295, 0, 0]], d.shirt, .004); if (d.tie) patch([[1.462, -.013, .013], [1.44, -.019, .019], [1.415, -.012, .012], [1.33, -.018, .018], [1.26, -.021, .021], [1.232, 0, 0]], d.tie, .008); }
  if (d.lanyard) { const cy = 1.215, cz = front(cy) + .012, cw = [['Spine1', 1]];
    for (const s of [-1, 1]) G.strip([s * .056, 1.48, .034], [s * .006, cy + .05, cz], .009, .003, d.lanyard, [['Spine2', .6], ['Spine1', .4]]);
    G.flat([0, cy, cz], .03, .045, .003, 0xf6f6f2, cw); G.flat([0, cy + .031, cz + .001], .03, .012, .003, d.lanyard, cw); G.flat([0, cy - .008, cz + .0035], .015, .017, .0005, 0x9aa3ad, cw); }
  if (d.vest) { const rs = []; for (const y of [1.06, 1.142, 1.243, 1.334, 1.405, 1.452]) { const [rx, rz, zc] = tr(y), f = loose + .014; rs.push({ c: [0, y, zc], a: [rx + f - (y > 1.4 ? .016 : 0), 0, 0], b: [0, 0, -(rz + f)], col: d.vest, w: spineW(y), pow: lerp(3.4, 2, sst(1.03, 1.12, y)) }); } G.loft(rs, 12, { capA: 1 }); }
  /* carried things */
  if (d.pack) { const PW = [['Spine2', .7], ['Spine1', .3]], z0 = back(1.3) - .07, pk = (rows, dz, col) => G.loft(rows.map(([y, hw, hd]) => ({ c: [0, y, z0 - dz], a: [hw, 0, 0], b: [0, 0, -hd], col, w: PW })), 12, { capA: 1, capB: 1, pow: 4 });
    pk([[1.07, .095, .04], [1.1, .13, .072], [1.3, .136, .078], [1.43, .124, .072], [1.468, .08, .04]], 0, d.pack);
    pk([[1.1, .085, .03], [1.13, .105, .045], [1.27, .105, .045], [1.3, .08, .03]], .064, shade(d.pack, 1.4));
    G.flat([0, 1.36, z0 - .08], .08, .009, .002, d.packTrim ?? 0xdfe3e6, PW);
    for (const s of [-1, 1]) { const sx = s * (.092 + loose * .3); G.strip([sx, 1.452, back(1.44) - .01], [sx, 1.474 + loose * .4, front(1.45) - .03], .036, .012, shade(d.pack, 1.25), PW, [0, 1, 0]); G.strip([sx, 1.474 + loose * .4, front(1.45) - .03], [s * (.118 + loose * .3), 1.2, front(1.2) + .004], .036, .01, shade(d.pack, 1.25), PW); } }
  if (d.bag) { const BW = [['Spine', .6], ['Hips', .4]], s = d.bagSide || 1, x = s * (Math.max(tr(1.0)[0] + loose, HX) + (d.skirt ? .084 : .064));
    G.box([x, .99, -.05], [.042, 0, 0], [0, .105, 0], [0, 0, .135], d.bag, BW); G.strip([x, 1.09, -.05], [s * .125, 1.468, -.02], .028, .008, shade(d.bag, .8), [['Spine2', 1]], [s, .3, 0]); }
  return G.done();
}

/* ---------- wardrobe ---------- */
const SKIN = [0xf0c9a6, 0xe8b990, 0xdcab82, 0xf4d4b7], BLACK = [0x15110e, 0x1c1714, 0x241b15], BROWN = [0x3a2a1e, 0x4a3324], GREY = [0x8b8b8e, 0xa9a9aa];
const DES = {}, RNG = TX.rng(20240);
const rp = a => a[Math.floor(RNG() * a.length)], maybe = (p, v) => RNG() < p ? v : 0;
// each kind lists recipes; a recipe is drawn up once per colourway
const KIND = {
  rider: [() => ({ skin: SKIN[0], hair: 'short', hairCol: BLACK[0], helmet: 0xa6e22e, glasses: 1, top: 0x9bc93a, loose: .024, hood: 1, band: 1, hem: .99, legs: 0x27334b, cuff: 0x3a4a68, shoe: 0xf3f3ef, sole: 0xc9ccd0, pack: 0x23272e, packTrim: 0xe8f29a, lanyard: 0x2f6fb5, build: 1 })],
  office: [
    () => ({ hair: 'short', top: rp([0xe9eae6, 0xd6e1ee, 0xe4dfd4]), collar: 0xffffff, legs: rp([0x232a38, 0x3a3d44, 0x2b2b2e]), legStyle: 'wide', shoe: 0x1b1b1d, sole: 0x111113, lanyard: rp([0x2f6fb5, 0xe0622a, 0x1f8a5a]), phone: maybe(.5, 1) }),
    () => ({ hair: rp(['short', 'fringe']), glasses: 1, top: rp([0x8a93a0, 0x4a5568, 0x6b7a5e]), loose: .02, hood: 1, band: 1, hem: .99, legs: rp([0x27334b, 0x30353d]), cuff: 0x3a4a68, shoe: 0xf0f0ec, pack: rp([0x23272e, 0x2f3a4a, 0x3b3f36]), lanyard: 0x2f6fb5 }),
    () => ({ hair: 'short', top: rp([0x262a33, 0x3a3f4a, 0x1f2a3a]), loose: .012, hem: .95, shirt: 0xf0f0ec, collar: 0xf0f0ec, tie: maybe(.6, rp([0x8a2f35, 0x2a3f6a])), legs: 0x262a33, legStyle: 'wide', shoe: 0x1a1a1c, sole: 0x111113, lanyard: maybe(.6, 0xe0622a), bag: maybe(.4, 0x2a2622) }),
    () => ({ hair: 'bob', fem: 1, top: rp([0xe6dccc, 0xcfd9e6, 0xe6cfd2, 0xe8e6df]), collar: maybe(.5, 0xffffff), legs: rp([0x22252b, 0x3b3a3f, 0x4a4238]), legStyle: 'wide', shoe: rp([0x1c1c1e, 0xe9e6df]), lanyard: rp([0x2f6fb5, 0x1f8a5a]), bag: rp([0x6b4a32, 0x2a2622, 0xc9b79a]) }),
    () => ({ hair: 'long', fem: 1, top: rp([0x30384a, 0x6a7a8c, 0x8a6f5a]), loose: .012, hem: .93, shirt: 0xf0eee8, skirt: [1.02, .64, .035, rp([0x22252b, 0x4a4238, 0x30384a])], legStyle: 'bare', legSkin: maybe(.4, 0x1d1d20) || undefined, legs: 0x22252b, shoe: rp([0x1c1c1e, 0x8a6a4a]), sole: 0x18181a, lanyard: 0xe0622a, phone: 1 }),
    () => ({ hair: 'pony', fem: 1, glasses: maybe(.5, 1), top: rp([0xd9d4c8, 0xb9c4a8, 0xc8b4c4]), loose: .016, band: 1, hem: 1.0, legs: rp([0x27334b, 0x5a6a80]), legStyle: 'slim', cuff: 0x8a98ac, shoe: 0xf2f2ee, pack: rp([0x23272e, 0x8a5a3a]), lanyard: 0x1f8a5a })
  ],
  casual: [
    () => ({ hair: rp(['short', 'fringe']), top: rp([0xe9e9e4, 0x2b2b2e, 0x9a3a32, 0x2f5a7a, 0xd9a441]), sleeve: 'short', legs: rp([0x27334b, 0x4a5a70, 0x30353d]), cuff: 0x8a98ac, shoe: rp([0xf2f2ee, 0x1c1c1e, 0xc8322f]), cap: maybe(.35, rp([0x22252b, 0xf2f2ee, 0x2f5a7a])), phone: maybe(.5, 1) }),
    () => ({ hair: 'bob', fem: 1, top: rp([0xd9a441, 0xe6cfd2, 0xe8e6df, 0x8fae9a]), loose: .016, hem: 1.0, skirt: [1.03, .56, .05, rp([0x30384a, 0xe9e2d2, 0x5a4a3a])], legStyle: 'bare', legs: 0x30384a, shoe: 0xf2f2ee, sock: 0xf2f2ee, bag: rp([0xc9b79a, 0x6b4a32]), carry: maybe(.5, 0xe9e2d2) }),
    () => ({ hair: 'long', fem: 1, top: rp([0xe8e6df, 0x1f1f22, 0xc8b4c4]), sleeve: 'short', legs: rp([0x5a7a9a, 0x27334b, 0xe9e2d2]), legStyle: 'crop', shoe: rp([0xf2f2ee, 0xd9c7a8]), bag: 0x2a2622, phone: 1 }),
    () => ({ hair: rp(['fringe', 'short']), glasses: maybe(.4, 1), top: rp([0x5a6a4a, 0x6a5a4a, 0x30384a]), loose: .022, hood: 1, band: 1, hem: .98, legs: rp([0x22252b, 0x8a8478]), legStyle: 'shorts', shoe: 0xf2f2ee, sock: 0xf2f2ee, pack: maybe(.5, 0x23272e), carry: maybe(.3, 0xc9a877) }),
    () => ({ hair: 'bun', fem: 1, top: rp([0xe9dfd0, 0x8a3b32, 0x2f4a3a]), loose: .014, hem: .9, skirt: [.99, .72, .025, 0], legs: rp([0x22252b, 0x27334b]), legStyle: 'slim', shoe: rp([0x1c1c1e, 0x8a6a4a]), sole: 0x18181a, bag: 0xc9b79a }),
    () => ({ hair: 'crop', top: rp([0xe9e9e4, 0xd6e1ee]), collar: 0xf4f4f0, sleeve: 'short', legs: rp([0x8a8478, 0x3a3d44]), legStyle: 'wide', shoe: 0x6b4a32, sole: 0x2a2622, glasses: 1, carry: maybe(.5, 0xe9e2d2) })
  ],
  park: [
    () => ({ hair: 'crop', hairCol: rp(GREY), top: rp([0xc8322f, 0x2f6fb5, 0x2f8a5a, 0xe0802a]), loose: .02, collar: 0x22252b, hem: .97, legs: 0x2a2d33, shoe: rp([0x4a4238, 0x2a2d33]), sole: 0x18181a, cap: rp([0x22252b, 0xc8322f, 0xe9e2d2]), pack: maybe(.5, rp([0x2f4a3a, 0x8a2f35])) }),
    () => ({ hair: 'perm', fem: 1, hairCol: rp([0x3a3230, 0x5a5250, 0x2a2220]), top: rp([0x8a4a8a, 0xd9608a, 0x3f8a8a, 0xe6b83a]), loose: .02, collar: 0xf2f2ee, hem: .97, legs: rp([0x22252b, 0x3a3340]), shoe: rp([0xe9608a, 0xf2f2ee, 0x7a5aa0]) }),
    () => ({ hair: rp(['short', 'fringe']), top: rp([0xe9e9e4, 0x9fb4c8]), sleeve: 'short', legs: rp([0x4a5a70, 0x22252b]), legStyle: 'shorts', shoe: 0xf2f2ee, sock: 0xf2f2ee, cap: maybe(.5, 0x2f5a7a), phone: maybe(.4, 1) }),
    () => ({ hair: 'long', fem: 1, top: rp([0xe6cfd2, 0xe8e6df, 0xb9c4a8]), loose: .014, hem: 1.0, legs: rp([0x5a7a9a, 0x27334b]), legStyle: 'slim', shoe: 0xf2f2ee, bag: 0xc9b79a })
  ],
  jog: [
    () => ({ hair: 'pony', fem: 1, top: rp([0xe8502a, 0x2fa8c8, 0xf2e63a, 0xe9608a]), sleeve: 'short', legs: 0x1c1c1f, legStyle: 'slim', shoe: rp([0xf25a3a, 0x3ad0c0, 0xf2f2ee]), sole: 0xf2f2ee }),
    () => ({ hair: 'crop', top: rp([0x2b2b2e, 0x2f6fb5, 0xb7e23a]), sleeve: 'short', legs: rp([0x1c1c1f, 0x2f3a4a]), legStyle: 'shorts', shoe: rp([0xf25a3a, 0xb7e23a, 0xf2f2ee]), sole: 0xf2f2ee, sock: 0xf2f2ee, cap: maybe(.4, 0xf2f2ee) }),
    () => ({ hair: 'short', top: 0x30353d, vest: rp([0xb7e23a, 0xf2a03a]), loose: .006, legs: 0x1c1c1f, legStyle: 'slim', shoe: 0xf2f2ee, sole: 0xc8322f })
  ],
  delivery: [() => ({ hair: 'short', helmet: rp([0xd62a2a, 0x2b2b2e, 0xf2f2ee]), top: 0x2a2f38, loose: .02, collar: 0x1c1e22, hem: .96, vest: rp([0xe8502a, 0x2fa8c8]), legs: 0x22252b, shoe: 0x1c1c1e, sole: 0x111113 })],
  staff: [() => ({ hair: rp(['bob', 'short', 'pony']), top: 0xe9e9e4, collar: 0xf4f4f0, sleeve: 'short', vest: rp([0x2f4a3a, 0x3a2a20, 0x22252b]), legs: 0x22252b, legStyle: 'slim', shoe: 0x1c1c1e, sole: 0x111113 })]
};
const VARIANTS = 3; // colourways drawn up per recipe
function design(kind, r, v) {
  const list = KIND[kind] || KIND.office; r = r ?? Math.floor(Math.random() * list.length); v = kind === 'rider' ? 0 : v ?? Math.floor(Math.random() * VARIANTS);
  const key = kind + r + '_' + v;
  if (!DES[key]) { const d = list[r](); if (!['short', 'crop', 'fringe'].includes(d.hair) && d.fem === undefined) d.fem = 1;
    d.skin = d.skin ?? rp(SKIN); d.hairCol = d.hairCol ?? rp(d.fem ? [...BLACK, ...BROWN] : BLACK); d.build = d.build ?? lerp(.95, 1.08, RNG());
    DES[key] = { geo: build(d), tall: lerp(.93, 1.0, RNG()) * (d.fem ? .94 : 1), carry: !!d.carry }; }
  return DES[key];
}
const MIX = { office: ['office', 'office', 'office', 'casual'], casual: ['casual', 'casual', 'office', 'park'], park: ['park', 'park', 'casual', 'jog'], any: ['office', 'casual'] };

// a posable figure: root (faces +z), bones by short name, the skinned mesh, how tall the design stands (scale) and its measurements at scale 1
export function figure(kind = 'any', r, v) {
  if (kind === 'rider' && HERO) return modelFigure(HERO, 1);
  const k = r === undefined && MIX[kind] ? MIX[kind][Math.floor(Math.random() * MIX[kind].length)] : kind, D = design(k, r, v), fl = r === undefined && FOLK[k];
  if (fl && UNIFORM[k]) { const F = fl[TURN[k] = ((TURN[k] ?? -1) + 1) % fl.length]; return modelFigure(F, F.tall * lerp(.97, 1.03, FR())); }
  if (fl && FR() < FOLK_SHARE(fl.length)) { const F = fl[Math.floor(FR() * fl.length)]; return modelFigure(F, F.tall * lerp(.97, 1.03, FR())); }
  const { root, b } = cloneRig();
  const m = new THREE.SkinnedMesh(D.geo, MAT); m.castShadow = true; m.receiveShadow = true; root.add(m);
  m.bind(new THREE.Skeleton(KEEP.map(n => b[n]), INV), new THREE.Matrix4());
  m.boundingSphere = D.geo.boundingSphere.clone(); m.boundingBox = new THREE.Box3().setFromCenterAndSize(m.boundingSphere.center, new THREE.Vector3(1, 1, 1).multiplyScalar(m.boundingSphere.radius * 2));
  return { root, b, mesh: m, tall: D.tall, carry: D.carry, dim: DIM };
}
// the arm as it hangs when standing still: [[bone, quaternion]] (a hand with a bag in it swings less)
let HANG = null;
export function hang() { return HANG || (HANG = ['Arm', 'ForeArm', 'Hand'].map(n => ['Left' + n, new THREE.Quaternion().fromArray(clip('idle').tracks.find(t => t.name === PRE + 'Left' + n + '.quaternion').values, 0)])); }
export const kinds = () => Object.fromEntries(Object.entries(KIND).map(([k, l]) => [k, l.length]));
export function stats() { const o = {}; for (const k in DES) o[k] = DES[k].geo.index.count / 3; for (const k in FOLK) for (const F of FOLK[k]) o[F.name] = F.src.geometry.index.count / 3; return o; }
