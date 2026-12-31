import { useState } from 'react'

interface Props {
  value: number
  onChange: (value: number) => void
  ariaLabel: string
  className?: string
  min?: number
  step?: number
  snap?: (value: number) => number
}

function displayValue(value: number): string {
  return value === 0 ? '' : String(value)
}

function parseValue(raw: string, min: number): number {
  if (raw.trim() === '') return 0
  const parsed = Number(raw)
  return Math.max(min, Number.isFinite(parsed) ? parsed : 0)
}

export function StatEditInput({
  value,
  onChange,
  ariaLabel,
  className = 'lineup-edit-input',
  min = 0,
  step,
  snap,
}: Props) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)

  function commit(raw: string, shouldSnap: boolean) {
    const next = parseValue(raw, min)
    const snapped = shouldSnap && snap ? snap(next) : next
    onChange(snapped)
    return snapped
  }

  return (
    <input
      className={className}
      type="number"
      inputMode="numeric"
      min={min}
      step={step}
      placeholder="0"
      value={focused ? text : displayValue(value)}
      aria-label={ariaLabel}
      onClick={(event) => event.stopPropagation()}
      onFocus={() => {
        setFocused(true)
        setText(displayValue(value))
      }}
      onChange={(event) => {
        const next = event.target.value
        setText(next)
        commit(next, false)
      }}
      onBlur={() => {
        const snapped = commit(text, true)
        setText(displayValue(snapped))
        setFocused(false)
      }}
    />
  )
}
