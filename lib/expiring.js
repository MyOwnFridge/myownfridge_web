// 로그인하지 않았을 때 보여 주는 임박 재료 예시
export const EXPIRING_SAMPLE = [
  { name: "우유", dday: 1 },
  { name: "상추", dday: 2 },
  { name: "계란", dday: 3 },
];

// 재료 중 유통기한이 오늘~3일 뒤인 것 (서버의 "임박" 기준과 같다. 이미 지난 것은 뺀다)
// 메인 화면 임박 재료 박스와 마이페이지 유통기한 임박이 같이 쓴다
export const expiringOf = (ingredients) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return ingredients
    .filter((it) => it.expires_at)
    .map((it) => {
      const [y, m, d] = it.expires_at.split("-").map(Number);
      return { name: it.name, dday: Math.round((new Date(y, m - 1, d) - today) / 86400000) };
    })
    .filter((e) => e.dday >= 0 && e.dday <= 3)
    .sort((a, b) => a.dday - b.dday);
};
