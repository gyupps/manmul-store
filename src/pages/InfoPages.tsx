import { inquiries, notices } from '../data'
import { InquiryEntry } from '../components/InquiryEntry'

export function SupportPage() {
  return (
    <section className="section">
      <h1>고객센터</h1>
      <section className="section">
        <h2>상점 이용 FAQ</h2>
        {inquiries.filter((item) => !item.productId).map((item) => (
          <InquiryEntry key={item.id} item={item} />
        ))}
      </section>
      <section className="section">
        <h2>대표 상품 문의</h2>
        {inquiries.filter((item) => item.productId && item.featured).slice(0, 3).map((item) => (
          <InquiryEntry key={item.id} item={item} />
        ))}
      </section>
    </section>
  )
}

export function NoticePage() {
  return (
    <section className="section">
      <h1>공지사항</h1>
      {notices.map((notice) => (
        <details key={notice.id}>
          <summary>
            {notice.title} <time className="sub" dateTime={notice.date}>{notice.date}</time>
          </summary>
          <p>{notice.body}</p>
        </details>
      ))}
    </section>
  )
}

export function CartPage() {
  return (
    <section className="section empty">
      <h1>장바구니</h1>
      <p>장바구니에 담긴 상품이 없습니다.</p>
      <a className="button" href="#/products">상품 둘러보기</a>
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
