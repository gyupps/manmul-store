import { AddToCart } from '../components/AddToCart'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductView } from '../components/ProductView'
import { ProductReviews } from '../components/ProductReviews'
import { PaperCatalogReader } from '../components/PaperCatalogReader'
import { InquiryEntry } from '../components/InquiryEntry'
import { categories, inquiries } from '../data'
import { backToListHref, listHref } from '../router'
import { useCatalog } from '../store/catalog'

export function DetailPage({ id }: { id: string }) {
  const { status, products } = useCatalog()
  if (status !== 'ready') return <section className="section"><CatalogStatus status={status} /></section>

  const product = products.find((item) => item.id === id)

  // 비공개 상품과 없는 주소는 방문자에게 구분해 알려 주지 않는다.
  if (!product) {
    return (
      <section className="section empty">
        <h1>지금은 볼 수 없는 상품입니다</h1>
        <p>비공개로 바뀌었거나 없는 주소입니다.</p>
        <a className="button" href={listHref()}>상품 목록으로</a>
      </section>
    )
  }

  const category = categories.find((item) => item.id === product.categoryId)
  const relatedInquiries = inquiries.filter((item) => item.productId === id)

  return (
    <article className="section">
      <a className="back-link" href={backToListHref()}>← 목록으로 돌아가기</a>
      <p className="sub">
        <a href="#/">홈</a> / <a href={listHref({ category: category?.id })}>{category?.name ?? '전체 상품'}</a>
      </p>
      <ProductView product={product}>
        <AddToCart key={product.id} productId={product.id} />
      </ProductView>
      {product.id === 'paper-catalog' && <PaperCatalogReader />}
      <ProductReviews key={product.id} productId={product.id} />
      <section className="section">
        <h2>관련 고객센터 문의</h2>
        {relatedInquiries.length > 0
          ? relatedInquiries.map((item) => <InquiryEntry key={item.id} item={item} showProduct={false} />)
          : <p className="empty">등록된 문의가 없습니다.</p>}
      </section>
    </article>
  )
}
