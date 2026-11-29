import { cuePlayer, type CueName } from '../audio/cues'
import { DataTransfer } from '../transfer/DataTransfer'
import type { Settings, SoundSettings } from './settings'

interface Props {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onExport: () => void
  onImport: (text: string) => string
  onBack: () => void
}

const cueLabels: Record<CueName, string> = {
  inhale: 'Breathe in',
  exhale: 'Breathe out',
  holdStart: 'Hold starts',
  holdEnd: 'Hold ends',
}

function Choice<T extends string | boolean>(props: {
  label: string
  value: T
  options: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <div className="setting">
      <span className="setting-label">{props.label}</span>
      <div className="segmented" role="group" aria-label={props.label}>
        {props.options.map(([v, text]) => (
          <button key={String(v)} aria-pressed={props.value === v} onClick={() => props.onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SettingsScreen({ settings, onSettings, onExport, onImport, onBack }: Props) {
  const sound = settings.sound
  const setSound = (patch: Partial<SoundSettings>) => onSettings({ sound: { ...sound, ...patch } })
  const preview = (cue: CueName) => {
    cuePlayer.unlock()
    cuePlayer.play(cue)
  }

  return (
    <main className="history settings">
      <header className="editor-header">
        <button onClick={onBack}>Back</button>
        <h1>Settings</h1>
        <span />
      </header>

      <fieldset className="sound-settings">
        <legend>Display</legend>
        <Choice
          label="Indicator"
          value={settings.indicator}
          options={[
            ['circle', 'Circle'],
            ['bar', 'Bar'],
          ]}
          onChange={(indicator) => onSettings({ indicator })}
        />
        <Choice
          label="Countdown"
          value={settings.showCountdown}
          options={[
            [true, 'Show'],
            [false, 'Hide'],
          ]}
          onChange={(showCountdown) => onSettings({ showCountdown })}
        />
        <p className="setting-note">Hiding the countdown keeps the stopwatch during tap-to-end holds and the breath counter.</p>
      </fieldset>

      <fieldset className="sound-settings">
        <legend>Sound</legend>
        <Choice
          label="Sound"
          value={sound.muted}
          options={[
            [false, 'On'],
            [true, 'Off'],
          ]}
          onChange={(muted) => setSound({ muted })}
        />
        <label className="setting volume">
          <span className="setting-label">Volume</span>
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

      <fieldset className="sound-settings">
        <legend>Appearance</legend>
        <Choice
          label="Theme"
          value={settings.theme}
          options={[
            ['system', 'System'],
            ['light', 'Light'],
            ['dark', 'Dark'],
            ['contrast', 'High contrast'],
          ]}
          onChange={(theme) => onSettings({ theme })}
        />
        <Choice
          label="Text size"
          value={settings.textSize}
          options={[
            ['small', 'S'],
            ['medium', 'M'],
            ['large', 'L'],
            ['xlarge', 'XL'],
          ]}
          onChange={(textSize) => onSettings({ textSize })}
        />
        <Choice
          label="Motion"
          value={settings.motion}
          options={[
            ['system', 'System'],
            ['reduce', 'Reduced'],
            ['full', 'Smooth'],
          ]}
          onChange={(motion) => onSettings({ motion })}
        />
        <p className="setting-note">Reduced motion moves the circle or bar once a second instead of continuously.</p>
      </fieldset>

      <DataTransfer onExport={onExport} onImport={onImport} />
    </main>
  )
}
