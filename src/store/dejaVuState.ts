// 시간 착오 연출의 상태 전이. import가 없는 순수 함수라 Node에서 바로 검사한다.
//
// idle    → 후기를 보면 seen
// seen    → 상세에서 곧바로 목록으로 가면 marked, 다른 곳으로 가면 idle
// marked → 목록에서 문구를 표시하면 remembered로 고정한다.

export type DejaVuState =
  | { phase: 'idle' }
  | { phase: 'seen'; reviewId: string }
  | { phase: 'marked' | 'remembered'; reviewId: string }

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
    return state.phase === 'marked' ? { ...state, phase: 'remembered' } : state
  }
  const { from, to } = event
  if (from === to) return state
  switch (state.phase) {
    case 'seen':
      return from.split('?')[0] === productPath && to.split('?')[0] === '/products'
        ? { phase: 'marked', reviewId: state.reviewId }
        : { phase: 'idle' }
    case 'marked':
      return initialState
    default:
      return state
  }
}
