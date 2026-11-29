// 로그인 사용자의 이메일 인증 여부와 관리자 여부.
// 화면 표시용이다. 실제 상품 변경 권한은 firestore.rules가 검사한다.
import { onIdTokenChanged, type User } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore/lite'
import { useSyncExternalStore } from 'react'
import { auth, db } from '../firebase'
import { drawLoginAddress, isLoginAddress, legacyLoginAddress, type LoginAddress } from '../story/loginAnnouncement'

export type AdminState = 'checking' | 'yes' | 'no' | 'error'

interface Session {
  address: LoginAddress
  ready: boolean
  user: { uid: string; email: string; emailVerified: boolean; lastSignIn: string } | null
  admin: AdminState
}

let state: Session = { ready: !auth, user: null, admin: 'no', address: 'earth' }
const listeners = new Set<() => void>()

function update(next: Partial<Session>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const getSession = () => state
export const useSession = () => useSyncExternalStore(subscribe, getSession)

// 늦게 끝난 이전 확인 결과는 버린다.
let sequence = 0

const addressRef = (uid: string) => doc(db!, 'users', uid, 'preferences', 'loginAddress')
let addressVersion = 0

async function loadAddress(uid: string) {
  const version = ++addressVersion
  try {
    const record = await getDoc(addressRef(uid))
    const value = record.exists() ? record.data().address : await legacyLoginAddress(uid)
    if (version === addressVersion && state.user?.uid === uid && isLoginAddress(value)) update({ address: value })
  } catch {
    // 연결을 복구한 뒤 토큰이 갱신되거나 다시 로그인하면 재조회한다.
  }
}

// 신규 가입은 추첨 결과를 저장한다. 기존 계정은 저장된 값이 없을 때만 UID로 배정한다.
export async function registerLoginAddress(uid: string) {
  const address = drawLoginAddress()
  await setDoc(addressRef(uid), { address })
  if (state.user?.uid === uid) {
    ++addressVersion
    update({ address })
  }
}

async function apply(user: User | null) {
  const mine = ++sequence
  if (!user) {
    update({ ready: true, user: null, admin: 'no', address: 'earth' })
    return
  }
  const info = { uid: user.uid, email: user.email ?? '', emailVerified: user.emailVerified, lastSignIn: user.metadata.lastSignInTime ?? '' }
  const keep = state.user?.uid === info.uid && state.user.emailVerified === info.emailVerified
  update({ ready: true, user: info, address: state.user?.uid === info.uid ? state.address : 'earth', admin: keep ? state.admin : info.emailVerified ? 'checking' : 'no' })
  void loadAddress(info.uid)
  if (!info.emailVerified) return

  let admin: AdminState = 'no'
  try {
    // 인증 직후에는 토큰에 이전 상태가 남아 있을 수 있어 새로 받는다.
    if ((await user.getIdTokenResult()).claims.email_verified !== true) await user.getIdToken(true)
    // config/admin 문서는 지정된 UID 본인만 읽을 수 있다.
    admin = (await getDoc(doc(db!, 'config', 'admin'))).data()?.uid === info.uid ? 'yes' : 'no'
  } catch (error) {
    admin = (error as { code?: string }).code === 'permission-denied' ? 'no' : 'error'
  }
  if (mine === sequence) update({ admin })
}

if (auth) onIdTokenChanged(auth, (user) => { apply(user) })

export const recheckAdmin = () => apply(auth?.currentUser ?? null)

/** 인증 메일의 링크를 누른 뒤 사용자 정보와 토큰을 새로 받는다. 인증됐으면 true */
export async function refreshVerification() {
  const user = auth?.currentUser
  if (!user) return false
  await user.reload()
  await user.getIdToken(true)
  await apply(user)
  return user.emailVerified
}
