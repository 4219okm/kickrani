// 계획 한 번에 시간이 얼마나 드는지 잰다.
//
//   node plancost.js
//
// 한 바퀴를 도는 시간의 대부분은 걸음 계산이 아니라 달리는 만큼 새로 지어지는 거리(건물, 차, 사람)를 만드는 데 든다.
// 그래서 "전체 시간 ÷ 걸음 수"로는 계획 비용을 알 수 없다. 대신 같은 게임 시간 60초를
//   (1) 한 걸음 1/60초(3,600걸음)와 1/240초(14,400걸음)로 돌려, 걸음 수만 늘렸을 때 늘어나는 시간을 재고
//   (2) 그것을 자동주행을 켠 채와 끈 채로 각각 재서 뺀다.
// 남는 차이가 계획 한 번의 시간이다. 도중에 판이 끝나지 않게 충돌은 꺼 둔다.
const { launch, open, seeding } = require('./kick.js');
(async () => {
  const b = await launch(), p = await open(b);
  await p.click('#go'); await p.waitForTimeout(800);
  await p.evaluate(seeding);
  const rows = [];
  for (let rep = 0; rep < 3; rep++) for (const [auto, dt] of [[true, 1 / 60], [true, 1 / 240], [false, 1 / 60], [false, 1 / 240]]) {
    const r = await p.evaluate(([auto, dt]) => {
      window.__god = true; __seed(7);
      __K._xr = []; __K._ev = null; __K._bEnd = undefined;
      __K.start(); __K.setAuto(auto); __K.set({ weather: 'clear' });
      const t0 = performance.now(); let steps = 0, r;
      for (let g = 0; g < 15; g++) { r = __K.sim(4, dt); steps += Math.round(4 / dt); }
      const ms = performance.now() - t0; __K.setAuto(false);
      return { auto, dt: +dt.toFixed(5), steps, ms: Math.round(ms), dist: r.dist };
    }, [auto, dt]);
    rows.push(r); console.log(JSON.stringify(r));
  }
  const avg = (a, dt) => { const x = rows.filter(r => r.auto === a && Math.abs(r.dt - dt) < 1e-4); return x.reduce((s, r) => s + r.ms, 0) / x.length; };
  const on = (avg(true, 1 / 240) - avg(true, 1 / 60)) / (14400 - 3600), off = (avg(false, 1 / 240) - avg(false, 1 / 60)) / (14400 - 3600);
  console.log('한 걸음: 자동주행 켬 ' + on.toFixed(3) + 'ms, 끔 ' + off.toFixed(3) + 'ms → 계획 한 번 약 ' + (on - off).toFixed(3) + 'ms');
  await b.close();
})();
