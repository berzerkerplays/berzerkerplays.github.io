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

export function buildRosterUpdateMessage(data: TrackerData): string {
  const champions = data.rosters.champions.length
  const academy = data.rosters.academy.length
  return [
    '📋 **CHOZEN roster update**',
    `Champions: ${champions} · Academy: ${academy}`,
    `Season Thorium target: ${formatNumber(data.season.seasonThoriumTarget)}`,
    'Members who joined mid-season owe a prorated share of that goal.',
    `Tracker: ${data.siteUrl}`,
  ].join('\n')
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
