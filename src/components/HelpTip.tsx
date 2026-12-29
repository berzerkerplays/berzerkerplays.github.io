import { useState } from 'react'

export function HelpTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="help-tip">
      <span
        className="help-tip-btn"
        title={text}
        aria-label={text}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setOpen((value) => !value)
        }}
      >
        ❓
      </span>
      {open ? <span className="help-tip-text">{text}</span> : null}
    </span>
  )
}
