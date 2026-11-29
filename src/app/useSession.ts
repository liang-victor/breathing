import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Preset } from '../engine/preset'
import { sessionState, type SessionEvent, type SessionState } from '../engine/session'

type Control = Exclude<SessionEvent['type'], 'start'>

/** The session clock uses performance.now(): monotonic, unaffected by system clock changes. */
const clock = () => performance.now()

export function isActive(s: SessionState) {
  return s.status === 'leadIn' || s.status === 'running' || s.status === 'paused'
}

export function isPaused(s: SessionState) {
  return s.status === 'paused' || (s.status === 'leadIn' && s.paused)
}

export interface SessionHost {
  /** Window whose animation frames drive the clock (the Document PiP window when open). */
  frameWindow: Window | null
  /** Also tick from a worker, so the clock keeps moving while the page is hidden. */
  backgroundTicks: boolean
  /** PiP is open: don't auto-pause when the page is hidden. */
  keepRunningWhenHidden: boolean
}

const defaultHost: SessionHost = { frameWindow: null, backgroundTicks: false, keepRunningWhenHidden: false }

/**
 * Runs a session: records user events, re-derives state every animation frame,
 * holds a screen wake lock, and auto-pauses when the page is hidden (ADR 6) unless PiP is open.
 */
export function useSession(preset: Preset, host: SessionHost = defaultHost) {
  const [events, setEvents] = useState<SessionEvent[]>(() => [{ type: 'start', at: clock() }])
  const [now, setNow] = useState(clock)
  const state = useMemo(() => sessionState(preset, events, now), [preset, events, now])
  const active = isActive(state)

  const send = useCallback((type: Control) => {
    setEvents((prev) => [...prev, { type, at: clock() }])
  }, [])

  // Animation-frame clock while the session is active.
  const { frameWindow, backgroundTicks, keepRunningWhenHidden } = host
  useEffect(() => {
    if (!active) return
    const win = frameWindow ?? window
    let frame = win.requestAnimationFrame(function tick() {
      setNow(clock())
      frame = win.requestAnimationFrame(tick)
    })
    return () => win.cancelAnimationFrame(frame)
  }, [active, frameWindow])

  // Worker ticks keep things moving while the page is hidden (animation frames stop then).
  useEffect(() => {
    if (!active || !backgroundTicks) return
    const worker = new Worker(new URL('../pip/ticker.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = () => {
      if (document.visibilityState === 'hidden') setNow(clock())
    }
    worker.postMessage({ run: true, intervalMs: 50 })
    return () => worker.terminate()
  }, [active, backgroundTicks])

  // Auto-pause when the page is hidden, unless the session is showing in PiP.
  const stateRef = useRef(state)
  stateRef.current = state
  const keepRunningRef = useRef(keepRunningWhenHidden)
  keepRunningRef.current = keepRunningWhenHidden
  useEffect(() => {
    const onVisibility = () => {
      const s = stateRef.current
      if (keepRunningRef.current) return
      if (document.visibilityState === 'hidden' && isActive(s) && !isPaused(s)) send('pause')
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [send])

  // Keep the screen awake; the lock is dropped by the browser when hidden, so re-acquire on return.
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request('screen')
        if (cancelled) void l.release()
        else lock = l
      } catch {
        // Not allowed (e.g. low battery); carry on without it.
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void lock?.release()
    }
  }, [active])

  return { state, send }
}
