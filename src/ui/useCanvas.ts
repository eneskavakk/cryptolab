import { useEffect, useRef } from 'react'

export type Paint = (c: CanvasRenderingContext2D, width: number, height: number) => void

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const MONO = '"Martian Mono Variable", ui-monospace, monospace'

/** Canvas'ı ekran yoğunluğuna göre boyutlar; boyut değişince ve yazı tipi yüklenince yeniden boyar. */
export function useCanvas(paint: Paint) {
  const ref = useRef<HTMLCanvasElement>(null)
  const latest = useRef(paint)
  latest.current = paint
  const redraw = useRef(() => {})

  useEffect(() => {
    const canvas = ref.current!
    const c = canvas.getContext('2d')!
    let frame = 0
    redraw.current = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const { clientWidth: w, clientHeight: h } = canvas
        const scale = Math.min(2, window.devicePixelRatio || 1)
        if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
          canvas.width = Math.round(w * scale)
          canvas.height = Math.round(h * scale)
        }
        c.setTransform(scale, 0, 0, scale, 0, 0)
        c.clearRect(0, 0, w, h)
        latest.current(c, w, h)
      })
    }
    const observer = new ResizeObserver(() => redraw.current())
    observer.observe(canvas)
    document.fonts.load(`600 13px ${MONO}`, 'AĞŞİ').then(() => redraw.current())
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])
  useEffect(() => redraw.current(), [paint])
  return { ref, redraw }
}

/** Hücreye bağlı, her boyamada aynı kalan 0-1 arası sözde rastgele değer. */
export function noise(x: number, y: number) {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return v - Math.floor(v)
}
