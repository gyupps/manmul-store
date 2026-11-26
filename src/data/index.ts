import type { Category, Inquiry, Notice, Product, Review } from '../types'
import categoryData from './categories.json'
import inquiryData from './inquiries.json'
import noticeData from './notices.json'
import productData from './products.json'
import reviewData from './reviews.json'

export const categories: Category[] = categoryData
export const inquiries: Inquiry[] = inquiryData
export const notices: Notice[] = noticeData
export const products: Product[] = productData
export const reviews: Review[] = reviewData

export const productName = (product?: Product) => product?.name || '상품명 TBD'

export const formatPrice = (price?: number | null) =>
  typeof price === 'number' ? `${price.toLocaleString('ko-KR')}원` : '가격 TBD'

type RankKey = 'recommendRank' | 'popularRank' | 'bestRank'

export const rankedProducts = (key: RankKey, limit: number) =>
  products
    .filter((product) => product[key] !== undefined)
    .sort((a, b) => a[key]! - b[key]!)
    .slice(0, limit)
