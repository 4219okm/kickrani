// Hand-built landmark cafe: scanned brick and timber (Poly Haven, CC0), real window recesses,
// a see-through storefront with a lit interior, awnings, a balcony and a roof garden.
// The geometry is merged once per material and shared by every instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js';
import { C, night, MODELS, labelMesh, crown } from './city.js';

export const CAFE_W = 11, CAFE_D = 9;          // frontage along the street, depth
const W = CAFE_W, D = CAFE_D, T = .3, FZ = D / 2; // wall thickness, front face plane (model space: front = +z)
const Y0 = .18;                                  // ground-floor level (the walk is at .16)
const H = {};
let TPL = null;

export function initHero(tex) {
  const cl = t => { const c = t.clone(); if (t.image) c.needsUpdate = true; else t.userData.clones.push(c); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
  const set = s => ({ map: cl(s.map), normalMap: cl(s.normalMap), roughnessMap: cl(s.roughnessMap) });
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, metalness: 0, ...o });
  H.brick = new THREE.MeshStandardMaterial({ ...set(tex.brick), roughness: 1, envMapIntensity: .4 });
  const wd = set(tex.planks);
  H.wood = new THREE.MeshStandardMaterial({ ...wd, color: 0xd9a878, roughness: 1, envMapIntensity: .4 });
  H.steel = std(0x1c1e21, { roughness: .5, metalness: .6, envMapIntensity: .8 });
  H.stone = std(0xcbc5b8, { roughness: .85 });
  // upper windows: a small atlas of rooms behind the glass (colour by day, lit rooms by night)
  const room = lit => (g, w, h) => {
    const r = TX.rng(4242), cw = w / 4, ch = h / 2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x = i * cw, y = j * ch, k = i + j * 4, on = [1, 0, 1, 1, 1, 1, 0, 1][k];
      if (lit) g.fillStyle = on ? ['#ffc97a', '#ffe0ae', '#ffd596', '#f6e6c8'][k % 4] : '#04060a';
      else { const gr = g.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, '#3a444e'); gr.addColorStop(1, '#1a1f25'); g.fillStyle = gr; }
      g.fillRect(x, y, cw, ch);
      if (k % 3 === 0) { // curtains drawn to the sides
        g.fillStyle = lit ? (on ? '#ffe9c4' : '#0a0c10') : '#cfc6b4';
        g.fillRect(x, y, cw * .2, ch); g.fillRect(x + cw * .8, y, cw * .2, ch);
        g.fillStyle = 'rgba(0,0,0,.18)'; for (let q = 0; q < 5; q++) { g.fillRect(x + q * cw * .04, y, 1.5, ch); g.fillRect(x + cw * .8 + q * cw * .04, y, 1.5, ch); }
      } else if (k % 3 === 1) { // blinds half down
        const bh = ch * (.3 + r() * .3); g.fillStyle = lit ? (on ? '#fff0d2' : '#0a0c10') : '#b9b6ae'; g.fillRect(x, y, cw, bh);
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let q = 0; q < bh; q += 5) g.fillRect(x, y + q, cw, 1.5);
      } else { // pendant lamp and a plant on the sill
        g.fillStyle = lit ? '#fff6dc' : '#e8d9b0'; g.beginPath(); g.arc(x + cw * .5, y + ch * .3, cw * .09, 0, 7); g.fill();
        g.fillStyle = lit ? '#1d2a16' : '#3c6a35'; g.beginPath(); g.ellipse(x + cw * .25, y + ch * .86, cw * .14, ch * .16, 0, 0, 7); g.fill();
      }
      if (!lit) { g.fillStyle = 'rgba(190,215,235,.10)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw * .7, y); g.lineTo(x + cw * .2, y + ch); g.lineTo(x, y + ch); g.fill(); }
    }
  };
  H.win = new THREE.MeshStandardMaterial({ map: TX.canvasTex(512, 256, room(false)), emissiveMap: TX.canvasTex(512, 256, room(true)), emissive: 0x8a8a8a, emissiveIntensity: .03, roughness: .08, metalness: .45, envMapIntensity: 1.5 });
  night.mats.push(H.win);
  // storefront glass: an additive mirror layer, so the interior stays visible where the reflection is dark
  H.glass = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .03, envMapIntensity: 1.2, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false });
  // interior: lit from inside (brighter after dark)
  const inner = (o, k = .9) => { const m = new THREE.MeshStandardMaterial({ roughness: .8, ...o, emissiveIntensity: .25 }); m.emissive = new THREE.Color(o.color ?? 0xffffff).multiplyScalar(k); if (o.map) { m.emissiveMap = o.map; m.emissive.setScalar(k); } m.userData.lobby = 1; night.mats.push(m); return m; };
  H.inWall = inner({ color: 0xc9b596 }, .42);
  H.inWood = inner({ map: wd.map, color: 0xd0a06c }, .45);
  H.inDark = inner({ color: 0x2a2623 }, .4);
  H.inTop = inner({ color: 0x3a3632, roughness: .35 }, .4);
  H.menu = inner({ map: TX.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#1e2a25'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1ead8'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 24);
    g.textAlign = 'left'; g.font = '11px sans-serif';
    for (let c = 0; c < 3; c++) for (let i = 0; i < 6; i++) { const x = 14 + c * 82, y = 46 + i * 13; g.fillStyle = 'rgba(241,234,216,.85)'; g.fillRect(x, y, 34 + ((i * 7 + c * 5) % 18), 3); g.fillStyle = 'rgba(232,180,90,.9)'; g.fillRect(x + 60, y, 12, 3); }
  }) }, 1);
  H.pend = new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffd08a, emissiveIntensity: 2.2, roughness: .4 });
  H.bulb = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffdca0, emissiveIntensity: 0, roughness: .4 }); H.bulb.userData.lamp = 1; night.mats.push(H.bulb);
  // awning fabric: stripes with a scalloped valance cut by alpha
  const fabric = (a, b) => { const t = TX.canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { g.fillStyle = i ? b : a; g.fillRect(i * w / 2, 0, w / 2, h * .8); g.beginPath(); g.ellipse((i + .5) * w / 2, h * .8, w / 4, h * .2, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }, { repeat: 1 }); t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .3 }); };
  H.awn = [fabric('#1f4d3d', '#efe6d0'), fabric('#8e2f2a', '#f1e7d2'), fabric('#22344f', '#ece4d2'), fabric('#2b2b2d', '#d9cdb4')];
}

/* ---------- geometry ---------- */
// world-metre UVs from position and facing, so a wall built from many boxes carries one continuous bond
function uvWorld(g, tile, turn) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny > nx && ny > nz) { u = p.getX(i); v = p.getZ(i); } else if (nx > nz) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    if (turn) uv.setXY(i, v / tile, u / tile); else uv.setXY(i, u / tile, v / tile);
  }
  return g;
}

function build() {
  const B = {};
  const put = (k, g) => { (B[k] || (B[k] = [])).push(g); return g; };
  const box = (k, w, h, d, x, y, z) => put(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const cyl = (k, r, h, x, y, z, seg = 10, r2 = r) => put(k, new THREE.CylinderGeometry(r2, r, h, seg).translate(x, y, z));
  const ball = (k, r, x, y, z) => put(k, new THREE.SphereGeometry(r, 8, 6).translate(x, y, z));
  // a face frame: wall whose outer surface is the plane axis = c, facing s. a runs along the wall, n along the outward normal
  const fbox = (F, k, wa, h, dn, a, y, n) => F.ax === 'z' ? box(k, wa, h, dn, a, y, F.c + F.s * n) : box(k, dn, h, wa, F.c + F.s * n, y, a);
  const fplane = (F, k, wa, h, a, y, n, cell) => {
    const g = new THREE.PlaneGeometry(wa, h);
    if (cell) { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (cell[0] + uv.getX(i) * .96 + .02) / 4, (cell[1] + uv.getY(i) * .96 + .02) / 2); }
    if (F.ax === 'z') { if (F.s < 0) g.rotateY(Math.PI); g.translate(a, y, F.c + F.s * n); } else { g.rotateY(F.s * Math.PI / 2); g.translate(F.c + F.s * n, y, a); }
    return put(k, g);
  };
  const wall = (F, a0, a1, y0, y1, holes = []) => {
    const seg = (b0, b1, v0, v1) => { if (b1 - b0 > .01 && v1 - v0 > .01) fbox(F, 'brick', b1 - b0, v1 - v0, T, (b0 + b1) / 2, (v0 + v1) / 2, -T / 2); };
    let a = a0;
    for (const h of holes.slice().sort((p, q) => p.a0 - q.a0)) { seg(a, h.a0, y0, y1); seg(h.a0, h.a1, y0, h.y0); seg(h.a0, h.a1, h.y1, y1); a = h.a1; }
    seg(a, a1, y0, y1);
  };
  let cellN = 0;
  const frame = (F, a0, a1, y0, y1, rec, nv, nh, fw = .07) => {
    const w = a1 - a0, h = y1 - y0, ac = (a0 + a1) / 2, yc = (y0 + y1) / 2, n = -rec + .025;
    fbox(F, 'steel', w, fw, .09, ac, y1 - fw / 2, n); fbox(F, 'steel', w, fw, .09, ac, y0 + fw / 2, n);
    fbox(F, 'steel', fw, h, .09, a0 + fw / 2, yc, n); fbox(F, 'steel', fw, h, .09, a1 - fw / 2, yc, n);
    for (let i = 1; i <= nv; i++) fbox(F, 'steel', .04, h, .06, a0 + w * i / (nv + 1), yc, n);
    for (let i = 1; i <= nh; i++) fbox(F, 'steel', w, .04, .06, ac, y0 + h * i / (nh + 1), n);
  };
  // punched window: recessed pane, steel frame, stone sill, soldier-course lintel
  const windowAt = (F, a0, a1, y0, y1, o = {}) => {
    const w = a1 - a0, ac = (a0 + a1) / 2, rec = .2;
    fplane(F, 'win', w, y1 - y0, ac, (y0 + y1) / 2, -rec, [cellN % 4, (cellN >> 2) % 2]); cellN += 3;
    frame(F, a0, a1, y0, y1, rec, o.nv ?? 0, o.nh ?? 0);
    if (o.sill !== false) fbox(F, 'stone', w + .26, .09, .22, ac, y0 - .03, -.05);
    fbox(F, 'brickV', w + .32, .25, .07, ac, y1 + .115, -.005);
    return { a0, a1, y0, y1 };
  };
  const F0 = { ax: 'z', c: FZ, s: 1 }, FB = { ax: 'z', c: -FZ, s: -1 }, FR = { ax: 'x', c: W / 2, s: 1 }, FL = { ax: 'x', c: -W / 2, s: -1 };
  const P2 = 4.45, P3 = 7.62, ROOF = 11, TOP = 11.9;   // floor lines, roof deck, parapet top
  const ST = 3.75;                                      // storefront head
  const bays = [[-4.9, -1.55], [-1.05, 1.05], [1.55, 4.9]];

  /* front wall */
  wall(F0, -W / 2, W / 2, 0, P2, bays.map(([a0, a1]) => ({ a0, a1, y0: Y0, y1: ST })));
  const w2 = [], w3 = [];
  for (const i of [0, 2]) { const [a0, a1] = bays[i], c = (a0 + a1) / 2; w2.push(windowAt(F0, a0 + .38, a1 - .38, 4.98, 7.2, { nv: 3, nh: 2 })); w3.push(windowAt(F0, c - 1.3, c - .22, 8.12, 10.38, { nh: 2 }), windowAt(F0, c + .22, c + 1.3, 8.12, 10.38, { nh: 2 })); }
  w2.push(windowAt(F0, -.88, .88, P2 + .02, 7.02, { nv: 1, nh: 1, sill: false }));   // french doors onto the balcony
  w3.push(windowAt(F0, -.62, .62, 8.12, 10.38, { nv: 1, nh: 2 }));
  wall(F0, -W / 2, W / 2, P2, P3, w2); wall(F0, -W / 2, W / 2, P3, TOP, w3);
  /* side and back walls */
  for (const F of [FR, FL]) {
    const s2 = [], s3 = [];
    for (const zc of [-1.9, 1.5]) { s2.push(windowAt(F, zc - .65, zc + .65, 5.1, 7.05, { nv: 1, nh: 1 })); s3.push(windowAt(F, zc - .65, zc + .65, 8.25, 10.2, { nv: 1, nh: 1 })); }
    wall(F, -FZ, FZ - T, 0, P2); wall(F, -FZ, FZ - T, P2, P3, s2); wall(F, -FZ, FZ - T, P3, TOP, s3);
    cyl('steel', .05, ROOF - .3, F.c + F.s * .08, (ROOF - .3) / 2 + .2, FZ - .5, 8);         // downpipe
    fbox(F, 'steel', .5, .7, .16, -2.6, 1.5, .08);                                             // meter box
  }
  wall(FB, -W / 2 + T, W / 2 - T, 0, TOP);
  // stone bands at the floor lines, corbelled brick cornice, coping
  for (const y of [P2 - .06, P3 + .06]) { fbox(F0, 'stone', W + .12, .12, .1, 0, y, 0); for (const F of [FR, FL]) fbox(F, 'stone', D + .06, .12, .1, 0, y, 0); }
  for (const [y, n] of [[ROOF - .12, .03], [ROOF, .07]]) { fbox(F0, 'brickV', W + n * 2, .12, .1, 0, y, n - .04); for (const F of [FR, FL]) fbox(F, 'brickV', D + n, .12, .1, n / 2, y, n - .04); }
  fbox(F0, 'stone', W + .16, .1, T + .12, 0, TOP + .05, -T / 2); fbox(FB, 'stone', W + .16, .1, T + .12, 0, TOP + .05, -T / 2);
  for (const F of [FR, FL]) fbox(F, 'stone', D - T * 2, .1, T + .12, 0, TOP + .05, -T / 2);

  /* storefront bays: stall riser, glazing with a transom, steel frame */
  for (const i of [0, 2]) {
    const [a0, a1] = bays[i], w = a1 - a0, ac = (a0 + a1) / 2, rec = .16, g0 = Y0 + .5, tr = 3.02;
    fbox(F0, 'steel', w, .46, .1, ac, Y0 + .23, -rec);
    fbox(F0, 'stone', w + .06, .05, .24, ac, Y0 + .485, -rec + .05);
    fplane(F0, 'glass', w, ST - g0, ac, (g0 + ST) / 2, -rec);
    frame(F0, a0, a1, g0, ST, rec, 0, 0);
    fbox(F0, 'steel', w, .06, .09, ac, tr, -rec + .025);
    for (const k of [1, 2]) fbox(F0, 'steel', .05, ST - g0, .07, a0 + w * k / 3, (g0 + ST) / 2, -rec + .025);
  }
  /* recessed entrance: timber-lined reveal, glazed double door, transom */
  {
    const RD = .95, zc = FZ - RD, hw = 1.05, dh = 2.42;
    for (const s of [-1, 1]) box('wood', .07, ST - Y0, RD - T, s * (hw - .035), (ST + Y0) / 2, FZ - T - (RD - T) / 2);
    box('wood', hw * 2, .06, RD, 0, ST - .03, FZ - RD / 2);
    cyl('pend', .09, .02, 0, ST - .07, FZ - RD / 2, 12);
    box('stone', hw * 2, .03, RD + .1, 0, Y0 + .003, FZ - RD / 2 + .05);
    const FD = { ax: 'z', c: zc, s: 1 };
    fplane(FD, 'glass', hw * 2 - .14, ST - Y0, 0, (ST + Y0) / 2, -.01);
    frame(FD, -hw + .07, hw - .07, Y0, ST, .02, 0, 0, .06);
    fbox(FD, 'steel', hw * 2 - .14, .06, .09, 0, Y0 + dh + .03, .005);
    for (const s of [-1, 1]) { // door leaves: timber stiles and rails around the glass, bar handle
      const x0 = s > 0 ? .01 : -hw + .13, x1 = s > 0 ? hw - .13 : -.01, lw = x1 - x0, lc = (x0 + x1) / 2;
      for (const x of [x0 + .055, x1 - .055]) fbox(FD, 'wood', .11, dh, .05, x, Y0 + dh / 2, .03);
      for (const [y, h] of [[Y0 + .16, .32], [Y0 + dh - .06, .12], [Y0 + 1.02, .09]]) fbox(FD, 'wood', lw - .2, h, .05, lc, y, .03);
      fbox(FD, 'steel', .03, .62, .03, s > 0 ? x0 + .15 : x1 - .15, Y0 + 1.15, .09);
    }
  }
  /* sign board with gooseneck lamps, wall lights by the door */
  fbox(F0, 'steel', 6.3, .46, .07, 0, 4, .035);
  for (const x of [-2.5, 2.5]) { fbox(F0, 'steel', .025, .025, .42, x, 4.36, .21); cyl('steel', .1, .1, x, 4.33, FZ + .42, 10, .03); ball('bulb', .045, x, 4.27, FZ + .42); }
  for (const x of [-1.3, 1.3]) { fbox(F0, 'steel', .1, .26, .1, x, 2.55, .05); ball('pend', .07, x, 2.42, FZ + .1); }

  /* awnings over the storefronts */
  for (const i of [0, 2]) {
    const [a0, a1] = bays[i], x0 = a0 - .1, x1 = a1 + .1, yT = 3.7, yB = 3.1, z0 = FZ + .03, z1 = FZ + 1.3, vh = .26, u = x => x / .5;
    const pos = [], uv = [];
    const tri = (...v) => { for (const q of v) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } };
    const A = [x0, yT, z0, u(x0), .98], Bq = [x1, yT, z0, u(x1), .98], Cq = [x1, yB, z1, u(x1), .45], Dq = [x0, yB, z1, u(x0), .45];
    tri(A, Dq, Cq, A, Cq, Bq);                                                         // slope
    tri(Dq, [x0, yB - vh, z1, u(x0), .0], [x1, yB - vh, z1, u(x1), .0], Dq, [x1, yB - vh, z1, u(x1), .0], Cq); // valance
    for (const x of [x0, x1]) tri([x, yT, z0, u(z0), .98], [x, yB, z0, u(z0), .5], [x, yB, z1, u(z1), .5]);    // cheeks
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    put('awn', g);
    for (const x of [x0 + .03, x1 - .03]) box('steel', .03, .03, z1 - z0, x, yB - .02, (z0 + z1) / 2);
    box('steel', x1 - x0, .03, .03, (x0 + x1) / 2, yB - .02, z1 - .015);
  }

  /* balcony over the entrance: stone slab, steel brackets, glass balustrade, planters */
  {
    const bw = 3.7, bd = 1.05, y = P2, zc = FZ + bd / 2;
    box('stone', bw, .14, bd, 0, y - .07, zc); box('wood', bw - .1, .025, bd - .08, 0, y + .012, zc);
    for (const x of [-1.6, 1.6]) box('steel', .07, .08, bd - .15, x, y - .18, FZ + (bd - .15) / 2);
    const FBal = { ax: 'z', c: FZ + bd - .04, s: 1 };
    for (const x of [-bw / 2 + .04, -bw / 6, bw / 6, bw / 2 - .04]) box('steel', .045, 1.05, .045, x, y + .525, FZ + bd - .04);
    box('steel', bw, .05, .06, 0, y + 1.05, FZ + bd - .04);
    fplane(FBal, 'glass', bw - .1, .86, 0, y + .5, 0);
    for (const s of [-1, 1]) { box('steel', .06, .05, bd - .04, s * (bw / 2 - .04), y + 1.05, FZ + (bd - .04) / 2); fplane({ ax: 'x', c: s * (bw / 2 - .04), s }, 'glass', bd - .1, .86, FZ + bd / 2, y + .5, 0); }
    for (const x of [-1.25, 1.25]) { box('steel', .8, .34, .3, x, y + .19, FZ + bd - .26); bush(x, y + .5, FZ + bd - .26, .2); }
  }

  /* roof: deck, pergola with string lights, planters behind the parapet, stair bulkhead, condensers */
  {
    box('roof', W - T * 2, .2, D - T * 2, 0, ROOF - .1, 0);
    box('wood', W - T * 2 - .3, .04, 4, 0, ROOF + .02, FZ - T - 2.1);
    const pz = [.4, 3.3], py = 2.4;
    for (const z of pz) { for (const x of [-4.55, -1.5, 1.5, 4.55]) box('wood', .14, py, .14, x, ROOF + py / 2, z); box('wood', 9.5, .2, .12, 0, ROOF + py + .1, z); }
    for (let x = -4.65; x <= 4.66; x += .62) box('wood', .07, .15, 3.7, x, ROOF + py + .275, (pz[0] + pz[1]) / 2);
    for (let x = -4.5; x <= 4.51; x += .5) { ball('bulb', .05, x, ROOF + py - .12 - Math.abs(Math.sin(x * 2.1)) * .08, pz[1] + .09); ball('bulb', .05, x + .25, ROOF + py - .12 - Math.abs(Math.sin(x * 1.7)) * .08, pz[0] - .09); }
    for (const x of [-3.5, 0, 3.5]) { box('planter', 2, .7, .42, x, ROOF + .37, FZ - T - .26); for (const dx of [-.6, 0, .6]) bush(x + dx, ROOF + 1.02, FZ - T - .26, .38); }
    box('dark', 2.7, 2.5, 2.9, -3.4, ROOF + 1.25, -2.6); box('wood', .95, 2.05, .05, -3.4, ROOF + 1.05, -1.13);
    for (const x of [1.6, 2.9]) box('white', 1, .85, .45, x, ROOF + .5, -3.3);
  }

  /* interior behind the storefront: exposed-brick shell, counter, seating, pendant lamps */
  {
    const zb = -.5, zi = FZ - T, yc = ST + .12, xi = W / 2 - T;
    box('inWood', xi * 2, .04, zi - zb, 0, Y0 - .02, (zi + zb) / 2);
    box('inDark', xi * 2, .08, zi - zb, 0, yc + .04, (zi + zb) / 2);
    box('inWall', xi * 2, yc - Y0, .12, 0, (yc + Y0) / 2, zb - .06);
    put('menu', new THREE.PlaneGeometry(2.6, 1.15).translate(-2.9, 2.75, zb + .02));
    for (const y of [1.75, 2.25, 2.75]) { box('inWood', 2.4, .04, .28, 1.4, y, zb + .16); for (let x = .4; x < 2.5; x += .27) box(x * 7 % 2 < 1 ? 'inTop' : 'inWall', .1, .16 + (x * 13 % 3) * .03, .1, x, y + .11 + (x * 13 % 3) * .015, zb + .16); }
    // counter with espresso machine and pastry case
    box('inWood', 3.6, 1.02, .75, -2.9, Y0 + .51, zb + 1.1); box('inTop', 3.75, .05, .85, -2.9, Y0 + 1.045, zb + 1.1);
    box('inTop', .7, .45, .5, -4.1, Y0 + 1.3, zb + 1.1); box('inWall', .9, .4, .5, -2.4, Y0 + 1.27, zb + 1.1); box('inDark', .3, .28, .3, -1.45, Y0 + 1.2, zb + 1.1);
    // window bar with stools, round tables with chairs
    box('inWood', 3, .05, .38, bays[0][0] + 1.68, Y0 + 1.02, zi - .32);
    for (const x of [-4.2, -3.2, -2.2]) { cyl('inTop', .16, .04, x, Y0 + .72, zi - .72, 10); cyl('inDark', .025, .72, x, Y0 + .36, zi - .72, 6); }
    for (const [x, z] of [[2.2, zi - 1.2], [3.9, zi - 1.6], [3, zi - 3]]) {
      cyl('inWood', .38, .04, x, Y0 + .75, z, 14); cyl('inDark', .035, .75, x, Y0 + .375, z, 6); cyl('inDark', .22, .02, x, Y0 + .01, z, 10);
      for (const s of [-1, 1]) { box('inTop', .4, .04, .4, x + s * .62, Y0 + .46, z); box('inTop', .04, .44, .4, x + s * .81, Y0 + .7, z); for (const q of [-.17, .17]) box('inDark', .03, .46, .03, x + s * .62 + q, Y0 + .23, z + q); }
    }
    for (const [x, z] of [[-3.6, 1], [-1.9, 1], [-.2, 1.6], [1.7, 1.3], [3.5, 1.9], [2.6, 3.1], [-3.2, 3.4]]) { cyl('inDark', .008, yc - 2.95, x, (yc + 2.95) / 2, z, 4); ball('pend', .085, x, 2.9, z); cyl('inDark', .16, .12, x, 2.98, z, 10, .05); }
  }

  /* forecourt: stone apron, planter and bench under the windows, potted trees, sandwich board */
  box('stone', W, .17, 1.15, 0, .085, FZ + .575);
  { const [a0, a1] = bays[0], ac = (a0 + a1) / 2; box('wood', 3, .5, .44, ac, .42, FZ + .32); box('dark', 2.9, .04, .36, ac, .66, FZ + .32); for (const dx of [-1.2, -.6, 0, .6, 1.2]) bush(ac + dx, .9, FZ + .32, .25); }
  model('bench', new THREE.Matrix4().compose(new THREE.Vector3(3.4, .17, FZ + .34), new THREE.Quaternion(), new THREE.Vector3(1.3, 1.3, 1.3)));
  for (const s of [-1, 1]) model('potted', new THREE.Matrix4().compose(new THREE.Vector3(s * 1.42, .17, FZ + .5), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * 1.3), new THREE.Vector3(1.75, 1.75, 1.75)));
  for (const s of [-1, 1]) put('wood', new THREE.BoxGeometry(.52, .86, .03).rotateX(-s * .2).translate(-2.3, .6, FZ + 1 + s * .09));
  put('pool', new THREE.PlaneGeometry(4.2, 2.6).rotateX(-Math.PI / 2).translate(0, .2, FZ + 1.3));

  function bush(x, y, z, s) { const g = crown(7).clone(); g.scale(s, s * .8, s); g.translate(x, y, z); put('hedge', g); }
  // scanned props are folded into the same merged meshes, keyed by their own material
  function model(k, mtx) { if (!MODELS[k]) return; for (const p of MODELS[k]) { const key = 'm:' + p.mat.uuid; MATS[key] = { mat: p.mat, cast: true, recv: !p.leaf }; put(key, p.geo.clone().applyMatrix4(mtx)); } }

  /* merge */
  for (const g of B.brick) uvWorld(g, 1.6); for (const g of B.brickV) uvWorld(g, 1.6, true);
  B.brick.push(...B.brickV); delete B.brickV;
  for (const k of ['wood', 'inWood']) for (const g of B[k]) uvWorld(g, 1);
  const out = [];
  for (const k in B) {
    const def = MATS[k]; if (!def) { console.warn('hero: no material for', k); continue; }
    const gs = B[k].map(g => { const o = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(a)) o.deleteAttribute(a); return o; });
    const geo = mergeGeometries(gs); geo.userData.shared = 1; geo.computeBoundingSphere();
    out.push({ key: k, geo, ...def });
  }
  return out;
}
const MATS = {};
function mats() {
  Object.assign(MATS, {
    brick: { mat: H.brick, cast: true, recv: true }, stone: { mat: H.stone, cast: true, recv: true }, steel: { mat: H.steel, cast: false, recv: true },
    wood: { mat: H.wood, cast: true, recv: true }, win: { mat: H.win, cast: false, recv: false }, glass: { mat: H.glass, cast: false, recv: false },
    awn: { mat: null, cast: true, recv: true }, roof: { mat: C.roof, cast: false, recv: true }, dark: { mat: C.roofDark, cast: true, recv: true },
    white: { mat: C.white, cast: false, recv: true }, planter: { mat: C.planter, cast: false, recv: true }, hedge: { mat: C.hedge, cast: true, recv: false },
    inWall: { mat: H.inWall, cast: false, recv: true }, inWood: { mat: H.inWood, cast: false, recv: true }, inDark: { mat: H.inDark, cast: false, recv: true },
    inTop: { mat: H.inTop, cast: false, recv: true }, menu: { mat: H.menu, cast: false, recv: false }, pend: { mat: H.pend, cast: false, recv: false },
    bulb: { mat: H.bulb, cast: false, recv: false }, pool: { mat: C.poolMat, cast: false, recv: false }
  });
}

// side: +1 right of the road, -1 left. Returns an LOD (front turned to the road) and its length along the street.
// Beyond ~70 m only the shell is drawn: no interior, glass, lamps or potted plants.
const SHELL = new Set(['brick', 'stone', 'steel', 'win', 'awn', 'roof', 'wood', 'hedge']);
export function cafeHouse(side, name = '카페 판교') {
  if (!TPL) { mats(); TPL = build(); }
  const awn = H.awn[Math.floor(Math.random() * H.awn.length)];
  const level = keys => {
    const g = new THREE.Group(); g.userData.baked = 1; g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const p of TPL) if (!keys || keys.has(p.key)) { const m = new THREE.Mesh(p.geo, p.mat || awn); m.castShadow = p.cast && !keys; m.receiveShadow = p.recv; g.add(m); }
    const sign = labelMesh(name, 5.4, .38, '#1c1e21', '#f6ead2', null, true); sign.position.set(0, 4, FZ + .078); g.add(sign);
    return g;
  };
  const near = level(), far = level(SHELL);
  const board = labelMesh('OPEN', .4, .26, '#23262b', '#f3ead7', null, false); board.rotation.x = -.2; board.position.set(-2.3, .74, FZ + 1.105); near.add(board);
  const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, 70);
  lod.position.x = side > 0 ? 11.8 + D / 2 : -(20.8 + D / 2);
  return { g: lod, d: W };
}
export function heroStats() { if (!TPL) return null; const o = {}; let t = 0, f = 0; for (const p of TPL) { const n = p.geo.attributes.position.count / 3; o[p.key.slice(0, 8)] = n; t += n; if (SHELL.has(p.key)) f += n; } return { near: t, far: f, meshes: TPL.length, parts: o }; }
