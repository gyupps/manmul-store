// '인류가 발견하지 못한 물리법칙' 커스텀 주문 연출의 정의.
// 사양 항목은 개발 시안이며 사용자 승인 전이다. 안내 문장 두 개는 지정된 원문 그대로다.
export const lawOrder = {
  productId: 'undiscovered-law',
  sheetTitle: '커스텀 주문 사양서',
  /**
   * value 뒤의 unit만 연출에서 다른 문자로 바뀐다.
   * previous는 직접 입력이 없던 주문에 보여 주는 값이다.
   */
  specs: [
    { label: '봉투 가로', unit: '센티미터', previous: 21 },
    { label: '봉투 세로', unit: '센티미터', previous: 30 },
    { label: '무게', unit: '그램', previous: 4 },
    { label: '적용 지연', unit: '초', previous: 0 },
    { label: '보관 온도', unit: '도', previous: 18 },
  ],
  specMin: 1,
  specMax: 1000,
  quantityLabel: '주문 수량',
  quantityUnit: '개',
  floodImage: '/images/story/law-script.svg',
  fixedMessage: '표기 오류가 발견되어 수정하였습니다. 고객님 지역에서 사용하는 언어로 변경되었습니다.',
  addedMessage: '「지구」 언어가 추가되었습니다.',
} as const

/** 앞뒤 공백을 뺀 정수가 범위 안이면 그 값, 아니면 null */
export function parseCount(text: string, min: number, max: number) {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  return value >= min && value <= max ? value : null
}
