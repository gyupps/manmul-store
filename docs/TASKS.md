# 작업 현황

상태: TODO / IN_PROGRESS / DONE / BLOCKED. 우선순위: P0(기반), P1(MVP), P2(확장).

| ID | 작업 | 우선순위 | 상태 | 담당 / 조건 |
| --- | --- | --- | --- | --- |
| INIT-01 | 환경 확인·Vite 초기화·기본 구조 | P0 | DONE | Codex 단독 |
| INIT-02 | 협업·제품·세계관·설계 문서 | P0 | DONE | Codex 단독 |
| INIT-03 | 빌드·개발 서버·JSON 확인·로컬 커밋 | P0 | DONE | QA_REPORT 참조. 이 문서를 포함한 초기 커밋으로 기록 |
| PLAN-01 | 사용자 콘텐츠와 디자인·데이터 계약 확정 | P0 | TODO | 사용자 + Coordinator |
| MVP-01 | 메인·목록·카테고리·검색·상세 | P1 | TODO | PLAN-01 이후 |
| MVP-02 | 전체 리뷰·BEST 10·Q&A·공지 | P1 | TODO | 선정 및 데이터 규칙 확정 후 |
| MVP-03 | 장바구니·가상 구매·주문 내역 | P1 | TODO | 가격·저장 규칙 확정 후 |
| STORY-01 | 이벤트·숨겨진 페이지·다중 엔딩 | P1 | TODO | 사용자 세계관 승인 후 |
| STORY-02 | 진행 저장·복원·초기화 | P1 | TODO | 상태 계약 확정 후 |
| QA-01 | 반응형·접근성·행동·분기·저장 검증 | P1 | TODO | 기능별 완료 시 |

## 다음 작업 시작 규칙
초기 커밋 이후 `git switch -c feat/작업명`으로 브랜치를 만든다. 병렬 Writer는 각자 worktree를 사용한다. 담당 파일을 정한 뒤 착수하며 Reviewer는 수정하지 않는다.
