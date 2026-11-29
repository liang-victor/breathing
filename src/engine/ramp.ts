import type { PhaseLength } from './preset'

/** Duration in seconds of a fixed phase in the given 0-based round. */
export function rampedSeconds(length: Extract<PhaseLength, { type: 'fixed' }>, roundIndex: number): number {
  const { seconds, ramp } = length
  if (!ramp) return seconds
  let value = seconds + ramp.perRound * roundIndex
  if (ramp.limit !== undefined) {
    value = ramp.perRound >= 0 ? Math.min(value, ramp.limit) : Math.max(value, ramp.limit)
  }
  return Math.max(0, value)
}
