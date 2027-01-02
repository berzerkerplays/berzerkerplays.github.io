import { computeRoster, displayDiscord, formatNumber, resolveDiscordId, seasonClock } from './calculations'
import { buildDiscordReminder } from './discord'
import { DISCORD_EMOJIS } from './discordEmojis'
import { buildSeasonRecap } from './seasons'
import type { FormerMember, Member, RosterKey, SeasonArchive, TrackerData } from './types'

export type DiscordMessageType = 'roster' | 'reminder' | 'welcome' | 'left' | 'season_recap'
export type DiscordChannel = 'update' | 'academy' | 'history'

export function clanDisplayName(roster: RosterKey): string {
  return roster === 'academy' ? 'CHOZEN ACADEMY' : 'CHAMPIONS'
}

export function discordChannelForRoster(roster: RosterKey): DiscordChannel {
  return roster === 'academy' ? 'academy' : 'update'
}

export function mentionMember(member: Member, data: TrackerData): string {
  const id = resolveDiscordId(member, data.discordUserMap)
  return id ? `<@${id}>` : displayDiscord(member)
}

export function discordLink(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  return trimmed.startsWith('<') && trimmed.endsWith('>') ? trimmed : `<${trimmed}>`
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

export function buildRosterUpdateMessage(data: TrackerData, rosterKey: RosterKey = 'champions', now = new Date()): string {
  const clock = seasonClock(data.season, now)
  const roster = computeRoster(data.rosters[rosterKey], data.season, clock)
  const owing = roster.filter((member) => member.thoriumOwed > 0)
  const clan = clanDisplayName(rosterKey)
  const e = DISCORD_EMOJIS
  const lines = [
    `${e.celebrate} Hey BERZ GANG! ${e.berzerker}`,
    `${e.thoriumSpin} **${clan} Tracker Update** ${e.darkmatter}`,
    `${e.crown} ${clan}: **${roster.length}** member${roster.length === 1 ? '' : 's'}`,
    '',
    `${e.arrowRed} Check you're GREEN: ${discordLink(data.siteUrl)}`,
  ]
  if (data.webshopUrl?.trim()) {
    lines.push(`${e.moneyBag} Daily FREE prizes: ${discordLink(data.webshopUrl)}`)
  }
  lines.push(
    `${e.thorium} Season goal: **${formatNumber(data.season.seasonThoriumTarget)}** (prorated for mid-season joins)`,
    '',
  )
  if (owing.length) {
    lines.push(
      `${e.alert} **Owes Thorium:** ${e.thorium}`,
      ...owing.map((member) => `${mentionMember(member, data)} - ${formatNumber(member.thoriumOwed)}`),
    )
  } else {
    lines.push(`${e.greenFire} Everyone is GREEN! ${e.trophy}`)
  }
  lines.push('', `Let's get it BERZ GANG ${e.trophy}${e.rainbowHeart}`)
  return lines.join('\n')
}

export function buildDiscordPayload(
  type: DiscordMessageType,
  data: TrackerData,
  extras?: { member?: Member; former?: FormerMember; archive?: SeasonArchive; roster?: RosterKey },
): { channel: DiscordChannel; message: string } {
  const roster = extras?.roster ?? 'champions'
  if (type === 'season_recap') {
    if (!extras?.archive) throw new Error('Season recap needs an archive snapshot')
    return { channel: 'history', message: buildSeasonRecap(extras.archive, data.siteUrl) }
  }
  if (type === 'welcome' && extras?.member) {
    return { channel: discordChannelForRoster(roster), message: buildWelcomeMessage(data, extras.member, roster) }
  }
  if (type === 'left' && extras?.former) {
    return { channel: 'update', message: buildLeftMessage(data, extras.former) }
  }
  if (type === 'reminder') {
    const clock = seasonClock(data.season)
    return {
      channel: discordChannelForRoster(roster),
      message: buildDiscordReminder(data, computeRoster(data.rosters[roster], data.season, clock)),
    }
  }
  return { channel: discordChannelForRoster(roster), message: buildRosterUpdateMessage(data, roster) }
}
