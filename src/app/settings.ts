import { useCallback, useState } from 'react'

export type IndicatorStyle = 'circle' | 'bar'

export interface Settings {
  indicator: IndicatorStyle
  showCountdown: boolean
  safetyNoticeSeen: boolean
}

const defaults: Settings = { indicator: 'circle', showCountdown: true, safetyNoticeSeen: false }
const KEY = 'breathing:settings'

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<Settings>) } : defaults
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
