// 길가 풀 카드(city.js C.tuft)의 그림을 Poly Haven grass_medium_02(CC0)의 진짜 풀잎으로 그린다.
//
//   node grasscards.mjs <grass_medium_02.gltf> <alpha_1k.png> <dry_diff_1k.jpg> <만들 폴더>
//
// 받는 것: polyhaven.com/a/grass_medium_02 의 1k glTF(.gltf, .bin, textures/의 diff)와 따로 받은 Alpha 1k png, dry_diff 1k jpg.
// 풀포기 수십 개를 덤불로 모아(덤불마다 크기·모양·마른 잎 비율이 다르다) 옆에서 조금 위로 본 모습을 직교 투영으로 찍는다.
// 빛은 넣지 않고 색만(뿌리 쪽과 뒤쪽 잎은 어둡게): 게임이 카드를 땅처럼 비춘다. 칸 하나를 1024²로 찍어 256²로 줄인다.
// 잡초 칸은 게임의 그림(tex.js tufts)을 두 배 곱게 그려 그대로 쓰고, 꽃 두 칸은 그 꽃(줄기와 꽃송이)을 낮은 풀 덤불 위에 얹는다.
// 만드는 것 (게임의 칸 배치 그대로, 256² 칸 4×2 = 1024×512):
//   tufts_diff.jpg     색. 잎 밖은 가까운 잎 색으로 채운다(멀리서 가장자리가 검게 번지지 않게)
//   tufts_alpha.png    잎 모양(8비트 흑백)
// 칸: 0 보통 덤불, 1 키 큰 덤불, 2 낮고 빽빽한 덤불, 3 마른 잎 섞인 덤불, 4 흰 꽃, 5 노란 꽃, 6 키 큰 마른 풀, 7 넓은 잎 잡초
import { createRequire } from 'node:module';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [GLTF, ALPHA, DRY, OUT] = process.argv.slice(2);
if (!GLTF || !ALPHA || !DRY || !OUT) { console.log('usage: node grasscards.mjs <grass_medium_02.gltf> <alpha_1k.png> <dry_diff_1k.jpg> <out dir>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const dir = path.dirname(GLTF);
// push-pull: average the colours down a pyramid (each texel weighted by wt, 0...1), then fill each texel from the level above
// (bilinear) as far as its own weight falls short of 1: the space between leaves takes the colour of the nearest leaves
function pushPull(rgb, wt, W, H) {
  const levels = [{ w: W, h: H, C: Float32Array.from(rgb, (v, i) => v * wt[Math.floor(i / 3)]), Wt: Float32Array.from(wt) }];
  while (levels[levels.length - 1].w > 1 && levels[levels.length - 1].h > 1) {
    const L = levels[levels.length - 1], w2 = L.w >> 1, h2 = L.h >> 1, C2 = new Float32Array(w2 * h2 * 3), W2 = new Float32Array(w2 * h2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const o = y * w2 + x;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const s = (y * 2 + dy) * L.w + x * 2 + dx; W2[o] += L.Wt[s]; for (let k = 0; k < 3; k++) C2[o * 3 + k] += L.C[s * 3 + k]; } }
    levels.push({ w: w2, h: h2, C: C2, Wt: W2 });
  }
  let up = null;
  for (let l = levels.length - 1; l >= 0; l--) {
    const { w, h, C, Wt } = levels[l], F = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x, wt = Wt[o], cov = Math.min(1, wt);
      for (let k = 0; k < 3; k++) { const own = wt > 1e-6 ? C[o * 3 + k] / wt : 0; let fill = own;
        if (up) { const fx = Math.min(up.w - 1, Math.max(0, (x - .5) / 2)), fy = Math.min(up.h - 1, Math.max(0, (y - .5) / 2)), x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(up.w - 1, x0 + 1), y1 = Math.min(up.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0, G = (xx, yy) => up.F[(yy * up.w + xx) * 3 + k];
          fill = (G(x0, y0) * (1 - tx) + G(x1, y0) * tx) * (1 - ty) + (G(x0, y1) * (1 - tx) + G(x1, y1) * tx) * ty; }
        F[o * 3 + k] = own * cov + fill * (1 - cov); } }
    up = { w, h, F };
  }
  return Buffer.from(up.F.map(v => Math.round(v)));
}
// the leaf photos with the black they were cut from filled in from the leaves' insides (their edge texels are darkened by it)
const al = await sharp(ALPHA).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }), AW = al.info.width, AH = al.info.height;
const inside = new Float32Array(AW * AH); for (let i = 0; i < AW * AH; i++) inside[i] = al.data[i * al.info.channels] >= 235 ? 1 : 0;   // the insides only
const filled = async f => { const d = await sharp(f).removeAlpha().resize(AW, AH).raw().toBuffer(); return sharp(pushPull(d, inside, AW, AH), { raw: { width: AW, height: AH, channels: 3 } }).jpeg({ quality: 92 }).toBuffer(); };
const MEM = { '/g/diff.jpg': await filled(path.join(dir, 'textures', 'grass_medium_02_diff_1k.jpg')), '/g/dry.jpg': await filled(DRY) };
const FILES = { '/g/grass.gltf': GLTF, '/g/grass_medium_02.bin': path.join(dir, 'grass_medium_02.bin'), '/g/alpha.png': ALPHA, '/js/tex.js': path.join(path.dirname(new URL(import.meta.url).pathname), '../../js/tex.js') };
// the bunches, in the order of the cells they go to (at: the game's cell): n clumps of the given shapes (0 the shortest ...
// 4 the tallest), scaled s[0]...s[1] (xz: how much narrower than tall), dry: the share in dried colour, r: the radius they
// spread over (m), fill: how much of the cell's height (and wide: of its width) the bunch takes (the rest of the view is above it)
const CELLS = [
  { at: 0, n: 34, kinds: [1, 2, 3, 4], s: [1.0, 1.5], dry: .1, r: .26, seed: 11 },
  { at: 1, n: 28, kinds: [3, 4, 4], s: [1.3, 1.8], dry: .08, r: .24, seed: 23 },
  { at: 2, n: 44, kinds: [0, 1, 2], s: [1.2, 1.7], dry: .06, r: .28, seed: 37 },
  { at: 3, n: 34, kinds: [1, 2, 3, 4], s: [1.0, 1.6], dry: .32, r: .26, seed: 51 },
  { at: 6, n: 22, kinds: [3, 4], s: [2.2, 3.0], dry: .72, r: .15, xz: .65, seed: 67 },
  { at: 4, n: 30, kinds: [0, 1, 2, 3], s: [1.0, 1.4], dry: .05, r: .22, fill: .62, wide: .8, seed: 79 },
  { at: 5, n: 30, kinds: [0, 1, 2, 3], s: [1.0, 1.4], dry: .05, r: .22, fill: .58, wide: .8, seed: 83 }
];
const SZ = 1024, CELL = 256;
const html = `<!DOCTYPE html><html><body style="margin:0;background:#000">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(${SZ}, ${SZ}); document.body.appendChild(R.domElement);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0x000000, 0);
const tl = new THREE.TextureLoader(), tex = async (u, srgb) => { const t = await tl.loadAsync(u); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const [diff, dry, alpha] = await Promise.all([tex('/g/diff.jpg', 1), tex('/g/dry.jpg', 1), tex('/g/alpha.png')]);
const g = await new GLTFLoader().loadAsync('/g/grass.gltf');
const shapes = []; g.scene.updateMatrixWorld(true);
g.scene.traverse(o => { if (o.isMesh) { const ge = o.geometry.clone(); ge.computeBoundingBox(); ge.translate(-(ge.boundingBox.min.x + ge.boundingBox.max.x) / 2, -ge.boundingBox.min.y, -(ge.boundingBox.min.z + ge.boundingBox.max.z) / 2); ge.computeBoundingBox(); shapes.push(ge); } });
shapes.sort((a, b) => a.boundingBox.max.y - b.boundingBox.max.y);
const U = { uH: { value: 1 }, uZ: { value: new THREE.Vector2(0, 1) } };
// colour only: the root's shade and the far side's, nothing lit (the game lights the card as it lights the ground)
const mat = (map, col) => { const m = new THREE.MeshBasicMaterial({ map, alphaMap: alpha, alphaTest: .5, side: THREE.DoubleSide, color: col });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying float vWY, vVZ;').replace('#include <project_vertex>', '#include <project_vertex>\\nvWY = ( modelMatrix * vec4( transformed, 1. ) ).y; vVZ = mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uH; uniform vec2 uZ; varying float vWY, vVZ;').replace('#include <color_fragment>', '#include <color_fragment>\\ndiffuseColor.rgb *= mix( .5, 1., smoothstep( 0., uH * .5, vWY ) ) * mix( .74, 1., smoothstep( uZ.x, uZ.y, vVZ ) );'); };
  return m; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
window.cell = c => {
  seed = c.seed; const S = new THREE.Scene(), grp = new THREE.Group(); S.add(grp);
  for (let i = 0; i < c.n; i++) {
    const k = c.kinds[Math.floor(rnd() * c.kinds.length)], q = Math.sqrt(rnd()), a = rnd() * 6.283, d = c.r * q;
    const isDry = rnd() < c.dry, v = .82 + .3 * rnd(), col = isDry ? new THREE.Color(1, .96, .86).multiplyScalar(v) : new THREE.Color(.9 + .14 * rnd(), 1, .8 + .18 * rnd()).multiplyScalar(v);
    const m = new THREE.Mesh(shapes[k], mat(isDry ? dry : diff, col));
    const s = c.s[0] + (c.s[1] - c.s[0]) * rnd() * (1.15 - .4 * q), sx = s * (c.xz || 1);
    m.scale.set(sx, s, sx); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    m.rotation.set((rnd() - .5) * .25 + Math.sin(a) * q * .3, rnd() * 6.283, (rnd() - .5) * .25 - Math.cos(a) * q * .3, 'YXZ');   // the outer ones lean out
    grp.add(m);
  }
  // seen from the side, 9 degrees from above, square on: the view fitted to the bunch, its root on the bottom edge
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10), el = 9 * Math.PI / 180;
  cam.position.set(0, Math.sin(el), Math.cos(el)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  grp.updateMatrixWorld(true); const v = new THREE.Vector3(), lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); let top = 0;
  grp.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); top = Math.max(top, v.y); v.applyMatrix4(cam.matrixWorldInverse); lo.min(v); hi.max(v); } });
  const w = Math.max(hi.x, -lo.x) / (c.wide || .9), h = (hi.y - lo.y) / (c.fill || .93);
  cam.left = -w; cam.right = w; cam.bottom = lo.y - h * .015; cam.top = cam.bottom + h; cam.near = -10; cam.far = 10; cam.updateProjectionMatrix();
  U.uH.value = top; U.uZ.value.set(lo.z, hi.z);
  R.render(S, cam); return R.domElement.toDataURL('image/png');
};
// the game's own flowers and weeds, twice as fine (rows from the bottom up, as the texture holds them)
window.drawn = async () => { const TX = await import('/js/tex.js'), t = TX.tufts(2, true), d = t.image.data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192)); return btoa(s); };
window.__ready = 1;
</script></body></html>`;

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('pageerror', e => console.log('page error', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
await p.route('http://cards.test/**', r => {
  const u = new URL(r.request().url()).pathname;
  if (u === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
  const f = FILES[u]; if (!f && !MEM[u]) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ status: 200, contentType: u.endsWith('.png') ? 'image/png' : u.endsWith('.jpg') ? 'image/jpeg' : u.endsWith('.bin') ? 'application/octet-stream' : u.endsWith('.js') ? 'text/javascript' : 'model/gltf+json', body: MEM[u] || fs.readFileSync(f) });
});
await p.goto('http://cards.test/'); await p.waitForFunction(() => window.__ready === 1, null, { timeout: 120000 });
const cells = [];
for (const c of CELLS) {
  const url = await p.evaluate(c => window.cell(c), c);
  const png = Buffer.from(url.split(',')[1], 'base64');
  cells.push(await sharp(png).resize(CELL, CELL, { kernel: 'lanczos3' }).raw().toBuffer());   // RGBA, its edges averaged with their cover
  fs.writeFileSync(path.join(OUT, `bunch${c.at}_${SZ}.png`), png);
}
const drawn = Buffer.from(await p.evaluate(() => window.drawn()), 'base64');   // 1024 x 512 RGBA, bottom row first
await b.close();
// the sheet: each cell from its bunch or from the drawn sheet; colour (each texel's own as far as leaves cover it, the rest
// filled from the nearest leaves) and shape
const W = CELL * 4, H = CELL * 2, A = new Uint8Array(W * H), RGB = new Uint8Array(W * H * 3), WT = new Float32Array(W * H);
const put = (o, r, g, b, a) => { A[o] = a; WT[o] = a >= 16 ? a / 255 : 0; RGB[o * 3] = r; RGB[o * 3 + 1] = g; RGB[o * 3 + 2] = b; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4; put(y * W + x, drawn[s], drawn[s + 1], drawn[s + 2], drawn[s + 3]); }
CELLS.forEach((c, ci) => { const buf = cells[ci], ox = (c.at % 4) * CELL, oy = Math.floor(c.at / 4) * CELL, over = c.at === 4 || c.at === 5;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    const s = (y * CELL + x) * 4, o = (oy + y) * W + ox + x;
    if (!over) { put(o, buf[s], buf[s + 1], buf[s + 2], buf[s + 3]); continue; }
    // the drawn flowers in front of the bunch
    const af = A[o] / 255, ab = buf[s + 3] / 255, a = af + ab * (1 - af), mixc = (f, g) => a > 0 ? Math.round((f * af + g * ab * (1 - af)) / a) : g;
    put(o, mixc(RGB[o * 3], buf[s]), mixc(RGB[o * 3 + 1], buf[s + 1]), mixc(RGB[o * 3 + 2], buf[s + 2]), Math.round(a * 255));
  } });
const outC = pushPull(RGB, WT, W, H);
await sharp(outC, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(OUT, 'tufts_diff.jpg'));
await sharp(Buffer.from(A), { raw: { width: W, height: H, channels: 1 } }).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'tufts_alpha.png'));
for (const f of ['tufts_diff.jpg', 'tufts_alpha.png']) console.log(f, fs.statSync(path.join(OUT, f)).size);
