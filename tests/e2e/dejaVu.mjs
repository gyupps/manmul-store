// '내일의 기억' 시간 착오 연출의 화면 흐름. run.mjs가 상품을 준비한 뒤 호출한다.
import { sleep } from './browser.mjs'

export async function dejaVuScenarios({ p, MEMORY, STAR, expect, scenario, logout, account, adminEmail }) {
  const CARD = '내일 본 상품'
  const META = '내일 다시 읽은 후기'
  const hasCard = () => p.js(`document.body.innerText.includes('${CARD}')`)
  const hasMeta = () => p.js(`document.body.innerText.includes('${META}')`)
  // 새로고침으로 탭 메모리를 비우고 시작한다.
  const fresh = async (hash = '#/products', height = 900) => {
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height, mobile: false, deviceScaleFactor: 1 })
    await p.go(hash)
    await p.reload()
  }
  const list = async () => {
    await p.wait(`!!document.querySelector('.card')`, '상품 목록')
    await sleep(300)
  }
  const openFromList = async (id = MEMORY) => {
    await list()
    await p.js(`document.querySelector('a.card[href="#/product/${id}"]').click()`)
    await p.wait(`!!document.querySelector('.reviews, main .empty')`, '상품 상세')
    await sleep(400)
  }
  const readReviews = async () => {
    await p.js(`document.querySelector('.reviews li').scrollIntoView({ block: 'center' })`)
    await sleep(500)
  }
  const back = async () => {
    await p.click('.back-link')
    await list()
  }
  const browserBack = async () => {
    await p.js('history.back()')
    await sleep(600)
  }

  await scenario('시간 착오: 후기를 본 뒤 목록 → 재방문 → 정상화', async () => {
    await fresh()
    await list()
    expect('최초 방문에는 없음', (await hasCard()) || (await hasMeta()), false)
    await openFromList()
    expect('첫 열람의 후기는 그대로', await hasMeta(), false)
    await readReviews()
    const original = await p.js(`document.querySelector('.reviews li').innerText`)
    await back()
    expect('돌아온 목록의 해당 카드에만 표시', await p.js(`[...document.querySelectorAll('.card')].filter((c) => c.innerText.includes('${CARD}')).map((c) => c.getAttribute('href')).join()`), `#/product/${MEMORY}`)
    await openFromList()
    expect('재방문 후기 메타에 표시', await p.js(`document.querySelector('.reviews li .sub').textContent.endsWith('2026-11-18 · ${META}')`), true)
    expect('후기 원문 유지', (await p.js(`document.querySelector('.reviews li').innerText`)).replace(` · ${META}`, ''), original)
    await readReviews()
    await sleep(500)
    expect('머무는 동안 유지', await hasMeta(), true)
    await back()
    expect('다음 목록은 정상', await hasCard(), false)
    await openFromList()
    await readReviews()
    expect('다음 상세는 정상', await hasMeta(), false)
    await back()
    expect('같은 탭에서 반복되지 않음', await hasCard(), false)
  })

  await scenario('시간 착오: 브라우저 뒤로 가기', async () => {
    await fresh()
    await openFromList()
    await readReviews()
    await browserBack()
    await list()
    expect('뒤로 가기로 돌아와도 표시', await hasCard(), true)
    await openFromList()
    expect('재방문 표시', await hasMeta(), true)
    await browserBack()
    await list()
    expect('다시 뒤로 가면 정상', await hasCard(), false)
    await p.js('history.forward()')
    await sleep(600)
    expect('앞으로 가도 정상', await hasMeta(), false)
  })

  await scenario('시간 착오: 후기가 처음부터 화면에 보이는 경우', async () => {
    await fresh('#/products', 4000)
    await openFromList()
    await back()
    expect('스크롤 없이도 본 것으로 처리', await hasCard(), true)
  })

  await scenario('시간 착오: 후기를 보지 않은 경우', async () => {
    await fresh('#/products', 500)
    await openFromList()
    expect('후기가 화면 밖', await p.js(`document.querySelector('.reviews li').getBoundingClientRect().top > innerHeight`), true)
    await back()
    expect('표시 없음', await hasCard(), false)
  })

  await scenario('시간 착오: 필터·정렬·홈·다른 상품에는 간섭 없음', async () => {
    await fresh()
    await list()
    await p.choose('.list-toolbar select', 'name')
    await p.click('.categories a', '코스모스')
    expect('필터·정렬만으로는 없음', await hasCard(), false)
    await openFromList(STAR)
    await readReviews()
    await back()
    expect('다른 상품 후기는 무관', await hasCard(), false)
    await openFromList()
    await readReviews()
    await p.go('#/')
    expect('홈에는 없음', await hasCard(), false)
    await p.go('#/products')
    await list()
    expect('홈을 거치면 표시 없음', await hasCard(), false)

    await openFromList()
    await readReviews()
    await back()
    expect('표시됨', await hasCard(), true)
    await p.choose('.list-toolbar select', 'price-asc')
    expect('정렬을 바꾸면 정상', await hasCard(), false)
    await openFromList()
    expect('정렬 뒤 재방문은 정상 후기', await hasMeta(), false)
  })

  await scenario('시간 착오: 바로 구매와 관리자 미리보기', async () => {
    await fresh()
    await openFromList()
    await readReviews()
    await p.click('main button', '바로 구매')
    await p.wait(`!!document.querySelector('.order-lines')`, '주문 확인')
    expect('주문 화면에는 없음', (await hasCard()) || (await hasMeta()), false)
    await p.go('#/products')
    await list()
    expect('주문 화면을 거치면 표시 없음', await hasCard(), false)

    await account(p, 'login', adminEmail)
    await p.go(`#/admin/edit/${MEMORY}`)
    await p.click('.admin-form button', '미리보기')
    await p.has('저장하지 않은 입력도 반영')
    await p.go('#/products')
    await list()
    expect('미리보기는 후기 열람이 아님', await hasCard(), false)
    await logout()
  })

  await scenario('시간 착오: 저장하지 않음', async () => {
    await fresh()
    const snapshot = () => p.js('JSON.stringify([localStorage, sessionStorage])')
    const before = await snapshot()
    await openFromList()
    await readReviews()
    await back()
    expect('표시됨', await hasCard(), true)
    expect('브라우저 저장소 변화 없음', await snapshot(), before)
    await p.reload()
    await list()
    expect('새로고침하면 초기화', await hasCard(), false)
    await p.send('Emulation.clearDeviceMetricsOverride')
  })
}
