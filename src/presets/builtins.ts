import type { Phase, PhaseKind, Preset, Ramp, Section, Step } from '../engine/preset'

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

// The Buteyko presets follow timings published by Buteyko Clinic International (buteykoclinic.com)
// and The Buteyko Method (thebuteykomethod.com). Where they give no breathing pace, the pace is ours.

/** A normal resting pace, used to settle before a hold and to rest between exercises. */
const easyBreaths = (repeat: number) => cycle(repeat, fixed('inhale', 2), fixed('exhale', 3))

/** 30 s of easy breathing, then one hold after exhaling until the first urge to breathe. */
export const controlPause: Preset = {
  version: 1,
  id: 'builtin:control-pause',
  name: 'Control pause check',
  leadInSeconds: 3,
  sections: [{ rounds: 1, steps: [easyBreaths(6), phase(open('holdEmpty', 120))] }],
}

/** A 3 s hold after exhaling, every 15 s, for 5 minutes. */
export const manySmallHolds: Preset = {
  version: 1,
  id: 'builtin:many-small-holds',
  name: 'Many small breath holds',
  leadInSeconds: 3,
  sections: [
    { rounds: 20, steps: [cycle(3, fixed('inhale', 2), fixed('exhale', 2)), phase(fixed('holdEmpty', 3))] },
  ],
}

/** Six breaths a minute for 4 minutes; each round is one minute. */
export const breatheSlow: Preset = {
  version: 1,
  id: 'builtin:breathe-slow',
  name: 'Breathe slow 4-6',
  leadInSeconds: 3,
  sections: [{ rounds: 4, steps: [cycle(6, fixed('inhale', 4), fixed('exhale', 6))] }],
}

const lightBlock = (n: number): Section => ({
  name: `Breathe light ${n} of 4`,
  rounds: 4,
  steps: [cycle(10, fixed('inhale', 3), fixed('exhale', 3))],
})
const rest = (breaths: number): Section => ({ name: 'Rest: breathe normally', rounds: 1, steps: [easyBreaths(breaths)] })

/** Four 4-minute blocks of reduced breathing, with a control pause before and after. */
export const breatheLight: Preset = {
  version: 1,
  id: 'builtin:breathe-light',
  name: 'Breathe light',
  leadInSeconds: 3,
  sections: [
    { name: 'Control pause', rounds: 1, steps: [easyBreaths(6), phase(open('holdEmpty', 120))] },
    lightBlock(1),
    rest(12),
    lightBlock(2),
    rest(12),
    lightBlock(3),
    rest(12),
    lightBlock(4),
    rest(24),
    { name: 'Control pause', rounds: 1, steps: [phase(open('holdEmpty', 120))] },
  ],
}

/** Five holds after exhaling, held to a strong urge to breathe, a minute apart. */
export const unblockNose: Preset = {
  version: 1,
  id: 'builtin:unblock-nose',
  name: 'Unblock your nose',
  leadInSeconds: 3,
  sections: [
    { name: 'Unblock', rounds: 5, steps: [easyBreaths(12), phase(open('holdEmpty', 90))] },
    { name: 'Recover: breathe gently', rounds: 1, steps: [easyBreaths(12)] },
  ],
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

export const builtinPresets: Preset[] = [
  controlPause,
  manySmallHolds,
  breatheSlow,
  breatheLight,
  unblockNose,
  lengtheningExhale,
  wimHof,
]

/** How to do each built-in, shown under its name. Not part of the preset, so copies don't carry it. */
export const builtinNotes: Record<string, string> = {
  [controlPause.id]: 'Your progress measure. After a normal exhale, hold, and tap at the first urge to breathe.',
  [manySmallHolds.id]: 'Calming. Pinch your nose during each short hold, then breathe normally through it.',
  [breatheSlow.id]: 'Quiet nose breathing, six breaths a minute. If it strains, copy it and shorten the counts.',
  [breatheLight.id]: 'Take a little less air than you want, for a mild air hunger. Ease off if dizzy or tense.',
  [unblockNose.id]:
    'Hold after exhaling, nod gently, let go at a strong urge. Skip if pregnant, over 60, or you have heart, blood pressure, epilepsy, migraine or panic problems.',
  [lengtheningExhale.id]: 'The exhale grows by a second each round, from 6 s to 20 s.',
  [wimHof.id]: '30 fast breaths, then a long hold. Energising rather than calming.',
}
