"use client";

import styled from "@emotion/styled";
import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import RecipeCarousel from "@/components/RecipeCarousel";
import Survey from "@/components/Survey";
import { api, isLoggedIn } from "@/lib/api";
import { expiringOf } from "@/lib/expiring";
import { LOCAL_FRIDGE, loadLocal } from "@/lib/local";

const LOADING = "불러오는 중이에요…";
const NONE = "3일 안에 유통기한이 끝나는 재료가 없어요.";

export default function Home() {
  // 유통기한이 오늘~3일 뒤인 재료. 로그인했으면 내 냉장고(GET /api/ingredients/)에서,
  // 로그아웃 상태에서는 이 브라우저에 저장한 냉장고 재료에서 고른다
  const [expiring, setExpiring] = useState([]);
  const [status, setStatus] = useState("");
  const [loggedIn, setLoggedIn] = useState(false); // 로그인했을 때만 임박 재료 레시피(/recipes?expiring=1)로 보낸다

  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답은 버린다
    const load = () => {
      const mine = ++latest;
      setLoggedIn(isLoggedIn());
      if (!isLoggedIn()) {
        setStatus(NONE);
        return setExpiring(expiringOf(loadLocal(LOCAL_FRIDGE)));
      }
      setExpiring([]);
      setStatus(LOADING);
      api("/api/ingredients/")
        .then((ingredients) => {
          if (mine !== latest) return;
          setExpiring(expiringOf(ingredients));
          setStatus(NONE);
        })
        .catch((err) => mine === latest && setStatus(err.message));
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, []);

  return (
    <>
      <Header />
      <Main>
        {/* 배너 + 설문 + 임박 재료 */}
        <Top>
          <Banner />
          <TopInner>
            <div>
              <Hero>
                <h1>
                  당신의 냉장고 속 재료로
                  <br />
                  오늘의 요리를 찾아드려요
                </h1>
                <HeroButton href="/fridge">재료만 알려주세요</HeroButton>
              </Hero>
              <SurveyWrap>
                <Survey />
              </SurveyWrap>
            </div>

            <Fresh>
              <FreshHead>
                <h2>임박 재료</h2>
                <span>{status === LOADING ? "" : `임박 ${expiring.length}개`}</span>
              </FreshHead>
              <FreshList>
                {/* 유통기한이 짧은 순서로 5개까지만 (숫자는 임박 재료 전체 개수) */}
                {expiring.slice(0, 5).map((e, i) => (
                  <li key={i}>
                    {/* 로그인했으면 누를 때 레시피 찾기에서 임박 재료가 하나라도 들어간 레시피를 본다. 예시는 누를 수 없다 */}
                    {loggedIn ? (
                      <Link href="/recipes?expiring=1">
                        {e.name}
                        <em>{e.dday === 0 ? "D-day" : `D-${e.dday}`}</em>
                      </Link>
                    ) : (
                      <div>
                        {e.name}
                        <em>{e.dday === 0 ? "D-day" : `D-${e.dday}`}</em>
                      </div>
                    )}
                  </li>
                ))}
                {!expiring.length && <FreshEmpty role="status">{status}</FreshEmpty>}
              </FreshList>
              <FreshButton as={Link} href={loggedIn ? "/recipes?expiring=1" : "/recipes"}>
                임박 재료로 요리하기
              </FreshButton>
            </Fresh>
          </TopInner>
        </Top>

        <Divider />

        {/* 내 재료로 만들 수 있는 요리 */}
        <section>
          <RecipesHead>
            <div>
              <h2>내 재료로 만들 수 있는 요리</h2>
              <p>냉장고 재료와 많이 겹치는 레시피를 보여드려요.</p>
            </div>
            <Link href="/recipes">전체 레시피 보기</Link>
          </RecipesHead>
          <CarouselWrap>
            <RecipeCarousel />
          </CarouselWrap>
        </section>
      </Main>

      <Footer />
    </>
  );
}

// 헤더가 화면 위에 떠 있어서(fixed) 그만큼 본문을 아래로 내린다
const Main = styled.main`
  padding-top: ${HEADER_HEIGHT}px;
`;

const Top = styled.section`
  position: relative;
`;

const Banner = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 400px;
  background: linear-gradient(to right, var(--color-main) 20%, #afe2c9);
`;

const TopInner = styled.div`
  position: relative;
  display: flex;
  justify-content: space-between;
  max-width: 1920px;
  margin: 0 auto;
  padding: 0 var(--page-right) 0 var(--page-left); /* 헤더 로고 시작점 ~ 프로필 아이콘 끝점 */
`;

const Hero = styled.div`
  height: 400px;
  padding-top: 75px;

  h1 {
    color: #fff;
    font-size: 64px;
    font-weight: 800;
    line-height: 80px;
    letter-spacing: -1.6px;
  }
`;

const HeroButton = styled(Link)`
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

const SurveyWrap = styled.div`
  padding-top: 26px;
`;

const Fresh = styled.aside`
  display: flex;
  flex-direction: column;
  width: 696px;
  height: 681px;
  margin-top: 86px;
  padding: 48px 55px 35px;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
`;

const FreshHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  h2 {
    font-size: 32px;
    letter-spacing: -0.8px;
  }

  span {
    color: var(--color-main);
    font-size: 24px;
    font-weight: 500;
    letter-spacing: -0.6px;
  }
`;

const FreshList = styled.ul`
  flex: 1;
  margin-top: 57px;
  list-style: none;

  li {
    height: 80px;
    border-bottom: 1px solid #bdbdbd;
  }

  a,
  li > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 100%;
    padding: 0 8px;
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  a:hover {
    background: var(--color-gray-100);
  }

  em {
    color: #ff6666; /* 마이페이지 임박 목록과 같은 색 */
    font-size: 21px;
    font-style: normal;
  }
`;

const FreshEmpty = styled.p`
  padding-top: 24px;
  color: var(--color-gray-500);
  font-size: 20px;
  text-align: center;
`;

const FreshButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 68px;
  margin: 0 -20px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.6px;
  cursor: pointer;
`;

const Divider = styled.hr`
  width: 1559px;
  max-width: calc(100% - 160px);
  margin: 58px auto 0;
  border: none;
  border-top: 1px solid #e2e2e2;
`;

const RecipesHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  max-width: 1920px;
  margin: 41px auto 0;
  padding: 0 var(--page-right) 0 var(--page-left); /* 헤더 로고 시작점 ~ 프로필 아이콘 끝점 */

  h2 {
    font-size: 40px;
    letter-spacing: -1px;
  }

  p {
    margin-top: 12px;
    color: var(--color-gray-500);
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  a {
    margin-top: 12px;
    color: var(--color-main);
    font-size: 20px;
    font-weight: 500;
    letter-spacing: -0.5px;
  }
`;

const CarouselWrap = styled.div`
  max-width: 1920px;
  margin: 100px auto 0;
  padding: 0 var(--page-right) 0 var(--page-left); /* 사진 줄도 로고 시작점 ~ 프로필 아이콘 끝점 안에서만 보인다 */
`;
