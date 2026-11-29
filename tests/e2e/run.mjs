// 화면 흐름 테스트. Auth·Firestore 에뮬레이터에서만 실행한다. 실행: npm.cmd run test:e2e
// 에뮬레이터 설정으로 임시 폴더에 빌드해 5199 포트에서 제공하므로 개발 서버와 겹치지 않는다.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { build } from 'vite'
import { closeAll, launch, pageErrors, sleep } from './browser.mjs'
import { dejaVuScenarios } from './dejaVu.mjs'
import { lawOrderScenarios } from './lawOrder.mjs'
import { orderScenarios } from './orders.mjs'
import { legacyLoginAddress } from '../../src/story/loginAnnouncement.ts'

const firestore = process.env.FIRESTORE_EMULATOR_HOST
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST
if (!firestore || !authHost) throw new Error('에뮬레이터 안에서 실행해야 합니다: npm.cmd run test:e2e')

const PROJECT = 'demo-manmul'
const BASE = 'http://127.0.0.1:5199/'
const PASSWORD = 'test-pass-123'
const STAR = 'mini-glow-star-stickers'
const MEMORY = 'tomorrows-memory'
const seedCount = JSON.parse(readFileSync(new URL('../../src/data/products.json', import.meta.url), 'utf8')).length

const work = mkdtempSync(join(tmpdir(), 'manmul-e2e-'))
const dist = join(work, 'dist')
Object.assign(process.env, {
  VITE_USE_EMULATORS: '1',
  VITE_FIREBASE_PROJECT_ID: PROJECT,
  VITE_FIREBASE_API_KEY: 'demo-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
})
await build({ logLevel: 'error', build: { outDir: dist, emptyOutDir: true } })

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' }
const server = createServer((request, response) => {
  let file = join(dist, new URL(request.url, BASE).pathname)
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html')
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  response.end(readFileSync(file))
})
await new Promise((resolve) => server.listen(5199, '127.0.0.1', resolve))

let passed = 0
let failed = 0
const expect = (label, actual, wanted) => {
  const ok = actual === wanted
  if (ok) passed++
  else failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : `: ${JSON.stringify(actual)} (기대 ${JSON.stringify(wanted)})`}`)
}
// E2E_ONLY(정규식)를 주면 이름이 맞는 시나리오만 실행한다. 준비 시나리오도 함께 지정해야 한다.
const only = process.env.E2E_ONLY && new RegExp(process.env.E2E_ONLY)
const scenario = async (name, run) => {
  if (only && !only.test(name)) return
  console.log(`-- ${name}`)
  try { await run() } catch (error) { failed++; console.log(`FAIL ${name}: ${error.message}`) }
}

// 에뮬레이터 전용 도우미: 콘솔 작업과 인증 메일 링크 클릭을 대신한다.
const documents = `http://${firestore}/v1/projects/${PROJECT}/databases/(default)/documents`
const asConsole = { authorization: 'Bearer owner', 'content-type': 'application/json' }
const setAdmin = (uid) => fetch(`${documents}/config/admin`, {
  method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: { uid: { stringValue: uid } } }),
})
const productCount = async () =>
  ((await (await fetch(`${documents}/products?pageSize=100`, { headers: asConsole })).json()).documents ?? []).length
const mails = async (email) =>
  (await (await fetch(`http://${authHost}/emulator/v1/projects/${PROJECT}/oobCodes`)).json())
    .oobCodes.filter((code) => code.email === email && code.requestType === 'VERIFY_EMAIL')
const openMailLink = async (email) => fetch((await mails(email)).at(-1).oobLink)

const main = await launch(join(work, 'profile-main'), BASE)
let p = main.page // 회원·관리자 브라우저
const visitor = (await launch(join(work, 'profile-visitor'), BASE)).page // 로그인하지 않는 방문자

const account = async (page, kind, email) => {
  await page.go('#/account')
  await page.wait(`!!document.querySelector('input[name=email]')`, '로그인 폼')
  const signingUp = await page.js(`document.querySelector('h1').textContent === '회원가입'`)
  if (signingUp !== (kind === 'signup')) await page.click('.link-button')
  await page.type('input[name=email]', email)
  await page.type('input[name=password]', PASSWORD)
  await page.click('main button[type=submit]')
  await page.has('로그아웃')
}
const logout = async () => {
  await p.go('#/account')
  await p.click('main button', '로그아웃')
  await p.wait(`!!document.querySelector('input[name=email]')`, '로그아웃')
}
const add = async (product, quantity) => {
  await p.go(`#/product/${product}`)
  await p.type('input[name=quantity]', String(quantity))
  await p.click('main button', '장바구니 담기')
}
const cart = async (page = p) => {
  await page.go('#/products')
  await page.go('#/cart')
  await page.wait(`!!document.querySelector('.cart, main .empty:not([role=status]), main [role=alert]')`, '장바구니')
  return page.js(`[...document.querySelectorAll('.cart li')].map((li) => {
    const href = li.querySelector('a')?.getAttribute('href')
    const name = href ? (href.endsWith('${STAR}') ? 'star' : href.endsWith('${MEMORY}') ? 'memory' : 'other') : 'unavailable'
    return name + (href ? ':' + li.querySelector('select').value : '')
  }).sort().join(',')`)
}
const visitorSees = async (name) => {
  await visitor.open('#/products')
  await visitor.reload()
  await visitor.wait(`!!document.querySelector('.card, main .empty:not([role=status])')`, '상품 목록')
  return visitor.js(`[...document.querySelectorAll('.card-name')].some((e) => e.textContent === ${JSON.stringify(name)})`)
}
const visitorDetail = async (id) => {
  await visitor.open(`#/product/${id}`)
  await visitor.reload()
  await visitor.wait(`!!document.querySelector('main h1')`, '상품 상세')
  return visitor.js(`document.querySelector('main h1').textContent`)
}
const UNAVAILABLE = '지금은 볼 수 없는 상품입니다'

const adminEmail = 'admin@example.com'
let productId

await scenario('로그인 전광판', async () => {
  const tape = '.login-marquee'
  expect('비회원에게 전광판 숨김', await p.js(`!!document.querySelector('${tape}')`), false)
  await account(p, 'signup', 'marquee@example.com')
  await p.wait("!!document.querySelector('.alien-tape')", '가입 직후 외계어')
  const offset = () => p.js("getComputedStyle(document.querySelector('.login-tape')).transform")
  const first = await offset()
  await sleep(350)
  expect('문구가 이동함', (await offset()) !== first, true)
  await p.go('#/support')
  const translated = "document.querySelector('.login-marquee [role=status]')?.textContent"
  await p.wait("!!document.querySelector('.login-tape:not(.alien-tape) .login-scan')", '12초 후 접속지 표시')
  const address = await p.js(translated)
  expect('승인된 주소', ['M31 이오라', 'SBbc 미번역', '미번역 미번역', 'SBbc 지구'].includes(address.replace('에서 로그인하다', '')), true)
  expect('한 바퀴마다 같은 주기로 주사선 반복', await p.js("getComputedStyle(document.querySelector('.login-scan')).animationDuration === getComputedStyle(document.querySelector('.login-tape')).animationDuration && getComputedStyle(document.querySelector('.login-scan')).animationIterationCount === 'infinite'"), true)
  await p.click('.login-marquee button')
  await p.reload()
  expect('닫은 상태 유지', await p.js(`!!document.querySelector('${tape}')`), false)
  await logout()
  await account(p, 'login', 'marquee@example.com')
  await p.wait("!!document.querySelector('.alien-tape')", '재로그인 후 다시 시작')
  await p.wait("!!document.querySelector('.login-tape:not(.alien-tape) .login-scan')", '재로그인 후 접속지')
  expect('같은 계정 주소 유지', await p.js(translated), address)
  const accounts = await (await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, {
    method: 'POST', headers: asConsole, body: JSON.stringify({ email: ['marquee@example.com'] }),
  })).json()
  const uid = accounts.users[0].localId
  const ref = `${documents}/users/${uid}/preferences/loginAddress`
  for (const [key, label, glyphCount] of [
    ['iora', 'M31 이오라', 0], ['mixed', 'SBbc 미번역', 3], ['untranslated', '미번역 미번역', 6], ['earth', 'SBbc 지구', 0],
  ]) {
    const seeded = await fetch(ref, { method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: { address: { stringValue: key } } }) })
    if (!seeded.ok) throw new Error('접속지 시나리오 준비 실패')
    await p.reload()
    await p.wait(`${translated} === '${label}에서 로그인하다'`, label)
    expect(label + ' 글리프 수', await p.js("document.querySelectorAll('.login-tape defs > g use').length"), glyphCount)
  }
  await fetch(ref, { method: 'DELETE', headers: asConsole })
  await p.reload()
  const labels = { earth: 'SBbc 지구', iora: 'M31 이오라', mixed: 'SBbc 미번역', untranslated: '미번역 미번역' }
  const legacy = labels[await legacyLoginAddress(uid)] + '에서 로그인하다'
  await p.wait(`${translated} === ${JSON.stringify(legacy)}`, '기존 회원 고정 접속지')
  await p.reload()
  await p.wait(`${translated} === ${JSON.stringify(legacy)}`, '다시 열어도 같은 접속지')
  await logout()
  expect('로그아웃하면 숨김', await p.js(`!!document.querySelector('${tape}')`), false)
})

await scenario('이메일 인증', async () => {
  await account(p, 'signup', adminEmail)
  await p.has('인증 메일을 보냈습니다')
  expect('가입하면 인증 메일 발송', (await mails(adminEmail)).length, 1)
  await p.click('main button', '인증 메일 보내기')
  await p.has('인증 메일을 보냈습니다')
  expect('재발송', (await mails(adminEmail)).length, 2)
  await p.click('main button', '인증 완료 확인')
  await p.has('아직 인증되지 않았습니다')
  await p.go('#/admin')
  await p.has('이메일 인증을 마쳐야')
  expect('인증 전에는 관리 메뉴 없음', await p.js(`!!document.querySelector('a[href="#/admin"]')`), false)
  await openMailLink(adminEmail)
  await p.go('#/account')
  await p.click('main button', '인증 완료 확인')
  await p.has('이메일 인증: 완료')
  expect('인증 완료 확인 반영', true, true)
})

await scenario('관리자 지정', async () => {
  await p.go('#/admin')
  await p.has('상품 관리 권한이 없습니다')
  const uid = await p.js(`document.querySelector('main code').textContent`)
  await setAdmin(uid)
  await p.click('main button', '다시 확인')
  await p.has('새 상품 등록')
  expect('지정 후 관리 메뉴 표시', await p.js(`!!document.querySelector('a[href="#/admin"]')`), true)
})

await scenario('기존 상품 가져오기', async () => {
  expect('가져오기 전 방문자 목록 비어 있음', await visitorSees('내일의 기억'), false)
  await p.click('main button', '기존 상품 가져오기')
  await p.has(`${seedCount}개를 가져왔습니다`)
  await p.click('main button', '기존 상품 가져오기')
  await p.has('0개를 가져왔습니다')
  expect('두 번 실행해도 이전용 상품 수 유지', await productCount(), seedCount)
  expect('방문자에게 기존 상품 표시', await visitorSees('내일의 기억'), true)
  expect('기존 ID 상세 유지', await visitorDetail(STAR), '미니 야광 별 스티커 · 24매')
  expect('후기 연결 유지', await visitor.js(`document.querySelectorAll('.reviews li').length`), 3)
  expect('새 상품의 취소선 정가', (await visitorDetail('ballerina-music-box'), await visitor.js(`document.querySelector('.price del')?.textContent`)), '30,139,211원')
  expect('답글 4개 순서대로', (await visitorDetail('laughter-supplement'), await visitor.js(`[...document.querySelectorAll('.review-reply strong')].map((e) => e.textContent).join()`)), '만물상점,볼프강폰요한,만물상점,만물상점')
  await visitorDetail(STAR)
  expect('문의 연결 유지', await visitor.js(`document.querySelectorAll('main details:not(details details)').length`), 2)
})

await scenario('스티커 공개 회수 안내', async () => {
  for (const route of ['#/support', '#/product/' + STAR]) {
    await visitor.go(route)
    await visitor.click('summary', '한 장만 반품할 수 있나요?')
    await visitor.click('summary', '회수 안내 보기')
    expect(route + ' 운송장', await visitor.js(`[...document.querySelectorAll('.collection-slip[open] dd')].map(e => e.textContent).join('|')`), '1매|처리 완료|해당 지역 일몰|불필요')
    expect(route + ' 공개 기록 작성자', await visitor.js(`document.querySelector('.collection-slip .sub').textContent`), '종이배 · 공개 문의 기록')
  }
})

await scenario('상품 이미지 연결', async () => {
  const setImage = (id, value) => fetch(`${documents}/products/${id}?updateMask.fieldPaths=imagePath`, {
    method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: { imagePath: value } }),
  })
  const image = async (id) => (await (await fetch(`${documents}/products/${id}`, { headers: asConsole })).json()).fields.imagePath.stringValue
  await setImage(STAR, { nullValue: null })
  await setImage('gods-discard', { stringValue: '/images/products/gods-discard.svg' })
  await setImage(MEMORY, { stringValue: '/images/products/custom.jpg' })
  await p.go('#/products')
  await p.go('#/admin')
  await p.click('main button', '상품 이미지 연결')
  await p.has('이미지 2개를 연결했습니다')
  expect('비어 있던 상품에 연결', await image(STAR), `/images/products/${STAR}.webp`)
  expect('임시 SVG는 교체', await image('gods-discard'), '/images/products/gods-discard.webp')
  expect('직접 지정한 이미지는 유지', await image(MEMORY), '/images/products/custom.jpg')
  await p.click('main button', '상품 이미지 연결')
  await p.has('이미지 0개를 연결했습니다')
  await visitorDetail(STAR)
  await visitor.wait(`document.querySelector('img.product-image')?.naturalWidth === 800`, '이미지 표시')
  expect('방문자 화면에 이미지 표시', true, true)
  await setImage(MEMORY, { stringValue: `/images/products/${MEMORY}.webp` })
})

await scenario('BEST 순위 적용과 메인 배너', async () => {
  const setRank = (id, rank) => fetch(`${documents}/products/${id}?updateMask.fieldPaths=bestRank`, {
    method: 'PATCH', headers: asConsole, body: JSON.stringify({ fields: rank ? { bestRank: { integerValue: String(rank) } } : {} }),
  })
  // 이미 저장돼 있던 예전 순위를 재현한다.
  await setRank(MEMORY, 3)
  await setRank('undiscovered-law', 4)
  await setRank('gods-discard', 6)
  await setRank('laughter-supplement', null)
  await p.go('#/products')
  await p.go('#/admin')
  await p.click('main button', 'BEST 순위 적용')
  await p.has('BEST 순위 4개를 바꿨습니다')
  await p.click('main button', 'BEST 순위 적용')
  await p.has('BEST 순위 0개를 바꿨습니다')

  await visitor.open('#/')
  await visitor.reload()
  await visitor.wait(`!!document.querySelector('.grid-best')`, 'BEST')
  expect('BEST 순서(영양제 2위)', await visitor.js(`[...document.querySelectorAll('.grid-best a')].map((a) => a.getAttribute('href').split('/').pop()).join()`), `${MEMORY},laughter-supplement,undiscovered-law,gods-discard`)
  expect('배너 → BEST → 공지 순서', await visitor.js(`[...document.querySelectorAll('main > .banner, main > section:has(.grid-best), main > .notice-line')].map((e) => e.classList.contains('banner') ? 'banner' : e.classList.contains('notice-line') ? 'notice' : 'best').join()`), 'banner,best,notice')

  const state = () => visitor.js(`(() => { const t = document.querySelector('.banner-track')
    return [document.querySelector('.banner-controls span').textContent, Math.round(t.scrollLeft / t.clientWidth),
      [...t.children].map((s) => s.inert ? 'x' : 'o').join('')].join('|') })()`)
  const settle = () => sleep(1200)
  const key = async (name, code) => {
    for (const type of ['keyDown', 'keyUp']) await visitor.send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: code })
    await settle()
  }
  expect('처음은 1번 배너', await state(), '1 / 2|0|ox')
  await sleep(6000)
  expect('자동으로 넘어가지 않음', await state(), '1 / 2|0|ox')
  await visitor.click('.banner-controls button[aria-label="다음 배너"]')
  await settle()
  expect('다음 버튼', await state(), '2 / 2|1|xo')
  await visitor.click('.banner-controls button[aria-label="다음 배너"]')
  await settle()
  expect('끝에서 순환하지 않음', await state(), '2 / 2|1|xo')
  await visitor.js(`document.querySelector('.banner-photo a').focus({ preventScroll: true })`)
  await key('ArrowLeft', 37)
  expect('← 키', await state(), '1 / 2|0|ox')
  expect('새 배너 버튼으로 포커스 이동', await visitor.js(`document.activeElement.textContent`), '전체 상품 보기')
  await key('ArrowRight', 39)
  expect('→ 키', await state(), '2 / 2|1|xo')
  await visitor.js(`document.querySelector('.banner-track').scrollTo({ left: 0 })`)
  await settle()
  expect('직접 스크롤해도 위치 표시 갱신', await state(), '1 / 2|0|ox')
  await visitor.wait(`document.querySelector('.banner-picture img').naturalWidth === 800`, '배너 사진')

  for (const width of [320, 390, 768, 1280]) {
    await visitor.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false })
    await sleep(500)
    expect(`${width}px 가로 넘침 없음`, await visitor.js(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), true)
    expect(`${width}px 배너 잘림 없음`, await visitor.js(`(() => { const t = document.querySelector('.banner-track')
      return t.scrollHeight <= t.clientHeight && [...t.querySelectorAll('.banner-text')].every((e) => e.scrollWidth <= e.clientWidth) })()`), true)
    expect(`${width}px 버튼이 배너 안 양옆, 문구와 겹치지 않음`, await visitor.js(`(() => {
      const box = (e) => e.getBoundingClientRect()
      const track = box(document.querySelector('.banner-track'))
      const buttons = [...document.querySelectorAll('.banner-controls button')].map(box)
      const texts = [...document.querySelectorAll('.banner-slide:not([inert]) .banner-text > *')].map((e) => {
        const range = document.createRange(); range.selectNodeContents(e)
        return e.tagName === 'A' ? box(e) : range.getBoundingClientRect()
      })
      return buttons.every((b) => b.top >= track.top && b.bottom <= track.bottom && b.left >= track.left && b.right <= track.right
        && texts.every((t) => t.right <= b.left || t.left >= b.right || t.bottom <= b.top || t.top >= b.bottom))
    })()`), true)
    if (process.env.SHOT_DIR) {
      for (const slide of [0, 1]) {
        await visitor.js(`(() => { const t = document.querySelector('.banner-track'); t.scrollTo({ left: ${slide} * t.clientWidth }) })()`)
        await settle()
        const shot = await visitor.send('Page.captureScreenshot', { format: 'png' })
        writeFileSync(join(process.env.SHOT_DIR, `home-${width}-${slide + 1}.png`), Buffer.from(shot.result.data, 'base64'))
      }
      await visitor.js(`document.querySelector('.banner-track').scrollTo({ left: 0 })`)
      await settle()
    }
  }
  await visitor.send('Emulation.clearDeviceMetricsOverride')
})

await scenario('상품 등록: 초안 → 미리보기 → 공개 → 수정 → 숨김', async () => {
  await p.go('#/admin/new')
  await p.click('.admin-form button', '초안 저장')
  await p.has('상품명을 1~100자로')
  await p.type('input[name=name]', '시험 상품')
  await p.type('input[name=price]', '12.5')
  await p.click('.admin-form button', '초안 저장')
  await p.has('정수로 입력')
  await p.type('input[name=price]', '1200')
  await p.choose('select[name=categoryId]', 'tools')
  await p.type('textarea[name=description]', '<img src=x onerror="window.hacked=1">')
  await p.click('.admin-form button', '초안 저장')
  await p.has('현재 상태: 초안')
  await p.click('.admin-form button', '초안 저장')
  await p.has('현재 상태: 초안')
  expect('초안을 다시 저장해도 한 개만 추가', await productCount(), seedCount + 1)
  await p.click('.admin-form button', '미리보기')
  await p.has('저장하지 않은 입력도 반영')
  expect('설명은 글자로만 표시', await p.js(`!window.hacked && !document.querySelector('.preview .manuscript img') && document.querySelector('.preview .manuscript').textContent.startsWith('<img')`), true)
  productId = await p.js(`document.querySelector('main .sub:not(:has(a))').textContent.replace('상품 ID ', '')`)
  expect('초안은 목록에 없음', await visitorSees('시험 상품'), false)
  expect('초안 상세 접근 불가', await visitorDetail(productId), UNAVAILABLE)

  await p.click('.admin-form button', '공개하기')
  await p.has('현재 상태: 공개')
  expect('공개 후 목록 표시', await visitorSees('시험 상품'), true)
  expect('공개 후 상세 표시', await visitorDetail(productId), '시험 상품')

  await p.go('#/admin')
  await p.click('.admin-list a', '시험 상품')
  await p.wait(`document.querySelector('input[name=name]')?.value === '시험 상품'`, '수정 폼')
  await p.type('input[name=name]', '시험 상품 수정')
  await p.type('input[name=imagePath]', '/images/products/tomorrows-memory.svg')
  await p.click('.admin-form button', '저장')
  await p.has('현재 상태: 공개')
  expect('수정 반영', await visitorDetail(productId), '시험 상품 수정')

  await p.click('.admin-form button', '숨기기')
  await p.has('현재 상태: 숨김')
  expect('숨기면 목록에서 제외', await visitorSees('시험 상품 수정'), false)
  expect('숨긴 상세 접근 불가', await visitorDetail(productId), UNAVAILABLE)
})

await scenario('수정해도 입력 화면에 없는 필드 유지', async () => {
  await p.go(`#/admin/edit/${MEMORY}`)
  await p.wait(`document.querySelector('input[name=name]')?.value === '내일의 기억'`, '수정 폼')
  await p.click('.admin-form button', '저장')
  await p.has('현재 상태: 공개')
  await visitorDetail(MEMORY)
  expect('요약·구성 유지', await visitor.js(`document.body.innerText.includes('하루 먼저 도착하는 기억.') && document.querySelectorAll('.specs div').length === 2`), true)
})

await scenario('상품 조회의 로딩·실패 상태', async () => {
  await visitor.intercept('query-hang')
  await visitor.open('#/products')
  await visitor.reload()
  await visitor.has('상품을 불러오는 중입니다')
  expect('로딩 상태', true, true)
  await visitor.intercept('query-fail')
  await visitor.reload()
  await visitor.has('상품을 불러오지 못했습니다')
  await visitor.go('#/cart')
  await visitor.has('담긴 상품이 없습니다').catch(() => {})
  await visitor.go(`#/product/${STAR}`)
  await visitor.has('상품을 불러오지 못했습니다')
  expect('실패 때 JSON 상품으로 대체하지 않음', await visitor.js(`document.body.innerText.includes('6,900원')`), false)
  await visitor.intercept(null)
  await visitor.click('main button', '다시 시도')
  await visitor.has('6,900원')
  expect('다시 시도로 복구', true, true)
})

await p.go('#/account')
await p.wait("!!document.querySelector('main input[name=email]') || [...document.querySelectorAll('main button')].some(b => b.textContent === '로그아웃')", '계정 상태 확인')
if (await p.js("!!document.querySelector('main .account p') && !document.querySelector('main input[name=email]')")) await logout()

await scenario('일반 회원은 관리 화면을 쓸 수 없음', async () => {
  const email = 'member@example.com'
  await account(p, 'signup', email)
  await openMailLink(email)
  await p.click('main button', '인증 완료 확인')
  await p.has('이메일 인증: 완료')
  await p.go('#/admin/new')
  await p.has('상품 관리 권한이 없습니다')
  expect('관리 메뉴·폼 없음', await p.js(`!!document.querySelector('a[href="#/admin"], .admin-form')`), false)
  await logout()
})

// 장바구니 회귀. 각 시나리오는 로그아웃한 비회원 + 별 2개에서 시작한다.
let memberNumber = 0
const newEmail = () => `cart${++memberNumber}@example.com`
const freshGuest = async () => {
  await p.intercept(null)
  await p.open()
  await p.go('#/account')
  await p.wait(`!!document.querySelector('input[name=email], main .actions')`, '계정')
  if (!(await p.js(`!!document.querySelector('input[name=email]')`))) await logout()
  await p.js('localStorage.clear()')
  await p.reload()
  await add(STAR, 2)
  await p.has('장바구니에 담았습니다')
}
const guestStorage = () => p.js(`localStorage.getItem('manmul-store:cart:v1')`)
const first = newEmail()

await scenario('병합·새로고침·계정 분리', async () => {
  await freshGuest()
  await account(p, 'signup', first)
  expect('가입 후 병합', await cart(), 'star:2')
  expect('병합 후 비회원 저장소 비움', await guestStorage(), '{}')
  await p.reload()
  await p.reload()
  expect('새로고침해도 수량 유지', await cart(), 'star:2')
  await logout()
  expect('로그아웃 후 빈 장바구니', await cart(), '')
  await account(p, 'login', first)
  expect('재로그인 수량 유지', await cart(), 'star:2')
  await logout()
  await account(p, 'signup', newEmail())
  expect('다른 계정과 섞이지 않음', await cart(), '')
  await logout()
})

await scenario('다른 브라우저에서 같은 계정', async () => {
  await account(visitor, 'login', first)
  expect('서버 장바구니 불러오기', await cart(visitor), 'star:2')
})

await scenario('숨긴 상품이 담긴 장바구니', async () => {
  await freshGuest()
  await account(p, 'signup', newEmail())
  await add(MEMORY, 1)
  await p.has('장바구니에 담았습니다')
  await logout()
  await account(p, 'login', adminEmail)
  await p.go(`#/admin/edit/${MEMORY}`)
  await p.click('.admin-form button', '숨기기')
  await p.has('현재 상태: 숨김')
  await logout()
  await account(p, 'login', `cart${memberNumber}@example.com`)
  expect('숨긴 상품은 볼 수 없음으로 표시', await cart(), 'star:2,unavailable')
  await logout()
  await account(p, 'login', adminEmail)
  await p.go(`#/admin/edit/${MEMORY}`)
  await p.click('.admin-form button', '공개하기')
  await p.has('현재 상태: 공개')
  await logout()
  await account(p, 'login', `cart${memberNumber}@example.com`)
  expect('다시 공개하면 항목 복원', await cart(), 'memory:1,star:2')
  await logout()
})

await scenario('병합 저장 전에 새로고침', async () => {
  await freshGuest()
  await p.intercept('hang')
  await account(p, 'signup', newEmail())
  await p.waitHit()
  p.fault = null // 붙잡힌 요청은 풀지 않고 새로고침으로 버린다.
  await p.reload()
  await p.intercept(null)
  expect('상품이 남고 중복 없음', await cart(), 'star:2')
})

await scenario('서버 저장 직후 응답을 못 받고 새로고침', async () => {
  await freshGuest()
  await p.intercept('lose-response')
  await account(p, 'signup', newEmail())
  await p.waitHit()
  await sleep(1500)
  p.fault = null
  await p.reload()
  await p.intercept(null)
  expect('수량이 두 번 더해지지 않음', await cart(), 'star:2')
  expect('비회원 저장소 정리', await guestStorage(), '{}')
})

await scenario('병합 저장 중 탭 강제 종료', async () => {
  await freshGuest()
  await p.intercept('hang')
  await account(p, 'signup', newEmail())
  await p.waitHit()
  p.fault = null
  p = await main.recoverCrashedTab()
  expect('상품이 남고 중복 없음', await cart(), 'star:2')
})

await scenario('병합 저장 실패 시 비회원 장바구니 보존', async () => {
  await freshGuest()
  await p.intercept('fail')
  await account(p, 'signup', newEmail())
  await p.waitHit()
  await p.go('#/cart')
  await p.has('옮기는 일을 마치지 못했습니다')
  expect('담은 상품은 브라우저에 보관', await p.js(`JSON.parse(localStorage.getItem('manmul-store:cart:v1')).$merges[0].items['${STAR}']`), 2)
  await p.intercept(null)
  await p.reload()
  expect('복구 후 한 번만 병합', await cart(), 'star:2')
})

await scenario('회원 담기 저장 실패', async () => {
  await p.intercept('fail')
  await add(MEMORY, 1)
  await p.has('저장하지 못했습니다')
  expect('성공 안내 없음', await p.js(`document.body.innerText.includes('장바구니에 담았습니다')`), false)
  await p.intercept(null)
  await p.reload()
  expect('기존 항목 유지', await cart(), 'star:2')
})

await scenario('탭 두 개를 연 상태에서 가입', async () => {
  await freshGuest()
  const tab = await main.newTab()
  await account(p, 'signup', newEmail())
  await sleep(3000)
  expect('가입한 탭', await cart(), 'star:2')
  expect('다른 탭에 오류 없음', await tab.js(`!document.querySelector('[role=alert]')`), true)
  await p.reload()
  expect('새로고침해도 한 번만 병합', await cart(), 'star:2')
  await tab.send('Page.close')
})

await orderScenarios({
  p, visitor, main, STAR, MEMORY, expect, scenario, account, logout, add, cart, freshGuest, openMailLink,
  documents, asConsole,
})

await dejaVuScenarios({ p, MEMORY, STAR, expect, scenario, logout, account, adminEmail })

await lawOrderScenarios({ p, main, MEMORY, expect, scenario, logout, account, openMailLink, add, documents, asConsole })

await scenario('여섯 상품을 열람한 계정의 진열 표기', async () => {
  await p.go('#/account')
  if (await p.js("!!document.querySelector('main .actions')")) await logout()
  await account(p, 'signup', `reading-${Date.now()}@example.com`)
  await p.go('#/products')
  const links = await p.js("Array.from(document.querySelectorAll('a.card'), a => a.getAttribute('href')).slice(0, 6)")
  expect('서로 다른 공개 상품 여섯 개 준비', new Set(links).size, 6)
  const converted = () => p.js("document.querySelectorAll('a.card .card-name.catalog-script').length")
  for (const hash of links.slice(0, 5)) await p.go(hash)
  await p.reload()
  await p.go('#/products')
  expect('같은 상품 새로고침은 여섯 번째로 세지 않음', await converted(), 0)
  await p.go(links[5])
  expect('여섯 번째 상품에서는 후기가 그대로', await p.js("document.querySelectorAll('[data-ink-word]').length"), 0)
  await p.go('#/products')
  await p.reload()
  await p.wait("!!document.querySelector('a.card .catalog-script')", '새로고침 뒤 진열 표기')
  expect('모든 카드에 외계어 이름과 가격', await p.js("Array.from(document.querySelectorAll('a.card')).every(a => a.querySelector('.card-name use') && a.querySelector('strong use'))"), true)
  await logout()
  await p.go('#/products')
  expect('로그아웃한 방문자에게 남지 않음', await converted(), 0)
})

await closeAll()
server.close()
try { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }) } catch { console.log(`임시 폴더를 지우지 못했습니다: ${work}`) }
console.log('page exceptions:', JSON.stringify(pageErrors))
console.log(`passed: ${passed}, failed: ${failed}`)
process.exit(failed || pageErrors.length ? 1 : 0)
