"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import { useState } from "react";

// 지금은 피그마 사진 그대로. 백엔드 연결 시 /api/recipes/ 에서 받은 목록으로 바꾼다
const RECIPES = [
  { id: 6, name: "비빔밥", image: "/images/food-6.jpg" },
  { id: 7, name: "샐러드", image: "/images/food-7.jpg" },
  { id: 1, name: "김치볶음밥", image: "/images/food-1.png" },
  { id: 2, name: "크림 파스타", image: "/images/food-2.png" },
  { id: 3, name: "제육볶음", image: "/images/food-3.png" },
  { id: 4, name: "칼국수", image: "/images/food-4.png" },
  { id: 5, name: "닭갈비", image: "/images/food-5.png" },
  { id: 8, name: "초밥", image: "/images/food-8.jpg" },
  { id: 9, name: "스테이크", image: "/images/food-9.jpg" },
];

const CARD_W = 341;
const GAP = 52;
const SLOTS = 5; // 1920px 화면에 한 번에 보이는 사진 수
const STRIP_W = RECIPES.length * (CARD_W + GAP) - GAP;
const LAST = RECIPES.length - SLOTS; // 넘길 수 있는 마지막 위치

export default function RecipeCarousel() {
  const [pos, setPos] = useState(LAST / 2); // 맨 왼쪽 칸의 순서. 가운데(제육볶음)부터 시작
  const move = (d) => setPos((p) => Math.min(Math.max(p + d, 0), LAST));

  return (
    <div>
      <Viewport>
        {/* 처음엔 첫 사진이 왼쪽 끝에, 마지막엔 끝 사진이 오른쪽 끝에 붙는다 */}
        <List style={{ left: `calc((100% - ${STRIP_W}px) * ${pos / LAST})` }}>
          {RECIPES.map((r, i) => (
            <li key={r.id}>
              <Image src={r.image} alt={r.name} width={CARD_W} height={600} priority={i === 4} />
            </li>
          ))}
        </List>
        {/* 위아래 흰 타원이 사진 가장자리를 둥글게 깎아 낸다 */}
        <CurveTop src="/images/curve-top.svg" alt="" width={1920} height={70} />
        <CurveBottom src="/images/curve-bottom.svg" alt="" width={1868} height={70} />
      </Viewport>

      <Controls>
        <Arrow type="button" onClick={() => move(-1)} disabled={pos === 0} aria-label="이전 요리">
          <Image src="/icons/arrow.svg" alt="" width={24} height={28} />
        </Arrow>
        <span aria-live="polite">
          {pos + 1} / {LAST + 1}
        </span>
        <Arrow
          type="button"
          onClick={() => move(1)}
          disabled={pos === LAST}
          aria-label="다음 요리"
          $flip
        >
          <Image src="/icons/arrow.svg" alt="" width={24} height={28} />
        </Arrow>
      </Controls>
    </div>
  );
}

const Viewport = styled.div`
  position: relative;
  max-width: 1913px; /* 사진 5장 너비. 화면을 축소해도 이 바깥에는 안 보인다 */
  margin: 0 auto;
  height: 668px;
  overflow: hidden;
`;

const List = styled.ul`
  position: absolute;
  top: 33px;
  display: flex;
  gap: ${GAP}px;
  list-style: none;
  transition: left 0.5s;

  li {
    flex-shrink: 0;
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
  position: relative; /* 사진 영역과 살짝 겹쳐서, 없으면 화살표 윗부분이 가려진다 */
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 49px;
  margin-top: -16px;
  font-size: 24px;
  letter-spacing: -0.6px;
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

  &:disabled {
    opacity: 0.3;
    cursor: default;
  }

  img {
    transform: ${(p) => (p.$flip ? "scaleX(-1)" : "none")};
  }
`;
