// 한 장면만 다시 틀기: 시드와 거리를 주면, 그 거리에 닿기 직전(또는 그 전에 끝났다면 끝나기 직전) 120걸음을 걸음마다 한 줄씩 찍는다.
//
//   node trace.js <시드> <거리(m)> [clear|rain] [한 걸음(초)]
//   예) node trace.js 10 1990 > t.jsonl && python3 trshow.py t.jsonl
//
// 첫 줄은 어떻게 끝났는지, 그다음 줄들은 걸음별 기록이다:
//   T 게임 시간, x 코스 가운데에서 잰 좌우 위치, vx 좌우 속도, y 높이, sp 속도, bo 남은 부스트, hw 코스 반폭,
//   cost 계획한 길의 값, worst 그 길에서 가장 비싼 칸, tj 점프까지 남은 시간(9 = 계획 없음), path 계획한 길(4줄마다 한 점),
//   o 격자에 칠한 것들 [id, 종류, 첫 줄, 끝 줄, 좌우 위치, 반폭, 등급(0 아이템 1 부스트로 들이받음 2 점프로 넘음 3 부딪힘), 나란해지는 줄]
const { launch, open, seeding, begin } = require('./kick.js');
const seed = +process.argv[2], maxDist = +(process.argv[3] || 7000), weather = process.argv[4] || 'clear', dt = +(process.argv[5] || 1 / 60);
(async () => {
  const b = await launch(), p = await open(b);
  await p.click('#go'); await p.waitForTimeout(800);
  await p.evaluate(seeding); await p.evaluate(begin, [seed, weather]);
  const out = await p.evaluate(([maxDist, dt]) => {
    let r, g = 0;
    do { r = __K.sim(dt, dt); } while (r.mode === 'play' && r.dist < maxDist && ++g < 60000);   // 한 걸음씩
    __K.setAuto(false);
    return { end: { mode: r.mode, dist: r.dist, why: r.why, batt: r.batt, T: r.T, seg: r.seg }, xr: __K._xr.slice() };
  }, [maxDist, dt]);
  console.log(JSON.stringify(out.end));
  for (const e of out.xr) console.log(JSON.stringify(e));
  await b.close();
})();
