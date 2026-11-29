import { useCallback, useState } from 'react'
import type { CueName } from '../audio/cues'

export type IndicatorStyle = 'circle' | 'bar'

export interface SoundSettings {
  muted: boolean
  /** 0..1 */
  volume: number
  cues: Record<CueName, boolean>
  /** Soft once-per-second tick during holds. */
  tick: boolean
}

export interface Settings {
  indicator: IndicatorStyle
  showCountdown: boolean
  /** Small session layout, for a narrow browser window. */
  compact: boolean
  safetyNoticeSeen: boolean
  sound: SoundSettings
}

const defaults: Settings = {
  indicator: 'circle',
  showCountdown: true,
  compact: false,
  safetyNoticeSeen: false,
  sound: { muted: false, volume: 0.6, cues: { inhale: true, exhale: true, holdStart: true, holdEnd: true }, tick: false },
}
const KEY = 'breathing:settings'

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    const saved = JSON.parse(raw) as Partial<Settings>
    return {
      ...defaults,
      ...saved,
      sound: { ...defaults.sound, ...saved.sound, cues: { ...defaults.sound.cues, ...saved.sound?.cues } },
    }
  } catch {
    return defaults
  }
}

/** App-wide settings (ADR 9), persisted per device. */
export function useSettings() {
  const [settings, setSettings] = useState(load)
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Storage unavailable (private mode); keep the in-memory value.
      }
      return next
    })
  }, [])
  return [settings, update] as const
}

export function useReducedMotion() {
  const [reduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  return reduced
}
