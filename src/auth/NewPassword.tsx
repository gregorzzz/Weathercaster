import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { authMessage } from './messages'

export function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setMessage(authMessage(error))
    else onDone()
  }

  return (
    <section className="narrow">
      <h1>Choose a new password</h1>
      <form className="stack" onSubmit={submit}>
        <div>
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            aria-describedby="new-password-hint"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p id="new-password-hint" className="hint">
            At least 8 characters.
          </p>
        </div>
        <p role="status">{message}</p>
        <button type="submit" className="primary" disabled={busy}>
          Save password
        </button>
      </form>
    </section>
  )
}
