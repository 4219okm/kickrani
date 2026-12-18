#!/usr/bin/env python3
"""탄천 산책로(백현교 ~ 사송교) OpenStreetMap 데이터 -> 게임 데이터(js/tancheon.js) 변환기.

    python3 -I tools/map/tancheon.py            # js/tancheon.js 를 다시 만든다 (tools/map/cache/*.osm 을 읽는다)
    python3 -I tools/map/tancheon.py --print    # 만들 내용만 찍어 본다

하는 일
 1. 지도 조각(.osm)에서 탄천 물길(waterway=river, name=탄천)을 남 -> 북으로 잇고 백현교 ~ 사송교 구간을 자른다.
 2. 물길을 한 줄로 편다: 물길을 따라간 거리 s 가 게임의 거리 d, 물길에서 옆으로 떨어진 거리(동쪽 +)가 x 다.
 3. 물길을 가로지르는 다리(차도, 보행교, 자전거 다리, 철교)와 합류하는 하천(운중천 등)의 d 를 구한다.
    한 다리의 여러 부분(상·하행 교량, 옆 보도교)은 하나로 합친다.
 4. 산책로(자전거길·보행로)가 어느 둑에 얼마나 있는지 보고 달릴 둑을 고르고, 둑길이 물에서 멀어지고 가까워지는 정도를 x 흔들림으로 남긴다.
 5. 이름은 허용 목록만 통과한다: 다리(…교), 하천(…천), 공공 공원(…공원). 상호·아파트·시설 이름은 버린다.

내려받은 지도는 믿을 수 없는 데이터다: 읽기만 하고 실행하지 않는다(python3 -I 로 돌린다). 표준 라이브러리만 쓴다.
지도 데이터: © OpenStreetMap contributors, ODbL 1.0.
"""
import json, math, os, sys, glob, re
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ORIGIN = (127.1113, 37.3945); K = (88400, 110540)   # route.json 과 같은 원점과 m/도
START, END = '백현교', '사송교'
LEAD = 260          # 첫 다리 앞, 마지막 다리 뒤로 더 두는 길이 (m)

# ---------------------------------------------------------------- 이름 허용 목록
# 공공 지명만: 다리(…교), 하천(…천), 공공 공원(…공원). 한글만, 괄호 안의 공사 설명 등은 떼어 낸다.
DENY = ('아파트', '놀이터', '코오롱', '동부', '스포렉스', '주식회사', '(주)', '빌딩', '센터', '마트', '타워', '오피스텔', '상가', '학원', '병원', '교회')
KIND_SUFFIX = {'bridge': ('교',), 'stream': ('천',), 'park': ('공원',)}
def clean_name(name):
    """괄호 뒤의 설명을 떼고 공백을 정리한다: '수내교 (임시교량-분당방면)' -> '수내교'."""
    if not name: return ''
    return re.split(r'[(\[（]', name)[0].strip()
def public_name(name, kind):
    """허용 목록을 통과한 공공 지명, 아니면 ''. kind: bridge | stream | park"""
    n = clean_name(name)
    if not n or kind not in KIND_SUFFIX: return ''
    if any(t in name for t in DENY): return ''
    if not re.fullmatch(r'[가-힣]{2,12}', n): return ''
    if not n.endswith(KIND_SUFFIX[kind]): return ''
    if kind == 'park' and ('어린이' in n): return ''    # 동네 놀이터 공원은 이름을 내보내지 않는다 (볼 일이 없고 수가 많다)
    return n

# ---------------------------------------------------------------- 펴기 (순수 계산: 단위 시험 대상)
def cumlen(S):
    cum = [0.0]
    for a, b in zip(S, S[1:]): cum.append(cum[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return cum
def project(S, cum, p):
    """점 p 를 물길 S 에 내린다: (물길을 따라간 거리 s, 옆으로 떨어진 거리 off; 흐름 방향의 오른쪽 +)."""
    best = (1e30, 0.0, 0.0)
    for i in range(len(S) - 1):
        a, b = S[i], S[i + 1]; dx, dy = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dy * dy or 1e-9
        t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); qx, qy = a[0] + t * dx, a[1] + t * dy
        d2 = (p[0] - qx) ** 2 + (p[1] - qy) ** 2
        if d2 < best[0]:
            cross = dx * (p[1] - a[1]) - dy * (p[0] - a[0])   # + : 왼쪽
            best = (d2, cum[i] + t * math.sqrt(l2), math.sqrt(d2) * (-1 if cross > 0 else 1))
    return best[1], best[2]
def seg_cross(a, b, c, d):
    o = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0
def crossings(S, line):
    """선 line 이 물길 S 를 건너는 점들."""
    out = []
    for a, b in zip(line, line[1:]):
        for i in range(len(S) - 1):
            if seg_cross(a, b, S[i], S[i + 1]): out.append(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
    return out
ROAD = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service',
        'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'living_street'}
WIDTH = {'motorway': 34, 'trunk': 32, 'primary': 30, 'secondary': 24, 'tertiary': 18, 'rail': 12, 'foot': 5}
def classify(tags):
    if tags.get('railway') in ('rail', 'subway', 'light_rail'): return 'rail'
    h = tags.get('highway')
    if h in ROAD: return 'road'
    if h in ('footway', 'cycleway', 'path', 'pedestrian', 'steps'): return 'foot'
    return None
def merge_bridges(raw, gap=18):
    """다리 조각들 [(s, kind, hw, name)] 을 하나씩으로 합친다. 가까운(gap m 안) 조각은 한 다리: 차도가 있으면 차도 다리,
    이름은 공공 지명이 있는 조각의 것. 돌려주는 것: [{'d0','d1','kind','name'}] (s 순서)."""
    rows = sorted(raw)
    out = []
    for s, kind, hw, name in rows:
        w = WIDTH.get(hw, WIDTH.get(kind, 8)) if kind != 'foot' else WIDTH['foot']
        a, b = s - w / 2, s + w / 2
        if out and a <= out[-1]['d1'] + gap:
            m = out[-1]; m['d0'] = min(m['d0'], a); m['d1'] = max(m['d1'], b)
            rank = {'road': 3, 'rail': 2, 'foot': 1}
            if rank[kind] > rank[m['kind']]: m['kind'] = kind
            if not m['name']: m['name'] = public_name(name, 'bridge')
        else:
            out.append({'d0': a, 'd1': b, 'kind': kind, 'name': public_name(name, 'bridge')})
    return out
def wobble(samples, length, step=20, k=.12, lim=2.6, win=9):
    """둑길이 물에서 떨어진 거리 [(s, |off|)] -> step m 마다 게임의 x 흔들림(물에서 멀어지면 +, m 단위, ±lim 안).
    빈 곳은 앞뒤로 잇고, win 칸 이동 평균으로 다듬는다."""
    n = int(length // step) + 1
    acc = [[0.0, 0] for _ in range(n)]
    for s, o in samples:
        i = int(s // step)
        if 0 <= i < n: acc[i][0] += o; acc[i][1] += 1
    v = [a / c if c else None for a, c in acc]
    known = [i for i, x in enumerate(v) if x is not None]
    if not known: return [0.0] * n
    for i in range(n):
        if v[i] is None:
            lo = max([j for j in known if j < i], default=None); hi = min([j for j in known if j > i], default=None)
            if lo is None: v[i] = v[hi]
            elif hi is None: v[i] = v[lo]
            else: v[i] = v[lo] + (v[hi] - v[lo]) * (i - lo) / (hi - lo)
    sm = []
    for i in range(n):
        a, b = max(0, i - win // 2), min(n, i + win // 2 + 1); sm.append(sum(v[a:b]) / (b - a))
    mean = sum(sm) / n
    return [round(max(-lim, min(lim, (x - mean) * k)), 2) for x in sm]

# ---------------------------------------------------------------- 지도 읽기
def xy(lon, lat): return ((lon - ORIGIN[0]) * K[0], (lat - ORIGIN[1]) * K[1])
def load(cache):
    nodes, ways = {}, {}
    files = sorted(glob.glob(os.path.join(cache, '*.osm')))
    if not files: sys.exit('tools/map/cache/*.osm 이 없다: 먼저 python3 tools/map/fetch.py')
    for f in files:
        for ev, el in ET.iterparse(f):
            if el.tag == 'node': nodes[el.get('id')] = xy(float(el.get('lon')), float(el.get('lat')))
            elif el.tag == 'way':
                wid = el.get('id')
                if wid not in ways: ways[wid] = ([n.get('ref') for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')})
            if el.tag in ('node', 'way', 'relation'): el.clear()
    return nodes, ways
def stream_line(nodes, ways):
    """탄천 물길 조각들을 끝끼리 이어 남 -> 북 한 줄로."""
    parts = [[nodes[n] for n in nd if n in nodes] for nd, t in ways.values() if t.get('waterway') == 'river' and t.get('name') == '탄천']
    parts = [p for p in parts if len(p) > 1]
    line = max(parts, key=len); parts.remove(line); grew = True
    while grew:
        grew = False
        for p in parts:
            for q in (p, p[::-1]):
                if math.dist(q[0], line[-1]) < 1: line = line + q[1:]; parts.remove(p); grew = True; break
                if math.dist(q[-1], line[0]) < 1: line = q[:-1] + line; parts.remove(p); grew = True; break
            if grew: break
    return line if line[0][1] < line[-1][1] else line[::-1]

def build(cache):
    nodes, ways = load(cache)
    S0 = stream_line(nodes, ways); C0 = cumlen(S0)
    P = lambda nd: [nodes[n] for n in nd if n in nodes]
    # 다리 조각: 물길을 건너는 길 (bridge 태그가 있거나 철도)
    raw = []
    for nd, t in ways.values():
        kind = classify(t)
        if not kind or kind != 'rail' and not t.get('bridge'): continue
        if t.get('tunnel'): continue
        p = P(nd)
        if len(p) < 2: continue
        for h in crossings(S0, p):
            s, _ = project(S0, C0, h)
            raw.append((s, kind, t.get('highway') or 'rail', t.get('name') or ''))
    br0 = merge_bridges(raw)
    a = next(b for b in br0 if b['name'] == START); z = next(b for b in br0 if b['name'] == END)
    s0, s1 = a['d0'] - LEAD, z['d1'] + LEAD
    br = [{**b, 'd0': round(b['d0'] - s0, 1), 'd1': round(b['d1'] - s0, 1)} for b in br0 if b['d0'] >= a['d0'] - 1 and b['d1'] <= z['d1'] + 1]
    # 합류하는 하천: 다른 이름의 물길 끝이 탄천에 닿는 곳
    conf = []
    for nd, t in ways.values():
        nm = public_name(t.get('name'), 'stream')
        if t.get('waterway') not in ('stream', 'river', 'canal') or not nm or nm == '탄천': continue
        p = P(nd)
        if len(p) < 2: continue
        for e, inner in ((p[0], p[1]), (p[-1], p[-2])):
            s, off = project(S0, C0, e)
            if abs(off) < 60 and s0 < s < s1 and not any(c['name'] == nm for c in conf):
                _, side = project(S0, C0, inner)
                conf.append({'d': round(s - s0), 'name': nm, 'side': 1 if side > 0 else -1})
    conf.sort(key=lambda c: c['d'])
    # 산책로: 물길 90 m 안의 자전거길·보행로, 둑마다
    trail = {1: [], -1: []}
    for nd, t in ways.values():
        if t.get('highway') not in ('cycleway', 'footway', 'path', 'pedestrian') or t.get('bridge'): continue
        p = P(nd)
        if len(p) < 2: continue
        for u, v in zip(p, p[1:]):
            n = max(1, int(math.dist(u, v) // 10))
            for k in range(n):
                q = (u[0] + (v[0] - u[0]) * k / n, u[1] + (v[1] - u[1]) * k / n); s, off = project(S0, C0, q)
                if 12 < abs(off) < 90 and s0 <= s <= s1: trail[1 if off > 0 else -1].append((s - s0, abs(off), t.get('highway') == 'cycleway'))
    score = {b: sum(2 if c else 1 for _, _, c in trail[b]) for b in (1, -1)}
    bank = max(score, key=score.get)
    length = round(s1 - s0)
    wb = wobble([(s, o) for s, o, _ in trail[bank]], length)
    # 공공 공원 (둑 쪽, 400 m 안)
    parks = []
    for nd, t in ways.values():
        nm = public_name(t.get('name'), 'park')
        if not nm or t.get('leisure') != 'park': continue
        p = P(nd)
        if len(p) < 3: continue
        c = (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)); s, off = project(S0, C0, c)
        if s0 < s < s1 and abs(off) < 400 and not any(q['name'] == nm for q in parks): parks.append({'d': round(s - s0), 'name': nm, 'side': 1 if off > 0 else -1})
    parks.sort(key=lambda q: q['d'])
    # 미니맵: 물길을 20 m 마다 (0..1, 북쪽이 위)
    seg = [(x, y) for x, y in S0]
    pts = []
    for k in range(0, length + 1, 20):
        s = s0 + k; i = max(0, min(len(C0) - 2, next((j for j in range(len(C0) - 1) if C0[j + 1] >= s), len(C0) - 2)))
        f = (s - C0[i]) / ((C0[i + 1] - C0[i]) or 1); pts.append((seg[i][0] + (seg[i + 1][0] - seg[i][0]) * f, seg[i][1] + (seg[i + 1][1] - seg[i][1]) * f))
    x0, x1, y0, y1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts); sc = max(x1 - x0, y1 - y0)
    mp = {'w': round((x1 - x0) / sc, 3), 'h': round((y1 - y0) / sc, 3), 'p': [[round((x - x0) / sc, 4), round((y1 - y) / sc, 4)] for x, y in pts]}
    mp['box'] = [round(x0), round(y0), round(x1), round(y1)]   # 원점(route.json) 기준 실제 m: 구역 고르기 지도에 판교 고리와 함께 그린다
    return {'len': length, 'bank': bank, 'bridges': br, 'conf': conf, 'parks': parks, 'wobble': wb, 'map': mp,
            'trail_km': {('east' if b > 0 else 'west'): round(len(trail[b]) * 10 / 1000, 2) for b in (1, -1)}}

def names_of(D):
    return [b['name'] for b in D['bridges'] if b['name']] + [c['name'] for c in D['conf']] + [q['name'] for q in D['parks'] if q['side'] == D['bank']]
def write_js(D, path):
    J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    out = [
        '// 킥라니 — 탄천 산책로(백현교 ~ 사송교)를 실제 지도에서 뽑아 한 줄로 편 코스. tools/map/tancheon.py 가 만든 파일: 직접 고치지 말 것.',
        '// 지도 데이터 © OpenStreetMap contributors. 이 데이터는 ODbL 1.0 으로 제공한다: https://opendatacommons.org/licenses/odbl/1-0/',
        '// d = 첫 다리 260 m 앞에서 물길을 따라간 거리(m). 이름은 공공 지명(…교, …천, …공원)만 남겼다.',
        'export const LEN = %d;' % D['len'],
        '// 달리는 둑: 물이 라이더의 어느 쪽에 있나 (+1 오른쪽, -1 왼쪽)',
        'export const WATER = %d;' % (-D['bank']),
        '// 머리 위를 지나는 다리: [시작 d, 끝 d, 종류(road/foot/rail), 이름(없으면 "")]',
        'export const BRIDGES = %s;' % J([[b['d0'], b['d1'], b['kind'], b['name']] for b in D['bridges']]),
        '// 합류하는 하천: [d, 이름, 들어오는 쪽(라이더 기준 +1 오른쪽 = 동쪽; 달리는 둑 쪽이면 둑길을 가로지른다)]',
        'export const CONF = %s;' % J([[c['d'], c['name'], c['side']] for c in D['conf']]),
        '// 둑 가까이의 공공 공원: [d, 이름]',
        'export const PARKS = %s;' % J([[q['d'], q['name']] for q in D['parks'] if q['side'] == D['bank']]),
        '// 둑길의 옆 흔들림: 20 m 마다 게임 x(m, 물에서 멀어지면 +)',
        'export const WOBBLE = %s;' % J(D['wobble']),
        '// 미니맵: 물길을 20 m 마다 찍은 점 (0..1, 북쪽이 위)',
        'export const MAP = %s;' % J(D['map']),
        '// 게임에 나오는 지도 이름 전부 (허용 목록 검사용)',
        'export const NAMES = %s;' % J(sorted(set(names_of(D)))),
    ]
    open(path, 'w', encoding='utf-8').write('\n'.join(out) + '\n')

if __name__ == '__main__':
    D = build(os.path.join(HERE, 'cache'))
    show = {k: v for k, v in D.items() if k not in ('wobble', 'map')}
    print(json.dumps(show, ensure_ascii=False, indent=1))
    print('wobble range', min(D['wobble']), max(D['wobble']))
    if '--print' not in sys.argv:
        write_js(D, os.path.join(ROOT, 'js', 'tancheon.js')); print('wrote js/tancheon.js')
