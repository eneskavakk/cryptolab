import { useState } from 'react'
import { SBOX } from '../crypto/aes'
import { ALPHABET, N, coincidence, indexOf, keyToShifts, lettersOf, vigenere } from '../crypto/classic'
import { LATIN, ORDERS, ROTORS, type Triple } from '../crypto/enigma'
import { gcd, keyFrom, modPow } from '../crypto/rsa'
import { enigmaPairs, euclidRows, gfInverse, gfSteps, powerRows } from './compute'
import { Tex } from './Prose'

function Pick<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(options[e.target.selectedIndex].value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
const letters = (alphabet: string) => [...alphabet].map((c, i) => ({ value: i, label: `${c} (${i})` }))

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="scroll">
      <table className="work">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Caesar() {
  const [x, setX] = useState(indexOf('Ş'))
  const [k, setK] = useState(11)
  const y = (x + k) % N
  return (
    <>
      <div className="two">
        <Pick label="Açık harf x" value={x} options={letters(ALPHABET)} onChange={setX} />
        <Pick label="Anahtar k" value={k} options={Array.from({ length: N }, (_, i) => ({ value: i, label: String(i) }))} onChange={setK} />
      </div>
      <Tex display>{`E_{${k}}(${x}) = (${x} + ${k}) \\bmod 29 = ${x + k} \\bmod 29 = ${y}`}</Tex>
      <Tex display>{`D_{${k}}(${y}) = (${y} - ${k}) \\bmod 29 = ${y - k} \\bmod 29 = ${x}`}</Tex>
      <p className="big">
        <span className="clear">{ALPHABET[x]}</span> harfi <span className="cipher-text">{ALPHABET[y]}</span> oldu, geri çözünce yine{' '}
        <span className="clear">{ALPHABET[x]}</span>.
      </p>
    </>
  )
}

function Vigenere() {
  const [text, setText] = useState('SALDIRI ŞAFAKTA')
  const [key, setKey] = useState('KALEM')
  const shifts = keyToShifts(key)
  const plain = lettersOf(text)
  const cipher = vigenere(plain, shifts, 1)
  const format = (v: number) => v.toLocaleString('tr-TR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  return (
    <>
      <div className="two">
        <label className="field">
          Mesaj
          <input value={text} maxLength={24} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="field">
          Anahtar kelime
          <input value={key} maxLength={12} onChange={(e) => setKey(e.target.value)} />
        </label>
      </div>
      {plain && shifts.length > 0 ? (
        <>
          <Table
            head={['i', 'i mod m', 'x', 'k', 'x + k', 'mod 29', 'Harf']}
            rows={[...plain].map((c, i) => {
              const s = shifts[i % shifts.length]
              const x = indexOf(c)
              return [i, i % shifts.length, `${c} = ${x}`, `${ALPHABET[s]} = ${s}`, x + s, (x + s) % N, cipher[i]]
            })}
          />
          <p>
            Çakışma indeksi açık metinde {format(coincidence(plain))}, şifreli metinde {format(coincidence(cipher))}. Bu kadar kısa metinde değer
            oynaktır; saldırı uzun metin ister.
          </p>
        </>
      ) : (
        <p>Hem mesaja hem anahtara en az bir harf yaz.</p>
      )}
    </>
  )
}

function Enigma() {
  const [order, setOrder] = useState(0)
  const [start, setStart] = useState<Triple>([0, 0, 0])
  return (
    <>
      <div className="four">
        <Pick label="Rotor sırası" value={order} options={ORDERS.map((o, i) => ({ value: i, label: o.map((x) => ROTORS[x].name).join(' ') }))} onChange={setOrder} />
        {['Sol', 'Orta', 'Sağ'].map((name, i) => (
          <Pick
            key={name}
            label={name}
            value={start[i]}
            options={[...LATIN].map((c, v) => ({ value: v, label: c }))}
            onChange={(v) => setStart(start.map((s, j) => (j === i ? v : s)) as Triple)}
          />
        ))}
      </div>
      <p>Pano boşken, bu ayarda basılan ilk harf için makinenin permütasyonu:</p>
      <ul className="pairs">
        {enigmaPairs(ORDERS[order], start).map((p) => (
          <li key={p}>
            <span className="clear">{p[0]}</span>
            <span aria-label="ile"> ↔ </span>
            <span className="cipher-text">{p[1]}</span>
          </li>
        ))}
      </ul>
      <p>Hangi ayarı seçersen seç 13 takas çıkar. İki kez uygulamak harfi geri getirir ve hiçbir harf yalnız kalmaz.</p>
    </>
  )
}

const byte = (v: number) => v.toString(16).padStart(2, '0')
function Aes() {
  const [a, setA] = useState('57')
  const [b, setB] = useState('83')
  const valid = [a, b].every((v) => /^[0-9a-f]{1,2}$/i.test(v))
  const [x, y] = [parseInt(a, 16), parseInt(b, 16)]
  const { rows, result } = valid ? gfSteps(x, y) : { rows: [], result: 0 }
  return (
    <>
      <div className="two">
        <label className="field">
          a (onaltılık)
          <input className="code" value={a} maxLength={2} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="field">
          b (onaltılık)
          <input className="code" value={b} maxLength={2} onChange={(e) => setB(e.target.value)} />
        </label>
      </div>
      {valid ? (
        <>
          <Table head={['Tur', "b'nin alt biti", 'a', 'r']} rows={rows.map((s, i) => [i + 1, s.bit, byte(s.a), byte(s.r)])} />
          <Tex display>{`\\mathtt{${byte(x)}} \\cdot \\mathtt{${byte(y)}} = \\mathtt{${byte(result)}}`}</Tex>
          <Tex
            display
          >{`${x === 0 ? '\\mathtt{00} \\mapsto \\mathtt{00}' : `\\mathtt{${byte(x)}}^{-1} = \\mathtt{${byte(gfInverse(x))}}`} \\qquad S(\\mathtt{${byte(x)}}) = \\mathtt{${byte(SBOX[x])}}`}</Tex>
        </>
      ) : (
        <p>İki kutuya da 00 ile ff arasında bir bayt yaz.</p>
      )}
    </>
  )
}

const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
const EXPONENTS = [3, 5, 7, 11, 13, 17, 19, 23, 257, 65537]
function Rsa() {
  const [p, setP] = useState(61)
  const [q, setQ] = useState(53)
  const [chosen, setE] = useState(17)
  const [m, setM] = useState('65')
  const phi = BigInt((p - 1) * (q - 1))
  const usable = EXPONENTS.filter((e) => BigInt(e) < phi && gcd(BigInt(e), phi) === 1n)
  const e = usable.includes(chosen) ? chosen : usable[0]
  const primes = (other: number) => PRIMES.filter((v) => v !== other).map((v) => ({ value: v, label: String(v) }))
  const { n, d } = keyFrom(BigInt(p), BigInt(q), BigInt(e))
  const ok = /^\d{1,6}$/.test(m) && BigInt(m) < n
  const c = ok ? modPow(BigInt(m), BigInt(e), n) : 0n
  return (
    <>
      <div className="four">
        <Pick label="p" value={p} options={primes(q)} onChange={setP} />
        <Pick label="q" value={q} options={primes(p)} onChange={setQ} />
        <Pick label="e" value={e} options={usable.map((v) => ({ value: v, label: String(v) }))} onChange={setE} />
        <label className="field">
          Mesaj m
          <input inputMode="numeric" value={m} onChange={(ev) => setM(ev.target.value)} />
        </label>
      </div>
      <Tex display>{`\\begin{aligned} n &= ${p} \\cdot ${q} = ${n} \\\\ \\varphi(n) &= ${p - 1} \\cdot ${q - 1} = ${phi} \\\\ d &= ${e}^{-1} \\bmod ${phi} = ${d} \\end{aligned}`}</Tex>
      <h3>d nasıl bulundu: genişletilmiş Öklid</h3>
      <Table head={['Bölüm q', 'Kalan r', 'Katsayı x']} rows={euclidRows(BigInt(e), phi).map((r) => [r.q === null ? '' : String(r.q), String(r.r), String(r.x)])} />
      <p>
        Her satırda <Tex>{`${e} \\cdot x \\equiv r \\pmod{${phi}}`}</Tex>. Kalanın 1 olduğu satırdaki katsayı, mod alınınca d olur.
      </p>
      {ok ? (
        <>
          <h3>Mesaj nasıl şifrelendi: hızlı üs alma</h3>
          <Table head={["e'nin biti", 'm (her turda karesi)', 's']} rows={powerRows(BigInt(m), BigInt(e), n).map((r) => [String(r.bit), String(r.m), String(r.s)])} />
          <Tex display>{`c = ${BigInt(m)}^{${e}} \\bmod ${n} = ${c}`}</Tex>
          <Tex display>{`c^d \\bmod n = ${c}^{${d}} \\bmod ${n} = ${modPow(c, d, n)}`}</Tex>
        </>
      ) : (
        <p>Mesaj 0 ile {String(n - 1n)} arasında bir tam sayı olmalı.</p>
      )}
    </>
  )
}

export const CALCULATORS = { sezar: Caesar, vigenere: Vigenere, enigma: Enigma, aes: Aes, rsa: Rsa }
