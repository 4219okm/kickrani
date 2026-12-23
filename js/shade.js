// The sun's shadow of what moves, for the phone's quality steps, whose shadow map holds only what stands still: worked out on the ground
// itself instead of drawn from the sun. A car is two boxes one on the other, a person or the rider an upright post; the shader slides
// their outline down the sun's direction and measures how deep in it the ground lies: sharp by the feet, softer farther out. One draw
// for everybody. Where the street's own shadows lie already, nothing is added (ShadowMaterial's mask).
import * as THREE from 'three';
import * as BEND from './bend.js';

const CAP = 96, U = { uL: { value: new THREE.Vector3(0, 1, 0) } };
let M = null, A = null, B = null, n = 0;
export function init(scene) {
  const g = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1, 1, 4).rotateX(-Math.PI / 2); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('normal', p.attributes.normal); g.setAttribute('uv', p.attributes.uv); }
  A = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); B = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); for (const a of [A, B]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('sA', A); g.setAttribute('sB', B);   // sA: half its width and length, height, how high it is off the ground; sB: sin and cos of its turn, how dark, kind
  const mat = new THREE.ShadowMaterial({ color: 0x05070c, opacity: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, BEND.uniforms()); sh.uniforms.uL = U.uL;
    sh.vertexShader = '#define HAS_BEND\n' + sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND.GLSL + '\nattribute vec4 sA, sB; varying vec4 vA, vB; varying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvA = sA; vB = sB; vP = position.xz * vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[2].xyz ) );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vA, vB; varying vec2 vP; uniform vec3 uL;
float bx( vec2 p, vec2 h, float r ){ vec2 q = abs( p ) - h + r; return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }`)
      .replace(/gl_FragColor = vec4\([^;]+;/, `// vP: from the middle of the drawn patch, whose long side lies away from the sun; s: how far a metre of height throws its shadow
	float s = length( uL.xz ) / max( uL.y, .16 ), lo = vA.w, hi = vA.w + vA.z, k = 0.;
	vec2 dir = - normalize( uL.xz + vec2( 1e-5, 0. ) );
	// the patch is laid out in world directions: across the light (x) and along it (z, from the foot outward)
	vec2 w = vec2( dir.y, - dir.x ) * vP.x + dir * ( vP.y + s * ( lo + hi ) * .5 );
	if ( vB.w > 1.5 ) {   // someone upright, on what they stand on: one unbroken shape however low the sun: legs, body, head
		float h = clamp( dot( w, dir ) / max( s, .05 ), lo, hi ), f = ( h - lo ) / max( hi - lo, .01 ), soft = .035 + h * s * .05 + lo * .05, s1 = .04 + lo * .05; vec2 q = w - dir * s * lo; q = vec2( q.x * vB.y - q.y * vB.x, q.x * vB.x + q.y * vB.y );
		k = 1. - smoothstep( - soft, soft, length( w - dir * s * h ) - vA.x * mix( mix( .6, 1., smoothstep( .1, .5, f ) ), .6, smoothstep( .78, .87, f ) ) );
		k = max( k, 1. - smoothstep( - s1, s1, bx( q, vec2( .07, vA.y ), .05 ) ) );
	} else for ( int i = 0; i < 8; i ++ ) { float f = float( i ) / 7., h = mix( lo, hi, f ); vec2 q = w - dir * s * h; q = vec2( q.x * vB.y - q.y * vB.x, q.x * vB.x + q.y * vB.y );
		float soft = .035 + h * s * .06 + lo * .05, d;
		if ( vB.w < .5 ) d = f < .56 ? bx( q, vA.xy, .22 ) : bx( q - vec2( 0., vA.y * .06 ), vec2( vA.x * .82, vA.y * mix( .66, .46, ( f - .56 ) / .44 ) ), .2 );   // a car: the body, then the cabin
		else d = bx( q, vA.xy, .12 );   // a bus, a truck: one box
		k = max( k, 1. - smoothstep( - soft, soft, d - s * ( hi - lo ) / 34. ) ); }
	gl_FragColor = vec4( color, vB.z * k * getShadowMask() );`); };
  mat.customProgramCacheKey = () => 'sunshade';
  M = new THREE.InstancedMesh(g, mat, CAP); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.receiveShadow = true; M.frustumCulled = false; M.renderOrder = 1; M.visible = false; M.count = 0; M.name = 'sunshade'; scene.add(M); return M;
}
// each frame: begin, one call for each who moves, end. l: toward the sun (unit); k: how much of the ground's light is the sun's
let L = null, K = 0, s0 = 0, ry = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
export function begin(l, k) { n = 0; L = l; K = M ? k : 0; if (!M) return; U.uL.value.copy(l); s0 = Math.hypot(l.x, l.z) / Math.max(l.y, .16); const x = -l.x, z = -l.z; ry = Math.atan2(x, z); }
export function put(x, y, z, yaw, hw, hl, h, lift = 0, kind = 0, a = 1) {   // y: the ground's height there; lift: how high above it the thing is
  if (K < .02 || n >= CAP) return; const long = s0 * (lift * 2 + h) * .5, r = Math.hypot(hw, hl) + .35, mid = long;   // the patch: across the light twice its reach, along it as far as the top throws
  const sx = Math.sin(ry), cz = Math.cos(ry); m4.compose(p3.set(x + sx * mid, y + .035, z + cz * mid), q4.setFromAxisAngle(up, ry), s3.set(r * 2, 1, s0 * h + r * 2)); M.setMatrixAt(n, m4);
  A.setXYZW(n, hw, hl, h, lift); B.setXYZW(n, Math.sin(yaw), Math.cos(yaw), K * a, kind); n++;
}
export function end() { if (!M) return; M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = true; } }
export const count = () => n;
