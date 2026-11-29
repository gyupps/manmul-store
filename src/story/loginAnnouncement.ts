export const loginAnnouncement = {
  transmission: 'SBbc형 막대나선은하 지구 인간형 개체가 로그인했습니다',
  duration: 12_000,
} as const

export const loginAddresses = {
  earth: ['SBbc', '지구'],
  iora: ['M31', '이오라'],
  mixed: ['SBbc', [12, 3, 8]],
  untranslated: [[2, 10, 5], [12, 3, 8]],
} as const

export type LoginAddress = keyof typeof loginAddresses
// 순서를 유지해야 기존 회원의 접속지가 바뀌지 않는다.
const addressPool = ['earth', 'iora', 'mixed', 'untranslated'] as const

export async function legacyLoginAddress(uid: string): Promise<LoginAddress> {
  const bytes = new TextEncoder().encode('manmul-login-v1:' + uid)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return addressPool[digest[0] % addressPool.length]
}
export function isLoginAddress(value: unknown): value is LoginAddress {
  return typeof value === 'string' && Object.hasOwn(loginAddresses, value)
}

export function drawLoginAddress(): LoginAddress {
  return addressPool[crypto.getRandomValues(new Uint8Array(1))[0] % addressPool.length]
}
