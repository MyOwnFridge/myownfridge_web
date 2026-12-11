"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import AddIngredientModal from "@/app/add-ingredient/AddIngredientModal";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import { api, isLoggedIn } from "@/lib/api";

// 로그인 전에 보여 주는 예시 데이터. 로그인하면 서버(/api/ingredients/)에서 받은 내 재료로 바뀐다
// dday: 유통기한까지 남은 날 (1이면 D-1)
const SAMPLE = [
  {
    id: 1,
    name: "우유",
    category: "유제품·계란",
    storage: "냉장",
    amount: "1L",
    dday: 1,
    until: "12월 3일",
  },
  {
    id: 2,
    name: "상추",
    category: "채소",
    storage: "냉장",
    amount: "1봉지",
    dday: 2,
    until: "12월 4일",
  },
  {
    id: 3,
    name: "계란",
    category: "유제품·계란",
    storage: "냉장",
    amount: "2개",
    dday: 3,
    until: "12월 5일",
  },
  {
    id: 4,
    name: "양파",
    category: "채소",
    storage: "실온",
    amount: "2개",
    dday: 6,
    until: "12월 8일",
  },
  {
    id: 5,
    name: "두부",
    category: "유제품·계란",
    storage: "냉장",
    amount: "1모",
    dday: 5,
    until: "12월 7일",
  },
  {
    id: 6,
    name: "애호박",
    category: "채소",
    storage: "냉장",
    amount: "1개",
    dday: 8,
    until: "12월 10일",
  },
  {
    id: 7,
    name: "돼지고기",
    category: "육류·해산물",
    storage: "냉장",
    amount: "300g",
    dday: 4,
    until: "12월 6일",
  },
  {
    id: 8,
    name: "고추장",
    category: "양념·소스",
    storage: "냉장",
    amount: "1통",
    dday: 90,
    until: "3월 2일",
  },
  {
    id: 9,
    name: "버터",
    category: "유제품·계란",
    storage: "냉장",
    amount: "1개",
    dday: 30,
    until: "1월 1일",
  },
  {
    id: 10,
    name: "새우",
    category: "육류·해산물",
    storage: "냉동",
    amount: "500g",
    dday: 60,
    until: "2월 1일",
  },
  {
    id: 11,
    name: "닭가슴살",
    category: "육류·해산물",
    storage: "냉동",
    amount: "4개",
    dday: 45,
    until: "1월 17일",
  },
  {
    id: 12,
    name: "만두",
    category: "육류·해산물",
    storage: "냉동",
    amount: "1봉지",
    dday: 50,
    until: "1월 22일",
  },
  {
    id: 13,
    name: "대파",
    category: "채소",
    storage: "냉동",
    amount: "1봉지",
    dday: 20,
    until: "12월 22일",
  },
  {
    id: 14,
    name: "간장",
    category: "양념·소스",
    storage: "실온",
    amount: "1병",
    dday: 120,
    until: "4월 1일",
  },
  {
    id: 15,
    name: "당근",
    category: "채소",
    storage: "냉장",
    amount: "2개",
    dday: 7,
    until: "12월 9일",
  },
  {
    id: 16,
    name: "오이",
    category: "채소",
    storage: "냉장",
    amount: "3개",
    dday: 5,
    until: "12월 7일",
  },
  {
    id: 17,
    name: "어묵",
    category: "육류·해산물",
    storage: "냉장",
    amount: "1봉지",
    dday: 6,
    until: "12월 8일",
  },
  {
    id: 18,
    name: "치즈",
    category: "유제품·계란",
    storage: "냉장",
    amount: "10장",
    dday: 10,
    until: "12월 12일",
  },
  {
    id: 19,
    name: "베이컨",
    category: "육류·해산물",
    storage: "냉장",
    amount: "1팩",
    dday: 12,
    until: "12월 14일",
  },
  {
    id: 20,
    name: "마요네즈",
    category: "양념·소스",
    storage: "냉장",
    amount: "1통",
    dday: 60,
    until: "2월 1일",
  },
];

const STORAGES = ["냉장", "냉동", "실온"];
const CATEGORIES = ["전체", "채소", "육류·해산물", "유제품·계란", "양념·소스"];
// 카드 왼쪽 초록 네모에 들어갈 짧은 이름
const TAG = { 채소: "채소", "육류·해산물": "육류", "유제품·계란": "유제품", "양념·소스": "양념" };

// 재료 이름에 들어 있는 낱말로 분류를 정한다. 위에서부터 먼저 맞는 것 ("고추장"은 채소가 아니라 양념)
// 한 글자 낱말(무·굴·김 등)은 이름이 그 글자와 똑같을 때만 맞춘다 ("무화과"가 채소가 되지 않게)
// shortcut: 자주 쓰는 재료만 적어 둠, 없는 재료는 기타. 백엔드 재료 목록이 생기면 거기 분류를 쓰기
const SEAFOOD = [
  "새우",
  "오징어",
  "문어",
  "낙지",
  "주꾸미",
  "조개",
  "바지락",
  "홍합",
  "굴",
  "게",
  "꽃게",
  "전복",
  "연어",
  "참치",
  "고등어",
  "갈치",
  "삼치",
  "명태",
  "동태",
  "대구",
  "멸치",
  "어묵",
  "생선",
  "미역",
  "다시마",
  "김",
];
const WORDS = [
  [
    "양념·소스",
    [
      "간장",
      "고추장",
      "된장",
      "쌈장",
      "마요네즈",
      "케첩",
      "소금",
      "설탕",
      "식초",
      "참기름",
      "들기름",
      "식용유",
      "올리브유",
      "소스",
      "맛술",
      "물엿",
      "올리고당",
      "고춧가루",
      "후추",
      "드레싱",
      "머스타드",
      "액젓",
      "카레",
    ],
  ],
  [
    "유제품·계란",
    [
      "우유",
      "치즈",
      "버터",
      "요거트",
      "요구르트",
      "생크림",
      "크림",
      "계란",
      "달걀",
      "메추리알",
      "두부",
    ],
  ],
  [
    "육류·해산물",
    [
      "고기",
      "돼지",
      "소고기",
      "닭",
      "닭고기",
      "닭가슴살",
      "닭다리",
      "닭봉",
      "닭날개",
      "통닭",
      "삼겹살",
      "목살",
      "갈비",
      "차돌",
      "오리",
      "베이컨",
      "햄",
      "소시지",
      "스팸",
      "만두",
      ...SEAFOOD,
    ],
  ],
  [
    "채소",
    [
      "상추",
      "양파",
      "대파",
      "쪽파",
      "마늘",
      "당근",
      "오이",
      "호박",
      "감자",
      "고구마",
      "배추",
      "무",
      "버섯",
      "시금치",
      "콩나물",
      "숙주",
      "깻잎",
      "고추",
      "피망",
      "파프리카",
      "브로콜리",
      "토마토",
      "가지",
      "부추",
      "생강",
      "미나리",
      "양상추",
      "셀러리",
      "옥수수",
      "연근",
      "우엉",
    ],
  ],
];
const has = (name, words) => words.some((w) => (w.length === 1 ? name === w : name.includes(w)));
const guessCategory = (name) => WORDS.find(([, words]) => has(name, words))?.[0] ?? "";
// 카드 네모 글자: 육류·해산물 중 해산물이면 "해산물"
const tagOf = (it) =>
  it.category === "육류·해산물" && has(it.name, SEAFOOD) ? "해산물" : (TAG[it.category] ?? "기타");

const CARD_H = 120; // 카드 높이
const ROW_GAP = 15; // 카드 줄 사이 간격

// 카드 n줄 높이 (위아래 여백 4px씩 포함)
const rowsHeight = (rows) => rows * CARD_H + (rows - 1) * ROW_GAP + 8;

// 남은 날 → 화면 글자. 오늘이 기한이면 "D-day", 이미 지났으면 "D+2"
const dLabel = (dday) => (dday === 0 ? "D-day" : dday < 0 ? `D+${-dday}` : `D-${dday}`);

// 서버가 주는 재료 {quantity: 2, unit: "개", expires_at: "2026-12-30", ...} → 화면에 쓰는 모양
function fromServer(it) {
  let dday = null;
  let until = null;
  if (it.expires_at) {
    const [y, m, d] = it.expires_at.split("-").map(Number);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dday = Math.round((new Date(y, m - 1, d) - today) / 86400000);
    until = `${m}월 ${d}일`;
  }
  return { ...it, amount: `${it.quantity}${it.unit}`, dday, until };
}

const SOON = 7; // D-7 이내면 "유통기한 임박" 목록에 넣고 개수에도 센다
const URGENT = 3; // D-3 이내는 빨간색(--color-warning)으로 표시 (이슈 #7)

export default function FridgePage() {
  const [items, setItems] = useState(SAMPLE);
  const [storage, setStorage] = useState("냉장");
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState(null); // ⋮ 메뉴가 열린 재료 id
  const [adding, setAdding] = useState(false); // 재료추가 창이 열려 있는지

  // 로그인했으면 서버에서 내 재료를, 아니면 예시 데이터를 보여 준다 (로그인·로그아웃하면 다시 읽음)
  // 로그인 상태에서는 예시를 절대 보이지 않는다 (예시 번호로 진짜 재료가 지워질 수 있어서)
  useEffect(() => {
    let latest = 0; // 가장 마지막 요청 번호. 늦게 도착한 옛 응답(예: 로그아웃 전 계정 것)은 버린다
    const load = () => {
      const mine = ++latest;
      if (!isLoggedIn()) return setItems(SAMPLE);
      setItems([]);
      api("/api/ingredients/")
        .then((list) => mine === latest && setItems(list.map(fromServer)))
        .catch((err) => mine === latest && alert(err.message));
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, []);

  // 메뉴가 열려 있을 때 화면 아무 곳이나 누르면 닫는다
  useEffect(() => {
    if (openMenu === null) return;
    const close = () => setOpenMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenu]);

  const soon = items
    .filter((it) => it.dday != null && it.dday <= SOON)
    .sort((a, b) => a.dday - b.dday);
  const shown = items
    .filter(
      (it) =>
        it.storage === storage &&
        (category === "전체" || it.category === category) &&
        it.name.includes(query.trim()),
    )
    .sort((a, b) => (a.dday ?? 1e9) - (b.dday ?? 1e9)); // 유통기한 가까운 순, 유통기한 없는 재료는 맨 뒤

  // 로그인했으면 DELETE /api/ingredients/{id}/ 로 서버에서도 지운다
  const remove = async (id) => {
    try {
      if (isLoggedIn()) await api(`/api/ingredients/${id}/`, { method: "DELETE" });
      setItems((list) => list.filter((it) => it.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  // 재료추가 창에서 받은 재료를 지금 보고 있는 보관 장소(탭)에 넣는다
  // 분류는 재료 이름을 보고 정한다 (모르는 재료는 기타 → "전체"에서만 보임)
  // 로그인했으면 POST /api/ingredients/ 로 서버에 저장하고, 서버가 돌려준 재료(진짜 id 포함)를 넣는다
  // 성공하면 true, 실패하면 false를 돌려준다 (재료추가 창이 실패 시 닫히지 않게)
  const add = async (item) => {
    const category = guessCategory(item.name);
    if (!isLoggedIn()) {
      setItems((list) => [...list, { ...item, id: Date.now(), storage, category }]);
      return true;
    }
    try {
      const saved = await api("/api/ingredients/", {
        method: "POST",
        body: {
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          expires_at: item.expiresAt,
          storage,
          category: category || "기타", // 서버는 빈 분류를 안 받아서 모르는 재료는 "기타"
        },
      });
      setItems((list) => [...list, fromServer(saved)]);
      return true;
    } catch (err) {
      alert(err.message);
      return false;
    }
  };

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
          <BannerButton href="/fridge">재료만 알려주세요</BannerButton>
          <FridgeImage src="/images/fridge.png" alt="" width={520} height={823} priority />
        </Banner>

        <Inner>
          <Title>
            <div>
              <h2>내 냉장고</h2>
              <p>
                보관 중인 재료 {items.length}개 · 유통기한 임박 {soon.length}개
              </p>
            </div>
            <AddButton type="button" onClick={() => setAdding(true)}>
              재료추가
            </AddButton>
          </Title>

          <SectionHead>
            <h3>유통기한 임박</h3>
            <Badge>{soon.length}</Badge>
          </SectionHead>
          <ScrollGrid $rows={2}>
            {soon.map((it) => (
              <SoonCard key={it.id}>
                <strong>
                  {it.name} <DDay $urgent={it.dday <= URGENT}>{dLabel(it.dday)}</DDay>
                </strong>
                <span>
                  {it.amount} · {it.until}까지
                </span>
              </SoonCard>
            ))}
          </ScrollGrid>

          <AllHead>
            <h3>전체 재료</h3>
            <Search>
              <Image src="/icons/search-outline.svg" alt="" width={22} height={21} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="재료 이름으로 검색"
                aria-label="재료 이름으로 검색"
              />
            </Search>
            <Tabs role="tablist" aria-label="보관 장소">
              {STORAGES.map((s) => (
                <Tab
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={storage === s}
                  $active={storage === s}
                  onClick={() => setStorage(s)}
                >
                  {s} {items.filter((it) => it.storage === s).length}
                </Tab>
              ))}
            </Tabs>
          </AllHead>

          <Chips>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                type="button"
                aria-pressed={category === c}
                $active={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </Chip>
            ))}
          </Chips>

          <ScrollGrid $rows={3} $fixed>
            {shown.map((it) => (
              <ItemCard key={it.id}>
                <Tag>{tagOf(it)}</Tag>
                <div>
                  <strong>{it.name}</strong>
                  <span>
                    {it.amount}
                    {/* 유통기한을 입력한 재료만 D-day 표시 */}
                    {it.dday != null && (
                      <>
                        {" · "}
                        <Warn $on={it.dday <= URGENT}>{dLabel(it.dday)}</Warn>
                      </>
                    )}
                  </span>
                </div>
                <MoreButton
                  type="button"
                  aria-label={`${it.name} 메뉴`}
                  aria-expanded={openMenu === it.id}
                  onClick={(e) => {
                    e.stopPropagation(); // 바로 닫히지 않게 화면 클릭으로 안 넘긴다
                    setOpenMenu(openMenu === it.id ? null : it.id);
                  }}
                >
                  ⋮
                </MoreButton>
                {openMenu === it.id && (
                  <Menu>
                    <button type="button" onClick={() => remove(it.id)}>
                      삭제
                    </button>
                  </Menu>
                )}
              </ItemCard>
            ))}
            {shown.length === 0 && <Empty>재료가 없어요.</Empty>}
          </ScrollGrid>
        </Inner>
      </main>
      <Footer />
      <AddIngredientModal open={adding} onClose={() => setAdding(false)} onAdd={add} />
    </>
  );
}

const Banner = styled.section`
  position: relative;
  height: 400px;
  overflow: hidden;
  /* 배너는 화면 꽉 차게, 글은 헤더 로고와 같은 시작점 (화면이 1920px보다 넓으면 가운데 정렬된 헤더를 따라간다) */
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

// 피그마 값 그대로: 냉장고 가운데를 크게 잘라(520x823) 좌우로 뒤집고 15도 기울인다.
// 화면 가운데 기준 오른쪽 634px, 배너 위에서 287px 지점이 사진 중심
const FridgeImage = styled(Image)`
  position: absolute;
  top: -125px;
  left: calc(50% + 374px);
  width: 520px;
  height: 823px;
  object-fit: cover;
  transform: rotate(15.08deg) scaleX(-1);
`;

const Inner = styled.div`
  max-width: 1920px;
  margin: 0 auto;
  padding: 65px var(--page-right) 0 var(--page-left);

  h3 {
    font-size: 36px;
    letter-spacing: -0.9px;
  }
`;

const Title = styled.div`
  display: flex;
  justify-content: space-between;

  h2 {
    font-size: 48px;
    letter-spacing: -1.2px;
  }

  p {
    margin-top: 12px;
    color: var(--color-gray-500);
    font-size: 32px;
    letter-spacing: -0.8px;
  }
`;

const AddButton = styled.button`
  width: 300px;
  height: 68px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  box-shadow: 0 4px 4px rgba(0, 0, 0, 0.15);
  color: #fff;
  font: inherit;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.6px;
  cursor: pointer;
`;

const SectionHead = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 64px;
`;

const Badge = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 41px;
  border-radius: 50%;
  background: var(--color-main);
  color: #fff;
  font-size: 24px;
  font-weight: 700;
`;

// 카드 4줄 격자. 넘치면 오른쪽 초록 막대로 스크롤
const ScrollGrid = styled.ul`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: ${ROW_GAP}px 23px;
  /* $rows 줄까지만 보이고, 넘치면 스크롤 */
  max-height: ${(p) => rowsHeight(p.$rows)}px;
  /* $fixed면 재료가 적어도 높이를 그대로 둔다 (탭 바꿀 때 화면이 들썩이지 않게) */
  min-height: ${(p) => (p.$fixed ? rowsHeight(p.$rows) : 0)}px;
  align-content: start;
  scrollbar-gutter: stable; /* 스크롤 막대가 생겨도 폭이 안 바뀌게 자리를 미리 잡는다 */
  /* 카드 그림자가 잘리지 않게 4px 여백을 두되, 바깥 -4px로 시작점은 그대로 맞춘다 */
  margin: 30px -4px 0;
  padding: 4px 14px 4px 4px;
  overflow-y: auto;
  list-style: none;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    border-radius: 10px;
    background: var(--color-gray-300);
  }
  &::-webkit-scrollbar-thumb {
    border-radius: 10px;
    background: var(--color-main);
  }
`;

const Card = styled.li`
  position: relative;
  height: ${CARD_H}px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 0 4px rgba(0, 0, 0, 0.2);
`;

const SoonCard = styled(Card)`
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 38px;

  strong {
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  span {
    margin-top: 4px;
    color: var(--color-gray-500);
    font-size: 20px;
    letter-spacing: -0.5px;
  }
`;

// 전체 재료 카드의 D-n. D-3 이내만 빨간색, 나머지는 회색 그대로
const Warn = styled.em`
  color: ${(p) => (p.$on ? "var(--color-warning)" : "inherit")};
  font-style: normal;
  font-weight: ${(p) => (p.$on ? 700 : 400)};
`;

const DDay = styled.em`
  margin-left: 4px;
  color: ${(p) => (p.$urgent ? "var(--color-warning)" : "#ffa3a3")};
  font-size: 21px;
  font-style: normal;
`;

const AllHead = styled.div`
  display: flex;
  align-items: center;
  margin-top: 130px;

  h3 {
    margin-right: auto;
  }
`;

const Search = styled.label`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 500px;
  height: 60px;
  padding: 0 30px;
  border: 1px solid #b2b2b2;
  border-radius: 100px;

  input {
    flex: 1;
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

const Tabs = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 60px;
  margin-left: 15px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--color-gray-100);
`;

// 고른 탭만 흰 배경 + 진한 글씨
const Tab = styled.button`
  height: 40px;
  padding: 0 14px;
  border: none;
  border-radius: 50px;
  background: ${(p) => (p.$active ? "#fff" : "transparent")};
  color: ${(p) => (p.$active ? "#2c2c2c" : "#979797")};
  font: inherit;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.5px;
  cursor: pointer;
  transition: background 0.2s;
`;

const Chips = styled.div`
  display: flex;
  gap: 17px;
  margin-top: 20px;
`;

const Chip = styled.button`
  height: 55px;
  padding: 0 24px;
  border: none;
  border-radius: 999px;
  background: ${(p) => (p.$active ? "var(--color-main)" : "var(--color-gray-100)")};
  box-shadow: ${(p) => (p.$active ? "0 4px 4px rgba(0, 0, 0, 0.15)" : "none")};
  color: ${(p) => (p.$active ? "#fff" : "#2c2c2c")};
  font: inherit;
  font-size: 24px;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  letter-spacing: -0.6px;
  cursor: pointer;
`;

const ItemCard = styled(Card)`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 25px;

  strong {
    display: block;
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  span {
    color: var(--color-gray-500);
    font-size: 20px;
    letter-spacing: -0.5px;
  }
`;

const Tag = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 70px;
  height: 70px;
  border-radius: 10px;
  background: #eef7f1;
  color: var(--color-main);
  font-size: 20px;
  font-weight: 700;
`;

const MoreButton = styled.button`
  position: absolute;
  top: 6px;
  right: 10px;
  padding: 0 6px;
  border: none;
  background: none;
  color: var(--color-gray-500);
  font-size: 22px;
  cursor: pointer;
`;

const Menu = styled.div`
  position: absolute;
  top: 38px;
  right: 10px;
  z-index: 1;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  button {
    padding: 10px 24px;
    border: none;
    background: none;
    color: var(--color-warning);
    font: inherit;
    font-size: 18px;
    font-weight: 600;
    cursor: pointer;
  }
`;

const Empty = styled.li`
  grid-column: 1 / -1;
  padding: 40px 0;
  color: var(--color-gray-500);
  font-size: 20px;
  text-align: center;
`;
