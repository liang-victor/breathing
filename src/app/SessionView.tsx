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
  /** 'pip' is the floating window: minimal chrome, just a Back button. */
  variant: 'page' | 'pip'
  compact: boolean
  controlsVisible: boolean
  canRestart: boolean
  pipLabel?: string
  controls: SessionControls
}

function Readout({ view, compact }: { view: SessionViewModel; compact: boolean }) {
  return (
    <>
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
    </>
  )
}

/** The session layout, used both on the page and inside the Document PiP window. */
export function SessionView(props: Props) {
  const { view, indicator, variant, compact, controlsVisible, canRestart, pipLabel, controls } = props
  const pip = variant === 'pip'
  const fullBar = pip && indicator === 'bar'
  const classes = ['session', (compact || pip) && 'compact', pip && 'pip', fullBar && 'full-bar', !controlsVisible && 'idle']
    .filter(Boolean)
    .join(' ')
  const top = [view.sectionText, view.roundText].filter(Boolean)

  return (
    <div className={classes} onPointerMove={controls.wake} onPointerDown={controls.wake}>
      {fullBar && (
        <div
          className="full-bar-fill"
          aria-hidden="true"
          style={{ height: `${view.level * 100}%`, ['--phase-color' as string]: `var(${view.colorToken})` }}
        />
      )}

      <div className="session-top">
        {top.map((t) => (
          <div key={t}>{t}</div>
        ))}
      </div>

      <div className="session-main" onClick={controls.tapMain}>
        {!fullBar && <Indicator style={indicator} level={view.level} color={`var(${view.colorToken})`} />}
        <Readout view={view} compact={compact || pip} />
      </div>

      {pip ? (
        <div className="session-controls pip-controls" aria-hidden={!controlsVisible}>
          <button onClick={controls.togglePip}>Back</button>
        </div>
      ) : (
        <div className="session-controls" aria-hidden={!controlsVisible}>
          <button onClick={controls.togglePause}>{view.paused ? 'Resume' : 'Pause'}</button>
          <button onClick={controls.restartRound} disabled={!canRestart}>
            {compact ? 'Restart' : 'Restart round'}
          </button>
          <button onClick={controls.end}>End</button>
          {controls.toggleCompact && <button onClick={controls.toggleCompact}>{compact ? 'Full' : 'Compact'}</button>}
          {controls.togglePip && pipLabel && <button onClick={controls.togglePip}>{pipLabel}</button>}
        </div>
      )}
    </div>
  )
}
