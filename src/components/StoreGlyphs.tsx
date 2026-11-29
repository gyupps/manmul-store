const inscriptions = {
  sticker: [3, 11, 6, 9, 2, 14, 5, 8, 1, 10],
  price: [12, 3, 8, 5],
  payment: [1, 13, 4, 10],
} as const

export function StoreGlyphs({ word }: { word: keyof typeof inscriptions }) {
  const ids = inscriptions[word]
  return <svg className="store-glyphs" aria-hidden="true" viewBox={`0 0 ${ids.length * 17} 17`}
    style={{ width: `${ids.length * .93}em` }} fill="none" stroke="currentColor" strokeWidth="1.1"
    strokeLinecap="round" strokeLinejoin="round">
    {ids.map((id, i) => <use key={i} href={`/images/story/law-script.svg#g${id}`} x={2 + i * 17} y="2" />)}
  </svg>
}
