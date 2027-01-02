import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import request from 'supertest'
import {gate} from '../scripts/stage/gate.mjs'
import {buyerTrackingAllowed,carrierReader} from '../src/services/carrierStatus.js'

const scope={workspaceId:'one',businessId:'company'}
const env={SHIPROCKET_TOKEN:'fixture',SHIPROCKET_WORKSPACE_ID:'one',SHIPROCKET_BUSINESS_ID:'company',SHIPROCKET_BUYER_STATUS_ENABLED:'true'}
const order={...scope,_id:'purchase',buyerId:'buyer',paymentMode:'live',paymentStatus:'paid',status:'confirmed',
 fulfillmentMethod:'delivery',deliveryProgress:'dispatched',shipment:{awb:'Parcel-302'}}

test('buyer refresh requires an enabled merchant, matching tenant and eligible account order',()=>{
 assert.equal(buyerTrackingAllowed(order,scope,env),true)
 for(const patch of [{buyerId:''},{refundPending:true},{refundedMinor:1},{paymentStatus:'unpaid'},{workspaceId:'two'},
  {businessId:'other'},{status:'completed'},{shipment:{awb:'Invalid/123'}},{testOrder:true},{fulfillmentMethod:'pickup'}])
  assert.equal(buyerTrackingAllowed({...order,...patch},scope,env),false)
 for(const patch of [{SHIPROCKET_BUYER_STATUS_ENABLED:''},{SHIPROCKET_TOKEN:''},{SHIPROCKET_BUSINESS_ID:'other'}])
  assert.equal(buyerTrackingAllowed(order,scope,{...env,...patch}),false)
})
test('carrier cache coalesces requests per buyer and order, expires, and drops unsafe responses',async()=>{
 let calls=0,time=1000,message='IN TRANSIT'
 const read=carrierReader(async()=>{
  calls++
  return Response.json({tracking_data:{shipment_track:[{awb_code:order.shipment.awb,current_status:message,address:'private'}]}})
 },()=>time)
 const get=(patch={})=>read({...order,...patch},scope,env)
 const [first,second]=await Promise.all([get(),get()])
 assert.equal(calls,1)
 assert.deepEqual(first,second)
 assert.deepEqual(first,{status:'In transit',checkedAt:new Date(time).toISOString()})
 await get({buyerId:'another'})
 await get({_id:'different'})
 assert.equal(calls,3)
 await assert.rejects(get({refundPending:true}))
 time+=60000
 message='Delivered at private address'
 await assert.rejects(get())
 message='Delivered'
 assert.equal((await get()).status,'Delivered')
 assert.equal(calls,5)
})

test('private review binds credentials and new tokens to the issuing cookie, exports milestones without content and ends on lock',async()=>{
 const origin='https://preview.invalid',code='isolated-test'
 let sequence=0
 const app=gate({origin,digest:createHash('sha256').update(code).digest(),until:Date.now()+60000},
  async()=>({email:'trial'+(++sequence)+'@example.invalid',password:'fixture'}))
 const resource='/api/presence/manage/'+'a'.repeat(24)
 app.post('/api/auth/login',(req,res)=>res.json({data:{token:'bearer'+sequence}}))
 app.post('/api/experience/simple/confirm',(req,res)=>res.sendStatus(201))
 app.put(resource,(req,res)=>res.sendStatus(req.query.stale?409:200))
 app.get(resource,(req,res)=>res.sendStatus(200))
 const open=async()=> (await request(app).post('/_stage/open').set('Origin',origin).type('form').send({code}).expect(303)).headers['set-cookie'][0].split(';')[0]
 const send=(cookie,path,method='post',bearer='')=>{
   const r=request(app)[method](path).set('Origin',origin).set('Cookie',cookie)
   if(bearer)r.set('Authorization','Bearer '+bearer)
   return r
 }
 await request(app).get('/_stage/checks').expect(401)
 const a=await open(),b=await open()
 const credentials=(await send(a,'/_stage/profile').send({profile:'store'}).expect(200)).body
 const login=cookie=>send(cookie,'/api/auth/login').send(credentials)
 const token=(await login(a).expect(200)).body.data.token
 await send(b,'/_stage/profile').send({profile:'store'}).expect(200)
 await login(b).expect(401)
 await send(b,resource,'get',token).expect(401)
 const report=async cookie=>(await send(cookie,'/_stage/checks','get').expect(200)).body.checks
 assert.deepEqual(await report(b),{})
 await send(a,'/api/experience/simple/confirm','post',token).expect(201)
 await send(a,resource+'?stale=true','put',token).expect(409)
 assert.deepEqual(Object.keys((await report(a)).store),['opened','confirmed'])
 await send(a,resource,'put',token).expect(200)
 await send(a,resource,'get',token).expect(200)
 assert.equal((await report(a)).store.reopened,undefined)
 const fresh=(await login(a).expect(200)).body.data.token
 await send(a,resource,'get',fresh).expect(200)
 const checks=(await report(a)).store
 assert.deepEqual(Object.keys(checks),['opened','confirmed','saved','reopened'])
 for(const instant of Object.values(checks))assert.equal(new Date(instant).toISOString(),instant)
 await send(a,'/_stage/close').expect(303)
 await send(a,resource,'get',fresh).expect(401)
 await send(b,resource,'get',fresh).expect(401)
})
