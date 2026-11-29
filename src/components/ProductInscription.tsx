import { useEffect, useRef, useState } from 'react'
import { formatPrice, productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { StoreGlyphs } from './StoreGlyphs'
import '../styles/stickerInscription.css'

function encode(text: string) {
  return Array.from(text.replace(/\s+/g, ''), char => {
    const code = char.codePointAt(0)!
    return (code ^ (code >>> 4) ^ (code >>> 8)) & 15
  })
}

function renderAmount(amount: Product['price']) {
  const label = formatPrice(amount)
  return <span className="inscribed-amount">
    <span className="sticker-original">{label}</span>
    {amount === 6900 ? <StoreGlyphs word="price" /> : <StoreGlyphs ids={encode(label)} />}
  </span>
}

export function ProductInscription({ product }: { product: Product }) {
  const [phase, setPhase] = useState('plain')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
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
  }, [])
  return <>
    <h1 ref={heading} className="sticker-reading" data-phase={phase}>
      <span className="sticker-original">{productName(product)}</span>
      {product.id === 'mini-glow-star-stickers' ? <StoreGlyphs word="sticker" /> : <StoreGlyphs ids={encode(productName(product))} />}
    </h1>
    <p className="price sticker-reading" data-phase={phase}>
      <Price product={product} renderAmount={renderAmount} />
    </p>
  </>
}
