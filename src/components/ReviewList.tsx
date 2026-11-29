import { brand } from '../brand'
import { productName } from '../data'
import { useCatalog } from '../store/catalog'
import type { Review } from '../types'
import type { ReactNode } from 'react'
import { ScarfPhoto } from './ScarfPhoto'
import { ScarfReply } from './ScarfReply'

import { authorKey } from '../data/reviewOrder'
import { useReviewInk } from '../store/useReviewInk'
import { ReviewInk } from './ReviewInk'
import { ReviewProductName } from './ReadingLabel'

interface Props {
  items: Review[]
  fullText?: boolean
  attachment?: (review: Review) => ReactNode
  /** 한 후기의 작성 정보 뒤에 덧붙이는 보조 문구 */
  note?: { reviewId: string; text: string }
}

export function ReviewList({ items, fullText = false, note, attachment }: Props) {
  const { products } = useCatalog()
  const ink = useReviewInk(items.map(item => item.id).join('/'))
  if (items.length === 0) return <p className="empty">등록된 리뷰가 없습니다.</p>
  return (
    <ul className="reviews" ref={ink}>
      {items.map((review) => (
        <li key={review.id} data-review-id={review.id} tabIndex={-1}>
          {review.archivedName ? <span>{review.archivedName}</span> : <a href={`#/product/${review.productId}`}>
            <ReviewProductName id={review.productId} name={productName(products.find((product) => product.id === review.productId))} />
          </a>}
          {review.title && <h3>{review.title}</h3>}
          <p>
            <span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} {review.rating}.0</span>
            <span className="visually-hidden">별점 5점 만점에 {review.rating}점</span>
          </p>
          {review.verified && <small>구매 인증</small>}
          {review.id === 'scarf-photo' && <ScarfPhoto />}
          {review.body && <p className={fullText ? 'manuscript' : 'review-body'}><ReviewInk text={review.body} /></p>}
          {attachment?.(review)}
          <p className="sub"><a href={'#/reviews/by/' + authorKey(review)}>{review.authorId && <img className="review-avatar" src="/images/story/thread-avatar.svg" alt="" />}{review.displayName}</a>{review.date && <> · <time dateTime={review.date}>{review.date}</time></>}{note?.reviewId === review.id && <> · <span className="memory-signal">{note.text}</span></>}</p>
          {review.followUp && <section className="review-reply" aria-label="추가 후기">
            <strong>추가 후기</strong>
            <p className="sub">{review.displayName} · <time dateTime={review.followUp.date}>{review.followUp.date}</time></p>
            <p className={fullText ? 'manuscript' : 'review-body'}><ReviewInk text={review.followUp.body} /></p>
          </section>}
          {review.replies?.map((reply, index) => review.id === 'scarf-wait' ? <ScarfReply key={index} text={reply.body} label={reply.by} /> : (
            <p className="review-reply" key={index}>
              <span aria-hidden="true">ㄴ </span><strong>{reply.by ?? brand.nameKo}</strong>: {reply.body}
            </p>
          ))}
        </li>
      ))}
    </ul>
  )
}
