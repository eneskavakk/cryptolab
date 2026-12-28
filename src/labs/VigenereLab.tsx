import { useMemo, useState } from 'react'
import type { StepId } from '../catalog'
import {
  ALPHABET, N, TURKISH_FREQ, autoAttack, bestShift, column, columnCoincidence, countLetters, indexOf, keyToShifts, lettersOf,
  randomShifts, shiftsToKey, upper, vigenere,
} from '../crypto/classic'
import { SAMPLE, VIGENERE_ANSWER, VIGENERE_BREAK, VIGENERE_MISSION } from '../crypto/missions'
import { Bars } from '../ui/Bars'
import { Mission, sameText } from '../ui/Mission'
import { pace } from '../ui/motion'

const percent = (v: number) => `%${v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`

export function VigenereLab({ step }: { step: StepId }) {
  if (step === 'dene') return <Try />
  if (step === 'kir')
    return (
      <div className="stack">
        <p className="intro">
          Uzunca bir mesaj ele geçirdin. Anahtar kelimeyi bilmiyorsun ama onun tekrar ettiğini biliyorsun. İki adımda kıracaksın:
          önce anahtarın kaç harf olduğunu, sonra her harfini bul.
        </p>
        <Breaker cipher={VIGENERE_BREAK} />
        <p className="lesson">
          Anahtar uzunluğunu bulduğun an Vigenère, birkaç ayrı Sezar şifresine dönüşür. Sen de her birini harf sıklığından
          çözdün. Kasiski bu fikri 1863'te yayımladı.
        </p>
      </div>
    )
  if (step === 'guclendir') return <Harden />
  return (
    <Mission
      id="vigenere"
      question="Anahtar kelime ne?"
      hint="Önce belirgin biçimde yükselen ilk çubuğu seç, sonra her harf için en iyi eşleşmeyi bul."
      success="Mektubu okudun. Sıradaki şifrede anahtarı kelime değil, dönen bir makine üretiyor."
      check={(a) => sameText(a, VIGENERE_ANSWER)}
    >
      <div className="stack">
        <p className="intro">Eski bir sandıktan bu mektup çıktı. Anahtar kelimeyi bul, içinde ne yazdığını öğren.</p>
        <Breaker cipher={VIGENERE_MISSION} />
      </div>
    </Mission>
  )
}

function Try() {
  const [text, setText] = useState('Gemi gece kalkıyor')
  const [key, setKey] = useState('LODOS')
  const shifts = keyToShifts(key)
  const plain = upper(text)
  const cipher = vigenere(text, shifts, 1)
  let i = 0
  const cells = [...plain].map((p, n) => {
    const isLetter = indexOf(p) >= 0
    return { p, k: isLetter && shifts.length ? ALPHABET[shifts[i++ % shifts.length]] : '', c: [...cipher][n], isLetter }
  })
  return (
    <div className="stack">
      <p className="intro">
        Anahtar kelimeyi mesajın altına tekrar tekrar yaz. Her anahtar harfi, üstündeki harfin ne kadar kayacağını söyler: A hiç
        kaydırmaz, B bir, C iki kaydırır. Böylece aynı harf her seferinde başka bir harfe dönüşebilir.
      </p>
      <div className="panel">
        <div className="two">
          <label className="field">
            <span>Mesajın</span>
            <input type="text" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
          </label>
          <label className="field">
            <span>Anahtar kelime</span>
            <input type="text" value={key} maxLength={20} onChange={(e) => setKey(e.target.value)} />
          </label>
        </div>
        {shifts.length === 0 && <p className="wrong-note">Anahtarda en az bir harf olmalı.</p>}
        <div className="aligned" aria-hidden="true">
          {cells.map((c, n) => (
            <span key={n}>
              <span>{c.p.trim() || '\u00a0'}</span>
              <span className="k">{c.k || '\u00a0'}</span>
              <span className={c.isLetter ? 'c' : undefined}>{c.c.trim() || '\u00a0'}</span>
            </span>
          ))}
        </div>
        <p className="muted">Üst satır mesaj, orta satır anahtar, yeşil satır şifreli metin.</p>
        <p className="text cipher-text">{cipher}</p>
      </div>
    </div>
  )
}

function Breaker({ cipher }: { cipher: string }) {
  const letters = useMemo(() => lettersOf(cipher), [cipher])
  const lengths = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ({ label: String(i + 1), value: columnCoincidence(letters, i + 1) * 100 })),
    [letters],
  )
  const [length, setLength] = useState<number | null>(null)
  const [shifts, setShifts] = useState<(number | null)[]>([])
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)

  const col = length ? column(letters, length, active) : ''
  const shift = shifts[active] ?? 0
  const counts = countLetters(col)
  const setShift = (v: number) => setShifts(shifts.map((s, i) => (i === active ? v : s)))
  // Bir sütunda bütün kaydırmaları sırayla gösterir, sonra en iyi eşleşmede kilitlenir.
  const crack = async (columns: number[]) => {
    if (!length) return
    setBusy(true)
    for (const i of columns) {
      setActive(i)
      const put = (v: number) => setShifts((all) => all.map((s, j) => (j === i ? v : s)))
      for (let s = 0; s < N; s++) {
        put(s)
        await pace(columns.length > 1 ? 22 : 38)
      }
      put(bestShift(column(letters, length, i)))
      await pace(350)
    }
    setBusy(false)
  }
  const plain = [...vigenere(cipher, shifts.map((s) => s ?? 0), -1)]
  const complete = shifts.length > 0 && shifts.every((s) => s !== null)

  let position = 0
  return (
    <>
      <div className="panel">
        <h3>1. Anahtar kaç harf?</h3>
        <p>
          Her tahmin için metni sütunlara ayırıp harf tekrarını ölçtük. Doğru uzunlukta her sütun aynı kaydırmayla şifrelenmiştir,
          tekrar oranı Türkçeninkine çıkar. Yükselen ilk çubuğa tıkla; katları da yükselir.
        </p>
        <Bars
          title="Uzunluğa göre harf tekrarı"
          data={lengths}
          format={percent}
          labelName="Uzunluk"
          valueName="Tekrar oranı"
          selected={length === null ? undefined : String(length)}
          onSelect={(l) => {
            if (busy) return
            setLength(Number(l))
            setShifts(new Array(Number(l)).fill(null))
            setActive(0)
          }}
        />
      </div>
      {length !== null && (
        <div className="panel">
          <h3>2. Harfleri bul</h3>
          <p>Bir kutu seç, sonra çubuklar beyaz çizgilere oturana kadar kaydır. Çizgiler Türkçenin harf sıklığı.</p>
          <div className="slots">
            {shifts.map((s, i) => (
              <button
                key={i}
                type="button"
                className={busy && i === active ? 'cracking' : s === null ? undefined : 'set'}
                disabled={busy}
                aria-pressed={i === active}
                aria-label={`${i + 1}. anahtar harfi: ${s === null ? 'bulunmadı' : ALPHABET[s]}`}
                onClick={() => setActive(i)}
              >
                {s === null ? '?' : ALPHABET[s]}
              </button>
            ))}
          </div>
          <label className="range">
            <span>
              {active + 1}. harf <output>{ALPHABET[shift]}</output>
            </span>
            <input type="range" min={0} max={N - 1} value={shift} disabled={busy} onChange={(e) => setShift(Number(e.target.value))} />
          </label>
          <div className="row">
            <button type="button" className="secondary" disabled={busy} onClick={() => crack([active])}>
              En iyi eşleşmeyi bul
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => crack(shifts.map((_, i) => i))}>
              Tüm harfleri kır
            </button>
            {active < length - 1 && (
              <button type="button" className="secondary" disabled={busy} onClick={() => setActive(active + 1)}>
                Sonraki harfe geç
              </button>
            )}
          </div>
          <Bars
            title={`${active + 1}. sütun, kaydırma geri alınınca`}
            data={[...ALPHABET].map((label, i) => ({
              label,
              value: (counts[(i + shift) % N] / Math.max(1, col.length)) * 100,
              reference: TURKISH_FREQ[i] * 100,
            }))}
            format={percent}
            labelName="Harf"
            valueName="Bu sütun"
            referenceName="Türkçe"
          />
        </div>
      )}
      <div className="panel">
        <h3>{complete ? `Anahtar ${shiftsToKey(shifts as number[])} ile açılan metin` : 'Ele geçirilen metin'}</h3>
        <p className="text cipher-text">
          {plain.map((ch, i) => {
            const solved = indexOf(ch) >= 0 && length !== null && shifts[position++ % length] !== null
            return solved ? (
              <span key={i} className="clear">
                {ch}
              </span>
            ) : (
              ch
            )
          })}
        </p>
      </div>
    </>
  )
}

const PLAIN = lettersOf(SAMPLE)
const LENGTHS = [3, 6, 12, 30, 60, PLAIN.length]

function Harden() {
  const [length, setLength] = useState(6)
  const [key, setKey] = useState(() => randomShifts(6))
  const { cipher, guess, recovered, guessedLength } = useMemo(() => {
    const cipher = vigenere(SAMPLE, key, 1)
    const found = autoAttack(cipher, 60)
    const guess = vigenere(cipher, found, -1)
    const hits = [...lettersOf(guess)].filter((c, i) => c === PLAIN[i]).length
    return { cipher, guess, recovered: hits / PLAIN.length, guessedLength: found.length }
  }, [key])

  return (
    <div className="stack">
      <p className="intro">
        Anahtar uzadıkça her sütuna daha az harf düşer ve sıklık analizi körleşir. Aşağıda rastgele bir anahtar seçiliyor, ardından
        önceki adımda yaptığın saldırı otomatik çalışıyor.
      </p>
      <div className="panel">
        <fieldset className="choices">
          <legend>Anahtar uzunluğu</legend>
          {LENGTHS.map((l) => (
            <label key={l}>
              <input
                type="radio"
                name="length"
                checked={l === length}
                onChange={() => {
                  setLength(l)
                  setKey(randomShifts(l))
                }}
              />
              <span>{l === PLAIN.length ? `Mesaj kadar (${l})` : l}</span>
            </label>
          ))}
        </fieldset>
        <div className="row">
          <button type="button" className="secondary" onClick={() => setKey(randomShifts(length))}>
            Yeni anahtarla dene
          </button>
        </div>
        <p className="big" role="status">
          Saldırı harflerin %{Math.round(recovered * 100)}'{suffix(Math.round(recovered * 100))} doğru çözdü.
        </p>
        <p>
          Saldırganın anahtar uzunluğu tahmini: {guessedLength}. Rastgele tahminle bile harflerin yüzde birkaçı tutar.
        </p>
        <div className="two">
          <div>
            <h3>Şifreli metin</h3>
            <p className="text cipher-text">{cipher.slice(0, 160)}…</p>
          </div>
          <div>
            <h3>Saldırganın okuduğu</h3>
            <p className="text">{guess.slice(0, 160)}…</p>
          </div>
        </div>
      </div>
      <p className="lesson">
        Anahtar mesaj kadar uzun, tümüyle rastgele ve yalnızca bir kez kullanılmışsa buna tek kullanımlık şerit denir ve kırılamaz
        olduğu kanıtlanmıştır. Sorun şu: o uzunlukta anahtarı karşı tarafa güvenle nasıl ulaştıracaksın? Modern şifreler kısa bir
        anahtarla benzer bir etki yaratmaya çalışır.
      </p>
    </div>
  )
}

/** Yüzde için belirtme eki: %6'sını, %100'ünü, %40'ını. */
function suffix(n: number) {
  if (n === 0) return 'ını'
  if (n === 100) return 'ünü'
  if (n % 10 === 0) return ['', 'unu', 'sini', 'unu', 'ını', 'sini', 'ını', 'ini', 'ini', 'ını'][n / 10]
  return ['', 'ini', 'sini', 'ünü', 'ünü', 'ini', 'sını', 'sini', 'ini', 'unu'][n % 10]
}
