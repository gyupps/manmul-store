export const balletFilms = {
  productId: 'ballerina-music-box',
  warning: '시청 주의 · 1분 이상 재생하지 마십시오.',
  recordings: [
    { reviewId: 'r14', kind: 'photo', title: '다시 차린 찻자리', file: 'tea-table', date: '2026-09-12',
      description: '새벽 식탁에 놓인 꽃무늬 찻잔 두 개와 열린 오르골. 흐린 유리 한쪽에 옅고 넓은 얼룩이 비친다.' },
    { reviewId: 'r15', kind: 'video', title: '반품 포장 전', file: 'return-box', date: '2026-10-03',
      description: '구겨진 침구 위, 수면 안대 옆에서 오르골을 포장지로 감싼 모습을 위에서 촬영했다.' },
    { reviewId: 'r16', kind: 'photo', title: '태엽 상세', file: 'brass-cylinder',
      description: '오르골 속 황동 실린더의 핀과 빗살을 가까이 찍은 사진.' },
    { reviewId: 'r17', kind: 'gif', title: '밤에 찍어 둔 오르골', file: 'night-dance', date: '2026-11-16',
      description: '밤의 오르골 위에서 도자기 발레리나가 팔을 펼치고 다리를 들어 올린다. 춤이 멎자 목에 금이 간다. 머리가 떨어져 서랍장 위를 천천히 구르다가 멈춘다.' },
  ],
} as const
