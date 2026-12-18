// 자동주행으로 한 바퀴씩 달리고, 주행마다 결과 한 줄(JSON)을 찍는다. 화면은 그리지 않고 게임 논리만 돌린다.
//
//   node auto.js <첫 시드> <개수> [한 걸음(초)] [최대 거리(m)]
//   예) node auto.js 1 25                    시드 1~25, 한 걸음 1/60초, 7km
//       node auto.js 1 25 0.0333333          한 걸음 1/30초 (느린 기기 흉내)
//
//   환경변수  SEEDS=3,17,35   번호를 직접 고른다 (앞의 두 인자는 무시)
//             OPT='{"weather":"rain"}'   비 오는 날
//             BRIEF=1         부딪힌 주행의 마지막 2초 기록을 빼고 짧게
//             DROUGHT=1       배터리가 우연히는 안 나오는 세상 (결함 주입)
//             RELOAD=10       몇 번마다 새 탭을 열지 (오래 달리면 탭 메모리가 늘어나서)
//
// 한 줄의 내용: seed, mode('over' = 도중에 끝남, 'play' = 최대 거리까지 감), dist, why(끝난 이유), seg(구간), T(게임 시간),
// sinceBoost(마지막 부스트가 끝난 뒤 흐른 시간), ev{boosts, smash, jumps, near, boostT}, batt, 그리고 부딪혔을 때는
// xr(마지막 120걸음: 라이더 위치, 계획한 길, 격자에 칠한 장애물)과 hit(부딪힌 물체).
const { launch, open, seeding } = require('./kick.js');

const LIST = process.env.SEEDS ? process.env.SEEDS.split(',').map(Number) : null;
const first = +(process.argv[2] || 1), count = +(process.argv[3] || 10), dt = +(process.argv[4] || 1 / 60), maxDist = +(process.argv[5] || 7000);
const opt = process.env.OPT ? JSON.parse(process.env.OPT) : null, every = +(process.env.RELOAD || 10);

(async () => {
  const b = await launch(['--enable-precise-memory-info']);
  let p = null;
  const fresh = async () => {
    if (p) await p.close();
    p = await open(b);
    await p.evaluate(d => { window.__drought = d; }, !!process.env.DROUGHT);
    await p.click('#go'); await p.waitForTimeout(800);
    await p.evaluate(seeding);
    await p.evaluate(() => {
      window.__trial = (seed, maxDist, dt, opt) => {
        __seed(seed); if (__K.seed) __K.seed(seed);   // the game's own seeded stream (js/rng.js) decides the traffic now
        __K._xr = []; __K._ev = null; __K._bEnd = undefined;
        __K.start(); __K.setAuto(true); __K.set({ weather: opt && opt.weather || 'clear' });
        let r, g = 0; const t0 = performance.now();
        do { r = __K.sim(4, dt); } while (r.mode === 'play' && r.dist < maxDist && ++g < 600);   // 게임 시간 4초씩 끊어 돌린다
        __K.setAuto(false);
        r.seed = seed; r.ms = Math.round(performance.now() - t0); r.heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0;
        return r;
      };
    });
  };
  let done = 0;
  for (const s of LIST || Array.from({ length: count }, (_, i) => first + i)) {
    if (done++ % every === 0) await fresh();
    const r = await p.evaluate(([s, m, d, o]) => __trial(s, m, d, o), [s, maxDist, dt, opt]);
    if (process.env.BRIEF) { delete r.xr; delete r.hit; delete r.near; delete r.hitId; }
    console.log(JSON.stringify(r));
  }
  await b.close();
})();
