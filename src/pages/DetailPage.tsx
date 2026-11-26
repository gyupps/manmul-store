import { ProductImage } from '../components/ProductImage'
import { ReviewList } from '../components/ReviewList'
import { InquiryEntry } from '../components/InquiryEntry'
import { categories, formatPrice, inquiries, productName, products, reviews } from '../data'
import { backToListHref, listHref } from '../router'

export function DetailPage({ id }: { id: string }) {
  const product = products.find((item) => item.id === id)

  if (!product) {
    return (
      <section className="section empty">
        <h1>상품을 찾을 수 없습니다</h1>
        <p>주소를 확인하거나 목록에서 다시 선택해 주세요.</p>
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
      <div className="detail">
        <ProductImage key={product.id} src={product.imagePath} alt={`${productName(product)} 상품 이미지`} />
        <div>
          <h1>{productName(product)}</h1>
          <p className="price">{formatPrice(product.price)}</p>
          {product.summary && <p>{product.summary}</p>}
          <label className="quantity">
            수량 <input type="number" value={1} readOnly disabled />
          </label>
          <div className="actions">
            <button type="button" disabled aria-describedby="purchase-note">장바구니 담기</button>
            <button type="button" disabled aria-describedby="purchase-note">바로 구매</button>
          </div>
          <p className="sub" id="purchase-note">현재 주문 접수가 닫혀 있습니다.</p>
        </div>
      </div>

      <section className="section">
        <h2>상품 정보</h2>
        <p className="manuscript">{product.description ?? '상품 설명을 준비하고 있습니다.'}</p>
        {product.specs && (
          <dl className="specs">
            {product.specs.map((spec) => (
              <div key={spec.label}>
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <section className="section">
        <h2>상품 리뷰</h2>
        <ReviewList fullText items={reviews.filter((review) => review.productId === product.id)} />
      </section>
      <section className="section">
        <h2>관련 고객센터 문의</h2>
        {relatedInquiries.length > 0
          ? relatedInquiries.map((item) => <InquiryEntry key={item.id} item={item} showProduct={false} />)
          : <p className="empty">등록된 문의가 없습니다.</p>}
      </section>
    </article>
  )
}
