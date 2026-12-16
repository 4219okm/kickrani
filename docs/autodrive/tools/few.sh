#!/bin/bash
# 고른 시드 몇 개만 다시 돌린다 (고친 뒤 "실패하던 그 시드"를 확인할 때). 최대 4개를 동시에 돌리고 한 줄씩 요약해 보여 준다.
#
#   few.sh <결과 파일> <시드,시드,...>
#   예) OPT='{"weather":"rain"}' few.sh retry.jsonl 31,37,51,74
set -e
here="$(cd "$(dirname "$0")" && pwd)"
out=$1; IFS=',' read -ra S <<< "$2"; n=${#S[@]}; k=4; [ $n -lt $k ] && k=$n; pids=()
for ((i = 0; i < k; i++)); do
  part=""; for ((j = i; j < n; j += k)); do part="$part${part:+,}${S[$j]}"; done
  SEEDS=$part BRIEF=1 node "$here/auto.js" > "$out.part$i" 2>&1 &
  pids+=($!)
done
for p in "${pids[@]}"; do wait $p || echo "프로세스 $p 가 오류로 끝났습니다"; done
cat "$out".part* | grep '^{' | python3 -c "
import sys, json
for r in sorted((json.loads(l) for l in sys.stdin), key=lambda r: r['seed']): print(json.dumps(r, ensure_ascii=False))" > "$out"
cat "$out".part* | grep -v '^{' | head -5 || true
rm -f "$out".part*
python3 - "$out" <<'PY'
import json, sys
for l in open(sys.argv[1]):
    r = json.loads(l); print(r['seed'], '완주' if r['mode'] != 'over' else '끝남', str(round(r['dist'])) + 'm', r.get('why') or '', r.get('seg', ''), '배터리', r.get('batt'), r['ev'])
PY
