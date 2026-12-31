import {LanguageChoice,MobileEntry} from './simple/EntryConversation'
import './src/pages/access.css'
import {accessLanguage} from './simple/accessLanguage.mjs'
import VerificationDemo from './simple/VerificationDemo'
import {codeInput} from './simple/otp.mjs'
import {deferredLanguage,readChoice} from './simple/startChoice.mjs'
import {entryLink} from './simple/entryDraft.mjs'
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
  const { user, workspace, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const choice=readChoice(window.location.search)
  const phone=user.verificationStep==='phone'
  const [language,change]=useState(workspace?.guidedLanguage||choice?.language||deferredLanguage(window.location.search)||'en')
  const t=accessLanguage(language)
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
      await api.post('/account/verify',{language})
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
  }, [refreshUser,language])
  useEffect(() => scheduleEffect(() => {
    if (!phone&&!started.current) {
      started.current = true
      if (blocked.remaining) {
        setFeedback({ title: 'Too many attempts', message: 'For your security, please wait before trying again.', tone: 'warning', retryAfter: blocked.remaining })
      } else if (resend.remaining) {
        setFeedback({ title: 'Check your inbox', message: 'Use the most recent code or request a new one when the resend timer ends.', tone: 'success' })
      } else {
        void send(resend.start, blocked.start)
      }
    }
  }), [phone, send, resend.start, blocked.start, resend.remaining, blocked.remaining])

  async function check(value) {
    if (operation.current || blocked.remaining || value.length !== 6) return
    operation.current = true
    setBusy('check')
    setFeedback(null)
    const token = localStorage.getItem('rankai_token')
    try {
      const { data } = await api.post('/account/otp', { code:value })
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
    navigate(entryLink('/login?mode=register',choice?.intent,language), { replace: true })
  }
  if(phone)return <main className="ga ga-access" lang={language==='hi'?'hi':'en'}>
    <section className="gb-member">
      <LanguageChoice language={language} change={change} disabled={Boolean(busy)}/>
      <MobileEntry kind="member" language={language} intent={workspace?.guidedStart||choice?.intent||'web'}
        onBusy={setBusy} onBack={logout} onVerified={async({token})=>{
          localStorage.setItem('rankai_token',token)
          await refreshUser()
        }}/>
    </section>
  </main>
  return <main className="verifyV" lang={language==='hi'?'hi':'en'}>
    <div className="gb-code-wrap">
    <form onSubmit={event=>{event.preventDefault();void check(code)}} className="surfaceV rankForm" aria-busy={Boolean(busy)}>
      <div className="spread"><MailCheck size={32} aria-hidden="true"/><Theme/></div>
      <div><h1>{t.inbox}</h1><p className="verify-email">{t.sent} <b>{user.email}</b>. {t.expires}</p></div>
      <label>{t.code}
        <input ref={input} className="verify-code" required inputMode="numeric" autoComplete="one-time-code" maxLength={12} readOnly={Boolean(busy)}
          aria-invalid={feedback?.title === 'Code not accepted'} aria-describedby={feedback ? 'verify-feedback' : undefined}
          placeholder="000000" value={code} onChange={event=>{
            const next=codeInput(event.target.value)
            setCode(next)
            if(next.length===6&&!event.nativeEvent.isComposing)void check(next)
          }}/>
      </label>
      <AuthFeedback language={language} id="verify-feedback" feedback={feedback} remaining={feedback?.resendOnly ? resend.remaining : blocked.remaining}/>
      <button className="primary-button" disabled={Boolean(busy) || blocked.remaining > 0 || code.length !== 6}>
        {busy === 'check' ? t.check : blocked.remaining ? t.retry + formatWait(blocked.remaining) : t.verify}
      </button>
      <div className="verify-actions">
        <button type="button" disabled={Boolean(busy) || resend.remaining > 0 || blocked.remaining > 0} onClick={() => send(resend.start, blocked.start)}>
          {busy === 'send' ? t.send : Math.max(resend.remaining, blocked.remaining) ? t.resend+' ' + formatWait(Math.max(resend.remaining, blocked.remaining)) : t.resend}
        </button>
        <button type="button" disabled={Boolean(busy)} onClick={logout}>{t.exit}</button>
      </div>
      <p>{t.wrong} <button type="button" disabled={Boolean(busy)} onClick={useDifferentEmail}>{t.change}</button></p>
    </form>
    <VerificationDemo intent={workspace?.guidedStart||choice?.intent} language={language}/>
    </div>
  </main>
}
