import { formatBirthday } from './birthdays'
import type { Birthday, Member } from './types'

export function cardDiscordName(member: Pick<Member, 'discordName' | 'name' | 'ingameName'>): string {
  return member.discordName?.trim() || member.name?.trim() || member.ingameName?.trim() || 'Unknown'
}

export function cardIngameName(member: Pick<Member, 'name' | 'ingameName'>): string {
  return (member.ingameName?.trim() || member.name?.trim() || 'PILOT').toUpperCase()
}

export function cardTagName(member: Pick<Member, 'name' | 'ingameName'>): string {
  return `[BERZ] ${cardIngameName(member)}`
}

export function cardBirthdayText(birthday: Birthday | undefined): string {
  return birthday ? formatBirthday(birthday) : 'none'
}

export function cardStreakBadge(streak: number): string {
  return `🔥 ${streak} SEASON STREAK`
}
