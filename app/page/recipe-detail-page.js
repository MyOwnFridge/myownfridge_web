"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";

// 지금은 예시 데이터(어느 레시피를 눌러도 같은 내용). 백엔드 연결 시 /api/recipes/{id}/ 에서 받은 값으로 바꾼다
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

  // 레시피 찾기 화면과 같은 저장소(localStorage "pinnedRecipes")를 쓴다
  // TODO: 백엔드 연결 시 찜 추가·삭제 API 호출로 바꾼다 (이슈 #16)
  useEffect(() => {
    // 저장된 값은 화면이 처음 그려진 뒤에 읽는다 (서버가 만든 화면과 맞추려고)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]").includes(id));
  }, [id]);

  const togglePin = () => {
    const list = JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]");
    const next = list.includes(id) ? list.filter((p) => p !== id) : [...list, id];
    localStorage.setItem("pinnedRecipes", JSON.stringify(next));
    setPinned(!pinned);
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

          <Ingredients>
            <h2>재료</h2>
            <ul>
              {SAMPLE.ingredients.map((it) => (
                <li key={it}>
                  <Image src="/icons/dot.svg" alt="" width={6} height={6} />
                  {it}
                </li>
              ))}
            </ul>
          </Ingredients>

          <Recipe>
            <Cover>
              <Image
                src={SAMPLE.image}
                alt={SAMPLE.name}
                fill
                sizes="428px"
                style={{ objectFit: "cover" }}
                priority
              />
              <Shade />
              <Caption>
                <strong>{SAMPLE.name}</strong>
                <span>{SAMPLE.level}</span>
              </Caption>
              <PinButton
                type="button"
                aria-label={pinned ? "찜 해제" : "찜하기"}
                aria-pressed={pinned}
                onClick={togglePin}
              >
                <Image
                  src={pinned ? "/icons/pin-on.svg" : "/icons/pin-white.svg"}
                  alt=""
                  width={50}
                  height={50}
                />
              </PinButton>
            </Cover>

            <Steps>
              <h2>레시피</h2>
              <Meta>
                <span>
                  <Image src="/icons/clock.svg" alt="" width={34} height={34} />
                  {SAMPLE.time}
                </span>
                <span>
                  <PeopleIcon>
                    <Image src="/icons/people.svg" alt="" width={28} height={28} />
                  </PeopleIcon>
                  {SAMPLE.servings}
                </span>
              </Meta>
              <ol>
                {SAMPLE.steps.map((text, i) => (
                  <li key={text}>
                    <Num>
                      <Image src="/icons/step-circle.svg" alt="" width={30} height={30} />
                      <span>{i + 1}</span>
                    </Num>
                    {text}
                  </li>
                ))}
              </ol>
            </Steps>
          </Recipe>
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
