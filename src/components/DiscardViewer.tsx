import { useRef, useState, type CSSProperties } from 'react'
import { formatPrice, productName } from '../data'
import type { Product } from '../types'
import '../styles/productStories.css'

const clamp = (n: number) => Math.min(450, Math.max(0, Math.round(n)))

export function DiscardViewer({ product }: { product: Product }) {
  const [angle, setAngle] = useState(0)
  const drag = useRef<{ id: number; x: number; angle: number } | null>(null)
  const name = productName(product)
  // 72 views of the same thick, half-twisted stone loop, packed nine across.
  const frame = Math.round(Math.min(angle, 360) / 5) % 72
  const style = {
    '--stone-x': `${(frame % 9) * 100 / 8}%`,
    '--stone-y': `${Math.floor(frame / 9) * 100 / 7}%`,
    '--reverse': `${Math.max(0, angle - 360) * 2}deg`,
  } as CSSProperties

  return <details className="discard-view" onToggle={event => {
    if (!event.currentTarget.open) { setAngle(0); drag.current = null }
  }}>
    <summary>360° 보기</summary>
    <div className="turn-stage" style={style} aria-hidden="true"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        drag.current = { id: event.pointerId, x: event.clientX, angle }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        const start = drag.current
        if (start?.id === event.pointerId) setAngle(clamp(start.angle + (event.clientX - start.x) * 1.4))
      }}
      onLostPointerCapture={() => { drag.current = null }}>
      <div className="turn-board">
        <div className="turn-front">
          <div className="stone-spin" />
        </div>
        <div className="turn-back"><div className="reverse-shop">
          <span>만물상점</span><hr /><strong>{name}</strong><p>{formatPrice(product.price)}</p>
          <span className="reverse-buy">바로 구매<img className="plush-paw" src="/images/story/plush-paw.webp" alt="" /></span><small>{angle}°</small>
        </div></div>
      </div>
    </div>
    <label className="turn-control"><span>회전 각도</span>
      <input type="range" min="0" max="450" value={angle} aria-valuetext={angle + '도'}
        onChange={event => setAngle(Number(event.target.value))} />
      <output>{angle}°</output>
    </label>
    <span className="visually-hidden">{angle > 405 ? '상품 페이지 뒷면에 봉제인형의 손가락이 구매 버튼을 짚고 있습니다.' : '한 번 꼬인 회색 돌 고리. 가운데가 뚫려 있습니다.'}</span>
  </details>
}
