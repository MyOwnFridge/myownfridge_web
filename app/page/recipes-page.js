"use client";

import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import { api, isLoggedIn } from "@/lib/api";
import { LOCAL_FRIDGE, loadLocal } from "@/lib/local";

const LEVEL_ORDER = { 쉬움: 0, 보통: 1, 어려움: 2 }; // 쉬운 레시피부터 보여 준다

// 서버 레시피 → 카드 모양. 로그인하지 않았으면 찜은 서버에 없어서 favorite이 undefined (찜은 브라우저에 저장)
const fromServer = (r, loggedIn) => ({
  id: r.id,
  name: r.title,
  names: r.ingredients.map((i) => i.name),
  need: r.ingredients.map((i) => i.name).join(", "),
  tags: r.tags.map((t) => `#${t}`).join(" "),
  category: r.cuisine,
  level: r.level,
  likes: r.like_count,
  views: r.view_count,
  image: r.image_url || "/images/recipe-kimchi-stew.png",
  remote: !!r.image_url,
  favorite: loggedIn ? r.is_favorite : undefined,
});

const RECOMMEND_EXPIRING = "/api/recommendations/?expiring=1&";

// 레시피는 60개뿐이라 한 번에 다 받아 화면에서 나누고 정렬한다 (한 쪽 최대 50개라 쪽을 넘기며 받음)
// shortcut: 전부 받아 화면에서 정렬, 레시피가 수백 개로 늘면 서버에 ?ordering=level 을 만든다
// expiring 이면 GET /api/recommendations/?expiring=1 : 내 임박 재료가 하나라도 들어간 레시피 (많이 겹치는 순)
async function fetchAllRecipes(path) {
  const all = [];
  for (let page = 1; ; page++) {
    const data = await api(`${path}page_size=50&page=${page}`);
    all.push(...data.results);
    if (!data.next) return all;
  }
}

const CATEGORIES = ["전체", "한식", "양식", "일식"];
const SORTS = ["인기순", "추천순", "최신순", "조회순"];

// 레시피 정렬. 같으면 쉬운 레시피부터, 그것도 같으면 받은 순서(번호)
const byLevel = (a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9) || a.id - b.id;
// 인기순 = 좋아요 많은 순, 조회순 = 조회수 높은 순, 최신순 = 최근에 올린(번호가 큰) 순
// 추천순 = 점수 높은 순. 점수 = 내가 가진 재료 비율(0~1, fit)×100 - 내 설문 난이도(myLevel)와의 차이×30
//   예) 재료를 다 가진 한 단계 어려운 레시피(70점) > 재료를 40% 가진 내 난이도 레시피(40점). 냉장고가 비었거나 설문 전이면 있는 쪽만 센다
const sorter = (sort, myLevel, fit) => {
  const gap = (r) => (myLevel ? Math.abs((LEVEL_ORDER[r.level] ?? 9) - LEVEL_ORDER[myLevel]) : 0);
  const score = (r) => (fit[r.id] ?? 0) * 100 - gap(r) * 30;
  const key = {
    인기순: (a, b) => b.likes - a.likes,
    조회순: (a, b) => b.views - a.views,
    최신순: (a, b) => b.id - a.id,
    추천순: (a, b) => score(b) - score(a),
  }[sort];
  return (a, b) => key(a, b) || byLevel(a, b);
};

// 헤더 검색(/recipes?q=김치)으로 들어오면 주소의 q를 처음 검색어로 넣는다
// 새 검색으로 q가 바뀌면 key가 달라져 화면이 처음 상태로 다시 시작한다
// 메인 임박 재료에서 들어오면(/recipes?expiring=1) 임박 재료로 만들 수 있는 레시피만 보여 준다
export default function RecipesPage() {
  return (
    <Suspense>
      <RecipesWithQuery />
    </Suspense>
  );
}

function RecipesWithQuery() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const expiring = params.get("expiring") === "1";
  return <RecipesContent key={`${q}-${expiring}`} initialQuery={q} expiring={expiring} />;
}

function RecipesContent({ initialQuery, expiring }) {
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(SORTS[0]);
  const [fit, setFit] = useState({}); // 레시피 id → 내가 가진 재료 비율 (0~1). 로그인 전이거나 냉장고가 비면 빈 객체
  const [guestHave, setGuestHave] = useState(null); // 로그인 전: 이 브라우저 냉장고의 재료 이름들. 로그인했으면 null
  const [myLevel, setMyLevel] = useState(null); // 내 설문 난이도 (쉬움·보통·어려움). 로그인 전이거나 설문 전이면 null
  const [sortOpen, setSortOpen] = useState(false);
  const [pinned, setPinned] = useState([]); // 찜한 레시피 id 목록
  const [recipes, setRecipes] = useState([]);
  // 목록이 비었을 때 보여 줄 문구 (받는 중·실패·진짜 없음을 구분한다)
  const [status, setStatus] = useState("레시피를 불러오는 중이에요…");
  const [busy, setBusy] = useState([]); // 찜 저장 중인 레시피 id. 끝날 때까지 다시 누를 수 없다

  // 서버 레시피를 보여 준다. 로그인하지 않아도 읽을 수 있다 (로그인·로그아웃하면 다시 읽음)
  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답(예: 로그아웃 전 요청)은 버린다
    const load = () => {
      const mine = ++latest;
      const loggedIn = isLoggedIn();
      setRecipes([]);
      setStatus("레시피를 불러오는 중이에요…"); // 렌더 서버가 잠들어 있으면 첫 응답이 30초~1분 걸린다
      fetchAllRecipes(expiring && loggedIn ? RECOMMEND_EXPIRING : "/api/recipes/?") // 임박 재료 추천은 로그인해야 받을 수 있다
        .then((list) => {
          if (mine !== latest) return;
          setRecipes(list.map((r) => fromServer(r, loggedIn)));
          setStatus(expiring ? "임박 재료로 만들 수 있는 레시피가 없어요." : "레시피가 없어요.");
        })
        .catch((err) => mine === latest && setStatus(err.message));
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, [expiring]);

  // 로그인하지 않았을 때의 찜은 브라우저(localStorage)에 "pinnedRecipes"로 저장한다 (새로고침해도 남는다)
  useEffect(() => {
    // 저장된 값은 화면이 처음 그려진 뒤에 읽는다 (서버가 만든 화면과 맞추려고)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]"));
  }, []);

  const isPinned = (r) => r.favorite ?? pinned.includes(r.id);

  // 서버 레시피는 POST /api/recipes/{id}/favorite/ 로 찜, DELETE 로 찜 해제 (이슈 #16)
  const togglePin = async (r) => {
    if (r.favorite === undefined) {
      const next = pinned.includes(r.id) ? pinned.filter((p) => p !== r.id) : [...pinned, r.id];
      setPinned(next);
      localStorage.setItem("pinnedRecipes", JSON.stringify(next));
      return;
    }
    if (busy.includes(r.id)) return;
    setBusy((b) => [...b, r.id]); // 저장이 끝나기 전에 또 누르면 결과가 누른 횟수와 어긋나므로 막는다
    try {
      await api(`/api/recipes/${r.id}/favorite/`, { method: r.favorite ? "DELETE" : "POST" });
      setRecipes((list) => list.map((x) => (x.id === r.id ? { ...x, favorite: !r.favorite } : x)));
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy((b) => b.filter((id) => id !== r.id));
    }
  };

  // 추천순에 쓸 내 설문 난이도: 로그인했으면 GET /api/survey/ 의 level (설문 전이면 서버가 404). 설문을 저장하면 다시 받는다
  useEffect(() => {
    let latest = 0;
    const load = () => {
      const mine = ++latest;
      setMyLevel(null);
      if (!isLoggedIn()) return;
      api("/api/survey/")
        .then((s) => mine === latest && setMyLevel(s.level))
        .catch(() => {}); // 설문 전(404)이나 연결 실패면 난이도 없이 쉬운 순
    };
    load();
    window.addEventListener("auth", load);
    window.addEventListener("survey", load);
    return () => {
      window.removeEventListener("auth", load);
      window.removeEventListener("survey", load);
    };
  }, []);

  // 추천순에 쓸 재료 겹침: GET /api/recommendations/ 의 matched(가진 재료)·missing(부족한 재료)로 비율을 구한다
  // shortcut: 서버가 내 난이도보다 어려운 레시피와 겹치는 재료가 없는 레시피는 빼고 보내므로 그건 비율 0으로 센다. 레시피가 늘면 서버가 점수까지 계산하게 한다
  useEffect(() => {
    let latest = 0;
    const load = () => {
      const mine = ++latest;
      if (!isLoggedIn()) {
        // 로그인 전에는 서버가 내 재료를 몰라서, 브라우저 냉장고 재료(유통기한 안 지난 것)와 화면에서 직접 겹쳐 본다
        const today = new Date().toLocaleDateString("sv"); // 2026-12-13 모양
        setGuestHave(loadLocal(LOCAL_FRIDGE).filter((it) => !it.expires_at || it.expires_at >= today).map((it) => it.name));
        return setFit({});
      }
      setGuestHave(null);
      fetchAllRecipes("/api/recommendations/?")
        .then((list) => {
          if (mine !== latest) return;
          setFit(Object.fromEntries(list.map((r) => [r.id, r.matched.length / (r.matched.length + r.missing.length || 1)])));
        })
        .catch(() => {}); // 못 받으면 난이도만으로 정렬한다
    };
    load();
    // 다른 탭에서 냉장고 재료를 바꾸고 돌아오면(focus) 다시 받아 점수에 바로 반영한다
    window.addEventListener("auth", load);
    window.addEventListener("survey", load);
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener("auth", load);
      window.removeEventListener("survey", load);
      window.removeEventListener("focus", load);
    };
  }, []);

  // 정렬 목록이 열려 있을 때 화면 아무 곳이나 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!sortOpen) return;
    const close = () => setSortOpen(false);
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

  // 로그인 전 겹침 비율. 이름이 서로 들어 있으면 같은 재료로 본다 ("다진 마늘"과 "마늘"). 한 글자(물·무)는 똑같을 때만
  // shortcut: 서버의 재료 이름 정리(동의어)를 쓰지 않는 간단한 비교, 어긋나는 재료가 많아지면 서버에 비로그인 추천을 만든다
  const same = (a, b) => a === b || (a.length > 1 && b.length > 1 && (a.includes(b) || b.includes(a)));
  const guestFit = (r) => r.names.filter((n) => guestHave.some((h) => same(n, h))).length / (r.names.length || 1);
  const fitNow = guestHave ? Object.fromEntries(recipes.map((r) => [r.id, guestFit(r)])) : fit;

  const shown = recipes
    .filter(
      (r) => (category === "전체" || r.category === category) && r.name.includes(query.trim()),
    )
    // 임박 재료 레시피(expiring)는 서버가 많이 겹치는 순으로 보내므로, 정렬을 고르기 전에는 그 순서를 그대로 둔다
    .sort(expiring && sort === SORTS[0] ? () => 0 : sorter(sort, myLevel, fitNow));

  return (
    <>
      <Header />
      <main style={{ paddingTop: HEADER_HEIGHT }}>
        <Banner>
          <h1>
            당신의 냉장고 속 재료로
            <br />
            오늘의 요리를 찾아드려요
          </h1>
          {/* TODO: 재료만 알려주세요 화면이 생기면 주소 연결 */}
          <BannerButton href="/fridge">재료만 알려주세요</BannerButton>
          <BannerImage src="/images/recipe-banner.png" alt="" width={1050} height={586} priority />
        </Banner>

        <Outer>
          <Inner>
            <Toolbar>
              <Search>
                <Image src="/icons/search-outline.svg" alt="" width={22} height={21} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="원하는 레시피 검색"
                  aria-label="원하는 레시피 검색"
                />
              </Search>

              <Right>
                <Tabs role="tablist" aria-label="요리 종류">
                  {CATEGORIES.map((c) => (
                    <Tab
                      key={c}
                      type="button"
                      role="tab"
                      aria-selected={category === c}
                      $active={category === c}
                      onClick={() => setCategory(c)}
                    >
                      <span>{c}</span>
                    </Tab>
                  ))}
                </Tabs>
                <SortBox>
                  <SortButton
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={sortOpen}
                    onClick={(e) => {
                      e.stopPropagation(); // 바로 닫히지 않게 화면 클릭으로 안 넘긴다
                      setSortOpen(!sortOpen);
                    }}
                  >
                    {sort}
                    <Image src="/icons/chevron-down.svg" alt="" width={17} height={9} />
                  </SortButton>
                  {sortOpen && (
                    <SortList role="listbox" aria-label="정렬 기준">
                      <li>
                        <button
                          type="button"
                          role="option"
                          aria-selected
                          onClick={() => setSortOpen(false)}
                        >
                          {sort}
                          <Image src="/icons/chevron-down.svg" alt="" width={17} height={9} />
                        </button>
                      </li>
                      {SORTS.filter((s) => s !== sort).map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => {
                              setSort(s);
                              setSortOpen(false);
                            }}
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </SortList>
                  )}
                </SortBox>
              </Right>
            </Toolbar>

            <Scroll>
              <Grid>
                {shown.map((r) => (
                  <Card key={r.id}>
                    {/* 카드 어디를 눌러도 상세 화면으로 간다. 핀 버튼은 이 링크 위에 놓인다 */}
                    <CardLink href={`/recipes/${r.id}`} aria-label={`${r.name} 자세히 보기`} />
                    {/* 서버 사진은 식약처 주소라 Next 이미지 최적화를 거치지 않고 그대로 띄운다 */}
                    <Photo
                      src={r.image}
                      alt={r.name}
                      width={164}
                      height={164}
                      unoptimized={r.remote}
                    />
                    <Info>
                      <strong>{r.name}</strong>
                      <p>필요 재료 : {r.need}</p>
                      <small>{r.tags}</small>
                    </Info>
                    <Pin
                      type="button"
                      aria-label={isPinned(r) ? "찜 해제" : "찜하기"}
                      aria-pressed={isPinned(r)}
                      disabled={busy.includes(r.id)}
                      onClick={() => togglePin(r)}
                    >
                      <Image
                        src={isPinned(r) ? "/icons/pin-on.svg" : "/icons/pin.svg"}
                        alt=""
                        width={27}
                        height={27}
                      />
                    </Pin>
                    <Stats>
                      <span>좋아요 수 {r.likes}</span>
                      <span>조회수 {r.views}</span>
                    </Stats>
                  </Card>
                ))}
                {shown.length === 0 && (
                  <Empty role="status">{recipes.length ? "레시피가 없어요." : status}</Empty>
                )}
              </Grid>
            </Scroll>
          </Inner>
        </Outer>
      </main>
      <Footer />
    </>
  );
}

const Banner = styled.section`
  position: relative;
  height: 400px;
  overflow: hidden;
  /* 배너는 화면 꽉 차게, 글은 헤더 로고와 같은 시작점 */
  padding: 75px 0 0 calc(max(0px, (100% - 1920px) / 2) + var(--page-left));
  background: linear-gradient(to right, var(--color-main) 20%, #afe2c9);

  h1 {
    position: relative;
    z-index: 1;
    color: #fff;
    font-size: 64px;
    font-weight: 800;
    line-height: 80px;
    letter-spacing: -1.6px;
  }
`;

const BannerButton = styled(Link)`
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 239px;
  height: 64px;
  margin-top: 26px;
  border-radius: 999px;
  background: #fff;
  color: var(--color-main);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.6px;
`;

// 피그마: 화면 가운데에서 왼쪽으로 104px 벗어난 곳에 1050x586, 배너 위로 115px 튀어나온다
const BannerImage = styled(Image)`
  position: absolute;
  top: -115px;
  left: calc(50% - 104px);
  width: 1050px;
  height: 586px;
  object-fit: cover;
`;

const Outer = styled.div`
  padding: 41px var(--page-left) 0;
`;

const Inner = styled.div`
  max-width: 1603px;
  margin: 0 auto;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
`;

const Search = styled.label`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 500px;
  height: 60px;
  margin-left: 19px;
  padding: 0 24px;
  border: 1px solid #b2b2b2;
  border-radius: 100px;

  input {
    flex: 1;
    min-width: 0;
    border: none;
    font: inherit;
    font-size: 18px;
    outline: none;
  }

  input::placeholder {
    color: #828282;
    font-weight: 300;
  }
`;

const Right = styled.div`
  display: flex;
  align-items: center;
`;

const Tabs = styled.div`
  display: flex;
  gap: 20px;
`;

// 고른 탭은 굵은 글씨 + 초록 밑줄
const Tab = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 41px;
  border: none;
  background: none;
  color: ${(p) => (p.$active ? "#1a1a1a" : "#565656")};
  font: inherit;
  font-size: 24px;
  font-weight: ${(p) => (p.$active ? 700 : 300)};
  letter-spacing: -0.6px;
  cursor: pointer;

  span {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 63px;
    height: 41px;
    border-bottom: 3px solid ${(p) => (p.$active ? "var(--color-main)" : "transparent")};
  }
`;

const SortBox = styled.div`
  position: relative;
  z-index: 2; /* 열린 목록이 카드 위에 보이게 */
  margin-left: 47px;
`;

const SortButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: none;
  color: var(--color-gray-500);
  font: inherit;
  font-size: 24px;
  font-weight: 300;
  line-height: 30px;
  letter-spacing: -0.6px;
  cursor: pointer;
`;

// 피그마: 121x197 회색 창. 글자는 왼쪽 18px·위 14px에서 시작하고 45px 간격으로 4줄.
// 첫 줄(지금 고른 기준 + 화살표)이 원래 버튼 자리에 겹친다
const unfold = keyframes`
  from {
    opacity: 0;
    clip-path: inset(0 0 100% 0);
  }
  to {
    opacity: 1;
    clip-path: inset(0);
  }
`;

const SortList = styled.ul`
  position: absolute;
  top: -14px;
  left: -18px;
  width: 121px;
  height: 197px;
  padding: 14px 0 0 18px;
  border-radius: 5px;
  background: #fbfbfb;
  list-style: none;
  /* 위에서 아래로 펼쳐지며 나타난다 (글자가 찌그러지지 않게 잘라내는 범위만 움직인다) */
  animation: ${unfold} 0.25s ease-out;

  li + li {
    margin-top: 15px;
  }

  button {
    display: flex;
    align-items: center;
    gap: 8px;
    border: none;
    background: none;
    color: var(--color-gray-500);
    font: inherit;
    font-size: 24px;
    font-weight: 300;
    line-height: 30px;
    letter-spacing: -0.6px;
    white-space: nowrap;
    cursor: pointer;
  }
`;

// 카드 3줄까지 보이고 넘치면 오른쪽 막대로 스크롤. 막대는 카드 줄 오른쪽 바깥에 둔다
const Scroll = styled.div`
  height: 840px; /* 카드 3줄 829px + 그림자가 잘리지 않을 여백 */
  margin: 50px -34px 0 0;
  padding: 0 28px 8px 0;
  overflow-y: auto;
  scrollbar-gutter: stable;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    border-radius: 10px;
    background: #e2e2e2;
  }
  &::-webkit-scrollbar-thumb {
    border-radius: 10px;
    background: var(--color-main);
  }
`;

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 71px 51px;
  list-style: none;
`;

const Card = styled.li`
  position: relative;
  display: flex;
  gap: 21px;
  height: 229px;
  padding: 23px 20px 0;
  border-radius: 5px;
  background: #fff;
  filter: drop-shadow(2px 4px 2px rgba(0, 0, 0, 0.05));
`;

const CardLink = styled(Link)`
  position: absolute;
  inset: 0;
`;

const Photo = styled(Image)`
  flex-shrink: 0;
  width: 164px;
  height: 164px;
  object-fit: cover;
`;

const Info = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  height: 169px;
  padding-top: 10px;

  strong {
    font-size: 24px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -0.6px;
  }

  /* 서버 레시피는 재료가 많고 이름이 길 수 있어 한 줄을 넘으면 ...으로 줄인다 */
  strong,
  p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    font-size: 17px;
    font-weight: 200;
    line-height: 30px;
    letter-spacing: -0.425px;
  }

  small {
    margin-top: auto;
    color: #727272;
    font-size: 16px;
    font-weight: 200;
    line-height: 30px;
    letter-spacing: -0.4px;
  }
`;

const Pin = styled.button`
  position: absolute;
  z-index: 1;
  top: 10px;
  right: 11px;
  display: flex;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;

const Stats = styled.div`
  position: absolute;
  right: 19px;
  bottom: 13px;
  left: 20px;
  display: flex;
  justify-content: space-between;
  color: #b7b7b7;
  font-size: 15px;
  letter-spacing: -0.375px;
`;

const Empty = styled.li`
  grid-column: 1 / -1;
  padding: 40px 0;
  color: var(--color-gray-500);
  font-size: 20px;
  text-align: center;
`;
