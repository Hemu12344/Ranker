import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,smsScope} from '../src/services/indiaSMS.js'
import {sendVerifyCode} from '../src/services/twilioVerify.js'
const rows=templates()
const env={NODE_ENV:'production',MOBILE_OTP_SECRET:'a'.repeat(48),SMS_DLT_APPROVED:'true',SMS_LIVE_APPROVED:'true',
  SMS_DAILY_LIMIT:'10',SMS_PROVIDER:'twilio-verify',TWILIO_VERIFY_APPROVED:'true',
  TWILIO_API_KEY_SID:'SK'+'b'.repeat(32),TWILIO_API_KEY_SECRET:'c'.repeat(32),TWILIO_VERIFY_SID:'VA'+'a'.repeat(32),
  ...Object.fromEntries(rows.map((row,i)=>['TWILIO_'+row.idKey,'HJ'+String(i).repeat(32)]))}
const input={host:'growbhaya.com',language:'en',code:'005419',destination:'+919000000001'}
const accepted={sid:'VE'+'d'.repeat(32),status:'pending',to:input.destination,channel:'sms',service_sid:env.TWILIO_VERIFY_SID}
test('Verify is explicitly opted in with a domestic route and shared cap, without fallback',()=>{
  const site='https://growbhaya.com'
  assert.deepEqual(smsScope(site,env),{host:'growbhaya.com',limit:10,provider:'twilio-verify'})
  for(const key of Object.keys(env))assert.equal(smsScope(site,{...env,[key]:''}),null,key)
  for(const patch of [{GROWBHAYA_PILOT_STAGING:'true'},{SMS_PROVIDER:'sms'},{SMS_DAILY_LIMIT:'51'},
    {TWILIO_SMS_TEMPLATE_WWW_HI:env.TWILIO_SMS_TEMPLATE_APEX_HI}])assert.equal(smsScope(site,{...env,...patch}),null)
  assert.equal(smsScope('https://preview.growbhaya.com',env),null)
})
test('Twilio Verify sends the same challenge code once using the correct language and origin',async()=>{
  for(const row of rows){
    let n=0
    await sendVerifyCode({...input,...row},rows,env,async(url,options)=>{
      n++
      assert.equal(url,'https://verify.twilio.com/v2/Services/'+env.TWILIO_VERIFY_SID+'/Verifications')
      assert.equal(options.redirect,'error')
      assert.equal(options.body.get('CustomCode'),input.code)
      assert.equal(options.body.get('TemplateSid'),env['TWILIO_'+row.idKey])
      assert.equal(options.body.get('Locale'),row.language==='hi'?'hi':'en')
      return {status:201,json:async()=>accepted}
    })
    assert.equal(n,1)
  }
})
test('Bad destination, timeouts, misaddressed or malformed results fail closed without provider data',async()=>{
  await assert.rejects(sendVerifyCode({...input,destination:'+15555555555'},rows,env,()=>assert.fail()),/^Error: SMS unavailable$/)
  for(const result of [{to:'+15555555555'},{channel:'call'},{status:'approved'},{sid:null},{service_sid:'bad'},null]){
    let calls=0
    await assert.rejects(sendVerifyCode(input,rows,env,async()=>{
      calls++
      if(!result)throw Error(input.destination)
      return {status:201,json:async()=>({...accepted,...result})}
    }),/^Error: SMS delivery not accepted$/)
    assert.equal(calls,1)
  }
})
