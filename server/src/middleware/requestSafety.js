import { randomUUID } from 'node:crypto'

// Never trust a user-supplied correlation ID or log request bodies/credentials.
export function requestId(req, res, next) {
  req.requestId = randomUUID()
  res.setHeader('X-Request-ID', req.requestId)
  next()
}

export function safeError(error, req, res, next) {
  if (res.headersSent) return next(error)
  const invalidInput = error.name === 'ValidationError' || error.name === 'CastError'
  const supplied = error.statusCode ?? error.status
  const status = invalidInput ? 400 : Number.isInteger(supplied) && supplied >= 400 && supplied <= 599 ? supplied : 500
  let message
  if (status >= 500) message = 'Internal server error.'
  else if (error.type === 'entity.parse.failed') message = 'Invalid JSON request.'
  else if (status === 413) message = 'Request body is too large.'
  else if (invalidInput) message = 'Invalid request data.'
  else if (typeof error.message === 'string' && error.message.length <= 200) message = error.message
  else message = 'Invalid request.'
  if (status >= 500) {
    // Correlate errors without logging potentially sensitive error strings or paths.
    console.error(JSON.stringify({ event: 'api_error', requestId: req.requestId, status }))
  }
  res.status(status).json({ success: false, message, requestId: req.requestId })
}
