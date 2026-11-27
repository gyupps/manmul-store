# 만물상점

공식 영문명: **MANMUL STORE** · 프로젝트 식별자: `manmul-store`.
공통 브랜드 설정은 `src/brand.ts`입니다. 화면과 Vite가 생성하는 페이지 제목·설명 메타데이터가 이 설정을 참조합니다. 브랜드 변경 시 이 파일과 문서를 수정하고, 식별자 변경 시 package.json·package-lock.json의 이름도 동기화합니다. 로컬 폴더 이름은 유지합니다.

가상의 쇼핑몰을 탐색하며 코스믹 호러와 나폴리탄 괴담을 발견하는 인터랙티브 웹사이트입니다. React·TypeScript·Vite로 만든 첫 화면에서 상품 검색, 카테고리 필터, 상품 상세, 후기·문의 열람을 할 수 있습니다. 비회원과 회원 모두 장바구니와 가상 주문을 쓸 수 있습니다. 실제 결제와 배송은 없습니다.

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

build는 TypeScript 검사 후 dist/에 결과물을 생성합니다. preview는 빌드 결과를 로컬에서 제공합니다. `npm.cmd run lint`는 템플릿에 포함된 Oxlint 검사입니다. 테스트 방법은 아래를 참조합니다.

## 회원·장바구니·상품 (Firebase)
- `.env.example`을 `.env.local`로 복사해 Firebase 웹 앱 설정값을 채웁니다. 값이 없으면 회원 기능이 꺼지고 상품을 불러올 수 없습니다.
- 비회원 장바구니는 브라우저에 저장하고, 로그인하면 계정 장바구니에 합칩니다.
- Firestore 구조: `users/{uid}`(email, createdAt), `users/{uid}/cart/{상품 id}`(quantity, updatedAt). 상품 id는 100자 이하여야 합니다.
- 가상 주문: 장바구니의 ‘주문하기’ 또는 상세의 ‘바로 구매’. 내역은 `#/orders`. 비회원 주문은 이 브라우저에만 남고 로그인해도 계정으로 옮기지 않습니다. 회원 주문은 이메일 인증이 필요합니다. 한 번에 상품 7종까지입니다(보안 규칙 평가 한도).
- 접근 규칙은 `firestore.rules`입니다. 파일을 고쳐도 Firebase에는 자동 적용되지 않습니다. 콘솔의 Firestore → 규칙에 붙여 넣고 게시합니다.
- 테스트에는 Java 21 이상과 Firebase CLI(`firebase` 명령)가 필요합니다. 에뮬레이터만 사용하며 실제 프로젝트에 접속하지 않습니다.

```powershell
npm.cmd run test:rules   # Firestore 보안 규칙
npm.cmd run test:e2e     # 인증·관리자·상품·장바구니 화면 흐름 (설치된 Edge 또는 Chrome 사용)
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
src/store/                    로그인·장바구니·상품 상태
src/styles/                   공통 스타일
tests/                        규칙 테스트와 화면 흐름 테스트
```

루트에는 Vite·TypeScript·Oxlint 설정, index.html, package.json과 package-lock.json도 있습니다. 빈 폴더는 .gitkeep으로 유지합니다.

## 상품과 이미지 추가
상품의 원본은 Firestore입니다. `src/data/products.json`을 고쳐도 화면은 바뀌지 않습니다.

1. 이미지를 `public/images/products/`에 넣습니다(세로 4:5 권장, 파일명은 영문·숫자·`-`). 업로드 기능은 없습니다.
2. 관리자 계정으로 로그인해 `#/admin`에서 ‘새 상품 등록’을 누릅니다.
3. 상품명, 가격, 분류, 설명, 이미지 경로(`/images/products/파일명`, 선택)를 입력해 초안으로 저장하고 미리보기 뒤 공개합니다.

- 영구 삭제 대신 ‘숨기기’를 씁니다.
- 홈 BEST 순위는 `products.json`의 `bestRank`를 고친 뒤 관리 화면의 ‘BEST 순위 적용’으로 반영합니다. 원본에 순위가 있는 상품은 저장된 순위를 덮어쓰며 다른 내용은 바꾸지 않습니다. 새 상품은 ‘기존 상품 가져오기’, 이미지는 ‘상품 이미지 연결’을 씁니다.
- 후기는 `reviews.json`, 문의·답변은 `inquiries.json`에 추가하고 `productId`에 관리 화면에 표시되는 상품 ID를 적습니다.
- 분류를 늘리려면 `categories.json`을 고칩니다.

## 관리자 지정
1. 앱에서 관리자용 계정을 가입하고 인증 메일의 링크를 누른 뒤 계정 화면에서 ‘인증 완료 확인’을 누릅니다.
2. `#/admin`에 표시되는 UID를 복사합니다(Firebase 콘솔 Authentication → 사용자에서도 확인 가능).
3. 콘솔 Firestore → 데이터에서 컬렉션 `config`, 문서 ID `admin`을 만들고 문자열 필드 `uid`에 UID를 넣습니다.
4. `firestore.rules`를 게시한 상태에서 `#/admin`의 ‘다시 확인’을 누릅니다.
5. 처음 한 번 ‘기존 상품 가져오기’를 누릅니다. 다시 눌러도 기존 문서를 덮어쓰거나 중복 생성하지 않습니다.

작업 전에 AGENTS.md, docs/TASKS.md, docs/HANDOFF.md를 읽습니다. 초기화 이후에는 `git switch -c feat/작업명`으로 브랜치를 만들고 병렬 구현은 별도 worktree를 사용합니다. 작업 종료 시 TASKS·HANDOFF·QA_REPORT를 갱신합니다.

유료 서비스와 실제 결제는 사용하지 않습니다. main 병합·원격 push·외부 배포에는 사용자 승인이 필요합니다. 미확정 상품·리뷰·세계관·디자인은 TBD입니다.
