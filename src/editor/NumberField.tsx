import { useEffect, useId, useState } from 'react'

interface Props {
  label: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  min?: number
  step?: number
  suffix?: string
  /** Allow clearing the field (value becomes undefined). */
  optional?: boolean
  placeholder?: string
}

/** A number input that lets you type freely and only commits valid numbers. */
export function NumberField({ label, value, onChange, min, step = 1, suffix, optional, placeholder }: Props) {
  const id = useId()
  const [text, setText] = useState(value === undefined ? '' : String(value))

  // Follow outside changes (e.g. a different phase was moved into this row).
  useEffect(() => {
    const parsed = text.trim() === '' ? undefined : Number(text)
    if (parsed !== value) setText(value === undefined ? '' : String(value))
  }, [value])

  const commit = (raw: string) => {
    setText(raw)
    if (raw.trim() === '') {
      if (optional) onChange(undefined)
      return
    }
    const n = Number(raw)
    if (Number.isFinite(n) && (min === undefined || n >= min)) onChange(n)
  }

  const invalid =
    text.trim() === '' ? !optional : !Number.isFinite(Number(text)) || (min !== undefined && Number(text) < min)

  return (
    <label className={`field number-field${invalid ? ' invalid' : ''}`} htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-input">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          step={step}
          placeholder={placeholder}
          onChange={(e) => commit(e.target.value)}
          onBlur={() => !invalid || setText(value === undefined ? '' : String(value))}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </span>
    </label>
  )
}
