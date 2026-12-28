import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {pilotConfig,forBusiness,forSender,verifySignature,incomingTexts,canReply,verifyNumber,sendText,REPLY_WINDOW_MS} from '../src/services/whatsappPilot.js'

const c={workspaceId:'a'.repeat(24),businessId:'b'.repeat(24),wabaId:'12345',phoneNumberId:'67890',accessToken:'test-token'}
const env={WHATSAPP_API_ENABLED:'true',WHATSAPP_SEND_ENABLED:'true',WHATSAPP_APP_SECRET:'x'.repeat(32),WHATSAPP_VERIFY_TOKEN:'y'.repeat(32),WHATSAPP_GRAPH_VERSION:'v27.0',WHATSAPP_PILOT_CONNECTIONS:JSON.stringify([c])}
const config=pilotConfig(env),connection=forBusiness(config,c.workspaceId,c.businessId)
test('pilot off by default and config fails closed',()=>{
 assert.equal(pilotConfig({}),null)
 assert.equal(pilotConfig({...env,WHATSAPP_VERIFY_TOKEN:'short'}),null)
 assert.equal(pilotConfig({...env,WHATSAPP_PILOT_CONNECTIONS:JSON.stringify([c,{...c,businessId:'c'.repeat(24)}])}),null)
 assert.equal(forBusiness(config,'c'.repeat(24),c.businessId),undefined)
 assert.equal(forSender(config,'99999',c.phoneNumberId),undefined)
 assert.ok(connection.binding)
})
test('signature authenticates original raw bytes',()=>{
 const body=Buffer.from('{"hello":true}')
 const sig='sha256='+createHmac('sha256',config.secret).update(body).digest('hex')
 assert.equal(verifySignature(body,sig,config.secret),true)
 assert.equal(verifySignature(Buffer.from('{"hello":false}'),sig,config.secret),false)
 assert.equal(verifySignature(body,'invalid',config.secret),false)
})
test('only verified configured sender combination and inbound text are routed',()=>{
 const time=Date.now(), message={id:'wamid.TEST',type:'text',from:'919999999999',timestamp:String(Math.floor(time/1000)),text:{body:'hi'}}
 const input={object:'whatsapp_business_account',entry:[{id:c.wabaId,changes:[{field:'messages',value:{metadata:{phone_number_id:c.phoneNumberId},messages:[message,{...message,type:'image'},{...message,id:'invalid'}]}}]}]}
 assert.equal(incomingTexts(input,config,time).length,1)
 assert.equal(incomingTexts(input,config,time)[0].connection.binding,connection.binding)
 input.entry[0].id='55555'
 assert.equal(incomingTexts(input,config,time).length,0)
})
test('reply window rejects expired and future messages',()=>{
 const now=Date.now()
 assert.equal(canReply(new Date(now-1000),now),true)
 assert.equal(canReply(new Date(now-REPLY_WINDOW_MS),now),false)
 assert.equal(canReply(new Date(now+1),now),false)
})
test('phone number verified against WABA and reply uses only mapped sender',async()=>{
 const seen=[]
 const mock=async(url,options)=>{seen.push({url,options});return {ok:true,json:async()=>url.includes('/phone_numbers')?{data:[{id:c.phoneNumberId,display_phone_number:'+91 9999999999',verified_name:'Pilot'}]}:{messages:[{id:'wamid.OK'}]}}}
 const verified=await verifyNumber(config,connection,mock)
 assert.equal(verified.verifiedName,'Pilot')
 assert.equal(await sendText(config,connection,'919888888888','Thanks',mock),'wamid.OK')
 assert.match(seen[1].url,/\/67890\/messages$/)
 assert.equal(JSON.parse(seen[1].options.body).to,'919888888888')
 assert.equal(seen[1].options.headers.Authorization,'Bearer test-token')
 await assert.rejects(()=>sendText({...config,sending:false},connection,'919888888888','Thanks',mock))
 await assert.rejects(()=>verifyNumber(config,{...connection,phoneNumberId:'00000'},mock))
})
