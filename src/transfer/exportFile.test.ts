import { describe, expect, it } from 'vitest'
import type { Preset } from '../engine/preset'
import type { HistoryEntry } from '../history/store'
import { buildExport, parseExport } from './exportFile'

const preset: Preset = {
  version: 1,
  id: 'user:abc',
  name: 'Evening',
  leadInSeconds: 3,
  sections: [
    {
      name: 'Warm-up',
      rounds: 4,
      steps: [
        { type: 'cycle', repeat: 3, phases: [{ kind: 'inhale', length: { type: 'fixed', seconds: 4 } }] },
        { type: 'phase', phase: { kind: 'exhale', length: { type: 'fixed', seconds: 6, ramp: { perRound: 1, limit: 10 } } } },
        { type: 'phase', phase: { kind: 'holdEmpty', length: { type: 'open', safetyCapSeconds: 120 } } },
      ],
    },
  ],
}

const session: HistoryEntry = {
  id: '1764400000000',
  presetId: 'user:abc',
  presetName: 'Evening',
  startedAt: 1764400000000,
  endedAt: 1764400300000,
  endedEarly: false,
  holds: [{ section: 1, round: 1, ms: 42_000, endedBy: 'user' }],
}

describe('parseExport', () => {
  it('reads back an exported file unchanged', () => {
    const text = JSON.stringify(buildExport([preset], [session], new Date('2026-11-29T10:00:00Z')))
    expect(parseExport(text)).toEqual({
      ok: true,
      presets: [preset],
      history: [session],
      skipped: { presets: 0, history: 0 },
    })
  })
  it('rejects text that is not JSON', () => {
    expect(parseExport('not json {')).toEqual({ ok: false, error: "This file isn't a Breathing export (it isn't valid JSON)." })
  })

  it('rejects JSON that is not a Breathing export', () => {
    expect(parseExport('{"presets": []}')).toEqual({ ok: false, error: "This file isn't a Breathing export." })
    expect(parseExport('[1, 2]')).toEqual({ ok: false, error: "This file isn't a Breathing export." })
  })

  it('rejects files from a newer version of the app', () => {
    const text = JSON.stringify({ ...buildExport([], []), version: 2 })
    expect(parseExport(text)).toEqual({
      ok: false,
      error: 'This file was made by a newer version of Breathing. Update the app and try again.',
    })
  })
  it('skips invalid presets and keeps the valid ones', () => {
    const fixedPhase = (seconds: number) => ({ type: 'phase', phase: { kind: 'inhale', length: { type: 'fixed', seconds } } })
    const withSteps = (id: string, steps: unknown[], extra: object = {}) => ({
      ...preset,
      id,
      sections: [{ rounds: 2, steps }],
      ...extra,
    })
    const bad = [
      'not an object',
      { ...preset, id: 'user:no-name', name: undefined },
      { ...preset, id: 'user:no-sections', sections: [] },
      withSteps('user:zero-length', [fixedPhase(0)]),
      withSteps('user:negative-length', [fixedPhase(-4)]),
      withSteps('user:unknown-kind', [{ type: 'phase', phase: { kind: 'sigh', length: { type: 'fixed', seconds: 4 } } }]),
      withSteps('user:zero-repeat', [{ type: 'cycle', repeat: 0, phases: [fixedPhase(4).phase] }]),
      withSteps('user:empty-cycle', [{ type: 'cycle', repeat: 3, phases: [] }]),
      withSteps('user:no-cap', [{ type: 'phase', phase: { kind: 'holdEmpty', length: { type: 'open' } } }]),
      withSteps('user:bad-ramp', [{ type: 'phase', phase: { kind: 'exhale', length: { type: 'fixed', seconds: 6, ramp: { perRound: 'x' } } } }]),
      withSteps('user:empty-section', []),
      { ...withSteps('user:zero-rounds', [fixedPhase(4)]), sections: [{ rounds: 0, steps: [fixedPhase(4)] }] },
      { ...preset, id: 'user:negative-lead-in', leadInSeconds: -1 },
      { ...preset, id: 'builtin:box' }, // would shadow a built-in
    ]
    const text = JSON.stringify({ ...buildExport([], []), presets: [preset, ...bad] })
    expect(parseExport(text)).toMatchObject({ ok: true, presets: [preset], skipped: { presets: bad.length } })
  })
  it('skips invalid history entries and keeps the valid ones', () => {
    const bad = [
      null,
      { ...session, id: 'a', startedAt: 'yesterday' },
      { ...session, id: 'b', presetName: 42 },
      { ...session, id: 'c', endedEarly: 'no' },
      { ...session, id: 'd', holds: 'none' },
      { ...session, id: 'e', holds: [{ section: 1, round: 1, ms: -5, endedBy: 'user' }] },
      { ...session, id: 'f', holds: [{ section: 1, round: 1, ms: 5000, endedBy: 'magic' }] },
      { ...session, id: 'g', holds: [{ section: 0, round: 1, ms: 5000, endedBy: 'user' }] },
      { ...session, id: undefined },
    ]
    const text = JSON.stringify({ ...buildExport([], []), history: [session, ...bad] })
    expect(parseExport(text)).toMatchObject({ ok: true, history: [session], skipped: { presets: 0, history: bad.length } })
  })

  it('treats a missing presets or history list as empty', () => {
    const text = JSON.stringify({ format: 'breathing-export', version: 1 })
    expect(parseExport(text)).toEqual({ ok: true, presets: [], history: [], skipped: { presets: 0, history: 0 } })
  })
})
