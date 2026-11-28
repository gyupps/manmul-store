import { useState, type FormEvent } from 'react'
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
    <header className="header" onKeyDown={(event) => event.key === 'Escape' && setMenuOpen(false)}>
      <div className="container header-top">
        <button
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          메뉴
        </button>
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
      <nav id="site-menu" className={menuOpen ? 'container site-menu open' : 'container site-menu'} aria-label="전체 메뉴">
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
        ))}
      </nav>
      <nav className="container categories" aria-label="상품 탐색">
        <a href={listHref({ q: query, sort })} aria-current={current(isList && !category)}>전체</a>
        {categories.map((item) => (
          <a key={item.id} href={listHref({ category: item.id, q: query, sort })} aria-current={current(isList && category === item.id)}>
            {item.name}
          </a>
        ))}
        <a className="reviews-nav" href="#/reviews" aria-current={current(path === '/reviews')}>상품 리뷰</a>
      </nav>
    </header>
  )
}
