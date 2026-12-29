import type { TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
}

export function ClanHub({ data }: Props) {
  const links = [
    { label: 'MY.GAMES', href: data.webshopUrl },
    { label: 'YouTube', href: data.youtubeUrl || 'https://youtube.com/@berzerkerplayswr' },
    { label: 'Discord', href: data.discordInvite || '' },
  ].filter((link) => link.href)

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link) => (
        <a key={link.label} className="btn btn-ghost" href={link.href} target="_blank" rel="noreferrer">
          {link.label}
        </a>
      ))}
    </div>
  )
}
