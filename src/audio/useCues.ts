import { useCallback, useEffect, useRef } from 'react'
import type { PhaseKind } from '../engine/preset'
import type { NextPhase, SessionState } from '../engine/session'
import type { SoundSettings } from '../app/settings'
import { cuePlayer, type CueHandle, type CueName } from './cues'

/** Schedule a timed cue this far ahead of its transition, on the audio clock. */
const LOOKAHEAD_MS = 300

const isHold = (k: PhaseKind | null) => k === 'holdFull' || k === 'holdEmpty'

/** Which cue marks moving from one phase to the next, given which cues are on. */
export function cueFor(from: PhaseKind | null, to: NextPhase, enabled: Record<CueName, boolean>): CueName | null {
  if (to === 'end') return enabled.holdEnd ? 'holdEnd' : null
  if (isHold(from) && !isHold(to) && enabled.holdEnd) return 'holdEnd'
  const name: CueName = to === 'inhale' ? 'inhale' : to === 'exhale' ? 'exhale' : 'holdStart'
  return enabled[name] ? name : null
}

/**
 * Plays transition cues and hold ticks for a running session.
 * Timed transitions are scheduled slightly ahead on the audio clock so they land on the visual change;
 * user-triggered ones (ending a hold, restarting a round) play immediately via `playNow`.
 */
export function useCues(state: SessionState, sound: SoundSettings) {
  const scheduled = useRef<{ at: number; handle: CueHandle } | null>(null)
  const lastTickSecond = useRef<number | null>(null)
  const on = !sound.muted

  useEffect(() => cuePlayer.setVolume(sound.volume), [sound.volume])

  const cancelPending = () => {
    const s = scheduled.current
    // Only cancel cues still in the future; one that is due now belongs to the transition just reached.
    if (s && s.at - performance.now() > 20) s.handle.cancel()
    scheduled.current = null
  }

  // Timed transitions.
  useEffect(() => {
    const timed = state.status === 'leadIn' || state.status === 'running' ? state : null
    const at = timed?.nextTransitionAt ?? null
    if (!on || !timed || at === null) {
      cancelPending()
      return
    }
    if (scheduled.current && Math.abs(scheduled.current.at - at) < 1) return
    if (scheduled.current) cancelPending()
    if (at - performance.now() > LOOKAHEAD_MS) return
    const from = timed.status === 'running' ? timed.phase.kind : null
    const cue = cueFor(from, timed.next, sound.cues)
    scheduled.current = { at, handle: cue ? cuePlayer.play(cue, at) : { cancel() {} } }
  })

  // Once-per-second ticks during holds.
  useEffect(() => {
    if (!on || !sound.tick || state.status !== 'running' || !isHold(state.phase.kind)) {
      lastTickSecond.current = null
      return
    }
    const second = Math.floor(state.phase.elapsed / 1000)
    const nearTransition = state.phase.remaining !== null && state.phase.remaining < 300
    if (second > 0 && second !== lastTickSecond.current && !nearTransition) cuePlayer.tick()
    lastTickSecond.current = second
  })

  useEffect(() => () => cancelPending(), [])

  const playNow = useCallback(
    (from: PhaseKind | null, to: NextPhase) => {
      if (!on) return
      const cue = cueFor(from, to, sound.cues)
      if (cue) cuePlayer.play(cue)
    },
    [on, sound.cues],
  )

  return { playNow }
}
