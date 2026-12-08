"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import RecipeCarousel from "@/components/RecipeCarousel";
import Survey from "@/components/Survey";

const SOCIALS = [
  { label: "Instagram", icon: "/icons/instagram.svg", href: "#" },
  { label: "Facebook", icon: "/icons/facebook.svg", href: "#" },
  { label: "GitHub", icon: "/icons/github.svg", href: "#" },
];

export default function Home() {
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
                <span>임박 10개</span>
              </FreshHead>
              {/* 백엔드 연결 시 /api/ingredients/ 의 유통기한 임박 재료가 들어갈 자리 */}
              <FreshList>
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} />
                ))}
              </FreshList>
              <FreshButton type="button">임박 재료로 요리하기</FreshButton>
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

      <Footer>
        <strong>나만의 냉장고</strong>
        <nav>
          <Link href="/location">찾아오시는 길</Link>
          <Link href="/about">About</Link>
          <Link href="/blog">Blog</Link>
        </nav>
        <Socials>
          {SOCIALS.map((s) => (
            <a key={s.label} href={s.href} aria-label={s.label}>
              <Image src={s.icon} alt="" width={38} height={39} />
            </a>
          ))}
        </Socials>
      </Footer>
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
  padding: 0 73px;
`;

const Hero = styled.div`
  height: 400px;
  padding: 75px 0 0 22px;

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
  margin: 21px 0 0 -7px;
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
`;

const FreshButton = styled.button`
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
  padding: 0 73px;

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
  margin-top: 100px;
`;

const Footer = styled.footer`
  display: flex;
  align-items: center;
  max-width: 1920px;
  height: 179px;
  margin: 35px auto 0;
  padding: 0 79px;

  strong {
    font-size: 40px;
    letter-spacing: -1px;
  }

  nav {
    display: flex;
    gap: 71px;
    margin-left: 118px;
    color: #1b1b1b;
    font-size: 25px;
    font-weight: 300;
    letter-spacing: -0.625px;
  }
`;

const Socials = styled.div`
  display: flex;
  align-items: center;
  gap: 30px;
  margin-left: auto;
`;
