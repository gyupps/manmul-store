import { useEffect, useRef, useState } from 'react'
import { productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { ReadingLabel, InscribedPrice } from './ReadingLabel'
import '../styles/stickerInscription.css'

export function ProductInscription({ product, replay = true }: { product: Product; replay?: boolean }) {
  const [phase, setPhase] = useState('plain')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!replay) return
    const timers: number[] = []
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      timers.push(window.setTimeout(() => setPhase('noise'), 1400))
      timers.push(window.setTimeout(() => setPhase('translating'), 1850))
      timers.push(window.setTimeout(() => setPhase('settled'), 2550))
    })
    observer.observe(heading.current!)
    return () => { observer.disconnect(); timers.forEach(clearTimeout) }
  }, [replay])
  const display = replay ? phase : 'settled'
  return <>
    <h1 ref={heading} className="sticker-reading" data-phase={display}>
      <ReadingLabel text={productName(product)} word={product.id === 'mini-glow-star-stickers' ? 'sticker' : undefined} />
    </h1>
    <p className="price sticker-reading" data-phase={display}>
      <Price product={product} renderAmount={amount => <InscribedPrice amount={amount} />} />
    </p>
  </>
}
