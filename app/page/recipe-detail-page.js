"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import { api, isLoggedIn } from "@/lib/api";

// 로그인하지 않았을 때 보여 주는 예시 (레시피 API는 로그인해야 읽을 수 있다)
const SAMPLE = {
  name: "계란찜",
  level: "EASY",
  time: "10분",
  servings: "2인분",
  image: "/images/recipe-egg-steamed.png",
  ingredients: ["계란 3알", "파 한 쪽", "당근 1/3개"],
  steps: [
    "계란 3알을 그릇에 깨 넣고 잘 풀어 주세요",
    "계란과 같은 양의 물을 넣고 소금을 약간 넣어요",
    "파와 당근을 잘게 다져 넣고 섞어요",
    "체에 한 번 걸러 뚝배기에 담아요",
    "센 불에서 저으며 끓이다 몽글해지면 약불로 줄여요",
    "뚜껑을 덮고 약불에서 5분 익혀요",
    "불을 끄고 뚜껑을 덮은 채 2분 뜸을 들여요",
    "참기름을 한 방울 두르면 완성이에요",
  ],
};

// 서버 레시피 → 화면 모양. 식약처 레시피는 조리 시간·분량이 비어 있을 수 있다
const fromServer = (r) => ({
  name: r.title,
  level: r.level,
  time: r.cooking_time,
  servings: r.servings,
  image: r.image_url || SAMPLE.image,
  remote: !!r.image_url,
  ingredients: r.ingredients.map((i) => `${i.name} ${i.amount}`.trim()),
  // 식약처 조리 순서는 "1. 두부를…"처럼 번호로 시작한다. 화면이 동그라미 번호를 따로 그리므로 앞 번호는 지운다
  steps: r.steps.map((s) => s.replace(/^\d+[.)](?!\d)\s*/, "")),
  favorite: r.is_favorite,
});

// 주소의 번호(useParams)를 읽는 화면은 Next.js 규칙상 <Suspense>로 감싼다
export default function RecipeDetailPage() {
  return (
    <Suspense>
      <RecipeDetail />
    </Suspense>
  );
}

function RecipeDetail() {
  const router = useRouter();
  const id = Number(useParams().id);
  const [pinned, setPinned] = useState(false);
  const [recipe, setRecipe] = useState(SAMPLE); // 서버에서 받는 중이면 null
  const [error, setError] = useState(""); // 불러오지 못했을 때 화면에 보여 줄 안내
  const [saving, setSaving] = useState(false); // 찜 저장 중에는 다시 누를 수 없다
  const [cooking, setCooking] = useState(false); // "요리 완성" 저장 중에는 다시 누를 수 없다
  const [done, setDone] = useState(null); // 요리를 완성했으면 { count: 지금까지 만든 요리 수 }

  // 로그인했으면 GET /api/recipes/{id}/ 로 레시피를 받고, POST .../view/ 로 조회수·최근 본 기록을 남긴다
  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답은 버린다
    const load = () => {
      const mine = ++latest;
      setError("");
      setDone(null); // 다른 레시피로 가거나 로그인·로그아웃하면 지난 완성 안내를 지운다
      if (!isLoggedIn()) return setRecipe(SAMPLE);
      setRecipe(null);
      api(`/api/recipes/${id}/`)
        .then((r) => {
          if (mine !== latest) return;
          setRecipe(fromServer(r));
          api(`/api/recipes/${id}/view/`, { method: "POST" }).catch(() => {}); // 기록 실패는 화면에 알리지 않는다
        })
        .catch(
          (err) =>
            mine === latest && setError(err.status === 404 ? "없는 레시피예요." : err.message),
        );
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, [id]);

  // 로그인하지 않았을 때(예시)의 찜은 레시피 찾기 화면과 같은 저장소(localStorage "pinnedRecipes")를 쓴다
  useEffect(() => {
    // 저장된 값은 화면이 처음 그려진 뒤에 읽는다 (서버가 만든 화면과 맞추려고)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]").includes(id));
  }, [id]);

  // 서버 레시피는 POST /api/recipes/{id}/favorite/ 로 찜, DELETE 로 찜 해제 (이슈 #16)
  const togglePin = async () => {
    if (recipe.favorite !== undefined) {
      if (saving) return;
      setSaving(true); // 저장이 끝나기 전에 또 누르면 결과가 누른 횟수와 어긋나므로 막는다
      const on = !recipe.favorite;
      try {
        await api(`/api/recipes/${id}/favorite/`, { method: on ? "POST" : "DELETE" });
        setRecipe((r) => ({ ...r, favorite: on }));
      } catch (err) {
        alert(err.message);
      } finally {
        setSaving(false);
      }
      return;
    }
    const list = JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]");
    const next = list.includes(id) ? list.filter((p) => p !== id) : [...list, id];
    localStorage.setItem("pinnedRecipes", JSON.stringify(next));
    setPinned(!pinned);
  };

  // "요리 완성": POST /api/recipes/{id}/cooked/ 로 만든 요리를 1 늘린다. 마이페이지의 "만든 요리"가 이 숫자다
  // 로그인하지 않았으면 로그인 창을 띄운다 (헤더가 "login-required" 신호를 받아 연다)
  const finish = async () => {
    if (!isLoggedIn()) return window.dispatchEvent(new Event("login-required"));
    if (cooking) return;
    setCooking(true);
    try {
      const result = await api(`/api/recipes/${id}/cooked/`, { method: "POST" });
      setDone({ count: result.cooked_count });
    } catch (err) {
      alert(err.message);
    } finally {
      setCooking(false);
    }
  };

  const isPinned = recipe?.favorite ?? pinned;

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

        <Page>
          <TopRow>
            <BackButton type="button" onClick={() => router.back()}>
              <Image src="/icons/arrow-left.svg" alt="" width={29} height={40} />
              뒤로가기
            </BackButton>
            {/* 검색하면 레시피 찾기 화면(/recipes?q=…)으로 간다 */}
            <Search action="/recipes">
              <Image src="/icons/search-outline.svg" alt="" width={22} height={21} />
              <input name="q" placeholder="원하는 레시피 검색" aria-label="원하는 레시피 검색" />
            </Search>
          </TopRow>

          {!recipe && <Notice role="status">{error || "레시피를 불러오는 중이에요…"}</Notice>}
          {recipe && (
            <>
              <Ingredients>
                <h2>재료</h2>
                <ul>
                  {recipe.ingredients.map((it, i) => (
                    <li key={i}>
                      <Image src="/icons/dot.svg" alt="" width={6} height={6} />
                      {it}
                    </li>
                  ))}
                </ul>
              </Ingredients>

              <Recipe>
                <Cover>
                  <Image
                    src={recipe.image}
                    alt={recipe.name}
                    unoptimized={recipe.remote} // 서버 사진은 식약처 주소라 그대로 띄운다
                    fill
                    sizes="428px"
                    style={{ objectFit: "cover" }}
                    priority
                  />
                  <Shade />
                  <Caption>
                    <strong>{recipe.name}</strong>
                    <span>{recipe.level}</span>
                  </Caption>
                  <PinButton
                    type="button"
                    aria-label={isPinned ? "찜 해제" : "찜하기"}
                    aria-pressed={isPinned}
                    disabled={saving}
                    onClick={togglePin}
                  >
                    <Image
                      src={isPinned ? "/icons/pin-on.svg" : "/icons/pin-white.svg"}
                      alt=""
                      width={50}
                      height={50}
                    />
                  </PinButton>
                </Cover>

                <Steps>
                  <h2>레시피</h2>
                  <Meta>
                    {recipe.time && (
                      <span>
                        <Image src="/icons/clock.svg" alt="" width={34} height={34} />
                        {recipe.time}
                      </span>
                    )}
                    {recipe.servings && (
                      <span>
                        <PeopleIcon>
                          <Image src="/icons/people.svg" alt="" width={28} height={28} />
                        </PeopleIcon>
                        {recipe.servings}
                      </span>
                    )}
                  </Meta>
                  <ol>
                    {recipe.steps.map((text, i) => (
                      <li key={i}>
                        <Num>
                          <Image src="/icons/step-circle.svg" alt="" width={30} height={30} />
                          <span>{i + 1}</span>
                        </Num>
                        {text}
                      </li>
                    ))}
                  </ol>
                  <Finish>
                    <FinishButton type="button" disabled={cooking} onClick={finish}>
                      요리 완성
                    </FinishButton>
                    {done && (
                      <FinishMessage role="status">
                        <strong>요리를 완성했어요!</strong>
                        <span>지금까지 {done.count}개의 요리를 만들었어요</span>
                      </FinishMessage>
                    )}
                  </Finish>
                </Steps>
              </Recipe>
            </>
          )}
        </Page>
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

// 레시피 찾기 화면과 같은 배너 사진: 화면 가운데에서 왼쪽으로 104px, 배너 위로 115px 튀어나온다
const BannerImage = styled(Image)`
  position: absolute;
  top: -115px;
  left: calc(50% - 104px);
  width: 1050px;
  height: 586px;
  object-fit: cover;
`;

// 피그마: 본문은 양옆 77px 안쪽 (뒤로가기·검색칸만 살짝 바깥)
const Page = styled.div`
  max-width: 1920px;
  margin: 0 auto;
  padding: 20px var(--page-right) 0;
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 7px;
  margin-left: -34px;
  border: none;
  background: none;
  color: #000;
  font: inherit;
  font-size: 20px;
  letter-spacing: -0.5px;
  cursor: pointer;

  /* 화살표 그림은 그림자 여백 때문에 "<" 모양이 그림 가운데보다 4px 위에 있어서 글자 높이에 맞게 내린다 */
  img {
    transform: translateY(4px);
  }
`;

const Search = styled.form`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 500px;
  height: 60px;
  margin-right: -16px;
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

const Notice = styled.p`
  padding: 120px 0;
  text-align: center;
  font-size: 20px;
  color: var(--color-gray-500);
`;

const Ingredients = styled.section`
  min-height: 232px;
  margin-top: 18px;
  padding: 39px 43px 30px;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);

  h2 {
    font-size: 35px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -0.875px;
  }

  ul {
    margin-top: 20px;
    margin-left: 8.5px;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 0.5px;
    font-size: 20px;
    line-height: 30px;
    letter-spacing: -0.5px;
  }
`;

const Recipe = styled.section`
  display: grid;
  grid-template-columns: 428px 1fr;
  gap: 82px;
  margin: 27px 2px 0;
  padding: 28px 0 59px;
  border-bottom: 1px solid #efefef;
`;

const Cover = styled.div`
  position: relative;
  width: 428px;
  height: 428px;
  overflow: hidden;
  border-radius: 13px;
`;

// 피그마: 사진 위에 연한 회색 막을 한 겹 덮는다
const Shade = styled.div`
  position: absolute;
  inset: 0;
  backdrop-filter: blur(2px);
  background: rgba(216, 216, 216, 0.15);
`;

const Caption = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 86px;
  padding-left: 18px;
  border-top: 1px solid #fff;
  backdrop-filter: blur(2px);
  background: rgba(71, 71, 71, 0.75);

  strong {
    color: #fff;
    font-size: 50px;
    font-weight: 700;
    letter-spacing: -1.25px;
  }

  span {
    margin-top: 6px;
    color: #7bca0c;
    font-size: 32px;
    font-weight: 300;
    letter-spacing: -0.8px;
  }
`;

const PinButton = styled.button`
  position: absolute;
  top: 20px;
  right: 18px;
  display: flex;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;

const Steps = styled.div`
  position: relative;

  h2 {
    margin-top: 6px;
    font-size: 48px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -1.2px;
  }

  ol {
    display: flex;
    flex-direction: column;
    gap: 39px;
    margin-top: 40px;
    list-style: none;
  }

  li {
    position: relative;
    padding-left: 39px;
    font-size: 24px;
    line-height: 30px;
    letter-spacing: -0.6px;
  }
`;

// 조리 순서 맨 아래: "요리 완성" 버튼과 완성 안내
const Finish = styled.div`
  display: flex;
  align-items: center;
  gap: 28px;
  margin-top: 60px;
`;

const FinishButton = styled.button`
  flex-shrink: 0;
  width: 239px;
  height: 64px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.6px;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const FinishMessage = styled.p`
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    color: var(--color-main);
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.7px;
  }

  span {
    color: var(--color-gray-500);
    font-size: 20px;
  }
`;

// 오른쪽 위 걸리는 시간·인원
const Meta = styled.div`
  position: absolute;
  top: -4px;
  right: 17px;
  display: flex;
  gap: 47px;
  color: #727272;
  font-size: 30px;
  line-height: 30px;
  letter-spacing: -0.75px;

  span {
    display: flex;
    align-items: center;
    gap: 3px;
  }
`;

const PeopleIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 33px;
  height: 33px;
`;

// 초록 동그라미 안에 단계 번호
const Num = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  width: 30px;
  height: 30px;

  img {
    position: absolute;
    inset: 0;
  }

  span {
    position: relative;
    width: 100%;
    color: #fff;
    font-size: 22px;
    font-weight: 700;
    line-height: 30px;
    letter-spacing: -0.55px;
    text-align: center;
  }
`;
