const inscriptions = {
  sticker: [3, 11, 6, 9, 2, 14, 5, 8, 1, 10],
  price: [12, 3, 8, 5],
  payment: [1, 13, 4, 10],
} as const

function encode(text: string) {
  return Array.from(text.replace(/\s+/g, ''), char => {
    const code = char.codePointAt(0)!
    return (code ^ (code >>> 4) ^ (code >>> 8)) & 15
  })
}

type GlyphProps = { word: keyof typeof inscriptions } | { text: string }

export function StoreGlyphs(props: GlyphProps) {
  const ids = 'text' in props ? encode(props.text) : inscriptions[props.word]
  return <svg className="store-glyphs" aria-hidden="true" viewBox={`0 0 ${ids.length * 17} 17`}
    style={{ width: `${ids.length * .93}em` }} fill="none" stroke="currentColor" strokeWidth="1.1"
    strokeLinecap="round" strokeLinejoin="round">
    {ids.map((id, i) => <use key={i} href={`/images/story/law-script.svg#g${id}`} x={2 + i * 17} y="2" />)}
  </svg>
}
