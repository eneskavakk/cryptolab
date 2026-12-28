import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { SBOX, encryptBlock, expandKey, type AesStep } from '../crypto/aes'
import { N, TURKISH_FREQ } from '../crypto/classic'
import { LATIN, ORDERS, POSITIONS, plugCount, possibleOffsets, run, step, toEnigma, type Triple } from '../crypto/enigma'
import { ENIGMA_BREAK, ENIGMA_CRIB } from '../crypto/missions'
import { gcd, keyFrom, modPow } from '../crypto/rsa'
import { enigmaPairs, euclidRows, gfInverse, gfSteps, powerRows } from './compute'
import { MATH } from './content'

const factorial = (n: number) => Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1)

describe('anlatım', () => {
  it('beş labın da bölümleri var ve bütün formüller geçerli', () => {
    expect(Object.keys(MATH)).toEqual(['sezar', 'vigenere', 'enigma', 'aes', 'rsa'])
    let count = 0
    for (const { body } of Object.values(MATH).flat()) {
      expect((body.match(/\$/g) ?? []).length % 2).toBe(0)
      for (const m of body.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)) {
        const tex = (m[1] ?? m[2]).replace(/\n> ?/g, '\n')
        expect(() => katex.renderToString(tex, { throwOnError: true, strict: 'error' }), tex).not.toThrow()
        count++
      }
    }
    expect(count).toBeGreaterThan(200)
  })
})

describe('metindeki sayılar', () => {
  it('Sezar ve Vigenère', () => {
    expect(Math.log2(28)).toBeCloseTo(4.81, 2)
    expect(factorial(29) / 1e30).toBeCloseTo(8.84, 2)
    expect(Math.log2(factorial(29))).toBeCloseTo(102.8, 1)
    expect(29 ** 5).toBe(20511149)
    expect(Math.log2(29 ** 5)).toBeCloseTo(24.3, 1)
    const ic = (d: number) => TURKISH_FREQ.reduce((s, p, i) => s + p * TURKISH_FREQ[(i + d) % N], 0)
    expect(ic(0)).toBeCloseTo(0.06, 2)
    for (let d = 1; d < N; d++) expect(ic(d)).toBeLessThan(ic(0))
  })
  it('Enigma: dönem, anahtar sayısı ve eleme oranı', () => {
    const order: Triple = [0, 1, 2]
    // Çift adım yüzünden bazı konumlara bir daha dönülmez; önce döngüye gir.
    let p: Triple = [0, 0, 0]
    for (let i = 0; i < POSITIONS; i++) p = step(p, order)
    const home = p.join()
    let period = 0
    do {
      p = step(p, order)
      period++
    } while (p.join() !== home)
    expect(period).toBe(16900)
    expect(plugCount(10)).toBe(150738274937250)
    expect((60 * 17576 * plugCount(10)) / 1e20).toBeCloseTo(1.59, 2)
    expect(Math.log2(60 * 17576 * plugCount(10))).toBeCloseTo(67.1, 1)
    expect((25 / 26) ** 11).toBeCloseTo(0.65, 2)
    const crib = toEnigma(ENIGMA_CRIB)
    expect(crib).toHaveLength(11)
    expect(ENIGMA_BREAK.length - crib.length + 1).toBe(85)
    expect(possibleOffsets(ENIGMA_BREAK, crib)).toHaveLength(57)
    expect(((60 * 17576 * 57) / 26 ** 11) * 1e8).toBeCloseTo(1.6, 1)
    expect(6 * 17576).toBe(105456)
  })
  it('Enigma: her ayarda 13 takas', () => {
    for (const order of ORDERS) {
      const pairs = enigmaPairs(order, [3, 14, 7])
      expect(new Set(pairs.join('')).size).toBe(26)
      expect(pairs).toHaveLength(13)
      expect(run(pairs[0][0], { order, start: [3, 14, 7] }).text).toBe(pairs[0][1])
    }
    expect(LATIN).toHaveLength(26)
  })
  it('AES: cisim, S-kutusu ve MixColumns', () => {
    const mul = (a: number, b: number) => gfSteps(a, b).result
    expect(mul(0x57, 0x83)).toBe(0xc1)
    expect(gfInverse(0x53)).toBe(0xca)
    expect(SBOX[0x53]).toBe(0xed)
    const bit = (v: number, i: number) => (v >> (i % 8)) & 1
    for (let a = 0; a < 256; a++) {
      const b = gfInverse(a)
      if (a) expect(mul(a, b)).toBe(1)
      let s = 0
      for (let i = 0; i < 8; i++) s |= (bit(b, i) ^ bit(b, i + 4) ^ bit(b, i + 5) ^ bit(b, i + 6) ^ bit(b, i + 7) ^ bit(0x63, i)) << i
      expect(s).toBe(SBOX[a])
    }
    const M = [[2, 3, 1, 1], [1, 2, 3, 1], [1, 1, 2, 3], [3, 1, 1, 2]]
    const col = [0xdb, 0x13, 0x53, 0x45]
    expect(M.map((row) => row.reduce((s, m, i) => s ^ mul(m, col[i]), 0))).toEqual([0x8e, 0x4d, 0xa1, 0xbc])
    let worst = 0
    for (let dx = 1; dx < 256; dx++) {
      const seen = new Array(256).fill(0)
      for (let x = 0; x < 256; x++) worst = Math.max(worst, ++seen[SBOX[x] ^ SBOX[x ^ dx]])
    }
    expect(worst).toBe(4)
    expect(2 ** 127 / 1e12 / 1e26).toBeCloseTo(1.7, 1)
    expect(2 ** 127 / 1e12 / 31557600 / 1e18).toBeCloseTo(5.4, 1)
  })
  it('AES: 40 işlem ve iki turda tam yayılma', () => {
    const keys = expandKey(new Uint8Array(16).fill(7))
    const trace = (b: number) => {
      const t: AesStep[] = []
      encryptBlock(new Uint8Array(16).fill(0).with(0, b), keys, t)
      return t
    }
    const [x, y] = [trace(0), trace(1)]
    expect(x.length - 1).toBe(40)
    const at = x.findIndex((s) => s.round === 2 && s.op === 'mix')
    expect(x[at].state.every((v, i) => v !== y[at].state[i])).toBe(true)
  })
  it('RSA: örnek, tablolar ve bütün mesajlar', () => {
    const { n, phi, d } = keyFrom(61n, 53n, 17n)
    expect([n, phi, d]).toEqual([3233n, 3120n, 2753n])
    expect(modPow(65n, 17n, n)).toBe(2790n)
    for (let m = 0n; m < n; m++) expect(modPow(modPow(m, 17n, n), d, n)).toBe(m)
    const rows = euclidRows(17n, phi)
    for (const r of rows) expect((((17n * r.x - r.r) % phi) + phi) % phi).toBe(0n)
    expect(((rows.at(-2)!.x % phi) + phi) % phi).toBe(d)
    expect(powerRows(65n, 17n, n).at(-1)!.s).toBe(2790n)
    expect(1024 * Math.LN2).toBeCloseTo(709.8, 1)
    expect(4 ** -20).toBeLessThan(1e-12)
    expect(gcd(gcd(15n, 25n), 40n)).toBe(5n)
  })
  it('RSA: Fermat adım tahmini', () => {
    const [p, q] = [1000003, 1010003]
    expect((p + q) / 2 - Math.sqrt(p * q)).toBeCloseTo((p - q) ** 2 / (8 * Math.sqrt(p * q)), 1)
  })
})
