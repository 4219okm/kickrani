/* 킥라니 — pigeons on the short streets between the places: they peck about on the way and go up all at once before the rider, over their head and off to both sides. They are never
   touched and worth nothing. One draw for all of them; the wings beat in the shader. Where they are and how they fly is plain numbers (Flight, tests/unit/flock.test.mjs) */
import * as THREE from 'three';
import { makeRng } from './rng.js';
// the metres of the course where a flock sits, and on what: the middle of a street, away from its crossings and its rings
export const SPOTS = [-752, 2262, 3398, 4128, 4958, 6104, 7318], N = 34;
const near = a => a - 6.28319 * Math.round(a / 6.28319);   // the short way round: they turn as they go up
const LEAVE = .72, LAST = 6;   // s before the rider would be there: the first of them goes; how long they are seen flying
export class Flight {
  constructor(seed = 5) { const r = makeRng(seed); this.t = 0; this.go = -1; this.b = Array.from({ length: N }, (_, i) => { const x = (r() - .5) * 7.4, u = (r() - .5) * 17, s = Math.abs(x) < .5 ? i % 2 ? 1 : -1 : Math.sign(x); return { x, u, yaw: r() * 6.283, s, ph: r() * 6.283, out: 1.6 + r() * 3.2, up: 2.6 + r() * 1.8, on: .52 + r() * .36, late: r() * .12, k: .92 + r() * .25, white: r() < .22 ? 1 : 0 }; }); this.v = 20; }
  reset() { this.go = -1; }
  // ahead: metres to the flock's middle; v: the rider's speed. True in the moment they take off
  step(dt, ahead, v) { this.t += dt; if (this.go >= 0) { this.go += dt; if (ahead > 200 || ahead < -90) this.go = -1; return false; } if (ahead < 9 + Math.max(8, v) * LEAVE && ahead > -6) { this.go = 0; this.v = Math.max(8, v); return true; } return false; }
  // where bird i is: [x, y, metres on along the way, yaw, how much its wings beat 0..1, size]
  at(i) {
    const b = this.b[i], q = this.go < 0 ? 0 : Math.max(0, this.go - b.late - (b.u + 8.5) * .008); if (!q) { const p = Math.sin(this.t * 1.1 + b.ph); return [b.x, 0, b.u, b.yaw + (p > .7 ? (p - .7) * 1.6 : 0), 0, b.k]; }
    const e = Math.min(1, q / .5), w = q * e; return [b.x + b.s * b.out * w * (.55 + .45 * Math.min(1, q)), Math.min(6.5, b.up * w * 1.25) + Math.min(3, .2 * q * q), b.u + b.on * this.v * w, b.yaw + near(-b.s * (.15 + .25 * Math.min(1, q)) - b.yaw) * Math.min(1, q / .28) ** .7, Math.min(1, q * 8), q > LAST ? 0 : b.k];
  }
}
// a pigeon seen from a few metres: body, neck and head, tail, two wings of two leaves. aW: how far out on a wing a corner is (0 on the body), with its side as the sign
function shape() {
  const P = [], C = [], A = [], c = (h, k = 1) => { const q = new THREE.Color(h); return [q.r * k, q.g * k, q.b * k]; }, tri = (a, b, d, col, w = [0, 0, 0]) => { P.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { C.push(...col); A.push(w[i]); } };
  const ring = (z, y, r, s = 1) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.2832; return [Math.sin(a) * r * s, y + Math.cos(a) * r, z]; });
  const R = [ring(.17, .13, .012), ring(.09, .13, .06, 1.1), ring(-.02, .125, .075, 1.1), ring(-.1, .16, .058), ring(-.145, .22, .04), ring(-.185, .25, .034), ring(-.215, .245, .012)], grey = ['#7e858e', '#8d949c', '#8a9199', '#4f6a63', '#59606a', '#4e555f'];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 6; i++) { const k = (i + 1) % 6, col = c(grey[j], i === 2 || i === 3 ? .75 : 1); tri(R[j][i], R[j + 1][i], R[j + 1][k], col); tri(R[j][i], R[j + 1][k], R[j][k], col); }
  { const t = c('#4d545d'); tri([-.045, .14, .13], [0, .14, .31], [.045, .14, .13], t); tri([-.045, .14, .13], [-.055, .135, .29], [0, .14, .31], t); tri([.045, .14, .13], [0, .14, .31], [.055, .135, .29], t); }
  for (const x of [-.02, .02]) tri([x - .008, 0, -.02], [x + .008, 0, -.02], [x, .07, 0], c('#b4604f'));
  for (const s of [-1, 1]) { const a = [s * .055, .17, -.08], b = [s * .055, .17, .08], m0 = [s * .2, .175, -.1], m1 = [s * .2, .175, .07], e0 = [s * .37, .17, -.03], e1 = [s * .33, .17, .06], l = c('#9aa1a9'), d = c('#4a5059'), W = [0, 0, s * .15, s * .15, s * .32, s * .28], V = [a, b, m0, m1, e0, e1];
    for (const [i, j, k, col] of [[0, 1, 2, l], [1, 3, 2, l], [2, 3, 4, d], [3, 5, 4, d]]) tri(V[i], V[j], V[k], col, [W[i], W[j], W[k]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 1)); g.computeVertexNormals(); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export class Flock {
  // py(d), px(d): the height and the middle of the way
  constructor({ px, py, loop }) {
    this.o = { px, py, loop }; this.f = new Flight(); const g = shape(); this.beat = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aB', this.beat); this.time = { value: 0 };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), T = this.time;
    m.onBeforeCompile = s => { s.uniforms.uBeat = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW;\nattribute vec2 aB;\nuniform float uBeat;').replace('#include <color_vertex>', '#include <color_vertex>\nif ( aB.y > 50. ) vColor.rgb = mix( vColor.rgb, vec3( .82, .83, .84 ), .8 );').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float w = abs( aW ), a = aB.x * ( .25 + sin( uBeat * 34. + aB.y ) * 1.05 ) - ( 1. - aB.x ) * 1.2; transformed.x -= sign( aW ) * w * ( 1. - cos( a ) ); transformed.y += w * sin( a ) * ( aB.x > .01 ? 1. : .35 );
        #ifdef USE_INSTANCING
        transformed *= smoothstep( 2.4, 4.6, length( ( modelViewMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ) ).xyz ) );   // one that comes at the lens shrinks away before it fills the picture
        #endif
      }`); }; m.customProgramCacheKey = () => 'flock';
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.frustumCulled = false; this.mesh.visible = false; this.at = null; this.still = -1;
  }
  // the flock nearest ahead, `dist` metres into the course; view: what the picture lies between two steps
  frame(dt, dist, v, view = 0) {
    const { loop, px, py } = this.o; this.time.value = (this.time.value + dt) % 100; let D = null; for (const s of SPOTS) { const a = s + Math.ceil((dist - 70 - s) / loop) * loop; if (D === null || a < D) D = a; }
    if (D !== this.at) { this.at = D; this.f.reset(); this.still = -1; } const ahead = D - dist, on = ahead < 210; this.mesh.visible = on; if (!on) return null;
    const up = this.f.step(dt, ahead, v); this.mesh.position.set(0, 0, dist - D + view); if (this.f.go < 0 && (this.still += dt) > 0 && this.still < .1 && this.set) return null; this.still = 0; this.set = true;
    for (let i = 0; i < N; i++) { const [x, y, u, yaw, w, k] = this.f.at(i); this.mesh.setMatrixAt(i, _m.compose(_p.set(px(D + u) + x, py(D + u) + y, -u), _q.setFromEuler(_e.set(w * .25, yaw, 0)), _s.setScalar(k * 1.6))); this.beat.setXY(i, w, this.f.b[i].ph + this.f.b[i].white * 100); }
    this.mesh.instanceMatrix.needsUpdate = this.beat.needsUpdate = true; return up ? Math.sign(px(D) || 0) : null;
  }
}
