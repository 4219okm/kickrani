// 킥라니 — building interiors you can walk into while pushing the scooter:
// sliding glass doors, office lobby (reception, LED media wall, speed gates, elevators) or a café.
import { glide } from './carry.js';
import * as THREE from 'three';
import * as TX from './tex.js';
import { C, crown, mesh, labelMesh, propOf } from './city.js';
import * as ACT from './actors.js';
import { mallPlanter } from './course.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);

export const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b5f52, .5));
const key = new THREE.DirectionalLight(0xfff0dc, 1.7); key.position.set(7, 16, 14); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -22, right: 22, top: 24, bottom: -24, near: 1, far: 70 });
key.shadow.bias = -.0005; key.shadow.normalBias = .03; scene.add(key); scene.add(key.target); key.target.position.set(0, 0, -12);
const pts = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffe6c4, 13, 24, 1.6); scene.add(l); return l; });

export const joy = { x: 0, y: 0 };
let M = null, room = null, W = 26, DP = 32, H = 9, kind = 'office', name = '';
let cols = [], doors = [], gates = [], lifts = [], people = [], led = null, ledT = 0, rider = null, doorK = 0, doorWas = 0, sfx = null;
const S = { x: 0, z: 4.5, yaw: 0, v: 0, phase: 'in', t: 0 };
const camP = new THREE.Vector3(), camL = new THREE.Vector3(), _v = new THREE.Vector3(), _b = new THREE.Box3();
// the furniture modelled in tools/props (lobby/*.env), handed over once it has loaded (main.js): name -> { geo, mat }. A room
// built before then, or without one of them, keeps the boxes drawn in code
let MD = {};
export function setModels(src) { MD = {}; for (const k in src) { const p = propOf(src[k]); if (p) MD[k] = p; } }

export function init(env, tex, audio) {
  scene.environment = env; scene.environmentIntensity = .38; sfx = audio;
  scene.fog = new THREE.Fog(0x8d857b, 70, 320);
  // (its userData, which holds other textures, stays out of the copy: three.js would write every one of them out as a picture, seconds on a phone)
  const cl = (t, rx, ry) => { const u = t.userData; t.userData = {}; const c = t.clone(); t.userData = u; if (t.image) c.needsUpdate = true; else t.userData.clones.push(c); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); return c; };
  M = {};
  M.pave = new THREE.MeshStandardMaterial({ map: cl(tex.pavers.map, 27, 8), normalMap: cl(tex.pavers.normalMap, 27, 8), color: 0xd8d4cc, roughness: .9 });
  M.stoneFloor = new THREE.MeshStandardMaterial({ map: tiles('#d9d3c7', '#c9c1b3', 4, 7), color: 0x99917f, roughness: .25, envMapIntensity: .6 });
  M.woodFloor = new THREE.MeshStandardMaterial({ map: planks(), roughness: .45, envMapIntensity: .9 });
  M.slats = new THREE.MeshStandardMaterial({ map: slats(), roughness: .6 });
  M.brick = new THREE.MeshStandardMaterial({ map: brick(), roughness: .85 });
  M.plaster = new THREE.MeshStandardMaterial({ color: 0xc4baab, roughness: .9 });
  M.stone = new THREE.MeshStandardMaterial({ color: 0xcfc8bc, roughness: .55 });
  const ct = ceilTex(); M.ceil = new THREE.MeshStandardMaterial({ map: ct[0], emissiveMap: ct[1], color: 0x85817a, emissive: 0xffffff, emissiveIntensity: .4, roughness: .8, side: THREE.DoubleSide });
  M.white = new THREE.MeshStandardMaterial({ color: 0xb9b3a8, roughness: .18, metalness: .05 });
  M.wood = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: .5 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0xbfc3c9, roughness: .22, metalness: .95 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: .4, metalness: .7 });
  M.fabric = new THREE.MeshStandardMaterial({ color: 0x3d4b5c, roughness: .95 });
  M.fabric2 = new THREE.MeshStandardMaterial({ color: 0xb98d5f, roughness: .95 });
  M.glow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d6, emissiveIntensity: 1.3 });
  M.green = new THREE.MeshStandardMaterial({ color: 0x0a2a14, emissive: 0x38ff7a, emissiveIntensity: 1.6 });
  M.red = new THREE.MeshStandardMaterial({ color: 0x2a0a0a, emissive: 0xff3040, emissiveIntensity: 1.4 });
  M.cab = new THREE.MeshStandardMaterial({ color: 0xd9c9a8, emissive: 0x6a5a40, emissiveIntensity: .6, roughness: .3, metalness: .6, side: THREE.BackSide });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xd6ecf2, roughness: .04, transparent: true, opacity: .1, envMapIntensity: .45, side: THREE.DoubleSide, depthWrite: false });
  M.street = new THREE.MeshBasicMaterial({ map: streetTex(), fog: false });
  M.metalArt = new THREE.MeshStandardMaterial({ color: 0xd8b46a, roughness: .12, metalness: 1 });
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 232; led = { c: lc, g: lc.getContext('2d'), t: new THREE.CanvasTexture(lc) }; led.t.colorSpace = THREE.SRGBColorSpace;
  M.led = new THREE.MeshBasicMaterial({ map: led.t, toneMapped: false });
  M.menu = new THREE.MeshStandardMaterial({ map: menuTex(), emissiveMap: menuTex(), emissive: 0xffffff, emissiveIntensity: .8 });
}

/* ---------------- canvas textures ---------------- */
function tiles(a, b, nx, ny) {
  return TX.canvasTex(512, 512, (g, w, h) => {
    const r = TX.rng(3); const cw = w / 4, ch = h / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * cw, y * ch, cw, ch); g.strokeStyle = 'rgba(120,110,95,.18)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x * cw + r() * cw, y * ch); g.bezierCurveTo(x * cw + r() * cw, y * ch + ch * .3, x * cw + r() * cw, y * ch + ch * .7, x * cw + r() * cw, y * ch + ch); g.stroke(); } }
    g.fillStyle = 'rgba(90,80,70,.5)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * cw - 1, 0, 2, h); g.fillRect(0, i * ch - 1, w, 2); }
  }, { repeat: 1 });
}
function planks() {
  return TX.canvasTex(512, 512, (g, w, h) => {
    const r = TX.rng(9); g.fillStyle = '#8a5a36'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const off = r() * h; for (let k = -1; k < 2; k++) { const l = 52 + r() * 22; g.fillStyle = `hsl(28,${38 + r() * 12}%,${l * .62}%)`; g.fillRect(i * 64, off + k * 300, 64, 300); g.fillStyle = 'rgba(40,20,10,.5)'; g.fillRect(i * 64, off + k * 300, 64, 2); } g.fillStyle = 'rgba(30,15,5,.55)'; g.fillRect(i * 64, 0, 2, h); }
    g.globalAlpha = .08; for (let i = 0; i < 400; i++) { g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 1, 18 + r() * 30); }
  }, { repeat: 1 });
}
function slats() {
  return TX.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a2618'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(27,45%,${34 + (i * 37 % 9)}%)`; g.fillRect(i * 16 + 3, 0, 11, h); } }, { repeat: 1 });
}
function brick() {
  return TX.canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d9d0c4'; g.fillRect(0, 0, w, h); const r = TX.rng(5); for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { g.fillStyle = `hsl(${12 + r() * 10},${42 + r() * 18}%,${36 + r() * 12}%)`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }, { repeat: 1 });
}
function ceilTex() {
  const a = TX.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffdf6'; g.fillRect(0, 118, w, 20); g.fillStyle = '#d8d6d0'; g.fillRect(0, 0, w, 2); }, { repeat: 1 });
  const b = TX.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4dc'; g.fillRect(0, 120, w, 16); }, { repeat: 1 });
  return [a, b];
}
function streetTex() {
  return TX.canvasTex(1024, 512, (g, w, h) => {
    const sk = g.createLinearGradient(0, 0, 0, h * .7); sk.addColorStop(0, '#8fb8e0'); sk.addColorStop(1, '#e6eef4'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
    const r = TX.rng(11);
    for (let i = 0; i < 18; i++) { const bw = 50 + r() * 90, bh = 120 + r() * 260, x = r() * w; g.fillStyle = `hsl(210,${8 + r() * 10}%,${55 + r() * 20}%)`; g.fillRect(x, h * .72 - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.25)'; for (let yy = h * .72 - bh + 8; yy < h * .72 - 8; yy += 14) for (let xx = x + 5; xx < x + bw - 8; xx += 12) g.fillRect(xx, yy, 7, 8); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `hsl(${100 + r() * 30},35%,${30 + r() * 12}%)`; g.beginPath(); g.arc(r() * w, h * .7, 22 + r() * 18, 0, 7); g.fill(); }
    g.fillStyle = '#6d6f72'; g.fillRect(0, h * .72, w, h * .28); g.fillStyle = '#f2f2ea'; for (let x = 0; x < w; x += 80) g.fillRect(x, h * .86, 44, 5);
  });
}
function menuTex() {
  return TX.canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#1d1f1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4ead6'; g.font = '900 34px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 44);
    g.font = '700 20px "Noto Sans KR",sans-serif'; g.textAlign = 'left';
    [['아메리카노', '4,500'], ['카페라떼', '5,000'], ['판교 크림라떼', '6,000'], ['콜드브루', '5,500'], ['말차라떼', '5,800'], ['크루아상', '4,200']].forEach(([a, b], i) => { const x = i < 3 ? 30 : 270, y = 92 + (i % 3) * 52; g.fillText(a, x, y); g.textAlign = 'right'; g.fillText(b, x + 210, y); g.textAlign = 'left'; });
  });
}
function drawLed(t) {
  const g = led.g, w = led.c.width, h = led.c.height;
  // media wall: deep navy with slow bands of light sweeping across
  g.fillStyle = '#0c1a3a'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 3; k++) { const x = ((t * (38 + k * 17) + k * 300) % (w + 500)) - 250, gr = g.createLinearGradient(x - 220, 0, x + 220, 0); gr.addColorStop(0, 'rgba(60,110,220,0)'); gr.addColorStop(.5, ['rgba(70,130,240,.5)', 'rgba(183,226,58,.28)', 'rgba(255,255,255,.2)'][k]); gr.addColorStop(1, 'rgba(60,110,220,0)'); g.fillStyle = gr; g.fillRect(x - 220, 0, 440, h); }
  g.globalAlpha = .35; g.strokeStyle = '#fff'; g.lineWidth = 2;
  for (let k = 0; k < 6; k++) { g.beginPath(); for (let x = 0; x <= w; x += 16) { const y = h * .5 + Math.sin(x * .012 + t * 1.3 + k * .9) * (30 + k * 9) + Math.sin(x * .03 - t * 2 + k) * 8; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '400 46px "Black Han Sans",sans-serif'; g.fillText(name, w / 2, h * .46);
  g.font = '700 18px "Noto Sans KR",sans-serif'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('Welcome to Pangyo Techno Valley', w / 2, h * .66);
  led.t.needsUpdate = true;
}

/* ---------------- building the room ---------------- */
function add(o) { room.add(o); return o; }
function box(w, h, d, m, x, y, z, col = true) { const o = add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z)); if (col) cols.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); return o; }
function cyl(r, h, m, x, y, z, col = true, seg = 24) { const o = add(mesh(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z)); if (col) cols.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r }); return o; }
function plane(w, h, m, x, y, z, ry = 0, rx = 0) { const g = new THREE.PlaneGeometry(w, h); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return add(mesh(g, m, x, y, z, false, true)); }
function person(clip, x, z, ry, walk, who) {
  const g = ACT.person(who || (kind === 'cafe' ? 'casual' : 'office'), clip); g.position.set(x, 0, z); g.rotation.y = ry; add(g);
  people.push({ g, walk, dir: 1, ry }); return g;
}
// one of the models at (x, y, z) turned by ry, with a collider round its footprint (pad metres wider) unless pad is null
function model(k, x, y, z, ry = 0, s = 1, pad = .05) {
  const p = MD[k]; if (!p) return null;
  const o = add(new THREE.Mesh(p.geo, p.mat)); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true;
  if (pad !== null) { o.updateMatrixWorld(); _b.setFromObject(o); cols.push({ x0: _b.min.x - pad, x1: _b.max.x + pad, z0: _b.min.z - pad, z1: _b.max.z + pad }); }
  return o;
}
// a lounge sofa facing local -z (turned by ry). The model's front is +x: a quarter turn more
function sofa(x, z, ry, m) {
  if (model('sofa', x, 0, z, ry + Math.PI / 2)) return;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  g.add(mesh(new THREE.BoxGeometry(3.2, .42, 1), m, 0, .3, 0)); g.add(mesh(new THREE.BoxGeometry(3.2, .55, .25), m, 0, .7, .4));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.25, .55, 1), m, s * 1.6, .45, 0));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(.98, .12, .8), m, -1.05 + i * 1.05, .57, -.05));
  add(g); const ex = Math.abs(Math.sin(ry)) > .5; cols.push(ex ? { x0: x - .55, x1: x + .55, z0: z - 1.7, z1: z + 1.7 } : { x0: x - 1.7, x1: x + 1.7, z0: z - .55, z1: z + .55 });
}
function plant(x, z, s = 1) { const p = mallPlanter(); p.position.set(x, 0, z); p.scale.setScalar(s); add(p); cols.push({ x0: x - .8 * s, x1: x + .8 * s, z0: z - .8 * s, z1: z + .8 * s }); }

function shell(floorM, wallL, wallR, wallB) {
  plane(W, DP, floorM, 0, .001, -DP / 2, 0, -Math.PI / 2).material.map.repeat.set(W / 4.8, DP / 4.8);
  const c = plane(W, DP, M.ceil, 0, H, -DP / 2, 0, Math.PI / 2); M.ceil.map.repeat.set(W / 3, DP / 3); M.ceil.emissiveMap.repeat.set(W / 3, DP / 3);
  const l = plane(DP, H, wallL, -W / 2, H / 2, -DP / 2, Math.PI / 2); if (wallL.map) wallL.map.repeat.set(DP / 2, 1);
  const r = plane(DP, H, wallR, W / 2, H / 2, -DP / 2, -Math.PI / 2); if (wallR.map) wallR.map.repeat.set(DP / 3, H / 3);
  if (wallB) plane(W, H, wallB, 0, H / 2, -DP, 0);
  box(W + 2, .5, .6, M.stone, 0, H + .25, 0, false);
  // outside: sidewalk, street backdrop, stone band and building name above the canopy
  plane(80, 24, M.pave, 0, -.002, 12, 0, -Math.PI / 2);
  const st = plane(120, 50, M.street, 0, 20, 24); st.receiveShadow = false;
  box(W + 2, 4, .8, M.stone, 0, H + 2.5, 0, false); box(W + 2, 6, .8, M.dark, 0, H + 7.5, -.1, false);
  const sg = labelMesh(name, Math.min(W * .6, 12), 1.8, kind === 'cafe' ? '#2f4a3a' : '#16212e', '#ffffff', null, true); sg.position.set(0, H + 2.5, .45); add(sg);
  // glass facade with a doorway in the middle
  for (const [a, b] of [[-W / 2, -2.4], [2.4, W / 2]]) { const g = plane(b - a, H, M.glass, (a + b) / 2, H / 2, 0); g.renderOrder = 3; g.castShadow = false; }
  { const g = plane(4.8, H - 3.1, M.glass, 0, 3.1 + (H - 3.1) / 2, 0); g.renderOrder = 3; }
  for (let x = -W / 2; x <= W / 2 + .01; x += 2.6) if (Math.abs(x) > 2.3 || Math.abs(x) < .1) add(mesh(new THREE.BoxGeometry(.1, Math.abs(x) < .1 ? H - 3.1 : H, .16), M.dark, x, Math.abs(x) < .1 ? 3.1 + (H - 3.1) / 2 : H / 2, 0, false));
  box(5, .16, .2, M.dark, 0, 3.1, 0, false); for (const s of [-1, 1]) box(.22, 3.1, .3, M.dark, s * 2.45, 1.55, 0, false);
  box(8, .3, 3.2, M.white, 0, 3.9, 1.6, false); box(7.8, .04, 3, M.glow, 0, 3.74, 1.6, false);
  for (const x of [-W / 2 - .2, W / 2 + .2]) box(.6, H + 3, .9, M.stone, x, (H + 3) / 2, 0, false);
  // sliding doors
  doors = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 1.2, 0, .06);
    const gl = mesh(new THREE.PlaneGeometry(2.3, 3), M.glass, 0, 1.5, 0, false, false); gl.renderOrder = 4; p.add(gl);
    for (const xx of [-1.15, 1.15]) p.add(mesh(new THREE.BoxGeometry(.06, 3, .06), M.steel, xx, 1.5, 0, false));
    p.add(mesh(new THREE.BoxGeometry(2.3, .06, .06), M.steel, 0, 3, 0, false)); p.add(mesh(new THREE.BoxGeometry(.04, .9, .05), M.steel, -s * .95, 1.1, .05, false));
    add(p); doors.push({ p, s });
  }
}

function office() {
  W = 26; DP = 32; H = 9;
  shell(M.stoneFloor, M.slats, M.stone, null);
  M.slats.map.repeat.set(DP / 2, 1);
  // LED media wall on the left
  const lw = plane(11, 5, M.led, -W / 2 + .2, 3.4, -9.5, Math.PI / 2); lw.material = M.led;
  box(.3, 5.4, 11.4, M.dark, -W / 2 + .02, 3.4, -9.5, false);
  // reception desk + logo wall
  box(1.2, 1.1, 5.4, M.white, 7.6, .55, -9); box(1.5, .07, 5.6, M.wood, 7.6, 1.14, -9, false); box(.02, .06, 5.2, M.glow, 6.98, .9, -9, false);
  const lg = labelMesh(name, 6, 1.4, '#efe9df', '#2a2f36', 'RECEPTION', false); lg.position.set(W / 2 - .05, 3.6, -9); lg.rotation.y = -Math.PI / 2; add(lg);
  person('idle', 8.9, -9, -Math.PI / 2, null, 'staff');
  // lounge facing the media wall
  sofa(-7, -7.6, Math.PI / 2, M.fabric); sofa(-7, -11.8, Math.PI / 2, M.fabric);
  cyl(.7, .42, M.white, -9.2, .21, -9.7); box(1.8, .02, 1.2, M.wood, -9.2, .43, -9.7, false);
  person('idle', -5.6, -14.2, -2.4);
  // sculpture on a plinth in the middle of the hall
  // (the steel ribbon, 2.3 m tall, turns slowly on a low plinth; without it a gilt knot on a tall one)
  if (MD.sculpture) { box(1.2, .45, 1.2, M.white, 0, .225, -8.5); model('sculpture', 0, .45, -8.5, .6, 1.45, null).userData.spin = .22; }
  else { box(1.6, .9, 1.6, M.white, 0, .45, -8.5); add(mesh(new THREE.TorusKnotGeometry(.55, .16, 160, 20), M.metalArt, 0, 1.75, -8.5)).userData.spin = .5; }
  // columns and pendant lights
  for (const z of [-5, -14]) for (const x of [-4.4, 4.4]) cyl(.42, H, M.white, x, H / 2, z);
  for (let i = 0; i < 6; i++) { const x = -5 + (i % 3) * 5, z = -6 - Math.floor(i / 3) * 8; add(mesh(new THREE.CylinderGeometry(.01, .01, 2.2, 4), M.dark, x, H - 1.1, z, false)); add(mesh(new THREE.SphereGeometry(.3, 20, 12), M.glow, x, H - 2.3, z, false)); }
  // speed gates across the hall, planters fill the rest
  gates = [];
  const GZ = -17.5;
  for (const x of [-4.5, -2.25, 0, 2.25, 4.5]) { box(.26, 1.05, 1.5, M.steel, x, .52, GZ); }
  for (const cx of [-3.375, -1.125, 1.125, 3.375]) {
    const fl = [];
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(cx + s * 1.0, .82, GZ); const f = mesh(new THREE.PlaneGeometry(.9, .55), M.glass, -s * .45, 0, 0, false, false); f.renderOrder = 4; p.add(f); add(p); fl.push(p); }
    const ind = add(mesh(new THREE.BoxGeometry(.18, .04, .3), M.red, cx - 1.0, 1.07, GZ + .5, false));
    gates.push({ x: cx, z: GZ, fl, k: 0, ind, open: 0 });
  }
  for (const s of [-1, 1]) { box(7.6, .9, 1, M.stone, s * 8.9, .45, GZ); for (let x = 5.6; x < 12.6; x += 1.4) { const h = add(mesh(crown(4), C.hedge, s * x, 1.15, GZ, true, true)); h.scale.setScalar(.29); }; }
  // elevator lobby at the back
  lifts = [];
  const LX = [-7.5, -2.5, 2.5, 7.5];
  const segs = [[-W / 2, -8.5], [-6.5, -3.5], [-1.5, 1.5], [3.5, 6.5], [8.5, W / 2]];
  for (const [a, b] of segs) plane(b - a, H, M.stone, (a + b) / 2, H / 2, -DP);
  for (const x of LX) {
    plane(2, H - 2.8, M.stone, x, 2.8 + (H - 2.8) / 2, -DP);
    box(2.3, .25, .3, M.steel, x, 2.85, -DP + .1, false); for (const s of [-1, 1]) box(.2, 2.8, .3, M.steel, x + s * 1.1, 1.4, -DP + .1, false);
    add(mesh(new THREE.BoxGeometry(2, 2.8, 2), M.cab, x, 1.4, -DP - 1.02, false, true));
    const nfl = labelMesh(`▲ ${Math.floor(rnd(2, 28))}F`, .8, .32, '#0d0f12', '#ffae3a', null, true); nfl.position.set(x, 3.3, -DP + .02); add(nfl);
    const pp = [];
    for (const s of [-1, 1]) { const d = add(mesh(new THREE.BoxGeometry(1, 2.7, .06), M.steel, x + s * .5, 1.35, -DP + .06, false)); pp.push({ d, s, x0: x + s * .5 }); }
    lifts.push({ x, pp, k: 0 });
  }
  person('idle', -2.5, -29.5, Math.PI); person('idle', 6.2, -27.8, Math.PI * .8);
  // people crossing the hall
  person('walk', -8, -12.8, Math.PI / 2, { a: -9, b: 9, axis: 'x', v: 1.2 });
  person('walk', 8, -23.5, -Math.PI / 2, { a: -9, b: 9, axis: 'x', v: 1.1 });
  plant(-W / 2 + 1.2, -2, 1.1); plant(W / 2 - 1.2, -2, 1.1); plant(-W / 2 + 1.2, -DP + 1.4, 1.2); plant(W / 2 - 1.2, -DP + 1.4, 1.2);
  pts[0].position.set(0, 7, -6); pts[1].position.set(0, 7, -20); pts[2].position.set(-9, 6, -10); pts[3].position.set(7, 6, -28);
  for (const p of pts) { p.color.set(0xffe9cc); p.intensity = 26; p.distance = 26; }
}

function cafe() {
  W = 18; DP = 20; H = 5;
  shell(M.woodFloor, M.plaster, M.plaster, M.brick); M.brick.map.repeat.set(W / 4, H / 2);
  // counter, display case, espresso machine, menu board
  box(10, 1.05, 1.1, M.wood, -1, .52, -16.6); box(10.2, .06, 1.3, M.white, -1, 1.08, -16.6, false);
  const dc = add(mesh(new THREE.BoxGeometry(2.4, .5, .9), M.glass, -4.2, 1.36, -16.5, false, false)); dc.renderOrder = 3;
  for (let i = 0; i < 6; i++) add(mesh(new THREE.SphereGeometry(.12, 12, 8), M.fabric2, -5.1 + i * .36, 1.2, -16.4, false));
  const mb = plane(5, 2.5, M.menu, -1, 3.2, -DP + .05); mb.receiveShadow = false;
  // the back counter along the wall, the espresso machine on it with its group heads out to the barista working it (the model's
  // front is +x: turned to +z)
  box(6, .9, .7, M.wood, 1.5, .45, -19.6); box(6.1, .05, .76, M.white, 1.5, .925, -19.6, false);
  if (!model('espresso', 2.7, .95, -19.58, -Math.PI / 2, 1, null)) { box(1.2, .7, .6, M.steel, 2.7, 1.3, -19.6, false); box(1.25, .1, .62, M.red, 2.7, 1.67, -19.6, false); }
  person('idle', -1, -17.9, 0, null, 'staff'); person('idle', 1.95, -18.7, Math.PI - .65, null, 'staff');   // turned to the machine, beside it
  person('idle', -3, -14.4, Math.PI); person('idle', -1.6, -13.4, Math.PI * .9);
  // tables with chairs and pendant bulbs
  for (const x of [-5.5, 0, 5.5]) for (const z of [-5, -10]) {
    if (x === 0 && z === -5) continue;
    // the model's two chairs face each other along z: a quarter turn puts them either side of the table along x, as the boxes are
    if (!model('cafeset', x, 0, z, Math.PI / 2)) {
      cyl(.55, .05, M.wood, x, .75, z, true); add(mesh(new THREE.CylinderGeometry(.06, .06, .72, 8), M.dark, x, .37, z));
      for (const s of [-1, 1]) { box(.45, .45, .45, M.fabric2, x + s * .9, .23, z, true); box(.45, .5, .06, M.fabric2, x + s * 1.1, .7, z, false).rotation.y = Math.PI / 2; }
    }
    add(mesh(new THREE.CylinderGeometry(.005, .005, 1.4, 4), M.dark, x, H - .7, z, false)); add(mesh(new THREE.SphereGeometry(.16, 16, 10), M.glow, x, H - 1.5, z, false));
  }
  person('idle', 5.5, -9.05, Math.PI);   // at the table's side, clear of the chairs
  plant(-W / 2 + 1, -2, .9); plant(W / 2 - 1, -2, .9); plant(W / 2 - 1, -15, .9);
  pts[0].position.set(0, 4, -5); pts[1].position.set(0, 4, -13); pts[2].position.set(-6, 4, -9); pts[3].position.set(6, 4, -9);
  for (const p of pts) { p.color.set(0xffd9a8); p.intensity = 14; p.distance = 16; }
}

/* ---------------- enter / update / leave ---------------- */
export function enter(o, rd) {
  if (room) { scene.remove(room); room.traverse(c => { if (c.isMesh && c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); }); }
  for (const p of people) p.g.userData.free?.();
  room = new THREE.Group(); scene.add(room); cols = []; people = []; gates = []; lifts = [];
  kind = o.kind; name = o.name; rider = rd;
  kind === 'cafe' ? cafe() : office();
  scene.add(rider.root); rider.root.position.set(0, 0, 4.6); rider.root.rotation.set(0, 0, 0);
  Object.assign(S, { x: .3, z: 4.6, yaw: 0, v: 0, phase: 'in', t: 0 });
  doorK = 0; doorWas = 0; joy.x = joy.y = 0;
  camP.set(S.x + .4, 2.3, S.z + 4.2); camL.set(S.x, 1.4, 0);
  if (led) drawLed(0);
}
export function leave(main) { main.add(rider.root); rider.root.rotation.set(0, 0, 0); }
export const state = S;
export const info = () => ({ kind, name });

function collide() {
  const r = .62;
  for (const c of cols) {
    const nx = clamp(S.x, c.x0, c.x1), nz = clamp(S.z, c.z0, c.z1), dx = S.x - nx, dz = S.z - nz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) { const d = Math.sqrt(d2) || .001; if (d2 < 1e-6) { S.z += .05; continue; } S.x += dx / d * (r - d); S.z += dz / d * (r - d); }
  }
  for (const p of people) { const dx = S.x - p.g.position.x, dz = S.z - p.g.position.z, d = Math.hypot(dx, dz); if (d < .9 && d > 1e-3) { S.x += dx / d * (.9 - d); S.z += dz / d * (.9 - d); } }
}
// the room going on round the rider: the doors (want 1: open), the speed gates and lifts near them, the people, the media wall
function animate(dt, T, want) {
  doorK += (want - doorK) * Math.min(1, dt * 4);
  if (want && !doorWas && sfx) { sfx.tone(1318, .22, 'sine', .035); sfx.tone(988, .3, 'sine', .03, 0, .16); } doorWas = want;
  for (const d of doors) d.p.position.x = d.s * (1.2 + smooth(doorK) * 2.2);
  for (const g of gates) {
    const near = Math.abs(S.z - g.z) < 2.6 && Math.abs(S.x - g.x) < 1.2;
    if (near && g.k < .05 && sfx) sfx.tone(1568, .08, 'sine', .03);
    g.k += ((near ? 1 : 0) - g.k) * Math.min(1, dt * 6);
    g.fl.forEach((p, i) => p.rotation.y = (i ? -1 : 1) * smooth(g.k) * 1.45);
    g.ind.material = g.k > .5 ? M.green : M.red;
  }
  for (const l of lifts) {
    const near = Math.abs(S.x - l.x) < 1.6 && S.z < -DP + 3.4;
    if (near && l.k < .05 && sfx) { sfx.tone(1046, .25, 'sine', .04); }
    l.k += ((near ? 1 : 0) - l.k) * Math.min(1, dt * 2.2);
    for (const q of l.pp) q.d.position.x = q.x0 + q.s * smooth(l.k) * .95;
  }
  for (const p of people) {
    if (p.walk) { const w = p.walk, pos = p.g.position, y = p.yw || (p.yw = { x: p.g.rotation.y, v: 0 }), to = p.dir * Math.PI / 2, on = Math.max(0, Math.cos(to - y.x)); pos.x += p.dir * w.v * on * dt; if (pos.x > w.b) { p.dir = -1; } if (pos.x < w.a) { p.dir = 1; } p.g.rotation.y = glide(y, to, 6, dt, 4); p.g.userData.gait?.(w.v * Math.max(.35, on), dt); }   // round on the spot at each end, the steps as long as the ground they cover
    else p.g.userData.mixer?.update(dt);
  }
  room.traverse(c => { if (c.userData.spin) c.rotation.y += dt * c.userData.spin; });
  ledT += dt; if (kind === 'office' && ledT > 1 / 12) { ledT = 0; drawLed(T); }
}
// a staged visit (js/coffeerun.js): the rider is put where p says ({x, z, yaw, door}); the room goes on as usual. The rider's
// pose and the camera are the caller's
export function stage(dt, T, p) {
  S.x = p.x; S.z = p.z; S.yaw = p.yaw; S.t += dt; animate(dt, T, p.door ? 1 : 0);
  rider.root.position.set(S.x, 0, S.z); rider.root.rotation.set(0, S.yaw, 0);
}
// returns 'exit' once the rider has walked back out through the doors
export function update(dt, keys, cam, T) {
  S.t += dt;
  let fwd = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + joy.y;
  let turn = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + joy.x;
  fwd = clamp(fwd, -1, 1); turn = clamp(turn, -1, 1);
  let res = null;
  if (S.phase === 'in') { fwd = S.t > .7 ? 1 : 0; turn = 0; if (S.z < -2.6) S.phase = 'free'; }
  if (S.phase === 'out') {
    let dy = Math.PI - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); turn = clamp(-dy * 2, -1, 1);
    fwd = Math.abs(dy) < .5 ? 1 : 0;
    const tx = clamp(-S.x * 1.5, -1, 1); if (S.z < -.4) S.x += tx * dt * 1.2;
    if (S.z > 4.2) res = 'exit';
  }
  S.yaw -= turn * 2.0 * dt;
  const vT = fwd > 0 ? fwd * 1.9 : fwd * .9; S.v += (vT - S.v) * Math.min(1, dt * 5);
  S.x += -Math.sin(S.yaw) * S.v * dt; S.z += -Math.cos(S.yaw) * S.v * dt;
  if (S.phase === 'free') {
    collide();
    S.x = clamp(S.x, -W / 2 + .7, W / 2 - .7); S.z = Math.max(S.z, -DP + .8);
    if (S.z > -.7) { if (Math.abs(S.x) < 1.9 && -Math.cos(S.yaw) > .25) { S.phase = 'out'; S.t = 0; } else S.z = -.7; }
  }
  // doors open as you approach them
  const want = S.phase !== 'free' || S.z > -4 && Math.abs(S.x) < 3.5 ? 1 : 0;
  animate(dt, T, want);
  // the rider (pushing the scooter)
  rider.root.position.set(S.x, 0, S.z); rider.root.rotation.set(0, S.yaw, 0);
  rider.walkPose(dt, Math.abs(S.v));
  for (const w of rider.scooter.userData.wheels) w.rotation.x -= S.v * dt / .13;
  // third-person camera, kept inside the room once you are in
  const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw);
  const want2 = _v.set(S.x - fx * 3.8 + Math.cos(S.yaw) * .3, Math.min(H - .5, 2.3), S.z - fz * 3.8);
  if (S.z < -1.2 || S.phase === 'free') { want2.x = clamp(want2.x, -W / 2 + .4, W / 2 - .4); want2.z = clamp(want2.z, -DP + .4, -.4); }
  const kk = Math.min(1, dt * 5); camP.lerp(want2, kk);
  camL.lerp(_v.set(S.x + fx * 2.6, 1.25, S.z + fz * 2.6), kk);
  cam.position.copy(camP); cam.lookAt(camL); cam.fov += (62 - cam.fov) * kk; cam.updateProjectionMatrix();
  return res;
}
