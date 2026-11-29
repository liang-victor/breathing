import type { HoldLogEntry } from '../engine/session'
import { formatClock } from './display'

interface Props {
  presetName: string
  holdLog: HoldLogEntry[]
  endedEarly: boolean
  onDone: () => void
}

export function Summary({ presetName, holdLog, endedEarly, onDone }: Props) {
  const multiSection = holdLog.some((h) => h.section > 1)
  return (
    <main className="summary">
      <h2>{endedEarly ? 'Session ended early' : 'Well done'}</h2>
      <p className="subtitle">{presetName}</p>
      {holdLog.length > 0 && (
        <ul className="hold-list">
          {holdLog.map((h, i) => (
            <li key={i}>
              <span>
                {multiSection && `Section ${h.section}, `}Round {h.round}
              </span>
              <span>
                {formatClock(h.ms)} {h.endedBy === 'safetyCap' && <span className="capped">(limit)</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button className="primary" onClick={onDone} autoFocus>
        Done
      </button>
    </main>
  )
}
