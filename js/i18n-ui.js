// 킥라니 — the English of the pages, of the first ride's lesson and of a mission's start (js/i18n.js puts it beside the rest). Korean first.
export const UI = {
  // the first ride's lesson
  '톡 치면 점프해요': 'Tap to jump', '스페이스를 누르면 점프해요': 'Press Space to jump', '손가락을 좌우로 밀어 보세요': 'Slide a finger left or right', '← → 로 방향을 바꿔 보세요': 'Steer with ← →',
  '공중에서 톡!': 'Tap in the air!', '공중에서 스페이스!': 'Space in the air!', '톡': 'Tap', '스페이스': 'Space', '공중에서 톡': 'Tap in the air', '공중에서 스페이스': 'Space in the air', '크게 날 때 톡': 'Tap in a big leap',
  '크게 날 때 스페이스': 'Space in a big leap', '한 번 더 뛰며 묘기': 'Jump again with a trick', '옆으로 휙': 'Flick sideways', '공중에서 ← →': '← → in the air', '공중 돌기': 'Spin in the air', '아래로 휙': 'Flick down', '↓': '↓', '내려서 걷기': 'Get off and walk', '킥보드 먼저 보내기': 'Send it on ahead',
  '부스트를 눌러 보세요': 'Now press Boost', 'Shift를 누르면 부스트!': 'Press Shift for a boost!', '옆으로 휙 그으면 돌아요': 'Flick sideways to spin', '← → 를 누르면 돌아요': 'Press ← → to spin',
  '뒤따라 달리기': 'Slipstream', '지금 옆으로!': 'Pull out now!', '꺾기': 'Carve', '크게 꺾기': 'Deep carve', '끝까지 꺾기': 'Full carve', '잘 비켜 갔어요!': 'Nicely passed!',
  '걷는 중이에요. 톡 치면 다시 타요': 'On foot. Tap to ride again', '걷는 중이에요. ↓를 누르면 다시 타요': 'On foot. Press ↓ to ride again',
  // the count, the end of a ride, the pages
  '출발!': 'Go!', '수고했어요!': 'Nice ride!', '오늘의 목표': "Today's goals", '첫 라이딩 마치기': 'Finish a first ride',
};
export const UI_RULES = [
  [/^판교를 불러오고 있어요 (\d+)%$/, (m, a) => `Loading Pangyo ${a}%`], [/^판교를 불러오지 못했어요\. 새로고침해 주세요\. (.*)$/, (m, a) => `Could not load the game. Please reload. ${a}`],
  [/^내 기록 ([\d.]+)초$/, (m, a) => `Your best ${a} s`],
];
