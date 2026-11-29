import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import "./globals.css";

export const metadata = {
  title: "MyOwnFridge",
  description: "냉장고 재료로 만드는 레시피 추천",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        {/* Emotion 스타일을 서버 렌더링에 끼워 넣어 첫 화면 깜빡임을 막는다 */}
        <AppRouterCacheProvider>{children}</AppRouterCacheProvider>
      </body>
    </html>
  );
}
