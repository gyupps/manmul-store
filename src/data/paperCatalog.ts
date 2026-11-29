export interface CatalogPlate {
  id: 'seed' | 'mouth' | 'throne' | 'ration' | 'store'
  folio: number
  section: string
  title?: string
  illustration: string
  directions: string[]
  marginalia: string[]
}

export const catalogPlates: CatalogPlate[] = [
  {
    id: 'seed', folio: 12, section: '종묘부', title: '장례용 종자',
    illustration: '종자 낱알과 관 둘레로 뻗은 뿌리의 단면도.',
    directions: ['봉분을 닫기 전에 관의 네 귀에 한 알씩 놓습니다.', '싹이 나면 묻힌 분의 이름을 한 번 불러 주세요.'],
    marginalia: ['어머니 이름을 불렀다'],
  },
  {
    id: 'mouth', folio: 17, section: '교정구부', title: '발음 교정구',
    illustration: '가느다란 연결대로 이어진 황동 받침 두 개. 각 받침에는 둥근 고정 고리와 조절 나사가 달려 있다.',
    directions: ['왼혀와 오른혀를 양쪽 받침에 따로 놓습니다.', '두 받침이 함께 떨릴 때까지 모음을 길게 냅니다.'],
    marginalia: ['오른쪽에만 자국이 남아', '나사를 한 칸 풀었다.'],
  },
  {
    id: 'throne', folio: 24, section: '비품부', title: '빈 왕좌',
    illustration: '사람이 앉지 않은 왕좌와 팔걸이 아래의 지시표 받이.',
    directions: ['빈 좌석을 회의장 상석에 고정합니다.', '해가 지면 팔걸이 아래의 지시표를 꺼내 배부합니다.'],
    marginalia: ['즉위식 연기 사흘째.', '오늘도 남문을 닫으라는 표가 나왔다.'],
  },
  {
    id: 'ration', folio: 31, section: '식료부',
    illustration: '봉한 식품 포장과 중량을 재는 저울.',
    directions: ['봉인한 채로 서늘한 곳에 둡니다.', '나눌 때에는 포장에 찍힌 눈금부터 맞춰 주세요.'],
    marginalia: ['환상적인 맛! 또 먹고 싶어요'],
  },
  {
    id: 'store', folio: 48, section: '주문부', title: '만물상점',
    illustration: '출입문 위에 만물상점 간판이 있는 가게 정면도. 주문 제작 문구 아래로 종이가 찢겨 나갔다.',
    directions: ['주문 제작'], marginalia: [],
  },
]

export function plateStatus(plate: CatalogPlate) {
  return plate.id === 'store' ? '운영 중' : '판매 종료'
}
