import { useEffect, useRef } from 'react'
import { brand } from './brand'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { LoginMarquee } from './components/LoginMarquee'
import { productName } from './data'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { DetailPage } from './pages/DetailPage'
import { HomePage } from './pages/HomePage'
import { NoticePage, NotFoundPage, SupportPage } from './pages/InfoPages'
import { ListPage } from './pages/ListPage'
import { OrdersPage } from './pages/OrdersPage'
import { ReviewPage, InquiryPage } from './pages/ReviewPages'
import { useRoute } from './router'
import { useCatalog } from './store/catalog'
import { ReadingContext, useReadingRoute } from './store/readingHistory'

const pageTitles: Record<string, string> = {
  '/products': '상품 목록',
  '/reviews': '상품 리뷰',
  '/support': '고객센터',
  '/notices': '공지사항',
  '/cart': '장바구니',
  '/account': '계정',
  '/checkout': '주문 확인',
  '/orders': '주문 내역',
}

function App() {
  const { path, params } = useRoute()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(path)
  const productId = path.startsWith('/product/') ? path.slice('/product/'.length) : null

  const { products, status } = useCatalog()
  const product = products.find((item) => item.id === productId)
  const reading = useReadingRoute(path, product?.id, status === 'ready')
  const title = product ? productName(product) : path.startsWith('/admin') ? '상품 관리' : path.startsWith('/orders/') ? '주문 상세' : pageTitles[path]

  useEffect(() => {
    document.title = `${title ? `${title} - ` : ''}${brand.nameKo} | ${brand.nameEn}`
  }, [title])

  // 화면이 바뀔 때만 맨 위로 이동하고 본문에 포커스를 준다.
  useEffect(() => {
    if (previousPath.current === path) return
    previousPath.current = path
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [path])

  const reviewId = params.get('review')
  useEffect(() => {
    if (!reviewId || !product) return
    const target = mainRef.current?.querySelector<HTMLElement>(`[data-review-id="${CSS.escape(reviewId)}"]`)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }, [product, reviewId])

  const page = () => {
    if (path === '/reviews') return <ReviewPage key={path} />
    if (path.startsWith('/reviews/by/')) return <ReviewPage key={path} author={path.slice('/reviews/by/'.length)} />
    if (path.startsWith('/support/inquiry/')) return <InquiryPage id={path.slice('/support/inquiry/'.length)} />
    if (productId !== null) return <DetailPage id={productId} />
    if (path.startsWith('/orders/')) return <OrdersPage id={path.slice('/orders/'.length)} done={params.has('done')} />
    if (path === '/admin' || path.startsWith('/admin/')) return <AdminPage key={path} path={path} />
    switch (path) {
      case '/': return <HomePage />
      case '/products': return <ListPage params={params} />
      case '/support': return <SupportPage />
      case '/notices': return <NoticePage selectedId={params.get('notice')} />
      case '/cart': return <CartPage />
      case '/account': return <AccountPage />
      case '/checkout': return <CheckoutPage params={params} />
      case '/orders': return <OrdersPage id={null} done={false} />
      default: return <NotFoundPage />
    }
  }

  return (
    <>
      {/* 해시 라우팅과 충돌하지 않도록 링크 대신 버튼으로 이동한다. */}
      <button type="button" className="skip-link" onClick={() => mainRef.current?.focus()}>
        본문 바로가기
      </button>
      <LoginMarquee />
      <Header path={path} category={params.get('category') ?? ''} query={params.get('q') ?? ''} sort={params.get('sort') ?? ''} />
      <ReadingContext.Provider value={reading}>
        <main className="container" ref={mainRef} tabIndex={-1}>{page()}</main>
      </ReadingContext.Provider>
      <Footer />
    </>
  )
}

export default App
