# 부딪힌 주행마다 "어떻게 일어났나"를 나눈다. par.sh가 만든 원본 파일(마지막 2초 기록이 붙은 것)이 필요하다.
#   python3 why.py out.jsonl              분류별 개수만
#   python3 why.py out.jsonl all          모든 충돌의 마지막 순간을 펼쳐 보기
#   python3 why.py out.jsonl 31,74 [n]    고른 시드만, n걸음마다 한 줄 (기본 6)
#
# 충돌 전 1.2초 동안 계획기가 걸음마다 남긴 기록으로 나눈다:
#   격자에 없었음        부딪힌 물체가 그 기록에 거의 안 나옴          → 보는 범위, 물체 종류 누락
#   넘으려다 실패        그 물체를 점프 대상(cls 2)으로 표시하고 있었음 → 점프 높이·시점 계산
#   빈 길이 없었음       계획한 길 자체에 충돌(값 700 이상)이 들어 있음 → 더 일찍 움직이기, 점프·부스트
#   길은 비었는데 부딪힘 계획은 깨끗했는데 충돌                         → 움직임 예측, 여유 폭, 조향 지연
import json, sys, collections
rows = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8') if l.startswith('{')]
show = len(sys.argv) > 2
want = None if not show or sys.argv[2] == 'all' else set(map(int, sys.argv[2].split(',')))
nth = int(sys.argv[3]) if len(sys.argv) > 3 else 6
kinds = collections.Counter()
for r in rows:
    if r['mode'] != 'over': continue
    xr = r.get('xr') or []; hid = r.get('hitId') or 0; Tc = r['T']
    if r.get('why') == 'batt': k = '배터리 방전'
    else:
        last = [x for x in xr if Tc - x['T'] <= 1.2 and 'cost' in x]
        ent = [next((o for o in x['o'] if o[0] == hid), None) for x in last]
        seen = sum(1 for e in ent if e) / max(1, len(ent))
        planned = sum(1 for x in last if x['worst'] >= 700) / max(1, len(last))
        jump = sum(1 for e in ent if e and e[6] == 2) / max(1, len(ent))
        k = ('계획 기록 없음 (자동주행이 조향하지 않던 중)' if not last else '격자에 없었음' if seen < .2 else '넘으려다 실패' if jump > .3
             else '빈 길이 없었음' if planned > .4 else '길은 비었는데 부딪힘')
    kinds[k] += 1; r['_k'] = k
    if not show or (want is not None and r['seed'] not in want): continue
    print(f"=== 시드 {r['seed']} · {r['dist']}m · {r['seg']} · {r.get('why')} | {k} | 속도 {r['speed']} 배터리 {r.get('batt')} 부스트 끝난 뒤 {r['sinceBoost']}초")
    print('  부딪힌 물체', r.get('hit'), 'id', hid)
    for x in xr[-1::-nth][::-1][-9:]:
        e = next((o for o in x.get('o', []) if o[0] == hid), None)
        print(f"  T-{Tc - x['T']:.2f} x {x['x']:+.2f} vx {x['vx']:+.1f} y {x['y']} 속도 {x['sp']} 부스트 {x['bo']} 폭 {x['hw']} | 길의 값 {x.get('cost')} 최악 칸 {x.get('worst')} 점프까지 {x.get('tj')} 길 {x.get('path')}")
        # 격자 기록의 한 물체: [id, 종류, 첫 줄, 끝 줄, 좌우 위치, 반폭, 등급(0 아이템 1 부스트로 들이받음 2 점프로 넘음 3 부딪힘), 나란해지는 줄]
        print(f"        부딪힌 물체의 격자 기록: {e}   가까운 다른 것: {[o for o in x.get('o', []) if o[2] <= 10 and o[0] != hid][:6]}")
print()
for k, v in kinds.most_common(): print(v, k)
print('시드별:', [(r['seed'], r['dist'], r.get('why'), r['seg'], r['_k']) for r in rows if r['mode'] == 'over'])
