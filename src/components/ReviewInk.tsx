import { useReading } from '../store/readingHistory'
import { ReadingLabel } from './ReadingLabel'

// Match just the noun, leaving particles, punctuation and the rest of the original sentence intact.
const wordPattern = /기억|오르골|발레리나|머플러|물리법칙|카탈로그|웃음|목소리|왕좌|포장|소리|가격|사진|내용|배송|세계|원래|확인/

export function ReviewInk({ text }: { text: string }) {
  const { started } = useReading()
  if (!started) return text
  const match = wordPattern.exec(text) ?? /[가-힣]{2,}/.exec(text)
  if (!match) return text
  const word = match[0]
  return <>{text.slice(0, match.index)}<span data-ink-word={word}><ReadingLabel text={word} /></span>{text.slice(match.index + word.length)}</>
}
