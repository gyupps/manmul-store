import { productName } from '../data'
import { useCatalog } from '../store/catalog'
import type { Review } from '../types'

export function ReviewList({ items, fullText = false }: { items: Review[]; fullText?: boolean }) {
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
          <p className="sub">{review.displayName}{review.date && <> · <time dateTime={review.date}>{review.date}</time></>}</p>
        </li>
      ))}
    </ul>
  )
}
