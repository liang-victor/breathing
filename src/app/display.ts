import type { PhaseKind, Preset } from '../engine/preset'
import type { SessionState } from '../engine/session'

export const phaseLabel: Record<PhaseKind, string> = {
  inhale: 'Breathe in',
  exhale: 'Breathe out',
  holdFull: 'Hold',
  holdEmpty: 'Hold empty',
}

/** CSS custom property holding each phase's colour. */
export const phaseColorToken: Record<PhaseKind, string> = {
  inhale: '--inhale',
  exhale: '--exhale',
  holdFull: '--hold-full',
  holdEmpty: '--hold-empty',
}

/** m:ss */
export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** "≈ 12:48", or "4:57 + 3 holds" when the length depends on open-ended holds. */
export function formatEstimate(fixedMs: number, openHolds: number) {
  if (openHolds === 0) return `≈ ${formatClock(fixedMs)}`
  return `${formatClock(fixedMs)} + ${openHolds} hold${openHolds === 1 ? '' : 's'}`
}

/** Fast breathing (e.g. Wim Hof power breaths) gets a safety notice before the first run. */
export function hasFastBreathing(preset: Preset) {
  return preset.sections.some((s) =>
    s.steps.some(
      (step) =>
        step.type === 'cycle' &&
        step.repeat >= 10 &&
        // A whole breath in under 4 s is over 15 a minute; slower paced breathing doesn't count.
        step.phases.every((p) => p.length.type === 'fixed') &&
        step.phases.reduce((sum, p) => sum + (p.length.type === 'fixed' ? p.length.seconds : 0), 0) < 4,
    ),
  )
}

/**
 * How full the indicator is, 0..1: grows on inhale, shrinks on exhale, stays put on holds.
 * With reduced motion it steps once per second instead of moving continuously.
 */
export function indicatorLevel(state: SessionState, reducedMotion: boolean) {
  if (state.status !== 'running' && state.status !== 'paused') return 0
  const { kind, elapsed, remaining } = state.phase
  if (kind === 'holdFull') return 1
  if (kind === 'holdEmpty') return 0
  const duration = elapsed + (remaining ?? 0)
  if (duration <= 0) return kind === 'inhale' ? 1 : 0
  const shown = reducedMotion ? Math.min(duration, Math.ceil(elapsed / 1000) * 1000) : elapsed
  const progress = shown / duration
  return kind === 'inhale' ? progress : 1 - progress
}

/** The large number: countdown, stopwatch, or breath counter during fast cycles. */
export function bigNumber(state: SessionState) {
  if (state.status === 'leadIn') return String(Math.ceil(state.remaining / 1000))
  if (state.status !== 'running' && state.status !== 'paused') return ''
  const { phase, breath } = state
  if (phase.remaining === null) return formatClock(phase.elapsed)
  const duration = phase.elapsed + phase.remaining
  if (breath && breath.of >= 10 && duration <= 3000) return `${breath.number} / ${breath.of}`
  return String(Math.max(1, Math.ceil(phase.remaining / 1000)))
}

export interface SessionViewModel {
  /** e.g. "Wim Hof" when the preset has several sections. */
  sectionText: string | null
  /** e.g. "Round 2 / 3". */
  roundText: string | null
  label: string
  /** Empty when the countdown is hidden. */
  number: string
  /** 0..1 */
  level: number
  colorToken: string
  paused: boolean
  /** Waiting for the user to end an open-ended hold. */
  awaitingTap: boolean
}

/** Everything a session view shows, shared by the page, the PiP window and the video-PiP canvas. */
export function sessionViewModel(
  state: SessionState,
  opts: { showCountdown: boolean; reducedMotion: boolean },
): SessionViewModel {
  const inPhase = state.status === 'running' || state.status === 'paused'
  const paused = state.status === 'paused' || (state.status === 'leadIn' && state.paused)
  const openHold = inPhase && state.phase.remaining === null
  const number = bigNumber(state)
  const isBreathCounter = number.includes('/')
  const showNumber = opts.showCountdown || isBreathCounter || openHold || state.status === 'leadIn'
  return {
    sectionText:
      inPhase && state.section.count > 1 ? (state.section.name ?? `Section ${state.section.number}`) : null,
    roundText: inPhase ? `Round ${state.round.number} / ${state.round.count}` : null,
    label: state.status === 'leadIn' ? 'Get ready' : inPhase ? phaseLabel[state.phase.kind] : '',
    number: showNumber ? number : '',
    level: indicatorLevel(state, opts.reducedMotion),
    colorToken: inPhase ? phaseColorToken[state.phase.kind] : '--hold-empty',
    paused,
    awaitingTap: openHold && !paused,
  }
}
