/* The set pieces of the zone 1 (판교역) missions, laid along a mission's stretch of the course from its definition (js/missions.js):
   stopBuses (1-2): a bus pulls in to the kerb with its blinker on, waits at its stop, signals out and leaves;
   ramps (1-3): a ramp, a bus standing past it with its hazards on, a golden-cup ring over the bus (a trick in it: 2 s off);
   cups (1-4): golden cups on the road, 1 s off each;
   shuttle (boss): the shuttle bus with its ring moving along beside its window;
   clock (1-5): the minimal #mClock read-out.
   main.js hands over what it owns through ctx (the scene, the moving things, the rider) and calls begin / step / end. */
import * as THREE from 'three';
import * as ACT from './actors.js';
import * as MS from './mission.js';
import { L, LANG } from './i18n.js';
import { stopBus, ringBeside } from './mfeat-logic.js';
import { RAMPS } from './ride.js';
import { soft } from './handoff.js';

const GOLD = 0xffc83a;
const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: .85, roughness: .25, emissive: 0x6a4300 });
const hoopMat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .95, toneMapped: false });
const beamMat = soft(new THREE.MeshBasicMaterial({ color: GOLD, vertexColors: true, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
const ambMat = new THREE.MeshBasicMaterial({ color: 0xffa020, toneMapped: false });
const cupGeo = new THREE.LatheGeometry([new THREE.Vector2(0, -.26), new THREE.Vector2(.16, -.26), new THREE.Vector2(.22, .24), new THREE.Vector2(0, .24)], 24);
const lidGeo = new THREE.CylinderGeometry(.23, .23, .06, 24), beamGeo = new THREE.CylinderGeometry(.45, .45, 8, 20, 5, true);
const hoopGeo = new THREE.TorusGeometry(1.3, .11, 10, 48), lampGeo = new THREE.BoxGeometry(.14, .12, .1);
{ const p = beamGeo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.pow(1 - (p.getY(i) + 4) / 8, 1.3), i * 3, i * 3 + 3); beamGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }   // it thins out upward
for (const g of [cupGeo, lidGeo, beamGeo, hoopGeo, lampGeo]) g.userData.shared = 1;

// a golden takeaway cup (no print, no logo), with a light pillar so it reads from afar
function goldCup(pillar = true) {
  const g = new THREE.Group(), c = new THREE.Mesh(cupGeo, goldMat), l = new THREE.Mesh(lidGeo, goldMat); l.position.y = .27; g.add(c, l);
  if (pillar) { const b = new THREE.Mesh(beamGeo, beamMat); b.position.y = 3.2; g.add(b); }
  return g;
}
// the golden-cup ring: a big gold hoop standing across the lane, a cup turning in its middle
function goldHoop() { const g = new THREE.Group(), h = new THREE.Mesh(hoopGeo, hoopMat), c = goldCup(false); c.scale.setScalar(1.4); g.add(h, c); g.userData.cup = c; return g; }
// amber blinkers front and back on each side, for a bus that came without them (the code bus): blink[0] left, blink[1] right
function blinkers(g) {
  const u = g.userData; if (u.blink && u.blink.length) return;
  const w = (u.w || 2.5) / 2 - .08, l = (u.len || 12) / 2 - .05; u.blink = [];
  for (const s of [-1, 1]) { const grp = new THREE.Group(); for (const z of [-l, l]) { const m = new THREE.Mesh(lampGeo, ambMat); m.position.set(s * w, 1.05, z); grp.add(m); } grp.visible = false; g.add(grp); u.blink.push(grp); }
}

export function createFeatures(c) {
  let def = null, run = null, pieces = [], group = null, clockEl = null;
  const busAt = (D, x, v, route, line) => {   // a bus of our own in the moving things, its middle at course distance D
    const g = ACT.bus(route, line); blinkers(g); g.position.set(x, 0, c.dist - D);
    return c.addDyn({ g, t: 'bus', v, x, tx: x, lc: 0, mf: 1 });
  };
  const own = (o, D, x, y) => { group.add(o); c.warm(o); o.userData.D = D; o.position.set(x, y, c.dist - D); return o; };
  function end() {
    if (group) { c.scene.remove(group); group = null; }
    pieces = []; def = run = null; if (clockEl) clockEl.hidden = true;
  }
  function begin(d, r) {
    end(); def = d; run = r; group = new THREE.Group(); c.scene.add(group);
    const CO = c.CO;
    for (const [i, at] of (d.stopBuses || []).entries()) pieces.push({ k: 'stop', line: i % 2 ? 'seat' : 'city', stopD: at, o: null, done: false });
    for (const D of d.ramps || []) {
      const ramp = own(ACT.ramp('bus'), D, CO.px(D), CO.py(D)), bD = D + 22, hoop = own(goldHoop(), bD, CO.px(bD), CO.py(bD) + 5.7);
      pieces.push({ k: 'ramp', D, ramp, used: false }, { k: 'parked', D: bD, x: CO.px(bD), o: null }, { k: 'hoop', D: bD, hoop, got: false, z: -1e9 });
    }
    if (d.cups) for (const [D, at] of d.cups.at) { const off = d.rooms ? c.clearX(D, at) : at; pieces.push({ k: 'cup', D, x: CO.px(D) + off, cup: own(goldCup(), D, CO.px(D) + off, CO.py(D) + 1), got: false }); }
    if (d.shuttle) { const s = d.shuttle; pieces.push({ k: 'shuttle', D: s.d, v: s.v, x: s.x, o: null, swerved: false }); run.hs = s.windows.map(w => s.d + w); }
    clockEl = clockEl || document.getElementById('mClock'); if (clockEl) clockEl.hidden = !d.clock;
  }
  const alive = o => o && !o.gone && !o.dead;
  const shuttle = () => pieces.find(p => p.k === 'shuttle');
  function step(dt) {
    if (!def) return;
    const dist = c.dist, P = c.P, CO = c.CO, T = c.T;
    for (const p of pieces) {
      if (p.k === 'stop') {   // 1-2: the bus serving the stop 60 m past each post
        if (p.done) continue;
        if (!p.o) { if (p.stopD - dist < 330 && p.stopD - dist > 80) { p.s = { D: p.stopD - 40, v: 8, phase: 'drive', wait: 0 }; p.o = busAt(p.s.D, 0, 8, null, p.line); } continue; }
        if (!alive(p.o)) { p.o = null; if (p.stopD < dist + 80) p.done = true; continue; }   // gone with a fall: set out again when the rider comes back
        const o = p.o; p.s.D = dist - o.g.position.z; p.s.v = o.v;
        const e = stopBus(p.s, p.stopD, dt);
        if (e === 'in') { o.tx = 3; o.lc = 1; o.blinkT = 0; }
        if (e === 'out') { o.tx = 0; o.lc = 1; o.blinkT = 0; }
        o.v = p.s.v;
        if (p.s.phase === 'out' && p.s.D > p.stopD + 200) p.done = true;
      } else if (p.k === 'ramp') {   // 1-3: a higher launch than a street ramp, enough to clear a bus
        const z = dist - p.D; p.ramp.position.z = z; p.ramp.visible = z > -400 && z < 30;
      } else if (p.k === 'parked') {   // 1-3: the bus standing in the middle lane, hazards blinking
        if (!alive(p.o)) { p.o = null; if (p.D - dist < 330 && p.D - dist > 30) p.o = busAt(p.D, p.x, 0); continue; }
        const on = Math.floor(T * 3) % 2 === 0; for (const b of p.o.g.userData.blink) b.visible = on;
      } else if (p.k === 'hoop') {   // 1-3: ride through the hoop over the bus: the cup, or with an air jump made the trick
        const z = dist - p.D, h = p.hoop; h.position.z = z; h.visible = !p.got && z > -400 && z < 30; h.userData.cup.rotation.y += dt * 2.4;
        if (!p.got && p.z < 0 && z >= 0 && Math.abs(P.x - h.position.x) < 1.3 && Math.abs(P.gy + P.y + 1.05 - h.position.y) < 1.4) {
          p.got = true;
          if (def.free) c.free('hoop', run, P.jumps >= 2);
          else if (P.jumps >= 2) { MS.trick(run); c.sfx.near(); c.pop('묘기! -2초', '#ffc83a', 1.3); c.slowmo(); }
          else { MS.cup(run); c.sfx.coffee(); c.pop('황금 컵 -1초', '#ffc83a', 1.15); }
          c.burst(h.position.x, h.position.y, 0, 30, 2, GOLD);
        }
        p.z = z;
      } else if (p.k === 'cup') {   // 1-4: a golden cup on the road
        const z = dist - p.D; p.cup.position.z = z; p.cup.visible = !p.got && z > -400 && z < 30; p.cup.rotation.y += dt * 2.4; p.cup.position.y = CO.py(p.D) + 1 + Math.sin(T * 3 + p.D) * .1;
        if (!p.got && Math.abs(z) < 1.1 && Math.abs(p.x - P.x) < .9 && Math.abs(p.cup.position.y - (P.gy + P.y + 1)) < 1.2) {
          p.got = true; MS.cup(run); c.sfx.coffee(); c.burst(p.x, p.cup.position.y, 0, 24, 1.6, GOLD);
          if (def.free) c.free('cup', run); else c.pop(LANG === 'en' ? `Golden cup ${run.cups}/${def.cups.at.length} · -1 s` : `황금 컵 ${run.cups}/${def.cups.at.length} · -1초`, '#ffc83a', 1.15);
        }
      } else if (p.k === 'shuttle') {   // boss: the shuttle drives on whether it is in view or not
        if (alive(p.o)) { p.D = dist - p.o.g.position.z; p.x = p.o.g.position.x; p.o.v = p.v; }
        else { p.o = null; p.D += p.v * dt; if (p.D - dist < 330 && p.D - dist > -20) { p.o = busAt(p.D, p.x, p.v, '셔틀'); } }
        if (p.o && !p.swerved && p.D - dist < def.shuttle.swerve) { p.swerved = true; const o = p.o; o.tx = p.x > 1 ? 0 : 3; o.lc = 1; o.blinkT = 0; }
        for (let i = run.next; i < run.hs.length; i++) run.hs[i] = p.D + def.shuttle.windows[i];
      }
    }
    // the stop bay: cars in the kerb lane just before the next post signal and move over a lane, so the post can be reached
    // (our own buses are left alone: 1-2's pull in on purpose). Only cars ahead of the rider, only where the middle lane is free
    const D = run.hs[run.next];
    if (def.bay && D != null && !def.shuttle && CO.onRoad(D)) for (const o of c.dyn) {
      if (o.mf || o.dead || o.lc === 1 || !(o.t === 'car' || o.t === 'taxi' || o.t === 'bus') || o.x < 2) continue;
      const z = o.g.position.z, oD = dist - z;
      if (oD > D - 110 && oD < D + 15 && oD > dist + 12 && c.spotFree(0, z - 9, z + 9, 1.2)) { o.tx = 0; o.lc = 1; o.blinkT = 0; }
    }
    if (clockEl && def.clock && run.clock != null) { clockEl.textContent = (LANG === 'en' ? '' : '') + run.clock.toFixed(1); clockEl.classList.toggle('low', run.clock < 8); }
  }
  // the ring of a hand-off to the shuttle moves with it: where its window is now, and how fast it goes (for the auto-drive)
  function track(hand) {
    const p = shuttle(); if (!p || !p.o) return;
    const u = p.o.g.userData;
    hand.D = p.D + def.shuttle.windows[run.next]; hand.x = ringBeside(p.o.g.position.x, u.w || 2.5); hand.v = p.v;
    hand.ring.position.x = hand.x; hand.ring.position.y = c.CO.py(hand.D); hand.post.visible = false;
  }
  // a missed ring on the shuttle: it pulls ahead again (300 m), the rider has to catch it once more. False when not ours to handle
  function miss() {
    const p = shuttle(); if (!p) return false;
    p.D = c.dist + 300; if (p.o) p.o.g.position.z = -300; p.swerved = false;
    c.pop('놓침 · 셔틀이 앞서 가요', '#ff7a8a'); return true;
  }
  // the auto-drive's wish list: the golden cups on the road (worth a little detour, never a hit)
  function auto(mark, S, K, DT, CX, hand) {
    if (!def) return;
    // be in the ring's line a second before it, not at the last instant: a late swerve is planned but the scooter's steering lags
    if (hand && !hand.judged && (def.bay || def.shuttle)) {
      const z0 = hand.ring.position.z, hv = hand.v || 0; let kb = -1;
      for (let k = 0; k <= K; k++) if (z0 + S[k] - hv * k * DT >= 0) { kb = k; break; }
      if (kb > 0) for (let k = Math.max(0, kb - 14); k < kb; k++) mark(k, hand.x - CX[k] - .3, hand.x - CX[k] + .3, -5, 0);
    }
    for (const p of pieces) {
      if (p.k !== 'cup' || p.got) continue;
      const z0 = c.dist - p.D; if (z0 > 2 || z0 < -(S[K] + 5)) continue;
      let kb = 0, zb = 1e9; for (let k = 0; k <= K; k++) { const z = Math.abs(z0 + S[k]); if (z < zb) { zb = z; kb = k; } }
      if (zb < 2) mark(kb, p.x - CX[kb] - .45, p.x - CX[kb] + .45, -60, 0);
    }
  }
  // the same pieces on the free ride (js/acts.js), where they are worth points and battery: def with free: how many times it has come. null: gone again
  function free(d, n) { if (!d) { if (def && def.free) end(); return; } const f = { handoffs: [], free: n, ...d }; begin(f, MS.createRun(f)); run.hs = []; }
  const traffic = () => (def && def.traffic) || 1;
  // the ramps near the rider, for the wheels to climb (main.js rampStep)
  const ramps = (out, dist) => { for (const p of pieces) if (p.k === 'ramp' && Math.abs(dist - p.D) < 14) out.push({ o: p, r: RAMPS.bus, z: dist - p.D, x: p.ramp.position.x, sl: 0 }); };
  return { begin, end, free, ramps, step, track, miss, auto, traffic, get pieces() { return pieces; }, get def() { return def; } };
}
