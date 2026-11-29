import { useEffect, useId, useState, type CSSProperties } from 'react'
import { useSession } from '../store/session'
import { loginAddresses, loginAnnouncement, type LoginAddress } from '../story/loginAnnouncement'

const dismissalKey = 'manmul-store:login-marquee:closed'
const glyphs = Array.from(loginAnnouncement.transmission)
const alienWidth = glyphs.length * 15 + 32

function Glyphs({ ids, x }: { ids: readonly number[]; x: number }) {
  return ids.map((id, i) => <use key={i} href={`/images/story/law-script.svg#g${id}`}
    x={x + i * 15} y="10" fill="none" stroke="currentColor" />)
}

function wordWidth(word: string | readonly number[]) {
  return typeof word === 'string' ? (word === 'SBbc' ? 33 : word === 'M31' ? 26 : word.length * 14) : word.length * 15
}

export function LoginMarquee() {
  const { user, address } = useSession()
  if (!user?.lastSignIn) return null
  const login = user.uid + '|' + user.lastSignIn
  return <Announcement key={login} login={login} start={Date.parse(user.lastSignIn)} address={address} />
}

function Announcement({ login, start, address }: { login: string; start: number; address: LoginAddress }) {
  const pattern = useId()
  const deadline = start + loginAnnouncement.duration
  const [alien, setAlien] = useState(() => Date.now() < deadline)
  const [closed, setClosed] = useState(() => {
    try { return sessionStorage.getItem(dismissalKey) === login } catch { return false }
  })
  useEffect(() => {
    if (!alien || closed) return
    const timer = window.setTimeout(() => setAlien(false), Math.max(0, deadline - Date.now()))
    return () => window.clearTimeout(timer)
  }, [alien, closed, deadline])
  if (closed) return null
  const words = loginAddresses[address]
  const secondX = 6 + wordWidth(words[0]) + 5
  const suffixX = secondX + wordWidth(words[1])
  const width = alien ? alienWidth : suffixX + 126
  const spoken = words.map(word => typeof word === 'string' ? word : '미번역').join(' ') + '에서 로그인하다'
  function dismiss() {
    setClosed(true)
    try { sessionStorage.setItem(dismissalKey, login) } catch { /* 닫기는 메모리에서도 유지한다. */ }
  }
  return (
    <aside className="login-marquee" aria-label="로그인 안내">
      <span className="visually-hidden" role="status">{alien ? '로그인 접속지를 확인합니다.' : spoken}</span>
      <div className="login-marquee-window" aria-hidden="true">
        <svg key={alien ? 'intro' : address} className={alien ? 'login-tape alien-tape' : 'login-tape'} height="32"
          style={{ '--stride': `${width}px`, '--lap': `${width / 34}s` } as CSSProperties}>
          <defs>
            <g id={pattern + '-address'} fontSize="13" fill="currentColor">
              {words.map((word, i) => typeof word === 'string'
                ? <text key={i} x={i ? secondX : 6} y="21">{word}</text>
                : <Glyphs key={i} ids={word} x={i ? secondX : 6} />)}
            </g>
            <clipPath id={pattern + '-scan'}><rect width={suffixX} y="14" height="4" /></clipPath>
            <pattern id={pattern} width={width} height="32" patternUnits="userSpaceOnUse">
              {alien ? glyphs.map((char, i) => char !== ' ' && (
                <use key={i} href={`/images/story/law-script.svg#g${char.codePointAt(0)! % 16}`}
                  x={i * 15 + 2} y="10" fill="none" stroke="currentColor" />
              )) : <>
                <use href={`#${pattern}-address`} className="login-address" />
                <g clipPath={`url(#${pattern}-scan)`} className="login-scan">
                  <use href={`#${pattern}-address`} x="-1.5" color="#ff505e" />
                  <use href={`#${pattern}-address`} x="1.5" color="#70fff0" />
                </g>
                <text x={suffixX} y="21" fill="currentColor" fontSize="13">에서 로그인하다</text>
              </>}
            </pattern>
          </defs>
          <rect width="100%" height="32" fill={`url(#${pattern})`} />
        </svg>
      </div>
      <button type="button" aria-label="로그인 전광판 닫기" onClick={dismiss}>×</button>
    </aside>
  )
}
