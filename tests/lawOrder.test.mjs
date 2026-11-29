// 커스텀 주문 연출 기록과 지정 문구. 실행: node --test tests/lawOrder.test.mjs
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { documentLanguage, lawRecord, markShown, recordLanguage, saveCustomOrder } from '../src/store/lawOrderMarks.ts'
import { lawOrder, parseCount } from '../src/story/lawOrder.ts'

const VALUES = [1, 1000, 7, 8, 9]
const lawMark = (owner, id) => lawRecord(owner, id)?.mark ?? null
const markCustomOrder = (owner, id) => saveCustomOrder(owner, id, VALUES)

let data = {}
let full = false
globalThis.localStorage = {
  getItem: (key) => data[key] ?? null,
  setItem: (key, value) => { if (full) throw new Error('quota'); data[key] = value },
}
beforeEach(() => { data = {}; full = false })

test('문서 언어는 고객별로 해금되며 다른 결말을 봐도 첫 열람 표시를 되돌리지 않는다', () => {
  recordLanguage(null, 'added')
  assert.equal(documentLanguage(null), 'new')
  assert.equal(documentLanguage('alice'), null)
  recordLanguage(null, 'read')
  recordLanguage(null, 'added')
  assert.equal(documentLanguage(null), 'read')
  recordLanguage('alice', 'added')
  assert.equal(documentLanguage('alice'), 'new')
})

test('표시한 주문만 커스텀 주문이며 한 번 본 기록은 되돌아가지 않는다', () => {
  assert.equal(lawMark(null, 'A'), null)
  markCustomOrder(null, 'A')
  assert.equal(lawMark(null, 'A'), 'new')
  markShown(null, 'A')
  markCustomOrder(null, 'A')
  assert.equal(lawMark(null, 'A'), 'seen')
})

test('소유자와 주문 번호가 다르면 섞이지 않는다', () => {
  markCustomOrder('alice', 'A')
  assert.equal(lawMark(null, 'A'), null)
  assert.equal(lawMark('bob', 'A'), null)
  assert.equal(lawMark('alice', 'B'), null)
  markShown('bob', 'A')
  assert.equal(lawMark('bob', 'A'), null)
  assert.equal(lawMark('alice', 'A'), 'new')
})

test('주문마다 다른 키에만 써서 다른 탭의 기록을 덮어쓰지 않는다', () => {
  const writes = []
  const original = globalThis.localStorage.setItem
  globalThis.localStorage.setItem = (key, value) => { writes.push(key); original(key, value) }
  try {
    markCustomOrder('alice', 'A')
    // 다른 탭이 그사이 다른 주문을 기록한 상황
    data['manmul-store:law-order:v1:alice|B'] = 'new'
    markShown('alice', 'A')
  } finally {
    globalThis.localStorage.setItem = original
  }
  assert.deepEqual(writes, ['manmul-store:law-order:v1:alice|A', 'manmul-store:law-order:v1:alice|A'])
  assert.equal(lawMark('alice', 'A'), 'seen')
  assert.equal(lawMark('alice', 'B'), 'new')
})

test('입력 사양은 주문별로 저장하고 본 뒤에도 유지한다', () => {
  saveCustomOrder(null, 'A', VALUES)
  saveCustomOrder(null, 'B', [2, 3, 4, 5, 6])
  markShown(null, 'A')
  assert.deepEqual(lawRecord(null, 'A'), { mark: 'seen', values: VALUES })
  assert.deepEqual(lawRecord(null, 'B'), { mark: 'new', values: [2, 3, 4, 5, 6] })
  saveCustomOrder(null, 'A', [9, 9, 9, 9, 9])
  assert.equal(lawRecord(null, 'A').mark, 'seen')
})

test('입력 기능이 없던 주문은 기존 값(적용 지연 0 포함)으로 보여 준다', () => {
  data['manmul-store:law-order:v1:guest|OLD'] = 'new'
  assert.deepEqual(lawRecord(null, 'OLD'), { mark: 'new', values: null })
  markShown(null, 'OLD')
  assert.deepEqual(lawRecord(null, 'OLD'), { mark: 'seen', values: null })
  assert.deepEqual(lawOrder.specs.map((spec) => spec.previous), [21, 30, 4, 0, 18])
})

test('사양을 저장하지 못하면 예외를 던지고, 본 기록 실패와 깨진 값은 넘어간다', () => {
  saveCustomOrder(null, 'A', VALUES)
  full = true
  assert.throws(() => saveCustomOrder(null, 'B', VALUES))
  assert.doesNotThrow(() => markShown(null, 'A'))
  full = false
  data['manmul-store:law-order:v1:guest|A'] = '{'
  assert.equal(lawRecord(null, 'A'), null)
})

test('저장 기록의 값은 길이 5, 1~1000 정수일 때만 인정한다', () => {
  const key = 'manmul-store:law-order:v1:guest|X'
  const bad = [[1, 2, 3, 4], [1, 2, 3, 4, 5, 6], [0, 2, 3, 4, 5], [1, 2, 3, 4, 1001], [1.5, 2, 3, 4, 5], ['1', 2, 3, 4, 5], [], null, 'x']
  for (const values of bad) {
    data[key] = JSON.stringify({ mark: 'new', values })
    assert.equal(lawRecord(null, 'X'), null, JSON.stringify(values))
    assert.throws(() => saveCustomOrder(null, 'Y', values))
  }
  data[key] = JSON.stringify({ mark: 'new', values: [1, 2, 3, 4, 1000] })
  assert.deepEqual(lawRecord(null, 'X').values, [1, 2, 3, 4, 1000])
  assert.deepEqual([lawOrder.specs.length, lawOrder.specMin, lawOrder.specMax], [5, 1, 1000])
})

test('1~1000 정수만 받는다', () => {
  for (const text of ['1', '1000', ' 42 ']) assert.equal(parseCount(text, 1, 1000), Number(text))
  for (const text of ['', ' ', '0', '1001', '-1', '1.5', '1,000', '1e3', 'abc']) assert.equal(parseCount(text, 1, 1000), null, text)
  assert.equal(parseCount('99', 1, 99), 99)
  assert.equal(parseCount('100', 1, 99), null)
})

test('지정된 안내 문장은 원문 그대로다', () => {
  assert.equal(lawOrder.fixedMessage, '표기 오류가 발견되어 수정하였습니다. 고객님 지역에서 사용하는 언어로 변경되었습니다.')
  assert.equal(lawOrder.addedMessage, '「지구」 언어가 추가되었습니다.')
  assert.equal(lawOrder.productId, 'undiscovered-law')
})
