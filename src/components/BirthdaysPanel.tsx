import { useMemo, useState } from 'react'
import { collectBirthdays, formatBirthday, monthLabel } from '../lib/birthdays'
import type { Member, TrackerData } from '../lib/types'
import { Modal } from './Modal'

interface Props {
  data: TrackerData
  officerMode?: boolean
  onChangeBirthday?: (memberId: string, birthday: { month: number; day: number } | undefined) => void
  onRemoveBirthdayOnly?: (name: string) => void
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

export function BirthdaysPanel({ data, officerMode = false, onChangeBirthday, onRemoveBirthdayOnly }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [pickedId, setPickedId] = useState('')

  const items = useMemo(
    () =>
      collectBirthdays(data).map((item) => {
        const member = item.memberId
          ? [...data.rosters.champions, ...data.rosters.academy].find((entry) => entry.id === item.memberId)
          : undefined
        return { ...item, name: member?.discordName || item.name }
      }),
    [data],
  )
  const members = [...data.rosters.champions, ...data.rosters.academy].filter((member) => !member.altOf)
  const [currentMonth] = useState(() => new Date().getMonth() + 1)
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1
  const upcoming = items.filter((item) => item.birthday.month === currentMonth || item.birthday.month === nextMonth)
  const monthItems = items.filter((item) => item.birthday.month === month)
  const dayItems = selectedDay ? monthItems.filter((item) => item.birthday.day === selectedDay) : []
  const blanks = new Date(year, month - 1, 1).getDay()
  const totalDays = daysInMonth(year, month)

  function shiftMonth(delta: number) {
    const next = new Date(year, month - 1 + delta, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth() + 1)
    setSelectedDay(null)
  }

  function assignBirthday(member: Member) {
    if (!selectedDay) return
    onChangeBirthday?.(member.id, { month, day: selectedDay })
    setPickedId('')
  }

  return (
    <section className="panel rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">BIRTHDAYS</h2>
        <button className="btn btn-ghost" type="button" onClick={() => setExpanded(true)}>
          Calendar
        </button>
      </div>

      {!expanded ? (
        <div className="birthday-strip mt-3">
          {upcoming.length === 0 ? <p className="text-slate-500">No birthdays this month or next.</p> : null}
          {upcoming.map((item) => (
            <button
              key={`${item.name}-${item.birthday.month}-${item.birthday.day}`}
              className="birthday-chip"
              type="button"
              onClick={() => {
                setExpanded(true)
                setMonth(item.birthday.month)
                setSelectedDay(item.birthday.day)
              }}
            >
              🎂 {item.name} · {formatBirthday(item.birthday)}
            </button>
          ))}
        </div>
      ) : null}

      {expanded ? (
        <Modal
          title="🎂 Birthdays"
          onClose={() => {
            setExpanded(false)
            setSelectedDay(null)
          }}
        >
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <button className="btn btn-ghost" type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              ‹
            </button>
            <p className="text-lg text-pink-100">
              {monthLabel(month)} {year}
            </p>
            <button className="btn btn-ghost" type="button" onClick={() => shiftMonth(1)} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="birthday-grid">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, index) => (
              <span key={`${label}-${index}`} className="birthday-dow">
                {label}
              </span>
            ))}
            {Array.from({ length: blanks }, (_, index) => (
              <span key={`blank-${index}`} />
            ))}
            {Array.from({ length: totalDays }, (_, index) => {
              const day = index + 1
              const marked = monthItems.some((item) => item.birthday.day === day)
              return (
                <button
                  key={day}
                  className={`birthday-day ${marked ? 'birthday-day-marked' : ''} ${selectedDay === day ? 'birthday-day-on' : ''}`}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                >
                  {day}
                </button>
              )
            })}
          </div>
          {selectedDay ? (
            <div className="mt-3 space-y-2">
              <p className="text-pink-100">
                {monthLabel(month)} {selectedDay}
              </p>
              {dayItems.length === 0 ? <p className="text-slate-500">No birthdays this day.</p> : null}
              {dayItems.map((item) => (
                <div key={`${item.name}-${item.memberId ?? item.name}`} className="flex items-center justify-between gap-2 rounded-lg bg-pink-500/10 px-3 py-2">
                  <span>
                    🎂 {item.name}
                    {item.birthday.unconfirmed ? ' (confirm date)' : ''}
                  </span>
                  {officerMode ? (
                    <button
                      className="btn btn-danger"
                      type="button"
                      onClick={() => {
                        if (item.memberId) onChangeBirthday?.(item.memberId, undefined)
                        else onRemoveBirthdayOnly?.(item.name)
                      }}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              ))}
              {officerMode ? (
                <div className="flex flex-wrap gap-2">
                  <select className="min-w-48 flex-1" value={pickedId} onChange={(event) => setPickedId(event.target.value)}>
                    <option value="">Add a player</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.discordName || member.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn btn-green"
                    type="button"
                    disabled={!pickedId}
                    onClick={() => {
                      const member = members.find((entry) => entry.id === pickedId)
                      if (member) assignBirthday(member)
                    }}
                  >
                    Save day
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        </Modal>
      ) : null}
    </section>
  )
}
