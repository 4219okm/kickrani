#!/bin/bash
# 시드 여러 개를 브라우저 4개에 나눠 동시에 돌리고, 결과를 시드 순서로 모은다. 100바퀴에 10~14분.
#
#   par.sh <첫 시드> <개수> <결과 파일> [한 걸음(초)] [최대 거리(m)]
#   예) par.sh 1 100 out.jsonl
#       OPT='{"weather":"rain"}' par.sh 1 100 rain.jsonl
#       par.sh 1 100 slow.jsonl 0.0333333
#
# 결과 파일은 지금 있는 폴더에 생긴다. OPT, DROUGHT 같은 환경변수는 auto.js로 그대로 넘어간다.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
first=$1; count=$2; out=$3; dt=${4:-0.016666666666666666}; maxd=${5:-7000}
n=4; per=$(( (count + n - 1) / n )); pids=()
for i in 0 1 2 3; do
  s=$(( first + i * per )); c=$per; rest=$(( first + count - s ))
  [ $rest -lt $c ] && c=$rest
  [ $c -le 0 ] && continue
  node "$here/auto.js" $s $c $dt $maxd > "$out.part$i" 2>&1 &
  pids+=($!)
done
for p in "${pids[@]}"; do wait $p || echo "프로세스 $p 가 오류로 끝났습니다"; done
cat "$out".part* | grep '^{' | python3 -c "
import sys, json
for r in sorted((json.loads(l) for l in sys.stdin), key=lambda r: r['seed']): print(json.dumps(r, ensure_ascii=False))" > "$out"
cat "$out".part* | grep -v '^{' | head -5 || true   # 페이지 오류가 있었으면 보여 준다
rm -f "$out".part*
echo "done $(wc -l < "$out") runs -> $out"
