import { inquiries, notices } from '../data'

export function SupportPage() {
  return (
    <section className="section">
      <h1>고객센터</h1>
      <p>자주 묻는 질문입니다. 문의 접수 기능은 제공하지 않습니다.</p>
      {inquiries.map((item) => (
        <details key={item.id}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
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
      <p>장바구니는 준비 중입니다. 담긴 상품이 없습니다.</p>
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
