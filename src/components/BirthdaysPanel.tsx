import { birthdaysForMonth, formatBirthday, monthLabel, upcomingBirthdayMonths } from '../lib/birthdays'
import type { TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
}

export function BirthdaysPanel({ data }: Props) {
  const [current, next] = upcomingBirthdayMonths()
  const groups = [
    { month: current, items: birthdaysForMonth(data, current) },
    { month: next, items: birthdaysForMonth(data, next) },
  ]

  return (
    <section className="panel rounded-2xl p-4">
      <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">BIRTHDAYS</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <div key={group.month}>
            <p className="text-xs uppercase tracking-[0.16em] text-pink-200">{monthLabel(group.month)}</p>
            <ul className="mt-2 space-y-2">
              {group.items.length === 0 && <li className="text-slate-500">No birthdays listed.</li>}
              {group.items.map((item) => (
                <li key={`${item.name}-${item.birthday.month}-${item.birthday.day}`} className="flex items-center justify-between gap-3 rounded-lg bg-pink-500/10 px-3 py-2">
                  <span>
                    🎂 {item.name}
                    {item.birthday.unconfirmed ? ' (confirm date)' : ''}
                    {item.birthday.note ? ` · ${item.birthday.note}` : ''}
                  </span>
                  <span className="font-mono-num text-pink-100">{formatBirthday(item.birthday)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
