import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import mark from './assets/mark.png'
import { LABS, STEPS } from './catalog'
import { Home } from './Home'
import { useSolved } from './progress'
import { GlyphTitle } from './ui/GlyphTitle'

// Formül dizgisi büyük bir kütüphane; yalnızca bu adım açılınca yüklenir.
const MathPage = lazy(() => import('./math/MathPage'))

const readRoute = () => window.location.hash.replace(/^#\/?/, '').split('/')

export function App() {
  const [[labId, stepId], setRoute] = useState(readRoute)
  const heading = useRef<HTMLHeadingElement>(null)
  const solved = useSolved()

  useEffect(() => {
    const onChange = () => setRoute(readRoute())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const labIndex = LABS.findIndex((l) => l.id === labId)
  const lab = LABS[labIndex]
  const stepIndex = Math.max(0, STEPS.findIndex((s) => s.id === stepId))
  const step = STEPS[stepIndex]

  const first = useRef(true)
  useEffect(() => {
    document.title = lab ? `${lab.name}: ${step.label} | CryptoLab` : 'CryptoLab'
    if (first.current) first.current = false
    else {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [lab, step])

  const next =
    stepIndex < STEPS.length - 1
      ? { href: `#/${lab?.id}/${STEPS[stepIndex + 1].id}`, label: `Sonraki adım: ${STEPS[stepIndex + 1].label}` }
      : labIndex < LABS.length - 1
        ? { href: `#/${LABS[labIndex + 1].id}/dene`, label: `Sonraki lab: ${LABS[labIndex + 1].name}` }
        : { href: '#/', label: 'Ana sayfaya dön' }

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">
          <img src={mark} alt="" width="48" height="48" />
          CryptoLab
        </a>
        <nav aria-label="Lablar">
          {LABS.map((l) => (
            <a key={l.id} href={`#/${l.id}/dene`} aria-current={l === lab ? 'page' : undefined}>
              {l.name}
              {solved.includes(l.id) && (
                <span className="tick" role="img" aria-label="görev tamamlandı">
                  ✓
                </span>
              )}
            </a>
          ))}
        </nav>
      </header>
      <main className={lab ? 'lab' : 'home'}>
        {lab ? (
          <>
            <div className="lab-head">
              <h1 ref={heading} tabIndex={-1} aria-label={lab.name}>
                <GlyphTitle key={lab.id} name={lab.name} glyphs={lab.glyphs} open={solved.includes(lab.id)} />
              </h1>
              <p>{lab.idea}</p>
            </div>
            <nav className="steps" aria-label={`${lab.name} adımları`}>
              <ol>
                {STEPS.map((s) => (
                  <li key={s.id}>
                    <a href={`#/${lab.id}/${s.id}`} aria-current={s === step ? 'step' : undefined}>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            {step.id === 'matematik' ? (
              <Suspense fallback={<p>Yükleniyor…</p>}>
                <MathPage key={lab.id} id={lab.id} />
              </Suspense>
            ) : (
              <lab.Component key={lab.id} step={step.id} />
            )}
            <a className="next" href={next.href}>
              {next.label}
            </a>
          </>
        ) : (
          <Home heading={heading} />
        )}
      </main>
    </>
  )
}
