import { lawOrder, parseCount } from '../story/lawOrder'

// 글자를 채우는 단계의 타일(law-script.svg)에 정의된 글리프 g0~g15를 그대로 쓴다. 글꼴에 의존하지 않는다.
const GLYPHS = 16

function AlienUnit({ unit }: { unit: string }) {
  return (
    <>
      <span className="alien" aria-hidden="true">
        {Array.from(unit, (letter, index) => (
          <svg key={index} viewBox="-1 -1 15 14">
            <use href={`${lawOrder.floodImage}#g${(letter.charCodeAt(0) + index) % GLYPHS}`} />
          </svg>
        ))}
      </span>
      {/* 화면 읽기에는 원래 단위를 그대로 알려 준다. */}
      <span className="visually-hidden">{unit}</span>
    </>
  )
}

interface SheetProps {
  quantity: number
  /** 직접 입력한 값. 없으면 예전 주문의 기존 값 */
  values: readonly number[] | null
  alien?: boolean
}

export function LawSpecSheet({ quantity, values, alien = false }: SheetProps) {
  const rows = [
    ...lawOrder.specs.map((spec, index) => ({ label: spec.label, unit: spec.unit, value: values?.[index] ?? spec.previous })),
    { label: lawOrder.quantityLabel, unit: lawOrder.quantityUnit, value: quantity },
  ]
  return (
    <section className="law-sheet" aria-label={lawOrder.sheetTitle}>
      <h2>{lawOrder.sheetTitle}</h2>
      <dl className="specs">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value} {alien ? <AlienUnit unit={row.unit} /> : <span className="unit">{row.unit}</span>}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

interface FormProps {
  values: string[]
  quantity: string
  disabled: boolean
  /** 확정을 눌러 본 뒤에는 빈칸도 알려 준다. */
  showMissing: boolean
  onValues: (values: string[]) => void
  onQuantity: (quantity: string) => void
}

/** 주문 확인 화면에서 사양과 수량을 직접 입력한다. */
export function LawSpecForm({ values, quantity, disabled, showMissing, onValues, onQuantity }: FormProps) {
  const field = (id: string, label: string, unit: string, text: string, min: number, max: number, change: (text: string) => void) => {
    const invalid = (showMissing || text !== '') && parseCount(text, min, max) === null
    return (
      <div className="law-field" key={id}>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          name={id}
          inputMode="numeric"
          autoComplete="off"
          value={text}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(event) => change(event.target.value)}
        />
        <span>{unit}</span>
        {invalid && <p id={`${id}-error`}>{min}~{max} 사이의 정수를 입력해 주세요.</p>}
      </div>
    )
  }

  return (
    <fieldset className="law-sheet">
      <legend>{lawOrder.sheetTitle}</legend>
      {lawOrder.specs.map((spec, index) =>
        field(`law-spec-${index}`, spec.label, spec.unit, values[index], lawOrder.specMin, lawOrder.specMax,
          (text) => onValues(values.map((value, at) => (at === index ? text : value)))),
      )}
      {field('law-quantity', lawOrder.quantityLabel, lawOrder.quantityUnit, quantity, 1, 99, onQuantity)}
    </fieldset>
  )
}
