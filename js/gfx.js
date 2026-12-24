// 킥라니 — the look. Ambient light comes from a live probe of the game's own sky (shade turns blue, glass mirrors the
// hour, the sunlit ground throws light back up), the haze warms toward the sun and thins with height, the sun sends
// shafts through gaps, creases darken, and one film pass finishes the frame. Everything here is an approximation that
// fits a phone's frame budget: real light transport is not traced. Each extra is switched by the quality tier.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { PHOTO_PARS, PHOTO_USE, uniforms as photoUniforms } from './skyphoto.js';

/* ================= haze and shadow range: one patch for every built-in material ================= */
// three copies a material's uniform table when it compiles a shader, but passes typed arrays by reference:
// one write to these arrays reaches every material.
export const HAZE = {
  sun: new Float32Array([0, 1, 0, 0]),    // direction to the sun (world), strength of the glow around it
  glow: new Float32Array([1, .8, .6]),    // colour the haze takes toward the sun
  h: new Float32Array([14, 1 / 110, .42, 0]) // height where the haze starts to thin, 1 / thinning span, density left aloft, how much darker than the haze the sky stands above it (grey days)
};
export function patchShaders() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogRay;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogRay = mvPosition.xyz * mat3( viewMatrix );\n#endif';   // eye -> point, in world axes
  C.fog_pars_fragment = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	varying vec3 vFogRay;
	uniform vec4 uHazeSun;
	uniform vec3 uHazeGlow;
	uniform vec4 uHazeH;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	// the haze lies low: what stands tall rises out of it, yet everything still fades away at the far end
	float hazeThin = mix( 1.0, uHazeH.z, clamp( ( cameraPosition.y + vFogRay.y - uHazeH.x ) * uHazeH.y, 0.0, 1.0 ) );
	fogFactor *= mix( hazeThin, 1.0, fogFactor * fogFactor );
	// sunlight scattered toward the eye: the haze glows around the sun
	float hazeS = max( dot( normalize( vFogRay ), uHazeSun.xyz ), 0.0 );
	hazeS *= hazeS;
	vec3 hazeCol = fogColor + uHazeGlow * ( hazeS * hazeS * 0.4 + pow( hazeS, 12.0 ) * 0.6 ) * uHazeSun.w;
	hazeCol *= 1.0 - uHazeH.w * smoothstep( 0.02, 0.3, normalize( vFogRay ).y );   // what fades away high up fades into the sky behind it, not into the pale haze: no ghost towers in the rain
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeCol, fogFactor );
#endif`;
  // looked along toward a low sun even dull ground shines: the worn stones all lie flat to so shallow a look. Only what lies level, only toward a low sun
  C.lights_physical_fragment += `
#ifdef USE_FOG
	{ float gzUp = smoothstep( .84, .97, dot( normal, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) ), gz = 1. - saturate( dot( normal, normalize( vViewPosition ) ) );
	float gzK = uHazeSun.w * smoothstep( .42, .12, uHazeSun.y ) * gzUp * gz * gz * gz; material.roughness = mix( material.roughness, min( material.roughness, .4 ), gzK ); }
#endif`;
  for (const k in THREE.ShaderLib) {
    const u = THREE.ShaderLib[k].uniforms;
    if (u && u.fogColor) { u.uHazeSun = { value: HAZE.sun }; u.uHazeGlow = { value: HAZE.glow }; u.uHazeH = { value: HAZE.h }; }
  }
  // sun shadows fade out toward the far end and the sides of their range instead of stopping at a line
  const cut = 'return mix( 1.0, shadow, shadowIntensity );';
  if (!C.shadowmap_pars_fragment.includes(cut)) console.warn('gfx: shadow fade patch does not match this three.js');
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(cut,
    'return mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.82, 1.0, shadowCoord.y ) ) * ( 1.0 - smoothstep( 0.9, 1.0, abs( shadowCoord.x * 2.0 - 1.0 ) ) ) );');
}

/* ================= sky ================= */
// The stock sky clips to white under filmic tone mapping: fold it through a soft exposure curve so the blue and the
// horizon gradient survive; the sun's disc keeps its brightness and its one colour, as much of it as the clouds let through (`disc`). `alpha` is what the sky writes to the alpha channel:
// 0 marks sky pixels for the light-shaft pass.
// `zen` is what is left of the light straight overhead: the stock sky is nearly as bright there as at the horizon, a real one is
// several times darker and bluer, and that falloff is what makes the sky look deep instead of milky. The stock sky also goes
// black the moment the sun sets: `glow` is the light that stays (twilight blue, then the city's own glow, brightest low down)
// and `aft` the band of afterglow on the horizon where the sun went.
const SKY_PARS = 'uniform float mieDirectionalG;\nuniform float gain;\nuniform float sat;\nuniform vec3 zen;\nuniform vec3 glow;\nuniform vec3 aft;\n' + PHOTO_PARS;
const SKY_CURVE = `vec3 c = ( 1. - exp( -retColor * gain ) ) * 1.25; c = mix( vec3( dot( c, vec3( .3, .59, .11 ) ) ), c, sat );
				float hz = 1. - max( direction.y, 0. ), hz3 = hz * hz * hz;
				c *= mix( vec3( 1. ), zen, sqrt( 1. - hz ) );
				${PHOTO_USE}
				c += glow * ( .3 + .7 * hz3 ) + aft * hz3 * hz3 * pow( max( dot( normalize( direction.xz + 1e-5 ), normalize( vSunDirection.xz + 1e-5 ) ), 0. ), 3. );`;
export function makeSky() {
  const sky = new Sky(), U = sky.material.uniforms;
  U.gain = { value: 1 }; U.sat = { value: 1 }; U.alpha = { value: 1 }; U.disc = { value: 1 }; U.zen = { value: new THREE.Color(1, 1, 1) }; U.glow = { value: new THREE.Color(0, 0, 0) }; U.aft = { value: new THREE.Color(0, 0, 0) }; Object.assign(U, photoUniforms());
  sky.material.fragmentShader = sky.material.fragmentShader
    .replace('uniform float mieDirectionalG;', SKY_PARS + '\nuniform float alpha, disc;')
    .replace('gl_FragColor = vec4( retColor, 1.0 );', `{ ${SKY_CURVE} retColor = c + retColor * max( 0., 1. - 8. / max( dot( retColor, vec3( .3, .59, .11 ) ), 1e-3 ) ) * disc; }\n\t\t\tgl_FragColor = vec4( retColor, alpha );`);
  return sky;
}

/* ================= environment probe ================= */
// What the scene's ambient light and reflections see: the same sky (without the sun's disc: the sun is a light already),
// a ring of city blocks around lit from the sun's side, and the ground lit by sun and sky. Rendered into a
// small cube and filtered; cheap enough to redo a few times a second as the hour and the weather move.
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
function skylineTex() {
  const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = lcg(4321);
  // r: how bright the wall is, g: windows lit after dark, alpha: the silhouette
  for (const [hMin, hMax, gap] of [[.12, .5, .1], [.2, 1, .3]]) {
    for (let x = 0; x < W;) {
      const w = 10 + r() * 34, h = Math.round(H * (hMin + r() * r() * (hMax - hMin)));
      if (r() < gap) { x += w * .7; continue; }
      const v = 70 + r() * 110, y0 = H - h, x0 = Math.round(x), bw = Math.round(Math.min(w, W - x));
      g.fillStyle = `rgb(${v | 0},0,0)`; g.fillRect(x0, y0, bw, h);
      for (let yy = y0 + 2; yy < H - 1; yy += 3) for (let xx = x0 + 1; xx < x0 + bw - 1; xx += 3) {
        const lit = r() < .34; g.fillStyle = `rgb(${(v * (lit ? .7 : .45)) | 0},${lit ? (120 + r() * 135) | 0 : 0},0)`; g.fillRect(xx, yy, 2, 2);
      }
      x += w + (r() < .3 ? r() * 12 : 0);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
export class Probe {
  constructor(R, SU, size = 64) {
    this.R = R;
    this.cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
    this.cam = new THREE.CubeCamera(1, 9000, this.cube);
    this.pm = new THREE.PMREMGenerator(R);
    this.rt = null; this.texture = null;
    const s = this.scene = new THREE.Scene();
    const u = this.u = { sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, amb: { value: new THREE.Color() },
      haze: { value: new THREE.Color() }, ground: { value: new THREE.Color() }, fill: { value: new THREE.Color() }, lights: { value: 0 }, veil: { value: .2 }, map: { value: skylineTex() } };
    // the ground is drawn by the sky's own shader, below the horizon: lit ground close by, fading into the horizon's colour
    const skyMat = new THREE.ShaderMaterial({ uniforms: { ...SU, ground: u.ground, fill: u.fill }, vertexShader: Sky.SkyShader.vertexShader, side: THREE.BackSide, depthWrite: false,
      fragmentShader: Sky.SkyShader.fragmentShader
        .replace('uniform float mieDirectionalG;', SKY_PARS + '\nuniform vec3 ground;\nuniform vec3 fill;')
        .replace('L0 += ( vSunE * 19000.0 * Fex ) * sundisk;', '')
        .replace('gl_FragColor = vec4( retColor, 1.0 );', `{ ${SKY_CURVE} retColor = direction.y < 0. ? mix( ground, c + fill, pow( 1. + direction.y, 30. ) ) : c + fill; }\n\t\t\tgl_FragColor = vec4( retColor, 1.0 );`) });
    const dome = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), skyMat); dome.scale.setScalar(8000); dome.frustumCulled = false; s.add(dome);
    const vs = 'varying vec3 vDir; varying vec2 vUv; void main(){ vUv = uv; vDir = ( modelMatrix * vec4( position, 1. ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }';
    // the street's own walls stand in for the city: tall enough to close part of the sky, and their sunlit side throws
    // warm light across to the shaded side — the bounce that fills a street when the sun is low
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1500, 1500, 1500, 72, 1, true), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, side: THREE.BackSide,
      fragmentShader: `uniform sampler2D map; uniform vec3 sunDir, sunCol, amb, haze; uniform float lights, veil; varying vec3 vDir; varying vec2 vUv;
      void main(){
        vec4 t = texture2D( map, vec2( vUv.x * 2., vUv.y ) ); if ( t.a < .5 ) discard;
        vec2 n = -normalize( vDir.xz );                                   // the wall we see looks back at us
        float lit = max( dot( n, sunDir.xz ), 0. ) * smoothstep( -.02, .12, sunDir.y );   // a wall takes the sun's sideways part
        vec3 c = mix( vec3( .2, .23, .27 ), vec3( .46, .45, .43 ), t.r ) * ( sunCol * lit * .32 + amb );
        c += vec3( 1., .78, .5 ) * t.g * lights;                          // windows after dark
        gl_FragColor = vec4( mix( c, haze, veil ), 1. );                  // seen through a kilometre of air
      }` }));
    ring.position.y = 750; ring.frustumCulled = false; s.add(ring);
  }
  // sunDir: unit vector to the sun; sunCol: its colour times intensity; amb: mean sky radiance; haze: the horizon colour;
  // lights: 0..1, street lamps and windows on. The probe has no lamps in it, so what they add comes in as two terms:
  // a cool fill from the lit city around and above, and warm lamp light on the ground.
  set(sunDir, sunCol, amb, haze, wet, lights) {
    const u = this.u; u.sunDir.value.copy(sunDir); u.sunCol.value.copy(sunCol); u.amb.value.copy(amb); u.haze.value.copy(haze); u.lights.value = lights;
    u.fill.value.setRGB(.055 * lights, .075 * lights, .13 * lights);
    // ground: mean of asphalt, pavers and grass, lit by the sun where towers and trees let it through, by the sky, and by the lamps
    const open = THREE.MathUtils.clamp(sunDir.y * 2.2, 0, .75), k = THREE.MathUtils.lerp(1, .6, wet);
    u.ground.value.setRGB(.17 * k, .175 * k, .14 * k).multiply(_c.copy(sunCol).multiplyScalar(Math.max(sunDir.y, 0) * open / Math.PI).add(amb).add(_c2.setRGB(.3 * lights, .22 * lights, .13 * lights)));
  }
  update() {
    const R = this.R, xr = R.xr.enabled; R.xr.enabled = false;
    this.cam.update(R, this.scene);
    this.rt = this.pm.fromCubemap(this.cube.texture, this.rt); this.texture = this.rt.texture;
    R.xr.enabled = xr; return this.texture;
  }
}
const _c = new THREE.Color(), _c2 = new THREE.Color();

/* ================= ground: unevenness ================= */
// A tiling noise picture: r = broad patches, g = finer blotches, b = a second set of broad patches.
function tileNoise(size, f0, oct, seed) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const f = f0 << o, r = lcg(seed + o * 101), g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = r();
    for (let y = 0; y < size; y++) {
      const fy = y / size * f, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % f) * f, yb = ((y0 + 1) % f) * f;
      for (let x = 0; x < size; x++) {
        const fx = x / size * f, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % f, xb = (x0 + 1) % f;
        out[y * size + x] += amp * ((g[ya + xa] * (1 - sx) + g[ya + xb] * sx) * (1 - sy) + (g[yb + xa] * (1 - sx) + g[yb + xb] * sx) * sy);
      }
    }
    tot += amp; amp *= .5;
  }
  let lo = 1e9, hi = -1e9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
export function noiseTex(size = 256) {
  const a = tileNoise(size, 4, 5, 11), b = tileNoise(size, 8, 4, 23), c = tileNoise(size, 3, 5, 37), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Nothing out of doors is one even tone. The ground gets broad patches that stay where they are as the road scrolls:
// lighter and darker asphalt, stained pavers, greener and drier grass, and when it rains, water standing in the low spots
// (dark, smooth, mirroring the sky). `scroll`: metres travelled, modulo 96 (every pattern repeats a whole number of times in that).
export const GROUND = { scroll: { value: 0 }, wet: { value: 0 }, noise: { value: null } };
const ASPHALT2 = `diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * texture2D( map, vec2( vGXZ.x * .8 - vGXZ.y * .6, vGXZ.x * .6 + vGXZ.y * .8 ) / 9.6 ).rgb, .3 + .4 * smoothstep( .3, .7, gB.r ) );
   `;   // a second layer, larger and turned, so that no tile is seen to repeat
const GROUND_TONE = [
  // asphalt
  ASPHALT2 + `float gT = gA.r * .6 + gB.g * .4; diffuseColor.rgb *= mix( .78, 1.14, gT );
   gPud = smoothstep( .47, .56, gA.b * .6 + gB.r * .4 ) * uGWet; diffuseColor.rgb *= 1. - gPud * .45;`,
  // pavers
  `float gT = gA.g * .5 + gB.r * .5; diffuseColor.rgb *= mix( vec3( .74, .73, .7 ), vec3( 1.1, 1.09, 1.06 ), gT );
   diffuseColor.rgb *= 1. - smoothstep( .6, .85, gB.b ) * .22;
   gPud = smoothstep( .5, .59, gA.r * .5 + gB.g * .5 ) * uGWet; diffuseColor.rgb *= 1. - gPud * .4;`,
  // grass
  `float gT = gA.r * .5 + gB.g * .5; diffuseColor.rgb *= mix( vec3( .7, .76, .6 ), vec3( 1.18, 1.14, .9 ), gT );
   diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.16, 1.04, .7 ), smoothstep( .52, .8, gA.b ) * .4 );
   diffuseColor.rgb *= 1. - smoothstep( .62, .9, gB.b ) * .3;`
];
// asphalt with traffic on it: the wheels' tracks in each lane are smoother and a little darker, the middle of the lane is oiled
GROUND_TONE.push( GROUND_TONE[ 0 ] + ` { float u = vGXZ.x - 3. * floor( vGXZ.x / 3. + .5 ), t = exp( - pow( ( abs( u ) - .78 ) / .3, 2. ) ) * ( .55 + gB.g * .6 ); gSlk = t * .2; diffuseColor.rgb *= 1. - t * .1 - .07 * exp( - u * u / .05 ) * gB.b; }`);
// soaked: how much darker, and how smooth, each kind gets under a film of water
const WET = [['.42', '.24'], ['.36', '.26'], ['.2', '.62'], ['.42', '.22']];
// how much of a mirror the soaked ground is outside its puddles; the film pass draws what it shows (alpha 1 … 1.19, see `mirror`)
const WETA = ['.62', '.52', '.0', '.66'];
export function uneven(mat, kind) {
  if (!GROUND.noise.value) GROUND.noise.value = noiseTex();
  mat.onBeforeCompile = sh => {
    sh.uniforms.uGScroll = GROUND.scroll; sh.uniforms.uGWet = GROUND.wet; sh.uniforms.tGNoise = GROUND.noise;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGXZ;\nuniform float uGScroll;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\t{ vec4 gw = modelMatrix * vec4( position, 1. ); vGXZ = vec2( gw.x, uGScroll - gw.z ); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGXZ;\nuniform sampler2D tGNoise;\nuniform float uGWet;')
      .replace('#include <map_fragment>', `#include <map_fragment>\n\tvec3 gA = texture2D( tGNoise, vGXZ / 96. ).rgb, gB = texture2D( tGNoise, vGXZ / 19.2 + .37 ).rgb; float gPud = 0., gSlk = 0.;\n\t${GROUND_TONE[kind]}\n\tdiffuseColor.rgb *= 1. - uGWet * ${WET[kind][0]};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n\troughnessFactor = mix( mix( roughnessFactor * ( 1. - gSlk ), ${WET[kind][1]} + gB.g * .14 - gSlk * .4, uGWet ), .03, gPud );`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = normalize( mix( normal, nonPerturbedNormal, max( gPud, uGWet * .45 ) ) );')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n\t#ifdef OPAQUE\n\tif ( uGWet > .01 ) gl_FragColor.a = 1. + .19 * uGWet * ( ${WETA[kind]} + gPud * ( 1. - ${WETA[kind]} ) );\n\t#endif`);
  };
  mat.customProgramCacheKey = () => 'uneven' + kind;
  return mat;
}

// Walls: rain runs and broad patches of grime laid over the whole building, anchored to it (not to its repeating
// tile), so a tall front stops reading as one stamp repeated. k: how dirty (clean glass tower .5, plain wall 1).
export function grime(mat, k = 1) {
  if (!GROUND.noise.value) GROUND.noise.value = noiseTex();
  mat.onBeforeCompile = sh => {
    sh.uniforms.tGNoise = GROUND.noise;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;\nuniform sampler2D tGNoise;')
      .replace('#include <map_fragment>', `#include <map_fragment>
	vec3 gS = texture2D( tGNoise, vec2( ( vGP.x + vGP.z ) / 6.5, vGP.y / 95. ) ).rgb, gL = texture2D( tGNoise, vec2( ( vGP.x - vGP.z ) / 47., vGP.y / 41. ) ).rgb;
	float gDirt = ( smoothstep( .42, .9, gS.g ) * .55 + smoothstep( .4, .85, gL.r ) * .45 ) * ${k.toFixed(2)};
	diffuseColor.rgb *= mix( vec3( 1. ), vec3( .66, .64, .6 ), gDirt );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = min( 1., roughnessFactor + gDirt * .3 );');
  };
  mat.customProgramCacheKey = () => 'grime' + k;
  return mat;
}

/* ================= sun shadow range ================= */
// One shadow map, laid along the way ahead instead of around the rider: its long side follows the road, so shadows
// reach `ahead` metres down the street. box: the ground the shadow should cover, around the rider at (x, y).
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 0, -1);
// what a material draws is marked as the rider's own (alpha 16 in the scene's picture; glows leave alpha alone, see ownAlpha): the film's motion blur leaves it sharp
export function stamp(root) {
  root.traverse(o => { if (!o.isMesh) return; const one = m => { if (!m || m.transparent || m.userData.stamped) return m; const n = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; n.userData = { ...m.userData, stamped: 1 };
    n.onBeforeCompile = function (sh, r) { was.call(n, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.a = 16.;'); }; n.customProgramCacheKey = () => key + 'stamp'; return n; };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
}
// light laid over the picture (additive) adds colour only: added to alpha as well, every glow counted as a piece of the rider and stayed sharp
export function ownAlpha(gl) { const was = gl.blendFunc.bind(gl); gl.blendFunc = (s, d) => d === gl.ONE ? gl.blendFuncSeparate(s, d, gl.ZERO, gl.ONE) : was(s, d); }
export function fitShadow(sun, dir, x, y, ahead, half = 46, behind = 14, tall = 16) {
  const cam = sun.shadow.camera, D = 420;
  const cx = x, cy = y, cz = (behind - ahead) / 2;
  sun.target.position.set(cx, cy, cz); sun.position.set(cx + dir.x * D, cy + dir.y * D, cz + dir.z * D);
  cam.up.copy(_up);
  _f.copy(dir).multiplyScalar(-1).normalize(); _r.crossVectors(_f, _up).normalize(); _u.crossVectors(_r, _f);
  let l = 1e9, r = -1e9, b = 1e9, t = -1e9, n = 1e9, fa = -1e9;
  for (let i = 0; i < 8; i++) {
    _p.set(cx + (i & 1 ? half : -half), cy + (i & 2 ? tall : -1), i & 4 ? behind : -ahead).sub(sun.position);
    const px = _p.dot(_r), py = _p.dot(_u), pz = _p.dot(_f);
    l = Math.min(l, px); r = Math.max(r, px); b = Math.min(b, py); t = Math.max(t, py); n = Math.min(n, pz); fa = Math.max(fa, pz);
  }
  if (cam.left !== l || cam.right !== r || cam.top !== t || cam.bottom !== b) { cam.left = l; cam.right = r; cam.bottom = b; cam.top = t; cam.near = 1; cam.far = fa + 4; cam.updateProjectionMatrix(); }
  return Math.max(r - l, t - b);   // size of the covered square, for the caller to scale biases by
}

/* ================= post: light shafts, ambient occlusion, bloom, film pass ================= */
// The stock bloom ends by blending its glow over the picture with a full-screen pass; here the film pass adds it instead.
class Bloom extends UnrealBloomPass {
  render(renderer, writeBuffer, readBuffer) {
    renderer.getClearColor(this._oldClearColor); this.oldClearAlpha = renderer.getClearAlpha();
    const oldAutoClear = renderer.autoClear; renderer.autoClear = false; renderer.setClearColor(this.clearColor, 0);
    this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold;
    this.fsQuad.material = this.materialHighPassFilter; renderer.setRenderTarget(this.renderTargetBright); renderer.clear(); this.fsQuad.render(renderer);
    let input = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i]; this.fsQuad.material = m;
      m.uniforms.colorTexture.value = input.texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionX;
      renderer.setRenderTarget(this.renderTargetsHorizontal[i]); renderer.clear(); this.fsQuad.render(renderer);
      m.uniforms.colorTexture.value = this.renderTargetsHorizontal[i].texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionY;
      renderer.setRenderTarget(this.renderTargetsVertical[i]); renderer.clear(); this.fsQuad.render(renderer);
      input = this.renderTargetsVertical[i];
    }
    this.fsQuad.material = this.compositeMaterial;
    this.compositeMaterial.uniforms.bloomStrength.value = this.strength; this.compositeMaterial.uniforms.bloomRadius.value = this.radius; this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors;
    renderer.setRenderTarget(this.renderTargetsHorizontal[0]); renderer.clear(); this.fsQuad.render(renderer);
    renderer.setClearColor(this._oldClearColor, this.oldClearAlpha); renderer.autoClear = oldAutoClear;
  }
  get texture() { return this.renderTargetsHorizontal[0].texture; }
}
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
// eye-space position from the depth buffer; uProj = ( tan(fovX/2), tan(fovY/2), near, far )
// (positions are taken at texel centres: a depth read between texels paired with its own uv puts flat ground off its plane)
const POS = `uniform sampler2D tDepth; uniform vec4 uProj; uniform vec2 uRes;
  vec3 eyeP( vec2 uv ){
    uv = ( floor( uv * uRes ) + .5 ) / uRes;
    float d = texture2D( tDepth, uv ).x, z = uProj.z * uProj.w / ( uProj.w - d * ( uProj.w - uProj.z ) );
    return vec3( ( uv * 2. - 1. ) * uProj.xy * z, -z );
  }`;
export class Post {
  constructor(R, mobile) {
    this.R = R; this.mobile = mobile; this.bloomOn = true; this.aoOn = false; this.raysOn = false; this.hold = false;
    const HF = { type: THREE.HalfFloatType, depthBuffer: false };
    this.sceneRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
    if (!mobile) this.sceneRT.depthTexture = new THREE.DepthTexture(16, 16);
    this.sceneRT.resolveDepthBuffer = false;
    this.bloom = new Bloom(new THREE.Vector2(256, 256), .12, .42, 1.4); { const m = this.bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'min( texture2D( tDiffuse, vUv ), vec4( 12. ) )'); }   // one overflowing pixel spread into a white square
    this.q = new FullScreenQuad();
    this.aoA = new THREE.WebGLRenderTarget(8, 8, HF); this.aoB = new THREE.WebGLRenderTarget(8, 8, HF);
    this.rayA = new THREE.WebGLRenderTarget(8, 8, HF); this.rayB = new THREE.WebGLRenderTarget(8, 8, HF);
    const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    this.black = black; this.white = white;
    // ambient occlusion from depth alone (after McGuire's scalable ambient obscurance): r = light let through, g = eye depth
    this.aoMat = mat({ tDepth: { value: null }, uProj: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(2, 2) }, uAsp: { value: 1 } }, `${POS}
      uniform vec2 uPx; uniform float uAsp; varying vec2 vUv;
      void main(){
        // at half size this pixel's middle lies on the line between two texels: settle on one of them once, or rounding picks a
        // different one for the neighbours here and there and rows of black bars run over whatever is close
        vec2 c = ( floor( vUv * uRes + .25 ) + .5 ) / uRes; vec3 P = eyeP( c ); float z = -P.z;
        if ( z > uProj.w * .98 ) { gl_FragColor = vec4( 1., z, 0., 1. ); return; }
        vec3 Pr = eyeP( c + vec2( uPx.x, 0. ) ), Pl = eyeP( c - vec2( uPx.x, 0. ) ), Pu = eyeP( c + vec2( 0., uPx.y ) ), Pd = eyeP( c - vec2( 0., uPx.y ) );
        vec3 dx = abs( Pr.z - P.z ) < abs( P.z - Pl.z ) ? Pr - P : P - Pl, dy = abs( Pu.z - P.z ) < abs( P.z - Pd.z ) ? Pu - P : P - Pd;
        vec3 N = normalize( cross( dx, dy ) );
        float full = mix( .7, 1.6, smoothstep( 6., 50., z ) );       // metres: wider with distance, so far creases still read
        float rs = min( full / ( z * uProj.y * 2. ), .09 ), rad = rs * z * uProj.y * 2., r2 = rad * rad;   // the same radius on screen (fraction of its height); so close that it is cut short there, the reach and the weight shrink with it
        float ang = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, sum = 0.;
        for ( int i = 0; i < 9; i ++ ) {
          float t = ( float( i ) + .5 ) / 9., a = ang + t * 15.08;
          vec3 v = eyeP( c + vec2( cos( a ) / uAsp, sin( a ) ) * rs * sqrt( t ) ) - P;
          float vv = dot( v, v ), f = max( r2 - vv, 0. );
          sum += f * f * f * max( ( dot( v, N ) - .03 - z * .0025 ) / ( vv + .02 ), 0. );
        }
        float ao = max( .1, 1. - sum / ( r2 * r2 * r2 ) * ( 5. / 9. ) * 1.9 * rad / full );
        gl_FragColor = vec4( mix( ao, 1., smoothstep( 70., 150., z ) ), z, 0., 1. );
      }`);
    // 4 x 4 box that does not smear across depth edges: four taps on texel corners, each the mean of 2 x 2
    // (the sample pattern above turns from pixel to pixel; this is what turns its grain into a smooth shade)
    this.aoBlur = mat({ tIn: { value: null }, uPx: { value: new THREE.Vector2() } }, `uniform sampler2D tIn; uniform vec2 uPx; varying vec2 vUv;
      void main(){
        float z = texture2D( tIn, vUv ).g, s = 0., w = 0.;
        for ( int i = 0; i < 4; i ++ ) {
          vec2 o = vec2( i == 0 || i == 2 ? -.5 : 1.5, i < 2 ? -.5 : 1.5 ) * uPx;
          vec4 t = texture2D( tIn, vUv + o ); float k = max( .02, 1. - abs( t.g - z ) / ( z * .08 + .05 ) );
          s += t.r * k; w += k;
        }
        gl_FragColor = vec4( s / w, z, 0., 1. );
      }`);
    // light shafts: what of the bright sky around the sun is not covered, smeared away from the sun in three short passes
    this.rayMask = mat({ tScene: { value: null }, sunUV: { value: new THREE.Vector2() }, aspect: { value: 1 } }, `uniform sampler2D tScene; uniform vec2 sunUV; uniform float aspect; varying vec2 vUv;
      void main(){
        vec2 d = ( vUv - sunUV ) * vec2( aspect, 1. ); float r2 = dot( d, d );
        float open = clamp( 1. - texture2D( tScene, vUv ).a, 0., 1. );   // glows and sprites stack the scene's alpha past 1: never a negative shaft
        gl_FragColor = vec4( open * ( exp( -r2 * 14. ) * .1 + exp( -r2 * 60. ) ) );
      }`);
    this.rayBlur = mat({ tIn: { value: null }, sunUV: { value: new THREE.Vector2() }, uStep: { value: 1 } }, `uniform sampler2D tIn; uniform vec2 sunUV; uniform float uStep; varying vec2 vUv;
      void main(){
        vec2 d = sunUV - vUv; float len = length( d ); vec2 st = d / max( len, 1e-4 ) * uStep, uv = vUv; float n = len / uStep, s = 0.;
        for ( int i = 0; i < 6; i ++ ) {
          if ( float( i ) <= n && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. ) s += texture2D( tIn, uv ).r;
          uv += st;
        }
        gl_FragColor = vec4( s / 6. );
      }`);
    // film pass: speed blur, occlusion, shafts and glow in scene light; then tone curve, grade, lens and grain
    this.U = { tScene: { value: null }, tBloom: { value: black }, tAO: { value: white }, tRays: { value: black }, expo: { value: 1 }, raysCol: { value: new THREE.Color(0, 0, 0) },
      amt: { value: 0 }, ca: { value: 0 }, vig: { value: .3 }, time: { value: 0 }, flash: { value: 0 }, wet: { value: 0 }, lens: { value: 0 }, hit: { value: 0 }, warm: { value: 0 }, night: { value: 0 },
      sunUV: { value: new THREE.Vector2(-9, -9) }, sunI: { value: 0 }, aspect: { value: 1.7 }, aoK: { value: 0 },
      tDepth: { value: null }, uProj: { value: new THREE.Vector4(1, 1, .1, 1000) }, mb: { value: new THREE.Vector3() }, foe: { value: new THREE.Vector2(.5, .56) }, depthK: { value: 0 }, dread: { value: 0 }, skyA: { value: 1 }, lift: { value: 0 }, liftK: { value: 1 }, uPix: { value: new THREE.Vector2(.001, .001) }, sharp: { value: .5 }, wetK: { value: 0 }, camW: { value: new THREE.Matrix3() }, camH: { value: 1.6 }, gN: { value: new THREE.Vector3(0, 1, 0) } };
    this.film = mat(this.U, `#define SMEAR ${mobile ? 9 : 20}
#define SMEARB ${mobile ? 12 : 26}   // looks along a smear: a big screen shows the steps between them as a hatch
uniform sampler2D tScene, tBloom, tAO, tRays, tDepth; uniform float wetK, camH; uniform mat3 camW; uniform vec3 gN; uniform vec2 uPix; uniform float sharp, skyA; uniform vec4 uProj; uniform vec3 mb; uniform vec2 foe; uniform float depthK, dread, lift, liftK; uniform float amt, ca, vig, time, flash, wet, lens, hit, warm, night, sunI, aspect, expo, aoK; uniform vec2 sunUV; uniform vec3 raysCol; varying vec2 vUv;
  float h( vec2 p ){ return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
  float ign( vec2 p ){ return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }   // finer grain in the blur than plain noise
  vec3 fit( vec3 v ){ vec3 a = v * ( v + .0245786 ) - .000090537, b = v * ( .983729 * v + .4329510 ) + .238081; return a / b; }
  vec3 filmic( vec3 c ){   // the ACES fit three.js uses for its filmic tone mapping
    c *= expo / .6;
    c = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ) * c;
    c = fit( c );
    return clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * c, 0., 1. );
  }
  // what stands still in the picture is drawn a little crisper than it was sampled (after AMD's contrast adaptive sharpening): most where
  // there is little contrast, not at all across hard edges, so that nothing gets a halo; weighed as the eye will see it, not in the light's own numbers
  vec3 seen( vec2 uv ){ vec3 c = max( texture2D( tScene, uv ).rgb, 0. ); return c / ( 1. + max( c.r, max( c.g, c.b ) ) ); }
  vec3 crisp( vec2 uv, float k ){
    vec3 e = seen( uv ), a = seen( uv - vec2( uPix.x, 0. ) ), b = seen( uv + vec2( uPix.x, 0. ) ), c = seen( uv - vec2( 0., uPix.y ) ), d = seen( uv + vec2( 0., uPix.y ) );
    vec3 lo = min( e, min( min( a, b ), min( c, d ) ) ), hi = max( e, max( max( a, b ), max( c, d ) ) );
    vec3 w = -.2 * k * sqrt( clamp( min( lo, 1. - hi ) / max( hi, 1e-4 ), 0., 1. ) );
    vec3 o = clamp( ( ( a + b + c + d ) * w + e ) / ( 1. + 4. * w ), lo * .8, hi + ( 1. - hi ) * .2 );
    return o / max( 1. - max( o.r, max( o.g, o.b ) ), 1e-3 );
  }
  float dist( float a ){ return uProj.z * uProj.w / ( uProj.w - a * ( uProj.w - uProj.z ) ); }   // metres off, from a depth
  void main(){
    // raindrops on the lens: cells with a drop that slides down and refracts the image
    vec2 lo = vec2( 0. );
    if ( lens > .01 ) {
      for ( int L = 0; L < 2; L ++ ) {
        vec2 sc = L == 0 ? vec2( 14., 8. ) : vec2( 28., 16. );
        vec2 q = vUv * sc; vec2 id = floor( q ); vec2 f = fract( q ) - .5;
        float rn = h( id + float( L ) * 7.1 ); float life = fract( time * ( .15 + rn * .2 ) + rn * 9. );
        vec2 o = vec2( h( id + 1.3 ) - .5, ( h( id + 2.7 ) - .5 ) - life * .8 + .4 ) * .6;
        vec2 dd = ( f - o ) * vec2( 1., 1.25 ); float dl = length( dd );
        float m = smoothstep( .22 - float( L ) * .06, .0, dl ) * step( .62, rn ) * ( 1. - life * .6 );
        lo += dd * m * ( L == 0 ? .07 : .04 );
      }
      lo *= lens;
    }
    vec2 uv0 = vUv + lo, c = foe, d = uv0 - c; float r = length( uv0 - vec2( .5, .54 ) );
    // The camera's own motion blur. Riding forward, every spot runs out from where we are heading (foe), as fast as it is near. How
    // far off a spot is: its depth where there is one, else what it would be on the road below or on the street's sides. mb: metres
    // ridden while the shutter is open, the lens's height over the road, how much of it the screen may smear at most.
    // The rider keeps pace with the lens and stays sharp: their materials write an alpha of 16 (stamp, above), which nothing else reaches
    float len = amt * smoothstep( .12, .75, r ) * .09, keep = 0., a0 = texture2D( tScene, uv0 ).a;
    if ( mb.x > .001 ) {
      vec2 t = abs( d ) * 2. * uProj.xy; float side = 10. / max( t.x, 1e-3 ), z = d.y < 0. ? min( side, mb.y / max( t.y, 1e-3 ) ) : side * ( 1. + 9. * smoothstep( 9., 24., side * t.y ) );   // higher up the street's side than trees and lamps reach there is mostly sky
     
      float sm = min( mb.x / z, mb.z );
      if ( depthK > .5 ) {   // how far this spot itself smears, and the nearest things whose smear could reach here: their edge runs out into what is behind them, the less the fewer of the looks find them (all or nothing left a rim of torn dots round every tree)
        float q = sm, lm, n = 0., jd = ign( gl_FragCoord.xy + 17. ); sm = min( mb.x / max( z, dist( texture2D( tDepth, uv0 ).x ) ), mb.z ); lm = sm;
        for ( int i = 0; i < 8; i ++ ) { float l = min( mb.x / max( z, dist( texture2D( tDepth, c + d * ( 1. - ( float( i ) + jd ) * .125 * q ) ).x ) ), mb.z ); if ( l > sm * 1.25 ) n += .125; lm = max( lm, l ); }
        sm = mix( sm, lm, smoothstep( 0., .75, n ) ); }
      keep = smoothstep( 5., 11., a0 );
      len = max( len, sm * ( 1. - keep ) );
    }
    // four neighbours look at four places between two steps, and what they saw is shared out among them further down: four times as many looks for the price of one more line
    vec3 col; float j4 = dot( mod( floor( gl_FragCoord.xy ), 2. ), vec2( .5, .25 ) ) + ign( floor( gl_FragCoord.xy * .5 ) ) * .25 - .5;
    // the rider's shade rides along with them: how much light it leaves stands in the alpha (js/shade.js), so the ground under it is smeared as if it lay in the light and the shade is laid on again, sharp. Looked for on the ground only: the sky's alpha is 0
    float low = step( ( camW * vec3( ( uv0 * 2. - 1. ) * uProj.xy, -1. ) ).y, -.12 ), lit = 1.;
    #define LIT( a ) ( low < .5 || a < .02 ? 1. : min( a, 1. ) )
    if ( ca > .001 ) {            // boost: radial blur with the colours pulled apart
      col = vec3( 0. );
      float j = j4;
      for ( int i = 0; i < SMEARB; i ++ ) { float t = ( float( i ) + j ) / ( float( SMEARB ) - 1. ); vec2 uv = c + d * ( 1. - t * len ); vec4 g4 = texture2D( tScene, uv );
        col += vec3( texture2D( tScene, uv + d * ca * .006 ).r, g4.g, texture2D( tScene, uv - d * ca * .006 ).b ) / LIT( g4.a ); }
      col /= float( SMEARB ); lit = LIT( a0 );
    } else if ( len * r > .0012 ) {      // speed; what the rider covers does not smear out past them
      col = vec3( 0. ); float w = 0., j = j4;
      for ( int i = 0; i < SMEAR; i ++ ) { vec2 uv = c + d * ( 1. - ( float( i ) + j ) / ( float( SMEAR ) - 1. ) * len ); vec4 s4 = texture2D( tScene, uv ); float q = i == 0 ? 1. : 1. - .97 * smoothstep( 1.2, 3., s4.a ); col += min( s4.rgb / LIT( s4.a ), vec3( 2.4 ) ) * q; w += q; }   // (a glint on water ran out into a hard white dash)
      col /= w; lit = LIT( a0 );
    } else col = sharp > .01 ? crisp( uv0, sharp * ( 1. - len * r / .0012 ) ) : texture2D( tScene, uv0 ).rgb;
    { vec2 q = mod( floor( gl_FragCoord.xy ), 2. ) - .5; vec3 m = max( col - dFdx( col ) * q.x - dFdy( col ) * q.y, 0. ); col = mix( col, m, smoothstep( 6., 20., len * length( d / uPix ) ) * ( 1. - keep ) ); col *= lit; }
    // soaked ground mirrors the street: the ray thrown back off the road is followed to where it would meet something some way on, and the
    // picture is read there, drawn out up and down as rough wet asphalt does it (what is off the picture, the rider and a ray into the ground are left out)
    if ( wetK > .01 ) { float g = texture2D( tScene, uv0 ).a, m = clamp( ( g - 1. ) / .19, 0., 1. ) * step( g, 1.21 );
      if ( m > .02 ) {
        vec3 w = normalize( camW * vec3( ( uv0 * 2. - 1. ) * uProj.xy, -1. ) ); float wn = dot( w, gN );
        if ( wn < -.004 ) {
          float s0 = camH / - wn, F = .03 + .97 * pow( 1. + wn, 5. ), n = h( gl_FragCoord.xy * .031 + time ) - .5, sum = 0.; vec3 acc = vec3( 0. ), up = reflect( w, gN );
          for ( int i = 0; i < 8; i ++ ) { float t = ( float( i ) + .5 + n ) / 8., k = mix( .55, 1.9, t * t ), far = max( 34., s0 * 1.7 );
            vec3 q = w * s0 + normalize( vec3( up.x, up.y * k, up.z ) ) * far; q = q * camW; if ( q.z > -.1 ) continue;
            vec2 u = q.xy / ( - q.z * uProj.xy ) * .5 + .5; float ed = smoothstep( 0., .04, u.x ) * smoothstep( 1., .96, u.x ), y = min( u.y, .985 ); vec4 sc = texture2D( tScene, vec2( clamp( u.x, .01, .99 ), y ) );
            float ww = ( .25 + .75 * ed ) * ( 1. - .94 * smoothstep( 1.25, 3., sc.a ) ) * mix( 1., .6, abs( t - .4 ) ); acc += min( sc.rgb, vec3( 6. ) ) * ww; sum += ww; }
          if ( sum > .01 ) col = mix( col, acc / sum, clamp( F * 1.5, 0., .88 ) * m * wetK );
        } } }
    // creases keep their shade where the light is indirect; full sun washes most of it out
    float ao = texture2D( tAO, uv0 ).r; float l0 = dot( col, vec3( .2126, .7152, .0722 ) );
    col *= mix( 1., mix( ao, 1., smoothstep( .25, 1.2, l0 ) * .55 ), aoK );
    col += texture2D( tRays, uv0 ).r * raysCol;
    { vec4 b = texture2D( tBloom, uv0 ); col += b.rgb * b.a; }   // the stock pass blends its glow by its own alpha: keep that weighting
    col = linearToOutputTexel( vec4( filmic( col ), 1. ) ).rgb;
    { float s = dot( col, vec3( .3, .59, .11 ) ); float sh = lift * smoothstep( .5, .05, s ); col.b -= max( 0., col.b - max( col.r, col.g ) ) * .62 * sh; col += vec3( .046, .058, .062 ) * lift * liftK * smoothstep( .42, 0., s ) + col * .55 * sh * liftK; }   // open shade: never black, a little of the sky's blue in it but no blue paint
    // film grade: gentle S-curve, saturation, split toning (cool shadows / warm highlights), time-of-day tint
    float lum = dot( col, vec3( .2126, .7152, .0722 ) );
    col = mix( vec3( lum ), col, 1.08 + warm * .08 - night * .05 );
    col = clamp( col, 0., 1. ); { float s = .46 - lift * .22; col = col * col * ( 3. - 2. * col ) * s + col * ( 1. - s ); }
    vec3 sh = mix( vec3( .93, 1., 1.07 ), vec3( .85, .95, 1.15 ), night ), hi = mix( vec3( 1.05, 1.01, .94 ), vec3( 1.12, .98, .86 ), warm );
    col *= mix( sh, hi, smoothstep( .15, .85, lum ) );
    col = col * .99 + .004 * vec3( .6, .7, 1. );
    // sun glare: only when the sun itself is in view (behind a building -> no glare)
    if ( sunI > 0. ) {
      vec4 sp = texture2D( tScene, clamp( sunUV, 0., 1. ) );
      float vis = smoothstep( 1.5, 5., dot( sp.rgb, vec3( .33 ) ) ) * ( skyA > .5 ? 1. : clamp( 1. - sp.a, 0., 1. ) ) * step( 0., sunUV.x ) * step( sunUV.x, 1. ) * step( 0., sunUV.y ) * step( sunUV.y, 1. );
      vec2 sd = ( vUv - sunUV ) * vec2( aspect, 1. ); float sr = length( sd );
      vec3 sc = mix( vec3( 1., .93, .8 ), vec3( 1., .62, .35 ), warm );
      col += sc * ( exp( -sr * 7. ) * .3 + exp( -sr * 25. ) * .42 ) * vis * sunI;
    }
    { float e = smoothstep( .38, .95, r * 1.3 ); col *= 1. - vig * e; float g = dot( col, vec3( .3, .59, .11 ) ); col = mix( col, vec3( g ) * vec3( .92, .9, 1. ), dread * smoothstep( .3, .95, r * 1.3 ) * .4 ) * ( 1. - dread * e * .34 ); }   // dread: the edges close in
    col = mix( col, vec3( dot( col, vec3( .3, .59, .11 ) ) ) * vec3( .9, .95, 1.05 ), wet * .18 );
    col += flash;
    col = mix( col, vec3( 1., .15, .2 ), hit * .35 * smoothstep( .2, .9, r * 1.4 ) );
    col += ( h( vUv * vec2( 1600., 900. ) + time ) - .5 ) * .012;
    gl_FragColor = vec4( col, 1. );
  }`);
  }
  setSize(w, h, pr) {
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr));
    this.sceneRT.setSize(W, H); this.bloom.setSize(W, H); this.U.uPix.value.set(1 / W, 1 / H);
    this.aoA.setSize(W >> 1, H >> 1); this.aoB.setSize(W >> 1, H >> 1); this.rayA.setSize(W >> 2, H >> 2); this.rayB.setSize(W >> 2, H >> 2);
    this.aoMat.uniforms.uPx.value.set(1 / W, 1 / H); this.aoMat.uniforms.uRes.value.set(W, H); this.aoBlur.uniforms.uPx.value.set(2 / W, 2 / H);
  }
  pass(m, target) { this.q.material = m; this.R.setRenderTarget(target); this.q.render(this.R); }
  // The verge's grass cards are the last of the solid world to be drawn (city.js gives them the last renderOrder): just before
  // the first of them, the depth drawn so far is set aside for the occlusion, which would take a bunch of cards for a wall and
  // shut the ground about it in black. A frame with no cards in it takes the depth whole at its end, as before
  holdDepth(R) {
    const S = this.sceneRT; if (!this.hold || R.getRenderTarget() !== S) return;
    this.hold = false;
    const p = R.properties.get(S), ms = p.__webglMultisampledFramebuffer; if (!ms) return;   // drawn straight into the texture: nothing to set aside
    const gl = R.getContext(), st = R.state;
    st.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.__webglFramebuffer);
    gl.blitFramebuffer(0, 0, S.width, S.height, 0, 0, S.width, S.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ms);   // as three.js leaves them after its own resolve
    S.resolveDepthBuffer = false;
  }
  render(scene, cam) {
    const R = this.R, U = this.U, S = this.sceneRT, ao = this.aoOn && !!S.depthTexture, rays = this.raysOn && U.raysCol.value.r + U.raysCol.value.g + U.raysCol.value.b > .002;
    S.resolveDepthBuffer = ao; this.hold = ao;
    R.setRenderTarget(S); R.render(scene, cam); this.hold = false;
    U.tScene.value = S.texture;
    if (ao) {
      const u = this.aoMat.uniforms, t = Math.tan(cam.fov * Math.PI / 360);
      u.tDepth.value = S.depthTexture; u.uProj.value.set(t * cam.aspect, t, cam.near, cam.far); u.uAsp.value = cam.aspect;
      this.pass(this.aoMat, this.aoA); this.aoBlur.uniforms.tIn.value = this.aoA.texture; this.pass(this.aoBlur, this.aoB);
      U.tAO.value = this.aoB.texture; U.aoK.value = 1;
    } else { U.tAO.value = this.white; U.aoK.value = 0; }
    if (rays) {
      const m = this.rayMask.uniforms, b = this.rayBlur.uniforms;
      m.tScene.value = S.texture; m.sunUV.value.copy(U.sunUV.value); m.aspect.value = cam.aspect; this.pass(this.rayMask, this.rayA);
      b.sunUV.value.copy(U.sunUV.value);
      b.tIn.value = this.rayA.texture; b.uStep.value = 1 / 6; this.pass(this.rayBlur, this.rayB);
      b.tIn.value = this.rayB.texture; b.uStep.value = 1 / 36; this.pass(this.rayBlur, this.rayA);
      b.tIn.value = this.rayA.texture; b.uStep.value = 1 / 216; this.pass(this.rayBlur, this.rayB);
      U.tRays.value = this.rayB.texture;
    } else U.tRays.value = this.black;
    if (this.bloomOn) { this.bloom.render(R, null, S); U.tBloom.value = this.bloom.texture; } else U.tBloom.value = this.black;
    U.expo.value = R.toneMappingExposure; U.aspect.value = cam.aspect;
    { const t = Math.tan(cam.fov * Math.PI / 360); U.uProj.value.set(t * cam.aspect, t, cam.near, cam.far); U.tDepth.value = S.depthTexture || null; U.depthK.value = ao ? 1 : 0; }
    this.pass(this.film, null);
  }
}
