import { useEffect, useRef, useState } from 'react'
import { CatalogStatus } from '../components/CatalogStatus'
import { LawSpecForm } from '../components/LawSpecSheet'
import { OrderLines } from '../components/OrderLines'
import { refreshCart, useCart } from '../store/cart'
import { reloadCatalog, useCatalog } from '../store/catalog'
import { saveCustomOrder } from '../store/lawOrderMarks'
import { abandonReservation, getOrder, MAX_LINES, OrderChanged, OrderConflict, placeOrder, recoverOrder, type OrderLine, type OrderSource, type Owner } from '../store/orders'
import { useSession } from '../store/session'
import { lawOrder, parseCount } from '../story/lawOrder'

// 뒤로 가기로 확인 화면에 돌아와 다시 주문하지 않도록 기록을 바꿔치기한다.
const showCompleted = (id: string) => window.location.replace(`#/orders/${id}?done=1`)

export function CheckoutPage({ params }: { params: URLSearchParams }) {
  const { ready, user } = useSession()
  if (!ready) return <p className="section empty" role="status">로그인 상태를 확인하는 중입니다.</p>
  if (user && !user.emailVerified) {
    return (
      <section className="section empty">
        <h1>주문 확인</h1>
        <p>회원 주문은 이메일 인증을 마친 뒤 할 수 있습니다. 장바구니는 그대로 있습니다.</p>
        <a className="button" href="#/account">인증하러 가기</a>
      </section>
    )
  }
  const buy = params.get('buy')
  const quantity = Number(params.get('quantity') ?? '1')
  // 커스텀 주문은 지정한 상품의 바로 구매에서만 인정한다.
  const custom = params.get('custom') === '1' && buy === lawOrder.productId
  // 계정이나 주문 대상이 바뀌면 처음부터 다시 만든다.
  return <Checkout key={`${user?.uid}|${buy}|${quantity}|${custom}`} owner={user?.uid ?? null} buy={buy} quantity={quantity} custom={custom} />
}

function Checkout({ owner, buy, quantity, custom }: { owner: Owner; buy: string | null; quantity: number; custom: boolean }) {
  const catalog = useCatalog()
  const cart = useCart()
  const source: OrderSource = buy === null ? 'cart' : 'buy'
  // 커스텀 주문은 주문 번호를 따로 예약해 일반 바로 구매와 섞이지 않게 한다.
  const key = buy === null ? 'cart' : `${custom ? 'custom' : 'buy'}:${buy}`
  const [checked, setChecked] = useState<'checking' | 'ok' | 'failed'>('checking')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const alive = useRef(true)
  // 커스텀 주문은 사양과 수량을 이 화면에서 직접 정한다.
  const [specs, setSpecs] = useState<string[]>(() => lawOrder.specs.map(() => ''))
  const [typedQuantity, setTypedQuantity] = useState(() => String(quantity))
  const [tried, setTried] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  const specValues = specs.map((text) => parseCount(text, lawOrder.specMin, lawOrder.specMax))
  const chosenQuantity = custom ? parseCount(typedQuantity, 1, 99) : quantity
  const inputsReady = !custom || (chosenQuantity !== null && specValues.every((value) => value !== null))

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => { reloadCatalog() }, [])

  // 이전 시도가 이미 저장됐다면 새 주문 대신 그 결과를 보여 준다.
  useEffect(() => {
    let active = true
    recoverOrder(owner, key)
      .then((order) => {
        if (!active) return
        if (order) showCompleted(order.id)
        else setChecked('ok')
      })
      .catch((caught) => {
        console.warn('이전 주문 확인 실패', caught)
        if (active) setChecked('failed')
      })
    return () => { active = false }
  }, [owner, key, attempt])

  const products = catalog.products
  const wanted = buy === null ? cart.items : { [buy]: chosenQuantity ?? 0 }
  const lines: OrderLine[] = products
    .filter((product) => Object.hasOwn(wanted, product.id))
    .map((product) => ({ productId: product.id, name: product.name!, unitPrice: product.price!, quantity: wanted[product.id] }))
  const excluded = Object.keys(wanted).length - lines.length
  const validQuantity = custom || (Number.isInteger(quantity) && quantity >= 1 && quantity <= 99)
  const cartLoading = buy === null && (!cart.ready || (cart.user?.uid ?? null) !== owner)

  // 사용자가 본 내용. 가격·수량·대상이 바뀌면 다시 확인해야 확정할 수 있다.
  // 직접 바꾸는 커스텀 수량은 '주문 내용이 바뀜'으로 보지 않는다.
  const signature = JSON.stringify(custom ? lines.map((line) => ({ ...line, quantity: 0 })) : lines)
  const [seen, setSeen] = useState<string | null>(null)
  const showing = checked === 'ok' && !cartLoading && catalog.status === 'ready' && lines.length > 0
  if (showing && seen === null) setSeen(signature)
  const changed = seen !== null && seen !== signature

  const confirm = async () => {
    if (submitting.current) return
    setTried(true)
    if (!inputsReady) {
      setError('사양과 수량을 확인해 주세요. 빈칸이나 범위를 벗어난 값이 있습니다.')
      return
    }
    submitting.current = true
    setBusy(true)
    setError('')
    setConflict(null)
    try {
      // 사양을 저장하지 못하면 주문을 보내지 않는다. 이미 접수된 번호의 사양은 바꾸지 않는다.
      const onReserved = custom ? async (id: string) => {
        if (await getOrder(owner, id)) return
        try {
          saveCustomOrder(owner, id, specValues as number[])
        } catch (caught) {
          console.warn('사양 저장 실패', caught)
          throw new OrderChanged('이 브라우저에 사양서를 저장할 수 없어 주문을 보내지 않았습니다. 저장 공간과 설정을 확인해 주세요.')
        }
      } : undefined
      // 사양과 수량이 같을 때만 같은 주문 번호의 재시도로 본다.
      const signature = custom ? JSON.stringify([chosenQuantity, ...specValues]) : undefined
      const order = await placeOrder({ owner, key, source, lines, signature, onReserved })
      refreshCart()
      if (alive.current) showCompleted(order.id)
    } catch (caught) {
      console.warn('주문 실패', caught)
      if (caught instanceof OrderChanged) await Promise.all([reloadCatalog(), refreshCart()])
      if (!alive.current) return
      if (caught instanceof OrderConflict) setConflict(caught.orderId)
      setError(caught instanceof OrderChanged
        ? caught.message
        : '주문을 저장하지 못했습니다. 장바구니는 지우지 않았습니다. 다시 시도해도 같은 주문 번호를 쓰므로 중복되지 않습니다.')
      setBusy(false)
      submitting.current = false
    }
  }

  const startNewOrder = async () => {
    if (!conflict || submitting.current) return
    submitting.current = true
    setBusy(true)
    try {
      const accepted = await abandonReservation(owner, key, conflict)
      // 이전 주문이 이미 접수됐다면 새로 보내지 않고 그 주문을 보여 준다.
      if (accepted) return showCompleted(accepted.id)
      setConflict(null)
      setError('새 주문 번호로 보낼 수 있습니다. 내용을 확인한 뒤 ‘주문 확정’을 눌러 주세요.')
    } catch (caught) {
      console.warn('이전 주문 확인 실패', caught)
      setError('이전 주문의 접수 여부를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    }
    setBusy(false)
    submitting.current = false
  }

  let body
  if (checked === 'failed') {
    body = (
      <div className="empty">
        <p role="alert">이전 주문의 저장 여부를 확인하지 못했습니다. 연결을 확인해 주세요.</p>
        <button type="button" onClick={() => { setChecked('checking'); setAttempt(attempt + 1) }}>다시 확인</button>
      </div>
    )
  } else if (checked === 'checking' || cartLoading) {
    body = <p className="empty" role="status">주문 내용을 준비하는 중입니다.</p>
  } else if (catalog.status !== 'ready') {
    body = <CatalogStatus status={catalog.status} />
  } else if (buy === null && cart.error) {
    body = <p className="empty" role="alert">{cart.error}</p>
  } else if (lines.length === 0 || (buy !== null && !validQuantity)) {
    body = (
      <div className="empty">
        {error && <p role="alert">{error}</p>}
        <p>{buy !== null && !validQuantity ? '수량은 1~99개로 골라 주세요.' : '주문할 수 있는 상품이 없습니다.'}</p>
        <a className="button" href="#/products">상품 둘러보기</a>
      </div>
    )
  } else {
    body = (
      <>
        {excluded > 0 && <p>지금은 볼 수 없는 상품 {excluded}종은 주문에서 제외하며 장바구니에 남습니다.</p>}
        {custom && (
          <LawSpecForm values={specs} quantity={typedQuantity} disabled={busy} showMissing={tried}
            onValues={(next) => { setSpecs(next); setError('') }}
            onQuantity={(next) => { setTypedQuantity(next); setError('') }} />
        )}
        {chosenQuantity === null ? <p>수량을 1~99개로 입력하면 합계를 표시합니다.</p> : <OrderLines lines={lines} />}
        {!owner && <p className="sub">비회원 주문 내역은 이 브라우저에만 저장됩니다.</p>}
        {lines.length > MAX_LINES && <p role="alert">한 번에 {MAX_LINES}종까지 주문할 수 있습니다. 장바구니를 나눠 주세요.</p>}
        {error && <p role="alert">{error}</p>}
        {conflict && <button type="button" disabled={busy} onClick={startNewOrder}>새 주문으로 보내기</button>}
        {changed && !busy && <p role="alert">주문 내용이 바뀌었습니다. 위 상품과 금액을 다시 확인해 주세요.</p>}
        <div className="actions">
          {changed && !busy ? (
            <button type="button" onClick={() => { setSeen(signature); setError('') }}>바뀐 내용 확인</button>
          ) : (
            <button type="button" className="primary" disabled={busy || lines.length > MAX_LINES} onClick={confirm}>
              {busy ? '접수하는 중' : '주문 확정'}
            </button>
          )}
        </div>
      </>
    )
  }

  return (
    <section className="section order">
      <h1>{custom ? '커스텀 주문 확인' : '주문 확인'}</h1>
      {body}
      <p><a href={buy === null ? '#/cart' : `#/product/${buy}`}>{buy === null ? '장바구니로 돌아가기' : '상품으로 돌아가기'}</a></p>
    </section>
  )
}
