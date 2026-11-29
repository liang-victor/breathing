import type { IndicatorStyle } from './settings'
import type { SessionViewModel } from './display'
import { Indicator } from './Indicator'

export interface SessionControls {
  togglePause: () => void
  restartRound: () => void
  end: () => void
  /** Tap on the main area: ends an open-ended hold. */
  tapMain: () => void
  wake: () => void
  toggleCompact?: () => void
  togglePip?: () => void
}

interface Props {
  view: SessionViewModel
  indicator: IndicatorStyle
  compact: boolean
  controlsVisible: boolean
  canRestart: boolean
  pipLabel?: string
  controls: SessionControls
}

/** The session layout, used both on the page and inside the Document PiP window. */
export function SessionView({ view, indicator, compact, controlsVisible, canRestart, pipLabel, controls }: Props) {
  const classes = ['session', compact && 'compact', !controlsVisible && 'idle'].filter(Boolean).join(' ')
  return (
    <div className={classes} onPointerMove={controls.wake} onPointerDown={controls.wake}>
      <div className="session-top">
        {view.sectionText && <div>{view.sectionText}</div>}
        {view.roundText && <div>{view.roundText}</div>}
      </div>

      <div className="session-main" onClick={controls.tapMain}>
        <Indicator style={indicator} level={view.level} color={`var(${view.colorToken})`} />
        <div className="phase-label" aria-live="polite">
          {view.label}
        </div>
        <div className="big-number">{view.number}</div>
        <div className="hint">
          {view.paused ? (
            <span className="paused-badge">Paused</span>
          ) : view.awaitingTap ? (
            compact ? 'Tap to breathe' : 'Tap or press Space to breathe'
          ) : (
            ''
          )}
        </div>
      </div>

      <div className="session-controls" aria-hidden={!controlsVisible}>
        <button onClick={controls.togglePause}>{view.paused ? 'Resume' : 'Pause'}</button>
        <button onClick={controls.restartRound} disabled={!canRestart}>
          {compact ? 'Restart' : 'Restart round'}
        </button>
        <button onClick={controls.end}>End</button>
        {controls.toggleCompact && <button onClick={controls.toggleCompact}>{compact ? 'Full' : 'Compact'}</button>}
        {controls.togglePip && pipLabel && <button onClick={controls.togglePip}>{pipLabel}</button>}
      </div>
    </div>
  )
}
