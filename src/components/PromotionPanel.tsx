import { promotionReady } from '../lib/promotion'
import type { ComputedMember, TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
  members: ComputedMember[]
}

export function PromotionPanel({ data, members }: Props) {
  const ready = promotionReady(members, data)
  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">PROMOTION TRACKER</h2>
      <ul className="mt-3 space-y-2">
        {ready.length === 0 && <li className="text-slate-500">No members currently meet the promotion criteria.</li>}
        {ready.map((member) => (
          <li key={member.id} className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2">
            <span>{member.name}</span>
            <span className="text-emerald-200">{member.rank || 'Member'} → ready</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
