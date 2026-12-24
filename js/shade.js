// The sun's shadow of what moves, for the phone's quality steps, whose shadow map holds only what stands still: worked out on the ground
// itself instead of drawn from the sun. A car is two boxes one on the other, a person or the rider an upright post; the shader slides
// their outline down the sun's direction and measures how deep in it the ground lies: sharp by the feet, softer farther out. The rider,
// always in front of the eye, is more: head, arms, legs, pack and scooter as round limbs (kind 3, limbs below). One draw for everybody. Where the street's own shadows lie already, nothing is added (ShadowMaterial's mask).
import * as THREE from 'three';
import * as BEND from './bend.js';

const CAP = 96, LIMBS = 16, U = { uL: { value: new THREE.Vector3(0, 1, 0) }, uS: { value: Array.from({ length: LIMBS }, () => new THREE.Vector4()) }, uW: { value: Array.from({ length: LIMBS }, () => new THREE.Vector2(-9, 1)) } };
let M = null, A = null, B = null, n = 0;
export function init(scene) {
  const g = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1, 1, 4).rotateX(-Math.PI / 2); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('normal', p.attributes.normal); g.setAttribute('uv', p.attributes.uv); }
  A = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); B = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); for (const a of [A, B]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('sA', A); g.setAttribute('sB', B);   // sA: half its width and length, height, how high it is off the ground; sB: sin and cos of its turn, how dark, kind
  const mat = new THREE.ShadowMaterial({ color: 0x05070c, opacity: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });   // what it gives is how much light is taken away; the rider's own is kept in the alpha too, so that the motion blur of the ground does not wipe it out: it rides along (js/gfx.js, LIT)
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, BEND.uniforms()); Object.assign(sh.uniforms, U);
    sh.vertexShader = '#define HAS_BEND\n' + sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND.GLSL + '\nattribute vec4 sA, sB; varying vec4 vA, vB; varying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvA = sA; vB = sB; vP = position.xz * vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[2].xyz ) );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vA, vB; varying vec2 vP; uniform vec3 uL; uniform vec4 uS[ 16 ]; uniform vec2 uW[ 16 ];
float bx( vec2 p, vec2 h, float r ){ vec2 q = abs( p ) - h + r; return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }`)
      .replace(/gl_FragColor = vec4\([^;]+;/, `// vP: from the middle of the drawn patch, whose long side lies away from the sun; s: how far a metre of height throws its shadow
	float s = length( uL.xz ) / max( uL.y, .16 ), lo = vA.w, hi = vA.w + vA.z, k = 0.;
	vec2 dir = - normalize( uL.xz + vec2( 1e-5, 0. ) );
	// the patch is laid out in world directions: across the light (x) and along it (z, from the foot outward)
	vec2 w = vec2( dir.y, - dir.x ) * vP.x + dir * ( vP.y + s * ( lo + hi ) * .5 );
	if ( vB.w > 2.5 ) {   // the rider, limb by limb, seen from the sun: across its light, and along it as much shorter as the light comes in flat
		vec2 q = vec2( vP.x + vA.x, ( vP.y + vA.y ) * uL.y );   // vA.xy: where the middle of the patch lies
		for ( int i = 0; i < 16; i ++ ) { vec2 a = q - uS[ i ].xy, b = uS[ i ].zw - uS[ i ].xy; k = max( k, 1. - smoothstep( - uW[ i ].y, uW[ i ].y, length( a - b * clamp( dot( a, b ) / max( dot( b, b ), 1e-4 ), 0., 1. ) ) - uW[ i ].x ) ); }
	} else if ( vB.w > 1.5 ) {   // someone upright, on what they stand on: one unbroken shape however low the sun: legs, body, head
		float h = clamp( dot( w, dir ) / max( s, .05 ), lo, hi ), f = ( h - lo ) / max( hi - lo, .01 ), soft = .035 + h * s * .05 + lo * .05, s1 = .04 + lo * .05; vec2 q = w - dir * s * lo; q = vec2( q.x * vB.y - q.y * vB.x, q.x * vB.x + q.y * vB.y );
		k = 1. - smoothstep( - soft, soft, length( w - dir * s * h ) - vA.x * mix( mix( .6, 1., smoothstep( .1, .5, f ) ), .6, smoothstep( .78, .87, f ) ) );
		k = max( k, 1. - smoothstep( - s1, s1, bx( q, vec2( .07, vA.y ), .05 ) ) );
	} else for ( int i = 0; i < 8; i ++ ) { float f = float( i ) / 7., h = mix( lo, hi, f ); vec2 q = w - dir * s * h; q = vec2( q.x * vB.y - q.y * vB.x, q.x * vB.x + q.y * vB.y );
		float soft = .035 + h * s * .06 + lo * .05, d;
		if ( vB.w < .5 ) d = f < .56 ? bx( q, vA.xy, .22 ) : bx( q - vec2( 0., vA.y * .06 ), vec2( vA.x * .82, vA.y * mix( .66, .46, ( f - .56 ) / .44 ) ), .2 );   // a car: the body, then the cabin
		else d = bx( q, vA.xy, .12 );   // a bus, a truck: one box
		k = max( k, 1. - smoothstep( - soft, soft, d - s * ( hi - lo ) / 34. ) ); }
	k *= vB.z * getShadowMask(); gl_FragColor = vec4( 0. );`)
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\n\tk *= 1. - fogFactor;\n#endif\n\tgl_FragColor = vec4( vec3( min( k, .85 ) ), vB.w > 2.5 ? min( k, .85 ) * vB.x : 0. );'); };
  mat.customProgramCacheKey = () => 'sunshade';
  M = new THREE.InstancedMesh(g, mat, CAP); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.receiveShadow = true; M.frustumCulled = false; M.renderOrder = 1.5; M.visible = false; M.count = 0; M.name = 'sunshade'; scene.add(M); return M;
}
// each frame: begin, one call for each who moves, end. l: toward the sun (unit); k: how much of the ground's light is the sun's
let L = null, K = 0, s0 = 0, ry = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
export function begin(l, k) { n = 0; L = l; K = M ? k : 0; if (!M) return; U.uL.value.copy(l); s0 = Math.hypot(l.x, l.z) / Math.max(l.y, .16); const x = -l.x, z = -l.z; ry = Math.atan2(x, z); }
export function put(x, y, z, yaw, hw, hl, h, lift = 0, kind = 0, a = 1) {   // y: the ground's height there; lift: how high above it the thing is
  if (K < .02 || n >= CAP) return; const long = s0 * (lift * 2 + h) * .5, r = Math.hypot(hw, hl) + .35, mid = long;   // the patch: across the light twice its reach, along it as far as the top throws
  const sx = Math.sin(ry), cz = Math.cos(ry); m4.compose(p3.set(x + sx * mid, y + .035, z + cz * mid), q4.setFromAxisAngle(up, ry), s3.set(r * 2, 1, s0 * h + r * 2)); M.setMatrixAt(n, m4);
  A.setXYZW(n, hw, hl, h, lift); B.setXYZW(n, Math.sin(yaw), Math.cos(yaw), K * a, kind); n++;
}
// the rider's limbs: [ax, ay, az, bx, by, bz, radius] each, in the world; (x, y, z): a point on the ground near them. The patch is cut to what they cover
export function limbs(list, x, y, z, keep = true) {   // keep: sharp however fast (not on polished or soaked ground, whose gloss stands in the same alpha)
  if (K < .02 || n >= CAP) return; const h = Math.hypot(L.x, L.z) || 1e-5, dx = -L.x / h, dz = -L.z / h, c = h / Math.max(L.y, .16); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < LIMBS; i++) { const s = list[i], w = U.uW.value[i]; if (!s) { w.set(-9, 1); continue; }
    const X = s[0] - x, Z = s[2] - z, X1 = s[3] - x, Z1 = s[5] - z, ax = X * dz - Z * dx, az = (X * dx + Z * dz + c * (s[1] - y)) * L.y, bx = X1 * dz - Z1 * dx, bz = (X1 * dx + Z1 * dz + c * (s[4] - y)) * L.y, soft = .014 + Math.max(0, (s[1] + s[4]) / 2 - y) * .028, m = s[6] + soft;
    U.uS.value[i].set(ax, az, bx, bz); w.set(s[6], soft); x0 = Math.min(x0, ax - m, bx - m); x1 = Math.max(x1, ax + m, bx + m); z0 = Math.min(z0, az - m, bz - m); z1 = Math.max(z1, az + m, bz + m); }
  z0 /= L.y; z1 /= L.y; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; m4.compose(p3.set(x + dz * cx + dx * cz, y + .035, z - dx * cx + dz * cz), q4.setFromAxisAngle(up, ry), s3.set(x1 - x0, 1, z1 - z0)); M.setMatrixAt(n, m4); A.setXYZW(n, cx, cz, 0, 0); B.setXYZW(n, keep ? 1 : 0, 1, K, 3); n++;
}
export function end() { if (!M) return; M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = true; } }
export const count = () => n;
