// Keep the existing limit/store/key policy; only standardize the response.
export function rateLimitFeedback(scope) {
  return (req, res) => {
    const reset = req.rateLimit?.resetTime?.getTime()
    const existing = Number(res.getHeader('Retry-After'))
    const retryAfter = Number.isFinite(reset)
      ? Math.max(1, Math.ceil((reset - Date.now()) / 1000))
      : Number.isFinite(existing) && existing > 0 ? Math.ceil(existing) : 60
    res.setHeader('Retry-After', String(retryAfter))
    return res.status(429).json({
      success: false, code: 'RATE_LIMITED', scope, retryAfter,
      message: 'Too many requests. Please wait before trying again.',
      requestId: req.requestId,
    })
  }
}
