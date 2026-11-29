# QA 기록

## 하얀 머플러와 상품 리뷰

운영 Edge에서 비로그인 상태로 99,999원, 세 작성일, 상품 사진, 최초 봉제인형, 전환 중간 불투명도, 마지막 빈 의자와 새로고침 후 유지까지 확인했다. 오래된 순 → 작성자 → 1972년 문의 및 공지 날짜도 확인했다. 운영 주문 생성·실제 휴대전화 검증은 미실시.

운영 프로젝트 설정으로 npm.cmd run build(타입 검사 포함) 통과. npm.cmd run lint 통과. 기존 500 kB 초과 청크 경고가 있다. 로컬 Edge에서 리뷰 작성일과 확대 전환 중간 프레임, 완료 후 정지를 확인했다. 단독 작업, 독립 리뷰 미실시.

## 발레리나 오르골 후기 재생 검증

- `npm.cmd run build` 및 `npm.cmd run lint` 통과. 빌드 시 500 kB 초과 청크 경고가 있다.
- 로컬 Edge에서 후기 작성자, 노출 시 자동 재생, 재생 버튼 없음, 약 30.01초 후 마지막 장면 전환, 스크롤로 돌아왔을 때 정지 상태를 확인했다.
- Edge ImageDecoder로 457프레임, 총 30,000ms, 전체 시퀀스 반복 0회, 마지막 프레임과 PNG의 RGBA 픽셀 일치를 확인했다.
- 공개 Edge 검증에서도 최종 이미지의 픽셀 일치와 스크롤 복귀 후 정지를 확인했다. GIF 요청부터 정지 이미지 전환까지 다운로드를 포함해 30.80초였다.

- 실제 휴대전화 및 전체 E2E는 이번 변경에서 미검증이다.

## 브랜드 변경 취소 검증 — 2026-11-27
- 작업 전 `git status --short --branch` 및 `git diff`로 변경 범위를 확인했다.
- 기존 공통 브랜드 설정을 유지하고 만물상점 / MANMUL STORE / manmul-store로 복원했다.
- `npm.cmd run build` 1회 실행: 내부 `tsc -b` 타입 검사와 `vite build` 각각 1회 성공. 17개 모듈 변환.
- 이번 작업에서 브라우저 테스트와 개발 서버 검사는 실행하지 않았다. 초기화 당시의 아래 검증 기록은 보존한다.

## 초기화 검증 — 2026-11-27 (Asia/Seoul)
수행자: Codex 단독. 독립 Reviewer 및 Claude Code 참여 없음.
환경: Windows PowerShell, Node.js v26.13.1, npm 11.20.0.

## 실행 명령 및 결과
| 명령 / 작업 | 실제 결과 |
| --- | --- |
| `Get-Location`, `Get-ChildItem -Force`, `git status --short --branch` | 요청된 작업 경로 확인. 최초 .git만 존재, main에 커밋 없음 |
| `node --version` | v26.13.1 |
| `npm --version` | npm.ps1 실행 정책으로 실패. 정책 변경 안 함 |
| `npm.cmd --version` | 11.20.0 |
| `git log -1 --oneline` (초기 확인) | 아직 커밋이 없어 실패 — 예상된 초기 상태 |
| `npm.cmd create vite@latest . -- --template react-ts --no-interactive` | 레지스트리 접근 EACCES로 실패, 소스 생성 안 됨 |
| `npm.cmd create vite@latest .vite-scaffold -- --template react-ts --no-interactive` (권한 검토 후) | create-vite 9.4.0 공식 템플릿 생성 성공 |
| `Get-ChildItem -LiteralPath .vite-scaffold -Force` + 충돌 검사 후 `Move-Item`, 빈 폴더 `Remove-Item` | 템플릿을 루트로 이동, 기존 작성 문서 보존 |
| `npm.cmd install` (권한 검토 후) | 29개 패키지 추가, 30개 감사, 보고된 취약점 0, package-lock.json 생성 |
| `npm.cmd run build` | 첫 빌드 및 한글 수정 후 최종 빌드 모두 성공. tsc -b 및 Vite 8.4.0, 16개 모듈 변환 |
| `npm.cmd ls --depth=0` | 직접 의존성 9개 정상 설치 확인 |
| Node `JSON.parse` / 배열 검사 | products, reviews, notices, inquiries 모두 유효한 빈 배열 |
| Node UTF-8 문자열 검사 | App.tsx의 만물상점 문자열 확인 PASS |
| `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` | 182ms에 준비, http://127.0.0.1:5173/ |
| `Invoke-WebRequest -UseBasicParsing` (아래 경로) | `/`, `/src/main.tsx`, `/src/App.tsx` 모두 HTTP 200. 루트 HTML의 lang=ko 확인 |
| 개발 서버 Ctrl+C | 검증 완료 후 직접 시작한 서버 종료 |
| `git diff --check` | 오류 출력 없음. 초기 untracked 파일은 커밋 전 staged 검사로 보완 |
| `git add .` (최초) | .git/index.lock 쓰기 권한 제한으로 실패. 권한 검토 후 성공 |
| `git diff --cached --check`, `git diff --cached --stat` | 공백 오류 없음, 초기 파일 37개 확인 |
| `git commit -m "chore: initialize manmul-store development foundation"` (최초) | 작성자 정보 미설정으로 실패 |
| `git -c user.name=Codex -c user.email=codex@localhost commit -m "chore: initialize manmul-store development foundation"` | 이번 커밋에만 AI 작성자 지정. 전역·저장소 사용자 설정을 변경하지 않음 |

문서와 파일은 apply_patch 및 프로젝트 내부 Node 파일 생성 명령으로 작성했다. 사용하지 않는 기본 데모 이미지·스타일은 제거했다. Git 초기 기록은 `git add .`, `git diff --cached --check`, `git commit -m "chore: initialize manmul-store development foundation"`으로 남기고 최종 `git status --short --branch`, `git log -1 --format=%H`로 확인한다. 최종 커밋 결과는 작업 완료 보고와 Git 이력에서 확인한다.

## 실제 JSON / 인코딩 검사 명령
```powershell
node -e "const fs=require('node:fs'); for(const name of ['products','reviews','notices','inquiries']) { const p='src/data/'+name+'.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); if(!Array.isArray(d)||d.length) throw Error(p); console.log(p+': valid empty array'); } if(!fs.readFileSync('src/App.tsx','utf8').includes('\uB9CC\uBB3C\uC0C1\uC810')) throw Error('Korean text corrupted'); console.log('Korean UTF-8: PASS');"
```

## 결함 및 해결
| ID | 현상 | 조치 | 상태 |
| --- | --- | --- | --- |
| ENV-01 | PowerShell npm.ps1 차단 | npm.cmd 사용, 전역 실행 정책 유지 | 해결 |
| ENV-02 | 제한 환경의 레지스트리 접근 실패 | 승인된 네트워크 접근으로 공식 템플릿·의존성 설치 | 해결 |
| INIT-ENC-01 | PowerShell → Node 파이프에서 한글이 물음표로 저장됨 | apply_patch로 해당 화면·메타·주석을 UTF-8 재작성, 문자열 확인 및 재빌드 | 해결 |
| GIT-01 | .git 쓰기 제한 및 작성자 정보 없음 | 권한 검토 후 실행, 명령 범위의 Codex 작성자 지정 | 해결 |

## 검증 범위와 한계
- 빌드는 타입 검사와 번들 생성 검증이다. HTTP 확인은 개발 서버 제공 여부 검증이며 브라우저 렌더링 테스트가 아니다.
- 브라우저 시각 검증, 모바일·데스크톱 실기기 검사, 접근성 검사, 린트, 기능 테스트, E2E는 미실시.
- tests/는 .gitkeep만 포함한다. 아직 구현하지 않은 쇼핑·스토리 기능의 통과를 주장하지 않는다.
- 설치 시 npm 감사 결과는 해당 시점 결과이며 보안 완전성을 보장하지 않는다.
- main에 초기화 커밋만 허용. 이후 개발은 작업별 브랜치. 원격 push와 외부 배포 미실시.

## 후속 QA 양식
날짜 / 담당 / 작업 ID·브랜치·커밋 / 환경 / 명령 / 기대 결과 / 실제 결과 / 결함·심각도 / 재검증 / 미실시 항목: TBD

## 홈페이지 프로토타입 — 2026-11-27
- Coordinator가 `npm.cmd run build` 실행. tsc -b와 Vite 프로덕션 빌드 성공(33개 모듈). `npm.cmd run lint` 종료 코드 0.
- 기존 개발 서버 http://127.0.0.1:5173/ 응답 200. Edge 헤드리스에서 1440·390·320px 홈의 문서 가로 넘침 없음. 한글 검색 ‘관측’ 1건 → 상세 진입, 결과 없는 검색과 잘못된 상품 주소의 안내 확인. 첫 검색은 PowerShell 파이프 인코딩으로 물음표가 전달되어 UTF-8로 고쳐 재검증했다.
- 실제 모바일 기기, 200% 확대, 키보드 전체 탐색, 스크린리더, 타 브라우저 및 독립 리뷰는 미검증.

## 미니 야광 별 스티커
- npm.cmd run build 및 npm.cmd run lint 성공. PowerShell Measure-Object로 해당 상품의 후기 3건, 별점 평균 4.0 확인. 화면은 개별 별점을 표시한다.
- Edge 헤드리스에서 홈 → 코스모스 → 상품 카드 → 문의 제목을 클릭했다. 상품명·6,900원·이미지 준비 중·작성자, 상품 설명과 후기 3건의 본문, 문의와 답변의 표시 문자열을 원고와 대조했다. 빈 줄 포함 일치. 고객센터에서도 같은 답변을 펼쳐 확인했다.
- curl.exe로 개발 서버의 /docs/WORLD_BIBLE.md 요청 시 403 확인. rg로 dist에서 내부 메모의 식별 문구 2개 미검출. 실제 모바일 기기와 독립 리뷰 미실시.

## 분류 변경
- npm.cmd run build 성공. Invoke-RestMethod로 로컬 서버의 카테고리와 상품 JSON을 조회해 음식 0개, 도구 0개, 코스모스 7개 확인. 화면 클릭 검증과 독립 리뷰 미실시.

## 상품 3종 제거
- npm.cmd run build 성공. 로컬 서버의 상품·후기·문의 JSON에서 잔여 상품 4종과 상품 참조 무결성 확인. 브라우저 화면 확인 및 독립 리뷰 미실시.

## 고객센터 FAQ 구성
- npm.cmd run build 및 npm.cmd run lint 성공. Edge에서 홈 헤더 → 고객센터로 이동해 FAQ 7개·대표 상품 문의 2개를 확인했다. 대표 문의를 펼쳐 스티커 상세로 이동한 뒤 부분 반품 문의 제목도 확인했다.

## 상점 문구
- npm.cmd run build, npm.cmd run lint 통과. dist에서 가상 쇼핑몰·가상 상품·예시 상품·프로토타입·예시고객·호러 소개·TBD 문구 미검출. 로컬 서버 HTML의 메타 설명 변경 확인. 브라우저 시각 검토 미실시.

## 첫 쇼핑몰 화면 — feat/first-storefront
- `npm.cmd run build`(tsc -b, Vite) 및 `npm.cmd run lint` 성공.
- Edge 헤드리스(DevTools 프로토콜, 마우스 클릭) 1440·390·320px: 검색 → 코스모스 선택 → 상세 → 후기 3건·문의 답변 열람 → 목록 복귀(검색·분류 유지) 확인. 결과 없음, 문의 없는 상품, 없는 상품 주소, 제거한 #/cart 안내 확인. 가로 넘침과 콘솔 오류 없음. 1440·390px 화면은 스크린샷으로 확인.
- 미실시: 실제 모바일 기기, 타 브라우저, 키보드 전체 탐색, 스크린리더, 200% 확대, 독립 리뷰.

## Firebase 연결 — feat/firebase-setup
- `npm.cmd run build`, `npm.cmd run lint` 성공. Vite SSR 로드로 src/firebase.ts 초기화와 projectId=manmul-store 확인. `git check-ignore`로 .env.local 제외 확인.
- 로그인·가입 동작은 미구현·미검증. 브라우저 확인 미실시(화면 코드 변경 없음).

## 회원·장바구니 — feat/firebase-setup
- `npm.cmd run build`, `npm.cmd run lint` 성공.
- 규칙: 임시 폴더의 Temurin 21 JRE와 firebase-tools 15.37.0, Firestore 에뮬레이터(demo-manmul)에서 tests/firestore.rules.test.mjs 8/8 통과. 대조로 ‘로그인하면 모두 허용’ 규칙을 넣으면 4건 실패.
- 화면: Auth·Firestore 에뮬레이터용 빌드를 Edge 헤드리스에서 1440·320px로 확인. 비회원 담기·새로고침, 가입 후 병합, 추가·수량 변경·삭제, 로그아웃, 다른 계정 분리, 틀린 비밀번호·중복 이메일 안내, 재로그인. Firestore 전부 거부 시 오류 안내와 비회원 장바구니 보존. 예외 없음.
- 발견·수정: auth/wrong-password·user-not-found 안내 문구 누락.
- 실제 프로젝트: 임시 계정 2개 가입·로그인 성공 후 삭제. 현재 규칙은 로그인 사용자의 본인·타인·기타 경로 읽기를 모두 403으로 거부(쓰기는 시험하지 않음).
- 미실시: 규칙 게시, 실제 프로젝트의 회원 장바구니, 실제 프로젝트에 연결한 화면 테스트, 실제 모바일 기기, 타 브라우저, 스크린리더, 독립 리뷰.

## 규칙 게시 후 실제 프로젝트 확인
- 사용자가 콘솔에 게시한 뒤 임시 계정으로 접근 허용·거부 38건 통과(본인 허용, 다른 계정·비로그인·미정의 경로·잘못된 형식 거부).
- 개발 서버 127.0.0.1:5173, Edge 헤드리스 390px: 비회원 담기 → 가입 병합 → 추가·수량 변경·삭제(새로고침 유지) → 로그아웃 → 재로그인 확인. 콘솔 오류·경고 없음.
- 발견: 실행 중이던 개발 서버가 DetailPage의 중간 변환 결과를 캐시해 상품 상세에서 `AddToCart is not defined` 발생. 소스는 정상이며 파일 수정 시각 갱신 후 해소.
- 임시 계정 3개와 해당 문서는 삭제. 미실시: 실제 모바일 기기, 타 브라우저, 독립 리뷰.

## 회원 장바구니 실제 동작 검증
- `npm.cmd run build`, `npm.cmd run lint` 성공.
- Edge 헤드리스, 임시 스크립트(저장소 미포함): 병합·새로고침·로그아웃·계정 분리·별도 프로필 로그인·저장 지연/실패/탭 종료·두 탭. Auth·Firestore 에뮬레이터 19/19, 실제 프로젝트 manmul-store 19/19.
- 실제 프로젝트 접근 검사 22/22(프로필·장바구니·주문 문서의 본인 허용, 다른 계정·비로그인 거부). 임시 계정 삭제.
- firestore.rules는 변경이 없어 규칙 테스트(이전 8/8)를 반복하지 않았다.
- 미실시: 실제 휴대폰, Edge 외 브라우저, 콘솔 규칙 원문 대조, 독립 리뷰.

## 이메일 인증·관리자 상품 — feat/admin-products
- `npm.cmd run build`, `npm.cmd run lint` 성공.
- `npm.cmd run test:rules` 21/21 (Temurin 21 임시 JRE, firebase-tools 15.37.0). 대조: 이메일 인증 조건을 빼면 3건, 상품 전체 공개로 바꾸면 4건 실패.
- `npm.cmd run test:e2e` 45/45, 페이지 예외 없음. Auth·Firestore 에뮬레이터, Edge 헤드리스. 인증 메일은 에뮬레이터 링크로 처리.
- 1440·320px 관리자 화면 스크린샷 확인 중 320px 헤더의 상품 관리 링크 줄바꿈을 발견해 모바일에서는 메뉴에만 표시하도록 수정.
- 실제 프로젝트: 새 규칙 미게시(비로그인 공개 상품 조회 403 확인). 실제 인증 메일 수신, 실제 관리자 흐름, 실제 휴대폰, 타 브라우저, 독립 리뷰 미검증.

## 가상 주문 — feat/virtual-orders
- `npm.cmd run build`, `npm.cmd run lint` 성공.
- `npm.cmd run test:rules` 27/27 (임시 Temurin 21, firebase-tools). 발견: 줄별 검사 20·10줄은 식 1000개 한도로 정상 주문까지 거부. 측정상 7줄까지 가능해 상한 7로 조정.
- `npm.cmd run test:e2e` 94/94, 페이지 예외 없음(에뮬레이터, Edge 헤드리스). 발견·수정: 다른 탭의 비회원 장바구니 변경이 확인 화면에 조용히 반영되던 문제.
- 실제 프로젝트 manmul-store: 비로그인·임시 미인증 회원의 상품 접근 제한 14/14(임시 계정 삭제). 개발 서버에서 비회원 장바구니 주문·바로 구매·새로고침 후 내역·장바구니 유지 확인, 1280·320px 가로 넘침 없음.
- 미검증: 새 주문 규칙의 실제 게시와 적용, 실제 회원 주문, 실제 관리자 저장·공개(비밀번호 없음), 실제 휴대폰, 타 브라우저, 독립 리뷰.

## 일관성 결함 수정 — feat/virtual-orders
- `npm.cmd run build`, `npm.cmd run lint` 성공. `npm.cmd run test:rules` 29/29, `npm.cmd run test:e2e` 124/124(약 12.5분), 페이지 예외 없음.
- 발견: 비회원 두 탭 동시 바로 구매가 2건. 최소 실험에서 localStorage+Web Lock 갱신 400회 중 1~8회 유실, IndexedDB 트랜잭션 400/400. 번호 예약을 IndexedDB로 옮긴 뒤 5회 반복 모두 1건.
- 새 회귀 시나리오를 수정 전 코드에는 실행하지 않았다.
- 실제 프로젝트(규칙 게시 전, 임시 계정 삭제): 로그인 병합 거부 시 안내 표시, 비회원 장바구니 2개 보존, 예외 없음.
- 미검증: 새 규칙 게시 후 실제 병합·주문, 실제 휴대폰, 타 브라우저.

## 규칙 게시 후 실제 프로젝트 확인 — d97d3a3
- manmul-store, 임시 미인증 계정 2개(삭제함), 개발 서버 화면과 직접 요청: 28/28. 로그인 병합·새로고침·재로그인, 서버 증가 담기, 미인증 주문 생성 거부, 병합 기록 수정·삭제 거부, 다른 회원·비로그인 접근 거부, 일반 회원 상품 수정 거부.
- 미검증: 이메일 인증 계정의 실제 주문 생성·조회, 실제 관리자 저장·공개, 콘솔 규칙 원문 대조, 실제 휴대폰.

## 주문 문구
- `npm.cmd run build`, `npm.cmd run lint` 성공. 개발 서버 비회원 주문(390px): 상세·장바구니·확인·완료 화면에 이전 안내 없음, 완료 화면에 결제 문구 표시, 예외 없음.
- tests/e2e/orders.mjs의 문구 검사를 갱신했으나 전체 `test:e2e`는 다시 실행하지 않았다.

## 내일의 기억 재방문 연출

- Coordinator: npm.cmd run build, npm.cmd run lint, node --test tests/dejaVu.test.mjs 통과(상태 전이 7건).
- 로컬 개발 서버의 공개 목록과 Edge를 사용했다. 390×844에서 ‘목록으로 돌아가기’, 1366×768에서 브라우저 뒤로 가기로 첫 방문 → 후기 노출 → 대상 카드 보조 문구 → 재방문 후기 문구 → 정상화 확인. 실제 모바일 기기·스크린리더는 미검증.
- Edge 추가 확인: 후기를 보지 않고 복귀, 다른 상품 후기만 보고 복귀, 표시 후 가격 정렬 변경은 정상 탐색 문구를 유지했다.
- Frontend Developer의 집중 검사(E2E_ONLY='이메일 인증|관리자 지정|기존 상품 가져오기|시간 착오' npm run test:e2e, 로컬 Auth·Firestore 에뮬레이터와 Edge)는 준비 단계 포함 40/40, 페이지 예외 0건.
- 전체 화면 회귀는 37건 통과 후 기존 ‘병합 저장 중 탭 강제 종료’ 단계가 16분 이상 정체되어 중단했다. 원인 미확인. 후반 장바구니·주문 시나리오는 이번 실행에서 미검증.

## 탭 충돌 복구 및 전체 회귀 재실행
- 데모 Firebase Auth·Firestore 에뮬레이터, Edge에서 E2E_ONLY 필터 없이 전체 tests/e2e/run.mjs 실행. passed: 154, failed: 0, 종료 코드 0. 이전에 정체됐던 장바구니 병합 중 탭 충돌·수량 복구, 후반 회원·비회원 주문, 두 탭 중복 방지, 주문 완료 문구, 시간 착오 시나리오까지 포함한다.
- Coordinator가 npm.cmd run build, npm.cmd run lint, node --test tests/dejaVu.test.mjs(7/7), git diff --check 실행, 모두 성공. 실제 Firebase 프로젝트 주문·독립 리뷰는 이번 검증 범위 밖이다.
- 최종 실행 시간 802초(13분 22초), 48개 시나리오, 페이지 예외 0건. 수정 후 전체 실행 1회에서 탭 충돌 복구를 통과했다. 간헐적 정체의 장기 재발 여부는 미검증이며 이번 실행에서 별도 보안 규칙 테스트(test:rules)는 생략했다.

## 발레리나 오르골·영양제
- `npm.cmd run build`, `npm.cmd run lint` 성공. `test:rules` 29/29, 필터 없는 전체 `test:e2e` 156/156(814초), 페이지 예외 없음(에뮬레이터). 가져오기 6개, 취소선 정가, 답글 4개 순서 포함.
- 미검증: 새 규칙의 실제 게시, 실제 프로젝트 가져오기와 새 상품 화면, 실제 휴대폰.

## 실제 프로젝트 확인 (2026-11-28)
- 사용자가 규칙 게시와 가져오기를 완료. 공개 상품 조회 7개, 새 상품 2종의 값 확인.
- 개발 서버(실제 설정) 읽기 확인 1280·390px: 취소선 정가, 구성·보관·구매 안내, 후기 4건씩, 답글 2·4개, 목록 7개, 390px 가로 넘침 없음, 예외 없음.
- 미검증: 새 상품의 실제 주문, 실제 휴대폰.


## 공개 상품 이미지 시안
- Firebase SDK로 Firestore 공개 상품 7종을 읽기 전용 조회했다. System.Drawing으로 PNG 7개의 디코딩과 1122×1402 크기를 확인했다. 썸네일 육안 확인에서 별 스티커는 4행×6열이다.
- `npm.cmd run build` 성공. Vite의 500 kB 초과 청크 경고가 출력됐다. 빌드 결과에 시안 PNG 7개가 복사된 것을 확인했다.
- 상점 화면에서의 표시, Firestore 경로 연결 및 독립 리뷰는 미실시.

- 후속 v2 검증에서 PNG 2개 디코딩 및 1122×1402 크기 확인. 썸네일에 곰인형 가족과 영양제 통 하나, 식사 이미지에 나무 관절 손 두 개와 김이 오르는 그릇을 각각 확인했다.
- 후속 `npm.cmd run build` 성공. v2 두 파일의 dist 복사를 확인했다. 500 kB 초과 청크 경고가 출력됐다. 화면 적용 검사와 독립 리뷰는 미실시.

## 상품 이미지 연결
- `npm.cmd run build`, `npm.cmd run lint` 성공. 관련 e2e(E2E_ONLY, 에뮬레이터) 27/27: 빈 경로 연결, SVG 교체, 직접 지정 유지, 방문자 이미지 표시. 개발 서버에서 WebP 7개 200.
- 미실시: 전체 e2e, 실제 프로젝트의 이미지 연결(관리자 조작 필요)과 연결 후 화면, p-331c90a0의 에뮬레이터 연결.
- 이후 사용자가 실제 프로젝트에서 이미지를 연결하고 화면 표시를 확인(사용자 확인). 공개 상품 조회로 7/7 imagePath가 저장소의 WebP와 일치함을 확인.

## 메인 2장 배너·BEST 순위
- `npm.cmd run build`, `npm run lint` 성공(500kB 초과 청크 경고 있음).
- 에뮬레이터 전체 화면 검사 `npm run test:e2e` 178/178, 페이지 예외 0(임시 폴더의 Temurin 21·Firebase CLI 사용). 추가 항목: 순위 적용과 재실행, 배치 순서, 자동 넘김 없음(6초), 버튼·←→ 키·스크롤, 320/390/768/1280px 넘침·잘림.
- 320/390/768/1280px 스크린샷 중 1280(1·2번), 768(1번), 390(1·2번), 320(2번)을 눈으로 확인.
- 미실시: 규칙 테스트(규칙 변경 없음), 실제 휴대전화 터치 스와이프, 200% 확대, 스크린리더, reduced-motion, 실제 프로젝트 반영.

## 메인 2장 배너 재확인 (2026-11-28, 구현 세션과 별도)
- `npm.cmd run build`, `npm.cmd run lint`, `git diff --check` 성공(500kB 초과 청크 경고).
- 에뮬레이터 집중 검사(E2E_ONLY, 새 임시 JRE) 31/31: 순위 적용 4개→재실행 0개, 영양제 2위, 배너→BEST→공지, 자동 넘김 없음, 버튼·키·스크롤, 320~1280px. 전체 e2e는 다시 실행하지 않음(178/178은 구현 세션의 기록).
- 1280·390px 전체 화면과 2번 배너 스크린샷을 눈으로 확인. 실제 설정 개발 서버에서 배치·가로 넘침·예외 확인.
- 2026-11-28 01:03 실제 Firestore에는 순위 미반영(bestRank 3·4·6, 영양제 없음).

## 배너 버튼 위치·문구 수정
- `npm.cmd run build`, `npm run lint` 성공. 빌드 결과를 로컬 헤드리스 브라우저로 320/390/768/1280px 두 장 모두 확인: 다음 버튼 동작, 버튼·위치 표시가 배너 안, 문구와 겹침 없음, 가로 넘침 없음, 페이지 예외 0. 스크린샷은 1280px 두 장과 320px 2번을 눈으로 확인.
- 미실시: 에뮬레이터 화면 검사(임시 Java·Firebase CLI 폴더가 사라져 실행 실패). tests/e2e/run.mjs에 추가한 겹침 검사도 미실행.

## 배너 화살표 모양
- Claude Code 단독. 버튼의 네모칸을 없애고 화살표만 표시. build·lint 성공, 로컬 헤드리스 브라우저 320/390/768/1280px 겹침·넘침 없음, 페이지 예외 0. 에뮬레이터 화면 검사는 미실시.

## 물리법칙 커스텀 주문서
- Coordinator가 로컬 개발 서버에 별도 비회원 Edge 프로필로 접속했다. 390×844에서 상품 → 커스텀 주문 → 주문 확정 → 주문 내역 → 해당 주문 재열람으로 검증했다. 한글 사양서, 외계 단위, 문자 밀집, 빈 패널, 지정 한국어 정정문, 「지구」 알림, 정상 주문서를 순서대로 확인했다. 새로고침 후 재생되지 않았다. 글리프 SVG HTTP 응답 200.
- npm.cmd run build, npm.cmd run lint, node --test tests/lawOrder.test.mjs tests/dejaVu.test.mjs(12/12), git diff --check 성공. Vite는 메인 JS 청크 크기 경고를 출력했다. 모바일 에뮬레이션에서 밀집 장면 스크린샷 확인. 실제 휴대전화·스크린리더 실기 검사는 미실시.
- Frontend Developer가 로컬 Auth·Firestore 에뮬레이터와 Edge에서 준비 단계 포함 집중 화면 검사 54/54, 필터 없는 전체 화면 검사 58개 시나리오·223/223(실패 0, 종료 코드 0)을 확인했다. 일반/커스텀 주문, 재열람·재시도, 건너뛰기, 동작 줄이기, 회원·비회원과 계정 분리를 포함한다.

## 붉은 문자 확산 및 주문 사양 입력
- Coordinator가 390×844 Edge 비회원 프로필에서 사양 1000/77/199/1/31, 수량 3을 입력해 636,000원과 저장 후 동일한 6개 값을 확인했다. 최초 재열람에서 단위 → 사양서 → 전체 화면 → 정정문 → 지구 알림 → 정상화를 확인했다. 전체 화면 레이어의 좌상단 0,0, 우하단 390,844와 실제 스크린샷의 붉은 문자 밀집을 확인했다.
- PC 1280×800에서도 스크롤바를 제외한 전체 콘텐츠 폭(1265×800)을 덮고 복구됐다. 별도 확인에서 사양 0/1001/1.5 및 수량 100은 주문이 확정되지 않고 해당 필드에 오류가 표시됐다. 빌드(주 JS 청크 크기 경고), 린트, 단위 검사 16/16, git diff --check 통과.
- Firebase 데모 에뮬레이터와 Edge 집중 E2E 107/107. 주문 확정·저장 실패, 다른 사양을 두 탭에서 동시에 보냈을 때의 분리, 주문별 재열람, 건너뛰기 제거와 축소 모션을 검사했다.
- 필터 없는 전체 화면 회귀 276/276 통과(실패 0). 실제 휴대전화와 스크린리더는 미검증.
- Hosting 준비: production 환경의 Firebase 프로젝트 ID와 .firebaserc 기본 대상 일치, 에뮬레이터 비활성 확인. npm.cmd run build 성공, 메인 JS 514.12 kB 크기 경고. 공개 주소 검증과 독립 리뷰는 미실시.
- 공개 URL HTTPS 200, index.html과 로컬 빌드 일치. 새 Edge 비회원 프로필로 상품 목록 7개, 상품 이미지 7개(이미지 응답), 로그인 폼과 커스텀 주문 입력 6개 확인. 실제 계정 로그인·주문 제출 및 휴대전화 데이터망 미검증. 단독 확인, 독립 리뷰 미실시.

## 사이트 메뉴 배포

운영 설정으로 npm.cmd run build 통과(500 kB 청크 경고). 저장소 루트 npm.cmd run lint 통과. Firebase Hosting 배포 후 Edge에서 실제 공개 번들, 1537×865 마우스와 393×852 터치 에뮬레이션에서 메뉴 글자·전체 높이·본문 위치 유지·재클릭 닫기 및 리뷰 이동을 확인했다. 실제 휴대전화 및 전체 회귀는 미검증이다.

## 모바일 메뉴 캐시 수정

firebase deploy --only hosting --project manmul-store --non-interactive 성공. 배포 후 GET /, /index.html, /?v=side-menu-2 모두 200, no-store, max-age=0 및 index-ClhWTawn.js 확인. 공개 새 링크에서 Edge 393×852 터치 열기·닫기의 중간 프레임을 검사했다. 패널 X는 -288에서 0으로 이동한 뒤 되돌아갔고 Y는 0, 카테고리 상단은 112px로 유지됐다. 이전 빌드 산출물을 그대로 사용했다. iOS 실기기와 전체 회귀는 미검증.

## 방문 기록 복귀와 모바일 커스텀 주문서

운영 설정으로 npm.cmd run build 통과(500 kB 청크 경고), npm.cmd run lint 통과. Windows WebKit의 iPhone 크기(393×852)에서 이전 배포 → 새 배포 → 뒤로 가기로 구버전 드롭다운을 재현했다. 수정본에서는 같은 순서로 전체 높이 패널이 복구됐다. firebase deploy --only hosting --project manmul-store --non-interactive 후 기본 공개 주소에서 상품·후기·계정·홈·뒤로·앞으로·새로고침 경로에서 너비 288px, 높이 852px, 본문 위치 유지 확인. 예전 진입 파일 두 주소와 현재 CSS의 응답 바이트를 배포본과 비교했다. 모바일 Edge와 로컬 Auth/Firestore에서 주문 입력·재열람·연출 등 집중 검사 41개 통과. 초기 실행에서 예전 테스트의 상품 6개 가정과 과거 규칙으로 실패해 격리된 테스트에서는 현재 상품 7개를 준비하고 작업 폴더의 규칙을 사용했다. 실기기, 전체 회귀 및 운영 회원 주문 생성은 미검증.

## 공통 기준 3건 구현
- `npm.cmd run build`, `npm run lint` 성공(경고는 .claude·.agents의 스킬 스크립트). 빌드 결과를 헤드리스 브라우저로 확인: 320/1280px 상세·공지 본문 16px, PC 폭 640px, 가로 넘침 없음, 입력 경계 #686868, 검색·배너 버튼 hover·누름 표시와 크기 불변, 페이지 예외 0. 스크린샷은 1280px 공지와 320px 상세를 눈으로 확인.
- 미실시: 에뮬레이터 화면 검사, 실제 휴대전화 누름 표시, 200% 확대, 고객센터·리뷰 화면의 눈 확인.

## 공통 UI 독립 리뷰 및 운영 반영

1차 리뷰의 테두리 없는 버튼 hover와 사양 줄높이 1.7을 수정했다. 모바일 WebKit에서 재현한 메뉴 토글 포커스 결함도 수정했다. Code Reviewer가 코드상의 차단 결함이 없으며 CSS가 인덱스와 빌드에 포함되어야 한다고 회신했다. git diff --exit-code 및 git show :src/styles/global.css로 일치 확인. git write-tree로 뽑은 소스에서 npm.cmd run build 통과(500kB 초과 청크 경고), 동일 앱 소스 npm.cmd run lint -- src 통과, node --test tests/lawOrder.test.mjs tests/dejaVu.test.mjs 16/16. 임시 브라우저 검사 check-common-ui.cjs로 1280px Edge·320px WebKit에서 상품·후기·문의·공지 읽기 배치, 가로 넘침, 키보드와 메뉴, 돌 회전, 검색 빈 결과 확인. 데스크톱에서는 버튼 hover·누름·비활성, 조회 로딩·오류·재시도를 추가 확인했다. 고객센터 모바일·리뷰 데스크톱 캡처도 확인했다. 실제 휴대전화와 200% 확대, 전체 E2E, 운영 계정 생성·주문은 미검증.

firebase deploy --only hosting --project manmul-store --non-interactive 종료 코드 0. 66ec8aa에 대응하는 스테이징 빌드와 공개 홈·배포 파일 37/37의 바이트 일치. 운영 check-common-ui.cjs에서 Edge 1280px와 WebKit 320px 모두 통과. 실제 iPhone Chrome은 미검증.

## 종이 카탈로그 로컬 검증

- `npm.cmd run build` 타입 검사와 Vite 빌드 통과. 주 청크 500kB 초과 경고. `npm.cmd run lint` 종료 0, 기존 디자인 스킬의 미사용 변수 경고 2개. `git diff --check` 통과.
- `node --test tests/paperCatalogRecords.test.mjs tests/dejaVu.test.mjs tests/lawOrder.test.mjs` 22/22. 교정구 원문과 시차, 식품의 면수, 후기·공지 원문, 실제 정렬, 연필 효과 조건·비활성화를 확인했다.
- `node scripts/previewPaperCatalog.mjs --seed-only`로 기존 상품 보존 확인. 로컬 Firestore에서 상품 8개 중 카탈로그 1개. 원본 JSON의 이전 상품 7개·후기 26개·문의 14개·공지 3개 값과 순서를 대조했다.
- Edge에서 검색 결과→상세, 표지, 다섯 면, 조판 경계, 문의와 식품 품명의 글리프 일치, 후기 정렬 3종과 공지 본문을 검증했다. 전체 및 모바일 캡처는 `art/paper-catalog/preview/`. 글자 없는 원화와 합성본을 육안 대조했고 최초 표지에서 물음표로 출력된 한글을 SVG 실제 글자로 고쳐 다시 확인했다.
- 터치 WebKit 320px와 393px에서 접기·펼치기, 실제 확대와 폭 맞춤, 12→24→12면, 텍스트 보기, 닫기 및 Escape 포커스 복귀, 새로고침 초기화를 확인했다. 5면의 조판 경계·글리프 획과 가로 넘침을 검사했다. 처음 발견된 확대 버튼 포커스 복귀 결함은 수정 후 재검증했다.
- Edge 390×844에서 기존 무명실의 후기 4개→반품 문의와 답변→1972년 공지, 하얀 머플러 문의·답변 열람 뒤 사진 변화와 후기 본문 유지, 별밭 배경을 확인했다.
- 로컬 서버 담당자가 자신의 구현 영역을 제외하고 리더·기록·공개 문자열을 독립 검토했다. 차단 결함 0건, 카탈로그 테스트 재실행 5/5. 최종 WebP 6개는 빌드 사본과 해시가 일치했다. 로컬 서버에서 작가용 세계관 파일 요청은 HTTP 403이었다.
- 실제 휴대전화, 스크린리더, 전체 주문 E2E와 Firestore 보안 규칙 전체 검사는 이번 범위에서 미검증. 이번 작업은 로컬 구현과 체험 확인까지 진행했다.

17면 교체 후 `npm.cmd run build`와 `node --test tests/paperCatalogRecords.test.mjs` 5/5 통과. `node dist-ssr/check-paper-catalog.cjs`로 Edge 데스크톱과 모바일 에뮬레이션 캡처를 갱신하고 17면을 육안 확인했다. 실제 기기 검사는 미실시.

버튼 이동·메모·48면 수정 후 npm.cmd run build 및 npm.cmd run lint -- src 통과, node --test tests/paperCatalogRecords.test.mjs 5/5. Edge에서 버튼의 실제 위치와 두 메모 원문을 검사하고 합성본을 확인했다. 320·393px 터치 WebKit에서 펼치기·접기·확대·포커스 복귀 통과. 실제 휴대전화 미검증.

공개 전 독립 리뷰. Code Reviewer는 17면 삽화, 12·31면 원문, 48면 찢김, 320px WebKit 메뉴·포커스·문의 및 기존 반품 경로를 확인했다. 테스트 5/5, 페이지 예외 0. 마우스에서 확대 보기 글자색을 보완한 뒤 같은 리뷰어가 재검토했고 차단 결함은 없었다.

운영 배포 검증. 리뷰어의 hover 보완이 포함된 Git 트리 4b5c46d에서 빌드하고 01c98ed로 커밋했다. 타입 검사와 빌드 통과(주 청크 500kB 경고), 단위 테스트 21/21. 격리 폴더는 기본 린트 탐색에서 제외되어 동일한 앱·스크립트·카탈로그 테스트 파일을 루트에서 명시해 린트를 통과했다. Firebase Hosting 공개 파일 43/43 SHA-256 일치. 공개 Edge 비회원 1360px·390px에서 상품 검색, 금액, 펼침 위치, 12·31면 원고, 17면 확대, 48면, 후기·문의·공지를 확인했다. 마우스 hover도 확인했다. 실물 휴대전화와 운영 주문은 미검증이다.

서체 개정. node dist-ssr/verify-catalog-type.cjs로 Edge 1360px·터치 WebKit 320px에서 카탈로그 서체 5종 로딩, 필기 경계, 확대 간판을 확인했다. Edge에서 실제 사용자 정의 폰트 사용도 대조했다. npm.cmd run build 및 앱 린트 통과, 카탈로그 단위 테스트 5/5. 실제 휴대전화 미검증.

공통 문의·후기 개정. 로컬 Edge 1360px 및 터치 WebKit 320px에서 세 정렬값과 실제 후기 순서, 열림 위치, Escape·키보드 선택, 전체 및 작성자 화면, 교정구 문의 날짜·원문, 머플러 답변과 스티커 회수 안내를 확인했다. 상세·확대 삽화 드래그 선택은 차단됐고 별도 텍스트는 선택됐다. 다섯 로컬 서체 로딩을 두 엔진에서 확인했다. 실제 iPhone Chrome과 주문 E2E는 이번 검사에 포함하지 않았다.

배포 검증. 최종 인덱스의 빌드·타입 검사와 동일 앱 소스 린트 통과, 단위 테스트 21/21. 주 JS 청크 500kB 경고가 있다. node dist-ssr/verify-review-release.cjs로 Git 트리 db3f40d의 빌드와 공개 https://manmul-store.web.app/ 모두에서 Edge 1360px·터치 WebKit 320px 화면을 검사했다. 후기 세 정렬값에 따른 실제 순서, 키보드 선택·포커스 복귀, 문의·추가 글, 회수·머플러 답변, 삽화 드래그와 별도 본문 복사가 통과했다. 공개 파일 75/75의 SHA-256이 배포본과 일치했다. 전체 E2E 및 실제 휴대전화 미검증.

메인 카드 복원. 로컬 Edge 1360·390px, WebKit 800·320px에서 검은 테두리 한 열 카드, 썸네일 부재, 섹션 메뉴 및 상품·후기·작성자 이동을 확인했다. 모바일 BEST 수동 이동, 터치 가로 스와이프와 세로 스크롤 통과. 실제 iPhone Chrome 미검증.

운영 사전 대조에서 카탈로그 가격 8000원을 확인했다. 활성 Firestore 규칙과 후보 규칙의 차이는 지정가 허용과 안전 정수 범위 밖 합계 검증이다. 에뮬레이터 규칙 검사 31/31. 공개 화면은 배포 후 별도 대조한다.

홈 상단 바로가기 줄 삭제. 로컬 Edge 1360px와 터치 WebKit 390px에서 해당 줄의 부재, 네 카테고리와 본문 세 섹션의 순서를 확인했다. 단독 검증이며 독립 리뷰·실기기는 미검증이다.

가장 황홀한 식사 사진 교체. npm.cmd run build 통과. 로컬 빌드에서 운영 상품 데이터를 읽어 Edge 1360px와 WebKit 390px의 목록·상세에서 1122×1402 WebP 디코딩을 확인했다. 단독 검증이며 실제 휴대전화와 독립 리뷰는 미실시.
