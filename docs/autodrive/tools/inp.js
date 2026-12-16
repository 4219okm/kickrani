// 실제 입력 시험: 부스트(키 / 터치 버튼)나 취소된 터치가 자동주행의 조향을 멈추게 하는가?
// 논리 시뮬레이션이 아니라, 화면을 그리며 돌아가는 게임에 진짜 키 입력과 터치 이벤트를 넣는다.
//
//   node inp.js desktop     키보드: T로 자동 켜기, 자동 부스트, Shift, B, 방향키를 누른 채 창이 포커스를 잃는 경우
//   node inp.js touch       터치: 자동 버튼, 부스트 버튼, 손가락 조향, 브라우저가 터치를 취소하는 경우
//
// 단계마다 상태 한 줄과 "그동안 자동 조향이 몇 번 불렸나"를 찍는다. 0이면 조향이 멈춘 것이다.
// 손가락으로 직접 조향하는 동안에는 0이 맞다(사람에게 넘기는 것이 의도한 동작). 그 밖의 단계에서 0이 나오면 버그다.
const { launch, open } = require('./kick.js');
const MOBILE = process.argv[2] === 'touch';
(async () => {
  const b = await launch();
  const ctx = await b.newContext(MOBILE ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 900, height: 560 } });
  const p = await open(ctx);
  await p.evaluate(() => { window.__god = true; });   // 부딪혀도 판이 끝나지 않게 (입력만 보려는 것이므로)
  const st = async label => {
    const s = await p.evaluate(() => ({ auto: __K.auto, autoN: __K.autoN, boost: +__K.boost.toFixed(2), gauge: +__K.gauge.toFixed(2), touch: __K.touch && { steerX: __K.touch.steerX, moved: __K.touch.moved },
      keys: Object.keys(__K.keys).filter(k => __K.keys[k]), mode: __K.st.mode, btn: document.getElementById('autoBtn').textContent, pressed: document.getElementById('autoBtn').getAttribute('aria-pressed') }));
    console.log(label.padEnd(40), JSON.stringify(s)); return s;
  };
  const steering = async (label, ms = 2500) => { const a = await p.evaluate(() => __K.autoN); await p.waitForTimeout(ms); const s = await st(label); console.log('   -> 그동안 자동 조향 호출:', s.autoN - a); return s.autoN - a; };
  // 자동 부스트는 앞이 빈 차도에서만 나간다. 긴 차도 한가운데(1.5km)로 옮기고 게이지를 채운 뒤, 실제로 나갈 때까지 기다린다
  const autoBoost = async tag => {
    await p.evaluate(() => { __K.set({ boost: 0, dist: 1500 }); __K.setGauge(1); });
    let fired = false; for (let i = 0; i < 60 && !fired; i++) { await p.waitForTimeout(250); fired = await p.evaluate(() => __K.boost > 0); }
    console.log(tag + ': 자동 부스트 ' + (fired ? '나감' : '15초 안에 안 나감 (이 단계는 확인 못 함)'));
    await steering(tag + ': 자동 부스트 중');
  };
  // 사람이 누르는 부스트를 보려면 자동이 먼저 써 버리면 안 된다. 자동 부스트가 나가지 않는 인도(300m)로 옮기고 게이지를 채운다
  const armManual = () => p.evaluate(() => { __K.set({ boost: 0, dist: 300 }); __K.setGauge(1); });
  if (MOBILE) {
    const c = await ctx.newCDPSession(p);   // 터치 취소는 브라우저 디버깅 통로로만 만들 수 있다
    const tp = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const mid = async sel => { const bb = await (await p.$(sel)).boundingBox(); return { x: Math.round(bb.x + bb.width / 2), y: Math.round(bb.y + bb.height / 2) }; };
    const g = await mid('#go'); await tp('touchStart', [g]); await tp('touchEnd', []); await p.waitForTimeout(1500);
    if (await p.evaluate(() => __K.st.mode) !== 'play') await p.evaluate(() => __K.start());
    const a = await mid('#autoBtn'); await tp('touchStart', [a]); await tp('touchEnd', []);
    await steering('터치: 자동 버튼으로 켬');
    await autoBoost('터치');
    await armManual(); await p.waitForTimeout(400);
    const bo = await p.evaluate(() => { const e = document.getElementById('boostBtn'), r = e.getBoundingClientRect(); return { hidden: e.hidden, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
    await tp('touchStart', [{ x: bo.x, y: bo.y }]); await tp('touchEnd', []);
    await steering('터치: 부스트 버튼을 누름' + (bo.hidden ? ' (버튼이 숨어 있었음)' : ''));
    // 손가락을 대고 조금 움직였다 뗀다: 대고 있는 동안은 사람이 조향, 떼면 다시 자동
    await tp('touchStart', [{ x: 420, y: 220 }]); await tp('touchMove', [{ x: 440, y: 222 }]);
    await steering('터치: 손가락을 대고 움직임 (사람이 조향)', 1500);
    await tp('touchEnd', []);
    await steering('터치: 손가락을 뗌');
    // 손가락을 대고 움직이던 중에 브라우저가 터치를 취소한다 (떼는 이벤트가 오지 않는다)
    await tp('touchStart', [{ x: 420, y: 220 }]); await tp('touchMove', [{ x: 440, y: 222 }]); await tp('touchCancel', []);
    await steering('터치: 대고 움직이던 중 브라우저가 취소');
  } else {
    await p.click('#go'); await p.waitForTimeout(1200);
    await p.keyboard.press('KeyT');
    await steering('키보드: T로 자동 켬');
    await autoBoost('키보드');
    await armManual(); await p.waitForTimeout(400);
    await p.keyboard.down('ShiftLeft'); await steering('키보드: Shift를 누르고 있음 (부스트)', 1500); await p.keyboard.up('ShiftLeft');
    await armManual(); await p.waitForTimeout(400);
    await p.keyboard.press('KeyB'); await steering('키보드: B를 누름 (부스트)', 1500);
    await p.evaluate(() => __K.set({ boost: 0 })); await p.waitForTimeout(600);
    await steering('키보드: 부스트가 끝난 뒤');
    // 방향키를 누른 채 창이 포커스를 잃는다: 키를 떼는 이벤트가 오지 않는다
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(400);
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await steering('키보드: 왼쪽 키를 누른 채 창이 포커스를 잃음', 1500);
    await p.keyboard.up('ArrowLeft');
    await steering('키보드: 왼쪽 키를 뗌', 1500);
  }
  await b.close();
})();
