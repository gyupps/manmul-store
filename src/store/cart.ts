// 장바구니와 로그인 상태. 비회원은 이 브라우저(localStorage), 회원은 Firestore에 저장한다.
// 데이터 구조와 허용 범위는 firestore.rules와 함께 바꾼다.
import { onAuthStateChanged } from 'firebase/auth'
import {
  collection, deleteDoc, doc, getDoc, getDocs, increment, runTransaction, serverTimestamp, setDoc,
} from 'firebase/firestore/lite'
import { useSyncExternalStore } from 'react'
import { auth, db } from '../firebase'

export const MAX_QUANTITY = 99
const GUEST_KEY = 'manmul-store:cart:v1'
// 비회원 저장 값을 바꾸는 담기·병합·주문은 모두 이 잠금 안에서 한다.
const GUEST_LOCK = 'manmul-store:cart'

export type CartItems = Record<string, number>

interface CartState {
  /** 로그인 확인과 장바구니 불러오기가 끝났는지 */
  ready: boolean
  user: { uid: string; email: string } | null
  items: CartItems
  /** 장바구니를 읽거나 쓰지 못함 */
  error: string
  /** 장바구니는 보이지만 알려야 할 일(비회원 상품을 옮기지 못함) */
  notice: string
}

const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1))

// ── 비회원 저장 값 ─────────────────────────────
// 상품 수량과 처리 중인 기록을 한 값에 담아 한 번의 쓰기로 함께 바꾼다.
// 상품 id에는 '$'가 없으므로 기록용 키와 겹치지 않는다.

/** 계정으로 옮기는 중인 상품. 다른 계정은 가져가지 못한다. */
interface Merge {
  id: string
  uid: string
  items: CartItems
}

interface GuestRecord {
  items: CartItems
  merges: Merge[]
  /** 장바구니 차감은 끝났지만 주문 기록의 표시가 아직 남은 주문 */
  orders: string[]
}

function readRecord(): GuestRecord {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '{}') ?? {}
    return {
      items: Object.fromEntries(
        Object.entries(saved)
          .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
          .map(([id, quantity]) => [id, clamp(quantity)]),
      ),
      merges: Array.isArray(saved.$merges) ? saved.$merges : [],
      orders: Array.isArray(saved.$orders) ? saved.$orders : [],
    }
  } catch {
    return { items: {}, merges: [], orders: [] }
  }
}

/** 저장할 수 없으면 예외 */
function writeRecord({ items, merges, orders }: GuestRecord) {
  localStorage.setItem(GUEST_KEY, JSON.stringify({
    ...items,
    ...(merges.length > 0 && { $merges: merges }),
    ...(orders.length > 0 && { $orders: orders }),
  }))
}

function tryWriteRecord(record: GuestRecord) {
  try {
    writeRecord(record)
    return true
  } catch {
    return false
  }
}

export const readGuest = () => readRecord().items

export const isGuestOrderApplied = (orderId: string) => readRecord().orders.includes(orderId)

/** 주문 수량을 뺀 장바구니와 '이 주문은 처리함'을 함께 저장한다. */
export const applyGuestOrder = (orderId: string, items: CartItems) => {
  const record = readRecord()
  return tryWriteRecord({ ...record, items, orders: [...record.orders, orderId] })
}

export const forgetGuestOrder = (orderId: string) => {
  const record = readRecord()
  tryWriteRecord({ ...record, orders: record.orders.filter((id) => id !== orderId) })
}

/** 지정한 계정이 아닌 계정으로 옮기던 중이라 보관 중인 수량 */
export const heldQuantity = (uid?: string) =>
  readRecord().merges
    .filter((merge) => merge.uid !== uid)
    .reduce((sum, merge) => sum + Object.values(merge.items).reduce((a, b) => a + b, 0), 0)

// 비회원 장바구니를 바꾸기 전에 먼저 끝내야 하는 일(중단된 주문 차감).
const settlers: (() => void)[] = []
export function beforeGuestChange(settle: () => void) {
  settlers.push(settle)
}
const settle = () => settlers.forEach((run) => run())

export async function withGuestLock<T>(task: () => T | Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(GUEST_LOCK, async () => task()) : task()
}

// ── 화면 상태 ─────────────────────────────
let state: CartState = { ready: !auth, user: null, items: auth ? {} : readGuest(), error: '', notice: '' }
const listeners = new Set<() => void>()

function update(next: Partial<CartState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const useCart = () => useSyncExternalStore(subscribe, () => state)

// Firestore 작업은 순서대로 실행해 서로 덮어쓰지 않게 한다.
let queue: Promise<unknown> = Promise.resolve()
export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task)
  queue = result.catch(() => {})
  return result
}

export const itemRef = (uid: string, productId: string) => doc(db!, 'users', uid, 'cart', productId)
export const entry = (quantity: number) => ({ quantity: clamp(quantity), updatedAt: serverTimestamp() })

async function fetchItems(uid: string): Promise<CartItems> {
  const snapshot = await getDocs(collection(db!, 'users', uid, 'cart'))
  return Object.fromEntries(snapshot.docs.map((item) => [item.id, clamp(item.data().quantity)]))
}

async function ensureProfile(uid: string, email: string) {
  const ref = doc(db!, 'users', uid)
  if (!(await getDoc(ref)).exists()) await setDoc(ref, { email, createdAt: serverTimestamp() })
}

// ── 로그인 시 병합 ─────────────────────────────
// 수량 변경과 병합 ID의 처리 기록을 한 트랜잭션에 저장해, 몇 번을 다시 해도 한 번만 더한다.
async function applyMerge(uid: string, merge: Merge) {
  const processed = doc(db!, 'users', uid, 'merges', merge.id)
  await runTransaction(db!, async (transaction) => {
    if ((await transaction.get(processed)).exists()) return
    const added = Object.entries(merge.items)
    const current: number[] = []
    for (const [id] of added) current.push((await transaction.get(itemRef(uid, id))).data()?.quantity ?? 0)
    added.forEach(([id, quantity], index) => transaction.set(itemRef(uid, id), entry(current[index] + quantity)))
    transaction.set(processed, { createdAt: serverTimestamp() })
  })
}

const withoutMerge = (record: GuestRecord, id: string) => ({
  ...record,
  merges: record.merges.filter((merge) => merge.id !== id),
})

async function mergeGuest(uid: string) {
  settle()
  const record = readRecord()
  if (Object.keys(record.items).length > 0) {
    // 보내기 전에 대상 계정과 ID를 고정한다. 저장할 수 없으면 아무것도 보내지 않는다.
    record.merges.push({ id: crypto.randomUUID(), uid, items: record.items })
    writeRecord({ ...record, items: {} })
  }
  for (const merge of readRecord().merges.filter((item) => item.uid === uid)) {
    try {
      await applyMerge(uid, merge)
    } catch (error) {
      // 서버가 거부했다면 반영되지 않은 것이므로 비회원 장바구니로 돌려놓는다.
      // 연결 오류처럼 결과를 모르면 보관해 두고 같은 계정에서 다시 시도한다.
      if ((error as { code?: string }).code === 'permission-denied' && auth?.currentUser?.uid === uid) {
        const latest = readRecord()
        for (const [id, quantity] of Object.entries(merge.items)) {
          latest.items[id] = clamp((latest.items[id] ?? 0) + quantity)
        }
        writeRecord(withoutMerge(latest, merge.id))
      }
      throw error
    }
    // 정리에 실패하면 기록이 남고, 다음 시도는 서버의 처리 기록을 보고 더하지 않는다.
    writeRecord(withoutMerge(readRecord(), merge.id))
  }
}

// 여러 탭이 동시에 로그인 상태가 되므로 한 탭씩 프로필을 만들고 병합한다.
// (동시에 만들면 뒤의 쓰기가 createdAt 수정이 되어 규칙에서 거부된다.)
// 반환값은 병합하지 못했을 때의 안내문
function prepareAccount(uid: string, email: string) {
  return withGuestLock(async () => {
    await ensureProfile(uid, email)
    try {
      await mergeGuest(uid)
      return ''
    } catch (error) {
      console.warn('장바구니 병합 실패', error)
      return readRecord().merges.some((merge) => merge.uid === uid)
        ? '비회원 때 담은 상품을 계정으로 옮기는 일을 마치지 못했습니다. 새로고침하면 이어서 처리합니다.'
        : '비회원 때 담은 상품을 계정으로 옮기지 못했습니다. 상품은 이 브라우저에 남아 있습니다.'
    }
  })
}

const isCurrent = (uid: string) => state.user?.uid === uid

if (auth) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      update({ ready: true, user: null, items: readGuest(), error: '', notice: '' })
      return
    }
    const { uid } = user
    const email = user.email ?? ''
    update({ ready: false, user: { uid, email }, items: {}, error: '', notice: '' })
    enqueue(async () => {
      if (!isCurrent(uid)) return
      const notice = await prepareAccount(uid, email)
      const items = await fetchItems(uid)
      if (isCurrent(uid)) update({ ready: true, items, notice })
    }).catch((error) => {
      console.warn('장바구니 불러오기 실패', error)
      if (isCurrent(uid)) {
        update({ ready: true, error: '계정의 장바구니를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.' })
      }
    })
  })
}

/** 주문처럼 장바구니 밖에서 바꾼 뒤 화면의 내용을 다시 맞춘다. */
export async function refreshCart() {
  const uid = state.user?.uid
  if (!uid) {
    if (state.ready) update({ items: readGuest() })
    return
  }
  try {
    await enqueue(async () => {
      const items = await fetchItems(uid)
      if (isCurrent(uid)) update({ items, error: '' })
    })
  } catch (error) {
    console.warn('장바구니 새로고침 실패', error)
  }
}

// 다른 탭에서 바꾼 비회원 장바구니를 반영한다.
window.addEventListener('storage', (event) => {
  if (event.key === GUEST_KEY && state.ready && !state.user) update({ items: readGuest() })
})

// ── 담기·수량 변경·삭제 ─────────────────────────────
/** add는 더할 수량, set은 새 수량(0이면 삭제) */
type Change = { add: number } | { set: number }

function setGuestItem(productId: string, change: Change) {
  return withGuestLock(() => {
    settle()
    const record = readRecord()
    const quantity = 'add' in change ? (record.items[productId] ?? 0) + change.add : change.set
    if (quantity > 0) record.items[productId] = clamp(quantity)
    else delete record.items[productId]
    const saved = tryWriteRecord(record)
    if (!state.user) {
      update({ items: saved ? record.items : state.items, error: saved ? '' : '이 브라우저에 장바구니를 저장할 수 없습니다.' })
    }
    return saved
  })
}

async function writeMemberItem(uid: string, productId: string, change: Change) {
  const ref = itemRef(uid, productId)
  if ('set' in change) {
    return change.set > 0 ? setDoc(ref, entry(change.set)) : deleteDoc(ref)
  }
  // 읽은 값에 더하지 않고 서버에서 더한다. 그사이의 주문 차감이나 다른 담기를 덮어쓰지 않는다.
  try {
    await setDoc(ref, { quantity: increment(change.add), updatedAt: serverTimestamp() }, { merge: true })
  } catch (error) {
    // 99개를 넘어 거부된 경우에만 99개로 맞춘다.
    if ((error as { code?: string }).code !== 'permission-denied') throw error
    if (((await getDoc(ref)).data()?.quantity ?? 0) + change.add <= MAX_QUANTITY) throw error
    await setDoc(ref, entry(MAX_QUANTITY))
  }
}

async function setItem(productId: string, change: Change): Promise<boolean> {
  const uid = state.user?.uid
  if (!uid) return setGuestItem(productId, change)

  return enqueue(async () => {
    let saved = true
    try {
      await writeMemberItem(uid, productId, change)
    } catch (error) {
      console.warn('장바구니 저장 실패', error)
      saved = false
    }
    // 실패했더라도 서버의 실제 내용을 다시 보여 준다.
    const items = await fetchItems(uid).catch(() => null)
    if (isCurrent(uid)) {
      update({ ...(items && { items }), error: saved ? '' : '장바구니를 저장하지 못했습니다. 연결 상태를 확인해 주세요.' })
    }
    return saved
  })
}

export const addToCart = (productId: string, quantity: number) => setItem(productId, { add: clamp(quantity) })
export const setQuantity = (productId: string, quantity: number) => setItem(productId, { set: clamp(quantity) })
export const removeFromCart = (productId: string) => setItem(productId, { set: 0 })
