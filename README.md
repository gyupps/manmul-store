# 만물상점

공식 영문명: **MANMUL STORE** · 프로젝트 식별자: `manmul-store`.
공통 브랜드 설정은 `src/brand.ts`입니다. 화면과 Vite가 생성하는 페이지 제목·설명 메타데이터가 이 설정을 참조합니다. 브랜드 변경 시 이 파일과 문서를 수정하고, 식별자 변경 시 package.json·package-lock.json의 이름도 동기화합니다. 로컬 폴더 이름은 유지합니다.

가상의 쇼핑몰을 탐색하며 코스믹 호러와 나폴리탄 괴담을 발견하는 인터랙티브 웹사이트입니다. 현재는 React·TypeScript·Vite 개발 기반과 협업 문서만 구성했으며 화면에는 개점 준비 안내만 표시됩니다. 상품과 세계관은 사용자가 추후 추가합니다.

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

## 폴더 구조
```text
AGENTS.md / CLAUDE.md          공통 AI 지침 및 Claude Code 진입점
docs/                         PRD·세계관·디자인·아키텍처·작업·인수인계·QA
references/websites.md         레퍼런스 기록 양식
references/screenshots/        참고 스크린샷
public/images/products/        상품 이미지
public/images/banners/         배너 이미지
src/App.tsx / src/main.tsx     초기 화면 및 React 진입점
src/components/               공통 UI (구현 예정)
src/pages/                    페이지 (구현 예정)
src/data/                     products/reviews/notices/inquiries.json
src/story/                    events/triggers/endings.ts
src/store/                    상태 관리 (구현 예정)
src/styles/                   임시 공통 스타일
tests/                        테스트 (구현 예정)
```

루트에는 Vite·TypeScript·Oxlint 설정, index.html, package.json과 package-lock.json도 있습니다. 빈 폴더는 .gitkeep으로 유지합니다.

## 콘텐츠와 다음 개발
JSON은 모두 빈 배열입니다. 먼저 docs/WORLD_BIBLE.md에 설정을 기록하고 docs/ARCHITECTURE.md의 데이터 계약을 확정한 뒤 콘텐츠를 추가합니다. 이미지는 public/images/ 아래에 두고 `/images/products/파일명`처럼 참조할 예정입니다. 데이터 표시와 스토리 동작은 아직 구현하지 않았습니다.

작업 전에 AGENTS.md, docs/TASKS.md, docs/HANDOFF.md를 읽습니다. 초기화 이후에는 `git switch -c feat/작업명`으로 브랜치를 만들고 병렬 구현은 별도 worktree를 사용합니다. 작업 종료 시 TASKS·HANDOFF·QA_REPORT를 갱신합니다.

유료 서비스, 실제 결제, 회원가입, 개인정보 수집은 사용하지 않습니다. main 병합·원격 push·외부 배포에는 사용자 승인이 필요합니다. 미확정 상품·리뷰·세계관·디자인은 TBD입니다.
