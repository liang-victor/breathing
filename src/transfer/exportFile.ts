import type { Preset } from '../engine/preset'
import type { HistoryEntry } from '../history/store'

const FORMAT = 'breathing-export'
const VERSION = 1

export interface ExportFile {
  format: typeof FORMAT
  version: typeof VERSION
  exportedAt: string
  presets: Preset[]
  history: HistoryEntry[]
}

export type ImportResult =
  | { ok: true; presets: Preset[]; history: HistoryEntry[]; skipped: { presets: number; history: number } }
  | { ok: false; error: string }

export function buildExport(presets: Preset[], history: HistoryEntry[], now = new Date()): ExportFile {
  return { format: FORMAT, version: VERSION, exportedAt: now.toISOString(), presets, history }
}

/** Reads an export file, keeping every valid preset and session and counting the ones skipped. */
export function parseExport(text: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: "This file isn't a Breathing export (it isn't valid JSON)." }
  }
  if (!isObject(data) || data.format !== FORMAT || typeof data.version !== 'number') {
    return { ok: false, error: "This file isn't a Breathing export." }
  }
  if (data.version > VERSION) {
    return { ok: false, error: 'This file was made by a newer version of Breathing. Update the app and try again.' }
  }
  const presets = keepValid(data.presets, isValidPreset)
  const history = keepValid(data.history, isValidHistoryEntry)
  return {
    ok: true,
    presets: presets.kept,
    history: history.kept,
    skipped: { presets: presets.skipped, history: history.skipped },
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function keepValid<T>(list: unknown, valid: (item: unknown) => item is T) {
  const items = Array.isArray(list) ? list : []
  const kept = items.filter(valid)
  return { kept, skipped: items.length - kept.length }
}

const PHASE_KINDS = new Set(['inhale', 'exhale', 'holdFull', 'holdEmpty'])
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isPositiveInt = (v: unknown) => isNum(v) && Number.isInteger(v) && v >= 1
const isOptionalString = (v: unknown) => v === undefined || typeof v === 'string'

function isValidPhase(p: unknown): boolean {
  if (!isObject(p) || !PHASE_KINDS.has(p.kind as string) || !isObject(p.length)) return false
  const len = p.length
  if (len.type === 'open') return isNum(len.safetyCapSeconds) && len.safetyCapSeconds > 0
  if (len.type !== 'fixed' || !isNum(len.seconds) || len.seconds <= 0) return false
  if (len.ramp === undefined) return true
  return isObject(len.ramp) && isNum(len.ramp.perRound) && (len.ramp.limit === undefined || (isNum(len.ramp.limit) && len.ramp.limit >= 0))
}

function isValidStep(s: unknown): boolean {
  if (!isObject(s)) return false
  if (s.type === 'phase') return isValidPhase(s.phase)
  if (s.type === 'cycle') return isPositiveInt(s.repeat) && Array.isArray(s.phases) && s.phases.length > 0 && s.phases.every(isValidPhase)
  return false
}

function isValidSection(s: unknown): boolean {
  return (
    isObject(s) &&
    isOptionalString(s.name) &&
    isPositiveInt(s.rounds) &&
    Array.isArray(s.steps) &&
    s.steps.length > 0 &&
    s.steps.every(isValidStep)
  )
}

function isValidPreset(p: unknown): p is Preset {
  return (
    isObject(p) &&
    p.version === 1 &&
    typeof p.id === 'string' &&
    p.id !== '' &&
    !p.id.startsWith('builtin:') &&
    typeof p.name === 'string' &&
    isNum(p.leadInSeconds) &&
    p.leadInSeconds >= 0 &&
    Array.isArray(p.sections) &&
    p.sections.length > 0 &&
    p.sections.every(isValidSection)
  )
}

const END_REASONS = new Set(['user', 'safetyCap'])

function isValidHold(h: unknown): boolean {
  return (
    isObject(h) && isPositiveInt(h.section) && isPositiveInt(h.round) && isNum(h.ms) && h.ms >= 0 && END_REASONS.has(h.endedBy as string)
  )
}

function isValidHistoryEntry(e: unknown): e is HistoryEntry {
  return (
    isObject(e) &&
    typeof e.id === 'string' &&
    typeof e.presetId === 'string' &&
    typeof e.presetName === 'string' &&
    isNum(e.startedAt) &&
    isNum(e.endedAt) &&
    typeof e.endedEarly === 'boolean' &&
    Array.isArray(e.holds) &&
    e.holds.every(isValidHold)
  )
}
