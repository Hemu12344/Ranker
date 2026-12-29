import test from 'node:test'
import assert from 'node:assert/strict'
import { usableToken, sameSession, shouldExpireSession } from '../src/sessionPolicy.mjs'

test('stale and unauthenticated 401 responses do not expire the current session', () => {
  const context = { status: 401, url: '/auth/me', currentToken: 'new-token' }
  assert.equal(shouldExpireSession({ ...context, authorization: 'Bearer old-token' }), false)
  assert.equal(shouldExpireSession(context), false)
  assert.equal(shouldExpireSession({ ...context, authorization: 'Bearer new-token' }), true)
})

test('authentication challenge errors and temporary server failures do not expire a session', () => {
  const context = { status: 401, authorization: 'Bearer current', currentToken: 'current' }
  for (const url of ['/auth/login', '/auth/google/login', '/auth/mfa/verify', '/auth/register', '/workspaces/invitations/accept-login']) {
    assert.equal(shouldExpireSession({ ...context, url }), false)
  }
  assert.equal(shouldExpireSession({ ...context, url: '/auth/me', status: 503 }), false)
  assert.equal(shouldExpireSession({ ...context, url: '/auth/me', status: 429 }), false)
})

test('only an actual matching token is a valid session', () => {
  assert.equal(usableToken('null'), false)
  assert.equal(usableToken('undefined'), false)
  assert.equal(sameSession('old', 'new'), false)
  assert.equal(sameSession('valid', 'valid'), true)
})
