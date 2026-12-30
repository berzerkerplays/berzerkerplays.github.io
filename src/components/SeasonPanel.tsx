import { useState } from 'react'
import { seasonLengthDays, snapThoriumTarget, withDerivedDailyRates } from '../lib/calculations'
import type { TrackerData } from '../lib/types'
import { ThoriumIcon } from './ThoriumIcon'

export function SeasonPanel({
  data,
  onChange,
}: {
  data: TrackerData
  onChange: (next: TrackerData) => void
}) {
  function update(mutator: (next: TrackerData) => void) {
    const next = structuredClone(data)
    mutator(next)
    onChange(next)
  }
  const [thoriumGoal, setThoriumGoal] = useState(data.season.seasonThoriumTarget)
  const [trophyGoal, setTrophyGoal] = useState(data.season.seasonTrophyTarget)

  return (
    <section className="panel season-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2">
      <label className="season-field text-lg text-slate-200">
        Start
        <input
          className="season-input mt-1 text-lg"
          type="date"
          value={data.season.seasonStart}
          onChange={(event) =>
            update((next) => {
              next.season.seasonStart = event.target.value
              next.season = withDerivedDailyRates(next.season)
            })
          }
        />
      </label>
      <label className="season-field text-lg text-slate-200">
        End
        <input
          className="season-input mt-1 text-lg"
          type="date"
          value={data.season.seasonEnd || ''}
          onChange={(event) =>
            update((next) => {
              next.season.seasonEnd = event.target.value
              next.season = withDerivedDailyRates(next.season)
            })
          }
        />
      </label>
      <label className="season-field text-lg text-slate-200 md:col-span-2">
        <span className="thorium-amount"><ThoriumIcon /> Thorium goal</span>
        <div className="season-thorium-row mt-1 flex items-center gap-2">
          <button
            className="btn btn-ghost btn-big"
            type="button"
            onClick={() =>
              update((next) => {
                const days = seasonLengthDays(next.season)
                next.season.seasonThoriumTarget = snapThoriumTarget(next.season.seasonThoriumTarget - 50)
                next.season = withDerivedDailyRates(next.season, days)
              })
            }
          >
            -50
          </button>
          <input
            className="season-input season-thorium-input text-lg"
            type="number"
            min={50}
            step={50}
            value={thoriumGoal}
            onChange={(event) => setThoriumGoal(Number(event.target.value))}
            onBlur={(event) =>
              update((next) => {
                const days = seasonLengthDays(next.season)
                next.season.seasonThoriumTarget = snapThoriumTarget(Number(event.target.value))
                next.season = withDerivedDailyRates(next.season, days)
              })
            }
          />
          <button
            className="btn btn-ghost btn-big"
            type="button"
            onClick={() =>
              update((next) => {
                const days = seasonLengthDays(next.season)
                next.season.seasonThoriumTarget = snapThoriumTarget(next.season.seasonThoriumTarget + 50)
                next.season = withDerivedDailyRates(next.season, days)
              })
            }
          >
            +50
          </button>
        </div>
      </label>
      <label className="season-field text-lg text-slate-200">
        Trophy goal
        <input
          className="season-input mt-1 text-lg"
          type="number"
          value={trophyGoal}
          onChange={(event) => setTrophyGoal(Number(event.target.value))}
          onBlur={() =>
            update((next) => {
              const days = seasonLengthDays(next.season)
              next.season.seasonTrophyTarget = trophyGoal
              next.season = withDerivedDailyRates(next.season, days)
            })
          }
        />
      </label>
    </section>
  )
}
