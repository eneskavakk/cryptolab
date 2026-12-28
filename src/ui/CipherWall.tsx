import { useCallback, useEffect, useRef } from 'react'
import { shiftText } from '../crypto/classic'
import { MONO, noise, prefersReducedMotion, useCanvas } from './useCanvas'

// Duvardaki gerçek metin. Harf harf kaydırılır; doğru anahtarda tümü okunur hale gelir.
const LINES = [
  'Sezar her harfi üç adım kaydırdı ve generallerine güvenle yazdığını sandı.',
  'El Kindi dokuzuncu yüzyılda harfleri saydı, sıklık analizi böyle doğdu.',
  'Bellaso anahtar kelimeyi buldu, adı ise Vigenère ile anıldı.',
  'Kasiski tekrar eden anahtarın bıraktığı izi yayımladı.',
  'Kerckhoffs yazdı: yöntem düşmanın eline geçse bile şifre ayakta kalmalı.',
  'Rejewski rotorların kablolarını hiç görmeden matematikle çözdü.',
  'Turing ve Welchman tahmini kelimelerden çelişki üreten makineyi kurdu.',
  'Shannon tek kullanımlık şeridin kırılamayacağını kanıtladı.',
  'Diffie ve Hellman gizli anahtarı açık hatta kurmanın yolunu gösterdi.',
  'Rivest, Shamir ve Adleman iki asal sayıyı kilide dönüştürdü.',
  'Rijmen ve Daemen on turda veriyi tanınmaz hale getirdi.',
]
const CELL_W = 15
const CELL_H = 25
const LENS = 130

export function CipherWall({ shift, secret }: { shift: number; secret: number }) {
  const open = shift === secret
  const pointer = useRef<[number, number] | null>(null)
  const wave = useRef(0) // 0: kapalı, 1: tüm duvar açıldı

  const paint = useCallback(
    (c: CanvasRenderingContext2D, w: number, h: number) => {
      const cols = Math.ceil(w / CELL_W)
      const rows = Math.ceil(h / CELL_H)
      c.font = `500 13px ${MONO}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      for (let row = 0; row < rows; row++) {
        const source = LINES[row % LINES.length] + '   '
        const start = (row * 7) % source.length
        const plain = [...shiftText(source.repeat(Math.ceil((start + cols) / source.length)).slice(start, start + cols), 0)]
        const cipher = [...shiftText(plain.join(''), secret - shift)]
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * CELL_W
          const y = (row + 0.5) * CELL_H
          const swept = open && (col + noise(col, row) * 12) / (cols + 12) < wave.current
          let alpha = 0.1 + noise(col, row) * 0.3
          let clear = swept
          if (swept) alpha += 0.2
          if (pointer.current) {
            const d = Math.hypot(x - pointer.current[0], y - pointer.current[1])
            if (d < LENS) {
              const near = 1 - d / LENS
              alpha = Math.max(alpha, 0.35 + near * 0.65)
              clear ||= near > 0.25
            }
          }
          c.fillStyle = clear ? `rgba(255, 255, 255, ${alpha})` : `rgba(4, 251, 126, ${alpha})`
          c.fillText(clear ? plain[col] : cipher[col], x, y)
        }
      }
    },
    [shift, secret, open],
  )
  const { ref, redraw } = useCanvas(paint)

  useEffect(() => {
    wave.current = open && prefersReducedMotion() ? 1 : 0
    if (!open || wave.current) return
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      wave.current = Math.min(1, Math.max(0, (t - t0) / 1100))
      redraw.current()
      if (wave.current < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [open, redraw])

  // Duvar içeriğin arkasında kaldığı için imleç, onu saran bölümden dinlenir.
  useEffect(() => {
    const area = ref.current!.parentElement!
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const box = ref.current!.getBoundingClientRect()
      pointer.current = [e.clientX - box.left, e.clientY - box.top]
      redraw.current()
    }
    const leave = () => {
      pointer.current = null
      redraw.current()
    }
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerleave', leave)
    return () => {
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerleave', leave)
    }
  }, [ref, redraw])

  return <canvas ref={ref} className="wall" aria-hidden="true" />
}
