"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import LoginModal from "@/app/login/LoginModal";
import SignupModal from "@/app/signup/SignupModal";
import { isLoggedIn, logout } from "@/lib/api";

const MENU = [
  { label: "레시피 찾기", href: "/recipes" },
  { label: "내 냉장고", href: "/fridge" },
  { label: "장보기 목록", href: "/shopping" },
  { label: "마이페이지", href: "/mypage" },
];

const LOGIN_ONLY = ["/mypage"]; // 로그인해야 들어갈 수 있는 화면

export const HEADER_HEIGHT = 141;

export default function Header() {
  const [hidden, setHidden] = useState(false);
  const [auth, setAuth] = useState(null); // 열린 창: null(없음) / "login" / "signup"
  const [loggedIn, setLoggedIn] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const goAfterLogin = useRef(null); // 로그인이 필요한 메뉴를 눌렀으면, 로그인에 성공한 뒤 그리로 간다

  // 로그인·로그아웃할 때마다(lib/api.js가 "auth" 신호를 보냄) 아이콘 상태를 맞춘다
  // "login-required" 신호(로그인 안 하고 주소로 바로 들어온 화면이 보냄)를 받으면 로그인 창을 연다
  useEffect(() => {
    const sync = () => {
      setLoggedIn(isLoggedIn());
      if (isLoggedIn() && goAfterLogin.current) {
        router.push(goAfterLogin.current);
        goAfterLogin.current = null;
      }
    };
    const needLogin = () => setAuth("login");
    sync();
    window.addEventListener("auth", sync);
    window.addEventListener("login-required", needLogin);
    return () => {
      window.removeEventListener("auth", sync);
      window.removeEventListener("login-required", needLogin);
    };
  }, [router]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      // 아래로 스크롤하면 숨기고, 위로 올리면 다시 보여 준다 (맨 위 근처에서는 항상 보임)
      setHidden(y > lastY && y > HEADER_HEIGHT);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Bar $hidden={hidden}>
      <Inner>
        <Logo href="/">
          <Image src="/icons/fridge.svg" alt="" width={51} height={46} />
          <span>나만의 냉장고</span>
        </Logo>

        <Search action="/recipes">
          <input name="q" placeholder="재료를 입력하고 Enter" aria-label="재료 검색" />
          <button type="submit" aria-label="검색">
            <Image src="/icons/search.svg" alt="" width={47} height={47} />
          </button>
        </Search>

        <Nav>
          {MENU.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              aria-current={pathname === m.href ? "page" : undefined}
              onClick={(e) => {
                if (LOGIN_ONLY.includes(m.href) && !loggedIn) {
                  e.preventDefault(); // 로그인 전에는 이동하지 않고 로그인 창을 띄운다
                  goAfterLogin.current = m.href;
                  setAuth("login");
                }
              }}
            >
              {m.label}
            </Link>
          ))}
        </Nav>

        {/* TODO: 로그아웃 버튼 디자인이 나오면 바꾸기. 지금은 로그인 상태에서 아이콘을 누르면 확인 후 로그아웃 */}
        <Login
          type="button"
          aria-label={loggedIn ? "로그아웃" : "로그인"}
          onClick={() =>
            loggedIn ? window.confirm("로그아웃할까요?") && logout() : setAuth("login")
          }
        >
          <Image src="/icons/login.svg" alt="" width={63} height={66} />
        </Login>

        {/* 창은 화면 맨 위 층(top layer)에 떠서 헤더 안에 있어도 화면 가운데에 보인다 */}
        <LoginModal
          open={auth === "login"}
          onClose={() => {
            goAfterLogin.current = null; // 로그인하지 않고 닫으면 가려던 곳도 잊는다
            setAuth(null);
          }}
          onSignup={() => setAuth("signup")}
        />
        <SignupModal
          open={auth === "signup"}
          onClose={() => {
            goAfterLogin.current = null;
            setAuth(null);
          }}
          onDone={() => setAuth("login")}
        />
      </Inner>
    </Bar>
  );
}

const Bar = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  height: ${HEADER_HEIGHT}px;
  background: var(--color-bg);
  transform: translateY(${(p) => (p.$hidden ? "-100%" : "0")});
  transition: transform 0.3s;
`;

const Inner = styled.div`
  display: flex;
  align-items: center;
  max-width: 1920px;
  height: 100%;
  margin: 0 auto;
  padding: 0 var(--page-right) 0 var(--page-left);
`;

const Logo = styled(Link)`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  font-size: 40px;
  font-weight: 700;
  letter-spacing: -1px;
`;

const Search = styled.form`
  display: flex;
  align-items: center;
  width: 444px;
  height: 65px;
  margin-left: 42px;
  padding: 0 10px 0 35px;
  border-radius: 999px;
  background: #f3f3f6;

  input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font: inherit;
    font-size: 20px;
    letter-spacing: -0.5px;
    outline: none;
  }

  input::placeholder {
    color: #81808b;
  }

  button {
    display: flex;
    border: none;
    background: none;
    cursor: pointer;
  }
`;

const Nav = styled.nav`
  display: flex;
  gap: 62px;
  margin-left: 58px;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.6px;

  /* 지금 보고 있는 페이지 메뉴는 초록색 */
  a[aria-current="page"] {
    color: var(--color-main);
    font-weight: 700;
  }
`;

const Login = styled.button`
  display: flex;
  margin-left: auto;
  border: none;
  background: none;
  cursor: pointer;
`;
