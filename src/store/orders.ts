// 가상 주문. 비회원은 이 브라우저(localStorage), 회원은 users/{uid}/orders에 저장한다.
// 실제 결제가 아니며 이 기록을 결제나 유료 권한의 증명으로 쓰지 않는다.
// 데이터 구조와 허용 범위는 firestore.rules의 validOrder()와 함께 바꾼다.
import {
  collection, doc, getDoc, getDocs, orderBy, query, runTransaction, serverTimestamp, type DocumentSnapshot,
} from 'firebase/firestore/lite'
import { auth, db } from '../firebase'
import { notifyOrderPlaced } from '../story/orderPlaced'
import { enqueue, entry, GUEST_LOCK, itemRef, MAX_QUANTITY, readGuest, writeGuest, type CartItems } from './cart'

// 보안 규칙의 평가 한도에 맞춘 값이다.
export const MAX_LINES = 7
const GUEST_ORDERS_KEY = 'manmul-store:orders:v1'
const PENDING_KEY = 'manmul-store:checkout:v1'

export interface OrderLine {
  productId: string
  name: string
  unitPrice: number
  quantity: number
}

export type OrderSource = 'cart' | 'buy'

export interface Order {
  id: string
  items: OrderLine[]
  totalQuantity: number
  total: number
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

export const totals = (lines: OrderLine[]) => ({
  totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
  total: lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
})

const CHANGED_PRODUCT = '상품의 가격이나 판매 상태가 바뀌었습니다. 내용을 확인한 뒤 다시 주문해 주세요.'
const CHANGED_CART = '장바구니의 수량이 바뀌었습니다. 내용을 확인한 뒤 다시 주문해 주세요.'

// ── 진행 중인 주문 번호 ─────────────────────────────
// 저장이 확인될 때까지 같은 번호를 다시 써서 재시도·새로고침·응답 유실에도 한 건만 만든다.
const memory: Record<string, string> = {}

function readPending(): Record<string, string> {
  try {
    return { ...memory, ...JSON.parse(localStorage.getItem(PENDING_KEY) ?? '{}') }
  } catch {
    return { ...memory }
  }
}

function writePending(pending: Record<string, string>) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch { /* 저장할 수 없으면 이 화면에서만 기억한다. */ }
}

const slot = (owner: Owner, key: string) => `${owner ?? 'guest'}|${key}`

function newOrderId() {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '')
  return `MM-${date}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
}

function reserveId(owner: Owner, key: string) {
  const pending = readPending()
  const name = slot(owner, key)
  pending[name] ??= newOrderId()
  memory[name] = pending[name]
  writePending(pending)
  return pending[name]
}

// 대기 중이던 번호의 저장이 처음 확인된 때에만 한 번 알린다.
function finish(owner: Owner, key: string, order: Order) {
  const pending = readPending()
  const name = slot(owner, key)
  if (pending[name] !== order.id) return
  delete pending[name]
  delete memory[name]
  writePending(pending)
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
 * 장바구니가 주문 당시와 달라졌다면(이미 뺐거나 사용자가 바꿈) 건드리지 않는다.
 */
function settleGuestCart() {
  try {
    const orders = readGuestOrders()
    for (const order of orders) {
      if (!order.cartBefore) continue
      const cart = readGuest()
      for (const line of order.items) {
        if (cart[line.productId] !== order.cartBefore[line.productId]) continue
        const rest = cart[line.productId] - line.quantity
        if (rest > 0) cart[line.productId] = rest
        else delete cart[line.productId]
      }
      if (!writeGuest(cart)) return
      delete order.cartBefore
      writeGuestOrders(orders)
    }
  } catch (error) {
    console.warn('주문 후 장바구니 정리 실패', error)
  }
}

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
  const id = readPending()[slot(owner, key)]
  if (!id) return null
  const order = await getOrder(owner, id)
  if (order) finish(owner, key, order)
  return order
}

// ── 주문 ─────────────────────────────
interface Request {
  owner: Owner
  /** 'cart' 또는 'buy:상품id'. 같은 키의 재시도는 같은 주문 번호를 쓴다. */
  key: string
  source: OrderSource
  lines: OrderLine[]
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
  const write = async () => {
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
  }
  return navigator.locks ? navigator.locks.request(GUEST_LOCK, write) : write()
}

export async function placeOrder(request: Request): Promise<Order> {
  const { owner, key, lines } = request
  checkLines(lines)
  if ((auth?.currentUser?.uid ?? null) !== owner) throw new OrderChanged('로그인 상태가 바뀌었습니다. 내용을 다시 확인해 주세요.')
  const id = reserveId(owner, key)
  const order = owner ? await placeMemberOrder(owner, id, request) : await placeGuestOrder(id, request)
  // 그사이 계정이 바뀌었다면 번호를 남겨 두고, 그 계정이 돌아왔을 때 확인한다.
  if ((auth?.currentUser?.uid ?? null) === owner) finish(owner, key, order)
  return order
}
