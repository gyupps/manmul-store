import { useEffect, useRef } from 'react'
import { readMark, useReading, writeMark } from './readingHistory'

// A review list has one clock regardless of its length. Only words currently on screen take turns.
export function useReviewInk(order: string) {
  const ref = useRef<HTMLUListElement>(null)
  const { owner, started, alien } = useReading()
  useEffect(() => {
    if (!started || !ref.current) return
    const words = Array.from(ref.current.querySelectorAll<HTMLElement>('[data-ink-word]'))
    if (!words.length) return
    const visible = new Set<HTMLElement>()
    let cursor = 0
    let timer = 0
    let clear = 0
    const mark = (el: HTMLElement) => owner + '/word/' + el.dataset.inkWord
    function tick() {
      timer = 0
      for (let offset = 0; offset < words.length; offset++) {
        const index = (cursor + offset) % words.length
        const el = words[index]
        if (!visible.has(el) || el.dataset.ink === 'fixed') continue
        cursor = (index + 1) % words.length
        el.dataset.ink = alien ? 'fixed' : 'passing'
        if (alien) {
          writeMark(mark(el), '1')
          observer.unobserve(el)
          visible.delete(el)
        }
        else clear = window.setTimeout(() => { delete el.dataset.ink }, 1150)
        break
      }
      if (visible.size) timer = window.setTimeout(tick, 4750)
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement
        if (entry.isIntersecting && el.dataset.ink !== 'fixed') visible.add(el)
        else visible.delete(el)
      }
      if (visible.size && !timer) timer = window.setTimeout(tick, 1500)
    })
    for (const el of words) {
      if (alien && readMark(mark(el))) el.dataset.ink = 'fixed'
      else observer.observe(el)
    }
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
      window.clearTimeout(clear)
      for (const el of words) delete el.dataset.ink
    }
  }, [owner, started, alien, order])
  return ref
}
