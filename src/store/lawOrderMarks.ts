// 커스텀 주문의 입력 사양과 연출을 보였는지의 기록. 이 브라우저에만 두며 서버로 보내지 않는다.
// 소유자(회원 uid 또는 비회원)와 주문 번호를 함께 키로 쓴다. import가 없어 Node에서 바로 검사한다.
// 주문마다 키를 따로 두어, 다른 탭이 다른 주문을 기록해도 서로 덮어쓰지 않는다.
const PREFIX = 'manmul-store:law-order:v1:'

const languageKey = (owner: string | null, event: 'added' | 'read') =>
  `manmul-store:earth-language:v1:${JSON.stringify(owner)}:${event}`

export function recordLanguage(owner: string | null, event: 'added' | 'read') {
  try {
    localStorage.setItem(languageKey(owner, event), '1')
  } catch { /* 주문 열람은 브라우저 저장 없이도 가능하다. */ }
}

export function documentLanguage(owner: string | null) {
  try {
    if (!localStorage.getItem(languageKey(owner, 'added'))) return null
    return localStorage.getItem(languageKey(owner, 'read')) ? 'read' : 'new'
  } catch {
    return null
  }
}

/** new: 아직 보지 않음, seen: 한 번 보여 줌 */
export type LawMark = 'new' | 'seen'

export interface LawRecord {
  mark: LawMark
  /** 직접 입력한 사양 값. 입력 기능이 없던 주문은 null */
  values: number[] | null
}

const key = (owner: string | null, orderId: string) => `${PREFIX}${owner ?? 'guest'}|${orderId}`

const isMark = (value: unknown): value is LawMark => value === 'new' || value === 'seen'

// 사양은 다섯 항목, 각 1~1000의 정수다(story/lawOrder.ts의 specs·specMin·specMax와 함께 바꾼다).
const isValues = (values: unknown): values is number[] =>
  Array.isArray(values) && values.length === 5 &&
  values.every((value) => Number.isInteger(value) && value >= 1 && value <= 1000)

export function lawRecord(owner: string | null, orderId: string): LawRecord | null {
  try {
    const saved = localStorage.getItem(key(owner, orderId))
    if (!saved) return null
    // 입력 기능이 없던 주문은 표시 문자열만 저장했다.
    if (isMark(saved)) return { mark: saved, values: null }
    const record = JSON.parse(saved)
    // 깨진 기록은 입력하지 않은 값을 보여 주지 않도록 없는 것으로 본다.
    if (!isMark(record?.mark) || !isValues(record.values)) return null
    return { mark: record.mark, values: record.values }
  } catch {
    return null
  }
}

/** 주문을 보내기 전에 입력 사양을 저장한다. 저장하지 못하면 예외 */
export function saveCustomOrder(owner: string | null, orderId: string, values: number[]) {
  if (!isValues(values)) throw new Error('잘못된 사양 값')
  const mark = lawRecord(owner, orderId)?.mark ?? 'new'
  localStorage.setItem(key(owner, orderId), JSON.stringify({ mark, values }))
}

export function markShown(owner: string | null, orderId: string) {
  const record = lawRecord(owner, orderId)
  if (!record) return
  try {
    // 입력 기능 이전의 주문은 문자열 형식을 유지한다.
    const next = record.values ? JSON.stringify({ mark: 'seen', values: record.values }) : 'seen'
    localStorage.setItem(key(owner, orderId), next)
  } catch {
    // 기록하지 못하면 다음에 다시 보일 뿐 주문에는 영향이 없다.
  }
}
