import { collectBirthdays, formatBirthday } from './birthdays'
import { displayDiscord, formatNumber, lowContributors, resolveDiscordId } from './calculations'
import { prestigeBadge, topGivers } from './prestige'
import type { ComputedMember, TrackerData } from './types'

export function mentionFor(member: ComputedMember, userMap: Record<string, string>): string {
  const id = resolveDiscordId(member, userMap)
  return id ? `<@${id}>` : displayDiscord(member)
}

export function buildDiscordReminder(data: TrackerData, roster: ComputedMember[]): string {
  const lows = lowContributors(roster)
  const lines = [
    '⚔️ **BERZ GANG THORIUM UPDATE** ⚔️',
    '',
    lows.length
      ? 'Low contributors owing **50+ Thorium**:'
      : 'No low contributors owing 50+ Thorium. Clan is caught up. 🔥',
    ...lows.map(
      (member) =>
        `${mentionFor(member, data.discordUserMap)} **OWES ${formatNumber(member.thoriumOwed)}**`,
    ),
    '',
    `Tracker: ${data.siteUrl}`,
    `Free daily Thorium (code BERZERKER): ${data.webshopUrl}`,
    '',
    '**THORIUM LEGENDS**',
    ...topGivers(roster, 5).map((member, index) => {
      const badge = prestigeBadge(member, data.season.seasonThoriumTarget, data.prestigeTiers)
      return `${index + 1}. ${displayDiscord(member)} — ${formatNumber(member.thoriumContributed)}${badge && badge.id !== 'done' ? ` · ${badge.label}` : ''}`
    }),
    '',
    '**TODAY\'S BIRTHDAYS**',
    ...todayBirthdayLines(data),
    '',
    '**THORIUM RULES**',
    `• ${data.season.thoriumPerDay} Thorium per day`,
    `• ${formatNumber(data.season.seasonThoriumTarget)} Thorium season target`,
    '• Stay current so Thorium Owed stays under 50',
    '• Members owing 50+ Thorium must catch up',
    '• Claim the free daily 100 Thorium on the webshop with code BERZERKER',
  ]
  return lines.join('\n')
}

function todayBirthdayLines(data: TrackerData, now = new Date()): string[] {
  const month = now.getMonth() + 1
  const day = now.getDate()
  const todays = collectBirthdays(data).filter((item) => item.birthday.month === month && item.birthday.day === day)
  if (!todays.length) return ['• None today']
  return todays.map((item) => `• 🎂 ${item.name} — ${formatBirthday(item.birthday)}${item.birthday.unconfirmed ? ' (confirm date)' : ''}`)
}
