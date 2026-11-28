import { useEffect, useId, useState, type CSSProperties } from 'react'
import { useSession } from '../store/session'
import { loginAnnouncement } from '../story/loginAnnouncement'

const dismissalKey = 'manmul-store:login-marquee:closed'
const glyphs = Array.from(loginAnnouncement.transmission)
const alienWidth = glyphs.length * 15 + 32
const koreanWidth = 193

export function LoginMarquee() {
  const { user } = useSession()
  if (!user?.lastSignIn) return null
  const login = user.uid + '|' + user.lastSignIn
  return <Announcement key={login} login={login} start={Date.parse(user.lastSignIn)} />
}

function Announcement({ login, start }: { login: string; start: number }) {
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
  const width = alien ? alienWidth : koreanWidth
  function dismiss() {
    setClosed(true)
    try { sessionStorage.setItem(dismissalKey, login) } catch { /* 닫기는 메모리에서도 유지한다. */ }
  }
  return (
    <aside className="login-marquee" aria-label="로그인 안내">
      <span className="visually-hidden" role="status">{alien ? loginAnnouncement.transmission : loginAnnouncement.translated}</span>
      <div className="login-marquee-window" aria-hidden="true">
        <svg key={width} className={alien ? 'login-tape alien-tape' : 'login-tape'} height="32"
          style={{ '--stride': `${width}px`, animationDuration: `${width / 34}s` } as CSSProperties}>
          <defs>
            <pattern id={pattern} width={width} height="32" patternUnits="userSpaceOnUse">
              {alien ? glyphs.map((char, i) => char !== ' ' && (
                <use key={i} href={`/images/story/law-script.svg#g${char.codePointAt(0)! % 16}`}
                  x={i * 15 + 2} y="10" fill="none" stroke="currentColor" />
              )) : <text x="6" y="21" fill="currentColor" fontSize="13">{loginAnnouncement.translated}</text>}
            </pattern>
          </defs>
          <rect width="100%" height="32" fill={`url(#${pattern})`} />
        </svg>
      </div>
      <button type="button" aria-label="로그인 전광판 닫기" onClick={dismiss}>×</button>
    </aside>
  )
}
