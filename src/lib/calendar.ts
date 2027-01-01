import { collectBirthdays, formatBirthday } from './birthdays'
import { resolvedSeasonEnd, seasonEndInstant } from './calculations'
import type { CalendarEvent, CalendarEventType, TrackerData } from './types'

export const DEFAULT_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'clan-meeting',
    title: 'Clan Meeting Trophy Count!',
    type: 'meeting',
    repeat: 'weekly',
    weekdays: [3, 5],
    time: '15:10',
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'officer-meeting',
    title: 'Officer Meeting',
    type: 'officer',
    repeat: 'weekly',
    weekdays: [5],
    time: '16:00',
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'livestream-extermination',
    title: 'BERZ Livestream Extermination',
    type: 'livestream',
    repeat: 'weekly',
    weekdays: [3],
    time: '18:00',
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'livestream',
    title: 'BERZ Livestream',
    type: 'livestream',
    repeat: 'weekly',
    weekdays: [6],
    time: '08:00',
    timeZone: 'America/Los_Angeles',
  },
]

export const EVENT_META: Record<CalendarEventType, { label: string; icon: string; className: string }> = {
  meeting: { label: 'Meeting', icon: '🏆', className: 'cal-meeting' },
  officer: { label: 'Officer', icon: '🛡️', className: 'cal-officer' },
  livestream: { label: 'Livestream', icon: '📺', className: 'cal-livestream' },
  birthday: { label: 'Birthday', icon: '🎂', className: 'cal-birthday' },
  season: { label: 'Season', icon: '🏁', className: 'cal-season' },
  other: { label: 'Event', icon: '📌', className: 'cal-other' },
}

export interface CalendarOccurrence {
  id: string
  sourceId: string
  title: string
  type: CalendarEventType
  start: Date
  allDay?: boolean
  memberId?: string
  birthdayName?: string
  tag?: string
  event?: CalendarEvent
}

export function calendarEvents(data: TrackerData): CalendarEvent[] {
  return data.calendar?.events?.length ? data.calendar.events : DEFAULT_CALENDAR_EVENTS
}

export function zonedTimeToUtc(dateIso: string, time: string, timeZone: string): Date {
  const [year, month, day] = dateIso.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  const desired = Date.UTC(year, month - 1, day, hour, minute)
  let instant = desired
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map((part) => [part.type, part.value]))
    const shown = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute))
    instant += desired - shown
  }
  return new Date(instant)
}

function isoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function formatOccurrenceWhen(occurrence: CalendarOccurrence): string {
  if (occurrence.allDay) {
    return occurrence.start.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  }
  const local = occurrence.start.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const pt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: '2-digit',
  }).format(occurrence.start)
  return `${local} (${pt} PT)`
}

export function occurrencesBetween(data: TrackerData, from: Date, to: Date): CalendarOccurrence[] {
  const items: CalendarOccurrence[] = []
  const startDay = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const endDay = new Date(to.getFullYear(), to.getMonth(), to.getDate())

  for (const event of calendarEvents(data)) {
    if (event.repeat === 'once' && event.date) {
      const start = zonedTimeToUtc(event.date, event.time || '00:00', event.timeZone || 'America/Los_Angeles')
      if (start >= from && start <= to) {
        items.push({ id: `${event.id}-${event.date}`, sourceId: event.id, title: event.title, type: event.type, start, event })
      }
      continue
    }
    if (event.repeat === 'weekly') {
      for (let day = new Date(startDay); day <= endDay; day = addDays(day, 1)) {
        if (!(event.weekdays ?? []).includes(day.getDay())) continue
        const start = zonedTimeToUtc(isoDate(day), event.time || '00:00', event.timeZone || 'America/Los_Angeles')
        if (start >= from && start <= to) {
          items.push({
            id: `${event.id}-${isoDate(day)}`,
            sourceId: event.id,
            title: event.title,
            type: event.type,
            start,
            event,
          })
        }
      }
    }
  }

  const roster = [...data.rosters.champions, ...data.rosters.academy]
  for (const birthday of collectBirthdays(data)) {
    const member = birthday.memberId ? roster.find((entry) => entry.id === birthday.memberId) : undefined
    const label = member?.discordName || birthday.name
    for (let year = from.getFullYear(); year <= to.getFullYear(); year += 1) {
      const start = new Date(year, birthday.birthday.month - 1, birthday.birthday.day)
      if (start >= startDay && start <= endDay) {
        items.push({
          id: `birthday-${birthday.memberId ?? birthday.name}-${year}`,
          sourceId: birthday.memberId ?? birthday.name,
          title: `${label} · ${formatBirthday(birthday.birthday)}`,
          type: 'birthday',
          start,
          allDay: true,
          memberId: birthday.memberId,
          birthdayName: birthday.name,
          ...(birthday.honorable ? { tag: 'Honorable Member' } : {}),
        })
      }
    }
  }

  const seasonEnd = new Date(seasonEndInstant(resolvedSeasonEnd(data.season)))
  if (seasonEnd >= from && seasonEnd <= to) {
    items.push({
      id: `season-end-${resolvedSeasonEnd(data.season)}`,
      sourceId: 'season-end',
      title: 'Season Ends',
      type: 'season',
      start: seasonEnd,
    })
  }

  return items.sort((a, b) => a.start.getTime() - b.start.getTime() || a.title.localeCompare(b.title))
}

export function upcomingOccurrences(data: TrackerData, now = new Date(), days = 14): CalendarOccurrence[] {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const to = addDays(from, days)
  to.setHours(23, 59, 59, 999)
  return occurrencesBetween(data, from, to).filter((item) => (item.allDay ? item.start >= from : item.start >= now))
}

export function occurrencesOnDay(data: TrackerData, year: number, month: number, day: number): CalendarOccurrence[] {
  const from = new Date(year, month - 1, day)
  const to = new Date(year, month - 1, day, 23, 59, 59, 999)
  return occurrencesBetween(data, from, to)
}

export function occurrencesInWeek(data: TrackerData, year: number, month: number, day: number): CalendarOccurrence[] {
  const selected = new Date(year, month - 1, day)
  const from = new Date(selected)
  from.setDate(selected.getDate() - selected.getDay())
  from.setHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setDate(from.getDate() + 6)
  to.setHours(23, 59, 59, 999)
  return occurrencesBetween(data, from, to)
}

export function occurrencesInMonth(data: TrackerData, year: number, month: number): CalendarOccurrence[] {
  const from = new Date(year, month - 1, 1)
  const to = new Date(year, month, 0, 23, 59, 59, 999)
  return occurrencesBetween(data, from, to)
}
