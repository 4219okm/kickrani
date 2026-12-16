// 한 탭에서 자동주행으로 계속 달리면서, 7km 한 바퀴마다 메모리와 그래픽 자원 수를 찍는다.
//
//   node mem.js [바퀴 수, 기본 4] [render]
//   render: 논리만 돌리지 않고 중간중간 실제 화면도 그리게 한다 (보통 플레이에 가깝게)
//
// heapMB 자바스크립트 메모리, sceneNodes 장면에 달린 물체 수, geo/tex 그래픽 카드에 올라가 있는 형상·텍스처 수,
// rendererRSS 탭 프로세스의 실제 메모리. 물체 수는 그대로인데 geo/tex만 늘면, 지나간 것을 장면에서 빼기만 하고 자원을 풀지 않는 것이다.
const { launch, open } = require('./kick.js');
const { execSync } = require('child_process');
const LAPS = +(process.argv[2] || 4), RENDER = process.argv[3] === 'render';
const rss = kind => { try { return execSync("ps -eo rss,args | grep -- '--type=" + kind + "' | grep -v grep | sort -n | tail -1 | awk '{print int($1/1024)}'").toString().trim(); } catch (e) { return '?'; } };
(async () => {
  const b = await launch(['--enable-precise-memory-info', '--js-flags=--expose-gc']), p = await open(b);
  await p.click('#go'); await p.waitForTimeout(800);
  const snap = async label => {
    const s = await p.evaluate(() => {
      if (window.gc) { gc(); gc(); }
      let n = 0, draw = 0; __K.scene.traverse(o => { n++; if (o.isMesh || o.isSprite || o.isPoints) draw++; });
      const R = __K.R;
      return { heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), sceneNodes: n, drawables: draw, scenery: __K.scenery.length, dyn: __K.dynList.length, geo: R.info.memory.geometries, tex: R.info.memory.textures,
        prog: R.info.programs ? R.info.programs.length : 0, dist: Math.round(__K.st.dist), mode: __K.st.mode };
    });
    console.log(label.padEnd(8), JSON.stringify(s), 'rendererRSS', rss('renderer'), 'MB gpuRSS', rss('gpu-process'), 'MB');
  };
  await p.evaluate(() => { __K.start(); __K.setAuto(true); __K.set({ weather: 'clear' }); });
  await snap('start');
  for (let lap = 1; lap <= LAPS; lap++) {
    let total = 0, g = 0;
    while (total < 7000 && g++ < 400) {
      const r = await p.evaluate(() => { const d0 = __K.st.dist, r = __K.sim(4, 1 / 60), d = r.dist - d0; if (r.mode !== 'play') { __K.start(); __K.setAuto(true); } return { d }; });
      total += Math.max(0, r.d);
      if (RENDER) await p.waitForTimeout(250);
    }
    await p.waitForTimeout(500); await snap('lap ' + lap);
  }
  await b.close();
})();
