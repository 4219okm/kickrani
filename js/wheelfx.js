/* What the scooter's wheels do to the ground and the air: a short ribbon of light behind the rear wheel (lime; gold on a boost),
   a glowing ring on each wheel, dust off dry ground, sparks and a dark tyre mark in a hard turn. Looks only: nothing here can be hit,
   and its dice are Math.random, never the game's seeded stream. Everything is a handful of small meshes made once and reused. */
import * as THREE from 'three';
const N = 46, STEP = .11, DUST = 90, SPK = 70;
const f = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeWheelFx(scene, { dot, rear, front, r }) {
  const add = m => { m.frustumCulled = false; scene.add(m); return m; };
  // a strip along the points where the wheel has been, newest first; its alpha is baked along its length
  const strip = (hw, mat, order) => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), c = new Float32Array(N * 8), uv = new Float32Array(N * 4), idx = [];
    for (let i = 0; i < N - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    for (let i = 0; i < N * 2; i++) { uv[i * 2] = i % 2; uv[i * 2 + 1] = .5; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = add(new THREE.Mesh(g, mat)); m.renderOrder = order; return { m, p, c, hw };
  };
  const soft = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 64, 0); for (let i = 0; i <= 16; i++) { const q = i / 8 - 1; d.addColorStop(i / 16, `rgba(255,255,255,${Math.pow(1 - q * q, 2)})`); } g.fillStyle = d; g.fillRect(0, 0, 64, 4); return new THREE.CanvasTexture(cv); })();   // fades to its edges
  const basic = o => new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o });
  const core = strip(.05, basic({ blending: THREE.AdditiveBlending }), 4), halo = strip(.24, basic({ blending: THREE.AdditiveBlending }), 3), mark = strip(.055, basic({}), 2);
  const past = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, s: 0, cut: 1 })); let n = 0, since = 0;   // s: how hard the tyre was scrubbing there
  // the ring of light in each wheel, turning: a few bright spokes smear into a disc as it speeds up
  const ringTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.translate(64, 64); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, k = .35 + .65 * Math.pow(Math.abs(Math.cos(a * 1.5)), 3); g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 47, a, a + .15); g.stroke(); g.strokeStyle = `rgba(255,255,255,${k * .28})`; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, 34, a, a + .15); g.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), ringGeo = new THREE.PlaneGeometry(r * 2.3, r * 2.3).rotateY(Math.PI / 2);
  const rings = [[front, -1], [front, 1], [rear, -1], [rear, 1]].map(([z, s]) => { const m = new THREE.Mesh(ringGeo, ringMat); m.position.set(s * .062, r, z); m.renderOrder = 3; return m; });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); under.position.set(0, .035, (rear + front) / 2); under.renderOrder = 3;
  // dust and sparks: points with a life each
  const cloud = (n, mat, attr) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-99); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const c = new Float32Array(n * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const m = add(new THREE.Points(g, mat)); return { m, p, c, v: new Float32Array(n * 3), l: new Float32Array(n), L: new Float32Array(n), n, i: 0, live: 0 }; };
  // dust drifts back toward the lens: it thins out before it gets there, or a single puff would lie over the road as a pale blot
  const dm = new THREE.PointsMaterial({ map: dot, size: .4, vertexColors: true, transparent: true, depthWrite: false }); dm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvColor.a *= smoothstep( 2.2, 4.6, - mvPosition.z );'); };
  const dust = cloud(DUST, dm), sparks = cloud(SPK, new THREE.PointsMaterial({ map: dot, size: .03, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const puff = (C, x, y, z, vx, vy, vz, life, col, a) => { const i = C.i++ % C.n, k = i * 3; C.p[k] = x; C.p[k + 1] = y; C.p[k + 2] = z; C.v[k] = vx; C.v[k + 1] = vy; C.v[k + 2] = vz; C.l[i] = C.L[i] = life; C.c.set([col[0], col[1], col[2], a], i * 4); C.a = a; };
  const fly = (C, dt, dz, g, drag, a0) => { C.live = 0; for (let i = 0; i < C.n; i++) { if (C.l[i] <= 0) continue; const k = i * 3; C.l[i] -= dt; if (C.l[i] <= 0) { C.p[k + 1] = -99; C.c[i * 4 + 3] = 0; continue; } C.live++; const q = 1 - Math.min(1, drag * dt); C.v[k] *= q; C.v[k + 1] = C.v[k + 1] * q - g * dt; C.v[k + 2] *= q; C.p[k] += C.v[k] * dt; C.p[k + 1] += C.v[k + 1] * dt; C.p[k + 2] += C.v[k + 2] * dt + dz; const t = C.l[i] / C.L[i]; C.c[i * 4 + 3] = a0 * Math.min(1, t * 1.4) * (C.c[i * 4 + 3] > 0 ? 1 : 1); } C.m.visible = C.live > 0; if (C.live) { C.m.geometry.attributes.position.needsUpdate = true; C.m.geometry.attributes.color.needsUpdate = true; } };
  let hue = null; const LIME = [.62, 1, .08], _hc = new THREE.Color(), GOLD = [1, .62, .12]; let mix = 0, show = 0, debt = 0, sdebt = 0, wasAir = false, info = { trail: 0, dust: 0, sparks: 0, mark: 0 };
  return {
    parts: [...rings, under], info,
    // the light's colour (js/looks.js): any css colour, or 'rainbow', which runs through them all
    tint(css) { hue = css === 'rainbow' ? 0 : null; if (hue === null) { _hc.set(css); [LIME[0], LIME[1], LIME[2]] = [_hc.r, _hc.g, _hc.b]; } },
    clear() { n = 0; since = 0; for (const C of [dust, sparks]) { C.l.fill(0); C.p.fill(-99); } },
    // s: x, y (where the rear wheel meets the ground), z, dz (metres moved this frame), dt, on (rolling), air, boost, hard (0..1: how hard it is turning), speed, wet, night, ground [r,g,b], loose (0..1: how much dust the ground gives)
    tick(s) {
      const { x, y, z, dz, dt } = s; mix += ((s.boost ? 1 : 0) - mix) * Math.min(1, dt * 6);
      for (let i = 0; i < n; i++) past[i].z += dz;
      since += dz; if (hue !== null) { hue = (hue + dt * .22) % 1; _hc.setHSL(hue, 1, .52); [LIME[0], LIME[1], LIME[2]] = [_hc.r, _hc.g, _hc.b]; }
      if (s.on && (n === 0 || since >= STEP)) { const p = past.pop(); p.x = x; p.y = y; p.z = z; p.s = s.air ? 0 : s.hard; p.cut = s.air ? 1 : 0; past.unshift(p); n = Math.min(N, n + 1); since = 0; }
      if (!s.on) n = 0;
      show += ((s.on && !s.air ? clamp((s.hard - .7) * 3.3, 0, 1) : 0) - show) * Math.min(1, dt * 5);   // the light is for a hard turn and the boost: riding along, the wheel only leaves a hint of it
      const glow = (.01 + .03 * s.night + .1 * show) * clamp(s.speed / 20, 0, 1) + mix * .4, len = .9 + .6 * mix, col = [0, 1, 2].map(k => LIME[k] + (GOLD[k] - LIME[k]) * mix);
      const lay = (S, C, al, up) => { for (let i = 0; i < N; i++) { const q = i < n ? past[i] : past[Math.max(0, n - 1)], o = past[Math.min(Math.max(0, n - 1), i + 1)], hx = i === 0 && n ? x : q.x, hz = i === 0 && n ? z : q.z, tx = hx - o.x, tz = hz - o.z, L = Math.hypot(tx, tz) || 1, nx = L > .001 ? -tz / L : 1, nz = L > .001 ? tx / L : 0, k = i * 6, a = i < n && !q.cut ? al(i, q) : 0; S.p[k] = hx + nx * S.hw; S.p[k + 1] = S.p[k + 4] = q.y + up; S.p[k + 2] = hz + nz * S.hw; S.p[k + 3] = hx - nx * S.hw; S.p[k + 5] = hz - nz * S.hw; S.c.set([C[0], C[1], C[2], a, C[0], C[1], C[2], a], i * 8); } S.m.visible = n > 1; S.m.geometry.attributes.position.needsUpdate = true; S.m.geometry.attributes.color.needsUpdate = true; };
      const fade = q => Math.pow(clamp(1 - (q.z - z) / len, 0, 1), 1.6);   // gone within a metre and a half of the wheel: any longer it lay on the road like a yellow line
      lay(core, col, (i, q) => Math.min(.7, glow) * fade(q), .032); lay(halo, col, (i, q) => glow * .11 * fade(q), .03); lay(mark, [.02, .02, .025], (i, q) => q.s * .6 * clamp((N - i) / 8, 0, 1), .026);
      ringMat.color.setRGB(col[0], col[1], col[2]).multiplyScalar(.35 + glow * .9); for (const m of rings) m.rotation.x -= (s.on ? s.speed : 0) * dt / r * .37;   // slowed, or it would seem to stand still
      under.material.color.setRGB(col[0], col[1], col[2]).multiplyScalar(mix * .12); under.visible = !s.air && mix > .02;
      // dust: a little all the time where the ground is loose, more in a turn, a burst on landing
      const dry = 1 - clamp(s.wet * 1.6, 0, 1), roll = s.on && !s.air, land = wasAir && roll; wasAir = s.air;
      debt += roll ? dt * dry * clamp(s.speed / 24, 0, 1.4) * (10 * s.loose + 46 * s.hard + 14 * mix) : 0; if (land) debt += 12 * dry;
      for (; debt >= 1; debt--) puff(dust, x + f(-.08, .08), y + .1, z + f(0, .25), f(-.5, .5) + s.side * -1.2 * s.hard + (land ? f(-1.6, 1.6) : 0), f(.25, .95), -s.speed * f(.3, .55), f(.45, .85), s.ground, .3);
      fly(dust, dt, dz, -.25, 1.6, .1);
      // sparks: when the tyre scrubs hard at speed, and streaming off it on a boost
      sdebt += roll ? dt * (s.hard > .55 && s.speed > 22 ? 60 * s.hard : 0) + dt * mix * 34 : 0;
      for (; sdebt >= 1; sdebt--) puff(sparks, x + f(-.03, .03), y + .05, z + .05, f(-1.1, 1.1) - s.side * 1.6 * s.hard, f(.8, 2.6), -s.speed * f(.45, .8), f(.08, .2), [6, 2.6, .5], 1);
      fly(sparks, dt, dz, 9, .6, 1);
      info.trail = n > 1 ? glow : 0; info.dust = dust.live; info.sparks = sparks.live; info.mark = n ? past.slice(0, n).reduce((a, q) => Math.max(a, q.s), 0) : 0;
    }
  };
}
