/* 킥라니 — the cars that stand in the rooms (the yard of the flats, the car park, the side streets): the very models that drive on the roads
   (js/actors.js). The picture on each is laid into its points (js/thin.js), so it can be thinned well, and all cars of one model in a piece of
   a room are one draw, each with a paint of its own. The few the rider is about to pass are drawn finely, the rest coarsely. */
import * as THREE from 'three';
import * as ACT from '../actors.js';
import { tinted, coarser } from '../thin.js';
const SHAPES = {}; const MATS = {}; let MOB = false;
export const init = mob => { MOB = mob; };
export const KINDS = ['evsedan', 'evsuv', 'citycar', 'van', 'truck'];   // as the rooms number them: saloon, tall one, small one, box on wheels, small truck
// how much of a model is left, close by and further off: [share of its triangles, how far its shape may give]; and up to how many metres ahead 'close by' goes
const KEEP = { mob: [[.085, .02], [.065, .06]], desk: [[.24, .012], [.085, .02]] }, NEAR = { mob: 24, desk: 45 };
// a model's two forms, its nose to -z, its wheels at 0: { len, wid, white, paints, near, far }. null: the models have not come in
export function shape(k) {
  const kind = KINDS[k]; if (SHAPES[kind] !== undefined) return SHAPES[kind]; const m = ACT.carModel(kind); if (!m) return null;   // (they may still come)
  const p = [], n = [], t = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [geo, at] of m.parts) { const a = geo.attributes, b = p.length / 3; nm.getNormalMatrix(at);
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(at); p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); t.push(a.uv.getX(i), a.uv.getY(i)); } for (const i of geo.index.array) ix.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix);
  const two = tinted(g, m.mat, KEEP[MOB ? 'mob' : 'desk']); if (!two) return SHAPES[kind] = null;
  return SHAPES[kind] = { len: m.len, wid: m.wid, white: m.white, paints: m.paints, near: two[0], far: two[1] };
}
// a paint of the model's own by a number 0..1; a colour of the room's own as a paint over the picture's white
export const paintOf = (s, q) => { let a = q * s.paints.reduce((e, w) => e + w.w, 0); for (const w of s.paints) if ((a -= w.w) < 0) return w.c; return s.paints[0].c; };
export const paintAs = (s, c) => c.map((v, i) => v / s.white[i]);
// lit: light it gets from lamps the scene knows nothing of (a hall's tubes). At a car's outline what is handed on from point to point runs past its ends: held within them, or hard white specks come out
function mat(lit = 0) {
  if (MATS[lit]) return MATS[lit]; const m = MATS[lit] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.15 }); m.name = 'fleet';
  m.onBeforeCompile = sh => {
    sh.uniforms.uLit = { value: lit };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFar; attribute vec3 iPaint; varying vec3 vFar, vPaint;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFar = aFar.xyz; vPaint = iPaint;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFar, vPaint; uniform float uLit;').replace('#include <color_fragment>', '#include <color_fragment>\n\tvec3 far = clamp( vFar, 0., 1. ); diffuseColor.rgb = max( diffuseColor.rgb, 0. ) * mix( vec3( 1. ), max( vPaint, 0. ), far.x );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( far.y, .3, far.x );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = mix( far.z, .3, far.x );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uLit * ( .6 + .4 * normal.y );');
  };
  m.customProgramCacheKey = () => 'fleet'; return m;
}
const inst = (g, n, lit) => { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.userData.shared = 1; q.setAttribute('iPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); return new THREE.InstancedMesh(q, mat(lit), n); };
// n cars of one shape (g: its near or far form), to be driven about by whoever asked for them; their paint is the attribute iPaint
export const many = (g, n, lit) => inst(g, n, lit);
// a shape for the traffic of a road one looks down on: well under half of the far form
export const small = s => s.small ||= coarser(s.far, .42, .06);
// one car by itself, finely drawn, at 0 (null: no models)
export function one(k, c, lit) { const s = shape(k); if (!s) return null; const m = inst(s.near, 1, lit); m.setMatrixAt(0, new THREE.Matrix4()); m.geometry.attributes.iPaint.setXYZ(0, ...paintAs(s, c)); m.castShadow = m.receiveShadow = true; m.userData.len = s.len; return m; }
const O = new THREE.Object3D();
// puts cars into a piece of a room (js/rooms.js Plot). list: [{ k: which of KINDS, c: its paint, x, y, u, yaw }]
export function stand(P, list, lit) {
  const by = new Map(); for (const q of list) { const s = shape(q.k); if (s) by.has(q.k) ? by.get(q.k).push(q) : by.set(q.k, [q]); }
  const sets = []; for (const [k, L] of by) { const s = shape(k), two = [s.near, s.far].map((g, i) => {
    const m = inst(g, L.length, lit); m.castShadow = m.receiveShadow = true; m.name = 'fleet ' + KINDS[k] + i; m.count = 0; m.visible = false; P.stand(m, 0, 0, P.dc); return m; }); sets.push([L, two]); }
  const reach = NEAR[MOB ? 'mob' : 'desk']; let was = null;
  const sort = u => { for (const [L, two] of sets) { const n = [0, 0];
    for (const q of L) { const a = q.u - u, i = a > -8 && a < reach && Math.abs(q.x) < 14 ? 0 : 1, m = two[i], j = n[i]++; O.position.set(q.x, q.y || 0, P.z(q.u)); O.rotation.y = q.yaw; O.updateMatrix(); m.setMatrixAt(j, O.matrix); m.geometry.attributes.iPaint.setXYZ(j, q.c[0], q.c[1], q.c[2]); }
    two.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.iPaint.needsUpdate = true; m.computeBoundingSphere(); }); } };
  sort(P.a - 99); P.tick(u => { const s = Math.floor(u / 4); if (s !== was) { was = s; sort(u); } });
}
