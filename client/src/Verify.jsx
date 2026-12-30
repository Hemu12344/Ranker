import { useState, useEffect, useRef, useCallback } from 'react'
import { MailCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from './src/services/api.js'
import { useAuth } from './src/context/authState'
import { Theme } from './src/Site'
import { scheduleEffect } from './scheduleEffect'
import AuthFeedback from './AuthFeedback'
import { authFeedback, formatWait } from './authFeedback.mjs'
import { useCooldown } from './useCooldown'

export default function Verify() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState('')
  const [feedback, setFeedback] = useState(null)
  const resend = useCooldown('verify-resend:' + user.id)
  const blocked = useCooldown('account')
  const operation = useRef(false)
  const started = useRef(false)
  const input = useRef(null)
  // The router keys this screen by user identity.
  const send = useCallback(async (startResend, startBlocked) => {
    if (operation.current) return
    operation.current = true
    setBusy('send')
    setFeedback(null)
    try {
      await api.post('/account/verify')
      setFeedback({ tone: 'success', title: 'Check your inbox', message: 'We sent a six-digit code. Check your spam folder if it does not appear.' })
      startResend(60)
      setCode('')
      input.current?.focus()
    } catch (error) {
      const next = authFeedback(error, 'send')
      setFeedback(next)
      if (next.retryAfter) (next.resendOnly ? startResend : startBlocked)(next.retryAfter)
      if (error.response?.status === 409) await refreshUser()
    } finally {
      operation.current = false
      setBusy('')
    }
  }, [refreshUser])
  useEffect(() => scheduleEffect(() => {
    if (!started.current) {
      started.current = true
      if (blocked.remaining) {
        setFeedback({ title: 'Too many attempts', message: 'For your security, please wait before trying again.', tone: 'warning', retryAfter: blocked.remaining })
      } else if (resend.remaining) {
        setFeedback({ title: 'Check your inbox', message: 'Use the most recent code or request a new one when the resend timer ends.', tone: 'success' })
      } else {
        void send(resend.start, blocked.start)
      }
    }
  }), [send, resend.start, blocked.start, resend.remaining, blocked.remaining])

  async function check(event) {
    event.preventDefault()
    if (operation.current || blocked.remaining || code.length !== 6) return
    operation.current = true
    setBusy('check')
    setFeedback(null)
    const token = localStorage.getItem('rankai_token')
    try {
      const { data } = await api.post('/account/otp', { code })
      if (localStorage.getItem('rankai_token') !== token) return
      localStorage.setItem('rankai_token', data.token)
      await refreshUser()
    } catch (error) {
      const next = authFeedback(error, 'verify')
      setFeedback(next)
      if (next.retryAfter) blocked.start(next.retryAfter)
      if (error.response?.status === 400) input.current?.focus()
    } finally {
      operation.current = false
      setBusy('')
    }
  }

  function useDifferentEmail() {
    logout()
    navigate('/login?mode=register', { replace: true })
  }
  return <main className="verifyV">
    <form onSubmit={check} className="surfaceV rankForm" aria-busy={Boolean(busy)}>
      <div className="spread"><MailCheck size={32} aria-hidden="true"/><Theme/></div>
      <div><h1>Verify your email</h1><p className="verify-email">Enter the six-digit code sent to <b>{user.email}</b>. The code expires after 10 minutes.</p></div>
      <label>Verification code
        <input ref={input} className="verify-code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          aria-invalid={feedback?.title === 'Code not accepted'} aria-describedby={feedback ? 'verify-feedback' : undefined}
          placeholder="000000" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}/>
      </label>
      <AuthFeedback id="verify-feedback" feedback={feedback} remaining={feedback?.resendOnly ? resend.remaining : blocked.remaining}/>
      <button className="primary-button" disabled={Boolean(busy) || blocked.remaining > 0 || code.length !== 6}>
        {busy === 'check' ? 'Verifying…' : blocked.remaining ? 'Try again in ' + formatWait(blocked.remaining) : 'Verify and continue'}
      </button>
      <div className="verify-actions">
        <button type="button" disabled={Boolean(busy) || resend.remaining > 0 || blocked.remaining > 0} onClick={() => send(resend.start, blocked.start)}>
          {busy === 'send' ? 'Sending…' : Math.max(resend.remaining, blocked.remaining) ? 'Resend in ' + formatWait(Math.max(resend.remaining, blocked.remaining)) : 'Resend code'}
        </button>
        <button type="button" disabled={Boolean(busy)} onClick={logout}>Sign out</button>
      </div>
      <p>Wrong email address? <button type="button" disabled={Boolean(busy)} onClick={useDifferentEmail}>Sign up with a different email</button></p>
    </form>
  </main>
}
