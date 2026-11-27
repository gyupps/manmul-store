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
        {/* 장바구니를 거치지 않고 같은 주문 확인 화면으로 간다. */}
        <button
          type="button"
          aria-describedby="purchase-note"
          onClick={(event) => {
            const form = event.currentTarget.form!
            if (!form.reportValidity()) return
            const quantity = String(new FormData(form).get('quantity'))
            window.location.hash = `#/checkout?${new URLSearchParams({ buy: productId, quantity })}`
          }}
        >
          바로 구매
        </button>
      </div>
      <p role="status">{added && <>장바구니에 담았습니다. <a href="#/cart">장바구니 보기</a></>}</p>
      {error && <p role="alert">{error}</p>}
      <p className="sub" id="purchase-note">가상 체험용 주문이며 실제 결제와 배송은 없습니다.</p>
    </form>
  )
}
