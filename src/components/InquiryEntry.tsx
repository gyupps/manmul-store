import { productName } from '../data'
import { useCatalog } from '../store/catalog'
import type { Inquiry } from '../types'

export function InquiryEntry({ item, showProduct = true }: { item: Inquiry; showProduct?: boolean }) {
  const { products } = useCatalog()
  const product = products.find((product) => product.id === item.productId)
  return (
    <details>
      <summary>{item.title ?? item.question}</summary>
      {showProduct && product && <p><a href={`#/product/${product.id}`}>{productName(product)}</a></p>}
      {item.title && <>
        <p className="sub">{item.type} · {item.displayName}</p>
        <p className="manuscript">{item.question}</p>
      </>}
      <strong>답변{item.answerBy && ` · ${item.answerBy}`}</strong>
      <p className="manuscript">{item.answer}</p>
    </details>
  )
}
