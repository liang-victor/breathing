import { describe, expect, it } from 'vitest'
import { sessionState } from '../engine/session'
import { estimateDuration } from '../engine/estimate'
import { lengtheningExhale } from './builtins'

describe('Lengthening exhale preset', () => {
  // 3 s lead-in, then 6 rounds of 5 breaths: inhale 4 s, exhale 6 s growing 1 s per round.
  const exhaleLengthInRound = (round: number) => {
    const roundStart = 3000 + [50, 55, 60, 65, 70].slice(0, round - 1).reduce((a, b) => a + b, 0) * 1000
    const s = sessionState(lengtheningExhale, [{ type: 'start', at: 0 }], roundStart + 4000)
    if (s.status !== 'running' || s.phase.kind !== 'exhale' || s.round.number !== round) throw new Error('not in exhale')
    return s.phase.remaining! / 1000
  }

  it('lengthens the exhale by one second every round', () => {
    expect([1, 2, 3, 4, 5, 6].map(exhaleLengthInRound)).toEqual([6, 7, 8, 9, 10, 11])
  })

  it('takes a little over six minutes with no open-ended holds', () => {
    expect(estimateDuration(lengtheningExhale)).toEqual({ fixedMs: 378_000, openHolds: 0 })
  })
})
