import { normalizeName } from './matching'
import type { Birthday, BirthdayOnly, Member, TrackerData } from './types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatBirthday(birthday: Birthday): string {
  return `${MONTHS[birthday.month - 1] ?? birthday.month} ${birthday.day}`
}

const MONTH_LOOKUP: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
}

export function parseBirthdayInput(value: string): Birthday | null {
  const text = value.trim()
  if (!text) return null
  const named = text.match(/^([A-Za-z]+)\s+(\d{1,2})$/)
  if (named) {
    const month = MONTH_LOOKUP[named[1].toLowerCase()]
    const day = Number(named[2])
    if (month && day >= 1 && day <= 31) return { month, day }
    return null
  }
  const numeric = text.match(/^(\d{1,2})[/\-.](\d{1,2})$/)
  if (numeric) {
    const month = Number(numeric[1])
    const day = Number(numeric[2])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return { month, day }
  }
  return null
}

export function isBirthdayToday(birthday: Birthday | undefined, now = new Date()): boolean {
  if (!birthday) return false
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now)
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  const day = Number(parts.find((part) => part.type === 'day')?.value)
  return birthday.month === month && birthday.day === day
}

export interface BirthdayListItem {
  name: string
  birthday: Birthday
  source: 'roster' | 'birthdaysOnly'
  memberId?: string
  honorable?: boolean
}

export function collectBirthdays(data: TrackerData): BirthdayListItem[] {
  const items: BirthdayListItem[] = []
  for (const member of [...data.rosters.champions, ...data.rosters.academy]) {
    if (member.altOf) continue
    if (member.birthday) {
      items.push({
        name: member.name,
        birthday: member.birthday,
        source: 'roster',
        memberId: member.id,
      })
    }
  }
  for (const extra of data.birthdaysOnly ?? []) {
    items.push({
      name: extra.name,
      birthday: extra,
      source: 'birthdaysOnly',
      ...(extra.honorable ? { honorable: true } : {}),
    })
  }
  return items.sort((a, b) => a.birthday.month - b.birthday.month || a.birthday.day - b.birthday.day || a.name.localeCompare(b.name))
}

export function birthdaysForMonth(data: TrackerData, month: number): BirthdayListItem[] {
  return collectBirthdays(data).filter((item) => item.birthday.month === month)
}

export function upcomingBirthdayMonths(now = new Date()): [number, number] {
  const current = now.getMonth() + 1
  const next = current === 12 ? 1 : current + 1
  return [current, next]
}

export function monthLabel(month: number): string {
  return MONTHS[month - 1] ?? String(month)
}

export function findMemberByLooseName(members: Member[], name: string): Member | undefined {
  const needle = normalizeName(name)
  return members.find((member) => normalizeName(member.name) === needle || (member.aliases ?? []).some((alias) => normalizeName(alias) === needle))
}

export function upsertBirthdayOnly(list: BirthdayOnly[], entry: BirthdayOnly): BirthdayOnly[] {
  const next = [...list]
  const index = next.findIndex((item) => normalizeName(item.name) === normalizeName(entry.name))
  if (index >= 0) next[index] = { ...next[index], ...entry }
  else next.push(entry)
  return next
}
