/* 킥라니 — trees made from a real one: a scanned tree (Poly Haven, CC0) whose thirty thousand leaves tools/trees/bake.mjs has gathered
   into bunches and photographed onto cards. Here the cards and the scanned wood become the few shapes the street is planted with.
   near and far are the same tree, so its outline does not change as it comes closer; far has fewer, larger cards. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SCAN = { data: null, leaf: null, bark: null, twig: null };   // the baked file and the materials (city.js makes them)

// o: s scale (the scan stands 4.5 m high), fat: how wide against its height, stem: how much longer its bare stem is drawn out
// (so that the crown of a tree beside the way starts above everyone's head), turn: a second crown turned this far, laid into the first
export function scanTree(o, far) {
  const D = SCAN.data, FORK = 1.45, sy = o.s * (o.tall || 1), sx = o.s * o.fat, lift = FORK * (o.stem - 1), mx = D.mid[0] * .5, mz = D.mid[2] * .5;
  const X = x => x * sx, Y = y => (y < FORK ? y * o.stem : y + lift) * sy;
  // the crown leans the way the scanned one grew: draw it back over its stem as it goes up
  const back = y => Math.min(1, Math.max(0, (y - .6) / 1.8));
  const at = (x, y, z, c, s) => { const k = back(y), a = x - mx * k * 2, b = z - mz * k * 2; return [X(a * c + b * s), Y(y), X(-a * s + b * c)]; };
  const wood = [];
  for (const k of ['trunk', 'bough']) {
    const w = D.wood[k][far ? 'far' : 'near'], P = new Float32Array(w.p.length), g = new THREE.BufferGeometry();
    for (let i = 0; i < P.length; i += 3) { const q = at(w.p[i], w.p[i + 1], w.p[i + 2], 1, 0); P[i] = q[0]; P[i + 1] = q[1]; P[i + 2] = q[2]; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(w.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(w.uv), 2)); g.setIndex(w.i); wood.push(g);
  }
  const cards = D.cards[far ? 'far' : 'near'], P = [], N = [], U = [], C = [], I = [], lo = Y(D.lo[1]), hi = Y(D.hi[1]), cy = lo + (hi - lo) * .42, R = X((D.hi[0] - D.lo[0] + D.hi[2] - D.lo[2]) / 4), H = (hi - lo) / 2, v = new THREE.Vector3(), n = new THREE.Vector3();
  const sets = o.turn ? [[0, 1], [o.turn, .93]] : [[0, 1]];
  for (const [t, q] of sets) { const c = Math.cos(t), s = Math.sin(t);
    for (const k of cards) {
      const u0 = (k.k % D.cols) / D.cols, v1 = 1 - Math.floor(k.k / D.cols) / D.rows, du = 1 / D.cols, dv = 1 / D.rows, o4 = P.length / 3, e = .5 / 128;
      for (const [i, j] of [[0, 2], [1, 2], [0, 3], [1, 3]]) {
        const a = k.b[i], b = k.b[j], p = at(k.c[0] + k.rx[0] * a + k.ry[0] * b, k.c[1] + k.rx[1] * a + k.ry[1] * b, k.c[2] + k.rx[2] * a + k.ry[2] * b, c, s), w = [p[0] * q, p[1], p[2] * q]; P.push(...w);
        // lit as a part of the whole crown: the normal leaves its middle; and the deeper in and the lower down, the less sky it sees
        v.set(w[0] / R, (w[1] - cy) / H, w[2] / R); const r = v.length(); n.copy(v).setY(v.y * .9 + .25).normalize(); N.push(n.x, n.y, n.z);
        const up = Math.max(0, Math.min(1, (w[1] - lo) / (hi - lo))), f = Math.min(1, Math.max(0, (r - .25) / .75)); const sh = (.34 + .66 * f * f) * (.68 + .32 * up); C.push(sh, sh, sh);
        U.push(u0 + (i === 0 ? e : 1 - e) * du, v1 - (j === 3 ? e : 1 - e) * dv);
      }
      I.push(o4, o4 + 1, o4 + 2, o4 + 1, o4 + 3, o4 + 2);
    } }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); leaf.setIndex(I);
  const out = { bark: mergeWood(wood), leaf }; out.bark.userData.shared = leaf.userData.shared = 1; return out;
}
// a clipped bush: the same bunches of leaves gathered into a low round heap of radius r (the callers squash and scale it); every
// bunch stands a little out of the heap's face, and the ones inside keep the light from showing through
export function scanBush(seed, r) {
  let q = seed; const rnd = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647, D = SCAN.data, cards = D.cards.near, P = [], N = [], U = [], C = [], I = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), M = 74;
  for (let i = 0; i < M; i++) {
    const k = cards[Math.floor(rnd() * cards.length)], y = 1 - (i + .5) / M * 1.55, t = i * 2.39996 + rnd() * .5, w = Math.sqrt(Math.max(0, 1 - y * y)), deep = i % 4 === 3 ? .5 : .74 + rnd() * .2;
    n.set(Math.cos(t) * w, y, Math.sin(t) * w); v.copy(n).multiplyScalar(r * deep);
    a.set(-n.z, (rnd() - .5) * .5, n.x).normalize(); if (a.lengthSq() < .5) a.set(1, 0, 0); b.crossVectors(n, a).normalize(); const sp = rnd() * 6.283, ca = Math.cos(sp), sa = Math.sin(sp), lean = (rnd() - .5) * .9;
    const ax = a.clone().multiplyScalar(ca).addScaledVector(b, sa).addScaledVector(n, lean).normalize(), bx = b.clone().multiplyScalar(ca).addScaledVector(a, -sa).normalize(), size = r * (.62 + rnd() * .22);
    const u0 = (k.k % D.cols) / D.cols, v1 = 1 - Math.floor(k.k / D.cols) / D.rows, du = 1 / D.cols, dv = 1 / D.rows, o4 = P.length / 3, e = .5 / 128, sh = (deep < .6 ? .45 : .8 + rnd() * .2) * (.62 + .38 * Math.min(1, Math.max(0, y + .4)));
    for (const [i2, j2] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = (i2 - .5) * 2 * size, z = (j2 - .5) * 2 * size; P.push(v.x + ax.x * x + bx.x * z, v.y + ax.y * x + bx.y * z, v.z + ax.z * x + bx.z * z);
      const m = new THREE.Vector3(P[P.length - 3], P[P.length - 2] + r * .35, P[P.length - 1]).normalize(); N.push(m.x, m.y, m.z); C.push(sh, sh, sh); U.push(u0 + (i2 ? 1 - e : e) * du, v1 - (j2 ? e : 1 - e) * dv);
    }
    I.push(o4, o4 + 1, o4 + 2, o4 + 1, o4 + 3, o4 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  g.userData.shared = 1; return g;
}
// stem and boughs in one draw: the boughs' bark lies in the upper half of the sheet (barkSheet)
function mergeWood([t, b]) {
  for (const [g, y] of [[t, 0], [b, .5]]) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const f = u.getY(i) - Math.floor(u.getY(i)); u.setXY(i, u.getX(i), y + .004 + (1 - f) * .492); } }
  return mergeGeometries([t, b]);
}
export function barkSheet(trunk, twig) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'); g.drawImage(twig, 0, 0, 512, 512); g.drawImage(trunk, 0, 512, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// The leaves' material: the cards' own picture and normals over the crown's, light let through from behind (yellower than what they
// throw back), their cover kept as they shrink with distance, and the crown swaying a little
// after dark the street lights nearest the rider light the crowns beside them from below: LAMPS_LIT holds where their heads are (w: how bright)
export const LAMPS_LIT = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, LAMP_ON = { value: 0 };
// a leaf's material again, for another colour or picture. (clone() writes userData out as text, and with the shadow's material in it the leaves' picture too: 75 ms a time)
export function leafCopy(L) {
  const u = L.userData; L.userData = {}; const m = L.clone(); L.userData = u;
  m.onBeforeCompile = L.onBeforeCompile; m.customProgramCacheKey = L.customProgramCacheKey; m.userData = { depth: u.depth }; return m;
}
// o (js/willow.js): key, vert and frag: what its vertices and its picture are given besides; sway: how it moves, thru: how light comes through, in place of the crown's;
// past: only what stands this many times the shadow's own allowance (.1 m, js/main.js) nearer the sun throws shade on it.
// Without alpha and nor the picture's own alpha is the leaves' outline, its smaller copies kept as full as it is
export function leafMat(map, alpha, nor, tint, wind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaMap: alpha, normalMap: nor, color: tint, alphaTest: .42, side: THREE.DoubleSide, roughness: .72, metalness: 0, envMapIntensity: .85, vertexColors: true });
  m.alphaToCoverage = true; m.normalScale.set(.85, .85);
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: alpha, map: alpha ? null : map, alphaTest: .4, side: THREE.DoubleSide });
  const LB = THREE.ShaderChunk.lights_fragment_begin, cut = LB.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), head = LB.slice(0, cut), tail = LB.slice(cut).replace('directionalLightShadow.shadowBias', m => o.past ? `${m} * ${o.past.toFixed(1)}` : m).replace('RE_Direct( directLight,', `{ float thr = saturate( dot( geometryViewDir, - directLight.direction ) ), wrap = saturate( .35 - .65 * dot( geometryNormal, directLight.direction ) );
			${o.thru || 'reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3( 1.15, 1.3, .35 ) * ( pow( thr, 5. ) * .5 + wrap * .22 ) * RECIPROCAL_PI * vColor.r;'} }
		directLight.color *= .72;   // a leaf in full sun is green, not white
		RE_Direct( directLight,`);
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = wind; sh.uniforms.uWay = wind.way || { value: 0 }; sh.uniforms.uLamps = LAMPS_LIT; sh.uniforms.uLampOn = LAMP_ON;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind, uWay; uniform float uLampOn; uniform vec4 uLamps[ 8 ]; varying float vLamp;' + (o.vert || '')).replace('#include <project_vertex>', `#include <project_vertex>
      vLamp = 0.;
      if ( uLampOn > .01 ) {
      #ifdef USE_INSTANCING
        vec3 lw = ( modelMatrix * instanceMatrix * vec4( transformed, 1. ) ).xyz, ln = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * objectNormal );
      #else
        vec3 lw = ( modelMatrix * vec4( transformed, 1. ) ).xyz, ln = normalize( mat3( modelMatrix ) * objectNormal );
      #endif
        for ( int i = 0; i < 8; i ++ ) { vec3 to = uLamps[ i ].xyz - lw; float d2 = dot( to, to ); vLamp += uLamps[ i ].w * saturate( .3 + .7 * dot( ln, to ) / sqrt( d2 + .01 ) ) * ( 1. - smoothstep( 30., 110., d2 ) ) / ( 1. + d2 * .16 ); }
        vLamp *= uLampOn;
      }`).replace('#include <begin_vertex>', `#include <begin_vertex>
      {
      #ifdef USE_INSTANCING
        vec3 at = ( modelMatrix * vec4( instanceMatrix[3].xyz, 1. ) ).xyz;
      #else
        vec3 at = modelMatrix[3].xyz;
      #endif
        // wx, wd: where it stands, across and along the way. A row of trees sways each in its own time, and the gusts run along it
        float wx = at.x, wd = uWay - at.z, gust = .62 + .38 * sin( uWind * .43 + wd * .031 + 1.7 * sin( uWind * .17 + wd * .013 ) );
        ${o.sway || `float ph = wx * 1.7 + wd * .83 + position.y * .45 + position.x * .5 + position.z * .5, k = smoothstep( 2.5, 9., position.y ) * .14 * gust;
        transformed.x += ( sin( uWind * 1.5 + ph ) + .4 * sin( uWind * 3.7 + ph * 2.3 ) ) * k; transformed.z += cos( uWind * 1.2 + ph * 1.3 ) * k; transformed.y += sin( uWind * 2.1 + ph * .7 ) * k * .4;`} }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLamp;' + (o.frag || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .74, .42 ) * vLamp * vColor.r;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <alphamap_fragment>', !alpha ? '' : `#include <alphamap_fragment>
      { vec2 tq = vAlphaMapUv * ${map.image.width.toFixed(1)}, qx = dFdx( tq ), qy = dFdy( tq ); diffuseColor.a *= 1. + clamp( .5 * log2( max( dot( qx, qx ), dot( qy, qy ) ) ), 0., 5. ) * .32; }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.specularColor *= .45; material.specularF90 = .3;')   // a matt leaf: against the sun the full sheen turned whole crowns white
      .replace('#include <lights_fragment_begin>', head + tail);
  };
  m.customProgramCacheKey = () => 'scanleaf' + (o.key || '');
  return m;
}
