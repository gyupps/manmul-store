import { useEffect, useRef, useState } from 'react'
import { CatalogStatus } from '../components/CatalogStatus'
import { OrderLines } from '../components/OrderLines'
import { refreshCart, useCart } from '../store/cart'
import { reloadCatalog, useCatalog } from '../store/catalog'
import { MAX_LINES, OrderChanged, placeOrder, recoverOrder, type OrderLine, type OrderSource, type Owner } from '../store/orders'
import { useSession } from '../store/session'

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
  // 계정이나 주문 대상이 바뀌면 처음부터 다시 만든다.
  return <Checkout key={`${user?.uid}|${buy}|${quantity}`} owner={user?.uid ?? null} buy={buy} quantity={quantity} />
}

function Checkout({ owner, buy, quantity }: { owner: Owner; buy: string | null; quantity: number }) {
  const catalog = useCatalog()
  const cart = useCart()
  const source: OrderSource = buy === null ? 'cart' : 'buy'
  const key = buy === null ? 'cart' : `buy:${buy}`
  const [checked, setChecked] = useState<'checking' | 'ok' | 'failed'>('checking')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const alive = useRef(true)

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
  const wanted = buy === null ? cart.items : { [buy]: quantity }
  const lines: OrderLine[] = products
    .filter((product) => Object.hasOwn(wanted, product.id))
    .map((product) => ({ productId: product.id, name: product.name!, unitPrice: product.price!, quantity: wanted[product.id] }))
  const excluded = Object.keys(wanted).length - lines.length
  const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= 99
  const cartLoading = buy === null && (!cart.ready || (cart.user?.uid ?? null) !== owner)

  // 사용자가 본 내용. 가격·수량·대상이 바뀌면 다시 확인해야 확정할 수 있다.
  const signature = JSON.stringify(lines)
  const [seen, setSeen] = useState<string | null>(null)
  const showing = checked === 'ok' && !cartLoading && catalog.status === 'ready' && lines.length > 0
  if (showing && seen === null) setSeen(signature)
  const changed = seen !== null && seen !== signature

  const confirm = async () => {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const order = await placeOrder({ owner, key, source, lines })
      refreshCart()
      if (alive.current) showCompleted(order.id)
    } catch (caught) {
      console.warn('주문 실패', caught)
      if (caught instanceof OrderChanged) await Promise.all([reloadCatalog(), refreshCart()])
      if (!alive.current) return
      setError(caught instanceof OrderChanged
        ? caught.message
        : '주문을 저장하지 못했습니다. 장바구니는 지우지 않았습니다. 다시 시도해도 같은 주문 번호를 쓰므로 중복되지 않습니다.')
      setBusy(false)
      submitting.current = false
    }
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
        <OrderLines lines={lines} />
        <p className="sub">가상 체험용 주문입니다. 실제 결제와 배송은 없으며 카드·주소·전화번호를 받지 않습니다.</p>
        {!owner && <p className="sub">비회원 주문 내역은 이 브라우저에만 저장됩니다.</p>}
        {lines.length > MAX_LINES && <p role="alert">한 번에 {MAX_LINES}종까지 주문할 수 있습니다. 장바구니를 나눠 주세요.</p>}
        {error && <p role="alert">{error}</p>}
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
      <h1>주문 확인</h1>
      {body}
      <p><a href={buy === null ? '#/cart' : `#/product/${buy}`}>{buy === null ? '장바구니로 돌아가기' : '상품으로 돌아가기'}</a></p>
    </section>
  )
}
