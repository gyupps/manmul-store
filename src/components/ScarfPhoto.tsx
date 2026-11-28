import { useRef, useState } from 'react'
import { hasSeenChair, markChairSeen, showEmptyChair } from '../story/scarf'

const gift = '/images/story/scarf-gift.jpg'
const chair = '/images/story/scarf-chair.jpg'
const giftAlt = '흰 머플러를 두른 봉제인형'
const chairAlt = '의자 등받이에 걸린 흰 머플러'

export function ScarfPhoto() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [settled, setSettled] = useState(hasSeenChair)
  const [phase, setPhase] = useState<'still' | 'loading' | 'fading'>('still')

  function openPhoto() {
    const seen = hasSeenChair()
    setSettled(seen)
    setPhase(!seen && showEmptyChair() ? 'loading' : 'still')
    dialog.current?.showModal()
  }

  function finishReveal() {
    if (!dialog.current?.open) return
    markChairSeen()
    setSettled(true)
    setPhase('still')
  }

  return <figure className="scarf-photo">
    <button type="button" aria-label="구매 후기 사진 확대" onClick={openPhoto}>
      <img src={settled ? chair : gift} alt={settled ? chairAlt : giftAlt} />
    </button>
    <dialog ref={dialog} aria-label="구매 후기 사진" onClose={() => setPhase('still')}>
      <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
      <div className="scarf-enlargement">
        <img src={settled ? chair : gift} alt={settled ? chairAlt : giftAlt} />
        {phase !== 'still' && <img src={chair} alt="" className="scarf-overlay" data-phase={phase}
          onLoad={() => setPhase('fading')} onAnimationEnd={finishReveal} />}
      </div>
    </dialog>
  </figure>
}
