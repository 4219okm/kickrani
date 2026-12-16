/* ===== 축소판 실험실: 같은 도로를 두 운전자가 달린다 =====
   게임 코드를 그대로 옮긴 것이 아니라 원리를 보여 주는 축소판이다.
   속도는 초속 30m로 고정, 코스는 곧은 3차선(좌우 ±4m), 부스트와 날씨는 없다.
   칸 크기·시간 간격·값(비용)·점프 높이·충돌 판정 수치는 게임과 같다. */
(function () {
  'use strict';
  var DT = 0.075, K = 40, CELL = 0.115, HW = 4, V = 30, VLAT = 5.8, STEP = 1 / 60;
  var HALF = Math.ceil(HW / CELL), M = 2 * HALF + 1, RM = Math.floor(VLAT * 0.85 * DT / CELL + 0.05);
  // 반폭, 반길이, 높이 (m)
  var DIM = { car: [0.95, 2.4, 1.5], taxi: [0.95, 2.4, 1.5], bus: [1.3, 6, 3.4], cone: [0.25, 0.25, 0.8], ped: [0.3, 0.3, 1.8], fence: [2.8, 0.15, 1.15] };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var jumpY = function (t) { return t <= 0 || t >= 0.76 ? 0 : 7.6 * t - 10 * t * t; };
  function rng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var W = null, riders = null, scen = 0, playing = false, slow = false, acc = 0, last = 0, seed = 7;

  function rider(kind, u) {
    return { kind: kind, u: u, vx: 0, y: 0, vy: 0, air: false, jumps: 0, inv: 0, flash: 0, hits: 0, got: 0,
      C: new Float32Array((K + 1) * M), G: new Float32Array((K + 1) * M), NX: new Uint8Array((K + 1) * M), U: new Float32Array(K + 1), cand: null, best: u, cost: 0, tj: 9 };
  }
  function obs(kind, x, z, v, extra) { var o = { kind: kind, x: x, x0: x, z: z, v: v || 0, got: {}, go: 0, lc: 0, blinkT: 0 }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }
  function item(x, z) { return { kind: 'batt', item: true, x: x, x0: x, z: z, v: 0, got: {} }; }

  // 장면들: z는 앞쪽이 음수(지금 라이더 위치가 0), v는 그 물체의 속도(m/s)
  var SCENES = [
    { name: '옆에 붙은 차', dur: 6.5, start: -3,
      note: '내 차선 앞에는 느린 차, 바로 옆 차선에는 나와 거의 같은 속도의 차가 붙어 있고, 그 너머 차선은 비어 있습니다. 옛 방식은 빈 차선을 목적지로 고르고 옆 차를 가로질러 가다 부딪힙니다. 새 방식은 옆 차가 뒤로 처질 때까지 기다렸다가 빠져나갑니다.',
      make: function () { return [obs('car', -3, -75, 8), obs('car', 0, -1.5, 28)]; } },
    { name: '깜빡이 켠 택시', dur: 5.5, start: 0,
      note: '오른쪽 차선의 택시가 깜빡이를 켜고 0.9초 뒤 내 차선으로 넘어옵니다. 옛 방식은 택시가 지나갈 범위 전체를 막힌 것으로 보고 왼쪽으로 피했다가, 택시가 넘어온 뒤 다시 오른쪽으로 크게 꺾습니다. 새 방식은 격자에 택시가 "내가 그 옆을 지날 때 있을 자리"를 칠하므로, 처음부터 택시가 비울 차선으로 갑니다.',
      make: function () { return [obs('taxi', 3, -42, 12, { lc: 1, tx: 0 }), obs('car', -3, -64, 10)]; } },
    { name: '차 너머의 배터리', dur: 5, start: -3,
      note: '배터리가 가운데 차선의 차 너머 오른쪽에 있습니다. 새 방식은 3초 앞까지의 길을 통째로 계산하므로, 차에 닿기 전에 미리 앞을 건너가 배터리를 먹습니다. 옛 방식은 가까워진 뒤에야 움직여 배터리를 놓칩니다.',
      make: function () { return [obs('car', 0, -40, 14), item(1.5, -75), obs('car', -3, -95, 10)]; } },
    { name: '넘어야 하는 울타리', dur: 5, start: 1.5,
      note: '울타리가 길 전체를 막고 있어 옆으로는 못 피합니다. 높이 1.22m까지는 한 번 점프로 넘을 수 있어, 격자에는 "막힘(1000)"이 아니라 "점프(6)"로 옅게 칠해집니다. 두 방식 모두 넘지만 시점이 다릅니다. 옛 방식은 닿기 0.22초 전에 반사적으로, 새 방식은 꼭대기가 울타리 위에 오도록 0.38초 전에 뜁니다.',
      make: function () { return [obs('fence', -2.4, -58, 0), obs('fence', 2.4, -58, 0), item(1.5, -84)]; } },
    { name: '무단횡단', dur: 5.5, start: 3,
      note: '오른쪽 인도의 보행자는 내가 가까워지면 길을 건너기 시작합니다. 언제 출발해 내가 지날 때 어디까지 와 있을지를 계산하므로, 격자에는 세로 기둥이 아니라 왼쪽으로 기울어진 띠로 칠해집니다. 이 장면은 두 방식 모두 피합니다. 차이는 격자에서 보입니다.',
      make: function () { return [obs('ped', 6, -88, 0, { dir: -1, walk: 1.5 }), obs('car', 0, -30, 22)]; } },
    { name: '무작위 교통', dur: 1e9, start: 0, random: true,
      note: '차·버스·콘·배터리가 무작위로 나옵니다(시드를 고정해 다시 틀어도 같은 순서). 두 운전자가 같은 도로를 달리고, 충돌 횟수가 아래에 쌓입니다. 부딪혀도 멈추지 않고 1.5초 무적 뒤 계속 달립니다.',
      make: function () { return []; } }
  ];

  function reset(keepScore) {
    var s = SCENES[scen], old = riders;
    W = { t: 0, obs: s.make(), rnd: rng(seed), nextCar: 20, nextItem: 40, nextCone: 150 };
    riders = { old: rider('old', s.start), neu: rider('new', s.start) };
    if (keepScore && old) { riders.old.hits = old.old.hits; riders.neu.hits = old.neu.hits; riders.old.got = old.old.got; riders.neu.got = old.neu.got; }
    acc = 0; plan(riders.old); plan(riders.neu);
  }

  /* ---------- 새 방식: 시공간 격자에서 가장 싼 길 ---------- */
  function planNew(r) {
    var C = r.C, G = r.G, NX = r.NX, U = r.U, k, i, row;
    var land = r.air ? (r.vy + Math.sqrt(r.vy * r.vy + 40 * Math.max(0, r.y))) / 20 : 0, free = r.inv - 0.1, nose = 3, J = [];
    var Y = function (k) { var t = k * DT; return r.air ? Math.max(0, r.y + r.vy * t - 10 * t * t) : 0; };
    for (k = 0; k <= K; k++) { row = k * M; for (i = 0; i < M; i++) { var a = Math.abs((i - HALF) * CELL), lim = HW - 0.06; C[row + i] = a > lim ? 3000 : a > lim - 0.4 ? (a - lim + 0.4) * 1.5 : 0; } }
    var mark = function (k, lo, hi, add, prox) {
      var row = k * M, a = Math.ceil(lo / CELL + HALF), b = Math.floor(hi / CELL + HALF), np = prox ? Math.ceil(1 / CELL) : 0;
      for (var i = Math.max(0, a - np); i <= Math.min(M - 1, b + np); i++) {
        if (i >= a && i <= b) { C[row + i] += add; continue; }
        var u = (i - HALF) * CELL, g = i < a ? lo - u : u - hi, n = 1 - g / 0.35;
        if (g < 1) C[row + i] += prox * (1 - g) + (n > 0 ? 12 * n * n : 0);
      }
    };
    W.obs.forEach(function (o) {
      var z0 = o.z; if (z0 > 14 || z0 < -(V * K * DT + 70)) return;
      var k, kb = 0, zb = 1e9;
      if (o.item) {
        if (o.got[r.kind]) return;
        for (k = 0; k <= K; k++) { var zz = Math.abs(z0 + V * k * DT); if (zz < zb) { zb = zz; kb = k; } }
        if (zb > 1.1 + V * DT * 0.5 || Math.abs(1 - (Y(kb) + 1)) > 1.05) return;
        mark(kb, o.x - 0.6, o.x + 0.6, -20 * (1 - 0.3 * kb / K), 0); if (r.rec) r.rec.push({ o: o, k0: kb, k1: kb, jmp: 0, val: -20 * (1 - 0.3 * kb / K) }); return;
      }
      var D = DIM[o.kind], vz = o.v, hz = D[1], hx = D[0], h = D[2], xAt = null, x0 = o.x, tg, wait, sg, far;
      if (o.kind === 'ped') { // 가까워지면 출발해 계속 건넌다
        tg = o.go ? 0 : 1e9; var A = Math.abs(x0) / 1.6 * 0.55 + 0.2;
        if (!o.go) for (k = 0; k <= K; k++) if (z0 + V * k * DT > -V * A - 6) { tg = k * DT; break; }
        xAt = function (t) { return t <= tg ? x0 : x0 + o.dir * o.walk * (t - tg); }; hx += 0.25;
      } else if (o.lc === 1) { // 깜빡이 0.9초 뒤 초속 2.6m로 옆 차선으로
        wait = Math.max(0, 0.9 - o.blinkT); sg = Math.sign(o.tx - x0); far = Math.abs(o.tx - x0);
        xAt = function (t) { return x0 + sg * Math.min(far, 2.6 * Math.max(0, t - wait)); }; hx += 0.15;
      }
      var zc = hz + 0.75 + Math.abs(z0) * 0.02, hxh = hx + 0.34, k0 = -1, k1 = -1, rel = V - vz, kz = z0 >= 0 ? -z0 / Math.max(1, rel) / DT : K + 1, zp = z0, z;
      for (k = 0; k <= K; k++) { z = z0 + rel * k * DT; if (k && zp < 0 && z >= 0) kz = k - 1 - zp / (z - zp); zp = z; if (Math.abs(z) <= zc + Math.abs(rel) * DT * 0.5) { if (k0 < 0) k0 = k; k1 = k; } }
      if (k0 < 0) return;
      // 뛰어넘을 수 있나: 1 한 번 점프, 2 공중에서 한 번 더, 3 땅에서 연속 두 번
      var need = h + 0.12, tMid = kz * DT, half2 = (hz + 0.75) / Math.max(1, rel), tIn = tMid - half2, tOut = tMid + half2, jmp = 0, tj = 0;
      if (h <= 2.05) {
        if (h <= 1.22) { tj = Math.max(0, tMid - 0.38, land); if (jumpY(tIn - tj) >= need && jumpY(tOut - tj) >= need) jmp = 1; }
        if (!jmp && r.air && r.jumps < 2) { tj = Math.max(0, tMid - 0.34); var ya = r.y + r.vy * tj - 10 * tj * tj, y2 = function (t) { return t < 0 ? 0 : ya + 6.8 * t - 10 * t * t; }; if (tj < land && y2(tIn - tj) >= need && y2(tOut - tj) >= need) jmp = 2; }
        if (!jmp && !r.air) { tj = Math.max(0, tMid - 0.72); var y3 = function (t) { return t < 0.38 ? jumpY(t) : 1.444 + 6.8 * (t - 0.38) - 10 * (t - 0.38) * (t - 0.38); }; if (y3(tIn - tj) >= need && y3(tOut - tj) >= need) jmp = 3; }
      }
      var jc = jmp === 1 ? 6 : 40, rows = [], kf = -1, lf = 0, hf = 0;
      if (r.rec) r.rec.push({ o: o, k0: k0, k1: k1, jmp: jmp, val: jmp ? jc : 1000 - 5 * k0 });
      for (k = k0; k <= k1; k++) {
        var t = k * DT; if (t < free) continue;
        if (Y(k) >= h + 0.06) continue;
        z = z0 + rel * t;
        var d0 = rel > 0.5 ? clamp((-zc - z) / rel, -DT / 2, DT / 2) : -DT / 2, d1 = rel > 0.5 ? clamp((zc - z) / rel, -DT / 2, DT / 2) : DT / 2;
        var ua = xAt ? xAt(t + d0) : x0, ub = xAt ? xAt(t + d1) : x0, lo = Math.min(ua, ub) - hxh, hi = Math.max(ua, ub) + hxh;
        mark(k, lo, hi, jmp ? jc : 1000 - 5 * k, 2); if (jmp) rows.push(k, lo, hi);
        if (kf < 0) { kf = k; lf = lo; hf = hi; }
      }
      for (var n = 1; n <= nose && kf - n >= 0; n++) if ((kf - n) * DT >= free) mark(kf - n, lf, hf, jmp ? jc : 60, 0);
      if (rows.length) J.push({ tj: tj, air: jmp === 2, rows: rows });
    });
    // 맨 끝 줄에서 지금 줄로 거꾸로: 이 칸에서 끝까지 가는 가장 싼 값
    for (i = 0; i < M; i++) G[K * M + i] = C[K * M + i];
    for (k = K - 1; k >= 0; k--) {
      row = k * M; var nxt = row + M, mv = CELL * 0.5 * (1 + k * 0.03);
      for (i = 0; i < M; i++) {
        var b = G[nxt + i], bj = i;
        for (var j = Math.max(0, i - RM); j <= Math.min(M - 1, i + RM); j++) { var g = G[nxt + j] + Math.abs(j - i) * mv; if (g < b - 1e-6) { b = g; bj = j; } }
        G[row + i] = C[row + i] + b; NX[row + i] = bj;
      }
    }
    var i0 = clamp(Math.round(r.u / CELL) + HALF, 0, M - 1); i = i0; U[0] = (i0 - HALF) * CELL;
    for (k = 0; k < K; k++) { i = NX[k * M + i]; U[k + 1] = (i - HALF) * CELL; }
    var tjBest = 9, air = false;
    J.forEach(function (j) { var on = false; for (var n = 0; n < j.rows.length && !on; n += 3) { var c = U[j.rows[n]] / CELL + HALF; on = c > Math.ceil(j.rows[n + 1] / CELL + HALF) - 0.5 && c < Math.floor(j.rows[n + 2] / CELL + HALF) + 0.5; } if (on && j.tj < tjBest) { tjBest = j.tj; air = j.air; } });
    r.tj = tjBest; r.cost = G[i0]; r.jumpNow = tjBest <= STEP * 0.5 && (air ? r.air && r.jumps < 2 : !r.air);
    // 계획한 길의 속도로 조향하고, 조향 지연만큼 더 세게 명령한다
    var want = (U[1] - U[0]) / DT + (U[0] - r.u) * 6;
    return clamp(r.vx + (want - r.vx) / Math.min(1, STEP * 20), -VLAT, VLAT);
  }

  /* ---------- 옛 방식: 목적지 후보 15개에 점수 ---------- */
  function planOld(r) {
    var lo = -HW + 0.5, hi = HW - 0.5, N = 15, H = 3.2, best = r.u, bc = 1e9, jumpNow = false, cand = [];
    for (var i = 0; i < N; i++) {
      var x = lo + (hi - lo) * i / (N - 1), c = Math.abs(x - r.u) * 0.3 + Math.abs(x) * 0.04, hop = false;
      for (var n = 0; n < W.obs.length; n++) {
        var o = W.obs[n], D = DIM[o.kind], veh = o.kind === 'car' || o.kind === 'taxi' || o.kind === 'bus';
        var z = o.z, len = (veh ? D[1] * 2 : 1) / 2 + 0.6; if (z > len + 1) continue;
        var t = Math.max(0, -z - len) / Math.max(1, V - o.v); if (t > H) continue;
        var ox = o.x, hx = D ? D[0] : 0.5;
        if (o.item) { if (!o.got[r.kind] && Math.abs(x - ox) < 0.7) c -= 1.5 / (t + 0.5); continue; }
        if (o.kind === 'ped') { var sw = o.dir * o.walk * (t + 0.4); ox += sw / 2; hx += Math.abs(sw) / 2; }
        if (o.lc === 1) { hx += Math.abs(o.tx - ox) / 2; ox = (ox + o.tx) / 2; }
        var gap = Math.abs(x - ox) - hx - 0.5;
        if (gap < 0) { c += 100 + (H - t) * 20; if (t < 0.22 && D[2] < 1.3) hop = true; } else if (gap < 1.2) c += (1.2 - gap) * 6 / (t + 0.3);
      }
      cand.push([x, c]); if (c < bc) { bc = c; best = x; jumpNow = hop; }
    }
    r.cand = cand; r.best = best; r.cost = bc; r.jumpNow = jumpNow && !r.air;
    return clamp((best - r.u) * 7, -VLAT, VLAT);
  }
  function plan(r) { r.target = r.kind === 'new' ? planNew(r) : planOld(r); }

  /* ---------- 세상 한 걸음 ---------- */
  function spawn() {
    var R = W.rnd, lanes = [-3, 0, 3];
    W.nextCar -= V * STEP; W.nextItem -= V * STEP; W.nextCone -= V * STEP;
    if (W.nextCar <= 0) { var l = lanes[Math.floor(R() * 3)], v = 9 + R() * 6, bus = R() < 0.12; W.nextCar = 14 + R() * 20;
      if (!W.obs.some(function (o) { return !o.item && Math.abs(o.x - l) < 1 && o.z < -85; })) W.obs.push(obs(bus ? 'bus' : 'car', l, bus ? -126 : -120, bus ? 8 : v)); }
    if (W.nextItem <= 0) { W.nextItem = 55 + R() * 40; W.obs.push(item(R() < 0.5 ? -1.5 : 1.5, -118)); }
    if (W.nextCone <= 0) { W.nextCone = 90 + R() * 80; var cx = R() < 0.5 ? -1.5 : 1.5; for (var q = 0; q < 3; q++) W.obs.push(obs('cone', cx + (R() - 0.5) * 0.4, -118 - q * 6, 0)); }
  }
  function stepRider(r) {
    plan(r); if (r.jumpNow) { if (!r.air) { r.vy = 7.6; r.air = true; r.jumps = 1; } else if (r.jumps < 2) { r.vy = 6.8; r.jumps = 2; } }
    r.vx += (r.target - r.vx) * Math.min(1, STEP * 20); r.u += r.vx * STEP;
    if (r.u > HW) { r.u = HW; r.vx = Math.min(0, r.vx); } if (r.u < -HW) { r.u = -HW; r.vx = Math.max(0, r.vx); }
    r.vy -= 20 * STEP; r.y += r.vy * STEP; if (r.y <= 0) { r.y = 0; r.vy = 0; r.air = false; r.jumps = 0; }
    r.inv = Math.max(0, r.inv - STEP); r.flash = Math.max(0, r.flash - STEP);
    W.obs.forEach(function (o) {
      var dx = Math.abs(o.x - r.u);
      if (o.item) { if (!o.got[r.kind] && Math.abs(o.z) < 1.1 && dx < 0.9 && r.y < 1.08) { o.got[r.kind] = 1; r.got++; } return; }
      var D = DIM[o.kind];
      if (r.inv <= 0 && Math.abs(o.z) < D[1] + 0.55 && dx < D[0] + 0.28 && r.y < D[2]) { r.hits++; r.inv = 1.5; r.flash = 0.7; if (W.log) W.log.push({ t: +W.t.toFixed(2), who: r.kind, u: +r.u.toFixed(2), vx: +r.vx.toFixed(1), y: +r.y.toFixed(2), hit: [o.kind, +o.x.toFixed(2), +o.z.toFixed(1), o.v], near: W.obs.filter(function (q) { return !q.item && q !== o && q.z > -40 && q.z < 12; }).map(function (q) { return [q.kind, +q.x.toFixed(2), +q.z.toFixed(1), q.v]; }) }); }
    });
  }
  function step() {
    var s = SCENES[scen];
    W.t += STEP;
    W.obs.forEach(function (o) {
      o.z += (V - o.v) * STEP;
      if (o.kind === 'ped') { if (!o.go && o.z > -V * (Math.abs(o.x) / 1.6 * 0.55 + 0.2) - 6) o.go = 1; if (o.go) o.x += o.dir * o.walk * STEP; }
      if (o.lc === 1) { o.blinkT += STEP; if (o.blinkT > 0.9) { var d = o.tx - o.x, m = 2.6 * STEP; if (Math.abs(d) <= m) { o.x = o.tx; o.lc = 0; } else o.x += Math.sign(d) * m; } }
    });
    W.obs = W.obs.filter(function (o) { return o.z < 30; });
    if (s.random) spawn();
    stepRider(riders.old); stepRider(riders.neu);
    if (W.t >= s.dur) reset(true);
  }

  /* ---------- 그리기 ---------- */
  var cv = {}, cx = {}, css = {}, PW = 232, PH = 400, TOP = 14, BOT = 26, LEFT = 26;
  function tok() { var st = getComputedStyle(document.documentElement), g = function (n) { return st.getPropertyValue(n).trim(); };
    css = { surface: g('--surface'), ink: g('--ink'), ink2: g('--ink-2'), rule: g('--rule'), grid: g('--grid'), s1: g('--series-1'), s2: g('--series-2'), s3: g('--series-3'), crit: g('--critical'), neutral: g('--div-mid'), pos: g('--div-pos'), neg: g('--div-neg'), obs: g('--obstacle') }; }
  function setup(id) { var c = document.getElementById(id), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = PW * dpr; c.height = PH * dpr; c.style.width = PW + 'px'; c.style.height = PH + 'px'; var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); cv[id] = c; cx[id] = x; }
  var X = function (u) { return LEFT + (u + HW) / (2 * HW) * (PW - LEFT - 8); }, Yd = function (d) { return PH - BOT - d / (V * K * DT) * (PH - TOP - BOT); };
  function mix(a, b, t) { var p = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }, A = p(a), B = p(b); return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')'; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function axes(g, yLabels) {
    g.font = '11px ' + getComputedStyle(document.body).fontFamily; g.fillStyle = css.ink2; g.textAlign = 'right'; g.textBaseline = 'middle';
    yLabels.forEach(function (l) { g.fillText(l[1], LEFT - 5, Yd(l[0])); });
    g.textAlign = 'center'; g.textBaseline = 'top'; [-3, 0, 3].forEach(function (u) { g.fillText((u > 0 ? '+' : '') + u, X(u), PH - BOT + 6); });
  }
  function drawRoad(id, r) {
    var g = cx[id], col = r.kind === 'new' ? css.s1 : css.s2, k;
    g.clearRect(0, 0, PW, PH); g.fillStyle = css.surface; g.fillRect(0, 0, PW, PH);
    g.strokeStyle = css.rule; g.lineWidth = 1; g.setLineDash([]); [-HW, HW].forEach(function (u) { g.beginPath(); g.moveTo(X(u), TOP); g.lineTo(X(u), PH - BOT); g.stroke(); });
    g.setLineDash([6, 7]); [-1.5, 1.5].forEach(function (u) { g.beginPath(); g.moveTo(X(u), TOP); g.lineTo(X(u), PH - BOT); g.stroke(); }); g.setLineDash([]);
    axes(g, [[0, '0'], [30, '30'], [60, '60'], [90, '90m']]);
    g.save(); g.beginPath(); g.rect(LEFT - 2, TOP, PW - LEFT, PH - TOP - BOT + 10); g.clip();
    W.obs.forEach(function (o) {
      var d = -o.z, px = X(o.x), py = Yd(d);
      if (o.item) { if (o.got[r.kind]) return; g.fillStyle = css.s3; g.beginPath(); g.moveTo(px, py - 7); g.lineTo(px + 6, py); g.lineTo(px, py + 7); g.lineTo(px - 6, py); g.closePath(); g.fill(); return; }
      var D = DIM[o.kind], w = 2 * D[0] / (2 * HW) * (PW - LEFT - 8), h = Math.max(7, 2 * D[1] / (V * K * DT) * (PH - TOP - BOT));
      g.fillStyle = css.obs;
      if (o.kind === 'cone') { g.beginPath(); g.moveTo(px, py - 6); g.lineTo(px + 5, py + 5); g.lineTo(px - 5, py + 5); g.closePath(); g.fill(); }
      else if (o.kind === 'ped') { g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); }
      else if (o.kind === 'fence') { rr(g, px - w / 2, py - 2.5, w, 5, 2); g.fill(); }
      else { rr(g, px - w / 2, py - h / 2, w, h, 3); g.fill(); if (o.lc === 1 && Math.floor(W.t * 5) % 2 === 0) { g.fillStyle = css.s2; g.fillRect(o.tx < o.x ? px - w / 2 - 4 : px + w / 2 + 1, py - h / 2, 3, 4); } }
    });
    if (r.kind === 'new') { g.strokeStyle = css.surface; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (k = 0; k <= K; k++) { var px2 = X(k ? r.U[k] : r.u), py2 = Yd(V * k * DT); if (k) g.lineTo(px2, py2); else g.moveTo(px2, py2); } g.stroke(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); }
    else if (r.cand) { // 후보별 벌점 막대와 고른 목적지
      r.cand.forEach(function (c) { var hgt = clamp(Math.log(1 + Math.max(0, c[1])) / Math.log(300), 0, 1) * 34; g.fillStyle = css.rule; g.fillRect(X(c[0]) - 4, Yd(0) - 46 - hgt, 8, hgt + 1); });
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(X(r.u), Yd(0)); g.lineTo(X(r.best), Yd(0) - 46); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(X(r.best), Yd(0) - 46, 4, 0, 7); g.fill();
    }
    g.restore();
    var rx = X(r.u), ry = Yd(0), sc = 1 + r.y * 0.35;
    if (r.y > 0.02) { g.strokeStyle = css.ink2; g.lineWidth = 1; g.beginPath(); g.arc(rx, ry, 7 * sc + 3, 0, 7); g.stroke(); }
    g.globalAlpha = r.inv > 0 && Math.floor(W.t * 12) % 2 ? 0.35 : 1; g.fillStyle = col; g.beginPath(); g.moveTo(rx, ry - 9 * sc); g.lineTo(rx + 6 * sc, ry + 6 * sc); g.lineTo(rx - 6 * sc, ry + 6 * sc); g.closePath(); g.fill(); g.globalAlpha = 1;
    if (r.flash > 0) { g.strokeStyle = css.crit; g.lineWidth = 2; g.beginPath(); g.arc(rx, ry, 16 + (0.7 - r.flash) * 22, 0, 7); g.stroke(); g.fillStyle = css.crit; g.font = '600 12px ' + getComputedStyle(document.body).fontFamily; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('충돌', clamp(rx, LEFT + 16, PW - 22), ry - 20); }
  }
  function drawGrid() {
    var g = cx.labGrid, r = riders.neu, k, i, cw = (PW - LEFT - 8) / M, ch = (PH - TOP - BOT) / (K + 1);
    g.clearRect(0, 0, PW, PH); g.fillStyle = css.surface; g.fillRect(0, 0, PW, PH);
    for (k = 0; k <= K; k++) for (i = 0; i < M; i++) {
      var c = r.C[k * M + i], t = c > 0 ? clamp(Math.log(1 + c) / Math.log(1001), 0, 1) : clamp(-c / 20, 0, 1);
      g.fillStyle = c >= 0 ? mix(css.neutral, css.pos, t) : mix(css.neutral, css.neg, t);
      g.fillRect(LEFT + i * cw, PH - BOT - (k + 1) * ch, cw + 0.6, ch + 0.6);
    }
    axes(g, [[0, '지금'], [30, '1초'], [60, '2초'], [90, '3초']]);
    g.strokeStyle = css.surface; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    for (k = 0; k <= K; k++) { var px = X(r.U[k]), py = PH - BOT - (k + 0.5) * ch; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke(); g.strokeStyle = css.ink; g.lineWidth = 2; g.stroke();
  }
  function draw() {
    drawRoad('labOld', riders.old); drawRoad('labNew', riders.neu); drawGrid();
    var a = document.getElementById('labOldStat'), b = document.getElementById('labNewStat'), c = document.getElementById('labPlanStat');
    a.textContent = '충돌 ' + riders.old.hits + '회 · 배터리 ' + riders.old.got + '개'; b.textContent = '충돌 ' + riders.neu.hits + '회 · 배터리 ' + riders.neu.got + '개';
    c.textContent = '이 길의 값 ' + (Math.round(riders.neu.cost * 10) / 10) + (riders.neu.tj < 9 ? ' · 점프까지 ' + riders.neu.tj.toFixed(2) + '초' : '');
  }
  function frame(now) {
    if (!playing) return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt * (slow ? 0.25 : 1);
    var n = 0; while (acc >= STEP && n++ < 12) { step(); acc -= STEP; }
    draw(); requestAnimationFrame(frame);
  }
  function setPlaying(p) { playing = p; var b = document.getElementById('labPlay'); b.textContent = p ? '멈춤' : '재생'; b.setAttribute('aria-pressed', p); if (p) { last = performance.now(); requestAnimationFrame(frame); } }
  function pick(n) { scen = n; reset(false); document.getElementById('labNote').textContent = SCENES[n].note; Array.prototype.forEach.call(document.querySelectorAll('#labScenes button'), function (b, i) { b.setAttribute('aria-pressed', i === n); }); draw(); }

  function init() {
    if (!document.getElementById('labOld')) return;
    tok(); ['labOld', 'labNew', 'labGrid'].forEach(setup);
    var box = document.getElementById('labScenes');
    SCENES.forEach(function (s, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = s.name; b.addEventListener('click', function () { pick(i); }); box.appendChild(b); });
    document.getElementById('labPlay').addEventListener('click', function () { setPlaying(!playing); });
    document.getElementById('labStep').addEventListener('click', function () { setPlaying(false); for (var i = 0; i < 6; i++) step(); draw(); });
    document.getElementById('labSlow').addEventListener('change', function (e) { slow = e.target.checked; });
    document.getElementById('labAgain').addEventListener('click', function () { reset(false); draw(); });
    var mq = window.matchMedia('(prefers-color-scheme: dark)'), re = function () { tok(); draw(); };
    if (mq.addEventListener) mq.addEventListener('change', re);
    new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    pick(0);
  }
  // 시험용: 그리지 않고 장면을 돌려 결과만 본다
  window.__lab = { scenes: SCENES, obs: obs, item: item, trace: function (n, sec, every) { scen = n; reset(false); var out = [], c = 0; for (var i = 0; i < sec / STEP; i++) { step(); if (++c % Math.round(every / STEP) === 0) out.push({ t: +W.t.toFixed(2), old: [+riders.old.u.toFixed(2), +riders.old.y.toFixed(2), riders.old.hits], neu: [+riders.neu.u.toFixed(2), +riders.neu.y.toFixed(2), riders.neu.hits], obs: W.obs.filter(function (o) { return !o.item && o.kind !== 'cone'; }).map(function (o) { return [o.kind, +o.x.toFixed(2), +o.z.toFixed(1)]; }) }); } return out; },
    // 설명 그림용: 정해 둔 한 장면을 한 번 계획해서, 도로 위 물체와 격자·길을 함께 돌려준다 (실험실의 진행 상태는 건드리지 않는다)
    snapshot: function () {
      var keep = W, r = rider('new', 0), list = [
        { o: obs('car', 0, -45, 10), label: '느린 차', sub: '초속 10m' },
        { o: obs('car', 3, -7, 26), label: '옆 차선의 차', sub: '초속 26m' },
        { o: obs('cone', -3, -30, 0), label: '콘', sub: '서 있음' },
        { o: item(-1.5, -66), label: '배터리', sub: '' }];
      W = { t: 0, obs: list.map(function (x) { return x.o; }) }; r.rec = []; planNew(r); W = keep;
      return { start: 0, M: M, K: K, V: V, DT: DT, HW: HW, C: r.C, U: r.U, cost: r.cost, tj: r.tj, obs: list.map(function (x, n) {
        var rec = r.rec.filter(function (q) { return q.o === x.o; })[0] || {}, D = DIM[x.o.kind] || [0.6, 0.4];
        return { n: n + 1, x: x.o.x, z: x.o.z, v: x.o.v, hx: D[0], hz: D[1], item: !!x.o.item, label: x.label, sub: x.sub, k0: rec.k0, k1: rec.k1, jmp: rec.jmp || 0, val: rec.val }; }) };
    },
    run: function (n, sec, sd, log) { scen = n; if (sd) seed = sd; reset(false); if (log) W.log = log; for (var i = 0; i < sec / STEP; i++) step(); return { old: riders.old.hits, neu: riders.neu.hits, oldGot: riders.old.got, neuGot: riders.neu.got, t: W.t }; }, init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
