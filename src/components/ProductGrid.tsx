import { useId } from 'react'
import { productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { ProductImage } from './ProductImage'

function ProductCard({ product, rank, note }: { product: Product; rank?: number; note?: string }) {
  const nameId = useId()
  const rankId = useId()
  const noteId = useId()
  return (
    <a className="card" href={`#/product/${product.id}`} aria-labelledby={rank ? `${rankId} ${nameId}` : nameId} aria-describedby={note ? noteId : undefined}>
      {rank && <span className="rank" id={rankId}>{rank}위</span>}
      <ProductImage src={product.imagePath} />
      {note && <span className="memory-signal" id={noteId}>{note}</span>}
      <span className="card-name" id={nameId}>{productName(product)}</span>
      <strong><Price product={product} /></strong>
      {product.status && <span className="sub">{product.status}</span>}
    </a>
  )
}

interface Props {
  items: Product[]
  ranked?: boolean
  /** 상품 id별 보조 문구 */
  notes?: Record<string, string>
}

export function ProductGrid({ items, ranked = false, notes }: Props) {
  const List = ranked ? 'ol' : 'ul'
  return (
    <List className={ranked ? 'grid grid-best' : 'grid'}>
      {items.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} rank={ranked ? index + 1 : undefined} note={notes?.[product.id]} />
        </li>
      ))}
    </List>
  )
}
