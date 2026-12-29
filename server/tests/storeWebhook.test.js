import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {validWebhookSignature} from '../src/routes/storePayments.js'
test('webhook signature binds raw bytes to merchant-specific secret',()=>{
 const body=Buffer.from('{"event":"payment.captured"}')
 const secret='test-only-secret-for-unit-testing'
 const signature=createHmac('sha256',secret).update(body).digest('hex')
 assert.equal(validWebhookSignature(body,signature,secret),true)
 assert.equal(validWebhookSignature(Buffer.from('{"event": "payment.captured"}'),signature,secret),false)
 assert.equal(validWebhookSignature(body,signature,'different-merchant-secret'),false)
 assert.equal(validWebhookSignature(body,'bad',secret),false)
 assert.equal(validWebhookSignature(body.toString(),signature,secret),false)
})
