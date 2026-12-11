"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import AuthDialog, { PasswordInput, Submit, removeHangul } from "@/components/AuthDialog";
import { api, saveLogin } from "@/lib/api";

// 로그인 창. 헤더의 프로필 아이콘을 누르면 열린다
// (이 폴더에는 page.js가 없어서 /login 주소는 생기지 않는다)
export default function LoginModal({ open, onClose, onSignup }) {
  const [error, setError] = useState("");
  const close = () => {
    setError(""); // 창을 닫았다 다시 열면 지난 실패 안내가 남지 않게
    onClose();
  };
  const [busy, setBusy] = useState(false); // 서버 답을 기다리는 중이면 버튼을 잠근다

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { id, password, keep } = form.elements;
    setBusy(true);
    try {
      // POST /api/token/ → 출입증(토큰)을 받아 저장
      const tokens = await api("/api/token/", {
        method: "POST",
        body: { username: id.value.trim(), password: password.value },
        auth: false,
      });
      saveLogin(tokens, keep.checked);
      setError("");
      form.reset();
      onClose();
    } catch (err) {
      // 서버의 401 안내는 영어라서 우리말로 바꿔 보여 준다
      setError(err.status === 401 ? "아이디 또는 비밀번호가 맞지 않아요." : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthDialog open={open} onClose={close} labelledBy="login-title">
      <h2 id="login-title">환영합니다</h2>
      <Sub>로그인하고 다양한 레시피를 만나보세요!</Sub>

      <Form onSubmit={submit}>
        <label htmlFor="login-id">아이디</label>
        <input id="login-id" name="id" autoComplete="username" required onInput={removeHangul} />

        <label htmlFor="login-pw">비밀번호</label>
        <PasswordInput id="login-pw" name="password" autoComplete="current-password" />

        <Row>
          <Keep>
            <input type="checkbox" name="keep" />
            로그인 상태 유지
          </Keep>
          {/* TODO: 비밀번호 찾기 화면이 생기면 연결 */}
          <TextButton type="button">비밀번호를 잊으셨나요?</TextButton>
        </Row>

        <Submit type="submit" disabled={busy}>
          로그인
        </Submit>
        <ErrorText role="alert">{error}</ErrorText>
      </Form>

      <SignUp
        type="button"
        onClick={() => {
          setError(""); // 회원가입 창으로 갔다 돌아와도 지난 안내가 남지 않게
          onSignup();
        }}
      >
        아직 계정이 없으신가요?
      </SignUp>
    </AuthDialog>
  );
}

const Sub = styled.p`
  margin-top: 6px;
  color: #707070;
  font-size: 20px;
  font-weight: 300;
  letter-spacing: -0.5px;
`;

// 피그마 간격: 아이디 칸은 설명글 아래 102px, 비밀번호 칸은 40px
const Form = styled.form`
  && > label {
    margin-top: 40px;
  }

  && > label:first-child {
    margin-top: 102px;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 115px;
  font-size: 20px;
  letter-spacing: -0.5px;
`;

const Keep = styled.label`
  &&& {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0;
    font-weight: 400;
    cursor: pointer;
  }

  input {
    width: 20px;
    height: 20px;
    accent-color: var(--color-main);
  }
`;

// 로그인·회원가입 실패 안내 (회원가입 창도 같이 쓴다)
export const ErrorText = styled.p`
  min-height: 1.4em;
  margin-top: 8px;
  color: var(--color-warning);
  font-size: 18px;
  text-align: center;
`;

const TextButton = styled.button`
  border: none;
  background: none;
  color: #707070;
  font: inherit;
  cursor: pointer;
`;

const SignUp = styled(TextButton)`
  display: block;
  margin: 12px auto 0;
  color: #818181;
  font-size: 25px;
  letter-spacing: -0.625px;
`;
