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
