/** Eğitim amaçlı AES-128. Sabit zamanlı değildir; gerçek veriyi korumak için WebCrypto kullanın. */
const xtime = (a: number) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff

export const SBOX = (() => {
  const box = new Uint8Array(256)
  let p = 1
  let q = 1
  do {
    p = p ^ xtime(p) // 3 ile çarp
    q ^= q << 1 // 3'e böl
    q ^= q << 2
    q ^= q << 4
    q &= 0xff
    if (q & 0x80) q ^= 0x09
    const rot = (n: number) => ((q << n) | (q >> (8 - n))) & 0xff
    box[p] = q ^ rot(1) ^ rot(2) ^ rot(3) ^ rot(4) ^ 0x63
  } while (p !== 1)
  box[0] = 0x63
  return box
})()

export function expandKey(key: Uint8Array) {
  if (key.length !== 16) throw new Error('AES-128 anahtarı 16 bayt olmalı')
  const w = new Uint8Array(176)
  w.set(key)
  let rcon = 1
  for (let i = 16; i < 176; i += 4) {
    let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]]
    if (i % 16 === 0) {
      t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]
      rcon = xtime(rcon)
    }
    for (let j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j]
  }
  return w
}

export type AesOp = 'start' | 'key' | 'sub' | 'shift' | 'mix'
export interface AesStep {
  round: number
  op: AesOp
  state: Uint8Array
}

export function encryptBlock(block: Uint8Array, keys: Uint8Array, trace?: AesStep[]) {
  let s = Uint8Array.from(block)
  const log = (round: number, op: AesOp) => trace?.push({ round, op, state: Uint8Array.from(s) })
  const addKey = (round: number) => {
    for (let i = 0; i < 16; i++) s[i] ^= keys[round * 16 + i]
  }
  log(0, 'start')
  addKey(0)
  log(0, 'key')
  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]]
    log(round, 'sub')
    const shifted = new Uint8Array(16)
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) shifted[c * 4 + r] = s[((c + r) % 4) * 4 + r]
    s = shifted
    log(round, 'shift')
    if (round < 10) {
      for (let c = 0; c < 16; c += 4) {
        const [a, b, d, e] = [s[c], s[c + 1], s[c + 2], s[c + 3]]
        s[c] = xtime(a) ^ xtime(b) ^ b ^ d ^ e
        s[c + 1] = a ^ xtime(b) ^ xtime(d) ^ d ^ e
        s[c + 2] = a ^ b ^ xtime(d) ^ xtime(e) ^ e
        s[c + 3] = xtime(a) ^ a ^ b ^ d ^ xtime(e)
      }
      log(round, 'mix')
    }
    addKey(round)
    log(round, 'key')
  }
  return s
}

export function xor(a: Uint8Array, b: Uint8Array) {
  return Uint8Array.from(a, (v, i) => v ^ b[i])
}

/** Uzunluğu 16'nın katı olan veriyi ECB kipinde şifreler. */
export function ecb(data: Uint8Array, key: Uint8Array) {
  const keys = expandKey(key)
  const out = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i += 16) out.set(encryptBlock(data.subarray(i, i + 16), keys), i)
  return out
}
export function cbc(data: Uint8Array, key: Uint8Array, iv: Uint8Array) {
  const keys = expandKey(key)
  const out = new Uint8Array(data.length)
  let prev = iv
  for (let i = 0; i < data.length; i += 16) {
    prev = encryptBlock(xor(data.subarray(i, i + 16), prev), keys)
    out.set(prev, i)
  }
  return out
}
export function ctr(data: Uint8Array, key: Uint8Array, nonce: Uint8Array) {
  const keys = expandKey(key)
  const counter = Uint8Array.from(nonce)
  const out = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i += 16) {
    out.set(xor(data.subarray(i, i + 16), encryptBlock(counter, keys)), i)
    // Sayacı 128 bitlik bir sayı gibi bir artır; bayt 0'a dönerse elde soldakine geçer.
    for (let j = 15; j >= 0; j--) {
      counter[j]++
      if (counter[j] !== 0) break
    }
  }
  return out
}

export const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n))
export const hex = (b: Uint8Array) => Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('')
/** Metni UTF-8'e çevirir, tam 16 bayta keser ya da sıfırla doldurur. */
export function textBlock(text: string) {
  const out = new Uint8Array(16)
  out.set(new TextEncoder().encode(text).subarray(0, 16))
  return out
}
export function bitDifference(a: Uint8Array, b: Uint8Array) {
  let n = 0
  for (let i = 0; i < a.length; i++) for (let v = a[i] ^ b[i]; v; v &= v - 1) n++
  return n
}
/** Birden fazla kez geçen blokların toplam bloklara oranı. */
export function repeatedBlockRatio(data: Uint8Array) {
  const seen = new Map<string, number>()
  const blocks = data.length / 16
  for (let i = 0; i < data.length; i += 16) {
    const k = String.fromCharCode(...data.subarray(i, i + 16))
    seen.set(k, (seen.get(k) ?? 0) + 1)
  }
  let repeated = 0
  for (const c of seen.values()) if (c > 1) repeated += c
  return repeated / blocks
}

/**
 * Her bloğa, içeriğinin veride ne kadar sık geçtiğine göre sıra verir: 0 en sık geçen, -1 yalnızca bir kez geçen.
 * ECB ile şifrelenmiş veride anahtar bilinmeden de aynı düz metin bloklarını ortaya çıkarır.
 */
export function blockRanks(data: Uint8Array) {
  const keys = Array.from({ length: data.length / 16 }, (_, i) => String.fromCharCode(...data.subarray(i * 16, i * 16 + 16)))
  const counts = new Map<string, number>()
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1)
  const order = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1])
  const rank = new Map(order.map(([k], i) => [k, i]))
  return keys.map((k) => rank.get(k) ?? -1)
}
