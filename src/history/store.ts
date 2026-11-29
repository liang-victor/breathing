import type { HoldLogEntry } from '../engine/session'
import { useStoredList } from '../storage'

export interface HistoryEntry {
  id: string
  presetId: string
  /** Name at the time, so renamed or deleted presets still read sensibly. */
  presetName: string
  /** ms since epoch */
  startedAt: number
  endedAt: number
  endedEarly: boolean
  holds: HoldLogEntry[]
}

const isEntry = (e: unknown): e is HistoryEntry =>
  typeof e === 'object' && e !== null && typeof (e as HistoryEntry).startedAt === 'number' && Array.isArray((e as HistoryEntry).holds)

/** Past sessions on this device, oldest first; capped so storage can't grow forever. */
export function useHistory() {
  const { items, put, remove } = useStoredList('breathing:history', isEntry, 2000)
  return { entries: items, record: put, remove }
}

/** Hold times from the most recent session of each preset that had any. */
export function lastHoldsByPreset(entries: HistoryEntry[]) {
  const out = new Map<string, HoldLogEntry[]>()
  for (const e of entries) if (e.holds.length > 0) out.set(e.presetId, e.holds)
  return out
}
