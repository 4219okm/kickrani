# 주인공과 행인 캐릭터 만들기

주인공(킥보드 타는 판교 개발자)은 3D 생성 도구 **Tripo**로 만든 모델이다. 생성·리깅한 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다.
행인 16명도 같은 방법으로 만들었다(아래 "행인"). 모델이 없거나 뽑히지 않은 행인은 코드로 만든다(`js/people.js`).

주인공에서 게임이 읽는 결과물은 네 파일이다.

| 파일 | 내용 |
|---|---|
| `assets/bin/hero.glb.txt` | 뼈대 25개 + 스킨드 메시(삼각형 2만 개). GLB를 base64 글자로 담은 것 |
| `assets/tex/hero_diff.jpg` | 색 (1536px) |
| `assets/tex/hero_nor.jpg` | 노멀 (1024px) |
| `assets/tex/hero_rough.jpg` | 거칠기 (512px) |

이 파일들이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 라이더를 대신 쓴다.

## 만드는 순서

1. **생성** — Tripo에서 글로 모델을 만든다(HD, 텍스처·PBR 켬). 자세는 팔을 옆으로 뻗은 T자, 탈것 없이 사람만.
2. **리깅** — Tripo의 자동 리깅을 Mixamo 규격으로 돌린다. 뼈 이름이 게임 뼈대와 같아진다.
3. **내보내기** — 리깅된 모델을 GLB로 받는다. 원본 GLB는 저장소에 넣지 않는다(`assets/char/`는 `.gitignore`). Tripo 보관함에 남아 있다.
4. **변환** — 아래 명령으로 게임 형식으로 바꾼다.

```bash
cd tools/character && npm install
ERASE="dark:-0.03:0.125:1.17:1.232:-0.32:-0.15;flat@disc:0.088:1.38:0.026:-0.32:-0.15;odd:-0.215:-0.145:1.215:1.305:-0.01:0.1" \
  node build.mjs <리깅된 모델.glb> ../../assets/bin/rig.glb.txt out hero 20000
cp out/hero.glb.txt ../../assets/bin/ && cp out/hero_*.jpg ../../assets/tex/
```

`ERASE` 값은 지금 모델 전용이다(아래 "글자·상표 지우기"). 모델을 새로 만들면 다시 정해야 한다.

### 지금 모델을 만든 글

```
A very handsome young Korean man in his late twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Tall, lean, athletic build with realistic adult proportions about eight heads tall, long legs, broad shoulders, small head. Handsome face like a Korean drama lead actor: slim oval face, sharp defined jawline, straight nose, bright almond-shaped eyes with clear eyelids, neat dark eyebrows, clear smooth skin, gentle confident smile. Stylish short black hair with a side-swept fringe showing under the front of the helmet and neatly trimmed sides. He wears a sleek lime-green urban bicycle helmet with a thin black chin strap, a lime-green zip-up hoodie over a white t-shirt, a blue lanyard around the neck holding a plain blank white ID card, slim dark navy jeans with rolled cuffs, clean white sneakers, and a charcoal grey backpack with lime-green trim. Appealing semi-realistic stylized look of a high quality modern game hero, clean smooth shapes, vivid colors, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, goggles, logo, text, letters, numbers, brand mark, watermark, scooter, bicycle, vehicle, base, platform, pedestal, weapon, child, chibi, big head, short legs, cartoon dot eyes, beard, mustache, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

## 행인

거리와 로비의 행인 16명도 주인공과 같은 방법(Tripo에서 생성 → Mixamo 리깅 → 2048px로 내보내기 → `build.mjs`)으로 만든 모델이다.
모델이 없는 무리의 사람, 그리고 모델로 뽑히지 않은 사람은 예전처럼 코드로 만든다(`js/people.js`). 그래서 거리에는 두 가지가 섞여 다닌다.

| 파일 이름 | 누구 | 무리 | 키(m) | 모습 | 따로 준 설정 |
|---|---|---|---|---|---|
| `office_m` | 회사원 남 | `office` | 1.76 | 하늘색 셔츠(소매 걷음), 짙은 회색 바지, 파란 목걸이 출입증(빈 카드) |  |
| `office_f` | 회사원 여 | `office` | 1.63 | 크림색 반팔 니트, 검은 통 넓은 바지, 빨간 목걸이 출입증(빈 카드) |  |
| `office_m2` | 회사원 남 (40대) | `office` | 1.78 | 남색 정장, 흰 셔츠(넥타이 없음) | `PATCHUV` (소매의 꼬리표 둘) |
| `office_f2` | 회사원 여 (30대) | `office` | 1.65 | 숯회색 재킷, 흰 블라우스, 숯회색 바지 |  |
| `casual_m` | 20대 남 | `casual` | 1.75 | 올리브색 항공 점퍼, 흰 티, 검은 조거 바지 |  |
| `casual_f` | 20대 여 | `casual` | 1.62 | 높이 묶은 머리, 연회색 후드, 연청 바지 |  |
| `casual_m2` | 20대 남 | `casual` | 1.76 | 남색 후드, 베이지 면바지, 흰 운동화 | 두 번째 것(v2)을 쓴다 |
| `casual_f2` | 20대 여 | `casual` | 1.64 | 열어 입은 카멜색 트렌치코트, 크림색 니트, 청바지 |  |
| `jog_m` | 달리는 남 | `jog` | 1.76 | 하늘색 운동 티, 검은 반바지, 주황 운동화 |  |
| `jog_f` | 달리는 여 | `jog` | 1.65 | 산호색 운동 상의, 검은 레깅스 | 발 사이 막 162개 잘라 냄 |
| `elder_f` | 할머니 | `park` | 1.55 | 보라색 바람막이, 회색 등산 바지 |  |
| `elder_m` | 할아버지 | `park` | 1.68 | 베이지 점퍼, 하늘색 셔츠, 갈색 바지 | 뼈대 밖 관절(골반으로) |
| `delivery_m` | 배달 라이더 | `delivery` | 1.80 | 흰 헬멧, 짙은 회색 점퍼, 주황 안전 조끼 |  |
| `delivery_m2` | 배달 라이더 | `delivery` | 1.78 | 검은 헬멧, 남색 점퍼, 라임색 안전 조끼 |  |
| `staff_f` | 카페 직원 여 | `staff` | 1.63 | 흰 반팔 셔츠, 짙은 갈색 허리 앞치마, 검은 바지 | `WEB=keep` |
| `staff_m` | 카페 직원 남 | `staff` | 1.75 | 연회색 반팔 셔츠, 짙은 갈색 허리 앞치마, 검은 바지 | `WEB=keep` |

무리(`js/people.js`의 `FOLK_SET`)는 게임이 사람을 놓는 곳에 따라 정해진다: `office`는 테크노밸리, `casual`은 카페 거리와 실내,
`park`는 공원과 개천길, `jog`는 달리는 사람, `delivery`는 배달 오토바이에 탄 사람, `staff`는 카페와 회사 로비의 직원이다.

- 한 무리에서 모델로 뽑히는 몫은 모델 수에 따라 는다: 하나 70%, 둘 85%, 셋 이상 92%(`FOLK_SHARE`). 나머지는 코드로 만든 사람이다.
  게임의 다른 무작위와 섞이지 않게 따로 정한 씨앗의 주사위를 쓴다.
- 배달 라이더와 카페 직원(`UNIFORM`)은 늘 모델로, 차례대로 번갈아 뽑는다. 같은 옷차림이 나란히 서지 않게 하려는 것이다.
- 키는 표의 값에서 ±3% 안으로 무작위로 다르다. 골반 높이는 모두 게임 뼈대와 같아(1.04m) 걷기·서기·앉기 동작을 그대로 쓴다.
  배달 오토바이는 모델 라이더를 그 키대로 앉히고, 안장은 골반 자리로 찾는다(`js/actors.js` `deliveryBike`).

파일은 주인공과 같은 꼴에 두 벌이다: `<이름>.glb.txt`와 `<이름>_{diff,nor,rough}.jpg`(가벼운 것, 휴대폰), `<이름>_hd.glb.txt`와
`<이름>_hd_{diff,nor,rough}.jpg`(자세한 것, 컴퓨터). 가벼운 것은 삼각형 4천 개에 색·노멀 512px, 거칠기 256px, 자세한 것은 9천 개에
1024px, 512px다. 16명 합쳐 내려받는 양은 컴퓨터 약 7.8MB, 휴대폰 약 3.6MB다.

```bash
cd tools/character && npm install
# 컴퓨터용
OPT="curl=0.6,base=1024,normal=1024,rough=512,q=82" node build.mjs <리깅된 모델.glb> ../../assets/bin/rig.glb.txt out_hd <이름> 9000
# 휴대폰용
OPT="curl=0.6,base=512,normal=512,rough=256,q=82" node build.mjs <리깅된 모델.glb> ../../assets/bin/rig.glb.txt out <이름> 4000
cp out/<이름>.glb.txt ../../assets/bin/ && cp out/<이름>_*.jpg ../../assets/tex/
cp out_hd/<이름>.glb.txt ../../assets/bin/<이름>_hd.glb.txt   # 그림도 <이름>_hd_diff.jpg처럼 이름을 바꿔 넣는다
```

손가락은 주인공보다 덜 만다(`curl=0.6`): 행인은 핸들을 쥐지 않고 손을 편 채 걷는다.

### 행인마다 따로 준 설정

- `office_m2` — 양 소매에 글자처럼 보이는 꼬리표가 그려져 있었다. `PATCHUV=".598:.636:.236:.27;.876:.94:.688:.719"`로 정장의 남색으로 덮었다.
- `casual_m2` — 처음 것(v1)은 후드에 올리브색이 남색으로 번지는 얼룩이 있어 쓰지 않았다. 한 가지 색이라고 글에 못 박은 v2를 쓴다.
- `jog_f` — 두 발이 붙은 채 만들어져, 다리를 벌리면 발 사이에 막이 늘어났다. 이제 변환이 두 정강이·발을 잇는 삼각형을 늘 잘라 낸다(162개).
- `staff_f`, `staff_m` — 무릎이 맞닿게 만들어져, 위의 자르기가 무릎 안쪽에 구멍(198개)을 냈다. 직원은 서 있기만 하므로 `WEB=keep`으로 자르지 않는다.
- `elder_m` — 리깅에 게임 뼈대 밖의 관절(`neutral_bone`)이 하나 더 있었다. 이제 변환이 그런 관절의 가중치를 골반에 넘긴다.
- `casual_f2` — 텍스처의 회색 줄(uv .46–.60, .64–.73)은 `WHERE`로 찾아보니 운동화 끈이었다. 그대로 둔다.

### 행인을 만든 글

모두 HD 모델(v3.5), 텍스처·PBR 켬, 그림자 빼기(delight) 켬, 면 15만 개 한도. 2048px로 내보냈다.

`office_m`:

```
A Korean office worker man in his thirties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Friendly handsome face, short neat black hair, clean-shaven. He wears a light blue button-up shirt with the sleeves rolled to the forearms, tucked into slim charcoal grey trousers with a black belt, a blue lanyard around the neck holding a plain blank white ID card, and black leather shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`office_f`:

```
A Korean office worker woman in her late twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Pretty friendly face, shoulder-length straight dark brown hair. She wears a cream short-sleeved knit blouse tucked into black wide-leg trousers, a red lanyard around the neck holding a plain blank white ID card, and black flat loafers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, handbag, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, high heels, skirt`

`office_m2`:

```
A Korean office worker in his forties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, average build. Calm friendly face, short neat black hair with a side part, clean-shaven. He wears a dark navy two-piece business suit with the jacket buttoned, a plain white dress shirt with an open collar and no tie, and black leather shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, lanyard, id card, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, briefcase, backpack, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, mask, necktie, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`office_f2`:

```
A Korean office worker woman in her thirties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Pretty friendly face, shoulder-length straight black hair. She wears a tailored charcoal grey blazer over a plain white blouse, matching charcoal grey straight trousers and black low-heeled loafers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, lanyard, id card, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, handbag, briefcase, backpack, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, high heels, skirt`

`casual_m`:

```
A young Korean man in his twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim athletic build. Friendly handsome face, short textured black hair, clean-shaven. He wears an olive green bomber jacket open over a plain white t-shirt, black slim jogger pants and dark grey sneakers with white soles. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`casual_f`:

```
A young Korean woman in her early twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Pretty friendly face, long straight black hair tied back in a high ponytail. She wears a light grey oversized hoodie with the hood down, light blue straight-leg jeans and clean white sneakers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, handbag, backpack, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, hood up, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, high heels, skirt`

`casual_m2 (쓰는 것, v2)`:

```
A young Korean man in his twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim build. Friendly handsome face, medium length black hair with a soft fringe, clean-shaven. He wears a plain hoodie in one solid navy blue colour all over, with the hood down, beige chino trousers and white canvas sneakers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, gradient, two-tone, colour blocking, green, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, earphones, headphones, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, hood up, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`casual_m2 (쓰지 않은 것, v1)`:

```
A young Korean man in his twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim build. Friendly handsome face, medium length black hair with a soft fringe, clean-shaven. He wears a plain navy blue hoodie with the hood down, beige chino trousers and white canvas sneakers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, earphones, headphones, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, hood up, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`casual_f2`:

```
A young Korean woman in her late twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Pretty friendly face, long wavy dark brown hair worn down. She wears a camel beige knee-length trench coat left open over a plain cream knit sweater, dark blue slim jeans and white leather sneakers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, handbag, backpack, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, scarf, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, high heels, skirt, belt tied`

`jog_m`:

```
A fit Korean man in his thirties out jogging, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, lean athletic build. Friendly handsome face, short black hair, clean-shaven. He wears a sky blue short-sleeved running t-shirt, black running shorts above the knee, white ankle socks and bright orange running shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, earphones, headphones, water bottle, holding object, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`jog_f`:

```
A fit young Korean woman out jogging, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim athletic build. Pretty friendly face, black hair tied back in a ponytail. She wears a fitted coral pink short-sleeved running top, black ankle-length running leggings and white running shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, earphones, headphones, water bottle, holding object, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, skirt`

`elder_f`:

```
A friendly Korean grandmother in her late sixties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven heads tall, small and slightly stout build. Kind smiling face with soft wrinkles, short permed curly hair in dark grey. She wears a zipped-up purple lightweight outdoor jacket, dark grey hiking trousers and grey walking shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, handbag, backpack, phone, holding object, walking stick, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, visor, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, high heels, skirt`

`elder_m`:

```
A friendly Korean grandfather in his early seventies, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven heads tall, slim build. Kind face with soft wrinkles, short neat grey hair, clean-shaven. He wears a beige lightweight zip-up jacket over a light blue collared shirt, brown trousers and dark brown walking shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, holding object, walking stick, cane, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, mustache, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`delivery_m`:

```
A Korean food delivery rider man in his thirties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, average build. Friendly face, clean-shaven. He wears a plain white open-face motorcycle helmet with the visor up, a plain dark grey padded windbreaker jacket with a bright orange high-visibility safety vest over it, black work trousers, black gloves and black ankle boots. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, scooter, motorcycle, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, delivery box, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, cap, mask, closed visor, full face helmet, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`delivery_m2`:

```
A Korean delivery rider man in his twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim build. Friendly face, clean-shaven. He wears a plain matte black open-face motorcycle helmet with the visor up, a plain dark navy windbreaker jacket with a bright lime yellow high-visibility safety vest over it, dark grey trousers, black gloves and dark grey sneakers. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, scooter, motorcycle, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, delivery box, phone, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, cap, mask, closed visor, full face helmet, mint, teal, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

`staff_f`:

```
A young Korean cafe barista woman in her twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim natural build. Pretty friendly face, black hair tied back in a low bun. She wears a plain white short-sleeved shirt, a plain dark brown waist apron that ends above the knees, black slim trousers and black flat shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, lanyard, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, cup, tray, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, skirt, high heels, green`

`staff_m`:

```
A young Korean cafe barista man in his twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Realistic adult proportions about seven and a half heads tall, slim build. Friendly handsome face, short neat black hair, clean-shaven. He wears a plain light grey short-sleeved shirt, a plain dark brown waist apron that ends above the knees, black slim trousers and black leather shoes. Hands empty. Appealing semi-realistic stylized look of a high quality modern game character, clean smooth shapes, natural colours, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, logo, text, letters, numbers, brand mark, watermark, print on clothes, badge, name tag, lanyard, scooter, bicycle, vehicle, base, platform, pedestal, weapon, bag, backpack, phone, cup, tray, holding object, umbrella, child, chibi, big head, short legs, cartoon dot eyes, beard, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes, green`

## 변환이 하는 일

Tripo가 준 모델은 뼈 이름만 같고 나머지는 게임 뼈대와 다르다. 뼈마다 축 방향이 다르고, 다리를 벌리고 서 있고, 손바닥이 앞을 본다.
게임의 걷기 동작과 킥보드 자세(IK)는 "모든 뼈가 쉬는 자세에서 세계 축과 나란하다"는 전제로 만들어져 있어서 그대로는 쓸 수 없다. 그래서:

1. **세우기** — 모델을 +z를 보게 돌리고 바닥에 세운 뒤, 다리를 폈을 때 골반 높이가 게임 뼈대와 같아지도록 키운다.
2. **뼈대 새로 놓기** — 게임이 쓰는 뼈 25개만 남기고, 모델의 뼈 길이를 게임 뼈대의 쉬는 방향대로 놓는다.
3. **다시 묶기** — 각 뼈를 모델의 실제 팔다리 방향에 맞춘 상태로 메시에 묶는다. 그러면 쉬는 자세에서 메시가 게임 뼈대의 자세(다리 모으고, 발끝 앞으로, 손바닥 아래로)로 펴진다. 게임의 동작과 자세 계산은 손대지 않아도 된다.
4. **손** — 손가락을 가볍게 쥔 모양으로 말아 굳히고 손 뼈 하나에 붙인다(게임에는 손가락 뼈가 없다). 발끝도 발가락 뼈에 붙인다.
   게임 뼈대 밖의 관절(리깅이 덧붙인 뿌리 뼈 같은 것)은 가중치를 골반에 넘긴다.
   두 정강이·발을 잇는 삼각형은 잘라 낸다(발이 붙은 채 만들어진 모델은 다리를 벌리면 그 사이에 막이 늘어난다). 허벅지 사이는 그대로 둔다. `WEB=keep`이면 자르지 않는다.
5. **줄이기** — 삼각형을 2만 개로 줄인다(원본은 약 29만 개). 좌표는 정수로 줄여 담는다(`KHR_mesh_quantization`).
6. **텍스처** — 크기를 줄여 jpg로 쓴다. 거칠기는 묶음 텍스처의 초록 채널만 뽑는다.

## 게임이 읽는 치수

`Armature` 노드의 `extras.figure`에 들어간다. 단위는 미터, 쉬는 자세 기준.

| 값 | 뜻 |
|---|---|
| `height` | 키. 게임은 이 값으로 라이더 키(1.7m)에 맞춰 줄인다 |
| `hip`, `ankle` | 골반·발목 높이 |
| `leg` | 허벅지 + 정강이 길이. 킥보드 위에서 무릎이 굽는 정도를 맞춘다 |
| `arm` | 아래팔 + 손 |
| `grip` | 핸들이 쥔 손의 어디에 오는지: 가운뎃손가락 뿌리 관절에서 손목 쪽으로 얼마, 손바닥 쪽으로 얼마, 손이 아래로 기우는 각(rad) |

`grip`은 눈으로 맞춘 값이다. `GRIP="뒤,아래,기울기"`로 바꿀 수 있다. 손목이 아니라 손가락 관절을 기준으로 삼는 이유: 자동 리깅이 왼손목과 오른손목을 서로 다른 자리에 놓기 때문이다.

## 글자·상표 지우기

게임 어디에도 실제 상호나 로고를 쓰지 않는다. 글에서 로고·글자를 빼 달라고 해도, 생성된 모델에 글자처럼 보이는 꼬리표나 무늬가 붙어 나올 수 있다.
지금 모델에서는 가방의 꼬리표와 둥근 배지, 후드 옆구리의 작은 라벨이 그랬고, `ERASE`로 주변 색으로 덮었다.

- `ERASE`는 상자 여러 개를 `;`로 잇는다. 좌표는 변환 뒤 모델 기준 미터(x 왼쪽·오른쪽, y 높이, z 앞뒤)다. 상자 안에 중심이 있는 삼각형을 텍스처에서 찾아 칠한다.
  - `dark:x0:x1:y0:y1:z0:z1` — 어두운 바탕 위의 밝은 획을 바탕색으로
  - `odd:...` — 바탕과 색이 다른 부분을 바탕색으로
  - `flat:...` — 상자 전체를 바탕색으로. `flat@disc:cx:cy:r:z0:z1`은 둥근 영역
- 어디에 있는지 찾을 때는 `MAP="x0:x1:y0:y1:z0:z1:step"`을 주면 그 상자 안의 밝은 부분을 글자 그림으로 찍어 준다.
- 텍스처에서 먼저 보인 표시는 `WHERE="u0:u1:v0:v1"`(그림 왼쪽 위에서 0..1)로 몸의 어디에 오는지 찍어 보고, 민무늬 바탕 위의 작은 것이면
  `PATCHUV="u0:u1:v0:v1;..."`로 그 사각형을 둘레의 색으로 채운다(`office_m2`의 소매 꼬리표).
- 지운 뒤에는 앞·뒤·옆에서 가까이 렌더링해서 글자나 로고처럼 보이는 것이 남지 않았는지 눈으로 확인한다.
- 행인 16명도 변환한 텍스처(색·노멀·거칠기)를 원래 크기로 모두 봤다. 글자처럼 보인 것은 `office_m2`의 소매 꼬리표 둘뿐이었다.
  목걸이 출입증은 빈 흰 카드다. 배달 조끼와 직원 앞치마는 특정 회사를 떠올리게 하는 색(민트·초록)을 글에서 뺐다.

## 한계

- 손가락·얼굴 표정은 움직이지 않는다(뼈가 없다).
- 삼각형을 줄이면서 얼굴과 손의 잔주름은 노멀 텍스처에만 남는다.
- 생성 모델이라 좌우가 완전히 대칭은 아니다(손목 위치, 소매 길이 등).
