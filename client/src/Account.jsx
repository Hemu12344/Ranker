import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from './src/context/authState'
import api from './src/services/api'
import { Theme } from './src/Site'
import AuthFeedback from './AuthFeedback'
import { authFeedback, formatWait } from './authFeedback.mjs'
import { useCooldown } from './useCooldown'

export function VerifyEmail() {
  const { user } = useAuth()
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const cooldown = useCooldown('verify-resend:' + user.id)
  const blocked = useCooldown('account')
  if (user.mobileVerified) return null
  if (user.emailVerified) return <p className="announcement">Email verified</p>
  async function send() {
    if (inFlight.current || cooldown.remaining || blocked.remaining) return
    inFlight.current = true
    setBusy(true)
    setFeedback(null)
    try {
      await api.post('/account/verify')
      setFeedback({ tone: 'success', title: 'Check your inbox', message: 'We sent a verification code. Check your spam folder as well.' })
      cooldown.start(60)
    } catch (error) {
      const next = authFeedback(error, 'send')
      setFeedback(next)
      if (next.retryAfter) (next.resendOnly ? cooldown.start : blocked.start)(next.retryAfter)
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return <section className="surfaceV">
    <div className="spread"><span>Confirm {user.email}</span><button className="secondary-button" disabled={busy || cooldown.remaining > 0 || blocked.remaining > 0} onClick={send}>{busy ? 'Sending…' : Math.max(cooldown.remaining,blocked.remaining) ? 'Resend in ' + formatWait(Math.max(cooldown.remaining,blocked.remaining)) : 'Send verification'}</button></div>
    <AuthFeedback feedback={feedback} remaining={feedback?.resendOnly ? cooldown.remaining : blocked.remaining}/>
  </section>
}

export default function Account() {
  const { kind } = useParams()
  const { logout } = useAuth()
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const cooldown = useCooldown('account')
  const inFlight = useRef(false)
  const title = { forgot: 'Forgot password?', reset: 'Choose a new password' }[kind]
  async function submit(event) {
    event.preventDefault()
    if (inFlight.current || cooldown.remaining || done || !title) return
    const { email, password, confirm } = Object.fromEntries(new FormData(event.currentTarget))
    if (kind === 'reset' && password !== confirm) {
      setFeedback({ title: 'Passwords do not match', message: 'Enter the same password in both fields.', tone: 'error' })
      return
    }
    if (kind === 'reset' && new TextEncoder().encode(password).length > 72) {
      setFeedback({ title: 'Password is too long', message: 'Choose a password of at most 72 UTF-8 bytes.', tone: 'error' })
      return
    }
    inFlight.current = true
    setBusy(true)
    setFeedback(null)
    try {
      if (kind === 'forgot') {
        await api.post('/account/forgot', { email })
        setFeedback({ title: 'Check your inbox', message: 'If an account matches that email, a password reset link will arrive shortly. It expires in 30 minutes.', tone: 'success' })
      } else {
        await api.post('/account/confirm', { kind, password, token: window.location.hash.slice(1) })
        logout()
        history.replaceState(history.state, '', window.location.pathname)
        setFeedback({ title: 'Password updated', message: 'Sign in with your new password.', tone: 'success' })
      }
      setDone(true)
    } catch (error) {
      const next = authFeedback(error, kind)
      setFeedback(next)
      if (next.retryAfter) cooldown.start(next.retryAfter)
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return <main style={{ maxWidth: 510, margin: '10vh auto', padding: 16 }}>
    <div className="spread"><Link to="/">Growbhaya</Link><Theme/></div>
    <form className="surfaceV rankForm" onSubmit={submit} aria-busy={busy}>
      <h2>{title || 'Unknown link'}</h2>
      {!done && title && <>
        {kind === 'forgot' && <label>Account email<input required name="email" type="email" maxLength={254} autoComplete="email"/></label>}
        {kind === 'reset' && ['password', 'confirm'].map(key => <label key={key}>{key === 'password' ? 'New password' : 'Repeat password'}<input type="password" required name={key} minLength={8} autoComplete="new-password"/></label>)}
      </>}
      <AuthFeedback feedback={feedback} remaining={cooldown.remaining}/>
      {!done && title && <button disabled={busy || cooldown.remaining > 0} className="primary-button">{busy ? 'Please wait…' : cooldown.remaining ? 'Try again in ' + formatWait(cooldown.remaining) : kind === 'forgot' ? 'Send reset link' : 'Save password'}</button>}
      {kind === 'reset' && !done && <Link to="/account/forgot">Request a new reset link</Link>}
    </form>
    <Link to="/login">← Return to sign in</Link>
  </main>
}
