import { isBirthdayToday } from '../lib/birthdays'
import { memberDisplayName } from '../lib/calculations'
import type { Member } from '../lib/types'

function stackedIngameName(member: Pick<Member, 'discordName' | 'name' | 'ingameName'>): string {
  const discord = member.discordName?.trim() || ''
  const ingame = member.ingameName?.trim() || member.name?.trim() || ''
  if (!ingame || ingame === discord) return ''
  return ingame
}

export function StackedName({
  member,
  showBirthday = true,
}: {
  member: Pick<Member, 'discordName' | 'name' | 'ingameName' | 'birthday'>
  showBirthday?: boolean
}) {
  const discord = member.discordName?.trim() || ''
  const ingame = stackedIngameName(member)
  const full = [discord || memberDisplayName(member), ingame].filter(Boolean).join(' · ')
  return (
    <span className="stacked-name" title={full}>
      <span className="stacked-name-line">
        <span className="stacked-name-discord">{discord || <span className="italic text-slate-400">{memberDisplayName(member)}</span>}</span>
        {showBirthday && isBirthdayToday(member.birthday) ? <span className="birthday-today-badge">🥳🎂</span> : null}
      </span>
      {ingame ? <span className="stacked-name-ingame">{ingame}</span> : null}
    </span>
  )
}
