import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword, sendEmailVerification, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { auth } from '../firebase'
import { refreshVerification, registerLoginAddress, useSession } from '../store/session'

const messages: Record<string, string> = {
  'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/user-not-found': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/invalid-email':'이메일 주소 형식을 확인해 주세요.',
  'auth/email-already-in-use': '이미 가입된 이메일입니다. 로그인해 주세요.',
  'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.',
  'auth/password-does-not-meet-requirements': '비밀번호가 보안 조건에 맞지 않습니다. 더 길고 복잡하게 입력해 주세요.',
  'auth/too-many-requests': '시도가 많아 잠시 제한되었습니다. 나중에 다시 시도해 주세요.',
  'auth/network-request-failed': '네트워크 연결을 확인해 주세요.',
  'auth/operation-not-allowed': '지금은 이메일 로그인을 사용할 수 없습니다.',
}

const SENT = '인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 ‘인증 완료 확인’을 눌러 주세요.'

export function AccountPage() {
  const { ready, user } = useSession()
  const [signingUp, setSigningUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  if (!auth) {
    return (
      <section className="section empty">
        <h1>로그인</h1>
        <p>지금은 회원 기능을 이용할 수 없습니다.</p>
      </section>
    )
  }
  const firebaseAuth = auth
  if (!ready) return <p className="section empty" role="status">로그인 상태를 확인하는 중입니다.</p>

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setSigningUp(false)
    } catch (caught) {
      const code = caught instanceof FirebaseError ? caught.code : ''
      setError(messages[code] ?? '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  const sendVerification = async () => {
    // 메일 언어를 한국어로 요청한다.
    firebaseAuth.languageCode = 'ko'
    await sendEmailVerification(firebaseAuth.currentUser!)
    setNotice(SENT)
  }

  if (user) {
    return (
      <section className="section account">
        <h1>내 계정</h1>
        <p>{user.email}</p>
        <p>이메일 인증: <strong>{user.emailVerified ? '완료' : '미완료'}</strong></p>
        {!user.emailVerified && (
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => run(sendVerification)}>인증 메일 보내기</button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(async () => {
                if (!(await refreshVerification())) setNotice('아직 인증되지 않았습니다. 메일의 링크를 눌러 주세요.')
              })}
            >
              인증 완료 확인
            </button>
          </div>
        )}
        <p role="status">{notice}</p>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <a className="button" href="#/cart">장바구니 보기</a>
          <a className="button" href="#/orders">주문 내역</a>
          <button type="button" disabled={busy} onClick={() => run(() => signOut(firebaseAuth))}>로그아웃</button>
        </div>
      </section>
    )
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    run(async () => {
      if (!signingUp) return signInWithEmailAndPassword(firebaseAuth, email, password)
      const { user: member } = await createUserWithEmailAndPassword(firebaseAuth, email, password)
      const [addressResult, mailResult] = await Promise.allSettled([
        registerLoginAddress(member.uid), sendVerification(),
      ])
      if (addressResult.status === 'rejected') setError('계정은 생성되었습니다. 접속지 저장에 실패하여 기본 주소를 표시합니다.')
      if (mailResult.status === 'rejected') throw mailResult.reason
    })
  }

  return (
    <section className="section account">
      <h1>{signingUp ? '회원가입' : '로그인'}</h1>
      <form onSubmit={submit}>
        <label>
          이메일
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          비밀번호
          <input type="password" name="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={signingUp ? 6 : undefined} required />
        </label>
        {signingUp && <p className="sub">6자 이상 입력해 주세요. 가입하면 인증 메일을 보냅니다. 이메일 주소와 장바구니는 Google Firebase에 저장됩니다.</p>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{signingUp ? '가입하기' : '로그인하기'}</button>
      </form>
      <button type="button" className="link-button" onClick={() => { setSigningUp(!signingUp); setError('') }}>
        {signingUp ? '이미 계정이 있어요' : '처음이신가요? 회원가입'}
      </button>
      <p className="sub">로그인하지 않아도 상품을 둘러보고 장바구니와 주문을 이용할 수 있습니다.</p>
      <p><a href="#/orders">비회원 주문 내역</a></p>
    </section>
  )
}
