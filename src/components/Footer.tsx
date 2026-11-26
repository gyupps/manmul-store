import { brand } from '../brand'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-columns">
        <div>
          <h2>고객센터</h2>
          <p>전화번호·운영 시간 TBD</p>
          <a href="#/support">자주 묻는 질문</a>
        </div>
        <div>
          <h2>안내</h2>
          <a href="#/notices">공지사항</a>
          <a href="#/products">전체 상품</a>
        </div>
        <div>
          <h2>{brand.nameKo}</h2>
          <p>{brand.nameEn}</p>
          <p>사업자 정보 TBD</p>
        </div>
      </div>
      <p className="container sub">가상 쇼핑몰입니다. 실제 결제·개인정보 수집이 없으며 상품과 리뷰는 개발용 예시입니다.</p>
    </footer>
  )
}
