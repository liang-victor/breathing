import { describe, expect, it } from 'vitest'
import type { Phase, PhaseKind, Preset, Ramp, Section, Step } from './preset'
import { sessionState, type SessionEvent } from './session'

const fixed = (kind: PhaseKind, seconds: number, ramp?: Ramp): Phase => ({
  kind,
  length: { type: 'fixed', seconds, ramp },
})
const open = (kind: PhaseKind, safetyCapSeconds = 180): Phase => ({
  kind,
  length: { type: 'open', safetyCapSeconds },
})
const one = (phase: Phase): Step => ({ type: 'phase', phase })
const preset = (sections: Section[], leadInSeconds = 0): Preset => ({
  version: 1,
  id: 'test',
  name: 'Test',
  leadInSeconds,
  sections,
})
const start: SessionEvent = { type: 'start', at: 0 }

describe('sessionState', () => {
  it('shows progress through the current fixed phase', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }])
    const s = sessionState(p, [start], 1000)
    expect(s.status).toBe('running')
    if (s.status !== 'running') return
    expect(s.phase).toMatchObject({ kind: 'inhale', elapsed: 1000, remaining: 3000, progress: 0.25 })
  })
  it('moves on to the next phase when one ends', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4)), one(fixed('exhale', 6))] }])
    const s = sessionState(p, [start], 5000)
    expect(s.status === 'running' && s.phase).toMatchObject({ kind: 'exhale', elapsed: 1000, remaining: 5000 })
  })
  it('finishes once the last phase ends', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4)), one(fixed('exhale', 6))] }])
    expect(sessionState(p, [start], 10_000).status).toBe('finished')
  })
  it('repeats the steps for each round and reports the round number', () => {
    const p = preset([{ rounds: 2, steps: [one(fixed('inhale', 4))] }])
    const s = sessionState(p, [start], 5000)
    expect(s.status === 'running' && s.round).toEqual({ number: 2, count: 2 })
    expect(s.status === 'running' && s.phase).toMatchObject({ kind: 'inhale', elapsed: 1000 })
  })
  it('ramps a fixed phase each round, stopping at its limit', () => {
    // Rounds: 10 s, 15 s, then 18 s (20 s capped to the 18 s limit).
    const p = preset([{ rounds: 3, steps: [one(fixed('holdEmpty', 10, { perRound: 5, limit: 18 }))] }])
    const s = sessionState(p, [start], 25_000 + 1000)
    expect(s.status === 'running' && s.round.number).toBe(3)
    expect(s.status === 'running' && s.phase.remaining).toBe(17_000)
  })

  it('ramps downwards with a minimum, never below zero', () => {
    // Rounds: 10 s, 6 s, then 4 s (2 s raised to the 4 s minimum).
    const p = preset([{ rounds: 3, steps: [one(fixed('exhale', 10, { perRound: -4, limit: 4 }))] }])
    expect(sessionState(p, [start], 16_000).status === 'running').toBe(true)
    expect(sessionState(p, [start], 20_000).status).toBe('finished')
  })
  it('repeats a cycle and counts breaths through it', () => {
    const cycle: Step = { type: 'cycle', phases: [fixed('inhale', 2), fixed('exhale', 2)], repeat: 3 }
    const p = preset([{ rounds: 1, steps: [cycle, one(fixed('holdEmpty', 5))] }])
    const inCycle = sessionState(p, [start], 9000)
    expect(inCycle.status === 'running' && inCycle.phase.kind).toBe('inhale')
    expect(inCycle.status === 'running' && inCycle.breath).toEqual({ number: 3, of: 3 })
    const after = sessionState(p, [start], 13_000)
    expect(after.status === 'running' && after.phase.kind).toBe('holdEmpty')
    expect(after.status === 'running' && after.breath).toBeNull()
  })
  it('counts down the lead-in before the first phase', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }], 3)
    expect(sessionState(p, [start], 1000)).toMatchObject({ status: 'leadIn', remaining: 2000 })
    const s = sessionState(p, [start], 4000)
    expect(s.status === 'running' && s.phase).toMatchObject({ kind: 'inhale', elapsed: 1000 })
  })
  it('freezes on pause and continues exactly where it stopped on resume', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }])
    const events: SessionEvent[] = [start, { type: 'pause', at: 1000 }]
    expect(sessionState(p, events, 3000)).toMatchObject({ status: 'paused', phase: { elapsed: 1000 } })
    events.push({ type: 'resume', at: 6000 })
    expect(sessionState(p, events, 7000)).toMatchObject({ status: 'running', phase: { elapsed: 2000 } })
  })
  it('runs an open-ended hold as a stopwatch until the user ends it', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('exhale', 2)), one(open('holdEmpty')), one(fixed('holdFull', 15))] }])
    const holding = sessionState(p, [start], 32_000)
    expect(holding.status === 'running' && holding.phase).toEqual({
      kind: 'holdEmpty',
      elapsed: 30_000,
      remaining: null,
      progress: null,
    })
    const events: SessionEvent[] = [start, { type: 'endHold', at: 62_000 }]
    const after = sessionState(p, events, 63_000)
    expect(after.status === 'running' && after.phase).toMatchObject({ kind: 'holdFull', elapsed: 1000 })
  })
  it('logs each open-ended hold, including ones stopped by the safety cap', () => {
    const p = preset([{ rounds: 2, steps: [one(fixed('exhale', 2)), one(open('holdEmpty', 60))] }])
    // Round 1: hold ended by the user after 45 s. Round 2: hold runs into its 60 s cap.
    const events: SessionEvent[] = [start, { type: 'endHold', at: 47_000 }]
    const s = sessionState(p, events, 200_000)
    expect(s).toMatchObject({
      status: 'finished',
      holdLog: [
        { section: 1, round: 1, ms: 45_000, endedBy: 'user' },
        { section: 1, round: 2, ms: 60_000, endedBy: 'safetyCap' },
      ],
    })
  })
  it('restarts the current round with its ramped durations', () => {
    // Round 1: inhale 4 + exhale 6 (ends 10 s). Round 2: inhale 4 + exhale 8.
    const p = preset([{ rounds: 2, steps: [one(fixed('inhale', 4)), one(fixed('exhale', 6, { perRound: 2 }))] }])
    const events: SessionEvent[] = [start, { type: 'restartRound', at: 16_000 }]
    const restarted = sessionState(p, events, 17_000)
    expect(restarted.status === 'running' && restarted.round.number).toBe(2)
    expect(restarted.status === 'running' && restarted.phase).toMatchObject({ kind: 'inhale', elapsed: 1000 })
    const later = sessionState(p, events, 27_000)
    expect(later.status === 'running' && later.phase).toMatchObject({ kind: 'exhale', remaining: 1000 })
  })

  it('drops holds already logged in a round that is restarted', () => {
    const p = preset([{ rounds: 1, steps: [one(open('holdEmpty')), one(fixed('inhale', 10))] }])
    const events: SessionEvent[] = [start, { type: 'endHold', at: 30_000 }, { type: 'restartRound', at: 35_000 }]
    const s = sessionState(p, events, 36_000)
    expect(s).toMatchObject({ status: 'running', phase: { kind: 'holdEmpty', elapsed: 1000 }, holdLog: [] })
  })
  it('ends early on request, keeping holds completed so far', () => {
    const p = preset([{ rounds: 3, steps: [one(open('holdEmpty')), one(fixed('inhale', 10))] }])
    const events: SessionEvent[] = [start, { type: 'endHold', at: 40_000 }, { type: 'end', at: 45_000 }]
    expect(sessionState(p, events, 100_000)).toEqual({
      status: 'endedEarly',
      holdLog: [{ section: 1, round: 1, ms: 40_000, endedBy: 'user' }],
    })
  })
  it('runs sections in order, each with its own round count', () => {
    const p = preset([
      { name: 'Buteyko', rounds: 1, steps: [one(fixed('inhale', 4))] },
      { name: 'Wim Hof', rounds: 2, steps: [one(fixed('exhale', 2))] },
    ])
    const s = sessionState(p, [start], 5000)
    expect(s).toMatchObject({
      status: 'running',
      section: { number: 2, count: 2, name: 'Wim Hof' },
      round: { number: 1, count: 2 },
      phase: { kind: 'exhale', elapsed: 1000 },
    })
  })
  it('reports the wall-clock time of the next phase change, accounting for pauses', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4)), one(open('holdFull', 60))] }])
    expect(sessionState(p, [start], 1000)).toMatchObject({ nextTransitionAt: 4000 })
    const events: SessionEvent[] = [start, { type: 'pause', at: 1000 }]
    expect(sessionState(p, events, 3000)).toMatchObject({ nextTransitionAt: null })
    events.push({ type: 'resume', at: 6000 })
    expect(sessionState(p, events, 7000)).toMatchObject({ nextTransitionAt: 9000 })
    // Open-ended: the safety cap is the latest the phase can end.
    expect(sessionState(p, events, 20_000)).toMatchObject({ nextTransitionAt: 9000 + 60_000 })
  })

  it('reports when the lead-in ends', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }], 3)
    expect(sessionState(p, [start], 1000)).toMatchObject({ status: 'leadIn', nextTransitionAt: 3000 })
  })
  it('ignores restart-round and end-hold presses during the lead-in', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }], 3)
    const events: SessionEvent[] = [start, { type: 'restartRound', at: 1000 }, { type: 'endHold', at: 2000 }]
    expect(sessionState(p, events, 4000)).toMatchObject({ status: 'running', phase: { kind: 'inhale', elapsed: 1000 } })
  })
  it('can pause during the lead-in', () => {
    const p = preset([{ rounds: 1, steps: [one(fixed('inhale', 4))] }], 3)
    const events: SessionEvent[] = [start, { type: 'pause', at: 1000 }]
    expect(sessionState(p, events, 5000)).toEqual({
      status: 'leadIn',
      paused: true,
      remaining: 2000,
      nextTransitionAt: null,
      next: 'inhale',
    })
    expect(sessionState(p, [start], 1000)).toMatchObject({ status: 'leadIn', paused: false })
  })
  it('says which phase comes next, so its cue can be scheduled ahead', () => {
    const p = preset([{ rounds: 2, steps: [one(fixed('inhale', 4)), one(open('holdEmpty', 60))] }], 3)
    expect(sessionState(p, [start], 1000)).toMatchObject({ status: 'leadIn', next: 'inhale' })
    expect(sessionState(p, [start], 4000)).toMatchObject({ phase: { kind: 'inhale' }, next: 'holdEmpty' })
    expect(sessionState(p, [start], 10_000)).toMatchObject({ phase: { kind: 'holdEmpty' }, next: 'inhale' })
    // Last phase of the last round: the session ends next.
    expect(sessionState(p, [start], 3000 + 64_000 + 5000)).toMatchObject({ round: { number: 2 }, next: 'end' })
  })
})
