import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Preset } from '../engine/preset'
import type { HoldLogEntry } from '../engine/session'
import { useCues } from '../audio/useCues'
import { documentPipSupported, openDocumentPip } from '../pip/documentPip'
import { drawSession } from '../pip/drawSession'
import { openVideoPip, videoPipSupported, type VideoPip } from '../pip/videoPip'
import { sessionViewModel } from './display'
import type { Settings } from './settings'
import { useReducedMotion } from './settings'
import { SessionView } from './SessionView'
import { isPaused, useSession } from './useSession'

interface Props {
  preset: Preset
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onDone: (result: { holdLog: HoldLogEntry[]; endedEarly: boolean }) => void
}

type Pip = { kind: 'document'; win: Window } | { kind: 'video'; handle: VideoPip } | null

const IDLE_MS = 3000
const pipAvailable = documentPipSupported() || videoPipSupported()

export function Session({ preset, settings, onSettings, onDone }: Props) {
  const [pip, setPip] = useState<Pip>(null)
  const { state, send } = useSession(preset, {
    frameWindow: pip?.kind === 'document' ? pip.win : null,
    backgroundTicks: pip !== null,
    keepRunningWhenHidden: pip !== null,
  })
  const { playNow } = useCues(state, settings.sound)
  const reducedMotion = useReducedMotion(settings.motion)
  const paused = isPaused(state)
  const inPhase = state.status === 'running' || state.status === 'paused'
  const view = useMemo(
    () => sessionViewModel(state, { showCountdown: settings.showCountdown, reducedMotion }),
    [state, settings.showCountdown, reducedMotion],
  )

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

  // Confirm in whichever window the user is looking at.
  const end = useCallback(() => {
    const win = pip?.kind === 'document' ? pip.win : window
    if (win.confirm('End this session?')) send('end')
  }, [pip, send])

  // ---------- Picture-in-Picture ----------
  const stateRef = useRef(state)
  stateRef.current = state
  const viewRef = useRef(view)
  viewRef.current = view
  const indicatorRef = useRef(settings.indicator)
  indicatorRef.current = settings.indicator

  const closePip = useCallback(() => {
    setPip((current) => {
      if (current?.kind === 'document') current.win.close()
      if (current?.kind === 'video') current.handle.close()
      return null
    })
  }, [])

  const openPip = useCallback(async () => {
    try {
      if (documentPipSupported()) {
        const win = await openDocumentPip()
        win.addEventListener('pagehide', () => setPip(null))
        setPip({ kind: 'document', win })
      } else if (videoPipSupported()) {
        const handle = await openVideoPip({
          draw: (canvas) => drawSession(canvas, viewRef.current, indicatorRef.current),
          // The PiP window's own play/pause button pauses and resumes the session.
          onPlayPause: (playing) => {
            const s = stateRef.current
            if (playing && isPaused(s)) send('resume')
            if (!playing && !isPaused(s)) send('pause')
          },
          onClose: () => setPip(null),
        })
        setPip({ kind: 'video', handle })
      }
    } catch {
      setPip(null) // refused or unsupported; stay on the page
    }
  }, [send])

  const togglePip = useCallback(() => (pip ? closePip() : void openPip()), [pip, closePip, openPip])

  // Close any PiP window when the session screen goes away.
  const pipRef = useRef(pip)
  pipRef.current = pip
  useEffect(
    () => () => {
      const current = pipRef.current
      if (current?.kind === 'document') current.win.close()
      if (current?.kind === 'video') current.handle.close()
    },
    [],
  )

  // Video PiP: redraw the canvas on every tick, and mirror pause state onto the video's control.
  useEffect(() => {
    if (pip?.kind === 'video') drawSession(pip.handle.canvas, view, settings.indicator)
  }, [pip, view, settings.indicator])
  useEffect(() => {
    if (pip?.kind !== 'video') return
    const { video } = pip.handle
    if (paused && !video.paused) video.pause()
    if (!paused && video.paused) void video.play().catch(() => {})
  }, [pip, paused])

  // ---------- Keyboard (page and Document PiP window) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.tagName === 'BUTTON' && e.key === ' ') return
      wake()
      if (e.key === ' ') {
        e.preventDefault()
        if (view.awaitingTap) endHold()
        else togglePause()
      } else if (e.key === 'r' || e.key === 'R') restartRound()
      else if (e.key === 'Escape') end()
      else if ((e.key === 'p' || e.key === 'P') && pipAvailable) togglePip()
    }
    const windows = [window, ...(pip?.kind === 'document' ? [pip.win] : [])]
    for (const w of windows) w.addEventListener('keydown', onKey)
    return () => {
      for (const w of windows) w.removeEventListener('keydown', onKey)
    }
  }, [view.awaitingTap, endHold, restartRound, togglePause, end, togglePip, wake, pip])

  const controls = {
    togglePause,
    restartRound,
    end,
    wake,
    tapMain: () => {
      wake()
      if (view.awaitingTap) endHold()
    },
  }
  const pipLabel = pip ? 'Close float' : 'Float'

  if (pip?.kind === 'document') {
    return (
      <>
        <div className="pip-placeholder">
          <p>Showing in the floating window.</p>
          <div>
            <button className="primary" onClick={closePip}>
              Bring back here
            </button>
            <button onClick={end}>End session</button>
          </div>
        </div>
        {createPortal(
          <SessionView
            view={view}
            indicator={settings.indicator}
            variant="pip"
            compact
            controlsVisible={controlsVisible}
            canRestart={inPhase}
            controls={{ ...controls, togglePip: closePip }}
          />,
          pip.win.document.body,
        )}
      </>
    )
  }

  return (
    <SessionView
      view={view}
      indicator={settings.indicator}
      variant="page"
      compact={settings.compact}
      controlsVisible={controlsVisible}
      canRestart={inPhase}
      pipLabel={pipAvailable ? pipLabel : undefined}
      controls={{
        ...controls,
        toggleCompact: () => onSettings({ compact: !settings.compact }),
        togglePip: pipAvailable ? togglePip : undefined,
      }}
    />
  )
}
