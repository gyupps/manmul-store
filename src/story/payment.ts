const materials = ['(시간)으로', '(안구)로', '(성대)로', '(첫 기억)으로', '(외계어)로']

export function paymentMaterial(orderId: string) {
  // 주문번호 끝의 난수는 주문 확정 재시도와 새로고침 후에도 같다.
  const randomPart = orderId.slice(-8)
  const bits = parseInt(randomPart, 16)
  // 기존 4종 배정은 유지하고, 독립된 상위 비트로 약 1/5을 외계 표기로 선택한다.
  return (bits >>> 2) % materials.length === 4 ? materials[4] : materials[bits & 3]
}
