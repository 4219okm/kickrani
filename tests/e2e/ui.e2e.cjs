// The way through the pages and what stands on the picture while riding: nothing dead, nothing over the rider, nothing cut off.
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const phone = { context: { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true } }, go = (p, f, a) => p.evaluate(f, a);   // an iPhone's page with the browser's own bars showing

test('rideAfterMission: result, list, back, back, Ride: the mission is left behind and the ride starts', () => withGame(async (p, errs) => {
  await go(p, () => { __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); __K.setAuto(false); });
  await p.waitForSelector('#result', { state: 'visible', timeout: 30000 });
  for (const id of ['#rList', '#mBack', '#zBack']) await p.click(id);
  assert.deepEqual(await go(p, () => [__K.st.mode, __K.run, __K.st.dist, window.__tod, __K.sky, !!(__K.ghost && __K.ghost.parent), document.getElementById('start').hidden]), ['title', null, -830, undefined, null, false, false]);
  await p.click('#go'); await p.waitForTimeout(500);
  assert.deepEqual(await go(p, () => [__K.st.mode, __K.run, document.getElementById('start').hidden]), ['play', null, true]); assert.deepEqual(errs, []);
}, phone));
test('endPicture: at the end no car stands at the lens or before the rider; the next ride has its cars solid', () => withGame(async (p, errs) => {
  const look = () => go(p, () => { const K = __K, c = K.cam.position, P = K.P; for (let i = 0; i < 60; i++) K.camStep(1 / 60); const cars = K.dynList.filter(o => o.t === 'car' && o.g.userData.len).slice(0, 3); cars.forEach((o, i) => { const t = [0, .5, -3][i]; o.g.position.set(c.x + (P.x - c.x) * t, P.gy, c.z * (1 - t)); }); K.camStep(1 / 60);
    return cars.map(o => { let a = 1; o.g.traverse(m => { if (m.isMesh && m.material && !Array.isArray(m.material)) a = Math.min(a, m.material.transparent && o.faded ? m.material.opacity : 1); }); return [!!o.faded, +a.toFixed(1)]; }); });
  await go(p, () => { __K.start(1000); __K.airDone(); __K.settle(); __K.setAuto(true); __K.sim(20); __K.setAuto(false); __K.crash('batt'); }); assert.deepEqual(await look(), [[true, 0], [true, 0], [false, 1]]);
  await p.waitForSelector('#over', { state: 'visible' }); await p.click('#again'); await p.waitForTimeout(400); assert.equal(await go(p, () => { __K.sim(1); __K.camStep(1 / 60); return __K.dynList.filter(o => o.faded && Math.abs(o.g.position.z - __K.cam.position.z) > 5).length; }), 0); assert.deepEqual(errs, []);
}, phone));
test('pauseWaysOut: go on, start over, quit: from a mission to its list, from a ride to the first screen with its record kept; the machine\'s figures are for #dev only', () => withGame(async (p, errs) => {
  const pause = () => go(p, () => document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))), st = () => go(p, () => ({ mode: __K.st.mode, run: __K.run && __K.run.def.id, t: __K.run && __K.run.t, d: __K.st.dist, paused: document.body.classList.contains('paused'), shown: [...document.querySelectorAll('.ov')].filter(e => !e.hidden).map(e => e.id) }));
  await go(p, () => { __K.startMission('1-1'); __K.settle(); __K.sim(3); }); await p.waitForTimeout(200); await pause(); assert.deepEqual((await st()).shown, ['pauseOv']); await p.click('#restart'); let s = await st(); assert.equal(s.mode, 'play'); assert.equal(s.run, '1-1'); assert.ok(s.t < 1.5, 'its clock again at ' + s.t); assert.equal(s.paused, false);
  await pause(); await p.click('#quit'); s = await st(); assert.deepEqual([s.mode, s.run, s.d, s.shown], ['title', null, -830, ['missions']]); await p.click('#mBack'); await p.click('#zBack'); await p.click('#go'); await p.waitForTimeout(300); assert.equal((await st()).mode, 'play');
  await go(p, () => { __K.sim(5); }); const pts = await go(p, () => Math.floor(__K.score)); await pause(); await p.click('#quit'); s = await st(); assert.deepEqual([s.mode, s.shown], ['over', ['over']], 'given up: its end page first'); await p.click('#overHome'); s = await st(); assert.deepEqual([s.mode, s.d, s.shown], ['title', -830, ['start']]); assert.ok(+(await go(p, () => localStorage.getItem('kickrani-best3'))) >= pts, 'the record is kept'); assert.deepEqual(errs, []);
  await p.goto('about:blank'); await p.goto('http://kick.test/index.html?lang=ko&noair'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); await p.click('#go'); await p.waitForTimeout(500); await pause(); await p.waitForSelector('#resume', { state: 'visible' }); assert.equal(await p.isVisible('#perfLine'), false);
}, phone));
// (the first ride's own lesson: tests/e2e/first.e2e.cjs). The flick comes after it, so here on a second ride
test('flickLesson: off the first big ramp time slows and the flick is shown; a flick ends it', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.tut.rides = 1; K.tut.served = true; const f = K.LN.L.find(f => f.k === 'ramp' && f.big && f.d > 865); K.start(f.d - 60); K.airDone(); K.settle(); for (let i = 0; i < 300 && !K.P.air; i++) { K.P.inv = 9; K.P.x = K.P.cx + f.off; K.sim(1 / 60); } K.sim(1 / 60); return { big: K.RD.big, slow: K.LES.slow }; });
  assert.deepEqual(r, { big: 1, slow: .4 }); await p.waitForFunction(() => __K.hudText.includes('옆으로 휙 그으면 돌아요'), null, { timeout: 5000 }); await go(p, () => { __K.LES.air = .2; __K.trick('spinL'); }); await p.waitForFunction(() => __K.LES.slow === 1 && !__K.hudText.includes('옆으로 휙 그으면 돌아요'), null, { timeout: 5000 });
}, phone));
// everything at once: a new place, a job's news, points, a car passed, then a danger. (It took the place of wordsApart: there are no longer several lines to keep apart)
test('oneLine: never more than one line of words stands over the road; it is clear of the figures and the buttons and never under 16 px', () => withGame(async p => {
  for (const [w, h] of [[390, 664], [390, 844], [375, 667], [844, 390], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const r = await p.evaluate(async () => {
      const K = __K, out = [], see = async ms => { const t0 = performance.now(); while (performance.now() - t0 < ms) { K.hud.length = 0; await new Promise(r => requestAnimationFrame(r)); if (K.hud.length) out.push(K.hud.slice()); } };
      K.start(1000); K.airDone(); K.settle(); K.LES.end(); K.clearAhead(); K.sim(.5); document.getElementById('bellBtn').hidden = false; for (let i = 0; i < 7; i++) K.MV.add('near' + i, '아슬아슬', 75);
      K.ML.push('place', { t: K.L('판교역 지하통로'), no: '1/13' }); K.tell('급한 손님! 시간 안에 두 배', 3); K.pop('720 스핀 + 더블 백플립 +1,340', '#fff', 1.35); K.popSide('+60', '#fff', 1); await see(500); K.clearAhead(); K.pop('손님을 지나쳤어요', '#fff', 1.05); K.popSide('+120', '#fff', -1); await see(500);
      K.set({ warn: '인도 위 배달 오토바이!' }); await see(500); const box = [...document.querySelectorAll('#pauseBtn,#bellBtn,#boostBtn')].map(e => { const b = e.getBoundingClientRect(); return [e.id, b.left, b.top, b.right, b.bottom]; }); return { out, box, kinds: [...new Set(out.flat().filter(e => e.k === 'line').map(e => e.kind))] };
    });
    assert.ok(r.kinds.length >= 2 && r.kinds.at(-1) === 'warn', `${w}x${h}: ${r.kinds}`); const hit = (e, b) => e.x0 < b[3] - 1 && e.x1 > b[1] + 1 && e.y0 < b[4] - 1 && e.y1 > b[2] + 1, all = r.out.flat();
    for (const f of r.out) assert.ok(f.filter(e => e.k === 'line').length <= 1, `${w}x${h}: ` + JSON.stringify(f));
    for (const e of all) { if (e.x0 == null) continue; assert.ok(e.x0 >= 4 && e.x1 <= w - 4, `${w}x${h}: cut ${JSON.stringify(e)}`); for (const b of r.box) assert.ok(!hit(e, b), `${w}x${h}: ${JSON.stringify(e)} on ${b}`); if (e.k === 'line') { assert.ok(e.size >= 16 && e.rows <= 2, JSON.stringify(e)); assert.ok(e.y1 < h * .32, 'out of the view: ' + JSON.stringify(e)); } }
    for (const f of r.out) { const c = f.find(e => e.k === 'chain'), l = f.find(e => e.k === 'line'); if (c && l) assert.ok(!hit(l, [0, c.x0, c.y0, c.x1, c.y1]), `${w}x${h}: the line on the multiplier ${JSON.stringify([l, c])}`); }
  }
}, phone));
test('buttonsClearOfRider: wherever he rides on the way, and where the rings stand, no button lies on him', () => withGame(async p => {
  for (const [w, h] of [[390, 664], [390, 844], [844, 390]]) {
    await p.setViewportSize({ width: w, height: h }); await go(p, () => { __K.start(1000); __K.settle(); }); await p.waitForFunction(() => document.getElementById('pauseBtn').offsetWidth > 0);
    const bad = await go(p, () => { const K = __K, P = K.P, v = new K.THREE.Vector3(), out = []; window.__god = 1; for (const id of ['boostBtn', 'bellBtn', 'photoBtn']) document.getElementById(id).hidden = false; const bs = ['boostBtn', 'bellBtn', 'photoBtn', 'pauseBtn'].map(id => [id, document.getElementById(id).getBoundingClientRect()]); for (const [id, b] of bs) if (!b.width) out.push(id + ' not shown');
      for (const d of [1000, 2000, 4500, -700]) for (const f of [-1, 0, 'ring', 1]) for (const sp of [0, 12, 26, 42]) { K.start(d); K.airDone(); K.settle(); K.sim(.2); K.clearAhead(); const hw = K.CO.phw(K.st.dist), u = f === 'ring' ? hw - .8 : f * (hw - .1);
        for (let i = 0; i < 90; i++) { P.x = P.cx + u; P.vx = 0; K.set({ speed: sp }); K.camStep(1 / 30); } K.rider.root.position.set(P.x, P.gy + P.y, 0); K.scene.updateMatrixWorld(true); K.cam.updateMatrixWorld(true); const pts = [], add = (q, r) => { q.project(K.cam); pts.push([(q.x * .5 + .5) * innerWidth, (.5 - q.y * .5) * innerHeight, r]); };
        for (const n in K.rider.b) add(K.rider.b[n].getWorldPosition(v), 10); add(v.set(P.x - .1, P.gy, .55), 4); add(v.set(P.x + .1, P.gy, .55), 4);   // a joint with the body round it, the wheel's edges
        for (const [id, b] of bs) { const near = Math.min(...pts.map(([x, y, r]) => Math.hypot(x - (b.left + b.right) / 2, y - (b.top + b.bottom) / 2) - r)) - b.width / 2; if (near < 0) out.push(`${id} at ${d} ${f} ${sp} m/s: ${near.toFixed(0)} px from him`); } }
      return out; });
    assert.deepEqual(bad, [], w + 'x' + h);
  }
}, phone));
for (const lang of ['ko', 'en']) test(`eventLines ${lang}: an event's name on the way and its result are whole in every size, clear of the buttons`, () => withGame(async p => {
  if (lang === 'en') { await p.goto('http://kick.test/index.html?lang=en#dev'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); }
  await go(p, () => { __K.start(1000); __K.settle(); __K.sim(.5); }); const all = [];
  for (const [width, height] of [[390, 664], [375, 560], [844, 390], [812, 335], [1280, 720]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(60);
    for (const m of await p.evaluate(async lang => { const { notice, stripText } = await import('/js/events.js'), { MISSIONS } = await import('/js/missions.js'), { SLOTS } = await import('/js/roomruns.js'), $ = id => document.getElementById(id), out = [], R = e => e.getBoundingClientRect(), on = (a, b) => b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      for (const id of ['boostBtn', 'bellBtn']) $(id).hidden = false; const ban = $('evBanner'), st = $('evStrip'), tx = $('evText');
      for (const m of [...MISSIONS.filter(m => m.zone === 'pangyo'), ...SLOTS.flat()]) { ban.hidden = st.hidden = false; ban.textContent = notice(m, lang); const b = R(ban); if (b.left < 0 || b.right > innerWidth || ban.scrollWidth > ban.clientWidth + 1 || b.height > 48) out.push('banner ' + ban.textContent); if (on(b, R($('pauseBtn')))) out.push('banner on the pause button'); if (b.right > innerWidth - 80 && b.top < 58) out.push('banner on the battery ' + ban.textContent);
        for (const res of [{ time: 123.4, medal: 'dev', pay: 12000, newBest: true }, { time: 88.8, medal: null, newBest: true }, { failed: 'served' }, { failed: 'cups' }, { failed: 'clock' }, ...(m.cups ? [{ cups: 5, of: 5, medal: 'silver', lack: { next: 'gold', secs: 12.3 }, pay: 6000 }, { cups: 3, of: 5, medal: 'bronze', lack: { next: 'silver', cups: 1 }, pay: 3000 }, { cups: 5, of: 5, medal: 'gold', lack: { next: 'dev', clean: 1 }, pay: 12000 }] : [])]) { tx.textContent = stripText(m, res, lang); if (tx.scrollHeight > tx.clientHeight + 1) out.push('cut: ' + tx.textContent); const s = R(st); if (s.left < 0 || s.right > innerWidth) out.push('beyond the side: ' + tx.textContent); for (const id of ['boostBtn', 'bellBtn']) if (on(s, R($(id)))) out.push(`${id} under the strip: ${tx.textContent}`); } }
      ban.hidden = st.hidden = true; return out; }, lang)) all.push(`${width}x${height} ${m}`); }
  assert.deepEqual(all, []);
}, phone));
for (const lang of ['ko', 'en']) test(`pagesWhole ${lang}: on every page nothing is cut, runs out of the screen or lies on something else`, () => withGame(async p => {
  if (lang === 'en') { await p.goto('http://kick.test/index.html?lang=en#dev'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); }
  const look = id => p.evaluate(async id => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const page = document.getElementById(id), out = [], els = [...page.querySelectorAll('h2,p,button,li,dd,dt,.score,#zMap text')].filter(e => e.getClientRects().length && !e.closest('[hidden]') && (e.textContent.trim() || e.tagName === 'BUTTON')), R = e => e.getBoundingClientRect(), say = e => (e.id || e.className.baseVal || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 24);
    if (page.hidden) return [id + ' is not shown']; if (page.scrollHeight > page.clientHeight + 1 && id !== 'missions' && !(innerHeight < 420 && id === 'zones')) out.push(`${id} is ${page.scrollHeight - page.clientHeight} px too tall`);
    for (const e of els) { const b = R(e); if (b.left < -1 || b.right > innerWidth + 1) out.push('beyond the side ' + say(e)); if (!e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut ' + say(e)); if (e.tagName === 'BUTTON' && !e.classList.contains('mrow') && !e.closest('.zcards') && !e.closest('.sw') && b.height > 90) out.push('broken in two ' + say(e)); if (document.documentElement.lang === 'en' && /[가-힣]/.test(e.textContent) && e.id !== 'langBtn') out.push('Korean ' + say(e)); if (document.documentElement.lang === 'ko' && /PERFECT|GOOD|SLOPPY|MISS|NEW BEST/.test(e.textContent)) out.push('English ' + say(e)); }
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], c = els[j]; if (a.contains(c) || c.contains(a)) continue; const x = R(a), y = R(c); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3) out.push(say(a) + ' on ' + say(c)); }
    return out; }, id);
  const sizes = [[390, 664], [390, 844], [375, 667], [375, 560], [844, 390], [812, 335], [1280, 720]], all = [], each = async id => { for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(60); for (const m of await look(id)) all.push(`${width}x${height} ${id}: ${m}`); } await p.setViewportSize({ width: 390, height: 664 }); };
  await each('start'); await go(p, () => { __K.setDevOpen(false); document.getElementById('missionsBtn').click(); }); await each('zones'); await p.click('#zPangyo'); await each('missions'); await p.click('#mBack'); await p.click('#zTancheon'); await each('missions'); await p.click('#mBack'); await p.click('#zBack');
  await p.click('#looksBtn'); await each('looks'); await go(p, () => document.querySelectorAll('.sw')[1].lastChild.click()); await each('looks'); await p.click('#lookBack');
  await go(p, () => { const K = __K; K.start(1000); K.settle(); K.sim(1); K.RD.bank = { n: 12, pts: 12340 }; for (let i = 0; i < 12; i++) K.goal('near'); K.sim(.1); K.crash('bus'); }); await p.waitForFunction(() => !document.getElementById('over').hidden); await each('over'); await p.click('#overHome');
  await go(p, () => { __K.start(); __K.settle(); __K.sim(1); document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(100); await each('pauseOv'); await p.click('#quit');
  for (const id of ['1-4', 'T3']) { await go(p, id => __K.openMission(id), id); await each('card'); await p.click('#cBack'); }
  await go(p, () => { __K.setAuto(true); __K.startMission('1-4'); __K.sim(150); __K.setAuto(false); }); await p.waitForSelector('#result', { state: 'visible', timeout: 30000 }); await each('result');
  assert.deepEqual(all, []);
}, phone));
// what a thumb does without meaning to: it starts on the boost button and steers on, it rolls a little while it taps
test('thumbs: a drag that begins on the boost button steers and fires nothing, a still press fires; a tap that slips 20 px still jumps and steers nowhere; the colours are 44 px wide', () => withGame(async p => {
  const r = await go(p, async () => {
    const K = __K, hud = document.getElementById('hud'), b = document.getElementById('boostBtn'), q = b.getBoundingClientRect(), X = q.left + 30, Y = q.top + 30, ev = (el, t, x, y) => el.dispatchEvent(new PointerEvent('pointer' + t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const fresh = () => { K.start(1000); K.airDone(); K.RIDE.off(); K.settle(); K.LES.end(); K.clearAhead(); K.P.inv = 99; K.set({ gauge: 1 }); return K.P.x - K.P.cx; }, out = {};
    let x0 = fresh(); ev(b, 'down', X, Y); ev(b, 'move', X - 14, Y); for (let i = 1; i <= 6; i++) { ev(hud, 'move', X - 14 - i * 9, Y); K.sim(1 / 60); } K.sim(.6); out.drag = { x: K.P.x - K.P.cx - x0, boost: K.boost }; ev(hud, 'up', X - 68, Y);
    fresh(); ev(b, 'down', X, Y); K.sim(.03); ev(b, 'move', X + 5, Y + 4); K.sim(.1); out.press = K.boost; ev(b, 'up', X, Y); fresh(); ev(b, 'down', X, Y); ev(b, 'up', X, Y); out.tap = K.boost;
    x0 = fresh(); ev(hud, 'down', 200, 500); ev(hud, 'move', 220, 506); ev(hud, 'up', 220, 506); K.sim(.1); out.slip = { air: K.P.air, x: 0 }; K.sim(.5); out.slip.x = K.P.x - K.P.cx - x0;
    fresh(); ev(hud, 'down', 200, 500); ev(hud, 'move', 230, 500); ev(hud, 'up', 230, 500); K.sim(.1); out.swipe = K.P.air; return out;
  });
  assert.ok(r.drag.x < -.7, 'steered ' + r.drag.x); assert.ok(!(r.drag.boost > 0), 'not fired'); assert.ok(r.press > 0, 'a still press fires'); assert.ok(r.tap > 0, 'a tap fires'); assert.ok(r.slip.air, 'a tap that slips'); assert.ok(Math.abs(r.slip.x) < .25, 'steers nowhere: ' + r.slip.x); assert.equal(r.swipe, false, 'a short swipe does not jump');
  for (const [width, height] of [[390, 844], [375, 667], [844, 390], [1280, 720]]) { await p.setViewportSize({ width, height }); const w = await go(p, () => { if (document.getElementById('looks').hidden) { __K.openLooks(); } return [...document.querySelectorAll('.sw button')].map(e => { const b = e.getBoundingClientRect(); return [b.width, b.height, b.left, b.right]; }); }); assert.ok(w.length > 15); for (const [a, b, l, z] of w) assert.ok(a >= 43.5 && b >= 43.5 && l >= 0 && z <= width, `${width}x${height}: ${[a, b, l, z]}`); }
}, phone));
test('nearMap: a phone\'s corner shows the way just ahead with its corners, inside its place; the whole course stands on the pause panel', () => withGame(async p => {
  // no two places begin at the same metre of the loop (one ends where the lap closes, the next begins at 0): the name shown is the one met
  assert.deepEqual(await p.evaluate(() => { const K = __K; K.start(-400); K.airDone(); const seen = {}; for (const z of K.CO.ZONES) (seen[z.at % K.CO.LOOP] ||= []).push(z.name); return Object.values(seen).filter(n => n.length > 1); }), []);
  for (const [w, h] of [[390, 844], [375, 667], [844, 390]]) {
    await p.setViewportSize({ width: w, height: h }); const r = await p.evaluate(async () => { const K = __K, b = K.MAP.box(); K.start(1000); K.airDone(); K.settle(); K.LES.end(); K.clearAhead(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const at = K.NEARM.p.map(q => K.NEARM.put(q)); document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const c = document.getElementById('pauseMap'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; const q = c.getBoundingClientRect(), out = { b, at, n, c: [q.left, q.top, q.right, q.bottom], on: [...document.querySelectorAll('#pauseOv button,#pauseOv h2')].filter(e => e.offsetWidth).map(e => { const b = e.getBoundingClientRect(); return [e.id, b.left, b.top, b.right, b.bottom]; }) }; document.getElementById('resume').click(); return out; });
    assert.ok(r.b.mini, 'the near one'); for (const [x, y] of r.at) assert.ok(x > -1 && y > -1 && x < r.b.w + 1 && y < r.b.h + 1); assert.ok(r.b.x + r.b.w <= w - 6); assert.ok(r.n > 300, 'the course is drawn: ' + r.n);
    assert.ok(r.c[2] > r.c[0] && r.c[0] >= 0 && r.c[1] >= 0 && r.c[3] <= h, `${w}x${h}: ${r.c}`); for (const [id, l, t, z, b] of r.on) assert.ok(l >= r.c[2] - 1 || z <= r.c[0] + 1 || t >= r.c[3] - 1 || b <= r.c[1] + 1, `${w}x${h}: the map on ${id || 'the heading'}`);
  }
  await p.setViewportSize({ width: 1280, height: 720 });
}, phone));
// the course grows: the strip of places holds twenty in the narrowest box it stands in, every mark of its own
test('manyPlaces: twenty places stand in the strip of the first screen and of the end page, apart from each other', () => withGame(async p => {
  const see = (id, page) => go(p, ([id, page]) => { const K = __K, l = K.PL.list, n = l.length; while (l.length < 20) l.push({ ...l[l.length % n], id: 'x' + l.length }); const el = document.getElementById(id); K.PL.strip(el, 7, 'x'); l.length = n; const q = el.getBoundingClientRect(), m = [...el.children].map(e => e.getBoundingClientRect()); return { page: !document.getElementById(page).hidden, n: m.length, in: m[0].left >= q.left && m.at(-1).right <= q.right, gap: Math.min(...m.slice(1).map((b, i) => b.left - m[i].right)), round: m.every(b => Math.abs(b.width - b.height) < .6 && b.width >= 8), kept: m[1].top === m[0].top }; }, [id, page]);
  const sizes = [[375, 667], [390, 844], [375, 560], [844, 390], [812, 335], [1280, 720]], all = async (id, page) => { for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(60); const r = await see(id, page); assert.ok(r.page && r.n === 20 && r.in && r.round && r.kept && r.gap >= 2, `${width}x${height} ${id}: ${JSON.stringify(r)}`); } };
  await all('stripStart', 'start'); await go(p, () => { const K = __K; K.start(1000); K.settle(); K.sim(1); K.crash('bus'); }); await p.waitForFunction(() => !document.getElementById('over').hidden); await all('stripOver', 'over');
}, phone));
// whatever can be said over the road, as long as it gets, on the narrowest phone, in both languages
for (const lang of ['ko', 'en']) test(`lineFits ${lang}: every word of the game and every place's name stands whole on the line at 375 px: 16 px at the least, two rows at the most, clear of the points and the battery`, () => withGame(async p => {
  const { lines } = await import('../unit/lexer.mjs'), all = lines(); assert.ok(all.length > 90, all.length + ' words');
  if (lang === 'en') { await p.goto('about:blank'); await p.goto('http://kick.test/index.html?lang=en#dev'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); }
  for (const [w, h] of [[375, 667], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(100);
    const r = await p.evaluate(async ([all, lang, w, h]) => {
      const K = __K, bad = [], names = K.PL.list.map(q => q.p.name), frame = () => new Promise(r => requestAnimationFrame(r)), KO = /[가-힣]/; const ride = () => { K.start(1000); K.airDone(); K.RIDE.off(); K.settle(); K.LES.end(); K.sim(.2); }; K.tut.rides = 5; K.tut.served = true; ride(); let tries = 0;   // what is really met on the way may take the line: then once more from the start
      const jobs = [...names.map(n => ['place', K.L(n)]), ...all.map(([k, e, how]) => [how, lang === 'en' ? e || K.L(k) : k]).filter(([, t]) => !/바퀴!/.test(t) || lang === 'ko')];
      const top = document.getElementById('pauseBtn').getBoundingClientRect(); let seen = 0;
      for (const [how, t] of jobs) { K.clearAhead(); K.P.inv = 9; K.setBatt(90); K.ML.clear(); if (how === 'warn') K.set({ warn: t }); else { K.set({ warn: '' }); K.unwarn(); how === 'place' ? K.ML.push('place', { t, no: '17/17' }) : K.ML.push('news', { t, show: 9 }); } K.hud.length = 0; await frame(); await frame(); const l = K.hud.filter(e => e.k === 'line' && e.t === t).at(-1); if (!l) { if (tries++ < 3) { ride(); jobs.push([how, t]); } else bad.push('not shown: ' + t); continue; } seen++; tries = 0;
        if (l.x0 < 6 || l.x1 > w - 6) bad.push(`beyond the side ${Math.round(l.x0)}..${Math.round(l.x1)}: ${t}`); if (l.size < 16) bad.push('small: ' + t); if (l.rows > 2) bad.push(l.rows + ' rows: ' + t); if (l.y0 < top.bottom && l.x0 < top.right) bad.push('on the pause button: ' + t); if (l.y1 > h * .36) bad.push('too low: ' + t); if (lang === 'en' && KO.test(t)) bad.push('Korean: ' + t); if (h > w && l.y0 < 58) bad.push('on the figures: ' + t); }
      return { bad, seen }; }, [all, lang, w, h]);
    assert.deepEqual(r.bad, [], `${w}x${h}`); assert.ok(r.seen > 100, r.seen + ' seen'); }
}, phone));
