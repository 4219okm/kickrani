# trace.js가 뽑은 걸음별 기록을 줄여서 본다: 걸음마다 라이더 상태, 계획한 길, 그때 격자에 있던 아이템과 장애물.
#   node trace.js 10 1990 > t.jsonl && python3 trshow.py t.jsonl [n걸음마다, 기본 8]
import json, sys
rows = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8') if l.startswith('{')]
print('끝:', rows[0]); rows = rows[1:]; nth = int(sys.argv[2]) if len(sys.argv) > 2 else 8
for x in rows[::nth] + rows[-1:]:
    items = [(o[1], o[2], o[4]) for o in x['o'] if o[6] == 0]                                    # (종류, 줄, 좌우 위치)
    obst = [(o[1], o[2], o[3], o[4], o[6]) for o in x['o'] if o[6] != 0 and o[2] <= 40 and abs(o[4]) < 8]   # (종류, 첫 줄, 끝 줄, 좌우 위치, 등급)
    print(f"T{x['T']:.2f} x {x['x']:+.2f} vx {x['vx']:+.1f} y {x['y']} 속도 {x['sp']} 부스트 {x['bo']} 길의 값 {x.get('cost')} 최악 칸 {x.get('worst')} 점프까지 {x.get('tj')} 길 {x.get('path')}")
    print('     아이템', items, ' 장애물', obst)
