/* 킥라니 — the pink cup of the tight line (js/tightline.js): a strawberry latte that glows, on a strip of light along the ground, so that a line of three reads as a way
   through at 100 km/h. Three draws a cup (and one for the line's pillar), nothing of its own in the shader */
import * as THREE from 'three';
export const PINK = 0xff3fa8, CSS = '#ff7cc6';
let G = null;
// seen from afar the glow finds the line, from near it only blinds: under 16 m it draws back to a fifth
const near = (m, least) => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvFar = - mvPosition.z;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\ndiffuseColor.a *= mix( ${least}, 1., smoothstep( 6., 18., vFar ) );`); }; m.customProgramCacheKey = () => 'near' + least; return m; };
const mats = dot => {
  const cup = new THREE.LatheGeometry([[0, -.3], [.17, -.3], [.24, .16], [.25, .16], [.25, .22], [.2, .3], [.1, .36], [0, .37]].map(p => new THREE.Vector2(...p)), 14), n = cup.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = cup.attributes.position.getY(i), q = y > .15 ? [1, .92, .97] : y > .05 ? [1, .72, .86] : [1, .16, .5]; c.set(q, i * 3); } cup.setAttribute('color', new THREE.BufferAttribute(c, 3)); cup.userData.shared = 1;
  const strip = new THREE.PlaneGeometry(.62, 2.5, 1, 2).rotateX(-Math.PI / 2); strip.userData.shared = 1;
  return { cup, strip, body: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), halo: near(new THREE.SpriteMaterial({ map: dot, color: PINK, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), .2),
    line: near(new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: .62, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .35) };
};
// up: how high the cup's middle is over the ground; dot: the pick-ups' soft round light
// beam: { geo, map } for the first of a line: a pillar of light that is seen from afar
export function make(dot, up = .95, beam = null) {
  G ||= mats(dot); const g = new THREE.Group(), m = new THREE.Mesh(G.cup, G.body), halo = new THREE.Sprite(G.halo), line = new THREE.Mesh(G.strip, G.line); halo.scale.setScalar(2.5); line.position.y = .045 - up; line.renderOrder = 1; g.add(m, halo, line);
  if (beam) { G.beam ||= near(new THREE.MeshBasicMaterial({ map: beam.map, color: PINK, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), .15); const b = new THREE.Mesh(beam.geo, G.beam); b.position.y = 1.6; b.scale.x = 1.5; g.add(b); }
  g.userData.fx = { halo, ring: { scale: { setScalar() { } } }, s: 2.5, rs: 1 }; g.userData.line = line; return g;
}
