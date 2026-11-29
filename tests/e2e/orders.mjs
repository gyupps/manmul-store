// 가상 주문 화면 시나리오. run.mjs가 상품을 준비한 뒤 호출한다.
import { sleep } from './browser.mjs'

export async function orderScenarios(context) {
  const {
    p, visitor, main, STAR, MEMORY, expect, scenario, account, logout, add, cart, freshGuest, openMailLink,
    documents, asConsole,
  } = context

  // 콘솔에서 상품을 바꾸는 역할
  const value = (v) => (typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v })
  const patchProduct = (id, fields) => fetch(
    `${documents}/products/${id}?${Object.keys(fields).map((key) => `updateMask.fieldPaths=${key}`).join('&')}`,
    { method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, value(v)])) }) },
  )
  const createProduct = (id, name) => fetch(`${documents}/products/${id}`, {
    method: 'PATCH',
    headers: asConsole,
    body: JSON.stringify({ fields: {
      name: value(name), price: value(100), categoryId: value('tools'), description: value('설명'),
      imagePath: { nullValue: null }, visibility: value('public'),
      createdAt: { timestampValue: new Date().toISOString() }, updatedAt: { timestampValue: new Date().toISOString() },
    } }),
  })

  const watchEvents = (page = p) => page.js(`window.__placed = []; addEventListener('manmul:order-placed', (e) => __placed.push(e.detail)); true`)
  const placed = (page = p) => page.js('window.__placed?.length ?? 0')
  const openCheckout = async (page = p, hash = '#/checkout') => {
    await page.go('#/products')
    await page.go(hash)
    await page.wait(`[...document.querySelectorAll('main button')].some((b) => b.textContent === '주문 확정')`, '주문 확인 화면')
  }
  const confirm = (page = p) => page.click('main button', '주문 확정')
  const done = (page = p) => page.has('주문이 접수되었습니다')
  const orderIds = async (page = p) => {
    await page.go('#/products')
    await page.go('#/orders')
    await page.wait(`!!document.querySelector('.order-list, main .empty:not([role=status]), main [role=alert]')`, '주문 내역')
    return page.js(`[...document.querySelectorAll('.order-list a')].map((a) => a.textContent)`)
  }
  const orderCount = async (page = p) => (await orderIds(page)).length
  const text = (page = p) => page.mainText()
  // 보관 중인 주문 번호(IndexedDB)
  const reservedIds = () => p.js(`new Promise((ok) => { const open = indexedDB.open('manmul-store'); open.onsuccess = () => {
    const all = open.result.transaction('checkout').objectStore('checkout').getAll()
    all.onsuccess = () => { open.result.close(); ok(all.result) } } })`)
  // 이전 시나리오의 미완료 예약이 남아 있을 수 있어 새로 생긴 번호만 비교한다.
  const newReservations = async (before) => (await reservedIds()).filter((id) => !before.includes(id)).join()

  let members = 0
  const verifiedMember = async () => {
    const email = `buyer${++members}@example.com`
    await account(p, 'signup', email)
    await openMailLink(email)
    await p.click('main button', '인증 완료 확인')
    await p.has('이메일 인증: 완료')
    return email
  }
  // 로그아웃 상태 + 빈 브라우저 저장소 + 인증한 새 회원 + 장바구니에 별 2개
  const freshMember = async () => {
    await freshGuest()
    await p.js('localStorage.clear()')
    await p.reload()
    const email = await verifiedMember()
    await add(STAR, 2)
    await p.has('장바구니에 담았습니다')
    return email
  }

  await scenario('비회원 바로 구매: 장바구니 유지, 새로고침 후 내역', async () => {
    await freshGuest()
    await p.go(`#/product/${MEMORY}`)
    await p.type('input[name=quantity]', '3')
    await p.click('main button', '바로 구매')
    await p.wait(`!!document.querySelector('.order-lines')`, '주문 확인')
    const summary = await text()
    expect('상품명·단가·수량·합계 표시', ['내일의 기억', '34,000원 × 3개', '102,000원'].every((t) => summary.includes(t)), true)
    await watchEvents()
    await confirm()
    await done()
    expect('결제 문구 표시', /고객님의 소중한 \([가-힣 ]+\)(?:으)?로 결제되었습니다\./.test(await text()), true)
    expect('주문번호 표시', /MM-\d{8}-[0-9A-F]{8}/.test(await text()), true)
    expect('완료 사건 1번', await placed(), 1)
    expect('장바구니는 그대로', await cart(), 'star:2')
    await p.reload()
    expect('새로고침 후 내역 유지', await orderCount(), 1)
    await watchEvents()
    await p.click('.order-list a', 'MM-')
    await p.has('접수 완료')
    expect('내역 조회는 사건이 아님', await placed(), 0)
  })

  await scenario('비회원 장바구니 주문: 연속 클릭', async () => {
    await freshGuest()
    await openCheckout()
    await watchEvents()
    await p.js(`(() => { const b = [...document.querySelectorAll('main button')].find((e) => e.textContent === '주문 확정'); b.click(); b.click(); b.click() })()`)
    await done()
    await sleep(1000)
    expect('주문 1건', await orderCount(), 1)
    expect('완료 사건 1번', await placed(), 1)
    expect('주문한 항목만 비움', await cart(), '')
  })

  await scenario('비회원 저장 실패: 장바구니 보존 후 재시도', async () => {
    await freshGuest()
    await openCheckout()
    await p.js(`window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === 'manmul-store:orders:v1') throw new Error('quota'); return __set.call(this, key, v) }; true`)
    const before = await reservedIds().catch(() => [])
    await confirm()
    await p.has('주문을 저장하지 못했습니다')
    expect('장바구니 보존', await p.js(`localStorage.getItem('manmul-store:cart:v1')`), `{"${STAR}":2}`)
    const reserved = await newReservations(before)
    await p.js('Storage.prototype.setItem = __set; true')
    await confirm()
    await done()
    const ids = await orderIds()
    expect('같은 번호로 1건', ids.join(), reserved)
  })

  await scenario('비회원 주문 저장 뒤 장바구니 정리가 중단된 경우', async () => {
    await freshGuest()
    await openCheckout()
    await p.js(`window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === 'manmul-store:cart:v1') throw new Error('quota'); return __set.call(this, key, v) }; true`)
    await confirm()
    await done()
    expect('장바구니는 아직 남음', await p.js(`localStorage.getItem('manmul-store:cart:v1')`), `{"${STAR}":2}`)
    await p.reload()
    expect('다시 열면 정리됨', await cart(), '')
    expect('주문은 1건', await orderCount(), 1)
  })

  const addIn = async (tab, id, quantity) => {
    await tab.go('#/products')
    await tab.go(`#/product/${id}`)
    await tab.type('input[name=quantity]', String(quantity))
    await tab.click('main button', '장바구니 담기')
    await tab.has('장바구니에 담았습니다')
  }
  const removeIn = async (tab, name) => {
    await tab.go('#/products')
    await tab.go('#/cart')
    await tab.click(`.cart button[aria-label="${name} 삭제"]`)
    await sleep(1000)
  }
  const hasButton = (label) => p.js(`[...document.querySelectorAll('main button')].some((b) => b.textContent === '${label}')`)

  await scenario('비회원: 주문 중 다른 탭에서 장바구니 변경', async () => {
    await freshGuest()
    await openCheckout()
    const tab = await main.newTab()
    await addIn(tab, STAR, 1)
    await addIn(tab, MEMORY, 1)
    await p.has('주문 내용이 바뀌었습니다')
    expect('다시 확인하기 전에는 확정 버튼 없음', await hasButton('주문 확정'), false)
    expect('그동안 장바구니 보존', await p.js(`localStorage.getItem('manmul-store:cart:v1')`), `{"${STAR}":3,"${MEMORY}":1}`)
    await p.click('main button', '바뀐 내용 확인')
    await confirm()
    await done()
    expect('확인한 내용대로 주문', await p.js(`document.querySelectorAll('.order-lines li').length`), 2)
    await tab.send('Page.close')
  })

  await scenario('회원: 주문 중 다른 탭의 추가는 보존, 감소는 재확인', async () => {
    await freshMember()
    await openCheckout()
    const tab = await main.newTab()
    await addIn(tab, STAR, 1)
    await addIn(tab, MEMORY, 1)
    await confirm()
    await done()
    expect('화면의 수량만 주문', await p.js(`document.querySelector('.order-lines .sub').textContent.endsWith('× 2개')`), true)
    expect('늘어난 수량과 새 상품은 보존', await cart(), 'memory:1,star:1')

    await openCheckout()
    await removeIn(tab, '내일의 기억')
    await confirm()
    await p.has('장바구니의 수량이 바뀌었습니다')
    expect('줄어든 경우 주문 안 함', await orderCount(), 1)
    expect('남은 장바구니 유지', await cart(), 'star:1')
    await tab.send('Page.close')
    await logout()
  })

  await scenario('가격 변경·숨김은 재확인, 과거 주문은 당시 값 유지', async () => {
    await freshGuest()
    await openCheckout()
    await patchProduct(STAR, { price: 7000 })
    await confirm()
    await p.has('가격이나 판매 상태가 바뀌었습니다')
    await p.has('7,000원 × 2개')
    expect('확인 전에는 주문 없음', await p.js(`localStorage.getItem('manmul-store:orders:v1')`), null)
    expect('바뀐 가격은 다시 확인해야 함', await hasButton('주문 확정'), false)
    await p.click('main button', '바뀐 내용 확인')
    await confirm()
    await done()
    const [id] = await orderIds()

    await patchProduct(STAR, { price: 9999, name: '이름 바뀐 별' })
    await patchProduct(STAR, { visibility: 'hidden' })
    await p.go(`#/orders/${id}`)
    await p.reload()
    await p.has('7,000원 × 2개')
    expect('수정·숨김 뒤에도 당시 이름', (await text()).includes('미니 야광 별 스티커 · 24매'), true)
    await patchProduct(STAR, { price: 6900, name: '미니 야광 별 스티커 · 24매', visibility: 'public' })
    await p.reload()

    await freshGuest()
    await openCheckout()
    await patchProduct(STAR, { visibility: 'hidden' })
    await confirm()
    await p.has('주문할 수 있는 상품이 없습니다')
    expect('숨긴 상품은 주문 안 됨·장바구니 보존', await p.js(`localStorage.getItem('manmul-store:cart:v1')`), `{"${STAR}":2}`)
    await patchProduct(STAR, { visibility: 'public' })
  })

  await scenario('빈 주문·잘못된 수량·없는 상품', async () => {
    await freshGuest()
    await p.go('#/products')
    await p.go(`#/checkout?buy=${STAR}&quantity=0`)
    await p.has('수량은 1~99개')
    await p.go(`#/checkout?buy=${STAR}&quantity=100`)
    await p.has('수량은 1~99개')
    await p.go('#/checkout?buy=nothing&quantity=1')
    await p.has('주문할 수 있는 상품이 없습니다')
    await p.js('localStorage.clear()')
    await p.reload()
    await p.go('#/products')
    await p.go('#/checkout')
    await p.has('주문할 수 있는 상품이 없습니다')
    expect('주문 버튼 없음', (await text()).includes('주문 확정'), false)
  })

  await scenario('미인증 회원의 바로 구매와 장바구니 주문', async () => {
    await freshGuest()
    await account(p, 'signup', 'unverified-buyer@example.com')
    await p.has('이메일 인증: 미완료')
    await p.go(`#/product/${STAR}`)
    await p.click('main button', '바로 구매')
    await confirm()
    await done()
    expect('바로 구매 후 장바구니 유지', await cart(), 'star:2')
    await openCheckout()
    await confirm()
    await done()
    expect('장바구니 주문 후 비움', await cart(), '')
    expect('회원 주문 내역 두 건', await orderCount(), 2)
    await logout()
  })

  await scenario('회원 주문, 재로그인, 다른 계정·비로그인 격리', async () => {
    const email = await freshMember()
    await add(MEMORY, 1)
    await p.has('장바구니에 담았습니다')
    await openCheckout()
    await watchEvents()
    await confirm()
    await done()
    expect('완료 사건 1번', await placed(), 1)
    expect('장바구니 비움', await cart(), '')
    const [id] = await orderIds()
    await logout()
    expect('로그아웃 후 회원 주문 안 보임', await orderCount(), 0)
    await verifiedMember()
    expect('다른 회원에게 안 보임', await orderCount(), 0)
    await p.go(`#/orders/${id}`)
    await p.has('주문을 찾을 수 없습니다')
    await logout()
    await visitor.open(`#/orders/${id}`)
    await visitor.reload()
    await visitor.has('주문을 찾을 수 없습니다')
    await account(p, 'login', email)
    expect('재로그인 후 조회', (await orderIds()).join(), id)
    await logout()
  })

  await scenario('회원: 저장 후 응답 유실 + 새로고침', async () => {
    await freshMember()
    await openCheckout()
    await p.intercept('lose-response', '/orders/')
    await confirm()
    await p.waitHit()
    await sleep(1000)
    p.fault = null
    await p.reload()
    await p.intercept(null)
    await done()
    expect('주문 1건', await orderCount(), 1)
    expect('장바구니는 한 번만 차감', await cart(), '')
  })

  await scenario('회원: 응답 유실을 같은 화면에서 복구', async () => {
    await freshMember()
    await openCheckout()
    await watchEvents()
    await p.intercept('lose-response-fail', '/orders/')
    await confirm()
    await p.waitHit()
    await done()
    await p.intercept(null)
    expect('주문 1건', await orderCount(), 1)
    expect('완료 사건 1번', await placed(), 1)
  })

  await scenario('회원: 저장 실패 시 장바구니 보존, 같은 번호로 재시도', async () => {
    await freshMember()
    await openCheckout()
    await p.intercept('fail', '/orders/')
    const before = await reservedIds()
    await confirm()
    await p.has('주문을 저장하지 못했습니다')
    const reserved = await newReservations(before)
    expect('비회원 주문으로 바뀌지 않음', await p.js(`localStorage.getItem('manmul-store:orders:v1')`), null)
    await p.intercept(null)
    expect('장바구니 보존', await cart(), 'star:2')
    expect('주문 없음', await orderCount(), 0)
    await openCheckout()
    await confirm()
    await done()
    expect('같은 번호로 1건', (await orderIds()).join(), reserved)
  })

  await scenario('회원: 두 탭에서 같은 장바구니 주문', async () => {
    await freshMember()
    await openCheckout()
    const tab = await main.newTab()
    await openCheckout(tab)
    await Promise.all([confirm(), confirm(tab)])
    await done()
    await sleep(3000)
    expect('주문 1건', await orderCount(), 1)
    await tab.send('Page.close')
  })

  await scenario('회원: 처리 중 계정 전환', async () => {
    const email = await freshMember()
    await openCheckout()
    await p.intercept('hang', '/orders/')
    await confirm()
    await p.waitHit()
    p.fault = null // 이후 요청은 통과시키고 붙잡은 주문만 남긴다.
    await logout()
    await account(p, 'signup', 'switched@example.com')
    await p.release()
    await sleep(3000)
    expect('화면이 이전 주문으로 넘어가지 않음', await p.js('location.hash'), '#/account')
    expect('새 계정에 주문 없음', await orderCount(), 0)
    expect('새 계정에 비회원 주문도 생기지 않음', await p.js(`localStorage.getItem('manmul-store:orders:v1')`), null)
    await logout()
    await account(p, 'login', email)
    expect('원래 계정에 1건', await orderCount(), 1)
    await logout()
  })

  await scenario('회원: 최대 7종 주문과 초과 안내', async () => {
    const extra = ['x-one', 'x-two', 'x-three', 'x-four']
    for (const [index, id] of extra.entries()) await createProduct(id, `추가 ${index + 1}`)
    await freshMember()
    await p.reload()
    const seeded = [MEMORY, 'undiscovered-law', 'gods-discard']
    for (const id of [...seeded, ...extra.slice(0, 3)]) {
      await add(id, 1)
      await p.has('장바구니에 담았습니다')
    }
    await openCheckout()
    await confirm()
    await done()
    expect('7종 주문 저장', await p.js(`document.querySelectorAll('.order-lines li').length`), 7)
    expect('장바구니 비움', await cart(), '')
    for (const id of [STAR, ...seeded, ...extra]) {
      await add(id, 1)
      await p.has('장바구니에 담았습니다')
    }
    await openCheckout().catch(() => {})
    await p.has('7종까지')
    expect('8종은 확정 불가', await p.js(`[...document.querySelectorAll('main button')].find((b) => b.textContent === '주문 확정').disabled`), true)
    await logout()
    for (const id of extra) await patchProduct(id, { visibility: 'hidden' })
  })

  // ── 데이터 일관성 회귀 ─────────────────────────────
  const CART_KEY = 'manmul-store:cart:v1'
  const stored = () => p.js(`localStorage.getItem('${CART_KEY}')`)
  const failWrites = (condition) => p.js(`window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (${condition}) throw new Error('quota'); return __set.call(this, key, v) }; true`)
  const serverCart = async (uid, id, quantity) => fetch(`${documents}/users/${uid}/cart/${id}?updateMask.fieldPaths=quantity`, {
    method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: { quantity: { integerValue: String(quantity) } } }),
  })
  let mergers = 0
  const mergerEmail = () => `merger${++mergers}@example.com`

  await scenario('병합 응답 유실 뒤 다른 기기에서 수량 변경', async () => {
    await freshGuest()
    await p.intercept('lose-response')
    await account(p, 'signup', mergerEmail())
    await p.waitHit()
    await sleep(1000)
    const uid = JSON.parse(await stored()).$merges[0].uid
    await serverCart(uid, STAR, 3)
    p.fault = null
    await p.reload()
    await p.intercept(null)
    expect('다시 더하지 않음', await cart(), 'star:3')
    expect('기록 정리', await stored(), '{}')
    await logout()
  })

  await scenario('병합 저장 뒤 브라우저 정리 실패', async () => {
    await freshGuest()
    await failWrites(`key === '${CART_KEY}' && !v.includes('$merges')`)
    const email = mergerEmail()
    await account(p, 'signup', email)
    await p.go('#/cart')
    await p.has('옮기는 일을 마치지 못했습니다')
    expect('기록을 지우지 않음', (await stored()).includes('$merges'), true)
    await p.reload()
    expect('다시 시도해도 한 번만', await cart(), 'star:2')
    expect('기록 정리', await stored(), '{}')
    await logout()
  })

  await scenario('끝나지 않은 병합을 다른 계정이 가져가지 않음', async () => {
    await freshGuest()
    await p.intercept('fail')
    const first = mergerEmail()
    await account(p, 'signup', first)
    await p.go('#/cart')
    await p.has('옮기는 일을 마치지 못했습니다')
    await p.intercept(null)
    await logout()
    await account(p, 'signup', mergerEmail())
    expect('다른 계정에는 안 들어감', await cart(), '')
    await logout()
    await p.go('#/cart')
    await p.has('보관하고 있습니다')
    await account(p, 'login', first)
    expect('원래 계정에서 한 번만 완료', await cart(), 'star:2')
    await logout()
  })

  await scenario('회원: 담는 중에 주문해도 차감이 되돌아가지 않음', async () => {
    await freshMember()
    const tab = await main.newTab()
    await tab.go(`#/product/${STAR}`)
    await tab.type('input[name=quantity]', '1')
    await tab.intercept('hang')
    await tab.click('main button', '장바구니 담기')
    await tab.waitHit()
    await openCheckout()
    await confirm()
    await done()
    await tab.release()
    await tab.has('장바구니에 담았습니다')
    await p.reload()
    expect('주문 뒤 추가한 1개만 남음', await cart(), 'star:1')
    await add(STAR, 99)
    await p.has('장바구니에 담았습니다')
    expect('합이 99를 넘으면 99', await cart(), 'star:99')
    await tab.send('Page.close')
    await logout()
  })

  await scenario('비회원: 담기는 주문·병합과 같은 잠금을 기다림', async () => {
    await freshGuest()
    const tab = await main.newTab()
    await tab.go(`#/product/${STAR}`)
    await p.js(`navigator.locks.request('manmul-store:cart', () => new Promise((r) => { window.__unlock = r })); true`)
    await tab.click('main button', '장바구니 담기')
    await sleep(1000)
    expect('잠금 동안 쓰지 않음', await stored(), `{"${STAR}":2}`)
    await p.js('__unlock(); true')
    await tab.has('장바구니에 담았습니다')
    expect('잠금이 풀리면 반영', await stored(), `{"${STAR}":3}`)
    await tab.send('Page.close')
  })

  await scenario('비회원: 차감 표시를 못 지운 뒤 다시 담은 상품 보존', async () => {
    await freshGuest()
    await openCheckout()
    await failWrites(`key === 'manmul-store:orders:v1' && !v.includes('cartBefore')`)
    await confirm()
    await done()
    await add(STAR, 2)
    await p.has('장바구니에 담았습니다')
    const [id] = await orderIds()
    await p.go(`#/orders/${id}`)
    await p.has('접수 완료')
    expect('실패 중에도 새 상품 유지', await cart(), 'star:2')
    await p.reload()
    expect('다시 열어도 새 상품 유지', await cart(), 'star:2')
    expect('표시 정리', await stored(), `{"${STAR}":2}`)
  })

  const noReservation = async (label) => {
    await openCheckout(p, `#/checkout?buy=${STAR}&quantity=1`)
    await p.js(`window.__tx = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = () => { throw new Error('quota') }; true`)
    await confirm()
    await p.has('주문을 보내지 않았습니다')
    await p.js('IDBDatabase.prototype.transaction = __tx; true')
    expect(`${label}: 번호를 저장 못 하면 주문 없음`, await orderCount(), 0)
  }
  await scenario('주문 번호를 저장할 수 없으면 전송하지 않음', async () => {
    await freshMember()
    await noReservation('회원')
    await logout()
    await freshGuest()
    await noReservation('비회원')
  })

  const concurrentBuy = async (label) => {
    const hash = `#/checkout?buy=${STAR}&quantity=1`
    const tab = await main.newTab()
    await openCheckout(p, hash)
    await openCheckout(tab, hash)
    await watchEvents()
    await watchEvents(tab)
    // 두 탭을 기다림 없이 함께 누른다.
    const press = `[...document.querySelectorAll('main button')].find((b) => b.textContent === '주문 확정').click()`
    await Promise.all([p.js(press), tab.js(press)])
    await done()
    await done(tab)
    await sleep(1000)
    expect(`${label}: 주문 1건`, await orderCount(), 1)
    expect(`${label}: 완료 사건은 두 탭을 합쳐 1번`, (await placed()) + (await placed(tab)), 1)
    await tab.send('Page.close')
  }
  await scenario('두 탭에서 동시에 바로 구매', async () => {
    await freshMember()
    await concurrentBuy('회원')
    await logout()
    // 시점에 따라 달라지는 문제라 비회원은 여러 번 반복한다.
    for (let round = 1; round <= 5; round++) {
      await freshGuest()
      await p.js('localStorage.clear()')
      await p.reload()
      await concurrentBuy(`비회원 ${round}회`)
    }
  })

  await scenario('이전 계정의 주문 복구는 계정이 바뀌면 알리지 않음', async () => {
    const email = await freshMember()
    await openCheckout()
    await p.intercept('lose-response', '/orders/')
    await confirm()
    await p.waitHit()
    await sleep(1000)
    await p.intercept('read-hang', '/orders/')
    await p.reload()
    await p.waitHit()
    p.fault = null
    await watchEvents()
    await logout()
    await p.release()
    await sleep(2000)
    expect('계정이 바뀐 뒤에는 사건 없음', await placed(), 0)
    await account(p, 'login', email)
    await p.go('#/checkout')
    await done()
    expect('원래 계정이 돌아오면 1번', await placed(), 1)
    await logout()
  })
}
