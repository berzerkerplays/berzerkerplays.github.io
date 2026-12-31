export function OfficerBar({
  changeCount,
  busy,
  showEndSeason,
  onEditMembers,
  onUpdateClan,
  onAddMember,
  onRemoveMember,
  onSeason,
  onSave,
  onPost,
  onUndo,
  onEndSeason,
}: {
  changeCount: number
  busy: boolean
  showEndSeason: boolean
  onEditMembers: () => void
  onUpdateClan: () => void
  onAddMember: () => void
  onRemoveMember: () => void
  onSeason: () => void
  onSave: () => void
  onPost: () => void
  onUndo: () => void
  onEndSeason: () => void
}) {
  return (
    <nav className="officer-bar" aria-label="Officer actions">
      <button className="officer-bar-btn officer-bar-edit" type="button" onClick={onEditMembers}>
        <span>✏️</span>
        <span>Edit Members</span>
      </button>
      <button className="officer-bar-btn" type="button" onClick={onUpdateClan}>
        <span>📸</span>
        <span>Update Clan</span>
      </button>
      <button className="officer-bar-btn officer-bar-add" type="button" onClick={onAddMember}>
        <span>➕</span>
        <span>Add Member</span>
      </button>
      <button className="officer-bar-btn officer-bar-remove" type="button" onClick={onRemoveMember}>
        <span>➖</span>
        <span>Remove</span>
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
        <span>Post to Discord</span>
      </button>
      <button className="officer-bar-btn" type="button" disabled={busy} onClick={onUndo}>
        <span>↩️</span>
        <span>Undo</span>
      </button>
      {showEndSeason ? (
        <button className="officer-bar-btn officer-bar-end" type="button" onClick={onEndSeason}>
          <span>🏁</span>
          <span>End Season</span>
        </button>
      ) : null}
    </nav>
  )
}
