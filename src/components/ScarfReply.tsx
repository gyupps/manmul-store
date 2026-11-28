import { useEffect, useRef } from 'react'
import { markScarfRead } from '../story/scarf'

export function ScarfReply({ text, label }: { text: string; label?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25) { markScarfRead('reply'); observer.disconnect() }
    }, { threshold: 0.25 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <p className="review-reply manuscript" ref={ref}>{label && <strong>{label} · </strong>}{text}</p>
}
