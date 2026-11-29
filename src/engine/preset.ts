// Session structure — see CONTEXT.md (Session → Section → Round → Step → Phase).

export type PhaseKind = 'inhale' | 'exhale' | 'holdFull' | 'holdEmpty'

export interface Ramp {
  /** Seconds added each round after the first (may be negative). */
  perRound: number
  /** Optional bound: a max when perRound > 0, a min when perRound < 0. */
  limit?: number
}

export type PhaseLength =
  | { type: 'fixed'; seconds: number; ramp?: Ramp }
  | { type: 'open'; safetyCapSeconds: number }

export interface Phase {
  kind: PhaseKind
  length: PhaseLength
}

export type Step =
  | { type: 'phase'; phase: Phase }
  | { type: 'cycle'; phases: Phase[]; repeat: number }

export interface Section {
  name?: string
  rounds: number
  steps: Step[]
}

export interface Preset {
  version: 1
  id: string
  name: string
  /** Get-ready countdown before the first round; 0 disables it. */
  leadInSeconds: number
  sections: Section[]
}
