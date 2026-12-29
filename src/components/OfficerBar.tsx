export function OfficerBar({
  changeCount,
  busy,
  showEndSeason,
  onUpdateClan,
  onAddMember,
  onSeason,
  onSave,
  onPost,
  onUndo,
  onEndSeason,
}: {
  changeCount: number
  busy: boolean
  showEndSeason: boolean
  onUpdateClan: () => void
  onAddMember: () => void
  onSeason: () => void
  onSave: () => void
  onPost: () => void
  onUndo: () => void
  onEndSeason: () => void
}) {
  return (
    <nav className="officer-bar" aria-label="Officer actions">
      <button className="officer-bar-btn" type="button" onClick={onUpdateClan}>
        <span>📸</span>
        <span>Update</span>
      </button>
      <button className="officer-bar-btn officer-bar-add" type="button" onClick={onAddMember}>
        <span>➕</span>
        <span>Add</span>
      </button>
      <button className="officer-bar-btn" type="button" onClick={onSeason}>
        <span>📅</span>
        <span>Season</span>
      </button>
      <button className="officer-bar-btn officer-bar-save" type="button" disabled={busy} onClick={onSave}>
        <span>✅</span>
        <span>{changeCount > 0 ? `Save (${changeCount})` : 'Save'}</span>
      </button>
      <button className="officer-bar-btn officer-bar-post" type="button" disabled={busy} onClick={onPost}>
        <span>📣</span>
        <span>Post</span>
      </button>
      <button className="officer-bar-btn" type="button" disabled={busy} onClick={onUndo}>
        <span>↩️</span>
        <span>Undo</span>
      </button>
      {showEndSeason ? (
        <button className="officer-bar-btn officer-bar-end" type="button" onClick={onEndSeason}>
          <span>🏁</span>
          <span>End</span>
        </button>
      ) : null}
    </nav>
  )
}
