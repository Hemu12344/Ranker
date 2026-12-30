import { AlertCircle, Clock, CheckCircle2 } from 'lucide-react'
import { formatWait } from './authFeedback.mjs'
import './authFeedback.css'

export default function AuthFeedback({ feedback, remaining = 0, id }) {
  if (!feedback) return null
  const Icon = feedback.tone === 'success' ? CheckCircle2 : feedback.tone === 'warning' ? Clock : AlertCircle
  return <div id={id} className={'auth-feedback auth-feedback--' + feedback.tone} role={feedback.tone === 'error' ? 'alert' : 'status'}>
    <Icon size={19} aria-hidden="true"/>
    <div>
      <strong>{feedback.title}</strong>
      <p>{feedback.message}</p>
      {remaining > 0 && feedback.retryAfter > 0 && <div className="auth-feedback-time" aria-hidden="true">Try again in <b>{formatWait(remaining)}</b></div>}
      {!remaining && feedback.retryAfter > 0 && <p>You're ready to try again.</p>}
    </div>
  </div>
}
