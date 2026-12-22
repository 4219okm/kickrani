#!/usr/bin/env python3
"""하늘에서 본 판교: OpenStreetMap 데이터 -> 게임 데이터(js/skymap.js) 변환기.

    python3 tools/map/sky.py            # js/skymap.js 를 다시 만든다 (tools/map/cache/*.osm 을 읽는다)

첫 화면의 항공 사진과, 달리는 동안 멀리 보이는 스카이라인이 이 데이터로 그려진다. 건물 윤곽과 높이, 길, 물, 숲이 모두 실제 자리에 있다.
 좌표: 판교역 1번 출구 앞(게임의 출발점)에서 동쪽으로 x, 북쪽으로 n. 단위 0.5 m 정수, 두 번째 점부터는 앞 점과의 차이.
 이름은 하나도 내보내지 않는다. 표준 라이브러리만 쓴다. 지도 데이터: © OpenStreetMap contributors, ODbL 1.0.
"""
import json, math, os, glob, re, runpy
import xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
O = (127.1113, 37.3945); K = (88400, 110540); AX, Y0, TURN = -7.0, 88.0, 505.0     # station.py 와 같은 원점과 축
X0, X1, N0, N1 = -2318, 1218, -1691, 2731                                            # 받아 둔 지도의 범위
N, W, R = {}, {}, {}
for f in sorted(glob.glob(os.path.join(HERE, 'cache', '*.osm'))):
    for _, el in ET.iterparse(f):
        tg = {t.get('k'): t.get('v') for t in el.findall('tag')} if el.tag in ('way', 'relation') else None
        if el.tag == 'node': N[el.get('id')] = ((float(el.get('lon')) - O[0]) * K[0] - AX, (float(el.get('lat')) - O[1]) * K[1] - Y0)
        elif el.tag == 'way': W[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], tg)
        elif el.tag == 'relation': R[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], tg)
        if el.tag in ('node', 'way', 'relation'): el.clear()
def num(v):
    m = re.match(r'[\d.]+', v or ''); return float(m.group()) if m else 0
def rdp(p, tol):   # 선을 단순하게: tol 미터 안에서 벗어나는 점은 뺀다
    if len(p) < 3: return p
    a, b = p[0], p[-1]; L = math.dist(a, b); k, D = 0, tol
    for i in range(1, len(p) - 1):
        d = abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L if L > 1e-6 else math.dist(a, p[i])
        if d > D: k, D = i, d
    return rdp(p[:k + 1], tol)[:-1] + rdp(p[k:], tol) if k else [a, b]
def ring(p, tol):
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 4: return p
    k = max(range(len(p)), key=lambda i: math.dist(p[0], p[i])); q = rdp(p[:k + 1], tol)[:-1] + rdp(p[k:] + p[:1], tol)[:-1]
    return q if len(q) > 2 else p
def area(p): return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2
def pack(p):
    q = [(round(a * 2), round(b * 2)) for a, b in p]; o = [*q[0]]
    for (a, b), (c, d) in zip(q, q[1:]): o += [c - a, d - b]
    return o
def rings(ids):
    segs = [list(W[i][0]) for i in ids if i in W and all(r in N for r in W[i][0])]; out = []
    while segs:
        r = segs.pop(0)
        while r[0] != r[-1]:
            for k, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]; segs.pop(k); break
                if s[-1] == r[-1]: r += s[::-1][1:]; segs.pop(k); break
            else: break
        if r[0] == r[-1] and len(r) > 3: out.append(r)
    return out
near = lambda p, m: any(X0 - m < a < X1 + m and N0 - m < b < N1 + m for a, b in p)
def clip(p, m=500):   # 넓은 땅은 지도 밖 m 미터에서 자른다
    for ax, v, s in ((0, X0 - m, 1), (0, X1 + m, -1), (1, N0 - m, 1), (1, N1 + m, -1)):
        o = []
        for i in range(len(p)):
            a, b = p[i - 1], p[i]; ia, ib = (a[ax] - v) * s >= 0, (b[ax] - v) * s >= 0
            if ia != ib: t = (v - a[ax]) / (b[ax] - a[ax]); o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if ib: o.append(b)
        p = o
        if len(p) < 3: return []
    return p
shapes = lambda key: [(refs, tg) for refs, tg in W.values() if key in tg and len(refs) > 3 and refs[0] == refs[-1] and all(r in N for r in refs)] + \
    [(r, tg) for mem, tg in R.values() if tg.get('type') in ('multipolygon', 'river', 'waterway') and key in tg for r in rings([m[1] for m in mem if m[0] == 'way' and m[2] in ('outer', '')])]

# ---- 건물: 종류 0 아파트 1 사무·상업 2 주택 3 학교·공공 4 온실·지붕 5 기타. 높이를 모르면 종류와 넓이로 어림한다
KIND = {'apartments': 0, 'officetel': 0, 'dormitory': 0, 'commercial': 1, 'office': 1, 'retail': 1, 'hotel': 1, 'industrial': 1, 'pakingbuilding': 1, 'residential': 2, 'house': 2, 'detached': 2,
        'school': 3, 'public': 3, 'church': 3, 'kindergarten': 3, 'civic': 3, 'university': 3, 'greenhouse': 4, 'roof': 4, 'garage': 4, 'construction': 5}
raw, seen = [], set()
for refs, tg in shapes('building'):
    key = tuple(sorted(set(refs)))
    if key in seen or tg.get('building') == 'no' or tg.get('location') == 'underground': continue
    seen.add(key); p = ring([N[r] for r in refs], .8); A = area(p)
    if abs(A) < 45 or not near(p, 0): continue
    if A < 0: p.reverse()
    raw.append([p, abs(A), KIND.get(tg['building'], 5), num(tg.get('height')) or num(tg.get('building:levels')) * (2.9 if tg['building'] in ('apartments', 'residential', 'house') else 4.1)])
cen = lambda p: (sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p))
known = [(cen(p), k, h) for p, A, k, h in raw if h > 0]
B = []
for p, A, k, h in raw:
    c = cen(p)
    if k == 5 and A > 900 and h > 14: k = 1
    if not h:   # 가까운 같은 종류 건물들의 가운데 높이
        q = sorted((math.dist(c, a), z) for a, kk, z in known if kk == k and abs(a[0] - c[0]) < 260 and abs(a[1] - c[1]) < 260)[:5]
        h = sorted(z for _, z in q)[len(q) // 2] if q else {0: 52, 1: 22, 2: 9, 3: 15, 4: 4, 5: 11 if A < 700 else 20}[k]
    if k == 2 and h > 26: k = 0
    tower = A >= 250 and h >= 12 and -60 - Y0 < c[1] < 330 and -140 - AX < c[0] < 130 - AX   # 광장 둘레: 게임이 자세히 짓는 건물 (js/station.js)
    B.append([k + (8 if tower else 0), round(h), len(p), *pack(p)])
# ---- 땅: 0 물 1 숲 2 공원·풀밭 3 운동장 4 주차장 5 주거지 6 상업지 7 밭 8 공사장 9 학교 10 골프장 11 광장
def kind(t):
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank': return 0
    if t.get('natural') == 'wood' or t.get('landuse') == 'forest': return 1
    if t.get('leisure') == 'pitch': return 3
    if t.get('leisure') == 'golf_course': return 10
    if t.get('leisure') in ('park', 'garden', 'common') or t.get('landuse') in ('grass', 'village_green', 'recreation_ground', 'greenfield') or t.get('natural') in ('wetland', 'scrub', 'grassland'): return 2
    if t.get('amenity') == 'parking' and t.get('parking') != 'underground': return 4
    if t.get('landuse') == 'residential': return 5
    if t.get('landuse') in ('commercial', 'retail', 'industrial'): return 6
    if t.get('landuse') in ('farmland', 'orchard', 'plant_nursery'): return 7
    if t.get('landuse') == 'construction': return 8
    if t.get('amenity') == 'school': return 9
    if t.get('highway') == 'pedestrian': return 11
G, done = [], set()
for key in ('natural', 'waterway', 'landuse', 'leisure', 'amenity', 'highway'):
    for refs, tg in shapes(key):
        k = kind(tg)
        if key == 'highway' and tg.get('area') != 'yes': continue
        if k is None or (tuple(refs), k) in done: continue
        done.add((tuple(refs), k)); p = [N[r] for r in refs]
        if not near(p, 400): continue
        p = clip(ring(p, 1.2 if k != 1 else 4))
        if len(p) > 2 and abs(area(p)) > 60: G.append((k, abs(area(p)), pack(p)))
rank = {5: 0, 6: 0, 9: 1, 7: 1, 8: 1, 10: 1, 1: 2, 2: 3, 11: 4, 4: 4, 3: 5, 0: 6}
G.sort(key=lambda g: (rank[g[0]], -g[1])); G = [[k, *p] for k, _, p in G]
# ---- 길: 0 고속도로 1 큰길 2 보조 간선 3 동네 길 4 진입로 5 자전거·보행로 6 개울. 굴은 뺀다
CLS = {'motorway': 0, 'trunk': 0, 'motorway_link': 3, 'trunk_link': 3, 'primary': 1, 'secondary': 2, 'primary_link': 3, 'secondary_link': 3, 'tertiary': 3, 'tertiary_link': 3, 'residential': 3, 'unclassified': 3,
       'living_street': 4, 'service': 4, 'cycleway': 5, 'pedestrian': 5}
L = []
for refs, tg in W.values():
    c = CLS.get(tg.get('highway')) if 'highway' in tg else 6 if tg.get('waterway') in ('stream', 'river') else None
    if c is None or tg.get('tunnel') in ('yes', 'culvert') or tg.get('area') == 'yes' or num(tg.get('layer')) and str(tg.get('layer')).startswith('-'): continue
    p = [N[r] for r in refs if r in N]
    if len(p) < 2 or not near(p, 500): continue
    p = rdp(p, .9); a = 0
    while a < len(p) - 2 and not near([p[a + 1]], 900): a += 1
    b = len(p)
    while b > a + 2 and not near([p[b - 2]], 900): b -= 1
    lanes = num(tg.get('lanes')) or {0: 4, 1: 4, 2: 3, 3: 2, 4: 1.3, 5: 1, 6: 2.4}[c]; one = tg.get('oneway') == 'yes'
    L.append([c, round(lanes * 3.4 * (1 if one or c > 3 else 1) * 2), int(one), len(p[a:b]), *pack(p[a:b])])
L.sort(key=lambda l: -l[0])
# ---- 한 바퀴 길: 게임 거리 20 m 마다 실제 자리. 고리(build.py)와 출발 길·돌아오는 길(station.py)
g = runpy.run_path(os.path.join(HERE, 'build.py')); RX, RY, RS, LEN = g['RX'], g['RY'], g['RS'], round(g['LEN'])
def along(pts, n):   # 꺾은선을 길이 비율로 n 등분
    ac = [0]
    for a, b in zip(pts, pts[1:]): ac.append(ac[-1] + math.dist(a, b))
    out, k = [], 0
    for i in range(n):
        s = ac[-1] * i / n
        while ac[k + 1] < s: k += 1
        t = (s - ac[k]) / (ac[k + 1] - ac[k]); out.append((pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t))
    return out
STEP = 10; path = []; i = 0
for s in range(0, LEN, 1):
    while i < len(RS) - 1 and RS[i] < s: i += 1
    path.append((RX[i], RY[i]))
path += along([(RX[-1], RY[-1]), (-144, 400), (-144, -20), (AX, -20), (AX, Y0)], 650)
path += [(AX, Y0 + s) for s in range(505)] + along([(AX, Y0 + 505), (-144, Y0 + 505), (-144, 400), (RX[0], RY[0])], 325)
WAY = [v for p in path[::STEP] for v in (round((p[0] - AX) * 2), round((p[1] - Y0) * 2))]
dump = lambda a: json.dumps(a, separators=(',', ':'))
js = ['// 킥라니 — 하늘에서 본 판교: 건물 윤곽과 높이, 길, 물, 숲. tools/map/sky.py 가 만든 파일: 직접 고치지 말 것.',
      '// 지도 데이터 © OpenStreetMap contributors. 이 데이터는 ODbL 1.0 으로 제공한다: https://opendatacommons.org/licenses/odbl/1-0/',
      '// 판교역 1번 출구 앞에서 동쪽 x, 북쪽 n, 0.5 m 단위. 점 목록은 첫 점, 그다음부터 앞 점과의 차이. 뜻은 tools/map/sky.py 에 적어 두었다',
      'export const BOX = %s;' % dump([X0, X1, N0, N1]),
      '// 건물: 종류(+8 이면 광장 둘레), 높이 m, 점 수, 점들', 'export const BLD = %s;' % dump([v for b in B for v in b]),
      '// 땅: [종류, 점들]', 'export const LAND = %s;' % dump(G), '// 길: [등급, 폭(0.5 m), 일방, 점 수, 점들]', 'export const LINES = %s;' % dump(L),
      '// 게임의 한 바퀴를 %d m 마다 찍은 실제 자리' % STEP, 'export const WAY_STEP = %d, WAY = %s;' % (STEP, dump(WAY)), '']
open(os.path.join(ROOT, 'js', 'skymap.js'), 'w', encoding='utf-8').write('\n'.join(js))
print(len(B), 'buildings', len(G), 'areas', len(L), 'lines', len(path), 'm of way', len(WAY) // 2)
