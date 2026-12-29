import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import request from 'supertest'
import app from '../src/app.js'
import { createHealthRouter } from '../src/routes/health.routes.js'
import { requestId, safeError } from '../src/middleware/requestSafety.js'

test('readiness distinguishes connected, connecting and disconnected database states', async () => {
  let state = 1
  const service = express().use('/health', createHealthRouter(() => state))
  const good = await request(service).get('/health').expect(200)
  assert.equal(good.body.success, true)
  assert.equal(good.body.status, 'ready')
  assert.equal(good.headers['cache-control'], 'no-store')
  for (const value of [0, 2, 3]) {
    state = value
    const bad = await request(service).get('/health/ready').expect(503)
    assert.equal(bad.body.success, false)
    assert.equal(bad.body.status, 'not_ready')
    assert.equal((await request(service).get('/health/live').expect(200)).body.status, 'alive')
  }
})

test('public health route is mounted and reports unavailable database honestly in isolated tests', async () => {
  const response = await request(app).get('/api/health').expect(503)
  assert.equal(response.body.success, false)
  await request(app).get('/api/health/live').expect(200)
})

test('request IDs are generated rather than accepted from callers', async () => {
  const a = await request(app).get('/api/health/live').set('X-Request-ID', 'forged').expect(200)
  const b = await request(app).get('/api/health/live').expect(200)
  assert.match(a.headers['x-request-id'], /^[0-9a-f-]{36}$/)
  assert.notEqual(a.headers['x-request-id'], b.headers['x-request-id'])
  assert.notEqual(a.headers['x-request-id'], 'forged')
})

test('malformed JSON is sanitized and correlated without echoing submitted values', async () => {
  const r = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"password":"SECRET_TEST_VALUE"---').expect(400)
  assert.equal(r.body.message, 'Invalid JSON request.')
  assert.equal(r.body.requestId, r.headers['x-request-id'])
  assert.ok(!JSON.stringify(r.body).includes('SECRET_TEST_VALUE'))
})

test('large bodies receive bounded public error', async () => {
  const r = await request(app).post('/api/auth/login').send({ example: 'x'.repeat(25_000) }).expect(413)
  assert.equal(r.body.message, 'Request body is too large.')
})

test('unexpected server errors never expose their original message', async () => {
  const service = express().use(requestId)
  service.get('/test', () => { throw new Error('private credential value') })
  service.use(safeError)
  const r = await request(service).get('/test').expect(500)
  assert.equal(r.body.message, 'Internal server error.')
  assert.equal(r.body.requestId, r.headers['x-request-id'])
  assert.ok(!JSON.stringify(r.body).includes('credential'))
})
