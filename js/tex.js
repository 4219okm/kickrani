// Procedural textures drawn on canvas: facades, road markings, foliage, signs, light sprites.
import * as THREE from 'three';

let maxAniso = 8;
export function setAniso(a) { maxAniso = a; }

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (o.mip === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

// seeded random so a facade's colour, roughness and light maps line up
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

function noise(g, w, h, n, a, col = '255,255,255') {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${col},${Math.random() * a})`;
    const s = Math.random() * 2 + 1;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

/* Facade set: one tile = FLOORS x BAYS.
   kind: curtain | band | fins | punched | dark */
export const FLOOR_H = 3.8, BAY_W = 2.4, FLOORS = 4, BAYS = 4;
export function facade(kind, seed, tint) {
  const W = 512, H = 512, r = rng(seed);
  const bw = W / BAYS, fh = H / FLOORS;
  const glassCols = {
    curtain: ['#3c5a72', '#2f4d66', '#46657d', '#36536b'],
    band: ['#2c4458', '#34506a', '#28405a'],
    fins: ['#43596b', '#3b5162', '#4b6274'],
    punched: ['#2a3a48', '#33475a'],
    dark: ['#1b242d', '#222d38', '#1e2933'],
    green: ['#2f5650', '#36615a', '#2a4c47']
  }[kind];
  const frame = { curtain: '#c9d0d6', band: '#d9dcdf', fins: '#eef0f0', punched: '#d8d2c6', dark: '#5a6068', green: '#c4ccc8' }[kind];
  const lit = [];
  for (let i = 0; i < FLOORS * BAYS * 2; i++) lit.push(r());
  const paneInfo = (fx, fy, sub) => lit[(fy * BAYS + fx) * 2 + sub];

  const draw = (mode) => (g) => {
    // mode: color | rough | metal | emit
    const bg = { color: frame, rough: '#8a8a8a', metal: '#707070', emit: '#000' }[mode];
    const rw = rng(seed * 7 + 3);   // weathering: its own sequence, the same in every mode
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (mode === 'color') noise(g, W, H, 2500, .05, '0,0,0');
    for (let fy = 0; fy < FLOORS; fy++) for (let fx = 0; fx < BAYS; fx++) {
      const x0 = fx * bw, y0 = fy * fh;
      // slab / spandrel band
      const slab = kind === 'band' ? fh * .32 : kind === 'punched' ? fh * .38 : fh * .12;
      const side = kind === 'punched' ? bw * .2 : kind === 'fins' ? bw * .12 : bw * .035;
      const gx = x0 + side, gy = y0 + slab * .5, gw = bw - side * 2, gh = fh - slab;
      if (mode === 'color') {
        if (kind === 'band' || kind === 'curtain' || kind === 'dark' || kind === 'green') {
          g.fillStyle = kind === 'band' ? '#e8eaec' : '#3a4048';
          g.fillRect(x0, y0 + fh - slab * .5, bw, slab);
          if (kind !== 'band') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0, y0 + fh - slab * .5, bw, 2); }
        }
        // glass with sky-ish gradient (actual reflections come from the environment map)
        const base = glassCols[Math.floor(paneInfo(fx, fy, 0) * glassCols.length)];
        const gr = g.createLinearGradient(gx, gy, gx + gw * .3, gy + gh);
        gr.addColorStop(0, tint || base); gr.addColorStop(1, '#141c24');
        g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
        // interior hints: blinds, ceiling, desks
        const v = paneInfo(fx, fy, 1);
        if (v < .35) { g.fillStyle = 'rgba(225,228,224,.35)'; g.fillRect(gx, gy, gw, gh * (.25 + v)); for (let k = 0; k < gh * (.25 + v); k += 4) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(gx, gy + k, gw, 1); } }
        else if (v < .55) { g.fillStyle = 'rgba(30,30,30,.25)'; g.fillRect(gx, gy + gh * .7, gw, gh * .3); }
        // mullions
        g.fillStyle = frame;
        const mull = kind === 'fins' ? 2 : 3;
        for (let k = 1; k < mull; k++) g.fillRect(gx + gw * k / mull - 1.5, gy, 3, gh);
        g.fillRect(gx, gy + gh * .78, gw, 2);
        if (kind === 'fins') { g.fillStyle = '#f6f7f7'; g.fillRect(x0, y0, side, fh); g.fillRect(x0 + bw - side, y0, side, fh); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0 + side, y0, 3, fh); }
        // years of weather: no two panels quite the same tone, dust settled along the bottom of the glass
        g.fillStyle = rw() < .5 ? `rgba(0,0,0,${(rw() * .07).toFixed(3)})` : `rgba(255,255,255,${(rw() * .04).toFixed(3)})`; g.fillRect(x0, y0, bw, fh);
        const du = g.createLinearGradient(0, gy + gh * .72, 0, gy + gh); du.addColorStop(0, 'rgba(176,170,152,0)'); du.addColorStop(1, `rgba(176,170,152,${(.06 + rw() * .1).toFixed(3)})`);
        g.fillStyle = du; g.fillRect(gx, gy + gh * .72, gw, gh * .28);
      } else if (mode === 'rough') {
        // glass: very smooth, but not every pane equally clean
        const mull = kind === 'fins' ? 2 : 3;
        for (let k = 0; k < mull; k++) { const v = Math.round(12 + rw() * rw() * 46); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(gx + gw * k / mull, gy, gw / mull + 1, gh); }
        g.fillStyle = 'rgba(80,80,80,.25)'; g.fillRect(gx, gy, gw, gh * .05);
        const du = g.createLinearGradient(0, gy + gh * .72, 0, gy + gh); du.addColorStop(0, 'rgba(120,120,120,0)'); du.addColorStop(1, 'rgba(120,120,120,.3)');
        g.fillStyle = du; g.fillRect(gx, gy + gh * .72, gw, gh * .28);
      } else if (mode === 'metal') {
        g.fillStyle = '#e8e8e8'; g.fillRect(gx, gy, gw, gh);   // glass: reflective
        g.fillStyle = bg; for (let k = 1; k < 3; k++) g.fillRect(gx + gw * k / 3 - 1.5, gy, 3, gh);
      } else if (mode === 'emit') {
        const v = paneInfo(fx, fy, 0);
        if (v < .55) {
          const warm = paneInfo(fx, fy, 1) < .6;
          const gr = g.createLinearGradient(0, gy, 0, gy + gh);
          gr.addColorStop(0, warm ? '#ffe7b0' : '#d9ecff'); gr.addColorStop(.25, warm ? '#c79a55' : '#8fb2d6'); gr.addColorStop(1, warm ? '#5a4020' : '#33506e');
          g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
          // ceiling light strips
          g.fillStyle = warm ? '#fff3d6' : '#f1f7ff';
          for (let k = 0; k < 3; k++) g.fillRect(gx + 4 + k * gw / 3, gy + 3, gw / 3 - 10, 3);
          // silhouettes / furniture
          g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(gx, gy + gh * .72, gw, gh * .28);
          if (paneInfo(fx, fy, 1) < .3) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(gx + gw * .4, gy + gh * .45, gw * .08, gh * .3); g.beginPath(); g.arc(gx + gw * .44, gy + gh * .42, gw * .045, 0, 7); g.fill(); }
        }
      }
    }
    // rain leaves runs below every ledge: dark on the pale bands, pale and dusty down the glass
    if (mode === 'color' || mode === 'rough') {
      const slab = kind === 'band' ? fh * .32 : kind === 'punched' ? fh * .38 : fh * .12, heavy = kind === 'band' || kind === 'punched';
      for (let i = 0; i < (heavy ? 150 : 90); i++) {
        const fy = Math.floor(rw() * FLOORS), x = rw() * W, onBand = heavy && rw() < .5, len = (onBand ? slab * (.4 + rw() * .6) : 10 + rw() * rw() * 70), wd = 1 + rw() * 2.2, a = .05 + rw() * .13;
        const y = onBand ? fy * fh + fh - slab * .5 : fy * fh + slab * .5;
        const gr = g.createLinearGradient(0, y, 0, y + len), c = mode === 'rough' ? '150,150,150' : onBand ? '58,50,40' : '188,182,164';
        gr.addColorStop(0, `rgba(${c},${a.toFixed(3)})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(x, y, wd, len); if (y + len > H) g.fillRect(x, y - H, wd, len);
      }
    }
  };
  const mk = (m, lin) => { const t = canvasTex(W, H, draw(m), { repeat: 1, linear: lin }); return t; };
  return { map: mk('color'), roughnessMap: mk('rough', 1), metalnessMap: mk('metal', 1), emissiveMap: mk('emit'), normalMap: facadeNormal(kind) };
}
// The glass of a real wall is never one flat sheet: each pane sits at its own slight tilt and bows a little, so the sky
// in it breaks into pieces that do not line up. Frames stand proud of the glass. One map per kind of wall.
const FNORMAL = {};
function facadeNormal(kind) {
  if (FNORMAL[kind]) return FNORMAL[kind];
  const W = 512, H = 512, bw = W / BAYS, fh = H / FLOORS, r = rng(9001 + kind.length * 131 + kind.charCodeAt(0));
  return FNORMAL[kind] = canvasTex(W, H, g => {
    const im = g.createImageData(W, H), d = im.data;
    for (let i = 0; i < W * H; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
    const put = (x, y, nx, ny) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = 128 + 127 * nx; d[i + 1] = 128 + 127 * ny; d[i + 2] = 255 * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); };
    const rect = (x0, y0, x1, y1, f) => { for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) f(x, y); };
    for (let fy = 0; fy < FLOORS; fy++) for (let fx = 0; fx < BAYS; fx++) {
      const x0 = fx * bw, y0 = fy * fh;
      const slab = kind === 'band' ? fh * .32 : kind === 'punched' ? fh * .38 : fh * .12;
      const side = kind === 'punched' ? bw * .2 : kind === 'fins' ? bw * .12 : bw * .035;
      const gx = x0 + side, gy = y0 + slab * .5, gw = bw - side * 2, gh = fh - slab, mull = kind === 'fins' ? 2 : 3, sp = gy + gh * .78;
      for (let k = 0; k < mull; k++) for (const [ya, yb] of [[gy, sp], [sp, gy + gh]]) {
        const xa = gx + gw * k / mull, xb = gx + gw * (k + 1) / mull, tx = (r() - .5) * .07, ty = (r() - .5) * .07, bow = .02 + r() * .035;
        rect(xa, ya, xb, yb, (x, y) => put(x, y, tx + bow * (2 * (x - xa) / (xb - xa) - 1), ty + bow * (1 - 2 * (y - ya) / (yb - ya))));
      }
      // edges of the frame around the glass, the bars between panes and the rail across: light catches them
      const E = .42;
      rect(gx, gy, gx + 2, gy + gh, (x, y) => put(x, y, E, 0)); rect(gx + gw - 2, gy, gx + gw, gy + gh, (x, y) => put(x, y, -E, 0));
      rect(gx, gy, gx + gw, gy + 2, (x, y) => put(x, y, 0, -E)); rect(gx, gy + gh - 2, gx + gw, gy + gh, (x, y) => put(x, y, 0, E));
      for (let k = 1; k < mull; k++) { const mx = gx + gw * k / mull; rect(mx - 2, gy, mx - 1, gy + gh, (x, y) => put(x, y, -E, 0)); rect(mx + 1, gy, mx + 2, gy + gh, (x, y) => put(x, y, E, 0)); rect(mx - 1, gy, mx + 1, gy + gh, (x, y) => put(x, y, 0, 0)); }
      rect(gx, sp - 1, gx + gw, sp, (x, y) => put(x, y, 0, E)); rect(gx, sp, gx + gw, sp + 1, (x, y) => put(x, y, 0, 0)); rect(gx, sp + 1, gx + gw, sp + 2, (x, y) => put(x, y, 0, -E));
    }
    g.putImageData(im, 0, 0);
  }, { repeat: 1, linear: 1 });
}

// Road markings for the full carriageway (-13.5 .. 4.5 = 18 m wide), tile 12 m long
export const ROAD_L = -13.5, ROAD_W = 18, MARK_TILE = 12;
export function roadMarkings() {
  const P = 40, W = ROAD_W * P, H = MARK_TILE * P;
  const xm = x => (x - ROAD_L) * P;
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    const line = (x, w, col, dash) => {
      g.fillStyle = col;
      if (dash) g.fillRect(xm(x) - w * P / 2, H * .25, w * P, H * .5); else g.fillRect(xm(x) - w * P / 2, 0, w * P, H);
    };
    // worn paint: draw then knock out speckles
    for (const x of [-10.5, -7.5, -1.5, 1.5]) line(x, .15, 'rgba(242,242,236,.92)', 1);
    for (const x of [-13.32, -13.02, 3.98, 4.28]) line(x, .11, 'rgba(236,170,38,.93)');   // no stopping at the kerb: two yellow lines
    line(-4.68, .15, 'rgba(244,176,28,.95)'); line(-4.32, .15, 'rgba(244,176,28,.95)');
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .6})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    g.globalCompositeOperation = 'source-over';
  }, { repeat: 1 });
}

// subtle tyre tracks / oil darkening layered on asphalt
export function roadGrime() {
  const P = 24, W = ROAD_W * P, H = 24 * P;
  const xm = x => (x - ROAD_L) * P;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (const x of [-12, -9, -6, -3, 0, 3]) for (const o of [-.8, .8]) {
      const gr = g.createLinearGradient(xm(x + o) - 14, 0, xm(x + o) + 14, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(xm(x + o) - 14, 0, 28, H);
    }
    // what drips from engines: a soft darker band down the middle of each lane, spots of oil in it, drawn out along the way
    for (const x of [-10.5, -7.5, -4.5, -1.5, 1.5]) { const c = xm(x), gr = g.createLinearGradient(c - 12, 0, c + 12, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.07)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(c - 12, 0, 24, H); }
    for (let i = 0; i < 26; i++) {
      const x = xm(pickC(Math.random, [-10.5, -7.5, -4.5, -1.5, 1.5]) + (Math.random() - .5) * .9), y = Math.random() * H, q = 3 + Math.random() * 7; g.save(); g.translate(x, y); g.scale(1, 1.4 + Math.random() * 2.2);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, q); gr.addColorStop(0, `rgba(0,0,0,${.08 + Math.random() * .14})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-q, -q, q * 2, q * 2); g.restore();
    }
    for (let i = 0; i < 5; i++) { // hair cracks, wandering across or along, some sealed with tar
      const along = Math.random() < .5; g.strokeStyle = `rgba(0,0,0,${.16 + Math.random() * .16})`; g.lineWidth = 1 + Math.random() * 1.2; g.beginPath(); g.lineJoin = 'round';
      let x = Math.random() * W, y = Math.random() * H * .7, a = along ? 1.57 : (Math.random() < .5 ? 0 : 3.14); g.moveTo(x, y);
      for (let k = 0; k < 34; k++) { const b = a + (Math.random() - .5) * 1.7; x += Math.cos(b) * 7; y += Math.sin(b) * 7; a += (Math.random() - .5) * .22; g.lineTo(x, y); }
      g.stroke();
    }
  }, { repeat: 1 });
}

export function zebra() {
  const P = 32, W = ROAD_W * P, H = 6 * P;
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(240,240,236,.93)';
    for (let x = 10; x < W - 20; x += 32) g.fillRect(x, 26, 18, H - 52);
    g.fillRect(0, 0, W, 10);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .7})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  });
}

export function diamond() {
  return canvasTex(128, 320, (g, w, h) => {
    g.strokeStyle = 'rgba(240,240,236,.9)'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w - 12, h / 2); g.lineTo(w / 2, h - 10); g.lineTo(12, h / 2); g.closePath(); g.stroke();
  });
}

export function arrow() {
  return canvasTex(128, 320, (g, w, h) => {
    g.fillStyle = 'rgba(240,240,236,.9)';
    g.fillRect(w / 2 - 9, h * .35, 18, h * .6);
    g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 20, h * .38); g.lineTo(20, h * .38); g.closePath(); g.fill();
  });
}

// alpha leaf cluster for card trees (zelkova / ginkgo look)
export function leaves(seed, hue) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), .6) * w * .46;
      const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * .9;
      const l = 30 + r() * 30 - d / w * 30;
      g.fillStyle = `hsl(${hue + r() * 22 - 11},${45 + r() * 25}%,${l}%)`;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28);
      g.beginPath(); g.ellipse(0, 0, 9 + r() * 7, 4 + r() * 3, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-8, -.5, 16, 1);
      g.restore();
    }
  }, { mip: true });
}

/* A cut-out picture (plants, fallen leaves) drawn on clear canvas. A canvas keeps black under its clear pixels, and the
   smaller copies of a picture that are used at a distance blend every shape with that black: plants would turn dark as
   they recede. So the colour at the rim of each shape is spread out under the clear part first. */
export function cutout(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, n = w * h, known = new Uint8Array(n);
  let todo = [], sr = 0, sg = 0, sb = 0, sn = 0;
  for (let i = 0; i < n; i++) { if (d[i * 4 + 3] > 12) { known[i] = 1; sr += d[i * 4]; sg += d[i * 4 + 1]; sb += d[i * 4 + 2]; sn++; } else todo.push(i); }
  for (let pass = 0; pass < 24 && todo.length; pass++) {
    const rest = [], got = [];
    for (const i of todo) {
      const x = i % w; let r = 0, gg = 0, b = 0, k = 0, j;
      if (x > 0 && known[j = i - 1]) { r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; k++; }
      if (x < w - 1 && known[j = i + 1]) { r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; k++; }
      if (i >= w && known[j = i - w]) { r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; k++; }
      if (i < n - w && known[j = i + w]) { r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; k++; }
      if (k) got.push(i, r / k, gg / k, b / k); else rest.push(i);
    }
    for (let q = 0; q < got.length; q += 4) { const i = got[q]; d[i * 4] = got[q + 1]; d[i * 4 + 1] = got[q + 2]; d[i * 4 + 2] = got[q + 3]; known[i] = 1; }
    todo = rest;
  }
  sn = sn || 1; for (const i of todo) { d[i * 4] = sr / sn; d[i * 4 + 1] = sg / sn; d[i * 4 + 2] = sb / sn; }
  const out = new Uint8Array(n * 4);   // rows turned over, so the picture's top is the top of the texture as with a canvas
  for (let y = 0; y < h; y++) out.set(d.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = maxAniso; t.needsUpdate = true;
  return t;
}
/* Verge plants, one sheet of 4 x 2: four clumps of long grass, a weed in white flower, one in yellow, tall dry grass
   in seed, a low broad-leaved weed. Drawn blade by blade; each blade is dark at the root and catches light at the tip.
   The tones sit around the lawn's own (a yellowish olive), a little greener, so a clump reads as grass gone long. */
// k: drawn k times as fine. bare: the flowers without the grass about their feet (tools/props/grasscards.mjs takes the flowers
// and the weeds from here at k = 2 and stands the flowers in grass of real blades)
export function tufts(k = 1, bare = false) {
  const r = rng(4242), C = 128;
  return cutout(512 * k, 256 * k, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.scale(k, k); w /= k; h /= k;
    const blade = (x0, y0, x1, y1, wd, c0, c1) => {   // tapering and slightly bent
      const mx = (x0 + x1) / 2 + (x1 - x0) * .15, my = (y0 + y1) / 2 - (y0 - y1) * .12, gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, c0); gr.addColorStop(.35, c0); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - wd, y0); g.quadraticCurveTo(mx - wd * .6, my, x1, y1); g.quadraticCurveTo(mx + wd * .6, my, x0 + wd, y0); g.fill();
    };
    const green = (hue, lift = 0) => { const hh = hue + r() * 18 - 9, s = 32 + r() * 20, l = 21 + r() * 9 + lift; return [`hsl(${hh},${s}%,${l}%)`, `hsl(${hh - 6},${s + 4}%,${l + 18 + r() * 10}%)`]; };
    const straw = () => { const hh = 46 + r() * 10, s = 34 + r() * 14, l = 38 + r() * 12; return [`hsl(${hh},${s}%,${l}%)`, `hsl(${hh},${s}%,${l + 14}%)`]; };
    for (let cell = 0; cell < 8; cell++) {
      const ox = (cell % 4) * C, oy = Math.floor(cell / 4) * C, cx = ox + C / 2, by = oy + C - 2;
      g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, C - 4, C - 4); g.clip();
      if (cell < 4) {
        const n = 40 + cell * 4, hue = [78, 70, 86, 64][cell];
        for (let i = 0; i < n; i++) {
          const x0 = cx + (r() - .5) * 46, ht = (46 + r() * 70) * (cell === 3 ? .75 : 1), x1 = x0 + (r() - .5) * 76 * (ht / 110), c = r() < .12 ? straw() : green(hue);
          blade(x0, by, x1, by - ht, 2.6 + r() * 2.2, c[0], c[1]);
        }
      } else if (cell < 6) {
        if (!bare) for (let i = 0; i < 22; i++) { const x0 = cx + (r() - .5) * 42, ht = 34 + r() * 46, c = green(82); blade(x0, by, x0 + (r() - .5) * 52, by - ht, 2.6 + r() * 2, c[0], c[1]); }
        for (let i = 0; i < (cell === 4 ? 9 : 6); i++) {
          const x0 = cx + (r() - .5) * 30, x1 = x0 + (r() - .5) * 60, y1 = by - (62 + r() * 54);
          g.strokeStyle = `hsl(84,32%,${32 + r() * 10}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, by); g.quadraticCurveTo(x0, (by + y1) / 2, x1, y1); g.stroke();
          if (cell === 4) {
            g.fillStyle = '#f4f2ea'; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; g.beginPath(); g.ellipse(x1 + Math.cos(a) * 4.2, y1 + Math.sin(a) * 4.2, 3.4, 1.7, a, 0, 6.3); g.fill(); }
            g.fillStyle = '#e3b62a'; g.beginPath(); g.arc(x1, y1, 2.6, 0, 6.3); g.fill();
          } else {
            g.fillStyle = `hsl(${46 + r() * 6},92%,${52 + r() * 8}%)`; g.beginPath(); g.arc(x1, y1, 5.5, 0, 6.3); g.fill();
            g.fillStyle = 'hsl(40,90%,42%)'; g.beginPath(); g.arc(x1, y1, 2.4, 0, 6.3); g.fill();
          }
        }
      } else if (cell === 6) {
        for (let i = 0; i < 30; i++) {
          const x0 = cx + (r() - .5) * 30, ht = 80 + r() * 40, x1 = x0 + (r() - .5) * 64, dry = r() < .6, c = dry ? straw() : green(74, 4);
          blade(x0, by, x1, by - ht, 1.8 + r() * 1.4, c[0], c[1]);
          if (dry && r() < .6) { g.fillStyle = `hsl(${38 + r() * 10},40%,${56 + r() * 12}%)`; g.save(); g.translate(x1, by - ht); g.rotate((x1 - x0) / 80); g.beginPath(); g.ellipse(0, 4, 2.6, 9, 0, 0, 6.3); g.fill(); g.restore(); }
        }
      } else {
        for (let i = 0; i < 16; i++) {
          const a = -Math.PI * (.08 + r() * .84), len = 30 + r() * 36, x1 = cx + Math.cos(a) * len, y1 = by + Math.sin(a) * len * .8;
          g.fillStyle = `hsl(${88 + r() * 20},${32 + r() * 16}%,${28 + r() * 16}%)`; g.save(); g.translate((cx + x1) / 2, (by + y1) / 2); g.rotate(a);
          g.beginPath(); g.ellipse(0, 0, len / 2, 6 + r() * 5, 0, 0, 6.3); g.fill();
          g.strokeStyle = 'hsla(86,30%,50%,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); g.restore();
        }
      }
      g.restore();
    }
  });
}
// fallen leaves blown into a drift, with grit
export function litter(seed = 5) {
  const r = rng(seed);
  return cutout(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(${50 + r() * 40},${42 + r() * 30},${30 + r() * 20},${.2 + r() * .3})`; g.fillRect(w / 2 + (r() - .5) * w * .8, h / 2 + (r() - .5) * h * .8, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.283, d = Math.pow(r(), .7) * w * .45, len = 7 + r() * 8;
      g.save(); g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); g.rotate(r() * 6.283);
      g.fillStyle = `hsla(${[38, 28, 48, 70, 20][Math.floor(r() * 5)] + r() * 8},${40 + r() * 25}%,${26 + r() * 24}%,${.75 + r() * .25})`;
      g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, -len * .32, len / 2, 0); g.quadraticCurveTo(0, len * .32, -len / 2, 0); g.fill(); g.restore();
    }
  });
}
// leaf spray for tree crowns: dark leaves underneath, lighter ones on top, leaves pointing outwards at the edge
export function foliage(seed, hue, light = 0, sat = 0) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (const [n, l0, l1, reach] of [[1500, 10, 17, .47], [1400, 17, 27, .455], [900, 27, 40, .42]]) {
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.pow(r(), .62) * w * reach, L = l0 + r() * (l1 - l0) + light;
        const len = 17 + r() * 11, wd = 4.5 + r() * 3;
        g.save(); g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); g.rotate(a + (r() - .5) * 1.7);
        g.fillStyle = `hsl(${hue + r() * 18 - 9},${40 + sat + r() * 20}%,${L}%)`;
        g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, -wd, len / 2, 0); g.quadraticCurveTo(0, wd, -len / 2, 0); g.fill();
        if (r() < .5) { g.strokeStyle = `hsla(${hue},38%,${L + 9}%,.55)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); }
        g.restore();
      }
    }
  });
}

// smooth grey bark that flakes in patches (zelkova), with fine vertical cracks and short lenticels
export function bark() {
  const r = rng(77);
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#6a6259'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = pickC(r, ['rgba(139,128,114,.55)', 'rgba(150,112,78,.5)', 'rgba(84,78,72,.6)', 'rgba(120,116,108,.5)']);
      const x = r() * w, y = r() * h, rx = 10 + r() * 26, ry = 16 + r() * 46;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, (r() - .5) * .3, 0, 7); g.fill(); }
    }
    for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(${r() < .6 ? '34,28,24' : '176,166,152'},${.1 + r() * .3})`; g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 10 + r() * 60); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(40,32,26,${.25 + r() * .3})`; g.fillRect(r() * w, r() * h, 5 + r() * 12, 1.5); }
  }, { repeat: 1 });
}
const pickC = (r, a) => a[Math.floor(r() * a.length)];

export function label(txt, wPx, hPx, bg, fg, sub, font = '"Black Han Sans",sans-serif', border) {
  return canvasTex(wPx, hPx, (g, w, h) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = h * .05; g.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = h * (sub ? .44 : .6);
    g.font = `400 ${fs}px ${font}`;
    while (g.measureText(txt).width > w * .9 && fs > 8) { fs -= 2; g.font = `400 ${fs}px ${font}`; }
    g.fillText(txt, w / 2, sub ? h * .4 : h * .54);
    if (sub) { g.font = `700 ${h * .19}px "Noto Sans KR",sans-serif`; g.globalAlpha = .9; g.fillText(sub, w / 2, h * .77); }
  });
}

export function radial(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 256) {
  return canvasTex(size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(.25, inner.replace(/[\d.]+\)$/, '.55)')); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// a light's glow in the air: falls off like one, fast and then ever slower, with no edge to be seen (a straight ramp shows as a disc)
export function glow(rgb = '255,255,255', size = 256, pow = 3) {
  return canvasTex(size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); for (let i = 0; i <= 16; i++) gr.addColorStop(i / 16, `rgba(${rgb},${Math.pow(1 - i / 16, pow).toFixed(4)})`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// the full moon: a pale disc, its darker seas, a rim that softens
export function moon(size = 128) {
  return canvasTex(size, size, (g, w, h) => {
    const c = w / 2, r = w * .42; g.save(); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip(); g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, w, h);
    for (const [x, y, q, a] of [[-.32, -.3, .3, .34], [.02, -.34, .24, .3], [.28, -.2, .22, .32], [.42, .02, .18, .26], [-.5, .06, .3, .26], [-.2, .12, .26, .22], [.12, -.06, .2, .2], [-.1, .5, .16, .1]]) { const e = g.createRadialGradient(c + x * r, c + y * r, 0, c + x * r, c + y * r, q * r * 1.25); e.addColorStop(0, `rgba(112,116,128,${a})`); e.addColorStop(.6, `rgba(120,122,134,${a * .7})`); e.addColorStop(1, 'rgba(130,130,140,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }
    const e = g.createRadialGradient(c, c, r * .7, c, c, r); e.addColorStop(0, 'rgba(90,96,120,0)'); e.addColorStop(1, 'rgba(90,96,120,.34)'); g.fillStyle = e; g.fillRect(0, 0, w, h); g.restore();
  });
}
export function flare() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (let i = 0; i <= 16; i++) { const q = i / 16; gr.addColorStop(q, `rgba(255,${Math.round(255 - 35 * q)},${Math.round(255 - 85 * q)},${Math.pow(1 - q, 3.6).toFixed(4)})`); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const s = g.createLinearGradient(0, h / 2, w, h / 2);
    s.addColorStop(0, 'rgba(255,240,220,0)'); s.addColorStop(.5, 'rgba(255,240,220,.6)'); s.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = s; g.fillRect(0, h / 2 - 2, w, 4);
  });
}

// a bus's livery (one side, 12 m): the red express, or the line's own colours (BUSES in actors.js)
export function busSide(route, B = {}) {
  const css = x => '#' + x.toString(16).padStart(6, '0');
  const t = canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, B.top != null ? css(B.top) : '#e2283a'); gr.addColorStop(1, B.low != null ? css(B.low) : '#b8121f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f4f4'; g.fillRect(0, h * .78, w, h * .06);
    g.fillStyle = '#2a2d33'; g.fillRect(0, h * .9, w, h * .1);
    // wheel arches
    g.fillStyle = '#16171a';
    for (const x of [.17, .78]) { g.beginPath(); g.arc(w * x, h, h * .26, Math.PI, 0); g.fill(); }
    g.fillStyle = '#fff'; g.font = '700 30px "Noto Sans KR",sans-serif'; g.textAlign = 'left';
    g.fillText(B.name ? B.name + '버스' : '경기 광역급행', w * .32, h * .73);
    g.font = '400 48px "Black Han Sans",sans-serif'; g.fillText(route, w * .6, h * .73);
  });
  // advertisement strip on the lower body panel
  { const g = t.image.getContext('2d'), w = 1024, h = 256, ad = billboard(true).image; g.drawImage(ad, w * .29, h * .3, w * .44, w * .44 / 6.2); }
  return t;
}

export function busWindows() { // emissive interior strip for night
  return canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let x = 6; x < w; x += 64) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff8e6'); gr.addColorStop(1, '#7a6a50'); g.fillStyle = gr; g.fillRect(x, 4, 56, h - 8); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 10, h * .45, 14, h * .55); }
  });
}

export function ledSign(text, col = '#ffb020') {
  return canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#060606'; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.font = '400 60px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
    g.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  });
}

/* ---------- street posters: flat colour, big type, one simple shape each ---------- */
const HAN = '"Black Han Sans","Noto Sans KR",sans-serif', NOTO = '"Noto Sans KR",sans-serif';
// lines of text fitted to a width; returns the y after the last line
function fitLines(g, lines, x, y, maxW, size, lh = 1.08, font = HAN, wt = 400) {
  let fs = size; g.font = `${wt} ${fs}px ${font}`;
  const wd = Math.max(...lines.map(l => g.measureText(l).width)); if (wd > maxW) fs = Math.floor(fs * maxW / wd);
  g.font = `${wt} ${fs}px ${font}`; for (const l of lines) { y += fs * lh; g.fillText(l, x, y); } return y;
}
const POSTERS = [
  (g, w, h) => { // helmet campaign
    g.fillStyle = '#b7e23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#16171b';
    g.beginPath(); g.moveTo(w * .2, h * .36); g.bezierCurveTo(w * .2, h * .1, w * .8, h * .1, w * .8, h * .36); g.closePath(); g.fill(); g.fillRect(w * .14, h * .36, w * .72, h * .022);
    g.fillStyle = '#b7e23a'; for (const x of [.4, .5, .6]) g.fillRect(w * x - 4, h * .2, 8, h * .09);
    g.fillStyle = '#16171b'; g.textAlign = 'left'; fitLines(g, ['헬멧은', '쓰고 타자'], w * .1, h * .47, w * .8, 62);
    g.font = `700 17px ${NOTO}`; g.fillText('판교 안전 캠페인', w * .1, h * .93);
  },
  (g, w, h) => { // tech festival
    g.fillStyle = '#14275e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e5484d'; g.beginPath(); g.arc(w * .36, h * .2, w * .22, 0, 7); g.fill(); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(w * .62, h * .26, w * .17, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(w * .52, h * .16, w * .26, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'left'; fitLines(g, ['판교', '테크', '페스티벌'], w * .1, h * .4, w * .8, 60);
    g.font = `700 17px ${NOTO}`; g.fillStyle = '#c9d4f5'; g.fillText('판교역 광장', w * .1, h * .93);
  },
  (g, w, h) => { // iced americano
    g.fillStyle = '#f1e6d0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5b3a22'; g.beginPath(); g.moveTo(w * .3, h * .16); g.lineTo(w * .7, h * .16); g.lineTo(w * .64, h * .42); g.lineTo(w * .36, h * .42); g.closePath(); g.fill();
    g.fillStyle = '#2c2a28'; g.fillRect(w * .26, h * .13, w * .48, h * .03); g.fillStyle = '#c8103f'; g.save(); g.translate(w * .56, h * .15); g.rotate(.22); g.fillRect(-3, -h * .1, 6, h * .1); g.restore();
    g.fillStyle = '#3b2616'; g.textAlign = 'left'; fitLines(g, ['아이스', '아메리카노'], w * .1, h * .49, w * .8, 48);
    g.fillStyle = '#c8103f'; g.beginPath(); g.arc(w * .72, h * .82, w * .2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `400 34px ${HAN}`; g.fillText('2,000', w * .72, h * .82 + 6); g.font = `700 13px ${NOTO}`; g.fillText('원', w * .72, h * .82 + 26);
  },
  (g, w, h) => { // running crew
    g.fillStyle = '#e2572b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20, h * (.36 - i * .07)); g.lineTo(w + 20, h * (.16 - i * .07)); g.stroke(); }
    g.fillStyle = '#fff'; g.textAlign = 'left'; fitLines(g, ['주말', '러닝 크루'], w * .1, h * .44, w * .8, 64);
    g.font = `700 17px ${NOTO}`; g.fillText('화랑공원 · 토 07:00', w * .1, h * .93);
  },
  (g, w, h) => { // hiring fair
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b7e23a'; g.fillRect(w * .1, h * .12, w * .34, h * .03);
    g.fillStyle = '#16171b'; g.textAlign = 'left'; fitLines(g, ['개발자', '모십니다'], w * .1, h * .2, w * .8, 66);
    g.font = `400 150px ${HAN}`; g.fillStyle = '#16171b'; g.fillText('{ }', w * .1, h * .78);
    g.font = `700 17px ${NOTO}`; g.fillText('판교 IT 채용박람회', w * .1, h * .93);
  },
  (g, w, h) => { // station sign
    g.fillStyle = '#0f5b46'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4003b'; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, h * .26, w * .25, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h * .26, w * .25 - 8, 0, 7); g.fill();
    g.fillStyle = '#16171b'; g.textAlign = 'center'; g.font = `400 44px ${HAN}`; g.fillText('판교', w / 2, h * .26 + 16);
    g.fillStyle = '#fff'; g.textAlign = 'left'; fitLines(g, ['강남까지', '15분'], w * .1, h * .5, w * .8, 62);
    g.font = `700 17px ${NOTO}`; g.fillStyle = '#bfe3d6'; g.fillText('신분당선 · 경강선', w * .1, h * .93);
  },
  (g, w, h) => { // leave on time
    g.fillStyle = '#1b1d22'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2c230'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h * .25, w * .27, 0, 7); g.stroke(); g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, h * .25); g.lineTo(w / 2, h * .25 - w * .19); g.moveTo(w / 2, h * .25); g.lineTo(w / 2 + w * .13, h * .25); g.stroke();
    g.fillStyle = '#f2c230'; g.textAlign = 'left'; fitLines(g, ['오늘은', '칼퇴'], w * .1, h * .49, w * .8, 72);
    g.font = `700 17px ${NOTO}`; g.fillStyle = '#d7d3c6'; g.fillText('저녁이 있는 판교', w * .1, h * .93);
  },
  (g, w, h) => { // one rider only
    g.fillStyle = '#c8103f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    g.font = `400 190px ${HAN}`; g.textAlign = 'left'; g.fillText('1', w * .1, h * .4); g.font = `400 54px ${HAN}`; g.fillText('명', w * .52, h * .4);
    fitLines(g, ['킥보드는', '한 명만'], w * .1, h * .47, w * .8, 60);
    g.font = `700 17px ${NOTO}`; g.fillStyle = '#ffd9e2'; g.fillText('둘이 타면 위험해요', w * .1, h * .93);
  }
];
export const POSTER_N = POSTERS.length;
export function poster(i) { return canvasTex(256, 512, POSTERS[i % POSTERS.length]); }
// wide screen ad (2:1), also used as the strip along the bus
export function billboard(wide) {
  return canvasTex(1024, wide ? 166 : 512, (g, w, h) => {
    g.fillStyle = '#101216'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b7e23a'; g.beginPath(); g.arc(w * .84, h * .5, h * .62, 0, 7); g.fill();
    g.fillStyle = '#101216'; g.textAlign = 'center'; g.font = `400 ${Math.round(h * .5)}px ${HAN}`; g.fillText('1', w * .84, h * .68);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `400 ${Math.round(h * (wide ? .52 : .27))}px ${HAN}`; g.fillText('킥보드는 한 명만', w * .05, h * (wide ? .68 : .48));
    if (!wide) { g.font = `700 ${Math.round(h * .085)}px ${NOTO}`; g.fillStyle = '#b9bdc6'; g.fillText('헬멧 쓰고 · 인도는 천천히 · 판교 안전 캠페인', w * .05, h * .68); }
  });
}

export function rainStreak() {
  return canvasTex(16, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(200,215,230,0)'); gr.addColorStop(.7, 'rgba(210,225,240,.55)'); gr.addColorStop(1, 'rgba(230,240,255,.8)');
    g.fillStyle = gr; g.fillRect(w / 2 - 4, 0, 8, h); g.globalAlpha = .5; g.fillRect(w / 2 - 7, 0, 14, h);
  });
}
export function streak() {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h);
  });
}

export function speedLine() {
  return canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

export function stripes(a = '#ff6a1a', b = '#f4f4f4') {
  return canvasTex(256, 64, (g, w, h) => {
    for (let i = -2; i < 12; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(i * 28, 0); g.lineTo(i * 28 + 28, 0); g.lineTo(i * 28, h); g.lineTo(i * 28 - 28, h); g.fill(); }
  }, { repeat: 1 });
}

export function louver() {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#26303a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3f3f0'; g.fillRect(0, 0, w, 38);
    g.fillStyle = '#d4d6d2'; g.fillRect(0, 32, w, 6);
  }, { repeat: 1 });
}

export function manhole() {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2;
    g.fillStyle = '#3a3a3c'; g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.fill();
    g.strokeStyle = '#1f1f21'; g.lineWidth = 10; g.stroke();
    g.strokeStyle = 'rgba(90,90,92,.9)'; g.lineWidth = 5;
    for (let r = 30; r < c - 14; r += 18) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a / 16 * 6.283) * (c - 14), c + Math.sin(a / 16 * 6.283) * (c - 14)); g.stroke(); }
    g.fillStyle = '#5a5a5c'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('하수', c, c + 10);
  });
}
export function patch(seed) {
  const r = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // a trench cut and filled: straight saw cuts, a little darker than the road, its joint sealed with tar
    const x = 20 + r() * 24, y = 10 + r() * 20, u = w - x * 2, v = h - y * 2; g.fillStyle = 'rgba(22,22,25,.34)'; g.fillRect(x, y, u, v);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? 'rgba(120,120,124,.16)' : 'rgba(0,0,0,.18)'; g.fillRect(x + r() * u, y + r() * v, 2, 2); }
    g.strokeStyle = 'rgba(8,8,9,.62)'; g.lineWidth = 3.5; g.strokeRect(x, y, u, v);
  });
}
export function grate() {
  return canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0b'; for (let i = 6; i < w - 4; i += 10) g.fillRect(i, 6, 5, h - 12); });
}
