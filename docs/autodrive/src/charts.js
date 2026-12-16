/* 연구 노트의 그림과 그래프. 숫자는 모두 window.DATA(측정 기록에서 만든 묶음)에서 온다. */
(function () {
  'use strict';
  var D = window.DATA, NS = 'http://www.w3.org/2000/svg', tip = document.getElementById('tip');
  function S(tag, a, parent, text) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function H(tag, a, parent, text) { var e = document.createElement(tag); for (var k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function svg(id, w, h, label) { var host = document.getElementById(id); host.innerHTML = ''; return S('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'img', 'aria-label': label, style: 'display:block;max-width:none' }, host); }
  function hover(el, text) {
    var show = function (e) { tip.textContent = text; tip.classList.add('on'); var x = e.clientX || 0, y = e.clientY || 0, r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, x + 12)) + 'px'; tip.style.top = Math.max(8, y - r.height - 12) + 'px'; };
    el.addEventListener('pointerenter', show); el.addEventListener('pointermove', show); el.addEventListener('pointerleave', function () { tip.classList.remove('on'); });
  }
  function table(id, head, rows) { var host = document.getElementById(id); host.innerHTML = ''; var t = H('table', { 'class': 'data' }, host), tr = H('tr', {}, H('thead', {}, t)), tb = H('tbody', {}, t); head.forEach(function (h, i) { H('th', i ? { 'class': 'n' } : {}, tr, h); }); rows.forEach(function (r) { var x = H('tr', {}, tb); r.forEach(function (c, i) { H('td', i ? { 'class': 'n' } : {}, x, c); }); }); }
  function legend(id, items) { var host = document.getElementById(id); host.innerHTML = ''; items.forEach(function (it) { var li = H('li', {}, host); H('i', { 'class': it[2] || '', style: (it[2] ? 'border-color:' : 'background:') + it[1] }, li); li.appendChild(document.createTextNode(it[0])); }); }
  var V = {}; D.versions.forEach(function (v) { V[v.id] = v; });
  var C = { fin: 'var(--series-1)', veh: 'var(--series-2)', ped: 'var(--series-3)', obj: 'var(--series-4)', batt: 'var(--series-5)' };
  var CN = { fin: '완주', veh: '차량과 충돌', ped: '사람·자전거·고라니와 충돌', obj: '시설물과 충돌', batt: '배터리 방전' };
  var KIND = { car: '승용차', taxi: '택시', bus: '버스', oncoming: '마주 오는 차', bike: '자전거', walker: '보행자', pwalk: '보행자', jogger: '달리는 사람', ped: '무단횡단 보행자', pbike: '자전거', shopper: '쇼핑객', gorani: '고라니', waiting: '서 있는 사람', furn: '벤치·시설물', pole: '기둥', tree: '가로수', cone: '콘', fence: '울타리', jersey: '방호벽', planter: '화분', kiosk: '키오스크', batt: '배터리 방전' };
  var SEG = { road: '차도', curb: '턱', walk: '인도', ramp: '경사로', deck: '육교', door: '문', mall: '실내', cross: '횡단보도', park: '공원길' };
  var fin = D.final;

  /* ---------- 글 속의 숫자 ---------- */
  var flat = {};
  D.versions.forEach(function (v) { for (var k in v) flat[v.id + '.' + k] = v[k]; flat[v.id + '.smashPer'] = (v.smash / Math.max(1, v.boosts)).toFixed(2); });
  for (var k in D.old) flat['old.' + k] = D.old[k];
  for (var k2 in D.lab) flat['lab.' + k2] = D.lab[k2];
  for (var k4 in D.totals) flat['tot.' + k4] = D.totals[k4];
  for (var k3 in V[fin.clear]) flat['final.' + k3] = V[fin.clear][k3];
  flat['final.smashPer'] = flat[fin.clear + '.smashPer'];
  function bind() { Array.prototype.forEach.call(document.querySelectorAll('[data-v]'), function (e) { var v = flat[e.getAttribute('data-v')]; e.textContent = v == null ? '?' : typeof v === 'number' ? v.toLocaleString('ko-KR') : v; }); }
  bind();
  Array.prototype.forEach.call(document.querySelectorAll('[data-table]'), function (b) { b.addEventListener('click', function () { var t = document.getElementById(b.getAttribute('data-table')), on = t.hidden; t.hidden = !on; b.setAttribute('aria-expanded', on); b.textContent = on ? '표 닫기' : '표로 보기'; }); });

  /* ---------- 한눈에 보기 ---------- */
  (function () {
    var host = document.getElementById('tiles'), f = V[fin.clear], h = V[fin.held], r = V[fin.rain], s = V[fin.slow];
    [['맑은 날 100번 중 완주', f.finished + '<small> / ' + f.runs + '</small>', '옛 방식 ' + V.v0.finished + ' / ' + V.v0.runs],
     ['주행 거리 중간값', (f.median / 1000).toFixed(1) + '<small> km (완주)</small>', '옛 방식 ' + V.v0.median + 'm'],
     ['처음 보는 주행 100번 중 완주', h.finished + '<small> / ' + h.runs + '</small>', '고치는 동안 보지 않은 시드'],
     ['비 오는 날 100번 중 완주', r.finished + '<small> / ' + r.runs + '</small>', '느린 기기 조건 ' + s.finished + ' / ' + s.runs]
    ].forEach(function (t) { var d = H('div', { 'class': 'tile' }, host); H('div', { 'class': 'lab' }, d, t[0]); H('div', { 'class': 'big' }, d).innerHTML = t[1]; H('div', { 'class': 'was' }, d, t[2]); });
  })();

  /* ---------- 재는 방법: 한 바퀴 ---------- */
  (function () {
    var w = 900, h = 170, g = svg('pipe', w, h, '재고 고치는 순서: 시드 고정, 화면 없이 주행, 기록 한 줄, 요약, 분류, 장면 재생, 고치기, 다시 같은 시드로');
    var steps = [['시드 1~100', '교통을 번호로 고정'], ['화면 없이 주행', '한 바퀴 12,000걸음'], ['기록 한 줄', '결과 + 마지막 2초'], ['요약', '완주 수, 끝난 이유'], ['분류', '충돌이 일어난 방식'], ['장면 재생', '걸음 단위로 보기'], ['고치기', '한 번에 하나씩']];
    var bw = 111, gap = 18, x0 = 6, y = 34, bh = 62;
    S('defs', {}, g).innerHTML = '<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ink-2)"/></marker>';
    steps.forEach(function (s, i) {
      var x = x0 + i * (bw + gap);
      S('rect', { x: x, y: y, width: bw, height: bh, rx: 8, style: 'fill:var(--surface);stroke:var(--rule)' }, g);
      S('text', { x: x + bw / 2, y: y + 26, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 600 }, g, s[0]);
      S('text', { x: x + bw / 2, y: y + 46, 'text-anchor': 'middle', 'font-size': 11, 'class': 'mute' }, g, s[1]);
      if (i < steps.length - 1) S('line', { x1: x + bw + 2, y1: y + bh / 2, x2: x + bw + gap - 2, y2: y + bh / 2, style: 'stroke:var(--ink-2);stroke-width:1.5', 'marker-end': 'url(#ah)' }, g);
    });
    var xe = x0 + 6 * (bw + gap) + bw / 2, xs = x0 + bw / 2;
    S('path', { d: 'M' + xe + ' ' + (y + bh + 2) + 'V' + (y + bh + 34) + 'H' + xs + 'V' + (y + bh + 4), style: 'fill:none;stroke:var(--ink-2);stroke-width:1.5;stroke-dasharray:4 4', 'marker-end': 'url(#ah)' }, g);
    S('text', { x: (xe + xs) / 2, y: y + bh + 52, 'text-anchor': 'middle', 'font-size': 12.5, 'class': 'mute' }, g, '같은 시드 100개로 다시 재서, 고친 것이 다른 곳을 망가뜨리지 않았는지 확인');
    S('text', { x: x0, y: 18, 'font-size': 12.5, 'class': 'mute' }, g, '마지막에는 한 번도 안 본 시드 101~200번으로 확인');
  })();

  /* ---------- 난수 나눠 쓰기 ---------- */
  (function () {
    var a = 12345 >>> 0, seq = []; for (var i = 0; i < 14; i++) { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; seq.push(Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * 100)); }
    var A = document.getElementById('rngA'), B = document.getElementById('rngB'), btn = document.getElementById('rngBtn'), on = false;
    function draw() {
      A.innerHTML = ''; B.innerHTML = '';
      var base = seq.slice(0, 12), taken = on ? seq.slice(0, 4).concat(seq.slice(6, 14)) : base;
      taken.forEach(function (n, i) { H('span', { 'class': 'game' + (n !== base[i] ? ' changed' : '') }, A, ('0' + n).slice(-2)); });
      if (on) { var note = H('div', { style: 'font-family:var(--sans);font-size:12.5px;color:var(--ink-2);margin-top:4px' }, A, '5번째와 6번째(' + seq[4] + ', ' + seq[5] + ')를 소리 코드가 가져감. 그 뒤로 전부 밀림'); }
      base.forEach(function (n) { H('span', { 'class': 'game' }, B, ('0' + n).slice(-2)); });
      if (on) H('div', { style: 'font-family:var(--sans);font-size:12.5px;color:var(--ink-2);margin-top:4px' }, B, '소리 코드는 다른 난수에서 받음. 게임이 받는 숫자는 그대로');
    }
    btn.addEventListener('click', function () { on = !on; btn.setAttribute('aria-pressed', on); draw(); }); draw();
  })();

  /* ---------- 옛 방식 100번이 끝난 곳 ---------- */
  (function () {
    var rows = D.crashes.v0, w = 900, padL = 14, padR = 14, top = 12, bin = 70, r = 4.2, pw = w - padL - padR, X = function (d) { return padL + d / 7000 * pw; };
    var cols = {}, maxN = 0; rows.forEach(function (c) { var b = Math.floor(c[0] / bin); (cols[b] = cols[b] || []).push(c); maxN = Math.max(maxN, cols[b].length); });
    var plotH = maxN * (2 * r + 1) + 6, h = top + plotH + 58, g = svg('strip', w, h, '옛 방식 100번의 주행이 끝난 지점. 대부분 첫 520미터 안');
    var base = top + plotH;
    for (var km = 0; km <= 7; km++) { S('line', { x1: X(km * 1000), y1: top, x2: X(km * 1000), y2: base, style: 'stroke:var(--grid)' }, g); S('text', { x: X(km * 1000), y: base + 46, 'text-anchor': km === 0 ? 'start' : km === 7 ? 'end' : 'middle', 'font-size': 12, 'class': 'mute' }, g, km + 'km'); }
    D.course.forEach(function (s, i) {
      var x1 = X(s[0]), x2 = X(s[1]), long = x2 - x1 > 46;
      S('rect', { x: x1 + 0.5, y: base + 8, width: Math.max(1, x2 - x1 - 1), height: 18, rx: 2, style: 'fill:' + (s[2] === 'road' ? 'var(--grid)' : s[2] === 'walk' || s[2] === 'park' ? 'var(--soft)' : 'var(--rule)') }, g);
      if (long) S('text', { x: (x1 + x2) / 2, y: base + 21, 'text-anchor': 'middle', 'font-size': 11, 'class': 'mute' }, g, SEG[s[2]]);
    });
    Object.keys(cols).forEach(function (b) {
      cols[b].sort(function (p, q) { return 'veh ped obj batt'.indexOf(p[1]) - 'veh ped obj batt'.indexOf(q[1]); }).forEach(function (c, n) {
        var dot = S('circle', { cx: X((+b + 0.5) * bin), cy: base - r - 2 - n * (2 * r + 1), r: r, style: 'fill:' + C[c[1]] + ';stroke:var(--surface);stroke-width:1' }, g);
        hover(dot, '시드 ' + c[4] + ' · ' + c[0].toLocaleString('ko-KR') + 'm · ' + (SEG[c[3]] || c[3]) + ' · ' + (c[1] === 'batt' ? '배터리 방전' : (KIND[c[2]] || c[2]) + '와 충돌'));
      });
    });
    S('line', { x1: padL, y1: base, x2: w - padR, y2: base, style: 'stroke:var(--rule)' }, g);
    legend('stripLegend', ['veh', 'ped', 'obj', 'batt'].map(function (k) { return [CN[k], C[k]]; }));
    var by = {}; rows.forEach(function (c) { var s = SEG[c[3]] || c[3]; by[s] = by[s] || { veh: 0, ped: 0, obj: 0, batt: 0, n: 0 }; by[s][c[1]]++; by[s].n++; });
    table('stripTable', ['구간 종류', '끝난 횟수', '차량', '사람 등', '시설물', '배터리'], Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; }).map(function (s) { return [s, by[s].n, by[s].veh, by[s].ped, by[s].obj, by[s].batt]; }));
  })();

  /* ---------- 옛 방식 충돌 방식 ---------- */
  (function () {
    var o = D.old, rows = [['비어 있다고 본 자리에서 부딪힘', o.free, '도착할 때 장애물이 어디 있을지를 계산하지 않음'], ['갈 곳이 없음 (15곳 모두 막힘)', o.blocked, '옆으로 피하는 것밖에 못 함'], ['가는 길에 부딪힘', o.side, '목적지만 보고 그 사이는 안 봄'], ['배터리 방전', o.batt, '배터리를 약하게만 끌어당김']];
    var w = 660, rowH = 46, padL = 8, h = rows.length * rowH + 8, g = svg('oldCause', w, h, '옛 방식 100번이 끝난 방식별 횟수'), max = 50, bw = w - padL - 60;
    rows.forEach(function (r, i) {
      var y = i * rowH + 6, len = r[1] / max * bw;
      S('text', { x: padL, y: y + 12, 'font-size': 13.5 }, g, r[0]);
      var bar = S('path', { d: 'M' + padL + ' ' + (y + 19) + 'h' + (len - 4) + 'a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-' + (len - 4) + 'z', style: 'fill:var(--series-2)' }, g);
      S('text', { x: padL + len + 8, y: y + 33, 'font-size': 13.5, 'font-weight': 600 }, g, r[1]);
      hover(bar, r[0] + ': ' + r[1] + '번. ' + r[2]);
    });
    table('oldCauseTable', ['끝난 방식', '횟수 (100번 중)'], rows.map(function (r) { return [r[0], r[1]]; }));
  })();

  /* ---------- 시공간 격자 설명 그림 ---------- */
  (function () {
    var snap = window.__lab && window.__lab.snapshot ? window.__lab.snapshot() : null; if (!snap) return;
    var w = 900, h = 432, g = svg('gridFig', w, h, '같은 상황을 도로에서 본 그림과 시공간 격자로 본 그림. 번호가 같은 물체를 가리킨다');
    var HW = snap.HW, K = snap.K, far = snap.V * K * snap.DT, pw = 250, ph = 330, top = 56, xa = 56, xb = 416, xk = 686;
    var Xa = function (u) { return xa + (u + HW) / (2 * HW) * pw; }, Xb = function (u) { return xb + (u + HW) / (2 * HW) * pw; };
    var Yd = function (d) { return top + ph - d / far * ph; }, Yk = function (k) { return top + ph - (k + 0.5) / (K + 1) * ph; };
    var badge = function (x, y, n) { S('circle', { cx: x, cy: y, r: 9, style: 'fill:var(--surface);stroke:var(--ink);stroke-width:1.25' }, g); S('text', { x: x, y: y + 4, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600 }, g, n); };
    S('text', { x: xa, y: 22, 'font-size': 15, 'font-weight': 600 }, g, '도로에서 본 지금');
    S('text', { x: xa, y: 40, 'font-size': 12.5, 'class': 'mute' }, g, '세로 = 앞쪽 거리. 화살표 길이 = 속도 (나는 초속 ' + snap.V + 'm)');
    S('text', { x: xb, y: 22, 'font-size': 15, 'font-weight': 600 }, g, '격자에서 본 앞으로 3초');
    S('text', { x: xb, y: 40, 'font-size': 12.5, 'class': 'mute' }, g, '세로 = 시간. 한 줄 0.075초, 한 칸 11.5cm');
    S('text', { x: xk, y: 22, 'font-size': 15, 'font-weight': 600 }, g, '같은 번호, 같은 물체');
    S('text', { x: xk, y: 40, 'font-size': 12.5, 'class': 'mute' }, g, '내가 그 옆을 지나는 시간과 칸의 값');
    [[xa, Xa], [xb, Xb]].forEach(function (p) {
      S('rect', { x: p[0], y: top, width: pw, height: ph, style: 'fill:var(--surface);stroke:var(--rule)' }, g);
      [-3, 0, 3].forEach(function (u) { if (p[0] === xb && u === 0) return; S('text', { x: p[1](u), y: top + ph + 18, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, (u > 0 ? '+' : '') + u + 'm'); });
    });
    [-1.5, 1.5].forEach(function (u) { S('line', { x1: Xa(u), y1: top, x2: Xa(u), y2: top + ph, style: 'stroke:var(--rule);stroke-dasharray:6 7' }, g); });
    [0, 30, 60, 90].forEach(function (d) { S('text', { x: xa - 8, y: Yd(d) + 4, 'text-anchor': 'end', 'font-size': 11.5, 'class': 'mute' }, g, d ? d + 'm' : '0'); });
    [0, 1, 2, 3].forEach(function (t) { S('text', { x: xb - 8, y: Yk(t / snap.DT) + 4, 'text-anchor': 'end', 'font-size': 11.5, 'class': 'mute' }, g, t ? t + '초' : '지금'); });
    var arrow = function (x, y, v) { if (v) S('line', { x1: x, y1: y, x2: x, y2: y - v * 0.9, style: 'stroke:var(--ink-2);stroke-width:1.5', 'marker-end': 'url(#ah)' }, g); };
    // 왼쪽: 지금의 도로
    snap.obs.forEach(function (o) {
      var x = Xa(o.x), y = Yd(-o.z), bw = 2 * o.hx / (2 * HW) * pw, bh = Math.max(8, 2 * o.hz / far * ph);
      var tipA = o.label + (o.sub ? ' · ' + o.sub : '') + ' · 지금 ' + Math.round(-o.z) + 'm 앞';
      if (o.item) { hover(S('path', { d: 'M' + x + ' ' + (y - 8) + 'l7 8l-7 8l-7-8z', style: 'fill:var(--series-3)' }, g), tipA); badge(x + 20, y, o.n); return; }
      if (o.hz < 1) hover(S('path', { d: 'M' + x + ' ' + (y - 7) + 'l6 13h-12z', style: 'fill:var(--obstacle)' }, g), tipA);
      else hover(S('rect', { x: x - bw / 2, y: y - bh / 2, width: bw, height: bh, rx: 3, style: 'fill:var(--obstacle)' }, g), tipA);
      arrow(x, y - Math.max(bh / 2, 7) - 3, o.v);
      badge(o.x > 1 ? x - bw / 2 - 14 : x + Math.max(bw / 2, 6) + 14, y, o.n);
    });
    var rx = Xa(snap.start), ry = Yd(0) - 4; S('path', { d: 'M' + rx + ' ' + (ry - 12) + 'l7 16h-14z', style: 'fill:var(--series-1)' }, g); arrow(rx, ry - 15, snap.V);
    S('text', { x: rx - 12, y: ry + 2, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 600 }, g, '나');
    // 오른쪽: 격자
    var M = snap.M, cw = pw / M, ch = ph / (K + 1);
    for (var k = 0; k <= K; k++) for (var i = 0; i < M; i++) {
      var c = snap.C[k * M + i]; if (Math.abs(c) < 0.5) continue;
      var t = c > 0 ? Math.min(1, Math.log(1 + c) / Math.log(1001)) : Math.min(1, -c / 20);
      S('rect', { x: (xb + i * cw).toFixed(2), y: (top + ph - (k + 1) * ch).toFixed(2), width: (cw + 0.4).toFixed(2), height: (ch + 0.4).toFixed(2), style: 'fill:' + (c > 0 ? 'var(--div-pos)' : 'var(--div-neg)') + ';opacity:' + (0.12 + 0.88 * t).toFixed(2) }, g);
    }
    var d = ''; for (var k2 = 0; k2 <= K; k2++) d += (k2 ? 'L' : 'M') + Xb(snap.U[k2]).toFixed(1) + ' ' + Yk(k2).toFixed(1);
    S('path', { d: d, style: 'fill:none;stroke:var(--surface);stroke-width:5;stroke-linejoin:round' }, g); S('path', { d: d, style: 'fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round' }, g);
    S('path', { d: 'M' + Xb(snap.start) + ' ' + (top + ph + 5) + 'l6 12h-12z', style: 'fill:var(--series-1)' }, g);
    S('text', { x: Xb(snap.start) + 11, y: top + ph + 17, 'font-size': 12, 'font-weight': 600 }, g, '나');
    var why = { 0: '부딪힘', 1: '한 번 점프면 넘음', 2: '공중에서 한 번 더 뛰면 넘음', 3: '두 번 점프면 넘음' };
    var say = function (o) { var rows = o.k1 - o.k0 + 1; return o.label + (o.sub ? ' (' + o.sub + ')' : '') + ': ' + (rows > 1 ? (o.k0 * snap.DT).toFixed(1) + '~' + ((o.k1 + 1) * snap.DT).toFixed(1) + '초 뒤에 나란함, ' : (o.k0 * snap.DT).toFixed(1) + '초 뒤에 지나감, ') + '칸의 값 ' + Math.round(o.val) + (o.item ? ' (먹으면 이득)' : ' (' + why[o.jmp] + ')'); };
    snap.obs.forEach(function (o) {
      var lo = Math.max(-HW, o.x - o.hx - (o.item ? 0.26 : 0.34)), hi = Math.min(HW, o.x + o.hx + (o.item ? 0.26 : 0.34)), mid = (o.k0 + o.k1) / 2;
      hover(S('rect', { x: Xb(lo), y: Yk(o.k1 + 0.5), width: Xb(hi) - Xb(lo), height: Yk(o.k0 - 0.5) - Yk(o.k1 + 0.5), style: 'fill:transparent' }, g), say(o));
      if (o.item || o.k1 - o.k0 < 3) badge(Xb(o.x), Yk(o.k0 - 2.6), o.n); else badge(Xb((lo + hi) / 2), Yk(mid), o.n);
    });
    // 가운데 화살표
    var mx = (xa + pw + xb - 34) / 2, my = top + ph / 2;
    S('text', { x: mx, y: my - 24, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, '만나는');
    S('text', { x: mx, y: my - 10, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, '순간으로');
    S('line', { x1: mx - 22, y1: my + 2, x2: mx + 22, y2: my + 2, style: 'stroke:var(--ink-2);stroke-width:1.5', 'marker-end': 'url(#ah)' }, g);
    S('text', { x: mx, y: my + 22, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, '옮겨 그림');
    // 번호 풀이
    snap.obs.forEach(function (o, n) {
      var y = top + 14 + n * 70, t0 = (o.k0 * snap.DT), t1 = ((o.k1 + 1) * snap.DT), rows = o.k1 - o.k0 + 1;
      badge(xk + 9, y, o.n);
      S('text', { x: xk + 26, y: y + 4, 'font-size': 13, 'font-weight': 600 }, g, o.label + (o.sub ? ' · ' + o.sub : ''));
      S('text', { x: xk + 26, y: y + 22, 'font-size': 12 }, g, (rows > 1 ? t0.toFixed(1) + '~' + t1.toFixed(1) + '초 뒤 나란함 · ' + rows + '줄' : t0.toFixed(1) + '초 뒤 지나감 · 1줄'));
      S('text', { x: xk + 26, y: y + 39, 'font-size': 12, 'class': 'mute' }, g, '값 ' + Math.round(o.val) + (o.item ? ' (먹으면 이득)' : ' (' + why[o.jmp] + ')'));
    });
    var ly = top + 14 + snap.obs.length * 70 + 4;
    S('line', { x1: xk, y1: ly, x2: xk + 18, y2: ly, style: 'stroke:var(--ink);stroke-width:2' }, g); S('text', { x: xk + 26, y: ly + 4, 'font-size': 12 }, g, '고른 길 (값의 합이 가장 작음)');
    window.__gridSnap = { obs: snap.obs.map(function (o) { return [o.n, o.k0, o.k1, o.jmp, Math.round(o.val)]; }), cost: snap.cost };
  })();

  /* ---------- 가장 싼 길 계산의 작은 예 ---------- */
  (function () {
    var Cc = [[0, 0, 0, 0, 0], [0, 0, 9, 9, 0], [0, 9, 9, 0, 0], [2, 0, 9, 0, 3]], R = 4, N = 5, G = [], NX = [], k, i, j;
    G[R - 1] = Cc[R - 1].slice();
    for (k = R - 2; k >= 0; k--) { G[k] = []; NX[k] = []; for (i = 0; i < N; i++) { var b = 1e9, bj = i; [i, i - 1, i + 1].forEach(function (q) { if (q < 0 || q >= N) return; var v = G[k + 1][q] + Math.abs(q - i); if (v < b) { b = v; bj = q; } }); G[k][i] = Cc[k][i] + b; NX[k][i] = bj; } }
    var cw = 92, ch = 66, x0 = 96, y0 = 10, w = x0 + N * cw + 20, h = y0 + R * ch + 46, g = svg('dpFig', w, h, '5칸 4줄짜리 예: 끝에서부터 거꾸로 값을 채우고 가장 싼 길을 찾는다');
    var X = function (c) { return x0 + c * cw; }, Y = function (r) { return y0 + (R - 1 - r) * ch; };
    var path = [[0, 2]]; for (k = 0; k < R - 1; k++) path.push([k + 1, NX[k][path[k][1]]]);
    var onPath = function (r, c) { return path.some(function (p) { return p[0] === r && p[1] === c; }); };
    for (k = 0; k < R; k++) {
      S('text', { x: x0 - 12, y: Y(k) + ch / 2 + 4, 'text-anchor': 'end', 'font-size': 12.5, 'class': 'mute' }, g, k === 0 ? '지금' : k === R - 1 ? '맨 끝 줄' : (k + 1) + '번째 줄');
      for (i = 0; i < N; i++) {
        var blocked = Cc[k][i] >= 9;
        var cell = S('rect', { x: X(i) + 2, y: Y(k) + 2, width: cw - 4, height: ch - 4, rx: 6, style: 'fill:' + (blocked ? 'var(--div-pos)' : 'var(--surface)') + ';fill-opacity:' + (blocked ? 0.22 : 1) + ';stroke:' + (onPath(k, i) ? 'var(--ink)' : 'var(--rule)') + ';stroke-width:' + (onPath(k, i) ? 2 : 1) }, g);
        hover(cell, k === R - 1 ? '맨 끝 줄: 칸 값 그대로 ' + Cc[k][i] : '칸 값 ' + Cc[k][i] + ' + 윗줄에서 가장 싼 ' + G[k + 1][NX[k][i]] + (NX[k][i] !== i ? ' + 옆으로 가는 값 1' : '') + ' = ' + G[k][i]);
        S('text', { x: X(i) + 10, y: Y(k) + 19, 'font-size': 11, 'class': 'mute' }, g, '칸 값 ' + Cc[k][i]);
        S('text', { x: X(i) + cw / 2, y: Y(k) + ch - 14, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 600, 'class': 'monot' }, g, G[k][i]);
      }
    }
    for (k = 0; k < R - 1; k++) { var a = path[k], b2 = path[k + 1]; S('line', { x1: X(a[1]) + cw / 2 + (b2[1] - a[1]) * 14, y1: Y(a[0]) + 6, x2: X(b2[1]) + cw / 2 - (b2[1] - a[1]) * 14, y2: Y(b2[0]) + ch - 6, style: 'stroke:var(--ink);stroke-width:2', 'marker-end': 'url(#ah2)' }, g); }
    S('defs', {}, g).innerHTML = '<marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--ink)"/></marker>';
    S('path', { d: 'M' + (X(2) + cw / 2) + ' ' + (Y(0) + ch + 4) + 'l7 16h-14z', style: 'fill:var(--series-1)' }, g);
    S('text', { x: X(2) + cw / 2 + 14, y: Y(0) + ch + 20, 'font-size': 12.5 }, g, '나 · 여기서 끝까지 가장 싼 값이 ' + G[0][2]);
  })();

  /* ---------- 점프 높이 ---------- */
  (function () {
    var w = 680, h = 318, pl = 40, pt = 16, pb = 44, cx1 = 300, bx0 = 334, slot = 38, top = 3.6;
    var obst = [['콘', 0.8], ['방호벽', 0.85], ['울타리', 1.15], ['승용차', 1.5], ['사람', 1.8], ['키오스크', 2.4], ['버스', 3.4]], bx1 = bx0 + obst.length * slot;
    var g = svg('jumpFig', w, h, '왼쪽은 한 번 점프와 두 번 점프의 높이 곡선, 오른쪽은 같은 눈금으로 그린 장애물 높이. 1.22m 선 아래는 한 번, 2.05m 선 아래는 두 번 점프로 넘는다');
    var X = function (t) { return pl + t / 1.3 * (cx1 - pl); }, Y = function (y) { return h - pb - y / top * (h - pt - pb); };
    var one = function (t) { return t <= 0 || t >= 0.76 ? 0 : 7.6 * t - 10 * t * t; }, two = function (t) { var q = t - 0.38; return q < 0 ? null : Math.max(0, 1.444 + 6.8 * q - 10 * q * q); };
    [0, 1, 2, 3].forEach(function (y) { S('line', { x1: pl, y1: Y(y), x2: cx1, y2: Y(y), style: 'stroke:var(--grid)' }, g); S('line', { x1: bx0, y1: Y(y), x2: bx1, y2: Y(y), style: 'stroke:var(--grid)' }, g); S('text', { x: pl - 8, y: Y(y) + 4, 'text-anchor': 'end', 'font-size': 11.5, 'class': 'mute' }, g, y + (y === 3 ? 'm' : '')); });
    [0, 0.25, 0.5, 0.75, 1, 1.25].forEach(function (t) { S('text', { x: X(t), y: Y(0) + 16, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, t); });
    S('text', { x: (pl + cx1) / 2, y: Y(0) + 32, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, '뛴 뒤의 시간 (초)');
    S('text', { x: pl + 6, y: pt + 10, 'font-size': 12, 'font-weight': 600 }, g, '점프 높이'); S('text', { x: bx0 + 4, y: pt + 10, 'font-size': 12, 'font-weight': 600 }, g, '장애물 높이 (같은 눈금)');
    S('line', { x1: pl, y1: Y(0), x2: cx1, y2: Y(0), style: 'stroke:var(--rule)' }, g); S('line', { x1: bx0, y1: Y(0), x2: bx1, y2: Y(0), style: 'stroke:var(--rule)' }, g);
    // 장애물 막대
    obst.forEach(function (o, i) {
      var x = bx0 + i * slot + slot / 2, y = Y(o[1]), bw = 16;
      var bar = S('path', { d: 'M' + (x - bw / 2) + ' ' + Y(0) + 'V' + (y + 4) + 'a4 4 0 0 1 4 -4h' + (bw - 8) + 'a4 4 0 0 1 4 4V' + Y(0) + 'z', style: 'fill:var(--obstacle)' }, g);
      S('text', { x: x, y: Y(0) + 16, 'text-anchor': 'middle', 'font-size': 11 }, g, o[0]); S('text', { x: x, y: Y(0) + 30, 'text-anchor': 'middle', 'font-size': 11, 'class': 'mute monot' }, g, o[1] + 'm');
      hover(S('rect', { x: x - slot / 2, y: pt, width: slot, height: Y(0) - pt + 34, style: 'fill:transparent' }, g), o[0] + ' ' + o[1] + 'm: ' + (o[1] <= 1.22 ? '한 번 점프로 넘음' : o[1] <= 2.05 ? '두 번 점프로 넘음' : '못 넘음. 옆으로 피하거나 부스트로 들이받음')); bar.setAttribute('pointer-events', 'none');
    });
    // 넘을 수 있는 한계: 두 그림에 걸친 선
    [[1.22, '한 번 점프'], [2.05, '두 번 점프']].forEach(function (l) {
      S('line', { x1: pl, y1: Y(l[0]), x2: bx1 + 4, y2: Y(l[0]), style: 'stroke:var(--ink-2);stroke-width:1' }, g);
      S('text', { x: bx1 + 10, y: Y(l[0]) - 3, 'font-size': 11.5 }, g, l[1]); S('text', { x: bx1 + 10, y: Y(l[0]) + 12, 'font-size': 11.5, 'class': 'mute' }, g, l[0] + 'm까지');
    });
    S('line', { x1: pl, y1: Y(1.08), x2: cx1, y2: Y(1.08), style: 'stroke:var(--series-3);stroke-width:1.5;stroke-dasharray:5 4' }, g);
    var d1 = '', d2 = '', t;
    for (t = 0; t <= 0.7601; t += 0.02) d1 += (d1 ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(one(t)).toFixed(1);
    for (t = 0.38; t <= 1.2301; t += 0.02) d2 += (d2 ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(two(t)).toFixed(1);
    S('path', { d: d2, style: 'fill:none;stroke:var(--series-4);stroke-width:2' }, g); S('path', { d: d1, style: 'fill:none;stroke:var(--series-1);stroke-width:2' }, g);
    S('circle', { cx: X(0.38), cy: Y(1.444), r: 4, style: 'fill:var(--series-1);stroke:var(--surface);stroke-width:2' }, g); S('circle', { cx: X(0.72), cy: Y(2.6), r: 4, style: 'fill:var(--series-4);stroke:var(--surface);stroke-width:2' }, g);
    S('text', { x: X(0.38) - 8, y: Y(1.444) - 8, 'text-anchor': 'end', 'font-size': 11.5 }, g, '1.44m'); S('text', { x: X(0.72), y: Y(2.6) - 9, 'text-anchor': 'middle', 'font-size': 11.5 }, g, '2.6m');
    // 시간대별 높이 읽기
    for (t = 0; t < 1.2499; t += 0.05) (function (t0) {
      var tm = t0 + 0.025, a = one(tm), b2 = two(tm);
      hover(S('rect', { x: X(t0), y: pt, width: X(t0 + 0.05) - X(t0), height: Y(0) - pt, style: 'fill:transparent' }, g), tm.toFixed(2) + '초: ' + (tm < 0.76 ? '한 번 점프 ' + a.toFixed(2) + 'm' : '한 번 점프는 이미 착지') + (b2 != null ? ' · 꼭대기에서 한 번 더 뛰면 ' + b2.toFixed(2) + 'm' : ''));
    })(t);
    legend('jumpLegend', [['한 번 점프', 'var(--series-1)', 'line'], ['꼭대기에서 한 번 더', 'var(--series-4)', 'line'], ['이 아래에서만 아이템을 먹음 (1.08m)', 'var(--series-3)', 'dash'], ['넘을 수 있는 한계', 'var(--ink-2)', 'line'], ['장애물', 'var(--obstacle)']]);
  })();

  /* ---------- 조향 지연 보정 ---------- */
  (function () {
    var dt = 1 / 60, DT = 0.075, CELL = 0.115, vLat = 5.8, a = Math.min(1, dt * 8), goal = 6, T = 0.9, n = Math.round(T / dt);
    // 걸음마다 다시 계획한다: 지금 칸(U0)에서 목표 쪽으로 한 줄에 2칸(U1). 보정 없음 = 다음 칸 중심을 쫓음, 보정 있음 = 길의 기울기 + 지연 상쇄
    function run(comp) { var u = 0, vx = 0, out = [0]; for (var i = 0; i < n; i++) { var c = Math.round(u / CELL), U0 = c * CELL, U1 = (c + Math.max(-2, Math.min(2, goal - c))) * CELL, cmd;
      if (comp) { var want = (U1 - U0) / DT + (U0 - u) * 6; cmd = vx + (want - vx) / a; } else cmd = (U1 - u) / DT;
      cmd = Math.max(-vLat, Math.min(vLat, cmd)); vx += (cmd - vx) * a; u += vx * dt; out.push(u); } return out; }
    var plan = []; for (var pi = 0; pi <= n; pi++) plan.push(Math.min(goal * CELL, 2 * CELL / DT * pi * dt));
    var A = run(false), B = run(true), w = 660, h = 280, pl = 44, pr = 96, pt = 14, pb = 36, g = svg('lagFig', w, h, '옆으로 0.69미터 옮기라는 명령에 대한 위치 반응. 보정이 없으면 늦고 지나친다');
    var X = function (t) { return pl + t / T * (w - pl - pr); }, Y = function (y) { return h - pb - y / 0.9 * (h - pt - pb); };
    [0, 0.2, 0.4, 0.6, 0.8].forEach(function (y) { S('line', { x1: pl, y1: Y(y), x2: w - pr, y2: Y(y), style: 'stroke:var(--grid)' }, g); S('text', { x: pl - 8, y: Y(y) + 4, 'text-anchor': 'end', 'font-size': 11.5, 'class': 'mute' }, g, y.toFixed(1) + (y === 0.8 ? 'm' : '')); });
    [0, 0.2, 0.4, 0.6, 0.8].forEach(function (t) { S('text', { x: X(t), y: h - pb + 18, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, t.toFixed(1) + (t === 0.8 ? '초' : '')); });
    S('line', { x1: pl, y1: Y(0), x2: w - pr, y2: Y(0), style: 'stroke:var(--rule)' }, g);
    S('line', { x1: pl, y1: Y(goal * CELL), x2: w - pr, y2: Y(goal * CELL), style: 'stroke:var(--ink-2);stroke-width:1;stroke-dasharray:2 4' }, g); S('text', { x: w - pr + 8, y: Y(goal * CELL) - 8, 'font-size': 11.5, 'class': 'mute' }, g, '목표 0.69m');
    function line(arr, st) { var d = ''; arr.forEach(function (y, i) { d += (i ? 'L' : 'M') + X(i * dt).toFixed(1) + ' ' + Y(y).toFixed(1); }); return S('path', { d: d, style: 'fill:none;stroke-width:2;' + st }, g); }
    line(plan, 'stroke:var(--ink-2);stroke-dasharray:5 4'); line(A, 'stroke:var(--series-2)'); line(B, 'stroke:var(--series-1)');
    var mxA = Math.max.apply(null, A), iA = A.indexOf(mxA);
    S('circle', { cx: X(iA * dt), cy: Y(mxA), r: 4, style: 'fill:var(--series-2);stroke:var(--surface);stroke-width:2' }, g); S('text', { x: X(iA * dt), y: Y(mxA) - 10, 'text-anchor': 'middle', 'font-size': 11.5 }, g, '지나침 ' + Math.round((mxA - goal * CELL) * 100) + 'cm');
    S('text', { x: w - pr + 8, y: Y(A[n]) + 16, 'font-size': 11.5 }, g, '보정 없음'); S('text', { x: w - pr + 8, y: Y(B[n]) + 4, 'font-size': 11.5 }, g, '보정 있음');
    var cross = S('line', { x1: 0, y1: pt, x2: 0, y2: h - pb, style: 'stroke:var(--ink-2);stroke-width:1;visibility:hidden' }, g), hit = S('rect', { x: pl, y: pt, width: w - pl - pr, height: h - pt - pb, style: 'fill:transparent' }, g);
    var mv = function (e) { var r = g.getBoundingClientRect(), t = Math.max(0, Math.min(T, ((e.clientX - r.left) / r.width * w - pl) / (w - pl - pr) * T)), i = Math.round(t / dt); cross.setAttribute('x1', X(i * dt)); cross.setAttribute('x2', X(i * dt)); cross.style.visibility = 'visible'; tip.textContent = (i * dt).toFixed(2) + '초 · 계획 ' + plan[i].toFixed(2) + 'm · 보정 없음 ' + A[i].toFixed(2) + 'm · 보정 있음 ' + B[i].toFixed(2) + 'm'; tip.classList.add('on'); var tr = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, e.clientX + 12)) + 'px'; tip.style.top = Math.max(8, e.clientY - tr.height - 12) + 'px'; };
    hit.addEventListener('pointermove', mv); hit.addEventListener('pointerenter', mv); hit.addEventListener('pointerleave', function () { tip.classList.remove('on'); cross.style.visibility = 'hidden'; });
    legend('lagLegend', [['계획이 기대한 위치', 'var(--ink-2)', 'dash'], ['보정 없음', 'var(--series-2)', 'line'], ['보정 있음', 'var(--series-1)', 'line']]);
    var rows = []; for (var i = 0; i <= n; i += 6) rows.push([(i * dt).toFixed(1) + '초', plan[i].toFixed(2), A[i].toFixed(2), B[i].toFixed(2)]);
    table('lagTable', ['시간', '계획 (m)', '보정 없음 (m)', '보정 있음 (m)'], rows);
    var t90 = function (arr) { for (var q = 0; q < arr.length; q++) if (arr[q] >= 0.9 * goal * CELL) return q * dt; return null; };
    window.__lag = { overA: mxA - goal * CELL, overB: Math.max.apply(null, B) - goal * CELL, a30: A[18], b30: B[18], p30: plan[18], t90A: t90(A), t90B: t90(B) };
    flat['lag.over'] = Math.round((mxA - goal * CELL) * 100); bind();
  })();

  /* ---------- 버전마다 100번의 결과 ---------- */
  var VER = D.story;
  (function () {
    var ids = VER.map(function (v) { return v.id; }), w = 900, rowH = 40, padL = 214, padR = 96, h = ids.length * rowH + 30, g = svg('verChart', w, h, '버전마다 100번의 주행 결과: 완주와 끝난 이유'), bw = w - padL - padR, keys = ['fin', 'veh', 'ped', 'obj', 'batt'];
    [0, 25, 50, 75, 100].forEach(function (t) { var x = padL + t / 100 * bw; S('line', { x1: x, y1: 4, x2: x, y2: h - 24, style: 'stroke:var(--grid)' }, g); S('text', { x: x, y: h - 8, 'text-anchor': 'middle', 'font-size': 11.5, 'class': 'mute' }, g, t + (t === 100 ? '번' : '')); });
    ids.forEach(function (id, r) {
      var v = V[id], y = r * rowH + 10, x = padL, vals = { fin: v.finished, veh: v.veh, ped: v.ped, obj: v.obj, batt: v.batt + (v.other || 0) }, last = keys.filter(function (k) { return vals[k] > 0; }).pop();
      S('text', { x: padL - 12, y: y + 15, 'text-anchor': 'end', 'font-size': 13.5 }, g, VER[r].short);
      keys.forEach(function (k) {
        var n = vals[k]; if (!n) return; var len = n / v.runs * bw, x1 = x + (x > padL ? 2 : 0), l = len - (x > padL ? 2 : 0), el;
        if (k === last && l > 5) el = S('path', { d: 'M' + x1 + ' ' + y + 'h' + (l - 4) + 'a4 4 0 0 1 4 4v14a4 4 0 0 1 -4 4h-' + (l - 4) + 'z', style: 'fill:' + C[k] }, g); else el = S('rect', { x: x1, y: y, width: Math.max(1, l), height: 22, style: 'fill:' + C[k] }, g);
        hover(el, VER[r].short + ' · ' + CN[k] + ' ' + n + '번'); x += len;
      });
      S('text', { x: padL + bw + 10, y: y + 15, 'font-size': 13.5, 'font-weight': 600 }, g, '완주 ' + v.finished);
    });
    legend('verLegend', keys.map(function (k) { return [CN[k], C[k]]; }));
    table('verTable', ['버전', '완주', '차량', '사람 등', '시설물', '배터리', '점프 (주행당)', '부스트 (주행당)'], ids.map(function (id, r) { var v = V[id]; return [VER[r].short, v.finished, v.veh, v.ped, v.obj, v.batt + (v.other || 0), (v.jumps / v.runs).toFixed(1), (v.boosts / v.runs).toFixed(1)]; }));
    var ol = document.getElementById('verlist');
    VER.forEach(function (s) { var v = V[s.id], li = H('li', {}, ol), tag = H('div', { 'class': 'tag' }, li); tag.appendChild(document.createTextNode(s.tag)); H('b', {}, tag, v.finished + ' / ' + v.runs); var body = H('div', {}, li); H('h4', {}, body, s.title); s.text.forEach(function (p) { H('p', {}, body).innerHTML = p; }); });
  })();

  /* ---------- 기록에서 꺼낸 장면 ---------- */
  (function () {
    var host = document.getElementById('sceneCards');
    legend('sceneLegend', [['부딪히는 칸', 'var(--div-pos)'], ['뛰어넘을 수 있다고 본 칸', 'var(--series-4)'], ['배터리', 'var(--series-3)'], ['그 순간 계획한 길', 'var(--ink)', 'line'], ['0.1초 전의 길', 'var(--series-1)', 'dash']]);
    D.scenes.forEach(function (sc) {
      var card = H('div', { 'class': 'card' }, host); H('h4', {}, card, sc.title); H('p', { 'class': 'where' }, card, sc.where);
      var w = 270, h = 250, pl = 30, pt = 6, pb = 20, hw = sc.hw, rows = sc.rows, box = H('div', {}, card);
      var g = S('svg', { viewBox: '0 0 ' + w + ' ' + h, width: '100%', role: 'img', 'aria-label': sc.title + ' 장면의 시공간 격자', style: 'display:block;max-width:330px' }, box);
      var X = function (u) { return pl + (u + hw) / (2 * hw) * (w - pl - 6); }, Y = function (k) { return h - pb - k / rows * (h - pt - pb); };
      S('rect', { x: pl, y: pt, width: w - pl - 6, height: h - pt - pb, style: 'fill:var(--surface);stroke:var(--rule)' }, g);
      [0, 1, 2, 3].forEach(function (s) { var k = s / 0.075; if (k > rows) return; S('text', { x: pl - 5, y: Y(k) + 4, 'text-anchor': 'end', 'font-size': 10.5, 'class': 'mute' }, g, s ? s + '초' : '지금'); });
      sc.obs.forEach(function (o) {
        var x1 = Math.max(pl, X(o.u - o.hx - 0.34)), x2 = Math.min(w - 6, X(o.u + o.hx + 0.34)), y1 = Y(Math.min(rows, o.k1 + 1)), y2 = Y(o.k0); if (x2 <= x1 || y2 <= y1) return;
        var r = S('rect', { x: x1, y: y1, width: x2 - x1, height: Math.max(3, y2 - y1), rx: 2, style: 'fill:' + (o.cls === 2 ? 'var(--series-4)' : 'var(--div-pos)') + ';fill-opacity:' + (o.cls === 2 ? 0.55 : 0.6) }, g);
        hover(r, o.name + (o.cls === 2 ? ' (넘을 수 있음)' : '') + ' · ' + (o.k0 * 0.075).toFixed(2) + '~' + ((o.k1 + 1) * 0.075).toFixed(2) + '초 뒤에 나란함');
        if (o.show && o.at === 'left') S('text', { x: pl - 5, y: (y1 + y2) / 2 + 4, 'text-anchor': 'end', 'font-size': 10.5 }, g, o.name);
        else if (o.show) { var mid = o.lx != null ? X(o.lx) : (x1 + x2) / 2, tw = o.name.length * 10.5, an = mid - tw / 2 < pl + 2 ? 'start' : mid + tw / 2 > w - 8 ? 'end' : 'middle';
          S('text', { x: an === 'start' ? pl + 3 : an === 'end' ? w - 9 : mid, y: y1 - 3 < pt + 10 ? y1 + 11 : y1 - 3, 'text-anchor': an, 'font-size': 10.5 }, g, o.name); }
      });
      (sc.items || []).forEach(function (it) { var x = X(it.u), y = Y(it.k + 0.5); S('path', { d: 'M' + x + ' ' + (y - 6) + 'l5 6l-5 6l-5-6z', style: 'fill:var(--series-3);stroke:var(--surface);stroke-width:1' }, g); if (it.name) S('text', { x: x + 8, y: y + 4, 'font-size': 10.5 }, g, it.name); });
      sc.paths.forEach(function (p) { var d = '', col = p.alt ? 'var(--series-1)' : 'var(--ink)', pts = []; p.u.forEach(function (u, i) { var k = i * 4; if (k > rows) return; pts.push([X(u), Y(k)]); d += (d ? 'L' : 'M') + X(u).toFixed(1) + ' ' + Y(k).toFixed(1); });
        S('path', { d: d, style: 'fill:none;stroke:var(--surface);stroke-width:4.5;stroke-linejoin:round' }, g); S('path', { d: d, style: 'fill:none;stroke:' + col + ';stroke-width:2;stroke-linejoin:round' + (p.alt ? ';stroke-dasharray:5 4' : '') }, g);
        if (!p.alt) pts.forEach(function (q, i) { if (i) S('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: 2.6, style: 'fill:' + col + ';stroke:var(--surface);stroke-width:1' }, g); }); });
      var rx = X(sc.x), ry = Y(0); S('path', { d: 'M' + rx + ' ' + (ry - 4) + 'l5 12h-10z', style: 'fill:var(--series-1)' }, g);
      H('p', {}, card).innerHTML = sc.note;
    });
  })();

  /* ---------- 검증 표 ---------- */
  (function () {
    var t = document.getElementById('verifyTable'), rows = [[fin.clear, '맑은 날 · 시드 1~100', '고치면서 본 주행'], [fin.held, '맑은 날 · 시드 101~200', '처음 보는 주행'], [fin.rain, '비 오는 날 · 시드 1~100', '좌우 반응이 느린 조건'], [fin.slow, '한 걸음 1/30초 · 시드 1~100', '느린 기기를 흉내 낸 조건']];
    var tr = H('tr', {}, H('thead', {}, t)); ['조건', '완주', '끝난 이유', '점프', '부스트', '들이받기'].forEach(function (x, i) { H('th', i ? { 'class': 'n' } : {}, tr, x); });
    var tb = H('tbody', {}, t);
    rows.forEach(function (r) { var v = V[r[0]], x = H('tr', {}, tb), why = []; if (v.veh) why.push('차량 ' + v.veh); if (v.ped) why.push('사람 등 ' + v.ped); if (v.obj) why.push('시설물 ' + v.obj); if (v.batt) why.push('배터리 ' + v.batt);
      var c0 = H('td', { style: 'white-space:nowrap' }, x, r[1]); H('span', { style: 'display:block;font-size:13px;color:var(--ink-2)' }, c0, r[2]); var c = H('td', { 'class': 'n' }, x); H('span', { 'class': 'status ' + (v.finished === v.runs ? 'ok' : 'part') }, c, v.finished + ' / ' + v.runs);
      H('td', { 'class': 'n' }, x, why.join(', ') || '없음'); H('td', { 'class': 'n' }, x, (v.jumps / v.runs).toFixed(1)); H('td', { 'class': 'n' }, x, (v.boosts / v.runs).toFixed(1)); H('td', { 'class': 'n' }, x, (v.smash / v.runs).toFixed(2)); });
  })();
})();
