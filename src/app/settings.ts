import { useCallback, useEffect, useState } from 'react'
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

export type Theme = 'system' | 'light' | 'dark' | 'contrast'
export type TextSize = 'small' | 'medium' | 'large' | 'xlarge'
export type Motion = 'system' | 'reduce' | 'full'

export const textScale: Record<TextSize, number> = { small: 0.875, medium: 1, large: 1.15, xlarge: 1.3 }

export interface Settings {
  theme: Theme
  textSize: TextSize
  motion: Motion
  indicator: IndicatorStyle
  showCountdown: boolean
  /** Small session layout, for a narrow browser window. */
  compact: boolean
  safetyNoticeSeen: boolean
  sound: SoundSettings
}

const defaults: Settings = {
  theme: 'system',
  textSize: 'medium',
  motion: 'system',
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

/** Whether to reduce motion: the in-app choice, or the OS setting when left on System. */
export function useReducedMotion(motion: Motion) {
  const query = '(prefers-reduced-motion: reduce)'
  const [osReduced, setOsReduced] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return
    const onChange = () => setOsReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return motion === 'system' ? osReduced : motion === 'reduce'
}

/** Applies theme, text size and motion to the document (and so to the PiP window, which copies it). */
export function useAppearance(settings: Pick<Settings, 'theme' | 'textSize' | 'motion'>) {
  const { theme, textSize, motion } = settings
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') delete root.dataset.theme
    else root.dataset.theme = theme
    if (motion === 'system') delete root.dataset.motion
    else root.dataset.motion = motion
    root.style.setProperty('--font-scale', String(textScale[textSize]))
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim())
  }, [theme, textSize, motion])
}
