import { exactLineAmount } from '../data/money'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductImage } from '../components/ProductImage'
import { formatPrice, productName } from '../data'
import { heldQuantity, MAX_QUANTITY, removeFromCart, setQuantity, useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'

export function CartPage() {
  const { ready, user, items, error, notice } = useCart()
  const held = heldQuantity(user?.uid)
  const { status, products } = useCatalog()
  const lines = products.filter((product) => items[product.id]).map((product) => ({ product, quantity: items[product.id] }))
  const total = lines.reduce((sum, { product, quantity }) => sum + exactLineAmount(product.price ?? 0, quantity), 0n)
  // 담아 둔 뒤 비공개가 된 상품. 저장된 항목은 지우지 않고 알려만 준다.
  const unavailable = Object.keys(items).filter((id) => !products.some((product) => product.id === id))

  return (
    <section className="section">
      <h1>장바구니</h1>
      <p className="sub">
        {user ? '계정에 저장된 장바구니입니다.' : <>이 브라우저에만 저장됩니다. <a href="#/account">로그인</a>하면 계정에 옮겨 담습니다.</>}
      </p>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="alert">{notice}</p>}
      {held > 0 && <p>계정으로 옮기던 상품 {held}개를 보관하고 있습니다. 옮기던 계정으로 로그인하면 이어서 처리합니다.</p>}
      {!ready ? (
        <p className="empty" role="status">장바구니를 불러오는 중입니다.</p>
      ) : status !== 'ready' ? (
        <CatalogStatus status={status} />
      ) : lines.length === 0 && unavailable.length === 0 ? (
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
            {unavailable.map((id) => (
              <li key={id} className="unavailable">
                <ProductImage />
                <div>
                  <p>지금은 볼 수 없는 상품 · 수량 {items[id]}</p>
                  <p className="sub">합계와 주문에 포함하지 않습니다.</p>
                  <button type="button" onClick={() => removeFromCart(id)}>삭제</button>
                </div>
              </li>
            ))}
          </ul>
          <p className="price">합계 {formatPrice(total)}</p>
          <div className="actions">
            {lines.length > 0 && <a className="button" href="#/checkout">주문하기</a>}
            <a href="#/orders">주문 내역</a>
          </div>
        </>
      )}
    </section>
  )
}
