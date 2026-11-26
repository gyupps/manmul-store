import { useState, type FormEvent } from 'react'
import { addToCart, MAX_QUANTITY, useCart } from '../store/cart'

export function AddToCart({ productId }: { productId: string }) {
  const { ready, error } = useCart()
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const quantity = Number(new FormData(event.currentTarget).get('quantity'))
    setBusy(true)
    setAdded(false)
    setAdded(await addToCart(productId, quantity))
    setBusy(false)
  }

  return (
    <form onSubmit={submit}>
      <label className="quantity">
        수량 <input type="number" name="quantity" defaultValue={1} min={1} max={MAX_QUANTITY} required />
      </label>
      <div className="actions">
        <button type="submit" disabled={!ready || busy}>장바구니 담기</button>
        <button type="button" disabled aria-describedby="purchase-note">바로 구매</button>
      </div>
      <p role="status">{added && <>장바구니에 담았습니다. <a href="#/cart">장바구니 보기</a></>}</p>
      {error && <p role="alert">{error}</p>}
      <p className="sub" id="purchase-note">현재 주문 접수가 닫혀 있습니다.</p>
    </form>
  )
}
