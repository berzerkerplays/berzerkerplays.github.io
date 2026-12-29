import { useMemo, useState } from 'react'
import { formatBirthday, monthLabel } from '../lib/birthdays'
import {
  EVENT_META,
  formatOccurrenceWhen,
  occurrencesOnDay,
  upcomingOccurrences,
  type CalendarOccurrence,
} from '../lib/calendar'
import type { CalendarEvent, CalendarEventType, Member, TrackerData } from '../lib/types'
import { Modal } from './Modal'

interface Props {
  data: TrackerData
  officerMode?: boolean
  onChangeBirthday?: (memberId: string, birthday: { month: number; day: number } | undefined) => void
  onChangeBirthdayOnly?: (name: string, birthday: { month: number; day: number } | undefined) => void
  onChangeEvents?: (events: CalendarEvent[]) => void
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TYPES: CalendarEventType[] = ['meeting', 'officer', 'livestream', 'other']

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function emptyEvent(): CalendarEvent {
  return {
    id: `event-${Date.now()}`,
    title: '',
    type: 'meeting',
    repeat: 'weekly',
    weekdays: [3],
    date: new Date().toISOString().slice(0, 10),
    time: '15:00',
    timeZone: 'America/Los_Angeles',
  }
}

function MonthDayPicker({
  month,
  day,
  onMonth,
  onDay,
}: {
  month: number
  day: number
  onMonth: (month: number) => void
  onDay: (day: number) => void
}) {
  const maxDay = daysInMonth(2024, month)
  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="text-sm text-slate-300">
        Month
        <select className="mt-1 w-full text-lg" value={month} onChange={(event) => onMonth(Number(event.target.value))}>
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {monthLabel(index + 1)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-slate-300">
        Day
        <select className="mt-1 w-full text-lg" value={Math.min(day, maxDay)} onChange={(event) => onDay(Number(event.target.value))}>
          {Array.from({ length: maxDay }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

function EventForm({
  value,
  onChange,
}: {
  value: CalendarEvent
  onChange: (next: CalendarEvent) => void
}) {
  return (
    <div className="space-y-3">
      <label className="block text-sm text-slate-300">
        Title
        <input className="mt-1 w-full text-lg" value={value.title} onChange={(event) => onChange({ ...value, title: event.target.value })} />
      </label>
      <label className="block text-sm text-slate-300">
        Type
        <select className="mt-1 w-full text-lg" value={value.type} onChange={(event) => onChange({ ...value, type: event.target.value as CalendarEventType })}>
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {EVENT_META[type].icon} {EVENT_META[type].label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-slate-300">
        Repeat
        <select
          className="mt-1 w-full text-lg"
          value={value.repeat}
          onChange={(event) => onChange({ ...value, repeat: event.target.value as CalendarEvent['repeat'] })}
        >
          <option value="weekly">Every week</option>
          <option value="once">One time</option>
        </select>
      </label>
      {value.repeat === 'weekly' ? (
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((label, index) => {
            const on = (value.weekdays ?? []).includes(index)
            return (
              <button
                key={label}
                className={`btn ${on ? 'btn-cyan' : 'btn-ghost'}`}
                type="button"
                onClick={() => {
                  const current = value.weekdays ?? []
                  onChange({
                    ...value,
                    weekdays: on ? current.filter((day) => day !== index) : [...current, index].sort(),
                  })
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      ) : (
        <label className="block text-sm text-slate-300">
          Date
          <input className="mt-1 w-full text-lg" type="date" value={value.date ?? ''} onChange={(event) => onChange({ ...value, date: event.target.value })} />
        </label>
      )}
      <label className="block text-sm text-slate-300">
        Time (PT)
        <input className="mt-1 w-full text-lg" type="time" value={value.time} onChange={(event) => onChange({ ...value, time: event.target.value })} />
      </label>
    </div>
  )
}

export function CalendarPanel({ data, officerMode = false, onChangeBirthday, onChangeBirthdayOnly, onChangeEvents }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [birthdaysOnly, setBirthdaysOnly] = useState(false)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [addBirthday, setAddBirthday] = useState(false)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Member | null>(null)
  const [editBirthday, setEditBirthday] = useState<CalendarOccurrence | null>(null)
  const [removeBirthday, setRemoveBirthday] = useState<CalendarOccurrence | null>(null)
  const [pickMonth, setPickMonth] = useState(() => new Date().getMonth() + 1)
  const [pickDay, setPickDay] = useState(() => new Date().getDate())
  const [eventDraft, setEventDraft] = useState<CalendarEvent | null>(null)
  const [removeEvent, setRemoveEvent] = useState<CalendarEvent | null>(null)

  const members = [...data.rosters.champions, ...data.rosters.academy].filter((member) => !member.altOf)
  const events = data.calendar?.events ?? []
  const [now] = useState(() => new Date())
  const upcoming = useMemo(() => {
    const rows = upcomingOccurrences(data, now, 14)
    return birthdaysOnly ? rows.filter((item) => item.type === 'birthday') : rows
  }, [data, birthdaysOnly, now])
  const blanks = new Date(year, month - 1, 1).getDay()
  const totalDays = daysInMonth(year, month)
  const dayItems = selectedDay
    ? occurrencesOnDay(data, year, month, selectedDay).filter((item) => (birthdaysOnly ? item.type === 'birthday' : true))
    : []
  const visibleMembers = members.filter((member) => {
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    return [member.discordName, member.name, member.pilotId].some((value) => value.toLowerCase().includes(needle))
  })

  function shiftMonth(delta: number) {
    const next = new Date(year, month - 1 + delta, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth() + 1)
    setSelectedDay(null)
  }

  function saveBirthday(item: CalendarOccurrence, birthday: { month: number; day: number } | undefined) {
    if (item.memberId) onChangeBirthday?.(item.memberId, birthday)
    else if (item.birthdayName) onChangeBirthdayOnly?.(item.birthdayName, birthday)
  }

  function saveEvent(next: CalendarEvent) {
    const list = events.some((event) => event.id === next.id) ? events.map((event) => (event.id === next.id ? next : event)) : [...events, next]
    onChangeEvents?.(list)
    setEventDraft(null)
  }

  function occurrenceRow(item: CalendarOccurrence) {
    const meta = EVENT_META[item.type]
    const source = item.event
    return (
      <div key={item.id} className={`calendar-row ${meta.className}`}>
        <div>
          <p className="font-bold">
            {meta.icon} {item.title}
          </p>
          <p className="text-sm text-slate-300">{formatOccurrenceWhen(item)}</p>
        </div>
        {officerMode && item.type === 'birthday' ? (
          <span className="birthday-actions">
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setEditBirthday(item)
                setPickMonth(item.start.getMonth() + 1)
                setPickDay(item.start.getDate())
              }}
            >
              Edit
            </button>
            <button className="btn btn-danger" type="button" onClick={() => setRemoveBirthday(item)}>
              Remove
            </button>
          </span>
        ) : null}
        {officerMode && source ? (
          <span className="birthday-actions">
            <button className="btn btn-ghost" type="button" onClick={() => setEventDraft({ ...source })}>
              Edit
            </button>
            <button className="btn btn-danger" type="button" onClick={() => setRemoveEvent(source)}>
              Remove
            </button>
          </span>
        ) : null}
      </div>
    )
  }

  return (
    <section className="panel rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-sm tracking-[0.18em] text-slate-300">CALENDAR</h2>
        <div className="flex flex-wrap gap-2">
          <button className={`btn ${birthdaysOnly ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setBirthdaysOnly((value) => !value)}>
            Birthdays
          </button>
          {officerMode ? (
            <>
              <button className="btn btn-green" type="button" onClick={() => setEventDraft(emptyEvent())}>
                + Add Event
              </button>
              <button
                className="btn btn-green"
                type="button"
                onClick={() => {
                  setAddBirthday(true)
                  setQuery('')
                  setPicked(null)
                }}
              >
                + Add Birthday
              </button>
            </>
          ) : null}
          <button className="btn btn-ghost" type="button" onClick={() => setExpanded(true)}>
            Month
          </button>
        </div>
      </div>

      <div className="calendar-legend mt-3">
        {(['meeting', 'officer', 'livestream', 'birthday', 'season'] as CalendarEventType[]).map((type) => (
          <span key={type} className={`calendar-legend-item ${EVENT_META[type].className}`}>
            {EVENT_META[type].icon} {EVENT_META[type].label}
          </span>
        ))}
      </div>

      {!expanded ? (
        <div className="calendar-strip mt-3">
          {upcoming.length === 0 ? <p className="text-slate-500">{birthdaysOnly ? 'No birthdays in the next two weeks.' : 'No events in the next two weeks.'}</p> : null}
          {upcoming.map((item) => occurrenceRow(item))}
        </div>
      ) : null}

      {expanded ? (
        <Modal
          title="CALENDAR"
          onClose={() => {
            setExpanded(false)
            setSelectedDay(null)
          }}
        >
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              <button className={`btn ${birthdaysOnly ? 'btn-cyan' : 'btn-ghost'}`} type="button" onClick={() => setBirthdaysOnly((value) => !value)}>
                Birthdays
              </button>
              {officerMode ? (
                <>
                  <button className="btn btn-green" type="button" onClick={() => setEventDraft(emptyEvent())}>
                    + Add Event
                  </button>
                  <button className="btn btn-green" type="button" onClick={() => setAddBirthday(true)}>
                    + Add Birthday
                  </button>
                </>
              ) : null}
            </div>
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
                const marks = occurrencesOnDay(data, year, month, day).filter((item) => (birthdaysOnly ? item.type === 'birthday' : true))
                return (
                  <button
                    key={day}
                    className={`birthday-day ${marks.length ? 'birthday-day-marked' : ''} ${selectedDay === day ? 'birthday-day-on' : ''}`}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                  >
                    <span>{day}</span>
                    {marks.length ? <span className="calendar-dots">{marks.slice(0, 3).map((item) => EVENT_META[item.type].icon).join('')}</span> : null}
                  </button>
                )
              })}
            </div>
            {selectedDay ? (
              <div className="mt-3 space-y-2">
                <p className="text-pink-100">
                  {monthLabel(month)} {selectedDay}
                </p>
                {dayItems.length === 0 ? <p className="text-slate-500">Nothing on this day.</p> : null}
                {dayItems.map((item) => occurrenceRow(item))}
              </div>
            ) : (
              <p className="mt-3 text-slate-400">Tap a day to see its events.</p>
            )}
          </div>
        </Modal>
      ) : null}

      {officerMode && addBirthday ? (
        <Modal title="+ Add Birthday" onClose={() => setAddBirthday(false)}>
          {picked ? (
            <div className="space-y-3">
              <p className="text-xl">{picked.discordName || picked.name}</p>
              <MonthDayPicker month={pickMonth} day={pickDay} onMonth={setPickMonth} onDay={setPickDay} />
              <button
                className="btn btn-green btn-big"
                type="button"
                onClick={() => {
                  onChangeBirthday?.(picked.id, { month: pickMonth, day: Math.min(pickDay, daysInMonth(2024, pickMonth)) })
                  setAddBirthday(false)
                  setPicked(null)
                }}
              >
                Save birthday
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <input className="w-full text-lg" value={query} placeholder="Type a name" onChange={(event) => setQuery(event.target.value)} />
              <div className="max-h-80 space-y-2 overflow-auto">
                {visibleMembers.map((member) => (
                  <button
                    key={member.id}
                    className="flex w-full items-center justify-between rounded-xl bg-black/25 px-4 py-3 text-left text-lg"
                    type="button"
                    onClick={() => {
                      setPicked(member)
                      if (member.birthday) {
                        setPickMonth(member.birthday.month)
                        setPickDay(member.birthday.day)
                      }
                    }}
                  >
                    <span>{member.discordName || member.name}</span>
                    <span className="text-sm text-slate-400">{member.birthday ? formatBirthday(member.birthday) : 'No birthday'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Modal>
      ) : null}

      {officerMode && editBirthday ? (
        <Modal title="Edit birthday" onClose={() => setEditBirthday(null)}>
          <div className="space-y-3">
            <p className="text-xl">{editBirthday.title}</p>
            <MonthDayPicker month={pickMonth} day={pickDay} onMonth={setPickMonth} onDay={setPickDay} />
            <button
              className="btn btn-green btn-big"
              type="button"
              onClick={() => {
                saveBirthday(editBirthday, { month: pickMonth, day: Math.min(pickDay, daysInMonth(2024, pickMonth)) })
                setEditBirthday(null)
              }}
            >
              Save birthday
            </button>
          </div>
        </Modal>
      ) : null}

      {officerMode && removeBirthday ? (
        <Modal title="Remove birthday" onClose={() => setRemoveBirthday(null)}>
          <div className="space-y-3">
            <p className="text-xl">Remove this birthday?</p>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn btn-danger btn-big"
                type="button"
                onClick={() => {
                  saveBirthday(removeBirthday, undefined)
                  setRemoveBirthday(null)
                }}
              >
                Yes, remove
              </button>
              <button className="btn btn-ghost btn-big" type="button" onClick={() => setRemoveBirthday(null)}>
                No
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {officerMode && eventDraft ? (
        <Modal title={events.some((event) => event.id === eventDraft.id) ? 'Edit event' : '+ Add Event'} onClose={() => setEventDraft(null)}>
          <div className="space-y-3">
            <EventForm value={eventDraft} onChange={setEventDraft} />
            <button
              className="btn btn-green btn-big"
              type="button"
              disabled={!eventDraft.title.trim() || (eventDraft.repeat === 'weekly' && !(eventDraft.weekdays ?? []).length)}
              onClick={() => saveEvent({ ...eventDraft, title: eventDraft.title.trim() })}
            >
              Save event
            </button>
          </div>
        </Modal>
      ) : null}

      {officerMode && removeEvent ? (
        <Modal title="Remove event" onClose={() => setRemoveEvent(null)}>
          <div className="space-y-3">
            <p className="text-xl">Remove {removeEvent.title}?</p>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn btn-danger btn-big"
                type="button"
                onClick={() => {
                  onChangeEvents?.(events.filter((event) => event.id !== removeEvent.id))
                  setRemoveEvent(null)
                }}
              >
                Yes, remove
              </button>
              <button className="btn btn-ghost btn-big" type="button" onClick={() => setRemoveEvent(null)}>
                No
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </section>
  )
}
