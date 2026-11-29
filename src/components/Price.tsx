import { formatPrice } from '../data'
import type { ReactNode } from 'react'
import type { Product } from '../types'

// 할인 전 가격이 있으면 취소선으로 함께 보여 준다.
export function Price({ product, renderAmount = formatPrice }: { product: Product; renderAmount?: (amount: Product['price']) => ReactNode }) {
  return (
    <>
      {product.originalPrice !== undefined && (
        <>
          <span className="visually-hidden">할인 전 </span>
          <del className="original-price">{renderAmount(product.originalPrice)}</del>{' '}
          <span className="visually-hidden">할인가 </span>
        </>
      )}
      {renderAmount(product.price)}
    </>
  )
}
