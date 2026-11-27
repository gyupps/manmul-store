// 연출의 진행 상태. 이 탭의 메모리에만 두며 저장하거나 보내지 않는다(새로고침하면 처음부터).
import { useSyncExternalStore } from 'react'
import { dejaVu } from '../story/dejaVu'
import { initialState, transition, type DejaVuEvent } from './dejaVuState'

const productPath = `/product/${dejaVu.productId}`
let state = initialState
const listeners = new Set<() => void>()

function dispatch(event: DejaVuEvent) {
  const next = transition(state, event, productPath)
  if (next === state) return
  state = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const route = (url: string) => new URL(url).hash.slice(1) || '/'

// 링크와 뒤로 가기를 모두 주소 변화로 본다. 화면이 다시 그려지는 것과는 무관하다.
window.addEventListener('hashchange', (event) => {
  dispatch({ type: 'navigate', from: route(event.oldURL), to: route(event.newURL) })
})

export const useDejaVu = () => useSyncExternalStore(subscribe, () => state)

export const noteReviewSeen = (reviewId: string) => {
  // 화면을 벗어난 뒤 늦게 도착한 관찰 결과는 무시한다.
  if (window.location.hash === `#${productPath}`) dispatch({ type: 'review-seen', reviewId })
}

export const noteCardShown = () => dispatch({ type: 'card-shown' })
