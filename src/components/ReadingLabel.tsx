import { formatPrice } from '../data'
import { useReading } from '../store/readingHistory'
import type { Product } from '../types'
import { StoreGlyphs } from './StoreGlyphs'

export function ReadingLabel({ text, word }: { text: string; word?: 'price' | 'sticker' }) {
  return <span className="inscribed-amount">
    <span className="sticker-original">{text}</span>
    {word ? <StoreGlyphs word={word} /> : <StoreGlyphs text={text} />}
  </span>
}

export const InscribedPrice = ({ amount }: { amount: Product['price'] }) =>
  <ReadingLabel text={formatPrice(amount)} word={amount === 6900 ? 'price' : undefined} />

export function ReviewProductName({ name, id }: { name: string; id: string }) {
  const { started } = useReading()
  return started ? <span className="catalog-script"><ReadingLabel text={name} word={id === 'mini-glow-star-stickers' ? 'sticker' : undefined} /></span> : name
}
