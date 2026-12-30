// Authentication screens deliberately map errors to safe, actionable copy.
export function retrySeconds(response, fallback = 60, now = Date.now()) {
  const body = response?.data
  const headers = response?.headers
  const get = name => headers?.get?.(name) ?? headers?.[name]
  const raw = get('retry-after')
  if (raw != null && String(raw).trim()) {
    const value = String(raw).trim()
    if (/^\d+$/.test(value)) return Math.max(1, Number(value))
    const date = Date.parse(value)
    if (Number.isFinite(date)) return Math.max(1, Math.ceil((date - now) / 1000))
  }
  if (Number.isFinite(body?.retryAfter) && body.retryAfter > 0) return Math.ceil(body.retryAfter)
  return fallback
}

export function authFeedback(error, action = 'login') {
  const response = error?.response
  const status = response?.status
  const data = response?.data
  const issue = (title, message, extra = {}) => ({ title, message, tone: 'error', ...extra })
  if (status === 429) {
    const resendOnly = data?.code === 'OTP_RESEND_COOLDOWN' || (action === 'send' && data?.message === 'Use the latest email or wait one minute before resending.')
    return issue(resendOnly ? 'Code already requested' : 'Too many attempts',
      resendOnly ? 'Use the most recent email or wait before requesting another code.' : 'For your security, please wait before trying again.',
      { tone: 'warning', retryAfter: retrySeconds(response, resendOnly ? 60 : 900), resendOnly })
  }
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT' || status === 408) {
    return issue('Request timed out', 'Check your connection and try again.')
  }
  if (!response && error?.request) return issue('Connection interrupted', 'Check your internet connection and try again.')
  if (status >= 500) {
    if (action === 'send' && status === 503 && (data?.code === 'OTP_DELIVERY_FAILED' || data?.message === 'Email could not be sent. Check sender settings or try again.')) return issue('Could not send the code', 'Try again in a moment. If the address is incorrect, sign out and use the correct email.')
    return issue('Service temporarily unavailable', 'Please try again in a moment.')
  }
  if (status === 401) return action === 'login'
    ? issue('Unable to sign in', 'Check your email and password and try again.')
    : action === 'mfa' ? issue('Verification unsuccessful', 'Check your code or return to sign in.')
    : issue('Session expired', 'Sign in again to continue.')
  if (status === 403) return issue('Access unavailable', 'Sign in again or contact support if this continues.')
  if (status === 409 && action === 'send') return issue('Email already verified', 'Refresh your session to continue.')
  if (status === 409 && action === 'register') return issue('Unable to create account', 'Try signing in or resetting your password.')
  if (status === 400 || status === 422) {
    if (action === 'verify') return issue('Code not accepted', 'Check the most recent code. If it expired or you have used all attempts, request a new one.')
    if (action === 'mfa') return issue('Code not accepted', 'Check your authenticator or recovery code and try again.')
    if (action === 'reset') return issue('Unable to reset password', 'Check your password and reset link. Request a new link if needed.')
    if (action === 'forgot') return issue('Check your email address', 'Enter a valid email address and try again.')
    return issue('Check your details', 'Review the information you entered and try again.')
  }
  return issue('Unable to continue', 'Please try again. If the issue continues, contact support.')
}

export function formatWait(seconds) {
  const remaining = Math.max(0, Math.ceil(seconds))
  return Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
}
