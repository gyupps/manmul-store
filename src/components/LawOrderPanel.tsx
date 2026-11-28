import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { markShown, recordLanguage } from '../store/lawOrderMarks'
import { lawOrder } from '../story/lawOrder'
import { LawSpecSheet } from './LawSpecSheet'

// 순서와 머무는 시간(ms)
const STEPS = [
  { phase: 'korean', ms: 1500 },
  { phase: 'alien', ms: 4000 },
  { phase: 'grow', ms: 6000 },
  { phase: 'overflow', ms: 10000 },
  { phase: 'blank', ms: 600 },
  { phase: 'fixed', ms: 5000 },
  { phase: 'added', ms: 4000 },
] as const

/** play: 시간 순서대로 진행, summary: 움직임 줄이기의 정적 요약, none: 연출 없음 */
type Mode = 'play' | 'summary' | 'none'

const mask = (size: string, position: string): CSSProperties => ({
  maskImage: `url(${lawOrder.floodImage})`,
  maskSize: size,
  maskPosition: position,
})

// 사양서 위에 글줄이 차례로 자란다. 두 번째 묶음은 반 줄 어긋나 빈틈을 메운다.
const ROWS = 12
const LINES = Array.from({ length: ROWS * 2 }, (_, index) => {
  const second = index >= ROWS
  const row = index % ROWS
  return {
    ...mask('288px 105px', `${-37 * index}px ${-26 * index}px`),
    top: `${((row + (second ? 0.5 : 0)) * 100) / ROWS}%`,
    height: `${100 / ROWS}%`,
    animationDelay: `${(second ? 2400 : 0) + row * 270}ms`,
  }
})

// 화면 전체를 덮는 겹. 첫 겹은 사양서 자리에서 시작해 밖으로 번진다.
const LAYERS: CSSProperties[] = [
  { ...mask('288px 105px', '0 0'), animationName: 'law-spread', animationDelay: '0ms' },
  { ...mask('221px 81px', '97px 13px'), animationName: 'law-from-top', animationDelay: '1600ms' },
  { ...mask('360px 131px', '41px 57px'), animationName: 'law-from-left', animationDelay: '3200ms' },
  { ...mask('179px 65px', '13px 29px'), animationName: 'law-from-bottom', animationDelay: '4800ms' },
]

// 겹이 처음 놓일 때 사양서의 화면상 위치를 시작점으로 넘긴다.
function startFrom(sheet: HTMLElement | null) {
  return (overlay: HTMLDivElement | null) => {
    if (!overlay || !sheet) return
    const rect = sheet.getBoundingClientRect()
    const edge = (value: number) => `${Math.max(0, value)}px`
    overlay.style.setProperty('--from-top', edge(rect.top))
    overlay.style.setProperty('--from-right', edge(document.documentElement.clientWidth - rect.right))
    overlay.style.setProperty('--from-bottom', edge(window.innerHeight - rect.bottom))
    overlay.style.setProperty('--from-left', edge(rect.left))
  }
}

interface Props {
  owner: string | null
  orderId: string
  quantity: number
  values: number[] | null
  mark: 'new' | 'seen'
  /** 접수 직후의 완료 화면에서는 false */
  play: boolean
  children: ReactNode
}

// 커스텀 주문의 상세 패널. 다시 열었을 때 주문당 한 번만 연출하며, 사양서는 끝난 뒤에도 남는다.
export function LawOrderPanel({ owner, orderId, quantity, values, mark, play, children }: Props) {
  // 화면을 열 때 한 번만 결정한다.
  const [mode] = useState<Mode>(() => {
    if (!play || mark !== 'new') return 'none'
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'summary' : 'play'
  })
  const [step, setStep] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null)
  const phase = mode === 'play' ? STEPS[step]?.phase ?? 'done' : mode === 'summary' ? 'summary' : 'done'

  // 시작한 시점에 본 것으로 기록한다. 중간에 나가도 다시 재생하지 않는다.
  useEffect(() => {
    if (mode !== 'none') markShown(owner, orderId)
  }, [mode, owner, orderId])

  // 화면을 벗어나면 타이머를 지운다. 건너뛰는 방법은 두지 않는다.
  useEffect(() => {
    if (mode !== 'play' || step >= STEPS.length) return
    const timer = window.setTimeout(() => setStep(step + 1), STEPS[step].ms)
    return () => window.clearTimeout(timer)
  }, [mode, step])

  // 아래로 내려가 있어도 빈 화면 뒤의 안내 문장이 보이게 한다.
  useEffect(() => {
    if (phase === 'blank') panel.current?.scrollIntoView({ block: 'start' })
  }, [phase])

  const covered = phase === 'blank' || phase === 'fixed'
  useEffect(() => {
    if (phase === 'added' || phase === 'summary') recordLanguage(owner, 'added')
  }, [owner, phase])
  const growing = phase === 'grow' || phase === 'overflow'

  return (
    <div className="law-panel" data-phase={phase} ref={panel}>
      {mode === 'summary' && (
        <div className="law-summary">
          <p>{lawOrder.fixedMessage}</p>
          <p>{lawOrder.addedMessage}</p>
        </div>
      )}
      <div className="law-stage">
        {/* 덮인 동안에도 지우지 않아 자리와 한국어 읽기가 유지된다. */}
        <div className={covered ? 'law-content law-covered' : 'law-content'}>
          <div className="law-paper" ref={setSheet}>
            <LawSpecSheet quantity={quantity} values={values} alien={phase === 'alien' || growing} />
            {growing && (
              <div className="law-grow" aria-hidden="true">
                {LINES.map((style, index) => <i key={index} className="law-line" style={style} />)}
              </div>
            )}
          </div>
          {children}
        </div>
        {/* 읽어 주기 영역은 미리 두고 문장만 넣는다. */}
        <div className="law-message" role="status">{phase === 'fixed' && <p>{lawOrder.fixedMessage}</p>}</div>
      </div>
      {phase === 'overflow' && (
        <div className="law-overflow" aria-hidden="true" ref={startFrom(sheet)}>
          <i className="law-veil" />
          {LAYERS.map((style, index) => <i key={index} className="law-layer" style={style} />)}
        </div>
      )}
      <div className="law-toast" role="status">{phase === 'added' && <p>{lawOrder.addedMessage}</p>}</div>
    </div>
  )
}
