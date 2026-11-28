import { useState, type FormEvent } from 'react'
import { addToCart, MAX_QUANTITY, useCart } from '../store/cart'
import { lawOrder } from '../story/lawOrder'
import { useSession } from '../store/session'

export function AddToCart({ productId }: { productId: string }) {
  const { ready, error } = useCart()
  const { user } = useSession()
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

  // 장바구니를 거치지 않고 같은 주문 확인 화면으로 간다.
  const checkout = (form: HTMLFormElement, extra: Record<string, string> = {}) => {
    if (!form.reportValidity()) return
    const quantity = String(new FormData(form).get('quantity'))
    window.location.hash = `#/checkout?${new URLSearchParams({ buy: productId, quantity, ...extra })}`
  }

  return (
    <form onSubmit={submit}>
      <label className="quantity">
        수량 <input type="number" name="quantity" defaultValue={1} min={1} max={MAX_QUANTITY} required />
      </label>
      <div className="actions">
        <button type="submit" disabled={!ready || busy}>장바구니 담기</button>
        <button type="button" onClick={(event) => checkout(event.currentTarget.form!)}>바로 구매</button>
      </div>
      {productId === lawOrder.productId && (
        <div className="actions">
          <button type="button" disabled={!user} onClick={(event) => checkout(event.currentTarget.form!, { custom: '1' })}>커스텀 주문</button>
          {!user && <a href="#/account">로그인 후 이용</a>}
        </div>
      )}
      <p role="status">{added && <>장바구니에 담았습니다. <a href="#/cart">장바구니 보기</a></>}</p>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
