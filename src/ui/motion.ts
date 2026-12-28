import { ALPHABET } from '../crypto/classic'
import { MONO, prefersReducedMotion } from './useCanvas'

/** Animasyon adımları arasındaki bekleme. Hareket azaltma açıksa hiç beklemez. */
export const pace = (ms: number) => new Promise<void>((r) => setTimeout(r, prefersReducedMotion() ? 0 : ms))

/** Verilen öğeden saçılan, uçarken yeşilden beyaza dönen karakterler. */
export function burst(origin: Element) {
  if (prefersReducedMotion()) return
  const canvas = document.createElement('canvas')
  canvas.className = 'burst'
  canvas.setAttribute('aria-hidden', 'true')
  const scale = Math.min(2, window.devicePixelRatio || 1)
  const [w, h] = [window.innerWidth, window.innerHeight]
  canvas.width = w * scale
  canvas.height = h * scale
  document.body.append(canvas)
  const c = canvas.getContext('2d')!
  c.scale(scale, scale)
  c.textAlign = 'center'
  const box = origin.getBoundingClientRect()
  const bits = Array.from({ length: 150 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6
    const speed = 250 + Math.random() * 750
    return {
      x: box.left + Math.random() * box.width,
      y: box.top + Math.random() * box.height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 12 + Math.random() * 22,
      turn: 0.15 + Math.random() * 0.4,
      char: ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
    }
  })
  const t0 = performance.now()
  const tick = (now: number) => {
    const t = Math.max(0, (now - t0) / 1000)
    if (t > 1.6) return canvas.remove()
    c.clearRect(0, 0, w, h)
    for (const b of bits) {
      c.globalAlpha = Math.min(1, (1.6 - t) * 1.4)
      c.fillStyle = t > b.turn ? '#ffffff' : '#04fb7e'
      c.font = `700 ${b.size}px ${MONO}`
      c.fillText(b.char, b.x + b.vx * t, b.y + b.vy * t + 520 * t * t)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
