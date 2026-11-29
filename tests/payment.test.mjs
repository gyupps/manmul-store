import assert from 'node:assert/strict'
import test from 'node:test'
import { exactLineAmount, storedAmount } from '../src/data/money.ts'
import { paymentMaterial } from '../src/story/payment.ts'

test('카탈로그 99권과 일반 상품의 혼합 주문을 한 원까지 저장한다', () => {
  const price = 2357111317232931
  assert.equal(storedAmount(exactLineAmount(price, 3)), price * 3)
  assert.equal(storedAmount(exactLineAmount(price, 99) + 6900n), '233354020406067069')
})

test('주문번호의 난수에 따라 소재를 고르고 같은 번호의 소재는 유지한다', () => {
  const ids = Array.from({ length: 20 }, (_, i) => 'MM-20261129-' + i.toString(16).padStart(8, '0'))
  const messages = ids.map(paymentMaterial)
  const allowed = ['(시간)으로', '(안구)로', '(성대)로', '(첫 기억)으로', '(외계어)로']
  assert.deepEqual(new Set(messages), new Set(allowed))
  assert.equal(messages[1], '(안구)로')
  assert.deepEqual(ids.map(paymentMaterial), messages)
})
