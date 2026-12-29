import { useState } from 'react'
import { formatNumber } from '../lib/calculations'
import { currentAdjustment, currentInGameThorium } from '../lib/thorium'
import type { ComputedMember } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  member: ComputedMember
  seasonTarget: number
}

function owedTone(owed: number): string {
  if (owed > 700) return 'pill-red'
  if (owed > 300) return 'pill-orange'
  return 'pill-yellow'
}

export function ThoriumCell({ member, seasonTarget }: Props) {
  const [open, setOpen] = useState(false)
  const inGame = currentInGameThorium(member)
  const adjustment = currentAdjustment(member)
  const progress = seasonTarget > 0 ? Math.min(100, Math.max(0, (member.thoriumContributed / seasonTarget) * 100)) : 0
  const breakdown = [
    `In-game Thorium: ${formatNumber(inGame)}`,
    `Adjustment / carryover: ${formatNumber(adjustment)}`,
    `Contributed total: ${formatNumber(member.thoriumContributed)}`,
    `Season target: ${formatNumber(seasonTarget)}`,
    `Owed: ${formatNumber(member.thoriumOwed)}`,
  ].join('\n')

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
        {member.thoriumOwed > 0 ? (
          <span className={`thorium-pill ${owedTone(member.thoriumOwed)}`}>Owes {formatNumber(member.thoriumOwed)}</span>
        ) : (
          <span className="thorium-pill pill-done">Done</span>
        )}
      </div>
      <div className="thorium-bar" aria-hidden="true">
        <span className={`thorium-bar-${member.thoriumTone}`} style={{ width: `${progress}%` }} />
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
