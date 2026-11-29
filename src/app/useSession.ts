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

/**
 * Runs a session: records user events, re-derives state every animation frame,
 * holds a screen wake lock, and auto-pauses when the page is hidden (ADR 6).
 */
export function useSession(preset: Preset) {
  const [events, setEvents] = useState<SessionEvent[]>(() => [{ type: 'start', at: clock() }])
  const [now, setNow] = useState(clock)
  const state = useMemo(() => sessionState(preset, events, now), [preset, events, now])
  const active = isActive(state)

  const send = useCallback((type: Control) => {
    setEvents((prev) => [...prev, { type, at: clock() }])
  }, [])

  // Animation-frame clock while the session is active.
  useEffect(() => {
    if (!active) return
    let frame = requestAnimationFrame(function tick() {
      setNow(clock())
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [active])

  // Auto-pause when the page is hidden. (PiP will be an exception once it exists.)
  const stateRef = useRef(state)
  stateRef.current = state
  useEffect(() => {
    const onVisibility = () => {
      const s = stateRef.current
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
