import { useSyncExternalStore } from 'react'

// Eski addan kalan anahtar; değişirse kullanıcıların ilerlemesi silinir.
const KEY = 'sifre-atolyesi:gorevler'
const listeners = new Set<() => void>()

function load(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return [] // Gizli pencerede ya da bozuk kayıtta ilerleme yalnızca bu oturumda tutulur.
  }
}
let solved = load()

export function markSolved(id: string) {
  if (solved.includes(id)) return
  solved = [...solved, id]
  try {
    localStorage.setItem(KEY, JSON.stringify(solved))
  } catch {
    /* depolama kapalı */
  }
  listeners.forEach((l) => l())
}
export const useSolved = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => solved,
  )
