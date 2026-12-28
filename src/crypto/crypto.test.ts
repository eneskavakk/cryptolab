import { createCipheriv } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import * as aes from './aes'
import * as c from './classic'
import * as m from './missions'
import * as r from './rsa'

const bytes = (h: string) => Uint8Array.from(Buffer.from(h, 'hex'))

describe('klasik şifreler', () => {
  it('Türkçe harfleri kaydırır ve geri alır', () => {
    expect(c.shiftText('Zil, ışık!', 1)).toBe('AJM, İTİL!')
    expect(c.shiftText(c.shiftText('Iğdır ve İzmir', 7), -7)).toBe('IĞDIR VE İZMİR')
  })
  it('Vigenère bilinen örneği verir ve geri çözülür', () => {
    expect(c.vigenere('AAA AAA', c.keyToShifts('ABC'), 1)).toBe('ABC ABC')
    expect(c.vigenere(m.VIGENERE_BREAK, c.keyToShifts('KALEM'), -1)).toBe(c.upper(m.SAMPLE))
  })
  it('karışık alfabe bir permütasyondur', () => {
    expect([...c.randomAlphabet()].sort()).toEqual([...c.ALPHABET].sort())
  })
  it('saldırılar örnekleri ve görevleri kırar', () => {
    expect(c.bestShift(c.lettersOf(m.CAESAR_BREAK))).toBe(11)
    expect(c.shiftsToKey(c.autoAttack(m.VIGENERE_BREAK))).toBe('KALEM')
    expect(c.shiftsToKey(c.autoAttack(m.VIGENERE_MISSION))).toBe(m.VIGENERE_ANSWER)
  })
  it('tek kullanımlık anahtar saldırıyı boşa çıkarır', () => {
    const plain = c.lettersOf(m.SAMPLE)
    const cipher = c.vigenere(plain, c.randomShifts(plain.length), 1)
    const guess = c.vigenere(cipher, c.autoAttack(cipher), -1)
    const hit = [...guess].filter((ch, i) => ch === plain[i]).length / plain.length
    expect(hit).toBeLessThan(0.25)
  })
})

describe('AES-128', () => {
  const key = bytes('000102030405060708090a0b0c0d0e0f')
  it('FIPS-197 örneğini verir', () => {
    const trace: aes.AesStep[] = []
    const out = aes.encryptBlock(bytes('00112233445566778899aabbccddeeff'), aes.expandKey(key), trace)
    expect(aes.hex(out)).toBe('69c4e0d86a7b0430d8cdb78070b4c55a')
    expect(trace).toHaveLength(41)
  })
  it.each(['ecb', 'cbc', 'ctr'] as const)('%s kipi Node crypto ile aynı', (mode) => {
    const data = aes.randomBytes(160)
    const iv = bytes('000102030405060708090a0b0cffffff') // sayaç taşmasını da sınar
    const ref = createCipheriv(`aes-128-${mode}`, key, mode === 'ecb' ? null : iv).setAutoPadding(false)
    const mine = mode === 'ecb' ? aes.ecb(data, key) : aes[mode](data, key, iv)
    expect(aes.hex(mine)).toBe(Buffer.concat([ref.update(data), ref.final()]).toString('hex'))
  })
  it('blok sıklığı ECB desenini anahtarsız çıkarır, CBC gizler', () => {
    const plain = Uint8Array.from([...'AABACBA'].flatMap((c) => Array(16).fill(c.charCodeAt(0))))
    expect(aes.blockRanks(aes.ecb(plain, key))).toEqual([0, 0, 1, 0, -1, 1, 0])
    expect(new Set(aes.blockRanks(aes.cbc(plain, key, aes.randomBytes(16))))).toEqual(new Set([-1]))
  })
  it('oy görevi yalnızca iki farklı blok içerir', () => {
    expect(new Set(m.VOTE_BLOCKS).size).toBe(2)
    expect(m.VOTE_BLOCKS.filter((b) => b === m.VOTE_BLOCKS[0])).toHaveLength(m.VOTE_ANSWER)
  })
})

describe('RSA', () => {
  it('şifreler ve çözer', () => {
    const k = r.keyFrom(61n, 53n, 17n)
    expect(k.d).toBe(2753n)
    expect(r.modPow(r.modPow(65n, k.e, k.n), k.d, k.n)).toBe(65n)
  })
  it('asallık testi Carmichael sayılarına kanmaz', () => {
    expect([561n, 1105n, 1n, 0n, 341550071728321n].some(r.isPrime)).toBe(false)
    expect([2n, 3n, 97n, 2n ** 127n - 1n].every(r.isPrime)).toBe(true)
  })
  it('modül istenen uzunluktadır', () => {
    for (const b of [16, 40, 512]) expect(r.bitLength(r.randomModulus(b))).toBe(b)
  })
  it('deneme bölmesi küçük modülü kırar', async () => {
    const n = r.randomModulus(40)
    const { factor } = await r.trialDivision(n)
    expect(n % factor!).toBe(0n)
  })
  it('Fermat yakın asalları kırar, uzakları kıramaz', async () => {
    const n = r.closeModulus(512, 128)
    const { factor } = await r.fermat(n)
    expect(factor! > 1n && n % factor! === 0n).toBe(true)
    expect((await r.fermat(r.randomModulus(512), 200)).factor).toBeNull()
  })
  it('görev Fermat ile çözülür', async () => {
    const { n, e, c: cipher } = m.getRsaMission()
    const { factor } = await r.fermat(n)
    const { d } = r.keyFrom(factor!, n / factor!, e)
    expect(r.intToText(r.modPow(cipher, d, n))).toBe(m.RSA_ANSWER)
  })
})
