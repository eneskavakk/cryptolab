/** Klasik şifreler: 29 harfli Türk alfabesi üzerinde Sezar, tek alfabeli yerine koyma ve Vigenère. */
export const ALPHABET = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'
export const N = ALPHABET.length

/** Türkçe metinlerde harflerin yaklaşık görülme oranı, ALPHABET sırasıyla. */
const RAW_FREQ = [
  11.92, 2.844, 0.963, 1.156, 4.706, 8.912, 0.461, 1.253, 1.125, 1.212, 5.114, 8.6, 0.034, 4.683, 5.922,
  3.752, 7.487, 2.476, 0.777, 0.886, 6.722, 3.014, 1.78, 3.314, 3.235, 1.854, 0.959, 3.336, 1.5,
]
const total = RAW_FREQ.reduce((a, b) => a + b, 0)
export const TURKISH_FREQ = RAW_FREQ.map((f) => f / total)

const INDEX = new Map([...ALPHABET].map((c, i) => [c, i]))
const mod = (a: number) => ((a % N) + N) % N

export const upper = (s: string) => s.toLocaleUpperCase('tr-TR')
export const indexOf = (c: string) => INDEX.get(c) ?? -1
/** Yalnızca alfabedeki harfleri bırakır. */
export const lettersOf = (s: string) => [...upper(s)].filter((c) => INDEX.has(c)).join('')

export function shiftText(text: string, shift: number) {
  return [...upper(text)].map((c) => (INDEX.has(c) ? ALPHABET[mod(indexOf(c) + shift)] : c)).join('')
}

/** Harf olmayan karakterler aynen kalır ve anahtarı ilerletmez. */
export function vigenere(text: string, shifts: number[], direction: 1 | -1) {
  if (shifts.length === 0) return upper(text)
  let i = 0
  return [...upper(text)]
    .map((c) => (INDEX.has(c) ? ALPHABET[mod(indexOf(c) + direction * shifts[i++ % shifts.length])] : c))
    .join('')
}
export const keyToShifts = (key: string) => [...lettersOf(key)].map(indexOf)
export const shiftsToKey = (shifts: number[]) => shifts.map((s) => ALPHABET[mod(s)]).join('')

export function randomInt(max: number) {
  const limit = Math.floor(2 ** 32 / max) * max
  const buf = new Uint32Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= limit)
  return buf[0] % max
}
export const randomShifts = (length: number) => Array.from({ length }, () => randomInt(N))

export function randomAlphabet() {
  const a = [...ALPHABET]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.join('')
}
export const substitute = (text: string, alphabet: string) =>
  [...upper(text)].map((c) => (INDEX.has(c) ? alphabet[indexOf(c)] : c)).join('')

export function countLetters(letters: string) {
  const counts = new Array<number>(N).fill(0)
  for (const c of letters) if (INDEX.has(c)) counts[indexOf(c)]++
  return counts
}

/** Metnin, verilen kaydırma geri alındığında Türkçeye ne kadar benzediği (log-olabilirlik). */
export function fitness(counts: number[], shift: number) {
  let score = 0
  for (let i = 0; i < N; i++) score += counts[mod(i + shift)] * Math.log(TURKISH_FREQ[i])
  return score
}
export function bestShift(letters: string) {
  const counts = countLetters(letters)
  let best = 0
  for (let s = 1; s < N; s++) if (fitness(counts, s) > fitness(counts, best)) best = s
  return best
}

/** Rastgele seçilen iki harfin aynı olma olasılığı. Türkçede ~0,06; rastgele metinde ~0,034. */
export function coincidence(letters: string) {
  const n = letters.length
  if (n < 2) return 0
  return countLetters(letters).reduce((sum, c) => sum + c * (c - 1), 0) / (n * (n - 1))
}
export const column = (letters: string, length: number, index: number) =>
  [...letters].filter((_, i) => i % length === index).join('')
export function columnCoincidence(letters: string, length: number) {
  let sum = 0
  for (let i = 0; i < length; i++) sum += coincidence(column(letters, length, i))
  return sum / length
}

/** Tam otomatik Vigenère saldırısı: önce anahtar uzunluğu, sonra her sütunda en iyi kaydırma. */
export function autoAttack(text: string, maxLength = 40) {
  const letters = lettersOf(text)
  const limit = Math.max(1, Math.min(maxLength, Math.floor(letters.length / 4)))
  const scores = Array.from({ length: limit }, (_, i) => columnCoincidence(letters, i + 1))
  const max = Math.max(...scores)
  const length = scores.findIndex((s) => s >= max * 0.85) + 1
  return Array.from({ length }, (_, i) => bestShift(column(letters, length, i)))
}
