import { useCallback, useState } from 'react'
import type { Preset } from './engine/preset'
import type { HoldLogEntry } from './engine/session'
import { builtinPresets } from './presets/builtins'
import { hasFastBreathing } from './app/display'
import { Home } from './app/Home'
import { SafetyNotice } from './app/SafetyNotice'
import { Session } from './app/Session'
import { Summary } from './app/Summary'
import { useAppearance, useSettings } from './app/settings'
import { SettingsScreen } from './app/SettingsScreen'
import { cuePlayer } from './audio/cues'
import { Editor } from './editor/Editor'
import { newPresetId, useUserPresets } from './presets/store'
import { History } from './history/History'
import { lastHoldsByPreset, useHistory } from './history/store'
import { buildExport, parseExport } from './transfer/exportFile'
import { downloadText, exportFilename } from './transfer/download'

type Screen =
  | { name: 'home'; pendingSafety?: Preset }
  | { name: 'session'; preset: Preset; runId: number }
  | { name: 'history' }
  | { name: 'settings' }
  | { name: 'summary'; preset: Preset; holdLog: HoldLogEntry[]; endedEarly: boolean }
  | { name: 'editor'; initial: Preset; isNew: boolean }

const blankPreset = (): Preset => ({
  version: 1,
  id: newPresetId(),
  name: '',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 5,
      steps: [
        { type: 'phase', phase: { kind: 'inhale', length: { type: 'fixed', seconds: 4 } } },
        { type: 'phase', phase: { kind: 'exhale', length: { type: 'fixed', seconds: 6 } } },
      ],
    },
  ],
})

export function App() {
  const [settings, updateSettings] = useSettings()
  useAppearance(settings)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const userPresets = useUserPresets()
  const history = useHistory()
  const home = () => setScreen({ name: 'home' })

  const begin = (preset: Preset) => {
    cuePlayer.unlock() // inside the Start tap, so mobile browsers allow sound
    setScreen({ name: 'session', preset, runId: Date.now() })
  }
  const start = (preset: Preset) => {
    if (hasFastBreathing(preset) && !settings.safetyNoticeSeen) setScreen({ name: 'home', pendingSafety: preset })
    else begin(preset)
  }

  const run = screen.name === 'session' ? screen : null
  const { record } = history
  const finish = useCallback(
    (result: { holdLog: HoldLogEntry[]; endedEarly: boolean }) => {
      if (!run) return
      const endedAt = Date.now()
      // Skip sessions abandoned within a few seconds with nothing to show.
      const trivial = result.endedEarly && result.holdLog.length === 0 && endedAt - run.runId < 10_000
      if (!trivial) {
        // Keyed by the run, so a repeated call can't log the session twice.
        record({
          id: String(run.runId),
          presetId: run.preset.id,
          presetName: run.preset.name,
          startedAt: run.runId,
          endedAt,
          endedEarly: result.endedEarly,
          holds: result.holdLog,
        })
      }
      setScreen({ name: 'summary', preset: run.preset, ...result })
    },
    [run, record],
  )

  if (screen.name === 'session') {
    return <Session key={screen.runId} preset={screen.preset} settings={settings} onSettings={updateSettings} onDone={finish} />
  }
  const exportData = () =>
    downloadText(exportFilename(), JSON.stringify(buildExport(userPresets.presets, history.entries), null, 2))
  const importData = (text: string) => {
    const result = parseExport(text)
    if (!result.ok) return result.error
    userPresets.saveMany(result.presets)
    history.importMany(result.history)
    const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
    const skipped = result.skipped.presets + result.skipped.history
    return (
      `Imported ${plural(result.presets.length, 'preset')} and ${plural(result.history.length, 'session')}.` +
      (skipped > 0 ? ` Skipped ${plural(skipped, 'item')} that couldn't be read.` : '')
    )
  }

  if (screen.name === 'settings') {
    return (
      <SettingsScreen
        settings={settings}
        onSettings={updateSettings}
        onExport={exportData}
        onImport={importData}
        onBack={home}
      />
    )
  }
  if (screen.name === 'history') {
    return <History entries={history.entries} onRemove={history.remove} onBack={home} />
  }
  if (screen.name === 'editor') {
    const existing = !screen.isNew
    return (
      <Editor
        initial={screen.initial}
        isNew={screen.isNew}
        onCancel={home}
        onSave={(p) => {
          userPresets.save(p)
          home()
        }}
        onDelete={
          existing
            ? () => {
                userPresets.remove(screen.initial.id)
                home()
              }
            : undefined
        }
      />
    )
  }
  if (screen.name === 'summary') {
    return (
      <Summary
        presetName={screen.preset.name}
        holdLog={screen.holdLog}
        endedEarly={screen.endedEarly}
        onDone={home}
      />
    )
  }
  return (
    <>
      <Home
        builtins={builtinPresets}
        userPresets={userPresets.presets}
        onStart={start}
        onSettings={() => setScreen({ name: 'settings' })}
        lastHolds={lastHoldsByPreset(history.entries)}
        onHistory={() => setScreen({ name: 'history' })}
        onNew={() => setScreen({ name: 'editor', initial: blankPreset(), isNew: true })}
        onEdit={(p) => setScreen({ name: 'editor', initial: p, isNew: false })}
        onDuplicate={(p) =>
          setScreen({
            name: 'editor',
            initial: { ...structuredClone(p), id: newPresetId(), name: `${p.name} (copy)` },
            isNew: true,
          })
        }
      />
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
