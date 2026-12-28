/** Hesaplayıcıların ara adımları. */
import { LATIN, signalPath, step, type Triple } from '../crypto/enigma'

/** GF(2^8) çarpması; her satır b'nin bir bitine karşılık gelir. */
export function gfSteps(a: number, b: number) {
  const rows: { a: number; bit: number; r: number }[] = []
  let r = 0
  for (; b > 0; b >>= 1) {
    if (b & 1) r ^= a
    rows.push({ a, bit: b & 1, r })
    a = ((a << 1) ^ (a & 0x80 ? 0x11b : 0)) & 0xff
  }
  return { rows, result: r }
}
export function gfInverse(a: number) {
  let r = 1
  for (let i = 0; i < 254; i++) r = gfSteps(r, a).result
  return a === 0 ? 0 : r
}

/** Genişletilmiş Öklid tablosu; her satırda a·x ≡ r (mod n). */
export function euclidRows(a: bigint, n: bigint) {
  const rows: { q: bigint | null; r: bigint; x: bigint }[] = [{ q: null, r: n, x: 0n }, { q: null, r: a, x: 1n }]
  while (rows[rows.length - 1].r !== 0n) {
    const [u, v] = rows.slice(-2)
    const q = u.r / v.r
    rows.push({ q, r: u.r - q * v.r, x: u.x - q * v.x })
  }
  return rows
}

/** Kare al ve çarp; her satır üssün bir bitidir. */
export function powerRows(m: bigint, e: bigint, n: bigint) {
  const rows: { bit: bigint; m: bigint; s: bigint }[] = []
  let s = 1n
  m %= n
  for (; e > 0n; e >>= 1n) {
    if (e & 1n) s = (s * m) % n
    rows.push({ bit: e & 1n, m, s })
    m = (m * m) % n
  }
  return rows
}

/** Verilen ayarda basılan ilk harf için makinenin 13 takası. */
export function enigmaPairs(order: Triple, start: Triple) {
  const pos = step(start, order)
  return [...LATIN].flatMap((c, i) => {
    const j = signalPath(i, order, pos)[7]
    return i < j ? [c + LATIN[j]] : []
  })
}
