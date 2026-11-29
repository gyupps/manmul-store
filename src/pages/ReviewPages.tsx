import { useState } from 'react'
import { ReviewList } from '../components/ReviewList'
import { ReviewOrderSelect } from '../components/ReviewOrder'
import { authorKey, orderReviews, type ReviewOrder } from '../data/reviewOrder'
import { inquiries, reviews } from '../data'
import { useCatalog } from '../store/catalog'
import { NotFoundPage } from './InfoPages'
import { InquiryThread } from '../components/InquiryThread'
import { CatalogStatus } from '../components/CatalogStatus'

export function ReviewPage({ author }: { author?: string }) {
  const { products } = useCatalog()
  const [order, setOrder] = useState<ReviewOrder>(author ? 'oldest' : 'newest')
  const items = reviews.filter(r => !inquiries.some(q => q.reviewId === r.id) && (r.archivedName || products.some(p => p.id === r.productId)) && (!author || authorKey(r) === author))
  const questions = author ? inquiries.filter(q => q.authorId === author && (!q.productId || products.some(p => p.id === q.productId))) : []
  return <section className="section review-directory">
    {author && items[0] && <p className="sub">{items[0].displayName}</p>}
    <h1>{author ? '작성한 후기' : '상품 리뷰'}</h1>
    <div className="review-toolbar">
      <span>전체 {items.length}건</span>
      <ReviewOrderSelect value={order} onChange={setOrder} />
    </div>
    <ReviewList fullText items={orderReviews(items, order)} />
    {questions.length > 0 && <section><h2>문의 내역</h2>{questions.map(q =>
      <a key={q.id} href={'#/support/inquiry/' + q.id}>상품 문의 {questions.length}건</a>)}</section>}
  </section>
}

export function InquiryPage({ id }: { id: string }) {
  const { products, status } = useCatalog()
  const q = inquiries.find(item => item.id === id && item.authorId)
  if (!q) return <NotFoundPage />
  if (q.productId && status !== 'ready') return <section className="section"><CatalogStatus status={status} /></section>
  const product = products.find(p => p.id === q.productId)
  if (q.productId && !product) return <NotFoundPage />
  if (q.answerDate) return <article className="section">
    <a href="#/support">고객센터</a><h1>{q.title ?? q.question}</h1>
    {product && <p><a href={'#/product/' + product.id}>{product.name}</a></p>}
    <InquiryThread item={q} />
  </article>
  return <article className="section">
    <a href="#/support">고객센터</a><h1>{q.title}</h1>
    <p className="sub">{q.type} · {q.displayName} · <time>{q.date}</time></p>
    <p className="manuscript">{q.question}</p>
    <ReviewList items={reviews.filter(r => r.id === q.reviewId)} />
    <h2>고객센터 답변</h2><p>{q.answer}</p>
  </article>
}
