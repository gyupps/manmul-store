const materials = ['(시간)으로', '(안구)로', '(목소리)로', '(첫 기억)으로']

export function paymentMessage(orderId: string) {
  // 주문번호 끝의 난수는 주문 확정 재시도와 새로고침 후에도 같다.
  const randomPart = orderId.slice(-8)
  const material = materials[parseInt(randomPart, 16) % materials.length]
  return `고객님의 소중한 ${material} 결제되었습니다.`
}
