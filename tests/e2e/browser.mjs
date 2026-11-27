// 설치된 Edge/Chrome을 DevTools 프로토콜로 조작하는 최소 도구. 추가 의존성 없음.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
export const pageErrors = []

const executable = () => {
  const found = [
    process.env.BROWSER_PATH,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].find((path) => path && existsSync(path))
  if (!found) throw new Error('Edge 또는 Chrome을 찾지 못했습니다. BROWSER_PATH를 지정하세요.')
  return found
}

async function connect(wsUrl, base) {
  const ws = new WebSocket(wsUrl)
  await new Promise((resolve) => (ws.onopen = resolve))
  let id = 0
  const pending = new Map()
  const page = { fault: null, match: '/cart/', hits: 0, held: [] }
  const send = (method, params = {}) => new Promise((resolve) => {
    pending.set(++id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id) return pending.get(message.id)(message)
    if (message.method === 'Runtime.exceptionThrown') {
      pageErrors.push(message.params.exceptionDetails.exception?.description?.slice(0, 200))
    }
    if (message.method !== 'Fetch.requestPaused') return
    const { requestId, request } = message.params
    // 장애는 지정한 종류의 요청에만 낸다: 본문에 match가 있는 저장 요청 또는 상품 목록 조회.
    const target = request.method === 'POST' && (
      page.fault?.startsWith('query') ? request.url.includes(':runQuery') : (request.postData ?? '').includes(page.match)
    )
    if (!page.fault || !target) return void send('Fetch.continueRequest', { requestId })
    page.hits++
    if (page.fault.endsWith('fail')) send('Fetch.failRequest', { requestId, errorReason: 'Failed' })
    // 'hang', 'lose-response', 'query-hang': 응답하지 않고 붙잡는다.
    else page.held.push(requestId)
  }
  await send('Runtime.enable')
  await send('Page.enable')

  const js = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.result.value
  const mainText = () => js(`document.querySelector('main')?.innerText.replace(/\\n+/g, ' / ')`)
  const wait = async (expression, label) => {
    for (let i = 0; i < 150; i++) {
      if (await js(expression)) return
      await sleep(200)
    }
    throw new Error(`시간 초과: ${label} :: ${await mainText()}`)
  }
  const has = (text) => wait(`!!document.querySelector('main')?.innerText.includes(${JSON.stringify(text)})`, text)
  const click = async (selector, text = '') => {
    const find = `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.includes(${JSON.stringify(text)}) && !e.disabled)`
    await wait(`!!(${find})`, `${selector} ${text}`)
    await js(`(${find}).click()`)
    await sleep(300)
  }
  const type = async (selector, value) => {
    await wait(`!!document.querySelector(${JSON.stringify(selector)})`, selector)
    await js(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.focus(); e.select() })()`)
    await send('Input.insertText', { text: value })
  }
  const choose = async (selector, value) => {
    await wait(`!!document.querySelector(${JSON.stringify(selector)})`, selector)
    await js(`(() => { const e = document.querySelector(${JSON.stringify(selector)});
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, ${JSON.stringify(value)});
      e.dispatchEvent(new Event('change', { bubbles: true })) })()`)
    await sleep(300)
  }

  Object.assign(page, {
    send, js, wait, has, click, type, choose, mainText,
    async go(hash) { await js(`location.hash = ${JSON.stringify(hash)}`); await sleep(500) },
    async open(hash = '') { await send('Page.navigate', { url: base + hash }); await sleep(2000) },
    async reload() { await send('Page.reload'); await sleep(2500) },
    async intercept(fault, match = '/cart/') {
      page.fault = fault
      page.match = match
      page.hits = 0
      page.held = []
      if (!fault) return send('Fetch.disable')
      return send('Fetch.enable', {
        patterns: [{
          urlPattern: fault.startsWith('query') ? '*:runQuery*' : fault.startsWith('read') ? '*:batchGet*' : '*:commit*',
          // 'lose-…'는 서버가 처리한 뒤의 응답 단계에서 가로챈다.
          requestStage: fault.startsWith('lose') ? 'Response' : 'Request',
        }],
      })
    },
    /** 붙잡은 요청을 그대로 보낸다. */
    async release() {
      page.fault = null
      for (const requestId of page.held.splice(0)) await send('Fetch.continueRequest', { requestId })
      await send('Fetch.disable')
    },
    async waitHit() {
      for (let i = 0; i < 75 && !page.hits; i++) await sleep(200)
      if (!page.hits) throw new Error('장애를 낼 요청이 잡히지 않았습니다.')
    },
  })
  return page
}

const running = []

export async function launch(profileDir, base) {
  const port = 9340 + running.length
  const child = spawn(executable(), [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, '--no-first-run', 'about:blank',
  ])
  let target
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200)
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((item) => item.type === 'page') } catch { /* 아직 준비 중 */ }
  }
  const page = await connect(target.webSocketDebuggerUrl, base)
  running.push({ child, page })
  await page.open()
  const newTab = async () => {
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${base}`, { method: 'PUT' })).json()
    const other = await connect(tab.webSocketDebuggerUrl, base)
    await sleep(2000)
    return other
  }
  return { page, newTab }
}

export async function closeAll() {
  for (const { child, page } of running) {
    page.send('Browser.close')
    await sleep(1000)
    child.kill()
  }
}
