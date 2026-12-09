"use client";

import styled from "@emotion/styled";
import { useState } from "react";

// 2·3번 설문은 디자인만 있다. question과 options 문구를 채워 넣으면 화면에 나온다
const STEPS = [
  {
    question: "요리 실력은 어느 정도인가요?",
    options: [
      { title: "완전 초보", desc: "라면,계란후라이 정도" },
      { title: "기본은 해요", desc: "볶음밥, 찌개 몇 가지" },
      { title: "꽤 잘해요", desc: "레시피 보면 대부분 가능" },
      { title: "자신 있어요", desc: "레시피 없이도 가능" },
    ],
  },
  {
    question: "",
    options: [
      { title: "", desc: "" },
      { title: "", desc: "" },
      { title: "", desc: "" },
      { title: "", desc: "" },
    ],
  },
  {
    question: "",
    options: [
      { title: "", desc: "" },
      { title: "", desc: "" },
      { title: "", desc: "" },
      { title: "", desc: "" },
    ],
  },
];

export default function Survey() {
  const [step, setStep] = useState(0);
  // 단계마다 고른 선택지 번호 (안 골랐으면 null)
  const [answers, setAnswers] = useState(STEPS.map(() => null));
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const choose = (i) => setAnswers((a) => a.map((v, s) => (s === step ? i : v)));

  const next = () => {
    if (isLast) {
      // TODO: 백엔드 연결 시 answers 전송
      return;
    }
    setStep(step + 1);
  };

  return (
    <Wrap aria-label="1분 설문">
      <Top>
        <Tag>1분 설문</Tag>
        <Count>
          {step + 1}/{STEPS.length}
        </Count>
      </Top>

      <Track>
        <Fill style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </Track>

      <Question>{current.question}</Question>

      <Options>
        {current.options.map((o, i) => (
          <Option
            key={i}
            type="button"
            onClick={() => choose(i)}
            aria-pressed={answers[step] === i}
            $active={answers[step] === i}
          >
            <strong>{o.title}</strong>
            <span>{o.desc}</span>
          </Option>
        ))}
      </Options>

      <Buttons>
        <BackButton type="button" onClick={() => setStep(step - 1)} disabled={step === 0}>
          이전
        </BackButton>
        <NextButton type="button" onClick={next}>
          {isLast ? "완료" : "다음"}
        </NextButton>
      </Buttons>
    </Wrap>
  );
}

const Wrap = styled.section`
  width: 1032px;
  padding-top: 19px; /* 양옆 여백 없이 헤더 로고 시작점에 맞춘다 */
`;

const Top = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
`;

const Tag = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 130px;
  height: 45px;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.5px;
`;

const Count = styled.span`
  color: var(--color-main);
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.6px;
`;

const Track = styled.div`
  height: 6px;
  margin-top: 13px;
  border-radius: 10px;
  background: #e2e2e2;
`;

const Fill = styled.div`
  height: 100%;
  border-radius: 10px;
  background: linear-gradient(to right, var(--color-main), #2ec57d);
  transition: width 0.3s;
`;

const Question = styled.p`
  min-height: 24px;
  margin-top: 12px;
  color: var(--color-gray-500);
  font-size: 20px;
  letter-spacing: -0.5px;
`;

const Options = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 23px;
  margin-top: 12px;
`;

const Option = styled.button`
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 120px;
  padding: 0 20px;
  border: 1px solid ${(p) => (p.$active ? "var(--color-main)" : "var(--color-gray-300)")};
  border-radius: 8px;
  box-shadow: ${(p) => (p.$active ? "0 0 0 1px var(--color-main)" : "none")};
  background: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s;

  strong {
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  span {
    margin-top: 2px;
    color: var(--color-gray-500);
    font-size: 20px;
    letter-spacing: -0.5px;
  }
`;

const Buttons = styled.div`
  display: flex;
  gap: 30px;
  margin-top: 20px;
`;

const BackButton = styled.button`
  width: 100px;
  height: 50px;
  border: none;
  border-radius: 999px;
  background: #f0f0f0;
  color: #2c2c2c;
  font: inherit;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.5px;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const NextButton = styled(BackButton)`
  background: var(--color-main);
  color: #fff;
`;
