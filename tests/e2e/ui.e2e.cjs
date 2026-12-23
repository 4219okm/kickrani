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
test('pauseWaysOut: go on, start over, quit: from a mission to its list, from a ride to the first screen with its record kept; the machine\'s figures are for #dev only', () => withGame(async (p, errs) => {
  const pause = () => go(p, () => document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))), st = () => go(p, () => ({ mode: __K.st.mode, run: __K.run && __K.run.def.id, t: __K.run && __K.run.t, d: __K.st.dist, paused: document.body.classList.contains('paused'), shown: [...document.querySelectorAll('.ov')].filter(e => !e.hidden).map(e => e.id) }));
  await go(p, () => { __K.startMission('1-1'); __K.settle(); __K.sim(3); }); await p.waitForTimeout(200); await pause(); assert.deepEqual((await st()).shown, ['pauseOv']); await p.click('#restart'); let s = await st(); assert.equal(s.mode, 'play'); assert.equal(s.run, '1-1'); assert.ok(s.t < 1.5, 'its clock again at ' + s.t); assert.equal(s.paused, false);
  await pause(); await p.click('#quit'); s = await st(); assert.deepEqual([s.mode, s.run, s.d, s.shown], ['title', null, -830, ['missions']]); await p.click('#mBack'); await p.click('#zBack'); await p.click('#go'); await p.waitForTimeout(300); assert.equal((await st()).mode, 'play');
  await go(p, () => { __K.sim(5); }); const pts = await go(p, () => Math.floor(__K.score)); await pause(); await p.click('#quit'); s = await st(); assert.deepEqual([s.mode, s.d, s.shown], ['title', -830, ['start']]); assert.ok(+(await go(p, () => localStorage.getItem('kickrani-best3'))) >= pts, 'the record is kept'); assert.deepEqual(errs, []);
  await p.goto('about:blank'); await p.goto('http://kick.test/index.html?lang=ko&noair'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); await p.click('#go'); await p.waitForTimeout(500); await pause(); await p.waitForSelector('#resume', { state: 'visible' }); assert.equal(await p.isVisible('#perfLine'), false);
}, phone));
test('firstLesson: on the very first ride no warning talks over the prompts until the jump is done; the ring\'s prompt leaves the distance in view', () => withGame(async p => {
  const words = () => p.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __K.hudText.join('|'); });
  await go(p, () => { __K.start(); __K.airDone(); __K.settle(); __K.sim(.5); __K.clearAhead(); __K.set({ warn: '고라니 출몰!' }); }); let w = await words(); assert.match(w, /좌우로 끌기/); assert.doesNotMatch(w, /출몰/);
  await go(p, () => { __K.jump(); __K.sim(.1); }); w = await words(); assert.match(w, /고라니 출몰!/, 'after the jump: ' + w);
  const r = await go(p, () => { const K = __K; K.set({ warn: '' }); K.LES.begin(3); K.start(); K.LES.begin(1); K.LES.step = 2; K.settle(); for (let i = 0; i < 200 && !(K.hand && K.hand.D - K.st.dist < 120); i++) { K.P.inv = 9; K.clearAhead(); K.sim(.1); } K.sim(.1); return K.hand.D - K.st.dist; }); assert.ok(r < 130 && r > 60, 'the ring is ' + r + ' m off');
  await go(p, () => { __K.sim(1.9); }); w = await words(); assert.match(w, /초록 고리로! \d+m/, w);
}, phone));
test('flickLesson: off the first big ramp time slows and the flick is shown; a flick ends it', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, f = K.LN.L.find(f => f.k === 'ramp' && f.big && f.d > 865); K.start(f.d - 60); K.airDone(); K.settle(); for (let i = 0; i < 300 && !K.P.air; i++) { K.P.inv = 9; K.P.x = K.P.cx + f.off; K.sim(1 / 60); } K.sim(1 / 60); return { big: K.RD.big, slow: K.LES.slow }; });
  assert.deepEqual(r, { big: 1, slow: .4 }); await p.waitForFunction(() => __K.hudText.includes('튕기면 회전'), null, { timeout: 5000 }); await go(p, () => { __K.LES.air = .2; __K.trick('spinL'); }); await p.waitForFunction(() => __K.LES.slow === 1 && !__K.hudText.includes('튕기면 회전'), null, { timeout: 5000 });
}, phone));
test('wordsApart: the multiplier stands clear of the plate over it, the lines of each other, the words at the side whole on the screen', () => withGame(async p => {
  for (const [w, h] of [[390, 664], [390, 844], [844, 390], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const log = await p.evaluate(async () => { const K = __K; K.start(1000); K.airDone(); K.settle(); K.LES.end(); K.clearAhead(); K.sim(.5); for (let i = 0; i < 7; i++) K.MV.add('near' + i, '아슬아슬', 75); K.set({ warn: '인도 위 배달 오토바이!' }); K.pop('720 스핀 + 더블 백플립 +1340', '#fff', 1.35); K.pop('손님을 지나쳤어요', '#fff', 1.05); K.hud.length = 0; K.popSide('틈새 돌파! +1,180', '#fff', 1); await new Promise(r => setTimeout(r, 350)); const a = K.hud.slice(); K.hud.length = 0; K.popSide('초근접! +120', '#fff', -1); K.P.x = K.P.cx - 3; await new Promise(r => setTimeout(r, 350)); const b = K.hud.slice(); K.hud.length = 0; K.P.x = K.P.cx; K.P.y = 6; K.P.air = true; K.P.vy = 4; K.popSide('초근접! +120', '#fff', -1); await new Promise(r => setTimeout(r, 300)); return a.concat(b, K.hud); });
    const of = k => log.filter(e => e.k === k), chain = of('chain'), low = Math.max(...of('plate').map(e => e.y1)); assert.ok(chain.length && of('pop').length > 1 && of('side').length > 1, JSON.stringify(log.slice(0, 5)));
    if (w < h || h > 500) for (const c of chain) assert.ok(c.y0 >= low - 1, `${w}x${h}: the multiplier begins at ${c.y0}, the plate ends at ${low}`);
    for (const e of of('side')) { const i = log.indexOf(e); for (let j = i - 1; j >= 0 && ['pop', 'chain'].includes(log[j].k); j--) { const o = log[j]; assert.ok(e.x1 <= o.x0 || e.x0 >= o.x1 || e.y0 >= o.y1 - 1 || e.y1 <= o.y0, `${w}x${h}: the side word on another: ${JSON.stringify([e, o])}`); if (o.k === 'chain') break; } }
    for (const e of [...of('pop'), ...of('side')]) assert.ok(e.x0 >= 4 && e.x1 <= w - 4, `${w}x${h}: ${e.k} ${e.x0}..${e.x1}`);
    const last = log.slice().reverse(), i = last.findIndex(e => e.k === 'pop'), pops = [last[i + 1], last[i]].filter(e => e && e.k === 'pop'); if (pops.length > 1) assert.ok(pops[1].y0 >= pops[0].y1 - 1, JSON.stringify(pops)); for (const e of pops) assert.ok(e.y0 >= chain[0].y1 - 1, 'under the multiplier');
    const bell = await go(p, () => { const b = document.getElementById('bellBtn'); b.hidden = false; const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }); for (const e of of('pop')) assert.ok(e.x1 < bell[0] || e.x0 > bell[2] || e.y1 < bell[1] || e.y0 > bell[3], `${w}x${h}: a line on the bell: ${JSON.stringify(e)} ${bell}`);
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
for (const lang of ['ko', 'en']) test(`pagesWhole ${lang}: on every page nothing is cut, runs out of the screen or lies on something else`, () => withGame(async p => {
  if (lang === 'en') { await p.goto('http://kick.test/index.html?lang=en#dev'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); }
  const look = id => p.evaluate(async id => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const page = document.getElementById(id), out = [], els = [...page.querySelectorAll('h2,p,button,li,dd,dt,.score,#zMap text')].filter(e => e.getClientRects().length && !e.closest('[hidden]') && (e.textContent.trim() || e.tagName === 'BUTTON')), R = e => e.getBoundingClientRect(), say = e => (e.id || e.className.baseVal || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 24);
    if (page.hidden) return [id + ' is not shown']; if (page.scrollHeight > page.clientHeight + 1 && !(innerHeight < 420 && id === 'missions')) out.push(`${id} is ${page.scrollHeight - page.clientHeight} px too tall`);
    for (const e of els) { const b = R(e); if (b.left < -1 || b.right > innerWidth + 1) out.push('beyond the side ' + say(e)); if (!e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut ' + say(e)); if (e.tagName === 'BUTTON' && !e.classList.contains('mrow') && !e.closest('.zcards') && !e.closest('.sw') && b.height > 90) out.push('broken in two ' + say(e)); if (document.documentElement.lang === 'en' && /[가-힣]/.test(e.textContent) && e.id !== 'langBtn') out.push('Korean ' + say(e)); if (document.documentElement.lang === 'ko' && /PERFECT|GOOD|SLOPPY|MISS|NEW BEST/.test(e.textContent)) out.push('English ' + say(e)); }
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], c = els[j]; if (a.contains(c) || c.contains(a)) continue; const x = R(a), y = R(c); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3) out.push(say(a) + ' on ' + say(c)); }
    return out; }, id);
  const sizes = [[390, 664], [390, 844], [375, 560], [844, 390], [812, 335], [1280, 720]], all = [], each = async id => { for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(60); for (const m of await look(id)) all.push(`${width}x${height} ${id}: ${m}`); } await p.setViewportSize({ width: 390, height: 664 }); };
  await each('start'); await go(p, () => { __K.setDevOpen(false); document.getElementById('missionsBtn').click(); }); await each('zones'); await p.click('#zPangyo'); await each('missions'); await p.click('#mBack'); await p.click('#zTancheon'); await each('missions'); await p.click('#mBack'); await p.click('#zBack');
  await p.click('#looksBtn'); await each('looks'); await go(p, () => document.querySelectorAll('.sw')[1].lastChild.click()); await each('looks'); await p.click('#lookBack');
  await go(p, () => { const K = __K; K.start(1000); K.settle(); K.sim(1); K.RD.bank = { n: 12, pts: 12340 }; for (let i = 0; i < 12; i++) K.goal('near'); K.sim(.1); K.crash('bus'); }); await p.waitForFunction(() => !document.getElementById('over').hidden); await each('over'); await p.click('#overHome');
  await go(p, () => { __K.start(); __K.settle(); __K.sim(1); document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(100); await each('pauseOv'); await p.click('#quit');
  await go(p, () => { __K.setAuto(true); __K.startMission('1-4'); __K.sim(150); __K.setAuto(false); }); await p.waitForSelector('#result', { state: 'visible', timeout: 30000 }); await each('result');
  assert.deepEqual(all, []);
}, phone));
