import { useCallback, useEffect, useRef } from 'react'
import { MONO, noise, prefersReducedMotion, useCanvas } from './useCanvas'

/** Lab adını, o şifrenin kendi karakterlerinden örülmüş bir dokunun içinde gösterir. */
export function GlyphTitle({ name, glyphs, open }: { name: string; glyphs: string; open: boolean }) {
  const settled = useRef(0)
  const tickCount = useRef(0)
  const cleared = useRef(open ? 1 : 0) // Kırılınca soldan sağa ilerleyen beyaz dalga

  const paint = useCallback(
    (c: CanvasRenderingContext2D, w: number, h: number) => {
      const title = name
      const cw = Math.max(3.5, Math.min(8, w / (title.length * 17)))
      const ch = cw * 1.45
      const cols = Math.ceil(w / cw)
      const rows = Math.ceil(h / ch)

      // Adı küçük bir tuvale çizip hangi hücrelerin harfe denk geldiğini okuruz.
      const mask = document.createElement('canvas')
      mask.width = cols * 4
      mask.height = rows * 4
      const m = mask.getContext('2d', { willReadFrequently: true })!
      m.scale(4 / cw, 4 / ch)
      let size = h * 0.9
      const font = (s: number) => `800 ${s}px "Schibsted Grotesk Variable", system-ui, sans-serif`
      m.font = font(size)
      size *= Math.min(1, (w * 0.97) / m.measureText(title).width)
      m.font = font(size)
      m.textBaseline = 'alphabetic'
      m.fillText(title, 0, h / 2 + size * 0.3)
      const data = m.getImageData(0, 0, mask.width, mask.height).data
      const inside = (col: number, row: number) => {
        let hit = 0
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (data[((row * 4 + y) * mask.width + col * 4 + x) * 4 + 3] > 127) hit++
        return hit >= 8
      }

      // Harflerin gövdesi hafifçe dolgulanır; küçük ekranda da ad bir bakışta okunur.
      c.globalAlpha = 0.28 * Math.min(1, settled.current)
      c.fillStyle = cleared.current >= 1 ? '#ffffff' : '#04fb7e'
      c.font = font(size)
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      c.fillText(title, 0, h / 2 + size * 0.3)
      c.globalAlpha = 1

      c.font = `700 ${cw * 1.4}px ${MONO}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const pool = [...glyphs]
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const n = noise(col, row)
          const locked = n < settled.current
          const lit = inside(col, row) && locked
          const seed = locked ? n : noise(col + tickCount.current, row)
          const front = cleared.current * 1.15 - col / cols
          const edge = cleared.current > 0 && cleared.current < 1 && Math.abs(front) < 0.03
          c.fillStyle = edge ? '#ffffff' : lit ? (front > 0 && cleared.current > 0 ? `rgba(255, 255, 255, ${0.75 + n * 0.25})` : `rgba(4, 251, 126, ${0.75 + n * 0.25})`) : `rgba(120, 190, 150, ${0.06 + n * 0.16})`
          c.fillText(pool[Math.floor(seed * pool.length)], (col + 0.5) * cw, (row + 0.5) * ch)
        }
    },
    [name, glyphs],
  )
  const { ref, redraw } = useCanvas(paint)

  useEffect(() => {
    document.fonts.load('800 80px "Schibsted Grotesk Variable"', 'ŞÈ').then(() => redraw.current())
    if (prefersReducedMotion()) {
      settled.current = 1.01
      redraw.current()
      return
    }
    settled.current = 0
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      settled.current = Math.min(1.01, Math.max(0, (t - t0) / 800))
      tickCount.current = Math.floor(t / 60)
      redraw.current()
      if (settled.current < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [name, redraw])

  useEffect(() => {
    const target = open ? 1 : 0
    if (cleared.current === target) return
    if (!open || prefersReducedMotion()) {
      cleared.current = target
      redraw.current()
      return
    }
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      cleared.current = Math.min(1, Math.max(0.001, (t - t0) / 1400))
      redraw.current()
      if (cleared.current < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [open, redraw])

  return <canvas ref={ref} className="glyph-title" aria-hidden="true" />
}
