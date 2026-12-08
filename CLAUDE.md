@AGENTS.md

# MyOwnFridge 웹 (프론트)

냉장고 재료·유통기한을 등록하면 레시피를 추천하고 장보기 리스트를 만들어 주는 웹. 3명이 2주(~12/13 발표) 동안 만든다.
팀원 대부분이 프로그래밍·깃허브가 처음이다. **사용자가 코드를 이해하고 직접 설명할 수 있게 돕는 것**이 목표다.

## 스택 (바꾸지 않는다)

- Next.js App Router, **JavaScript만** (TypeScript 금지)
- 스타일 Emotion, 아이콘 `@mui/icons-material`, 애니메이션 GSAP (`@gsap/react`)
- 백엔드는 별도 저장소 `myownfridge_api` (Django, http://localhost:8000). 이 저장소에 서버·DB 코드를 만들지 않는다
- 새 패키지는 사용자에게 먼저 묻고 설치한다

## 코드 쓸 때

- 요청을 푸는 가장 작은 변경만 한다. 부탁하지 않은 기능·파일·리팩터링은 하지 않는다
- Emotion을 쓰는 파일은 맨 위에 `'use client'`를 넣는다
- 화면 코드는 `app/page/이름-page.js`에 만든다(예: `app/page/fridge-page.js`). 주소는 `app/fridge/page.js`에 `export { default } from "../page/fridge-page";` 한 줄로 연결한다 (Next.js는 `page.js`라는 파일만 주소로 인식한다)
- 색·간격은 `app/globals.css`의 CSS 변수(`--color-main` 등)를 쓴다
- 바꾼 뒤 무엇을 왜 바꿨는지 쉬운 한국어로 설명한다. 어려운 용어는 한 줄로 풀어 준다
- 끝나면 `npm run lint`를 돌려 통과를 확인한다

## 깃 규칙

- `main`, `develop`에 직접 push하지 않는다. 이슈 → `feat/번호-내용` 브랜치 → PR → 팀원 1명 승인 → Squash and merge
- 커밋 메시지: `feat` `fix` `style` `refactor` `docs` `chore` 중 하나로 시작. 예: `feat: 재료 등록 폼 추가 (#6)`
- **커밋·push·PR은 사용자가 시킬 때만** 한다
- `git add .` 대신 바꾼 파일만 하나씩 add한다. 커밋 전에 `git status`로 의도하지 않은 파일이 없는지 확인한다
- `.env`는 절대 커밋하지 않는다 (`.env.example`만 올린다)
- PR 본문은 `.github/pull_request_template.md`를 칸마다 채운다. **"이 코드가 하는 일 (내 말로 한 줄)"은 사용자가 직접 쓰도록** 비워 두고 알려 준다

## 환경

- 팀원 PC는 Windows. 명령은 PowerShell 기준으로 안내한다 (`&&` 대신 줄을 나눈다, `cp` 대신 `Copy-Item`)
- 실행: `npm run dev` → http://localhost:3000
