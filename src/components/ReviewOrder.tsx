import { useEffect, useId, useRef, useState } from 'react'
import type { ReviewOrder } from '../data/reviewOrder'
import '../styles/reviewOrder.css'

const labels = { default: '기본순', newest: '최신순', oldest: '오래된 순' } satisfies Record<ReviewOrder, string>
const orders: ReviewOrder[] = ['default', 'newest', 'oldest']

export function ReviewOrderSelect({ value, onChange }: { value: ReviewOrder; onChange: (order: ReviewOrder) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    let tabbing = false
    function dismissOutside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    function pointerDown(event: PointerEvent) {
      tabbing = false
      dismissOutside(event)
    }
    function focusIn(event: FocusEvent) {
      // WebKit can briefly focus the surrounding main element between touchstart and click.
      if (tabbing) dismissOutside(event)
    }
    function keyDown(event: KeyboardEvent) {
      tabbing = event.key === 'Tab'
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        trigger.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('pointerdown', pointerDown)
    document.addEventListener('focusin', focusIn)
    document.addEventListener('keydown', keyDown)
    return () => {
      document.removeEventListener('pointerdown', pointerDown)
      document.removeEventListener('focusin', focusIn)
      document.removeEventListener('keydown', keyDown)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return <div className="review-order" ref={root}>
    <button type="button" ref={trigger} className="review-order-trigger" aria-expanded={open}
      aria-controls={id} aria-label={`후기 정렬, ${labels[value]}`} onClick={e => {
        e.currentTarget.focus({ preventScroll: true })
        setOpen(!open)
      }}>
      {labels[value]} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
    </button>
    <div id={id} className="review-order-options" role="group" aria-label="후기 정렬 선택" hidden={!open}>
      {orders.map(order => <button key={order} type="button" aria-pressed={value === order}
        onClick={() => { onChange(order); close() }}>{labels[order]}</button>)}
    </div>
  </div>
}
