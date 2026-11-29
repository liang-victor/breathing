import type { Preset } from '../engine/preset'
import { estimateDuration } from '../engine/estimate'
import { formatEstimate } from './display'
import type { Settings } from './settings'

interface Props {
  presets: Preset[]
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onStart: (preset: Preset) => void
}

export function Home({ presets, settings, onSettings, onStart }: Props) {
  return (
    <main className="home">
      <h1>Breathing</h1>
      <p className="subtitle">Pick a pattern and follow the circle.</p>
      <ul className="preset-list">
        {presets.map((p) => {
          const { fixedMs, openHolds } = estimateDuration(p)
          return (
            <li key={p.id} className="preset">
              <div className="info">
                <div className="name">{p.name}</div>
                <div className="duration">{formatEstimate(fixedMs, openHolds)}</div>
              </div>
              <button className="primary" onClick={() => onStart(p)}>
                Start
              </button>
            </li>
          )
        })}
      </ul>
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
    </main>
  )
}
