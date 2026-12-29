import { useMemo, useState } from 'react'
import { applyReviewRows, buildReviewRows, type ReviewRow } from '../lib/screenshotApply'
import type { TrackerData } from '../lib/types'

interface Props {
  data: TrackerData
  onApply: (next: TrackerData) => void
  onStatus: (message: string) => void
  postToDiscord?: boolean
  onPostToDiscordChange?: (value: boolean) => void
}

export function ScreenshotUpdater({ data, onApply, onStatus, postToDiscord = true, onPostToDiscordChange }: Props) {
  const [files, setFiles] = useState<File[]>([])
  const [rows, setRows] = useState<ReviewRow[]>([])
  const [reorder, setReorder] = useState(true)
  const [busy, setBusy] = useState(false)

  const members = useMemo(
    () => [
      ...data.rosters.champions.map((member) => ({ ...member, roster: 'champions' as const })),
      ...data.rosters.academy.map((member) => ({ ...member, roster: 'academy' as const })),
    ],
    [data],
  )

  async function runOcr() {
    if (!files.length) {
      onStatus('Drop one or more clan member list screenshots first.')
      return
    }
    setBusy(true)
    onStatus('Loading OCR engine…')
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
      const conflicts = merged.filter((row) => row.conflict).length
      onStatus(`Merged ${parsed.length} reads into ${merged.length} members. ${conflicts} conflict(s). Review the combined diff before applying.`)
    } catch (error) {
      onStatus(error instanceof Error ? error.message : 'OCR failed')
    } finally {
      setBusy(false)
    }
  }

  function updateRow(id: string, patch: Partial<ReviewRow>) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }
        if (patch.memberId !== undefined) {
          const member = members.find((entry) => entry.id === patch.memberId)
          next.roster = member?.roster ?? ''
          next.oldTrophies = member?.trophies ?? null
          next.oldContributed = member?.thoriumContributed ?? null
          next.adjustment = member?.thoriumAdjustment ?? 0
          next.oldInGameThorium = member ? (member.inGameThorium ?? member.thoriumContributed - next.adjustment) : null
          next.status = member ? 'matched' : 'unmatched'
        }
        if (next.newInGameThorium !== null) next.newContributed = next.adjustment + next.newInGameThorium
        return next
      }),
    )
  }

  return (
    <section className="panel space-y-4 rounded-2xl p-4">
      <div>
        <h3 className="font-display text-lg text-cyan-200">Update from Screenshots</h3>
        <p className="text-sm text-slate-400">
          Drop many phone or PC clan-list screenshots at once. OCR runs in this browser, overlapping members are merged, and conflicts are flagged before you apply.
        </p>
      </div>
      <label
        className="block cursor-pointer rounded-xl border border-dashed border-cyan-500/40 bg-black/20 px-4 py-8 text-center"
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
        {files.length ? `${files.length} screenshot(s) ready` : 'Drop PNG/JPG screenshots here or click to choose'}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-cyan" disabled={busy} onClick={runOcr} type="button">
          {busy ? 'Reading screenshots…' : 'Run OCR'}
        </button>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={reorder} onChange={(event) => setReorder(event.target.checked)} />
          Reorder roster to match screenshot order
        </label>
      </div>
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="roster">
            <thead>
              <tr>
                <th>Screenshot name</th>
                <th>Match</th>
                <th>Old trophies</th>
                <th>New trophies</th>
                <th>Old in-game Th</th>
                <th>New in-game Th</th>
                <th>Adj</th>
                <th>New contributed</th>
                <th>Confidence</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <input value={row.screenshotName} onChange={(event) => updateRow(row.id, { screenshotName: event.target.value })} />
                  </td>
                  <td>
                    <select value={row.memberId} onChange={(event) => updateRow(row.id, { memberId: event.target.value })}>
                      <option value="">Unmatched / new player</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} {member.pilotId ? `(${member.pilotId})` : ''}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="font-mono-num">{row.oldTrophies ?? '—'}</td>
                  <td>
                    <input
                      className="w-24"
                      type="number"
                      value={row.newTrophies ?? ''}
                      onChange={(event) => updateRow(row.id, { newTrophies: event.target.value === '' ? null : Number(event.target.value) })}
                    />
                  </td>
                  <td className="font-mono-num">{row.oldInGameThorium ?? '—'}</td>
                  <td>
                    <input
                      className="w-24"
                      type="number"
                      value={row.newInGameThorium ?? ''}
                      onChange={(event) => updateRow(row.id, { newInGameThorium: event.target.value === '' ? null : Number(event.target.value) })}
                    />
                  </td>
                  <td className="font-mono-num">{row.adjustment}</td>
                  <td className="font-mono-num">{row.newContributed ?? '—'}</td>
                  <td className="font-mono-num">{row.confidence}%</td>
                  <td title={row.conflictDetail}>{row.status}{row.conflictDetail ? ` · ${row.conflictDetail}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={postToDiscord}
              onChange={(event) => onPostToDiscordChange?.(event.target.checked)}
            />
            Post to Discord
          </label>
          <button
            className="btn btn-gold"
            type="button"
            onClick={() => {
              onApply(applyReviewRows(data, rows, reorder))
              onStatus('Screenshot updates applied to the editor. Save & Publish to GitHub when ready.')
            }}
          >
            Apply screenshot updates
          </button>
        </div>
      )}
    </section>
  )
}
