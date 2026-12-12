"use client";

import styled from "@emotion/styled";
import { useState } from "react";
import { ErrorText } from "@/app/login/LoginModal";
import AuthDialog, { PasswordInput, Submit, removeHangul } from "@/components/AuthDialog";
import { api } from "@/lib/api";

// 회원가입 창. 로그인 창의 "아직 계정이 없으신가요?"를 누르면 열린다
// (이 폴더에는 page.js가 없어서 /signup 주소는 생기지 않는다)
export default function SignupModal({ open, onClose, onDone }) {
  const [error, setError] = useState("");
  const [idNote, setIdNote] = useState(null); // 중복확인 결과 { ok, text }
  const close = () => {
    setError(""); // 창을 닫았다 다시 열면 지난 실패 안내가 남지 않게
    setIdNote(null);
    onClose();
  };
  const [busy, setBusy] = useState(false);

  // GET /api/signup/check/ 로 아이디를 쓸 수 있는지 본다 (쓸 수 없으면 서버가 400과 이유를 보낸다)
  const checkId = async (e) => {
    const input = e.currentTarget.form.elements.id;
    const username = input.value.trim();
    if (!username) return setIdNote({ ok: false, text: "아이디를 입력해 주세요." });
    let note;
    try {
      await api(`/api/signup/check/?username=${encodeURIComponent(username)}`, { auth: false });
      note = { ok: true, text: "사용할 수 있는 아이디예요." };
    } catch (err) {
      // 429 = 같은 IP에서 1분에 30번을 넘게 눌렀을 때
      note = { ok: false, text: err.status === 429 ? "잠시 후 다시 시도해 주세요." : err.message };
    }
    if (input.value.trim() === username) setIdNote(note); // 기다리는 사이 아이디를 고쳤으면 옛 결과는 버린다
  };

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { id, password, password2, nickname } = form.elements;
    if (password.value !== password2.value) {
      password2.setCustomValidity("비밀번호가 서로 달라요.");
      password2.reportValidity();
      return;
    }
    const user = { username: id.value.trim(), password: password.value };
    setBusy(true);
    try {
      // 1) POST /api/signup/ 가입 (아이디가 이미 있거나 비밀번호가 너무 쉬우면 서버가 안내를 보낸다)
      await api("/api/signup/", { method: "POST", body: user, auth: false });
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    // 2) 가입 API는 닉네임을 안 받아서, 잠깐 토큰을 받아 PATCH /api/me/로 닉네임을 저장한다
    //    (토큰은 저장하지 않는다 → 로그인은 로그인 창에서 직접)
    //    계정은 이미 만들어졌으니, 여기서 실패해도 가입 창에 머물지 않고 로그인 창으로 보낸다
    try {
      const { access } = await api("/api/token/", { method: "POST", body: user, auth: false });
      await api("/api/me/", { method: "PATCH", body: { nickname: nickname.value.trim() }, access });
    } catch {
      alert("가입은 됐지만 닉네임을 저장하지 못했어요. 닉네임은 아이디로 표시돼요.");
    }
    setBusy(false);
    setError("");
    setIdNote(null);
    form.reset();
    onDone(); // 가입이 끝나면 로그인 창으로
  };

  return (
    <AuthDialog open={open} onClose={close} labelledBy="signup-title">
      <h2 id="signup-title">회원가입</h2>

      <Form onSubmit={submit}>
        <label htmlFor="signup-id">아이디</label>
        <IdField>
          <input
            id="signup-id"
            name="id"
            autoComplete="username"
            required
            onInput={(e) => {
              removeHangul(e);
              setIdNote(null); // 아이디를 고치면 지난 결과를 지운다
            }}
          />
          <CheckButton type="button" onClick={checkId}>
            중복확인
          </CheckButton>
          <IdNote role="status" $ok={idNote?.ok}>
            {idNote?.text}
          </IdNote>
        </IdField>

        <label htmlFor="signup-pw">비밀번호</label>
        <PasswordInput id="signup-pw" name="password" autoComplete="new-password" />

        <label htmlFor="signup-pw2">비밀번호 확인</label>
        <PasswordInput id="signup-pw2" name="password2" autoComplete="new-password" />

        <label htmlFor="signup-nick">닉네임</label>
        <input
          id="signup-nick"
          name="nickname"
          maxLength={20}
          required
          pattern=".*\S.*"
          title="띄어쓰기만 넣을 수 없어요"
        />

        <SignupSubmit type="submit" disabled={busy}>
          회원가입
        </SignupSubmit>
        <ErrorText role="alert">{error}</ErrorText>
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

// 밑줄 바로 아래에 띄운다 (아래 칸 위쪽 여백 안에 들어가서 다른 칸이 밀리지 않는다)
const IdNote = styled.p`
  position: absolute;
  top: 100%;
  left: 0;
  color: ${({ $ok }) => ($ok ? "var(--color-main)" : "var(--color-warning)")};
  font-size: 15px;
  line-height: 18px;
  letter-spacing: -0.4px;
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
