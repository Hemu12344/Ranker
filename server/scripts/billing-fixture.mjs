// Real API and disposable MongoDB replica set. All provider calls stay in this process.
import assert from 'node:assert/strict'
import {createHmac, randomBytes} from 'node:crypto'
import {mock} from 'node:test'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../src/app.js'
import BillingOrder from '../src/models/BillingOrder.js'
import Workspace from '../src/models/workspace.js'
import User from '../src/models/user.js'
import {createToken} from '../src/controllers/auth.controller.js'
import {PLANS} from '../src/config/entitlements.js'

assert.equal(process.env.NODE_ENV,'test')
const nonce=()=>randomBytes(16).toString('hex')
Object.assign(process.env,{
 JWT_SECRET:nonce(),RANKAI_BILLING_MODE:'test',RAZORPAY_KEY_ID:'rzp_test_fixture',
 RAZORPAY_KEY_SECRET:nonce(),RAZORPAY_WEBHOOK_SECRET:nonce(),
})
const path='/api/subscriptions'
const orders=path+'/orders'
let creations=0, payment
const provider=mock.method(globalThis,'fetch',async(url,options)=>{
 assert.equal(options.redirect,'error')
 if(url==='https://api.razorpay.com/v1/orders'&&options.method==='POST'){
  const {amount,currency}=JSON.parse(options.body)
  return Response.json({id:'order_fixture'+(++creations),amount,currency})
 }
 if(url==='https://api.razorpay.com/v1/orders/order_fixture1/payments')
  return Response.json({items:[{order_id:'order_fixture1',status:'failed'}]})
 if(url==='https://api.razorpay.com/v1/orders/order_fixture1')
  return Response.json({id:'order_fixture1',amount:PLANS.starter.amount,currency:'INR',amount_paid:0,attempts:1,status:'attempted'})
 if(url==='https://api.razorpay.com/v1/payments/pay_fixture')return Response.json(payment)
 throw Error('Unexpected outbound request blocked')
})
function callback(payload,valid=true){
 const bytes=JSON.stringify(payload)
 const signature=createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET).update(bytes).digest('hex')
 return request(app).post(path+'/webhook').type('json').set('X-Razorpay-Signature',signature).send(valid?bytes:bytes+' ')
}
async function tenant(name){
 const workspace=await Workspace.create({name})
 const user={_id:new mongoose.Types.ObjectId(),name,email:nonce()+'@example.invalid',emailVerified:true,
  status:'active',tokenVersion:0,memberships:[{workspace:workspace._id,role:'owner',status:'active'}]}
 await User.collection.insertOne(user)
 return {id:workspace._id,token:'Bearer '+createToken(user,workspace._id)}
}
await mongoose.connect('mongodb://127.0.0.1:27017/billing_'+nonce()+'?replicaSet=rs0',{serverSelectionTimeoutMS:15000})
try{
 await BillingOrder.init()
 const a=await tenant('Shop A'), b=await tenant('Shop B')
 const create=(amount=PLANS.starter.amount)=>request(app).post(orders).set('Authorization',a.token).send({plan:'starter',amount})
 await create(1).expect(409)
 assert.equal(creations,0)
 const first=(await create().expect(201)).body.data
 const retry=(await create().expect(200)).body.data
 assert.equal(first.id,retry.id)
 assert.equal(creations,1)
 await request(app).post(orders+'/'+first.id+'/cancel').set('Authorization',b.token).expect(404)
 for(let i=0;i<2;i++)await request(app).post(orders+'/'+first.id+'/cancel').set('Authorization',a.token).expect(200)
 const next=(await request(app).post(orders).set('Authorization',a.token).send({
  plan:'growth',amount:PLANS.growth.amount*12,cycle:'yearly'
 }).expect(201)).body.data
 assert.equal(creations,2)
 console.log('PASS: server pricing, failed retry reuse, isolated cancellation, annual switch')
 const captured={event:'payment.captured',payload:{payment:{entity:{id:'pay_fixture',order_id:next.providerOrderId}}}}
 const refund={event:'refund.processed',payload:{refund:{entity:{payment_id:'pay_fixture'}}}}
 const count=provider.mock.callCount()
 await callback(captured,false).expect(400)
 await callback({event:'payment.captured',payload:{payment:{entity:{id:'invalid'}}}}).expect(400)
 assert.equal(provider.mock.callCount(),count)
 payment={id:'pay_fixture',order_id:first.providerOrderId,amount:next.amount,currency:'INR',status:'captured',captured:true,amount_refunded:0}
 await callback(captured).expect(409)
 payment.order_id=next.providerOrderId
 payment.currency='USD'
 await callback(captured).expect(400)
 assert.equal((await Workspace.findById(a.id)).plan,'trial')
 payment.currency='INR'
 const start=Date.now()
 await Promise.all([callback(captured).expect(200),callback(captured).expect(200)])
 const paid=await Workspace.findById(a.id)
 assert.equal(paid.plan,'growth')
 assert.equal(paid.billingMode,'test')
 assert.ok(Math.abs(paid.paidEndsAt.getTime()-start-365*86400000)<60000)
 await callback(captured).expect(200)
 assert.equal(+(await Workspace.findById(a.id)).paidEndsAt,+paid.paidEndsAt)
 assert.equal(await BillingOrder.countDocuments({status:'paid',workspaceId:a.id}),1)
 payment.id='pay_other'
 payment.amount_refunded=next.amount
 await callback(refund).expect(409)
 assert.equal(+(await Workspace.findById(a.id)).paidEndsAt,+paid.paidEndsAt)
 payment.id='pay_fixture'
 payment.status='refunded'
 await callback(refund).expect(200)
 const ended=+(await Workspace.findById(a.id)).paidEndsAt
 assert.ok(ended<=Date.now())
 await callback(refund).expect(200)
 await callback(captured).expect(200)
 assert.equal(+(await Workspace.findById(a.id)).paidEndsAt,ended)
 assert.equal((await BillingOrder.findById(next.id)).status,'refunded')
 assert.equal((await Workspace.findById(b.id)).plan,'trial')
 console.log('PASS: signed raw body, provider binding, concurrent replay, one grant, refund and delayed capture')
}finally{
 provider.mock.restore()
 await mongoose.connection.dropDatabase()
 await mongoose.disconnect()
}
