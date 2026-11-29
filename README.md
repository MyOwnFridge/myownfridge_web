# MyOwnFridge

냉장고 재료와 유통기한을 등록하면 남은 재료로 만들 수 있는 레시피를 추천하고 장보기 리스트를 만들어 주는 웹.

## 스택

Next.js (App Router, JavaScript) · Emotion · GSAP · Material Icons

백엔드(Django + PostgreSQL)는 [myownfridge_api](https://github.com/MyOwnFridge/myownfridge_api). 화면이 데이터를 쓰려면 백엔드도 같이 켜 둬야 한다 (http://localhost:8000).

## 처음 실행하기

```bash
git clone https://github.com/MyOwnFridge/myownfridge_web.git
cd myownfridge_web
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

브라우저에서 http://localhost:3000 을 연다.

## 폴더

| 폴더      | 용도                                      |
| --------- | ----------------------------------------- |
| `app/`    | 화면. `app/fridge/page.js` → `/fridge`    |
| `lib/`    | 공용 코드 (백엔드 API 호출, 추천 계산 등) |
| `data/`   | 레시피 JSON                               |
| `public/` | 이미지·아이콘 파일                        |

## 규칙

- `main`, `develop`에 직접 push 금지. 이슈 → `feat/번호-내용` 브랜치 → PR → 리뷰 → Squash and merge.
- 커밋: `feat` · `fix` · `style` · `refactor` · `docs` · `chore` 중 하나로 시작. 예: `feat: 재료 등록 폼 추가 (#12)`
- 저장하면 Prettier가 자동 정렬되도록 VS Code에서 Format On Save를 켠다.
