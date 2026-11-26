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

export type CartItems = Record<string, number>

interface CartState {
  /** 로그인 확인과 장바구니 불러오기가 끝났는지 */
  ready: boolean
  user: { uid: string; email: string } | null
  items: CartItems
  error: string
}

const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1))

function readGuest(): CartItems {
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
function writeGuest(items: CartItems) {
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
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task)
  queue = result.catch(() => {})
  return result
}

const itemRef = (uid: string, productId: string) => doc(db!, 'users', uid, 'cart', productId)
const entry = (quantity: number) => ({ quantity: clamp(quantity), updatedAt: serverTimestamp() })

async function fetchItems(uid: string): Promise<CartItems> {
  const snapshot = await getDocs(collection(db!, 'users', uid, 'cart'))
  return Object.fromEntries(snapshot.docs.map((item) => [item.id, clamp(item.data().quantity)]))
}

async function ensureProfile(uid: string, email: string) {
  const ref = doc(db!, 'users', uid)
  if (!(await getDoc(ref)).exists()) await setDoc(ref, { email, createdAt: serverTimestamp() })
}

// 비회원 때 담은 상품을 회원 장바구니에 더한다. 실패하면 브라우저에 남긴다.
async function mergeGuest(uid: string) {
  const guest = readGuest()
  if (Object.keys(guest).length === 0) return
  writeGuest({})
  try {
    const saved = await fetchItems(uid)
    const batch = writeBatch(db!)
    for (const [id, quantity] of Object.entries(guest)) {
      batch.set(itemRef(uid, id), entry((saved[id] ?? 0) + quantity))
    }
    await batch.commit()
  } catch (error) {
    writeGuest(guest)
    throw error
  }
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
      await ensureProfile(uid, email)
      await mergeGuest(uid)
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
