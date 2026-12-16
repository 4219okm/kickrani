// Runs the toy lab without a browser: each scene, how many crashes and batteries for each driver
global.window = global; global.document = { getElementById: () => null, readyState: 'complete', addEventListener() {} };
require('./demo.js');
const L = global.__lab;
L.scenes.forEach((s, n) => { if (!s.random) console.log(n, s.name, JSON.stringify(L.run(n, s.dur - 0.1))); });
const tot = { old: 0, neu: 0, oldGot: 0, neuGot: 0 };
for (const sd of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { const r = L.run(5, 120, sd); for (const k in tot) tot[k] += r[k]; console.log('random seed', sd, JSON.stringify(r)); }
console.log('10 seeds x 120 s:', JSON.stringify(tot));
