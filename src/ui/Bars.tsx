import { useState } from 'react'

export interface Bar {
  label: string
  value: number
  /** Karşılaştırma değeri; çubuğun üstünde yatay çizgi olarak görünür. */
  reference?: number
}
interface Props {
  title: string
  data: Bar[]
  format: (v: number) => string
  valueName: string
  labelName: string
  referenceName?: string
  selected?: string
  onSelect?: (label: string) => void
}

export function Bars({ title, data, format, valueName, labelName, referenceName, selected, onSelect }: Props) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...data.map((d) => Math.max(d.value, d.reference ?? 0))) || 1
  const height = (v: number) => `${(v / max) * 100}%`
  const current = active === null ? undefined : data[active]

  return (
    <figure className="chart">
      <figcaption>
        <strong>{title}</strong>
        <span className="readout">
          {current
            ? `${labelName} ${current.label}: ${format(current.value)}` +
              (current.reference !== undefined ? ` (${referenceName}: ${format(current.reference)})` : '')
            : `En yüksek: ${format(Math.max(...data.map((d) => d.value)))}`}
        </span>
      </figcaption>
      {referenceName && (
        <div className="legend">
          <span className="key-bar">{valueName}</span>
          <span className="key-line">{referenceName}</span>
        </div>
      )}
      <div className="bars" onPointerLeave={() => setActive(null)}>
        {data.map((d, i) => {
          const content = (
            <>
              <span className="plot">
                <span className="bar" style={{ height: height(d.value) }} />
                {d.reference !== undefined && <span className="ref" style={{ bottom: height(d.reference) }} />}
              </span>
              <span className="tick-label">{d.label}</span>
            </>
          )
          const hover = { onPointerEnter: () => setActive(i), onFocus: () => setActive(i), onBlur: () => setActive(null) }
          return onSelect ? (
            <button
              key={d.label}
              type="button"
              className="col"
              aria-pressed={selected === d.label}
              aria-label={`${labelName} ${d.label}: ${format(d.value)}`}
              onClick={() => onSelect(d.label)}
              {...hover}
            >
              {content}
            </button>
          ) : (
            <div key={d.label} className="col" {...hover}>
              {content}
            </div>
          )
        })}
      </div>
      <details>
        <summary>Tablo olarak göster</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{labelName}</th>
                <th scope="col">{valueName}</th>
                {referenceName && <th scope="col">{referenceName}</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.label}>
                  <th scope="row">{d.label}</th>
                  <td>{format(d.value)}</td>
                  {referenceName && <td>{d.reference === undefined ? '' : format(d.reference)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
