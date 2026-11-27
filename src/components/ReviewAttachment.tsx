import { useEffect, useRef, useState } from 'react'
import type { balletFilms } from '../story/reviewFilms'

type Attachment = (typeof balletFilms.recordings)[number]

function ReviewGif({ path, description }: { path: string; description: string }) {
  const image = useRef<HTMLImageElement>(null)
  const [phase, setPhase] = useState<'poster' | 'loading' | 'playing' | 'finished'>('poster')

  useEffect(() => {
    if (!image.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        setPhase('loading')
      }
    })
    observer.observe(image.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return
    const timer = window.setTimeout(() => setPhase('finished'), 30_000)
    return () => window.clearTimeout(timer)
  }, [phase])

  const file = phase === 'poster' ? '.webp' : phase === 'finished' ? '-end.png' : '.gif'
  return <img ref={image} src={path + file} width={800} height={600} alt={description}
    loading={phase === 'poster' ? 'lazy' : 'eager'}
    onLoad={phase === 'loading' ? () => setPhase('playing') : undefined} />
}

export function ReviewAttachment({ item }: { item: Attachment }) {
  const path = '/images/story/' + item.file
  return (
    <figure className="review-film">
      {item.kind === 'photo' && <img src={path + '.webp'} loading="lazy" alt={item.description} />}
      {item.kind === 'gif' && <ReviewGif key={path} path={path} description={item.description} />}
      {item.kind === 'video' && <video controls playsInline muted preload="none" poster={path + '.webp'}
        src={path + '.mp4'} aria-label={item.description} />}
      <figcaption>{item.title}{'date' in item && <> · <time dateTime={item.date}>{item.date}</time></>}</figcaption>
    </figure>
  )
}
