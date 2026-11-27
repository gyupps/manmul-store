import { formatPrice } from '../data'
import type { Product } from '../types'

// 할인 전 가격이 있으면 취소선으로 함께 보여 준다.
export function Price({ product }: { product: Product }) {
  return (
    <>
      {product.originalPrice !== undefined && (
        <>
          <span className="visually-hidden">할인 전 </span>
          <del className="original-price">{formatPrice(product.originalPrice)}</del>{' '}
          <span className="visually-hidden">할인가 </span>
        </>
      )}
      {formatPrice(product.price)}
    </>
  )
}
