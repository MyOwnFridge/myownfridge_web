// 로그인하지 않았을 때 쓰는 브라우저 저장소(localStorage). 이 브라우저에만 남고, 로그인하면 서버 데이터로 바뀐다
export const LOCAL_FRIDGE = "localFridge"; // 내 냉장고 재료 (서버 재료와 같은 모양)
export const LOCAL_SHOPPING = "localShopping"; // 장보기 목록

export function loadLocal(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return []; // 저장된 값이 깨졌으면 빈 목록으로 시작한다
  }
}

export const saveLocal = (key, list) => localStorage.setItem(key, JSON.stringify(list));
