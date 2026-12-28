import { useRef, useState, type ReactNode } from 'react'
import { upper } from '../crypto/classic'
import { markSolved, useSolved } from '../progress'
import { burst } from './motion'

interface Props {
  id: string
  question: string
  hint: string
  success: ReactNode
  check: (answer: string) => boolean
  children: ReactNode
}

export const sameText = (a: string, b: string) => {
  const clean = (s: string) => upper(s).replace(/\s+/g, ' ').trim()
  return clean(a) === clean(b)
}

export function Mission({ id, question, hint, success, check, children }: Props) {
  const alreadySolved = useSolved().includes(id)
  const form = useRef<HTMLFormElement>(null)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<'right' | 'wrong' | null>(null)

  return (
    <>
      {children}
      <form
        ref={form}
        className="panel mission"
        onSubmit={(e) => {
          e.preventDefault()
          const right = check(answer)
          setResult(right ? 'right' : 'wrong')
          if (right) {
            markSolved(id)
            burst(form.current!)
          }
        }}
      >
        <label className="field">
          <span>{question}</span>
          <input
            type="text"
            value={answer}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setAnswer(e.target.value)
              setResult(null)
            }}
          />
        </label>
        <button type="submit" className="primary" disabled={!answer.trim()}>
          Yanıtı kontrol et
        </button>
        <div role="status">
          {result === 'right' && <p className="solved-note">Doğru. {success}</p>}
          {result === 'wrong' && <p className="wrong-note">Bu değil. {hint}</p>}
          {result === null && alreadySolved && <p className="muted">Bu görevi daha önce tamamladın.</p>}
        </div>
      </form>
    </>
  )
}
