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
| users/{uid}, cart | 기존과 동일 | 본인만 |
| users/{uid}/merges/{병합 id} | createdAt | 본인 생성·조회. 수정·삭제 불가 |
| users/{uid}/orders/{MM-날짜-8자리} | items[{productId, name, unitPrice, quantity}](1~7줄), totalQuantity, total, status(received), source(cart·buy·custom), createdAt | 본인 조회. 일반 주문은 이메일 인증 여부와 관계없이 본인 계정에 생성. custom은 로그인한 본인의 물리법칙 단일 상품 주문에 허용. 수정·삭제 불가 |
| products/{id} | name, price, categoryId, description, imagePath, visibility(draft·public·hidden), createdAt, updatedAt, 선택: summary, specs, recommendRank, popularRank, bestRank | 공개 상품은 누구나 읽기. 전체 읽기·쓰기는 관리자. 삭제 불가 |
| users/{uid}/preferences/loginAddress | address | 본인만 읽기·최초 생성. 지정 주소 4종만 허용. 문서가 없는 기존 회원은 UID 해시로 네 주소 중 하나를 고정 표시. |
| config/admin | uid | 해당 본인만 읽기. 콘솔에서만 작성 |

관리자는 config/admin의 uid와 같고 토큰의 email_verified가 true인 계정이다. 방문자 목록 조회는 visibility == 'public' 조건이 필요하다. 상품 id는 영문 소문자·숫자·-이며 후기·문의·장바구니가 이 id로 연결된다.

## 장바구니 일관성 (src/store/cart.ts)
- 로그인 병합: 대상 UID와 병합 ID를 먼저 고정하고, 서버의 수량 변경과 merges/{id} 기록을 한 트랜잭션에 저장한다. 현재 수량으로 성공 여부를 추측하지 않는다.
- 비회원 저장 값 `manmul-store:cart:v1`은 `{상품id: 수량, $merges?, $orders?}`다. 대기 중인 병합과 처리한 주문 ID를 수량과 같은 쓰기에 기록한다. 대기 중인 병합은 지정된 계정만 이어서 처리한다.
- 비회원 장바구니 변경·병합·주문은 같은 Web Lock으로 직렬화한다. 회원의 담기는 서버 increment를 쓴다.

## 가상 주문 (src/store/orders.ts)
- 비회원: localStorage `manmul-store:orders:v1`. 주문을 먼저 저장한 뒤 장바구니에서 뺀다. 중단되면 다음 실행 때 이어서 뺀다.
- 회원: 주문 생성과 장바구니 차감을 한 트랜잭션으로 처리한다.
- 주문 번호는 요청 전에 만들어 `manmul-store:checkout:v1`에 보관하고 저장이 확인될 때까지 재사용한다. 보관할 수 없으면 전송하지 않는다. 예약과 완료는 탭 간 잠금 안에서 하며, 완료 알림은 현재 계정이 주문 계정일 때만 보낸다.
- 후속 이야기 연결: 저장이 처음 확인되면 window에 `manmul:order-placed`(orderId, productIds) 이벤트를 한 번 보낸다(src/story/orderPlaced.ts). 지금은 듣는 쪽이 없다.
- 주문 기록은 가상 체험용이며 결제나 유료 권한의 증명이 아니다. 규칙은 가격을 상품 문서와 대조하지 않는다.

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
