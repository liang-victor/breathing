import type { Preset } from '../engine/preset'

/** Slow breathing where the exhale grows by 1 s each round (6 s → 20 s). */
export const lengtheningExhale: Preset = {
  version: 1,
  id: 'builtin:lengthening-exhale',
  name: 'Lengthening exhale',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 15,
      steps: [
        {
          type: 'cycle',
          repeat: 3,
          phases: [
            { kind: 'inhale', length: { type: 'fixed', seconds: 4 } },
            { kind: 'exhale', length: { type: 'fixed', seconds: 6, ramp: { perRound: 1, limit: 20 } } },
          ],
        },
      ],
    },
  ],
}

export const builtinPresets: Preset[] = [lengtheningExhale]
