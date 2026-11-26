# 만물상점

공식 영문명: **MANMUL STORE** · 프로젝트 식별자: `manmul-store`.
공통 브랜드 설정은 `src/brand.ts`입니다. 화면과 Vite가 생성하는 페이지 제목·설명 메타데이터가 이 설정을 참조합니다. 브랜드 변경 시 이 파일과 문서를 수정하고, 식별자 변경 시 package.json·package-lock.json의 이름도 동기화합니다. 로컬 폴더 이름은 유지합니다.

가상의 쇼핑몰을 탐색하며 코스믹 호러와 나폴리탄 괴담을 발견하는 인터랙티브 웹사이트입니다. React·TypeScript·Vite로 만든 첫 화면에서 상품 검색, 카테고리 필터, 상품 상세, 후기·문의 열람을 할 수 있습니다. 비회원과 회원 모두 장바구니를 쓸 수 있습니다. 주문·결제는 구현하지 않았습니다.

## 실행 방법
검증 환경: Node.js v26.13.1 / npm 11.20.0 / Windows PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

출력되는 로컬 주소를 브라우저에서 열고 종료할 때 Ctrl+C를 누릅니다. PowerShell에서는 실행 정책 변경 없이 `npm.cmd`를 사용합니다. macOS/Linux에서는 `npm`으로 실행합니다.

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

build는 TypeScript 검사 후 dist/에 결과물을 생성합니다. preview는 빌드 결과를 로컬에서 제공합니다. `npm.cmd run lint`는 템플릿에 포함된 Oxlint 검사입니다. 기능 테스트 러너는 아직 도입하지 않았습니다.

## 회원·장바구니 (Firebase)
- `.env.example`을 `.env.local`로 복사해 Firebase 웹 앱 설정값을 채웁니다. 값이 없으면 회원 기능만 꺼집니다.
- 비회원 장바구니는 브라우저에 저장하고, 로그인하면 계정 장바구니에 합칩니다.
- Firestore 구조: `users/{uid}`(email, createdAt), `users/{uid}/cart/{상품 id}`(quantity, updatedAt). 상품 id는 100자 이하여야 합니다.
- 접근 규칙은 `firestore.rules`입니다. 파일을 고쳐도 Firebase에는 자동 적용되지 않습니다. 콘솔의 Firestore → 규칙에 붙여 넣고 게시합니다.
- 규칙 테스트(Java 21 이상과 Firebase CLI 필요, 실제 프로젝트에 접속하지 않음):

```powershell
npx.cmd firebase-tools emulators:exec --only firestore --project demo-manmul "node --test tests/firestore.rules.test.mjs"
```

## 폴더 구조
```text
AGENTS.md / CLAUDE.md          공통 AI 지침 및 Claude Code 진입점
docs/                         PRD·세계관·디자인·아키텍처·작업·인수인계·QA
references/websites.md         레퍼런스 기록 양식
references/screenshots/        참고 스크린샷
public/images/products/        상품 이미지
public/images/banners/         배너 이미지
src/App.tsx / src/main.tsx     화면 연결 및 React 진입점
src/components/               공통 UI
src/pages/                    페이지
src/data/                     products/categories/reviews/inquiries/notices.json
src/story/                    events/triggers/endings.ts
src/store/                    상태 관리 (구현 예정)
src/styles/                   공통 스타일
tests/                        테스트 (구현 예정)
```

루트에는 Vite·TypeScript·Oxlint 설정, index.html, package.json과 package-lock.json도 있습니다. 빈 폴더는 .gitkeep으로 유지합니다.

## 상품과 이미지 추가
1. 이미지를 `public/images/products/`에 넣습니다(세로 4:5 권장, 파일명은 영문 소문자와 `-`).
2. `src/data/products.json` 배열에 항목을 추가합니다.

```json
{
  "id": "my-product",
  "name": "상품 이름",
  "categoryId": "tools",
  "price": 12000,
  "description": "상품 설명. 줄바꿈은 \n으로 씁니다.",
  "imagePath": "/images/products/my-product.jpg"
}
```

- `id`는 다른 상품과 겹치지 않게 정합니다. 상세 주소는 `#/product/my-product`입니다.
- `categoryId`는 `categories.json`의 `id` 중 하나입니다(`food`, `tools`, `cosmos`).
- 이미지가 아직 없으면 `"imagePath": null`로 두면 플레이스홀더가 표시됩니다.
- 선택 항목: `summary`, `specs`, `recommendRank`, `popularRank`, `bestRank`(홈의 추천·인기·BEST 순서).
- 후기는 `reviews.json`, 문의·답변은 `inquiries.json`에 추가하고 `productId`에 상품 `id`를 적습니다.

작업 전에 AGENTS.md, docs/TASKS.md, docs/HANDOFF.md를 읽습니다. 초기화 이후에는 `git switch -c feat/작업명`으로 브랜치를 만들고 병렬 구현은 별도 worktree를 사용합니다. 작업 종료 시 TASKS·HANDOFF·QA_REPORT를 갱신합니다.

유료 서비스와 실제 결제는 사용하지 않습니다. main 병합·원격 push·외부 배포에는 사용자 승인이 필요합니다. 미확정 상품·리뷰·세계관·디자인은 TBD입니다.
