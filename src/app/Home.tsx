import type { Preset } from '../engine/preset'
import type { HoldLogEntry } from '../engine/session'
import { builtinNotes } from '../presets/builtins'
import { estimateDuration } from '../engine/estimate'
import { formatClock, formatEstimate } from './display'

interface Props {
  builtins: Preset[]
  userPresets: Preset[]
  onStart: (preset: Preset) => void
  onEdit: (preset: Preset) => void
  onDuplicate: (preset: Preset) => void
  onNew: () => void
  onHistory: () => void
  onSettings: () => void
  /** Hold times from each preset's most recent session. */
  lastHolds: Map<string, HoldLogEntry[]>
}

function PresetList(props: {
  presets: Preset[]
  lastHolds: Map<string, HoldLogEntry[]>
  onStart: (p: Preset) => void
  secondary: { label: string; onClick: (p: Preset) => void }
}) {
  return (
    <ul className="preset-list">
      {props.presets.map((p) => {
        const { fixedMs, openHolds } = estimateDuration(p)
        const last = props.lastHolds.get(p.id)
        return (
          <li key={p.id} className="preset">
            <div className="info">
              <div className="name">{p.name}</div>
              <div className="duration">
                {formatEstimate(fixedMs, openHolds)}
                {last && <span className="last-holds"> · last: {last.map((h) => formatClock(h.ms)).join(', ')}</span>}
              </div>
            </div>
            <button onClick={() => props.secondary.onClick(p)} aria-label={`${props.secondary.label} ${p.name}`}>
              {props.secondary.label}
            </button>
            <button className="primary" onClick={() => props.onStart(p)}>
              Start
            </button>
            {builtinNotes[p.id] && <p className="preset-note">{builtinNotes[p.id]}</p>}
          </li>
        )
      })}
    </ul>
  )
}

export function Home(props: Props) {
  const { builtins, userPresets, onStart, onEdit, onDuplicate, onNew, onHistory, onSettings, lastHolds } = props
  return (
    <main className="home">
      <div className="home-head">
        <h1>Breathing</h1>
        <div className="home-nav">
          <button onClick={onHistory}>History</button>
          <button onClick={onSettings}>Settings</button>
        </div>
      </div>
      <p className="subtitle">Pick a pattern and follow along.</p>
      <div className="list-head">
        <h2>Your presets</h2>
        <button onClick={onNew}>New preset</button>
      </div>
      {userPresets.length > 0 ? (
        <PresetList presets={userPresets} lastHolds={lastHolds} onStart={onStart} secondary={{ label: 'Edit', onClick: onEdit }} />
      ) : (
        <p className="empty">None yet. Make a new one, or copy a built-in below to change it.</p>
      )}

      <div className="list-head">
        <h2>Built-in</h2>
      </div>
      <PresetList presets={builtins} lastHolds={lastHolds} onStart={onStart} secondary={{ label: 'Copy', onClick: onDuplicate }} />
    </main>
  )
}
