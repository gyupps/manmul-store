import { useEffect } from 'react'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductGrid } from '../components/ProductGrid'
import { categories, productName } from '../data'
import { listHref, rememberList } from '../router'
import { useCatalog } from '../store/catalog'
import { noteCardShown, useDejaVu } from '../store/dejaVu'
import { dejaVu } from '../story/dejaVu'
import type { Product } from '../types'

const sorters: Record<string, (a: Product, b: Product) => number> = {
  'price-asc': (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  'price-desc': (a, b) => (b.price ?? -1) - (a.price ?? -1),
  name: (a, b) => productName(a).localeCompare(productName(b), 'ko'),
}

// 띄어쓰기와 대소문자를 무시하고 비교한다.
const normalize = (text: string) => text.toLowerCase().replace(/\s/g, '')

export function ListPage({ params }: { params: URLSearchParams }) {
  const category = params.get('category') ?? ''
  const q = (params.get('q') ?? '').trim()
  const sort = params.get('sort') ?? ''
  const categoryName = categories.find((item) => item.id === category)?.name

  const { status, products } = useCatalog()

  useEffect(() => rememberList(listHref({ category, q, sort })), [category, q, sort])

  const items = products.filter(
    (product) =>
      (!category || product.categoryId === category) &&
      normalize(`${productName(product)} ${product.summary ?? ''}`).includes(normalize(q)),
  )
  if (Object.hasOwn(sorters, sort)) items.sort(sorters[sort])

  const scope = category ? (categoryName ?? '알 수 없는 카테고리') : '전체 상품'
  const marked = useDejaVu().phase === 'marked'
  const showsNote = marked && status === 'ready' && items.some((product) => product.id === dejaVu.productId)
  useEffect(() => { if (showsNote) noteCardShown() }, [showsNote])

  const title = q ? `${category ? `${scope} · ` : ''}‘${q}’ 검색 결과` : scope

  return (
    <section className="section">
      <p className="sub"><a href="#/">홈</a> / 상품</p>
      <h1>{title}</h1>
      {status !== 'ready' ? <CatalogStatus status={status} /> : <>
      <div className="list-toolbar">
        <p role="status">상품 {items.length}개</p>
        <label>
          정렬{' '}
          <select value={sort} onChange={(event) => { window.location.hash = listHref({ category, q, sort: event.target.value }) }}>
            <option value="">기본순</option>
            <option value="price-asc">낮은 가격순</option>
            <option value="price-desc">높은 가격순</option>
            <option value="name">이름순</option>
          </select>
        </label>
      </div>
      {items.length ? (
        <ProductGrid items={items} notes={showsNote ? { [dejaVu.productId]: dejaVu.cardNote } : undefined} />
      ) : (
        <div className="empty">
          <p>조건에 맞는 상품이 없습니다.</p>
          <a className="button" href={listHref()}>전체 상품 보기</a>
        </div>
      )}
      </>}
    </section>
  )
}
