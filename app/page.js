"use client";

import styled from "@emotion/styled";
import KitchenIcon from "@mui/icons-material/Kitchen";

const Main = styled.main`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 64px 24px;
`;

const Title = styled.h1`
  color: var(--color-main);
  font-size: 28px;
`;

export default function Home() {
  return (
    <Main>
      <KitchenIcon sx={{ fontSize: 48, color: "var(--color-main)" }} />
      <Title>MyOwnFridge</Title>
      <p>세팅 완료. 각자 맡은 화면은 app/ 아래에 폴더로 만든다.</p>
    </Main>
  );
}
