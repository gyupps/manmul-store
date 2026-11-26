# 시스템 설계

## 현재 구성
React + TypeScript + Vite 단일 프런트엔드. 자체 백엔드와 결제는 없다. 회원 인증, 회원 장바구니, 상품은 Firebase(src/firebase.ts, src/store, firestore.rules)를 사용한다. App은 해시 주소로 홈페이지와 상품 탐색 화면을 연결한다.

공통 브랜드 설정은 `src/brand.ts`에 둔다. App과 Vite의 HTML 변환이 같은 설정을 읽어 화면·제목·설명 메타데이터를 생성한다. 프로젝트 식별자는 package.json과 package-lock.json에도 동일하게 유지한다.

## 디렉터리 경계
- components: 재사용 UI. pages: 화면 단위 UI.
- data: 분류·리뷰·공지·문답 JSON. products.json은 Firestore 최초 이전용 원본이다.
- store: session.ts(이메일 인증·관리자 여부), catalog.ts(공개 상품), adminProducts.ts(관리자 저장·이전).
- story/events.ts: 이벤트 정의. triggers.ts: 조건 정의. endings.ts: 엔딩 정의. 현재 빈 레지스트리만 제공한다.
- store: cart.ts는 로그인 상태와 장바구니(비회원 localStorage, 회원 Firestore). 주문과 스토리 진행 저장은 미구현.
- styles: 공통 스타일. public/images/products 및 banners: 사용자가 추가할 정적 이미지.
- tests: Firestore 규칙 테스트와 e2e/(에뮬레이터 화면 흐름 테스트).

## Firestore 데이터
| 경로 | 필드 | 접근 |
| --- | --- | --- |
| users/{uid}, cart, orders | 기존과 동일 | 본인만 |
| products/{id} | name, price, categoryId, description, imagePath, visibility(draft·public·hidden), createdAt, updatedAt, 선택: summary, specs, recommendRank, popularRank, bestRank | 공개 상품은 누구나 읽기. 전체 읽기·쓰기는 관리자. 삭제 불가 |
| config/admin | uid | 해당 본인만 읽기. 콘솔에서만 작성 |

관리자는 config/admin의 uid와 같고 토큰의 email_verified가 true인 계정이다. 방문자 목록 조회는 visibility == 'public' 조건이 필요하다. 상품 id는 영문 소문자·숫자·-이며 후기·문의·장바구니가 이 id로 연결된다.

## 향후 데이터 계약 초안 (확정 전)
| 데이터 | 후보 필드 | 상태 |
| --- | --- | --- |
| 상품 | id, name, categoryId, description, imagePath, price | TBD |
| 리뷰 | id, productId, displayName, body, bestRank | TBD |
| 공지 | id, title, body | TBD |
| Q&A | id, productId(선택), question, answer | TBD |

ID 연결·필수 필드·정렬 기준·가격 단위·날짜 표현은 콘텐츠 승인 후 확정한다. displayName은 창작 인물용이며 실제 개인정보를 수집하지 않는다.
이미지 경로는 public 기준 `/images/products/파일명` 형태를 권장한다. 승인된 스키마에 맞춰 JSON 항목을 추가하면 UI가 읽는 구조로 개발한다.

## 스토리와 상태 설계 방향
UI 행동 → trigger 평가 → event 처리 → 진행 상태 갱신 → ending 평가 경계를 유지한다. 구체적인 조건, 중복 실행 정책, 숨겨진 경로는 TBD.
스토리 진행과 장바구니·주문은 구분하고 localStorage 기반 저장을 검토한다. 저장 키·스키마 버전·마이그레이션·초기화 범위는 TBD. 저장은 이 브라우저에만 적용되고 기기 간 동기화는 제공하지 않는 방향이다.

## 확장 시 결정
라우터, 상태관리 라이브러리, 테스트 도구는 필요가 확정되면 선택한다. 현재 불필요한 런타임 의존성을 추가하지 않는다. 사용자에게 전달하는 프런트엔드 소스의 숨겨진 설정은 보안상 비밀로 취급할 수 없다.
