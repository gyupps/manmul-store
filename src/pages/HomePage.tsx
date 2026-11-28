import { BannerCarousel } from '../components/BannerCarousel'
import { brand } from '../brand'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductGrid } from '../components/ProductGrid'
import { ReviewList } from '../components/ReviewList'
import { notices, rankedProducts, reviews } from '../data'
import { useCatalog } from '../store/catalog'
import type { Product } from '../types'

function ProductSection({ title, items, ranked = false }: { title: string; items: Product[]; ranked?: boolean }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {items.length ? <ProductGrid items={items} ranked={ranked} /> : <p className="empty">준비 중인 상품입니다.</p>}
    </section>
  )
}

export function HomePage() {
  const { status, products } = useCatalog()
  const ready = status === 'ready'
  const notice = notices[0]
  // 공개 중인 상품의 후기만 대표로 보여 준다.
  const bestReviews = reviews.filter((review) => products.some((product) => product.id === review.productId)).slice(0, 3)

  return (
    <>
      <h1 className="visually-hidden">{brand.nameKo} 홈</h1>
      <BannerCarousel />

      {ready ? (
        <ProductSection title="BEST" items={rankedProducts(products, 'bestRank', 10)} ranked />
      ) : (
        <section className="section"><CatalogStatus status={status} /></section>
      )}

      {notice && (
        <aside className="section notice-line" aria-label="최근 공지">
          <strong>공지</strong>
          <span className="notice-title">{notice.title}</span>
          {notice.date && (notice.sortYear ? <span className="sub">{notice.date}</span> :
            <time className="sub" dateTime={notice.date}>{notice.date}</time>)}
          <a href="#/notices">더보기</a>
        </aside>
      )}

      {ready && (
        <>
          <ProductSection title="전체 상품" items={products} />
          <ProductSection title="추천 상품" items={rankedProducts(products, 'recommendRank', 4)} />
          <ProductSection title="인기 상품" items={rankedProducts(products, 'popularRank', 4)} />
          <section className="section">
            <h2>BEST 리뷰</h2>
            <ReviewList items={bestReviews} />
          </section>
        </>
      )}
    </>
  )
}
