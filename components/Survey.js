"use client";

import styled from "@emotion/styled";
import { useEffect, useState } from "react";
import { api, isLoggedIn } from "@/lib/api";

// 보기는 위에서부터 0~3점 (서버 설문 experience·knife·time 값). 질문·보기 문구는 처음 정한 원문(백엔드 Survey 모델)을 그대로 쓴다
const STEPS = [
  {
    question: "요리를 얼마나 해봤나요?",
    options: [
      { title: "완전 처음이에요", desc: "" },
      { title: "요리를 해본 경험을 한 손으로 표시할 수 있어요", desc: "" },
      { title: "그래도 음식좀 한다는 소리 들어봤어요", desc: "" },
      { title: "완전 요리사에요", desc: "" },
    ],
  },
  {
    question: "재료들을 손질할 줄 아나요?",
    options: [
      { title: "완전 처음이에요", desc: "" },
      { title: "가위정도는 쓸 줄 알아요", desc: "" },
      { title: "칼질 좀 잘한다는 소리 들어봤어요", desc: "" },
      { title: "완전 사무라이에요", desc: "" },
    ],
  },
  {
    question: "어느정도의 조리시간을 생각하고 있나요?",
    options: [
      { title: "20분 이하", desc: "" },
      { title: "30분 이하", desc: "" },
      { title: "40분 이하", desc: "" },
      { title: "1시간 이상", desc: "" },
    ],
  },
];

// 헤더의 로그인 아이콘을 눌러 로그인 창을 연다 (로그인 창은 헤더가 들고 있다)
const openLogin = () => document.querySelector('header button[aria-label="로그인"]')?.click();

export default function Survey() {
  const [step, setStep] = useState(0);
  // 단계마다 고른 선택지 번호 (안 골랐으면 null)
  const [answers, setAnswers] = useState(STEPS.map(() => null));
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null); // 완료했을 때 서버가 정해 준 추천 난이도 (쉬움·보통·어려움)
  const [loggedIn, setLoggedIn] = useState(null); // null = 아직 모름 (처음 그릴 때 흐려졌다 풀리지 않게)
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  // 이미 설문했으면 GET /api/survey/ 로 지난 답을 받아 골라 둔다 (아직 안 했으면 서버가 404)
  // 로그인하지 않았으면 설문을 흐리게 가리고 로그인 안내만 보여 준다
  useEffect(() => {
    let latest = 0; // 계정을 빠르게 바꿨을 때 늦게 온 이전 계정 답은 버린다
    const load = () => {
      const mine = ++latest;
      setAnswers(STEPS.map(() => null));
      setResult(null);
      setLoggedIn(isLoggedIn());
      if (!isLoggedIn()) return;
      api("/api/survey/")
        .then((s) => mine === latest && setAnswers([s.experience, s.knife, s.time]))
        .catch(() => {}); // 404(설문 전)나 연결 실패면 빈 설문 그대로
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, []);

  const choose = (i) => {
    setAnswers((a) => a.map((v, s) => (s === step ? i : v)));
    setResult(null); // 답을 바꾸면 지난 결과는 지운다
  };

  // 마지막에 PUT /api/survey/ 로 답을 보내면 서버가 추천 난이도(쉬움·보통·어려움)를 정해 돌려준다
  // 이 난이도는 메인 추천 레시피(/api/recommendations/)에 쓰인다
  const next = async () => {
    if (!isLast) return setStep(step + 1);
    if (answers.includes(null)) return alert("모든 질문에 답해 주세요.");
    setSaving(true); // 저장 중에 완료를 또 눌러 두 번 저장되지 않게
    try {
      const [experience, knife, time] = answers;
      const { level } = await api("/api/survey/", {
        method: "PUT",
        body: { experience, knife, time },
      });
      window.dispatchEvent(new Event("survey")); // 메인 추천 사진이 새 난이도로 다시 불러오게 알린다
      setResult(level);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Wrap aria-label="1분 설문">
      <Body $locked={loggedIn === false} inert={loggedIn === false}>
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
              {o.desc && <span>{o.desc}</span>}
            </Option>
          ))}
        </Options>

        <Buttons>
          <BackButton type="button" onClick={() => setStep(step - 1)} disabled={step === 0}>
            이전
          </BackButton>
          {/* 보기를 골라야 넘어갈 수 있다 */}
          <NextButton type="button" onClick={next} disabled={answers[step] === null || saving}>
            {isLast ? "완료" : "다음"}
          </NextButton>
        </Buttons>
        {/* 보기를 고르기 전에는 다음이 눌리지 않는 이유를 알려 준다 */}
        {answers[step] === null && <Hint>보기를 하나 골라야 넘어갈 수 있어요.</Hint>}
        {result && (
          <Result role="status">
            설문을 저장했어요. 추천 난이도는 <strong>{result}</strong>이에요.
          </Result>
        )}
      </Body>
      {/* 로그인하지 않았으면 설문을 흐리게 가리고 초록 버튼으로 안내한다. 누르면 로그인 창이 열린다 */}
      {loggedIn === false && (
        <Gate>
          <GateButton type="button" onClick={openLogin}>
            로그인 후 이용해주세요!
          </GateButton>
        </Gate>
      )}
    </Wrap>
  );
}

const Wrap = styled.section`
  position: relative;
  width: 1032px;
  padding-top: 19px; /* 양옆 여백 없이 헤더 로고 시작점에 맞춘다 */
`;

// 로그인하지 않았을 때: 흐리게 하고 누를 수 없게 한다
const Body = styled.div`
  filter: ${(p) => (p.$locked ? "blur(6px)" : "none")};
  opacity: ${(p) => (p.$locked ? 0.7 : 1)};
  pointer-events: ${(p) => (p.$locked ? "none" : "auto")};
  user-select: ${(p) => (p.$locked ? "none" : "auto")};
`;

const Gate = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const GateButton = styled.button`
  height: 72px;
  padding: 0 48px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 28px;
  font-weight: 600; /* 피그마: Pretendard SemiBold */
  letter-spacing: -0.7px;
  cursor: pointer;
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

// 질문이 보기보다 눈에 띄게: 보기보다 조금 크고 진하게
const Question = styled.p`
  margin-top: 16px;
  color: var(--color-text);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.5px;
`;

const Options = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-top: 14px;
`;

const Option = styled.button`
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100px;
  padding: 0 18px;
  border: 1px solid ${(p) => (p.$active ? "var(--color-main)" : "var(--color-gray-300)")};
  border-radius: 8px;
  box-shadow: ${(p) => (p.$active ? "0 0 0 1px var(--color-main)" : "none")};
  background: #fff;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s;

  strong {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.45;
    letter-spacing: -0.45px;
    word-break: keep-all; /* 긴 보기도 "있어/요"처럼 글자 중간이 아니라 띄어쓰기에서 줄을 바꾼다 */
  }

  span {
    margin-top: 4px;
    color: var(--color-gray-500);
    font-size: 16px;
    letter-spacing: -0.4px;
  }
`;

const Hint = styled.p`
  margin-top: 12px;
  color: var(--color-gray-500);
  font-size: 16px;
`;

const Result = styled.p`
  margin-top: 12px;
  color: var(--color-gray-500);
  font-size: 18px;

  strong {
    color: var(--color-main);
    font-size: 20px;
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
