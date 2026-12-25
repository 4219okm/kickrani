// A lighter copy of a mesh for the distance (a car 13 000 triangles, a person 4 000, a street light 2 500, whether it fills the screen or
// six pixels). The copy is only a shorter list of triangles over the same points (meshoptimizer's simplifier, js/vendor), so it costs next
// to no memory, a skinned mesh keeps its weights and moves with the same bones, and the picture on it stays in place.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from './vendor/meshopt_simplifier.js';
const KEPT = new WeakMap(), W = [.3, .3, .3, .6, .6]; let ready = false;
try { if (MS.supported) { await MS.ready; ready = true; } } catch (e) { }   // a page that may not run WebAssembly draws the meshes whole
// a plain list of an attribute's numbers, as the shader sees them (they may be stored squeezed, or woven in with others)
function plain(a, s, out, w, o) { for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) out[i * w + o + c] = a.getComponent(i, c); }
// keep: the share of triangles to be left; err: how far the shape may give, as a share of its size. Returns the mesh itself where there is
// nothing to win (or no WebAssembly)
export function thin(geo, keep = .25, err = .02) {
  const kept = KEPT.get(geo) || KEPT.set(geo, {}).get(geo), id = keep + '/' + err; if (kept[id]) return kept[id];
  const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv; if (!ready || !geo.index || !p) return geo;
  const P = new Float32Array(p.count * 3), A = new Float32Array(p.count * 5); plain(p, 3, P, 3, 0); if (n) plain(n, 3, A, 5, 0); if (t) plain(t, 2, A, 5, 3);
  const ix = geo.index.array, src = new Uint32Array(ix.length); src.set(ix);
  const [out] = MS.simplifyWithAttributes(src, P, 3, A, 5, W, null, Math.max(3, Math.floor(ix.length * keep / 3)) * 3, err, ['Permissive', 'Prune']);
  if (out.length > ix.length * .85) return kept[id] = geo;
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(out) : out, 1));
  if (!geo.boundingBox) geo.computeBoundingBox(); if (!geo.boundingSphere) geo.computeBoundingSphere(); g.boundingBox = geo.boundingBox.clone(); g.boundingSphere = geo.boundingSphere.clone(); g.userData.shared = 1;
  return kept[id] = g;
}

/* A model whose picture is laid out in hundreds of small shards goes to pieces when it is thinned: a triangle that spans what were three
   shards shows whatever lies between them, and a car looked like crumpled foil. For the distance such a picture is first laid into the
   points themselves (colour, paint, roughness, metal: averages of what their triangles show), then thinned by shape and colour. */
const PIX = new Map(), LIN = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4), PW = 512;
function pixels(t) {
  if (PIX.has(t)) return PIX.get(t); const c = document.createElement('canvas'); c.width = c.height = PW; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, PW, PW);
  const d = g.getImageData(0, 0, PW, PW).data; if (PIX.size > 3) PIX.delete(PIX.keys().next().value); PIX.set(t, d); return d;
}
export const tintable = m => !!(ready && m && m.isMeshStandardMaterial && m.map && m.map.image && !m.emissiveMap && !m.transparent && !m.alphaTest);
// geo with mat's picture in its points, once for each [keep, err]; all of them share one short list of points. null: could not
export function tinted(geo, mat, keeps) {
  if (!tintable(mat) || !geo.index || !geo.attributes.uv || !geo.attributes.normal) return null;
  let D, O; try { D = pixels(mat.map); O = mat.roughnessMap && mat.roughnessMap.image ? pixels(mat.roughnessMap) : null; } catch (e) { return null; }
  const at = geo.attributes, n = at.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), ix = Uint32Array.from(geo.index.array); plain(at.position, 3, P, 3, 0); plain(at.normal, 3, N, 3, 0); plain(at.uv, 2, U, 2, 0);
  // points that lie on one another (the seams of the picture) take one colour together
  const same = new Map(), id = new Uint32Array(n); if (!geo.boundingSphere) geo.computeBoundingSphere(); const q = 8000 / geo.boundingSphere.radius;
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * q) + ',' + Math.round(P[i * 3 + 1] * q) + ',' + Math.round(P[i * 3 + 2] * q); let j = same.get(k); if (j === undefined) same.set(k, j = same.size); id[i] = j; }
  const S = new Float32Array(same.size * 7), W4 = [[.34, .33, .33], [.62, .19, .19], [.19, .62, .19], [.19, .19, .62]], paint = !!(mat.userData.paint && O);
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2]; for (const w of W4) {
    const u = w[0] * U[a * 2] + w[1] * U[b * 2] + w[2] * U[c * 2], v = w[0] * U[a * 2 + 1] + w[1] * U[b * 2 + 1] + w[2] * U[c * 2 + 1], x = Math.floor((u - Math.floor(u)) * PW) % PW, vv = v - Math.floor(v), y = Math.floor((mat.map.flipY ? 1 - vv : vv) * PW) % PW, k = (y * PW + x) * 4;
    for (let j = 0; j < 3; j++) { const e = id[j === 0 ? a : j === 1 ? b : c] * 7, f = w[j]; S[e] += LIN[D[k]] * f; S[e + 1] += LIN[D[k + 1]] * f; S[e + 2] += LIN[D[k + 2]] * f; S[e + 3] += (paint ? O[k] / 255 : 0) * f; S[e + 4] += (O ? O[k + 1] / 255 : .6) * f; S[e + 5] += (O ? O[k + 2] / 255 : 0) * f; S[e + 6] += f; } } }
  const A = new Float32Array(n * 7); for (let i = 0; i < n; i++) { const e = id[i] * 7, f = S[e + 6] || 1; for (let c = 0; c < 3; c++) { A[i * 7 + c] = N[i * 3 + c]; A[i * 7 + 3 + c] = Math.sqrt(S[e + c] / f); } A[i * 7 + 6] = S[e + 3] / f; }
  const lists = keeps.map(([keep, err]) => MS.simplifyWithAttributes(ix, P, 3, A, 7, [.3, .3, .3, .5, .5, .5, .3], null, Math.max(3, Math.floor(ix.length * keep / 3)) * 3, err, ['Permissive', 'Prune'])[0]);
  const to = new Int32Array(n).fill(-1), used = []; for (const l of lists) for (const i of l) if (to[i] < 0) { to[i] = used.length; used.push(i); }
  const cut = a => { const s = a.itemSize, B = a.isInterleavedBufferAttribute, src = B ? a.data.array : a.array, st = B ? a.data.stride : s, o = B ? a.offset : 0, r = new src.constructor(used.length * s); used.forEach((i, j) => { for (let c = 0; c < s; c++) r[j * s + c] = src[i * st + o + c]; }); return new THREE.BufferAttribute(r, s, a.normalized); };
  const col = new Uint16Array(used.length * 3), far = new Uint8Array(used.length * 4); used.forEach((i, j) => { const e = id[i] * 7, f = S[e + 6] || 1; for (let c = 0; c < 3; c++) { col[j * 3 + c] = Math.round(S[e + c] / f * 65535); far[j * 4 + c] = Math.round(S[e + 3 + c] / f * 255); } });
  const parts = { color: new THREE.BufferAttribute(col, 3, true), aFar: new THREE.BufferAttribute(far, 4, true) }; for (const k in at) if (k !== 'uv' && k !== 'color' && k !== 'tangent' && !/^uv\d/.test(k)) parts[k] = cut(at[k]);
  if (!geo.boundingBox) geo.computeBoundingBox();
  return lists.map(l => { const g = new THREE.BufferGeometry(); for (const k in parts) g.setAttribute(k, parts[k]); const I = used.length < 65536 ? new Uint16Array(l.length) : new Uint32Array(l.length); l.forEach((i, j) => { I[j] = to[i]; }); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingBox = geo.boundingBox.clone(); g.boundingSphere = geo.boundingSphere.clone(); g.userData.shared = 1; return g; });
}
// what such a copy wears in place of mat: its paint over the colours in the points
const FARM = new WeakMap(), WHITE = new THREE.Color(1, 1, 1);
export function farMat(mat) {
  if (FARM.has(mat)) return FARM.get(mat); const u = mat.userData.paint || { c: WHITE, metal: 0, rough: .4 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, color: mat.color, roughness: 1, metalness: 1, side: mat.side, envMapIntensity: mat.envMapIntensity }); m.name = 'far';
  m.onBeforeCompile = sh => {
    sh.uniforms.uPaint = { value: u.c }; sh.uniforms.uPM = { value: new THREE.Vector2(u.metal, u.rough) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFar; varying vec3 vFar;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFar = aFar.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFar; uniform vec3 uPaint; uniform vec2 uPM;').replace('#include <color_fragment>', '#include <color_fragment>\n\tvec3 far = clamp( vFar, 0., 1. ); diffuseColor.rgb = max( diffuseColor.rgb, 0. ) * mix( vec3( 1. ), uPaint, far.x );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( far.y, uPM.y, far.x );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = mix( far.z, uPM.x, far.x );');
  };
  m.customProgramCacheKey = () => 'farpaint'; FARM.set(mat, m); return m;
}
// one of those forms made coarser still, for cars seen from a height or right across a road: over the same points, so it costs next to nothing
export function coarser(g, keep, err) {
  const at = g.attributes, n = at.position.count, P = new Float32Array(n * 3), A = new Float32Array(n * 7); plain(at.position, 3, P, 3, 0); plain(at.normal, 3, A, 7, 0); plain(at.color, 3, A, 7, 3); plain(at.aFar, 1, A, 7, 6); for (let i = 0; i < n; i++) for (let c = 3; c < 6; c++) A[i * 7 + c] = Math.sqrt(A[i * 7 + c]);
  const ix = Uint32Array.from(g.index.array), l = MS.simplifyWithAttributes(ix, P, 3, A, 7, [.2, .2, .2, .5, .5, .5, .3], null, Math.max(3, Math.floor(ix.length * keep / 3)) * 3, err, ['Permissive'])[0];
  const q = new THREE.BufferGeometry(); for (const k in at) q.setAttribute(k, at[k]); q.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(l) : l, 1)); q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere; q.userData.shared = 1; return q;
}
