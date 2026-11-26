import { useSyncExternalStore } from 'react'

// 의존성 없는 해시 라우팅. 정적 호스팅에서 새로고침해도 동작한다.
const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [path, query = ''] = hash.slice(1).split('?')
  return { path: path || '/', params: new URLSearchParams(query) }
}

export function listHref({ category = '', q = '', sort = '' } = {}) {
  const params = new URLSearchParams()
  if (category) params.set('category', category)
  if (q) params.set('q', q)
  if (sort) params.set('sort', sort)
  const query = params.toString()
  return `#/products${query ? `?${query}` : ''}`
}
