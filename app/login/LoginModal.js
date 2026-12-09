"use client";

import styled from "@emotion/styled";
import AuthDialog, { PasswordInput, Submit } from "@/components/AuthDialog";

// 로그인 창. 헤더의 프로필 아이콘을 누르면 열린다
// (이 폴더에는 page.js가 없어서 /login 주소는 생기지 않는다)
export default function LoginModal({ open, onClose, onSignup }) {
  const submit = (e) => {
    e.preventDefault();
    // TODO: 백엔드 연결 시 로그인 API 호출 (아이디·비밀번호·로그인 상태 유지 보내기)
    onClose();
  };

  return (
    <AuthDialog open={open} onClose={onClose} labelledBy="login-title">
      <h2 id="login-title">환영합니다</h2>
      <Sub>로그인하고 다양한 레시피를 만나보세요!</Sub>

      <Form onSubmit={submit}>
        <label htmlFor="login-id">아이디</label>
        <input id="login-id" name="id" autoComplete="username" required />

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

        <Submit type="submit">로그인</Submit>
      </Form>

      <SignUp type="button" onClick={onSignup}>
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
