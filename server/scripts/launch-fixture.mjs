import businesses from '../src/routes/business.routes.js'
import assert from 'node:assert/strict'
import {Buyer} from '../src/services/storeBuyer.js'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import {recoverFixture} from './recovery-drill.mjs'
import { performance } from 'node:perf_hooks'
import express from 'express'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import presence, { Presence } from '../src/routes/presence.js'
import health from '../src/routes/health.routes.js'
import Workspace from '../src/models/workspace.js'
import Business from '../src/models/Business.js'
import User from '../src/models/user.js'
import StoreProduct from '../src/models/StoreProduct.js'
import {StorePricing} from '../src/services/storePricing.js'
import StoreOrder from '../src/models/StoreOrder.js'

const suffix=randomBytes(8).toString('hex')
const source='growbhaya_launch_'+suffix,restore='growbhaya_restore_'+suffix
const uri = 'mongodb://127.0.0.1:27017/'+source+'?replicaSet=rs0'
assert.equal(process.env.NODE_ENV,'test')
assert.equal(process.env.CI, 'true', 'Run only in the isolated CI environment')
assert.ok(process.env.JWT_SECRET?.length >= 32)
await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 })
const app = express()
// CI-only loopback proxy simulates distinct guest and signed-in customers.
app.set('trust proxy','loopback')
app.use(express.json())
app.use('/businesses',businesses)
app.use('/health', health)
app.use('/presence', presence)
const server = app.listen(0, '127.0.0.1')
await new Promise(resolve => server.once('listening', resolve))
const base = 'http://127.0.0.1:' + server.address().port
async function request(path, status, { method = 'GET', body, token, buyer } = {}) {
  const res = await fetch(base + path, {
    method, headers: {'Content-Type':'application/json', ...(buyer?{'X-Forwarded-For':'192.0.2.15','X-Store-Session':buyer}:{}), ...(token ? {Authorization:'Bearer '+token} : {})},
    body: body ? JSON.stringify(body) : undefined
  })
  const raw = await res.text()
  assert.equal(res.status, status, method + ' ' + path + ': ' + raw)
  return raw && res.headers.get('content-type')?.includes('application/json') ? JSON.parse(raw) : null
}
const id = () => new mongoose.Types.ObjectId()
const ref = () => randomBytes(16).toString('hex')
async function fixture(name) {
  const workspaceId = id(), businessId = id(), userId = id(), viewerId = id()
  await Workspace.collection.insertOne({_id:workspaceId,name,plan:'growth',status:'active',billingMode:'manual',paidEndsAt:new Date(Date.now()+86400000)})
  await Business.collection.insertOne({_id:businessId,workspaceId,name,isActive:true})
  for(const [uid,role] of [[userId,'owner'],[viewerId,'client_viewer']]) {
    await User.collection.insertOne({_id:uid,name:role,email:uid+'@example.invalid',status:'active',emailVerified:true,tokenVersion:0,memberships:[{workspace:workspaceId,role,status:'active'}]})
  }
  const token = uid => jwt.sign({userId:String(uid),workspaceId:String(workspaceId),tokenVersion:0},process.env.JWT_SECRET,{expiresIn:'10m'})
  return {workspaceId,businessId,owner:token(userId),viewer:token(viewerId),manage:'/presence/manage/'+businessId,public:'/presence/public/'+name}
}
try {
  await Promise.all([Buyer.init(),Presence.init(),StoreOrder.init(),StoreProduct.init(),StorePricing.init()])
  const a = await fixture('fixture-alpha'), b = await fixture('fixture-bravo')
  process.env.REGISTRATION_TEST_WORKSPACES = [a.workspaceId,b.workspaceId].join(',')
  const profile = name => ({name,location:'Demo',about:'Synthetic store for CI',hours:'',whatsapp:'',theme:'Forest',catalogue:['Rice'],website:{enabled:true,design:'Modern',headline:name,tagline:'',cta:'',aboutTitle:'',gallery:false,services:[],faq:[],commerce:{mode:'manual',supportEmail:'',delivery:'',refund:'',terms:'',privacy:''}}})
  for(const [f,name] of [[a,'fixture-alpha'],[b,'fixture-bravo']]) {
    await request(f.manage,409,{method:'PUT',token:f.owner,body:{action:'publish',revision:0,handle:name,profile:profile(name)}})
    const registration='/businesses/'+f.businessId+'/registration'
    await request(registration,403,{method:'POST',token:f.viewer,body:{unregistered:true}})
    await request(registration,200,{method:'POST',token:f.owner,body:{unregistered:true}})
    await request(f.manage,201,{method:'PUT',token:f.owner,body:{action:'publish',revision:0,handle:name,profile:profile(name)}})
  }
  await request(a.manage+'/products',401)
  await request(a.manage+'/products',403,{token:a.viewer})
  await request(a.manage+'/products',404,{token:b.owner})
  const product = {sku:'RICE',name:'Rice',category:'Grains',description:'CI fixture',priceMinor:14900,stock:5,active:true}
  await request(a.manage+'/products',400,{method:'POST',token:a.owner,body:{...product,variantGroup:'Rice'}})
  const created = (await request(a.manage+'/products',201,{method:'POST',token:a.owner,body:{...product,variantGroup:'Rice',variantLabel:'1 kg'}})).data
  const larger = (await request(a.manage+'/products',201,{method:'POST',token:a.owner,body:{...product,sku:'RICE-2KG',name:'Rice large',variantGroup:'Rice',variantLabel:'2 kg',priceMinor:27900,stock:7}})).data
  await request(b.manage+'/products',201,{method:'POST',token:b.owner,body:{...product,name:'Other shop rice'}})
  const catalogue=(await request(a.public+'/products',200)).data
  assert.equal(catalogue.find(p=>p._id===created._id).variantLabel,'1 kg')
  assert.equal(catalogue.find(p=>p._id===larger._id).priceMinor,27900)
  assert.equal((await request(b.public+'/products',200)).data[0].name,'Other shop rice')
  const reference=ref(), phone='+919000000001'
  const payload={reference,name:'CI Buyer',phone,consent:true,fulfillmentMethod:'pickup',items:[{productId:created._id,quantity:2}]}
  const order=(await request(a.public+'/orders',201,{method:'POST',body:payload})).data
  assert.equal(order.totalMinor,29800)
  await request(a.public+'/orders',200,{method:'POST',body:payload})
  await request(b.public+'/orders',409,{method:'POST',body:{...payload,reference:ref()}})
  assert.equal((await StoreProduct.findById(created._id)).stock,3)
  assert.equal((await StoreProduct.findById(larger._id)).stock,7)
  assert.equal(await StoreOrder.countDocuments({reference}),1)
  const lookup={reference,phone}
  await request(b.public+'/orders/track',404,{method:'POST',body:lookup})
  await request(a.public+'/orders/track',404,{method:'POST',body:{reference,phone:'+919000000002'}})
  await request(a.public+'/orders/feedback',409,{method:'POST',body:{...lookup,rating:5,comment:'fixture'}})
  const persisted=await StoreOrder.findOne({reference})
  assert.equal(persisted.items[0].variantLabel,'1 kg')
  const ownerOrder=a.manage+'/orders/'+persisted._id
  await request(ownerOrder+'/status',200,{method:'PATCH',token:a.owner,body:{status:'confirmed'}})
  await request(ownerOrder+'/progress',200,{method:'PATCH',token:a.owner,body:{progress:'ready'}})
  await request(ownerOrder+'/status',200,{method:'PATCH',token:a.owner,body:{status:'fulfilled'}})
  const tracking=(await request(a.public+'/orders/track',200,{method:'POST',body:lookup})).data
  assert.equal(tracking.canLeaveFeedback,true)
  assert.equal(tracking.items[0].variantLabel,'1 kg')
  await request(a.public+'/orders/feedback',200,{method:'POST',body:{...lookup,rating:5,comment:'fixture'}})
  await request(a.public+'/orders/feedback',409,{method:'POST',body:{...lookup,rating:5,comment:'duplicate'}})
  const settings={revision:0,returns:{enabled:true,days:7},delivery:{enabled:true,feeMinor:3500,freeAboveMinor:50000,pins:['281001']},coupons:[{code:'SAVE10',type:'percent',value:10,minimumMinor:10000,maxUses:1,endsAt:'',active:true}]}
  await request(a.manage+'/pricing',200,{method:'PUT',token:a.owner,body:settings})
  const pricingInput={items:[{productId:larger._id,quantity:1}],couponCode:'SAVE10',fulfillmentMethod:'delivery',deliveryPin:'281001'}
  const quote=(await request(a.public+'/quote',200,{method:'POST',body:pricingInput})).data
  assert.equal(quote.totalMinor,28610)
  assert.equal(quote.shippingMinor,3500)
  assert.equal(quote.discountMinor,2790)
  await request(a.public+'/quote',400,{method:'POST',body:{...pricingInput,deliveryPin:'110001'}})
  const offerPayload={...pricingInput,name:'CI Buyer',phone,consent:true,deliveryAddress:'Fixture address',reference:ref(),expectedTotalMinor:1}
  await request(a.public+'/orders',400,{method:'POST',body:offerPayload})
  assert.equal((await StoreProduct.findById(larger._id)).stock,7)
  const discounted=(await request(a.public+'/orders',201,{method:'POST',body:{...offerPayload,reference:ref(),expectedTotalMinor:quote.totalMinor}})).data
  assert.equal(discounted.totalMinor,28610)
  assert.equal(discounted.couponCode,'SAVE10')
  assert.equal((await StoreProduct.findById(larger._id)).stock,6)
  await request(a.public+'/quote',400,{method:'POST',body:pricingInput})
  const returnLookup={reference:discounted.reference,phone}
  const returnBody={...returnLookup,reason:'Synthetic return request'}
  const returnOrder=await StoreOrder.findOne({reference:discounted.reference})
  const returnPath=a.manage+'/orders/'+returnOrder._id
  await request(a.public+'/orders/return',409,{method:'POST',body:returnBody})
  await request(returnPath+'/status',200,{method:'PATCH',token:a.owner,body:{status:'confirmed'}})
  await request(returnPath+'/status',200,{method:'PATCH',token:a.owner,body:{status:'fulfilled'}})
  assert.equal((await request(a.public+'/orders/track',200,{method:'POST',body:returnLookup})).data.canRequestReturn,true)
  await request(a.public+'/orders/return',201,{method:'POST',body:returnBody})
  await request(a.public+'/orders/return',409,{method:'POST',body:returnBody})
  await request(returnPath+'/return',409,{method:'PATCH',token:a.owner,body:{action:'receive',restock:true}})
  await request(returnPath+'/return',200,{method:'PATCH',token:a.owner,body:{action:'approve'}})
  await request(returnPath+'/return',200,{method:'PATCH',token:a.owner,body:{action:'receive',restock:true}})
  await request(returnPath+'/return',200,{method:'PATCH',token:a.owner,body:{action:'receive',restock:true}})
  assert.equal((await StoreProduct.findById(larger._id)).stock,7)
  await request(returnPath+'/return',409,{method:'PATCH',token:a.owner,body:{action:'close'}})
  await request(returnPath+'/return',200,{method:'PATCH',token:a.owner,body:{action:'close',manualResolved:true}})
  assert.equal((await request(a.public+'/orders/track',200,{method:'POST',body:returnLookup})).data.returnRequest.status,'closed')
  console.log('PASS: return window, buyer verification, approval, idempotent restock and manual resolution')
  const bulk={products:[{...product,sku:'BULK-1',active:false},{...product,sku:'BULK-2',active:false}]}
  await request(a.manage+'/products/bulk',201,{method:'POST',token:a.owner,body:bulk})
  await request(a.manage+'/products/bulk',409,{method:'POST',token:a.owner,body:{products:[{...product,sku:'BULK-ROLLBACK'},{...product,sku:'BULK-1'}]}})
  assert.equal(await StoreProduct.countDocuments({workspaceId:a.workspaceId,sku:'BULK-ROLLBACK'}),0)
  await request(a.manage+'/stock-history',403,{token:a.viewer})
  await request(a.manage+'/catalogue-export',404,{token:b.owner})
  const exportRows=(await request(a.manage+'/catalogue-export',200,{token:a.owner})).data
  assert.equal(exportRows.length,4)
  const history=(await request(a.manage+'/stock-history',200,{token:a.owner})).data
  assert.deepEqual(history.filter(x=>x.sku==='RICE-2KG').map(x=>[x.event,x.delta,x.balance]),[['Return',1,7],['Order',-1,6],['Opening',7,7]])
  assert.equal(history.filter(x=>x.event==='Import').length,2)
  assert.equal(history.filter(x=>x.sku==='RICE'&&x.event==='Order').length,1)
  const email='shopper@example.invalid',challenge=randomBytes(20).toString('hex'),code='012345'
  const codeHash=createHmac('sha256',process.env.JWT_SECRET).update('buyer:'+challenge+':'+code).digest('hex')
  await Buyer.create({email,challenge,codeHash,workspaceId:a.workspaceId,businessId:a.businessId,expiresAt:new Date(Date.now()+60000),attempts:0})
  const verification={method:'POST',body:{email,challenge,code}}
  await request(a.public+'/buyer/verify',400,{method:'POST',body:{email,challenge,code:'923456'}})
  const buyer=(await request(a.public+'/buyer/verify',200,verification)).token
  await request(a.public+'/buyer/verify',400,verification)
  await request(b.public+'/buyer',403,{buyer})
  assert.equal((await request(a.public+'/buyer',200,{buyer})).orders.length,0)
  await request(a.public+'/buyer/address',200,{buyer,method:'PUT',body:{address:'Synthetic address'}})
  const cancelPayload={...payload,reference:ref(),items:[{productId:larger._id,quantity:1}]}
  await request(a.public+'/orders',201,{method:'POST',body:cancelPayload,buyer})
  const signedLookup={reference:cancelPayload.reference,phone}
  const other=randomBytes(32).toString('hex')
  await Buyer.create({workspaceId:a.workspaceId,businessId:a.businessId,email:'other@example.invalid',
    sessionHash:createHash('sha256').update(other).digest('hex'),sessionExpires:new Date(Date.now()+60000)})
  const signedOrder=await StoreOrder.findOne({reference:cancelPayload.reference}).lean()
  const areaPath=a.manage+'/orders/'+signedOrder._id+'/delivery-update'
  process.env.STORE_DELIVERY_UPDATES_WORKSPACES=String(a.workspaceId)
  const refresh={action:'refresh',approved:true,version:0,area:{lat:27.4951,lng:77.6742}}
  const asOwner={token:a.owner,method:'POST',body:refresh}
  await request(areaPath,409,asOwner)
  await StoreOrder.updateOne({_id:signedOrder._id},{$set:{status:'confirmed',deliveryProgress:'outForDelivery',fulfillmentMethod:'delivery'}})
  await request(areaPath,200,asOwner)
  await request(areaPath,409,asOwner)
  const trackAccount=(token,status)=>request(a.public+'/orders/track',status,{buyer:token,method:'POST',body:signedLookup})
  await trackAccount(null,404)
  await trackAccount(other,404)
  const liveArea=(await trackAccount(buyer,200)).data.deliveryUpdate
  assert.equal(liveArea.refreshing,true)
  assert.deepEqual(liveArea.area,{lat:27.5,lng:77.67})
  assert.equal(Date.parse(liveArea.expiresAt)-Date.parse(liveArea.sharedAt),90000)
  await request(areaPath,200,{...asOwner,body:{action:'remove',version:1,approved:true}})
  assert.equal((await trackAccount(buyer,200)).data.deliveryUpdate,undefined)
  const originalFetch=globalThis.fetch
  let shipments=0
  try{
   Object.assign(process.env,{SHIPROCKET_TOKEN:'synthetic',SHIPROCKET_WORKSPACE_ID:String(a.workspaceId),
     SHIPROCKET_BUSINESS_ID:String(a.businessId),SHIPROCKET_BUYER_STATUS_ENABLED:'true'})
   const setShipment=patch=>StoreOrder.updateOne({_id:signedOrder._id},{$set:patch})
   await setShipment({shipment:{carrier:'Test',awb:'Review01',url:'https://example.invalid/'}})
   globalThis.fetch=async(url,options)=>{
    if(url.startsWith(base+'/'))return originalFetch(url,options)
    assert.equal(url,'https://apiv2.shiprocket.in/v1/external/courier/track/awb/Review01')
    shipments++
    return Response.json({tracking_data:{track_status:1,shipment_track:[{awb_code:'Review01',current_status:'Delivered',name:'private'}]}})
   }
   const check=(buyer,status,body=signedLookup)=>request(a.public+'/orders/carrier',status,{buyer,method:'POST',body})
   await check(null,404)
   await check(other,404)
   await check(buyer,404,{...signedLookup,phone:'+919000000002'})
   assert.equal(shipments,0)
   const results=await Promise.all([check(buyer,200),check(buyer,200)])
   assert.equal(results[0].data.status,'Delivered')
   assert.deepEqual(Object.keys(results[0].data).sort(),['checkedAt','status'])
   assert.equal((await StoreOrder.findById(signedOrder._id)).status,'confirmed')
   await setShipment({refundPending:true})
   await check(buyer,404)
   assert.equal(shipments,1)
   await StoreOrder.updateOne({_id:signedOrder._id},{$unset:{shipment:1,refundPending:1}})
   console.log('PASS signed-in Shiprocket lookup, no guest or other buyer, one provider read, refund hold and no automatic completion')
  }finally{
   globalThis.fetch=originalFetch
   for(const k of ['TOKEN','WORKSPACE_ID','BUSINESS_ID','BUYER_STATUS_ENABLED'])delete process.env['SHIPROCKET_'+k]
  }
  const statusCall={method:'POST',body:{reference:cancelPayload.reference}}
  await request(a.public+'/orders/status',404,{...statusCall,buyer:other})
  await request(a.public+'/orders/status',200,{...statusCall,buyer})
  await StoreOrder.updateOne({_id:signedOrder._id},{$set:{paymentMode:'live',status:'fulfilled',fulfilledAt:new Date()}})
  await request(a.public+'/payment/status',404,{...statusCall,buyer:other})
  await request(a.public+'/payment/status',200,{...statusCall,buyer})
  await request(a.public+'/orders/return',404,{method:'POST',buyer:other,body:{...signedLookup,reason:'Synthetic check'}})
  await request(a.public+'/orders/feedback',409,{method:'POST',buyer:other,body:{...signedLookup,rating:5,comment:'fixture'}})
  await StoreOrder.updateOne({_id:signedOrder._id},{$set:{status:'pending',deliveryProgress:'preparing',fulfillmentMethod:'pickup'},$unset:{paymentMode:1,fulfilledAt:1}})
  console.log('PASS: account-bound order, payment, feedback, return and temporary area updates')
  const account=await request(a.public+'/buyer',200,{buyer})
  assert.equal(account.address,'Synthetic address')
  assert.deepEqual(account.orders.map(o=>o.reference),[cancelPayload.reference])
  assert.equal(account.orders[0].items[0].productId,larger._id)
  await StorePricing.updateOne({workspaceId:a.workspaceId,businessId:a.businessId},{$push:{coupons:{
    code:'RETURN10',minOrders:1,value:10,type:'percent',minimumMinor:0,active:true,used:0,maxUses:0
  }}})
  const rewardQuote={method:'POST',body:{items:cancelPayload.items,couponCode:'RETURN10'}}
  const rewards=async()=> (await request(a.public+'/buyer',200,{buyer})).rewards
  assert.equal((await rewards())[0].code,undefined)
  await request(a.public+'/quote',400,{...rewardQuote,buyer})
  const sample={reference:cancelPayload.reference}
  await StoreOrder.updateOne(sample,{$set:{status:'fulfilled'}})
  assert.equal((await rewards())[0].code,'RETURN10')
  await request(a.public+'/quote',400,rewardQuote)
  const offer=(await request(a.public+'/quote',200,{...rewardQuote,buyer})).data
  assert.ok(offer.discountMinor>0)
  await StoreOrder.updateOne(sample,{$set:{paymentStatus:'refunded'}})
  assert.equal((await rewards())[0].remaining,1)
  await request(a.public+'/orders',400,{method:'POST',buyer,body:{...cancelPayload,reference:ref(),couponCode:'RETURN10',expectedTotalMinor:offer.totalMinor}})
  await StoreOrder.updateOne(sample,{$set:{status:'pending',paymentStatus:'unpaid'}})
  console.log('PASS: reward unlock, guest rejection and refund between quote and checkout')
  await request(a.public+'/buyer/logout',204,{method:'POST',buyer})
  await request(a.public+'/buyer',403,{buyer})
  await trackAccount(buyer,404)
  console.log('PASS: seeded buyer OTP, replay prevention, store isolation, saved address, order ownership and logout')
  const cancelOrder=await StoreOrder.findOne({reference:cancelPayload.reference})
  for(let attempt=0;attempt<2;attempt++){
    await request(a.manage+'/orders/'+cancelOrder._id+'/status',200,{method:'PATCH',token:a.owner,body:{status:'cancelled'}})
  }
  const version=await StoreProduct.findById(larger._id)
  assert.equal(version.stock,7)
  const edit={method:'PATCH',token:a.owner,body:{stock:12,expectedUpdatedAt:version.updatedAt.toISOString()}}
  await request(a.manage+'/products/'+larger._id,200,edit)
  await request(a.manage+'/products/'+larger._id,409,edit)
  const recent=(await request(a.manage+'/stock-history',200,{token:a.owner})).data
  assert.deepEqual(recent.slice(0,2).map(x=>[x.event,x.delta,x.balance]),[['Adjustment',5,12],['Cancellation',1,7]])
  console.log('PASS: cancellation replay, manual stock adjustment and stale update rejection')
  console.log('PASS: inventory ledger balances, scoped CSV data and idempotent restock')
  console.log('PASS: merchant coupons, quoted shipping, PIN coverage, amount mismatch rollback, redemption cap and atomic bulk import')
  console.log('PASS: paid publish, tenant separation, viewer restrictions, checkout, idempotency, independent variant stock, pickup tracking and verified feedback')
  for(const clients of [5,10,25,50]) {
    const timings=await Promise.all(Array.from({length:clients},async()=>{
      const start=performance.now()
      await request('/health/ready',200)
      return performance.now()-start
    }))
    timings.sort((x,y)=>x-y)
    console.log('Readiness concurrency '+clients+'; p95 '+timings[Math.ceil(clients*.95)-1].toFixed(1)+' ms; errors 0')
  }
  const held=await StoreOrder.collection.insertOne({...signedOrder,_id:id(),reference:ref(),paymentMode:'live',paymentStatus:'paid',
    gatewayPaymentId:'pay_dryRun',gatewayOrderId:'order_dryRun',paymentRevision:4,refundPending:true,pendingRefundIds:['rfnd_dryRun']})
  const target=await recoverFixture(source,restore)
  const restored=target.collection(StoreOrder.collection.name)
  const saved=await restored.findOne({_id:held.insertedId})
  assert.equal(saved.refundPending,true)
  assert.deepEqual(saved.pendingRefundIds,['rfnd_dryRun'])
  assert.equal(saved.paymentRevision,4)
  await assert.rejects(restored.insertOne({...saved,_id:id(),reference:ref()}),{code:11000})
  const accounts=target.collection(User.collection.name)
  const shoppers=target.collection(Buyer.collection.name)
  await accounts.updateMany({},{$inc:{tokenVersion:1}})
  await shoppers.updateMany({},{$unset:{sessionHash:1,sessionExpires:1,challenge:1,codeHash:1,expiresAt:1}})
  assert.equal(await accounts.countDocuments({tokenVersion:0}),0)
  assert.equal(await shoppers.countDocuments({$or:[{sessionHash:{$exists:true}},{codeHash:{$exists:true}}]}),0)
  assert(await User.countDocuments({tokenVersion:0})>0)
  console.log('PASS recovered refund hold and unique gateway IDs, isolated owner and buyer session invalidation')
  const copy=await restored.findOne({reference})
  assert.equal(copy.status,'fulfilled')
  assert.equal(copy.totalMinor,29800)
  assert.equal(copy.feedback.rating,5)
  const inventory=target.collection(StoreProduct.collection.name)
  assert.equal((await inventory.findOne({_id:new mongoose.Types.ObjectId(created._id)})).stock,3)
  console.log('PASS: synthetic backup restored to separate database with verified stock, order and feedback')
} finally {
  await new Promise(resolve=>server.close(resolve))
  if(mongoose.connection.name===source){
   await mongoose.connection.useDb(restore).dropDatabase()
   await mongoose.connection.dropDatabase()
  }
  await mongoose.disconnect()
}
