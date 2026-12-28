import { ALPHABET, N } from '../crypto/classic'

interface Props {
  shift: number
  onChange: (shift: number) => void
  label: string
}

/** İki alfabe şeridi: üstte düz harfler, altta kaydırılmış şifreli karşılıkları. */
export function Strip({ shift, onChange, label }: Props) {
  // Alt şerit iki kopya taşır; böylece kaydırınca sağda boşluk kalmaz.
  const lower = [...ALPHABET + ALPHABET]
  return (
    <div className="strip-wrap">
      <div className="strip" aria-hidden="true">
        <div className="strip-row plain">
          {[...ALPHABET].map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
        <div className="strip-row cipher" style={{ transform: `translateX(${(-shift / (2 * N)) * 100}%)` }}>
          {lower.map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
      </div>
      <label className="range">
        <span>
          {label} <output>{shift}</output>
        </span>
        <input type="range" min={0} max={N - 1} value={shift} onChange={(e) => onChange(Number(e.target.value))} />
      </label>
    </div>
  )
}
