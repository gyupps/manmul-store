// 장바구니와 로그인 상태. 비회원은 이 브라우저(localStorage), 회원은 Firestore에 저장한다.
// 데이터 구조와 허용 범위는 firestore.rules와 함께 바꾼다.
import { onAuthStateChanged } from 'firebase/auth'
import {
  collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch,
} from 'firebase/firestore/lite'
import { useSyncExternalStore } from 'react'
import { auth, db } from '../firebase'

export const MAX_QUANTITY = 99
const GUEST_KEY = 'manmul-store:cart:v1'
const PENDING_KEY = 'manmul-store:cart-merge:v1'
// 비회원 장바구니를 바꾸는 병합과 주문은 같은 이름의 잠금을 쓴다.
export const GUEST_LOCK = PENDING_KEY

export type CartItems = Record<string, number>

interface CartState {
  /** 로그인 확인과 장바구니 불러오기가 끝났는지 */
  ready: boolean
  user: { uid: string; email: string } | null
  items: CartItems
  error: string
}

const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1))

export function readGuest(): CartItems {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '{}')
    return Object.fromEntries(
      Object.entries(saved ?? {})
        .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
        .map(([id, quantity]) => [id, clamp(quantity)]),
    )
  } catch {
    return {}
  }
}

/** 저장에 실패하면 false */
export function writeGuest(items: CartItems) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

let state: CartState = { ready: !auth, user: null, items: auth ? {} : readGuest(), error: '' }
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

// 저장을 시도한 병합 기록. 서버에는 반영됐는데 응답 전에 화면이 닫힌 경우를 가려낸다.
interface PendingMerge {
  uid: string
  guest: CartItems
  targets: CartItems
}

function readPending(): PendingMerge | null {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null')
  } catch {
    return null
  }
}

// 서버에 반영이 확인된 수량만 비회원 장바구니에서 뺀다.
function settleMerge(merged: CartItems) {
  const rest = Object.entries(readGuest())
    .map(([id, quantity]) => [id, quantity - (merged[id] ?? 0)] as const)
    .filter(([, quantity]) => quantity > 0)
  writeGuest(Object.fromEntries(rest))
  localStorage.removeItem(PENDING_KEY)
}

// 비회원 때 담은 상품을 회원 장바구니에 더한다.
// 서버 저장이 확인되기 전에는 브라우저에서 지우지 않는다.
async function mergeGuest(uid: string) {
  if (Object.keys(readGuest()).length === 0) return
  const saved = await fetchItems(uid)

  const pending = readPending()
  // batch는 전부 반영되거나 전부 실패하므로, 목표 수량이 모두 같으면 이미 저장된 것이다.
  if (pending?.uid === uid && Object.entries(pending.targets).every(([id, quantity]) => saved[id] === quantity)) {
    settleMerge(pending.guest)
  }

  const guest = readGuest()
  if (Object.keys(guest).length === 0) return
  const targets = Object.fromEntries(
    Object.entries(guest).map(([id, quantity]) => [id, clamp((saved[id] ?? 0) + quantity)]),
  )
  localStorage.setItem(PENDING_KEY, JSON.stringify({ uid, guest, targets } satisfies PendingMerge))
  const batch = writeBatch(db!)
  for (const [id, quantity] of Object.entries(targets)) batch.set(itemRef(uid, id), entry(quantity))
  await batch.commit()
  settleMerge(guest)
}

// 여러 탭이 동시에 로그인 상태가 되므로 한 탭씩 프로필을 만들고 병합한다.
// (동시에 만들면 뒤의 쓰기가 createdAt 수정이 되어 규칙에서 거부된다.)
async function prepareAccount(uid: string, email: string) {
  const prepare = async () => {
    await ensureProfile(uid, email)
    await mergeGuest(uid)
  }
  await (navigator.locks ? navigator.locks.request(GUEST_LOCK, prepare) : prepare())
}

const isCurrent = (uid: string) => state.user?.uid === uid

if (auth) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      update({ ready: true, user: null, items: readGuest(), error: '' })
      return
    }
    const { uid } = user
    const email = user.email ?? ''
    update({ ready: false, user: { uid, email }, items: {}, error: '' })
    enqueue(async () => {
      if (!isCurrent(uid)) return
      await prepareAccount(uid, email)
      const items = await fetchItems(uid)
      if (isCurrent(uid)) update({ ready: true, items })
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

// change는 현재 장바구니를 받아 해당 상품의 새 수량을 돌려준다(0이면 삭제).
async function setItem(productId: string, change: (items: CartItems) => number): Promise<boolean> {
  const uid = state.user?.uid
  const apply = (items: CartItems) => {
    const next = { ...items }
    const quantity = change(items)
    if (quantity > 0) next[productId] = clamp(quantity)
    else delete next[productId]
    return next
  }

  if (!uid) {
    const items = apply(readGuest())
    const saved = writeGuest(items)
    update({ items: saved ? items : state.items, error: saved ? '' : '이 브라우저에 장바구니를 저장할 수 없습니다.' })
    return saved
  }

  try {
    await enqueue(async () => {
      const next = apply(await fetchItems(uid))
      if (productId in next) await setDoc(itemRef(uid, productId), entry(next[productId]))
      else await deleteDoc(itemRef(uid, productId))
      if (isCurrent(uid)) update({ items: next, error: '' })
    })
    return true
  } catch (error) {
    console.warn('장바구니 저장 실패', error)
    if (isCurrent(uid)) update({ error: '장바구니를 저장하지 못했습니다. 연결 상태를 확인해 주세요.' })
    return false
  }
}

export const addToCart = (productId: string, quantity: number) =>
  setItem(productId, (items) => (items[productId] ?? 0) + clamp(quantity))
export const setQuantity = (productId: string, quantity: number) =>
  setItem(productId, () => clamp(quantity))
export const removeFromCart = (productId: string) => setItem(productId, () => 0)
