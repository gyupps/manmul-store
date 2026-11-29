import { useId } from 'react'
import { productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { ProductImage } from './ProductImage'
import { useReading, useShelfDelay } from '../store/readingHistory'
import { useDejaVu } from '../store/dejaVu'
import { dejaVu } from '../story/dejaVu'
import { ReadingLabel, InscribedPrice } from './ReadingLabel'

function ProductCard({ product, index, rank, note }: { product: Product; index: number; rank?: number; note?: string }) {
  const nameId = useId()
  const rankId = useId()
  const noteId = useId()
  const { started } = useReading()
  const delay = useShelfDelay(product.id, index)
  return (
    <a className="card" href={`#/product/${product.id}`} aria-labelledby={rank ? `${rankId} ${nameId}` : nameId} aria-describedby={note ? noteId : undefined}>
      {rank && <span className="rank" id={rankId}>{rank}위</span>}
      <ProductImage src={product.imagePath} />
      {note && <span className="memory-signal" id={noteId}>{note}</span>}
      <span className={'card-name' + (started ? ' catalog-script' : '')} id={nameId} style={delay ? { animationDelay: (delay + 150) + 'ms' } : undefined}>
        {started ? <ReadingLabel text={productName(product)} word={product.id === 'mini-glow-star-stickers' ? 'sticker' : undefined} /> : productName(product)}
      </span>
      <strong className={started ? 'catalog-script' : undefined} style={delay ? { animationDelay: delay + 'ms' } : undefined}>
        <Price product={product} renderAmount={started ? amount => <InscribedPrice amount={amount} /> : undefined} />
      </strong>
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
  const memory = useDejaVu()
  const List = ranked ? 'ol' : 'ul'
  return (
    <List className={ranked ? 'grid grid-best' : 'grid'}>
      {items.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} index={index} rank={ranked ? index + 1 : undefined}
            note={memory.phase === 'remembered' && product.id === dejaVu.productId ? dejaVu.cardNote : notes?.[product.id]} />
        </li>
      ))}
    </List>
  )
}
