import { formatBirthday } from './birthdays'
import type { Birthday, Member } from './types'

export function cardHeaderName(member: Pick<Member, 'discordName' | 'name' | 'ingameName'>): string {
  return (member.discordName?.trim() || member.name?.trim() || member.ingameName?.trim() || 'Unknown').toUpperCase()
}

export function cardIngameName(member: Pick<Member, 'name' | 'ingameName'>): string {
  return (member.ingameName?.trim() || member.name?.trim() || 'PILOT').toUpperCase()
}

export function cardNumber(order: number): string {
  return String(Math.max(0, Math.floor(order) || 0)).padStart(2, '0')
}

export function cardBirthdayText(birthday: Birthday | undefined): string {
  return birthday ? formatBirthday(birthday) : 'none'
}

export function cardStreakLine(streak: number): string {
  const unit = streak === 1 ? 'season' : 'seasons'
  return `STREAK: 🔥 ${streak} ${unit} hitting the thorium minimum`
}
