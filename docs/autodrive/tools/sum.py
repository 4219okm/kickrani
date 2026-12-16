# 결과 파일을 한눈에 요약한다: 완주 수, 주행 거리, 부스트·점프 횟수, 끝난 이유.
#   python3 sum.py out.jsonl [다른 파일 ...]
# par.sh가 만든 파일과 docs/autodrive/runs/ 의 요약 파일 둘 다 읽을 수 있다.
import json, sys, statistics as st, collections
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f, encoding='utf-8') if l.startswith('{')]
    if not rows: print(f, '기록 없음'); continue
    d = [r['dist'] for r in rows]; over = [r for r in rows if r['mode'] == 'over']; fin = len(rows) - len(over)
    B = sum(r['ev']['boosts'] for r in rows); S = sum(r['ev']['smash'] for r in rows)
    print(f"{f}: 주행 {len(rows)} | 완주 {fin} ({100 * fin // len(rows)}%) | 거리 중간값 {st.median(d):.0f}m 평균 {st.mean(d):.0f}m 최소 {min(d)}m"
          f" | 부스트 {B} 들이받기 {S} (부스트당 {S / max(1, B):.2f}) | 점프 {sum(r['ev']['jumps'] for r in rows)} 아슬아슬 통과 {sum(r['ev']['near'] for r in rows)}")
    c = collections.Counter((r.get('why') or '?') + '@' + r['seg'] for r in over)
    print('   끝난 이유@구간:', ', '.join(f'{k} {v}' for k, v in c.most_common()) or '없음')
    # sinceBoost: 마지막 부스트가 끝난 뒤 흐른 시간. 끝난 부스트가 없으면 None(요약 파일)이거나 T보다 큰 값(원본)
    pb = sum(1 for r in over if r.get('why') != 'batt' and r.get('sinceBoost') is not None and 0 <= r['sinceBoost'] <= 2.5)
    print('   부스트가 끝나고 2.5초 안에 부딪힘:', pb, '| 배터리 방전:', sum(1 for r in over if r.get('why') == 'batt'))
