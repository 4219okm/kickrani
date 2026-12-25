/* 킥라니 — the free ride leaves the road. Where the loop only ran down a broad street it now goes through rooms: back alleys, housing estates,
   underground car parks, roofs, lobbies, the station's concourse. A room is a stretch of the course with a line of its own; it stands where a
   stretch of road was, so a lap stays as long as it is and every other place keeps its distance. Pure (no three.js): the plan, and what
   js/course.js makes its tables from. What a room looks like is in js/rooms/<id>.js, what they share in js/rooms.js.

   A room: { id, d0, d1, name, sub, vmax, keys, corners, ... }
   keys: [u, x, y, hw, how] in metres from d0: where the way runs, how high it lies, half its width. Between two keys it eases over ('s', the usual)
         or runs straight ('l'); 'j': it breaks off at the first key's height and lies at the second key's from there on (a ledge: the rider flies)
   corners: [u0, u1, rad, pace] a turn of the drawn way, right positive (js/bend.js); 90° over 26-34 m is a street corner, 270° over 95 m a ramp that curls over itself. pace: m/s, if it is to be ridden slower than its length
            alone would have it (js/slide.js: the longer, the faster, so that the view turns as quickly as before): a longer corner at the same pace is what turns calmer
   swing: [[u0, u1, rad], ...]: the way swings gently aside and back again (they add up to nothing): no corner, a view that opens
   lead: [d0, d1, rad]: how the road before the room turns towards it (metres of the lap); enter: [x, y] where it begins if not in the middle of the street
   leaps: [[u0, u1, lift], ...]: a gap from u0 to u1: a key 'j' at u0 takes the way down to the height it lands on (or stays level); the rider is carried
   across at any pace; lift: the least they leave the edge with, m/s up. A fourth number: how long the slow motion over it is (.3, js/main.js)
   indoor: all of it has walls and a roof; deep: [u0, u1, ahead] where it lies below the street (the town's ground is not drawn from ahead (90) metres before it to its end); wall: its sides are walls
   out: [a, from, at, w, far] what its closed walls hide (wayOut, below)   hold: until there the houses about it hide the next place (roomsTill)
   street: 0: no street runs across its ends, so no car drives up to it (noCars)
   The turns of a group of rooms add up to what the road there turned (whole turns apart), so that 판교 lies the right way round behind them */
const Q = Math.PI / 2;
export const ROOMS = [
  /* ---- 판교역로 again, where the lap closes: the first room of a ride, half a minute from the start. Wide, two square corners, the first leap ---- */
  { id: 'offices', d0: 0, d1: 190, name: '사옥 벽돌길', sub: '유리 사옥 사이로 · 데크에서 훌쩍', vmax: 31, col: '#a9705c',
    // up the brick way between two office houses, right before the one with the opening, a ramp onto the deck, over the delivery lane, round to the left, down and out under a house on columns
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.5], [37, 0, 0, 3.5], [46, 0, 0, 3.7], [74, 0, 0, 3.6], [86, 0, 2.6, 3.5, 'l'], [98.2, 0, 2.6, 3.5, 'j'], [122, 0, 2.6, 3.6], [155, 0, 2.6, 3.7], [156, 0, 0, 3.7, 'j'], [178, 0, 0, 3.8], [190, 0, 0, 4]],
    corners: [[45, 78, Q, 27.5], [121.2, 156.4, -Q, 27.5]], leaps: [[98.2, 110, 5.2]] },

  /* ---- on from the offices: the square before the station, then the walk in the air that rings it: up round three quarters of a circle, over the lane just
     ridden, a leap over the open court to the ring's next stretch, round the lift house and down the wide stairs ---- */
  { id: 'bridge', d0: 190, d1: 512, name: '판교역 공중 보행로', sub: '광장을 두르는 둥근 길 · 은빛 통로 · 유리 피라미드', vmax: 31, col: '#7fa79f',
    keys: [[0, 0, 0, 4], [9, 0, 0, 3.15], [59, 0, 0, 3.15], [70, 0, 0, 3.8], [84, 0, 0, 4.2], [172, 0, 6.4, 4.2], [196, 0, 6.4, 4.2], [197, 0, 6.4, 4.2, 'j'], [261, 0, 6.4, 4.2], [282, 0, 0, 3.9, 'l'], [300, 0, 0, 4], [322, 0, 0, 4]],
    corners: [[80, 175, 3 * Q, 26], [222, 255, Q, 27.5]], leaps: [[197, 210, 5.6]], hold: 100 },

  /* ---- the department store: up the broad stair, along the first gallery, over the atrium and its round bar, down between two escalators, out onto the plaza behind it ---- */
  { id: 'mall', d0: 512, d1: 865, name: '백화점', sub: '흰 회랑 · 엇갈린 에스컬레이터 · 둥근 바를 뛰어넘어', vmax: 31, wall: 1, out: [16, 226, 296, 12.5, 92], col: '#c9a878',
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.8], [25, 0, 0, 3.6], [44, 0, 6, 3.4, 'l'], [52, 0, 6, 3.05], [84, 0, 6, 3.05], [90, 0, 6, 3.35], [100, 0, 6, 3.35], [107, 0, 6, 3.6], [108, 0, 4, 3.8, 'j'], [141, 0, 4, 3.8], [146.5, 0, 3.4, 3.7, 'l'], [158, 0, 3.4, 3.6], [204, 0, 3.4, 3.7], [227, 0, 0, 3.6], [265, 0, 0, 3.6], [296, 0, 0, 3.6], [304, 0, 0, 3.8], [353, 0, 0, 4]],
    corners: [[158, 191, Q, 27.5], [232, 265, -Q, 27.5]], leaps: [[108, 136, 5, .75]] },

  /* ---- behind the department store: down the steps, the bright passage to the station that swings to the right and back, up the steps before the brick street ---- */
  { id: 'link', d0: 865, d1: 1000, name: '판교역 연결통로', sub: '큰 벽 패널 · 둥근 기둥 · 화강석 바닥', vmax: 31, wall: 1, deep: [6, 116, 44], out: [31, 72, 105.4, 4.6, 129], col: '#6f93b8',
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.6], [15, 0, 0, 3.5], [26, 0, -3.4, 3.5, 'l'], [60, 0, -3.4, 3.5], [104, 0, -3.4, 3.5], [116, 0, 0, 3.6, 'l'], [124, 0, 0, 3.8], [135, 0, 0, 4]],
    corners: [], swing: [[32, 58, .45], [66, 92, -.45]] },

  /* ---- 판교역로: a lane, a housing estate, the car park under it; up again onto the cafe street ---- */
  { id: 'alley', d0: 1000, d1: 1240, name: '벽돌 상가 거리', sub: '붉은 벽돌 아치 · 주황 차양 · 가운데 꽃밭', vmax: 31, col: '#b5603c',
    keys: [[0, 0, 0, 4], [10, 0, 0, 3.3], [62, 0, 0, 3.2], [77, 0, 0, 3.3], [92, 0, 0, 3.2], [170, 0, 0, 3.2], [185, 0, 0, 3.3], [200, 0, 0, 3.2], [222, 0, 0, 3.3], [230, 0, 0, 3.6], [240, 0, 0, 4]], corners: [[62, 92, Q], [170, 200, -Q]] },

  { id: 'estate', d0: 1240, d1: 1480, name: '아파트 단지', sub: '필로티 · 놀이터 · 주차장', vmax: 31, col: '#6fae5b',
    keys: [[0, 0, 0, 4], [12, 0, 0, 4], [19.1, 0, 0, 4], [19.9, 0, .1, 4], [20.7, 0, 0, 4], [27, 0, 0, 4.2], [33.5, 0, .6, 4.8, 'l'], [56, 0, .6, 4.8], [57, 0, 0, 4.7, 'j'], [92, 0, 0, 4.2], [134, 0, 0, 3.9], [150, 0, 0, 4], [178, 0, 0, 4.5], [182, 0, 0, 4.5], [182.8, 0, .1, 4.5], [183.6, 0, 0, 4.5], [220, 0, 0, 4.2], [230, 0, 0, 3.6], [240, 0, 0, 3.6]],
    corners: [[64, 90, Q], [108, 134, -Q], [150, 176, -Q]] },

  { id: 'garage', d0: 1480, d1: 1768, name: '지하주차장', sub: '전조등을 켜고 · 천장 조심', vmax: 31, wall: 1, deep: [6, 284, 44], col: '#7c8fa3',
    // down the ramp to B1, right at the lifts, over a hump, down half a turn of spiral to B2 (left), and up the long ramp into the day
    keys: [[0, 0, 0, 3.6], [8, 0, 0, 3.4], [40, 0, -4.2, 3.4, 'l'], [127, 0, -4.2, 3.5], [129, 0, -4.04, 3.5], [131, 0, -4.2, 3.5], [146, 0, -4.2, 3.5], [196, 0, -7, 3.3], [226, 0, -7, 3.5], [284, 0, 0, 3.5, 'l'], [288, 0, 0, 4]],
    corners: [[82, 108, Q], [146, 171, -Q], [171, 196, -Q]] },

  /* ---- 동판교로: up a hill of houses, along the decks of the terraced houses, down into the park; an underpass, the court of water ---- */
  { id: 'hill', d0: 2318, d1: 2610, name: '서판교 주택 거리', sub: '낮은 담과 잔디 마당 · 계단 길 · 소나무 언덕', vmax: 30, wall: 1, street: 0, col: '#8f9a5a',
    keys: [[0, 0, 0, 4], [8, 0, 0, 3.3], [22, 0, 0, 3.2], [40, 0, 1.5, 3.2, 'l'], [45, 0, 1.5, 3.2], [46, 0, 0, 3.2, 'j'], [66, 0, 0, 3.3], [72, 0, 0, 3.4], [85, 0, 0, 3.4], [112, 0, 3.3, 3.2, 'l'], [132, 0, 3.3, 3.5], [162, 0, 3.3, 3.4], [179, 0, 5, 3.3, 'l'], [190, 0, 5, 3.3], [194, 0, 5.9, 3.3, 'l'], [216, 0, 5.9, 3.4], [246, 0, 5.9, 3.2], [275, 0, 5.7, 3.2], [292, 0, 7, 3.6]], corners: [[132, 158, Q], [216, 242, -Q]], leaps: [[46, 57, 3]] },
  { id: 'roofs', d0: 2610, d1: 2900, name: '테라스하우스 단지', sub: '2층 공동 데크 · 유리 현관방 · 계단식 지붕 정원', vmax: 32, col: '#d9b23a',
    keys: [[0, 0, 7, 3.6], [30, 0, 11.2, 3.6, 'l'], [60, 0, 11.2, 3.8], [61, 0, 10.2, 3.8, 'j'], [88, 0, 10.2, 3.6], [113, 0, 10.2, 3.6], [116, 0, 10.2, 2.9], [127, 0, 10.2, 2.9], [131, 0, 10.2, 3.6], [171, 0, 10.2, 3.8], [172, 0, 8.4, 3.8, 'j'], [221, 0, 8.4, 3.8], [229.4, 0, 9.7, 3.6, 'l'], [230, 0, 9.7, 3.6, 'j'], [256, 0, 9.7, 3.8], [270, 0, 12, 3.8, 'l'], [290, 0, 12, 4]],
    corners: [[88, 113, Q], [135, 160, -Q]], leaps: [[61, 73, 3.4], [172, 192, 6], [230, 243, 5]] },

  { id: 'park', d0: 2900, d1: 3350, name: '화랑공원', sub: '잔디밭 산책길 · 연못 데크 · 메타세쿼이아', vmax: 33, col: '#4f9b57',
    keys: [[0, 0, 12, 4], [4, 0, 12, 4.4], [6, 0, 3.4, 5, 'j'], [20, 0, 3.4, 5], [36, 0, 5.4, 5], [44, 0, 5, 5], [58, .7, 3, 5], [68, 1.3, 4.2, 5], [84, .2, 1.5, 5], [94, -.9, 2.5, 5], [110, 0, .6, 5], [186, 0, .55, 4.8], [204, 0, .5, 3.6], [230, 0, .5, 3.2], [231, 0, .5, 3.2, 'j'], [252, 0, .5, 3.1], [266, 0, 3.1, 3.1], [280, 0, .5, 3.2], [306, 0, .45, 3.3], [328, 0, .45, 3.4], [346, 0, .4, 3.8], [430, 0, .15, 4], [438, 0, 0, 4], [450, 0, 0, 4]],
    corners: [[116, 206, -Q]], leaps: [[6, 41, 5.5], [231, 243, 4]] },

  { id: 'under', d0: 3480, d1: 3700, name: '토끼굴', sub: '큰길 밑 지하보도 · 자전거 길', vmax: 32, wall: 1, deep: [6, 214, 44], col: '#8d6fb0',
    // into the expressway's bank and down, right through a steel pipe, left through a tiled one, and up again (js/rooms/under.js: its sides can be ridden)
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.4], [42, 0, -3.6, 3.4, 'l'], [72, 0, -3.6, 3.5], [170, 0, -3.6, 3.5], [207, 0, 0, 3.4, 'l'], [220, 0, 0, 4]],
    corners: [[78, 106, Q], [138, 166, -Q]] },

  { id: 'site', d0: 3700, d1: 4060, name: '수공간 광장', sub: '물 위의 돌판 · 자작나무 섬 · 굽은 데크', vmax: 31, col: '#6f9a94',
    // over the slabs, narrow under the curved deck, right where the slabs lie awash, up a ramp, over the water stair onto the upper deck, off its edge, left and out
    keys: [[0, 0, 0, 4], [10, 0, 0, 4], [18, 0, 0, 3.6], [54, 0, 0, 3.6], [62, 0, 0, 3], [104, 0, 0, 3], [112, 0, 0, 3.8], [117, 0, -.1, 3.8], [142, 0, -.1, 3.8], [147, 0, 0, 4], [151, 0, 0, 4], [174.8, 0, 3.2, 3.8, 'l'], [176, 0, .9, 4.2, 'j'], [197, 0, 3.4, 4.4], [254.9, 0, 3.4, 4.4], [256, 0, 0, 4.4, 'j'], [284, 0, 0, 4], [330, 0, 0, 3.8], [360, 0, 0, 4]],
    corners: [[108, 148, Q], [286, 326, -Q]], leaps: [[176, 200, 4.6]] },

  /* ---- 판교로: down to the water. Over the stones, under the road bridge; over the weir, through the shallows, up again ---- */
  { id: 'stream', d0: 4218, d1: 4540, name: '운중천 징검다리', sub: '물가로 · 돌에서 돌로 · 다리 밑', vmax: 32, col: '#4f9aa0', deep: [6, 322, 40],
    keys: [[0, 0, 0, 4], [13, 0, 0, 3.4], [44, 0, -2.9, 3.2, 'l'], [56, 0, -2.9, 3.4], [90, 0, -2.9, 3.4], [97, 0, -2.8, 3.3], [103.4, 0, -2.8, 3.2], [104.4, 0, -2.8, 3.2, 'j'], [133, 0, -2.8, 3.2], [134, 0, -2.8, 3.2, 'j'], [164, 0, -2.8, 3.2], [165, 0, -2.8, 3.2, 'j'], [181, 0, -2.8, 3.4], [200, 0, -1.9, 3.4], [212, 0, -1.9, 3.4], [226, 0, -3.1, 3.2], [264, 0, -3.1, 3.2], [280, 0, -3.1, 3.4], [322, 0, -3.1, 3.2]],
    corners: [[58, 86, Q], [276, 304, -Q]], leaps: [[104.4, 118, 3.2], [134, 149, 3.2], [165, 181, 3.6]] },
  { id: 'weir', d0: 4540, d1: 4867, name: '운중천 여울', sub: '갈대 사이로 · 보를 뛰어넘어 · 물에 잠긴 길로', vmax: 32, col: '#b39a56', deep: [0, 296, 40],
    keys: [[0, 0, -3.1, 3.2], [20, 0, -3.1, 3.1], [66, 0, -3.1, 3.1], [80, 0, -3.1, 3.4], [100, 0, -3.1, 3.4], [124, 0, -3.1, 3.1], [141, 0, -.85, 3, 'l'], [142, 0, -.85, 3, 'j'], [160, 0, -.85, 3.6], [206, 0, -.85, 3.6], [240, 0, -.85, 3.4], [272, 0, 0, 3.2, 'l'], [300, 0, 0, 3.3], [327, 0, 0, 4]],
    corners: [[70, 98, -Q], [206, 234, Q]], leaps: [[142, 158, 4.5]] },

  /* ---- 테크노밸리: through a lobby, over the footbridges between the towers, a sunken square, a wood, the station below ground ---- */
  { id: 'campus', d0: 5030, d1: 5310, name: '사옥 필로티', sub: '기둥 사이 · 로비 통과', vmax: 31, col: '#5b93c9',
    keys: [[0, 0, 0, 4], [15, 0, 0, 3.8], [31, 0, 1.2, 3.8], [66, 0, 1.2, 3.9], [76, 0, 1.2, 3.5], [90, 0, 1.2, 3.55], [112, 0, 1.2, 3.4], [140, 0, 1.2, 3.4], [158, 0, 1.2, 3.7], [186, 0, 1.2, 3.7], [197, 0, 1.2, 3.4], [208, 0, 1.2, 3.9], [246, 0, 1.2, 3.9], [264, 0, 0, 3.9], [280, 0, 0, 4]],
    corners: [[112, 140, -Q]] },

  { id: 'sky', d0: 5310, d1: 5650, name: '공중 보행교', sub: '지상 9m · 버스길 위로 · 열린 층', vmax: 32, col: '#58b7c9',
    keys: [[0, 0, 0, 4], [6, 0, 0, 3.9], [56, 0, 9, 3.6], [62, 0, 9, 3.4], [102, 0, 9, 3.4], [108, 0, 9, 3.6], [144, 0, 9, 3.6], [145, 0, 8.5, 3.6, 'j'], [232, 0, 8.5, 3.6], [244, 0, 8.5, 3.6], [245, 0, 8.2, 3.8, 'j'], [264, 0, 8.2, 3.8], [276, 0, 9.2, 3.6], [277, 0, 0, 4, 'j'], [340, 0, 0, 4]],
    corners: [[14, 54, Q], [202, 232, -Q]], leaps: [[145, 157, 3], [245, 254, 2.6], [277, 296, 2.4]] },

  { id: 'sunken', d0: 5680, d1: 6060, street: 0, name: '선큰 광장', sub: '넓은 돌계단 · 지하 식당가 · 나무 데크', vmax: 31, deep: [8, 370, 36], col: '#9a7a55',
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.7], [40, 0, -6.7, 3.5, 'l'], [48, 0, -6.8, 3.4], [84, 0, -6.8, 3.4], [96, 0, -4, 3.4, 'l'], [97, 0, -4.5, 3.5, 'j'], [134, 0, -4.5, 3.6], [162, 0, -4.5, 3.7], [192, 0, -4.5, 3.9], [266, 0, -4.5, 3.8], [270, 0, -3.6, 3.8, 'l'], [289, 0, -3.6, 4], [290, 0, -4.5, 4, 'j'], [326, 0, -4.5, 3.7], [352, 0, 0, 3.7, 'l'], [380, 0, 0, 4]], corners: [[50, 78, Q], [134, 162, -Q]], leaps: [[97, 110, 3.6]] },

  { id: 'grove', d0: 6180, d1: 6500, name: '낙생대공원 숲길', sub: '소나무 흙길 · 언덕 위 정자 · 침목 계단', vmax: 32, col: '#3f7f46',
    keys: [[0, 0, 0, 4], [10, 0, 0, 3.8], [34, .8, 2, 3.5], [49, -.5, 1.6, 3.3], [62, 0, 3.4, 3.6], [104, 0, 3.6, 3.6], [124, 0, 4.7, 3.3], [126, 0, 4.7, 2.8], [141, 0, 3.6, 2.7], [156, 0, 4.9, 2.8], [171, .7, 2.7, 3.3], [184, -.6, 4.3, 3.3], [198, 0, 2.5, 3.6], [262, 0, 3.1, 3.6], [264, 0, 3.1, 3.8], [284, 0, 0, 4], [320, 0, 0, 4]],
    corners: [[62, 104, Q], [200, 264, -Q]] },

  { id: 'metro', d0: 6500, d1: 6808, name: '판교역 지하통로', sub: '개찰구 · 무빙워크 · 승강장', vmax: 31, wall: 1, deep: [6, 277, 50], col: '#1c4f9c',
    // down two flights of stairs in one leap, through the gates, two square corners, and up the steps with a leap out of exit 1
    keys: [[0, 0, 0, 4], [12, 0, 0, 3.7], [19.2, 0, -2.25, 3.6, 'l'], [22.4, 0, -2.25, 3.6], [29.6, 0, -4.5, 3.6, 'l'], [116, 0, -4.5, 3.4], [174, 0, -4.5, 3.4], [206, 0, -4.5, 3.6], [252, 0, -4.5, 3.4], [274.5, 0, 0, 3.5, 'l'], [300, 0, 0, 3.8], [308, 0, 0, 4]],
    corners: [[86, 114, -Q], [176, 204, -Q]] },

  /* ---- the end of the lap, and what a ride comes through first (22 s after its start): from the offices down to the stream and over it ---- */
  { id: 'shore', d0: 7608, d1: 7788, name: '운중천 둔치', sub: '흰 다리 밑으로 · 물 위로 훌쩍', vmax: 31, col: '#3f7f8f', enter: [7.7, .16], deep: [6, 174, 40], lead: [7398, 7608, -Q],
    // over the street and down the slope, under the white footbridge, left round the ball court, up a timber deck, over the stream and up the far bank
    keys: [[0, 7.7, .16, 2.6], [44, 0, -2.9, 3.5], [88, 0, -2.9, 3.5], [97.5, 0, -1.7, 3.5, 'l'], [101, 0, -2.9, 3.5, 'j'], [126, 0, -2.9, 3.5], [160, 0, 0, 3.7], [180, 0, 0, 4]],
    corners: [[46, 88, -Q, 27.5]], leaps: [[101, 113, 3.6]] }
];
const ss = t => t * t * (3 - 2 * t);
// the way of a room u metres in: [x, y, half width]
export function lineAt(r, u, out = []) {
  const K = r.keys; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= u) i++;
  const a = K[i], b = K[i + 1], t = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))), h = b[4] || 's', e = h === 'l' ? t : ss(t);
  out[0] = a[1] + (b[1] - a[1]) * ss(t); out[1] = h === 'j' ? (u >= b[0] - 1 ? b[2] : a[2]) : a[2] + (b[2] - a[2]) * e; out[2] = a[3] + (b[3] - a[3]) * ss(t); return out;
}
// the loop's stretches with the rooms cut in. What is left of a stretch keeps its line: a room may only take the place of level road in the middle
export function cutIn(segs, rooms = ROOMS) {
  const out = []; for (const s of segs) {
    let a = s.d0; for (const r of rooms) { if (r.d1 <= s.d0 || r.d0 >= s.d1) continue; if (r.d0 > a) out.push({ ...s, d0: a, d1: r.d0 }); a = Math.max(a, Math.min(s.d1, r.d1)); }
    if (a < s.d1) out.push(a === s.d0 ? s : { ...s, d0: a });
  }
  for (const r of rooms) { const [x0, y0] = lineAt(r, 0), [x1, y1] = lineAt(r, r.d1 - r.d0); out.push({ d0: r.d0, d1: r.d1, kind: 'room', room: r.id, x0, y0, x1, y1, hw: r.keys[0][3], vmax: r.vmax, bR: 1, bL: 1, indoor: r.indoor, wall: r.wall, col: r.col, hint: r.hint, line: d => lineAt(r, d - r.d0) }); }
  return out.sort((p, q) => p.d0 - q.d0);
}
// the road before a room no street crosses (cars going the rider's way), and the road behind it (those that come toward the rider): nobody could turn off there
export const noCars = (d, oncoming, rooms = ROOMS) => rooms.some(r => r.street === 0 && (oncoming ? d > r.d1 - 8 && d < r.d1 + 200 : d > r.d0 - 200 && d < r.d0 + 8));
// what a lap's corners are with the rooms in: the loop's own where the road is still there, and theirs
export const cornersOf = (turns, rooms = ROOMS) => [...turns.filter(([a, b]) => !rooms.some(r => r.d1 > a && r.d0 < b)), ...rooms.flatMap(r => [...(r.lead ? [r.lead] : []), ...[...(r.corners || []), ...(r.swing || [])].map(([a, b, q, v]) => v ? [r.d0 + a, r.d0 + b, q, v] : [r.d0 + a, r.d0 + b, q])])].sort((p, q) => p[0] - q[0]);
// can a customer stand at d (metres along the ride): on level ground, clear of gaps and ledges, not in the bend of a corner
export function standable(d, loop = 7788, rooms = ROOMS) {
  const w = ((d % loop) + loop) % loop, r = rooms.find(q => w >= q.d0 && w < q.d1); if (!r) return !rooms.some(q => Math.abs(w - q.d0) < 6 || Math.abs(w - q.d1) < 6 || loop - w + q.d0 < 6); const u = w - r.d0, L = r.d1 - r.d0; if (u < 6 || u > L - 6) return false;
  if ((r.corners || []).some(([a, b]) => u > a - 5 && u < b + 7) || (r.leaps || []).some(([a, b]) => u > a - 9 && u < b + 16) || r.keys.some(k => k[4] === 'j' && u > k[0] - 9 && u < k[0] + 24)) return false;
  return Math.abs(lineAt(r, u + 2)[1] - lineAt(r, u - 2)[1]) < .3;
}
// the hours of a lap through the rooms: [metres, time of day (js/main.js DAY; 1: a day on), the sun's bearing to where the way goes as a whole]. Two days go by: down into the car park
// in the forenoon and up in the afternoon, a clear sky over the hill, sunset over the terraced houses, the last pink light by the pond, out of the underpass into the next morning, clear and blue; then the footbridges late in the day, and the wood by night
export const HOURS = [[0, .16, 56], [900, .2, 56], [1490, .25, 54], [1758, .462, -36], [2390, .468, -34], [2560, .478, -30], [2675, .597, -17], [2880, .628, -13], [2960, .652, -13], [3350, .676, -13], [3490, .69, -13], [3688, 1.09, 40], [4060, 1.15, 26], [4218, 1.18, 14], [4867, 1.37, -28], [5030, 1.46, -40],
  [5380, 1.505, -31], [5690, 1.565, -17], [5890, 1.62, -14], [6060, 1.7, -13], [6190, 1.78, -20], [6508, 1.92, 0], [6700, 1.985, 40], [6808, 2.02, 43], [6958, 2.09, 48], [7464, 2.125, 53], [7788, 2.16, 56]];
// the same places on the second lap: sunset over the back alley, then a town by night, its first light behind the wood; and on the third: daybreak all the way round. The fourth is the
// first again. Only the hour is another one, the sun keeps the bearing each place was laid out for. A lap's hours begin below ground, in the station at the end of the lap before
export const HOURS2 = [[-1068, .597], [0, .645], [900, .678], [1490, .705], [1758, .73], [2390, .752], [2900, .775], [3350, .79], [3490, .8], [3688, .82], [4060, .84], [5030, .885], [5690, .912], [5890, .925], [6190, .957], [6508, .985]];
export const HOURS3 = [[-1068, .94], [0, .953], [900, .963], [1490, .97], [1758, .976], [2390, .985], [2900, 1.002], [3350, 1.014], [3490, 1.018], [3688, 1.025], [4060, 1.035], [5030, 1.055], [5690, 1.07], [6190, 1.085], [6508, 1.1]];
const pick = (H, m, k) => { let i = 0; while (i < H.length - 2 && H[i + 1][0] <= m) i++; const a = H[i], b = H[i + 1], t = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; };
export const DOWN = [6508, 6720];   // where one lap's hours go over into the next's
export function hourAt(d, loop = 7788, out = []) {
  const m = ((d % loop) + loop) % loop, lap = Math.floor((d - DOWN[0]) / loop) + 1, u = d - lap * loop, SETS = [HOURS, HOURS2, HOURS3], k = ((lap % 3) + 3) % 3;   // u: from -1280, the way down at the end of the lap before
  out[1] = pick(HOURS, m, 2); if (u >= DOWN[1] - loop) { out[0] = k ? pick(SETS[k], u, 1) : pick(HOURS, m, 1); return out; }
  // below ground: from the lap before to this one, on through the night or the day, never back
  const was = (k + 2) % 3, a = (was ? pick(SETS[was], DOWN[0], 1) : pick(HOURS, DOWN[0], 1)) % 1; let b = (k ? SETS[k][0][1] : pick(HOURS, DOWN[1], 1)) % 1; if (b < a) b += 1; const t = (m - DOWN[0]) / (DOWN[1] - DOWN[0]); out[0] = a + (b - a) * t; return out;
}
// between closed walls (out: [from where in the room on, from where on its way out is in sight, where that is, half its width, and how far beyond it rooms are still in sight]): what lies beyond is seen through
// the way out alone, or not at all (shut). ahead: metres to it; null: anything may be seen (js/main.js unfold hides the rest: a phone need not draw a town behind a wall)
export const wayOut = (r, u) => { const o = r && r.out; return !o || u < o[0] || u > o[2] - 12 ? null : { ahead: o[2] - u, w: o[3], shut: u < o[1] }; };
// metres ahead beyond which no other room is in sight from this one: none past the way out before that is seen itself, then as far as said (1e9: all may be)
export const roomsTill = (r, u) => r && u < r.hold ? r.d1 - r.d0 - u : r && r.out && r.out[4] ? r.out[2] + (u < r.out[1] ? 0 : r.out[4]) - u : 1e9;
