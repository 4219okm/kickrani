/* 킥라니 — what is drawn in the sky beyond the street: the ring of hills on the horizon, two layers of cloud, and the moon
   with its phase. All of it sits round the camera and turns with the course's heading, so the hills and the clouds stay where
   they are on the real map while the corridor bends. Cheap on purpose: three draws, a few texture reads per sky pixel,
   nothing drawn where a building stands in front (they draw after the street, against its depth). */
import * as THREE from 'three';
import { ridgeAt } from './sky.js';

const RM = 1400, RC = 1650, RMOON = 1800;   // radii: hills, cloud dome, moon (all inside the camera's far plane)

const HILLS_VS = `attribute float km; varying float vKm; varying float vH;
void main(){ vKm = km; vH = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`;
// aerial perspective: the farther the hill, the more of the air's own colour lies over it; lower down there is more air too
const HILLS_FS = `uniform vec3 col, haze; uniform float thick; varying float vKm; varying float vH;
void main(){
  float k = 1. - exp( -vKm * thick / 12. );
  k = mix( min( 1., k + .18 ), k, smoothstep( 0., 1., vH ) );
  gl_FragColor = vec4( mix( col, haze, k ), 1. );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const CLOUD_VS = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`;
// Two layers: low heaps at 1.6 km and high streaks at 7 km. Each pixel finds where its ray meets the layer, reads the tiling noise
// there (in map coordinates, so the clouds keep their place as the road turns) and lights it: thinner toward the sun means the
// sunlit edge, and a thin edge seen toward the sun glows (the silver lining). Toward the horizon the clouds sink into the haze.
const CLOUD_FS = `uniform sampler2D noise; uniform vec3 sunDir, lit, shade, hiLit, haze; uniform float cumLit; uniform vec2 off, rot, cover; uniform float glowK, flatK, veil, cumF, cumK, drift; uniform sampler2D cumA, cumB; varying vec3 vDir;
vec2 toMap( vec2 p ){ return vec2( p.x * rot.x - p.y * rot.y, -p.x * rot.y - p.y * rot.x ); }   // game (x, z) -> map (east, north)
float heap( vec2 uv ){ return texture2D( noise, uv ).r * .62 + texture2D( noise, uv * 2.9 + .37 ).g * .28 + texture2D( noise, uv * 7.3 + .71 ).b * .1; }
void main(){
  vec3 d = normalize( vDir ); if ( d.y < .015 && veil < .01 ) discard;
  float hz = smoothstep( .015, .2, d.y ), sd = max( dot( d, sunDir ), 0. );
  vec2 sxz = toMap( sunDir.xz ) / max( length( sunDir.xz ), 1e-3 );
  vec4 acc = vec4( 0. );
  // high streaks first (they are behind), stretched along the wind
  if ( cover.y > .01 ) {
    vec2 p = toMap( d.xz / d.y * 7. ) + off * .4;
    float n = texture2D( noise, p * vec2( .02, .09 ) ).g * .7 + texture2D( noise, p * vec2( .05, .2 ) + .5 ).r * .3;
    float a = smoothstep( 1. - cover.y, 1.25 - cover.y * .7, n ) * .55 * hz;
    vec3 c = hiLit * ( .85 + .5 * pow( sd, 6. ) );
    acc = vec4( c * a, a );
  }
  if ( cover.x > .01 ) {
    vec2 p = toMap( d.xz / d.y * 1.6 ) + off, uv = p * .14;
    float n = heap( uv ), den = smoothstep( 1. - cover.x - .06, 1.18 - cover.x * .8, n );
    if ( den > .002 ) {
      float toSun = heap( uv + sxz * .035 );                       // the cloud a little further toward the sun
      float light = clamp( .62 + ( n - toSun ) * 5.5, 0., 1. );     // thinning toward the sun: the lit side
      light = mix( light, .5 + ( .5 - den ) * .3, flatK );           // under overcast the light comes from everywhere: a soft grey sheet
      float edge = 1. - smoothstep( .0, .55, den );                 // thin rims
      vec3 c = mix( shade, lit, light ) + lit * edge * ( pow( sd, 5. ) * 1.4 + .12 ) * glowK;
      float a = den * hz * .97;
      acc = vec4( c * a, a ) + acc * ( 1. - a );
    }
  }
  // the heaps with body (js/cumulus.js): r sun, g sky, b nearness, a cover
  if ( cumK > .01 ) {
    float el = degrees( asin( d.y ) ); vec2 m = toMap( d.xz ); float az = atan( m.x, m.y ) / 6.2831853;
    vec2 uv = vec2( az + drift, pow( clamp( el / 62., 0., 1. ), .7 ) ); vec4 k = mix( texture2D( cumA, uv ), texture2D( cumB, uv ), cumF );
    float n = texture2D( noise, vec2( az * 14., el * .055 ) ).g * .6 + texture2D( noise, vec2( az * 37., el * .15 ) ).b * .4;   // a crisper edge than the picture's own
    float a = clamp( k.a + ( n - .5 ) * 1.5 * k.a * ( 1. - k.a ), 0., 1. ) * smoothstep( 61., 48., el ) * cumK;
    if ( a > .003 ) {
      vec3 c = shade * ( .5 + .72 * k.g ) + lit * k.r * cumLit + lit * ( 1. - k.a ) * pow( sd, 6. ) * 1.6 * glowK;
      c = mix( haze, c, .3 + .7 * k.b );
      acc.rgb = c * a + acc.rgb * ( 1. - a ); acc.a = a + acc.a * ( 1. - a );
    }
  }
  float far = 1. - smoothstep( .015, .35, d.y );
  acc.rgb = mix( acc.rgb, haze * acc.a, far * .55 );
  // thick fog: the sky itself is the fog, brightest round the sun, a little thinner overhead
  if ( veil > .01 ) {
    float va = veil * mix( 1., .9, smoothstep( 0., 1., d.y ) );
    vec3 vc = haze * ( 1. + .25 * pow( sd, 4. ) ) + lit * ( pow( sd, 60. ) * .8 + pow( sd, 8. ) * .15 ) * glowK;
    acc += vec4( vc * va, va ) * ( 1. - acc.a );
  }
  gl_FragColor = vec4( acc.rgb / max( acc.a, 1e-4 ), acc.a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// the moon's face: lit share and the bright limb turned toward the sun (ang: screen angle to the sun)
const MOON_FS = `uniform float lit, ang, k, earth; uniform vec3 col; varying vec2 vUv;
void main(){
  vec2 p = ( vUv * 2. - 1. ) * 4.; float r = dot( p, p );
  if ( r > 1. ) { float h = exp( -( sqrt( r ) - 1. ) * 2.2 ) * .07 * lit * k; if ( h < .002 ) discard; gl_FragColor = vec4( col * h, 1. ); return; }   // a soft halo in the air round it
  vec2 q = vec2( p.x * cos( ang ) + p.y * sin( ang ), -p.x * sin( ang ) + p.y * cos( ang ) );
  float ci = 2. * lit - 1., si = sqrt( max( 0., 1. - ci * ci ) );
  vec3 n = vec3( q, sqrt( 1. - r ) );
  float l = smoothstep( -.04, .06, dot( n, vec3( si, 0., ci ) ) );
  float maria = .85 + .15 * sin( p.x * 7. + 1. ) * sin( p.y * 6. - .5 );
  float rim = smoothstep( 1., .9, r );
  gl_FragColor = vec4( col * ( l * maria + earth ) * k * rim, 1. );
}`;

// cum: the painted heaps (js/cumulus.js)
export function makeSkyFx(scene, noise, cum) {
  /* hills: a ring of 360 columns, bearing 0 (north) at -z before the ring is turned by the heading */
  const N = 360, pos = [], uv = [], km = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const az = i * 360 / N, r = ridgeAt(az), a = az * Math.PI / 180, x = Math.sin(a) * RM, z = -Math.cos(a) * RM;
    pos.push(x, -RM * .035, z, x, Math.tan(r.el * Math.PI / 180) * RM, z); uv.push(i / N, 0, i / N, 1); km.push(r.km, r.km);
    if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hg.setAttribute('km', new THREE.Float32BufferAttribute(km, 1)); hg.setIndex(idx);
  const HU = { col: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, thick: { value: 1 } };
  const hills = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: HU, vertexShader: HILLS_VS, fragmentShader: HILLS_FS, side: THREE.DoubleSide, fog: false }));
  hills.renderOrder = 1; hills.frustumCulled = false; scene.add(hills);   // after the sky (which writes no depth), behind everything else

  /* clouds: the upper half of a sphere, both layers in one draw */
  const CU = { noise: { value: noise }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, lit: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, hiLit: { value: new THREE.Color() },
    haze: { value: new THREE.Color() }, off: { value: new THREE.Vector2() }, rot: { value: new THREE.Vector2(1, 0) }, cover: { value: new THREE.Vector2(.3, .3) }, glowK: { value: 1 }, flatK: { value: 0 }, veil: { value: 0 }, ...cum.U, cumK: { value: 0 }, cumLit: { value: 1.5 }, drift: { value: 0 } };
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(RC, 32, 10, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.ShaderMaterial({ uniforms: CU, vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS,
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, premultipliedAlpha: false }));
  clouds.renderOrder = -1; clouds.frustumCulled = false; scene.add(clouds);

  /* the moon (presets only: the classic ride keeps its own) */
  const MU = { lit: { value: 1 }, ang: { value: 0 }, k: { value: 0 }, earth: { value: 0 }, col: { value: new THREE.Color(1, .97, .9) } };
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: MU, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: MOON_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  moon.scale.setScalar(RMOON * .032 * 4); moon.renderOrder = -2; moon.visible = false; moon.frustumCulled = false; scene.add(moon);

  const pos2 = { e: 0, n: 0 }, wind = new THREE.Vector2(.011, .004);   // the camera's place on the map (km), and the clouds' drift (km/s)
  let lastD = null, painted = false; const _s = new THREE.Vector3();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color(), _d = new THREE.Color();
  return {
    hills, clouds, moon, U: { HU, CU, MU },
    // cam: the camera; d: distance along the course (m); heading: deg; sunDir: unit (game); s: {fog (THREE.Color horizon), sunCol (hex),
    // el, nightK, cl (overcast 0..1), low, high (cover), fogFar, moon (preset's {dir, lit, el} or null), dt}
    update(cam, d, heading, sunDir, s) {
      const H = heading * Math.PI / 180, ch = Math.cos(H), sh = Math.sin(H);
      hills.position.copy(cam.position); hills.rotation.y = H;
      clouds.position.copy(cam.position); moon.position.copy(cam.position);
      // the map position moves with the ride; a jump (a restart, a fall) just moves the clouds with it
      if (lastD !== null) { const dd = d - lastD; if (Math.abs(dd) < 200) { pos2.e += dd * sh / 1000; pos2.n += dd * ch / 1000; } }
      lastD = d; pos2.e += wind.x * s.dt; pos2.n += wind.y * s.dt;
      CU.off.value.set(pos2.e, pos2.n); CU.rot.value.set(ch, sh); CU.sunDir.value.copy(sunDir);
      const night = s.nightK, el = s.el, cl = s.cl;
      // the sun's colour on the clouds: white by day, gold low down, rose as it sets, then nothing; high clouds keep it longest
      const sunC = _c.setHex(s.sunCol), dayK = THREE.MathUtils.clamp((el + 3) / 6, 0, 1);
      const rose = _d.setRGB(1, .52, .42);
      CU.lit.value.copy(sunC).lerp(rose, THREE.MathUtils.clamp(1 - el / 4, 0, 1) * .55).multiplyScalar(dayK * THREE.MathUtils.lerp(1, .55, cl))
        .lerp(_d.setRGB(.17, .17, .2), night * .9);   // at night: grey, faintly lit by the city from below
      CU.hiLit.value.copy(sunC).lerp(rose.setRGB(1, .58, .62), THREE.MathUtils.clamp(1 - (el + 2) / 6, 0, 1) * .6).multiplyScalar(THREE.MathUtils.clamp((el + 5) / 6, 0, 1))
        .lerp(_d.setRGB(.14, .15, .2), night);
      CU.shade.value.copy(s.fog).multiplyScalar(THREE.MathUtils.lerp(.62, .5, cl)).lerp(_d.setRGB(.36, .34, .36), dayK * .25).lerp(_d.setRGB(.07, .075, .1), night);
      CU.haze.value.copy(s.fog); CU.glowK.value = (1 - cl * .8) * (1 - night); CU.flatK.value = THREE.MathUtils.smoothstep(cl, .3, .9);
      CU.veil.value = (1 - THREE.MathUtils.smoothstep(s.fogFar, 150, 420)) * .95;
      // fair weather: heaps with body; as the sky closes over they give way to the low sheet
      clouds.visible = s.low > .01 || s.high > .01 || CU.veil.value > .01;   // nothing of it to see: not drawn
      const heaps = (1 - THREE.MathUtils.smoothstep(s.low, .45, .8)) * THREE.MathUtils.smoothstep(s.low, .01, .1); CU.cumK.value = heaps; CU.drift.value += s.dt * 6e-5;
      if (heaps > .01) { cum.update(_s.set(sunDir.x * ch - sunDir.z * sh, sunDir.y, -sunDir.x * sh - sunDir.z * ch), s.dt, !painted); painted = true; }
      CU.cover.value.set(s.low * (1 - heaps), s.high); clouds.visible = s.low + s.high + CU.veil.value > .01;
      // hills: dark woods lit by the sky; their haze is the horizon's colour, thicker in fog
      HU.haze.value.copy(s.fog); HU.thick.value = 680 / Math.max(60, s.fogFar);
      HU.col.value.setRGB(.11, .14, .13).multiplyScalar(THREE.MathUtils.lerp(1, .25, night)).lerp(_d.copy(s.fog).multiplyScalar(.45), .25);
      // the moon: bright at night, a pale disc by day, behind cloud and fog
      const m = s.moon; moon.visible = !!m && m.el > -1;
      if (moon.visible) {
        _a.fromArray(m.dir).multiplyScalar(RMOON); moon.position.add(_a); moon.lookAt(cam.position);
        MU.lit.value = m.lit; MU.earth.value = .04 * night;
        MU.k.value = THREE.MathUtils.lerp(.22, 1.25, night) * (1 - cl * .92) * THREE.MathUtils.clamp(m.el / 3, 0, 1) * THREE.MathUtils.clamp(s.fogFar / 500, 0, 1);
        // the bright limb faces the sun, as seen on screen
        _a.copy(moon.position).project(cam); _b.copy(cam.position).addScaledVector(sunDir, 1000).project(cam);
        let dx = _b.x - _a.x, dy = (_b.y - _a.y) / cam.aspect; if (_b.z > 1) { dx = -dx; dy = -dy; }
        MU.ang.value = Math.atan2(dy, dx);
      }
    }
  };
}
