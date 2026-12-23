/* 킥라니 — what the air carries past: dust, and leaves where trees stand. Each speck stays put over the ground while the rider goes
   by, drawn out by the speed, so the space around the rider can be felt to rush past. One draw; the work is all on the graphics chip. */
import * as THREE from 'three';
import { GLSL, uniforms as bendUniforms } from './bend.js';
const L = 54;   // metres of road the specks repeat over
export function makeFlow(scene, n) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const s = new Float32Array(n * 4); let k = 17; const r = () => (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < s.length; i++) s[i] = r();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const U = { roll: { value: 0 }, at: { value: new THREE.Vector3() }, slope: { value: new THREE.Vector2() }, t: { value: 0 }, pull: { value: 0 }, leaf: { value: 0 }, light: { value: new THREE.Color(1, 1, 1) }, k: { value: 0 }, ...bendUniforms() };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: GLSL + `attribute vec4 seed; uniform float roll, t, pull, leaf; uniform vec3 at; uniform vec2 slope; varying vec2 vUv; varying vec4 vC;
    void main(){
      float isLeaf = step( seed.w, leaf * .42 ), z = mod( seed.z * ${L}. + roll, ${L}. ) - ${L - 5}.;
      float x = ( seed.x - .5 ) * 17.; x += sign( x ) * .9; float y = seed.y * seed.y * 4.6 + .12;
      x += sin( t * ( 1.2 + seed.w * 2. ) + seed.z * 40. ) * .25; y += sin( t * ( 1.7 + seed.x * 2. ) + seed.w * 60. ) * .12;
      vec3 p = bendWay( vec3( at.x + x - slope.x * z, at.y + y - slope.y * z, z ) );
      float w = mix( .012 + seed.y * .014, .045 + seed.x * .035, isLeaf ), l = w * mix( 1., 1.5, isLeaf ) + pull;
      vec3 side = normalize( cross( vec3( 0., 0., 1. ), cameraPosition - p ) );
      float flip = mix( 1., .35 + .65 * abs( sin( t * 5. + seed.x * 30. ) ), isLeaf );
      p += side * position.x * w * flip + vec3( 0., 0., 1. ) * position.y * l;
      vec3 c = isLeaf > .5 ? mix( vec3( .20, .34, .08 ), vec3( .62, .50, .14 ), seed.y ) : vec3( .92, .9, .84 );
      float near = smoothstep( ${L - 5}., 26., -z ) * smoothstep( 5., 1.5, z ) * smoothstep( 2., 4.2, distance( cameraPosition, p ) );   // a speck right before the lens would be a pale blot over the road
      vC = vec4( c, near * ( isLeaf > .5 ? .95 : .5 ) * clamp( w * 2.4 / ( w + pull * .28 ), .22, 1. ) ); vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. );
    }`,
    fragmentShader: `uniform vec3 light; uniform float k; varying vec2 vUv; varying vec4 vC;
    void main(){ vec2 q = vUv * 2. - 1.; float a = ( 1. - smoothstep( .35, 1., abs( q.y ) ) ) * ( 1. - smoothstep( .3, 1., abs( q.x ) ) ); gl_FragColor = vec4( vC.rgb * light, vC.a * a * k ); }` }));
  m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  return { mesh: m, U,
    // d: metres along the course; x, y: the road under the rider; sx, sy: its slopes; pull: metres a speck is drawn out; leaf, k: 0..1
    update(o) { m.visible = o.k > .01; if (!m.visible) return; U.roll.value = ((o.d % L) + L) % L; U.at.value.set(o.x, o.y, 0); U.slope.value.set(o.sx, o.sy); U.t.value = o.t % 1000; U.pull.value = o.pull; U.leaf.value = o.leaf; U.k.value = o.k; U.light.value.copy(o.light); } };
}
