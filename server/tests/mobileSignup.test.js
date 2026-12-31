import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import app from '../src/app.js'
import {mobilePilot} from '../src/config/mobileSignup.js'
import {checks,pendingChecks} from '../src/services/managedVerification.js'
import {businessConfirmation,confirmation} from '../src/services/simpleSetup.js'

test('Mobile pilot is inert outside isolated tests even with a secret and switches',async()=>{
  const config={MOBILE_SIGNUP_PILOT:'true',MOBILE_OTP_SECRET:'s'.repeat(48),SIMPLE_SETUP_WORKSPACES:'*'}
  for(const NODE_ENV of ['production','development','staging',undefined])assert.equal(mobilePilot({...config,NODE_ENV}),false)
  assert.equal(mobilePilot({...config,NODE_ENV:'test',JWT_SECRET:config.MOBILE_OTP_SECRET}),false)
  assert.ok(mobilePilot({...config,NODE_ENV:'test'}))
  await request(app).get('/api/auth/mobile/ready').expect(404)
  await request(app).post('/api/auth/mobile/register/verify').send({code:'000000'}).expect(404)
})

test('Managed mobile workspace cannot self-certify or launch without evidence',async()=>{
  const req={workspace:{mobileLocal:true},localShop:true,body:{verified:true,approved:true,unregistered:true}}
  assert.deepEqual(await pendingChecks(req),checks)
  assert.deepEqual(await pendingChecks({...req,localShop:false}),checks)
  assert.deepEqual(await pendingChecks({workspace:{},localShop:false}),[])
})

test('Site preferences cannot grant publication or appear in professional entry',()=>{
  const details={name:'Shop',city:'Pune',offer:'Toys',language:'hinglish',category:'Retail',approved:true}
  assert.ok(confirmation.safeParse({...details,siteChoices:['booking','gallery']}).success)
  for(const siteChoices of [['publish'],['orders','orders'],[true],{orders:true}])
    assert.equal(confirmation.safeParse({...details,siteChoices}).success,false)
  assert.equal(confirmation.safeParse({...details,verified:true}).success,false)
  const {offer,...professional}=details
  assert.equal(businessConfirmation.safeParse({...professional,country:'India',intent:'team',siteChoices:[]}).success,false)
})
