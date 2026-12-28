import { describe, expect, it } from 'vitest'
import * as e from './enigma'
import * as m from './missions'

const base: e.Settings = { order: [0, 1, 2], start: [0, 0, 0] }

describe('Enigma', () => {
  it('bilinen örneği verir (I II III, AAA)', () => {
    expect(e.run('AAAAA', base).text).toBe('BDZGO')
  })
  it('ortadaki rotor çift adım atar', () => {
    const seen: string[] = []
    let p: e.Triple = [0, 3, 20] // ADU
    for (let i = 0; i < 4; i++) {
      p = e.step(p, [0, 1, 2])
      seen.push(p.map((x) => e.LATIN[x]).join(''))
    }
    expect(seen).toEqual(['ADV', 'AEW', 'BFX', 'BFY'])
  })
  it('kablo panosuyla da kendi kendini çözer ve harfi kendine çevirmez', () => {
    const settings = { order: [4, 0, 3] as e.Triple, start: [5, 25, 9] as e.Triple, plugs: e.randomPlugs(10) }
    const plain = e.toEnigma(m.ENIGMA_PLAIN).repeat(5)
    const cipher = e.run(plain, settings).text
    expect(e.run(cipher, settings).text).toBe(plain)
    expect([...cipher].some((c, i) => c === plain[i])).toBe(false)
  })
  it('Türkçeyi 26 harfe çevirir', () => {
    expect(e.toEnigma('Işık, güçlü  öğün!')).toBe('ISIKXGUCLUXOGUN')
  })
  it('kablo sayıları doğru', () => {
    expect([0, 1, 10].map(e.plugCount)).toEqual([1, 325, 150738274937250])
    expect(e.ORDERS).toHaveLength(60)
  })
  it.each([
    [m.ENIGMA_BREAK, m.ENIGMA_CRIB, m.ENIGMA_PLAIN],
    [m.ENIGMA_MISSION, m.ENIGMA_MISSION_CRIB, m.ENIGMA_MISSION_PLAIN],
  ])('tahmini kelimeyle örnek ve görev kırılır', async (cipher, crib, plain) => {
    const found = await e.cribSearch(cipher, e.toEnigma(crib))
    expect(e.run(cipher, found!).text).toBe(e.toEnigma(plain))
  })
  it('kablo panosu bu aramayı durdurur', async () => {
    const cipher = e.run(e.toEnigma(m.ENIGMA_PLAIN), { ...base, plugs: e.randomPlugs(10) }).text
    expect(await e.cribSearch(cipher, e.toEnigma(m.ENIGMA_CRIB))).toBeNull()
  })
})
