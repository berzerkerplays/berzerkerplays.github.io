import { useMemo, useState } from 'react'
import { applyReviewRows, buildReviewRows, type ReviewRow } from '../lib/screenshotApply'
import { findTitle, PLAYER_TITLES } from '../lib/titles'
import type { TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
  busy: boolean
  onApply: (next: TrackerData) => void
  onPublish: () => Promise<void>
  onClose: () => void
  onStatus: (message: string) => void
}

export function UpdateWizard({
  data,
  busy,
  onApply,
  onPublish,
  onStatus,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [files, setFiles] = useState<File[]>([])
  const [rows, setRows] = useState<ReviewRow[]>([])
  const [reading, setReading] = useState(false)

  const members = useMemo(
    () => [...data.rosters.champions, ...data.rosters.academy],
    [data],
  )

  async function readScreenshots() {
    if (!files.length) {
      onStatus('Add at least one screenshot first.')
      return
    }
    setReading(true)
    onStatus('Reading screenshots…')
    try {
      const { ocrScreenshots } = await import('../lib/ocrEngine')
      const parsed = await ocrScreenshots(
        files.map((file) => ({ name: file.name, blob: file })),
        onStatus,
      )
      const { mergeParsedRows } = await import('../lib/ocrMerge')
      const merged = mergeParsedRows(parsed)
      setRows(
        buildReviewRows(data, merged).map((row, index) =>
          merged[index]?.conflict
            ? { ...row, status: 'conflict', conflictDetail: merged[index].conflictDetail }
            : row,
        ),
      )
      setStep(2)
      onStatus('Check the green and red rows, then continue.')
    } catch (error) {
      onStatus(error instanceof Error ? error.message : 'Could not read the screenshots')
    } finally {
      setReading(false)
    }
  }

  function applyChanges() {
    onApply(applyReviewRows(data, rows, true))
    setStep(3)
    onStatus('Changes are ready. Publish to save them.')
  }

  return (
    <section className="panel space-y-4 rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl text-cyan-200">Update Clan</h3>
          <p className="text-slate-300">Step {step} of 3</p>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-lg">📸 Add screenshots from a phone or computer. You can add more than one.</p>
          <label
            className="block cursor-pointer rounded-2xl border border-dashed border-cyan-500/40 bg-black/20 px-4 py-10 text-center text-xl"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              setFiles([...event.dataTransfer.files].filter((file) => /image\/(png|jpeg|jpg)/.test(file.type) || /\.(png|jpe?g)$/i.test(file.name)))
            }}
          >
            <input
              className="hidden"
              type="file"
              accept="image/png,image/jpeg"
              multiple
              onChange={(event) => setFiles([...(event.target.files ?? [])])}
            />
            {files.length ? `${files.length} picture(s) ready` : 'Tap here to add pictures'}
          </label>
          <button className="btn btn-cyan btn-big" disabled={reading} type="button" onClick={readScreenshots}>
            {reading ? 'Reading…' : 'Next: Check changes'}
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-lg">✅ Check changes. Green means matched. Red means look again.</p>
          <ul className="space-y-2">
            {rows.map((row) => {
              const member = members.find((entry) => entry.id === row.memberId)
              const bad = row.status === 'conflict' || row.status === 'unmatched' || !row.memberId
              return (
                <li key={row.id} className={`rounded-xl px-4 py-3 text-lg ${bad ? 'diff-bad' : 'diff-good'}`}>
                  <strong>{member?.name || row.screenshotName}</strong>
                  <span className="ml-2">
                    Trophies {row.oldTrophies ?? 'none'} → {row.newTrophies ?? 'none'} ·{' '}
                    <img className="thorium-icon" src="/img/thorium-coin.png" alt="Thorium" /> {row.oldInGameThorium ?? 'none'} → {row.newInGameThorium ?? 'none'}
                  </span>
                  <label className="mt-2 block text-base">
                    Title {findTitle(row.oldTitle)?.name || 'none'} →
                    <select
                      className="ml-2"
                      value={row.newTitle}
                      onChange={(event) =>
                        setRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, newTitle: event.target.value } : entry)))
                      }
                    >
                      <option value="">Keep current</option>
                      {PLAYER_TITLES.map((title) => (
                        <option key={title.id} value={title.id}>
                          {title.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {bad ? <span className="ml-2">Needs a check</span> : <span className="ml-2">OK</span>}
                </li>
              )
            })}
          </ul>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-ghost btn-big" type="button" onClick={() => setStep(1)}>
              Back
            </button>
            <button className="btn btn-cyan btn-big" type="button" onClick={applyChanges}>
              Next: Update Site
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <p className="text-lg">✅ Save keeps the clan list. After that, you can post it.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-ghost btn-big" type="button" onClick={() => setStep(2)}>
              Back
            </button>
            <button className="btn btn-cyan btn-big" disabled={busy} type="button" onClick={() => onPublish()}>
              {busy ? 'Saving…' : '✅ Save'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
