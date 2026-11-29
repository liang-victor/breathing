import type { Phase, Preset } from './preset'
import { rampedSeconds } from './ramp'

export interface DurationEstimate {
  /** Total of the lead-in and all fixed phases, with ramping applied. */
  fixedMs: number
  /** Number of open-ended holds, whose length is up to the user. */
  openHolds: number
}

export function estimateDuration(preset: Preset): DurationEstimate {
  let fixedMs = preset.leadInSeconds * 1000
  let openHolds = 0
  const add = (phase: Phase, roundIndex: number, times = 1) => {
    if (phase.length.type === 'fixed') fixedMs += rampedSeconds(phase.length, roundIndex) * 1000 * times
    else openHolds += times
  }
  for (const section of preset.sections) {
    for (let r = 0; r < section.rounds; r++) {
      for (const step of section.steps) {
        if (step.type === 'phase') add(step.phase, r)
        else for (const phase of step.phases) add(phase, r, step.repeat)
      }
    }
  }
  return { fixedMs, openHolds }
}
