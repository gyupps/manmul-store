import { CatalogStatus } from '../components/CatalogStatus'
import { ProductGrid } from '../components/ProductGrid'
import { ReviewList } from '../components/ReviewList'
import { notices, rankedProducts, reviews } from '../data'
import { listHref } from '../router'
import { useCatalog } from '../store/catalog'

export function HomePage() {
  const { status, products } = useCatalog()
  const notice = notices[0]
  const sections = [
    { title: '전체 상품', items: products, ranked: false },
    { title: '추천 상품', items: rankedProducts(products, 'recommendRank', 4), ranked: false },
    { title: '인기 상품', items: rankedProducts(products, 'popularRank', 4), ranked: false },
    { title: 'BEST', items: rankedProducts(products, 'bestRank', 10), ranked: true },
  ]
  // 공개 중인 상품의 후기만 대표로 보여 준다.
  const bestReviews = reviews.filter((review) => products.some((product) => product.id === review.productId)).slice(0, 3)

  return (
    <>
      <section className="banner" aria-labelledby="banner-title">
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/banners/main-mobile.svg" />
          <img src="/images/banners/main.svg" alt="" />
        </picture>
        <div className="banner-text">
          <p>이번 주 진열</p>
          <h1 id="banner-title">세상에 없던 물건을<br />차분히 골라 보세요</h1>
          <a className="button" href={listHref()}>전체 상품 보기</a>
        </div>
      </section>

      {notice && (
        <aside className="notice-line" aria-label="최근 공지">
          <strong>공지</strong>
          <span className="notice-title">{notice.title}</span>
          <time className="sub" dateTime={notice.date}>{notice.date}</time>
          <a href="#/notices">더보기</a>
        </aside>
      )}

      {status !== 'ready' ? (
        <section className="section"><CatalogStatus status={status} /></section>
      ) : (
        <>
          {sections.map(({ title, items, ranked }) => (
            <section className="section" key={title}>
              <h2>{title}</h2>
              {items.length ? <ProductGrid items={items} ranked={ranked} /> : <p className="empty">준비 중인 상품입니다.</p>}
            </section>
          ))}
          <section className="section">
            <h2>BEST 리뷰</h2>
            <ReviewList items={bestReviews} />
          </section>
        </>
      )}
    </>
  )
}
