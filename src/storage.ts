import { useCallback, useState } from 'react'

/**
 * A list of records kept in this browser's localStorage, keyed by `id`.
 * Storage failures (private mode, quota) are ignored: the list keeps working in memory.
 */
export function useStoredList<T extends { id: string }>(key: string, isValid: (item: unknown) => item is T, max?: number) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const raw = localStorage.getItem(key)
      const parsed = raw ? (JSON.parse(raw) as unknown) : []
      return Array.isArray(parsed) ? parsed.filter(isValid) : []
    } catch {
      return []
    }
  })

  const write = useCallback(
    (update: (prev: T[]) => T[]) =>
      setItems((prev) => {
        let next = update(prev)
        if (max !== undefined && next.length > max) next = next.slice(next.length - max)
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // keep in memory only
        }
        return next
      }),
    [key, max],
  )

  /** Adds the item, or replaces the one with the same id. */
  const put = useCallback(
    (item: T) =>
      write((prev) => {
        const i = prev.findIndex((p) => p.id === item.id)
        return i === -1 ? [...prev, item] : prev.map((p, j) => (j === i ? item : p))
      }),
    [write],
  )
  const remove = useCallback((id: string) => write((prev) => prev.filter((p) => p.id !== id)), [write])

  return { items, put, remove }
}
