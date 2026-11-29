# 인수인계

## 하얀 머플러와 상품 리뷰

`089ef60`을 manmul-store Firebase Hosting에 배포했다. 운영 Firestore에 products/white-muffler 한 건을 99,999원으로 생성했고 공개 상세 주소는 https://manmul-store.web.app/#/product/white-muffler 이다.

하얀 머플러와 리뷰 디렉터리의 운영 배포본을 준비했다. 공개 상품 ID는 white-muffler, 판매가는 99,999원이다. 사진 후기에서 제작 문의와 답변을 읽고 돌아와 확대하면 봉제인형이 사라지고 의자와 머플러만 남는다. 기존 공개본에 이번 화면과 데이터 변경을 더해 빌드했다.

## 발레리나 오르골 후기 재생

상품 상세의 똑똑한부엉이 후기가 처음 보이면 재생한다. 춤만 되풀이하고 머리는 한 번 떨어진다. 등잔을 기준으로 도자기 표면과 접촉 그림자를 조정했다. `night-dance-end.png`는 최종 GIF에서 추출한 정지 화면이다. GIF를 교체할 때 이 PNG도 함께 갱신한다.

`59f2f7c`에 후기 기능과 미디어를 커밋했다. 이전 공개 JS·CSS와 동일한 기준 빌드에 오르골 후기만 더해 `firebase deploy --only hosting --project manmul-store`로 배포했다. 공개 상품 상세에서 검증했다.

후기 연결은 `ProductReviews.tsx`, `ReviewList.tsx`, `ReviewAttachment.tsx`, `reviewFilms.ts`, `balletReviews.css`에서 관리한다. 공개 경로는 `/#/product/ballerina-music-box`다. 단독 작업이며 독립 리뷰는 미실시했다.

## 브랜드 변경 취소 — 2026-11-27
- 사용자 지시에 따라 브랜드를 만물상점 / MANMUL STORE / manmul-store로 유지했다.
- 변경 내역 확인 후 브랜드 값과 패키지 이름을 복원하고 초기화 기록의 변경도 되돌렸다.
- 이미 생성된 src/brand.ts 및 화면·HTML 메타데이터의 공통 설정 참조 구조는 유지한다.
- 기존 폴더, 작업 브랜치, 초기화 결과와 커밋 이력은 보존했다. 새 커밋·병합·push·배포 없음.
- Codex 단독 수행. `npm.cmd run build` 1회로 TypeScript 검사와 Vite 빌드 각각 1회 성공.

## 초기화 기록 — 2026-11-27
- 요청: 개발 기반과 문서만 구성하고 검증 후 로컬 Git에 기록. 배포·push 금지.
- 수행: Codex 단독. 다른 AI에 위임하지 않았으며 Claude Code 참여 및 독립 Reviewer 검토는 미실시.
- 초기 환경: 기존 파일은 .git뿐, main은 아직 커밋 없음. Node v26.13.1, npm 11.20.0.
- 제약: PowerShell 실행 정책으로 npm.ps1 차단. 시스템 설정 변경 없이 npm.cmd 사용.
- 범위: Vite 기본 파일, 준비 중 화면, 빈 데이터 및 스토리 레지스트리, 협업 문서.
- 검증 및 완료 상태: docs/QA_REPORT.md와 docs/TASKS.md 참조.
- 결과: TypeScript·프로덕션 빌드 성공, JSON 4개 유효, 한글 UTF-8 확인, 개발 서버 및 3개 HTTP 요청 성공. 검증 서버는 종료했다.
- 로컬 기록: 이 문서를 포함한 `chore: initialize manmul-store development foundation` 커밋. 식별자는 `git log -1 --format=%H`로 확인한다. 커밋 자신의 해시는 본문에 넣지 않는다.
- Git 작성자 미설정으로 초기 커밋에만 `Codex <codex@localhost>`를 지정했다. 사용자·전역 Git 설정은 변경하지 않았으며 이후 사용자 직접 커밋 시 본인의 작성자 설정이 필요하다.
- 브라우저 시각 검증·모바일·접근성·기능 테스트·독립 리뷰는 미실시. 외부 배포와 push는 하지 않았다.
- 미확정: 상품·리뷰·상세 세계관·카테고리·디자인·BEST 선정·스토리 조건·저장 계약 TBD.

## 다음 Coordinator에게
1. AGENTS.md, PRD.md, TASKS.md를 읽고 Git 상태를 확인한다.
2. 초기화 이후 main을 직접 수정하지 말고 작업 브랜치를 생성한다.
3. 사용자 콘텐츠·레퍼런스를 받고 설계 계약을 먼저 확정한다.
4. 작업별 Writer 소유 파일과 완료 기준을 지정한다. 병렬 구현에는 별도 worktree를 사용한다.
5. Reviewer에게 코드 수정 없는 독립 검토를 맡기고 실제 검증 결과를 기록한다.
6. 사용자 승인 전 main 병합·push·외부 배포를 하지 않는다.

## 후속 기록 양식
날짜 / 역할·담당 / 작업 ID / 브랜치 / 변경 파일 / 실제 검증 / 남은 문제 / 다음 작업 / 커밋: TBD

## 홈페이지 프로토타입 — 2026-11-27
- 브랜치 `feat/homepage-prototype`. 이전 작업의 미커밋 브랜드 설정과 기록을 보존했다.
- Paseo UI/UX Designer가 DESIGN_SYSTEM.md를 작성한 뒤 Frontend Developer가 src와 public의 구현을 담당했다. create_agent가 profileId를 거부해 조회한 각 프로필의 공급자·모델·모드·추론 설정과 역할 지시를 적용했다. 독립 Reviewer는 호출하지 않았다.
- 사용자는 홈과 상품 탐색 화면을 검토하고 색상·배너·카드·상품 설정을 승인하거나 수정한다. Designer와 Coordinator가 승인 결과를 반영한다. 최종 상품 이미지, 순위 기준과 세계관은 TBD.
- 상품을 바꾸려면 src/data/products.json을 편집한다. public/images/products에 교체 이미지를 넣고 JSON의 이미지 경로를 맞춘다. 검증 범위는 QA_REPORT.md에 기록한다.

## 미니 야광 별 스티커
- feat/glow-star-stickers에서 Codex 단독 수행. 독립 리뷰 미실시. 상품·분류·후기·문의 JSON, types.ts, DetailPage, InfoPages, ReviewList, InquiryEntry, global.css에 반영. 작가 메모는 WORLD_BIBLE.md에 한정하고 vite.config.ts에서 해당 문서의 개발 서버 접근을 제한했다.
- 원고에 없는 후기 날짜는 생략했다. 이미지 수령 후 콘텐츠 담당자가 products.json의 imagePath를 교체한다. 세계관 충돌 없음. 기존 푸터와 초기 공지에는 상품과 후기를 개발 예시로 통칭하는 문구가 남아 있다.
- 로컬 주소 http://127.0.0.1:5173/#/product/mini-glow-star-stickers . 검증은 QA_REPORT.md 참조.
- 분류 변경은 Codex 단독 수행. categories.json, products.json과 DESIGN_SYSTEM.md를 갱신했다. 기존 가상 상품 6종은 코스모스에 임시 배정했다. 음식·도구 상품은 추후 콘텐츠 담당자가 추가한다. 독립 리뷰 미실시.
- 상품 정리 후 코스모스는 4종이다. products.json과 reviews.json에서 요청 대상과 전용 후기만 제거했다. Codex 단독 수행, 독립 리뷰 미실시.
- 고객센터는 inquiries.json에서 일반 FAQ와 featured 표시한 상품 문의(앞에서 최대 3개)를 표시한다. 상품 상세는 해당 상품의 모든 문의를 계속 표시한다. 대표 문의는 기존 상품 안내를 바탕으로 편집 선정했다. Codex 단독 작업, 독립 리뷰 미실시.
- 푸터·상품·FAQ·공지·메타데이터의 개발 안내를 정리했다. 제공받은 스티커 원고는 보존하고 기존 임시 후기의 예시 닉네임 3개를 교체했다. Codex 단독, 독립 리뷰 미실시.

## 첫 쇼핑몰 화면
- feat/first-storefront에서 Claude Code 단독 수행(디자인·구현). 독립 리뷰 미실시.
- 이전 세션의 미커밋 변경은 feat/glow-star-stickers의 992b21d로 먼저 보존했고, 이 브랜치는 그 커밋에서 분기했다.
- 완료 항목과 남은 작업은 TASKS.md, 검증은 QA_REPORT.md 참조. 병합·push·배포 없음.
- 남은 사항: 상품 이미지, 음식·도구 상품(현재 0개), 디자인 승인. 홈의 추천·인기·BEST는 상품이 적어 전체 상품과 중복된다.

## Firebase 연결
- feat/firebase-setup에서 Claude Code 단독 수행, 독립 리뷰 미실시. 사용자 요청으로 커밋.
- .env.local은 Git 제외. 다른 환경에서는 .env.example을 복사해 값을 채운다.
- 회원 기능은 미구현. 구현 시 AGENTS.md·PRD.md·README.md의 ‘회원가입·개인정보 수집 없음’ 규정과 inquiries.json q2를 사용자 확인 후 함께 고친다.
- 2026-11-27 확인: Firebase Authentication 설정 조회 결과 CONFIGURATION_NOT_FOUND(콘솔에서 시작 전).

## 회원·장바구니
- feat/firebase-setup에서 Claude Code 단독 수행, 독립 리뷰 미실시. 사용자 요청으로 커밋.
- 사용자 요청에 따라 AGENTS·PRD·README·ARCHITECTURE의 회원가입 없음 규정과 FAQ q2를 갱신했다.
- 요청에 상세 사양이 없어 정한 것: 비회원 장바구니 localStorage 저장, 로그인 시 수량 합산, 프로필은 email·createdAt, firestore/lite 사용(다른 탭·기기의 변경은 새로고침 후 반영).
- 구현 시점에는 CLI 인증이 없어 firestore.rules를 게시하지 않았다.
- 이후 사용자가 규칙을 게시했고 실제 프로젝트에서 확인했다(QA_REPORT 참조). 위의 미게시 기록을 대체한다.

## 회원 장바구니 실제 동작 검증
- Claude Code 단독, 독립 리뷰 미실시. 수정 파일은 src/store/cart.ts. 데이터 구조와 firestore.rules 변경 없음.
- 주문·주문 내역과 이메일 인증은 미구현.
- 콘솔에 게시된 규칙 원문은 CLI 인증이 없어 파일과 직접 대조하지 못했고 동작으로만 확인했다.
- 개발 서버가 연속 수정 중 두 번째 변경을 놓치는 일이 있었다. 이상한 ReferenceError가 나면 서버를 다시 실행한다.

## 이메일 인증·관리자 상품
- feat/admin-products(4fecc3c에서 분기)에서 Claude Code 단독 수행, 독립 리뷰 미실시.
- 상품 원본을 Firestore로 전환. products.json은 이전용으로 보존하며 장바구니 데이터 구조와 users 규칙은 바꾸지 않았다.
- 새 firestore.rules는 실제 프로젝트에 게시하지 않았다(CLI 인증 없음). 게시·관리자 지정·상품 가져오기 전에는 상품 조회가 실패한다.
- 비공개가 된 상품의 장바구니 항목은 지우지 않고 ‘지금은 볼 수 없는 상품’으로 표시한다.
- 가져오기용 products.json 내용은 빌드 결과에 남는다. 관리 화면에서 새로 쓴 초안·숨김 내용은 포함되지 않는다.

## 가상 주문
- feat/virtual-orders(cd06f5e에서 분기)에서 Claude Code 단독 수행, 독립 리뷰 미실시.
- 주문 상한 7종: 규칙의 식 평가 한도 안에서 측정한 값(8줄부터 거부). src/store/orders.ts의 MAX_LINES와 함께 바꾼다.
- 새 firestore.rules는 실제 프로젝트에 게시하지 않았다(CLI 인증 없음).
- 주문 확인 화면의 내용이 바뀌면 ‘바뀐 내용 확인’ 뒤에만 확정한다.
- 주문 안내를 위해 FAQ q1과 공지 n2의 ‘접수가 닫혀 있다’ 문구를 바꿨다.

## 일관성 결함 수정
- Claude Code 단독, 독립 리뷰는 사용자 제공 검토를 사용했고 수정 후 재검토 미실시.
- 비회원 저장 값에 $merges·$orders 기록 추가. 병합 서버 기록 users/{uid}/merges 추가(규칙 게시 필요). 주문 번호 보관은 IndexedDB(src/store/reservations.ts)로 이동했고 이전 localStorage 예약은 읽지 않는다.
- 남은 한계: localStorage는 탭 간 전파가 늦을 수 있어, 두 탭이 수 밀리초 안에 비회원 장바구니·주문을 동시에 쓰면 한쪽이 유실될 수 있다. 근본 해결은 비회원 데이터의 IndexedDB 이전.
- 이후 사용자가 규칙을 게시했고 동작을 확인했다. 위의 ‘게시하지 않았다’ 기록을 대체한다. 임시 검증의 병합 기록 1건은 규칙상 삭제할 수 없어 콘솔에 남아 있다.

## 주문 문구
- 사용자 요청으로 고객 화면의 가상·실제 결제 안내를 제거했다. 앞의 ‘짧은 안내 제공’ 요구를 대체한다. Claude Code 단독, 독립 리뷰 미실시.

## 내일의 기억 재방문 연출

- 브랜치 `feat/catalog-deja-vu`. 기존 Frontend Developer 워크스페이스의 주문 문구 작업을 확인하고 같은 에이전트에 구현을 위임했다. 기존 미커밋 주문 변경도 작업 트리에 있다. Coordinator가 설계·통합 검증을 담당했고 별도 Reviewer 검토는 미실시.
- 연출 문구는 src/story/dejaVu.ts, 상태 전이는 src/store/dejaVuState.ts, 탭 내 진행은 src/store/dejaVu.ts에 있다. 화면 연결은 ListPage, DetailPage, ProductGrid, ProductReviews, ReviewList, 검증 코드는 tests/dejaVu.test.mjs 및 tests/e2e에 있다.
- 사용자가 확인할 경로는 /#/products → 내일의 기억 → 첫 후기 절반 이상 표시 → 목록으로 돌아가기 → 같은 카드 → 후기. 이후 탐색은 정상화되며 새로고침으로 다시 체험할 수 있다. 적용 여부와 문구는 사용자가 결정한다.
- 집중 화면 검사 40/40 통과. 전체 회귀의 기존 탭 강제 종료 단계 정체는 후속 테스트 담당자가 확인한다(상세는 QA_REPORT).

## 장바구니 병합 중 탭 충돌 회귀 검사
- Coordinator가 tests/e2e/browser.mjs 및 tests/e2e/run.mjs 수정, 기존 Frontend Developer가 데모 Auth·Firestore 에뮬레이터 준비와 전체 화면 검사 실행을 담당했다. 별도 Reviewer 검토는 미실시.
- 병합 요청을 중단한 뒤 Inspector.targetCrashed를 기다리고 같은 브라우저 프로필의 새 탭에서 복구한다. 이전에는 충돌시킨 탭의 DevTools 세션을 그대로 사용했고 응답 대기에 제한이 없었다. CDP 명령은 이제 30초 이내 응답이 없거나 연결이 닫히면 대기를 끝낸다. 장바구니 수량과 중복 검사는 유지했다.
- 필터 없는 전체 회귀 154/154 성공. 지난번 중단에 따른 후속 검사 완료. 재현은 Firebase CLI와 Java가 있는 환경에서 npm.cmd run test:e2e로 실행한다.


## 공개 상품 이미지 시안
- `feat/catalog-deja-vu`에서 Codex 단독 작업. 독립 리뷰 미실시. Firestore 공개 목록 7개를 읽기 전용으로 확인했다.
- 아래 PNG 7개는 `public/images/products/`에 저장했다. Firestore 이미지 경로는 시안 승인 대기 중이다. 승인 후 Writer가 관리자 상품 편집에서 `/images/products/<파일명>`을 연결한다. ‘가장 황홀한 식사’의 문서 ID는 `p-331c90a0`이다.
- 내장 이미지 생성 도구 사용. 공통 프롬프트는 가상 한국 호러 쇼핑몰의 4:5 실사 카탈로그 이미지, 절제된 색과 실제 소재 질감, 가운데 배치, 글자·로고·테두리·워터마크 제외. 상품별 프롬프트는 아래와 같다.
- `tomorrows-memory-draft.png` — One tiny upright stoppered glass vial. Inside the glass, a faint believable memory of an empty apartment window at dawn, impossible perspective revealed only on close inspection. No separate props.
- `undiscovered-law-draft.png` — A single unmarked pale envelope with one crisp unfolded blank sheet partly emerging. Subtle impossible buckling of light and shadow directly above the paper, the paper itself pristine. No formula or writing.
- `gods-discard-draft.png` — A single nameless small artifact inside a plain open corrugated cardboard box. The artifact has a slightly chipped matte mineral surface and a quiet, subtly impossible loop. No sacred symbols.
- `mini-glow-star-stickers-draft.png` — Exactly 24 tiny five-point pale phosphorescent star stickers neatly arranged in four rows of six on a plain release sheet, viewed from directly overhead. Only a faint glow at the edges, recognizable everyday bedroom decoration.
- `ballerina-music-box-draft.png` — An open vintage ballerina music box and its plain fitted storage case. The porcelain ballerina above the box is in a recognizable Swan Lake pose with swan-like curved arms and a white tutu. The miniature figurine’s porcelain face is visibly cracked and chipped. One image of the music box as a real product, moody soft low light.
- `laughter-supplement-draft.png` — A retro shopping catalog ad photograph with one single opaque supplement jar in sharp focus in the foreground, and a happily laughing family behind it, genuine happy faces with a slightly uncanny advertising cheer. Plain packaging without text. No loose pills.
- `most-ecstatic-meal-draft.png` — A home dining table with a single plated meal brought to the table by a visiting cook, seen only as hands and the edge of a simple apron. The warm, softly backlit steam and shallow depth of field evoke the most delicious meal in a personal memory. Keep the cuisine indistinct by selective focus and steam, with no visually identifiable signature dish.

- 후속 수정은 Codex 단독 수행. 나머지 5종은 사용자가 승인했다. 시안 2종을 내장 이미지 생성 도구로 편집해 `public/images/products/`에 v2로 저장했다. Firestore 연결은 적용 요청 대기 중이다.
- `laughter-supplement-draft-v2.png` 프롬프트 — Use case: precise-object-edit. Edit the input photo. Replace the entire photographed human family with a family of four clearly nonhuman, handcrafted smiling plush bear characters (two larger, two smaller), dressed in miniature knit vests and collars inspired by the original. Felt muzzles, stitched laughing crescents, fabric seams, rounded ears and plush paws. No human faces, human skin or human hands anywhere. Keep the single blank white supplement jar sharp in the foreground, and preserve group placement, neutral backdrop, warm muted vintage catalogue palette, table and 4:5 crop. No text, no watermark.
- `most-ecstatic-meal-draft-v2.png` 프롬프트 — Use case: precise-object-edit. Edit the input photo. Replace only the two exposed hands and forearms with articulated wooden marionette hands and forearms. Both hands unmistakably manufactured doll parts with visible rounded knuckle joints, small dark joints, pale honey-brown carved wood grain, no skin or fingernails. Keep each hand grasping its side of the bowl naturally, preserve the apron, faceless crop, composition, ceramic bowl, steam, food blur, table and golden backlight. 4:5 portrait, no text or watermark.

## 상품 이미지 연결
- Claude Code 단독, 독립 리뷰 미실시. src/data/productImages.json이 연결 목록이다. 원본 PNG는 수정·삭제하지 않았고 커밋에서 제외했다.

## 메인 2장 배너 설계
- UI/UX Designer 역할(Claude Code) 단독, 다른 에이전트 위임·독립 리뷰 없음. 브랜치 `feat/catalog-deja-vu`.
- 수정: docs/DESIGN_SYSTEM.md, TASKS.md, HANDOFF.md. 코드·이미지 변경과 빌드·화면 검증은 하지 않았다.
- 사용자 결정: 2번 배너는 영양제 상품 사진, 1번 배너는 약한 코스믹 호러. 설계에 반영(이미지 파일은 미제작).
- 미확정: 1번 배너 눈 형태 시안, 2번 배너 문구, 조작 세부.
- 다음: 사용자 승인 후 Frontend Developer 구현. 영양제 BEST 2위는 products.json 수정만으로 반영되지 않는다(Firestore 원본, 가져오기는 덮어쓰지 않음, 관리 화면에 순위 입력 없음).

## 메인 2장 배너 구현
- Frontend Developer 역할(Claude Code) 단독, 위임·독립 리뷰 없음. 브랜치 `feat/catalog-deja-vu`, 커밋하지 않음.
- 수정: src/components/BannerCarousel.tsx(신규), src/pages/HomePage.tsx·AdminPage.tsx, src/store/adminProducts.ts, src/styles/global.css, src/data/products.json, public/images/banners/main*.svg, tests/e2e/run.mjs, docs.
- Firestore 구조·규칙 변경 없음. 실제 프로젝트의 BEST 순위는 관리자가 ‘BEST 순위 적용’을 눌러야 바뀐다. 이 버튼은 products.json의 bestRank를 덮어쓴다.
- 2번 배너의 사진 경로와 링크는 고정값이다. 영양제를 숨기면 배너도 바꿔야 한다.
- 다음: (사용자) 순위 적용과 화면 확인, 커밋 여부 결정.

## 배너 버튼 위치·문구 수정
- Claude Code 단독, 독립 리뷰 미실시. 2번 배너의 작은 문구 제거, ‹ › 버튼을 배너 좌우에 겹침(BannerCarousel.tsx, global.css, e2e 검사 추가). 커밋하지 않음.
- 다음: 에뮬레이터 도구를 다시 준비해 전체 화면 검사 실행. (사용자) 관리 화면 ‘BEST 순위 적용’(실제 프로젝트에는 아직 미반영).

## 배너 화살표 모양
- Claude Code 단독. 버튼의 네모칸을 없애고 화살표만 표시. build·lint 성공, 로컬 헤드리스 브라우저 320/390/768/1280px 겹침·넘침 없음, 페이지 예외 0. 에뮬레이터 화면 검사는 미실시.

## 물리법칙 커스텀 주문서
- feat/law-order-language. UI/UX 디자인은 재열람 연출 순서·가독성·접근성 설계, 상품 이미지 워크스페이스는 public/images/story/law-script.svg, Frontend Developer는 주문 흐름·사양서·상태·테스트, Coordinator는 통합 검증·문서 담당. 기존 배너·상품 이미지 변경은 보존했다. 독립 코드 리뷰는 미실시.
- 체험은 /#/product/undiscovered-law → 커스텀 주문 → 주문 확정 → 주문 내역으로 → 주문번호. 새 주문을 확정한 브라우저의 주문별·소유자별 기록을 사용한다. 회원 주문서의 다른 브라우저/기기 재생과 브라우저 저장소 삭제 후 복구는 지원 범위 밖이다. Firestore 주문 형식·규칙은 그대로다.
- src/story/lawOrder.ts에서 상품 ID·문구·사양서 임시값을 관리한다. 사양의 수치와 항목은 연출을 위해 정한 시안이다. 다음 확인은 사용자 체험 후 이 시안의 조정 여부다.
- 검증 완료: 전체 E2E 223/223. 실제 계정 주문을 생성하거나 서비스에 배포하지 않았다.

## 물리법칙 주문 사양 입력 및 붉은 문자 확산
- Frontend Developer가 사양 입력·주문 기록과 연출·회귀 검사를 담당했고 Coordinator가 문서와 로컬 비회원 브라우저 검증을 담당했다. 독립 리뷰 미실시.
- 상품 상세의 커스텀 주문에서 다섯 사양을 각각 1~1000 정수로 입력하고 주문 수량은 1~99개로 정한다. 주문서를 다시 열면 단위가 붉어지고 사양서에서 글줄이 자라 헤더·푸터를 포함한 뷰포트 전체로 확산된다. 건너뛰기 버튼과 Escape를 제거했다. 최초 재열람에서만 재생되므로 이미 본 주문을 가진 사용자는 새 주문으로 확인한다.
- 새 사양은 같은 브라우저에서 주문별로 저장한다. 충돌 시 기존 번호에 다른 사양을 덮어쓰지 않도록 IndexedDB 예약에 수량과 사양 서명을 함께 저장한다. 기존 주문은 접수 당시 기본값을 표시한다.
- Hosting 준비는 Coordinator 단독 수행. firebase.json의 hosting.public은 dist이며 상품 시안 PNG는 Hosting 업로드에서 제외한다. 다음 단계는 사용자 승인 후 Hosting만 배포하고 공개 URL을 확인하는 것이다.
- Hosting 공개 완료. manmul-store.web.app에서 로컬 dist와 동일한 index.html 및 상품 탐색 확인. 실제 휴대전화 데이터망 확인은 사용자 환경에서 가능하다.

## 사이트 메뉴 배포

기능 커밋 df3b064를 운영 사이트 https://manmul-store.web.app/ 에 배포했다. 헤더의 ‘메뉴’ 텍스트로 뷰포트 왼쪽 패널을 열고 닫는다. 단독 작업이며 독립 리뷰는 미실시했다.

## 모바일 메뉴 캐시 수정

홈과 /index.html의 캐시 정책을 firebase.json에서 no-store로 변경해 Hosting에 배포했다. 기존 탭에는 https://manmul-store.web.app/?v=side-menu-2 를 새로 열면 된다. 실제 아이폰 확인은 사용자 기기에서 남아 있다. 단독 작업, 독립 리뷰 미실시.

## 방문 기록 복귀와 모바일 커스텀 주문서

firebase.json, public/recover-entry.js, public/storefront-navigation.js, src/main.tsx에서 이전 진입 파일을 요청하는 방문 기록을 복구한다. 현재 위치와 해시를 보존한다. src/styles/global.css와 src/pages/CheckoutPage.tsx에 있던 사양서 검은 테마를 배포본에 포함했다. 공개 홈에서 다른 페이지를 거쳐 돌아오는 경로는 확인했다. 실제 아이폰에서의 최종 확인은 남아 있다. 단독 수행, 독립 리뷰 미실시.

## UI/UX 공통 기준 정리 (2026-11-29)
- UI/UX Designer 역할(Claude Code) 단독, 위임·독립 리뷰 없음. 브랜치 `feat/login-marquee`, 다른 작업의 미커밋 변경은 그대로 두었고 커밋하지 않음.
- 수정: docs/DESIGN_SYSTEM.md, TASKS.md, HANDOFF.md. 코드 변경·화면 검증 없음. 색 대비만 계산.
- ui-ux-pro-max 스킬 확인(.claude/skills). Python이 없어 검색 스크립트는 미실행.
- 다음: 사용자 승인 후 Frontend Developer가 공통 기준의 구현 순서대로 진행.

## 공통 기준 승인 (2026-11-29)
- 사용자가 DESIGN_SYSTEM.md 공통 기준의 읽기 배치(40rem·16px)와 `--control-line` 경계색을 승인. 같은 절의 "[개선] 미승인" 표시는 이 두 항목에는 해당하지 않는다. 코드 미변경.

## 공통 기준 3건 구현
- Frontend Developer 역할(Claude Code) 단독, 독립 리뷰 미실시. 사용자가 3건 모두 승인. 수정: src/styles/global.css, src/pages/InfoPages.tsx. 커밋하지 않음.
- `.manuscript` 규칙은 고객센터 문의·리뷰 화면의 긴 글에도 적용된다(답글 제외). 상세 후기를 구분선 목록으로 바꾸는 항목과 `--error` 토큰은 이번 범위가 아니다.
- 앞의 TASKS ‘(Frontend Developer) 승인 2건 구현’과 hover·누름 결정 대기를 완료 처리.

## 공통 UI 독립 리뷰 및 운영 반영

Paseo Code Reviewer가 독립 정적 검토와 재검토를 수행했다. Coordinator는 테두리 없는 버튼의 hover, 상품 사양의 줄높이, WebKit 메뉴 열기 후 Escape를 수정했다. 이전 검수본의 탭 복귀 처리와 폐기품 360° 뷰어·두 이미지를 포함한다. Hosting만 배포 대상으로 삼았다. 운영 회원 주문과 실제 iPhone Chrome은 이번 검사에서 미검증이다.

운영 https://manmul-store.web.app/ 에 66ec8aa의 빌드가 공개됐다. Firebase Hosting만 배포했다. 운영 파일 37개 일치와 모바일·데스크톱 화면을 확인했다.

## 종이 카탈로그 로컬 체험

브랜치 `feat/paper-catalog`. 상품은 demo-manmul의 공개 상품으로 준비했다. `http://127.0.0.1:5177/#/product/paper-catalog`에서 바로 체험할 수 있다. 재시작 방법, 변경 파일, 조판 원본·합성본과 검토 대상은 [카탈로그 작업 기록](PAPER_CATALOG.md)에 정리했다. 리더·콘텐츠·에뮬레이터를 각 담당자가 작성했고 Coordinator가 이미지 제작, 통합 및 검수를 맡았다. 운영 배포와 원격 작업은 수행하지 않았다. 다음 단계는 작성자가 원고, 8,000원 가격, 31면 품명 표기와 여백 연출을 검토하는 것이다.

17면의 원화는 `art/paper-catalog/mouth-original.png`, 상점용 이미지는 `public/images/catalog/mouth.webp`다. 내장 imagegen으로 빈 황동 받침 두 개, 고정 고리, 조절 나사만 조판용 원화에 그렸다. 이번 교체는 단독 작업이며 독립 리뷰는 생략했다.

48면의 찢긴 부분에 맞춰 상품 설명과 얇은골판지의 포장 후기도 맞췄다. 로컬 demo-manmul 상품 설명과 미리보기를 갱신했다. 단독 수정으로 독립 리뷰는 진행하지 않았다.

운영 대상은 manmul-store Hosting과 products/paper-catalog 상품 한 건이다. 확인한 카탈로그의 도구 분류와 8,000원을 배포값으로 사용한다. 해당 상품 ID가 이미 사용 중이면 다른 내용을 덮어쓰지 않는다.

공개 주소 https://manmul-store.web.app/#/product/paper-catalog 에서 열람 가능하다. 운영 Firestore에 누락된 products/paper-catalog 한 건을 이름·필드 대조 후 8,000원, 도구, 공개 상태로 등록했다. 배포는 Hosting으로 한정했다.

간판과 필기 전용 웹폰트는 상점 파일에서 제공한다. 원문과 기본 텍스트 보기를 보존했다. 서체 비교는 art/paper-catalog/preview/type-samples.png에 있다. 단독 수정이며 독립 리뷰는 진행하지 않았다.

새 상품의 후기와 문의는 ProductReviews, ReviewOrderSelect, InquiryEntry를 재사용한다. 문의의 날짜와 추가 글은 선택 데이터다. 종이 카탈로그 삽화와 확대본은 선택을 막고 텍스트 보기는 복사를 지원한다.

공개 카탈로그 및 후기 화면은 e351a31 기준이다. Code Reviewer가 WebKit의 Escape와 터치 선택 회귀를 재현했고, 수정 후 두 화면 폭에서 선택 순서와 포커스 복귀를 재검토해 배포 차단을 해제했다.

홈에서 BEST 상품은 공개 상품의 bestRank, BEST 리뷰는 src/data/bestReviewIds.json 순서로 진열한다. 카드 상품명·본문·작성자를 누르면 각각 상품 상세·해당 후기·작성자 기록으로 이동한다.

카탈로그 운영 변경은 Hosting과 Firestore 가격 규칙, products/paper-catalog의 price를 함께 반영한다. 판매 수량 99권까지 정확히 합산한다. 문의의 두 명사는 기존 law-script 글리프를 조합해 표시한다.

홈 헤더에는 상품 카테고리를 표시하고 BEST·전체 상품·BEST 리뷰는 본문에서 탐색한다.

가장 황홀한 식사(p-331c90a0)의 대표 사진은 public/images/products/most-ecstatic-meal.webp이다. 운영 상품이 같은 경로를 참조하며 이번 교체본은 로컬 미리보기에서 확인할 수 있다.
