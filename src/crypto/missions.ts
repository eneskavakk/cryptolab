/** Örnek metinler ve görevlerin şifreli verileri. */
import { ecb, hex, textBlock } from './aes'
import { keyToShifts, shiftText, vigenere } from './classic'
import { run, toEnigma } from './enigma'
import { keyFrom, modPow, nextPrime, textToInt } from './rsa'

export const SAMPLE =
  'Bir şifreyi güçlü yapan şey yöntemin gizli kalması değildir. Düşman makineyi ele geçirebilir, kitabı okuyabilir, ' +
  'hatta şifreyi yazan kişiyi yakalayabilir. Yine de anahtarı bilmiyorsa mesajı okuyamamalıdır. Eski çağlarda ' +
  'komutanlar harfleri kaydırarak haber yollar, bunu bilmeyenlerin satırlara boş gözlerle bakacağını düşünürdü. ' +
  'Oysa her dilin bir parmak izi vardır. Türkçede en sık görülen harfler hemen kendini belli eder, sabırlı bir ' +
  'okuyucu sayarak ilerler ve sonunda gizli cümle ortaya çıkar. Bu yüzden şifre yazanlar ile şifre kıranlar ' +
  'arasındaki yarış yüzyıllardır sürüyor. Her yeni yöntem, bir öncekinin nasıl kırıldığını anlayan birinin elinden çıktı.'

export const CAESAR_BREAK = shiftText('Köprüden geçmeyin, askerler orada bekliyor. Gece yarısı nehir kıyısından yürüyün.', 11)
export const CAESAR_MISSION = shiftText('Buluşma yeri değişti. Yarın sabah Galata Kulesi önünde bekle, kırmızı atkı tak.', 19)
export const CAESAR_ANSWER = 'Galata Kulesi'

export const VIGENERE_BREAK = vigenere(SAMPLE, keyToShifts('KALEM'), 1)
export const VIGENERE_MISSION_TEXT =
  'Sevgili dostum, bu mektubu eline geçtiğinde ben çoktan yola çıkmış olacağım. Haritayı eski fenerin altındaki ' +
  'taş odaya sakladım. Kapıyı açmak için önce üç kez vur, sonra içeriden gelen sesi bekle. Kimseye güvenme, çünkü ' +
  'limandaki adamlar beni arıyor. Denizin sakin olduğu ilk gece küçük tekneyle karşı kıyıya geçeceğiz. Yanına ' +
  'yalnızca ekmek, su ve kalın bir ceket al. Her şey yolunda giderse baharda yeniden aynı masada oturup bu günlere güleriz.'
export const VIGENERE_ANSWER = 'FENER'
export const VIGENERE_MISSION = vigenere(VIGENERE_MISSION_TEXT, keyToShifts(VIGENERE_ANSWER), 1)

/** Oylar 16 baytlık bloklara dolduruluyor ve hepsi aynı anahtarla ECB kipinde şifreleniyor. */
const VOTES = 'EHHEHEEHHHEH'
const VOTE_KEY = Uint8Array.from([91, 17, 203, 44, 8, 250, 133, 66, 71, 190, 5, 38, 162, 219, 104, 29])
export const VOTE_BLOCKS = [...VOTES].map((v) => hex(ecb(textBlock(v === 'E' ? 'OY: EVET' : 'OY: HAYIR'), VOTE_KEY)))
export const VOTE_ANSWER = [...VOTES].filter((v) => v === 'E').length

export const RSA_ANSWER = 'ASALLARI UZAK SEÇ'
let rsaMission: { n: bigint; e: bigint; c: bigint } | undefined
export function getRsaMission() {
  if (!rsaMission) {
    const p = nextPrime((3n << 254n) + 987654321987654321n ** 4n)
    const { n, e } = keyFrom(p, nextPrime(p + (1n << 128n)), 65537n)
    rsaMission = { n, e, c: modPow(textToInt(RSA_ANSWER), e, n) }
  }
  return rsaMission
}

/** Operatör her mesaja aynı başlıkla başlayıp aynı imzayla bitiriyor; tahmin edilebilir kelimeler buradan gelir. */
export const ENIGMA_PLAIN = 'Günaydın. Hava raporu: kuzeyde sis var, rüzgâr zayıf. Devriye gemileri öğlene kadar limanda kalacak.'
export const ENIGMA_CRIB = 'hava raporu'
export const ENIGMA_BREAK = run(toEnigma(ENIGMA_PLAIN), { order: [1, 4, 2], start: [10, 3, 19] }).text
export const ENIGMA_MISSION_CRIB = 'saygılar kaptan'
export const ENIGMA_ANSWER = 'Sinop'
export const ENIGMA_MISSION_PLAIN =
  'Yakıt azaldı, rota değişti. Cuma gecesi Sinop limanına gireceğiz. Işıkları söndürün ve bizi bekleyin. Saygılar kaptan'
export const ENIGMA_MISSION = run(toEnigma(ENIGMA_MISSION_PLAIN), { order: [3, 0, 4], start: [22, 7, 14] }).text
