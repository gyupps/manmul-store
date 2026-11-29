// 31면과 상품 문의가 같은 활자판을 참조한다.
const words = {
  food: [9, 2, 14, 6, 11, 3],
  의복: [4, 10, 2],
  소지품: [7, 10, 13, 5],
}

export function CatalogWord({ word = 'food' }: { word?: keyof typeof words }) {
  const glyphs = words[word]
  const width = glyphs.length * 20
  return (
    <svg width={width} height="30" viewBox={`0 0 ${width} 30`} role="img" aria-label={word === 'food' ? '31면 식품의 품명 표기' : word}
      fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
      {glyphs.map((id, index) => (
        <use key={id} href={`/images/story/law-script.svg#g${id}`}
          transform={`translate(${2 + index * 20} 7) scale(1.25)`} />
      ))}
    </svg>
  )
}
