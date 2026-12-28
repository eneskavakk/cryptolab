/** Eğitim amaçlı "ders kitabı" RSA. Dolgu içermez; gerçek kullanımda WebCrypto RSA-OAEP kullanın. */
export function modPow(base: bigint, exp: bigint, m: bigint) {
  let r = 1n
  base %= m
  for (; exp > 0n; exp >>= 1n) {
    if (exp & 1n) r = (r * base) % m
    base = (base * base) % m
  }
  return r
}
export function gcd(a: bigint, b: bigint) {
  while (b) [a, b] = [b, a % b]
  return a
}
export function modInverse(a: bigint, m: bigint) {
  let [r0, r1, x0, x1] = [m, a % m, 0n, 1n]
  while (r1) {
    const q = r0 / r1
    ;[r0, r1] = [r1, r0 - q * r1]
    ;[x0, x1] = [x1, x0 - q * x1]
  }
  if (r0 !== 1n) throw new Error('Modüler ters yok')
  return ((x0 % m) + m) % m
}
export const bitLength = (n: bigint) => n.toString(2).length

export function randomBits(bits: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(Math.ceil(bits / 8)))
  let r = 0n
  for (const b of bytes) r = (r << 8n) | BigInt(b)
  return r & ((1n << BigInt(bits)) - 1n)
}

const SMALL = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]
export function isPrime(n: bigint) {
  if (n < 2n) return false
  for (const p of SMALL) if (n % p === 0n) return n === p
  let d = n - 1n
  let r = 0
  while (!(d & 1n)) {
    d >>= 1n
    r++
  }
  // İlk 12 asal, 3,3×10^24'e kadar kesin sonuç verir; büyük sayılarda rastgele tabanlar eklenir.
  const bases = n < 3317044064679887385961981n ? SMALL : [...SMALL, ...Array.from({ length: 12 }, () => 2n + randomBits(64))]
  next: for (const a of bases) {
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue
    for (let i = 1; i < r; i++) {
      x = (x * x) % n
      if (x === n - 1n) continue next
    }
    return false
  }
  return true
}
export function nextPrime(n: bigint) {
  n |= 1n
  while (!isPrime(n)) n += 2n
  return n
}
/** En üst iki biti 1 olan asal; böylece iki asalın çarpımı tam 2×bits uzunluğunda olur. */
export function randomPrime(bits: number): bigint {
  const top = 3n << BigInt(bits - 2)
  for (;;) {
    const p = randomBits(bits) | top | 1n
    if (isPrime(p)) return p
  }
}
export function randomModulus(bits: number) {
  const p = randomPrime(bits / 2)
  let q = p
  while (q === p) q = randomPrime(bits / 2)
  return p * q
}
/** Asalların arası yaklaşık 2^gapBits olan modül. */
export function closeModulus(bits: number, gapBits: number) {
  const p = randomPrime(bits / 2)
  return p * nextPrime(p + (1n << BigInt(gapBits)))
}

export function keyFrom(p: bigint, q: bigint, e?: bigint) {
  const n = p * q
  const phi = (p - 1n) * (q - 1n)
  if (e === undefined) {
    e = 3n
    while (gcd(e, phi) !== 1n) e += 2n
  }
  return { n, phi, e, d: modInverse(e, phi) }
}

export function isqrt(n: bigint) {
  if (n < 2n) return n
  let x = 1n << BigInt((bitLength(n) + 1) >> 1)
  for (;;) {
    const y = (x + n / x) >> 1n
    if (y >= x) return x
    x = y
  }
}

export interface FactorResult {
  factor: bigint | null
  steps: number
  ms: number
}
const pause = () => new Promise((r) => setTimeout(r))

/** Tek sayıları sırayla dener. Arayüz donmasın diye her dilimden sonra kontrolü bırakır. */
export async function trialDivision(n: bigint, limitMs = 4000, onProgress?: (steps: number) => void): Promise<FactorResult> {
  const t0 = performance.now()
  const done = (factor: bigint | null, steps: number) => ({ factor, steps, ms: performance.now() - t0 })
  if (n % 2n === 0n) return done(2n, 1)
  const safe = n <= BigInt(Number.MAX_SAFE_INTEGER)
  const small = Number(n)
  let steps = 1
  let d = 3
  const chunk = safe ? 1_000_000 : 50_000
  for (;;) {
    for (let i = 0; i < chunk; i++, d += 2) {
      steps++
      if (safe ? d * d > small : BigInt(d) * BigInt(d) > n) return done(null, steps)
      if (safe ? small % d === 0 : n % BigInt(d) === 0n) return done(BigInt(d), steps)
    }
    if (performance.now() - t0 > limitMs) return done(null, steps)
    onProgress?.(steps)
    await pause()
  }
}

// Bir tam kare 64'e bölününce yalnızca bu kalanları verebilir; pahalı karekökü çoğu adımda atlatır.
const SQUARE_MOD_64 = new Set(Array.from({ length: 64 }, (_, i) => BigInt((i * i) % 64)))

/** Fermat: n = a² − b² = (a−b)(a+b). Asallar birbirine yakınsa birkaç adımda biter. */
export async function fermat(n: bigint, limitMs = 4000, onProgress?: (steps: number) => void): Promise<FactorResult> {
  const t0 = performance.now()
  if (n % 2n === 0n) return { factor: 2n, steps: 1, ms: 0 }
  let a = isqrt(n)
  if (a * a < n) a++
  let b2 = a * a - n
  let steps = 0
  for (;;) {
    for (let i = 0; i < 5000; i++) {
      steps++
      if (SQUARE_MOD_64.has(b2 & 63n)) {
        const b = isqrt(b2)
        if (b * b === b2) {
          const f = a - b
          return { factor: f > 1n ? f : null, steps, ms: performance.now() - t0 }
        }
      }
      b2 += 2n * a + 1n
      a++
    }
    if (performance.now() - t0 > limitMs) return { factor: null, steps, ms: performance.now() - t0 }
    onProgress?.(steps)
    await pause()
  }
}

export function textToInt(text: string) {
  return [...new TextEncoder().encode(text)].reduce((r, b) => (r << 8n) | BigInt(b), 0n)
}
export function intToText(v: bigint) {
  const bytes: number[] = []
  for (; v > 0n; v >>= 8n) bytes.unshift(Number(v & 255n))
  return new TextDecoder().decode(new Uint8Array(bytes))
}
