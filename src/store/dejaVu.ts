// 첫 표시 전의 탐색은 탭 안에서만 추적한다. 표시된 후기 ID는 계정별로 보관한다.
import { useSyncExternalStore } from 'react'
import { dejaVu } from '../story/dejaVu'
import { initialState, transition, type DejaVuEvent } from './dejaVuState'
import { readMark, writeMark, useReadingRevision } from './readingHistory'
import { getSession, useSession } from './session'

const productPath = `/product/${dejaVu.productId}`
let state = initialState
let lastOwner = ''
const owner = () => getSession().user?.uid ?? 'guest'
const listeners = new Set<() => void>()

function dispatch(event: DejaVuEvent) {
  if (!getSession().ready) return
  if (owner() !== lastOwner) { state = initialState; lastOwner = owner() }
  if (readMark(lastOwner + '/memory')) return
  const next = transition(state, event, productPath)
  if (next === state) return
  state = next
  if (next.phase === 'remembered') writeMark(lastOwner + '/memory', next.reviewId)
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

export function useDejaVu() {
  const session = useSession()
  useReadingRevision()
  const pending = useSyncExternalStore(subscribe, () => state)
  const who = session.user?.uid ?? 'guest'
  const saved = session.ready && readMark(who + '/memory')
  if (saved) return { phase: 'remembered' as const, reviewId: saved }
  return session.ready && who === lastOwner ? pending : initialState
}

export const noteReviewSeen = (reviewId: string) => {
  // 화면을 벗어난 뒤 늦게 도착한 관찰 결과는 무시한다.
  if (window.location.hash.split('?')[0] === `#${productPath}`) dispatch({ type: 'review-seen', reviewId })
}

export const noteCardShown = () => dispatch({ type: 'card-shown' })
