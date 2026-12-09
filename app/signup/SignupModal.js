"use client";

import styled from "@emotion/styled";
import AuthDialog, { PasswordInput, Submit } from "@/components/AuthDialog";

// 회원가입 창. 로그인 창의 "아직 계정이 없으신가요?"를 누르면 열린다
// (이 폴더에는 page.js가 없어서 /signup 주소는 생기지 않는다)
export default function SignupModal({ open, onClose, onDone }) {
  const submit = (e) => {
    e.preventDefault();
    const { password, password2 } = e.currentTarget.elements;
    if (password.value !== password2.value) {
      password2.setCustomValidity("비밀번호가 서로 달라요.");
      password2.reportValidity();
      return;
    }
    // TODO: 백엔드 연결 시 회원가입 API 호출 (아이디·비밀번호·닉네임 보내기)
    onDone(); // 가입이 끝나면 로그인 창으로
  };

  return (
    <AuthDialog open={open} onClose={onClose} labelledBy="signup-title">
      <h2 id="signup-title">회원가입</h2>

      <Form onSubmit={submit}>
        <label htmlFor="signup-id">아이디</label>
        <IdField>
          <input id="signup-id" name="id" autoComplete="username" required />
          {/* TODO: 백엔드 연결 시 아이디 중복확인 API 호출 */}
          <CheckButton type="button">중복확인</CheckButton>
        </IdField>

        <label htmlFor="signup-pw">비밀번호</label>
        <PasswordInput id="signup-pw" name="password" autoComplete="new-password" />

        <label htmlFor="signup-pw2">비밀번호 확인</label>
        <PasswordInput id="signup-pw2" name="password2" autoComplete="new-password" />

        <label htmlFor="signup-nick">닉네임</label>
        <input id="signup-nick" name="nickname" required />

        <SignupSubmit type="submit">회원가입</SignupSubmit>
      </Form>
    </AuthDialog>
  );
}

// 피그마 간격: 칸이 4개라 로그인보다 좁다
const Form = styled.form`
  && > label {
    margin-top: 18px;
  }

  && > label:first-child {
    margin-top: 36px;
  }
`;

// 아이디 칸 오른쪽 위에 붙은 중복확인 버튼
const IdField = styled.div`
  position: relative;

  input {
    padding-right: 110px;
  }
`;

const CheckButton = styled.button`
  position: absolute;
  top: -8px;
  right: 0;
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
`;

const SignupSubmit = styled(Submit)`
  margin-top: 71px;
`;
