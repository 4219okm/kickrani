#!/usr/bin/env python3
"""판교역 광장 ~ 봇들저류지공원 ~ 테크노밸리 사옥 앞: OpenStreetMap 데이터 -> 게임 데이터(js/station.js) 변환기.

    python3 -I tools/map/station.py            # js/station.js 를 다시 만든다 (tools/map/cache/*.osm 을 읽는다)

게임이 시작되는 길이다. 1번 출구에서 북쪽으로 곧게 저류지 끝 찻길까지 가고(남북 축), 거기서 왼쪽으로 꺾어
사옥 앞 보도를 지나 판교역로에 닿는다(동서 축). 곧은 길 두 개라 펴도 건물의 모양과 자리가 거의 실제 그대로다.

 s = 1번 출구 앞에서 길을 따라간 거리(m), x = 길에서 오른쪽으로 떨어진 거리(m).
 이름은 하나도 내보내지 않는다. 표준 라이브러리만 쓴다. 지도 데이터: © OpenStreetMap contributors, ODbL 1.0.
"""
import json, math, os, glob, re
import xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
ORIGIN = (127.1113, 37.3945); K = (88400, 110540)
AX, Y0, TURN = -7.0, 88.0, 505.0        # 남북 축의 x, 출발점의 y, 꺾이는 곳의 s
WALK_Y = 598.0                          # 동서 축에서 게임의 x = 0 이 되는 y (사옥 앞줄이 게임의 건물선 x = 13 에 온다)
N, W, R = {}, {}, {}
for f in sorted(glob.glob(os.path.join(HERE, 'cache', '*.osm'))):
    for _, el in ET.iterparse(f):
        tg = {t.get('k'): t.get('v') for t in el.findall('tag')} if el.tag in ('way', 'relation', 'node') else None
        if el.tag == 'node': N[el.get('id')] = ((float(el.get('lon')) - ORIGIN[0]) * K[0], (float(el.get('lat')) - ORIGIN[1]) * K[1])
        elif el.tag == 'way': W[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], tg)
        elif el.tag == 'relation': R[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], tg)
        if el.tag in ('node', 'way', 'relation'): el.clear()
def num(v):
    m = re.match(r'[\d.]+', v or ''); return float(m.group()) if m else 0
def simplify(p, tol=.6):   # 거의 한 줄에 있는 점을 뺀다
    if len(p) < 4: return p
    out = []
    for i, b in enumerate(p):
        a, c = p[i - 1], p[(i + 1) % len(p)]; L = math.dist(a, c) or 1e-6
        if abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L > tol: out.append(b)
    return out if len(out) > 2 else p
north = lambda p: (p[1] - Y0, p[0] - AX)                  # (s, x)
west = lambda p: (TURN + AX - p[0], p[1] - WALK_Y)
def flat(p, to):
    q = [to(a) for a in p]; s = (min(a for a, _ in q) + max(a for a, _ in q)) / 2; x = (min(b for _, b in q) + max(b for _, b in q)) / 2
    return round(s, 1), round(x, 1), [round(v, 1) for a, b in simplify(q) for v in (b - x, -(a - s))]
towers, seen = [], set()
rel = {m[1] for mem, tg in R.values() if tg.get('type') == 'multipolygon' and 'building' in tg for m in mem if m[2] == 'outer'}
shapes = [(w, refs, tg) for w, (refs, tg) in W.items() if 'building' in tg] + [(m[1], W[m[1]][0], tg) for mem, tg in R.values() if tg.get('type') == 'multipolygon' and 'building' in tg for m in mem if m[2] == 'outer' and m[1] in W]
for wid, refs, tg in shapes:
    if wid in seen or refs[0] != refs[-1] or any(r not in N for r in refs): continue
    seen.add(wid); p = [N[r] for r in refs[:-1]]; cx = sum(a for a, _ in p) / len(p); cy = sum(b for _, b in p) / len(p)
    A = abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
    h = num(tg.get('height')) or num(tg.get('building:levels')) * 4.2
    if A < 250 or h < 12: continue
    if -60 < cy < 500 and -140 < cx < 130: s, x, pts = flat(p, north)
    elif 600 < cy < 690 and -135 < cx < -25: s, x, pts = flat(p, west)
    else: continue
    towers.append([s, x, round(h), pts])
towers.sort(key=lambda t: (t[0], t[1]))
def loc(p): return [round(v, 1) for a, b in simplify([north(q) for q in p], .25) for v in (b, a)]   # x, s, x, s, ...
def poly(test):
    for refs, tg in W.values():
        if refs[0] == refs[-1] and all(r in N for r in refs) and test(tg): return [N[r] for r in refs[:-1]]
pond = poly(lambda t: t.get('natural') == 'water' and t.get('name') == '봇들저류지')
# 미니맵용: 출발점(1번 출구)부터 고리가 시작되는 판교역로까지, 그리고 고리 끝에서 광장까지 (원점 기준 m)
intro = [[AX, Y0], [AX, Y0 + TURN], [-144, Y0 + TURN], [-144, 400]]
back = [[-144, 400], [-144, -20], [AX, -20], [AX, Y0]]
js = ['// 킥라니 — 게임이 시작되는 길: 판교역 1번 출구 광장 ~ 봇들저류지공원 ~ 사옥 앞. tools/map/station.py 가 만든 파일: 직접 고치지 말 것.',
      '// 지도 데이터 © OpenStreetMap contributors. 이 데이터는 ODbL 1.0 으로 제공한다: https://opendatacommons.org/licenses/odbl/1-0/',
      '// s = 1번 출구 앞에서 길을 따라간 거리(m), x = 길에서 오른쪽(+)으로 떨어진 거리(m)',
      '// 건물: [s, x, 높이, [윤곽 x, z, ...](가운데 기준, z 는 가는 쪽이 -)]', 'export const TURN = %d;' % TURN,
      'export const TOWERS = [', *['  %s,' % json.dumps(t, separators=(',', ':')) for t in towers], '];',
      '// 봇들저류지의 물가: x, s, x, s, ...',
      'export const POND = %s;' % json.dumps(loc(pond), separators=(',', ':')),
      '// 미니맵: 지도 원점에서 동쪽·북쪽으로 몇 m', 'export const WAY = %s;' % json.dumps({'intro': intro, 'back': back}, separators=(',', ':')), '']
open(os.path.join(ROOT, 'js', 'station.js'), 'w', encoding='utf-8').write('\n'.join(js))
print(len(towers), 'towers')
