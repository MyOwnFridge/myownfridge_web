"use client";

import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";

// 지금은 예시 데이터. 백엔드 연결 시 /api/recipes/ 에서 받은 목록으로 바꾼다
const SAMPLE = Array.from({ length: 18 }, (_, i) => ({
  id: i + 1,
  name: "김치찌개",
  need: "김치, 돼지고기",
  tags: "#한식 #김치 #쉬움",
  category: "한식",
  likes: "999+",
  views: 32,
  image: "/images/recipe-kimchi-stew.png",
}));

const CATEGORIES = ["전체", "한식", "양식", "일식"];
const SORTS = ["인기순", "추천순", "최신순", "조회순"];

// 헤더 검색(/recipes?q=김치)으로 들어오면 주소의 q를 처음 검색어로 넣는다
// 새 검색으로 q가 바뀌면 key가 달라져 화면이 처음 상태로 다시 시작한다
export default function RecipesPage() {
  return (
    <Suspense>
      <RecipesWithQuery />
    </Suspense>
  );
}

function RecipesWithQuery() {
  const q = useSearchParams().get("q") ?? "";
  return <RecipesContent key={q} initialQuery={q} />;
}

function RecipesContent({ initialQuery }) {
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(SORTS[0]);
  const [sortOpen, setSortOpen] = useState(false);
  const [pinned, setPinned] = useState([]); // 찜한 레시피 id 목록

  // 지금은 브라우저(localStorage)에 "pinnedRecipes"로 저장한다. 찜 목록 화면이 이 값을 읽는다
  // TODO: 백엔드 연결 시 찜 추가·삭제 API 호출로 바꾸고, 좋아요 수도 서버 값으로 맞춘다 (이슈 #16)
  useEffect(() => {
    // 저장된 값은 화면이 처음 그려진 뒤에 읽는다 (서버가 만든 화면과 맞추려고)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]"));
  }, []);

  const togglePin = (id) => {
    const next = pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id];
    setPinned(next);
    localStorage.setItem("pinnedRecipes", JSON.stringify(next));
  };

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

  const shown = SAMPLE.filter(
    (r) => (category === "전체" || r.category === category) && r.name.includes(query.trim()),
  );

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
                {/* TODO: 고른 정렬대로 목록 정렬 (이슈 #15). 지금은 고른 이름만 바뀐다 */}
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
                    <Photo src={r.image} alt={r.name} width={164} height={164} />
                    <Info>
                      <strong>{r.name}</strong>
                      <p>필요 재료 : {r.need}</p>
                      <small>{r.tags}</small>
                    </Info>
                    <Pin
                      type="button"
                      aria-label={pinned.includes(r.id) ? "찜 해제" : "찜하기"}
                      aria-pressed={pinned.includes(r.id)}
                      onClick={() => togglePin(r.id)}
                    >
                      <Image
                        src={pinned.includes(r.id) ? "/icons/pin-on.svg" : "/icons/pin.svg"}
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
                {shown.length === 0 && <Empty>레시피가 없어요.</Empty>}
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
