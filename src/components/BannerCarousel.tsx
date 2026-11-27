// 메인 2장 배너(docs/DESIGN_SYSTEM.md). 자동 넘김과 순환은 하지 않는다.
import { useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { listHref } from '../router'

const COUNT = 2

export function BannerCarousel() {
  const trackRef = useRef<HTMLDivElement>(null)
  // 버튼·키보드로 넘기는 동안의 목적지. 중간 스크롤 위치로 현재 장이 되돌아가지 않게 한다.
  const target = useRef<number | null>(null)
  const [index, setIndex] = useState(0)

  const go = (next: number) => {
    const track = trackRef.current
    if (!track || next === index || next < 0 || next >= COUNT) return
    target.current = next
    flushSync(() => setIndex(next))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: next * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  }

  const onScroll = () => {
    const track = trackRef.current!
    const position = track.scrollLeft / track.clientWidth
    if (target.current !== null) {
      if (Math.abs(position - target.current) < 0.01) target.current = null
      return
    }
    setIndex(Math.round(position))
  }
  // 손으로 직접 넘기기 시작하면 버튼의 목적지는 버린다.
  const takeOver = () => { target.current = null }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const next = index + step
    if (next < 0 || next >= COUNT) return
    const fromSlide = trackRef.current!.contains(event.target as Node)
    go(next)
    if (fromSlide) trackRef.current!.querySelectorAll('a')[next].focus({ preventScroll: true })
  }

  const slide = (position: number) => ({
    role: 'group',
    'aria-roledescription': 'slide',
    'aria-label': `${position + 1} / ${COUNT}`,
    inert: position !== index,
  })

  return (
    <section className="banner" aria-roledescription="carousel" aria-label="메인 배너" onKeyDown={onKeyDown}>
      <div className="banner-track" ref={trackRef} onScroll={onScroll} onPointerDown={takeOver} onTouchStart={takeOver} onWheel={takeOver}>
        <div className="banner-slide banner-cosmos" {...slide(0)}>
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/banners/main-mobile.svg" />
            <img src="/images/banners/main.svg" alt="" />
          </picture>
          <div className="banner-text">
            <p>이번 주 진열</p>
            <h2>세상에 없던 물건을<br />차분히 골라 보세요</h2>
            <a className="button" href={listHref()}>전체 상품 보기</a>
          </div>
        </div>
        <div className="banner-slide banner-photo" {...slide(1)}>
          <div className="banner-picture">
            <img src="/images/products/laughter-supplement.webp" alt="" />
          </div>
          <div className="banner-text">
            <h2>오늘도 온 가족이<br />웃으며 시작하세요</h2>
            <a className="button" href="#/product/laughter-supplement">영양제 보러 가기</a>
          </div>
        </div>
      </div>
      <div className="banner-controls" data-slide={index}>
        <button type="button" aria-label="이전 배너" aria-disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
        <span aria-live="polite">{index + 1} / {COUNT}</span>
        <button type="button" aria-label="다음 배너" aria-disabled={index === COUNT - 1} onClick={() => go(index + 1)}>›</button>
      </div>
    </section>
  )
}
