import { describe, expect, it } from 'vitest'
import { sessionState } from '../engine/session'
import { estimateDuration } from '../engine/estimate'
import { lengtheningExhale } from './builtins'

describe('Lengthening exhale preset', () => {
  // 3 s lead-in, then 15 rounds of 5 breaths: inhale 4 s, exhale 6 s growing 1 s per round to 20 s.
  // Round n lasts 5 × (4 + 5 + n) s.
  const roundSeconds = (n: number) => 5 * (9 + n)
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

  it('takes about 21 minutes with no open-ended holds', () => {
    expect(estimateDuration(lengtheningExhale)).toEqual({ fixedMs: 1_278_000, openHolds: 0 })
  })
})
