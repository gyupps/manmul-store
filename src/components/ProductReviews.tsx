import '../styles/balletReviews.css'
import { useEffect, useRef, useState } from 'react'
import { balletFilms } from '../story/reviewFilms'
import { ReviewAttachment } from './ReviewAttachment'
import { reviews } from '../data'
import { noteReviewSeen, useDejaVu } from '../store/dejaVu'
import { dejaVu } from '../story/dejaVu'
import { ReviewOrderSelect } from './ReviewOrder'
import { orderReviews, type ReviewOrder } from '../data/reviewOrder'
import { ReviewList } from './ReviewList'
import { useSession } from '../store/session'

// 공개 상품 상세의 후기 영역. 관리자 미리보기에는 쓰지 않는다.
export function ProductReviews({ productId }: { productId: string }) {
  const [order, setOrder] = useState<ReviewOrder>('default')
  const section = useRef<HTMLElement>(null)
  const ballet = productId === balletFilms.productId
  const state = useDejaVu()
  const { ready, user } = useSession()
  const items = reviews.filter((review) => review.productId === productId)
  const watched = productId === dejaVu.productId ? items[0]?.id : undefined

  // 첫 후기가 절반 이상 화면에 들어오면 본 것으로 한다. 처음부터 보이는 경우도 관찰기가 알려 준다.
  useEffect(() => {
    const target = section.current?.querySelector(`[data-review-id="${watched}"]`)
    if (!ready || !watched || !target) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
        noteReviewSeen(watched)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(target)
    return () => observer.disconnect()
  }, [watched, ready, user?.uid])

  const note = productId === dejaVu.productId && state.phase === 'remembered'
    ? { reviewId: state.reviewId, text: dejaVu.reviewNote }
    : undefined

  return (
    <section className={ballet ? 'section ballet-reviews' : 'section'} ref={section}>
      <h2>상품 리뷰</h2>
      {ballet && <p className="review-warning">{balletFilms.warning}</p>}
      <ReviewOrderSelect value={order} onChange={setOrder} />
      <ReviewList fullText items={orderReviews(items, order)} note={note} attachment={ballet ? review => {
        const film = balletFilms.recordings.find(item => item.reviewId === review.id)
        return film && <ReviewAttachment item={film} />
      } : undefined} />
    </section>
  )
}
