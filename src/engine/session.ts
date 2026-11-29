import type { Phase, PhaseKind, Preset } from './preset'
import { rampedSeconds } from './ramp'

/** User/timeline events, in chronological order; `at` is a wall-clock timestamp in ms. */
export type SessionEvent = { type: 'start' | 'pause' | 'resume' | 'endHold' | 'restartRound' | 'end'; at: number }

export interface PhaseView {
  kind: PhaseKind
  /** ms spent in this phase so far. */
  elapsed: number
  /** ms until the phase ends; null for open-ended phases. */
  remaining: number | null
  /** 0..1; null for open-ended phases. */
  progress: number | null
}

export interface SectionView {
  /** 1-based. */
  number: number
  count: number
  name?: string
}

export interface RoundView {
  /** 1-based round within the current section. */
  number: number
  count: number
}

/** Position within a repeated cycle (for the breath counter). */
export interface BreathView {
  number: number
  of: number
}

export interface HoldLogEntry {
  /** 1-based section and round the hold belonged to. */
  section: number
  round: number
  ms: number
  endedBy: 'user' | 'safetyCap'
}

/** The kind of the phase that follows, or 'end' when the session finishes next. */
export type NextPhase = PhaseKind | 'end'

export type SessionState =
  | { status: 'notStarted' }
  | { status: 'leadIn'; paused: boolean; remaining: number; nextTransitionAt: number | null; next: NextPhase }
  | {
      status: 'running' | 'paused'
      section: SectionView
      round: RoundView
      phase: PhaseView
      breath: BreathView | null
      holdLog: HoldLogEntry[]
      /**
       * Wall-clock ms when the current phase ends (for an open-ended phase, when its
       * safety cap hits — the user may end it sooner). null while paused.
       */
      nextTransitionAt: number | null
      /** What follows the current phase. */
      next: NextPhase
    }
  | { status: 'finished' | 'endedEarly'; holdLog: HoldLogEntry[] }

interface TimelineEntry {
  kind: PhaseKind
  /** null for open-ended phases. */
  durationMs: number | null
  /** Longest the phase can last: its duration, or the safety cap if open-ended. */
  maxMs: number
  section: SectionView
  round: RoundView
  breath: BreathView | null
}

function buildTimeline(preset: Preset): TimelineEntry[] {
  const entries: TimelineEntry[] = []
  for (const [sectionIndex, section] of preset.sections.entries()) {
    const sectionView: SectionView = { number: sectionIndex + 1, count: preset.sections.length, name: section.name }
    for (let r = 0; r < section.rounds; r++) {
      const round = { number: r + 1, count: section.rounds }
      const add = (phase: Phase, breath: BreathView | null) => {
        const durationMs = phase.length.type === 'fixed' ? rampedSeconds(phase.length, r) * 1000 : null
        const maxMs = phase.length.type === 'fixed' ? durationMs! : phase.length.safetyCapSeconds * 1000
        entries.push({ kind: phase.kind, durationMs, maxMs, section: sectionView, round, breath })
      }
      for (const step of section.steps) {
        if (step.type === 'phase') {
          add(step.phase, null)
        } else {
          for (let b = 0; b < step.repeat; b++) {
            for (const phase of step.phases) add(phase, { number: b + 1, of: step.repeat })
          }
        }
      }
    }
  }
  return entries
}

/**
 * Converts a wall-clock time to "active" time: ms since start, excluding paused spans.
 */
function activeAt(events: SessionEvent[], startAt: number, t: number) {
  let pausedTotal = 0
  let pausedAt: number | null = null
  for (const e of events) {
    if (e.at > t) break
    if (e.type === 'pause' && pausedAt === null) pausedAt = e.at
    if (e.type === 'resume' && pausedAt !== null) {
      pausedTotal += e.at - pausedAt
      pausedAt = null
    }
  }
  return { active: (pausedAt ?? t) - startAt - pausedTotal, paused: pausedAt !== null }
}

export function sessionState(preset: Preset, events: SessionEvent[], now: number): SessionState {
  const started = events.find((e) => e.type === 'start')
  if (!started) return { status: 'notStarted' }

  const timeline = buildTimeline(preset)
  const { active, paused } = activeAt(events, started.at, now)
  const leadInMs = preset.leadInSeconds * 1000
  const ended = events.find((e) => e.type === 'end' && e.at <= now)
  if (active < leadInMs) {
    if (ended) return { status: 'endedEarly', holdLog: [] }
    return {
      status: 'leadIn',
      paused,
      remaining: leadInMs - active,
      nextTransitionAt: paused ? null : now + leadInMs - active,
      next: timeline[0]?.kind ?? 'end',
    }
  }

  // Walk the timeline in active time, applying user controls in order.
  let index = 0
  let phaseStart = leadInMs
  let holdLog: HoldLogEntry[] = []
  const finishPhase = (endAt: number, endedBy: HoldLogEntry['endedBy']) => {
    const entry = timeline[index]!
    if (entry.durationMs === null) {
      holdLog.push({ section: entry.section.number, round: entry.round.number, ms: endAt - phaseStart, endedBy })
    }
    index++
    phaseStart = endAt
  }
  const advanceTo = (t: number) => {
    while (index < timeline.length && t >= phaseStart + timeline[index]!.maxMs) {
      finishPhase(phaseStart + timeline[index]!.maxMs, 'safetyCap')
    }
  }
  const restartRound = (t: number) => {
    const current = timeline[index]
    if (!current) return
    const inRound = (section: number, round: number) =>
      section === current.section.number && round === current.round.number
    while (index > 0 && inRound(timeline[index - 1]!.section.number, timeline[index - 1]!.round.number)) index--
    phaseStart = t
    holdLog = holdLog.filter((h) => !inRound(h.section, h.round))
  }
  for (const e of events) {
    if (e.at > now || (e.type !== 'endHold' && e.type !== 'restartRound' && e.type !== 'end')) continue
    const t = activeAt(events, started.at, e.at).active
    if (t < leadInMs && e.type !== 'end') continue
    advanceTo(t)
    if (e.type === 'end') return { status: index < timeline.length ? 'endedEarly' : 'finished', holdLog }
    if (e.type === 'endHold' && timeline[index]?.durationMs === null) finishPhase(t, 'user')
    if (e.type === 'restartRound') restartRound(t)
  }
  advanceTo(active)

  const entry = timeline[index]
  if (!entry) return { status: 'finished', holdLog }
  const elapsed = active - phaseStart
  const d = entry.durationMs
  return {
    status: paused ? 'paused' : 'running',
    section: entry.section,
    round: entry.round,
    breath: entry.breath,
    holdLog,
    nextTransitionAt: paused ? null : now + entry.maxMs - elapsed,
    next: timeline[index + 1]?.kind ?? 'end',
    phase: {
      kind: entry.kind,
      elapsed,
      remaining: d === null ? null : d - elapsed,
      progress: d === null ? null : elapsed / d,
    },
  }
}
