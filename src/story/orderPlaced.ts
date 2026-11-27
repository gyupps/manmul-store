// 후속 이야기 처리를 위한 연결 지점. 지금은 듣는 쪽이 없다.
// 주문 저장이 처음 확인됐을 때 한 번만 알린다. 재시도나 내역 조회에서는 알리지 않는다.
export const ORDER_PLACED = 'manmul:order-placed'

export interface OrderPlacedDetail {
  orderId: string
  productIds: string[]
}

export const notifyOrderPlaced = (detail: OrderPlacedDetail) =>
  window.dispatchEvent(new CustomEvent<OrderPlacedDetail>(ORDER_PLACED, { detail }))
