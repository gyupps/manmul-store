import { brand } from '../brand'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-columns">
        <div>
          <h2>고객센터</h2>
          <a href="#/support">자주 묻는 질문</a>
          <details>
            <summary>상담 회선 · 2–1–2</summary>
            <p>받으신 상자를 두 번, 한 번, 두 번 두드려 주세요. 안쪽에서 같은 박자로 답하면 연결된 것입니다.</p>
            <p>상자를 반품하신 고객님은 문 앞에서 같은 박자의 회신을 기다려 주세요.</p>
          </details>
        </div>
        <div>
          <h2>안내</h2>
          <a href="#/notices">공지사항</a>
          <a href="#/products">전체 상품</a>
          <a href="#/orders">주문 내역</a>
        </div>
        <div>
          <h2>{brand.nameKo}</h2>
          <p>{brand.nameEn}</p>
        </div>
      </div>
    </footer>
  )
}
