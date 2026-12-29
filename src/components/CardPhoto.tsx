import { useEffect, useState } from 'react'
import { prospectInitials, resolveDiscordAvatar } from '../lib/discordAvatar'
import type { Member } from '../lib/types'

export function CardPhoto({ member, size = 104 }: { member: Member; size?: number }) {
  const [discordUrl, setDiscordUrl] = useState('')
  const [failedPhoto, setFailedPhoto] = useState('')

  useEffect(() => {
    let cancelled = false
    resolveDiscordAvatar(member).then((next) => {
      if (!cancelled) setDiscordUrl(next)
    })
    return () => {
      cancelled = true
    }
  }, [member])

  const custom = member.cardPhoto && member.cardPhoto !== failedPhoto ? member.cardPhoto : ''
  const src = custom || discordUrl
  return (
    <span className="prospect-avatar" style={{ width: size, height: size }}>
      {src ? <img src={src} alt="" onError={() => custom && setFailedPhoto(custom)} /> : <span>{prospectInitials(member)}</span>}
    </span>
  )
}
