import 'katex/dist/katex.min.css'
import { CALCULATORS } from './Calculator'
import { MATH } from './content'
import { Prose } from './Prose'

const TASKS: Record<string, string> = {
  sezar: 'Bir harf ve anahtar seç, iki fonksiyonu sayılarla gör.',
  vigenere: 'Kendi mesajını yaz, her harfin hesabını satır satır izle.',
  enigma: 'Bir ayar seç, makinenin 26 harfi nasıl 13 çifte ayırdığını gör.',
  aes: 'İki baytı AES cisminde çarp.',
  rsa: 'Küçük asallarla gerçek bir anahtar üret ve bir mesaj şifrele.',
}

export default function MathPage({ id }: { id: string }) {
  const Calculator = CALCULATORS[id as keyof typeof CALCULATORS]
  const sections = MATH[id]
  const jump = (i: number) => {
    const el = document.getElementById(`bolum-${i}`)!
    el.scrollIntoView()
    el.focus({ preventScroll: true })
  }
  return (
    <div className="math">
      <nav className="contents" aria-label="Matematik konuları">
        <ol>
          {sections.map((s, i) => (
            <li key={s.title}>
              <button type="button" onClick={() => jump(i)}>
                {s.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="stack">
        <section className="panel calculator">
          <div>
            <h2>Kendin hesapla</h2>
            <p>{TASKS[id]}</p>
          </div>
          <Calculator />
        </section>
        {sections.map((s, i) => (
          <section key={s.title} className="topic">
            <h2 id={`bolum-${i}`} tabIndex={-1}>
              {s.title}
            </h2>
            <Prose>{s.body}</Prose>
          </section>
        ))}
      </div>
    </div>
  )
}
