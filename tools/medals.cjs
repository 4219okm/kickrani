// Suggests a mission's medal times from the auto-drive's rides: node tools/medals.cjs <id> [runs=10]
// From the median bot ride b: dev is that ride with every ring a PERFECT (js/mission.js medalTimes), gold b*1.05, silver b*1.2, bronze b*1.4.
// The bot steers for the ring's centre and often gets PERFECTs already, so the developer medal asks a person to ride as well as it does.
const K = require('../docs/autodrive/tools/kick.js');
(async () => {
  const id = process.argv[2], runs = +(process.argv[3] || 10);
  if (!id) { console.error('usage: node tools/medals.cjs <id> [runs]'); process.exit(2); }
  const b = await K.launch();
  try {
    const p = await K.open(b), times = [];
    for (let i = 0; i < runs; i++) {
      const r = await p.evaluate(id => { __K.setAuto(true); __K.startMission(id); __K.sim(400); return __K.run.res ? { t: __K.run.res.time, g: __K.run.res.grades, f: __K.run.res.falls, n: __K.run.hs.length } : null; }, id);
      if (!r) { console.error('run', i + 1, 'did not finish'); continue; }
      times.push(r); console.error('run', i + 1, r.t.toFixed(2), 's', JSON.stringify(r.g), 'falls', r.f);
    }
    if (!times.length) process.exit(1);
    times.sort((a, c) => a.t - c.t); const n = times.length, med = times[(n - 1) >> 1];   // the median ride (the lower middle one when even)
    const { medalTimes } = await import('../js/mission.js');
    console.log(JSON.stringify({ id, runs: n, median: med.t, medals: medalTimes(med.t, med.n - med.g.PERFECT) }));
  } finally { await b.close(); }
})();
