import test from 'node:test'
import assert from 'node:assert/strict'
import {enrollment,verificationStep} from '../src/services/registrationChecks.js'
import {smsScope,templates,smsInput} from '../src/services/indiaSMS.js'

test('New, existing, Google and invited customers need both codes when enrolled',()=>{
  const user={emailVerified:true,platformRole:'user'}
  assert.equal(enrollment({}),false)
  assert.equal(verificationStep(user,{OTP_ENROLLMENT:'new'}),null)
  assert.equal(verificationStep({...user,signupEmailRequired:true},{}),'email')
  assert.equal(verificationStep({...user,signupEmailRequired:true,signupEmailAt:new Date()},{}),null)
  assert.equal(verificationStep(user,{OTP_ENROLLMENT:'all'}),'email')
  assert.equal(verificationStep({...user,platformRole:'super_admin'},{OTP_ENROLLMENT:'all'}),null)
  assert.equal(verificationStep({...user,emailVerified:false},{}),'email')
  const pending={...user,dualVerification:true}
  assert.equal(verificationStep(pending,{}),'email')
  assert.equal(verificationStep({...pending,signupMobileAt:new Date()},{}),'email')
  assert.equal(verificationStep({...pending,signupEmailAt:new Date()},{}),'phone')
  assert.equal(verificationStep({...pending,signupEmailAt:new Date(),signupMobileAt:new Date()},{}),null)
})

test('Live SMS requires both approvals, six IDs, an exact site origin, a separate key and a capped budget',()=>{
  const env={NODE_ENV:'production',MOBILE_OTP_SECRET:'a'.repeat(48),SMS_MAX_USD:'0.01',
    AWS_ACCESS_KEY_ID:'fixture',AWS_SECRET_ACCESS_KEY:'fixture',SMS_LIVE_APPROVED:'true',
    SMS_DLT_APPROVED:'true',SMS_SENDER_ID:'DEMOID',SMS_ENTITY_ID:'100',SMS_DAILY_LIMIT:'25',
    ...Object.fromEntries(templates().map(({idKey},i)=>[idKey,String(i+10)]))}
  const origin='https://growbhaya.com'
  assert.equal(smsScope(origin,env).limit,25)
  for(const key of Object.keys(env))assert.equal(smsScope(origin,{...env,[key]:''}),null,key)
  for(const origin of ['https://growbhaya.com.invalid','http://growbhaya.com','https://growbhaya.amplify.app',undefined])
    assert.equal(smsScope(origin,env),null)
  for(const extra of [{JWT_SECRET:env.MOBILE_OTP_SECRET},{SMS_MAX_USD:'0.071'},{SMS_TEMPLATE_WWW_EN:env.SMS_TEMPLATE_APEX_EN},{SMS_DAILY_LIMIT:'51'},{SMS_DAILY_LIMIT:'0'},
    {NODE_ENV:'staging'},{GROWBHAYA_PILOT_STAGING:'true'}])assert.equal(smsScope(origin,{...env,...extra}),null)
  for(const row of templates()){
    const {host}=smsScope('https://'+row.host,env)
    const input=smsInput({host,language:row.language,destination:'+919000000000',code:'012345'},env)
    assert.ok(input.MessageBody.endsWith('\n\n@'+host+' #012345'))
    assert.equal(input.DestinationCountryParameters.IN_TEMPLATE_ID,env[row.idKey])
    assert.equal(input.DryRun,true)
  }
})
