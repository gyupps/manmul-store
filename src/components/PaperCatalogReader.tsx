import { useId, useLayoutEffect, useRef, useState } from 'react'
import { catalogPlates, plateStatus } from '../data/paperCatalog'
import { catalogPencil, turnCatalogPage, type PencilState } from '../story/catalogPencil'
import { CatalogPlateImage } from './CatalogPlateImage'
import '../styles/paperCatalog.css'

export function PaperCatalogReader() {
  const regionId = useId()
  const [expanded, setExpanded] = useState(false)
  const [index, setIndex] = useState(0)
  const [magnified, setMagnified] = useState(true)
  const [pencil, setPencil] = useState<PencilState>('unseen')
  const dialog = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const expandControl = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const toggleRequested = useRef(false)
  const plate = catalogPlates[index]
  const marked = pencil === 'marked'

  function selectPage(next: number) {
    setIndex(next)
    setPencil(previous => turnCatalogPage(previous, catalogPlates[next].id))
    scroller.current?.scrollTo(0, 0)
  }

  function openPage(next: number, button: HTMLButtonElement) {
    opener.current = button
    // 터치 WebKit도 대화상자가 닫히는 순간 원래 확대 버튼으로 돌아가게 한다.
    button.focus({ preventScroll: true })
    selectPage(next)
    setMagnified(true)
    dialog.current?.showModal()
  }

  useLayoutEffect(() => {
    if (!toggleRequested.current) return
    toggleRequested.current = false
    const target = expanded ? heading.current : expandControl.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: expanded ? 'start' : 'nearest' })
  }, [expanded])

  return <section className="section paper-catalog" aria-label="카탈로그 상세 이미지">
    <div className="catalog-heading">
      <h2 ref={heading} tabIndex={-1}>상품 상세</h2>
    </div>
    <div id={regionId} className="catalog-pages" data-expanded={expanded}>
      {(expanded ? catalogPlates : catalogPlates.slice(0, 1)).map((item, i) =>
        <figure key={item.id} className="catalog-sheet">
          <div className="catalog-plate-clip"><CatalogPlateImage plate={item} marked={marked} /></div>
          <figcaption>
            <span>{item.folio}면 · {item.section}</span>
            <button type="button" aria-label={`${item.folio}면 확대 보기`}
              onClick={event => openPage(i, event.currentTarget)}>확대 보기</button>
          </figcaption>
        </figure>)}
    </div>
    <button type="button" className="catalog-bottom-toggle" ref={expandControl} aria-expanded={expanded}
      aria-controls={regionId} onClick={() => { toggleRequested.current = true; setExpanded(!expanded) }}>
      {expanded ? '상품 상세 접기' : '상품 상세 더보기'}
    </button>

    <dialog className="catalog-dialog" ref={dialog} aria-label="카탈로그 확대 보기"
      onClose={() => opener.current?.focus({ preventScroll: true })}>
      <div className="catalog-viewer">
        <header className="catalog-viewer-bar">
          <span aria-live="polite">{plate.folio}면 · {plate.section}</span>
          <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
        </header>
        <div ref={scroller} className="catalog-viewer-scroll" tabIndex={0} role="region"
          aria-label={`${plate.folio}면 그림. ${plate.illustration} ${plate.title ?? ''} ${plateStatus(plate)}. ${plate.directions.join(' ')} ${plate.marginalia.join(' ')}${plate.id === 'seed' && marked ? ' ' + catalogPencil.marks : ''}`}>
          <div className="catalog-viewer-sheet" data-magnified={magnified}><CatalogPlateImage plate={plate} marked={marked} /></div>
        </div>
        <footer className="catalog-viewer-bar">
          <button type="button" disabled={index === 0} onClick={() => selectPage(index - 1)}>이전 면</button>
          <button type="button" aria-pressed={magnified} onClick={() => setMagnified(!magnified)}>
            {magnified ? '폭에 맞추기' : '원본 크기'}
          </button>
          <button type="button" disabled={index === catalogPlates.length - 1} onClick={() => selectPage(index + 1)}>다음 면</button>
        </footer>
      </div>
    </dialog>
  </section>
}
