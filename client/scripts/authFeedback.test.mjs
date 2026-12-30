import test from 'node:test'
import assert from 'node:assert/strict'
import { authFeedback, retrySeconds, formatWait } from '../src/authFeedback.mjs'

test('HTML 429 is not mistaken for mail delivery failure', () => {
  const result = authFeedback({response:{status:429, data:'Too many requests',headers:{'retry-after':'336'}}},'send')
  assert.equal(result.title,'Too many attempts')
  assert.equal(result.retryAfter,336)
  assert.equal(result.resendOnly,false)
  assert.equal(formatWait(result.retryAfter),'5:36')
})
test('JSON retry duration works when headers are not exposed', () => {
  assert.equal(authFeedback({response:{status:429,data:{retryAfter:89}}},'verify').retryAfter,89)
})
test('resend-only cooldown does not imply verification is blocked', () => {
  const result=authFeedback({response:{status:429,data:{code:'OTP_RESEND_COOLDOWN',retryAfter:60}}},'send')
  assert.equal(result.resendOnly,true)
  assert.equal(result.retryAfter,60)
})
test('older backend cooldown response stays compatible', () => {
  assert.equal(authFeedback({response:{status:429,data:{message:'Use the latest email or wait one minute before resending.'}}},'send').resendOnly,true)
})
test('supports HTTP date and a conservative fallback', () => {
  assert.equal(retrySeconds({headers:{'retry-after':'Wed, 30 Dec 2026 13:30:00 GMT'}},60,Date.parse('Wed, 30 Dec 2026 13:29:00 GMT')),60)
  assert.equal(authFeedback({response:{status:429}},'login').retryAfter,900)
})
test('raw API errors are not shown to customers', () => {
  assert.equal(authFeedback({response:{status:500,data:{message:'database internal password'}}}).title,'Service temporarily unavailable')
  assert.equal(authFeedback({response:{status:503,data:{code:'OTP_DELIVERY_FAILED'}}},'send').title,'Could not send the code')
  assert.equal(authFeedback({response:{status:400}},'verify').title,'Code not accepted')
  assert.equal(authFeedback({response:{status:401}},'login').title,'Unable to sign in')
  assert.equal(authFeedback({request:{}}).title,'Connection interrupted')
  assert.equal(authFeedback({code:'ECONNABORTED'}).title,'Request timed out')
})
