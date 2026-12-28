import { useMemo, useState } from 'react'
import type { StepId } from '../catalog'
import { ALPHABET } from '../crypto/classic'
import { RSA_ANSWER, getRsaMission } from '../crypto/missions'
import {
  bitLength, closeModulus, fermat, intToText, isPrime, keyFrom, modPow, randomBits, randomModulus, randomPrime, trialDivision,
  type FactorResult,
} from '../crypto/rsa'
import { Mission } from '../ui/Mission'
import { Reveal } from '../ui/Reveal'

const number = (v: number, digits = 0) => v.toLocaleString('tr-TR', { maximumFractionDigits: digits })
const PRIMES = Array.from({ length: 200 }, (_, i) => i).filter((n) => n >= 23 && isPrime(BigInt(n)))

export function RsaLab({ step }: { step: StepId }) {
  // Kırma aracındaki n burada tutulur; görevdeki n tek tıkla oraya gönderilebilir.
  const [n, setN] = useState(() => randomModulus(40).toString())
  if (step === 'dene') return <Try />
  if (step === 'kir') return <Break n={n} setN={setN} />
  if (step === 'guclendir') return <Harden />
  return <Quest sendToBreaker={setN} />
}

function Try() {
  const [p, setP] = useState(61)
  const [q, setQ] = useState(53)
  const [text, setText] = useState('Selam')
  const key = useMemo(() => (p === q ? null : keyFrom(BigInt(p), BigInt(q))), [p, q])
  const rows = key
    ? [...text].map((char) => {
        const m = BigInt(char.codePointAt(0)!)
        const c = modPow(m, key.e, key.n)
        const back = modPow(c, key.d, key.n)
        return { char, m, c, back, fits: m < key.n }
      })
    : []
  const select = (label: string, value: number, onChange: (v: number) => void) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {PRIMES.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="stack">
      <p className="intro">
        Önceki şifrelerin hepsinde iki tarafın aynı gizli anahtarı bilmesi gerekiyordu. RSA'da iki anahtar var: herkesin görebildiği
        kilitler, yalnızca sende olan açar. İki asal sayı seç, gerisi hesaplanır.
      </p>
      <div className="panel">
        <div className="two">
          {select('Birinci asal, p', p, setP)}
          {select('İkinci asal, q', q, setQ)}
        </div>
        {key ? (
          <dl className="facts">
            <dt>n = p × q</dt>
            <dd>{String(key.n)}</dd>
            <dt>φ = (p − 1) × (q − 1)</dt>
            <dd>{String(key.phi)}</dd>
            <dt>Herkese açık anahtar (n, e)</dt>
            <dd>
              ({String(key.n)}, {String(key.e)})
            </dd>
            <dt>Gizli anahtar d</dt>
            <dd>
              {String(key.d)}, çünkü {String(key.e)} × {String(key.d)} sayısının φ'ye bölümünden kalan 1
            </dd>
          </dl>
        ) : (
          <p className="wrong-note">p ve q farklı olmalı. Birini değiştir.</p>
        )}
      </div>
      {key && (
        <div className="panel">
          <label className="field">
            <span>Mesajın</span>
            <input type="text" value={text} maxLength={16} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Harf</th>
                  <th scope="col">Sayı m</th>
                  <th scope="col">Şifreli c = mᵉ mod n</th>
                  <th scope="col">Çözülen cᵈ mod n</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">{r.char}</th>
                    <td>{String(r.m)}</td>
                    <td className="cipher-text">{String(r.c)}</td>
                    <td>
                      <span className={r.fits ? 'found' : 'wrong-note'}>
                        {String(r.back)} {r.fits ? r.char : '(m, n değerinden büyük; sığmadı)'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="lesson">n herkesin elinde. Onu p ve q çarpanlarına ayırabilen herkes d değerini de hesaplar. Güvenliğin tamamı bunun zor olmasına dayanır.</p>
    </div>
  )
}

type Attack = 'trial' | 'fermat'
const ATTACKS: Record<Attack, string> = { trial: 'Deneme bölmesi', fermat: 'Fermat yöntemi' }

function Break({ n, setN }: { n: string; setN: (n: string) => void }) {
  const [running, setRunning] = useState<Attack | null>(null)
  const [result, setResult] = useState<(FactorResult & { attack: Attack; n: bigint }) | null>(null)
  const [steps, setSteps] = useState(0)
  const clean = n.replace(/\s/g, '')
  const value = /^\d{1,700}$/.test(clean) ? BigInt(clean) : null
  const valid = value !== null && value > 3n

  const change = (v: string) => {
    setN(v)
    setResult(null)
  }
  const run = async (attack: Attack) => {
    if (!valid) return
    setRunning(attack)
    setSteps(0)
    setResult(null)
    const r = await (attack === 'trial' ? trialDivision : fermat)(value, 4000, setSteps)
    setResult({ ...r, attack, n: value })
    setRunning(null)
  }

  return (
    <div className="stack">
      <p className="intro">
        Elinde yalnızca herkese açık n var. Onu çarpanlarına ayır. Bir hedef seç, iki yöntemi de dene ve hangisinin nerede işe
        yaradığını bul.
      </p>
      <div className="panel">
        <div className="row">
          <button type="button" className="secondary" disabled={!!running} onClick={() => change(randomModulus(40).toString())}>
            Küçük asallar (40 bit)
          </button>
          <button type="button" className="secondary" disabled={!!running} onClick={() => change(closeModulus(512, 120).toString())}>
            Yakın asallar (512 bit)
          </button>
          <button type="button" className="secondary" disabled={!!running} onClick={() => change(randomModulus(512).toString())}>
            Uzak asallar (512 bit)
          </button>
        </div>
        <label className="field">
          <span>Hedef n {valid && `(${bitLength(value)} bit)`}</span>
          <textarea className="code" value={n} disabled={!!running} onChange={(e) => change(e.target.value)} />
        </label>
        {!valid && <p className="wrong-note">3'ten büyük bir tam sayı yaz. Yalnızca rakam kullan, en çok 700 basamak.</p>}
        <div className="two">
          {(['trial', 'fermat'] as const).map((a) => (
            <div key={a}>
              <button type="button" className="primary" disabled={!valid || !!running} onClick={() => run(a)}>
                {running === a ? 'Aranıyor…' : ATTACKS[a]}
              </button>
              <p className="muted" style={{ marginTop: '0.5rem' }}>
                {a === 'trial'
                  ? '3, 5, 7… diye tek sayıları sırayla dener. Küçük sayılarda etkilidir.'
                  : 'n sayısının karekökünden başlar, dışa doğru arar. Asallar yakınsa hemen bulur.'}
              </p>
            </div>
          ))}
        </div>
        {running && <SearchLine attack={running} steps={steps} />}
        <div role="status">
          {result && (result.factor ? <Found {...result} factor={result.factor} /> : <NotFound {...result} />)}
        </div>
      </div>
      <p className="lesson">
        512 bitlik iki anahtar aynı uzunlukta. Biri bir göz kırpmada kırıldı, diğeri direndi. Uzunluk tek başına yetmez, asalların
        nasıl seçildiği de önemli.
      </p>
    </div>
  )
}

/** Aramanın kapladığı alan, adım sayısının logaritmasıyla büyür. */
function SearchLine({ attack, steps }: { attack: Attack; steps: number }) {
  const reach = Math.min(1, Math.log10(steps + 1) / 8)
  return (
    <div className="search-line">
      <div className={attack} aria-hidden="true">
        <span className="swept" style={attack === 'trial' ? { left: 0, width: `${reach * 100}%` } : { left: `${50 - reach * 50}%`, width: `${reach * 100}%` }} />
        {attack === 'fermat' && <span className="root">√n</span>}
      </div>
      <p>{number(steps)} adım. Çizgi logaritmik ölçekte: aynı genişleme her seferinde kat kat fazla deneme demek.</p>
    </div>
  )
}

function Found({ attack, factor, n, steps, ms }: FactorResult & { attack: Attack; factor: bigint; n: bigint }) {
  return (
    <div className="solved-note">
      <p>
        <strong>Kırıldı.</strong> {ATTACKS[attack]} {number(steps)} adımda, {number(ms, 1)} milisaniyede buldu.
      </p>
      <div className="split">
        <p className="split-n" aria-hidden="true">{String(n)}</p>
        <dl>
          <div>
            <dt>p</dt>
            <dd>{String(factor)}</dd>
          </div>
          <div>
            <dt>q</dt>
            <dd>{String(n / factor)}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
function NotFound({ attack, n, steps, ms }: FactorResult & { attack: Attack; n: bigint }) {
  return isPrime(n) ? (
    <p className="wrong-note">Bu sayı asal, çarpanı yok. RSA modülü iki asalın çarpımı olmalı.</p>
  ) : (
    <p className="wrong-note">
      {ATTACKS[attack]} {number(ms / 1000, 1)} saniyede {number(steps)} adım denedi, bulamadı ve durdu.
    </p>
  )
}

const LETTERS = [...ALPHABET, ' ']
const PAD = 1n << 16n

function Harden() {
  const [bits, setBits] = useState(64)
  const [speed, setSpeed] = useState<number | null>(null)
  const [measuring, setMeasuring] = useState(false)
  const measure = async () => {
    setMeasuring(true)
    // En kötü durum: neredeyse eşit iki asalda karekökün tamamı taranır.
    const p = randomPrime(26)
    const r = await trialDivision(p * p, 2000)
    setSpeed((r.steps / r.ms) * 1000)
    setMeasuring(false)
  }

  const [message, setMessage] = useState('GİZLİ BULUŞMA')
  const [padded, setPadded] = useState(false)
  const [key] = useState(() => keyFrom(randomPrime(40), randomPrime(40), 65537n))
  const { cipher, read } = useMemo(() => {
    const clean = [...message.toLocaleUpperCase('tr-TR')].filter((c) => LETTERS.includes(c))
    const enc = (m: bigint) => modPow(m, key.e, key.n)
    const code = (c: string) => BigInt(c.codePointAt(0)!)
    // Saldırgan yalnızca açık anahtarla tüm harflerin şifreli karşılığını çıkarır.
    const book = new Map(LETTERS.map((c) => [enc(code(c)), c]))
    const cipher = clean.map((c) => enc(padded ? randomBits(56) * PAD + code(c) : code(c)))
    return { cipher, read: cipher.map((c) => book.get(c) ?? '?').join('') }
  }, [message, padded, key])

  return (
    <div className="stack">
      <p className="intro">RSA'yı ayakta tutan üç şey: yeterince büyük n, birbirinden uzak rastgele asallar ve her mesaja eklenen rastgele dolgu.</p>
      <div className="panel">
        <h3>Anahtarı büyüt</h3>
        <p>Önce bu cihazın saniyede kaç bölme denediğini ölç. Sonra anahtar boyunu artır.</p>
        <div className="row">
          <button type="button" className="secondary" disabled={measuring} onClick={measure}>
            {measuring ? 'Ölçülüyor…' : speed ? 'Yeniden ölç' : 'Hızımı ölç'}
          </button>
          {speed && <span>Saniyede yaklaşık {number(speed / 1e6)} milyon deneme</span>}
        </div>
        <label className="range">
          <span>
            n uzunluğu <output>{bits} bit</output>
          </span>
          <input type="range" min={32} max={2048} step={16} value={bits} onChange={(e) => setBits(Number(e.target.value))} />
        </label>
        <p className="big" role="status">
          {speed ? `Deneme bölmesiyle en fazla ${duration(bits / 2 - 1 - Math.log2(speed))}` : 'Süreyi görmek için hızını ölç.'}
        </p>
        <p className="muted">
          Bu tahmin yalnızca en basit yöntem için. Gerçek saldırganlar çok daha hızlı olan sayı alanı eleğini kullanır; 829 bitlik bir
          anahtar 2020'de bu yolla kırıldı. Bu yüzden bugün en az 2048 bit önerilir.
        </p>
      </div>
      <div className="panel">
        <h3>Rastgelelik ekle</h3>
        <p>
          Şifreleme anahtarı herkeste olduğu için saldırgan da her harfi şifreleyip bir sözlük hazırlayabilir. Sonra yalnızca
          karşılaştırır, n sayısını çarpanlarına ayırmasına gerek kalmaz.
        </p>
        <label className="field">
          <span>Harf harf şifrelenecek mesaj</span>
          <input type="text" value={message} maxLength={24} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <label>
          <input type="checkbox" checked={padded} onChange={(e) => setPadded(e.target.checked)} /> Her harfe rastgele dolgu ekle
        </label>
        <p className="text cipher-text">{cipher.join(' ')}</p>
        <p role="status">
          Saldırganın sözlükle okuduğu: <strong className={padded ? 'text' : 'text found'}>{read}</strong>
        </p>
      </div>
      <p className="lesson">
        Gerçek sistemler bunun için OAEP adlı bir dolgu kullanır. Üstelik RSA ile mesajın kendisini değil, genellikle bir AES
        anahtarını şifrelerler: RSA anahtarı taşır, AES veriyi korur.
      </p>
    </div>
  )
}

function duration(log2Seconds: number) {
  const seconds = 2 ** log2Seconds
  if (seconds < 1) return 'bir saniyeden kısa'
  if (seconds < 120) return `${number(seconds)} saniye`
  if (seconds < 7200) return `${number(seconds / 60)} dakika`
  if (seconds < 172800) return `${number(seconds / 3600)} saat`
  const years = seconds / 31557600
  if (years < 2) return `${number(seconds / 86400)} gün`
  if (years < 1e6) return `${number(years)} yıl`
  const exponent = Math.floor((log2Seconds - Math.log2(31557600)) * Math.log10(2))
  return `10${[...String(exponent)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')} yıl`
}

function Quest({ sendToBreaker }: { sendToBreaker: (n: string) => void }) {
  const { n, e, c } = useMemo(getRsaMission, [])
  const [message, setMessage] = useState('')
  const check = (answer: string) => {
    const clean = answer.replace(/\s/g, '')
    if (!/^\d+$/.test(clean)) return false
    const p = BigInt(clean)
    if (p <= 1n || p >= n || n % p !== 0n) return false
    setMessage(intToText(modPow(c, keyFrom(p, n / p, e).d, n)))
    return true
  }
  return (
    <Mission
      id="rsa"
      question="n sayısının çarpanlarından birini yaz"
      hint="Bu sayı n'i bölmüyor. Kırma aracında iki yöntemi de dene."
      success={
        <>
          Gizli anahtarı hesapladık ve mesaj açıldı: <strong><Reveal text={message || RSA_ANSWER} /></strong>
        </>
      }
      check={check}
    >
      <div className="stack">
        <p className="intro">
          512 bitlik bu anahtar güçlü görünüyor. Ama onu üreten program ikinci asalı, birincinin hemen ötesinde aramış. n sayısını
          Kır adımındaki araçla çarpanlarına ayır ve bulduğun p değerini buraya getir.
        </p>
        <p>
          <a href="#/rsa/kir" onClick={() => sendToBreaker(String(n))}>
            Bu n sayısını kırma aracında aç
          </a>
        </p>
        <dl className="facts panel">
          <dt>n</dt>
          <dd>{String(n)}</dd>
          <dt>e</dt>
          <dd>{String(e)}</dd>
          <dt>Şifreli mesaj c</dt>
          <dd className="cipher-text">{String(c)}</dd>
        </dl>
      </div>
    </Mission>
  )
}
