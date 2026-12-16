// 아이템 단위로 다시 틀기: 한 주행에서 나온 아이템마다 어디에 있었고, 라이더가 그 옆을 얼마나 떨어져 지났고, 먹었는지를 찍는다.
// "왜 배터리를 못 먹었나"를 볼 때 쓴다 (점프 중이라 높이가 안 맞았는지, 옆으로 비켜 갔는지, 애초에 안 나왔는지).
//
//   node items.js <시드> [최대 거리(m)]
//   환경변수  WEATHER=rain   비 오는 날
//             ALL=1          커피도 포함 (기본은 배터리와 헬멧만)
//
// 한 줄의 내용: kind 종류, at 코스 위 거리, x 좌우 위치, born 나타났을 때 라이더의 거리, battBorn 그때 배터리,
//   pass 옆을 지날 때 {dx 좌우로 떨어진 거리, u 라이더의 좌우 위치, itemU 아이템의 좌우 위치, seg 구간, batt, y 라이더 높이, iy 아이템 높이, gy 땅 높이}, got 먹었으면 1
const { launch, open, seeding, begin } = require('./kick.js');
const seed = +process.argv[2], maxDist = +(process.argv[3] || 7000);
(async () => {
  const b = await launch(), p = await open(b);
  await p.click('#go'); await p.waitForTimeout(800);
  await p.evaluate(seeding); await p.evaluate(begin, [seed, process.env.WEATHER || 'clear']);
  const out = await p.evaluate(([maxDist, all]) => {
    const seen = new Map(), log = []; let r, g = 0;
    do {
      r = __K.sim(1 / 60, 1 / 60); const st = __K.st;
      for (const o of __K.dynList) {
        if (o.t !== 'item' || (!all && o.kind === 'coffee')) continue;
        let e = seen.get(o);
        if (!e) { e = { kind: o.kind, at: Math.round(st.dist - o.g.position.z), x: +o.x.toFixed(2), born: Math.round(st.dist), battBorn: Math.round(r.batt), pass: null }; seen.set(o, e); log.push(e); }
        if (e.pass === null && o.g.position.z >= -0.6) e.pass = { dx: +(__K.P.x - o.x).toFixed(2), u: +(__K.P.x - __K.P.cx).toFixed(2), itemU: +(o.x - __K.P.cx).toFixed(2), seg: st.seg, batt: Math.round(r.batt), y: +__K.P.y.toFixed(2), iy: +o.g.position.y.toFixed(2), gy: +__K.P.gy.toFixed(2) };
        if (o.got) e.got = 1;
      }
    } while (r.mode === 'play' && r.dist < maxDist && ++g < 40000);
    __K.setAuto(false);
    return { end: { mode: r.mode, dist: r.dist, why: r.why, batt: r.batt, T: r.T }, log };
  }, [maxDist, !!process.env.ALL]);
  console.log(JSON.stringify(out.end));
  for (const e of out.log) console.log(JSON.stringify(e));
  await b.close();
})();
