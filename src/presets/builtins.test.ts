import { describe, expect, it } from 'vitest'
import { sessionState } from '../engine/session'
import { estimateDuration } from '../engine/estimate'
import { box, builtinPresets, buteyko, fourSevenEight, lengtheningExhale, wimHof } from './builtins'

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
  it('Box breathing: 10 rounds of 4-4-4-4', () => {
    expect(estimateDuration(box)).toEqual({ fixedMs: (3 + 10 * 16) * 1000, openHolds: 0 })
  })

  it('4-7-8: 4 rounds of inhale 4, hold 7, exhale 8', () => {
    expect(estimateDuration(fourSevenEight)).toEqual({ fixedMs: (3 + 4 * 19) * 1000, openHolds: 0 })
  })

  it('Wim Hof: 3 rounds of 30 fast breaths, an open retention hold and a 15 s recovery hold', () => {
    // Each round: 30 × (1.5 + 1.5) s breathing + 15 s recovery.
    expect(estimateDuration(wimHof)).toEqual({ fixedMs: (3 + 3 * (90 + 15)) * 1000, openHolds: 3 })
    const retention = sessionState(wimHof, [{ type: 'start', at: 0 }], (3 + 90 + 10) * 1000)
    expect(retention).toMatchObject({ status: 'running', phase: { kind: 'holdEmpty', remaining: null } })
  })

  it('Buteyko: control pause, 3 min of slow breathing, control pause', () => {
    // 26 × (3 + 4) s = 182 s of slow breathing between two open control pauses.
    expect(estimateDuration(buteyko)).toEqual({ fixedMs: (3 + 182) * 1000, openHolds: 2 })
  })

  it('lists the built-ins in order, each with a unique id', () => {
    const ids = builtinPresets.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(builtinPresets.map((p) => p.name)).toEqual(['Box breathing', '4-7-8', 'Lengthening exhale', 'Wim Hof', 'Buteyko'])
  })
})
