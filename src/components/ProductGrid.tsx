import { useId } from 'react'
import { formatPrice, productName } from '../data'
import type { Product } from '../types'
import { ProductImage } from './ProductImage'

function ProductCard({ product, rank }: { product: Product; rank?: number }) {
  const nameId = useId()
  const rankId = useId()
  return (
    <a className="card" href={`#/product/${product.id}`} aria-labelledby={rank ? `${rankId} ${nameId}` : nameId}>
      {rank && <span className="rank" id={rankId}>{rank}위</span>}
      <ProductImage src={product.imagePath} />
      <span className="card-name" id={nameId}>{productName(product)}</span>
      <strong>{formatPrice(product.price)}</strong>
      {product.status && <span className="sub">{product.status}</span>}
    </a>
  )
}

export function ProductGrid({ items, ranked = false }: { items: Product[]; ranked?: boolean }) {
  const List = ranked ? 'ol' : 'ul'
  return (
    <List className={ranked ? 'grid grid-best' : 'grid'}>
      {items.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} rank={ranked ? index + 1 : undefined} />
        </li>
      ))}
    </List>
  )
}
