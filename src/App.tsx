import { useEffect, useRef } from 'react'
import { brand } from './brand'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { productName, products } from './data'
import { AccountPage } from './pages/AccountPage'
import { CartPage } from './pages/CartPage'
import { DetailPage } from './pages/DetailPage'
import { HomePage } from './pages/HomePage'
import { NoticePage, NotFoundPage, SupportPage } from './pages/InfoPages'
import { ListPage } from './pages/ListPage'
import { useRoute } from './router'

const pageTitles: Record<string, string> = {
  '/products': '상품 목록',
  '/support': '고객센터',
  '/notices': '공지사항',
  '/cart': '장바구니',
  '/account': '계정',
}

function App() {
  const { path, params } = useRoute()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(path)
  const productId = path.startsWith('/product/') ? path.slice('/product/'.length) : null

  useEffect(() => {
    const product = products.find((item) => item.id === productId)
    const title = product ? productName(product) : pageTitles[path]
    document.title = `${title ? `${title} - ` : ''}${brand.nameKo} | ${brand.nameEn}`
  }, [path, productId])

  // 화면이 바뀔 때만 맨 위로 이동하고 본문에 포커스를 준다.
  useEffect(() => {
    if (previousPath.current === path) return
    previousPath.current = path
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [path])

  const page = () => {
    if (productId !== null) return <DetailPage id={productId} />
    switch (path) {
      case '/': return <HomePage />
      case '/products': return <ListPage params={params} />
      case '/support': return <SupportPage />
      case '/notices': return <NoticePage />
      case '/cart': return <CartPage />
      case '/account': return <AccountPage />
      default: return <NotFoundPage />
    }
  }

  return (
    <>
      {/* 해시 라우팅과 충돌하지 않도록 링크 대신 버튼으로 이동한다. */}
      <button type="button" className="skip-link" onClick={() => mainRef.current?.focus()}>
        본문 바로가기
      </button>
      <Header path={path} category={params.get('category') ?? ''} query={params.get('q') ?? ''} sort={params.get('sort') ?? ''} />
      <main className="container" ref={mainRef} tabIndex={-1}>{page()}</main>
      <Footer />
    </>
  )
}

export default App
