import { useCallback, useEffect, useRef, useState } from 'react'
import type { Preset } from '../engine/preset'
import type { HoldLogEntry } from '../engine/session'
import { bigNumber, indicatorLevel, phaseColor, phaseLabel } from './display'
import { Indicator } from './Indicator'
import type { Settings } from './settings'
import { useReducedMotion } from './settings'
import { isPaused, useSession } from './useSession'
import { useCues } from '../audio/useCues'

interface Props {
  preset: Preset
  settings: Settings
  onDone: (result: { holdLog: HoldLogEntry[]; endedEarly: boolean }) => void
}

const IDLE_MS = 3000

export function Session({ preset, settings, onDone }: Props) {
  const { state, send } = useSession(preset)
  const { playNow } = useCues(state, settings.sound)
  const reducedMotion = useReducedMotion()
  const paused = isPaused(state)
  const inPhase = state.status === 'running' || state.status === 'paused'
  const openHold = inPhase && state.phase.remaining === null

  // Hand over to the summary once finished.
  useEffect(() => {
    if (state.status === 'finished' || state.status === 'endedEarly') {
      onDone({ holdLog: state.holdLog, endedEarly: state.status === 'endedEarly' })
    }
  }, [state, onDone])

  // Controls fade out when idle; any pointer movement or key brings them back.
  const [idle, setIdle] = useState(false)
  const idleTimer = useRef<number>(undefined)
  const wake = useCallback(() => {
    setIdle(false)
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS)
  }, [])
  useEffect(() => {
    wake()
    return () => window.clearTimeout(idleTimer.current)
  }, [wake])
  const controlsVisible = !idle || paused

  const togglePause = useCallback(() => send(paused ? 'resume' : 'pause'), [paused, send])

  // User-triggered transitions get their cue immediately (timed ones are scheduled by useCues).
  const endHold = useCallback(() => {
    if (state.status !== 'running' || state.phase.remaining !== null) return
    playNow(state.phase.kind, state.next)
    send('endHold')
  }, [state, playNow, send])
  const restartPending = useRef(false)
  const restartRound = useCallback(() => {
    restartPending.current = true
    send('restartRound')
  }, [send])
  useEffect(() => {
    if (restartPending.current && state.status === 'running') {
      restartPending.current = false
      playNow(null, state.phase.kind)
    }
  }, [state, playNow])
  const end = useCallback(() => {
    if (window.confirm('End this session?')) send('end')
  }, [send])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement && e.key === ' ') return
      wake()
      if (e.key === ' ') {
        e.preventDefault()
        if (openHold && !paused) endHold()
        else togglePause()
      } else if (e.key === 'r' || e.key === 'R') restartRound()
      else if (e.key === 'Escape') end()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openHold, paused, endHold, restartRound, togglePause, end, wake])

  const onMainTap = () => {
    wake()
    if (openHold && !paused) endHold()
  }

  const color = inPhase ? phaseColor[state.phase.kind] : 'var(--hold-empty)'
  const label = state.status === 'leadIn' ? 'Get ready' : inPhase ? phaseLabel[state.phase.kind] : ''
  const number = bigNumber(state)
  const isBreathCounter = number.includes('/')
  const showNumber = settings.showCountdown || isBreathCounter || openHold || state.status === 'leadIn'

  return (
    <div className={`session${controlsVisible ? '' : ' idle'}`} onPointerMove={wake}>
      <div className="session-top">
        {inPhase && (
          <>
            {state.section.count > 1 && <div>{state.section.name ?? `Section ${state.section.number}`}</div>}
            <div>
              Round {state.round.number} / {state.round.count}
            </div>
          </>
        )}
      </div>

      <div className="session-main" onClick={onMainTap}>
        <Indicator style={settings.indicator} level={indicatorLevel(state, reducedMotion)} color={color} />
        <div className="phase-label" aria-live="polite">
          {label}
        </div>
        <div className="big-number">{showNumber ? number : ''}</div>
        <div className="hint">
          {paused ? <span className="paused-badge">Paused</span> : openHold ? 'Tap or press Space to breathe' : ''}
        </div>
      </div>

      <div className="session-controls" aria-hidden={!controlsVisible}>
        <button onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
        <button onClick={restartRound} disabled={!inPhase}>
          Restart round
        </button>
        <button onClick={end}>End</button>
      </div>
    </div>
  )
}
