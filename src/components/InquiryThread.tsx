import { brand } from '../brand'
import type { Inquiry } from '../types'
import { CatalogWord } from './CatalogWord'
import '../styles/inquiryThread.css'

export function InquiryThread({ item }: { item: Inquiry }) {
  return <>
    {item.catalogWordPage && <p className="thread-subject">카탈로그 {item.catalogWordPage}면 · 문의 상품 <CatalogWord /></p>}
    <ol className="inquiry-thread">
      <li>
        <strong>최초 문의</strong>
        <p className="sub">{item.displayName} · <time dateTime={item.date}>{item.date}</time></p>
        <p className="manuscript">{item.question}</p>
      </li>
      <li>
        <strong>판매자 답변</strong>
        <p className="sub">{item.answerBy ?? brand.nameKo} · <time dateTime={item.answerDate}>{item.answerDate}</time></p>
        <p className="manuscript">{item.answer}</p>
      </li>
      {item.followUps?.map(post => <li key={post.authorId + post.date}>
        <strong>추가 문의</strong>
        <p className="sub">{post.displayName} · <time dateTime={post.date}>{post.date}</time></p>
        <p className="manuscript">{post.body}</p>
      </li>)}
    </ol>
  </>
}
