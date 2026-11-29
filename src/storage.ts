import { useCallback, useState } from 'react'

/**
 * A list of records kept in this browser's localStorage, keyed by `id`.
 * Storage failures (private mode, quota) are ignored: the list keeps working in memory.
 */
export function useStoredList<T extends { id: string }>(
  key: string,
  isValid: (item: unknown) => item is T,
  options: { max?: number; order?: (a: T, b: T) => number } = {},
) {
  const { max, order } = options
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
        if (order) next = [...next].sort(order)
        if (max !== undefined && next.length > max) next = next.slice(next.length - max)
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // keep in memory only
        }
        return next
      }),
    [key, max, order],
  )

  /** Adds each item, or replaces the one with the same id. */
  const putMany = useCallback(
    (incoming: T[]) =>
      write((prev) => {
        const byId = new Map(incoming.map((item) => [item.id, item]))
        const replaced = prev.map((p) => byId.get(p.id) ?? p)
        const existing = new Set(prev.map((p) => p.id))
        return [...replaced, ...incoming.filter((item) => !existing.has(item.id))]
      }),
    [write],
  )
  const put = useCallback((item: T) => putMany([item]), [putMany])
  const remove = useCallback((id: string) => write((prev) => prev.filter((p) => p.id !== id)), [write])

  return { items, put, putMany, remove }
}
