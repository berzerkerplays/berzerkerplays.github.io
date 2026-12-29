import { useMemo, useState } from 'react'
import { PLAYER_TITLES, findTitle } from '../lib/titles'

export function TitlePicker({
  value,
  onChange,
}: {
  value?: string
  onChange: (next: string | undefined) => void
}) {
  const [query, setQuery] = useState('')
  const selected = findTitle(value)
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return PLAYER_TITLES
    return PLAYER_TITLES.filter((title) => `${title.name} ${title.description}`.toLowerCase().includes(needle))
  }, [query])

  return (
    <div className="title-picker">
      <p className="text-sm text-slate-200">Title</p>
      {selected ? (
        <p className="title-picker-current">
          {selected.icon ? <img src={selected.icon} alt="" /> : null}
          <span>{selected.name}</span>
        </p>
      ) : (
        <p className="text-sm text-slate-400">None</p>
      )}
      <input
        className="mt-1 w-full"
        value={query}
        placeholder="Search titles"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="title-picker-list">
        <button className={`title-picker-option ${!value ? 'title-picker-option-on' : ''}`} type="button" onClick={() => onChange(undefined)}>
          None
        </button>
        {matches.map((title) => (
          <button
            key={title.id}
            className={`title-picker-option ${value === title.id ? 'title-picker-option-on' : ''}`}
            type="button"
            title={title.description}
            onClick={() => onChange(title.id)}
          >
            {title.icon ? <img src={title.icon} alt="" /> : <span className="title-picker-missing" />}
            <span>{title.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
