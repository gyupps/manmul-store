// 가상 주문. 비회원은 이 브라우저(localStorage), 회원은 users/{uid}/orders에 저장한다.
// 실제 결제가 아니며 이 기록을 결제나 유료 권한의 증명으로 쓰지 않는다.
// 데이터 구조와 허용 범위는 firestore.rules의 validOrder()와 함께 바꾼다.
import { exactLineAmount, storedAmount } from '../data/money'
import {
  collection, doc, getDoc, getDocs, orderBy, query, runTransaction, serverTimestamp, type DocumentSnapshot,
} from 'firebase/firestore/lite'
import { auth, db } from '../firebase'
import { notifyOrderPlaced } from '../story/orderPlaced'
import {
  applyGuestOrder, beforeGuestChange, enqueue, entry, forgetGuestOrder, isGuestOrderApplied, itemRef, MAX_QUANTITY,
  readGuest, withGuestLock, type CartItems,
} from './cart'
import { reserve, reservedId, takeReservation } from './reservations'

// 보안 규칙의 평가 한도에 맞춘 값이다.
export const MAX_LINES = 7
const GUEST_ORDERS_KEY = 'manmul-store:orders:v1'

export interface OrderLine {
  productId: string
  name: string
  unitPrice: number
  quantity: number
}

export type OrderSource = 'cart' | 'buy' | 'custom'

export interface Order {
  id: string
  items: OrderLine[]
  totalQuantity: number
  total: number | string
  status: 'received'
  source: OrderSource
  createdAt: number
}

/** 비회원 주문에만 있다. 장바구니에서 아직 빼지 못한 수량의 '빼기 전' 값 */
type GuestOrder = Order & { cartBefore?: CartItems }

/** 회원 uid, 비회원은 null */
export type Owner = string | null

/** 주문을 만들지 않았고 사용자가 다시 확인해야 한다. */
export class OrderChanged extends Error {}

/** 같은 주문 번호를 다른 내용으로 이미 시도했다. 새 주문으로 보낼지 사용자가 정한다. */
export class OrderConflict extends OrderChanged {
  readonly orderId: string
  constructor(orderId: string) {
    super('같은 주문 번호로 다른 사양이나 수량의 접수를 이미 시도했습니다. 지금 입력한 내용은 보내지 않았습니다. 이전과 같은 값으로 다시 확정하거나 새 주문으로 보낼 수 있습니다.')
    this.orderId = orderId
  }
}

export const totals = (lines: OrderLine[]) => ({
  totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
  total: storedAmount(lines.reduce((sum, line) => sum + exactLineAmount(line.unitPrice, line.quantity), 0n)),
})

const CHANGED_PRODUCT = '상품의 가격이나 판매 상태가 바뀌었습니다. 내용을 확인한 뒤 다시 주문해 주세요.'
const CHANGED_CART = '장바구니의 수량이 바뀌었습니다. 내용을 확인한 뒤 다시 주문해 주세요.'

// ── 진행 중인 주문 번호 ─────────────────────────────
// 저장이 확인될 때까지 같은 번호를 다시 써서 재시도·새로고침·응답 유실에도 한 건만 만든다.
// 판단 기준은 탭이 함께 쓰는 보관소(reservations.ts)뿐이며 탭별 메모리에 두지 않는다.
const slot = (owner: Owner, key: string) => `${owner ?? 'guest'}|${key}`

const currentOwner = (): Owner => auth?.currentUser?.uid ?? null

function newOrderId() {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '')
  return `MM-${date}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
}

// 번호를 남길 수 없으면 새로고침 뒤 복구할 수 없으므로 주문을 보내지 않는다.
async function reserveId(owner: Owner, key: string, signature?: string) {
  let reserved
  try {
    reserved = await reserve(slot(owner, key), newOrderId(), signature)
  } catch (error) {
    console.warn('주문 번호 저장 실패', error)
    throw new OrderChanged('이 브라우저에 주문 번호를 저장할 수 없어 주문을 보내지 않았습니다. 저장 공간과 설정을 확인해 주세요.')
  }
  if (reserved.conflict) throw new OrderConflict(reserved.id)
  return reserved.id
}

// 대기 중이던 번호의 저장이 처음 확인된 때에만 한 번 알린다.
// 그사이 계정이 바뀌었다면 번호를 남겨 두고, 그 계정이 돌아왔을 때 처리한다.
async function finish(owner: Owner, key: string, order: Order) {
  const name = slot(owner, key)
  try {
    if (currentOwner() !== owner || !(await takeReservation(name, order.id))) return
    if (currentOwner() !== owner) {
      await reserve(name, order.id)
      return
    }
  } catch (error) {
    // 주문은 이미 저장됐다. 번호가 남으면 다음 확인 때 다시 처리한다.
    console.warn('주문 완료 처리 실패', error)
    return
  }
  notifyOrderPlaced({ orderId: order.id, productIds: order.items.map((line) => line.productId) })
}

// ── 비회원 저장소 ─────────────────────────────
function readGuestOrders(): GuestOrder[] {
  const raw = localStorage.getItem(GUEST_ORDERS_KEY)
  if (!raw) return []
  try {
    const saved: unknown = JSON.parse(raw)
    if (Array.isArray(saved)) return saved
  } catch { /* 아래에서 보관한다. */ }
  // 읽을 수 없는 기록은 덮어쓰기 전에 따로 남긴다.
  localStorage.setItem(`${GUEST_ORDERS_KEY}:broken`, raw)
  return []
}

const writeGuestOrders = (orders: GuestOrder[]) => localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(orders))

/**
 * 저장된 비회원 주문의 수량을 장바구니에서 뺀다. 중간에 멈춰도 다시 실행할 수 있다.
 * 뺐는지는 수량으로 추측하지 않고, 수량과 함께 저장한 주문 ID로 판단한다.
 * 아직 빼지 않았는데 장바구니가 주문 당시와 달라졌다면 사용자가 바꾼 것이므로 건드리지 않는다.
 */
function settleGuestCart() {
  try {
    const orders = readGuestOrders()
    for (const order of orders) {
      if (!order.cartBefore) continue
      if (!isGuestOrderApplied(order.id)) {
        const cart = readGuest()
        for (const line of order.items) {
          if (cart[line.productId] !== order.cartBefore[line.productId]) continue
          const rest = cart[line.productId] - line.quantity
          if (rest > 0) cart[line.productId] = rest
          else delete cart[line.productId]
        }
        if (!applyGuestOrder(order.id, cart)) return
      }
      delete order.cartBefore
      writeGuestOrders(orders)
      forgetGuestOrder(order.id)
    }
  } catch (error) {
    console.warn('주문 후 장바구니 정리 실패', error)
  }
}

// 담기나 병합이 장바구니를 바꾸기 전에도 먼저 정리한다.
beforeGuestChange(settleGuestCart)
settleGuestCart()

// ── 상품 재확인 ─────────────────────────────
function confirmLine(line: OrderLine, snapshot: DocumentSnapshot) {
  const product = snapshot.data()
  if (product?.visibility !== 'public' || product.name !== line.name || product.price !== line.unitPrice) {
    throw new OrderChanged(CHANGED_PRODUCT)
  }
}

// 비공개·없는 상품은 읽기 자체가 거부된다.
async function readProduct(read: () => Promise<DocumentSnapshot>) {
  try {
    return await read()
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') throw new OrderChanged(CHANGED_PRODUCT)
    throw error
  }
}

function checkLines(lines: OrderLine[]) {
  const ids = new Set(lines.map((line) => line.productId))
  const valid = lines.length > 0 && lines.length <= MAX_LINES && ids.size === lines.length &&
    lines.every((line) => Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= MAX_QUANTITY)
  if (!valid) throw new OrderChanged('주문할 상품과 수량을 확인해 주세요.')
}

// ── 조회 ─────────────────────────────
const orderRef = (uid: string, id: string) => doc(db!, 'users', uid, 'orders', id)

function toOrder(snapshot: DocumentSnapshot): Order {
  const data = snapshot.data()!
  return { ...data, id: snapshot.id, createdAt: data.createdAt.toMillis() } as Order
}

export async function getOrder(owner: Owner, id: string): Promise<Order | null> {
  if (!owner) {
    settleGuestCart()
    return readGuestOrders().find((order) => order.id === id) ?? null
  }
  const snapshot = await getDoc(orderRef(owner, id))
  return snapshot.exists() ? toOrder(snapshot) : null
}

export async function listOrders(owner: Owner): Promise<Order[]> {
  if (!owner) return readGuestOrders().toReversed()
  const snapshot = await getDocs(query(collection(db!, 'users', owner, 'orders'), orderBy('createdAt', 'desc')))
  return snapshot.docs.map(toOrder)
}

/** 이전 시도가 이미 저장됐는지 확인한다(새로고침·응답 유실 뒤). 확인에 실패하면 예외 */
export async function recoverOrder(owner: Owner, key: string) {
  const id = await reservedId(slot(owner, key))
  if (!id) return null
  const order = await getOrder(owner, id)
  // 조회하는 동안 계정이 바뀌었다면 아무것도 처리하지 않는다.
  if (!order || currentOwner() !== owner) return null
  await finish(owner, key, order)
  return order
}

// ── 주문 ─────────────────────────────
interface Request {
  owner: Owner
  /** 'cart' 또는 'buy:상품id'. 같은 키의 재시도는 같은 주문 번호를 쓴다. */
  key: string
  source: OrderSource
  lines: OrderLine[]
  /** 입력에 따라 주문 내용이 달라질 때, 같은 번호를 다시 쓸 수 있는 내용을 구분한다. */
  signature?: string
  /** 주문 번호가 정해진 직후, 전송 전에 한 번 이상 불린다. 예외를 던지면 주문을 보내지 않는다. */
  onReserved?: (orderId: string) => void | Promise<void>
}

async function placeMemberOrder(uid: string, id: string, { source, lines }: Request) {
  const ref = orderRef(uid, id)
  try {
    // 장바구니의 다른 작업과 순서를 맞춘다. 주문 기록과 장바구니는 함께 반영된다.
    await enqueue(() => runTransaction(db!, async (transaction) => {
      // 트랜잭션은 다시 실행될 수 있으므로 여기서는 읽기와 쓰기만 한다.
      if ((await transaction.get(ref)).exists()) return
      for (const line of lines) {
        confirmLine(line, await readProduct(() => transaction.get(doc(db!, 'products', line.productId))))
      }
      const rest: number[] = []
      if (source === 'cart') {
        for (const line of lines) {
          const quantity: number = (await transaction.get(itemRef(uid, line.productId))).data()?.quantity ?? 0
          if (quantity < line.quantity) throw new OrderChanged(CHANGED_CART)
          rest.push(quantity - line.quantity)
        }
      }
      transaction.set(ref, { items: lines, ...totals(lines), status: 'received', source, createdAt: serverTimestamp() })
      rest.forEach((quantity, index) => {
        const item = itemRef(uid, lines[index].productId)
        if (quantity > 0) transaction.set(item, entry(quantity))
        else transaction.delete(item)
      })
    }))
  } catch (error) {
    if (error instanceof OrderChanged) throw error
    // 응답을 못 받았거나 다른 탭이 먼저 저장했을 수 있다.
    if (!(await getDoc(ref)).exists()) throw error
  }
  const order = await getOrder(uid, id)
  if (!order) throw new Error('저장한 주문을 확인하지 못했습니다.')
  return order
}

async function placeGuestOrder(id: string, { source, lines }: Request) {
  const saved = await getOrder(null, id)
  if (saved) return saved
  for (const line of lines) {
    confirmLine(line, await readProduct(() => getDoc(doc(db!, 'products', line.productId))))
  }
  return withGuestLock(() => {
    // 확인하는 사이에 로그인했다면 비회원 주문을 만들지 않는다.
    if (auth?.currentUser) throw new OrderChanged('로그인 상태가 바뀌었습니다. 내용을 다시 확인해 주세요.')
    const orders = readGuestOrders()
    const existing = orders.find((order) => order.id === id)
    if (existing) return existing
    const order: GuestOrder = { id, items: lines, ...totals(lines), status: 'received', source, createdAt: Date.now() }
    if (source === 'cart') {
      const cart = readGuest()
      if (lines.some((line) => (cart[line.productId] ?? 0) < line.quantity)) throw new OrderChanged(CHANGED_CART)
      order.cartBefore = Object.fromEntries(lines.map((line) => [line.productId, cart[line.productId]]))
    }
    // 주문을 먼저 저장한다. 실패하면 장바구니는 그대로다.
    writeGuestOrders([...orders, order])
    settleGuestCart()
    return order
  })
}

/**
 * 충돌한 예약을 버리고 다음 확정이 새 번호를 받게 한다.
 * 이전 번호의 주문이 이미 접수됐다면 버리지 않고 그 주문을 돌려준다.
 */
export async function abandonReservation(owner: Owner, key: string, id: string) {
  const order = await getOrder(owner, id)
  if (order) {
    await finish(owner, key, order)
    return order
  }
  await takeReservation(slot(owner, key), id)
  return null
}

export async function placeOrder(request: Request): Promise<Order> {
  const { owner, key, lines } = request
  checkLines(lines)
  if (request.source === 'custom' && !owner) throw new OrderChanged('커스텀 주문은 회원 로그인 후 이용할 수 있습니다.')
  if (currentOwner() !== owner) throw new OrderChanged('로그인 상태가 바뀌었습니다. 내용을 다시 확인해 주세요.')
  const id = await reserveId(owner, key, request.signature)
  await request.onReserved?.(id)
  const order = owner ? await placeMemberOrder(owner, id, request) : await placeGuestOrder(id, request)
  await finish(owner, key, order)
  return order
}
