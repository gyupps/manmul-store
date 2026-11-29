import { BannerCarousel } from '../components/BannerCarousel'
import { brand } from '../brand'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductGrid } from '../components/ProductGrid'
import { HomeBest } from '../components/HomeBest'
import { authorKey } from '../data/reviewOrder'
import bestReviewIds from '../data/bestReviewIds.json'
import '../styles/home.css'
import { notices, rankedProducts, reviews } from '../data'
import { useCatalog } from '../store/catalog'
import { useReviewInk } from '../store/useReviewInk'
import { ReviewInk } from '../components/ReviewInk'
import { ReviewProductName } from '../components/ReadingLabel'

export function HomePage() {
  const { status, products } = useCatalog()
  const ready = status === 'ready'
  const notice = notices.find(item => item.id === 'catalog-welcome')
  // 공개 중인 상품의 후기만 대표로 보여 준다.
  const best = rankedProducts(products, 'bestRank', products.length)
  const bestReviews = bestReviewIds.flatMap(id => {
    const review = reviews.find(r => r.id === id)
    const product = products.find(p => p.id === review?.productId)
    return review && product ? [{ review, product }] : []
  })

  const ink = useReviewInk(bestReviews.map(({ review }) => review.id).join('/'))
  return (
    <>
      <h1 className="visually-hidden">{brand.nameKo} 홈</h1>
      <BannerCarousel />

      <section className="section"><h2 id="home-best" tabIndex={-1}>BEST</h2>
        {!ready ? <CatalogStatus status={status} /> : best.length ? <HomeBest items={best} /> : <p>준비 중인 상품입니다.</p>}
      </section>

      {notice && (
        <aside className="section notice-line" aria-label="주요 공지">
          <strong>공지</strong>
          <a className="notice-title" href={`#/notices?notice=${notice.id}`}>{notice.title}</a>
          {notice.date && (notice.sortYear ? <span className="sub">{notice.date}</span> :
            <time className="sub" dateTime={notice.date}>{notice.date}</time>)}
          <a href="#/notices">공지 전체보기</a>
        </aside>
      )}

      <section className="section home-products">
        <div className="home-section-head"><h2 id="home-products" tabIndex={-1}>전체 상품</h2><a href="#/products">상품 목록 보기</a></div>
        {ready && (products.length ? <ProductGrid items={products} /> : <p>등록된 상품이 없습니다.</p>)}
      </section>
      <section className="section">
        <h2 id="home-reviews" tabIndex={-1}>BEST 리뷰</h2>
        {ready && (bestReviews.length ? <ul className="reviews home-reviews" ref={ink}>
          {bestReviews.map(({ review, product }) => <li key={review.id}>
              <a href={'#/product/' + product.id}><ReviewProductName id={product.id} name={product.name ?? ''} /></a>
              <p><span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} {review.rating.toFixed(1)}</span>
                <span className="visually-hidden">별점 5점 만점에 {review.rating}점</span>{review.verified && ' · 구매 인증'}</p>
              <a className="home-review-detail" href={`#/product/${product.id}?review=${encodeURIComponent(review.id)}`}>
                {review.title && <strong>{review.title}</strong>}
                {review.body && <span className="review-body"><ReviewInk text={review.body} /></span>}
                {review.title || review.body ? <span className="visually-hidden">리뷰 더보기</span> : '리뷰 더보기'}
              </a>
              <p className="sub"><a href={'#/reviews/by/' + authorKey(review)}>{review.displayName}</a>{review.date && <> · <time dateTime={review.date}>{review.date}</time></>}</p>
          </li>)}
        </ul> : <p>선정된 리뷰가 없습니다.</p>)}
        <a className="home-all-reviews" href="#/reviews">전체 리뷰 보기</a>
      </section>
    </>
  )
}
