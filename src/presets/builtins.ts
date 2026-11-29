import type { Phase, PhaseKind, Preset, Ramp, Step } from '../engine/preset'

const fixed = (kind: PhaseKind, seconds: number, ramp?: Ramp): Phase => ({
  kind,
  length: { type: 'fixed', seconds, ramp },
})
const open = (kind: PhaseKind, safetyCapSeconds: number): Phase => ({
  kind,
  length: { type: 'open', safetyCapSeconds },
})
const phase = (p: Phase): Step => ({ type: 'phase', phase: p })
const cycle = (repeat: number, ...phases: Phase[]): Step => ({ type: 'cycle', repeat, phases })

export const box: Preset = {
  version: 1,
  id: 'builtin:box',
  name: 'Box breathing',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 10,
      steps: [fixed('inhale', 4), fixed('holdFull', 4), fixed('exhale', 4), fixed('holdEmpty', 4)].map(phase),
    },
  ],
}

export const fourSevenEight: Preset = {
  version: 1,
  id: 'builtin:4-7-8',
  name: '4-7-8',
  leadInSeconds: 3,
  sections: [{ rounds: 4, steps: [fixed('inhale', 4), fixed('holdFull', 7), fixed('exhale', 8)].map(phase) }],
}

/** Slow breathing where the exhale grows by 1 s each round (6 s → 20 s). */
export const lengtheningExhale: Preset = {
  version: 1,
  id: 'builtin:lengthening-exhale',
  name: 'Lengthening exhale',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 15,
      steps: [cycle(3, fixed('inhale', 4), fixed('exhale', 6, { perRound: 1, limit: 20 }))],
    },
  ],
}

/** 30 fast breaths, hold after exhaling until the urge to breathe, then a 15 s recovery hold. */
export const wimHof: Preset = {
  version: 1,
  id: 'builtin:wim-hof',
  name: 'Wim Hof',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 3,
      steps: [
        cycle(30, fixed('inhale', 1.5), fixed('exhale', 1.5)),
        phase(open('holdEmpty', 180)),
        phase(fixed('holdFull', 15)),
      ],
    },
  ],
}

/** Control pause, a few minutes of slow relaxed breathing, then a second control pause. */
export const buteyko: Preset = {
  version: 1,
  id: 'builtin:buteyko',
  name: 'Buteyko',
  leadInSeconds: 3,
  sections: [
    {
      rounds: 1,
      steps: [
        phase(open('holdEmpty', 120)),
        cycle(26, fixed('inhale', 3), fixed('exhale', 4)),
        phase(open('holdEmpty', 120)),
      ],
    },
  ],
}

export const builtinPresets: Preset[] = [box, fourSevenEight, lengtheningExhale, wimHof, buteyko]
