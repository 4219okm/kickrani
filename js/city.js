// City dressing for 판교역로: towers with reflective curtain walls, trees, street lights,
// crossings with signals, bus stops, overpass, landmark buildings, distant skyline.
import * as THREE from 'three';
import { SCAN, scanBush, scanTree, leafMat, barkSheet, LAMPS_LIT, LAMP_ON } from './trees.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { thin } from './thin.js';
import * as TX from './tex.js';
import * as GFX from './gfx.js';
import { GLSL as BENDS, uniforms as bendUniforms } from './bend.js';

export const C = {}; // shared materials
export const night = { mats: [], glows: [], pools: [], signs: [], inner: [], cones: [], petals: [] };   // petals: [leaves in blossom, their colour by day, by night]
const geo = {};
const G = (k, f) => geo[k] || (geo[k] = f());
const MC = {}, MAT = (k, f) => MC[k] || (MC[k] = f());
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
export const FAC = [];

function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .7, metalness: 0, ...o }); }
export function mesh(g, m, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = recv; return o;
}
const LBL = {};
export function labelMesh(txt, w, h, bg, fg, sub, emissive = false, border) {
  const k = [txt, w, h, bg, fg, sub, emissive, border].join('|');
  if (!LBL[k]) {
    const t = TX.label(txt, Math.round(w * 110), Math.round(h * 110), bg, fg, sub, undefined, border);
    LBL[k] = emissive ? new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25, roughness: .4 })
      : new THREE.MeshStandardMaterial({ map: t, roughness: .45, metalness: .1 });
    if (emissive) night.signs.push(LBL[k]);
  }
  const pk = 'lbl' + w + 'x' + h, pg = geo[pk] || (geo[pk] = new THREE.PlaneGeometry(w, h), geo[pk].userData.shared = 1, geo[pk]);
  const m = new THREE.Mesh(pg, LBL[k]); return m;
}

export function initCity(aniso) {
  TX.setAniso(aniso);
  // facades
  const kinds = [['curtain', 11], ['band', 22], ['fins', 33], ['dark', 44], ['curtain', 55, '#4d6f86'], ['green', 66], ['punched', 77], ['band', 88]];
  for (const [k, s, tint] of kinds) {
    const t = TX.facade(k, s, tint);
    const glassy = k !== 'punched';
    const m = new THREE.MeshStandardMaterial({ ...t, color: 0xffffff, roughness: 1, metalness: 1, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: glassy ? 1.25 : .7 });
    GFX.grime(m, glassy ? .55 : 1);
    m.userData.kind = k; FAC.push(m); night.mats.push(m);
  }
  C.manhole = new THREE.MeshStandardMaterial({ map: TX.manhole(), transparent: true, roughness: .5, metalness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  C.patches = [1, 2, 3].map(sd => new THREE.MeshStandardMaterial({ map: TX.patch(sd * 13), transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  C.grate = std(0xffffff, { map: TX.grate(), roughness: .6, metalness: .5 });
  C.bin = std(0x5d6b73, { roughness: .45, metalness: .5 }); C.binTop = std(0x2b3136, { roughness: .4, metalness: .6 });
  C.wood = std(0x8a5a36, { roughness: .7 }); C.slat = std(0x9a6238, { roughness: .55, vertexColors: true }); C.hydrant = std(0xc8262a, { roughness: .35, metalness: .2 });
  C.signBlue = new THREE.MeshStandardMaterial({ map: TX.canvasTex(128, 128, (g, w) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#1d5fc0'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 22); g.lineTo(96, 66); g.lineTo(74, 66); g.lineTo(74, 104); g.lineTo(54, 104); g.lineTo(54, 66); g.lineTo(32, 66); g.closePath(); g.fill(); }), roughness: .4, transparent: true, alphaTest: .5 });
  C.signRed = new THREE.MeshStandardMaterial({ map: TX.canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#d02a2a'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.fillText('50', 64, 82); }), roughness: .4, transparent: true, alphaTest: .5 });
  C.planter = std(0x9a958c, { roughness: .85 }); C.soil = std(0x3b2c22, { roughness: 1 });
  C.bikeGreen = std(0x2fa84f, { roughness: .4, metalness: .3 });
  C.aviation = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
  C.roof = std(0x6f747a, { roughness: .9 });
  C.roofDark = std(0x3d4248, { roughness: .8 });
  C.metal = std(0xb9bec4, { roughness: .35, metalness: .85 });
  C.treeGrate = std(0x6b6862, { map: TX.grate(), roughness: .8, metalness: 0, envMapIntensity: .4 });
  C.darkMetal = std(0x30353c, { roughness: .4, metalness: .8 });
  C.pole = std(0x7c838c, { roughness: .35, metalness: .9 });
  C.concrete = std(0xbab6ad, { roughness: .9 });
  C.white = std(0xf1f1ee, { roughness: .45 });
  // lobby glass: emissive map = interior seen through mullions (ceiling light strip, warm floor glow, people/furniture silhouettes)
  const lobT = TX.canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3020'); gr.addColorStop(.12, '#fff1d0'); gr.addColorStop(.2, '#6a5638'); gr.addColorStop(.75, '#2a2218'); gr.addColorStop(1, '#4a3a24');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = h * (.45 + Math.random() * .2); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y, 4 + Math.random() * 10, h - y); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,236,200,.35)'; g.beginPath(); g.ellipse((i + .5) * w / 8, h * .14, 18, 5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#000'; for (let i = 0; i <= 16; i++) g.fillRect(i * w / 16 - 2, 0, 4, h); g.fillRect(0, 0, w, 6); g.fillRect(0, h * .6, w, 2);
  }, { repeat: 1 });
  lobT.repeat.set(2, 1);
  C.lobby = new THREE.MeshStandardMaterial({ color: 0x1b2530, roughness: .05, metalness: .9, emissive: 0xffe2b0, emissiveMap: lobT, emissiveIntensity: 0, envMapIntensity: 1.3 });
  night.mats.push(C.lobby); C.lobby.userData.lobby = 1;
  C.glass = new THREE.MeshPhysicalMaterial({ color: 0xbfd9e6, roughness: .04, metalness: 0, transmission: 0, transparent: true, opacity: .32, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
  C.redSign = std(0xc8103f, { roughness: .4 });
  C.bark = new THREE.MeshStandardMaterial({ map: TX.bark(), roughness: .95 });
  C.wind = { value: 0 }; C.way = { value: 0 }; C.wind.way = C.way;   // the wind's clock; how far along the way the picture's zero is: what stands along it sways each in its own time
  // tree crowns: [seed, hue, lightness, saturation] - two zelkova greens, a yellower ginkgo, a deeper green
  C.leaves = [[11, 100, 0, 0], [23, 108, -2, -4], [37, 84, 2, 0], [51, 93, 1, -2]].map(([sd, h, l, sa]) => leafy(TX.foliage(sd, h, l, sa), true));
  C.hedge = leafy(TX.foliage(99, 106, -2, 0));
  // verge plants: lit like the ground they stand on (their cards point every way, their normals all point up); they bend
  // in the wind from the root and grow in from nothing at the far end of their range, so none pops up
  C.tuft = new THREE.MeshStandardMaterial({ map: TX.tufts(), alphaTest: .4, side: THREE.DoubleSide, roughness: .95, metalness: 0, vertexColors: true });
  C.tuft.alphaToCoverage = true;
  C.tuftSize = { value: new THREE.Vector2(512, 256) };   // the sheet's size in texels (setTufts brings a finer one)
  C.tuft.onBeforeCompile = sh => {
    sh.uniforms.uWind = C.wind; sh.uniforms.uTS = C.tuftSize;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float top = step( .5, fract( uv.y * 2. ) ) * .5, ph = position.x * 1.3 + position.z * .9;
        transformed.x += sin( uWind * 2.1 + ph ) * top * .07; transformed.z += cos( uWind * 1.7 + ph * 1.4 ) * top * .05;
        transformed.y -= 2. * smoothstep( 125., 160., length( ( modelViewMatrix * vec4( position, 1. ) ).xyz ) ); }   // (from the root of each: on a high bank the whole card swung, by the water it rose out of it)`);
    // a card is seen from either side: its normal stays up on both (the stock shader turns it over on the back, which
    // would light half the plants from below), and thin blades keep their cover as they shrink with distance
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uTS;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\tnormal = nonPerturbedNormal = normalize( vNormal );')
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 tq = vMapUv * uTS, qx = dFdx( tq ), qy = dFdy( tq );
        diffuseColor.a *= 1. + clamp( .5 * log2( max( dot( qx, qx ), dot( qy, qy ) ) ), 0., 5. ) * .22;
        // a tuft is dark at its root, where its own blades shade it, and light at the tips: without it a card reads as a paper cut-out. The two flowers of the sheet (lower left) keep their petals
        float ty = fract( vMapUv.y * 2. ), petal = step( vMapUv.y, .5 ) * step( vMapUv.x, .5 );
        diffuseColor.rgb *= mix( .34, 1., smoothstep( .02, .62, ty ) ) * mix( .78, 1., petal ); }`);
  };
  C.tuft.customProgramCacheKey = () => 'tuft';
  C.litter = new THREE.MeshStandardMaterial({ map: TX.litter(), transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  C.lampHead = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, emissive: 0xfff0d0, emissiveIntensity: 0, roughness: .3, metalness: .5 });
  night.mats.push(C.lampHead); C.lampHead.userData.lamp = 1;
  C.glowTex = TX.flare();
  C.poolTex = TX.glow('255,208,146', 256, 2.4);
  C.glowMat = new THREE.SpriteMaterial({ map: C.glowTex, color: 0xffe2b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  C.poolMat = new THREE.MeshBasicMaterial({ map: C.poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 });
  night.glows.push(C.glowMat); night.pools.push(C.poolMat);
  // the lamp's light in the air: a cone that is brightest at the lamp and seen through its middle, so it reads as a soft
  // volume instead of a shell; `k` is its strength (0 by day, more in rain when the air is full of drops)
  C.coneMat = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, col: { value: new THREE.Color(1, .8, .52) }, ...bendUniforms() }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, visible: false,
    vertexShader: BENDS + `varying float vH; varying vec3 vN, vV;
      void main(){ vH = uv.y; vec4 p = vec4( position, 1. );
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;   // a batch of cones (they are only moved, never turned)
      #endif
        vec4 mv = modelMatrix * p; mv.xyz = bendWay( mv.xyz ); mv = viewMatrix * mv; vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float k; uniform vec3 col; varying float vH; varying vec3 vN, vV;
      void main(){ float d = length( vV ), f = abs( dot( normalize( vN ), vV / d ) ); f *= f;
        gl_FragColor = vec4( col * ( vH * vH * ( .35 + .65 * vH ) * f * k * ( 1. - smoothstep( 90., 260., d ) ) ), 1. ); }` });
  night.cones.push(C.coneMat);
  C.zebra = new THREE.MeshStandardMaterial({ map: TX.zebra(), transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  C.diamond = new THREE.MeshStandardMaterial({ map: TX.diamond(), transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  C.arrow = new THREE.MeshStandardMaterial({ map: TX.arrow(), transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  C.louver = new THREE.MeshStandardMaterial({ map: TX.louver(), roughness: .4, metalness: .2, envMapIntensity: .8 });
  C.sigG = new THREE.MeshBasicMaterial({ color: 0x24ff9a, toneMapped: false });
  C.sigR = new THREE.MeshBasicMaterial({ color: 0xff2a3a, toneMapped: false });
  C.sigOff = std(0x15171a, { roughness: .3 });
  // street posters and the big screen ad, drawn in code
  const lit = (t, e) => { const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: e, roughness: .35 }); night.signs.push(m); return m; };
  C.posters = Array.from({ length: TX.POSTER_N }, (_, i) => lit(TX.poster(i), .35));
  C.bigAd = lit(TX.billboard(), .45);
  C.ads = C.posters;
  C.water = new THREE.MeshStandardMaterial({ color: 0x34586a, roughness: .05, metalness: .2, envMapIntensity: 1.2 });
  C.reed = std(0x8b9558, { roughness: .9 });
  C.grassTuft = leafy(TX.foliage(321, 84, 5, -6));
}

/* ---------- foliage material ---------- */
// Leaf cards carry rounded "volume" normals, so the usual back-face normal flip is removed (it would light half of
// them inside out). Edges are smoothed with alpha-to-coverage, the crown sways a little, and leaves glow when the
// sun is behind them. Vertex colours darken the inside and underside of a crown.
function leafy(tex, sway) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, roughness: .82, metalness: 0, envMapIntensity: .35, vertexColors: !!sway });
  m.alphaToCoverage = true;
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = C.wind; sh.uniforms.uWay = C.way;
    if (sway) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind, uWay;').replace('#include <begin_vertex>', `#include <begin_vertex>
      {
      #ifdef USE_INSTANCING
        vec2 wx = ( modelMatrix * vec4( instanceMatrix[3].xyz, 1. ) ).xz;   // a tree drawn in a batch: where this one stands
      #else
        vec2 wx = modelMatrix[3].xz;
      #endif
        wx.y = uWay - wx.y;   // metres along the way: a row of trees sways each in its own time, and the gusts run along it
        float ph = wx.x * 1.7 + wx.y * .83 + position.y * .45 + position.x * .3 + position.z * .3, k = smoothstep(4., 9., position.y) * .09 * ( .62 + .38 * sin( uWind * .43 + wx.y * .031 + 1.7 * sin( uWind * .17 + wx.y * .013 ) ) );
        transformed.x += sin(uWind * 1.6 + ph) * k; transformed.z += cos(uWind * 1.25 + ph * 1.3) * k; transformed.y += sin(uWind * 2.1 + ph * .7) * k * .4; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float back = pow(max(dot(normalize(vViewPosition), -directionalLights[0].direction), 0.), 4.);
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * back * .3; }
      #endif`);
  };
  m.customProgramCacheKey = () => 'leafy' + (sway ? 1 : 0);
  return m;
}
/* ---------- hedge / bush crown: alpha cards with spherical normals ---------- */
function crownGeo(seed, size) {
  const r = TX.rng(seed), parts = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const p = new THREE.PlaneGeometry(size, size);
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), rad = 1.4 * Math.cbrt(r());
    const c = new THREE.Vector3(Math.sin(ph) * Math.cos(th) * rad * 1.2, Math.cos(ph) * rad * .85, Math.sin(ph) * Math.sin(th) * rad * 1.2);
    p.rotateX(r() * Math.PI); p.rotateY(r() * Math.PI); p.rotateZ(r() * Math.PI);
    p.translate(c.x, c.y, c.z);
    const pos = p.attributes.position, nor = p.attributes.normal, v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k).multiply(new THREE.Vector3(1, 1.3, 1)).normalize(); nor.setXYZ(k, v.x, v.y, v.z); }
    parts.push(p);
  }
  return mergeGeometries(parts);
}
const crowns = [];
export function crown(i) { return crowns[i] || (crowns[i] = SCAN.data ? scanBush(1000 + i * 77, 2.3) : crownGeo(1000 + i * 77, 2.3)); }

/* ---------- street and park trees ---------- */
// Built once as a few templates (bark mesh + one leaf mesh: a dark leafy core wrapped in leaf cards) and instanced.
// The bare trunk reaches above the chase camera's eye height, so foliage can never cover the road or path ahead;
// only the trunk can stand in the way, as on a real pavement. A zelkova spreads like a vase, a ginkgo stands narrow.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function limb(out, a, b, r0, r1, seg) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true); g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  const uv = g.attributes.uv, tu = Math.max(1, Math.round(r0 * 7));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tu, uv.getY(i) * len / 2.2);
  out.push(g);
}
function buildTree(kind, seed, far, bg) {
  const r = TX.rng(seed), bark = [], leaf = [], zel = kind === 'zelkova';
  // leaves start at `clear`: above the camera for trees along the way, lower (a natural shape) for background trees
  const clear = bg ? (zel ? 2.7 : 2.3) : (zel ? 5.4 : 5.3);
  const R = zel ? (bg ? V3(3.7, 3.1, 3.7) : V3(3.4, 2.55, 3.4)) : (bg ? V3(2.2, 4.3, 2.2) : V3(2.1, 3.7, 2.1));
  const cc = V3((r() - .5) * .7, clear + R.y * .96, (r() - .5) * .7);
  const fork = V3(cc.x * .75, clear - (zel ? (bg ? .6 : 1.6) : .2), cc.z * .75), bow = V3((r() - .5) * .34, 0, (r() - .5) * .34);
  const m1 = V3(fork.x * .25 + bow.x, fork.y * .36, fork.z * .25 + bow.z), m2 = V3(fork.x * .7 + bow.x * .6, fork.y * .72, fork.z * .7 + bow.z * .6);
  // cluster centres (same for the near and the far model, so the outline does not change with distance)
  const cl = [], a0 = r() * 6.28, at = (a, rr, hy) => V3(cc.x + Math.cos(a) * R.x * rr, cc.y + R.y * hy, cc.z + Math.sin(a) * R.z * rr);
  if (zel) {
    for (let i = 0; i < 6; i++) cl.push({ c: at(a0 + i * 1.047 + (r() - .5) * .5, .6 + r() * .14, -.3 + (r() - .5) * .16), low: 1 });
    for (let i = 0; i < 4; i++) cl.push({ c: at(a0 + .6 + i * 1.571 + (r() - .5) * .6, .32 + r() * .12, .26 + (r() - .5) * .14) });
    cl.push({ c: at(0, 0, .56) });
    for (let i = 0; i < 2; i++) cl.push({ c: at(r() * 6.28, .86, -.12 + r() * .3), out: 1 });
  } else {
    [[-.64, .6], [-.28, .7], [.1, .58], [.46, .38]].forEach(([hy, rr], j) => { for (let i = 0; i < 3; i++) cl.push({ c: at(a0 + j * 1.05 + i * 2.094 + (r() - .5) * .5, rr, hy + (r() - .5) * .1), low: j === 0 }); });
    cl.push({ c: at(0, 0, .8) });
  }
  // wood
  const rs = far ? 5 : 9, th = bg ? .85 : 1;
  limb(bark, V3(0, -.1, 0), V3(bow.x * .2, .5, bow.z * .2), .46 * th, .31 * th, rs); limb(bark, V3(bow.x * .2, .45, bow.z * .2), m1, .31 * th, .26 * th, rs);
  limb(bark, m1, m2, .26 * th, .22 * th, rs); limb(bark, m2, fork, .22 * th, .19 * th, rs);
  if (zel) {
    limb(bark, fork, V3(cc.x, cc.y + R.y * .2, cc.z), .15, .05, far ? 4 : 6);
    for (const k of cl) if (k.low && (!far || r() < .5)) { const e = k.c.clone().lerp(fork, .1), h = fork.clone().lerp(e, .45).add(V3(0, .5, 0)); limb(bark, fork, h, .14 * th, .09, far ? 4 : 6); limb(bark, h, e, .09, .035, far ? 4 : 5); }
  } else {
    limb(bark, fork, V3(cc.x, cc.y + R.y * .72, cc.z), .18 * th, .04, far ? 4 : 7);
    if (!far) for (const k of cl) if (k.low) limb(bark, V3(cc.x, k.c.y - .8, cc.z), k.c, .07, .03, 5);
  }
  // leaves
  const yMin = clear - .1, v = new THREE.Vector3(), nA = new THREE.Vector3(), nB = new THREE.Vector3();
  const shade = p => { const t = Math.min(1, Math.hypot((p.x - cc.x) / R.x, (p.y - cc.y) / R.y, (p.z - cc.z) / R.z)), hy = THREE.MathUtils.clamp((p.y - (cc.y - R.y)) / (2 * R.y), 0, 1); return .38 + .62 * Math.min(1, t * .5 + hy * .64); };
  const card = (c, size, spread) => {
    const s = size * (.8 + r() * .4), p = new THREE.PlaneGeometry(s, s);
    p.rotateX(r() * Math.PI); p.rotateY(r() * Math.PI); p.rotateZ(r() * Math.PI);
    const t = r() * 6.283, ph = Math.acos(2 * r() - 1), rad = spread * Math.cbrt(r());
    p.translate(c.x + Math.sin(ph) * Math.cos(t) * rad, c.y + Math.cos(ph) * rad * .8, c.z + Math.sin(ph) * Math.sin(t) * rad);
    const pos = p.attributes.position, nor = p.attributes.normal, col = new Float32Array(pos.count * 3), tint = .88 + r() * .24;
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k); if (v.y < yMin) { v.y = yMin + (v.y - yMin) * .12; pos.setY(k, v.y); }
      nA.copy(v).sub(c).normalize(); nB.copy(v).sub(cc); nB.y *= 1.2; nB.normalize(); nA.multiplyScalar(.55).addScaledVector(nB, .45).normalize(); nor.setXYZ(k, nA.x, nA.y, nA.z);
      col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = shade(v) * tint;
    }
    p.setAttribute('color', new THREE.BufferAttribute(col, 3)); leaf.push(p);
  };
  { // core: a solid leafy mass that keeps the sky from showing through
    const k = far ? .74 : .6, g = new THREE.SphereGeometry(1, far ? 8 : 10, far ? 5 : 7), pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); nA.set(v.x / R.x, v.y / R.y, v.z / R.z).normalize(); nor.setXYZ(i, nA.x, nA.y, nA.z);
      v.set(cc.x + v.x * R.x * k, Math.max(yMin + .15, cc.y + R.y * .06 + v.y * R.y * k), cc.z + v.z * R.z * k); pos.setXYZ(i, v.x, v.y, v.z);
      uv.setXY(i, .5 + ((uv.getX(i) * 5 % 1) - .5) * .3, .5 + ((uv.getY(i) * 3 % 1) - .5) * .3);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = far ? shade(v) * .78 : .3 + .22 * shade(v);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); leaf.push(g);
  }
  const big = zel ? 2.45 : 2.0;
  if (far) for (const k of cl) { card(k.c, big * 1.35, .3); card(k.c, big * 1.2, .8); }
  else for (const k of cl) for (let i = 0; i < (k.out ? 6 : zel ? 10 : 9); i++) card(k.c, big * (k.out ? .85 : 1), k.out ? .7 : zel ? 1.15 : .9);
  const out = { bark: mergeGeometries(bark), leaf: mergeGeometries(leaf) };
  out.bark.userData.shared = out.leaf.userData.shared = 1; return out;
}
// kinds of tree: [species, seed, leaf materials]; each is built for the wayside (high crown) and the background (low crown)
const TREE_KINDS = [['zelkova', 11, [0, 1, 3]], ['zelkova', 23, [0, 1, 3]], ['zelkova', 37, [0, 1]], ['ginkgo', 51, [2, 3]], ['ginkgo', 67, [2]]], TREES = {};
// a kind of tree, near and far, with the sphere that holds both (centre on the trunk's axis, for any turn) and the distance
// from which it is drawn far
function treeKind(kind, seed, bg) {
  const make = SCAN.data ? far => scanTree(scanShape(kind, seed, bg), far) : far => buildTree(kind, seed, far, bg);
  const near = make(false), far = make(true), box = new THREE.Box3(), b = new THREE.Box3();
  for (const g of [near.bark, near.leaf, far.bark, far.leaf]) { g.computeBoundingBox(); box.union(b.copy(g.boundingBox)); }
  const c = box.getCenter(new THREE.Vector3()), h = box.getSize(new THREE.Vector3()).multiplyScalar(.5);
  // the scanned stem is 4 000 triangles near by and 1 100 far off, whatever its size on the screen: on a phone both are drawn lighter
  const m = PROPS.mob; near.bark = thin(near.bark, m ? .4 : 1, .006); far.bark = thin(far.bark, m ? (bg ? .1 : .22) : .45, m ? (bg ? .035 : .02) : .01);
  return { near, far, cy: c.y, r: h.length() + Math.hypot(c.x, c.z), d: (bg ? 45 : 65) * (m ? .75 : 1) };
}
// the scanned tree as each kind wears it (js/trees.js): a zelkova spreads, a ginkgo stands narrow and tall
function scanShape(kind, seed, bg) {
  const r = TX.rng(seed), zel = kind === 'zelkova';
  return { s: (zel ? 1.95 : 1.9) * (.95 + r() * .1), fat: zel ? .98 + r() * .16 : .66 + r() * .1, tall: zel ? 1 : 1.18, stem: bg ? 1 + r() * .15 : 1.42 + r() * .1, turn: 1.7 + r() * 2.6 };
}
// the baked tree and its pictures (AS.trees); without them the trees stay as drawn in code
export function setTrees(data, leaf, alpha, nor, bark, twig) {
  for (const t of [alpha, nor]) t.colorSpace = THREE.NoColorSpace; leaf.colorSpace = THREE.SRGBColorSpace;
  SCAN.data = data; for (const t of [leaf, alpha, nor]) t.anisotropy = 4;
  C.bark = new THREE.MeshStandardMaterial({ map: barkSheet(bark.image, twig.image), roughness: .95 }); bark.dispose(); twig.dispose();
  // two greens of a zelkova, a yellower ginkgo, a deeper green
  C.leaves = [0xffffff, 0xdfeccb, 0xeff2bc, 0xc9dcc0].map(c => leafMat(leaf, alpha, nor, new THREE.Color(c).multiplyScalar(1.06), C.wind));
  C.hedge = leafMat(leaf, alpha, nor, new THREE.Color(0xc4dcb4).multiplyScalar(1.15), C.wind); crowns.length = 0;
}
// bg: a background tree, away from where anyone rides or walks. What it returns is only a marker: where the tree stands, its
// size and its turn (drawBatched draws it)
export function tree(x, s = 1, type, bg, grate = !bg) {   // grate: the iron grating of a tree set in pavement
  const i = type != null ? type % TREE_KINDS.length : Math.floor(Math.random() * TREE_KINDS.length), key = i + (bg ? 'b' : 'w'), [kind, seed, mats] = TREE_KINDS[i];
  if (!TREES[key]) TREES[key] = treeKind(kind, seed, bg);
  // no two alike: a quarter taller or shorter than its kind, half of that in the width, and leaning a little
  const lm = pick(mats), hi = rnd(.76, 1.25), sc = THREE.MathUtils.clamp(s, .95, 1.3) * rnd(.97, 1.05) * (.55 + .45 * hi), sy = THREE.MathUtils.clamp(s, .95, 1.3) * hi, ry = Math.random() * 6.28, lean = Math.random() * Math.random() * .1;
  const o = new THREE.Object3D(); o.position.x = x; o.userData.tree = { key, lm, sc, sy, ry, lean, grate }; return o;
}
/* ---------- trees and street lights, drawn in batches ----------
   A tree or a street light placed in the street is only a marker. Every frame the markers that stand in the camera's view or
   in the sun's shadow box go into one instanced mesh for each part that looks alike: a kind of tree near or far, and its leaf
   colour; the iron gratings; the light poles (one for each side they reach out to), their lenses, their glows, the pools and
   cones of light at night, and each banner design. A park or a road full of them costs a few dozen draws, where each tree
   used to cost two or three and two more for its shadow, and each light three to six */
export const batchLayer = new THREE.Group();   // goes into the street scene
const TB = {}, _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _ts = new THREE.Vector3(), _tc = new THREE.Vector3(), _ty = new THREE.Vector3(0, 1, 0);
const _tsp = new THREE.Sphere(), _vf = new THREE.Frustum(), _sf = Object.assign(new THREE.Frustum(), { straight: 1 }), _pm = new THREE.Matrix4(), _tp = new THREE.Vector3(), _te = new THREE.Euler();
// o: cast, recv (shadows), depth (the shadow's own material), order (renderOrder)
function batch(k, geo, mat, o = {}) {
  let b = TB[k];
  if (!b) { b = TB[k] = { k, geo, mat, o, m: null, n: 0, s: 0 }; grow(b, 32); }
  return b;
}
// the phone's light shadows: a tree near by throws the shadow of its plainer far shape (the same tree with fewer, larger cards), and
// only what reaches into the shadows' field is drawn there (those stand first in each batch: add)
export function plainShadows(on) { for (const k in TB) { const b = TB[k]; if (!b.m) continue; if (b.o.low) b.m.geometry = on ? b.o.low : b.geo; b.m.count = on ? b.s : b.n; b.m.visible = b.m.count > 0; } }
function grow(b, cap) {   // a bigger batch: a new mesh with room for twice as many, the old one handed back to the GPU
  const m = new THREE.InstancedMesh(b.geo, b.mat, cap), o = b.o; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = b.k;
  m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; if (o.depth) m.customDepthMaterial = o.depth; if (o.order) m.renderOrder = o.order;
  if (b.m) { m.instanceMatrix.array.set(b.m.instanceMatrix.array); batchLayer.remove(b.m); b.m.dispose(); }
  b.m = m; batchLayer.add(m);
}
let _sun = false;   // whether what is being added stands in the shadows' field
function add(b, mx) {
  if (b.n === b.m.instanceMatrix.count) grow(b, b.n * 2); const a = b.m.instanceMatrix.array;
  if (_sun && b.s < b.n) { a.copyWithin(b.n * 16, b.s * 16, b.s * 16 + 16); mx.toArray(a, b.s * 16); } else mx.toArray(a, b.n * 16);
  b.n++; if (_sun) b.s++;
}
const at = (mx, p, x, y, z) => mx.makeTranslation(p.x + x, p.y + y, p.z + z);
// list: what stands in the street; sun: the light whose shadow map is drawn this frame, or nothing when shadows are off
export function drawBatched(list, cam, sun) {
  for (const k in TB) TB[k].n = TB[k].s = 0;
  cam.updateMatrixWorld(); _vf.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _tc.setFromMatrixPosition(cam.matrixWorld);
  if (sun) {   // the shadow camera as the shadow pass will place it (the sun and its target stand in the scene's root)
    const sc = sun.shadow.camera; sc.position.copy(sun.position); sc.lookAt(sun.target.position); sc.updateMatrixWorld();
    _sf.setFromProjectionMatrix(_pm.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse));
  }
  const seen = () => (_sun = !!sun && _sf.intersectsSphere(_tsp)) || _vf.intersectsSphere(_tsp);
  const grate = G('treeGrate', () => { const q = new THREE.BoxGeometry(1.4, .02, 1.4); q.userData.shared = 1; return q; });
  const lit = C.poolMat.visible;   // after dark: the lights' glows, pools and cones
  {   // and the crowns by them
    LAMP_ON.value = lit ? 3.4 * C.poolMat.opacity / .2 : 0;
    if (lit) {
      const near = []; for (const o of list) { const l = o.userData.lamp; if (l && o.position.z < 14 && o.position.z > -110) near.push(o); }
      near.sort((a, b) => Math.abs(a.position.z + 8) - Math.abs(b.position.z + 8));
      LAMPS_LIT.value.forEach((v, i) => { const o = near[i]; if (!o) return v.set(0, 0, 0, 0); const d = o.userData.lamp.dir, K = LAMPS[d] || (LAMPS[d] = lampKind(d)); v.set(o.position.x + d * K.lx, o.position.y + K.ly, o.position.z, 1); });
    }
  }
  for (const o of list) {
    const u = o.userData, p = o.position; if (u.folded) continue;   // hidden by js/main.js unfold
    if (u.tree) {
      const t = u.tree, K = TREES[t.key];
      _tsp.center.set(p.x, p.y + K.cy * t.sy, p.z); _tsp.radius = K.r * Math.max(t.sc, t.sy) * 1.06;
      if (!seen()) continue;
      const lv = p.distanceTo(_tc) < K.d ? 'n' : 'f', L = lv === 'n' ? K.near : K.far, lm = C.leaves[t.lm];
      _tm.compose(p, _tq.setFromEuler(_te.set(t.lean, t.ry, 0, 'YXZ')), _ts.set(t.sc, t.sy, t.sz ?? t.sc));   // sz: along the way, for one that stands outside a sharp bend (js/rooms/world.js)
      add(batch(t.key + lv, L.bark, C.bark, { cast: 1, recv: 1, low: lv === 'n' && K.far.bark }), _tm);
      add(batch(t.key + lv + t.lm, L.leaf, lm, { cast: 1, recv: SCAN.data, depth: lm.userData.depth, low: lv === 'n' && K.far.leaf }), _tm);
      if (t.grate) add(batch('grate', grate, C.treeGrate, { recv: 1 }), at(_tm, p, 0, .17, 0));
    } else if (u.lamp) {
      const l = u.lamp, d = l.dir, K = LAMPS[d] || (LAMPS[d] = lampKind(d));
      _tsp.center.set(p.x + K.c.x, p.y + K.c.y, p.z + K.c.z); _tsp.radius = K.r;
      if (!seen()) continue;
      const lf = p.distanceTo(_tc) > (PROPS.mob ? 34 : 80);
      add(batch('lamp' + d + K.key + (lf ? 'f' : ''), lf ? K.far : K.body, K.mat, { cast: 1, recv: 1 }), at(_tm, p, 0, 0, 0));
      add(batch('lens' + K.key, K.lens, C.lampHead, { recv: 1 }), at(_tm, p, d * K.lx, K.ly, 0));
      if (lit) {
        add(batch('glow', K.glow, lampGlow()), at(_tm, p, d * K.lx, K.ly - .2, 0).scale(_ts.set(5, 5, 1)));
        add(batch('pool', K.pool, C.poolMat, { order: 2 }), at(_tm, p, d * K.lx, .05, 0));
        add(batch('cone', K.cone, C.coneMat, { order: 3 }), at(_tm, p, d * K.lx, 0, 0));
      }
      if (l.ban) for (const m of K.ban) { _tm.copy(m); _tm.elements[12] += p.x; _tm.elements[13] += p.y; _tm.elements[14] += p.z; add(batch('ban' + l.ban.uuid, K.banGeo, l.ban), _tm); }
    } else if (u.prop) {   // modelled street furniture (see setProps): each item one instance of its model
      const q = u.prop, M = PROPS[q.k]; if (!M) continue;
      _tsp.center.set(p.x + q.c[0], p.y + q.c[1], p.z + q.c[2]); _tsp.radius = q.r;
      if (_tsp.center.distanceTo(_tc) > q.far || !seen()) continue;
      const pf = _tsp.center.distanceTo(_tc) - q.r > (PROPS.mob ? 14 : 38), b = batch('prop' + q.k + (pf ? 'f' : ''), pf ? M.far || (M.far = farOf(M.geo)) : M.geo, M.mat, { cast: M.cast, recv: 1 });
      // an item's fifth number leans it over to its left about its own length (a scooter on its stand)
      for (const [x, y, z, ry, lean] of q.items) add(b, _tm.compose(_tp.set(p.x + x, p.y + y, p.z + z), lean ? _tq.setFromEuler(_te.set(0, ry, lean, 'YXZ')) : _tq.setFromAxisAngle(_ty, ry), _ts.set(1, 1, 1)));
    }
  }
  for (const k in TB) {
    const b = TB[k], a = b.m.instanceMatrix; b.m.count = b.n; b.m.visible = b.n > 0;
    if (b.n) { a.clearUpdateRanges(); a.addUpdateRange(0, b.n * 16); a.needsUpdate = true; }
  }
}
/* ---------- photoscanned props (Poly Haven, CC0), prepared for realtime: see README ---------- */
export const MODELS = {};
export function setModels(src) {
  for (const k in src) {
    const parts = []; src[k].scene.updateMatrixWorld(true);
    src[k].scene.traverse(o => {
      if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.userData.shared = 1;
      const m = o.material; m.envMapIntensity = .7;
      if (m.alphaTest > 0 || m.transparent) { m.transparent = false; m.alphaTest = .4; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; }
      parts.push({ geo, mat: m, leaf: m.alphaTest > 0 });
    });
    MODELS[k] = parts;
  }
}
export function scanned(k, cast = true) {
  const g = new THREE.Group(); g.userData.baked = 1;
  for (const p of MODELS[k]) { const m = new THREE.Mesh(PROPS.mob && !p.leaf ? thin(p.geo, .3, .012) : p.geo, p.mat); m.castShadow = cast; m.receiveShadow = !p.leaf; g.add(m); }   // (a timber box is 2 600 triangles, a dozen of them in a row)
  return g;
}
/* ---------- street props from the 3D generator (signal mast, street light, bus shelter, shared bikes, bins, hydrant) ---------- */
// made in tools/props (see its README). Each is one geometry and one material: drawn many at once (the lights and the small
// furniture, in drawBatched) or as one mesh a crossing or a shelter keeps out of bake (userData.keep)
export const PROPS = {};
// the file's geometry is packed small (integers and a matrix on its node): here plain floats with the matrix applied
function flat(o) {
  const s = o.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), sn = s.attributes.normal, su = s.attributes.uv;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3);
    if (sn) v.fromBufferAttribute(sn, i).applyMatrix3(nm).normalize().toArray(N, i * 3);
    if (su) { U[i * 2] = su.getX(i); U[i * 2 + 1] = su.getY(i); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  const ix = s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i);
  if (o.matrixWorld.determinant() < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.setIndex(ix); if (!sn) g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.shared = 1; return g;
}
// its mirror image across x = 0, its faces turned back to face out
function mirrorX(src) {
  const g = src.clone(); g.userData = { shared: 1 }; g.scale(-1, 1, 1);
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.computeBoundingSphere(); return g;
}
// one model ({ scene, tex: { map, normalMap, roughnessMap } or { map, normalMap, ormMap } (roughness green, metal blue) }) as one
// geometry (shared: a room taken down keeps it) and one material
export function propOf(s) {
  let geo = null; s.scene.updateMatrixWorld(true);
  s.scene.traverse(o => { if (o.isMesh && !geo) geo = flat(o); });
  if (!geo) return null;
  const t = s.tex || {}, orm = t.ormMap || null;
  return { geo, mat: new THREE.MeshStandardMaterial({ map: t.map || null, normalMap: t.normalMap || null, roughnessMap: orm || t.roughnessMap || null, metalnessMap: orm, roughness: 1, metalness: orm ? 1 : 0 }) };
}
// how a model is drawn in the distance (js/thin.js)
const farOf = geo => geo.index && geo.index.count > 1500 ? thin(geo, .25, .02) : geo;
// src: name -> such a model;
// mob: on a phone the bikes and the parked scooters cast no shadow (they are the most triangles of anything on the pavement)
export function setProps(src, mob) {
  PROPS.mob = !!mob;
  for (const k in src) {
    const p = propOf(src[k]); if (!p) continue;
    let { geo, mat } = p; const bike = mob && k === 'pubbike'; if (bike) geo = farOf(geo);   // 13 000 triangles, all of them tubes and spokes: a phone draws the lighter copy near by too
    if (k === 'bins') { mat.side = THREE.DoubleSide; mat.shadowSide = THREE.DoubleSide; }   // the slots open onto an inside the model left out
    if (k === 'hydrant') { mat.roughnessMap = null; mat.roughness = .42; }   // its paint came out as a mirror
    PROPS[k] = { geo, far: bike ? thin(p.geo, .1, .035) : farOf(geo), mat, cast: !(mob && (k === 'pubbike' || k === 'kick')) };
  }
  for (const d in LAMPS) delete LAMPS[d];   // the lights take the model from now on
}
/* The grass cards' sheet drawn from real grass (tools/props/grasscards.mjs: Poly Haven's grass_medium_02, CC0): the colour and,
   apart, the shape of the leaves. Until it is here (or if it cannot be had) the cards wear the sheet drawn in code */
// the delivery robot (street/robot.env) that rolls along the walk: one mesh of its model, its front (sensor band, lamps) to +z
export function robot() {
  const M = PROPS.robot; if (!M) return null;
  const g = new THREE.Group(), m = new THREE.Mesh(M.geo, M.mat); m.castShadow = !PROPS.mob; m.receiveShadow = true; g.add(m); g.userData.h = .9;
  return g;
}
export function setTufts(map, alpha) {
  const old = C.tuft.map; map.colorSpace = THREE.SRGBColorSpace;
  C.tuft.map = map; C.tuft.alphaMap = alpha; C.tuft.needsUpdate = true; C.tuftSize.value.set(map.image.width, map.image.height); old.dispose();
}
export function hedge(x, len) {
  const g = new THREE.Group();
  if (MODELS.planterBox) { // scanned timber planter boxes in a row under the hedge
    const n = Math.max(1, Math.round(len / 2.4)), l = len / n;
    for (let i = 0; i < n; i++) { const b = scanned('planterBox'); b.rotation.y = Math.PI / 2; b.scale.set(l / .92, .52 / .42, 1.3 / .42); b.position.set(0, .15, -len / 2 + l * (i + .5)); g.add(b); }
    g.userData.baked = 0;
  } else g.add(mesh(G('planter' + len, () => new THREE.BoxGeometry(1.3, .5, len)), C.concrete, 0, .4, 0));
  for (let z = -len / 2 + .6; z < len / 2; z += 1.1) {
    const c = new THREE.Mesh(crown(7), C.hedge); c.scale.set(.42, .32, .42); c.position.set(rnd(-.1, .1), 1.05, z); c.castShadow = true; g.add(c);
  }
  g.position.x = x; return g;
}

/* ---------- street light (Korean LED road light) ---------- */
// dir: the side its arm reaches out to along x. What it returns is only a marker (drawBatched draws it): where the light
// stands, its side, and the banner on its pole if it has one (the same draws of chance as when it was built here, so a seed
// still makes the same street)
export function streetLight(x, dir) {
  let ban = null;
  if (Math.random() < .5) ban = labelMesh(pick(['판교', 'PANGYO', '테크노밸리', '스마트시티']), .6, 1.6, pick(['#1b5fae', '#d31145', '#0f8a6a']), '#fff').material;
  const o = new THREE.Object3D(); o.position.x = x; o.userData.lamp = { dir, ban }; return o;
}
const LAMPS = {};
// the light's parts, for one side: the pole with its base, arm and head in one geometry, the lens, the glow (a quad the
// shader turns to the camera), the pool of light on the ground, the cone of light in the air, the banners' places; and the
// sphere that holds it all
function lampKind(dir) {
  const M = PROPS.streetlight;
  if (M) {   // the modelled light: its arm reaches out to +x (the other side's is its mirror image), its head's underside at 9.31 m
    const body = dir > 0 ? M.geo : M.mirror || (M.mirror = mirrorX(M.geo));
    return lampParts(dir, { key: 'm', body, mat: M.mat, lx: 3.03, ly: 9.3, lens: G('llens2', () => new THREE.PlaneGeometry(1, .4).rotateX(Math.PI / 2)) });
  }
  const arm = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(0, 8.6, 0), V3(0, 9.6, 0), V3(2.6, 9.45, 0)), 16, .065, 8).scale(dir, 1, 1);
  if (dir < 0) { const ix = arm.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }   // mirrored: its faces turned back to face out
  const parts = [new THREE.CylinderGeometry(.09, .15, 9, 12).translate(0, 4.5, 0), new THREE.CylinderGeometry(.22, .26, .7, 12).translate(0, .35, 0), arm,
    new THREE.BoxGeometry(1.1, .16, .42).translate(dir * 3, 9.4, 0)];
  const body = mergeGeometries(parts); for (const g of parts) g.dispose(); body.userData.shared = 1;
  return lampParts(dir, { key: '', body, mat: C.pole, lx: 3, ly: 9.31, lens: G('llens', () => new THREE.PlaneGeometry(.9, .32).rotateX(Math.PI / 2)) });
}
// a pole's banner, across the way so that who comes along it can read it (edge on it was a coloured line in the air), on two rods that reach
// the pole: thin strips in the cloth's own colour, taken from its corner
const banner = () => mergeGeometries([[.6, 1.6, 0], [.8, .04, .82], [.8, .04, -.82]].map(([w, h, y], i) => { const q = new THREE.PlaneGeometry(w, h).translate(0, y, 0); if (i) q.attributes.uv.array.fill(.02); return q; }));
// k: the body, its material, the lens and where it is (lx out from the pole, ly up)
function lampParts(dir, k) {
  const { body, lx } = k;
  Object.assign(k, { far: thin(body, .2, .02),
    glow: G('lglow', () => new THREE.PlaneGeometry(1, 1)),
    pool: G('lpool', () => new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2)), cone: G('lcone', () => new THREE.CylinderGeometry(.22, 4.6, 9.2, 20, 1, true).translate(0, 4.7, 0)),
    banGeo: G('lampban', banner), ban: [0, Math.PI].map(a => new THREE.Matrix4().makeRotationY(a).setPosition(-dir * .49, 5.2, a ? -.01 : .01))
  });
  body.computeBoundingBox();
  const box = body.boundingBox.clone().union(new THREE.Box3(V3(dir * lx - 5.5, 0, -5.5), V3(dir * lx + 5.5, 11.6, 5.5)));   // the pool and the glow
  k.c = box.getCenter(new THREE.Vector3()); k.r = box.getSize(new THREE.Vector3()).length() / 2;
  return k;
}
// the lights' glow, drawn for many lights at once: a quad set where the light is, turned to the camera as a sprite is
const lampGlow = () => MAT('lampGlow', () => {
  const m = new THREE.MeshBasicMaterial({ map: C.glowTex, color: 0xffe2b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
    vec4 mvPosition = modelMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ); mvPosition.xyz = bendWay( mvPosition.xyz ); mvPosition = viewMatrix * mvPosition;
    mvPosition.xy += position.xy * vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ) );
    gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = () => 'lampGlow';
  m.visible = C.glowMat.visible; m.opacity = C.glowMat.opacity; night.glows.push(m); return m;
});

/* ---------- buildings ---------- */
function boxUV(w, h, d) {
  const gg = new THREE.BoxGeometry(w, h, d), uv = gg.attributes.uv;
  const TW = TX.BAYS * TX.BAY_W, TH = TX.FLOORS * TX.FLOOR_H;
  for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const fw = f < 2 ? d : w; uv.setXY(i, uv.getX(i) * fw / TW, uv.getY(i) * h / TH); }
  return gg;
}
function relief(g, kind, w, h, d, y0) {
  const parts = [], nF = Math.floor(h / TX.FLOOR_H), BW = TX.BAY_W;
  const faces = [[w, d / 2, 0], [w, -d / 2, 0], [d, w / 2, 1], [d, -w / 2, 1]]; // [width, offset, alongZ]
  if (kind === 'band' || kind === 'punched') { // protruding floor slabs
    for (let j = 1; j < nF; j++) {
      const y = y0 + j * TX.FLOOR_H - .12;
      parts.push(new THREE.BoxGeometry(w + .7, .24, .35).translate(0, y, d / 2 + .17), new THREE.BoxGeometry(w + .7, .24, .35).translate(0, y, -d / 2 - .17));
      parts.push(new THREE.BoxGeometry(.35, .24, d).translate(w / 2 + .17, y, 0), new THREE.BoxGeometry(.35, .24, d).translate(-w / 2 - .17, y, 0));
    }
  }
  if (kind === 'curtain' || kind === 'dark' || kind === 'green' || kind === 'fins') { // vertical mullions every bay + thin transoms every floor
    const dep = kind === 'fins' ? .5 : .16;
    for (const [fw, off, az] of faces) {
      const n = Math.floor(fw / BW);
      for (let i = 0; i <= n; i++) { const t = -fw / 2 + i * BW; const b = new THREE.BoxGeometry(az ? dep : .09, h, az ? .09 : dep); b.translate(az ? off + Math.sign(off) * dep / 2 : t, y0 + h / 2, az ? t : off + Math.sign(off) * dep / 2); parts.push(b); }
    }
    for (let j = 1; j < nF; j += kind === 'fins' ? 1 : 2) { const y = y0 + j * TX.FLOOR_H; parts.push(new THREE.BoxGeometry(w + .12, .07, .1).translate(0, y, d / 2 + .05), new THREE.BoxGeometry(w + .12, .07, .1).translate(0, y, -d / 2 - .05), new THREE.BoxGeometry(.1, .07, d + .12).translate(w / 2 + .05, y, 0), new THREE.BoxGeometry(.1, .07, d + .12).translate(-w / 2 - .05, y, 0)); }
  }
  // corner columns
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(new THREE.BoxGeometry(.45, h, .45).translate(x * w / 2, y0 + h / 2, z * d / 2));
  if (!parts.length) return;
  const mm = mesh(mergeGeometries(parts), kind === 'dark' ? C.darkMetal : kind === 'band' || kind === 'punched' ? C.white : C.metal, 0, 0, 0, true, true);
  g.add(mm);
}
export function building(o) {
  // o: side, w, h, d, mat, label, kind('tower'|'low'|'twin'), x
  const g = new THREE.Group(); g.userData.own = 1;
  const { w, h, d } = o, m = o.mat || pick(FAC);
  const pod = Math.min(8, h * .25);
  // lobby podium: glass double-height with soffit
  g.add(mesh(new THREE.BoxGeometry(w + .6, pod, d + .6), C.lobby, 0, pod / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(w + 2.2, .5, d + 2.2), C.white, 0, pod + .25, 0));
  const shaftH = h - pod;
  const setback = h > 45 && Math.random() < .5;
  const h1 = setback ? shaftH * .7 : shaftH;
  g.add(mesh(boxUV(w, h1, d), [m, m, C.roof, C.roof, m, m], 0, pod + .5 + h1 / 2, 0));
  let top = pod + .5 + h1;
  if (setback) { const w2 = w * .72, d2 = d * .78, h2 = shaftH - h1; g.add(mesh(boxUV(w2, h2, d2), [m, m, C.roof, C.roof, m, m], 0, top + h2 / 2, 0)); top += h2; }
  // facade relief: real geometry so the sun casts shadow lines across the glass
  relief(g, m.userData.kind, w, h1, d, pod + .5);
  if (setback) relief(g, m.userData.kind, w * .72, shaftH - h1, d * .78, pod + .5 + h1);
  // crown band and parapet
  g.add(mesh(new THREE.BoxGeometry(w * (setback ? .74 : 1) + .2, 1.2, d * (setback ? .8 : 1) + .2), C.metal, 0, top + .6, 0));
  // vertical accent fins on the street face
  if (m.userData.kind === 'fins' || Math.random() < .3) {
    const fg = G('fin' + Math.round(h1), () => new THREE.BoxGeometry(.25, h1, .7));
    const n = Math.floor(w / 2.4);
    for (let i = 0; i <= n; i++) g.add(mesh(fg, C.white, -w / 2 + i * w / n, pod + .5 + h1 / 2, d / 2 + .3, false));
  }
  // crown: open frame + antenna on tall towers, parapet otherwise
  const tw = w * (setback ? .72 : 1), td = d * (setback ? .78 : 1);
  if (h > 55 && Math.random() < .6) {
    const ch = rnd(4, 8), parts = [];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(new THREE.BoxGeometry(.5, ch, .5).translate(x * (tw / 2 - .25), top + 1.2 + ch / 2, z * (td / 2 - .25)));
    for (const yy of [ch * .5, ch]) { parts.push(new THREE.BoxGeometry(tw, .35, .35).translate(0, top + 1.2 + yy, td / 2 - .2)); parts.push(new THREE.BoxGeometry(tw, .35, .35).translate(0, top + 1.2 + yy, -td / 2 + .2)); parts.push(new THREE.BoxGeometry(.35, .35, td).translate(tw / 2 - .2, top + 1.2 + yy, 0)); parts.push(new THREE.BoxGeometry(.35, .35, td).translate(-tw / 2 + .2, top + 1.2 + yy, 0)); }
    if (Math.random() < .6) parts.push(new THREE.CylinderGeometry(.08, .18, rnd(8, 16), 6).translate(rnd(-tw / 4, tw / 4), top + 1.2 + ch + 5, 0));
    g.add(mesh(mergeGeometries(parts), C.metal, 0, 0, 0, true, false));
    const red = new THREE.Mesh(G('avl', () => new THREE.SphereGeometry(.25, 8, 6)), C.aviation); red.position.set(0, top + 1.2 + ch + .4, 0); g.add(red);
  } else {
    const pr = []; for (const z of [-1, 1]) pr.push(new THREE.BoxGeometry(tw + .3, 1.1, .25).translate(0, top + 1.75, z * (td / 2 + .02))); for (const x of [-1, 1]) pr.push(new THREE.BoxGeometry(.25, 1.1, td + .3).translate(x * (tw / 2 + .02), top + 1.75, 0));
    g.add(mesh(mergeGeometries(pr), C.metal, 0, 0, 0, true, false));
  }
  // rooftop plant
  const ru = Math.floor(rnd(1, 4));
  for (let i = 0; i < ru; i++) g.add(mesh(G('ru' + i, () => new THREE.BoxGeometry(rnd(2, 4), rnd(1.5, 3), rnd(2, 4))), C.roofDark, rnd(-w / 4, w / 4), top + 1.5, rnd(-d / 4, d / 4)));
  if (h > 50 && Math.random() < .5) { // helipad
    const hp = labelMesh('H', 5, 5, '#5f6467', '#f2f2f2', null); hp.rotation.x = -Math.PI / 2; hp.position.set(0, top + 1.25, 0); g.add(hp);
  }
  if (o.label) { // sign widths snap to half metres: every distinct width is another cached texture
    const roadFace = -Math.sign(o.side) * (w / 2 + .35);
    const l = labelMesh(o.label, Math.min(Math.round(w * 1.6) / 2, 9), 1.5, '#1d232e', '#ffffff', null, true); l.position.set(roadFace, pod - 1.4, 0); l.rotation.y = -Math.sign(o.side) * Math.PI / 2; g.add(l);
    if (h > 30) { const t = labelMesh(o.label, Math.min(Math.round(d * 1.4) / 2, 12), 2.2, null, '#ffffff', null, true); t.position.set(roadFace * 1.0, top - 2.2, 0); t.rotation.y = -Math.sign(o.side) * Math.PI / 2; g.add(t); }
  }
  g.traverse(c => { if (c.isMesh && c.geometry.parameters && c.geometry.parameters.height > 20) c.castShadow = true; });
  g.position.x = o.x ?? (o.side > 0 ? 13 + w / 2 + rnd(0, 4) : -(22 + w / 2 + rnd(0, 4)));
  return g;
}
/* ---------- landmarks near Pangyo station (from the satellite view) ---------- */
export function curveTower() {
  const g = new THREE.Group(); g.userData.own = 1;
  const r = 17, h = 72;
  const cy = new THREE.CylinderGeometry(r, r, h, 48, 1, true, 0, Math.PI), uv = cy.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * h / 2.1);
  g.add(mesh(cy, C.louver, 0, h / 2 + 6, 0));
  g.add(mesh(boxUV(12, h, r * 2), FAC[3], -6, h / 2 + 6, 0));
  const cap = mesh(new THREE.CylinderGeometry(r, r, 1, 48, 1, false, 0, Math.PI), C.roof, 0, h + 6.5, 0); g.add(cap);
  const hp = labelMesh('H', 9, 9, '#6a6e70', '#f4f4f4', null); hp.rotation.x = -Math.PI / 2; hp.position.set(5, h + 7.05, 0); g.add(hp);
  g.add(mesh(new THREE.BoxGeometry(30, 6, r * 2 + 8), C.lobby, -3, 3, 0));
  g.add(mesh(new THREE.BoxGeometry(34, .6, r * 2 + 12), C.white, -3, 6.3, 0));
  g.position.x = -44; return g;
}
export function station() {
  const g = new THREE.Group(); g.userData.own = 1;
  // glass canopy over the exit stairs, steel frame
  const fr = (w, h, d, x, y, z) => g.add(mesh(new THREE.BoxGeometry(w, h, d), C.darkMetal, x, y, z));
  for (const x of [-2.2, 2.2]) for (const z of [-4, 0, 4]) fr(.12, 3.6, .12, x, 1.8, z);
  fr(4.6, .15, 8.4, 0, 3.65, 0);
  const roof = mesh(new THREE.BoxGeometry(4.6, .05, 8.4), C.glass, 0, 3.75, 0, false); g.add(roof);
  for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(8, 3.4), C.glass, s * 2.2, 1.9, 0, false); p.rotation.y = Math.PI / 2; g.add(p); }
  const band = mesh(new THREE.BoxGeometry(4.8, .6, 8.6), C.redSign, 0, 4.1, 0); g.add(band);
  const l = labelMesh('판교역', 7.2, 1.25, '#c8103f', '#fff', 'PANGYO · 신분당선 · 경강선', true); l.position.set(-2.42, 4.1, 0); l.rotation.y = -Math.PI / 2; g.add(l);
  const l2 = labelMesh('판교', 4.4, .6, '#c8103f', '#fff', null, true); l2.position.set(0, 4.1, 4.31); g.add(l2);
  // stairs going down
  for (let i = 0; i < 10; i++) g.add(mesh(new THREE.BoxGeometry(3.6, .2, .4), C.concrete, 0, 1.8 - i * .2, -3.6 + i * .4, false));
  // totem sign
  const tot = new THREE.Group(); tot.add(mesh(new THREE.BoxGeometry(.7, 4.2, .7), C.redSign, 0, 2.1, 0));
  const tl = labelMesh('판교역 1', .66, 1.1, '#c8103f', '#fff', null, true); tl.position.set(-.36, 3.4, 0); tl.rotation.y = -Math.PI / 2; tot.add(tl);
  tot.position.set(-1.6, 0, 6.5); g.add(tot);
  g.position.x = 9.6; return g;
}
export function mall() {
  const g = new THREE.Group(); g.userData.own = 1;
  const w = 40, h = 30, d = 70;
  g.add(mesh(boxUV(w, h, d), FAC[1], 0, h / 2, 0));
  for (let y = 6; y < h; y += 6) g.add(mesh(new THREE.BoxGeometry(w + .6, .5, d + .6), C.white, 0, y, 0, false));
  const scr = mesh(new THREE.PlaneGeometry(18, 9), C.bigAd, -w / 2 - .4, 18, -8, false); scr.rotation.y = -Math.PI / 2; g.add(scr);
  const lb = labelMesh('판교 쇼핑몰', 14, 2.2, null, '#ffffff', null, true); lb.position.set(-w / 2 - .4, 26.5, 10); lb.rotation.y = -Math.PI / 2; g.add(lb);
  g.add(mesh(new THREE.BoxGeometry(w + 4, 7, d + 4), C.lobby, 0, 3.5, 0));
  g.position.x = -(22 + w / 2); return g;
}
export function overpass(name) {
  const g = new THREE.Group(); g.userData.own = 1;
  const span = 38, cx = -4.5;
  g.add(mesh(new THREE.BoxGeometry(span, .8, 3.6), C.concrete, cx, 6.6, 0));
  g.add(mesh(new THREE.BoxGeometry(span, .25, 3.8), C.white, cx, 7.1, 0, false));
  for (const s of [-1, 1]) {
    const p = mesh(new THREE.PlaneGeometry(span, 1.2), C.glass, cx, 7.85, s * 1.75, false); g.add(p);
    g.add(mesh(new THREE.BoxGeometry(span, .07, .1), C.metal, cx, 8.45, s * 1.75, false));
  }
  for (const x of [cx - span / 2 + 1.8, cx + span / 2 - 1.8]) {
    g.add(mesh(new THREE.BoxGeometry(3.6, 9.5, 3.6), C.concrete, x, 4.75, 0));
    const gl = mesh(new THREE.PlaneGeometry(2.6, 7), C.glass, x, 4, 1.82, false); g.add(gl);
  }
  for (const x of [-13.9, -4.5, 4.9]) g.add(mesh(new THREE.CylinderGeometry(.4, .45, 6.3, 16), C.concrete, x, 3.15, 0));
  const l = labelMesh(name, 5.5, .8, '#1f4f86', '#fff', null, true); l.position.set(0, 6.6, 1.82); g.add(l);
  return g;
}
export function gantry(name, sub) {
  const g = new THREE.Group(); g.userData.own = 1;
  for (const x of [5.4, -5]) g.add(mesh(new THREE.CylinderGeometry(.2, .24, 7.4, 12), C.pole, x, 3.7, 0));
  g.add(mesh(new THREE.BoxGeometry(10.8, .3, .3), C.pole, .2, 7.1, 0));
  g.add(mesh(new THREE.BoxGeometry(10.8, .2, .2), C.pole, .2, 5.2, .1));
  const l = labelMesh(name, 7.2, 1.9, '#16794a', '#fff', sub, true, '#ffffff'); l.position.set(0, 6.15, .22); g.add(l);
  return g;
}
export function busStop() {
  const g = new THREE.Group(); g.userData.own = 1; g.userData.stop = 1;
  const B = PROPS.busstop;
  if (B) {   // the modelled shelter: open to -x, glass along its back (x .59 … .72), a bench, a dark panel across its +z end
    const m = new THREE.Mesh(B.geo, B.mat); m.castShadow = m.receiveShadow = true; m.userData.keep = 1; g.add(m);
    g.position.y = .16;   // its slab on the pavement, not sunk in it
    // a poster on the end panel, facing the way the street comes from; the boards on the beam under the front of the roof
    g.add(mesh(G('bsad', () => new THREE.PlaneGeometry(1, 1.6)), pick(C.posters), -.035, 1.55, 2.69, false));
    const board = labelMesh('P-12 · 2분 후 도착', 1.5, .28, '#050505', '#ffb020', null, true); board.position.set(-.81, 2.69, -1.3); board.rotation.y = -Math.PI / 2; g.add(board);
    const sign = labelMesh('판교역 정류장', 1.8, .3, '#1e5aa8', '#fff', null, true); sign.position.set(-.81, 2.69, 1.15); sign.rotation.y = -Math.PI / 2; g.add(sign);
    // a light strip under the roof (the lights' lens material: lit after dark)
    g.add(mesh(G('bslight', () => new THREE.PlaneGeometry(.22, 4.6).rotateX(Math.PI / 2)), C.lampHead, 0, 2.59, 0, false, false));
    // solid on foot: the glass, the end panel, the open end's post
    g.userData.cols = [{ x: .64, hx: .09, hz: 2.62, h: 99, why: 'shelter' }, { x: -.03, z: 2.64, hx: .7, hz: .07, h: 99, why: 'shelter' }, { x: -.62, z: -2.47, hx: .08, hz: .08, h: 99, why: 'pole' }];
    g.position.x = 6.6; return g;
  }
  g.add(mesh(new THREE.BoxGeometry(1.9, .14, 6), C.darkMetal, 0, 2.8, 0));
  for (const z of [-2.8, 2.8]) for (const x of [-.8, .8]) g.add(mesh(new THREE.BoxGeometry(.1, 2.8, .1), C.darkMetal, x, 1.4, z));
  const back = mesh(new THREE.PlaneGeometry(5.6, 2.4), C.glass, .85, 1.45, 0, false); back.rotation.y = Math.PI / 2; g.add(back);
  const ad = mesh(new THREE.PlaneGeometry(1.2, 2.2), pick(C.posters), .8, 1.35, 2.2, false); ad.rotation.y = -Math.PI / 2; g.add(ad);
  g.add(mesh(new THREE.BoxGeometry(.5, .08, 3), C.metal, .45, .55, -.6));
  const board = labelMesh('P-12 · 2분 후 도착', 1.5, .3, '#050505', '#ffb020', null, true); board.position.set(-.97, 2.45, 0); board.rotation.y = -Math.PI / 2; g.add(board);
  const sign = labelMesh('판교역 정류장', 1.8, .45, '#1e5aa8', '#fff', null, true); sign.position.set(-.97, 2.95, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
  g.position.x = 6.6; return g;
}
export function crossing() {
  const g = new THREE.Group(); g.userData.own = 1;
  const zb = new THREE.Mesh(G('zebra', () => new THREE.PlaneGeometry(TX.ROAD_W, 6).rotateX(-Math.PI / 2)), C.zebra);
  zb.position.set(TX.ROAD_L + TX.ROAD_W / 2, .03, 0); zb.receiveShadow = true; zb.renderOrder = 1; g.add(zb);
  // signal mast arms over both carriageways (Korean horizontal 4-light heads)
  const S = PROPS.signal;
  for (const [x, s] of [[5.6, -1], [-14.4, 1]]) {
    if (S) {   // the modelled mast: its arm reaches along -z with five lamps facing +x; turned to reach out over the road (x - s·z),
      // the near side's mirrored. A lamp is lit on each disc's lens; green is the one furthest to the right (+x), as on a Korean head
      const m = new THREE.Mesh(S.geo, S.mat); m.position.set(x, 0, -4); m.rotation.y = -Math.PI / 2; m.scale.z = s;
      m.castShadow = m.receiveShadow = true; m.userData.keep = 1; g.add(m);
      const L = [-3.769, -4.375, -4.982, -5.595, -6.202].map(z => x - s * z), hi = Math.max(...L);
      for (const lx of L) g.add(mesh(G('slamp2', () => new THREE.CircleGeometry(.165, 20)), lx === hi ? C.sigG : C.sigOff, lx, 6.463, -3.768, false, false));   // just before the lens's dome (its top at .218 out)
    } else {
      g.add(mesh(G('spole', () => new THREE.CylinderGeometry(.12, .16, 7, 12).translate(0, 3.5, 0)), C.pole, x, 0, -4));
      const arm = mesh(G('sarm', () => new THREE.BoxGeometry(6.5, .14, .14)), C.pole, x + s * 3.25, 6.6, -4); g.add(arm);
      const head = mesh(G('shead', () => new THREE.BoxGeometry(1.9, .5, .35)), C.darkMetal, x + s * 5.5, 6.6, -4); g.add(head);
      for (let i = 0; i < 4; i++) {
        const lit = i === 3 ? C.sigG : C.sigOff;
        g.add(mesh(G('slamp', () => new THREE.CircleGeometry(.17, 16)), lit, x + s * 5.5 - .7 + i * .46, 6.6, -3.82, false, false));
      }
    }
    // pedestrian signal
    g.add(mesh(G('ppole', () => new THREE.CylinderGeometry(.07, .07, 3, 8).translate(0, 1.5, 0)), C.pole, x - s * .2, 0, 3.2));
    g.add(mesh(G('pbox', () => new THREE.BoxGeometry(.4, .8, .3)), C.darkMetal, x - s * .2, 2.7, 3.2));
    g.add(mesh(G('plamp', () => new THREE.PlaneGeometry(.28, .28)), C.sigR, x - s * .2, 2.85, 3.36, false, false));
  }
  return g;
}
/* ---------- verge plants: long grass, weeds, flowers, shrubs, drifts of leaves. Looks only: nothing here can be hit. ---------- */
// A builder for one stretch of verge: add plants, then done() gives one object (all the clumps are a single mesh).
export function flora() {
  const P = [], U = [], K = [], I = [], g = new THREE.Group(); let nv = 0;
  return {
    // a clump: two crossed upright cards. cell: which plant on the sheet; sh: its tone (r, g, b); lean: how far the top is pushed over
    tuft(x, y, z, w, h, cell, sh, rot, lean) {
      const u0 = (cell % 4) / 4 + .006, u1 = (cell % 4 + 1) / 4 - .006, v0 = 1 - (Math.floor(cell / 4) + 1) / 2 + .012, v1 = 1 - Math.floor(cell / 4) / 2 - .012;
      const lx = Math.cos(rot + 1) * lean, lz = Math.sin(rot + 1) * lean;
      for (let k = 0; k < 2; k++) {
        const a = rot + k * 1.5708, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2;
        P.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx + lx, y + h, z + dz + lz, x - dx + lx, y + h, z - dz + lz);
        U.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let i = 0; i < 4; i++) K.push(sh[0], sh[1], sh[2]);
        I.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4;
      }
    },
    shrub(x, z, sc, k = 0, y = 0) {
      const cg = crown(3 + k); cg.userData.shared = 1;
      const c = new THREE.Mesh(cg, C.hedge); c.scale.set(sc, sc * .8, sc); c.position.set(x, y + sc * 1.45, z); c.rotation.y = x * 7 + z;
      c.castShadow = c.receiveShadow = true; c.customDepthMaterial = C.hedge.userData.depth; g.add(c);
    },
    litter(x, y, z, size, rot) { const d = decal(C.litter, x, size, size); d.geometry.userData.shared = 1; d.position.y = y; d.position.z = z; d.rotation.y = rot; g.add(d); },
    done() {
      if (nv) {
        const geo = new THREE.BufferGeometry(), n = new Float32Array(nv * 3); for (let i = 1; i < n.length; i += 3) n[i] = 1;
        geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); geo.setIndex(I);
        const m = new THREE.Mesh(geo, C.tuft); m.receiveShadow = true; m.castShadow = false; m.renderOrder = 9; g.add(m);   // last of the solid world (gfx.js holdDepth)
      }
      g.userData.own = 1; return g.children.length ? g : null;
    }
  };
}
export function decal(mat, x, w, l) {
  const d = new THREE.Mesh(G('dec' + w + 'x' + l, () => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2)), mat);
  d.position.set(x, .031, 0); d.receiveShadow = true; d.renderOrder = 1; return d;
}
/* A knoll: a low grassed rise in the park. Its outline is uneven and its foot runs out flat into the lawn, so it
   reads as ground that swells, not as an object set down on the grass. It wears the lawn's own material (C.mound).
   k: { rx, rz: half its width across and half its length along the way, h: height, p: four phases that shape it } */
const knollF = (k, a) => 1 - .07 * (1 + Math.sin(2 * a + k.p[0])) - .03 * (1 + Math.sin(3 * a + k.p[1]));   // outline: .8 … 1 of the ellipse
export function knollH(k, x, z) {   // height of the ground at (x, z) from the knoll's middle
  const u = x / k.rx, v = z / k.rz, q = Math.hypot(u, v) / knollF(k, Math.atan2(v, u));
  return q >= 1 ? 0 : Math.max(0, k.h * .5 * (1 + Math.cos(Math.PI * q)) * (1 + .14 * Math.sin(x * .19 + k.p[2]) * Math.sin(z * .23 + k.p[3])) - .07);
}
export function knoll(k, x) {
  const NR = 9, NS = 32, P = [0, knollH(k, 0, 0), 0], U = [0, 0], I = [];
  for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) {
    const a = j / NS * Math.PI * 2, q = i / NR * knollF(k, a), lx = k.rx * q * Math.cos(a), lz = k.rz * q * Math.sin(a);
    P.push(lx, i === NR ? -.07 : knollH(k, lx, lz), lz); U.push(lx / 6, lz / 6);   // the rim lies just under the lawn
  }
  for (let j = 0; j < NS; j++) I.push(0, 1 + (j + 1) % NS, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS; I.push(a, b, b + NS, a, b + NS, a + NS); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, C.mound); m.position.x = x; m.receiveShadow = true; m.castShadow = true;
  m.userData.own = 1; m.userData.knoll = k; m.userData.span = k.rz;
  return m;
}
export function water(x, len) {
  const w = mesh(G('water' + len, () => new THREE.PlaneGeometry(14, len).rotateX(-Math.PI / 2)), C.water, x, .02, 0, false); return w;
}
export function reeds(x) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(crown(9), C.grassTuft); c.scale.set(.35, .45, .35); c.position.set(x + rnd(-1, 1), .5, rnd(-3, 3)); g.add(c); }
  return g;
}
// distant skyline layer (moves slower for parallax)
export function farTower(side) {
  const w = rnd(18, 40), h = rnd(30, 110), d = rnd(18, 40);
  const m = mesh(boxUV(w, h, d), pick(FAC), side * rnd(70, 160), h / 2, 0, false, false);
  return m;
}

/* ---------- street furniture ---------- */
export function furniture(type, x, face = 1) {
  const g = new THREE.Group(); g.position.x = x; const y = .16;
  // the modelled pieces are markers drawBatched draws (prop: the model, each item's place and turn, a sphere round them, how far
  // they are drawn), with their own colliders
  if (type === 'bin' && PROPS.bins) {   // two bins side by side along the walk, their slots (+x on the model) facing it
    g.userData.prop = { k: 'bins', items: [[0, y, 0, face > 0 ? Math.PI : 0]], c: [0, .66, 0], r: .8, far: 85 };
    g.userData.cols = [{ hx: .28, hz: .54, h: 1.0, why: 'bins' }]; return g;
  }
  if (type === 'hydrant' && PROPS.hydrant) {   // its big outlet (+z on the model) toward the road
    g.userData.prop = { k: 'hydrant', items: [[0, y, 0, face > 0 ? -Math.PI / 2 + .35 : Math.PI / 2 - .35]], c: [0, .56, 0], r: .5, far: 70 };
    g.userData.cols = [{ hx: .2, hz: .2, h: .85, why: 'hydrant' }]; return g;
  }
  if (type === 'bikes' && PROPS.pubbike) {   // four shared bikes in a rack, fronts (-z on the model) toward the walk, all of them on the paving
    g.userData.prop = { k: 'pubbike', items: [0, 1, 2, 3].map(i => [-face * .27, y, (i - 1.5) * .72, face * Math.PI / 2 + (i % 2 ? .05 : -.04)]), c: [-face * .27, .72, 0], r: 1.9, far: PROPS.mob ? 60 : 95 };
    g.userData.cols = [{ x: -face * .27, hx: .9, hz: 1.42, h: 1.1, why: 'rack' }]; return g;
  }
  if (type === 'terrace' && PROPS.terrace) {   // a cafe table under its parasol: its two chairs (to either side along x on the model) turned to sit along the walk
    g.userData.prop = { k: 'terrace', items: [[0, y, 0, (Math.random() < .5 ? 1 : -1) * Math.PI / 2 + (Math.random() - .5) * .16]], c: [0, 1.2, 0], r: 1.9, far: PROPS.mob ? 60 : 95 };
    g.userData.cols = [{ hx: .55, hz: 1.05, h: 99, why: 'terrace' }]; return g;   // no jumping it: the parasol is over the table
  }
  if (type === 'kicks' && PROPS.kick) {   // shared kick scooters left on their stands at the edge of the walk, fronts (-z on the model) roughly to the road, each leaning on its stand
    const n = PROPS.mob ? 2 : 2 + (Math.random() < .5), items = [];
    for (let i = 0; i < n; i++) items.push([(Math.random() - .5) * .24, y, (i - (n - 1) / 2) * .95, face * Math.PI / 2 + (Math.random() < .5 ? 1 : -1) * (.25 + Math.random() * .3), .08 + Math.random() * .05]);
    g.userData.prop = { k: 'kick', items, c: [0, .6, 0], r: 1.6, far: PROPS.mob ? 45 : 80 };
    g.userData.cols = [{ hx: .55, hz: n * .48 + .3, h: 1.2, why: 'kicks' }]; return g;
  }
  if (type === 'charger' && PROPS.evcharger) {   // two charging posts for electric cars in front of an office, screens (+x on the model) to the street
    g.userData.prop = { k: 'evcharger', items: [-.8, .8].map(z => [0, y, z, (face > 0 ? Math.PI : 0) + (Math.random() - .5) * .1]), c: [0, .9, 0], r: 1.5, far: PROPS.mob ? 60 : 90 };
    g.userData.cols = [{ hx: .3, hz: 1.1, h: 1.8, why: 'charger' }]; return g;
  }
  if (type === 'cat' && PROPS.cat) {   // a cat sitting at the edge of the lawn, out of everyone's way, watching the street (its face is +x on the model)
    g.userData.prop = { k: 'cat', items: [[0, y, 0, (face > 0 ? Math.PI : 0) + (Math.random() - .5) * 1.4]], c: [0, .2, 0], r: .35, far: PROPS.mob ? 40 : 60 };
    return g;
  }
  if (type === 'bollards' && PROPS.bollard) {   // five steel posts in a line along the kerb (the course's collider for the row stays)
    g.userData.prop = { k: 'bollard', items: [0, 1, 2, 3, 4].map(i => [0, y, (i - 2) * 1.5, i * 1.3]), c: [0, .5, 0], r: 3.2, far: PROPS.mob ? 60 : 85 }; return g;
  }
  if (type === 'bench') {   // the bench of any Korean street: hardwood slats on two black steel frames, a low back, arm rests
    const m = [mesh(G('bslat', () => { const P = []; for (const [x, h, w, t, tilt, v] of [[-.2, .44, .1, .035, .03, 1], [-.085, .437, .1, .035, .02, .86], [.03, .437, .1, .035, -.02, 1.08], [.145, .444, .1, .035, -.06, .94], [.262, .62, .035, .1, -.2, 1], [.288, .74, .035, .1, -.2, .9]]) {
      const q = new THREE.BoxGeometry(w, t, 1.76).rotateZ(tilt).translate(x, h, 0), c = new Float32Array(q.attributes.position.count * 3).fill(v); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); P.push(q); } return mergeGeometries(P); }), C.slat, 0, y, 0),
      mesh(G('bframe', () => { const P = []; for (const z of [-.66, .66]) for (const [x, h, w, t, tilt] of [[-.2, .21, .035, .42, 0], [.18, .21, .035, .42, 0], [-.01, .41, .46, .035, 0], [.27, .61, .035, .42, -.2], [-.01, .03, .46, .03, 0], [-.03, .64, .4, .03, 0], [-.2, .53, .03, .22, 0]]) P.push(new THREE.BoxGeometry(w, t, .05).rotateZ(tilt).translate(x, h, z)); return mergeGeometries(P); }), C.darkMetal, 0, y, 0)];
    for (const o of m) { o.rotation.y = face > 0 ? 0 : Math.PI; g.add(o); }
  } else if (type === 'bin') {
    g.add(mesh(G('binb', () => new THREE.CylinderGeometry(.3, .27, .9, 16)), C.bin, 0, y + .45, 0));
    g.add(mesh(G('bint', () => new THREE.CylinderGeometry(.32, .32, .1, 16)), C.binTop, 0, y + .94, 0));
    g.add(mesh(G('bin2', () => new THREE.CylinderGeometry(.3, .27, .9, 16)), C.hydrant, 0, y + .45, .7));
  } else if (type === 'bollards') {
    for (let i = 0; i < 5; i++) { g.add(mesh(G('boll', () => new THREE.CylinderGeometry(.1, .12, .85, 10)), C.darkMetal, 0, y + .42, (i - 2) * 1.5)); g.add(mesh(G('bollr', () => new THREE.CylinderGeometry(.105, .105, .08, 10)), C.white, 0, y + .7, (i - 2) * 1.5, false)); }
  } else if (type === 'hydrant') {
    g.add(mesh(G('hyd', () => new THREE.CylinderGeometry(.13, .16, .7, 12)), C.hydrant, 0, y + .35, 0));
    g.add(mesh(G('hydt', () => new THREE.SphereGeometry(.14, 12, 8, 0, 6.3, 0, 1.6)), C.hydrant, 0, y + .7, 0));
    g.add(mesh(G('hyds', () => new THREE.CylinderGeometry(.06, .06, .38, 8).rotateZ(Math.PI / 2)), C.hydrant, 0, y + .45, 0));
  } else if (type === 'sign') {
    g.add(mesh(G('spole', () => new THREE.CylinderGeometry(.04, .04, 2.6, 8)), C.pole, 0, y + 1.3, 0));
    const p = mesh(G('sdisc', () => new THREE.CircleGeometry(.4, 24)), Math.random() < .5 ? C.signBlue : C.signRed, 0, y + 2.4, .05, true, false); g.add(p);
    const b = mesh(G('sback', () => new THREE.CircleGeometry(.4, 24)), C.metal, 0, y + 2.4, .04); b.rotation.y = Math.PI; g.add(b);
  } else if (type === 'planter') {
    g.add(hedge(0, 2.4).translateY(.05));
  } else if (type === 'bikes') {
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Group(); b.position.set(0, y, (i - 1.5) * .75);
      for (const z of [-.5, .5]) b.add(mesh(G('bw', () => new THREE.TorusGeometry(.32, .03, 6, 20).rotateY(Math.PI / 2)), C.darkMetal, 0, .34, z));
      b.add(mesh(G('bfr', () => new THREE.CylinderGeometry(.025, .025, 1.0, 6).rotateX(Math.PI / 2)), C.bikeGreen, 0, .55, 0));
      b.add(mesh(G('bfr2', () => new THREE.CylinderGeometry(.025, .025, .55, 6)), C.bikeGreen, 0, .7, -.42));
      b.add(mesh(G('bbar', () => new THREE.CylinderGeometry(.02, .02, .5, 6).rotateZ(Math.PI / 2)), C.darkMetal, 0, .98, -.42));
      b.add(mesh(G('bbk', () => new THREE.BoxGeometry(.3, .2, .25)), C.bikeGreen, 0, .9, -.6));
      b.add(mesh(G('bseat2', () => new THREE.BoxGeometry(.12, .05, .25)), C.binTop, 0, .9, .3));
      b.rotation.x = 0; b.rotation.y = .06 * (i - 1.5); g.add(b);
    }
  }
  return g;
}
