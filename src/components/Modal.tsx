import { useEffect, type ReactNode } from 'react'

export function Modal({
  title,
  onClose,
  children,
  variant = 'sheet',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: 'sheet' | 'card'
}) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className={`modal-backdrop ${variant === 'card' ? 'modal-backdrop-card' : ''}`} onClick={onClose}>
      <div
        className={`modal-sheet ${variant === 'card' ? 'modal-sheet-card' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {variant === 'sheet' ? <h2 className="modal-title">{title}</h2> : null}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
