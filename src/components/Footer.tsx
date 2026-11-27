import { brand } from '../brand'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-columns">
        <div>
          <h2>고객센터</h2>
          <a href="#/support">자주 묻는 질문</a>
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
