import type { Review } from '../types'
export type ReviewOrder = 'default' | 'oldest' | 'newest'
export function orderReviews(items: Review[], order: ReviewOrder) {
  if (order === 'default') return items
  return [...items].sort((a, b) => {
    if (!a.date || !b.date) return Number(!a.date) - Number(!b.date)
    return a.date.localeCompare(b.date) * (order === 'oldest' ? 1 : -1)
  })
}
export const authorKey = (review: Review) => encodeURIComponent(review.authorId ?? review.displayName)
