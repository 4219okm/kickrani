/* 킥라니 — the coffee run (커피 심부름): on the first lap of a classic ride, on 백현동 카페거리, the rider pulls up at a cafe,
   parks the scooter, walks in, takes a coffee from the barista, walks out, gets back on and rides off with the boost gauge full.
   The first time on a device it plays as a cinematic (letterbox, a few shots, any key or tap skips); after that, on a retry
   after a crash, or for the auto-drive, it goes by in a 0.6 s fade. The plan and its timing: js/coffeeplan.js.

   While it runs the ride's own step does nothing else (main.js returns from it): the street stands still, nothing spawns,
   nothing hits the parked rider. At the end the ride jumps on past the cafe (ctx.jump) under the fade. */
import * as THREE from 'three';
import * as CP from './coffeeplan.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const XP = 10.0;                          // where the scooter is parked on the right walk, by the shopfronts (their faces at 11.8)
const FACE = 11.8;
const PACE = 1.5;                         // the scene runs this much faster than it was written: seen once, it is over in seven seconds
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();

// a takeaway cup small enough to hold: plain white, a kraft sleeve, a dark lid
function makeCup() {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(.034, 0), new THREE.Vector2(.046, .13), new THREE.Vector2(0, .13)];
  const m = (geo, mat, y = 0) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  m(new THREE.LatheGeometry(pts, 20), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .4 }));
  m(new THREE.CylinderGeometry(.045, .04, .05, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x9a6a40, roughness: .9, side: THREE.DoubleSide }), .065);
  m(new THREE.CylinderGeometry(.049, .049, .016, 20), new THREE.MeshStandardMaterial({ color: 0x2b2522, roughness: .5 }), .138);
  return g;
}

export function createCoffeeRun(ctx) {
  const seen = CP.makeSeen();
  let st = null, done = false, retry = false, cup = null, cupT = 0, lastMode = null, forced = false;

  /* ---------- the door ---------- */
  // a cafe one can walk into on the right walk, its parking spot as far ahead as the braking from this speed takes
  function findDoor() {
    const v0 = Math.max(8, ctx.speed);
    for (const o of ctx.scenery) {
      const L = o.userData.lobby; if (!L || L.kind !== 'cafe' || L.side !== 1) continue;
      const z = o.position.z, zp = z + 1.9, tb = CP.brakeTime(-zp, v0);
      if (zp < 0 && tb >= 1.1 && tb <= 1.7) return { o, z, zp, tb, v0, name: L.name };
    }
    return null;
  }
  // street furniture in the way of the stop and the walk to the door goes (the shot cuts in as it does)
  function clearWay(D) {
    const P = ctx.P, x0 = Math.min(P.x, XP) - .7, rects = [[x0, XP + .8, D.zp - .8, 1], [XP - .8, FACE - .1, D.z - 1.2, D.zp + 1.2], [XP - 3.3, FACE - .1, D.z - 6.6, D.z]];   // the stop, the walk, where the cameras stand
    const hit = (x, z, hx = 0, hz = 0) => rects.some(([a, b, c, d]) => x + hx > a && x - hx < b && z + hz > c && z - hz < d);
    for (const o of ctx.scenery.slice()) {
      if (o === D.o || o.userData.lobby) continue;
      const cs = o.userData.cols, ox = o.position.x, oz = o.position.z;
      if (cs ? cs.some(c => c.why !== 'water' && hit(ox + (c.x || 0), oz + (c.z || 0), c.hx, c.hz)) : ox > 4.8 && ox < FACE && hit(ox, oz)) ctx.drop(o);
    }
  }

  /* ---------- begin / end ---------- */
  function begin(mode, D) {
    st = { mode, t: 0, D, tl: D ? CP.timeline(D.tb) : null, v0: ctx.speed, x0: ctx.P.x, gy: ctx.P.gy, d0: ctx.dist, jumped: false, vis: {} };
    done = true; ctx.clearDyn();
    if (mode === 'cine') { seen.set(); clearWay(D); ctx.cine(true); ctx.sfx?.zone?.(); }
  }
  // the state the run leaves: coffee in hand, the gauge full, riding again past the cafe
  function finish() {
    if (!st || st.jumped) return; st.jumped = true;
    restore();
    const to = st.D ? st.d0 - st.D.z + 30 : st.d0 + 40;
    ctx.jump(to);
    Object.assign(ctx.P, { vx: 0, y: 0, vy: 0, air: false, jumps: 0, walk: false, inv: Math.max(ctx.P.inv, 1.5) });
    ctx.speed = Math.max(st.v0, 16); ctx.gauge = 1;
    ctx.sfx?.coffee?.(); ctx.pop('커피 심부름 완료', '#ffb24a'); ctx.pop('카페인 부스트!', '#ffd23f', 1.3);
    cupT = 8;
  }
  function end() { finish(); st = null; ctx.cine(false); ctx.fade(0); }
  // put the rider back together on the street: scooter under them, in the street's scene, the street in view
  function restore() {
    const r = ctx.rider, v = st && st.vis; if (!r || !v) return;
    if (v.inLB) { ctx.LB.leave(ctx.scene); v.inLB = false; }
    if (v.parked) { r.root.add(r.scooter); r.scooter.position.set(0, 0, 0); r.scooter.rotation.set(0, 0, 0); v.parked = false; }
    if (r.root.parent !== ctx.scene) ctx.scene.add(r.root);
    r.root.rotation.set(0, 0, 0); ctx.view(ctx.scene);
    if (cup && cup.parent) cup.parent.remove(cup);
    v.cupOn = false;
  }

  /* ---------- each step of the ride (game time): true while the run holds the ride ---------- */
  function step(dt) {
    if (!st) {
      if (done) return false;
      const P = ctx.P, d = ctx.dist;
      const ok = CP.eligible({ mode: ctx.mode, run: ctx.run, zone2: ctx.zone2(), walk: P.walk, air: P.air, done, d, loop: ctx.LOOP });
      if (!ok) return false;
      const how = CP.decide({ seen: seen.get(), retry, auto: ctx.auto });
      if (how === 'quick') { begin('quick', null); return true; }
      const D = findDoor();
      if (D) { begin('cine', D); return true; }
      if (d > CP.ON[1] - 15) { begin('quick', null); return true; }   // no cafe came up clear: the coffee all the same
      return false;
    }
    if (st.mode === 'cine') dt *= PACE; st.t += dt;
    if (st.mode === 'quick') {
      if (st.t >= CP.QUICK_JUMP) finish();
      if (st.t >= CP.QUICK) end();
      return true;
    }
    const tl = st.tl, ph = CP.at(tl, st.t);
    ctx.speed = ph.k === 'brake' ? st.D.v0 * (1 - ph.u) : ph.k === 'ride' ? 8 * ph.t : 0;   // the engine note and the blur follow
    if (ph.k === 'end') end();
    return true;
  }
  // any key or tap: straight to the end state, through the quick fade from the shot as it stands
  function skip() { if (!st || st.mode !== 'cine') return; st.mode = 'quick'; st.t = 0; st.skipped = true; }

  /* ---------- each frame: the shots ---------- */
  function frame(rdt) {
    const r = ctx.rider;
    if (!st) { holdCup(r, rdt); return; }
    if (st.mode === 'quick') { ctx.fade(CP.quickFade(st.t)); return; }   // a skipped shot keeps its last picture under the fade
    if (!r) return;
    const tl = st.tl, ph = CP.at(tl, st.t), D = st.D, v = st.vis, cam = ctx.cam, gy = st.gy;
    ctx.fade(CP.cineFade(tl, st.t));
    const inside = CP.inside(tl, st.t);
    if (inside && !v.inLB) { ctx.LB.enter({ kind: 'cafe', name: D.name }, r); ctx.view(ctx.LB.scene); v.inLB = true; v.cupOn = false; if (cup && cup.parent) cup.parent.remove(cup); }
    if (!inside && v.inLB) { ctx.LB.leave(ctx.scene); ctx.view(ctx.scene); v.inLB = false; }
    const root = r.root; root.rotation.order = 'YXZ';
    // walking: from a to b over u, facing the way; yaw0/yaw1 for the turn at either end
    const walkTo = (ax, az, bx, bz, u, y = gy) => { const e = smooth(u); root.position.set(lerp(ax, bx, e), y, lerp(az, bz, e)); return Math.atan2(-(bx - ax), -(bz - az)); };
    const turn = (to, k) => { let d = to - root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); root.rotation.y += d * Math.min(1, rdt * k); };
    const look = (px, py, pz, lx, ly, lz, fov) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); cam.fov = fov; cam.updateProjectionMatrix(); };
    const pA = [XP + .45, D.zp + .05], pB = [XP + .9, D.z + .2], pC = [FACE - .2, D.z];   // the walk to the door, clear of its flower pots
    if (ph.k === 'brake') {
      const e = CP.brake(ph.u); root.position.set(lerp(st.x0, XP, smooth(ph.u)), gy, D.zp * e); root.rotation.set(0, -(XP - st.x0) * .04 * Math.sin(ph.u * Math.PI), -.05 * Math.sin(ph.u * Math.PI));
      r.pose(rdt, { lean: -.15 * Math.sin(ph.u * Math.PI), airborne: false, boost: false, crouch: .05 });
      for (const w of r.scooter.userData.wheels) w.rotation.x -= ctx.speed * rdt / .13;
      const p = root.position; look(XP - 2.4, gy + 1.15, D.zp - 7.2, p.x, gy + 1.0, p.z, 48);
    } else if (ph.k === 'off' || ph.k === 'walkin') {
      if (!v.parked) { root.position.set(XP, gy, D.zp); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true); ctx.scene.attach(r.scooter); r.scooter.rotation.z = .1; v.parked = true; root.rotation.y = -Math.PI / 2; }
      let sp = 0;
      if (ph.k === 'off') {
        const u = smooth(ph.u); root.position.set(lerp(XP, pA[0], u), gy + Math.sin(ph.u * Math.PI) * .12, lerp(D.zp, pA[1], u)); turn(-Math.PI / 2 + .3, 8);
        // the arrival shot pushes in a little as the rider steps off
        look(lerp(XP - 2.4, XP - 1.9, u), gy + 1.15, lerp(D.zp - 7.2, D.zp - 6.2, u), XP + .2, gy + 1.0, D.zp, 48);
      } else {
        const s = ph.u < .7 ? ph.u / .7 : 1, s2 = ph.u < .7 ? 0 : (ph.u - .7) / .3;
        const y = s2 > 0 ? walkTo(pB[0], pB[1], pC[0], pC[1], s2) : walkTo(pA[0], pA[1], pB[0], pB[1], s); turn(y, 9); sp = 1.6;
        // cut: from up the walk, the rider coming to the door and turning in, the parked scooter behind them
        look(XP - 1.3, gy + 1.6, D.z - 4.8, lerp(10.6, 11.4, smooth(ph.u)), gy + 1.2, D.z + .7, 50);
      }
      r.footPose(rdt, sp);
    } else if (inside) {
      const LB = ctx.LB, p = { x: 0, z: 0, yaw: 0, door: 0 };
      let sp = 0, reach = 0;
      if (ph.k === 'counter') { const e = smooth(Math.min(1, ph.u * 1.15)); p.x = lerp(1.7, -1, e); p.z = lerp(-12.3, -15.45, e); p.yaw = ph.u < .75 ? .71 : lerp(.71, 0, smooth((ph.u - .75) / .25)); sp = ph.u < .87 ? 1.5 : 0; }
      else if (ph.k === 'hand') { p.x = -1; p.z = -15.45; p.yaw = 0; reach = ph.u < .45 ? 0 : ph.u < .62 ? smooth((ph.u - .45) / .17) : ph.u < .8 ? 1 - smooth((ph.u - .62) / .18) : 0; }
      else { const tu = smooth(ph.u / .35), wu = clamp((ph.u - .3) / .7, 0, 1); p.yaw = lerp(0, -2.47, tu); p.x = lerp(-1, 1.6, smooth(wu)); p.z = lerp(-15.45, -12.2, smooth(wu)); sp = wu > 0 ? 1.5 : 0; }
      LB.stage(rdt, ctx.T, p);
      if (!cup) cup = makeCup();
      if (cup.parent !== LB.scene) LB.scene.add(cup);
      const onCounter = ph.k === 'counter' || ph.k === 'hand' && ph.u < .62;
      if (ph.k === 'counter') cup.visible = false;
      else if (onCounter) { cup.visible = true; const e = smooth(ph.u / .45); cup.position.set(-1.05, lerp(1.02, 1.11, e) + Math.sin(e * Math.PI) * .07, lerp(-17.45, -16.25, e)); cup.rotation.set(0, 0, 0); }
      // the right hand reaches for the cup on the counter, then holds it out in front
      const hold = holdAt(root), h = reach > 0 ? _d.set(-1.05, 1.17, -16.25).lerp(hold, 1 - reach) : hold;
      r.footPose(rdt, sp, ph.k === 'counter' ? null : h);
      if (!onCounter) { if (!v.cupOn) { v.cupOn = true; ctx.sfx?.coffee?.(); } handCup(r); }
      if (ph.k === 'counter') look(3.4, 1.9, -9.2, lerp(root.position.x, -1, .4), 1.25, root.position.z - 1.2, 50);   // after the rider, the barista ahead
      else if (ph.k === 'hand' && cam.aspect < 1) look(lerp(.55, .4, ph.u), 1.72, -13.75, -.98, 1.16, -16.6, 50);         // an upright phone: over the shoulder, the cup coming across, who made it beyond
      else if (ph.k === 'hand') look(2.6, 1.55, -15.2, -1, 1.22, -16.5, 40);                                           // the hand-over, side on
      else look(3.0, 1.6, -8.6, root.position.x, 1.2, root.position.z, 46);                                           // coming back out, coffee in hand
    } else {
      // back out on the street: from the door to the scooter, on, and away
      if (!cup) cup = makeCup();
      if (cup.parent !== ctx.scene) ctx.scene.add(cup); v.cupOn = true; cup.visible = true;
      if (ph.k === 'out') {
        const s = ph.u < .3 ? ph.u / .3 : 1, s2 = ph.u < .3 ? 0 : (ph.u - .3) / .7;
        const y = s2 > 0 ? walkTo(pB[0], pB[1], XP + .5, D.zp, s2) : walkTo(pC[0], pC[1], pB[0], pB[1], s);
        if (ph.t < .02) root.rotation.set(0, y, 0); else turn(y, 9);
        r.footPose(rdt, ph.u < .92 ? 1.6 : 0, holdAt(root));
      } else if (ph.k === 'mount' && ph.u < .55) {
        const u = ph.u / .55; root.position.set(lerp(XP + .5, XP, smooth(u)), gy + Math.sin(u * Math.PI) * .18, D.zp); turn(0, 12); r.footPose(rdt, 0, holdAt(root));
      } else {
        if (v.parked) { root.add(r.scooter); r.scooter.position.set(0, 0, 0); r.scooter.rotation.set(0, 0, 0); v.parked = false; }
        const t = ph.k === 'ride' ? ph.t : 0;
        root.position.set(XP, gy, D.zp - 4 * t * t); root.rotation.set(ph.k === 'ride' ? -.02 : 0, 0, 0);
        r.pose(rdt, { lean: 0, airborne: false, boost: false, crouch: ph.k === 'ride' ? .1 : 0 });
        for (const w of r.scooter.userData.wheels) w.rotation.x -= 8 * t * rdt / .13;
      }
      handCup(r);
      look(8.0, gy + 1.5, D.z - 3.4, 10.55, gy + 1.05, D.z + 1.2, 46);   // out of the door, on, and past the camera
    }
  }
  // where the right hand holds the cup while walking: out in front, at the waist
  function holdAt(root) { root.updateMatrixWorld(true); return root.localToWorld(_e.set(.19, 1.06, -.3)); }
  // the cup in the right hand: in the palm, upright
  function handCup(r) {
    if (!cup) return;
    r.root.updateMatrixWorld(true);
    r.b.RightHand.getWorldPosition(_a); r.b.RightHandMiddle1.getWorldPosition(_b);
    _c.copy(_a).lerp(_b, .55); cup.position.set(_c.x, _c.y - .07, _c.z); cup.rotation.set(0, r.root.rotation.y, 0);
    const sc = r.root.parent; if (sc && cup.parent !== sc) sc.add(cup);
  }
  // after the run, the coffee rides along in hand for a while
  function holdCup(r, rdt) {
    if (!cup || !r) return;
    if (cupT > 0 && ctx.mode === 'play' && !ctx.P.walk) { cupT -= rdt; handCup(r); cup.visible = true; }
    else if (cup.parent) { cup.parent.remove(cup); cupT = 0; }
  }

  /* ---------- the bars and the title over the picture (the HUD stays hidden) ---------- */
  function hud(hx, W, H, L, MOB) {
    if (!st || st.mode !== 'cine' && !st.skipped) return false;
    const t = st.t, tot = st.tl.total, k = st.mode === 'cine' ? smooth(Math.min(t / .4, (tot - t) / .4)) : 1, h = Math.round(H * .11 * k);
    hx.fillStyle = '#000'; hx.fillRect(0, 0, W, h); hx.fillRect(0, H - h, W, h);
    if (st.mode === 'cine') {
      const a = clamp(Math.min((t - .2) / .4, (2.6 - t) / .5), 0, 1);
      if (a > 0) { hx.globalAlpha = a; hx.fillStyle = '#ffd9a0'; hx.textAlign = 'center'; hx.font = `400 ${Math.round(clamp(H * .045, 18, 34))}px "Black Han Sans",sans-serif`; hx.fillText(L('커피 심부름'), W / 2, h * .5 + H * .016); hx.globalAlpha = 1; }
      hx.globalAlpha = .95; hx.fillStyle = '#fff'; hx.textAlign = 'right'; hx.font = '900 16px "Noto Sans KR",sans-serif';
      hx.fillText(L(MOB ? '탭하여 건너뛰기' : '아무 키나 눌러 건너뛰기'), W - 18, H - h / 2 + 6); hx.globalAlpha = 1;
    }
    return true;
  }

  return {
    get done() { return done && !st; },   // had, or gone by, on this ride: the street is free again
    step, frame, skip, hud,
    // a new ride: what came before it decides whether this is a retry (the game-over screen, or the ride events' flag)
    newRide(prevMode) {
      if (st) { st.jumped = true; restore(); st = null; ctx.cine(false); ctx.fade(0); }
      if (cup && cup.parent) cup.parent.remove(cup); cupT = 0;
      retry = CP.isRetry({ prevMode, flag: globalThis.__eventRetry === true || ctx.eventRetry?.() === true }) || forced === 'retry';   // ctx.eventRetry: the ride events' flag (js/events.js isRetry), once joined
      done = false; forced = false; lastMode = prevMode;
    },
    get busy() { return !!st; },
    get cine() { return !!st && (st.mode === 'cine' || !!st.skipped); },
    get stage() { return st && st.D && !st.jumped ? -st.D.z : null; },   // how far ahead of the ride the door lies while the shots are on: nobody else walks there
    get inside() { return !!st && st.mode === 'cine' && CP.inside(st.tl, st.t); },
    // dev (#dev): the state, a way to get there, the device's flag
    dev: {
      get state() { const ph = st && st.tl ? CP.at(st.tl, st.t) : null; return { active: !!st, mode: st ? st.mode : null, phase: st ? (st.mode === 'quick' ? 'quick' : ph.k) : null, t: st ? +st.t.toFixed(2) : 0, u: ph ? +ph.u.toFixed(3) : 0, letterbox: !!st && (st.mode === 'cine' || !!st.skipped), seen: seen.get(), retry, done, door: st && st.D ? { z: +st.D.z.toFixed(1), name: st.D.name } : null, total: st && st.tl ? +st.tl.total.toFixed(2) : 0 }; },
      force(d = CP.ON[0] + 5) { done = false; ctx.jump(d); },
      resetSeen() { seen.reset(); },
      setRetry(v) { retry = !!v; }
    }
  };
}
