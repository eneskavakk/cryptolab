import type { ComponentType } from 'react'
import { ALPHABET } from './crypto/classic'
import { LATIN } from './crypto/enigma'
import { AesLab } from './labs/AesLab'
import { CaesarLab } from './labs/CaesarLab'
import { EnigmaLab } from './labs/EnigmaLab'
import { RsaLab } from './labs/RsaLab'
import { VigenereLab } from './labs/VigenereLab'

export const STEPS = [
  { id: 'dene', label: 'Dene' },
  { id: 'kir', label: 'Kır' },
  { id: 'guclendir', label: 'Güçlendir' },
  { id: 'matematik', label: 'Matematik' },
  { id: 'gorev', label: 'Görev' },
] as const
export type StepId = (typeof STEPS)[number]['id']

export interface LabInfo {
  id: string
  name: string
  year: string
  idea: string
  weakness: string
  keys: string
  /** Kaba kuvvete karşı güç, bit olarak. */
  bits: number
  bitsNote: string
  /** Lab başlığının dokusunu oluşturan karakterler. */
  glyphs: string
  today: string
  Component: ComponentType<{ step: StepId }>
}

export const LABS: LabInfo[] = [
  {
    id: 'sezar',
    name: 'Sezar',
    year: 'MÖ 50',
    idea: 'Her harfi alfabede aynı miktarda kaydır.',
    weakness: 'Yalnızca 28 anahtar var; hepsini denersin.',
    keys: '28',
    bits: 5,
    bitsNote: '28 anahtar',
    glyphs: ALPHABET,
    today: 'Kırık',
    Component: CaesarLab,
  },
  {
    id: 'vigenere',
    name: 'Vigenère',
    year: '1553',
    idea: 'Kaydırma miktarını bir anahtar kelimeyle sürekli değiştir.',
    weakness: 'Anahtar tekrar eder ve tekrar iz bırakır.',
    keys: '29ᵏ (k: anahtar uzunluğu)',
    bits: 24,
    bitsNote: '5 harfli anahtarla',
    glyphs: ALPHABET,
    today: 'Kırık',
    Component: VigenereLab,
  },
  {
    id: 'enigma',
    name: 'Enigma',
    year: '1923',
    idea: 'Her tuşta dönen rotorlarla anahtarı sürekli değiştir.',
    weakness: 'Hiçbir harf kendisine dönüşemez; bir kelimeyi tahmin etmen yeter.',
    keys: 'Yaklaşık 1,6 × 10²⁰ (10 kabloyla)',
    bits: 67,
    bitsNote: '10 kabloyla',
    glyphs: LATIN,
    today: 'Kırık',
    Component: EnigmaLab,
  },
  {
    id: 'aes',
    name: 'AES',
    year: '2001',
    idea: 'Veriyi 16 baytlık bloklara böl, her bloğu on tur boyunca karıştır.',
    weakness: 'Algoritma sağlam, ama yanlış kipte kullanılırsa desen sızar.',
    keys: '2¹²⁸',
    bits: 128,
    bitsNote: '128 bitlik anahtarla',
    glyphs: '0123456789abcdef',
    today: 'Güvenli, doğru kiple',
    Component: AesLab,
  },
  {
    id: 'rsa',
    name: 'RSA',
    year: '1977',
    idea: 'Kilidi herkese dağıt, anahtarı kendine sakla.',
    weakness: 'Asallar küçük ya da birbirine yakınsa çarpanlar bulunur.',
    keys: 'En az 2048 bitlik modül',
    bits: 112,
    bitsNote: '2048 bitlik modülün eşdeğeri',
    glyphs: '0123456789',
    today: 'Güvenli, ama kuantum bilgisayara dayanmaz',
    Component: RsaLab,
  },
]
