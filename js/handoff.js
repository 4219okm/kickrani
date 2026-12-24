// The hand-off on a mission: the ring the rider rides through, and the customer waiting by a post at the kerb.
import * as THREE from 'three';
import * as ACT from './actors.js';

const ringMat = new THREE.MeshBasicMaterial({ color: 0x9dff3a, transparent: true, opacity: .95, toneMapped: false });
const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, toneMapped: false });
const beamMat = new THREE.MeshBasicMaterial({ color: 0x9dff3a, vertexColors: true, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
// light has no edge: the pillar is brightest where one looks through the middle of it, and thins out as the rider comes near, so that the ring itself is what is left to aim at
export const soft = m => { m.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBeam;').replace('#include <project_vertex>', '#include <project_vertex>\nvBeam = vec2( abs( normalize( normalMatrix * normal ).z ), -mvPosition.z );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBeam;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= pow( vBeam.x, 2.4 ) * mix( .1, 1., smoothstep( 10., 48., vBeam.y ) );');
}; m.customProgramCacheKey = () => 'beam'; return m; };
soft(beamMat);
const carRing = ringMat.clone(), carBeam = soft(beamMat.clone()); carRing.color.setHex(0xffb02e); carBeam.color.setHex(0xffb02e);   // the ring beside a moving car: worth double
const postMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: .5 }), bandMat = new THREE.MeshStandardMaterial({ color: 0x9dff3a, roughness: .4, emissive: 0x3a6a10 });
const ringGeo = new THREE.TorusGeometry(.8, .085, 10, 48), coreGeo = new THREE.TorusGeometry(.25, .025, 6, 32), poolGeo = new THREE.CircleGeometry(1.5, 28);   // pool: the ring's light on the ground under it
poolGeo.rotateX(-Math.PI / 2); { const c = new Float32Array(poolGeo.attributes.position.count * 3); c.fill(1, 0, 3); poolGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const poolMat = new THREE.MeshBasicMaterial({ color: 0x9dff3a, vertexColors: true, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }), carPool = poolMat.clone(); carPool.color.setHex(0xffb02e);
const beamGeo = new THREE.CylinderGeometry(.8, .8, 18, 32, 6, true), postGeo = new THREE.CylinderGeometry(.07, .08, 1.1, 12), bandGeo = new THREE.CylinderGeometry(.085, .085, .18, 12);
{ const p = beamGeo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.pow(1 - (p.getY(i) + 9) / 18, 1.4), i * 3, i * 3 + 3); beamGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }   // it thins out upward
let dim = 0; export const dusk = k => { dim = k; };   // after dark the same light would drown the street: a thin faint thread then
for (const g of [ringGeo, coreGeo, poolGeo, beamGeo, postGeo, bandGeo]) g.userData.shared = 1;

// ring 1.6 m across, standing across the lane at riding height, an 18 m light pillar over it (seen over a bus from the rider's eye level);
// the small inner ring marks PERFECT
export function makeRing(kind) {
  const car = kind === 'car', g = new THREE.Group(), r = new THREE.Mesh(ringGeo, car ? carRing : ringMat), c = new THREE.Mesh(coreGeo, coreMat), b = new THREE.Mesh(beamGeo, car ? carBeam : beamMat), l = new THREE.Mesh(poolGeo, car ? carPool : poolMat);
  r.position.y = c.position.y = 1.05; b.position.y = 9; l.position.y = .04; g.add(r, c, b, l);
  g.userData.pulse = t => { const k = 1 + Math.sin(t * 6) * .05; r.scale.setScalar(k); b.material.opacity = (.6 + .08 * Math.sin(t * 3)) * (1 - .62 * dim); b.scale.x = b.scale.z = 1 - .6 * dim; };
  g.userData.ring = r; return g;
}
// a post at the kerb with a band of the ring's colour, and the customer waiting beside it on the sidewalk (side: which side of the road)
export function makePost(side) {
  const g = new THREE.Group(), p = new THREE.Mesh(postGeo, postMat), band = new THREE.Mesh(bandGeo, bandMat);
  p.position.y = .55; band.position.y = .95; g.add(p, band);
  const c = ACT.person('office', 'idle'); c.position.set(side * .9, 0, .3); c.rotation.y = -side * Math.PI / 2; g.add(c);   // faces the road
  g.userData.customer = c; return g;
}
// the best run's ghost: a see-through copy of the rider and scooter (as they stand when it is made), never casting a shadow
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
export function makeGhost(riderRoot) {
  const g = cloneSkinned(riderRoot), mats = new Map();
  g.traverse(o => {
    o.castShadow = o.receiveShadow = false; if (o.isLight) o.visible = false;
    if (!o.material) return;
    const one = m => { if (!mats.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = .35; c.depthWrite = false; if (c.emissive) c.emissive.setHex(0x3a6a10); mats.set(m, c); } return mats.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  g.userData.ghost = 1; return g;
}
