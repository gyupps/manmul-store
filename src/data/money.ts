export const exactLineAmount = (unitPrice: number, quantity: number) => BigInt(unitPrice) * BigInt(quantity)

// Firestore와 비회원 JSON 모두 안전 범위 밖의 합계는 십진 문자열로 보관한다.
export const storedAmount = (amount: bigint) =>
  amount <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(amount) : amount.toString()
