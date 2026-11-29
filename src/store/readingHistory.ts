import { createContext, useContext, useLayoutEffect, useSyncExternalStore } from 'react'
import { useSession } from './session'

// Separate keys let two tabs record different products without replacing each other's progress.
const prefix = 'manmul:reading:v1:'
const volatile = new Map<string, string>()
const listeners = new Set<() => void>()
let revision = 0
let sweepingOwner = ''
function notify() {
  revision++
  listeners.forEach(listener => listener())
}
window.addEventListener('storage', event => {
  if (!event.key || event.key.startsWith(prefix)) notify()
})
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function readMark(key: string) {
  try { return localStorage.getItem(prefix + key) ?? volatile.get(key) }
  catch { return volatile.get(key) }
}
export function writeMark(key: string, value: string) {
  if (readMark(key)) return
  try { localStorage.setItem(prefix + key, value) }
  catch { volatile.set(key, value) }
  notify()
}
export const useReadingRevision = () => useSyncExternalStore(subscribe, () => revision)

export const ReadingContext = createContext({ owner: '', alien: false, started: 0, sweeping: false, sixth: '' })
export const useReading = () => useContext(ReadingContext)

export function useReadingRoute(path: string, productId: string | undefined, catalogReady: boolean) {
  const { user, address } = useSession()
  const owner = user?.uid ?? ''
  const alien = address === 'untranslated'
  const version = useReadingRevision()
  const sixth = owner ? readMark(owner + '/sixth') ?? '' : ''
  const started = owner ? Number(readMark(owner + '/started') ?? 0) : 0
  const shelf = owner ? Number(readMark(owner + '/shelf') ?? 0) : 0

  useLayoutEffect(() => {
    if (!owner) return
    if (started) {
      if (!shelf && catalogReady && (path === '/' || path === '/products')) {
        sweepingOwner = owner
        writeMark(owner + '/shelf', '1')
        window.setTimeout(() => {
          if (sweepingOwner === owner) { sweepingOwner = ''; notify() }
        }, 2800)
      }
      return
    }
    if (sixth) {
      if (path !== '/product/' + sixth) writeMark(owner + '/started', String(Date.now()))
      return
    }
    if (!catalogReady || !productId) return
    const key = owner + '/visit/'
    writeMark(key + productId, '1')
    const visited = new Set(volatile.keys())
    try {
      for (const stored of Object.keys(localStorage)) {
        if (stored.startsWith(prefix + key)) visited.add(stored.slice(prefix.length))
      }
    } catch { /* Storage-disabled tabs use the in-memory marks. */ }
    if ([...visited].filter(id => id.startsWith(key)).length >= 6) writeMark(owner + '/sixth', productId)
  }, [path, productId, owner, sixth, started, shelf, version, catalogReady])
  return { owner, alien, started, sweeping: !!owner && sweepingOwner === owner, sixth }
}

export function useShelfDelay(productId: string, index: number) {
  const { sweeping, alien, sixth } = useReading()
  if (!sweeping || alien) return 0
  return productId === sixth ? 180 : 650 + Math.min(index, 12) * 130
}
