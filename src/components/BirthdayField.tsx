import { useState } from 'react'
import { formatBirthday, parseBirthdayInput } from '../lib/birthdays'
import type { Birthday } from '../lib/types'
import { HelpTip } from './HelpTip'

export function BirthdayField({
  value,
  onChange,
}: {
  value?: Birthday
  onChange: (next: Birthday | undefined) => void
}) {
  const formatted = value ? formatBirthday(value) : ''
  const [text, setText] = useState(formatted)
  const [seen, setSeen] = useState(formatted)
  if (formatted !== seen) {
    setSeen(formatted)
    setText(formatted)
  }

  return (
    <label className="block text-sm text-slate-300">
      🎂 Birthday
      <HelpTip text="Optional. Type a date like Jan 15." />
      <input
        className="mt-1 w-full text-lg"
        value={text}
        placeholder="Jan 15"
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          if (!next.trim()) {
            onChange(undefined)
            return
          }
          const parsed = parseBirthdayInput(next)
          if (parsed) onChange({ ...parsed, unconfirmed: value?.unconfirmed, note: value?.note })
        }}
      />
    </label>
  )
}
