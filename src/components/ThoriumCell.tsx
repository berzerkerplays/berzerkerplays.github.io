import { useState } from 'react'
import { formatNumber } from '../lib/calculations'
import { streakLabel, thoriumStreak } from '../lib/streaks'
import { currentAdjustment, currentInGameThorium } from '../lib/thorium'
import type { ComputedMember, SeasonArchive } from '../lib/types'
import { StatAmount } from './StatAmount'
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
  const requirement = seasonTarget + Math.max(0, member.thoriumCarryOver ?? 0)
  const progress = requirement > 0 ? Math.min(100, Math.max(0, (member.thoriumContributed / requirement) * 100)) : 0
  const breakdown = [
    `In-game Thorium: ${formatNumber(inGame)}`,
    `Adjustment / carryover: ${formatNumber(adjustment)}`,
    `Contributed total: ${formatNumber(member.thoriumContributed)}`,
    `Season target: ${formatNumber(seasonTarget + Math.max(0, member.thoriumCarryOver ?? 0))}`,
    `Carried over: ${formatNumber(member.thoriumCarryOver ?? 0)}`,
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
        <StatAmount
          className={`font-mono-num tone-${member.thoriumTone}`}
          icon={<ThoriumIcon />}
          value={formatNumber(member.thoriumContributed)}
        />
        {streak ? <span className="thorium-streak">{streak}</span> : null}
      </div>
      <div className="thorium-bar" aria-hidden="true">
        <span className={`thorium-bar-${member.thoriumTone}`} style={{ width: `${progress}%` }} />
      </div>
      <p className="thorium-progress font-mono-num">
        <StatAmount
          icon={<ThoriumIcon />}
          value={`${formatNumber(member.thoriumContributed)} / ${formatNumber(seasonTarget + Math.max(0, member.thoriumCarryOver ?? 0))}`}
        />
      </p>
      {(member.thoriumCarryOver ?? 0) > 0 ? (
        <p className="thorium-carry">Owes {formatNumber(member.thoriumCarryOver ?? 0)} from last season</p>
      ) : null}
      {open && <pre className="thorium-breakdown">{breakdown}</pre>}
    </div>
  )
}
