// 상품은 Firestore가 원본이다(store/catalog.ts). 여기서는 상품 외의 데이터만 읽는다.
import type { Category, Inquiry, Notice, Product, Review } from '../types'
import categoryData from './categories.json'
import inquiryData from './inquiries.json'
import noticeData from './notices.json'
import reviewData from './reviews.json'

export const categories: Category[] = categoryData
export const inquiries: Inquiry[] = inquiryData
const noticeYear = (n: Notice) => n.sortYear ?? Number(n.date?.slice(0, 4) || 0)
export const notices: Notice[] = [...noticeData].sort((a, b) =>
  noticeYear(b) - noticeYear(a) || (b.date ?? '').localeCompare(a.date ?? '')
)
export const reviews: Review[] = reviewData

export const productName = (product?: Product) => product?.name || '상품명 미등록'

export const formatPrice = (price?: number | bigint | string | null) =>
  price == null ? '가격 미정' : `${(typeof price === 'string' ? BigInt(price) : price).toLocaleString('ko-KR')}원`

type RankKey = 'recommendRank' | 'popularRank' | 'bestRank'

export const rankedProducts = (products: Product[], key: RankKey, limit: number) =>
  products
    .filter((product) => product[key] !== undefined)
    .sort((a, b) => a[key]! - b[key]!)
    .slice(0, limit)
