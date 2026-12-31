import { computeRoster, displayDiscord, formatNumber, resolveDiscordId, seasonClock } from './calculations'
import { buildDiscordReminder } from './discord'
import { buildSeasonRecap } from './seasons'
import type { FormerMember, Member, SeasonArchive, TrackerData } from './types'

export type DiscordMessageType = 'roster' | 'reminder' | 'welcome' | 'left' | 'season_recap'

export function mentionMember(member: Member, data: TrackerData): string {
  const id = resolveDiscordId(member, data.discordUserMap)
  return id ? `<@${id}>` : displayDiscord(member)
}

export function buildWelcomeMessage(data: TrackerData, member: Member, roster: 'champions' | 'academy'): string {
  const clan = roster === 'academy' ? 'CHOZEN ACADEMY' : 'CHOZEN'
  return [
    `👋 **Welcome to ${clan}**`,
    `${mentionMember(member, data)} joined as **${member.name}**.`,
    member.pilotId ? `Pilot ID: \`${member.pilotId}\`` : '',
    `Tracker: ${data.siteUrl}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildLeftMessage(data: TrackerData, member: FormerMember): string {
  return [
    '📤 **Member update**',
    `${mentionMember(member, data)} (${member.name}) is now a former member.`,
    `Reason: ${member.leaveReason}`,
    `Date: ${member.leaveDate}`,
    `Tracker: ${data.siteUrl}`,
  ].join('\n')
}

export function buildRosterUpdateMessage(data: TrackerData, now = new Date()): string {
  const clock = seasonClock(data.season, now)
  const roster = [
    ...computeRoster(data.rosters.champions, data.season, clock),
    ...computeRoster(data.rosters.academy, data.season, clock),
  ]
  const owing = roster.filter((member) => member.thoriumOwed > 0)
  const lines = [
    '📣 Clan Tracker Update',
    `🔍 View the tracker to make sure you are GREEN: ${data.siteUrl}`,
  ]
  if (data.webshopUrl?.trim()) {
    lines.push(`💰 Use the My.games link to get your Daily FREE Prizes: ${data.webshopUrl.trim()}`)
  }
  lines.push(
    `⚠️ Thorium Rules: Contribute ${formatNumber(data.season.seasonThoriumTarget)} Thorium a season. Mid-season joins owe a prorated share.`,
    '',
    owing.length ? 'The following members owe Thorium:' : 'Everyone is green.',
    ...owing.map((member) => `${mentionMember(member, data)} OWES ${formatNumber(member.thoriumOwed)}`),
  )
  return lines.join('\n')
}

export function buildDiscordPayload(
  type: DiscordMessageType,
  data: TrackerData,
  extras?: { member?: Member; former?: FormerMember; archive?: SeasonArchive; roster?: 'champions' | 'academy' },
): { channel: 'update' | 'history'; message: string } {
  if (type === 'season_recap') {
    if (!extras?.archive) throw new Error('Season recap needs an archive snapshot')
    return { channel: 'history', message: buildSeasonRecap(extras.archive, data.siteUrl) }
  }
  if (type === 'welcome' && extras?.member) {
    return { channel: 'update', message: buildWelcomeMessage(data, extras.member, extras.roster ?? 'champions') }
  }
  if (type === 'left' && extras?.former) {
    return { channel: 'update', message: buildLeftMessage(data, extras.former) }
  }
  if (type === 'reminder') {
    const clock = seasonClock(data.season)
    return { channel: 'update', message: buildDiscordReminder(data, computeRoster(data.rosters.champions, data.season, clock)) }
  }
  return { channel: 'update', message: buildRosterUpdateMessage(data) }
}
