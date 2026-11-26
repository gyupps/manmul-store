// 방문자에게 보이는 상품. 원본은 Firestore의 products 컬렉션 하나다.
// src/data/products.json은 최초 이전용 원본일 뿐이며 조회 실패 때 대신 쓰지 않는다.
import { collection, getDocs, query, where } from 'firebase/firestore/lite'
import { useSyncExternalStore } from 'react'
import { db } from '../firebase'
import type { Product } from '../types'

interface Catalog {
  status: 'loading' | 'ready' | 'error'
  products: Product[]
}

let state: Catalog = { status: 'loading', products: [] }
const listeners = new Set<() => void>()

function update(next: Catalog) {
  state = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const useCatalog = () => useSyncExternalStore(subscribe, () => state)

let sequence = 0

export async function reloadCatalog() {
  const mine = ++sequence
  if (state.status === 'error') update({ status: 'loading', products: [] })
  try {
    if (!db) throw new Error('Firebase 설정이 없습니다.')
    // 보안 규칙과 맞게 공개 상품만 요청한다.
    const snapshot = await getDocs(query(collection(db, 'products'), where('visibility', '==', 'public')))
    const products = snapshot.docs
      .map((item) => ({ ...item.data(), id: item.id }) as Product)
      .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0))
    if (mine === sequence) update({ status: 'ready', products })
  } catch (error) {
    console.warn('상품 조회 실패', error)
    // 숨긴 상품이 남지 않도록 이전 목록도 비운다.
    if (mine === sequence) update({ status: 'error', products: [] })
  }
}

reloadCatalog()
