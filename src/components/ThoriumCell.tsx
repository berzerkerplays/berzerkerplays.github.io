import { useState } from 'react'
import { formatNumber } from '../lib/calculations'
import { prestigeBadge, type PrestigeBadge } from '../lib/prestige'
import { currentAdjustment, currentInGameThorium } from '../lib/thorium'
import type { ComputedMember, PrestigeTiers } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  member: ComputedMember
  seasonTarget: number
  tiers?: PrestigeTiers
}

function owedTone(owed: number): string {
  if (owed > 700) return 'pill-red'
  if (owed > 300) return 'pill-orange'
  return 'pill-yellow'
}

export function PrestigePill({ badge }: { badge: PrestigeBadge }) {
  return <span className={`thorium-pill ${badge.className}`}>{badge.label}</span>
}

export function ThoriumCell({ member, seasonTarget, tiers }: Props) {
  const [open, setOpen] = useState(false)
  const inGame = currentInGameThorium(member)
  const adjustment = currentAdjustment(member)
  const progress = seasonTarget > 0 ? Math.min(100, Math.max(0, (member.thoriumContributed / seasonTarget) * 100)) : 0
  const badge = prestigeBadge(member, seasonTarget, tiers)
  const breakdown = [
    `In-game Thorium: ${formatNumber(inGame)}`,
    `Adjustment / carryover: ${formatNumber(adjustment)}`,
    `Contributed total: ${formatNumber(member.thoriumContributed)}`,
    `Season target: ${formatNumber(seasonTarget)}`,
    `Owed: ${formatNumber(member.thoriumOwed)}`,
    badge ? `Prestige: ${badge.label}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <div
      className="thorium-cell"
      title={breakdown}
      onClick={() => setOpen((value) => !value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          setOpen((value) => !value)
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="thorium-main">
        <span className={`thorium-amount font-mono-num tone-${member.thoriumTone}`}>
          {formatNumber(member.thoriumContributed)} <ThoriumIcon />
        </span>
        {badge ? (
          <PrestigePill badge={badge} />
        ) : (
          <span className={`thorium-pill ${owedTone(member.thoriumOwed)}`}>Owes {formatNumber(member.thoriumOwed)}</span>
        )}
      </div>
      <div className="thorium-bar" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="thorium-progress font-mono-num">
        <span className="thorium-amount">
          {formatNumber(member.thoriumContributed)} / {formatNumber(seasonTarget)} <ThoriumIcon />
        </span>
      </p>
      {open && <pre className="thorium-breakdown">{breakdown}</pre>}
    </div>
  )
}
