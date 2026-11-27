// 시간 착오 연출의 상태 전이. import가 없는 순수 함수라 Node에서 바로 검사한다.
//
// idle    → 후기를 보면 seen
// seen    → 상세에서 곧바로 목록으로 가면 marked, 다른 곳으로 가면 idle
// marked  → 목록에서 그 상품을 다시 열면 revisit, 그 밖의 이동(필터·정렬 포함)은 끝
// revisit → 어디로든 이동하면 done (이 탭에서는 다시 일어나지 않는다)

export type DejaVuState =
  | { phase: 'idle' }
  | { phase: 'seen'; reviewId: string }
  /** shown: 목록에 문구가 실제로 표시됐는지 */
  | { phase: 'marked'; reviewId: string; shown: boolean }
  | { phase: 'revisit'; reviewId: string }
  | { phase: 'done' }

export type DejaVuEvent =
  | { type: 'review-seen'; reviewId: string }
  | { type: 'card-shown' }
  | { type: 'navigate'; from: string; to: string }

export const initialState: DejaVuState = { phase: 'idle' }

export function transition(state: DejaVuState, event: DejaVuEvent, productPath: string): DejaVuState {
  if (event.type === 'review-seen') {
    return state.phase === 'idle' ? { phase: 'seen', reviewId: event.reviewId } : state
  }
  if (event.type === 'card-shown') {
    return state.phase === 'marked' && !state.shown ? { ...state, shown: true } : state
  }
  const { from, to } = event
  if (from === to) return state
  switch (state.phase) {
    case 'seen':
      return from.split('?')[0] === productPath && to.split('?')[0] === '/products'
        ? { phase: 'marked', reviewId: state.reviewId, shown: false }
        : { phase: 'idle' }
    case 'marked':
      if (to === productPath && state.shown) return { phase: 'revisit', reviewId: state.reviewId }
      // 문구를 한 번도 보지 못했다면 없던 일로 한다.
      return state.shown ? { phase: 'done' } : { phase: 'idle' }
    case 'revisit':
      return { phase: 'done' }
    default:
      return state
  }
}
