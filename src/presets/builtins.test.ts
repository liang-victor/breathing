import { describe, expect, it } from 'vitest'
import { sessionState } from '../engine/session'
import { estimateDuration } from '../engine/estimate'
import { hasFastBreathing } from '../app/display'
import {
  breatheLight,
  breatheSlow,
  builtinNotes,
  builtinPresets,
  controlPause,
  lengtheningExhale,
  manySmallHolds,
  unblockNose,
  wimHof,
} from './builtins'

describe('Lengthening exhale preset', () => {
  // 3 s lead-in, then 15 rounds of 3 breaths: inhale 4 s, exhale 6 s growing 1 s per round to 20 s.
  // Round n lasts 3 × (4 + 5 + n) s.
  const roundSeconds = (n: number) => 3 * (9 + n)
  const exhaleLengthInRound = (round: number) => {
    let roundStart = 3000
    for (let n = 1; n < round; n++) roundStart += roundSeconds(n) * 1000
    const s = sessionState(lengtheningExhale, [{ type: 'start', at: 0 }], roundStart + 4000)
    if (s.status !== 'running' || s.phase.kind !== 'exhale' || s.round.number !== round) throw new Error('not in exhale')
    return s.phase.remaining! / 1000
  }

  it('lengthens the exhale by one second every round, from 6 s to 20 s', () => {
    const rounds = Array.from({ length: 15 }, (_, i) => i + 1)
    expect(rounds.map(exhaleLengthInRound)).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(lengtheningExhale.sections[0]!.rounds).toBe(15)
  })

  it('takes 12 min 48 s with no open-ended holds', () => {
    expect(estimateDuration(lengtheningExhale)).toEqual({ fixedMs: 768_000, openHolds: 0 })
  })
})

describe('Other built-in presets', () => {
  it('Wim Hof: 3 rounds of 30 fast breaths, an open retention hold and a 15 s recovery hold', () => {
    // Each round: 30 × (1.5 + 1.5) s breathing + 15 s recovery.
    expect(estimateDuration(wimHof)).toEqual({ fixedMs: (3 + 3 * (90 + 15)) * 1000, openHolds: 3 })
    const retention = sessionState(wimHof, [{ type: 'start', at: 0 }], (3 + 90 + 10) * 1000)
    expect(retention).toMatchObject({ status: 'running', phase: { kind: 'holdEmpty', remaining: null } })
  })

  const seconds = (s: number) => s * 1000

  it('Control pause check: 30 s of easy breathing, then one open hold', () => {
    expect(estimateDuration(controlPause)).toEqual({ fixedMs: seconds(3 + 30), openHolds: 1 })
    const hold = sessionState(controlPause, [{ type: 'start', at: 0 }], seconds(3 + 30 + 1))
    expect(hold).toMatchObject({ status: 'running', phase: { kind: 'holdEmpty', remaining: null } })
  })

  it('Many small breath holds: 5 minutes, each 3 s hold following an exhale', () => {
    expect(estimateDuration(manySmallHolds)).toEqual({ fixedMs: seconds(3 + 300), openHolds: 0 })
    const at = (t: number) => sessionState(manySmallHolds, [{ type: 'start', at: 0 }], seconds(3 + t))
    expect(at(11)).toMatchObject({ phase: { kind: 'exhale' } })
    expect(at(13)).toMatchObject({ phase: { kind: 'holdEmpty', remaining: seconds(2) } })
  })

  it('Breathe slow: 4 minutes at six breaths a minute', () => {
    expect(estimateDuration(breatheSlow)).toEqual({ fixedMs: seconds(3 + 240), openHolds: 0 })
  })

  it('Breathe light: four 4-minute blocks and three 1-minute rests, then 2 minutes, between control pauses', () => {
    expect(estimateDuration(breatheLight)).toEqual({ fixedMs: seconds(3 + 30 + 960 + 180 + 120), openHolds: 2 })
  })

  it('Unblock your nose: five open holds a minute apart, then a minute to recover', () => {
    expect(estimateDuration(unblockNose)).toEqual({ fixedMs: seconds(3 + 5 * 60 + 60), openHolds: 5 })
  })

  it('shows the fast-breathing safety notice for Wim Hof only', () => {
    expect(builtinPresets.filter(hasFastBreathing)).toEqual([wimHof])
  })

  it('lists the built-ins in order, each with a unique id and a note', () => {
    const ids = builtinPresets.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.keys(builtinNotes)).toEqual(ids)
    expect(builtinPresets.map((p) => p.name)).toEqual([
      'Control pause check',
      'Many small breath holds',
      'Breathe slow 4-6',
      'Breathe light',
      'Unblock your nose',
      'Lengthening exhale',
      'Wim Hof',
    ])
  })
})
