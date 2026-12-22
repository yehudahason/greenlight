import { ShieldCheck } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { ApiError, api, errorMessage } from './api'

export function AdminAccess({ token, onUnauthorized }: {
  token: string
  onUnauthorized: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const form = event.currentTarget
    const password = String(new FormData(form).get('password') ?? '')
    setBusy(true)
    setError('')

    try {
      await api('/users/admin', { method: 'PUT', token, body: { password } })
      dialog.current?.close()
      setEnabled(true)
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized()
      else setError(errorMessage(failure))
    } finally {
      form.reset()
      setBusy(false)
    }
  }

  return (
    <>
      {enabled
        ? <span role="status" className="inline-flex items-center gap-2 text-sm font-semibold text-green-800">
            <ShieldCheck size={17} aria-hidden="true" /> Admin access enabled
          </span>
        : <button className="secondary-button" onClick={() => {
            setError('')
            dialog.current?.showModal()
          }}>
            <ShieldCheck size={17} aria-hidden="true" /> Enable admin access
          </button>}
      <dialog ref={dialog} className="movie-dialog" aria-labelledby="admin-dialog-title"
        onClose={() => dialog.current?.querySelector('form')?.reset()}
        onCancel={(event) => { if (busy) event.preventDefault() }}>
        <div className="dialog-heading">
          <h2 id="admin-dialog-title" className="display-heading">Enable admin access</h2>
        </div>
        <p className="auth-intro">Enter the admin password to add, edit, and delete movies.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label className="field-label">Admin password
            <input className="field" name="password" type="password" autoComplete="off" required />
          </label>
          <div className="dialog-actions">
            <button type="button" className="secondary-button" disabled={busy}
              onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="primary-button" disabled={busy}>{busy ? 'Checking…' : 'Enable access'}</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
