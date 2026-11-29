import { describe, expect, it } from 'vitest'
import type { Preset } from './preset'
import { estimateDuration } from './estimate'

describe('estimateDuration', () => {
  it('sums lead-in and ramped fixed phases, and counts open-ended holds', () => {
    const p: Preset = {
      version: 1,
      id: 'x',
      name: 'Mixed',
      leadInSeconds: 3,
      sections: [
        {
          rounds: 2,
          steps: [
            {
              type: 'cycle',
              repeat: 2,
              phases: [
                { kind: 'inhale', length: { type: 'fixed', seconds: 1.5 } },
                { kind: 'exhale', length: { type: 'fixed', seconds: 1.5 } },
              ],
            },
            { type: 'phase', phase: { kind: 'holdEmpty', length: { type: 'open', safetyCapSeconds: 180 } } },
            { type: 'phase', phase: { kind: 'holdFull', length: { type: 'fixed', seconds: 15, ramp: { perRound: 5 } } } },
          ],
        },
        { rounds: 1, steps: [{ type: 'phase', phase: { kind: 'inhale', length: { type: 'fixed', seconds: 4 } } }] },
      ],
    }
    // 3 lead-in + round 1 (6 + 15) + round 2 (6 + 20) + section 2 (4) = 54 s
    expect(estimateDuration(p)).toEqual({ fixedMs: 54_000, openHolds: 2 })
  })
})
