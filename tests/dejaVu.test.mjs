// 시간 착오 연출의 상태 전이. 실행: node --test tests/dejaVu.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialState, transition } from '../src/store/dejaVuState.ts'

const P = '/product/tomorrows-memory'
const seen = { type: 'review-seen', reviewId: 'r2' }
const shown = { type: 'card-shown' }
const go = (from, to) => ({ type: 'navigate', from, to })
const run = (...events) => events.reduce((state, event) => transition(state, event, P), initialState)

test('처음 카드에 표시한 후기 ID는 상세 재방문과 다음 목록에서도 유지된다', () => {
  assert.equal(run(seen).phase, 'seen')
  assert.equal(run(seen, go(P, '/products')).phase, 'marked')
  assert.equal(run(seen, go(P, '/products'), shown, go('/products', P)).phase, 'remembered')
  const done = run(seen, go(P, '/products'), shown, go('/products', P), go(P, '/products'))
  assert.deepEqual(done, { phase: 'remembered', reviewId: 'r2' })
  assert.equal(transition(done, seen, P), done)
})

test('검색·분류가 있는 목록으로 돌아가도 진행한다', () => {
  assert.equal(run(seen, go(P, '/products?category=cosmos&q=a')).phase, 'marked')
})

test('후기를 보지 않으면 아무 일도 없다', () => {
  assert.equal(run(go('/', P), go(P, '/products'), go('/products', P)).phase, 'idle')
})

test('상세에서 목록이 아닌 곳으로 가면 취소한다', () => {
  for (const to of ['/', '/cart', '/checkout?buy=tomorrows-memory&quantity=1', '/product/gods-discard']) {
    assert.equal(run(seen, go(P, to), go(to, '/products')).phase, 'idle', to)
  }
})

test('표시된 문구는 필터·정렬·검색·다른 상품·홈 이동에도 남는다', () => {
  for (const to of ['/products?sort=name', '/products?category=food', '/products?q=x', '/product/gods-discard', '/']) {
    assert.equal(run(seen, go(P, '/products'), shown, go('/products', to)).phase, 'remembered', to)
  }
})

test('문구가 표시되지 않은 목록은 기회를 소모하지 않는다', () => {
  assert.equal(run(seen, go(P, '/products?q=x'), go('/products?q=x', '/')).phase, 'idle')
  assert.equal(run(seen, go(P, '/products?q=x'), go('/products?q=x', P)).phase, 'idle')
})

test('같은 이벤트가 반복돼도(재렌더·StrictMode) 상태가 바뀌지 않는다', () => {
  const marked = run(seen, seen, go(P, '/products'), shown)
  assert.equal(transition(marked, shown, P), marked)
  assert.equal(transition(marked, seen, P), marked)
  assert.equal(transition(marked, go('/products', '/products'), P), marked)
})
