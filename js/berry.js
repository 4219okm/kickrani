/* 킥라니 — the pink cup of the tight line (js/tightline.js): a strawberry latte that glows, on a strip of light along the ground, so that a line of three reads as a way
   through at 100 km/h. Three draws a cup (and one for the line's pillar), nothing of its own in the shader */
import * as THREE from 'three';
export const PINK = 0xff3fa8, CSS = '#ff7cc6';
let G = null;
// seen from afar the glow finds the line, from near it only blinds: under 16 m it draws back to a fifth
const near = (m, least) => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvFar = - mvPosition.z;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\ndiffuseColor.a *= mix( ${least}, 1., smoothstep( 6., 18., vFar ) );`); }; m.customProgramCacheKey = () => 'near' + least; return m; };
// the cup in one piece, its colours in the points (kept under white, or the glow of the picture washes them out): strawberry jam that runs up into the milk, pink milk, a white rim, a dome
// of cream with a berry on it, a striped straw. One side is lighter and carries a thin shine, so that it is round and turns
const N = 20, TAU = Math.PI * 2, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), JAM = [.5, .008, .05], MILK = [.86, .3, .42], TOP = [.9, .6, .66], CREAM = [.93, .8, .82], RIM = [.95, .93, .93], RED = [.72, .015, .03], LEAF = [.07, .34, .05];
function latte() {
  const P = [], C = [], I = [];
  // rings [height, radius, colour or colour(angle)] about the point (x, z), leaning by lx per metre
  const turn = (rings, n = N, x = 0, z = 0, lx = 0, y0 = 0) => { const b = P.length / 3; for (const [y, r, c] of rings) for (let i = 0; i <= n; i++) { const a = i / n * TAU, l = Math.cos(a - .9), k = .7 + .3 * (l * .5 + .5) ** 1.5; P.push(x + Math.sin(a) * r + (y - y0) * lx, y, z + Math.cos(a) * r); const q = typeof c === 'function' ? c(a) : c; C.push(...q.map(v => v * k)); }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const o = b + j * (n + 1) + i; I.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } };
  const run = h => a => mix(JAM, MILK, Math.min(1, Math.max(0, (h + Math.sin(a * 3 + 1) * .06 + Math.sin(a * 5) * .035) / .13))), shine = c => a => { const d = Math.abs(a - .75); return d < .17 ? mix(c, [1, .95, .97], .75) : c; }, wide = y => .17 + (y + .3) / .46 * .07;
  turn([[-.3, 0, JAM], [-.3, .17, JAM], ...[-.24, -.19, -.14, -.09, -.04, .01].map(y => [y, wide(y), a => shine(run(y + .17)(a))(a)]), [.08, wide(.08), shine(mix(MILK, TOP, .6))], [.15, wide(.15), shine(TOP)]]);
  turn([[.15, .242, RIM], [.155, .262, RIM], [.195, .262, RIM], [.2, .245, RIM], [.2, .235, CREAM], [.25, .222, CREAM], [.3, .185, shine(CREAM)], [.34, .13, CREAM], [.36, .06, CREAM], [.365, 0, CREAM]]);
  turn([[.33, 0, RED], [.345, .035, RED], [.385, .066, RED], [.425, .068, shine(RED)], [.45, .045, RED], [.455, 0, RED]], 10, .02, .02); turn([[.452, .07, LEAF], [.472, 0, LEAF]], 6, .02, .02);
  const S = []; for (let i = 0; i <= 6; i++) { const y = .27 + i * .055, c = i % 2 ? RIM : [.85, .1, .3]; if (i) S.push([y, .021, i % 2 ? [.85, .1, .3] : RIM]); if (i < 6) S.push([y, .021, c]); } turn(S, 7, -.1, -.02, -.3, .27);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const mats = dot => {
  const cup = latte(); cup.userData.shared = 1;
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
