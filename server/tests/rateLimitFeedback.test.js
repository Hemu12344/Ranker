import test from 'node:test'
import assert from 'node:assert/strict'
import { rateLimitFeedback } from '../src/middleware/rateLimitFeedback.js'

test('rate-limit response preserves actual Retry-After and correlation ID', () => {
  const headers = new Map()
  const res = {
    getHeader: key => headers.get(key),
    setHeader: (key, value) => headers.set(key, value),
    status(code) { this.statusCode = code; return this },
    json(value) { this.body = value; return this }
  }
  rateLimitFeedback('account')({ requestId: 'fixture', rateLimit: { resetTime: new Date(Date.now()+336000) } }, res)
  assert.equal(res.statusCode, 429)
  assert.equal(res.body.code, 'RATE_LIMITED')
  assert.equal(res.body.scope, 'account')
  assert.equal(res.body.requestId, 'fixture')
  assert.ok(res.body.retryAfter >= 335 && res.body.retryAfter <= 336)
  assert.equal(headers.get('Retry-After'), String(res.body.retryAfter))
})
