import { useEffect, useState } from 'react'
import { cardPilotPlaceholder } from '../lib/cardLayout'
import { prospectInitials, resolveDiscordAvatar } from '../lib/discordAvatar'
import type { Member } from '../lib/types'

export function CardPhoto({
  member,
  size = 104,
  fill = false,
}: {
  member: Member
  size?: number
  fill?: boolean
}) {
  const [discordUrl, setDiscordUrl] = useState('')
  const [failedPhoto, setFailedPhoto] = useState('')
  const custom = member.cardPhoto && member.cardPhoto !== failedPhoto ? member.cardPhoto : ''
  const pilotPlaceholder = custom ? '' : cardPilotPlaceholder({ ...member, cardPhoto: custom })

  useEffect(() => {
    if (custom || pilotPlaceholder) return
    let cancelled = false
    resolveDiscordAvatar(member).then((next) => {
      if (!cancelled) setDiscordUrl(next)
    })
    return () => {
      cancelled = true
    }
  }, [custom, member, pilotPlaceholder])

  const src = custom || (!pilotPlaceholder ? discordUrl : '')
  return (
    <span className={fill ? 'card-photo-fill' : 'prospect-avatar'} style={fill ? undefined : { width: size, height: size }}>
      {src ? (
        <img src={src} alt="" crossOrigin="anonymous" onError={() => custom && setFailedPhoto(custom)} />
      ) : pilotPlaceholder ? (
        <span className="card-photo-pilot">
          <small>PILOT ID</small>
          <strong>{pilotPlaceholder}</strong>
        </span>
      ) : (
        <span>{prospectInitials(member)}</span>
      )}
    </span>
  )
}
