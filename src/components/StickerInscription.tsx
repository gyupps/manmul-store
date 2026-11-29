import { useEffect, useRef, useState } from 'react'
import { productName } from '../data'
import type { Product } from '../types'
import { Price } from './Price'
import { StoreGlyphs } from './StoreGlyphs'
import '../styles/stickerInscription.css'

export function StickerInscription({ product }: { product: Product }) {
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
      <span className="sticker-original">{productName(product)}</span><StoreGlyphs word="sticker" />
    </h1>
    <p className="price sticker-reading" data-phase={phase}>
      <span className="sticker-original"><Price product={product} /></span><StoreGlyphs word="price" />
    </p>
  </>
}
