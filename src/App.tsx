import { useCallback, useState } from 'react'
import type { Preset } from './engine/preset'
import type { HoldLogEntry } from './engine/session'
import { builtinPresets } from './presets/builtins'
import { hasFastBreathing } from './app/display'
import { Home } from './app/Home'
import { SafetyNotice } from './app/SafetyNotice'
import { Session } from './app/Session'
import { Summary } from './app/Summary'
import { useSettings } from './app/settings'
import { cuePlayer } from './audio/cues'

type Screen =
  | { name: 'home'; pendingSafety?: Preset }
  | { name: 'session'; preset: Preset; runId: number }
  | { name: 'summary'; preset: Preset; holdLog: HoldLogEntry[]; endedEarly: boolean }

export function App() {
  const [settings, updateSettings] = useSettings()
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  const begin = (preset: Preset) => {
    cuePlayer.unlock() // inside the Start tap, so mobile browsers allow sound
    setScreen({ name: 'session', preset, runId: Date.now() })
  }
  const start = (preset: Preset) => {
    if (hasFastBreathing(preset) && !settings.safetyNoticeSeen) setScreen({ name: 'home', pendingSafety: preset })
    else begin(preset)
  }

  const preset = screen.name === 'session' ? screen.preset : null
  const finish = useCallback(
    (result: { holdLog: HoldLogEntry[]; endedEarly: boolean }) => {
      if (preset) setScreen({ name: 'summary', preset, ...result })
    },
    [preset],
  )

  if (screen.name === 'session') {
    return <Session key={screen.runId} preset={screen.preset} settings={settings} onSettings={updateSettings} onDone={finish} />
  }
  if (screen.name === 'summary') {
    return (
      <Summary
        presetName={screen.preset.name}
        holdLog={screen.holdLog}
        endedEarly={screen.endedEarly}
        onDone={() => setScreen({ name: 'home' })}
      />
    )
  }
  return (
    <>
      <Home presets={builtinPresets} settings={settings} onSettings={updateSettings} onStart={start} />
      {screen.pendingSafety && (
        <SafetyNotice
          onCancel={() => setScreen({ name: 'home' })}
          onAccept={() => {
            updateSettings({ safetyNoticeSeen: true })
            begin(screen.pendingSafety!)
          }}
        />
      )}
    </>
  )
}
