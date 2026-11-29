import { useCallback, useState } from 'react'
import type { Preset } from '../engine/preset'

const KEY = 'breathing:presets'

function load(): Preset[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as Preset[]).filter((p) => p && p.version === 1) : []
  } catch {
    return []
  }
}

function persist(presets: Preset[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(presets))
  } catch {
    // Storage unavailable (private mode / full): keep working in memory.
  }
}

export function newPresetId() {
  return `user:${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

/** The user's own presets, saved on this device (ADR 2). */
export function useUserPresets() {
  const [presets, setPresets] = useState(load)

  const save = useCallback((preset: Preset) => {
    setPresets((prev) => {
      const i = prev.findIndex((p) => p.id === preset.id)
      const next = i === -1 ? [...prev, preset] : prev.map((p, j) => (j === i ? preset : p))
      persist(next)
      return next
    })
  }, [])

  const remove = useCallback((id: string) => {
    setPresets((prev) => {
      const next = prev.filter((p) => p.id !== id)
      persist(next)
      return next
    })
  }, [])

  return { presets, save, remove }
}
