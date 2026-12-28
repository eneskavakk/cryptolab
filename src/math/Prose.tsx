import katex from 'katex'
import type { ReactNode } from 'react'

export function Tex({ children, display = false }: { children: string; display?: boolean }) {
  // Kaynak yalnızca bu depodaki metinler ve hesaplanmış sayılardır; KaTeX de girdiyi kaçışlar.
  return <span className={display ? 'formula' : undefined} dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { displayMode: display, throwOnError: false }) }} />
}

const INLINE = /\$\$([\s\S]+?)\$\$|\$([^$]+)\$|\*\*(.+?)\*\*/g
/** Metin içindeki formülleri ve kalın yazıyı ayırır. */
function inline(text: string) {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      m[1] ? (
        <Tex key={m.index} display>
          {m[1]}
        </Tex>
      ) : m[2] ? (
        <Tex key={m.index}>{m[2]}</Tex>
      ) : (
        <strong key={m.index}>{inline(m[3])}</strong>
      ),
    )
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return out
}

export function Prose({ children }: { children: string }) {
  return children
    .trim()
    .split(/\n\n+/)
    .map((block, i) => {
      const lines = block.split('\n')
      if (lines[0].startsWith('> '))
        return (
          <div key={i} className="proof">
            <b>İspat.</b>
            <Prose>{lines.map((l) => l.replace(/^> ?/, '')).join('\n')}</Prose>
          </div>
        )
      if (/^\d+\. /.test(block))
        return (
          <ol key={i} className="algorithm">
            {lines.map((l) => (
              <li key={l}>{inline(l.replace(/^\d+\. /, ''))}</li>
            ))}
          </ol>
        )
      if (block.startsWith('- '))
        return (
          <ul key={i}>
            {lines.map((l) => (
              <li key={l}>{inline(l.slice(2))}</li>
            ))}
          </ul>
        )
      return <p key={i}>{inline(block)}</p>
    })
}
