"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import { useState } from "react";

// 지금은 피그마 사진 그대로. 백엔드 연결 시 /api/recipes/ 에서 받은 목록으로 바꾼다
const RECIPES = [
  { id: 1, name: "김치볶음밥", image: "/images/food-1.png" },
  { id: 2, name: "크림 파스타", image: "/images/food-2.png" },
  { id: 3, name: "제육볶음", image: "/images/food-3.png" },
  { id: 4, name: "칼국수", image: "/images/food-4.png" },
  { id: 5, name: "닭갈비", image: "/images/food-5.png" },
];

// 첫·마지막 요리 옆이 비지 않게 채우는 장식 사진 (선택할 수 없다)
const BEFORE = [1, 2, 3].map((i) => `/images/edge-${i}.jpg`);
const AFTER = [4, 5, 6].map((i) => `/images/edge-${i}.jpg`);

const CARD_W = 341;
const GAP = 52;

export default function RecipeCarousel() {
  const [index, setIndex] = useState(2); // 가운데 사진부터 시작 (피그마와 같게)
  const n = RECIPES.length;
  // 첫 요리와 마지막 요리에서 멈춘다
  const move = (d) => setIndex((i) => Math.min(Math.max(i + d, 0), n - 1));
  const filler = (src) => (
    <li key={src} aria-hidden>
      <Image src={src} alt="" width={CARD_W} height={600} />
    </li>
  );

  return (
    <div>
      <Viewport>
        {/* 지금 사진이 화면 가운데에 오도록 줄 전체를 왼쪽으로 민다 */}
        <List
          style={{
            transform: `translateX(-${(BEFORE.length + index) * (CARD_W + GAP) + CARD_W / 2}px)`,
          }}
        >
          {BEFORE.map(filler)}
          {RECIPES.map((r, i) => (
            <li key={r.id} aria-hidden={i !== index}>
              <Image src={r.image} alt={r.name} width={CARD_W} height={600} priority={i === 2} />
            </li>
          ))}
          {AFTER.map(filler)}
        </List>
        {/* 위아래 흰 타원이 사진 가장자리를 둥글게 깎아 낸다 */}
        <CurveTop src="/images/curve-top.svg" alt="" width={1920} height={70} />
        <CurveBottom src="/images/curve-bottom.svg" alt="" width={1868} height={70} />
      </Viewport>

      <Controls>
        <Arrow type="button" onClick={() => move(-1)} disabled={index === 0} aria-label="이전 요리">
          <Image src="/icons/arrow.svg" alt="" width={24} height={28} />
        </Arrow>
        <span aria-live="polite">
          {index + 1} / {n}
        </span>
        <Arrow
          type="button"
          onClick={() => move(1)}
          disabled={index === n - 1}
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
  max-width: 1920px; /* 피그마 너비. 화면을 축소해도 이 바깥에는 사진이 안 보인다 */
  margin: 0 auto;
  height: 668px;
  overflow: hidden;
`;

const List = styled.ul`
  position: absolute;
  top: 33px;
  left: 50%;
  display: flex;
  gap: ${GAP}px;
  list-style: none;
  transition: transform 0.5s;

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
