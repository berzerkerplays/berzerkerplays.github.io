import { useState } from 'react'
import { formatNumber } from '../lib/calculations'
import { streakLabel, thoriumStreak } from '../lib/streaks'
import { currentAdjustment, currentInGameThorium } from '../lib/thorium'
import type { ComputedMember, SeasonArchive } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

interface Props {
  member: ComputedMember
  seasonTarget: number
  archives?: SeasonArchive[]
}

export function ThoriumCell({ member, seasonTarget, archives = [] }: Props) {
  const [open, setOpen] = useState(false)
  const inGame = currentInGameThorium(member)
  const adjustment = currentAdjustment(member)
  const streak = streakLabel(thoriumStreak(member, seasonTarget, archives))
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
        {streak ? <span className="thorium-streak">{streak}</span> : null}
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
