"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";

const SOCIALS = [
  { label: "Instagram", icon: "/icons/instagram.svg", href: "#" },
  { label: "Facebook", icon: "/icons/facebook.svg", href: "#" },
  { label: "GitHub", icon: "/icons/github.svg", href: "#" },
];

export default function Footer() {
  return (
    <Bar>
      <strong>나만의 냉장고</strong>
      <nav>
        <Link href="/location">찾아오시는 길</Link>
        <Link href="/about">About</Link>
        <Link href="/blog">Blog</Link>
      </nav>
      <Socials>
        {SOCIALS.map((s) => (
          <a key={s.label} href={s.href} aria-label={s.label}>
            <Image src={s.icon} alt="" width={38} height={39} />
          </a>
        ))}
      </Socials>
    </Bar>
  );
}

const Bar = styled.footer`
  display: flex;
  align-items: center;
  max-width: 1920px;
  height: 179px;
  margin: 35px auto 0;
  padding: 0 var(--page-right) 0 var(--page-left);

  strong {
    font-size: 40px;
    letter-spacing: -1px;
  }

  nav {
    display: flex;
    gap: 71px;
    margin-left: 118px;
    color: #1b1b1b;
    font-size: 25px;
    font-weight: 300;
    letter-spacing: -0.625px;
  }
`;

const Socials = styled.div`
  display: flex;
  align-items: center;
  gap: 30px;
  margin-left: auto;
`;
