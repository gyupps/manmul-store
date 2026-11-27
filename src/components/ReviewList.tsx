import { brand } from '../brand'
import { productName } from '../data'
import { useCatalog } from '../store/catalog'
import type { Review } from '../types'
import type { ReactNode } from 'react'

interface Props {
  items: Review[]
  fullText?: boolean
  attachment?: (review: Review) => ReactNode
  /** 한 후기의 작성 정보 뒤에 덧붙이는 보조 문구 */
  note?: { reviewId: string; text: string }
}

export function ReviewList({ items, fullText = false, note, attachment }: Props) {
  const { products } = useCatalog()
  if (items.length === 0) return <p className="empty">등록된 리뷰가 없습니다.</p>
  return (
    <ul className="reviews">
      {items.map((review) => (
        <li key={review.id}>
          <a href={`#/product/${review.productId}`}>
            {productName(products.find((product) => product.id === review.productId))}
          </a>
          <p>
            <span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} {review.rating}.0</span>
            <span className="visually-hidden">별점 5점 만점에 {review.rating}점</span>
          </p>
          <p className={fullText ? 'manuscript' : 'review-body'}>{review.body}</p>
          {attachment?.(review)}
          <p className="sub">{review.displayName}{review.date && <> · <time dateTime={review.date}>{review.date}</time></>}{note?.reviewId === review.id && <> · <span className="memory-signal">{note.text}</span></>}</p>
          {review.replies?.map((reply, index) => (
            <p className="review-reply" key={index}>
              <span aria-hidden="true">ㄴ </span><strong>{reply.by ?? brand.nameKo}</strong>: {reply.body}
            </p>
          ))}
        </li>
      ))}
    </ul>
  )
}
