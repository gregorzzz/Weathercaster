import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { authMessage, linkProblem } from './messages'

type Mode = 'sign in' | 'sign up' | 'reset'

const COPY = {
  'sign in': { title: 'Sign in to your wardrobe', button: 'Sign in' },
  'sign up': { title: 'Start your wardrobe', button: 'Create account' },
  reset: { title: 'Reset your password', button: 'Email me a link' },
}

export function SignIn() {
  const [mode, setMode] = useState<Mode>('sign in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(() => linkProblem(window.location.hash))
  const [busy, setBusy] = useState(false)

  function change(next: Mode) {
    setMode(next)
    setPassword('')
    setMessage('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const link = `${window.location.origin}/wardrobe`
    if (mode === 'sign in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage(authMessage(error))
    } else if (mode === 'sign up') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: link },
      })
      if (error) setMessage(authMessage(error))
      else if (!data.session) {
        setPassword('')
        setMessage(`Check ${email} for a link to confirm your account. Already have one? Sign in instead.`)
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: link })
      setMessage(error ? authMessage(error) : `If ${email} has an account, a reset link is on its way.`)
    }
    setBusy(false)
  }

  return (
    <section className="narrow">
      <h1>{COPY[mode].title}</h1>
      <form className="stack" onSubmit={submit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        {mode !== 'reset' && (
          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === 'sign up' ? 'new-password' : 'current-password'}
              required
              minLength={mode === 'sign up' ? 8 : undefined}
              aria-describedby={mode === 'sign up' ? 'password-hint' : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {mode === 'sign up' && (
              <p id="password-hint" className="hint">
                At least 8 characters.
              </p>
            )}
          </div>
        )}
        <p role="status">{message}</p>
        <button type="submit" className="primary" disabled={busy}>
          {COPY[mode].button}
        </button>
      </form>
      <div className="actions">
        {mode === 'sign in' ? (
          <>
            <button type="button" className="quiet" onClick={() => change('sign up')}>
              Create an account
            </button>
            <button type="button" className="quiet" onClick={() => change('reset')}>
              Forgot password
            </button>
          </>
        ) : (
          <button type="button" className="quiet" onClick={() => change('sign in')}>
            Back to sign in
          </button>
        )}
      </div>
    </section>
  )
}
