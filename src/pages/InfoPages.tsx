import { inquiries, notices } from '../data'
import { InquiryEntry } from '../components/InquiryEntry'
import { useCatalog } from '../store/catalog'

export function SupportPage() {
  const { products } = useCatalog()
  // 공개 중인 상품의 문의만 대표로 보여 준다.
  const featured = inquiries
    .filter((item) => item.featured && products.some((product) => product.id === item.productId))
    .slice(0, 3)

  return (
    <section className="section">
      <h1>고객센터</h1>
      <section className="section">
        <h2>상점 이용 FAQ</h2>
        {inquiries.filter((item) => !item.productId && !item.authorId).map((item) => (
          <InquiryEntry key={item.id} item={item} />
        ))}
      </section>
      {featured.length > 0 && <section className="section">
        <h2>대표 상품 문의</h2>
        {featured.map((item) => (
          <InquiryEntry key={item.id} item={item} />
        ))}
      </section>}
    </section>
  )
}

export function NoticePage({ selectedId }: { selectedId: string | null }) {
  return (
    <section className="section notices">
      <h1>공지사항</h1>
      {notices.map((notice) => (
        <details key={notice.id} open={notice.id === selectedId}>
          <summary>
            {notice.title} {notice.date && (notice.sortYear ? <span className="sub">{notice.date}</span> :
            <time className="sub" dateTime={notice.date}>{notice.date}</time>)}
          </summary>
          <p className="manuscript">{notice.body}</p>
        </details>
      ))}
    </section>
  )
}

export function NotFoundPage() {
  return (
    <section className="section empty">
      <h1>페이지를 찾을 수 없습니다</h1>
      <a className="button" href="#/">홈으로</a>
    </section>
  )
}
