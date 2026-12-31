import test from 'node:test'
import assert from 'node:assert/strict'
import {dryRunInput,templates,validateRoutes} from '../scripts/india-sms.mjs'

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
