"use client";

import styled from "@emotion/styled";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { useEffect, useRef, useState } from "react";

// 로그인 창(app/login)과 회원가입 창(app/signup)이 같이 쓰는 창 틀.
// 브라우저 기본 <dialog>를 써서 화면 가운데에 고정되고, 뒤 화면은 눌리지 않지만 스크롤은 된다
export default function AuthDialog({ open, onClose, labelledBy, top, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // Esc를 눌러 닫혀도 부모 상태(open)를 같이 끈다
    // 창을 바꿀 때 코드로 닫은 경우(open이 이미 false)는 다시 알리지 않는다
    <Dialog ref={ref} onClose={() => open && onClose()} aria-labelledby={labelledBy} $top={top}>
      <CloseButton type="button" onClick={onClose} aria-label="닫기">
        <CloseIcon />
      </CloseButton>
      {children}
    </Dialog>
  );
}

// 아이디·비밀번호 칸에서 한글을 지운다 (onInput에 걸어 쓴다. 붙여넣기도 걸러진다)
export function removeHangul(e) {
  const v = e.currentTarget.value;
  const clean = v.replace(/[ㄱ-ㅎㅏ-ㅣ가-힣]/g, "");
  if (clean !== v) e.currentTarget.value = clean;
}

// 비밀번호 칸 + 눈 아이콘. 칸마다 따로 보였다 숨겼다 한다
export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <PasswordField>
      <input
        {...props}
        type={show ? "text" : "password"}
        required
        onInput={(e) => {
          e.currentTarget.setCustomValidity(""); // 다시 입력하면 "서로 달라요" 안내 지움
          removeHangul(e);
        }}
      />
      <EyeButton
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "비밀번호 숨기기" : "비밀번호 보기"}
      >
        {show ? <VisibilityOutlined /> : <VisibilityOffOutlined />}
      </EyeButton>
    </PasswordField>
  );
}

// 초록 큰 버튼 (로그인 / 회원가입)
export const Submit = styled.button`
  display: block;
  width: 620px;
  height: 80px;
  margin-top: 24px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.8px;
  cursor: pointer;
`;

// 피그마: 729x846 흰 창, 글·칸은 창 왼쪽에서 54px
const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  width: 729px;
  height: 846px;
  margin: auto;
  padding: ${(p) => p.$top ?? 89}px 55px 0 54px; /* 제목이 시작하는 높이. 창마다 피그마가 달라서 바꿀 수 있다 */
  border: none;
  border-radius: 10px;
  background: #fff;

  &::backdrop {
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(3px);
  }

  h2 {
    font-size: 40px;
    font-weight: 700;
    letter-spacing: -1px;
  }

  label {
    display: block;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.5px;
  }

  /* 피그마는 네모 칸 대신 밑줄만 있다 */
  input:not([type="checkbox"]) {
    display: block;
    width: 100%;
    height: 63px;
    border: none;
    border-bottom: 1px solid #b2b2b2;
    outline: none;
    font: inherit;
    font-size: 20px;

    &:focus {
      border-bottom-color: var(--color-main);
    }
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: 13px;
  right: 16px;
  display: flex;
  border: none;
  background: none;
  cursor: pointer;

  svg {
    font-size: 34px;
  }
`;

const PasswordField = styled.div`
  position: relative;

  input:not([type="checkbox"]) {
    padding-right: 48px; /* 눈 아이콘 자리만큼 글자가 안 겹치게 */
  }
`;

// 피그마: 밑줄 오른쪽 끝, 칸 세로 가운데에 놓인 눈 아이콘
const EyeButton = styled.button`
  position: absolute;
  top: 50%;
  right: 8px;
  display: flex;
  border: none;
  background: none;
  color: var(--color-gray-500); /* 눈 아이콘은 연한 회색 */
  transform: translateY(-50%);
  cursor: pointer;

  svg {
    font-size: 24px;
  }
`;
