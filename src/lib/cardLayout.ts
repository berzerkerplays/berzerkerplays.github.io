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

export function cardDiscordLine(member: Pick<Member, 'discordName' | 'name' | 'ingameName' | 'rank'>): string {
  return `${cardDiscordName(member)} · ${member.rank || 'Member'}`
}

export function cardPilotLine(member: Pick<Member, 'pilotId'>): string {
  return member.pilotId?.trim() || 'none'
}

export function cardPilotPlaceholder(member: Pick<Member, 'cardPhoto' | 'pilotId'>): string {
  if (member.cardPhoto?.trim()) return ''
  return member.pilotId?.trim().toUpperCase() || ''
}

export function cardStreakBadge(streak: number): string {
  return `🔥 ${streak} SEASON STREAK`
}

const JOIN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export function formatCardJoinDate(iso: string | undefined): string {
  if (!iso) return 'none'
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day || month < 1 || month > 12) return 'none'
  return `${String(day).padStart(2, '0')}/${JOIN_MONTHS[month - 1]}/${year}`
}

export function cardJoinedLine(member: Pick<Member, 'joinDate'>): string {
  return formatCardJoinDate(member.joinDate)
}

export const CARD_RATIO_WIDTH = 5
export const CARD_RATIO_HEIGHT = 7
export const CARD_WIDTH = 630
export const CARD_HEIGHT = 882
export const CARD_IMAGE_MAX_RATIO = 0.4
