import { ScarfReply } from './ScarfReply'
import { scarfId, markScarfRead } from '../story/scarf'
import { productName } from '../data'
import { useCatalog } from '../store/catalog'
import type { Inquiry } from '../types'
import { InquiryThread } from './InquiryThread'

export function InquiryEntry({ item, showProduct = true }: { item: Inquiry; showProduct?: boolean }) {
  const { products } = useCatalog()
  const product = products.find((product) => product.id === item.productId)
  return (
    <details onToggle={e => { if (item.productId === scarfId && e.currentTarget.open) markScarfRead('question') }}>
      <summary>{item.title ?? item.question}</summary>
      {showProduct && product && <p><a href={`#/product/${product.id}`}>{productName(product)}</a></p>}
      {item.answerDate ? <InquiryThread item={item} /> : <>
      {item.title && <>
        <p className="sub">{item.type} · {item.displayName}</p>
        <p className="manuscript">{item.question}</p>
      </>}
      <strong>답변{item.answerBy && ` · ${item.answerBy}`}</strong>
      {item.productId === scarfId ? <ScarfReply text={item.answer} /> : <p className="manuscript">{item.answer}</p>}
      </>}
      {item.collection && (
        <details className="collection-slip">
          <summary>회수 안내 보기</summary>
          <h3>{productName(product)}</h3>
          <p className="sub">{item.displayName} · 공개 문의 기록</p>
          <dl className="specs">
            <div><dt>회수 수량</dt><dd>{item.collection.quantity}</dd></div>
            <div><dt>환불 상태</dt><dd>{item.collection.refund}</dd></div>
            <div><dt>회수 예정</dt><dd className="pickup-time">{item.collection.pickup}</dd></div>
            <div><dt>포장</dt><dd>{item.collection.packaging}</dd></div>
          </dl>
        </details>
      )}
    </details>
  )
}
