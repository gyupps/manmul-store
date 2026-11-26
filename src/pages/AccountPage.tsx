import { FirebaseError } from 'firebase/app'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { auth } from '../firebase'
import { useCart } from '../store/cart'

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

export function AccountPage() {
  const { user } = useCart()
  const [signingUp, setSigningUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!auth) {
    return (
      <section className="section empty">
        <h1>로그인</h1>
        <p>지금은 회원 기능을 이용할 수 없습니다.</p>
      </section>
    )
  }
  const firebaseAuth = auth

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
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

  if (user) {
    return (
      <section className="section account">
        <h1>내 계정</h1>
        <p>{user.email}</p>
        <div className="actions">
          <a className="button" href="#/cart">장바구니 보기</a>
          <button type="button" disabled={busy} onClick={() => run(() => signOut(firebaseAuth))}>로그아웃</button>
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    )
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    const action = signingUp ? createUserWithEmailAndPassword : signInWithEmailAndPassword
    run(() => action(firebaseAuth, email, password))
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
        {signingUp && <p className="sub">6자 이상 입력해 주세요. 이메일 주소와 장바구니는 Google Firebase에 저장됩니다.</p>}
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{signingUp ? '가입하기' : '로그인하기'}</button>
      </form>
      <button type="button" className="link-button" onClick={() => { setSigningUp(!signingUp); setError('') }}>
        {signingUp ? '이미 계정이 있어요' : '처음이신가요? 회원가입'}
      </button>
      <p className="sub">로그인하지 않아도 상품을 둘러보고 장바구니를 이용할 수 있습니다.</p>
    </section>
  )
}
