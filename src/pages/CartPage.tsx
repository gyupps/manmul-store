import { ProductImage } from '../components/ProductImage'
import { formatPrice, productName, products } from '../data'
import { MAX_QUANTITY, removeFromCart, setQuantity, useCart } from '../store/cart'

export function CartPage() {
  const { ready, user, items, error } = useCart()
  // 목록에서 사라진 상품은 표시하지 않는다.
  const lines = products.filter((product) => items[product.id]).map((product) => ({ product, quantity: items[product.id] }))
  const total = lines.reduce((sum, { product, quantity }) => sum + (product.price ?? 0) * quantity, 0)

  return (
    <section className="section">
      <h1>장바구니</h1>
      <p className="sub">
        {user ? '계정에 저장된 장바구니입니다.' : <>이 브라우저에만 저장됩니다. <a href="#/account">로그인</a>하면 계정에 옮겨 담습니다.</>}
      </p>
      {error && <p role="alert">{error}</p>}
      {!ready ? (
        <p className="empty" role="status">장바구니를 불러오는 중입니다.</p>
      ) : lines.length === 0 ? (
        !error && (
          <div className="empty">
            <p>장바구니에 담긴 상품이 없습니다.</p>
            <a className="button" href="#/products">상품 둘러보기</a>
          </div>
        )
      ) : (
        <>
          <ul className="cart">
            {lines.map(({ product, quantity }) => (
              <li key={product.id}>
                <ProductImage src={product.imagePath} />
                <div>
                  <a href={`#/product/${product.id}`}>{productName(product)}</a>
                  <p>{formatPrice(product.price)}</p>
                  <div className="cart-controls">
                    <label className="quantity">
                      수량
                      <select value={quantity} onChange={(event) => setQuantity(product.id, Number(event.target.value))}>
                        {Array.from({ length: MAX_QUANTITY }, (_, index) => <option key={index}>{index + 1}</option>)}
                      </select>
                    </label>
                    <button type="button" aria-label={`${productName(product)} 삭제`} onClick={() => removeFromCart(product.id)}>삭제</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="price">합계 {formatPrice(total)}</p>
          <p className="sub">현재 주문 접수가 닫혀 있습니다.</p>
        </>
      )}
    </section>
  )
}
