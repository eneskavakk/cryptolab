import { useEffect, useMemo, useState } from 'react'
import type { StepId } from '../catalog'
import {
  LATIN, ORDERS, POSITIONS, REFLECTOR, ROTORS, conflicts, cribSearch, plugCount, possibleOffsets, randomPlugs, readable, run, signalPath,
  through, toEnigma, type Triple,
} from '../crypto/enigma'
import { randomInt } from '../crypto/classic'
import {
  ENIGMA_ANSWER, ENIGMA_BREAK, ENIGMA_CRIB, ENIGMA_MISSION, ENIGMA_MISSION_CRIB, ENIGMA_PLAIN,
} from '../crypto/missions'
import { Bars } from '../ui/Bars'
import { Mission, sameText } from '../ui/Mission'
import { pace } from '../ui/motion'
import { Reveal } from '../ui/Reveal'
import { prefersReducedMotion } from '../ui/useCanvas'

const number = (v: number) => v.toLocaleString('tr-TR')
const groups = (s: string) => s.replace(/(.{5})(?=.)/g, '$1 ')
const letters = (t: Triple) => t.map((x) => LATIN[x]).join(' ')
const orderName = (o: Triple) => o.map((i) => ROTORS[i].name).join(', ')
const TOTAL = ORDERS.length * POSITIONS

export function EnigmaLab({ step }: { step: StepId }) {
  if (step === 'dene') return <Try />
  if (step === 'kir')
    return (
      <div className="stack">
        <p className="intro">
          Enigma'nın bir kusuru var: hiçbir harf kendisine dönüşemez. Bir de insanların kusuru var: hava raporu her sabah aynı
          kelimeyle başlar. Mesajda geçtiğini tahmin ettiğin bir kelimeyi şifreli metnin altında gezdir.
        </p>
        <Breaker cipher={ENIGMA_BREAK} initialCrib={ENIGMA_CRIB} />
        <p className="lesson">
          Makineyi değil, onu kullananların alışkanlığını kırdın. Bletchley Park'ta da böyle tahmini kelimeler kullanılıyordu;
          Turing ve Welchman'ın Bombe makinesi ayarları bu kelimelerden yola çıkarak arıyordu.
        </p>
      </div>
    )
  if (step === 'guclendir') return <Harden />
  return (
    <Mission
      id="enigma"
      question="Gemi hangi limana girecek?"
      hint="Önce imzayı tahmini kelime olarak yazıp ayarı bul, sonra açılan metinde liman adını ara."
      success="Rota elinde. Sıradaki şifrenin rotoru yok, ama onun da yanlış kullanılabilecek bir ayarı var."
      check={(a) => sameText(toEnigma(a), toEnigma(ENIGMA_ANSWER)) || sameText(toEnigma(a), toEnigma(`${ENIGMA_ANSWER} limanı`))}
    >
      <div className="stack">
        <p className="intro">
          Bu mesajı bir gemiden yakaladın. Telsizciyi haftalardır dinliyorsun; her mesajını aynı imzayla bitiriyor: “
          {ENIGMA_MISSION_CRIB}”.
        </p>
        <Breaker cipher={ENIGMA_MISSION} initialCrib="" />
      </div>
    </Mission>
  )
}

const KEYBOARD = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML']

function Try() {
  const [order, setOrder] = useState<Triple>([0, 1, 2])
  const [start, setStart] = useState<Triple>([0, 0, 0])
  const [text, setText] = useState('')
  const result = useMemo(() => run(text, { order, start }), [text, order, start])
  const lit = result.text.at(-1)

  const chooseRotor = (slot: number, rotor: number) => {
    // Aynı rotor iki yuvaya giremez; seçilen rotor başka yuvadaysa ikisi yer değiştirir.
    const next = order.map((r, i) => (i === slot ? rotor : r === rotor ? order[slot] : r)) as Triple
    setOrder(next)
  }
  const press = (c: string) => setText((t) => (t + c).slice(0, 200))

  return (
    <div className="stack">
      <p className="intro">
        Her tuşa basışta sağdaki rotor bir adım döner, akım bambaşka bir yoldan geçer. Aynı harfe art arda bas; her seferinde başka
        bir lamba yanar. Vigenère'in anahtarı birkaç harfte bir tekrar ederdi, bu makineninki yaklaşık 17 bin harfte bir.
      </p>
      <div className="panel">
        <div className="rotors">
          {(['Sol', 'Orta', 'Sağ'] as const).map((name, slot) => (
            <div key={name} className="rotor">
              <label className="field">
                <span>{name} rotor</span>
                <select value={order[slot]} onChange={(e) => chooseRotor(slot, Number(e.target.value))}>
                  {ROTORS.map((r, i) => (
                    <option key={r.name} value={i}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <Drum position={result.position[slot]} name={name} />
              <label className="field">
                <span>Başlangıç</span>
                <select
                  value={start[slot]}
                  onChange={(e) => setStart(start.map((s, i) => (i === slot ? Number(e.target.value) : s)) as Triple)}
                >
                  {[...LATIN].map((c, i) => (
                    <option key={c} value={i}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>
        <div className="keyboard" role="group" aria-label="Enigma klavyesi">
          {KEYBOARD.map((row) => (
            <div key={row}>
              {[...row].map((c) => (
                <button key={c} type="button" className={c === lit ? 'lit' : undefined} onClick={() => press(c)}>
                  {c}
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="muted">Beyaz tuş, yanan lamba: bastığın harfin şifreli karşılığı. Boşluk yerine X yazılır.</p>
        <label className="field">
          <span>Basılan tuşlar</span>
          <input
            type="text"
            className="code plain-input"
            value={text}
            autoComplete="off"
            spellCheck={false}
            placeholder="Klavyeye bas ya da buraya yaz"
            onChange={(e) => setText(toEnigma(e.target.value).slice(0, 200))}
          />
        </label>
        <div>
          <h3>Yanan lambalar</h3>
          <p className="text cipher-text" role="status">
            {groups(result.text) || 'Henüz tuşa basmadın.'}
          </p>
        </div>
        <div className="row">
          <button type="button" className="primary" disabled={!text} onClick={() => setText(result.text)}>
            Şifreli metni baştan yaz
          </button>
          <button type="button" className="secondary" disabled={!text} onClick={() => setText('')}>
            Temizle
          </button>
          <span>Rotorlar aynı ayardan başlarsa mesaj geri gelir.</span>
        </div>
      </div>
      <div className="panel">
        <h3>Akımın yolu</h3>
        <p>
          Akım sağdan girer, üç rotordan geçip soldaki yansıtıcıdan döner ve başka bir telden geri çıkar. Geri dönüş yolu hep farklı
          olduğu için harf kendisine asla ulaşamaz.
        </p>
        <Wiring order={order} position={result.position} input={text.at(-1)} />
      </div>
    </div>
  )
}

function Drum({ position, name }: { position: number; name: string }) {
  return (
    <div className="drum" role="img" aria-label={`${name} rotor penceresi: ${LATIN[position]}`}>
      {[-1, 0, 1].map((d) => (
        <span key={`${position}${d}`}>{LATIN[(position + d + 26) % 26]}</span>
      ))}
    </div>
  )
}

const ROW = 15
const TOP = 34
const y = (c: number) => TOP + c * ROW
// Sütun sınırları sağdan sola: giriş, rotor aralıkları, yansıtıcı.
const X = [600, 460, 320, 180]

function Wiring({ order, position, input }: { order: Triple; position: Triple; input?: string }) {
  const path = input ? signalPath(LATIN.indexOf(input), order, position) : null
  const arc = (a: number, b: number) => {
    const bulge = X[3] - 30 - Math.abs(a - b) * 5
    return `M${X[3]},${y(a)} C${bulge},${y(a)} ${bulge},${y(b)} ${X[3]},${y(b)}`
  }
  const poly = (points: number[][]) => points.map((p) => p.join(',')).join(' ')
  return (
    <>
      <div className="scroll">
        <svg
          className="wiring"
          viewBox={`0 0 680 ${y(26)}`}
          role="img"
          aria-label={
            path && input
              ? `${input} tuşundan giren akım ${LATIN[path[4]]} noktasında yansıtıcıdan dönüyor ve ${LATIN[path[7]]} lambasını yakıyor`
              : 'Rotorların kablo düzeni'
          }
        >
          {[0, 1, 2].map((stage) => {
            const slot = 2 - stage
            return (
              <g key={stage}>
                <text x={(X[stage] + X[stage + 1]) / 2} y={16} textAnchor="middle" className="wire-name">
                  Rotor {ROTORS[order[slot]].name}
                </text>
                {[...LATIN].map((c, i) => (
                  <line
                    key={c}
                    className="wire"
                    x1={X[stage] - 12}
                    y1={y(i)}
                    x2={X[stage + 1] + 12}
                    y2={y(through(ROTORS[order[slot]].forward, position[slot], i))}
                  />
                ))}
              </g>
            )
          })}
          <text x={80} y={16} textAnchor="middle" className="wire-name">
            Yansıtıcı
          </text>
          {[...LATIN].map((c, i) => REFLECTOR[i] > i && <path key={c} className="wire" d={arc(i, REFLECTOR[i])} />)}
          {path && (
            <>
              <path className="path-in" d={arc(path[3], path[4])} />
              <polyline
                className="path-in"
                points={poly([[630, y(path[0])], ...[0, 1, 2].flatMap((i) => [[X[i] - 12, y(path[i])], [X[i + 1] + 12, y(path[i + 1])]]), [X[3], y(path[3])]])}
              />
              <polyline
                className="path-out"
                points={poly([[X[3], y(path[4])], ...[2, 1, 0].flatMap((i) => [[X[i + 1] + 12, y(path[6 - i])], [X[i] - 12, y(path[7 - i])]]), [630, y(path[7])]])}
              />
            </>
          )}
          {[...LATIN].map((c, i) => {
            const role = path?.[0] === i ? 'in' : path?.[7] === i ? 'out' : ''
            return (
              <g key={c}>
                {role && <rect x={632} y={y(i) - 7.5} width={24} height={15} className={`end-${role}`} />}
                <text x={644} y={y(i) + 4.5} textAnchor="middle" className={`wire-letter ${role}`}>
                  {c}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <p className="muted">
        {path && input
          ? `Yeşil yol ${input} tuşundan yansıtıcıya gider, beyaz yol dönüp ${LATIN[path[7]]} lambasını yakar.`
          : 'Bir tuşa bas, yol burada çizilsin.'}
      </p>
    </>
  )
}

const LOCK_MS = 420

/** 60 rotor sırası; her kare o sıradaki 17.576 başlangıcın tümü denenince dolar. */
function OrderMap({ tested, found }: { tested: number; found: Found | null }) {
  const hit = found ? ORDERS.findIndex((o) => o.join() === found.order.join()) : -1
  const filled = found ? hit : tested / POSITIONS
  return (
    <div className="order-map">
      {ORDERS.map((o, i) => (
        <span key={o.join()} className={i === hit ? 'hit' : i < filled ? 'tested' : !found && i === filled ? 'now' : undefined}>
          {o.map((x) => ROTORS[x].name).join(' ')}
        </span>
      ))}
    </div>
  )
}

/** Hedef belli değilken döner; belli olunca pencereler soldan sağa kilitlenir. */
function RotorLock({ target }: { target: Triple | null }) {
  const [shown, setShown] = useState<Triple>([0, 0, 0])
  const [locks, setLocks] = useState(0)
  useEffect(() => {
    if (target && prefersReducedMotion()) {
      setShown(target)
      setLocks(3)
      return
    }
    setLocks(0)
    const t0 = performance.now()
    const timer = setInterval(() => {
      const count = target ? Math.min(3, Math.floor((performance.now() - t0) / LOCK_MS)) : 0
      setLocks(count)
      setShown((s) => s.map((v, i) => (target && i < count ? target[i] : (v + 5 + i * 2) % 26)) as Triple)
      if (count === 3) clearInterval(timer)
    }, 55)
    return () => clearInterval(timer)
  }, [target])
  return (
    <div className="rotor-lock">
      {shown.map((v, i) => (
        <span key={i} className={i < locks ? 'locked' : undefined}>
          {LATIN[v]}
        </span>
      ))}
    </div>
  )
}

type Found = NonNullable<Awaited<ReturnType<typeof cribSearch>>>

function Breaker({ cipher, initialCrib }: { cipher: string; initialCrib: string }) {
  const [cribText, setCribText] = useState(initialCrib)
  const [offset, setOffset] = useState(0)
  const [tested, setTested] = useState<number | null>(null)
  const [outcome, setOutcome] = useState<Found | 'none' | null>(null)
  const [locked, setLocked] = useState(false)

  const crib = toEnigma(cribText.trim())
  const slots = Math.max(0, cipher.length - crib.length + 1)
  const possible = useMemo(() => new Set(possibleOffsets(cipher, crib)), [cipher, crib])
  const at = Math.min(offset, Math.max(0, slots - 1))
  const clash = conflicts(cipher, crib, at)
  const ready = crib.length >= 8 && slots > 0
  const searching = tested !== null
  const found = outcome && outcome !== 'none' ? outcome : null

  const search = async () => {
    setOutcome(null)
    setLocked(false)
    setTested(0)
    // Arama yarım saniyede biter; her rotor sırasında kısa bir durak, haritanın izlenebilmesi için.
    const r = await cribSearch(cipher, crib, async (n) => {
      setTested(n)
      await pace(30)
    })
    setTested(null)
    setOutcome(r ?? 'none')
    if (!r) return
    setOffset(r.offset)
    await pace(LOCK_MS * 3 + 150)
    setLocked(true)
  }

  return (
    <>
      <div className="panel">
        <h3>1. Tahmini kelimeyi yerleştir</h3>
        <label className="field">
          <span>Mesajda geçtiğini düşündüğün kelimeler</span>
          <input
            type="text"
            value={cribText}
            disabled={searching}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setCribText(e.target.value)
              setOutcome(null)
              setOffset(0)
            }}
          />
        </label>
        {ready ? (
          <>
            <div className="crib" aria-hidden="true">
              {[...cipher].map((c, i) => {
                const k = i >= at && i < at + crib.length ? crib[i - at] : ''
                return (
                  <span key={i} className={k ? (k === c ? 'clash' : 'on') : undefined}>
                    <span>{c}</span>
                    <span>{k || '\u00a0'}</span>
                  </span>
                )
              })}
            </div>
            <label className="range">
              <span>
                Konum <output>{at + 1}</output>
              </span>
              <input type="range" min={0} max={slots - 1} value={at} onChange={(e) => setOffset(Number(e.target.value))} />
            </label>
            <p role="status">
              {clash.length > 0 ? (
                <span className="wrong-note">
                  Burada olamaz: {[...new Set(clash.map((i) => crib[i]))].join(', ')} harfi kendisiyle çakışıyor.
                </span>
              ) : (
                'Burada olabilir: hiçbir harf kendisiyle çakışmıyor.'
              )}
            </p>
            <p>
              {slots} konumun {slots - possible.size} tanesi hiç hesap yapmadan elendi, {possible.size} tanesi kaldı.
            </p>
          </>
        ) : (
          <p className="muted">
            {slots === 0 ? 'Tahmin mesajdan uzun olamaz.' : 'En az 8 harf yaz. Daha kısa bir tahmin, yanlış ayarlarda da rastgele tutabilir.'}
          </p>
        )}
      </div>
      <div className="panel">
        <h3>2. Rotor ayarını ara</h3>
        <p>
          Beş rotordan üçü {ORDERS.length} farklı sırayla takılabilir, her sıranın {number(POSITIONS)} başlangıcı var. Toplam {number(TOTAL)}{' '}
          ayarın her birinde, kalan konumları deneyeceğiz.
        </p>
        <div className="row">
          <button type="button" className="primary" disabled={!ready || searching || (found !== null && !locked) || possible.size === 0} onClick={search}>
            {searching ? 'Aranıyor…' : 'Ayarı ara'}
          </button>
          {searching && (
            <>
              <progress max={TOTAL} value={tested} aria-label="Denenen ayar" />
              <span>{number(tested)} ayar denendi</span>
            </>
          )}
        </div>
        {(searching || outcome) && (
          <div className="hunt" aria-hidden="true">
            <OrderMap tested={tested ?? TOTAL} found={found} />
            {outcome !== 'none' && <RotorLock target={found?.start ?? null} />}
          </div>
        )}
        <div role="status">
          {outcome === 'none' && (
            <p className="wrong-note">Hiçbir ayar bu tahmini vermedi. Kelimeler mesajda geçmiyor olabilir; başka bir tahmin dene.</p>
          )}
          {found && locked && (
            <div className="solved-note">
              <p>
                <strong>Ayar bulundu.</strong> Rotorlar {orderName(found.order)}; başlangıç {letters(found.start)}.
              </p>
              <p className="text"><Reveal text={readable(run(cipher, found).text)} /></p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

const PLAIN = toEnigma(ENIGMA_PLAIN)
const CRIB = toEnigma(ENIGMA_CRIB)
const PRESSES = 1000

function Harden() {
  const [pairs, setPairs] = useState(0)
  const [plugs, setPlugs] = useState(() => randomPlugs(0))
  const [secret] = useState(() => ({
    order: ORDERS[randomInt(ORDERS.length)],
    start: [randomInt(26), randomInt(26), randomInt(26)] as Triple,
  }))
  const [searching, setSearching] = useState(false)
  const [outcome, setOutcome] = useState<string | null>(null)
  const cipher = useMemo(() => run(PLAIN, { ...secret, plugs }).text, [secret, plugs])
  const spread = useMemo(() => {
    const out = run('A'.repeat(PRESSES), { ...secret, plugs }).text
    return [...LATIN].map((label) => ({ label, value: out.split(label).length - 1 }))
  }, [secret, plugs])
  const used = [...plugs].flatMap((b, a) => (b > a ? [`${LATIN[a]}${LATIN[b]}`] : []))
  const keys = TOTAL * plugCount(pairs)

  const attack = async () => {
    setSearching(true)
    setOutcome(null)
    const r = await cribSearch(cipher, CRIB)
    setOutcome(r ? run(cipher, r).text : '')
    setSearching(false)
  }

  return (
    <div className="stack">
      <p className="intro">
        Ordu modelinin önünde bir kablo panosu vardı. Her kablo iki harfi, rotorlara girmeden önce ve çıktıktan sonra yer
        değiştirir. Kablo tak ve az önceki saldırıyı yinele.
      </p>
      <div className="panel">
        <label className="range">
          <span>
            Takılı kablo <output>{pairs}</output>
          </span>
          <input
            type="range"
            min={0}
            max={10}
            value={pairs}
            disabled={searching}
            onChange={(e) => {
              const n = Number(e.target.value)
              setPairs(n)
              setPlugs(randomPlugs(n))
              setOutcome(null)
            }}
          />
        </label>
        <p className="text">{used.length ? used.join(' ') : 'Pano boş.'}</p>
        <p className="big">{keys < 1e9 ? number(keys) : power(keys)} olası ayar</p>
        <div className="row">
          <button type="button" className="primary" disabled={searching} onClick={attack}>
            {searching ? 'Aranıyor…' : 'Aynı saldırıyı yinele'}
          </button>
          <span>Saldırgan “{ENIGMA_CRIB}” geçtiğini biliyor, kabloları bilmiyor.</span>
        </div>
        <div role="status">
          {outcome === '' && <p className="wrong-note">{number(TOTAL)} ayarın hiçbiri tutmadı. Kablo panosu bu saldırıyı durdurdu.</p>}
          {outcome && (
            <div className="solved-note">
              <p>
                {outcome === PLAIN
                  ? 'Saldırı yine başarılı.'
                  : 'Rotor ayarı yine bulundu, çünkü kablolar tahmini kelimeyi etkilemedi. Bozuk harfler kablolu olanlar.'}
              </p>
              <p className="text"><Reveal text={readable(outcome)} /></p>
            </div>
          )}
        </div>
      </div>
      <div className="panel">
        <h3>Kabloların kapatamadığı açık</h3>
        <p>A tuşuna {number(PRESSES)} kez bastık ve yanan lambaları saydık. Kaç kablo takarsan tak, A lambası hiç yanmaz.</p>
        <Bars title="Lambaların yanma sayısı" data={spread} format={(v) => `${number(v)} kez`} labelName="Lamba" valueName="Yanma" />
      </div>
      <p className="lesson">
        Ayar sayısı devasa, ama yapısal kusur yerinde duruyor. Bombe, kabloları tek tek denemek yerine tahmini kelimenin ürettiği
        çelişkileri kullanıp yanlış ayarları topluca eledi. Bugünkü şifrelerden bu yüzden daha fazlası beklenir: saldırgan mesajın
        bir kısmını bilse bile anahtar hakkında hiçbir şey öğrenmemeli.
      </p>
    </div>
  )
}

function power(v: number) {
  const [m, e] = v.toExponential(1).split('e+')
  return `${m.replace('.', ',')} × 10${[...e].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`
}
