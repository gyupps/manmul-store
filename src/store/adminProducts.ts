// 관리자 상품 조회·저장·최초 이전. 입력 제한은 firestore.rules의 validProduct()와 함께 바꾼다.
import { collection, doc, getDoc, getDocs, runTransaction, serverTimestamp } from 'firebase/firestore/lite'
import { categories } from '../data'
import { db } from '../firebase'
import type { Product, Visibility } from '../types'

export interface ProductInput {
  name: string
  price: string
  categoryId: string
  description: string
  imagePath: string
}

const IMAGE_PATH = /^\/images\/[A-Za-z0-9_./-]{1,200}$/

/** 문제가 없으면 빈 문자열 */
export function validateProduct(input: ProductInput, id: string) {
  const name = input.name.trim()
  const description = input.description.trim()
  const price = Number(input.price)
  if (!name || name.length > 100) return '상품명을 1~100자로 입력해 주세요.'
  const catalogPrice = id === 'paper-catalog' && price === 2357111317232931
  if (!/^\d+$/.test(input.price.trim()) || (!catalogPrice && price > 100_000_000)) return '가격은 0~100,000,000 사이의 정수로 입력해 주세요.'
  if (!categories.some((item) => item.id === input.categoryId)) return '분류를 선택해 주세요.'
  if (!description || description.length > 5000) return '설명을 1~5,000자로 입력해 주세요.'
  if (input.imagePath.trim() && !IMAGE_PATH.test(input.imagePath.trim())) {
    return '이미지 경로는 /images/ 로 시작하고 영문·숫자·_ . / - 만 쓸 수 있습니다. 없으면 비워 두세요.'
  }
  return ''
}

export const inputToFields = (input: ProductInput) => ({
  name: input.name.trim(),
  price: Number(input.price),
  categoryId: input.categoryId,
  description: input.description.trim(),
  imagePath: input.imagePath.trim() || null,
})

export const newProductId = () => `p-${crypto.randomUUID().slice(0, 8)}`

const toProduct = (id: string, data: object) => ({ ...data, id }) as Product

export async function listAllProducts() {
  const snapshot = await getDocs(collection(db!, 'products'))
  return snapshot.docs
    .map((item) => toProduct(item.id, item.data()))
    .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0))
}

export async function getProduct(id: string) {
  const snapshot = await getDoc(doc(db!, 'products', id))
  return snapshot.exists() ? toProduct(id, snapshot.data()) : null
}

// 입력 화면에 없는 필드(요약, 구성, 순위)는 수정할 때 그대로 둔다.
export async function saveProduct(id: string, input: ProductInput, visibility: Visibility) {
  const ref = doc(db!, 'products', id)
  const fields = { ...inputToFields(input), visibility, updatedAt: serverTimestamp() }
  await runTransaction(db!, async (transaction) => {
    if ((await transaction.get(ref)).exists()) transaction.update(ref, fields)
    else transaction.set(ref, { ...fields, createdAt: serverTimestamp() })
  })
}

// 저장해 둔 상품 이미지(data/productImages.json)를 상품에 연결한다.
// 이미지가 없거나 임시 SVG인 상품만 바꾸고, 따로 지정한 이미지는 덮어쓰지 않는다.
export async function linkProductImages() {
  const images = (await import('../data/productImages.json')).default
  let linked = 0
  let kept = 0
  for (const [id, imagePath] of Object.entries(images)) {
    const ref = doc(db!, 'products', id)
    const result = await runTransaction(db!, async (transaction) => {
      const snapshot = await transaction.get(ref)
      if (!snapshot.exists()) return 'missing'
      const current: string | null = snapshot.data().imagePath
      if (current && current !== imagePath && !current.endsWith('.svg')) return 'kept'
      if (current === imagePath) return 'kept'
      transaction.update(ref, { imagePath, updatedAt: serverTimestamp() })
      return 'linked'
    })
    if (result === 'linked') linked++
    if (result === 'kept') kept++
  }
  return { linked, kept }
}

// 원본(data/products.json)의 BEST 순위를 저장된 상품에 반영한다. 순위 외의 상품 내용은 바꾸지 않는다.
export async function applyBestRanks() {
  const seed = (await import('../data/products.json')).default
  const ranked = seed.flatMap(({ id, bestRank }) => (bestRank ? [{ ref: doc(db!, 'products', id), bestRank }] : []))
  // 일부만 바뀌어 순위가 겹치지 않도록 한 트랜잭션으로 저장한다.
  return runTransaction(db!, async (transaction) => {
    let changed = 0
    let missing = 0
    const snapshots = await Promise.all(ranked.map(({ ref }) => transaction.get(ref)))
    ranked.forEach(({ ref, bestRank }, index) => {
      if (!snapshots[index].exists()) missing++
      else if (snapshots[index].data().bestRank !== bestRank) {
        transaction.update(ref, { bestRank, updatedAt: serverTimestamp() })
        changed++
      }
    })
    return { changed, missing }
  })
}

// 기존 JSON 상품을 같은 ID의 공개 상품으로 옮긴다.
// 이미 있는 문서는 덮어쓰지 않으므로 여러 번 실행해도 중복·되돌림이 없다.
export async function importSeedProducts() {
  const seed = (await import('../data/products.json')).default
  let added = 0
  // 하나씩 저장해 생성 시각이 원본 순서를 따르게 한다.
  for (const { id, ...fields } of seed) {
    const ref = doc(db!, 'products', id)
    const created = await runTransaction(db!, async (transaction) => {
      if ((await transaction.get(ref)).exists()) return false
      transaction.set(ref, { ...fields, visibility: 'public', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
      return true
    })
    if (created) added++
  }
  return { added, skipped: seed.length - added }
}
