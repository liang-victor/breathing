import type { Preset } from '../engine/preset'
import type { HoldLogEntry } from '../engine/session'
import { estimateDuration } from '../engine/estimate'
import { formatClock, formatEstimate } from './display'
import type { Settings, SoundSettings } from './settings'
import { cuePlayer, type CueName } from '../audio/cues'
import { DataTransfer } from '../transfer/DataTransfer'

const cueLabels: Record<CueName, string> = {
  inhale: 'Breathe in',
  exhale: 'Breathe out',
  holdStart: 'Hold starts',
  holdEnd: 'Hold ends',
}

interface Props {
  builtins: Preset[]
  userPresets: Preset[]
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onStart: (preset: Preset) => void
  onEdit: (preset: Preset) => void
  onDuplicate: (preset: Preset) => void
  onNew: () => void
  onHistory: () => void
  onExport: () => void
  onImport: (text: string) => string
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
          </li>
        )
      })}
    </ul>
  )
}

export function Home(props: Props) {
  const { builtins, userPresets, settings, onSettings, onStart, onEdit, onDuplicate, onNew, onHistory, lastHolds, onExport, onImport } = props
  const sound = settings.sound
  const setSound = (patch: Partial<SoundSettings>) => onSettings({ sound: { ...sound, ...patch } })
  const preview = (cue: CueName) => {
    cuePlayer.unlock()
    cuePlayer.play(cue)
  }
  return (
    <main className="home">
      <div className="home-head">
        <h1>Breathing</h1>
        <button onClick={onHistory}>History</button>
      </div>
      <p className="subtitle">Pick a pattern and follow the circle.</p>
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

      <div className="settings-row">
        <span>Indicator</span>
        <div className="segmented" role="group" aria-label="Indicator style">
          {(['circle', 'bar'] as const).map((style) => (
            <button key={style} aria-pressed={settings.indicator === style} onClick={() => onSettings({ indicator: style })}>
              {style === 'circle' ? 'Circle' : 'Bar'}
            </button>
          ))}
        </div>
        <span>Countdown</span>
        <div className="segmented" role="group" aria-label="Countdown">
          {[true, false].map((on) => (
            <button key={String(on)} aria-pressed={settings.showCountdown === on} onClick={() => onSettings({ showCountdown: on })}>
              {on ? 'Show' : 'Hide'}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="sound-settings">
        <legend>Sound</legend>
        <div className="settings-row">
          <div className="segmented" role="group" aria-label="Sound">
            {[false, true].map((muted) => (
              <button key={String(muted)} aria-pressed={sound.muted === muted} onClick={() => setSound({ muted })}>
                {muted ? 'Off' : 'On'}
              </button>
            ))}
          </div>
          <label className="volume">
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sound.volume}
              disabled={sound.muted}
              onChange={(e) => setSound({ volume: Number(e.target.value) })}
              onPointerUp={() => preview('inhale')}
              onKeyUp={() => preview('inhale')}
            />
          </label>
        </div>
        <div className="cue-toggles">
          {(Object.keys(cueLabels) as CueName[]).map((cue) => (
            <label key={cue}>
              <input
                type="checkbox"
                checked={sound.cues[cue]}
                disabled={sound.muted}
                onChange={(e) => {
                  setSound({ cues: { ...sound.cues, [cue]: e.target.checked } })
                  if (e.target.checked) preview(cue)
                }}
              />
              {cueLabels[cue]}
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              checked={sound.tick}
              disabled={sound.muted}
              onChange={(e) => {
                setSound({ tick: e.target.checked })
                if (e.target.checked) {
                  cuePlayer.unlock()
                  cuePlayer.tick()
                }
              }}
            />
            Tick each second during holds
          </label>
        </div>
      </fieldset>

      <DataTransfer onExport={onExport} onImport={onImport} />
    </main>
  )
}
