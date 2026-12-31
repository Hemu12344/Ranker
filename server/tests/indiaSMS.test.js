import test from 'node:test'
import assert from 'node:assert/strict'
import {dryRunInput,inspectAccount,templates,validateRoutes} from '../scripts/india-sms.mjs'

const config={SMS_TEST_RECIPIENT:'+919000000000',SMS_MAX_USD:'0.01',SMS_SENDER_ID:'DEMOID',SMS_ENTITY_ID:'100',
  ...Object.fromEntries(templates().map(({idKey},i)=>[idKey,String(i+1)]))}
test('AWS validation uses exact India templates for both origins, one segment and no delivery',async()=>{
  const commands=[]
  await validateRoutes({send:async cmd=>{commands.push(cmd.input)}},config)
  assert.equal(commands.length,6)
  assert.equal(new Set(commands.map(c=>c.DestinationCountryParameters.IN_TEMPLATE_ID)).size,6)
  for(const [i,input] of commands.entries()){
    assert.equal(input.DryRun,true)
    assert.equal(input.TimeToLive,300)
    assert.equal(input.MessageType,'TRANSACTIONAL')
    assert.equal(input.MaxPrice,config.SMS_MAX_USD)
    assert.equal(input.DestinationCountryParameters.IN_ENTITY_ID,config.SMS_ENTITY_ID)
    assert.ok(input.MessageBody.endsWith('\n\n@'+templates()[i].host+' #000000'))
    assert.equal(input.MessageBody.match(/000000/g).length,2)
    assert.ok(input.MessageBody.length<=(templates()[i].language==='hi'?70:160))
  }
})
test('No partial validation if a template is missing or input is unsafe',async()=>{
  const client={send:async()=>assert.fail('unexpected call')}
  for(const extra of [{SMS_TEMPLATE_WWW_HINGLISH:''},{SMS_TEST_RECIPIENT:'+12025550100'},{SMS_MAX_USD:'0.00'},{SMS_SENDER_ID:'any'}]){
    await assert.rejects(validateRoutes(client,{...config,...extra}),/Missing or invalid/)
  }
  assert.throws(()=>dryRunInput({language:'en',host:'preview.invalid'},config))
  assert.throws(()=>dryRunInput({language:'__proto__',host:'growbhaya.com'},config))
})

test('Vi numeric drafts render both occurrences identically and keep the exact WebOTP suffix',()=>{
  const messages={
    en:'Your Growbhaya code is 000000. Do not share it.',
    hi:'Growbhaya कोड 000000। किसी को न दें।',
    hinglish:'Growbhaya OTP 000000. Kisi ko na batayein.',
  }
  for(const row of templates()){
    const expected=messages[row.language]+'\n\n@'+row.host+' #000000'
    assert.equal(row.text,expected.replaceAll('000000','{#num#}'))
    assert.equal(dryRunInput(row,{...config,SMS_MAX_USD:'0.004'}).MessageBody,expected)
  }
})

test('A reused DLT ID or excessive pilot price stops the whole batch before AWS',async()=>{
  const client={send:async()=>assert.fail('unexpected call')}
  for(const extra of [{SMS_TEMPLATE_WWW_HI:config.SMS_TEMPLATE_APEX_HI},
    {SMS_MAX_USD:'0.01001'},{SMS_MAX_USD:'0.071'}]){
    await assert.rejects(validateRoutes(client,{...config,...extra}),/Missing or invalid/)
  }
})

test('Pre-registration check reads only account tier and the SMS limit, without leaking identifiers',async()=>{
  const calls=[]
  const client={send:async command=>{
    calls.push(command.constructor.name)
    return {
      AccountAttributes:[{Name:'ACCOUNT_TIER',Value:'SANDBOX'},{Name:'DEFAULT_PROTECT_CONFIGURATION_ID',Value:'private'}],
      SpendLimits:[{Name:'VOICE_MESSAGE_MONTHLY_SPEND_LIMIT',MaxLimit:42},
        {Name:'TEXT_MESSAGE_MONTHLY_SPEND_LIMIT',Overridden:false,EnforcedLimit:0,MaxLimit:1}],
    }
  }}
  assert.deepEqual(await inspectAccount(client),{tier:'SANDBOX',monthlyLimitUSD:1,indiaSender:'not checked'})
  assert.deepEqual(calls,['DescribeAccountAttributesCommand','DescribeSpendLimitsCommand'])
  await assert.rejects(inspectAccount(client,'not-valid'),/Invalid sender/)
  assert.equal(calls.length,2)
})

test('Read-only check requires an exact registered Indian transactional identity',async()=>{
  const sender={SenderId:'DEMOID',IsoCountryCode:'IN',Registered:true,MessageTypes:['TRANSACTIONAL']}
  for(const change of [null,{Registered:false},{IsoCountryCode:'GB'},{SenderId:'ANOTHR'},{MessageTypes:['PROMOTIONAL']}]){
    const client={send:async command=>{
      switch(command.constructor.name){
        case 'DescribeAccountAttributesCommand':return {AccountAttributes:[{Name:'ACCOUNT_TIER',Value:'PRODUCTION'}]}
        case 'DescribeSpendLimitsCommand':return {SpendLimits:[{Name:'TEXT_MESSAGE_MONTHLY_SPEND_LIMIT',
          Overridden:true,EnforcedLimit:2,MaxLimit:100}]}
        case 'DescribeSenderIdsCommand':
          assert.deepEqual(command.input,{SenderIds:[{SenderId:'DEMOID',IsoCountryCode:'IN'}]})
          return {SenderIds:[{...sender,...change,RegistrationId:'private'}]}
        default:assert.fail('unexpected command')
      }
    }}
    assert.deepEqual(await inspectAccount(client,'DEMOID'),{
      tier:'PRODUCTION',monthlyLimitUSD:2,indiaSender:change?'unconfirmed':'registered',
    })
  }
})
