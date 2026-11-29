import { useEffect, useRef, useState, type FormEvent } from 'react'
import { brand } from '../brand'
import { categories } from '../data'
import { listHref } from '../router'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'
import { useSession } from '../store/session'

interface HeaderProps {
  path: string
  category: string
  query: string
  sort: string
}

const menu = [
  ['#/', '홈'],
  ['#/products', '전체 상품'],
  ['#/reviews', '상품 리뷰'],
  ['#/notices', '공지사항'],
  ['#/support', '고객센터'],
  ['#/cart', '장바구니'],
  ['#/orders', '주문 내역'],
  ['#/account', '계정'],
]

export function Header({ path, category, query, sort }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia('(min-width: 768px)')
    const close = () => setMenuOpen(false)
    desktop.addEventListener('change', close)
    window.addEventListener('hashchange', close)
    return () => {
      desktop.removeEventListener('change', close)
      window.removeEventListener('hashchange', close)
    }
  }, [menuOpen])

  const dismissMenu = () => {
    setMenuOpen(false)
    menuButton.current?.focus({ preventScroll: true })
  }
  const isList = path === '/products'
  const { user, items } = useCart()
  const { status, products } = useCatalog()
  const { admin } = useSession()
  // 상품 목록을 알 때는 볼 수 있는 상품만 센다.
  const count = Object.entries(items)
    .filter(([id]) => status !== 'ready' || products.some((product) => product.id === id))
    .reduce((sum, [, quantity]) => sum + quantity, 0)
  const links = admin === 'yes' ? [...menu, ['#/admin', '상품 관리']] : menu

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = String(new FormData(event.currentTarget).get('q') ?? '').trim()
    setMenuOpen(false)
    // 목록에서 검색하면 선택한 카테고리와 정렬을 유지한다.
    window.location.hash = listHref(isList ? { category, q, sort } : { q })
  }

  const current = (active: boolean) => (active ? 'page' : undefined)

  return (
    <header className="header">
      <div className="container header-top">
        <div className="site-navigation"
          onBlur={event => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
          }}
          onKeyDown={event => {
            if (menuOpen && event.key === 'Escape') dismissMenu()
          }}>
          <button
            ref={menuButton}
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={event => {
              event.currentTarget.focus({ preventScroll: true })
              setMenuOpen(open => !open)
            }}
          >
            메뉴
          </button>
          {menuOpen && <div className="menu-backdrop" aria-hidden="true" onPointerDown={event => {
            event.preventDefault()
            dismissMenu()
          }} />}
          <nav id="site-menu" className={menuOpen ? 'site-menu open' : 'site-menu'} inert={!menuOpen} aria-label="전체 메뉴">
            <div className="site-menu-links">
              {links.map(([href, label]) => (
                <a key={href} href={href} aria-current={current(href === '#' + path)} onClick={dismissMenu}>{label}</a>
              ))}
            </div>
          </nav>
        </div>
        <a className="logo" href="#/">
          {brand.nameKo}
          <small>{brand.nameEn}</small>
        </a>
        {/* key: 주소의 검색어가 바뀌면 입력값을 다시 맞춘다. */}
        <form className="search" role="search" onSubmit={search} key={query}>
          <label className="visually-hidden" htmlFor="search-input">상품 검색</label>
          <input id="search-input" type="search" name="q" defaultValue={query} placeholder="상품명을 검색하세요" />
          <button type="submit">검색</button>
        </form>
        <nav className="utility" aria-label="보조 메뉴">
          {admin === 'yes' && <a className="admin-link" href="#/admin" aria-current={current(path.startsWith('/admin'))}>상품 관리</a>}
          <a href="#/account" aria-current={current(path === '/account')}>{user ? '내 계정' : '로그인'}</a>
          <a href="#/cart" aria-current={current(path === '/cart')}>장바구니{count > 0 && ` ${count}`}</a>
        </nav>
      </div>
      {path === '/' && <nav className="container home-section-nav" aria-label="메인 섹션">
        {[['home-best', 'BEST'], ['home-products', '전체 상품'], ['home-reviews', 'BEST 리뷰']].map(([id, label]) =>
          <button key={id} onClick={() => {
            const heading = document.getElementById(id)
            heading?.focus({ preventScroll: true })
            heading?.scrollIntoView({ block: 'start' })
          }}>{label}</button>)}
      </nav>}
      <nav className="container categories" aria-label="상품 탐색">
        <a href={listHref({ q: query, sort })} aria-current={current(isList && !category)}>전체</a>
        {categories.map((item) => (
          <a key={item.id} href={listHref({ category: item.id, q: query, sort })} aria-current={current(isList && category === item.id)}>
            {item.name}
          </a>
        ))}
        {path !== '/' && <a className="reviews-nav" href="#/reviews" aria-current={current(path === '/reviews')}>상품 리뷰</a>}
      </nav>
    </header>
  )
}
