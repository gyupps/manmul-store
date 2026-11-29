// 개발용 임시 데이터 계약. 최종 스키마는 TBD.
export interface Product {
  id: string
  name?: string
  categoryId: string
  price?: number | null
  /** 할인 전 가격(취소선으로 표시) */
  originalPrice?: number
  summary?: string
  description?: string
  imagePath?: string | null
  status?: string
  specs?: { label: string; value: string }[]
  recommendRank?: number
  popularRank?: number
  bestRank?: number
  // 아래는 Firestore 문서에만 있다.
  visibility?: Visibility
  createdAt?: { toMillis(): number }
}

export type Visibility = 'draft' | 'public' | 'hidden'

export interface Category {
  id: string
  name: string
}

export interface Review {
  id: string
  productId: string
  displayName: string
  authorId?: string
  archivedName?: string
  title?: string
  verified?: boolean
  rating: number
  date: string
  body: string
  followUp?: { date: string; body: string }
  /** 후기에 달린 답글. by가 없으면 만물상점 */
  replies?: { by?: string; body: string }[]
}

export interface Notice {
  id: string
  title: string
  date?: string
  sortYear?: number
  body: string
}

export interface Inquiry {
  id: string
  authorId?: string
  reviewId?: string
  date?: string
  featured?: boolean
  productId?: string
  title?: string
  type?: string
  displayName?: string
  answerBy?: string
  answerDate?: string
  catalogWordPage?: number
  followUps?: { authorId: string; displayName: string; date: string; body: string }[]
  collection?: { quantity: string; refund: string; pickup: string; packaging: string }
  question: string
  answer: string
}
