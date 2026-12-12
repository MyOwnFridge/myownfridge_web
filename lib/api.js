// 백엔드(Django) API를 부르는 공통 함수. 모든 화면이 이것 하나로 서버와 이야기한다
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// 로그인하면 받는 출입증(토큰) 2개: access(1시간), refresh(7일, access를 새로 받을 때 씀)
// "로그인 상태 유지"를 켜면 localStorage(브라우저를 껐다 켜도 남음), 끄면 sessionStorage(탭을 닫으면 사라짐)
const store = () => (localStorage.getItem("refresh") ? localStorage : sessionStorage);
const token = (key) => store().getItem(key);

export const isLoggedIn = () => !!token("refresh");

// 다른 탭에서 로그인·로그아웃하면(localStorage가 바뀌면) 이 탭의 화면들에도 알린다
// (sessionStorage는 탭마다 따로라서 다른 탭에 영향 없음)
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "refresh" || e.key === null) window.dispatchEvent(new Event("auth"));
  });
}

export function saveLogin({ access, refresh }, keep) {
  logout();
  const s = keep ? localStorage : sessionStorage;
  s.setItem("access", access);
  s.setItem("refresh", refresh);
  window.dispatchEvent(new Event("auth")); // 로그인 상태가 바뀐 걸 화면들에 알린다
}

export function logout() {
  for (const s of [localStorage, sessionStorage]) {
    s.removeItem("access");
    s.removeItem("refresh");
  }
  window.dispatchEvent(new Event("auth"));
}

// 서버 에러 응답 {"password": ["..."]} 같은 모양에서 첫 문장만 꺼낸다
function firstMessage(data) {
  if (typeof data === "string") return data;
  const v = data && Object.values(data)[0];
  return Array.isArray(v) ? firstMessage(v[0]) : v ? firstMessage(v) : "";
}

const OFFLINE = "서버와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";

// 사용 예: await api("/api/ingredients/") / await api("/api/ingredients/", { method: "POST", body: {...} })
// 실패하면 서버가 보낸 안내 문장을 담은 Error를 던진다
// access: 저장 안 한 토큰을 직접 줄 때 (회원가입 직후 닉네임 저장)
export async function api(path, { method = "GET", body, auth = true, access } = {}) {
  const bearer = () => access ?? token("access");
  const send = () =>
    fetch(BASE + path, {
      method,
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        ...(auth && bearer() && { Authorization: `Bearer ${bearer()}` }),
      },
      body: body && JSON.stringify(body),
    }).catch(() => {
      throw new Error(OFFLINE); // 서버가 꺼져 있거나 인터넷이 끊김
    });

  let res = await send();
  // access가 1시간 지나 만료됐으면 refresh로 새로 받아 한 번만 다시 보낸다
  if (res.status === 401 && auth && !access && token("refresh")) {
    const r = await fetch(`${BASE}/api/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: token("refresh") }),
    }).catch(() => {
      throw new Error(OFFLINE);
    });
    if (r.ok) {
      store().setItem("access", (await r.json()).access);
      res = await send();
    } else if (r.status === 401) {
      logout(); // refresh도 만료(7일) → 다시 로그인해야 함
    } else {
      throw new Error(OFFLINE); // 서버 잠깐 오류(500 등)는 로그아웃하지 않는다
    }
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // 로그인이 풀려서 거절된 경우(서버 안내가 영어)는 우리말로 바꾼다
    const expired = res.status === 401 && auth && !isLoggedIn();
    const err = new Error(
      expired
        ? "로그인이 만료됐어요. 다시 로그인해 주세요."
        : res.status === 429 // 너무 자주 시도함 (서버 안내가 영어)
          ? "너무 여러 번 시도했어요. 잠시 후 다시 시도해 주세요."
          : firstMessage(data) || OFFLINE,
    );
    err.status = res.status; // 401 = 로그인 정보가 틀림/만료
    throw err;
  }
  return data;
}
