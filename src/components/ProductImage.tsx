import { useState } from 'react'

// 경로가 없거나 불러오지 못하면 CSS 플레이스홀더를 보여 준다.
export function ProductImage({ src, alt = '' }: { src?: string | null; alt?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || src === failedSrc) {
    return (
      <div className="product-image placeholder" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <span aria-hidden="true">이미지 준비 중</span>
      </div>
    )
  }
  return <img className="product-image" src={src} alt={alt} width={400} height={500} onError={() => setFailedSrc(src)} />
}
