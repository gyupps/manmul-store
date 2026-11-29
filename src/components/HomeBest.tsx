import { useEffect, useRef, useState } from 'react'
import type { Product } from '../types'
import { ProductGrid } from './ProductGrid'

export function HomeBest({ items }: { items: Product[] }) {
  const rail = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const list = rail.current?.querySelector('ol')
    if (!list) return
    function sync() {
      if (!list) return
      const step = list.children.length > 1 ? list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left : 0
      setIndex(step > 0 ? Math.min(items.length - 1, Math.max(0, Math.round(list.scrollLeft / step))) : 0)
    }
    const observer = new ResizeObserver(sync)
    observer.observe(list)
    list.addEventListener('scroll', sync, { passive: true })
    return () => { observer.disconnect(); list.removeEventListener('scroll', sync) }
  }, [items.length])
  function move(delta: number) {
    const list = rail.current?.querySelector('ol')
    const card = list?.children[index + delta]
    if (list && card) list.scrollLeft += card.getBoundingClientRect().left - list.getBoundingClientRect().left
  }
  return <div ref={rail} className="home-best">
    <ProductGrid items={items} ranked />
    {items.length > 1 && <div className="rail-controls">
      <button aria-label="이전 BEST 상품" disabled={index === 0} onClick={() => move(-1)}>‹</button>
      <span aria-live="polite">{index + 1} / {items.length}</span>
      <button aria-label="다음 BEST 상품" disabled={index === items.length - 1} onClick={() => move(1)}>›</button>
    </div>}
  </div>
}
