import { formatUpdatedAtPt } from '../lib/time'
import type { ChangeLogEntry } from '../lib/types'

interface Props {
  entries: ChangeLogEntry[]
}

export function ChangeLog({ entries }: Props) {
  const recent = [...entries].reverse().slice(0, 20)
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">CHANGE LOG</h2>
      <ul className="mt-3 space-y-2">
        {recent.length === 0 && <li className="text-slate-500">No published changes yet.</li>}
        {recent.map((entry) => (
          <li key={`${entry.at}-${entry.action}-${entry.detail}`} className="rounded-lg bg-black/20 px-3 py-2">
            <p className="text-sm text-slate-400">
              {formatUpdatedAtPt(entry.at)} · Updated by {entry.updatedBy}
            </p>
            <p>
              {entry.action}: {entry.detail}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
