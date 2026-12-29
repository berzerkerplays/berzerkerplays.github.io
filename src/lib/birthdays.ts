import { normalizeName } from './matching'
import type { Birthday, BirthdayOnly, Member, TrackerData } from './types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatBirthday(birthday: Birthday): string {
  return `${MONTHS[birthday.month - 1] ?? birthday.month} ${birthday.day}`
}

export function isBirthdayToday(birthday: Birthday | undefined, now = new Date()): boolean {
  if (!birthday) return false
  return birthday.month === now.getMonth() + 1 && birthday.day === now.getDate()
}

export interface BirthdayListItem {
  name: string
  birthday: Birthday
  source: 'roster' | 'birthdaysOnly'
}

export function collectBirthdays(data: TrackerData): BirthdayListItem[] {
  const items: BirthdayListItem[] = []
  for (const member of [...data.rosters.champions, ...data.rosters.academy]) {
    if (member.altOf) continue
    if (member.birthday) items.push({ name: member.name, birthday: member.birthday, source: 'roster' })
  }
  for (const extra of data.birthdaysOnly ?? []) {
    items.push({ name: extra.name, birthday: extra, source: 'birthdaysOnly' })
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
