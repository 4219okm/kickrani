// Suggests a mission's medal times from the auto-drive's rides: node tools/medals.cjs <id> [runs=10]
// The median bot time b gives dev b*0.97, gold b*1.05, silver b*1.2, bronze b*1.4 (one decimal). The bot rarely gets a PERFECT,
// so a person who does can beat the developer medal.
const K = require('../docs/autodrive/tools/kick.js');
(async () => {
  const id = process.argv[2], runs = +(process.argv[3] || 10);
  if (!id) { console.error('usage: node tools/medals.cjs <id> [runs]'); process.exit(2); }
  const b = await K.launch();
  try {
    const p = await K.open(b), times = [];
    for (let i = 0; i < runs; i++) {
      const r = await p.evaluate(id => { __K.setAuto(true); __K.startMission(id); __K.sim(400); return __K.run.res ? { t: __K.run.res.time, g: __K.run.res.grades, f: __K.run.res.falls } : null; }, id);
      if (!r) { console.error('run', i + 1, 'did not finish'); continue; }
      times.push(r.t); console.error('run', i + 1, r.t.toFixed(2), 's', JSON.stringify(r.g), 'falls', r.f);
    }
    if (!times.length) process.exit(1);
    times.sort((a, c) => a - c); const n = times.length, m = n % 2 ? times[(n - 1) / 2] : (times[n / 2 - 1] + times[n / 2]) / 2;
    const r1 = v => Math.round(v * 10) / 10;
    console.log(JSON.stringify({ id, runs: n, median: r1(m), medals: { dev: r1(m * .97), gold: r1(m * 1.05), silver: r1(m * 1.2), bronze: r1(m * 1.4) } }));
  } finally { await b.close(); }
})();
