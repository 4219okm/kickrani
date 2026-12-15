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
      } else if (mode === 'rough') {
        g.fillStyle = '#121212'; g.fillRect(gx, gy, gw, gh);   // glass: very smooth
        g.fillStyle = 'rgba(80,80,80,.25)'; g.fillRect(gx, gy, gw, gh * .05);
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
  };
  const mk = (m, lin) => { const t = canvasTex(W, H, draw(m), { repeat: 1, linear: lin }); return t; };
  return { map: mk('color'), roughnessMap: mk('rough', 1), metalnessMap: mk('metal', 1), emissiveMap: mk('emit') };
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
    line(-13.3, .15, 'rgba(242,242,236,.9)'); line(4.3, .15, 'rgba(242,242,236,.9)');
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
    for (let i = 0; i < 30; i++) { // patches & oil spots
      g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`;
      g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 10 + Math.random() * 40, 6 + Math.random() * 30, Math.random() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 14; i++) { // crack-seal lines
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath();
      let x = Math.random() * W, y = Math.random() * H; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 60; y += Math.random() * 40; g.lineTo(x, y); }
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

export function flare() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.08, 'rgba(255,250,235,.9)'); gr.addColorStop(.3, 'rgba(255,230,180,.25)'); gr.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const s = g.createLinearGradient(0, h / 2, w, h / 2);
    s.addColorStop(0, 'rgba(255,240,220,0)'); s.addColorStop(.5, 'rgba(255,240,220,.6)'); s.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = s; g.fillRect(0, h / 2 - 2, w, 4);
  });
}

export function cloud(seed) {
  const r = rng(seed);
  return canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = w * (.15 + r() * .7), y = h * (.45 + (r() - .5) * .35), rad = 20 + r() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const b = 235 + r() * 20;
      gr.addColorStop(0, `rgba(${b},${b},${b + 5},.35)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
  });
}

// Gyeonggi red express bus livery (one side, 12 m)
const busAd = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'assets/img/busad.jpg' }) : null;
export function busSide(route) {
  const t = canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#e2283a'); gr.addColorStop(1, '#b8121f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f4f4'; g.fillRect(0, h * .78, w, h * .06);
    g.fillStyle = '#2a2d33'; g.fillRect(0, h * .9, w, h * .1);
    // wheel arches
    g.fillStyle = '#16171a';
    for (const x of [.17, .78]) { g.beginPath(); g.arc(w * x, h, h * .26, Math.PI, 0); g.fill(); }
    g.fillStyle = '#fff'; g.font = '700 30px "Noto Sans KR",sans-serif'; g.textAlign = 'left';
    g.fillText('경기 광역급행', w * .32, h * .73);
    g.font = '400 48px "Black Han Sans",sans-serif'; g.fillText(route, w * .6, h * .73);
  });
  // wrap advertisement on the lower body panel, painted once the picture has loaded
  const paint = () => { const g = t.image.getContext('2d'), w = 1024, h = 256, iw = busAd.naturalWidth, ih = busAd.naturalHeight, sh = iw / 6.2; g.drawImage(busAd, 0, ih * .5 - sh / 2, iw, sh, w * .29, h * .3, w * .44, w * .44 / 6.2); t.needsUpdate = true; };
  if (busAd) { if (busAd.complete && busAd.naturalWidth) paint(); else busAd.addEventListener('load', paint); }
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

export function adPanel(seed) {
  const r = rng(seed), hue = Math.floor(r() * 360);
  const lines = ['판교 IT 채용박람회', '오늘도 야근 없는 판교', '신분당선 연장 개통', '스마트 모빌리티 위크', '판교 테크 페스티벌', '커피 한 잔의 여유'];
  return canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, `hsl(${hue},70%,55%)`); gr.addColorStop(1, `hsl(${(hue + 60) % 360},70%,30%)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(w * .7, h * .35, w * .5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '400 34px "Black Han Sans",sans-serif'; g.textAlign = 'center';
    const t = lines[Math.floor(r() * lines.length)];
    const parts = t.split(' ');
    parts.forEach((p, i) => g.fillText(p, w / 2, h * .62 + i * 42));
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
    g.fillStyle = 'rgba(20,20,22,.55)'; g.beginPath();
    const n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, rr = w * (.3 + r() * .15); g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr * .8); } g.closePath(); g.fill();
    g.strokeStyle = 'rgba(10,10,10,.6)'; g.lineWidth = 3; g.stroke();
  });
}
export function grate() {
  return canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0b'; for (let i = 6; i < w - 4; i += 10) g.fillRect(i, 6, 5, h - 12); });
}
