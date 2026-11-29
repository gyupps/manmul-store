import type { Inquiry } from '../types'
import { CatalogWord } from './CatalogWord'
import { ScarfReply } from './ScarfReply'
import { scarfId } from '../story/scarf'
import '../styles/inquiryThread.css'

export function InquiryThread({ item }: { item: Inquiry }) {
  const customer = [item.type, item.displayName].filter(Boolean).join(' · ')
  return <>
    {(customer || item.date) && <p className="sub inquiry-meta">{customer}{customer && item.date && ' · '}
      {item.date && <time dateTime={item.date}>{item.date}</time>}</p>}
    {item.title && <p className="manuscript">{item.question}</p>}
    {item.catalogWordPage && <p className="thread-subject">카탈로그 {item.catalogWordPage}면 · 문의 상품 <CatalogWord /></p>}
    <strong>답변</strong>{(item.answerBy || item.answerDate) && <small className="sub"> · {item.answerBy}
      {item.answerBy && item.answerDate && ' · '}{item.answerDate && <time dateTime={item.answerDate}>{item.answerDate}</time>}</small>}
    {item.productId === scarfId ? <ScarfReply text={item.answer} /> : <p className="manuscript">
      {item.id === 'catalog-weight' ? item.answer.split(/(의복|소지품)/).map((part, i) =>
        part === '의복' || part === '소지품' ? <CatalogWord key={i} word={part} /> : part
      ) : item.answer}
    </p>}
    {item.followUps?.map(post => <div key={post.authorId + post.date}>
      <strong>추가 문의</strong><small className="sub"> · {post.displayName} · <time dateTime={post.date}>{post.date}</time></small>
      <p className="manuscript">{post.body}</p>
    </div>)}
  </>
}
