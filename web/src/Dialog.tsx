import { useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"

interface DialogProps {
  onSave: () => Promise<boolean>
  onDelete?: () => Promise<boolean>
  onClose: () => void
  children: ReactNode
}

export default function Dialog({ onSave, onDelete, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])

  async function finish(action: () => Promise<boolean>) {
    if (await action()) onClose()
    else setFailed(true)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void finish(onSave)
  }

  return (
    <dialog ref={dialog} onClose={onClose}>
      <form onSubmit={submit}>
        {children}
        {failed && <p className="error" role="alert">Could not save. Check that the API is running.</p>}
        <div className="actions">
          <button type="submit" className="primary">Save</button>
          <button type="button" onClick={onClose}>Close</button>
          {onDelete && (
            <button type="button" className="danger"
              onClick={() => { if (window.confirm("Delete this task? This cannot be undone.")) void finish(onDelete) }}>
              Delete
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
