/* 킥라니 — heaped clouds with body. A ray is marched through a layer of air for every direction of the sky once, into a panorama
   (all bearings across, horizon to 62 degrees up), in strips over a few dozen frames; the ride only reads the picture, so clouds that
   take seconds of work a frame cost one texture read. When the sun has moved on, a second panorama is painted behind the first and
   the two cross over. What is kept is light, not colour: how much sun and how much sky each spot sees and how far off it is, so the
   hour's colours (js/skyfx.js) tint it as they change. */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const EL = 62, POW = .7;   // the panorama's top (degrees), and how much finer it is toward the horizon

// a tiling 32 cube of cell noise (r: 4 cells across, g: 8) and smooth noise (b: 8): bright in the middle of a cell, like a head of cloud
function noise3() {
  const n = 32, d = new Uint8Array(n * n * n * 4); let s = 7; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cells = c => { const p = new Float32Array(c * c * c * 3); for (let i = 0; i < p.length; i++) p[i] = r(); return (x, y, z) => { x *= c; y *= c; z *= c; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let b = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (((Z + k + c) % c * c + (Y + j + c) % c) * c + (X + i + c) % c) * 3, dx = X + i + p[a] - x, dy = Y + j + p[a + 1] - y, dz = Z + k + p[a + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < b) b = q; } return Math.max(0, 1 - Math.sqrt(b)); }; };
  const g = new Float32Array(512); for (let i = 0; i < 512; i++) g[i] = r();
  const soft = (x, y, z) => { x *= 8; y *= 8; z *= 8; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), v = (i, j, k) => g[((Z + k) % 8 * 8 + (Y + j) % 8) * 8 + (X + i) % 8], m = (p, q, t) => p + (q - p) * t;
    return m(m(m(v(0, 0, 0), v(1, 0, 0), a), m(v(0, 1, 0), v(1, 1, 0), a), b), m(m(v(0, 0, 1), v(1, 0, 1), a), m(v(0, 1, 1), v(1, 1, 1), a), b), c); };
  const A = cells(4), B = cells(8);
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) { const u = x / n, v = y / n, w = z / n; d[o] = A(u, v, w) * 255; d[o + 1] = B(u, v, w) * 255; d[o + 2] = soft(u, v, w) * 255; d[o + 3] = 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// kilometres; x east, y up, z north
const FS = `precision highp sampler3D; uniform sampler3D n3; uniform vec3 sun; uniform float amount; varying vec2 vUv;
const float B = 1., T = 3.3;
vec4 N( vec3 p ){ return texture( n3, p ); }
float place( vec2 p ){   // where the heaps stand, and how tall each may grow
  float a = N( vec3( p * .042, .31 ) ).b * .62 + N( vec3( p * .1, .77 ) ).b * .38, near = length( p );
  return smoothstep( .60 - amount * .3, .86 - amount * .22, a - .05 * smoothstep( 9., 24., near ) - .3 * smoothstep( 7., 2.5, near ) );
}
float dens( vec3 p, bool fine ){
  float h = p.y - B; if ( h < 0. || p.y > T ) return 0.;
  float s = place( p.xz ); if ( s < .01 ) return 0.;
  float t = mix( .3, 2.1, s * s ), k = h / t; if ( k > 1.15 ) return 0.;
  vec4 a = N( p * vec3( .34, .4, .34 ) );
  float d = s * 1.05 - k * k * .85 - ( 1. - a.r ) * .7 + .24;
  if ( d < -.2 ) return 0.;
  d -= ( 1. - N( p * vec3( .9, 1., .9 ) + .37 ).r ) * .42 - .16;
  if ( fine ) d -= ( 1. - N( p * 1.7 + .11 ).g ) * .26 - .1 + ( 1. - N( p * 3.9 + .53 ).g ) * .1 - .04;
  return clamp( d * 7., 0., 1. ) * smoothstep( 0., .05, h );
}
void main(){
  float az = vUv.x * 6.2831853, el = pow( vUv.y, ${(1 / POW).toFixed(5)} ) * ${EL}. * .01745329; vec3 d = vec3( sin( az ) * cos( el ), sin( el ), cos( az ) * cos( el ) );
  float s = max( d.y, .012 ), jit = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), t = B / s * ( 1. + jit * .012 ), end = min( T / s, 60. ), T0 = 1., sunl = 0., amb = 0., dist = 0., w = 0.;
  for ( int i = 0; i < 110; i ++ ) {
    if ( t > end || T0 < .02 ) break;
    float st = max( .05, t * .011 ); vec3 p = d * t; float q = dens( p, true );
    if ( q > .003 ) {
      float tau = 0., g = .07; vec3 l = p; for ( int j = 0; j < 5; j ++ ) { l += sun * g; tau += dens( l, j < 2 ) * g; g *= 1.8; }
      float a = 1. - exp( -q * st * 7. ), k = T0 * a;
      sunl += k * ( exp( -tau * 4.2 ) * .8 + exp( -tau * .9 ) * .2 ) * ( 1. - .45 * exp( -q * 3. ) ); amb += k * clamp( .25 + ( p.y - B ) * .75, 0., 1. ); dist += k * t; w += k; T0 *= 1. - a; t += st;
    } else t += st * 1.7;
  }
  w = max( w, 1e-4 ); gl_FragColor = vec4( sunl / w, amb / w, exp( -dist / w / 22. ), 1. - T0 );
}`;

export function makeCumulus(R, W = 2048, H = 320, strips = 32) {
  const rt = () => { const t = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, wrapS: THREE.RepeatWrapping }); t.texture.colorSpace = THREE.NoColorSpace; t.scissorTest = true; return t; };
  let a = rt(), b = rt(), at = -1, fade = 1, n3 = noise3(); const lit = new THREE.Vector3(0, -9, 0), want = new THREE.Vector3(), q = new FullScreenQuad();
  const m = new THREE.ShaderMaterial({ uniforms: { n3: { value: n3 }, sun: { value: new THREE.Vector3(0, 1, 0) }, amount: { value: .5 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false });
  const U = { cumA: { value: a.texture }, cumB: { value: b.texture }, cumF: { value: 1 } };   // cumF: 0 shows A, 1 shows B
  const strip = (t, i) => { const w = W / strips, old = R.getRenderTarget(), ac = R.autoClear; t.scissor.set(i * w, 0, w, H); R.autoClear = false; R.setRenderTarget(t); q.material = m; q.render(R); R.setRenderTarget(old); R.autoClear = ac; };
  const swap = () => { [a, b] = [b, a]; U.cumA.value = a.texture; U.cumB.value = b.texture; U.cumF.value = 0; fade = 0; };   // what was shown (B) becomes A, the fresh one is B
  return {
    U, get busy() { return at >= 0; },
    // sun: unit vector in map directions (east, up, north). now: paint it all at once (while loading)
    update(sun, dt, now) {
      if (fade < 1) { fade = Math.min(1, fade + dt / 2); U.cumF.value = fade * fade * (3 - 2 * fade); }
      want.copy(sun); want.y = Math.max(want.y, .05); want.normalize();   // a sun just under the horizon still grazes the tops
      if (at < 0 && fade >= 1 && (now || want.dot(lit) < .985)) { lit.copy(want); m.uniforms.sun.value.copy(want); at = 0; }
      if (at < 0) return; do strip(a, at++); while (now && at < strips);
      if (at >= strips) { at = -1; swap(); if (now) { fade = 1; U.cumF.value = 1; } }
    }
  };
}
