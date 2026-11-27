import { useEffect, useRef } from 'react'
import { reviews } from '../data'
import { noteReviewSeen, useDejaVu } from '../store/dejaVu'
import { dejaVu } from '../story/dejaVu'
import { ReviewList } from './ReviewList'

// 공개 상품 상세의 후기 영역. 관리자 미리보기에는 쓰지 않는다.
export function ProductReviews({ productId }: { productId: string }) {
  const section = useRef<HTMLElement>(null)
  const state = useDejaVu()
  const items = reviews.filter((review) => review.productId === productId)
  const watched = productId === dejaVu.productId ? items[0]?.id : undefined

  // 첫 후기가 절반 이상 화면에 들어오면 본 것으로 한다. 처음부터 보이는 경우도 관찰기가 알려 준다.
  useEffect(() => {
    const target = section.current?.querySelector('li')
    if (!watched || !target) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
        noteReviewSeen(watched)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(target)
    return () => observer.disconnect()
  }, [watched])

  const note = productId === dejaVu.productId && state.phase === 'revisit'
    ? { reviewId: state.reviewId, text: dejaVu.reviewNote }
    : undefined

  return (
    <section className="section" ref={section}>
      <h2>상품 리뷰</h2>
      <ReviewList fullText items={items} note={note} />
    </section>
  )
}
