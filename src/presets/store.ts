import type { Preset } from '../engine/preset'
import { useStoredList } from '../storage'

const isPreset = (p: unknown): p is Preset =>
  typeof p === 'object' && p !== null && (p as Preset).version === 1 && Array.isArray((p as Preset).sections)

export function newPresetId() {
  return `user:${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

/** The user's own presets, saved on this device (ADR 2). */
export function useUserPresets() {
  const { items, put, putMany, remove } = useStoredList('breathing:presets', isPreset)
  return { presets: items, save: put, saveMany: putMany, remove }
}
