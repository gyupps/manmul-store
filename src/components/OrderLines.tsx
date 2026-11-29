import { exactLineAmount } from '../data/money'
import { formatPrice } from '../data'
import { totals, type OrderLine } from '../store/orders'
import { useCatalog } from '../store/catalog'

// 주문 확인과 주문 상세가 같이 쓴다. 이름·가격은 전달받은(주문 당시) 값을 보여 준다.
export function OrderLines({ lines }: { lines: OrderLine[] }) {
  const { products } = useCatalog()
  const { total, totalQuantity } = totals(lines)
  return (
    <>
      <ul className="order-lines">
        {lines.map((line) => (
          <li key={line.productId}>
            {products.some((product) => product.id === line.productId)
              ? <a href={`#/product/${line.productId}`}>{line.name}</a>
              : <span>{line.name}</span>}
            <span className="sub">{formatPrice(line.unitPrice)} × {line.quantity}개</span>
            <strong>{formatPrice(exactLineAmount(line.unitPrice, line.quantity))}</strong>
          </li>
        ))}
      </ul>
      <p className="price">합계 {totalQuantity}개 · {formatPrice(total)}</p>
    </>
  )
}
