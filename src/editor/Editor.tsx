import { useState } from 'react'
import type { Phase, PhaseKind, Preset, Section, Step } from '../engine/preset'
import { estimateDuration } from '../engine/estimate'
import { rampedSeconds } from '../engine/ramp'
import { formatEstimate } from '../app/display'
import { NumberField } from './NumberField'

interface Props {
  initial: Preset
  isNew: boolean
  onSave: (preset: Preset) => void
  onCancel: () => void
  onDelete?: () => void
}

const kindLabels: Record<PhaseKind, string> = {
  inhale: 'Inhale',
  exhale: 'Exhale',
  holdFull: 'Hold (full)',
  holdEmpty: 'Hold (empty)',
}

const newPhase = (kind: PhaseKind = 'inhale'): Phase => ({ kind, length: { type: 'fixed', seconds: 4 } })
const newSection = (): Section => ({ rounds: 1, steps: [{ type: 'phase', phase: newPhase() }] })

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return
  const [item] = list.splice(from, 1)
  list.splice(to, 0, item!)
}

/** Problems that block saving. */
function problems(p: Preset): string[] {
  const out: string[] = []
  if (!p.name.trim()) out.push('Give the preset a name.')
  p.sections.forEach((s, i) => {
    const where = p.sections.length > 1 ? `Section ${i + 1}` : 'The preset'
    if (s.steps.length === 0) out.push(`${where} has no steps.`)
    if (s.steps.some((st) => st.type === 'cycle' && st.phases.length === 0)) out.push(`${where} has an empty cycle.`)
  })
  return out
}

export function Editor({ initial, isNew, onSave, onCancel, onDelete }: Props) {
  const [draft, setDraft] = useState(initial)
  /** Apply a change to a copy of the draft. */
  const edit = (fn: (d: Preset) => void) =>
    setDraft((d) => {
      const copy = structuredClone(d)
      fn(copy)
      return copy
    })

  const { fixedMs, openHolds } = estimateDuration(draft)
  const issues = problems(draft)
  const multi = draft.sections.length > 1

  return (
    <main className="editor">
      <header className="editor-header">
        <button onClick={onCancel}>Cancel</button>
        <div className="editor-total" aria-live="polite">
          {formatEstimate(fixedMs, openHolds)}
        </div>
        <button className="primary" disabled={issues.length > 0} onClick={() => onSave({ ...draft, name: draft.name.trim() })}>
          Save
        </button>
      </header>

      <label className="field name-field">
        <span className="field-label">Name</span>
        <input
          type="text"
          value={draft.name}
          placeholder="My breathing"
          autoFocus={isNew}
          onChange={(e) => edit((d) => void (d.name = e.target.value))}
        />
      </label>
      <div className="field-row">
        <NumberField
          label="Get ready"
          suffix="s"
          min={0}
          value={draft.leadInSeconds}
          onChange={(v) => edit((d) => void (d.leadInSeconds = v ?? 0))}
        />
      </div>

      {draft.sections.map((section, si) => (
        <SectionEditor
          key={si}
          section={section}
          index={si}
          count={draft.sections.length}
          showHeader={multi}
          edit={(fn) => edit((d) => fn(d.sections[si]!))}
          onMove={(to) => edit((d) => move(d.sections, si, to))}
          onRemove={() => edit((d) => void d.sections.splice(si, 1))}
        />
      ))}

      <div className="editor-add">
        <button onClick={() => edit((d) => void d.sections.push(newSection()))}>
          {multi ? 'Add section' : 'Add a second section'}
        </button>
      </div>

      {issues.length > 0 && (
        <ul className="editor-issues">
          {issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}

      {onDelete && (
        <div className="editor-delete">
          <button
            className="danger"
            onClick={() => {
              if (window.confirm(`Delete “${initial.name}”? This can't be undone.`)) onDelete()
            }}
          >
            Delete preset
          </button>
        </div>
      )}
    </main>
  )
}

function SectionEditor(props: {
  section: Section
  index: number
  count: number
  showHeader: boolean
  edit: (fn: (s: Section) => void) => void
  onMove: (to: number) => void
  onRemove: () => void
}) {
  const { section, index, count, showHeader, edit, onMove, onRemove } = props
  return (
    <section className={showHeader ? 'section-card' : 'section-plain'}>
      {showHeader && (
        <div className="card-head">
          <input
            className="section-name"
            type="text"
            value={section.name ?? ''}
            placeholder={`Section ${index + 1}`}
            aria-label="Section name"
            onChange={(e) => edit((s) => void (s.name = e.target.value || undefined))}
          />
          <ItemActions index={index} count={count} onMove={onMove} onRemove={onRemove} noun="section" />
        </div>
      )}
      <div className="field-row">
        <NumberField label="Rounds" min={1} value={section.rounds} onChange={(v) => v && edit((s) => void (s.rounds = Math.round(v)))} />
      </div>
      <p className="steps-caption">Each round:</p>
      <ol className="steps">
        {section.steps.map((step, i) => (
          <li key={i} className="step-card">
            <StepEditor
              step={step}
              rounds={section.rounds}
              edit={(fn) => edit((s) => fn(s.steps[i]!))}
              replace={(next) => edit((s) => void (s.steps[i] = next))}
              actions={
                <ItemActions
                  index={i}
                  count={section.steps.length}
                  onMove={(to) => edit((s) => move(s.steps, i, to))}
                  onRemove={() => edit((s) => void s.steps.splice(i, 1))}
                  noun="step"
                />
              }
            />
          </li>
        ))}
      </ol>
      <div className="editor-add">
        <button onClick={() => edit((s) => void s.steps.push({ type: 'phase', phase: newPhase(nextKind(s)) }))}>Add phase</button>
        <button
          onClick={() =>
            edit((s) =>
              void s.steps.push({
                type: 'cycle',
                repeat: 5,
                phases: [newPhase('inhale'), { kind: 'exhale', length: { type: 'fixed', seconds: 6 } }],
              }),
            )
          }
        >
          Add repeated breaths
        </button>
      </div>
    </section>
  )
}

/** Suggest the natural next phase after the last one. */
function nextKind(s: Section): PhaseKind {
  const last = s.steps.at(-1)
  const kind = last?.type === 'phase' ? last.phase.kind : last?.phases.at(-1)?.kind
  const after: Record<PhaseKind, PhaseKind> = { inhale: 'holdFull', holdFull: 'exhale', exhale: 'holdEmpty', holdEmpty: 'inhale' }
  return kind ? after[kind] : 'inhale'
}

function StepEditor(props: {
  step: Step
  rounds: number
  edit: (fn: (s: Step) => void) => void
  replace: (s: Step) => void
  actions: React.ReactNode
}) {
  const { step, rounds, edit, replace, actions } = props
  if (step.type === 'phase') {
    return (
      <PhaseEditor
        phase={step.phase}
        rounds={rounds}
        edit={(fn) => edit((s) => s.type === 'phase' && fn(s.phase))}
        actions={actions}
        onMakeCycle={() => replace({ type: 'cycle', repeat: 5, phases: [step.phase] })}
      />
    )
  }
  return (
    <div className="cycle">
      <div className="card-head">
        <NumberField
          label="Repeat"
          suffix="×"
          min={1}
          value={step.repeat}
          onChange={(v) => v && edit((s) => s.type === 'cycle' && void (s.repeat = Math.round(v)))}
        />
        {actions}
      </div>
      <ol className="cycle-phases">
        {step.phases.map((phase, pi) => (
          <li key={pi}>
            <PhaseEditor
              phase={phase}
              rounds={rounds}
              edit={(fn) => edit((s) => s.type === 'cycle' && fn(s.phases[pi]!))}
              actions={
                <ItemActions
                  index={pi}
                  count={step.phases.length}
                  onMove={(to) => edit((s) => s.type === 'cycle' && move(s.phases, pi, to))}
                  onRemove={() => edit((s) => s.type === 'cycle' && void s.phases.splice(pi, 1))}
                  noun="phase"
                />
              }
            />
          </li>
        ))}
      </ol>
      <div className="editor-add">
        <button
          onClick={() =>
            edit((s) => {
              if (s.type !== 'cycle') return
              const last = s.phases.at(-1)?.kind
              s.phases.push(newPhase(last === 'inhale' ? 'exhale' : 'inhale'))
            })
          }
        >
          Add phase to breath
        </button>
      </div>
    </div>
  )
}

function PhaseEditor(props: {
  phase: Phase
  rounds: number
  edit: (fn: (p: Phase) => void) => void
  actions: React.ReactNode
  onMakeCycle?: () => void
}) {
  const { phase, rounds, edit, actions } = props
  const { length } = phase
  const fixed = length.type === 'fixed'
  const canRamp = fixed && (rounds > 1 || length.ramp !== undefined)
  return (
    <div className="phase-editor">
      <div className="card-head">
        <select
          aria-label="Phase"
          value={phase.kind}
          onChange={(e) => edit((p) => void (p.kind = e.target.value as PhaseKind))}
        >
          {(Object.keys(kindLabels) as PhaseKind[]).map((k) => (
            <option key={k} value={k}>
              {kindLabels[k]}
            </option>
          ))}
        </select>
        {actions}
      </div>
      <div className="field-row">
        <div className="segmented small" role="group" aria-label="Length">
          <button
            aria-pressed={fixed}
            onClick={() => edit((p) => void (p.length = { type: 'fixed', seconds: 4 }))}
            disabled={fixed}
          >
            Timed
          </button>
          <button
            aria-pressed={!fixed}
            onClick={() => edit((p) => void (p.length = { type: 'open', safetyCapSeconds: 180 }))}
            disabled={!fixed}
          >
            Until I tap
          </button>
        </div>
        {length.type === 'fixed' ? (
          <NumberField
            label="Length"
            suffix="s"
            min={0.5}
            step={0.5}
            value={length.seconds}
            onChange={(v) => v && edit((p) => p.length.type === 'fixed' && void (p.length.seconds = v))}
          />
        ) : (
          <NumberField
            label="Safety limit"
            suffix="s"
            min={1}
            value={length.safetyCapSeconds}
            onChange={(v) => v && edit((p) => p.length.type === 'open' && void (p.length.safetyCapSeconds = v))}
          />
        )}
      </div>
      {length.type === 'fixed' && canRamp && (
        <div className="ramp">
          <label className="check">
            <input
              type="checkbox"
              checked={length.ramp !== undefined}
              onChange={(e) =>
                edit((p) => {
                  if (p.length.type !== 'fixed') return
                  p.length.ramp = e.target.checked ? { perRound: 1 } : undefined
                })
              }
            />
            Change each round
          </label>
          {length.ramp && (
            <div className="field-row">
              <NumberField
                label="Per round"
                suffix="s"
                step={0.5}
                value={length.ramp.perRound}
                onChange={(v) =>
                  v !== undefined && edit((p) => p.length.type === 'fixed' && p.length.ramp && void (p.length.ramp.perRound = v))
                }
              />
              <NumberField
                label={length.ramp.perRound < 0 ? 'No shorter than' : 'No longer than'}
                suffix="s"
                min={0}
                optional
                placeholder="—"
                value={length.ramp.limit}
                onChange={(v) => edit((p) => p.length.type === 'fixed' && p.length.ramp && void (p.length.ramp.limit = v))}
              />
            </div>
          )}
          {length.ramp && <RampPreview length={length} rounds={rounds} />}
        </div>
      )}
      {props.onMakeCycle && (
        <button className="link" onClick={props.onMakeCycle}>
          Repeat this…
        </button>
      )}
    </div>
  )
}

/** "6 → 7 → 8 … 20 s" so the effect of ramping is visible while editing. */
function RampPreview({ length, rounds }: { length: Extract<Phase['length'], { type: 'fixed' }>; rounds: number }) {
  const values = Array.from({ length: rounds }, (_, r) => rampedSeconds(length, r))
  const shown = values.length > 6 ? [...values.slice(0, 3), '…', ...values.slice(-2)] : values
  return <div className="ramp-preview">{shown.join(' → ')} s</div>
}

function ItemActions(props: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; noun: string }) {
  const { index, count, onMove, onRemove, noun } = props
  return (
    <span className="item-actions">
      <button aria-label={`Move ${noun} up`} disabled={index === 0} onClick={() => onMove(index - 1)}>
        ↑
      </button>
      <button aria-label={`Move ${noun} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}>
        ↓
      </button>
      <button aria-label={`Remove ${noun}`} onClick={onRemove} disabled={noun === 'section' && count === 1}>
        ✕
      </button>
    </span>
  )
}
