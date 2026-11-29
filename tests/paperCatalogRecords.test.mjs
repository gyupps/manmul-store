import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { orderReviews } from '../src/data/reviewOrder.ts'
import { catalogPlates } from '../src/data/paperCatalog.ts'
import { catalogPencil, turnCatalogPage } from '../src/story/catalogPencil.ts'

const data = name => JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url), 'utf8'))
const inquiries = data('inquiries')
const catalogReviews = data('reviews').filter(review => review.productId === 'paper-catalog')
const fitting = inquiries.find(record => record.id === 'catalog-fitting')
const weight = inquiries.find(record => record.id === 'catalog-weight')
const welcome = data('notices').find(record => record.id === 'catalog-welcome')

test('종이 카탈로그 한 권만 이전 대상이며 기존 진열 순위에 참여하지 않는다', () => {
  const products = data('products').filter(product => product.id === 'paper-catalog' || product.name === '만물상점 종이 카탈로그')
  assert.equal(products.length, 1)
  assert.equal(products[0].name, '만물상점 종이 카탈로그')
  assert.equal(products[0].imagePath, data('productImages')['paper-catalog'])
  assert.equal(products[0].categoryId, 'tools')
  assert.equal(products[0].price, 2357111317232931)
  assert.equal(products[0].bestRank, undefined)
})

test('교정구 문의와 답변, 미답변 추가 문의가 같은 스레드에서 각각의 날짜를 갖는다', () => {
  assert.equal(fitting.question, '카탈로그에 나온 발음 교정구는 지금 안 파나요?')
  assert.equal(fitting.answer, '해당 상품은 판매가 종료되었습니다. 재입고 일정은 없습니다.')
  assert.equal(fitting.followUps.length, 1)
  const [post] = fitting.followUps
  assert.equal(post.authorId, fitting.authorId)
  assert.equal(post.displayName, fitting.displayName)
  assert.equal(post.body, '치과에갔더니정상이라고합니다,,,\n인륲.인류?.인류보여드렸는데.사람혀는 ' + '원래'.repeat(6) + '.하나하네요,,세세한.정보까진몰랐는데.드디어.연습할.수있겠어요,,,')
  assert.equal(post.answer, undefined)
  const days = (from, to) => (Date.parse(to) - Date.parse(from)) / 86400000
  assert.equal(days(fitting.date, fitting.answerDate), 1)
  assert.equal(days(fitting.answerDate, post.date), 6)
})

test('관련 식품 문의는 카탈로그 해당 면과 연결되고 공지는 후속 문의 다음에 게시된다', () => {
  assert.equal(weight.catalogWordPage, 31)
  assert.equal(weight.question, '원재료는 신선한가요? 그리고 옷이나 소지품들도 중량에 포함된건가요.')
  assert.equal(weight.answer, '표기 중량에는 의복과 소지품이 포함되지 않습니다.')
  assert.equal(welcome.title, '만물상점에 어서오세요')
  assert.equal(welcome.body, [
    '처음 방문하신 고객님께서는 상품 설명과 구매 후기를 함께 확인해 주세요. 판매가 종료된 상품의 후기도 보관하고 있습니다.',
    '구매 후기는 기본순·오래된순·최신순으로 정렬할 수 있습니다. 추가 후기가 있는 경우 최초 작성 내용과 함께 확인해 주세요.',
    '종이 카탈로그에는 현재 판매하지 않는 상품이 포함되어 있습니다. 카탈로그에만 수록된 상품은 주문을 도와드리기 어렵습니다.',
    '사용 그림과 신체 구조가 맞지 않는 상품은 사용 대상이 아닙니다. 그림에 맞추실 필요가 없습니다.',
    '상품 문의 시에는 상품명이나 해당 페이지를 첨부해 주세요.',
  ].join('\n\n'))
  assert.ok(welcome.date > fitting.followUps[0].date)
  assert.equal(catalogPlates.find(plate => plate.id === 'ration').folio, weight.catalogWordPage)
})

test('종자 면의 연필 획은 왕좌를 읽고 돌아왔을 때만 남으며 해제할 수 있다', () => {
  const read = (...pages) => pages.reduce(turnCatalogPage, 'unseen')
  assert.notEqual(read('throne', 'seed', 'seed'), 'marked')
  assert.notEqual(read('seed', 'mouth', 'seed'), 'marked')
  assert.equal(read('seed', 'mouth', 'throne', 'mouth', 'seed'), 'marked')
  const enabled = catalogPencil.enabled
  try {
    catalogPencil.enabled = false
    assert.equal(read('seed', 'throne', 'seed'), 'unseen')
  } finally {
    catalogPencil.enabled = enabled
  }
})

test('추가 후기는 같은 구매 기록에 속하고 정렬해도 원문·작성일 관계가 유지된다', () => {
  const record = catalogReviews.find(review => review.id === 'catalog-reading')
  assert.notEqual(record.displayName, fitting.displayName)
  assert.ok(record.date < record.followUp.date)
  assert.equal(record.followUp.body, '친구한테도 보여줬는데 이게 뭐냐며 짜증만 내더군요. 직접 설명해 주려고 했는데 몇번을 말해줘도 이해를 못하는군요. 어제까지는 알아들었는데. 저 혼자 보는 게 낫겠습니다.')
  assert.deepEqual(orderReviews(catalogReviews, 'default'), catalogReviews)
  assert.equal(orderReviews(catalogReviews, 'oldest')[0].id, 'catalog-paper-wrap')
  assert.equal(orderReviews(catalogReviews, 'newest')[0].id, 'catalog-reading')
})
