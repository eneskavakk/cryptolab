import { useState, type RefObject } from 'react'
import { LABS } from './catalog'
import { shiftText } from './crypto/classic'
import { useSolved } from './progress'
import { CipherWall } from './ui/CipherWall'
import { Strip } from './ui/Strip'

const HEADLINE = 'Şifreleri kırarak öğren'
const SECRET = 8
const CIPHER = shiftText(HEADLINE, SECRET)

export function Home({ heading }: { heading: RefObject<HTMLHeadingElement | null> }) {
  const [shift, setShift] = useState(0)
  const solved = useSolved()
  const open = shift === SECRET

  return (
    <>
      <section className="hero">
        <CipherWall shift={shift} secret={SECRET} />
        <div className="hero-content">
          <h1 ref={heading} tabIndex={-1} aria-label={HEADLINE} className={open ? 'headline open' : 'headline'}>
            {shiftText(CIPHER, -shift)
              .split(' ')
              .map((word, i) => (
                <span key={i}>{word}</span>
              ))}
          </h1>
          <div className="hero-console">
            <p aria-live="polite">
              {open
                ? 'Duvar açıldı. Bu bir Sezar şifresiydi, anahtarı da 8. Sıradakiler daha inatçı.'
                : 'Başlık ve duvar aynı anahtarla şifreli. Alt alfabeyi kaydır, okunur hale geldiğinde dur.'}
            </p>
            <Strip shift={shift} onChange={setShift} label="Anahtar" />
            {open && (
              <a className="cta" href={`#/${LABS[1].id}/dene`}>
                Sıradaki şifreye geç: {LABS[1].name}
              </a>
            )}
          </div>
        </div>
      </section>
      <section>
        <h2>Beş hedef, beş farklı zayıflık</h2>
        <p className="lead">
          Her labda şifreyi önce kullanır, sonra kırar, ardından neyin onu ayakta tuttuğunu bulur ve matematiğini ispatlarıyla görürsün. Sonunda senden yardım
          bekleyen bir mesaj var. RSA, AES'ten eski olsa da sonda: çözdüğü sorunu, yani anahtarı karşı tarafa ulaştırmayı, önce
          yaşaman gerekiyor.
        </p>
        <ol className="targets">
          {LABS.map((l) => {
            const done = solved.includes(l.id)
            return (
              <li key={l.id}>
                <a href={`#/${l.id}/dene`} className={done ? 'broken' : undefined}>
                  <span className="lab-name">{l.name}</span>
                  <span className="lab-text">
                    <span className="year">{l.year}</span>
                    {l.idea} <strong>{l.weakness}</strong>
                  </span>
                  <span className="power">
                    <span className="meter">
                      <span style={{ width: `${(l.bits / 128) * 100}%` }} />
                    </span>
                    <span>
                      <b>{l.bits} bit</b> {l.bitsNote}
                    </span>
                    {done && <span className="done">Görev tamam</span>}
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
        <p className="muted footnote">
          Çubuklar, bütün anahtarları denemenin zorluğunu gösterir; her ek bit işi ikiye katlar. Enigma'ya bak: 67 bitlik güç, yapısal
          bir kusur yüzünden onu kurtarmadı.
        </p>
      </section>
      <section>
        <h2>Yan yana</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Şifre</th>
                <th scope="col">Anahtar sayısı ya da boyu</th>
                <th scope="col">Anahtar paylaşımı</th>
                <th scope="col">Bugün</th>
              </tr>
            </thead>
            <tbody>
              {LABS.map((l) => (
                <tr key={l.id}>
                  <th scope="row">{l.name}</th>
                  <td>{l.keys}</td>
                  <td>{l.id === 'rsa' ? 'Şifreleme anahtarı herkese açık' : 'İki taraf aynı gizli anahtarı bilir'}</td>
                  <td>{l.today}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
