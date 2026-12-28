import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { StepId } from '../catalog'
import {
  bitDifference, blockRanks, cbc, ctr, ecb, encryptBlock, expandKey, hex, randomBytes, repeatedBlockRatio, textBlock, xor, type AesOp, type AesStep,
} from '../crypto/aes'
import { VOTE_ANSWER, VOTE_BLOCKS } from '../crypto/missions'
import { Bars } from '../ui/Bars'
import { Mission } from '../ui/Mission'
import { prefersReducedMotion } from '../ui/useCanvas'

const SIZE = 128

const OPS: Record<AesOp, { title: string; text: string }> = {
  start: { title: 'Mesajın', text: 'On altı bayt, 4 × 4 bir kareye sütun sütun dizilir.' },
  key: { title: 'Anahtarı ekle', text: 'Her bayt, bu tura ait anahtar baytıyla XORlanır. Gizlilik yalnızca buradan gelir.' },
  sub: { title: 'Baytları değiştir', text: 'Her bayt sabit bir tablodaki karşılığıyla değişir. Doğrusal çözüm yollarını bu adım kapatır.' },
  shift: { title: 'Satırları kaydır', text: 'İkinci satır bir, üçüncü iki, dördüncü üç adım sola kayar. Sütunlar birbirine karışır.' },
  mix: { title: 'Sütunları karıştır', text: 'Her sütundaki dört bayt birbirine yayılır. Tek baytlık fark tüm sütunu etkiler.' },
}

export function AesLab({ step }: { step: StepId }) {
  if (step === 'dene') return <Try />
  if (step === 'kir') return <Break />
  if (step === 'guclendir') return <Harden />
  return <Quest />
}

function trace(block: Uint8Array, keys: Uint8Array) {
  const steps: AesStep[] = []
  encryptBlock(block, keys, steps)
  return steps
}
const roundEnds = (steps: AesStep[]) => steps.filter((s) => s.op === 'key')

function Try() {
  const [text, setText] = useState('Gizli buluşma')
  const [keyText, setKeyText] = useState('anahtarım 16byte')
  const [index, setIndex] = useState(0)
  const block = useMemo(() => textBlock(text), [text])
  const keys = useMemo(() => expandKey(textBlock(keyText)), [keyText])
  const steps = useMemo(() => trace(block, keys), [block, keys])
  const avalanche = useMemo(() => {
    const flipped = Uint8Array.from(block)
    flipped[0] ^= 1
    const other = roundEnds(trace(flipped, keys))
    return roundEnds(steps).map((s, i) => ({ label: String(s.round), value: bitDifference(s.state, other[i].state) }))
  }, [block, keys, steps])

  const step = steps[index]
  const previous = steps[index - 1]
  return (
    <div className="stack">
      <p className="intro">
        AES harf harf değil, 16 baytlık bloklarla çalışır. Aynı dört işlemi on tur boyunca yineler. Kaydırıcıyla ilerle, bloğun nasıl
        tanınmaz hale geldiğini izle.
      </p>
      <div className="panel">
        <div className="two">
          <label className="field">
            <span>Mesajın (ilk 16 bayt)</span>
            <input type="text" value={text} maxLength={16} onChange={(e) => setText(e.target.value)} />
          </label>
          <label className="field">
            <span>Anahtar (ilk 16 bayt)</span>
            <input type="text" value={keyText} maxLength={16} onChange={(e) => setKeyText(e.target.value)} />
          </label>
        </div>
        <div className="aes-view">
          <div className="state" role="img" aria-label={`Blok: ${hex(step.state)}`}>
            {Array.from({ length: 16 }, (_, i) => {
              const at = (i % 4) * 4 + Math.floor(i / 4)
              const changed = previous && previous.state[at] !== step.state[at]
              return (
                <span key={i} className={changed ? 'changed' : undefined}>
                  {step.state[at].toString(16).padStart(2, '0')}
                </span>
              )
            })}
          </div>
          <div>
            <h3>
              {OPS[step.op].title}
              {step.round > 0 && `, ${step.round}. tur`}
            </h3>
            <p>{OPS[step.op].text}</p>
            <p className="muted">Yeşil kutular bu işlemde değişen baytlar.</p>
          </div>
        </div>
        <label className="range">
          <span>
            İşlem <output>{index}</output> / {steps.length - 1}
          </span>
          <input type="range" min={0} max={steps.length - 1} value={index} onChange={(e) => setIndex(Number(e.target.value))} />
        </label>
        <div className="row">
          <button type="button" className="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Geri
          </button>
          <button type="button" className="primary" disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)}>
            İlerle
          </button>
        </div>
        <div>
          <h3>Şifreli blok</h3>
          <p className="text cipher-text">{hex(steps[steps.length - 1].state)}</p>
        </div>
      </div>
      <div className="panel">
        <h3>Tek bit değişse ne olur?</h3>
        <p>Mesajının yalnızca ilk baytındaki bir biti çevirdik ve iki şifrelemeyi karşılaştırdık. 128 bitin yarısı kadar fark, sonucun rastgeleden ayırt edilemediğini gösterir.</p>
        <Bars title="Tur sonunda farklı olan bit sayısı" data={avalanche} format={(v) => `${v} bit`} labelName="Tur" valueName="Farklı bit" />
      </div>
    </div>
  )
}

type Draw = (c: CanvasRenderingContext2D) => void
const PRESETS: Record<string, Draw> = {
  yazi: (c) => {
    c.fillStyle = '#f2f4fa'
    c.fillRect(0, 0, SIZE, SIZE)
    c.fillStyle = '#b3202a'
    c.fillRect(0, 88, SIZE, 24)
    c.fillStyle = '#191a38'
    c.font = '900 46px system-ui, sans-serif'
    c.textAlign = 'center'
    c.fillText('GİZLİ', SIZE / 2, 68, SIZE - 8)
  },
  ev: (c) => {
    c.fillStyle = '#9cc7ea'
    c.fillRect(0, 0, SIZE, SIZE)
    c.fillStyle = '#4c7a3a'
    c.fillRect(0, 100, SIZE, 28)
    c.fillStyle = '#ffdd4a'
    c.fillRect(32, 60, 64, 44)
    c.fillStyle = '#b3202a'
    c.beginPath()
    c.moveTo(20, 60)
    c.lineTo(64, 20)
    c.lineTo(108, 60)
    c.fill()
    c.fillStyle = '#191a38'
    c.fillRect(56, 76, 16, 28)
  },
  bos: (c) => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, SIZE, SIZE)
  },
}
/** Sayaç tekrarında kullanılan ikinci resim. Seçeneklerde yok; kullanıcının resmiyle aynı olursa XOR boş çıkardı. */
const KEY_PICTURE: Draw = (c) => {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, SIZE, SIZE)
  c.strokeStyle = c.fillStyle = '#2f6f5e'
  c.lineWidth = 12
  c.beginPath()
  c.arc(36, 64, 20, 0, Math.PI * 2)
  c.stroke()
  c.fillRect(56, 58, 62, 12)
  c.fillRect(90, 70, 10, 18)
  c.fillRect(108, 70, 10, 18)
}
function renderPreset(draw: Draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')!
  draw(c)
  return new Uint8Array(c.getImageData(0, 0, SIZE, SIZE).data)
}

/** Baytları piksel olarak gösterir. Saydamlık baytı da şifrelendiği için görüntülerken tam opak yapılır. */
function Pixels({ data, label, duration = 600 }: { data: Uint8Array; label: string; duration?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const image = new ImageData(SIZE, SIZE)
    image.data.set(data)
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255
    const c = ref.current!.getContext('2d')!
    if (prefersReducedMotion()) return c.putImageData(image, 0, 0)
    // Yeni veri, satır satır ilerleyen bir tarama çizgisiyle eskisinin üstüne yazılır.
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / duration))
      const row = Math.floor(p * SIZE)
      c.putImageData(image, 0, 0, 0, 0, SIZE, row)
      if (p < 1) {
        c.fillStyle = '#04fb7e'
        c.fillRect(0, row, SIZE, 1)
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [data, duration])
  return <canvas ref={ref} width={SIZE} height={SIZE} role="img" aria-label={label} />
}

function DrawPad({ data, onChange }: { data: Uint8Array; onChange: (d: Uint8Array) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const last = useRef<[number, number] | null>(null)
  useEffect(() => {
    const image = new ImageData(SIZE, SIZE)
    image.data.set(data)
    ref.current!.getContext('2d')!.putImageData(image, 0, 0)
  }, [data])
  const line = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const to: [number, number] = [((e.clientX - box.left) / box.width) * SIZE, ((e.clientY - box.top) / box.height) * SIZE]
    const c = e.currentTarget.getContext('2d')!
    c.strokeStyle = '#191a38'
    c.lineWidth = 9
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(...(last.current ?? to))
    c.lineTo(...to)
    c.stroke()
    last.current = to
  }
  const finish = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return
    last.current = null
    onChange(new Uint8Array(e.currentTarget.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data))
  }
  return (
    <canvas
      ref={ref}
      className="draw"
      width={SIZE}
      height={SIZE}
      role="img"
      aria-label="Şifrelenecek resim, üzerine çizebilirsin"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        line(e)
      }}
      onPointerMove={(e) => last.current && line(e)}
      onPointerUp={finish}
      onPointerCancel={finish}
    />
  )
}

// En sık geçen blok zemin sayılır; sonraki sıralar şekli oluşturur, bir kez geçenler kenarlardır.
const RANK_COLORS = [[6, 18, 11], [4, 251, 126], [255, 255, 255], [0, 163, 85], [255, 125, 136]]
function reconstruct(encrypted: Uint8Array) {
  const out = new Uint8Array(encrypted.length)
  blockRanks(encrypted).forEach((rank, block) => {
    const color = rank < 0 ? [40, 95, 65] : RANK_COLORS[Math.min(rank, RANK_COLORS.length - 1)]
    for (let px = 0; px < 4; px++) out.set([...color, 255], block * 16 + px * 4)
  })
  return out
}

function PictureChoice({ onPick }: { onPick: (d: Uint8Array) => void }) {
  return (
    <div className="row">
      <button type="button" className="secondary" onClick={() => onPick(renderPreset(PRESETS.yazi))}>
        Yazı
      </button>
      <button type="button" className="secondary" onClick={() => onPick(renderPreset(PRESETS.ev))}>
        Ev
      </button>
      <button type="button" className="secondary" onClick={() => onPick(renderPreset(PRESETS.bos))}>
        Boş sayfa
      </button>
    </div>
  )
}
const asPercent = (v: number) => `%${(v * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`

function Break() {
  const [picture, setPicture] = useState<Uint8Array>(() => renderPreset(PRESETS.yazi))
  const [key, setKey] = useState(() => randomBytes(16))
  const encrypted = useMemo(() => ecb(picture, key), [picture, key])
  const [extracted, setExtracted] = useState(false)
  const pattern = useMemo(() => (extracted ? reconstruct(encrypted) : null), [extracted, encrypted])
  return (
    <div className="stack">
      <p className="intro">
        AES'in kendisini kırmayacağız, bugüne kadar kimse pratikte başaramadı. Onu kullanan kişinin hatasını kıracağız: her bloğu
        birbirinden bağımsız şifrelemek. Bu kipin adı ECB. Soldaki resme bir şey çiz ve sağa bak.
      </p>
      <div className="panel">
        <PictureChoice onPick={setPicture} />
        <div className="pictures">
          <figure>
            <DrawPad data={picture} onChange={setPicture} />
            <figcaption>Senin resmin. Üzerine çizebilirsin.</figcaption>
          </figure>
          <figure>
            <Pixels data={encrypted} label="ECB kipinde şifrelenmiş resim; ana hatlar seçiliyor" />
            <figcaption>AES-128 ile şifrelenmiş hali. Anahtarı bilmeden görüyorsun.</figcaption>
          </figure>
          {pattern && (
            <figure>
              <Pixels data={pattern} duration={1600} label="Saldırganın yalnızca blok tekrarlarından çıkardığı resim" />
              <figcaption>Saldırganın çıkardığı resim. Anahtar kullanmadı, yalnızca aynı blokları aynı renge boyadı.</figcaption>
            </figure>
          )}
        </div>
        <p className="big">Birden fazla kez geçen blokların oranı: {asPercent(repeatedBlockRatio(encrypted))}</p>
        <div className="row">
          <button type="button" className="primary" onClick={() => setExtracted(!extracted)}>
            {extracted ? 'Çıkarılan resmi gizle' : 'Deseni çıkar'}
          </button>
          <button type="button" className="secondary" onClick={() => setKey(randomBytes(16))}>
            Anahtarı değiştir
          </button>
          <span>Renkler değişir, şekil kalır.</span>
        </div>
      </div>
      <p className="lesson">
        Aynı içerikli blok, aynı anahtarla hep aynı şifreli bloğu verir. Saldırgan içeriği çözemese de nelerin aynı olduğunu
        görür. Çoğu zaman bu kadarı yeter.
      </p>
    </div>
  )
}

const MODES = [
  { id: 'ecb', label: 'ECB', text: 'Bloklar birbirinden bağımsız. Desen olduğu gibi sızar.' },
  { id: 'cbc', label: 'CBC', text: 'Her blok, bir önceki şifreli blokla XORlanıp şifrelenir. İlk blok için rastgele bir başlangıç değeri kullanılır.' },
  { id: 'ctr', label: 'CTR', text: 'Bir sayaç şifrelenir, çıkan akış mesajla XORlanır. Sayacın başlangıcı her mesajda farklı olmalıdır.' },
] as const

function Harden() {
  const [picture, setPicture] = useState<Uint8Array>(() => renderPreset(PRESETS.yazi))
  const [mode, setMode] = useState<(typeof MODES)[number]['id']>('ecb')
  const [secret] = useState(() => ({ key: randomBytes(16), iv: randomBytes(16), other: randomBytes(16) }))
  const [reuse, setReuse] = useState(true)
  const encrypted = useMemo(
    () => (mode === 'ecb' ? ecb(picture, secret.key) : (mode === 'cbc' ? cbc : ctr)(picture, secret.key, secret.iv)),
    [picture, mode, secret],
  )
  const combined = useMemo(() => {
    const first = ctr(picture, secret.key, secret.iv)
    const second = ctr(renderPreset(KEY_PICTURE), secret.key, reuse ? secret.iv : secret.other)
    return xor(first, second)
  }, [picture, secret, reuse])

  return (
    <div className="stack">
      <p className="intro">Algoritmayı değiştirmeden, yalnızca blokları birbirine bağlama biçimini değiştirerek deseni yok edebilirsin.</p>
      <div className="panel">
        <fieldset className="choices">
          <legend>Çalışma kipi</legend>
          {MODES.map((m) => (
            <label key={m.id}>
              <input type="radio" name="mode" checked={m.id === mode} onChange={() => setMode(m.id)} />
              <span>{m.label}</span>
            </label>
          ))}
        </fieldset>
        <p>{MODES.find((m) => m.id === mode)!.text}</p>
        <PictureChoice onPick={setPicture} />
        <div className="pictures">
          <figure>
            <DrawPad data={picture} onChange={setPicture} />
            <figcaption>Senin resmin. Üzerine çizebilirsin.</figcaption>
          </figure>
          <figure>
            <Pixels data={encrypted} label={`${mode.toUpperCase()} kipinde şifrelenmiş resim`} />
            <figcaption>Tekrar eden blok oranı: {asPercent(repeatedBlockRatio(encrypted))}</figcaption>
          </figure>
        </div>
      </div>
      <div className="panel">
        <h3>Doğru kip de yanlış kullanılabilir</h3>
        <p>
          CTR ile iki resim şifreledik: seninki ve bir anahtar çizimi. Saldırgan anahtarı bilmiyor, yalnızca iki şifreli dosyayı birbiriyle
          XORluyor. Sayaç aynı değerden başladıysa akış birbirini götürür ve iki resim üst üste belirir.
        </p>
        <label>
          <input type="checkbox" checked={reuse} onChange={(e) => setReuse(e.target.checked)} /> İki resimde de aynı sayaç başlangıcını kullan
        </label>
        <div className="pictures single">
          <figure>
            <Pixels data={combined} label={reuse ? 'İki resim üst üste seçiliyor' : 'Yalnızca gürültü görünüyor'} />
            <figcaption>{reuse ? 'Sızdı: iki resmin birleşimi görünüyor.' : 'Farklı başlangıç: yalnızca gürültü.'}</figcaption>
          </figure>
        </div>
      </div>
      <p className="lesson">
        Bugün önerilen seçenek AES-GCM gibi doğrulamalı bir kiptir: hem içeriği gizler hem de şifreli metnin değiştirildiğini fark
        eder. Her mesajda yeni bir başlangıç değeri şartı onda da geçerli.
      </p>
    </div>
  )
}

function Quest() {
  return (
    <Mission
      id="aes"
      question="Kaç kişi EVET oyu verdi?"
      hint="Birinci seçmenin bloğuyla birebir aynı olanları say, kendisini de unutma."
      success="AES'i kırmadan gizli oylamayı açtın. Sıradaki sorun: anahtarı karşı tarafa nasıl vereceksin?"
      check={(a) => a.trim() === String(VOTE_ANSWER)}
    >
      <div className="stack">
        <p className="intro">
          Bir kulüp oylamasında her oy (EVET ya da HAYIR) aynı anahtarla, ECB kipinde şifrelendi. Anahtar sende yok. Ama 1. seçmenin
          EVET dediğini kendisinden duydun.
        </p>
        <ol className="votes panel">
          {VOTE_BLOCKS.map((b, i) => (
            <li key={i}>
              <b>{i + 1}. seçmen</b>
              <span className="cipher-text">{b}</span>
            </li>
          ))}
        </ol>
      </div>
    </Mission>
  )
}
