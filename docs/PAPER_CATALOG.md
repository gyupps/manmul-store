# 종이 카탈로그 로컬 검토본

상품 ID는 `paper-catalog`이다. 도구 분류와 가격 8,000원은 검토용 시안이다. 구매 가능한 상품은 종이책 한 권이다. 기존 상품과 같은 상품 검색·상세 경로를 거치며, 로컬 상점에서도 상품 목록은 Firestore에서 읽는다.

## 실행

현재 PC의 주소는 http://127.0.0.1:5177/#/product/paper-catalog 이다. 홈에서 ‘종이 카탈로그’를 검색해도 열린다. 서버를 다시 띄우려면 프로젝트 루트의 첫 번째 PowerShell에서 Java 21과 Firebase CLI로 아래 명령을 실행한다.

```powershell
firebase emulators:start --only auth,firestore --project demo-manmul
```

이 PC에서 전역 명령을 사용할 수 없으면 기존 로컬 도구로 같은 명령을 실행한다.

```powershell
$env:JAVA_HOME = "$env:TEMP\manmul-paper-catalog-preview\runtime\jdk-21.0.13.1+2-jre"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$env:FIREBASE_EMULATORS_PATH = "$env:TEMP\manmul-emu8\cache"
$env:XDG_CONFIG_HOME = "$env:TEMP\manmul-emu8\config"
& "$env:TEMP\manmul-emu8\tools\node_modules\.bin\firebase.cmd" emulators:start --only auth,firestore --project demo-manmul
```

두 번째 창에서 `node scripts/previewPaperCatalog.mjs`를 실행한다. 누락된 샘플 상품만 추가하고 로컬 개발 서버를 연다. 이미 서버가 실행 중이고 빠진 레코드만 추가하려면 `--seed-only`를 붙인다.

## 독서 순서와 조정

| 위치 | 화면에서 확인할 내용 |
| --- | --- |
| 상품 상세 더보기 | 12·17·24·31·48면. 첫 면 미리보기 아래에서 펼친다. 48면은 주문 제작 문구 아래가 뜯겨 나갔다. |
| 확대 보기 | 이전·다음 면, 원본 크기와 폭 맞춤. 모바일에서는 확대된 종이를 가로·세로로 이동할 수 있다. 같은 공개 내용은 ‘카탈로그 텍스트로 보기’에서도 읽을 수 있다. |
| 12면 → 24면 → 12면 | 확대창에서 종자의 기록을 읽고 빈 왕좌를 거쳐 돌아오면 ‘어머니 이름을 불렀다’ 옆에 짧은 연필 획 세 개가 남는다. 다시 읽을 때 여백의 기록이 한 줄 더 진행된 듯한 효과다. 다른 면을 중간에 지나도 된다. 상세를 떠났다 돌아오거나 새로고침하면 초기화된다. |
| 상품 리뷰 | 얇은골판지는 손에 든 책과 상세 사진에서 마지막 장의 같은 자리가 뜯겨 있음을 확인한다. 연필깎이는 전화로 친구와 왕좌 그림 이야기를 한 뒤 다음 날 확정 원문의 추가 후기를 남긴다. 정렬 기준은 최초 후기 작성일이다. |
| 상품 문의 | 접은모서리의 교정구 문의는 10월 7일 → 8일 → 14일 순서다. 마지막 블록은 고객 글로 끝난다. 놋되의 중량 문의 옆에는 31면 품명이 같은 활자로 찍힌다. |
| 공지사항 | 2024-10-16 ‘만물상점에 어서오세요’. 14일 치과 관련 글 이후의 안내로 배치했다. 별도 수정 이력은 없다. |

능동 연출은 `src/story/catalogPencil.ts`의 `catalogPencil.enabled`로 개별 해제한다. 조건은 같은 파일의 `turnCatalogPage`, 실제 세 획은 `CatalogPlateImage.tsx`에서 수정한다. 48면의 찢어진 단면은 인쇄물의 고정된 구도다.

## 원고와 제작 파일

| 용도 | 위치 |
| --- | --- |
| 글자가 없는 원본 | `art/paper-catalog/plates-original.png`은 3×2 원화다. 앞줄은 종자·교정구 초안·왕좌, 뒷줄은 식품·상점·표지다. 17면의 최종 원화 `mouth-original.png`에는 빈 황동 받침 두 개와 고리·조절 나사가 달린 교정구만 그렸다. |
| 서비스용 이미지 | `public/images/catalog/`의 삽화 WebP 5개와 표지 WebP. 표지의 두 줄은 `art/paper-catalog/cover.svg`에서 원화 위에 별도 조판한다. |
| 면별 원고 | `src/data/paperCatalog.ts`. 사용법, 여백에 남긴 실사용 기록, 공개된 부분의 텍스트 보기를 관리한다. 48면은 주문 제작 문구까지만 원고가 있다. |
| 조판·서체 | `src/components/catalogLayout.ts`의 600×820 좌표가 삽화, 간판, 본문과 찢긴 종이 가장자리에 공통으로 쓰인다. `CatalogPlateImage.tsx`가 순서대로 합성한다. `src/styles/paperCatalog.css`에서 인쇄 활자는 바탕 계열, 장례용 종자 필기는 나눔손글씨 펜, 발음 교정구는 개구, 빈 왕좌는 나눔손글씨 붓, 식료품은 하이멜로디를 쓴다. 간판은 도현체다. Fontsource 5.3.0의 WOFF2와 원저작자 OFL은 public/fonts/catalog에 있다. 문구 변경 시 catalogFonts.css의 unicode-range와 해당 글리프 파일도 함께 확인한다. |
| 식품 품명 | `src/components/CatalogWord.tsx`의 글리프 순서 9·2·14·6·11·3은 이번에 만든 표기다. 획 원본은 기존 `public/images/story/law-script.svg`에 있다. 카탈로그·텍스트 보기·문의가 같은 컴포넌트를 사용한다. |
| 상품·후기·문의·공지 | `src/data/{products,productImages,reviews,inquiries,notices}.json`. 추가 후기는 최초 구매 기록에 속한다. 추가 문의는 최초 문의자 식별자와 날짜를 가진 별도 레코드다. |
| 화면 연결 | `src/pages/{DetailPage,ReviewPages}.tsx`, `src/components/{PaperCatalogReader,InquiryEntry,InquiryThread,ReviewList}.tsx`, `src/styles/inquiryThread.css`, `src/types.ts` |
| 합성 결과 | `art/paper-catalog/preview/`의 개별 5면 PNG, `catalog.png` 전체 모습, `mobile.png` 상세와 `mobile-viewer.png` 모바일 뷰어. |
| 검증 | `node --test tests/paperCatalogRecords.test.mjs`. 확정 본문, 작성자·날짜·답변 순서, 정렬, 효과 발동과 개별 비활성화를 검사한다. 기존 관리자 상품 가져오기 화면 검사는 `tests/e2e/run.mjs`에서 현재 이전 대상 수를 사용한다. |
