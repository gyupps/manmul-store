import type { ReactNode } from 'react'
import { productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { ProductImage } from './ProductImage'
import { DiscardViewer } from './DiscardViewer'

// 상세 화면과 관리자 미리보기가 같이 쓴다. 본문은 글자 그대로 표시하며 HTML로 해석하지 않는다.
export function ProductView({ product, children }: { product: Product; children?: ReactNode }) {
  return (
    <>
      <div className="detail">
        <div>
          <ProductImage key={product.imagePath} src={product.imagePath} alt={`${productName(product)} 상품 이미지`} />
          {children && product.id === 'gods-discard' && <DiscardViewer product={product} />}
        </div>
        <div>
          <h1>{productName(product)}</h1>
          <p className="price"><Price product={product} /></p>
          {product.summary && <p>{product.summary}</p>}
          {children}
        </div>
      </div>

      <section className="section">
        <h2>상품 정보</h2>
        <p className="manuscript">{product.description || '상품 설명을 준비하고 있습니다.'}</p>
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
    </>
  )
}
