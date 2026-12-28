import { useMemo, useRef, useState } from 'react'
import type { StepId } from '../catalog'
import { ALPHABET, N, TURKISH_FREQ, bestShift, countLetters, fitness, lettersOf, randomAlphabet, shiftText, substitute } from '../crypto/classic'
import { CAESAR_ANSWER, CAESAR_BREAK, CAESAR_MISSION, SAMPLE } from '../crypto/missions'
import { Bars } from '../ui/Bars'
import { Mission, sameText } from '../ui/Mission'
import { pace } from '../ui/motion'
import { Reveal } from '../ui/Reveal'
import { Strip } from '../ui/Strip'

const percent = (v: number) => `%${v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`

export function CaesarLab({ step }: { step: StepId }) {
  if (step === 'dene') return <Try />
  if (step === 'kir') return <Break />
  if (step === 'guclendir') return <Harden />
  return <Quest />
}

function Try() {
  const [text, setText] = useState('Yarın şafakta saldırıyoruz')
  const [shift, setShift] = useState(3)
  return (
    <div className="stack">
      <p className="intro">
        Sezar'ın generallerine böyle yazdığı anlatılır. Üstteki harfi bul, altındakini yaz. Mesajı okuyacak kişinin bilmesi
        gereken tek şey kaydırma sayısıdır, yani anahtar.
      </p>
      <Strip shift={shift} onChange={setShift} label="Kaydırma" />
      <div className="panel two">
        <label className="field">
          <span>Mesajın</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div>
          <h3>Şifreli hali</h3>
          <p className="text cipher-text">{shiftText(text, shift)}</p>
        </div>
      </div>
    </div>
  )
}

function Break() {
  const [cipher, setCipher] = useState(CAESAR_BREAK)
  const [pick, setPick] = useState<number | null>(null)
  const [scanned, setScanned] = useState(0)
  const [scanning, setScanning] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const answer = useMemo(() => bestShift(lettersOf(cipher)), [cipher])
  const likeness = useMemo(() => {
    const counts = countLetters(lettersOf(cipher))
    const scores = Array.from({ length: N }, (_, s) => fitness(counts, s))
    const [low, high] = [Math.min(...scores), Math.max(...scores)]
    return scores.map((s) => (high > low ? (s - low) / (high - low) : 0))
  }, [cipher])

  const centre = (s: number) => {
    const row = list.current?.children[s - 1] as HTMLElement | undefined
    if (row && list.current) list.current.scrollTop = row.offsetTop - list.current.clientHeight / 2
  }
  const scan = async () => {
    setScanning(true)
    setPick(null)
    for (let s = 1; s < N; s++) {
      setScanned(s)
      centre(s)
      await pace(75)
    }
    await pace(250)
    centre(answer)
    setPick(answer)
    setScanning(false)
  }
  return (
    <div className="stack">
      <p className="intro">
        Bu mesajı yolda ele geçirdin, anahtarı bilmiyorsun. Ama yalnızca 28 olasılık var. Aşağıda hepsi açılmış halde duruyor;
        Türkçe olanı bul.
      </p>
      <div className="panel">
        <label className="field">
          <span>Ele geçirilen mesaj</span>
          <textarea
            className="code"
            value={cipher}
            disabled={scanning}
            onChange={(e) => {
              setCipher(e.target.value)
              setScanned(0)
              setPick(null)
            }}
          />
        </label>
        <div className="row">
          <button type="button" className="secondary" disabled={scanning || answer === 0} onClick={scan}>
            {scanning ? 'Taranıyor…' : 'Benim yerime tara'}
          </button>
          <span>Çubuk, satırın harf sıklığının Türkçeye ne kadar benzediğini gösterir.</span>
        </div>
        <div className="candidates" ref={list}>
          {Array.from({ length: N - 1 }, (_, i) => i + 1).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={pick === s}
              className={[s === answer && 'hit', scanning && s === scanned && 'scan'].filter(Boolean).join(' ') || undefined}
              disabled={scanning}
              onClick={() => setPick(s)}
            >
              <span>{s}</span>
              <span className="preview">{shiftText(cipher, -s)}</span>
              <span className="likeness" aria-hidden="true">
                <span style={{ width: s <= scanned ? `${likeness[s] * 100}%` : 0 }} />
              </span>
            </button>
          ))}
        </div>
        <div role="status">
          {pick === answer && (
            <p className="solved-note">
              Kırıldı, anahtar {answer}. Mesaj: <strong><Reveal text={shiftText(cipher, -answer)} /></strong>
            </p>
          )}
          {pick !== null && pick !== answer && <p className="wrong-note">{pick} numaralı satır Türkçe değil. Diğerlerine bak.</p>}
        </div>
      </div>
      <p className="lesson">Yöntemi bilen biri için bu şifre birkaç dakikalık iştir. İlk ders: anahtar sayısı tek tek denenemeyecek kadar çok olmalı.</p>
    </div>
  )
}

function Harden() {
  const [mixed, setMixed] = useState(false)
  const [alphabet, setAlphabet] = useState(() => shiftText(ALPHABET, 3))
  const [sorted, setSorted] = useState(false)
  const data = useMemo(() => {
    const letters = lettersOf(substitute(SAMPLE, alphabet))
    const share = countLetters(letters).map((c, i) => ({ label: ALPHABET[i], value: (c / letters.length) * 100, reference: TURKISH_FREQ[i] * 100 }))
    if (!sorted) return share
    const reference = [...TURKISH_FREQ].sort((a, b) => b - a)
    return share.sort((a, b) => b.value - a.value).map((d, i) => ({ ...d, reference: reference[i] * 100 }))
  }, [alphabet, sorted])

  return (
    <div className="stack">
      <p className="intro">
        Kaydırmak yerine alfabeyi tümüyle karıştıralım. Anahtar sayısı 28'den 29 faktöriyele, yani yaklaşık 8,8 × 10³⁰'a çıkar.
        Hepsini denemek artık imkânsız. Peki şifre güvenli mi?
      </p>
      <div className="panel">
        <div className="row">
          <button
            type="button"
            className="primary"
            onClick={() => {
              setAlphabet(randomAlphabet())
              setMixed(true)
            }}
          >
            {mixed ? 'Yeniden karıştır' : 'Alfabeyi karıştır'}
          </button>
          <label>
            <input type="checkbox" checked={sorted} onChange={(e) => setSorted(e.target.checked)} /> Harfleri sıklığa göre sırala
          </label>
        </div>
        <p className="text cipher-text">{substitute(SAMPLE.slice(0, 180), alphabet)}…</p>
        <Bars
          title="Şifreli metinde harflerin payı"
          data={data}
          format={percent}
          labelName="Harf"
          valueName="Şifreli metin"
          referenceName={sorted ? 'Türkçede aynı sıradaki harf' : 'Türkçede aynı harf'}
        />
      </div>
      <p className="lesson">
        Karıştırıp sonra sıralamayı aç. Harflerin adı değişir, sıklık dağılımının biçimi değişmez: en uzun çubuk büyük olasılıkla A,
        sonrakiler E ve İ. Çok sayıda anahtar gerekli ama yeterli değil. Bir harfin hep aynı harfe dönüşmesini engellemek gerekir;
        Vigenère bunu dener.
      </p>
    </div>
  )
}

function Quest() {
  const [shift, setShift] = useState(0)
  return (
    <Mission
      id="sezar"
      question="Buluşma yeri neresi?"
      hint="Şeridi, mesaj okunana kadar kaydır; yanıt iki kelimelik bir yer adı."
      success="Mesaj yerine ulaştı. Sıradaki şifre 300 yıl boyunca kırılamaz sanıldı."
      check={(a) => sameText(a, CAESAR_ANSWER) || sameText(a, `${CAESAR_ANSWER} önü`)}
    >
      <div className="stack">
        <p className="intro">Bir kurye bu notu düşürdü. Buluşma yeri değişmiş, yenisini bulman gerekiyor.</p>
        <Strip shift={shift} onChange={setShift} label="Denediğin kaydırma" />
        <p className="text cipher-text panel">{shiftText(CAESAR_MISSION, -shift)}</p>
      </div>
    </Mission>
  )
}
