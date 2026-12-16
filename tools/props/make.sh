#!/bin/bash
# 승용차·배달 오토바이·거리 소품·동물·아이템을 게임 형식으로 바꿔 assets/에 넣는다. 모델마다 설정은 cars/<이름>.env(탈것),
# street/<이름>.env(거리 소품), animals/<이름>.env(뼈대를 넣는 동물), items/<이름>.env(줍는 아이템), lobby/<이름>.env(건물 안 가구)에 있다.
#
#   ./make.sh <이름> <내보낸 모델.glb>          예) ./make.sh evsuv ~/받은파일/evsuv.glb
#   NOCOPY=1 ./make.sh <이름> <모델.glb>        assets/에 넣지 않고 만든 것만 남긴다 (확인용)
#
# HD=1인 모델은 가벼운 것(휴대폰)과 자세한 것(컴퓨터, 이름 끝 _hd) 두 벌을 만든다. 자세한 것의 삼각형 수와 텍스처 크기는
# HDTRIS·HDOPT로 정한다(기본 40000, 2048). 단순화가 허용하는 오차는 ERR, 자세한 것만 따로 HDERR(없으면 ERR)이다. 로그는 만든 폴더에 남는다.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; n=$1; src=$2; root="$(cd "$here/../.." && pwd)"
env="$here/cars/$n.env"; [ -f "$env" ] || env="$here/street/$n.env"; [ -f "$env" ] || env="$here/animals/$n.env"; [ -f "$env" ] || env="$here/items/$n.env"; [ -f "$env" ] || env="$here/lobby/$n.env"
if [ ! -f "$env" ] || [ ! -f "$src" ]; then echo "usage: make.sh <name> <model.glb>  (names: $(cd "$here" && ls cars/*.env street/*.env animals/*.env items/*.env lobby/*.env 2>/dev/null | sed 's/.*\///; s/\.env//' | tr '\n' ' '))"; exit 1; fi
src="$(cd "$(dirname "$src")" && pwd)/$(basename "$src")"
out=$(mktemp -d "${TMPDIR:-/tmp}/make-$n-XXXX")
(
  set -a; . "$env"; set +a
  node "$here/build.mjs" "$src" "$out/light" "$n" "${TRIS:-12000}" > "$out/light.log" 2>&1 || { tail -5 "$out/light.log"; exit 1; }
  tail -1 "$out/light.log"
  if [ -n "$HD" ]; then
    OPT="${HDOPT:-base=2048,normal=2048,rough=1024}" WHEELTRIS=2000 ERR="${HDERR:-${ERR:-.02}}" node "$here/build.mjs" "$src" "$out/hd" "$n" "${HDTRIS:-40000}" > "$out/hd.log" 2>&1 || { tail -5 "$out/hd.log"; exit 1; }
    tail -1 "$out/hd.log"
  fi
)
if [ -n "$NOCOPY" ]; then echo "made in $out"; exit 0; fi
cp "$out/light/$n.glb.txt" "$root/assets/bin/"
for f in "$out/light/${n}_"*.jpg; do cp "$f" "$root/assets/tex/"; done
if [ -d "$out/hd" ]; then
  cp "$out/hd/$n.glb.txt" "$root/assets/bin/${n}_hd.glb.txt"
  for m in diff nor orm rough; do [ -f "$out/hd/${n}_$m.jpg" ] && cp "$out/hd/${n}_$m.jpg" "$root/assets/tex/${n}_hd_$m.jpg"; done
fi
echo "copied into assets/ (logs in $out)"
