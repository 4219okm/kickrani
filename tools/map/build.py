#!/usr/bin/env python3
"""판교 OpenStreetMap 데이터 -> 게임 데이터(js/pangyo.js) 변환기.

    python3 tools/map/fetch.py          # 지도 조각을 tools/map/cache/ 에 받는다 (한 번만)
    python3 tools/map/build.py          # js/pangyo.js 를 다시 만든다
    python3 tools/map/build.py --png out.png   # 확인용 그림도 함께 그린다

하는 일
 1. 지도 조각(.osm)을 읽어 도로망과 건물 윤곽을 모은다.
 2. route.json 의 구간 순서대로, 지정한 도로 이름을 따라 최단 경로를 이어 한 바퀴 경로를 만든다.
 3. 경로를 한 줄로 편다: 경로를 따라간 거리 s 가 게임의 거리(dist), 경로에서 오른쪽으로 떨어진 거리 n 이 게임의 x 가 된다.
 4. 경로 양옆 건물마다 (s, n) 위치, 도로에 대한 각도, 실제 크기, 높이를 구한다.
    도로 폭은 게임 도로에 맞춰 줄이고(구간마다 앞줄 건물을 게임의 건물선에 붙인다), 앞뒤 간격과 뒤로 물러난 정도는 실제대로 둔다.
    펼치면서 서로 겹치게 된 건물은 작은 쪽을 뺀다.
 5. 실제 건물 이름은 쓰지 않는다 (게임 안 간판은 가상의 이름).

표준 라이브러리만 쓴다. 지도 데이터: © OpenStreetMap contributors, ODbL 1.0.
"""
import json, math, os, sys, glob, heapq, hashlib, bisect
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SPEC = json.load(open(os.path.join(HERE, 'route.json'), encoding='utf-8'))
O = SPEC['origin']; KX, KY = SPEC['k']
LOT = {1: 13.0, -1: 22.0}          # 게임의 건물선: 오른쪽 x=13, 왼쪽 x=-22 (course.js / main.js 와 같은 값)
REACH = 150.0                      # 경로에서 이만큼(실제 m) 안쪽 건물만
GAME_FAR = 135.0                   # 게임 x 로 이보다 멀면 뺀다

# ---------------------------------------------------------------- 1. 읽기
N, W, R = {}, {}, {}
files = sorted(glob.glob(os.path.join(HERE, 'cache', '*.osm')))
if not files: sys.exit('tools/map/cache/*.osm 이 없다: 먼저 python3 tools/map/fetch.py')
for f in files:
    for ev, el in ET.iterparse(f):
        if el.tag == 'node':
            N[el.get('id')] = (float(el.get('lon')), float(el.get('lat')))
        elif el.tag == 'way':
            W[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'relation':
            R[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        if el.tag in ('node', 'way', 'relation'): el.clear()
def xy(r): p = N[r]; return ((p[0] - O[0]) * KX, (p[1] - O[1]) * KY)

# ---------------------------------------------------------------- 2. 경로
CAR = {'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service'}
PATH = {'footway', 'cycleway', 'pedestrian', 'path'}
G = {}
for wid, (refs, tg) in W.items():
    h = tg.get('highway')
    if h not in CAR and h not in PATH or tg.get('area') == 'yes': continue
    for a, b in zip(refs, refs[1:]):
        if a in N and b in N:
            L = math.dist(xy(a), xy(b))
            G.setdefault(a, []).append((b, L, wid)); G.setdefault(b, []).append((a, L, wid))
def ok(w, via): t = W[w][1]; return t.get('name') in via or t.get('highway') in via
def nearest(p, via):
    best = None
    for u, es in G.items():
        if not any(ok(w, via) for _, _, w in es): continue
        d = math.dist(xy(u), p)
        if best is None or d < best[0]: best = (d, u)
    return best[1]
def walk(a, b, via, used):
    dist, prev, pq = {a: 0}, {}, [(0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b: break
        if d > dist[u]: continue
        for v, L, w in G[u]:
            nd = d + L * (1 if ok(w, via) else 30) * (6 if (min(u, v), max(u, v)) in used else 1)
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    out = [b]
    while out[-1] != a: out.append(prev[out[-1]])
    out.reverse()
    for u, v in zip(out, out[1:]): used.add((min(u, v), max(u, v)))
    return out
legs, used = SPEC['legs'], set()
cur = nearest(SPEC['start'], set(legs[0]['via'])); start = cur
route, marks = [cur], []
for i, lg in enumerate(legs):
    via = set(lg['via'])
    tgt = start if i == len(legs) - 1 else nearest(lg['to'], via)
    seg = walk(cur, tgt, via, used); route += seg[1:]; marks.append(len(route) - 1); cur = tgt
P = [xy(r) for r in route]
# 1 m 간격으로 다시 찍기
RS, RX, RY = [0.0], [P[0][0]], [P[0][1]]
for (x0, y0), (x1, y1) in zip(P, P[1:]):
    L = math.dist((x0, y0), (x1, y1))
    if L < 1e-6: continue
    k = max(1, int(L))
    for j in range(1, k + 1):
        t = j / k; RX.append(x0 + (x1 - x0) * t); RY.append(y0 + (y1 - y0) * t); RS.append(RS[-1] + L / k)
LEN = RS[-1]
legEnd = []
for m in marks:   # 구간 끝의 경로상 거리
    acc = 0
    for (x0, y0), (x1, y1) in zip(P[:m], P[1:m + 1]): acc += math.dist((x0, y0), (x1, y1))
    legEnd.append(acc)
NS = len(RX)
def at_s(s): return min(NS - 1, bisect.bisect_left(RS, s))
def tangent(i, h=18):
    a, b = max(0, i - h), min(NS - 1, i + h)
    if a == 0 or b == NS - 1:   # 닫힌 고리: 끝을 넘어가면 반대편에서
        ax, ay = (RX[(i - h) % (NS - 1)], RY[(i - h) % (NS - 1)]); bx, by = (RX[(i + h) % (NS - 1)], RY[(i + h) % (NS - 1)])
    else: ax, ay, bx, by = RX[a], RY[a], RX[b], RY[b]
    l = math.hypot(bx - ax, by - ay) or 1; return ((bx - ax) / l, (by - ay) / l)
# 가장 가까운 경로점 찾기용 격자
CELL = 40; GRID = {}
for i in range(NS): GRID.setdefault((int(RX[i] // CELL), int(RY[i] // CELL)), []).append(i)
def project(p):
    cx, cy = int(p[0] // CELL), int(p[1] // CELL); best = None
    for r in range(0, 6):
        for gx in range(cx - r, cx + r + 1):
            for gy in range(cy - r, cy + r + 1):
                if max(abs(gx - cx), abs(gy - cy)) != r: continue
                for i in GRID.get((gx, gy), ()):
                    d = (RX[i] - p[0]) ** 2 + (RY[i] - p[1]) ** 2
                    if best is None or d < best[0]: best = (d, i)
        if best and math.sqrt(best[0]) < (r) * CELL: break
    return best[1] if best else None

# ---------------------------------------------------------------- 3. 건물
def ring_ways(ids):   # 멀티폴리곤의 바깥 고리를 조각 길에서 이어 붙인다
    segs = [list(W[i][0]) for i in ids if i in W]; rings = []
    while segs:
        r = segs.pop(0)
        while r[0] != r[-1]:
            for k, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]; segs.pop(k); break
                if s[-1] == r[-1]: r += s[::-1][1:]; segs.pop(k); break
            else: break
        if r[0] == r[-1] and len(r) > 3: rings.append(r)
    return rings
shapes = []
for wid, (refs, tg) in W.items():
    if 'building' in tg and len(refs) > 3 and refs[0] == refs[-1]: shapes.append((refs, tg, 'w' + wid))
for rid, (mem, tg) in R.items():
    if tg.get('type') == 'multipolygon' and 'building' in tg:
        for k, r in enumerate(ring_ways([m[1] for m in mem if m[0] == 'way' and m[2] in ('outer', '')])): shapes.append((r, tg, 'r%s_%d' % (rid, k)))
def area(pts): return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))) / 2
def hull(pts):
    p = sorted(set(pts))
    if len(p) < 3: return p
    def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for q in p:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(p):
        while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]
def min_rect(h):   # 가장 작은 둘레 사각형: (넓이, 각도, 중심, 반폭a, 반폭b)
    best = None
    for (x0, y0), (x1, y1) in zip(h, h[1:] + h[:1]):
        a = math.atan2(y1 - y0, x1 - x0); c, s = math.cos(a), math.sin(a)
        us = [x * c + y * s for x, y in h]; vs = [-x * s + y * c for x, y in h]
        A = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or A < best[0]:
            mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
            best = (A, a, (mu * c - mv * s, mu * s + mv * c), (max(us) - min(us)) / 2, (max(vs) - min(vs)) / 2)
    return best
def dp(pts, eps):   # 더글러스-포이커 단순화
    if len(pts) < 4: return pts
    a, b = pts[0], pts[-1]; L = math.dist(a, b) or 1e-9; best, bi = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]; d = abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L
        if d > best: best, bi = d, i
    if best < eps: return [a, b]
    return dp(pts[:bi + 1], eps)[:-1] + dp(pts[bi:], eps)
def dp_ring(pts, eps):   # 닫힌 윤곽: 첫 점과 가장 먼 점에서 둘로 나눠 단순화
    k = max(range(len(pts)), key=lambda i: math.dist(pts[0], pts[i]))
    out = dp(pts[:k + 1], eps)[:-1] + dp(pts[k:] + pts[:1], eps)[:-1]
    return out if len(out) >= 3 else pts
def num(v):
    try: return float(str(v).replace('m', '').replace(',', '.').split(';')[0].strip())
    except Exception: return None
def rnd01(key, salt=''): return int(hashlib.md5((key + salt).encode()).hexdigest()[:8], 16) / 0xffffffff
def height(tg, key, A):
    h = num(tg.get('height')); lv = num(tg.get('building:levels'))
    b = tg.get('building'); r = rnd01(key)
    if h and h > 2: return h
    if lv: return lv * (2.9 if b in ('apartments', 'residential') else 3.6) + 1.5
    if b in ('apartments', 'residential'): return (12 + r * 10) * 2.9
    if b in ('house', 'detached', 'terrace', 'semidetached_house'): return 8 + r * 4
    if b in ('retail', 'kiosk', 'shed', 'garage', 'garages', 'roof', 'hut'): return 5 + r * 5
    if b in ('school', 'kindergarten', 'church', 'public', 'civic', 'government', 'hospital', 'university'): return 14 + r * 8
    if b in ('office', 'commercial'): return 30 + r * 40
    return 9 + r * 6 if A < 400 else 18 + r * 16 if A < 1500 else 30 + r * 35
def kind(tg):
    b = tg.get('building')
    if b in ('apartments', 'residential', 'dormitory'): return 'a'
    if b in ('house', 'detached', 'terrace', 'semidetached_house', 'hut', 'shed', 'garage', 'garages', 'kiosk'): return 'h'
    if b in ('retail', 'supermarket'): return 'r'
    if b in ('school', 'kindergarten', 'church', 'public', 'civic', 'government', 'hospital', 'university', 'train_station'): return 's'
    if b in ('office', 'commercial'): return 'o'
    return 'o'
legOf = lambda s: next((k for k, e in enumerate(legEnd) if s <= e), len(legs) - 1)
cand = []
for refs, tg, key in shapes:
    if tg.get('building') in ('roof', 'construction') or tg.get('location') == 'underground' or (num(tg.get('layer')) or 0) < 0: continue
    pts = [xy(r) for r in refs[:-1] if r in N]
    if len(pts) < 3: continue
    A = area(pts)
    if A < 25: continue
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    i = project((cx, cy))
    if i is None: continue
    if math.dist((RX[i], RY[i]), (cx, cy)) > REACH: continue
    tx, ty = tangent(i); rx, ry = ty, -tx          # r: 진행 방향의 오른쪽
    h = hull(pts); rect = min_rect(h); fill = A / rect[0] if rect[0] else 0
    # 중심: 사각형이면 사각형 중심, 아니면 꼭짓점 평균
    C = rect[2] if fill > .85 else (cx, cy)
    n_c = (C[0] - RX[i]) * rx + (C[1] - RY[i]) * ry
    side = 1 if n_c > 0 else -1
    loc = [((x - C[0]) * tx + (y - C[1]) * ty, (x - C[0]) * rx + (y - C[1]) * ry) for x, y in h]   # (u 앞, v 오른쪽) 볼록 껍질: 겹침 검사용
    out_l = [((x - C[0]) * tx + (y - C[1]) * ty, (x - C[0]) * rx + (y - C[1]) * ry) for x, y in dp_ring(pts, .7)]   # 실제 윤곽(단순화)
    near = min(side * (n_c + v) for u, v in loc)
    if near < 3: continue                          # 경로가 건물을 지나거나 바로 붙어 있다
    cand.append(dict(key=key, s=RS[i], side=side, n_c=n_c, near=near, loc=loc, h=height(tg, key, A), t=kind(tg), A=A,
                     fill=fill, rect=rect, tan=(tx, ty), C=C, outl=out_l, leg=legOf(RS[i]), tags=tg))
# 구간·쪽마다 앞줄 건물 거리 n0 -> 게임 건물선에 붙인다
N0 = {}
for k in range(len(legs)):
    for sd in (1, -1):
        ns = sorted(c['near'] for c in cand if c['leg'] == k and c['side'] == sd and c['near'] < 80)
        N0[(k, sd)] = min(45, max(8, ns[len(ns) // 5])) if len(ns) >= 3 else 20
out = []
for c in cand:
    sd = c['side']; gnear = LOT[sd] + max(0, c['near'] - N0[(c['leg'], sd)])
    xc = sd * (gnear + (sd * c['n_c'] - c['near']))
    if abs(xc) - 0 > GAME_FAR + 40: continue
    poly = [(v, -u) for u, v in c['loc']]          # 게임 좌표: x = v, z = -u (앞이 -z)
    if gnear > GAME_FAR: continue
    c.update(x=xc, gnear=gnear, poly=poly)
    out.append(c)
# 겹침 정리: 앞줄(도로에 가까운) 건물부터, 볼록 껍질끼리 겹치면 뒤의 것을 뺀다
def sat(a, b):
    for poly in (a, b):
        for (x0, z0), (x1, z1) in zip(poly, poly[1:] + poly[:1]):
            nx, nz = z1 - z0, x0 - x1
            pa = [x * nx + z * nz for x, z in a]; pb = [x * nx + z * nz for x, z in b]
            if max(pa) <= min(pb) or max(pb) <= min(pa): return False
    return True
def shrink(poly, k=.8):
    mx = sum(p[0] for p in poly) / len(poly); mz = sum(p[1] for p in poly) / len(poly)
    return [(mx + (x - mx) * k, mz + (z - mz) * k) for x, z in poly]
out.sort(key=lambda c: (c['gnear'] > LOT[c['side']] + 3, -c['A']))
keep, bins = [], {}
for c in out:
    g = [(c['x'] + x, -c['s'] + z) for x, z in shrink(c['poly'], .92)]
    zs = [p[1] for p in g]; z0, z1 = int(min(zs) // 50), int(max(zs) // 50)
    hit = False
    for zb in range(z0 - 1, z1 + 2):
        for o in bins.get((c['side'], zb), ()):
            if sat(g, o): hit = True; break
        if hit: break
    if hit: continue
    for zb in range(z0, z1 + 1): bins.setdefault((c['side'], zb), []).append(g)
    keep.append(c)
keep.sort(key=lambda c: c['s'])

# ---------------------------------------------------------------- 4. 내보내기
r1 = lambda v: round(v, 1)
recs = []
for c in keep:
    A, ang, Cc, ha, hb = c['rect']; tx, ty = c['tan']; rx, ry = ty, -tx
    if c['fill'] > .85:
        ax, ay = math.cos(ang), math.sin(ang)
        bx, by = -ay, ax
        au = ax * tx + ay * ty; bu = bx * tx + by * ty
        if abs(bu) > abs(au): ax, ay, bx, by, ha, hb, au = bx, by, ax, ay, hb, ha, bu   # a: 도로 방향에 더 가까운 축
        av = ax * rx + ay * ry
        if -au < 0: au, av = -au, -av
        rot = math.atan2(av, -au)
        if abs(rot) < math.radians(4): rot = 0
        recs.append([round(c['s']), r1(c['x']), round(rot, 3), round(c['h']), c['t'], r1(hb * 2), r1(ha * 2)])
    else:
        flat = []
        for u, v in c['outl']: flat += [r1(v), r1(-u)]
        recs.append([round(c['s']), r1(c['x']), 0, round(c['h']), c['t'], flat])
# 미니맵: 20 m 마다, 북쪽이 위
mx0, mx1, my0, my1 = min(RX), max(RX), min(RY), max(RY)
sc = max(mx1 - mx0, my1 - my0)
mm = [[round((RX[i] - mx0) / sc, 4), round((my1 - RY[i]) / sc, 4)] for i in range(0, NS, 20)]
legOut = []
for k, lg in enumerate(legs):
    d0 = 0 if k == 0 else legEnd[k - 1]
    legOut.append({**{q: lg[q] for q in lg if q not in ('via', 'to')}, 'd0': round(d0), 'd1': round(legEnd[k])})
js = ['// 킥라니 — 실제 판교 지도에서 뽑은 코스와 건물. tools/map/build.py 가 만든 파일: 직접 고치지 말 것.',
      '// 지도 데이터 © OpenStreetMap contributors. 이 데이터는 ODbL 1.0 으로 제공한다: https://opendatacommons.org/licenses/odbl/1-0/',
      '// 경로를 한 줄로 편 좌표: d = 출발점에서 경로를 따라간 거리(m), x = 게임의 옆 위치(오른쪽 +). 도로 폭만 게임에 맞게 줄였다.',
      'export const LEN = %d;' % round(LEN),
      '// 구간: 이름, 종류(road/walk/park/cafe), 시작·끝 거리',
      'export const LEGS = ' + json.dumps(legOut, ensure_ascii=False) + ';',
      '// 미니맵: 경로를 20 m 마다 찍은 점 (0..1, 북쪽이 위)',
      'export const MAP = ' + json.dumps({'w': round((mx1 - mx0) / sc, 4), 'h': round((my1 - my0) / sc, 4), 'p': mm}, separators=(',', ':')) + ';',
      '// 건물: [d, x(중심), 회전(rad), 높이(m), 종류, 폭(x), 길이(z)] 또는 [d, x, 0, 높이, 종류, [x,z, x,z, ...] 실제 윤곽(중심 기준, 앞이 -z)]',
      '// 종류: a 아파트, o 업무·상업, r 상가, h 저층 주택, s 학교·공공',
      'export const BUILDINGS = [']
js += ['  ' + json.dumps(r, separators=(',', ':')) + ',' for r in recs]
js += ['];', '']
open(os.path.join(ROOT, 'js', 'pangyo.js'), 'w', encoding='utf-8').write('\n'.join(js))
print('route %.0f m, %d legs, %d buildings kept of %d candidates (%d rect)' % (LEN, len(legs), len(keep), len(cand), sum(1 for r in recs if len(r) == 7)))
for k, lg in enumerate(legOut): i = at_s(legEnd[k]); print('  %-12s %-5s %5d..%5d  end (%d, %d)' % (lg['name'], lg['kind'], lg['d0'], lg['d1'], RX[i], RY[i]))
for k in range(len(legs)): print('  n0', legs[k]['name'], N0[(k, 1)], N0[(k, -1)])

if '--png' in sys.argv:
    from PIL import Image, ImageDraw
    fn = sys.argv[sys.argv.index('--png') + 1]
    S = 1000 / sc; img = Image.new('RGB', (int((mx1 - mx0) * S) + 80, int((my1 - my0) * S) + 80), (18, 20, 26)); d = ImageDraw.Draw(img)
    tp = lambda p: (40 + (p[0] - mx0) * S, 40 + (my1 - p[1]) * S)
    for refs, tg, key in shapes:
        pts = [tp(xy(r)) for r in refs if r in N]
        if len(pts) > 2: d.polygon(pts, fill=(52, 52, 60))
    kk = {c['key'] for c in keep}
    for c in cand:
        col = (240, 150, 90) if c['key'] in kk else (110, 60, 60)
        d.polygon([tp((c['C'][0] + u * c['tan'][0] + v * c['tan'][1], c['C'][1] + u * c['tan'][1] - v * c['tan'][0])) for u, v in c['loc']], outline=col)
    d.line([tp((RX[i], RY[i])) for i in range(0, NS, 3)], fill=(166, 214, 8), width=3)
    for k, e in enumerate(legEnd):
        i = at_s(e); x, y = tp((RX[i], RY[i])); d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(255, 255, 255))
    img.save(fn)
if '--dbg' in sys.argv:
    a, b = map(float, sys.argv[sys.argv.index('--dbg') + 1].split(','))
    kk = {c['key'] for c in keep}
    for c in sorted(cand, key=lambda c: c['s']):
        if a <= c['s'] <= b: print('%5d %2d %-14s A=%6d near=%5.1f gx=%6.1f fill=%.2f h=%3d %s %s' % (c['s'], c['side'], c['key'], c['A'], c['near'], c.get('x', 0), c['fill'], c['h'], c['tags'].get('building'), 'KEEP' if c['key'] in kk else ''))
