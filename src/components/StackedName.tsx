import { isBirthdayToday } from '../lib/birthdays'
import { memberDisplayName } from '../lib/calculations'
import { findTitle } from '../lib/titles'
import type { Member } from '../lib/types'

function stackedPlayerName(member: Pick<Member, 'discordName' | 'name' | 'ingameName'>): string {
  return member.ingameName?.trim() || member.name?.trim() || member.discordName?.trim() || memberDisplayName(member)
}

function stackedDiscordName(member: Pick<Member, 'discordName' | 'name' | 'ingameName'>): string {
  const discord = member.discordName?.trim() || ''
  const player = stackedPlayerName(member)
  if (!discord || discord === player) return ''
  return discord
}

export function StackedName({
  member,
  showBirthday = true,
}: {
  member: Pick<Member, 'discordName' | 'name' | 'ingameName' | 'birthday' | 'title'>
  showBirthday?: boolean
}) {
  const player = stackedPlayerName(member)
  const discord = stackedDiscordName(member)
  const title = findTitle(member.title)
  const full = [player, discord, title?.name].filter(Boolean).join(' · ')
  return (
    <span className="stacked-name" title={full}>
      <span className="stacked-name-line">
        <span className="stacked-name-player">{player}</span>
        {title?.icon ? <img className="stacked-name-title" src={title.icon} alt={title.name} title={title.name} /> : null}
        {showBirthday && isBirthdayToday(member.birthday) ? <span className="birthday-today-badge">🥳🎂</span> : null}
      </span>
      {discord ? <span className="stacked-name-discord">{discord}</span> : null}
    </span>
  )
}
