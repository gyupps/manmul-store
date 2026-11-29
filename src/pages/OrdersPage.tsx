import { useEffect, useState } from 'react'
import { LawOrderPanel } from '../components/LawOrderPanel'
import { makingLog, scarfId } from '../story/scarf'
import { OrderLines } from '../components/OrderLines'
import { formatPrice } from '../data'
import { documentLanguage, lawRecord, recordLanguage } from '../store/lawOrderMarks'
import { getOrder, listOrders, type Order, type Owner } from '../store/orders'
import { lawOrder } from '../story/lawOrder'
import { paymentMaterial } from '../story/payment'
import { StoreGlyphs } from '../components/StoreGlyphs'
import { useSession } from '../store/session'

const when = (time: number) => new Date(time).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })
const STATUS = { received: '접수 완료' }

export function OrdersPage({ id, done }: { id: string | null; done: boolean }) {
  const { ready, user } = useSession()
  if (!ready) return <p className="section empty" role="status">로그인 상태를 확인하는 중입니다.</p>
  const owner = user?.uid ?? null
  // 계정이 바뀌면 이전 계정의 내용과 진행 중인 조회를 버린다.
  const key = `${owner}|${id}`
  const note = !user
    ? '이 브라우저에 저장된 비회원 주문입니다.'
    : `${user.email} 계정의 주문입니다.`
  return (
    <section className="section order">
      <h1>{id ? '주문 상세' : '주문 내역'}</h1>
      <p className="sub">{note}</p>
      {id ? <Detail key={key} owner={owner} id={id} done={done} /> : <List key={key} owner={owner} />}
    </section>
  )
}

function useLoad<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<{ value: T } | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    load()
      .then((value) => { if (active) setResult({ value }) })
      .catch((error) => {
        console.warn('주문 조회 실패', error)
        if (active) setResult('failed')
      })
    return () => { active = false }
    // load는 계정·주문별로 key를 바꿔 다시 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])
  return { result, retry: () => { setResult(null); setAttempt(attempt + 1) } }
}

function Failed({ retry }: { retry: () => void }) {
  return (
    <div className="empty">
      <p role="alert">주문 내역을 불러오지 못했습니다.</p>
      <button type="button" onClick={retry}>다시 시도</button>
    </div>
  )
}

const loading = <p className="empty" role="status">주문 내역을 불러오는 중입니다.</p>

function List({ owner }: { owner: Owner }) {
  const { result, retry } = useLoad(() => listOrders(owner))
  if (result === 'failed') return <Failed retry={retry} />
  if (!result) return loading
  if (result.value.length === 0) {
    return (
      <div className="empty">
        <p>주문 내역이 없습니다.</p>
        <a className="button" href="#/products">상품 둘러보기</a>
      </div>
    )
  }
  return (
    <ul className="order-list">
      {result.value.map((order) => (
        <li key={order.id}>
          <a href={`#/orders/${order.id}`}>{order.id}</a>
          <span className="sub">{when(order.createdAt)} · {STATUS[order.status]}</span>
          <span>{order.items[0].name}{order.items.length > 1 && ` 외 ${order.items.length - 1}종`}</span>
          <strong>{formatPrice(order.total)}</strong>
        </li>
      ))}
    </ul>
  )
}

function DocumentLanguage({ owner }: { owner: Owner }) {
  const [state] = useState(() => documentLanguage(owner))
  useEffect(() => {
    if (state === 'new') recordLanguage(owner, 'read')
  }, [owner, state])
  return state && <div><dt>문서 언어</dt><dd className={state === 'new' ? 'language-arrived' : undefined}>지구</dd></div>
}

function Detail({ owner, id, done }: { owner: Owner; id: string; done: boolean }) {
  const [openedAt] = useState(() => Date.now())
  const { result, retry } = useLoad<Order | null>(() => getOrder(owner, id))
  if (result === 'failed') return <Failed retry={retry} />
  if (!result) return loading
  const order = result.value
  if (!order) {
    return (
      <div className="empty">
        <p>주문을 찾을 수 없습니다.</p>
        <a className="button" href="#/orders">주문 내역으로</a>
      </div>
    )
  }
  const custom = order.items.find((line) => line.productId === lawOrder.productId)
  const customCompleted = done && order.source === 'custom' && !!custom
  const record = custom ? lawRecord(owner, order.id) : null
  const details = (
    <>
      <dl className="specs">
        <div><dt>주문번호</dt><dd>{order.id}</dd></div>
        <div><dt>주문 시각</dt><dd>{when(order.createdAt)}</dd></div>
        {!done && !record && order.source !== 'custom' && <DocumentLanguage owner={owner} />}
        <div><dt>상태</dt><dd>{STATUS[order.status]}</dd></div>
      </dl>
      <OrderLines lines={order.items} />
      {order.items.some(line => line.productId === scarfId) && <section><h2>하얀 머플러 · 제작 현황</h2>
        <ol className="making-log">{makingLog(order.createdAt, openedAt).map(step => <li key={step.label}>
          <strong>{step.label}</strong> · {new Date(step.time).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })} {step.completed ? '작업 기록' : '예정'}
        </li>)}</ol></section>}
    </>
  )

  return (
    <>
      {done && <p className="done" role="status">주문이 접수되었습니다.<br />고객님의 소중한 {paymentMaterial(order.id) === '(외계어)로'
        ? <>(<span className="visually-hidden">외계어</span><StoreGlyphs word="payment" />)로</>
        : paymentMaterial(order.id)} 결제되었습니다.
        {customCompleted && <><br />주문 내역에서 주문번호를 선택해 접수 상태를 확인해 주세요.</>}
      </p>}
      {custom && record ? (
        <LawOrderPanel key={String(done)} owner={owner} orderId={order.id} quantity={custom.quantity}
          values={record.values} mark={record.mark} play={!done}>
          {details}
        </LawOrderPanel>
      ) : details}
      <p><a href="#/orders">{customCompleted ? '주문 내역 확인하기' : '주문 내역으로'}</a></p>
    </>
  )
}
