"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import { useEffect, useState } from "react";
import { api, isLoggedIn } from "@/lib/api";

// 로그인하지 않았거나 추천할 레시피가 없을 때 보여 주는 예시 사진
const SAMPLE = [
  { id: 1, name: "김치볶음밥", image: "/images/food-1.png" },
  { id: 2, name: "크림 파스타", image: "/images/food-2.png" },
  { id: 3, name: "제육볶음", image: "/images/food-3.png" },
  { id: 4, name: "칼국수", image: "/images/food-4.png" },
  { id: 5, name: "닭갈비", image: "/images/food-5.png" },
  { id: 6, name: "초밥", image: "/images/edge-4.jpg" },
  { id: 7, name: "돼지고기 스테이크", image: "/images/edge-5.jpg" },
  { id: 8, name: "스테이크", image: "/images/edge-6.jpg" },
  { id: 9, name: "바나나 팬케이크", image: "/images/edge-1.jpg" },
  { id: 10, name: "비빔밥", image: "/images/edge-2.jpg" },
  { id: 11, name: "샐러드", image: "/images/edge-3.jpg" },
];

const CARD_W = 341;
const GAP = 52;
const STEP = CARD_W + GAP; // 사진 한 장 넘길 때 움직이는 거리
const SIDE = 4; // 가운데 사진 양옆으로 몇 장씩 그릴지 (화면 밖 한 장까지)

export default function RecipeCarousel() {
  const [recipes, setRecipes] = useState(SAMPLE);
  // 로그인했는데 추천이 없어 예시 사진을 보여 주는 중인지 (진짜 추천으로 착각하지 않게 안내한다)
  const [noPicks, setNoPicks] = useState(false);

  // 로그인했으면 GET /api/recommendations/ 로 내 냉장고 재료와 많이 겹치는 레시피를 받는다
  // (설문을 했으면 내 난이도 이하만 온다). 냉장고가 비어 추천이 없으면 예시를 그대로 둔다
  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답은 버린다
    const load = () => {
      const mine = ++latest;
      setNoPicks(false);
      if (!isLoggedIn()) return setRecipes(SAMPLE);
      api("/api/recommendations/")
        .then((data) => {
          if (mine !== latest) return;
          const list = data.results.map((r) => ({
            id: r.id,
            name: r.title,
            image: r.image_url || "/images/food-1.png",
            remote: !!r.image_url,
          }));
          setRecipes(list.length ? list : SAMPLE);
          setNoPicks(!list.length);
        })
        .catch(() => mine === latest && setRecipes(SAMPLE)); // 메인 화면이라 오류 창 없이 예시를 보여 준다
    };
    load();
    window.addEventListener("auth", load);
    window.addEventListener("survey", load); // 설문을 저장하면 추천 난이도가 바뀌어 다시 받는다
    return () => {
      window.removeEventListener("auth", load);
      window.removeEventListener("survey", load);
    };
  }, []);

  // 넘긴 횟수. 끝이 없어서 계속 커지거나 작아지고, 몇 번째 사진인지는 개수로 나눈 나머지로 구한다
  const [pos, setPos] = useState(0);
  const n = recipes.length;
  const wrap = (k) => ((k % n) + n) % n; // 마지막 다음은 다시 첫 사진 (0 ~ n-1)
  const offsets = Array.from({ length: SIDE * 2 + 1 }, (_, i) => i - SIDE);

  return (
    <div>
      <Viewport>
        {/* 지금 사진이 화면 가운데에 오도록 줄 전체를 민다 */}
        <List style={{ transform: `translateX(${-pos * STEP - CARD_W / 2}px)` }}>
          {offsets.map((o) => {
            const k = pos + o; // 줄에서의 자리. key로 써서 넘길 때 사진이 미끄러지듯 움직인다
            const r = recipes[wrap(k)];
            return (
              <li key={k} style={{ left: k * STEP }} aria-hidden={o !== 0}>
                <Image
                  src={r.image}
                  alt={r.name}
                  width={CARD_W}
                  height={600}
                  priority={k === 0}
                  unoptimized={r.remote} // 서버 사진은 식약처 주소라 그대로 띄운다
                />
              </li>
            );
          })}
        </List>
        {/* 위아래 흰 타원이 사진 가장자리를 둥글게 깎아 낸다 */}
        <CurveTop src="/images/curve-top.svg" alt="" width={1920} height={70} />
        <CurveBottom src="/images/curve-bottom.svg" alt="" width={1868} height={70} />
      </Viewport>

      <Controls>
        <Arrow type="button" onClick={() => setPos(pos - 1)} aria-label="이전 요리">
          <Image src="/icons/arrow.svg" alt="" width={24} height={28} />
        </Arrow>
        <span aria-live="polite">
          {wrap(pos) + 1} / {n}
        </span>

        <Arrow type="button" onClick={() => setPos(pos + 1)} aria-label="다음 요리" $flip>
          <Image src="/icons/arrow.svg" alt="" width={24} height={28} />
        </Arrow>
      </Controls>
      {noPicks && (
        <Notice>냉장고에 재료를 넣으면 맞춤 추천이 나와요. 지금은 예시 사진이에요.</Notice>
      )}
    </div>
  );
}

const Viewport = styled.div`
  position: relative;
  max-width: 1920px; /* 피그마 너비. 화면을 축소해도 이 바깥에는 사진이 안 보인다 */
  margin: 0 auto;
  height: 668px;
  overflow: hidden;
`;

const List = styled.ul`
  position: absolute;
  top: 33px;
  left: 50%;
  list-style: none;
  transition: transform 0.5s;

  li {
    position: absolute;
    top: 0;
  }

  img {
    display: block;
    width: ${CARD_W}px;
    height: 600px;
    object-fit: cover;
  }
`;

const CurveTop = styled(Image)`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 70px;
`;

const CurveBottom = styled(Image)`
  position: absolute;
  bottom: 0;
  left: 1%;
  width: 97%;
  height: 70px;
`;

const Controls = styled.div`
  position: relative; /* 사진 아래 흰 타원보다 위에 그려서 버튼 윗선이 가려지지 않게 */
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 49px;
  margin-top: -16px;
  font-size: 24px;
  letter-spacing: -0.6px;
`;

const Notice = styled.p`
  margin-top: 12px;
  text-align: center;
  color: var(--color-gray-500);
`;

const Arrow = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 68px;
  border: 1px solid #e2e2e2;
  border-radius: 50%;
  background: #fff;
  cursor: pointer;

  img {
    transform: ${(p) => (p.$flip ? "scaleX(-1)" : "none")};
  }
`;
