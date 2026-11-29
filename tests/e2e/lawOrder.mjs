// 커스텀 주문의 입력과 연출 화면 흐름. run.mjs가 상품을 준비한 뒤 호출한다.
// 연출은 실제 시간(약 31초)으로 재생하며 단계 길이를 측정한다.
import { sleep } from './browser.mjs'

export async function lawOrderScenarios({ p, main, MEMORY, expect, scenario, logout, account, openMailLink, add, documents, asConsole }) {
  const LAW = 'undiscovered-law'
  const FIXED = '표기 오류가 발견되어 수정하였습니다. 고객님 지역에서 사용하는 언어로 변경되었습니다.'
  const ADDED = '「지구」 언어가 추가되었습니다.'
  const SPECS = ['1', '1000', '7', '8', '9']
  const phase = () => p.js(`document.querySelector('.law-panel')?.dataset.phase ?? 'none'`)
  const waitPhase = (name) => p.wait(`document.querySelector('.law-panel')?.dataset.phase === '${name}'`, `연출 ${name}`)
  const effectShown = () => p.js(`!!document.querySelector('.law-grow, .law-overflow, .law-message p, .law-toast p, .law-summary, .alien')`)
  const text = () => p.mainText()
  const sheetRows = () => p.js(`[...document.querySelectorAll('.law-sheet dd')].map((dd) => dd.firstChild.textContent.trim()).join()`)
  const freshGuest = async (width = 390, height = 844) => {
    await p.send('Emulation.setDeviceMetricsOverride', { width, height, mobile: width < 700, deviceScaleFactor: 1 })
    await p.go('#/account')
    await p.wait(`!!document.querySelector('input[name=email], main .actions')`, '계정')
    if (!(await p.js(`!!document.querySelector('input[name=email]')`))) await logout()
    await p.js('localStorage.clear()')
    await p.reload()
  }
  let sequence = 0
  let uid
  const fresh = async (width, height) => {
    await freshGuest(width, height)
    const email = `law-spec-${++sequence}@example.com`
    await account(p, 'signup', email)
    await openMailLink(email)
    await p.click('main button', '인증 완료 확인')
    await p.has('이메일 인증: 완료')
    await p.go('#/admin')
    await p.wait("!!document.querySelector('main code')", '회원 UID')
    uid = await p.js("document.querySelector('main code').textContent")
  }
  const fill = async (specs, page = p) => {
    for (const [index, value] of specs.entries()) await page.type(`#law-spec-${index}`, value)
  }
  // 입력칸 비우기까지 반영하려면 값을 직접 바꾸고 input 이벤트를 보낸다.
  const setValue = (selector, value) => p.js(`(() => { const e = document.querySelector('${selector}')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(value)})
    e.dispatchEvent(new Event('input', { bubbles: true })) })()`)
  const startCheckout = async (quantity = 1, page = p) => {
    await page.go('#/products')
    await page.go(`#/checkout?buy=${LAW}&quantity=${quantity}&custom=1`)
    await page.wait(`!!document.querySelector('#law-spec-0')`, '사양 입력')
  }
  const confirm = (page = p) => page.click('main button', '주문 확정')
  const completedId = async () => {
    await p.has('주문이 접수되었습니다')
    return p.js(`location.hash.slice('#/orders/'.length).split('?')[0]`)
  }
  const order = async (quantity = 1, specs = SPECS) => {
    await startCheckout(quantity)
    await fill(specs)
    await confirm()
    return completedId()
  }
  const stored = (id) => p.js(`JSON.parse(localStorage.getItem('manmul-store:law-order:v1:${uid}|${id}'))`)
  const openFromHistory = async (id) => {
    await p.go('#/orders')
    await p.click('.order-list a', id)
    await p.has('접수 완료')
  }
  const memberOrders = async () => {
    const res = await fetch(`${documents}/users/${uid}/orders`, { headers: asConsole })
    if (!res.ok) throw new Error(`회원 주문 조회 실패 ${res.status}`)
    return (await res.json()).documents ?? []
  }
  const orderCount = async () => (await memberOrders()).length

  await scenario('커스텀 주문: 비회원 차단 및 미인증 회원 접수', async () => {
    await freshGuest()
    await p.go(`#/product/${LAW}`)
    await p.has('커스텀 주문')
    expect('비회원 버튼 비활성', await p.js(`[...document.querySelectorAll('main button')].find(b=>b.textContent==='커스텀 주문').disabled`), true)
    await p.go(`#/checkout?buy=${LAW}&custom=1`)
    await p.has('회원 로그인 후 이용')
    await account(p, 'signup', 'law-unverified@example.com')
    await p.has('이메일 인증: 미완료')
    await p.go(`#/product/${LAW}`)
    await p.click('main button', '커스텀 주문')
    await fill(SPECS)
    await confirm()
    const id = await completedId()
    await openFromHistory(id)
    expect('미인증 회원의 접수된 사양서', await sheetRows(), `${SPECS.join()},1`)
  })

  await scenario('일반 주문 문서 언어는 결말 뒤 처음 한 번 발광', async () => {
    await fresh(320, 720)
    await p.go(`#/checkout?buy=${MEMORY}&quantity=1`)
    await confirm()
    const normal = await completedId()
    await openFromHistory(normal)
    expect('첫 일반 주문에는 언어 없음', (await text()).includes('문서 언어'), false)
    const interrupted = await order()
    await openFromHistory(interrupted)
    await waitPhase('alien')
    await openFromHistory(normal)
    expect('중도 이탈 뒤 언어 없음', (await text()).includes('문서 언어'), false)
    const completed = await order()
    await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await openFromHistory(completed)
    await p.has(ADDED)
    await openFromHistory(normal)
    expect('지구 값만 강조', await p.js(`document.querySelector('.language-arrived')?.textContent`), '지구')
    await p.reload()
    await p.has('문서 언어')
    expect('재열람하면 값만 유지', await p.js(`!document.querySelector('.language-arrived') && document.querySelector('.specs').innerText.includes('지구')`), true)
    await p.send('Emulation.setEmulatedMedia', { features: [] })
  })

  await scenario('커스텀 주문: 상세에서 선택, 다섯 항목과 수량 입력', async () => {
    await fresh()
    await p.go(`#/product/${MEMORY}`)
    await p.has('바로 구매')
    expect('다른 상품에는 선택 없음', (await text()).includes('커스텀 주문'), false)
    await p.go(`#/product/${LAW}`)
    await p.type('input[name=quantity]', '3')
    await p.click('main button', '커스텀 주문')
    await p.wait(`!!document.querySelector('#law-spec-0')`, '사양 입력')
    expect('사양서·제목·입력칸·확정 버튼의 검은 배경', await p.js(`['fieldset.law-sheet', '.law-sheet legend', '#law-spec-0', '.custom-checkout .primary'].every(s => getComputedStyle(document.querySelector(s)).backgroundColor === 'rgb(5, 5, 5)')`), true)
    expect('입력칸 6개, 수량은 이어받음', await p.js(`[...document.querySelectorAll('.law-field input')].map((i) => i.value).join('|')`), '|||||3')
    expect('한국어 단위', await p.js(`[...document.querySelectorAll('.law-field span')].map((s) => s.textContent).join()`), '센티미터,센티미터,그램,초,도,개')
    await p.go(`#/checkout?buy=${MEMORY}&quantity=1&custom=1`)
    await p.has('내일의 기억')
    expect('주소를 바꿔도 다른 상품은 일반 주문', await p.js(`!!document.querySelector('.law-field')`), false)
  })

  await scenario('커스텀 주문: 빈값·소수·범위 검증', async () => {
    await fresh()
    await startCheckout(1)
    await confirm()
    await p.has('빈칸이나 범위를 벗어난 값')
    expect('빈 상태에서는 주문 없음', await orderCount(), 0)
    expect('빈칸 5곳 표시', await p.js(`document.querySelectorAll('.law-field input[aria-invalid=true]').length`), 5)
    await fill(['5', '5', '5', '5', '5'])
    for (const bad of ['', '0', '1001', '1.5', '-3', 'abc']) {
      await setValue('#law-spec-2', bad)
      await confirm()
      await sleep(200)
      expect(`잘못된 사양 ‘${bad}’ 거부`, await p.js(`document.querySelector('#law-spec-2').getAttribute('aria-invalid') === 'true' && location.hash.startsWith('#/checkout')`), true)
    }
    await setValue('#law-spec-2', '5')
    for (const bad of ['', '0', '100', '2.5']) {
      await setValue('#law-quantity', bad)
      await confirm()
      await sleep(200)
      expect(`잘못된 수량 ‘${bad}’ 거부`, await p.js(`document.querySelector('#law-quantity').getAttribute('aria-invalid') === 'true' && !document.querySelector('.order-lines')`), true)
    }
    expect('검증 실패 동안 주문 없음', await orderCount(), 0)
  })

  await scenario('커스텀 주문: 확인 화면의 수량 변경과 저장값 일치', async () => {
    await fresh()
    await startCheckout(1)
    await fill(SPECS)
    await setValue('#law-quantity', '99')
    await p.has('20,988,000원')
    expect('수량을 바꿔도 재확인 요구 없음', (await text()).includes('주문 내용이 바뀌었습니다'), false)
    await setValue('#law-quantity', '4')
    await p.has('848,000원')
    await confirm()
    const id = await completedId()
    const { items, totalQuantity, total } = (await memberOrders())[0].fields
    expect('저장된 주문 수량·금액', [items.arrayValue.values[0].mapValue.fields.quantity.integerValue, totalQuantity.integerValue, total.integerValue].join(), '4,4,848000')
    expect('저장된 사양', (await stored(id)).values.join(), SPECS.join())
    await openFromHistory(id)
    expect('재열람 사양서에 입력값', await sheetRows(), `${SPECS.join()},4`)
  })

  await scenario('커스텀 주문: 주문별 사양 분리', async () => {
    await fresh()
    const first = await order(1, ['11', '12', '13', '14', '15'])
    const second = await order(2, ['21', '22', '23', '24', '25'])
    await openFromHistory(first)
    expect('첫 주문의 값', await sheetRows(), '11,12,13,14,15,1')
    await openFromHistory(second)
    expect('둘째 주문의 값', await sheetRows(), '21,22,23,24,25,2')
  })

  await scenario('커스텀 주문: 전체 연출의 순서·길이·화면 덮기', async () => {
    await fresh(390, 700)
    const id = await order(2)
    await sleep(2000)
    expect('완료 화면에는 연출 없음', await effectShown(), false)
    expect('커스텀 완료 안내는 주문번호 선택을 안내', (await text()).includes('주문 내역에서 주문번호를 선택해 접수 상태를 확인해 주세요.'), true)
    await p.click('main a[href="#/orders"]', '주문 내역 확인하기')
    await p.wait("!!document.querySelector('.order-list')", '주문 내역 목록')
    expect('목록에서는 연출 없음', await effectShown(), false)
    await p.js(`window.__phases = []; new MutationObserver(() => {
      const now = document.querySelector('.law-panel')?.dataset.phase
      if (now && __phases.at(-1)?.[0] !== now) __phases.push([now, performance.now()])
    }).observe(document.body, { subtree: true, childList: true, attributes: true }); true`)
    await p.click('.order-list a', id)
    await p.has('접수 완료')
    const top = () => p.js(`Math.round(document.querySelector('.law-sheet').getBoundingClientRect().top + scrollY)`)
    const before = await top()
    expect('재열람 주문서의 검은 배경', await p.js(`getComputedStyle(document.querySelector('.law-panel')).backgroundColor`), 'rgb(5, 5, 5)')
    expect('건너뛰기 버튼 없음', await p.js(`[...document.querySelectorAll('button')].some((b) => b.textContent.includes('건너뛰'))`), false)

    await waitPhase('alien')
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await sleep(300)
    expect('Escape로 끝나지 않음', await phase(), 'alien')
    expect('붉은 글리프 단위', await p.js(`[...document.querySelectorAll('.law-sheet .alien')].length === 6 && getComputedStyle(document.querySelector('.law-sheet .alien')).color`), 'rgb(255, 84, 88)')
    expect('타일과 같은 글리프가 그려짐', await p.js(`[...document.querySelectorAll('.law-sheet .alien use')].every((u) => u.getAttribute('href').startsWith('/images/story/law-script.svg#g') && u.getBBox().width > 0)`), true)

    await waitPhase('grow')
    // 시간이 지나며 드러난 글줄의 수를 센다.
    const written = `[...document.querySelectorAll('.law-line')].filter((line) => line.getAnimations().some((a) => a.currentTime > a.effect.getTiming().delay)).length`
    await sleep(400)
    const early = await p.js(written)
    await sleep(2200)
    const middle = await p.js(written)
    await p.wait(`${written} === 24`, '마지막 글줄 시작')
    expect('글줄이 단계적으로 늘어남', early > 0 && early < middle && middle < 24, true)
    expect('글줄은 붉은색이며 사양서 안', await p.js(`(() => { const g = document.querySelector('.law-grow').getBoundingClientRect(); const s = document.querySelector('.law-sheet').getBoundingClientRect()
      return getComputedStyle(document.querySelector('.law-line')).backgroundColor === 'rgb(255, 84, 88)' && Math.abs(g.height - s.height) < 40 && !document.querySelector('.law-overflow') })()`), true)

    await waitPhase('overflow')
    expect('화면 전체를 덮는 고정 영역', await p.js(`(() => { const o = document.querySelector('.law-overflow'); const r = o.getBoundingClientRect(); const s = getComputedStyle(o)
      return [s.position, r.left, r.top, r.width === document.documentElement.clientWidth, r.height === innerHeight, Number(s.zIndex) > 0].join() })()`), 'fixed,0,0,true,true,true')
    expect('여러 겹의 붉은 문자', await p.js(`(() => { const layers = [...document.querySelectorAll('.law-layer')]; return layers.length >= 3 && layers.every((l) => getComputedStyle(l).backgroundColor === 'rgb(255, 84, 88)') && new Set(layers.map((l) => l.style.maskSize)).size === layers.length })()`), true)
    expect('처음에는 사양서 자리에서 시작', await p.js(`document.querySelector('.law-overflow').style.getPropertyValue('--from-top') !== ''`), true)
    await sleep(8000)
    expect('후반까지 유지, 헤더·푸터 위를 덮음', await p.js(`(() => { const o = document.querySelector('.law-overflow'); if (!o) return false
      // 덮개는 누르기를 막지 않으므로, 잠시 켜서 맨 위 요소를 확인한다.
      o.style.pointerEvents = 'auto'; for (const i of o.children) i.style.pointerEvents = 'auto'
      const points = [[20, 20], [innerWidth / 2, innerHeight / 2], [innerWidth - 30, innerHeight - 20]]
      const covered = points.every(([x, y]) => o.contains(document.elementFromPoint(x, y)))
      o.style.pointerEvents = ''; for (const i of o.children) i.style.pointerEvents = ''
      return covered && document.querySelectorAll('.law-layer').length === 4 && [...o.querySelectorAll('.law-layer')].every((l) => l.getAnimations().every((a) => a.playState === 'finished')) })()`), true)

    await waitPhase('blank')
    expect('공백', await p.js(`!document.querySelector('.law-overflow, .law-grow') && getComputedStyle(document.querySelector('.law-content')).opacity`), '0')
    await waitPhase('fixed')
    expect('안내 문장 원문', await p.js(`document.querySelector('.law-message p').textContent`), FIXED)
    expect('안내 문장이 화면 안', await p.js(`(() => { const r = document.querySelector('.law-message p').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })()`), true)
    await waitPhase('added')
    expect('상단 알림', await p.js(`document.querySelector('.law-toast p').textContent`), ADDED)
    expect('원래 주문서 복귀', await p.js(`!document.querySelector('.alien, .law-covered, .law-message p')`), true)
    expect('입력값 유지', await sheetRows(), `${SPECS.join()},2`)
    expect('고정 레이아웃(사양서 위치 유지)', await top(), before)
    expect('가로 넘침 없음', await p.js('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 0)
    await waitPhase('done')
    expect('알림 사라짐', await p.js(`!!document.querySelector('.law-toast p')`), false)
    expect('수량·금액 유지', (await text()).includes('212,000원 × 2개') && (await text()).includes('424,000원'), true)

    const phases = await p.js('__phases')
    expect('단계 순서', phases.map(([name]) => name).join(), 'korean,alien,grow,overflow,blank,fixed,added,done')
    const length = Object.fromEntries(phases.slice(0, -1).map(([name, at], index) => [name, phases[index + 1][1] - at]))
    console.log('   측정(ms):', Object.entries(length).map(([name, ms]) => `${name}=${Math.round(ms)}`).join(' '))
    for (const [name, wanted] of [['alien', 4000], ['grow', 6000], ['overflow', 10000], ['fixed', 5000], ['added', 4000]]) {
      expect(`${name} 길이 약 ${wanted / 1000}초`, length[name] >= wanted - 100 && length[name] <= wanted + 900, true)
    }
    await openFromHistory(id)
    await sleep(2500)
    expect('다시 열어도 반복 없음', await effectShown(), false)
    await p.reload()
    expect('새로고침에도 반복 없음', await effectShown(), false)
  })

  await scenario('커스텀 주문: PC 전체 화면 덮기', async () => {
    await fresh(1280, 800)
    const id = await order(1)
    await openFromHistory(id)
    await waitPhase('grow')
    await waitPhase('overflow')
    await sleep(500)
    expect('PC에서도 뷰포트 전체', await p.js(`(() => { const r = document.querySelector('.law-overflow').getBoundingClientRect(); return r.left === 0 && r.top === 0 && r.width === document.documentElement.clientWidth && r.height === innerHeight })()`), true)
    expect('PC 가로 넘침 없음', await p.js('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 0)
    await p.js(`location.hash = '#/products'`)
    await sleep(500)
    expect('다른 화면으로 가면 즉시 사라짐', await effectShown(), false)
  })

  await scenario('커스텀 주문: 뒤로 가기와 중간 이탈', async () => {
    await fresh()
    const id = await order(1)
    await openFromHistory(id)
    await waitPhase('alien')
    await p.js('history.back()')
    await sleep(6000)
    expect('벗어난 뒤 남는 효과 없음', await effectShown(), false)
    await p.js('history.forward()')
    await p.has('접수 완료')
    await sleep(500)
    expect('앞으로 가도 반복 없음', await effectShown(), false)
  })

  await scenario('커스텀 주문: 움직임 줄이기는 정적 요약', async () => {
    await fresh()
    await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    const id = await order(1)
    await openFromHistory(id)
    const seen = new Set()
    for (let i = 0; i < 12; i++) { seen.add(await phase()); await sleep(300) }
    expect('정적 요약만', [...seen].join(), 'summary')
    const summary = await p.js(`document.querySelector('.law-summary').innerText`)
    expect('요약에 두 문장', summary.includes(FIXED) && summary.includes(ADDED), true)
    expect('사양은 한국어, 덮개 없음', await p.js(`!document.querySelector('.alien, .law-overflow, .law-grow, .law-covered') && document.querySelector('.law-sheet').innerText.includes('센티미터')`), true)
    await openFromHistory(id)
    expect('요약도 한 번만', await effectShown(), false)
    await p.send('Emulation.setEmulatedMedia', { features: [] })
  })

  await scenario('커스텀 주문: 입력 기능 이전 주문의 기존 값', async () => {
    await fresh()
    const id = await order(1)
    await p.js(`localStorage.setItem('manmul-store:law-order:v1:${uid}|${id}', 'seen')`)
    await openFromHistory(id)
    expect('기존 값(적용 지연 0 포함)', await sheetRows(), '21,30,4,0,18,1')
  })

  await scenario('일반 주문과 장바구니 주문에는 연출 없음', async () => {
    await fresh()
    await p.go('#/products')
    await p.go(`#/product/${LAW}`)
    await p.click('main button', '바로 구매')
    await confirm()
    const normal = await completedId()
    await openFromHistory(normal)
    await sleep(500)
    expect('바로 구매 주문은 그대로', await phase(), 'none')
    await add(LAW, 1)
    await p.has('장바구니에 담았습니다')
    await p.go('#/checkout')
    await confirm()
    const fromCart = await completedId()
    await openFromHistory(fromCart)
    expect('장바구니 주문도 그대로', await phase(), 'none')
  })

  await scenario('커스텀 주문: 사양을 저장하지 못하면 주문하지 않음', async () => {
    await fresh()
    await startCheckout(1)
    await fill(SPECS)
    await p.js(`window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key.startsWith('manmul-store:law-order:')) throw new Error('quota'); return __set.call(this, key, v) }; true`)
    await confirm()
    await p.has('주문을 보내지 않았습니다')
    expect('거짓 성공 없음', await p.js(`location.hash.startsWith('#/checkout') && !document.body.innerText.includes('주문이 접수되었습니다')`), true)
    expect('주문 기록 없음', await orderCount(), 0)
    await p.js('Storage.prototype.setItem = __set; true')
    await confirm()
    await completedId()
    expect('저장이 되면 1건', await orderCount(), 1)
  })

  await scenario('커스텀 주문: 주문 저장 실패 후 재시도는 마지막 입력값', async () => {
    await fresh()
    await startCheckout(1)
    await fill(SPECS)
    await p.intercept('fail', '/orders/')
    await confirm()
    await p.has('주문을 저장하지 못했습니다')
    const reserved = () => p.js(`new Promise((ok) => { const open = indexedDB.open('manmul-store'); open.onsuccess = () => {
      const get = open.result.transaction('checkout').objectStore('checkout').get('${uid}|custom:undiscovered-law')
      get.onsuccess = () => { open.result.close(); ok(get.result?.id ?? null) } } })`)
    const firstId = await reserved()
    await confirm()
    await p.has('주문을 저장하지 못했습니다')
    expect('같은 값의 재시도는 같은 번호', await reserved(), firstId)
    await p.intercept(null)
    await setValue('#law-spec-0', '500')
    await setValue('#law-quantity', '6')
    await confirm()
    await p.has('다른 사양이나 수량의 접수를 이미 시도했습니다')
    expect('값을 바꾼 재시도는 보내지 않음', await orderCount(), 0)
    await p.click('main button', '새 주문으로 보내기')
    await p.has('새 주문 번호로 보낼 수 있습니다')
    await confirm()
    const id = await completedId()
    expect('새 주문 번호', id !== firstId, true)
    expect('새 주문의 사양', (await stored(id)).values.join(), ['500', ...SPECS.slice(1)].join())
    await openFromHistory(id)
    expect('사양서와 주문 수량 일치', await sheetRows(), `500,${SPECS.slice(1).join()},6`)
    expect('사용하지 않은 번호의 기록과 합쳐 2건', await p.js(`Object.keys(localStorage).filter((key) => key.startsWith('manmul-store:law-order:v1:')).length`), 2)
  })

  const bothPress = (tab) => {
    const press = `[...document.querySelectorAll('main button')].find((b) => b.textContent === '주문 확정').click()`
    return Promise.all([p.js(press), tab.js(press)])
  }
  const recordValues = (id) => stored(id).then((record) => record.values.join())

  await scenario('커스텀 주문: 두 탭이 같은 번호에 다른 사양을 동시에 전송', async () => {
    // 시점에 따라 달라지는 문제라 여러 번 반복한다.
    for (let round = 1; round <= 5; round++) {
      await fresh()
      const tab = await main.newTab()
      await startCheckout(1)
      await startCheckout(2, tab)
      await fill(['51', '52', '53', '54', '55'])
      await fill(['61', '62', '63', '64', '65'], tab)
      await bothPress(tab)
      const settled = `document.body.innerText.includes('주문이 접수되었습니다') || document.body.innerText.includes('접수를 이미 시도했습니다')`
      await p.wait(settled, '첫 탭 결과')
      await tab.wait(settled, '둘째 탭 결과')
      await sleep(500)
      expect(`${round}회: 주문 1건`, await orderCount(), 1)
      const doc = (await memberOrders())[0]
      const saved = { id: doc.name.split('/').pop(), quantity: Number(doc.fields.items.arrayValue.values[0].mapValue.fields.quantity.integerValue) }
      expect(`${round}회: 사양과 수량이 같은 탭의 값`, await recordValues(saved.id), saved.quantity === 1 ? '51,52,53,54,55' : '61,62,63,64,65')
      const loser = saved.quantity === 1 ? tab : p
      const conflicted = await loser.js(`document.body.innerText.includes('접수를 이미 시도했습니다')`)
      if (round === 5 && conflicted) {
        // 승자가 이미 접수한 번호이므로 새 주문 선택은 그 주문을 보여 주거나 새 번호를 준비한다.
        await loser.click('main button', '새 주문으로 보내기')
        await loser.wait(`document.body.innerText.includes('주문이 접수되었습니다') || document.body.innerText.includes('새 주문 번호로 보낼 수 있습니다')`, '새 주문 선택')
      }
      await tab.send('Page.close')
    }
  })

  await scenario('커스텀 주문: 두 탭이 같은 사양을 동시에 전송', async () => {
    await fresh()
    const tab = await main.newTab()
    await startCheckout(2)
    await startCheckout(2, tab)
    await fill(SPECS)
    await fill(SPECS, tab)
    await bothPress(tab)
    await p.has('주문이 접수되었습니다')
    await tab.has('주문이 접수되었습니다')
    await sleep(500)
    expect('같은 내용은 한 건', await orderCount(), 1)
    expect('두 탭이 같은 주문', await p.js('location.hash'), await tab.js('location.hash'))
    await tab.send('Page.close')
  })

  await scenario('커스텀 주문: 두 탭에서 만든 주문의 기록이 모두 남음', async () => {
    await fresh()
    const tab = await main.newTab()
    await startCheckout(1)
    await startCheckout(2, tab)
    await fill(['31', '32', '33', '34', '35'])
    await fill(['41', '42', '43', '44', '45'], tab)
    await confirm()
    await completedId()
    await confirm(tab)
    await tab.has('주문이 접수되었습니다')
    await sleep(500)
    expect('두 주문의 사양이 각각 남음', await p.js(`Object.keys(localStorage).filter((key) => key.startsWith('manmul-store:law-order:v1:')).map((key) => JSON.parse(localStorage.getItem(key)).values[0]).sort().join()`), '31,41')
    await tab.send('Page.close')
  })

  await scenario('커스텀 주문: 접수된 번호와 충돌하면 그 주문을 보여 줌', async () => {
    await fresh()
    await startCheckout(1)
    await fill(SPECS)
    // 주문은 저장됐지만 번호 정리가 끝나지 않은 상황
    await p.js(`window.__tx = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function () { this.transaction.abort() }; true`)
    await confirm()
    const accepted = await completedId()
    await p.js('IDBObjectStore.prototype.delete = __tx; true')
    expect('접수는 1건', await orderCount(), 1)
    await p.go('#/products')
    await p.go(`#/checkout?buy=${LAW}&quantity=5&custom=1`)
    // 확인 화면에 들어오면 이전 번호의 접수를 먼저 보여 준다.
    expect('이전 접수를 복구', await completedId(), accepted)
    expect('중복 주문 없음', await orderCount(), 1)
    expect('사양 유지', await recordValues(accepted), SPECS.join())
  })

  await scenario('커스텀 주문: 회원 주문, 응답 유실, 계정 분리', async () => {
    await freshGuest()
    const email = 'law-member@example.com'
    await account(p, 'signup', email)
    await openMailLink(email)
    await p.click('main button', '인증 완료 확인')
    await p.has('이메일 인증: 완료')
    await startCheckout(3)
    await fill(SPECS)
    // 서버에는 저장되고 응답만 받지 못한 상황
    await p.intercept('lose-response', '/orders/')
    await confirm()
    await p.waitHit()
    await sleep(1000)
    p.fault = null
    await p.reload()
    await p.intercept(null)
    const id = await completedId()
    await openFromHistory(id)
    expect('복구한 주문의 사양과 수량', await sheetRows(), `${SPECS.join()},3`)
    await waitPhase('alien')
    await logout()
    await p.go(`#/orders/${id}`)
    await p.has('주문을 찾을 수 없습니다')
    await sleep(3000)
    expect('로그아웃하면 연출도 사라짐', await effectShown(), false)
    await account(p, 'login', email)
    await openFromHistory(id)
    expect('다시 로그인해도 반복 없음', await effectShown(), false)
    expect('회원 주문의 사양 유지', await sheetRows(), `${SPECS.join()},3`)
    await logout()
    await p.send('Emulation.clearDeviceMetricsOverride')
  })
}
