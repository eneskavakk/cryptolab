import { useEffect, useState } from 'react'
import { ALPHABET } from '../crypto/classic'
import { prefersReducedMotion } from './useCanvas'

/** Çözülen metni, karakterler soldan sağa yerine oturarak gösterir. */
export function Reveal({ text }: { text: string }) {
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0))
  useEffect(() => {
    if (prefersReducedMotion()) return
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 900))
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text])

  // Bitince tek kopya kalır; metni seçip kopyalayan kullanıcı onu iki kez almaz.
  if (progress >= 1) return <span className="reveal">{text}</span>
  const chars = [...text]
  const done = Math.floor(progress * chars.length)
  return (
    <span className="reveal">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.slice(0, done).join('')}
        {done < chars.length && (
          <span className="scrambled">
            {chars.slice(done).map((c) => (/\s/.test(c) ? c : ALPHABET[Math.floor(Math.random() * ALPHABET.length)])).join('')}
          </span>
        )}
      </span>
    </span>
  )
}
