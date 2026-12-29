import { useEffect, useState } from 'react'
import { prospectInitials, resolveDiscordAvatar } from '../lib/discordAvatar'
import type { Member } from '../lib/types'

export function DiscordAvatar({ member, size = 40, interactive = true }: { member: Member; size?: number; interactive?: boolean }) {
  const [url, setUrl] = useState(member.discordAvatarUrl || '')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    resolveDiscordAvatar(member).then((next) => {
      if (!cancelled) setUrl(next)
    })
    return () => {
      cancelled = true
    }
  }, [member])

  const label = member.discordName || member.name
  return (
    <>
      {interactive ? (
        <button
          className="prospect-avatar"
          type="button"
          style={{ width: size, height: size }}
          onClick={() => setOpen(true)}
          aria-label={`Open ${label} avatar`}
        >
          {url ? <img src={url} alt="" /> : <span>{prospectInitials(member)}</span>}
        </button>
      ) : (
        <span className="prospect-avatar" style={{ width: size, height: size }}>
          {url ? <img src={url} alt="" /> : <span>{prospectInitials(member)}</span>}
        </span>
      )}
      {open ? (
        <div className="avatar-lightbox" onClick={() => setOpen(false)}>
          <div className="avatar-lightbox-card" onClick={(event) => event.stopPropagation()}>
            {url ? <img src={url} alt={label} /> : <span>{prospectInitials(member)}</span>}
            <p>{label}</p>
            <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
