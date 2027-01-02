// No external carriers. Exercise actual MongoDB locks against an in-memory provider.
import mongoose from 'mongoose'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import StoreOrder from '../src/models/StoreOrder.js'
import {bookStep,parcelInput} from '../src/services/parcelDesk.js'
import {nextDeliveryProgress,canTransitionOrder} from '../src/services/storeOrders.js'

assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.RENDER)
const id=()=>new mongoose.Types.ObjectId()
const scope={workspaceId:id(),businessId:id()},actor=id()
const env={SHIPROCKET_PICKUP:'office',SHIPROCKET_BOOKING:'approved',SHIPROCKET_TOKEN:'test',
 SHIPROCKET_WORKSPACE_ID:String(scope.workspaceId),SHIPROCKET_BUSINESS_ID:String(scope.businessId),
 SHIPROCKET_DOCUMENT_HOSTS:'carrier.invalid'}
const make=()=>StoreOrder.create({...scope,reference:randomUUID(),items:[{name:'Trial',sku:'test',unitPriceMinor:10000,quantity:1,productId:id()}],
 deliveryPin:'302001',customerPhone:'+919876543210',customerName:'Test Only',deliveryAddress:'Test 123 road',
 subtotalMinor:10000,shippingMinor:500,totalMinor:10500,cash:true,status:'confirmed',fulfillmentMethod:'delivery'})
const opts={create:{email:'test@example.invalid',city:'Jaipur',state:'Rajasthan',length:10,breadth:8,height:2,weight:.5},
 assign:{courierId:123,acceptCharge:true},release:{remoteId:777}}
const pdf='https://carrier.invalid/trial.pdf?private=secret'
let calls=0,awb='',key='',lost=false,remoteStatus='NEW',amount=105
async function carrier(url,settings){
 assert.equal(settings.redirect,'error')
 const path=url.split('/external/')[1]
 const body=JSON.parse(settings.body||'null')
 const reply=data=>({ok:true,json:async()=>data})
 if(path==='orders/show/777'){
  assert.equal(settings.method,'GET')
  return reply({data:{channel_order_id:key,id:777,payment_method:'COD',customer_pincode:'302001',
   customer_phone:'9876543210',total:amount,status:remoteStatus,shipments:{id:555,order_id:777,awb}}})
 }
 calls++
 if(path==='orders/create/adhoc'){
  assert.equal(body.sub_total,100)
  key=body.order_id
  awb=''
  if(lost)throw Error('No response')
  return reply({order_id:777,shipment_id:555,status:'NEW'})
 }
 if(path==='courier/assign/awb'){
  assert.equal(body.courier_id,123)
  awb='TRIAL_123'
  return reply({awb_assign_status:1,response:{data:{shipment_id:555,order_id:777,courier_company_id:123,awb_code:awb,courier_name:'Trial'}}})
 }
 assert.deepEqual(body.shipment_id,[555])
 if(path==='courier/generate/pickup')return reply({pickup_status:1,response:{pickup_scheduled_date:'trial'}})
 if(path==='manifests/generate')return reply({status:1,manifest_url:pdf})
 if(path==='courier/generate/label')return reply({label_created:1,label_url:pdf})
 throw Error('unexpected route')
}
const doStep=(o,action,w=scope)=>bookStep(w,o._id,parcelInput.parse({action,approved:true,amountMinor:10500,
 revision:o.updatedAt.toISOString(),...opts[action]}),actor,env,carrier)
const load=o=>StoreOrder.findById(o._id).lean()
await mongoose.connect('mongodb://127.0.0.1:27017/parcel_'+randomUUID()+'?replicaSet=rs0')
try{
 let o=await make()
 assert.equal((await doStep(o,'create',{...scope,businessId:id()})).status,404)
 assert.equal((await doStep(o,'assign')).status,409)
 const both=await Promise.all([doStep(o,'create'),doStep(o,'create')])
 assert.deepEqual(both.map(r=>r.status).sort(),[200,409])
 assert.equal(calls,1)
 assert.equal((await doStep(o,'create')).status,409)
 for(const action of ['assign','pickup','manifest','label']){
  o=await load(o)
  assert.equal(nextDeliveryProgress(o,'dispatched'),action==='label')
  assert.equal(canTransitionOrder(o,'cancelled'),false)
  const result=await doStep(o,action)
  assert.equal(result.status,200,action)
  if(['manifest','label'].includes(action))assert.equal(result.document,pdf)
 }
 o=await load(o)
 assert.equal(o.shipment.awb,awb)
 assert(!JSON.stringify(o).includes('private=secret'))
 assert.equal(calls,5)
 o=await make()
 await doStep(o,'create')
 amount=1
 assert.equal((await doStep(await load(o),'assign')).status,409)
 assert.equal(calls,6)
 assert.equal((await load(o)).parcel.review,true)
 amount=105
 lost=true
 o=await make()
 assert.equal((await doStep(o,'create')).status,409)
 o=await load(o)
 assert(o.parcel.review)
 assert.equal((await doStep(o,'create')).status,409)
 assert.equal((await doStep(o,'release')).status,409)
 remoteStatus='CANCELLED'
 assert.equal((await doStep(o,'release')).status,200)
 o=await load(o)
 assert.equal(o.parcelCancellation.remoteId,777)
 assert(!o.parcel)
 assert.equal((await doStep(o,'create')).status,409)
 assert.equal(calls,7)
 console.log('PASS isolated parcel, double submission, AWB, pickup, manifest, label privacy, changed totals, review, verified cancellation')
}finally{
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
