/** Üç rotorlu Enigma I (yansıtıcı B). Halka ayarları her zaman A'dır. */
import { randomInt } from './classic'

export const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const code = (c: string) => c.charCodeAt(0) - 65
const parse = (s: string) => Uint8Array.from(s, code)
const invert = (w: Uint8Array) => {
  const out = new Uint8Array(26)
  w.forEach((v, i) => (out[v] = i))
  return out
}

/** notch: pencerede bu harf varken tuşa basılırsa soldaki komşu da döner. */
export const ROTORS = [
  { name: 'I', wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  { name: 'II', wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  { name: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
  { name: 'IV', wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' },
  { name: 'V', wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' },
].map((r) => ({ name: r.name, forward: parse(r.wiring), back: invert(parse(r.wiring)), notch: code(r.notch) }))
export const REFLECTOR = parse('YRUHQSLDPXNGOKMIEBFZCWVJAT')

/** Soldan sağa: rotor numaraları ve pencerede görünen harfler. */
export type Triple = [number, number, number]
export interface Settings {
  order: Triple
  start: Triple
  plugs?: Uint8Array
}

const TURKISH: Record<string, string> = { Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U', Â: 'A', Î: 'I', Û: 'U' }
/** Makinenin 26 tuşuna çevirir: Türkçe harfler sadeleşir, boşluk X olur, gerisi atılır. */
export const toEnigma = (text: string) =>
  [...text.toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ')]
    .map((c) => (c === ' ' ? 'X' : (TURKISH[c] ?? c)))
    .filter((c) => LATIN.includes(c))
    .join('')
/** X'leri boşluğa çevirerek okunur hale getirir. */
export const readable = (text: string) => text.replaceAll('X', ' ')

export function step([l, m, r]: Triple, order: Triple): Triple {
  // Ortadaki rotor kendi çentiğindeyken solu iterken kendisi de döner (çift adım).
  const middleTurns = m === ROTORS[order[1]].notch
  const rightTurns = r === ROTORS[order[2]].notch
  return [middleTurns ? (l + 1) % 26 : l, middleTurns || rightTurns ? (m + 1) % 26 : m, (r + 1) % 26]
}
/** Dönmüş bir rotorda sabit temas noktaları arasındaki geçiş. */
export const through = (wiring: Uint8Array, position: number, c: number) => (wiring[(c + position) % 26] - position + 26) % 26

/** Akımın uğradığı temaslar: giriş, sağ, orta, sol, yansıtıcı, sol, orta, sağ. */
export function signalPath(c: number, order: Triple, pos: Triple) {
  const path = [c]
  for (const i of [2, 1, 0]) path.push((c = through(ROTORS[order[i]].forward, pos[i], c)))
  path.push((c = REFLECTOR[c]))
  for (const i of [0, 1, 2]) path.push((c = through(ROTORS[order[i]].back, pos[i], c)))
  return path
}

/** Şifreleme ve çözme aynı işlemdir. */
export function run(letters: string, { order, start, plugs }: Settings) {
  let position = start
  let text = ''
  for (const ch of letters) {
    position = step(position, order)
    const input = plugs ? plugs[code(ch)] : code(ch)
    const output = signalPath(input, order, position)[7]
    text += LATIN[plugs ? plugs[output] : output]
  }
  return { text, position }
}

export function randomPlugs(pairs: number) {
  const pool = [...LATIN].map(code)
  const plugs = Uint8Array.from(pool)
  for (let i = 0; i < pairs; i++) {
    const [a] = pool.splice(randomInt(pool.length), 1)
    const [b] = pool.splice(randomInt(pool.length), 1)
    plugs[a] = b
    plugs[b] = a
  }
  return plugs
}
/** n çift kablo takmanın yol sayısı: 26! / ((26−2n)! · n! · 2ⁿ) */
export function plugCount(pairs: number) {
  let ways = 1
  for (let i = 0; i < pairs; i++) ways *= ((26 - 2 * i) * (25 - 2 * i)) / 2 / (i + 1)
  return ways
}

/** Hiçbir harf kendisine dönüşemez; tahminin bir harfi altındakiyle aynıysa o konum elenir. */
export const conflicts = (cipher: string, crib: string, offset: number) =>
  [...crib].flatMap((c, i) => (cipher[offset + i] === c ? [i] : []))
export function possibleOffsets(cipher: string, crib: string) {
  const all = Array.from({ length: Math.max(0, cipher.length - crib.length + 1) }, (_, i) => i)
  return all.filter((o) => conflicts(cipher, crib, o).length === 0)
}

export const ORDERS: Triple[] = [0, 1, 2, 3, 4].flatMap((a) =>
  [0, 1, 2, 3, 4].flatMap((b) => [0, 1, 2, 3, 4].filter((c) => a !== b && b !== c && a !== c).map((c): Triple => [a, b, c])),
)
export const POSITIONS = 26 ** 3

/** Kablo panosu boşken, tahmini kelimeyi mümkün olan her konumda tutturan ayarı arar. */
export async function cribSearch(cipher: string, crib: string, onProgress?: (tested: number) => void | Promise<void>) {
  const offsets = possibleOffsets(cipher, crib)
  if (!crib || offsets.length === 0) return null
  const wanted = new Set(offsets)
  const last = offsets[offsets.length - 1]
  const c = parse(cipher)
  const k = parse(crib)
  const table = new Uint8Array(POSITIONS * 26)
  const next = new Uint16Array(POSITIONS)

  for (const [index, order] of ORDERS.entries()) {
    const [L, M, R] = order.map((i) => ROTORS[i])
    for (let s = 0; s < POSITIONS; s++) {
      const l = Math.floor(s / 676)
      const m = Math.floor(s / 26) % 26
      const r = s % 26
      const [nl, nm, nr] = step([l, m, r], order)
      next[s] = nl * 676 + nm * 26 + nr
      for (let i = 0; i < 26; i++) {
        let v = through(L.forward, l, through(M.forward, m, through(R.forward, r, i)))
        v = through(R.back, r, through(M.back, m, through(L.back, l, REFLECTOR[v])))
        table[s * 26 + i] = v
      }
    }
    for (let s = 0; s < POSITIONS; s++) {
      let at = next[s]
      for (let o = 0; o <= last; o++, at = next[at]) {
        if (table[at * 26 + k[0]] !== c[o] || !wanted.has(o)) continue
        let i = 1
        for (let q = next[at]; i < k.length && table[q * 26 + k[i]] === c[o + i]; i++) q = next[q]
        if (i === k.length) {
          const start: Triple = [Math.floor(s / 676), Math.floor(s / 26) % 26, s % 26]
          return { order, start, offset: o }
        }
      }
    }
    await onProgress?.((index + 1) * POSITIONS)
    await new Promise((r) => setTimeout(r))
  }
  return null
}
