# 연구 노트에 들어가는 숫자 묶음(data.json)과 주행별 요약(runs/*.jsonl)을 측정 원본에서 만든다.
# 사용: LOGS=<측정 원본 폴더> python3 docs/autodrive/src/docdata.py
# 원본(주행마다 마지막 2초의 걸음별 기록이 붙은 .log)은 12MB쯤이라 저장소에는 넣지 않았다. tools/par.sh로 다시 만들 수 있는 것은
# 마지막 버전뿐이고, 그 앞 버전들은 작업 중에만 있던 코드라서 runs/의 요약이 남아 있는 기록의 전부다.
import json, sys, re, statistics as st, collections, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE)
REPO = os.environ.get('ROOT') or os.path.abspath(os.path.join(HERE, '..', '..', '..'))
LOGS = os.environ.get('LOGS', '.')
# 문서의 이름 → 측정 원본. v0 옛 방식, v1~v5 새 방식의 다섯 버전(맑은 날, 시드 1~100).
# held: 처음 보는 시드 101~200, rain: 비, slow: 한 걸음 1/30초. 끝의 숫자는 버전.
VERS = [('v0', 'base100.log'), ('v1', 'n1.log'), ('v2', 'n2.log'), ('v3', 'n3full.log'), ('v4', 'n4.log'), ('held4', 'h1.log'), ('rain4', 'rain.log'), ('slow4', 'dt30.log'),
        ('v5', 'f_clear.log'), ('held5', 'f_held.log'), ('rain5', 'f_rain.log'), ('slow5', 'f_dt30.log')]
GROUP = {'car': 'veh', 'taxi': 'veh', 'bus': 'veh', 'oncoming': 'veh', 'bike': 'veh',
         'walker': 'ped', 'pwalk': 'ped', 'jogger': 'ped', 'ped': 'ped', 'pbike': 'ped', 'shopper': 'ped', 'gorani': 'ped', 'waiting': 'ped',
         'furn': 'obj', 'pole': 'obj', 'tree': 'obj', 'cone': 'obj', 'fence': 'obj', 'jersey': 'obj', 'planter': 'obj', 'kiosk': 'obj',
         'batt': 'batt'}
KIND = {'car': '승용차', 'taxi': '택시', 'bus': '버스', 'oncoming': '마주 오는 차', 'bike': '자전거', 'walker': '보행자', 'pwalk': '보행자', 'jogger': '달리는 사람', 'ped': '보행자',
        'gorani': '고라니', 'furn': '시설물', 'pole': '기둥', 'tree': '가로수', 'cone': '콘', 'fence': '울타리', 'jersey': '방호벽', 'planter': '화분', 'kiosk': '키오스크'}
def load(f): return [json.loads(l) for l in open(os.path.join(LOGS, f), encoding='utf-8') if l.startswith('{')]

def how(r):
    # 새 방식의 충돌이 어떻게 일어났나 (tools/why.py와 같은 기준): 충돌 전 1.2초 동안 계획기가 남긴 기록으로 나눈다
    xr = r.get('xr') or []; hid = r.get('hitId') or 0; Tc = r['T']
    last = [x for x in xr if Tc - x['T'] <= 1.2 and 'cost' in x]
    if not last: return 'other'
    ent = [next((o for o in x['o'] if o[0] == hid), None) for x in last]
    seen = sum(1 for e in ent if e) / len(ent); planned = sum(1 for x in last if x['worst'] >= 700) / len(last); jumpc = sum(1 for e in ent if e and e[6] == 2) / len(ent)
    return 'unseen' if seen < .2 else 'jump' if jumpc > .3 else 'nofree' if planned > .4 else 'clear'

def how_old(r):
    # 옛 방식의 충돌이 어떻게 일어났나: 걸음마다 남긴 15곳의 벌점(c)으로 나눈다. 둘째 값은 "갈 곳 없음"이 0.3초 넘게 이어졌는지
    xr = r['xr']; Tc = r['T']; tb = 0
    for x in reversed(xr):
        if min(x['c']) >= 100: tb = Tc - x['T']
        else: break
    vx = abs(r['trace'][-1][2]) if r.get('trace') else 0
    blocked = min(xr[-1]['c']) >= 100
    return ('blocked' if blocked else 'side' if vx >= 2.5 else 'free'), bool(blocked and tb >= .3)

out = {'versions': [], 'crashes': {}}; total = {'runs': 0, 'sec': 0, 'm': 0}; cat = collections.Counter(); brief = {}
for vid, f in VERS:
    if not os.path.exists(os.path.join(LOGS, f)): continue
    rows = load(f)
    d = [r['dist'] for r in rows]; fin = [r for r in rows if r['mode'] != 'over']; over = [r for r in rows if r['mode'] == 'over']
    g = collections.Counter(GROUP.get(r.get('why'), 'other') for r in over)
    out['versions'].append({'id': vid, 'runs': len(rows), 'finished': len(fin), 'median': round(st.median(d)), 'mean': round(st.mean(d)), 'min': round(min(d)), 'max': round(max(d)),
        'veh': g['veh'], 'ped': g['ped'], 'obj': g['obj'], 'batt': g['batt'], 'other': g['other'],
        'boosts': sum(r['ev']['boosts'] for r in rows), 'smash': sum(r['ev']['smash'] for r in rows), 'jumps': sum(r['ev']['jumps'] for r in rows), 'near': sum(r['ev']['near'] for r in rows),
        'postBoost': sum(1 for r in over if r.get('why') != 'batt' and 0 <= r['sinceBoost'] <= 2.5),
        'lapT': round(st.median(r['T'] for r in fin)) if fin else None})
    v = out['versions'][-1]; n = max(1, len(rows))
    v['failed'] = len(over); v['jumpsPer'] = round(v['jumps'] / n, 1); v['boostsPer'] = round(v['boosts'] / n, 1); v['smashPerRun'] = round(v['smash'] / n, 2)
    for k in ('road', 'curb', 'walk', 'ramp', 'deck', 'door', 'mall', 'cross', 'park'): v['seg_' + k] = sum(1 for r in over if r['seg'] == k)
    for k in ('nofree', 'clear', 'jump', 'unseen', 'other'): v['how_' + k] = 0
    total['runs'] += len(rows); total['sec'] += sum(r['T'] for r in rows); total['m'] += sum(d)
    lines = []
    for r in rows:
        b = {k: r.get(k) for k in ('seed', 'mode', 'dist', 'why', 'seg', 'T', 'sinceBoost', 'speed', 'base', 'batt', 'ev')}
        if b['sinceBoost'] > b['T']: b['sinceBoost'] = None   # 그 주행에서 끝난 부스트가 아직 없음
        if r['mode'] == 'over':
            if r.get('why') == 'batt': b['how'] = 'batt'
            elif vid == 'v0': b['how'], long = how_old(r); cat[b['how']] += 1; cat['blockedLong'] += long
            else: b['how'] = how(r); v['how_' + b['how']] += 1
            if vid == 'v0' and b['how'] == 'batt': cat['batt'] += 1
        lines.append(b)
    brief[vid] = lines
    out['crashes'][vid] = sorted([[round(r['dist']), GROUP.get(r.get('why'), 'other'), r.get('why'), r['seg'], r['seed']] for r in over])
ids = {v['id'] for v in out['versions']}
out['final'] = {'clear': 'v5' if 'v5' in ids else 'v4', 'held': 'held5' if 'held5' in ids else 'held4', 'rain': 'rain5' if 'rain5' in ids else 'rain4', 'slow': 'slow5' if 'slow5' in ids else 'slow4'}
# 마지막 버전의 네 가지 측정이 다 있고 모두 100번씩일 때만 완성본이다 (build.py는 미완성본을 내보내지 않는다)
out['preview'] = not all(k in ids for k in ('v5', 'held5', 'rain5', 'slow5')) or any(v['runs'] != 100 for v in out['versions'])
out['old'] = dict(cat)
out['totals'] = {'runs': total['runs'], 'hours': round(total['sec'] / 3600, 1), 'km': round(total['m'] / 1000)}

# 코스: 게임의 구간 표를 그대로 읽는다
src = open(os.path.join(REPO, 'js', 'course.js'), encoding='utf-8').read(); segs = []; d = 0
for m in re.finditer(r"^seg\(([^,]+), '(\w+)'", src, re.M):
    ln = 7000 - d if 'LOOP' in m.group(1) else float(m.group(1)); segs.append([round(d), round(d + ln), m.group(2)]); d += ln
out['course'] = segs

# 축소판 실험실: 브라우저 없이 돌린 결과
lab = subprocess.run(['node', os.path.join(HERE, 'labtest.js')], capture_output=True, text=True, check=True).stdout.strip().split('\n')
out['lab'] = json.loads(lab[-1].split(': ', 1)[1]); out['labScenes'] = lab[:-11]

# 기록에서 꺼낸 장면: 한순간의 격자 기록을 작은 그림으로 그릴 수 있게 옮긴다
def run_frame(log, seed, back):
    r = [r for r in load(log) if r['seed'] == seed][0]
    return min(r['xr'], key=lambda x: abs((r['T'] - x['T']) - back))
def trace_frame(log, T): return min(load(log)[1:], key=lambda x: abs(x['T'] - T))
def obs(x, label=(), maxrow=40):
    res = []
    for o in x['o']:
        if o[6] == 0 or abs(o[4]) - o[5] - .34 > x['hw'] or o[2] > maxrow: continue   # 여유 폭까지 친 띠가 코스 안으로 들어오는 것만
        res.append({'name': KIND.get(o[1], o[1]), 'u': o[4], 'hx': o[5], 'k0': o[2], 'k1': o[3], 'cls': o[6], 'show': o[0] in label})
    return res
def items(x): return [{'u': o[4], 'k': o[2]} for o in x['o'] if o[6] == 0]
sc = []
a = run_frame('n3full.log', 35, 0.44)
oa = obs(a, (7904, 7905, 2), 16)
for o in oa:
    if o['name'] == '기둥': o['at'] = 'left'   # 코스 왼쪽 끝의 가는 띠: 이름을 그림 왼쪽 여백에 적는다
sc.append({'title': '좁은 틈으로 낸 길', 'where': '버전 3 · 시드 35 · 맑음 · 인도 441m · 충돌 0.44초 전', 'hw': a['hw'], 'rows': 16, 'x': a['x'], 'obs': oa, 'items': [], 'paths': [{'u': a['path']}],
    'note': '왼쪽 가로등 기둥과 보행자 사이로 길을 냈습니다. 여유 폭을 빼고 계산하면 4cm, 실제로는 16cm짜리 틈입니다. 오른쪽에는 73cm짜리 틈이 있었지만 좁은 틈에 값을 거의 매기지 않아 가까운 쪽을 골랐습니다. 게다가 그때는 칸 크기가 걸음마다 조금씩 달라져서, 0.3초 뒤 그 틈에 놓이는 칸이 사라졌고 급히 방향을 바꾸다 보행자와 부딪혔습니다. <b>고친 것:</b> 칸 크기를 11.5cm로 고정, 단단한 물체 옆 35cm는 값이 가파르게 오르게.'})
b0 = trace_frame('tr10.log', 76.65); b1 = trace_frame('tr10.log', 76.75)
it = items(b1); it[0]['name'] = '1초 앞'; it[-1]['name'] = '3초 앞'
ob = obs(b1, (212, 217))
for o in ob:
    if o['name'] == '울타리': o['lx'] = -3.1   # 이름을 길(점선)과 겹치지 않는 왼쪽에 적는다
sc.append({'title': '가까운 배터리를 버림', 'where': '버전 3 · 시드 10 · 맑음 · 차도 1,920m · 배터리 약 3%', 'hw': b1['hw'], 'rows': 41, 'x': b1['x'], 'obs': ob, 'items': it, 'paths': [{'u': b0['path'], 'alt': True}, {'u': b1['path']}],
    'note': '배터리가 3%쯤 남은 순간입니다. 0.1초 전까지는 1초 앞의 배터리로 가고 있었는데(파란 점선), 3초 앞에 두 번째 배터리가 보이자 그쪽으로 틀었습니다(실선). 두 배터리의 값이 같았고, 가까운 쪽 길 끝에는 울타리 점프(값 6)가 하나 더 있었기 때문입니다. 하지만 남은 배터리로는 2초밖에 못 갑니다. 둘 다 못 먹고 1,981m에서 멈췄습니다. <b>고친 것:</b> 가까운 배터리를 더 값지게, 남은 양으로 닿지 못할 배터리는 0으로.'})
c = run_frame('rain.log', 31, 0.53); c1 = run_frame('rain.log', 31, 0.0)
sc.append({'title': '빗길에서 미끄러져 지나침', 'where': '버전 4 · 시드 31 · 비 · 차도 1,630m · 충돌 0.53초 전', 'hw': c['hw'], 'rows': 24, 'x': c['x'], 'obs': obs(c, (4548, 4550), 24), 'items': [], 'paths': [{'u': c['path']}],
    'note': '왼쪽 버스와 가운데 택시 사이, 계산상 14cm짜리 틈으로 길을 냈습니다. 계획은 가운데에서 왼쪽 1.38m에 멈추는 것이었는데, 빗길에서는 좌우 속도가 명령을 늦게 따라와 %.2fm까지 미끄러졌고 버스 옆에 닿았습니다. <b>고친 것:</b> 조향 지연을 계산에 넣어, 그만큼 더 세게(멈출 때는 더 일찍) 명령하도록.' % abs(c1['x'])})
out['scenes'] = sc

# 고친 순서의 글: story.json의 {버전.항목} 자리에 측정값을 넣는다
out['story'] = json.load(open(os.path.join(HERE, 'story.json'), encoding='utf-8'))
V = {v['id']: v for v in out['versions']}
def fill(s): return re.sub(r'\{(\w+)\.(\w+)\}', lambda m: str(V.get(m.group(1), {}).get(m.group(2), '?')), s)
for s in out['story']: s['text'] = [fill(p) for p in s['text']]
out['story'] = [s for s in out['story'] if s['id'] in V]

if __name__ == '__main__':
    for v in out['versions']: print(v)
    print('old', out['old'], 'lab', out['lab'], 'final', out['final'], 'totals', out['totals'], 'preview', out['preview'])
    json.dump(out, open(os.path.join(OUT, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    os.makedirs(os.path.join(OUT, 'runs'), exist_ok=True)
    for vid, lines in brief.items():
        with open(os.path.join(OUT, 'runs', vid + '.jsonl'), 'w', encoding='utf-8') as fh:
            for b in lines: fh.write(json.dumps(b, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('wrote data.json and runs/ (%d files)' % len(brief))
